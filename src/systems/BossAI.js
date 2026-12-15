import Phaser from 'phaser';
import { W, H, ROAD_LEFT, ROAD_RIGHT, LANES } from '../constants.js';
import { BOSS_DEFEAT_BASE } from '../utils/scoring.js';

// Boss fight state machine for GameScene: spawn, chase/ram/enrage phases,
// retreat and defeat. All boss state (scene.boss, scene.bossHealth,
// scene.bossAttackCount, ...) stays on the scene.
export default class BossAI {
  constructor(scene) {
    this.scene = scene;
  }

  update(dt) {
    const scene = this.scene;
    // Boss spawn every 10 levels
    if (scene.level % 10 === 0 && !scene.bossActive && !scene.bossQueued) {
      scene.bossQueued = true;
      scene.time.delayedCall(5000, () => {
        scene.bossQueued = false;
        scene.bossAI.spawnBoss();
      });
    }
    
    // Update boss
    if (scene.bossActive) {
      scene.bossAI.updateBoss(dt);
    }
  }

  spawnBoss() {
    const scene = this.scene;
    if (scene.bossActive) return;
    scene.bossActive = true;
    scene.bossMaxHealth = 300 + scene.level * 100;
    scene.bossHealth = scene.bossMaxHealth;
    scene.bossSpawnedAt = scene.time.now;
    
    // Number of ram attempts before boss leaves (increases with level)
    scene.bossMaxAttacks = 2 + Math.floor(scene.level / 3); // 2 at level 1, 3 at level 3, 4 at level 6, etc.
    scene.bossAttackCount = 0;
    
    const lane = LANES[2]; // Center lane
    scene.boss = scene.physics.add.sprite(lane, -100, 'boss_truck');
    scene.boss.setDisplaySize(140, 70);
    scene.boss.setAngle(-90);
    scene.boss.setDepth(8);
    scene.boss.instanceId = Date.now() + Math.random(); // Unique instance ID
    // Physics body for collision - narrower than display size for fair collision
    scene.boss.body.setSize(80, 40);
    scene.boss.body.setOffset(30, 15);
    scene.boss.kind = 'boss';
    scene.boss.vy = 40;
    scene.boss.wrecked = false;
    scene.boss.phase = 1;
    scene.boss.attackTimer = 0;
    scene.boss.side = 1; // 1 = right, -1 = left
    scene.boss.attacking = false;
    scene.boss.attackCooldown = 0;
    
    // Boss health bar
    scene.bossBarBg = scene.add.rectangle(W / 2, 70, 400, 16, 0x330000).setDepth(50).setScrollFactor(0);
    scene.bossBarFill = scene.add.rectangle(W / 2 - 198, 70, 396, 12, 0xff2200).setDepth(51).setScrollFactor(0).setOrigin(0, 0.5);
    scene.bossBarLabel = scene.add.text(W / 2, 70, 'BOSS', {
      fontFamily: 'Impact, Arial Black, sans-serif', fontSize: '16px', color: '#ffcc00',
      stroke: '#000', strokeThickness: 3
    }).setOrigin(0.5).setDepth(52).setScrollFactor(0);
    
    // Attack counter display
    scene.bossAttackText = scene.add.text(W / 2, 90, `ATTACKS: 0 / ${scene.bossMaxAttacks}`, {
      fontFamily: 'Impact, Arial Black, sans-serif', fontSize: '14px', color: '#ffcc00',
      stroke: '#000', strokeThickness: 2
    }).setOrigin(0.5).setDepth(52).setScrollFactor(0);
    
    scene.hud.flashBanner('BOSS INCOMING!');
    scene.game.audioManager?.play('siren');
    scene.entities.push(scene.boss);
  }

