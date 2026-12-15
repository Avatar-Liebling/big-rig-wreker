import Phaser from 'phaser';
import { W, H } from '../constants.js';
import { SOFT_OBSTACLE_POINTS, COIN_POINTS, wreckPoints, nextCombo } from '../utils/scoring.js';

// Collision system for GameScene: player/entity collision checks, hit
// resolution, wrecking, damage, pickups, and the shared particle emitters
// (emitRadial/emitRing/emitCone/burst/burstCone/floatText).
export default class CollisionSystem {
  constructor(scene) {
    this.scene = scene;
  }

  checkCollisions() {
    const scene = this.scene;
    for (let i = scene.entities.length - 1; i >= 0; i--) {
      const e = scene.entities[i];
      if (!e || !e.active || e.wrecked || e.collected || !e.scene || e.destroyed) continue;
      // Boss collisions are handled in updateBoss() to avoid double damage
      if (e.kind === 'boss') continue;
      if (!this.checkCollision(e)) continue;

      try {
        this.resolveHit(e);
      } catch (err) {
        console.error('Collision error:', err);
      }

      // Entity may have destroyed itself during resolveHit.
      // A wrecking car must stay alive so it can spin out before exploding,
      // so only collectables and already-destroyed entities are removed here.
      if (e.collected || !e.scene || e.destroyed || !e.active) {
        if (e.scene && !e.destroyed) {
          try { e.destroy(); } catch (_) {}
        }
        const idx = scene.entities.indexOf(e);
        if (idx >= 0) scene.entities.splice(idx, 1);
      } else if (e.wrecked && !e.spinningOut) {
        // Safety net for any wreck path that does not manage its own cleanup.
        const idx = scene.entities.indexOf(e);
        if (idx >= 0) scene.entities.splice(idx, 1);
      }
    }
  }

  hitRadius(e) {
    const scene = this.scene;
    if (e.kind === 'hard') return 36;
    if (e.kind === 'container') return 40;
    if (e.kind === 'debris') return 32;
    if (e.kind === 'oil') return 30;
    if (e.kind === 'power') return 28;
    if (e.kind === 'soft') return 22;
    return 34;
  }

  checkCollision(entity) {
    const scene = this.scene;
    // Safety check - entity must be valid
    if (!entity || !entity.active || !entity.scene || entity.destroyed) return false;
    
    // Player bounds - use physics body for accuracy (accounts for body offset)
    let pLeft, pRight, pTop, pBottom;
    if (scene.player.body) {
      // Physics body bounds are more accurate when body has offset
      const body = scene.player.body;
      pLeft = body.left;
      pRight = body.right;
      pTop = body.top;
      pBottom = body.bottom;
    } else {
      // Fallback to visual bounds
      const pW = scene.playerBounds?.width || 70;
      const pH = scene.playerBounds?.height || 34;
      pLeft = scene.player.x - pW / 2;
      pRight = scene.player.x + pW / 2;
      pTop = scene.player.y - pH / 2;
      pBottom = scene.player.y + pH / 2;
    }

    // Entity bounds - use physics body if available for accuracy
    let eLeft, eRight, eTop, eBottom;
    if (entity.body) {
      eLeft = entity.body.left;
      eRight = entity.body.right;
      eTop = entity.body.top;
      eBottom = entity.body.bottom;
    } else {
      // Fallback to visual bounds
      const eW = (entity.displayWidth || 30) * 0.8;
      const eH = (entity.displayHeight || 30) * 0.8;
      eLeft = entity.x - eW / 2;
      eRight = entity.x + eW / 2;
      eTop = entity.y - eH / 2;
      eBottom = entity.y + eH / 2;
    }

    // Check player collision - small tolerance for floating-point precision
    const EPS = 0.5;
    const playerHit = !(pRight < eLeft - EPS || pLeft > eRight + EPS || pBottom < eTop - EPS || pTop > eBottom + EPS);

    // Trailer bounds (centered on trailer) - optional, player collision still works without trailer
    let trailerHit = false;
    if (scene.trailer && scene.trailer.active && scene.trailerBounds) {
      const tW = scene.trailerBounds.width;
      const tH = scene.trailerBounds.height;
      const tLeft = scene.trailer.x - tW / 2;
      const tRight = scene.trailer.x + tW / 2;
      const tTop = scene.trailer.y - tH / 2;
      const tBottom = scene.trailer.y + tH / 2;

      // Check trailer collision
      trailerHit = !(tRight < eLeft || tLeft > eRight || tBottom < eTop || tTop > eBottom);
    }

    return playerHit || trailerHit;
  }

