import Phaser from 'phaser';
import { W, H } from '../constants.js';

// HUD & pause system for GameScene: score/level/combo/speed text, speed &
// nitro bars, health bar, daily-challenge panel, distance label, banner,
// damage vignette, pause overlay, and the 3-2-1-GO countdown.
// Element references are stored on the scene (scene.scoreText, scene.banner,
// ...) so the other systems can reach them without coupling.
export default class Hud {
  constructor(scene) {
    this.scene = scene;
  }

  createHud() {
    const scene = this.scene;
    const hud = (obj) => obj.setScrollFactor(0).setDepth(50);
    
    // Top HUD bar with gradient background
    const topBg = scene.add.graphics();
    topBg.fillGradientStyle(0x0a1018, 0x0a1018, 0x141820, 0x141820, 1);
    topBg.fillRect(0, 0, W, 52);
    hud(topBg);
    // Top border accent
    const topAccent = scene.add.graphics();
    topAccent.lineStyle(2, 0xffcc00, 0.6);
    topAccent.lineBetween(0, 52, W, 52);
    hud(topAccent);
    
    scene.scoreText = hud(scene.add.text(16, 6, 'SCORE', {
      fontFamily: 'Impact, Arial Black, sans-serif', fontSize: '11px', color: '#88aaaa',
      letterSpacing: 1,
    }));
    scene.scoreValue = hud(scene.add.text(16, 20, '0', {
      fontFamily: 'Impact, Arial Black, sans-serif', fontSize: '26px', color: '#ffcc00',
      stroke: '#000000', strokeThickness: 2,
    }));
    
    // Center: Level + Combo
    scene.levelText = hud(scene.add.text(W / 2, 6, 'LEVEL 1', {
      fontFamily: 'Impact, Arial Black, sans-serif', fontSize: '14px', color: '#ff8844',
      stroke: '#000000', strokeThickness: 2,
    }).setOrigin(0.5));
    scene.comboText = hud(scene.add.text(W / 2, 26, '', {
      fontFamily: 'Impact, Arial Black, sans-serif', fontSize: '22px', color: '#ffcc00',
      stroke: '#000000', strokeThickness: 3,
    }).setOrigin(0.5));
    
    // Right: Speed
    scene.speedText = hud(scene.add.text(W - 16, 6, '0 MPH', {
      fontFamily: 'Arial, sans-serif', fontSize: '12px', color: '#88aaaa',
    }).setOrigin(1, 0));
    scene.speedBar = hud(scene.add.rectangle(W - 16, 26, 160, 6, 0x1a1a2a).setOrigin(1, 0.5));
    scene.speedBar.setStrokeStyle(1, 0x333355);
    scene.speedFill = hud(scene.add.rectangle(W - 176, 26, 160, 6, 0x44ddff).setOrigin(0, 0.5));
    const speedMask = scene.add.graphics().fillRect(W - 176, 23, 160, 6);
    scene.speedFill.setMask(speedMask.createGeometryMask());
    
    // Bottom HUD bar - unified height and vertical alignment
    const barH = 50;
    const hudY = H - barH / 2; // y = 425: exact vertical center for all bottom HUD elements
    const botBg = scene.add.graphics();
    botBg.fillGradientStyle(0x141820, 0x141820, 0x0a1018, 0x0a1018, 1);
    botBg.fillRect(0, H - barH, W, barH);
    hud(botBg);

    const botAccent = scene.add.graphics();
    botAccent.lineStyle(2, 0xffcc00, 0.6);
    botAccent.lineBetween(0, H - barH, W, H - barH);
    hud(botAccent);
    
    // 1. Health meter (left) - aligned vertically to hudY
    hud(scene.add.image(22, hudY, 'heart').setDisplaySize(18, 18));
    scene.hpBarW = 120;
    scene.hpBar = hud(scene.add.rectangle(42, hudY, scene.hpBarW, 12, 0x1a0a0a).setOrigin(0, 0.5));
    scene.hpBar.setStrokeStyle(1, 0x442222);
    scene.hpFill = hud(scene.add.rectangle(42, hudY, scene.hpBarW, 12, 0xff3333).setOrigin(0, 0.5));
    scene.hpText = hud(scene.add.text(42 + scene.hpBarW + 8, hudY, '100', { 
      fontFamily: 'Impact, Arial Black, sans-serif', fontSize: '15px', color: '#ffffff',
      stroke: '#000000', strokeThickness: 2,
    }).setOrigin(0, 0.5));
    
    // 2. Nitro meter (center-left) - aligned vertically to hudY
    hud(scene.add.image(216, hudY, 'nitro').setDisplaySize(18, 18));
    scene.nitroBarW = 110;
    scene.nitroBar = hud(scene.add.rectangle(234, hudY, scene.nitroBarW, 12, 0x1a1400).setOrigin(0, 0.5));
    scene.nitroBar.setStrokeStyle(1, 0x443300);
    scene.nitroFill = hud(scene.add.rectangle(234, hudY, scene.nitroBarW, 12, 0xff8800).setOrigin(0, 0.5));
    scene.nitroText = hud(scene.add.text(234 + scene.nitroBarW + 8, hudY, 'NITRO', {
      fontFamily: 'Impact, Arial Black, sans-serif', fontSize: '13px', color: '#ffaa44',
      stroke: '#000000', strokeThickness: 2,
    }).setOrigin(0, 0.5));
    
    // 3. Daily challenge box (center-right) - completely within bottom HUD border
    scene.dailyContainer = hud(scene.add.container(510, hudY).setDepth(50));
    scene.dailyBg = scene.add.rectangle(0, 0, 210, 30, 0x0a1424, 0.85);
    scene.dailyBg.setStrokeStyle(1, 0x336699);
    scene.dailyText = scene.add.text(0, 0, '', {
      fontFamily: 'Arial, sans-serif', fontSize: '10px', color: '#88ccff',
      wordWrap: { width: 200 },
      align: 'center',
    }).setOrigin(0.5);
    scene.dailyContainer.add([scene.dailyBg, scene.dailyText]);
    
    // 4. Distance (far right) - aligned vertically to hudY
    scene.distLabel = hud(scene.add.text(784, hudY - 10, 'DISTANCE', {
      fontFamily: 'Arial, sans-serif', fontSize: '9px', fontWeight: 'bold', color: '#88aaaa',
      letterSpacing: 1,
    }).setOrigin(1, 0.5));
    scene.distText = hud(scene.add.text(784, hudY + 7, '0m', {
      fontFamily: 'Impact, Arial Black, sans-serif', fontSize: '16px', color: '#ffcc00',
    }).setOrigin(1, 0.5));

    scene.banner = hud(scene.add.text(W / 2, H / 2, '', {
      fontFamily: 'Impact, Arial Black, sans-serif', fontSize: '72px', color: '#ffffff',
      stroke: '#000000', strokeThickness: 8,
    }).setOrigin(0.5));
    
    // Screen edge damage vignette
    scene.damageVignette = scene.add.graphics();
    hud(scene.damageVignette);
  }