  updateBoss(dt) {
    const scene = this.scene;
    const boss = scene.boss;
    if (!boss || !boss.active || !scene.bossActive || !boss.scene) return;
    // Safety: if boss was removed from entities, stop processing
    if (!scene.entities.includes(boss)) return;
    
    // RETREAT MODE: Boss leaves after max attacks - skip all attack logic
    if (scene.bossRetreating) {
      boss.vy = 200; // Speed away downward
      boss.y += boss.vy * dt;
      boss.x = Phaser.Math.Linear(boss.x, scene.player.x, 0.02); // Drift slightly toward player x
      
      // Disable collision with other objects during retreat - allow boss to pass through
      if (boss.body) {
        boss.body.enable = false; // Disable physics body entirely
      }
      
      // Check if boss left screen
      if (boss.y > scene.cameras.main.height + 100) {
        this.cleanupBoss();
        return;
      }
      return;
    }
    
    // Movement pattern
    // Only increment attackTimer when NOT attacking (tween controls the attack)
    if (!boss.attacking) {
      boss.attackTimer += dt;
    }
    if (boss.attackCooldown > 0) boss.attackCooldown -= dt;
    if (scene.bossRamCooldown > 0) scene.bossRamCooldown -= dt;
    
    // Check if player has passed the boss vertically (player is above boss)
      const playerPassedBoss = scene.player.y < boss.y - 30;
      
      // Boss chase mode - if player passes boss, boss chases for a bit
      if (playerPassedBoss && !scene.bossChaseMode) {
        scene.bossChaseMode = true;
        scene.bossChaseTimer = 8; // Chase for 8 seconds
        scene.hud.flashBanner('BOSS PURSUING!');
        scene.game.audioManager?.play('siren');
      }
      
      if (scene.bossChaseMode) {
        scene.bossChaseTimer -= dt;
        // Chase player vertically and horizontally - LESS AGGRESSIVE
        // Skip linear interpolation during ram attack
        if (!boss.attacking) {
          boss.y = Phaser.Math.Linear(boss.y, scene.player.y - 80, 0.03); // Stay further behind player, slower
          boss.x = Phaser.Math.Linear(boss.x, scene.player.x, 0.05); // Slower horizontal tracking
        }
        
        // Less aggressive ramming during chase
        if (boss.attackTimer > 1.5 && boss.attackCooldown <= 0) {
          boss.attackTimer = 0;
          boss.attackCooldown = 2.0;
          boss.vy = 0; // Stop velocity during ram
          // Ram vertically downward at player (stop 80px above player)
          const self = scene;
          // Disable physics movement during tween
          boss.body.moves = false;
          scene.tweens.add({
            targets: boss, // Tween the SPRITE, body will follow via updateFromGameObject()
            y: scene.player.y - 80, // Stop 80px above player
            duration: 500,
            ease: 'Power2',
            onComplete: () => { 
              if (!self.boss || !self.boss.active) return;
              self.boss.body.moves = true; // Re-enable physics
              self.boss.attacking = false;
              self.boss.attackTimer = 0; // Reset timer after attack
              self.boss.vy = 80; // Restore downward velocity
              self.boss.body.setVelocityY(self.boss.vy); // Apply velocity to physics body
              self.bossAttackCount++;
              if (self.bossAttackText) {
                self.bossAttackText.setText(`ATTACKS: ${self.bossAttackCount} / ${self.bossMaxAttacks}`);
              }
            }
          });
          // Visual indicator of ram
          scene.collision.emitRadial(boss.x, boss.y, 'spark_shower', 6, { speed: { min: 150, max: 400 }, lifespan: 250, scale: { start: 0.6, end: 0 }, alpha: { start: 1, end: 0 }, gravityY: 30, blendMode: 'ADD' });
          scene.cameras.main.shake(60, 0.005);
        }
        
        if (scene.bossChaseTimer <= 0) {
          scene.bossChaseMode = false;
        }
      } else {
      // Normal behavior when not chasing
      // Phase 1: Slow approach, ram attempts - FIRST ENCOUNTER (level 10) IS MUCH EASIER
      if (boss.phase === 1) {
        // Scale boss difficulty: level 10 = very slow, level 20+ = normal
        const isFirstBoss = scene.level <= 12;
        const bossSpeed = isFirstBoss ? 0.2 : 1.0; // Even slower
        const bossAttackSpeed = isFirstBoss ? 3.0 : 1.0;
        
        // Don't move with velocity during ram attack (tween handles position)
        if (!boss.attacking) {
          boss.y += boss.vy * dt * bossSpeed;
          // Stop much further back - boss should never overlap player
          // Player is typically around Y=340, so boss should stop at Y=220
          // BUT don't clamp when in chase mode - allow boss to follow player
          // ALSO don't clamp if boss just completed a ram attack (boss is below stopY from ram)
          const stopY = isFirstBoss ? 220 : 120;
          // Only clamp if boss is at or above stopY - don't pull boss back up after ram attack
          if (!scene.bossChaseMode && boss.y <= stopY + 10 && boss.y > stopY) {
            boss.y = stopY; // Clamp position
            boss.vy = 0; // STOP completely
          }
        }
        
        // Side-to-side sweeping - much slower on first boss
        boss.x += boss.side * (isFirstBoss ? 10 : 50) * dt;
        if (boss.x > ROAD_RIGHT - 40 || boss.x < ROAD_LEFT + 40) {
          boss.side *= -1;
        }
        
        // Ram attack - MUCH LESS FREQUENT on first boss
        const attackInterval = isFirstBoss ? 3.0 : Math.max(2.5, 4 - scene.level * 0.15); // TEST: 3s for first boss
        if (boss.attackTimer > attackInterval && boss.attackCooldown <= 0) {
          boss.attackTimer = 0;
          boss.attackCooldown = isFirstBoss ? 2 : 3; // TEST: shorter cooldown
          boss.attacking = true;
          boss.vy = 0; // Stop velocity during ram
          // VERTICAL RAM - boss charges down at player (shorter distance on first boss)
          // Don't ram all the way to player - stop well short
          // For first boss, clamp is at Y=220, so target must be > 220 (lower on screen, larger Y) to charge DOWN toward player
          const stopY = isFirstBoss ? 220 : 120;
          const targetY = isFirstBoss ? Math.min(scene.player.y - 80, stopY + 60) : scene.player.y - 100;
          const self = scene;
          // Disable physics movement during tween to prevent physics from fighting the tween
          boss.body.moves = false;
          scene.tweens.add({
            targets: boss, // Tween the SPRITE, body will follow via updateFromGameObject()
            y: targetY,
            duration: isFirstBoss ? 1500 : 600, // Much slower ram
            ease: isFirstBoss ? 'Sine.easeInOut' : 'Power2',
            onComplete: () => { 
              if (!self.boss || !self.boss.active) return;
              self.boss.body.moves = true; // Re-enable physics
              self.boss.side = self.player.x < self.boss.x ? -1 : 1; 
              self.boss.attacking = false;
              self.boss.attackTimer = 0; // Reset timer after attack
              self.boss.vy = isFirstBoss ? 8 : 40; // Restore downward velocity
              self.boss.body.setVelocityY(self.boss.vy); // Apply velocity to physics body
              self.bossAttackCount++;
              if (self.bossAttackText) {
                self.bossAttackText.setText(`ATTACKS: ${self.bossAttackCount} / ${self.bossMaxAttacks}`);
              }
            }
          });
          // Visual indicator of ram
          scene.collision.emitRadial(boss.x, boss.y, 'spark_shower', 5, { speed: { min: 150, max: 400 }, lifespan: 250, scale: { start: 0.6, end: 0 }, alpha: { start: 1, end: 0 }, gravityY: 30, blendMode: 'ADD' });
          scene.cameras.main.shake(50, 0.004);
        }
        
        if (scene.bossHealth < scene.bossMaxHealth * 0.6) {
          boss.phase = 2;
          scene.hud.flashBanner('BOSS ENRAGED!');
          scene.game.audioManager?.play('wreck');
        }
      }
      // Phase 2: Faster, spawns minions - FIRST ENCOUNTER MUCH EASIER
      else if (boss.phase === 2) {
        const isFirstBoss = scene.level <= 12;
        // Don't move with velocity during ram attack
        if (!boss.attacking) {
          boss.y += boss.vy * dt * (isFirstBoss ? 0.3 : 1.0); // Even slower
          boss.x += boss.side * (isFirstBoss ? 25 : 100) * dt;
          if (boss.x > ROAD_RIGHT - 40 || boss.x < ROAD_LEFT + 40) boss.side *= -1;
          // Keep boss further back in phase 2 too - clamp position
          // BUT don't clamp when in chase mode - allow boss to follow player
          // ALSO don't clamp if boss just completed a ram attack (boss is below stopY from ram)
          if (!scene.bossChaseMode && isFirstBoss && boss.y > 200 && boss.y <= 210) {
            boss.y = 200; // Clamp position
            boss.vy = 0; // Stop moving down
          }
        } else {
          // Still allow horizontal movement during attack for visual effect
          boss.x += boss.side * (isFirstBoss ? 25 : 100) * dt;
        }
        
        if (boss.attackTimer > (isFirstBoss ? 6 : 1.8)) {
          boss.attackTimer = 0;
          // Spawn explosive barrels from sides - fewer on first boss
          if (!isFirstBoss || Phaser.Math.Between(0, 1) === 0) {
            const side = Phaser.Math.Between(0, 1) ? ROAD_LEFT + 30 : ROAD_RIGHT - 30;
            const barrel = scene.physics.add.sprite(side, boss.y, 'barrel');
            barrel.setDisplaySize(22, 22);
            barrel.setDepth(5);
            barrel.kind = 'hard';
            barrel.vy = 0;
            barrel.wrecked = false;
            barrel.fromBoss = true;
            scene.entities.push(barrel);
          }
          // Also do a vertical ram - much less often on first boss
          if (boss.attackCooldown <= 0) {
            boss.attackCooldown = isFirstBoss ? 8 : 2.5;
            boss.vy = 0; // Stop velocity during ram
            const self = scene;
            // Phase 2 clamp for first boss is at Y=200, so target must be > 200 (lower on screen, larger Y) to charge DOWN toward player
            const stopY = isFirstBoss ? 200 : 120;
            const targetY = isFirstBoss ? Math.min(scene.player.y - 80, stopY + 60) : scene.player.y - 80;
            // Disable physics movement during tween
            boss.body.moves = false;
            scene.tweens.add({
              targets: boss, // Tween the SPRITE, body will follow via updateFromGameObject()
              y: targetY,
              duration: isFirstBoss ? 1200 : 500,
              ease: isFirstBoss ? 'Sine.easeInOut' : 'Power2',
              onComplete: () => {
                if (!self.boss || !self.boss.active) return;
                self.boss.body.moves = true; // Re-enable physics
                self.boss.attacking = false;
                self.boss.attackTimer = 0; // Reset timer after attack
                self.boss.vy = isFirstBoss ? 16 : 50; // Restore downward velocity
                self.boss.body.setVelocityY(self.boss.vy); // Apply velocity to physics body
                self.bossAttackCount++;
              }
            });
            scene.collision.emitRadial(boss.x, boss.y, 'spark_shower', 6, { speed: { min: 150, max: 400 }, lifespan: 250, scale: { start: 0.6, end: 0 }, alpha: { start: 1, end: 0 }, gravityY: 30, blendMode: 'ADD' });
          }
        }
        
        if (scene.bossHealth < scene.bossMaxHealth * 0.2) {
          boss.phase = 3;
          scene.hud.flashBanner('FINAL PHASE!');
        }
      }
      // Phase 3: Desperate, charges - MOST AGGRESSIVE (as intended for final phase)
      else {
        // Don't move with velocity during ram attack
        if (!boss.attacking) {
          boss.vy = 80; // Slower vertical
          boss.y += boss.vy * dt;
          // Don't let boss get too close to player vertically
          if (boss.y > scene.player.y - 80) boss.y = scene.player.y - 80;
          // Charge directly at player - both X and Y
          boss.x = Phaser.Math.Linear(boss.x, scene.player.x, 0.06); // Was 0.08
        } else {
          // Still allow horizontal movement during attack for visual effect
          boss.x = Phaser.Math.Linear(boss.x, scene.player.x, 0.06);
        }
        // Constant ramming in phase 3
        if (boss.attackCooldown <= 0) {
          boss.attackCooldown = 1.5; // Was 1.0
          boss.vy = 0; // Stop velocity during ram
          const self = scene;
          // Disable physics movement during tween
          boss.body.moves = false;
          scene.tweens.add({
            targets: boss, // Tween the SPRITE, body will follow via updateFromGameObject()
            y: scene.player.y - 100, // Stop 100px above player
            duration: 400, // Was 350
            ease: 'Power3',
            onComplete: () => {
              if (!self.boss || !self.boss.active) return;
              self.boss.body.moves = true; // Re-enable physics
              self.boss.attacking = false;
              self.boss.attackTimer = 0; // Reset timer after attack
              self.boss.vy = 80; // Restore downward velocity
              self.boss.body.setVelocityY(self.boss.vy); // Apply velocity to physics body
              self.bossAttackCount++;
            }
          });
          scene.collision.emitRadial(boss.x, boss.y, 'spark_shower', 8, { speed: { min: 150, max: 400 }, lifespan: 250, scale: { start: 0.6, end: 0 }, alpha: { start: 1, end: 0 }, gravityY: 30, blendMode: 'ADD' }); // Was 10
          scene.cameras.main.shake(80, 0.006); // Was 100, 0.008
        }
      }
    }
    // Sync boss physics body with sprite position for accurate collision
    if (scene.boss && scene.boss.body) scene.boss.body.updateFromGameObject();
    
    // Boss may have been destroyed during this frame's logic
    if (!scene.boss || !scene.boss.active) return;
    
    // Update health bar
    // A cooldown prevents contact damage from ticking every single frame.
    if (scene.collision.checkCollision(scene.boss)) {
      const canRam = scene.bossRamCooldown <= 0;
      if (canRam) {
        scene.bossRamCooldown = 0.8; // 0.8s between contact hits
        if (scene.speed > 350 || scene.nitroActive > 0) {
          // Player rams boss at high speed - damage boss
          const bx = scene.boss.x, by = scene.boss.y;
          this.damageBoss(25);
          scene.collision.floatText(bx, by - 30, '-25', '#ff4444');
          scene.collision.emitRadial(bx, by, 'spark_particle', 12, { speed: { min: 40, max: 200 }, scale: { start: 1, end: 0 }, alpha: { start: 1, end: 0 }, blendMode: 'ADD' });
          scene.cameras.main.shake(100, 0.008);
          // Knockback (boss may have been defeated by this hit)
          if (scene.boss && scene.boss.active) {
            scene.boss.x += (scene.boss.x - scene.player.x) * 0.3;
            scene.boss.x += Phaser.Math.Between(-40, 40);
          }
        } else if (scene.shieldTime <= 0) {
          // Boss damages player - MORE DAMAGE from boss ram
          scene.collision.damage(35);
          if (scene.boss && scene.boss.active) {
            scene.boss.x += Phaser.Math.Between(-40, 40);
          }
        }
      }
    }
    
    // Boss may have been defeated above
    if (!scene.boss || !scene.boss.active) return;
    
    // Boss leaves after max attacks - trigger retreat mode
    if (scene.bossAttackCount >= scene.bossMaxAttacks) {
      if (!scene.bossRetreating) {
        scene.bossRetreating = true;
        scene.hud.flashBanner('BOSS RETREATING!');
        scene.game.audioManager?.play('siren');
      }
      // Disable collision with other objects during retreat - allow boss to pass through
      if (scene.boss.body) {
        scene.boss.body.enable = false;
      }
      scene.boss.vy = 200; // Speed away
      scene.boss.y += scene.boss.vy * dt;
      if (scene.boss.y > H + 100) {
        this.cleanupBoss();
        return;
      }
    } else if (!scene.bossChaseMode && scene.boss.y > H + 100) {
      // Boss left the screen
      this.cleanupBoss();
      return;
    }
    
    // PHASE 1 clamp - handled in phase 1 section above
    // (Removed duplicate clamp - see lines 742-747)
  }