  resolveHit(e) {
    const scene = this.scene;
    if (e.kind === 'power') {
      this.collect(e);
      return;
    }
    if (e.kind === 'soft') {
      e.wrecked = true;
      scene.score += SOFT_OBSTACLE_POINTS;
      this.floatText(e.x, e.y, '+' + SOFT_OBSTACLE_POINTS, '#ffdd88');
      scene.game.audioManager?.play('crash');
      this.emitRadial(e.x, e.y, 'dust_particle', 8, { speed: { min: 30, max: 150 }, scale: { start: 1, end: 0 }, alpha: { start: 1, end: 0 }, blendMode: 'NORMAL' });
      e.destroy();
      return;
    }
    if (e.kind === 'oil') {
      // Oil slick - slows truck, no damage
      e.wrecked = true;
      scene.speed = Math.max(scene.minSpeed, scene.speed * 0.5);
      this.floatText(e.x, e.y, 'SLIP!', '#88aaff');
      scene.game.audioManager?.play('screech');
      this.emitRadial(e.x, e.y, 'smoke_particle', 12, { speed: { min: 10, max: 40 }, speedY: { min: -30, max: -10 }, scale: { start: 1.5, end: 3.0 }, alpha: { start: 0.4, end: 0 }, gravityY: -10, blendMode: 'NORMAL' });
      e.destroy();
      return;
    }
    if (e.kind === 'debris') {
      // Debris pile - multi-hit
      e.hits--;
      this.emitRadial(e.x, e.y, 'spark_particle', 6, { speed: { min: 40, max: 200 }, scale: { start: 1, end: 0 }, alpha: { start: 1, end: 0 }, blendMode: 'ADD' });
      this.floatText(e.x, e.y, 'HIT', '#ffaa00');
      scene.game.audioManager?.play('crash');
      if (e.hits <= 0) {
        e.wrecked = true;
        this.wreck(e);
      }
      return;
    }
    if (e.kind === 'car' && e.explosive && !e.wrecked) {
      // Tanker: spins out like any other wreck, then blows up with the blast
      // chain reaction once it has come to rest.
      e.wrecked = true;
      this.wreck(e, { tanker: true }); // Big points
      return;
    }
    
    // Regular cars (non-tanker) are always wreckable for points
    if (e.kind === 'car' && !e.wrecked) {
      if (scene.shieldTime > 0) {
        // Shield active - wreck car for points with shield effect
        this.emitRadial(e.x, e.y, 'spark_particle', 12, { speed: { min: 40, max: 200 }, scale: { start: 1, end: 0 }, alpha: { start: 1, end: 0 }, blendMode: 'ADD' });
        this.wreck(e);
        return;
      }
      // No shield - wreck car for points (player takes no damage from cars)
      this.wreck(e);
      return;
    }
    
    // Hard obstacles (concrete barriers, containers) - damage unless fast + no shield
    const fast = scene.speed > 300 || scene.nitroActive > 0;
    if (e.kind === 'hard' || e.kind === 'container') {
      if (scene.shieldTime > 0) {
        this.emitRadial(e.x, e.y, 'spark_particle', 10, { speed: { min: 40, max: 200 }, scale: { start: 1, end: 0 }, alpha: { start: 1, end: 0 }, blendMode: 'ADD' });
        e.destroy();
        return;
      }
      if (!fast) {
        const dmg = e.kind === 'hard' ? 18 : 22;
        this.damage(dmg);
        scene.game.audioManager?.play('screech');
        scene.cameras.main.shake(120, 0.004);
        e.wrecked = true;
        e.setVelocity(Phaser.Math.Between(-80, 80), 40);
        scene.time.delayedCall(400, () => {
          if (e && e.scene && !e.destroyed) {
            try { e.destroy(); } catch (_) {}
          }
        });
        return;
      }
      // Fast enough to smash through hard obstacles
      this.wreck(e);
      return;
    }
    
    // Default: wreck for points
    this.wreck(e);
  }