  createPause() {
    const scene = this.scene;
    scene.pauseLayer = scene.add.container(0, 0).setDepth(80).setVisible(false);
    const dim = scene.add.rectangle(W / 2, H / 2, W, H, 0x000000, 0.65);
    const title = scene.add.text(W / 2, 150, 'PAUSED', {
      fontFamily: 'Impact, Arial Black, sans-serif', fontSize: '54px', color: '#ffcc00',
    }).setOrigin(0.5);
    const resume = this.makeMenuButton(W / 2, 230, 'RESUME', () => this.togglePause());
    const quit = this.makeMenuButton(W / 2, 290, 'QUIT', () => {
      scene.game.audioManager?.stopEngine();
      scene.scene.start('MenuScene');
    });
    scene.pauseLayer.add([dim, title, resume, quit]);
  }

  makeMenuButton(x, y, label, cb) {
    const scene = this.scene;
    const c = scene.add.container(x, y);
    const bg = scene.add.rectangle(0, 0, 180, 42, 0xff4400).setInteractive({ useHandCursor: true });
    const t = scene.add.text(0, 0, label, {
      fontFamily: 'Impact, Arial Black, sans-serif', fontSize: '20px', color: '#fff',
    }).setOrigin(0.5);
    bg.on('pointerdown', cb);
    c.add([bg, t]);
    return c;
  }