  cleanupBoss() {
    const scene = this.scene;
    if (scene.boss) {
      // Remove from entities array
      const idx = scene.entities.indexOf(scene.boss);
      if (idx >= 0) scene.entities.splice(idx, 1);
      try { scene.boss.destroy(); } catch (_) {}
    }
    if (scene.bossBarBg) { try { scene.bossBarBg.destroy(); } catch (_) {} }
    if (scene.bossBarFill) { try { scene.bossBarFill.destroy(); } catch (_) {} }
    if (scene.bossBarLabel) { try { scene.bossBarLabel.destroy(); } catch (_) {} }
    if (scene.bossAttackText) { try { scene.bossAttackText.destroy(); } catch (_) {} }
    scene.boss = null;
    scene.bossActive = false;
    scene.bossQueued = false; // Allow next boss to spawn
    scene.bossChaseMode = false;
    scene.bossRetreating = false;
  }

  damageBoss(amount) {
    const scene = this.scene;
    if (!scene.boss || !scene.boss.active) return;
    scene.bossHealth -= amount;
    scene.collision.emitRadial(scene.boss.x, scene.boss.y, 'spark_particle', 8, { speed: { min: 40, max: 200 }, lifespan: 400, scale: { start: 1, end: 0 }, alpha: { start: 1, end: 0 }, blendMode: 'ADD' });
    scene.cameras.main.shake(80, 0.006);
    
    if (scene.bossHealth <= 0) {
      this.defeatBoss();
    }
  }