  wreck(e, options = {}) {
    const scene = this.scene;
    e.wrecked = true;
    const points = wreckPoints(e.points, e.kind, scene.combo);
    scene.score += points;
    scene.carsWrecked += 1;
    scene.dailyProgress.wrecks += 1;
    scene.dailyProgress.combo = Math.max(scene.dailyProgress.combo, scene.combo + 1);
    scene.combo = nextCombo(scene.combo);
    scene.maxCombo = Math.max(scene.maxCombo, scene.combo);
    scene.comboTimer = 3;
    this.floatText(e.x, e.y - 10, '+' + points, '#ffcc00');
    if (scene.combo > 2) scene.comboText.setText('x' + scene.combo + ' COMBO!');
    scene.game.audioManager?.play(e.kind === 'police' ? 'wreck' : 'crash');
    
    // Hit pause (frame freeze) for impact feel
    scene.time.timeScale = 0.75;
    scene.time.delayedCall(90, () => { scene.time.timeScale = 1; });
    
    // Initial impact camera shake
    scene.cameras.main.shake(150, 0.01);
    
    // STEP 1: The car is hit - it spins out and slides before exploding.
    // `spinningOut` keeps the collision loop from removing it mid-animation.
    e.spinningOut = true;
    e.wrecked = true;

    // Push direction: away from the player, with some spread.
    const awayAngle = Math.atan2(e.y - scene.player.y, e.x - scene.player.x) * (180 / Math.PI);
    const pushAngle = (awayAngle + Phaser.Math.Between(-45, 45)) * (Math.PI / 180);
    const pushSpeed = Phaser.Math.Between(140, 260);
    const spinDirection = Phaser.Math.RND.pick([-1, 1]);
    const spinAmount = Phaser.Math.Between(360, 720) * spinDirection;

    // Sparks and glass at the moment of impact.
    this.emitRadial(e.x, e.y, 'spark_particle', 15, { speed: { min: 40, max: 200 }, scale: { start: 1, end: 0 }, alpha: { start: 1, end: 0 }, blendMode: 'ADD' });
    this.emitRadial(e.x, e.y, 'spark_shower', 10, { speed: { min: 150, max: 400 }, lifespan: 250, scale: { start: 0.6, end: 0 }, alpha: { start: 1, end: 0 }, gravityY: 30, blendMode: 'ADD' });
    this.emitRadial(e.x, e.y, 'debris_particle', 8, { speed: { min: 80, max: 300 }, scale: { start: 1.2, end: 0 }, alpha: { start: 1, end: 0 }, gravityY: 200, blendMode: 'NORMAL' });
    this.emitRadial(e.x, e.y, 'glass_shard', 6, { speed: { min: 100, max: 350 }, scale: { start: 0.8, end: 0 }, alpha: { start: 0.9, end: 0 }, gravityY: 200, blendMode: 'ADD' });

    // Screen flash on impact.
    scene.cameras.main.flash(80, 255, 200, 50, false);

    // Slow the car down over the spin so it slides like a real wreck.
    if (e.body && typeof e.body.setVelocity === 'function') {
      e.body.setVelocity(0, 0);
    }

    // STEP 2: Spin out and slide. The car tumbles and drifts with friction.
    scene.tweens.add({
      targets: e,
      angle: e.angle + spinAmount,
      ease: 'Sine.easeOut',
      duration: 700,
    });

    scene.tweens.add({
      targets: e,
      x: e.x + Math.cos(pushAngle) * pushSpeed * 0.35,
      y: e.y + Math.sin(pushAngle) * pushSpeed * 0.2,
      ease: 'Quad.easeOut',
      duration: 700,
      onComplete: () => {
        // Car comes to rest - now it explodes where it stopped.
        if (!e || !e.scene || e.destroyed) return;

        // STEP 3: MASSIVE FIERY EXPLOSION at the car's final position.
        this.massiveExplosion(e.x, e.y);

        // Fade the wreck out instead of popping it out of existence.
        e.setAlpha(0);
        scene.tweens.add({
          targets: e,
          alpha: 0,
          duration: 250,
          onComplete: () => {
            if (e && e.scene && !e.destroyed) e.destroy();
          },
        });

        // Remove from the active entity list.
        const idx = scene.entities.indexOf(e);
        if (idx >= 0) scene.entities.splice(idx, 1);

        // A tanker sets off nearby vehicles when it finally goes up.
        if (options.tanker) {
          // Tanker blast damages player too
          const tankerBlastRadius = 200;
          const distToPlayer = Phaser.Math.Distance.Between(scene.player.x, scene.player.y, e.x, e.y);
          if (distToPlayer < tankerBlastRadius && scene.shieldTime <= 0) {
            const dmg = Math.round(40 * (1 - distToPlayer / tankerBlastRadius));
            if (dmg > 0) this.damage(dmg);
          } else if (distToPlayer < tankerBlastRadius && scene.shieldTime > 0) {
            this.emitRadial(scene.player.x, scene.player.y, 'spark_particle', 8, { speed: { min: 40, max: 200 }, scale: { start: 1, end: 0 }, alpha: { start: 1, end: 0 }, blendMode: 'ADD' });
          }
          
          // Tanker blast wrecks nearby vehicles in a large radius
          const tankerVehicleBlastRadius = 220;
          for (const other of [...scene.entities]) {
            if (other && other.active && !other.wrecked && other.scene &&
                (other.kind === 'car' || other.kind === 'police' || other.kind === 'hard' || other.kind === 'container' || other.kind === 'debris')) {
              const dist = Phaser.Math.Distance.Between(other.x, other.y, e.x, e.y);
              if (dist < tankerVehicleBlastRadius) {
                other.wrecked = true;
                const points = wreckPoints(other.points, other.kind, scene.combo);
                scene.score += points;
                scene.carsWrecked += 1;
                this.floatText(other.x, other.y, '+' + points, '#ffcc00');
                this.wreck(other);
              }
            }
          }
          
          this.emitRadial(e.x, e.y, 'explosion_particle', 20, { speed: { min: 60, max: 250 }, scale: { start: 1.5, end: 0 }, alpha: { start: 1, end: 0 }, blendMode: 'ADD' });
          this.emitRadial(e.x, e.y, 'spark_particle', 15, { speed: { min: 40, max: 200 }, scale: { start: 1, end: 0 }, alpha: { start: 1, end: 0 }, blendMode: 'ADD' });
          scene.cameras.main.shake(200, 0.01);
        }
      },
    });

    // Scorch smoke trailing from the wreck as it spins.
    scene.time.delayedCall(180, () => {
      if (!e || !e.scene || e.destroyed) return;
      this.emitRadial(e.x, e.y, 'smoke_plume', 4, {
        speed: { min: 10, max: 40 },
        scale: { start: 1, end: 2 },
        alpha: { start: 0.4, end: 0 },
        gravityY: -60,
        blendMode: 'NORMAL',
        tint: 0x555555,
      });
    });
  }