  startCountdown() {
    const scene = this.scene;
    const steps = ['3', '2', '1', 'GO!'];
    let i = 0;
    const tick = () => {
      scene.banner.setText(steps[i]);
      scene.banner.setScale(0.6);
      scene.tweens.add({ targets: scene.banner, scale: 1.15, duration: 280, yoyo: true });
      if (scene.game.audioManager) {
        scene.game.audioManager.resume();
        scene.game.audioManager.play(i === 3 ? 'go' : 'countdown');
      }
      i += 1;
      if (i < steps.length) {
        scene.time.delayedCall(700, tick);
      } else {
        scene.time.delayedCall(500, () => {
          scene.banner.setText('');
          scene.started = true;
          scene.game.audioManager?.startEngine();
        });
      }
    };
    tick();
  }

  togglePause() {
    const scene = this.scene;
    scene.paused = !scene.paused;
    scene.pauseLayer.setVisible(scene.paused);
    scene.physics.world.isPaused = scene.paused;
    if (scene.paused) scene.game.audioManager?.setEngineSuspended(true);
    else if (scene.started) scene.game.audioManager?.setEngineSuspended(false);
  }

  updateHud() {
    const scene = this.scene;
    scene.scoreValue.setText(Math.floor(scene.score).toLocaleString());
    const mph = Math.round(scene.speed * 0.28);
    scene.speedText.setText(mph + ' MPH');
    const speedRatio = Phaser.Math.Clamp((scene.speed - scene.minSpeed) / (scene.maxSpeed - scene.minSpeed), 0, 1);
    scene.speedFill.width = 160 * speedRatio;
    // Update the existing mask graphics instead of creating a new one every frame (memory leak)
    if (!scene.speedMask) {
      scene.speedMask = scene.make.graphics({ x: 0, y: 0 }, false);
      scene.speedFill.setMask(scene.speedMask.createGeometryMask());
    }
    scene.speedMask.clear();
    scene.speedMask.fillRect(W - 176, 23, 160 * speedRatio, 6);
    
    const hp = Math.max(0, scene.health) / 100;
    scene.hpFill.width = (scene.hpBarW || 120) * hp;
    scene.hpFill.fillColor = hp > 0.4 ? 0xff3333 : (hp > 0.2 ? 0xffaa00 : 0xff2200);
    scene.hpText.setText(Math.max(0, Math.ceil(scene.health)).toString());
    
    // Damage vignette
    scene.damageVignette.clear();
    if (hp < 0.3) {
      const alpha = (0.3 - hp) * 0.8;
      scene.damageVignette.fillStyle(0xff0000, alpha);
      scene.damageVignette.fillRect(0, 0, W, H);
      scene.damageVignette.fillStyle(0xff0000, alpha * 0.5);
      scene.damageVignette.fillRect(0, 0, W, H);
    }
    
    const nitroRatio = Phaser.Math.Clamp(scene.nitroCharge, 0, 1);
    scene.nitroFill.width = (scene.nitroBarW || 110) * nitroRatio;
    if (nitroRatio >= 1) {
      scene.nitroFill.fillColor = 0xffff00;
      if (scene.nitroText) {
        scene.nitroText.setText('READY!');
        scene.nitroText.setColor('#ffff44');
      }
    } else {
      scene.nitroFill.fillColor = 0xff8800;
      if (scene.nitroText) {
        scene.nitroText.setText('NITRO');
        scene.nitroText.setColor('#ffaa44');
      }
    }
    
    scene.levelText.setText('LEVEL ' + scene.level);
    if (scene.combo <= 1 && scene.comboTimer <= 0) {
      scene.comboText.setText('');
    } else {
      scene.comboText.setText('x' + scene.combo + ' COMBO!');
    }
    
    // Daily challenge - better formatted
    if (!scene.dailyCompleted) {
      scene.dailyText.setText(scene.getDailyDisplay());
      scene.dailyBg.fillColor = 0x0a1424;
      scene.dailyBg.setStrokeStyle(1, 0x336699);
    } else {
      scene.dailyText.setText('✓ DAILY COMPLETE! +5000');
      scene.dailyBg.fillColor = 0x0a240a;
      scene.dailyBg.setStrokeStyle(1, 0x339933);
    }
    
    scene.distText.setText(Math.floor(scene.distance).toLocaleString() + 'm');
  }

  flashBanner(msg) {
    const scene = this.scene;
    if (!scene.banner || !scene.banner.scene) return;
    scene.banner.setText(msg);
    scene.banner.setAlpha(1);
    scene.time.delayedCall(900, () => {
      if (scene.banner && scene.banner.scene) scene.banner.setText('');
    });
  }
}