  defeatBoss() {
    const scene = this.scene;
    if (!scene.boss) return;
    const bonus = BOSS_DEFEAT_BASE * scene.combo;
    scene.score += bonus;
    scene.hud.flashBanner('BOSS DEFEATED! +' + bonus.toLocaleString());
    scene.game.audioManager?.play('level_complete');
    
    // Massive explosion
    scene.collision.emitRadial(scene.boss.x, scene.boss.y, 'explosion_particle', 30, { speed: { min: 60, max: 250 }, lifespan: 600, scale: { start: 1.5, end: 0 }, alpha: { start: 1, end: 0 }, blendMode: 'ADD' });
    scene.collision.emitRadial(scene.boss.x, scene.boss.y, 'spark_particle', 20, { speed: { min: 40, max: 200 }, lifespan: 400, scale: { start: 1, end: 0 }, alpha: { start: 1, end: 0 }, blendMode: 'ADD' });
    
    // Remove from entities array
    const idx = scene.entities.indexOf(scene.boss);
    if (idx >= 0) scene.entities.splice(idx, 1);
    
    try { scene.boss.destroy(); } catch (_) {}
    if (scene.bossBarBg) { try { scene.bossBarBg.destroy(); } catch (_) {} }
    if (scene.bossBarFill) { try { scene.bossBarFill.destroy(); } catch (_) {} }
    if (scene.bossBarLabel) { try { scene.bossBarLabel.destroy(); } catch (_) {} }
    if (scene.bossAttackText) { try { scene.bossAttackText.destroy(); } catch (_) {} }
    scene.boss = null;
    scene.bossActive = false;
    scene.bossQueued = false; // Allow next boss to spawn
    scene.bossChaseMode = false;
    scene.bossRetreating = false;
    scene.combo = 1;
  }
}