  massiveExplosion(x, y) {
    const scene = this.scene;
    // Blast radius damage to player
    const blastRadius = 180; // px - generous radius so near-misses hurt
    const distToPlayer = Phaser.Math.Distance.Between(scene.player.x, scene.player.y, x, y);
    if (distToPlayer < blastRadius && scene.shieldTime <= 0) {
      // Damage scales with proximity - up to 35 at point-blank
      const dmg = Math.round(35 * (1 - distToPlayer / blastRadius));
      if (dmg > 0) this.damage(dmg);
    } else if (distToPlayer < blastRadius && scene.shieldTime > 0) {
      // Shield blocks blast but shows effect
      this.emitRadial(scene.player.x, scene.player.y, 'spark_particle', 8, { speed: { min: 40, max: 200 }, scale: { start: 1, end: 0 }, alpha: { start: 1, end: 0 }, blendMode: 'ADD' });
    }
    
    // Wreck nearby vehicles in blast radius
    const vehicleBlastRadius = 160; // slightly smaller than player blast radius
    for (const other of [...scene.entities]) {
      if (other && other.active && !other.wrecked && other.scene &&
          (other.kind === 'car' || other.kind === 'police' || other.kind === 'hard' || other.kind === 'container' || other.kind === 'debris')) {
        const dist = Phaser.Math.Distance.Between(other.x, other.y, x, y);
        if (dist < vehicleBlastRadius) {
          other.wrecked = true;
          // Award points for vehicles caught in blast
          const points = wreckPoints(other.points, other.kind, scene.combo);
          scene.score += points;
          scene.carsWrecked += 1;
          this.floatText(other.x, other.y, '+' + points, '#ffcc00');
          this.wreck(other);
        }
      }
    }
    
    // Big camera shake for explosion
    scene.cameras.main.shake(300, 0.02);
    
    // MASSIVE firey explosion particles
    this.emitRadial(x, y, 'explosion_particle', 40, { speed: { min: 60, max: 250 }, lifespan: 600, scale: { start: 1.5, end: 0 }, alpha: { start: 1, end: 0 }, blendMode: 'ADD' });
    this.emitRadial(x, y, 'explosion_particle_large', 20, { speed: { min: 80, max: 300 }, lifespan: 800, scale: { start: 2, end: 0 }, alpha: { start: 1, end: 0 }, blendMode: 'ADD' });
    this.emitRadial(x, y, 'explosion_particle', 30, { speed: { min: 60, max: 250 }, lifespan: 600, scale: { start: 1.5, end: 0 }, alpha: { start: 1, end: 0 }, blendMode: 'ADD' }); // Second wave
    scene.time.delayedCall(50, () => {
      this.emitRadial(x, y, 'explosion_particle_large', 15, { speed: { min: 80, max: 300 }, lifespan: 800, scale: { start: 2, end: 0 }, alpha: { start: 1, end: 0 }, blendMode: 'ADD' });
    });
    
    // Fire/ember particles
    this.emitRadial(x, y, 'spark_particle', 30, { speed: { min: 40, max: 200 }, lifespan: 400, scale: { start: 1, end: 0 }, alpha: { start: 1, end: 0 }, blendMode: 'ADD' });
    this.emitRadial(x, y, 'spark_particle_large', 20, { speed: { min: 60, max: 250 }, lifespan: 500, scale: { start: 1.5, end: 0 }, alpha: { start: 1, end: 0 }, blendMode: 'ADD' });
    this.emitRadial(x, y, 'spark_shower', 30, { speed: { min: 150, max: 400 }, lifespan: 250, scale: { start: 0.6, end: 0 }, alpha: { start: 1, end: 0 }, gravityY: 30, blendMode: 'ADD' });
    this.emitRadial(x, y, 'spark_shower_white', 20, { speed: { min: 150, max: 400 }, lifespan: 250, scale: { start: 0.6, end: 0 }, alpha: { start: 1, end: 0 }, gravityY: 30, blendMode: 'ADD' });
    
    // Rising fire particles
    this.emitRadial(x, y, 'fire_ember', 25, { speed: { min: 20, max: 100 }, speedY: { min: -100, max: -20 }, scale: { start: 1.2, end: 0 }, alpha: { start: 1, end: 0 }, gravityY: -100, blendMode: 'ADD' });
    scene.time.delayedCall(100, () => {
      this.emitRadial(x, y, 'fire_ember', 20, { speed: { min: 20, max: 100 }, speedY: { min: -100, max: -20 }, scale: { start: 1.2, end: 0 }, alpha: { start: 1, end: 0 }, gravityY: -100, blendMode: 'ADD' });
    });
    
    // Heavy debris flying outward
    this.emitRadial(x, y, 'debris_particle', 30, { speed: { min: 80, max: 300 }, scale: { start: 1.2, end: 0 }, alpha: { start: 1, end: 0 }, gravityY: 200, blendMode: 'NORMAL' });
    this.emitRadial(x, y, 'metal_shard', 20, { speed: { min: 100, max: 350 }, scale: { start: 1, end: 0 }, alpha: { start: 1, end: 0 }, gravityY: 200, blendMode: 'ADD' });
    this.emitRadial(x, y, 'glass_shard', 15, { speed: { min: 100, max: 350 }, scale: { start: 0.8, end: 0 }, alpha: { start: 0.9, end: 0 }, gravityY: 200, blendMode: 'ADD' });
    
    // Directional debris cones - more dramatic
    this.emitCone(x, y, 'debris_particle', 18, 0, 80, { speed: { min: 100, max: 300 }, scale: { start: 1.2, end: 0 }, alpha: { start: 1, end: 0 }, gravityY: 200, blendMode: 'NORMAL' });
    this.emitCone(x, y, 'metal_shard', 12, 90, 60, { speed: { min: 100, max: 350 }, scale: { start: 1, end: 0 }, alpha: { start: 1, end: 0 }, gravityY: 200, blendMode: 'ADD' });
    this.emitCone(x, y, 'debris_particle', 18, 180, 80, { speed: { min: 100, max: 300 }, scale: { start: 1.2, end: 0 }, alpha: { start: 1, end: 0 }, gravityY: 200, blendMode: 'NORMAL' });
    this.emitCone(x, y, 'metal_shard', 12, 270, 60, { speed: { min: 100, max: 350 }, scale: { start: 1, end: 0 }, alpha: { start: 1, end: 0 }, gravityY: 200, blendMode: 'ADD' });
    
    // Shockwave rings
    this.emitRing(x, y, 'shockwave_ring', 1, { scale: { start: 0.5, end: 3 }, alpha: { start: 0.8, end: 0 }, lifespan: 500, blendMode: 'ADD' });
    scene.time.delayedCall(80, () => {
      this.emitRing(x, y, 'shockwave_ring', 1, { scale: { start: 0.5, end: 3 }, alpha: { start: 0.8, end: 0 }, lifespan: 500, blendMode: 'ADD' });
    });
    
    // Thick smoke plumes rising
    this.emitRadial(x, y, 'smoke_plume', 12, { speed: { min: 10, max: 40 }, speedY: { min: -80, max: -30 }, scale: { start: 2, end: 4 }, alpha: { start: 0.5, end: 0 }, gravityY: -50, blendMode: 'NORMAL', tint: 0x444444 });
    this.emitRadial(x, y, 'black_smoke', 10, { speed: { min: 10, max: 40 }, speedY: { min: -60, max: -20 }, scale: { start: 2.5, end: 5 }, alpha: { start: 0.6, end: 0 }, gravityY: -30, blendMode: 'NORMAL' });
    scene.time.delayedCall(150, () => {
      this.emitRadial(x, y, 'smoke_plume', 8, { speed: { min: 10, max: 40 }, speedY: { min: -80, max: -30 }, scale: { start: 2, end: 4 }, alpha: { start: 0.5, end: 0 }, gravityY: -50, blendMode: 'NORMAL', tint: 0x444444 });
      this.emitRadial(x, y, 'black_smoke', 6, { speed: { min: 10, max: 40 }, speedY: { min: -60, max: -20 }, scale: { start: 2.5, end: 5 }, alpha: { start: 0.6, end: 0 }, gravityY: -30, blendMode: 'NORMAL' });
    });
    
    // Screen flashes - intense fire colors
    scene.cameras.main.flash(120, 255, 100, 0, false);
    scene.time.delayedCall(60, () => {
      scene.cameras.main.flash(100, 255, 200, 50, false);
    });
    scene.time.delayedCall(120, () => {
      scene.cameras.main.flash(80, 255, 255, 200, false);
    });
    
    // Secondary explosions around the main one
    for (let i = 0; i < 4; i++) {
      const angle = (i / 4) * Math.PI * 2;
      const dist = Phaser.Math.Between(30, 60);
      const sx = x + Math.cos(angle) * dist;
      const sy = y + Math.sin(angle) * dist;
      scene.time.delayedCall(100 + i * 80, () => {
        if (scene.scene && scene.active) {
          this.emitRadial(sx, sy, 'explosion_particle', 12, { speed: { min: 60, max: 250 }, lifespan: 600, scale: { start: 1.5, end: 0 }, alpha: { start: 1, end: 0 }, blendMode: 'ADD' });
          this.emitRadial(sx, sy, 'spark_particle', 8, { speed: { min: 40, max: 200 }, lifespan: 400, scale: { start: 1, end: 0 }, alpha: { start: 1, end: 0 }, blendMode: 'ADD' });
          this.emitRadial(sx, sy, 'smoke_plume', 4, { speed: { min: 10, max: 40 }, speedY: { min: -80, max: -30 }, scale: { start: 2, end: 4 }, alpha: { start: 0.5, end: 0 }, gravityY: -50, blendMode: 'NORMAL', tint: 0x444444 });
        }
      });
    }
  }

  collect(e) {
    const scene = this.scene;
    if (!e || e.collected) return;
    e.collected = true;
    // Capture values BEFORE destroying (destroy() clears properties)
    const power = e.power;
    const x = e.x || (scene.player ? scene.player.x : W / 2);
    const y = e.y || (scene.player ? scene.player.y : H / 2);
    // Destroy the powerup entity immediately to prevent freeze
    if (e.scene && !e.destroyed) {
      try { e.destroy(); } catch (_) {}
    }

    const applyPower = (pType) => {
      const map = {
        fuel: () => {
          scene.health = Math.min(100, scene.health + 25);
          this.floatText(x, y, '+25 HP', '#66ff88');
        },
        wrench: () => {
          scene.health = 100;
          this.floatText(x, y, 'REPAIRED', '#66ff88');
        },
        shield: () => {
          scene.shieldTime = 5;
          this.floatText(x, y, 'SHIELD', '#66ccff');
        },
        nitro: () => {
          scene.nitroCharge = 1;
          this.floatText(x, y, 'NITRO', '#ff8800');
        },
        coin: () => {
          scene.score += COIN_POINTS;
          this.floatText(x, y, '+' + COIN_POINTS, '#ffdd00');
          scene.dailyProgress.coins += 1;
          // Animated coin sprite
          const coinAnim = scene.add.sprite(x, y, 'coin_0').setDepth(30).setScale(1.5);
          scene.tweens.add({
            targets: coinAnim,
            angle: 720,
            scale: 0,
            alpha: 0,
            duration: 600,
            ease: 'Back.out',
            onUpdate: () => {
              const frame = Math.floor((coinAnim.angle / 720) * 8) % 8;
              if (scene.textures.exists(`coin_${frame}`)) {
                coinAnim.setTexture(`coin_${frame}`);
              }
            },
            onComplete: () => coinAnim.destroy(),
          });
        },
        drone: () => {
          // Drone air-carrier drops a random bonus
          const drops = ['fuel', 'shield', 'nitro', 'wrench', 'coin'];
          const drop = Phaser.Math.RND.pick(drops);
          this.emitRadial(x, y, 'spark_particle', 12, { speed: { min: 40, max: 200 }, scale: { start: 1, end: 0 }, alpha: { start: 1, end: 0 }, blendMode: 'ADD' });
          applyPower(drop);
        },
      };

      map[pType]?.();
      scene.game.audioManager?.play(pType === 'coin' ? 'coin' : 'powerup');

      if (scene.analytics) {
        scene.analytics.trackPowerup(pType);
      }
    };

    applyPower(power);

    if (typeof e.destroy === 'function') {
      e.destroy();
    }
  }

  damage(amount) {
    const scene = this.scene;
    if (scene.shieldTime > 0) {
      amount *= 0.33;
    }
    const hadFullHealth = scene.health === 100;
    scene.health -= amount;
    scene.health = Math.max(0, scene.health);
    // If we had full health and now don't, perfect run is broken
    if (hadFullHealth && scene.health < 100) scene.dailyPerfectMaintained = false;
    this.floatText(scene.player.x, scene.player.y - 30, '-' + amount, '#ff4444');
    scene.player.setTint(0xff6666);
    scene.time.delayedCall(120, () => {
      if (scene.shieldTime <= 0) scene.player.clearTint();
    });
    
    // Screen effects on damage
    const hpRatio = scene.health / 100;
    if (hpRatio < 0.3) {
      // Vignette pulse
      scene.cameras.main.flash(200, 255, 0, 0, false);
      scene.time.timeScale = 0.5;
      scene.time.delayedCall(80, () => { scene.time.timeScale = 1; });
    } else {
      scene.cameras.main.flash(100, 255, 100, 50, false);
      scene.time.timeScale = 0.7;
      scene.time.delayedCall(40, () => { scene.time.timeScale = 1; });
    }
    scene.cameras.main.shake(150, 0.006);

    if (scene.health <= 0) scene.gameOver();
  }

  emitRadial(x, y, key, count, overrides = {}) {
    const scene = this.scene;
    const presets = {
      explosion_particle: { lifespan: 700, speed: { min: 90, max: 280 }, scale: { start: 1.6, end: 0 }, alpha: { start: 1, end: 0 }, blendMode: 'ADD' },
      explosion_particle_large: { lifespan: 900, speed: { min: 70, max: 240 }, scale: { start: 2.4, end: 0 }, alpha: { start: 1, end: 0 }, blendMode: 'ADD' },
      spark_particle: { lifespan: 450, speed: { min: 80, max: 260 }, scale: { start: 1, end: 0 }, alpha: { start: 1, end: 0 }, blendMode: 'ADD', gravityY: 40 },
      spark_particle_large: { lifespan: 550, speed: { min: 90, max: 300 }, scale: { start: 1.6, end: 0 }, alpha: { start: 1, end: 0 }, blendMode: 'ADD', gravityY: 30 },
      spark_shower: { lifespan: 400, speed: { min: 140, max: 420 }, scale: { start: 0.7, end: 0 }, alpha: { start: 1, end: 0 }, blendMode: 'ADD', gravityY: 60 },
      spark_shower_white: { lifespan: 400, speed: { min: 160, max: 480 }, scale: { start: 0.8, end: 0 }, alpha: { start: 1, end: 0 }, blendMode: 'ADD', gravityY: 50 },
      debris_particle: { lifespan: 900, speed: { min: 70, max: 240 }, scale: { start: 1.2, end: 0.2 }, alpha: { start: 1, end: 0 }, blendMode: 'NORMAL', gravityY: 180, rotate: { min: -360, max: 360 } },
      metal_shard: { lifespan: 1000, speed: { min: 120, max: 380 }, scale: { start: 1, end: 0.2 }, alpha: { start: 1, end: 0 }, blendMode: 'ADD', gravityY: 160, rotate: { min: -720, max: 720 } },
      glass_shard: { lifespan: 700, speed: { min: 100, max: 340 }, scale: { start: 0.8, end: 0 }, alpha: { start: 0.9, end: 0 }, blendMode: 'ADD', gravityY: 200, rotate: { min: -720, max: 720 } },
      fire_ember: { lifespan: 900, speed: { min: 30, max: 140 }, scale: { start: 1.3, end: 0 }, alpha: { start: 1, end: 0 }, blendMode: 'ADD', gravityY: -90 },
      smoke_plume: { lifespan: 1400, speed: { min: 15, max: 55 }, scale: { start: 1.4, end: 3.2 }, alpha: { start: 0.55, end: 0 }, blendMode: 'NORMAL', gravityY: -70 },
      black_smoke: { lifespan: 1600, speed: { min: 10, max: 40 }, scale: { start: 1.8, end: 4 }, alpha: { start: 0.6, end: 0 }, blendMode: 'NORMAL', gravityY: -50, tint: 0x222222 },
      dust_particle: { lifespan: 500, speed: { min: 40, max: 160 }, scale: { start: 1, end: 0 }, alpha: { start: 0.8, end: 0 }, blendMode: 'NORMAL' },
      smoke_particle: { lifespan: 800, speed: { min: 20, max: 70 }, scale: { start: 1.2, end: 2.4 }, alpha: { start: 0.45, end: 0 }, blendMode: 'NORMAL', gravityY: -40 },
      tire_smoke: { lifespan: 600, speed: { min: 20, max: 70 }, scale: { start: 0.8, end: 1.6 }, alpha: { start: 0.5, end: 0 }, blendMode: 'NORMAL', gravityY: -25 },
      puddle_ripple: { lifespan: 450, speed: { min: 8, max: 24 }, scale: { start: 0.4, end: 1.4 }, alpha: { start: 0.7, end: 0 }, blendMode: 'NORMAL', tint: 0xaaddff },
      shockwave_ring: { lifespan: 500, speed: { min: 0, max: 0 }, scale: { start: 0.4, end: 3.2 }, alpha: { start: 0.85, end: 0 }, blendMode: 'ADD' },
    };
    const base = presets[key] || { lifespan: 500, speed: { min: 60, max: 200 }, scale: { start: 1, end: 0 }, alpha: { start: 1, end: 0 }, blendMode: 'ADD' };
    // Shallow copy the preset first so overrides never mutate the shared table.
    const p = Object.assign({}, base, overrides);
    const n = Math.max(1, count || 1);

    // A speedY override would pin particles to a vertical axis and break the
    // 360 spread. Convert it into an upward gravity bias instead so the
    // emission stays omnidirectional while smoke and embers still rise.
    let gravityY = p.gravityY || 0;
    if (p.speedY) {
      // Convert the vertical velocity bias into gravity so the particle keeps
      // moving along that axis while still spreading over the full circle.
      const bias = (p.speedY.min + p.speedY.max) / 2;
      gravityY = bias * 4;
      delete p.speedY;
    }
    delete p.speedX;

    // Full circle by default; emitCone narrows it via an angle override.
    const angle = p.angle || { min: 0, max: 360 };
    const emitter = scene.add.particles(x, y, key, {
      lifespan: p.lifespan,
      speed: p.speed,
      angle: angle,
      scale: p.scale,
      alpha: p.alpha || { start: 1, end: 0 },
      gravityY: gravityY,
      rotate: p.rotate,
      blendMode: p.blendMode || 'ADD',
      tint: p.tint,
      emitting: false,
    });
    // Depth must be set on the emitter, not in the config block.
    emitter.setDepth(25).setScrollFactor(0);
    emitter.explode(n);
    // Free the emitter once its particles have died off.
    scene.time.delayedCall((p.lifespan || 600) + 250, () => {
      if (emitter && emitter.scene) emitter.destroy();
    });
    return emitter;
  }

  emitRing(x, y, key, count) {
    const scene = this.scene;
    return this.emitRadial(x, y, key, Math.max(1, count || 1), {
      speed: { min: 0, max: 0 },
      scale: { start: 0.3, end: 3.4 },
      alpha: { start: 0.9, end: 0 },
      lifespan: 520,
      gravityY: 0,
      blendMode: 'ADD',
    });
  }

  emitCone(x, y, key, count, centerAngleDeg, spreadDeg) {
    const scene = this.scene;
    const half = (spreadDeg || 40) / 2;
    return this.emitRadial(x, y, key, count, {
      angle: { min: (centerAngleDeg || 0) - half, max: (centerAngleDeg || 0) + half },
    });
  }

  burst(x, y, key, count) {
    const scene = this.scene;
    this.emitRadial(x, y, key, count);
  }

  burstCone(x, y, key, count, centerAngleDeg, spreadDeg) {
    const scene = this.scene;
    this.emitCone(x, y, key, count, centerAngleDeg, spreadDeg);
  }

  floatText(x, y, msg, color) {
    const scene = this.scene;
    const t = scene.add.text(x, y, msg, {
      fontFamily: 'Impact, Arial Black, sans-serif', fontSize: '18px', color,
      stroke: '#000', strokeThickness: 3,
    }).setOrigin(0.5).setDepth(30);
    scene.tweens.add({
      targets: t, y: y - 36, alpha: 0, duration: 700,
      onComplete: () => t.destroy(),
    });
  }
}
