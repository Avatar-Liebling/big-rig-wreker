import Phaser from 'phaser';
import { getDailySeed, generateDailyGoals } from '../utils/dailyGoals.js';
import {
  DAILY_CHALLENGE_BONUS,
  SCORE_MILESTONES,
  DISTANCE_MILESTONES,
  levelForScore,
  distanceScore,
  nextCombo,
} from '../utils/scoring.js';
import { W, H, ROAD_LEFT, ROAD_RIGHT, ROAD_W, LANES, CHECKPOINTS, STARTING_VEHICLE } from '../constants.js';
import Hud from '../systems/Hud.js';
import Spawner from '../systems/Spawner.js';
import BossAI from '../systems/BossAI.js';
import CollisionSystem from '../systems/CollisionSystem.js';

export default class GameScene extends Phaser.Scene {
  constructor() {
    super({ key: 'GameScene' });
  }

  create() {
    this.cameras.main.setBackgroundColor('#0c1016');
    this.physics.world.setBounds(0, -400, W, H + 800);

    this.score = 0;
    this.health = 100;
    this.speed = 220;
    this.maxSpeed = 420;
    this.minSpeed = 140;
    this.distance = 0;
    this.level = 1;
    this.combo = 1;
    this.maxCombo = 1;
    this.carsWrecked = 0;
    this.nitroCharge = 0;
    this.nitroActive = 0;
    this.shieldTime = 0;
    this.comboTimer = 0;
    this.paused = false;
    this.started = false;
    this.rain = false;
    this.rainTimer = 12;
    this.spawnTimer = 0;
    this.obstacleTimer = 1.4;
    this.powerTimer = 4;
    this.policeTimer = 18;
    this.scroll = 0;
    this.entities = [];
    
    // New: boss battle state
    this.bossActive = false;
    this.boss = null;
    this.bossHealth = 0;
    this.bossMaxHealth = 0;
    this.bossSpawnedAt = 0;
    
    // New: daily challenge
    this.dailySeed = getDailySeed();
    this.dailyCompleted = false;
    this.dailyGoals = this.generateDailyGoals();
    this.dailyProgress = { wrecks: 0, distance: 0, combo: 0, coins: 0, perfect: false };
    // Track whether perfect was maintained throughout the run; reset when health drops.
    this.dailyPerfectMaintained = true;
    
    // New: new vehicle types
    this.carTypes = ['car_red', 'car_blue', 'car_green', 'car_yellow', 'car_white', 'motorcycle', 'pickup', 'bus', 'sports_low', 'ambulance', 'firetruck', 'tanker'];
    
    // Vehicle upgrade system - checkpoint-based
    this.currentVehicleTier = -1; // -1 means starting vehicle (pickup)
    this.checkpoints = CHECKPOINTS;
    this.nextCheckpoint = this.checkpoints[0]; // First upgrade is at index 0
    this.vehicleUpgradePending = false;
    
    // Boss chase behavior
    this.bossChaseMode = false;
    this.bossChaseTimer = 0;
    this.bossRetreating = false;
    this.bossMaxAttacks = 0;
    this.bossAttackCount = 0;
    this.bossQueued = false;
    this.bossRamCooldown = 0;
    
    // Distance-based speed progression
    this.distanceSpeedBonus = 0;
    this.lastSpeedBonusDistance = 0;
    
    // Reward system
    this.totalScoreEarned = 0;
    this.levelUpRewards = [];
    
    // Analytics reference
    this.analytics = this.game.analytics;
    // Subsystems (see src/systems/)
    this.hud = new Hud(this);
    this.collision = new CollisionSystem(this);
    this.spawner = new Spawner(this);
    this.bossAI = new BossAI(this);

    this.cursors = this.input.keyboard.createCursorKeys();
    this.keys = this.input.keyboard.addKeys({
      W: Phaser.Input.Keyboard.KeyCodes.W,
      A: Phaser.Input.Keyboard.KeyCodes.A,
      S: Phaser.Input.Keyboard.KeyCodes.S,
      D: Phaser.Input.Keyboard.KeyCodes.D,
      SPACE: Phaser.Input.Keyboard.KeyCodes.SPACE,
      ESC: Phaser.Input.Keyboard.KeyCodes.ESC,
    });

    this.drawWorld();
    this.createPlayer();
    this.hud.createHud();
    this.hud.createPause();
    this.hud.startCountdown();

    // Notify analytics
    if (this.analytics) {
      this.analytics.trackGameStart('normal');
    }

    this.input.keyboard.on('keydown-ESC', () => {
      if (!this.started || this.health <= 0) return;
      this.hud.togglePause();
    });
  }

  drawWorld() {
    this.shoulders = [];
    this.buildings = [];
    this.trees = [];
    this.roadMarks = [];

    for (let i = 0; i < 4; i++) {
      const y = i * 200 - 200;
      this.shoulders.push(this.add.rectangle(100, y, 200, 220, 0x1b2420));
      this.shoulders.push(this.add.rectangle(700, y, 200, 220, 0x1b2420));
      const leftB = this.add.image(70, y, 'building_' + (1 + (i % 3))).setDisplaySize(90, 120);
      const rightB = this.add.image(730, y + 40, 'building_' + (1 + ((i + 1) % 3))).setDisplaySize(100, 140);
      this.buildings.push(leftB, rightB);
      const tree = this.add.image(150, y + 80, 'tree').setDisplaySize(36, 36);
      const tree2 = this.add.image(650, y + 30, 'tree').setDisplaySize(32, 32);
      this.trees.push(tree, tree2);
    }

    // Textured asphalt (seamless 400x600 tile; lane dashes drawn below)
    this.road = this.add.tileSprite(W / 2, H / 2, ROAD_W, H + 40, 'road_game').setDepth(1);
    // Texture px per screen px: the 600px-tall texture is displayed at (H+40)px,
    // so scrolling the surface by S screen px means S*roadTexScale texture px.
    this.roadTexScale = this.textures.get('road_game').height / this.road.height;
    this.shoulderL = this.add.rectangle(ROAD_LEFT - 18, H / 2, 28, H + 40, 0x3a3f46).setDepth(1);
    this.shoulderR = this.add.rectangle(ROAD_RIGHT + 18, H / 2, 28, H + 40, 0x3a3f46).setDepth(1);

    for (let i = 0; i < 10; i++) {
      const y = i * 70 - 80;
      this.roadMarks.push(this.add.rectangle(LANES[1] - 40, y, 6, 28, 0xf2d24b).setDepth(2));
      this.roadMarks.push(this.add.rectangle(LANES[2] - 8, y, 6, 28, 0xf2d24b).setDepth(2));
      this.roadMarks.push(this.add.rectangle(LANES[3] + 24, y, 6, 28, 0xf2d24b).setDepth(2));
    }

    this.rainLayer = this.add.rectangle(W / 2, H / 2, W, H, 0x0a1424, 0).setDepth(40);
    this.rainEmitter = this.add.particles(0, 0, 'rain_drop', {
      x: { min: 0, max: W },
      y: -20,
      lifespan: 700,
      speedY: { min: 420, max: 700 },
      speedX: { min: -40, max: 20 },
      quantity: 3,
      frequency: 40,
      alpha: { start: 0.45, end: 0.05 },
      emitting: false,
    }).setDepth(41);
  }

  createPlayer() {
    // Start with pickup truck (no trailer)
    const startVehicle = STARTING_VEHICLE;
    this.player = this.physics.add.sprite(LANES[2], 340, startVehicle.vehicle);
    this.player.setDisplaySize(...startVehicle.size);
    this.player.setAngle(-90);
    this.player.setDepth(10);
    // Physics body for collision - pickup is smaller
    // Visual: 65 tall x 35 wide at -90 deg. Body should cover full visual height.
    // Visual top = player.y - 32.5 = 307.5, Visual bottom = player.y + 32.5 = 372.5
    // Body height 65 (full visual height), offset -32.5 puts top at 307.5 (visual top/cab)
    this.player.body.setSize(35, 65);  // width=visual width, height=full visual height
    this.player.body.setOffset(0, -32.5);  // shift body up to match visual top (cab)
    this.player.setCollideWorldBounds(true);

    this.trailer = this.add.image(this.player.x, this.player.y + 50, 'trailer');
    this.trailer.setDisplaySize(78, 40);
    this.trailer.setAngle(-90);
    this.trailer.setDepth(9);
    this.trailer.setVisible(false); // No trailer for pickup
    
    // Collision bounds for player + trailer (used for precise collision)
    // Player bounds: match physics body for accurate collision
    this.playerBounds = { width: 35, height: 65 };
    this.trailerBounds = { width: 0, height: 0 };

    // Enhanced exhaust with multiple layers - MORE VISIBLE
    this.exhaust = this.add.particles(0, 0, 'smoke_particle', {
      lifespan: { min: 400, max: 800 },
      speed: { min: 15, max: 50 },
      speedY: { min: 20, max: 60 },
      scale: { start: 0.8, end: 0 },
      alpha: { start: 0.6, end: 0 },
      frequency: 30,
      rotate: { min: 0, max: 360 },
      gravityY: -20,
    }).setDepth(20).setScrollFactor(0);
    
    // Heat shimmer above exhaust (rising heat distortion) - MORE VISIBLE
    this.heatShimmer = this.add.particles(0, 0, 'heat_shimmer', {
      lifespan: { min: 200, max: 400 },
      speedY: { min: -30, max: -10 },
      scale: { start: 0.7, end: 0 },
      alpha: { start: 0.5, end: 0 },
      frequency: 50,
      rotate: { min: -5, max: 5 },
      gravityY: -20,
    }).setDepth(20).setScrollFactor(0);
    
    // Second exhaust layer - darker smoke
    this.exhaust2 = this.add.particles(0, 0, 'smoke_particle', {
      lifespan: { min: 600, max: 1000 },
      speed: { min: 5, max: 25 },
      speedY: { min: 10, max: 40 },
      scale: { start: 1.0, end: 0 },
      alpha: { start: 0.4, end: 0 },
      frequency: 20,
      tint: 0x111111,
      gravityY: -10,
    }).setDepth(19).setScrollFactor(0);

    // Tire smoke emitters (one per rear wheel) - for burnouts/drifts - MORE VISIBLE
    this.tireSmokeL = this.add.particles(0, 0, 'tire_smoke', {
      lifespan: { min: 500, max: 1000 },
      speedX: { min: -20, max: 20 },
      speedY: { min: 10, max: 40 },
      scale: { start: 1.0, end: 1.8 },
      alpha: { start: 0.5, end: 0 },
      frequency: 20,
      emitting: false,
      gravityY: -30,
      rotate: { min: 0, max: 360 },
    }).setDepth(20).setScrollFactor(0);
    
    this.tireSmokeR = this.add.particles(0, 0, 'tire_smoke', {
      lifespan: { min: 500, max: 1000 },
      speedX: { min: -20, max: 20 },
      speedY: { min: 10, max: 40 },
      scale: { start: 1.0, end: 1.8 },
      alpha: { start: 0.5, end: 0 },
      frequency: 20,
      emitting: false,
      gravityY: -30,
      rotate: { min: 0, max: 360 },
    }).setDepth(20).setScrollFactor(0);

    // Road spray (wet road kick-up behind tires) - MORE VISIBLE
    this.roadSprayL = this.add.particles(0, 0, 'puddle_ripple', {
      lifespan: { min: 200, max: 400 },
      speedX: { min: -30, max: 30 },
      speedY: { min: 80, max: 150 },
      scale: { start: 0.6, end: 0 },
      alpha: { start: 0.7, end: 0 },
      frequency: 20,
      emitting: false,
      gravityY: 40,
      tint: 0xAADDFF,
    }).setDepth(20).setScrollFactor(0);
    
    this.roadSprayR = this.add.particles(0, 0, 'puddle_ripple', {
      lifespan: { min: 200, max: 400 },
      speedX: { min: -30, max: 30 },
      speedY: { min: 80, max: 150 },
      scale: { start: 0.6, end: 0 },
      alpha: { start: 0.7, end: 0 },
      frequency: 20,
      emitting: false,
      gravityY: 40,
      tint: 0xAADDFF,
    }).setDepth(20).setScrollFactor(0);

    this.flames = this.add.particles(0, 0, 'spark_particle', {
      lifespan: { min: 150, max: 300 },
      speedY: { min: 100, max: 220 },
      speedX: { min: -30, max: 30 },
      scale: { start: 1.2, end: 0 },
      tint: [0xffaa00, 0xff4400, 0xffff88, 0xff6600],
      frequency: 20,
      emitting: false,
      blendMode: 'ADD',
      gravityY: -50,
    }).setDepth(22).setScrollFactor(0);

    // Nitro flames (separate, more intense) - MORE VISIBLE
    this.nitroFlames = this.add.particles(0, 0, 'nitro_flame', {
      lifespan: { min: 100, max: 200 },
      speedY: { min: 200, max: 350 },
      scale: { start: 0.7, end: 0 },
      frequency: 15,
      emitting: false,
      blendMode: 'ADD',
      gravityY: -100,
    }).setDepth(23).setScrollFactor(0);

    this.headlights = this.add.ellipse(this.player.x, this.player.y - 40, 70, 90, 0xffffcc, 0.08).setDepth(7);
    
    // Volumetric headlight beams (using texture)
    this.headlightBeamVolL = this.add.image(this.player.x - 18, this.player.y - 160, 'volumetric_cone')
      .setOrigin(0.5, 1).setScale(0.6, 0.8).setAlpha(0.15).setDepth(6);
    this.headlightBeamVolR = this.add.image(this.player.x + 18, this.player.y - 160, 'volumetric_cone')
      .setOrigin(0.5, 1).setScale(0.6, 0.8).setAlpha(0.15).setDepth(6);
    
    // Headlight beams (dynamic triangle graphics - fallback)
    this.headlightBeamL = this.add.graphics().setDepth(6);
    this.headlightBeamR = this.add.graphics().setDepth(6);
    this.updateHeadlights();
  }
  
  updateHeadlights() {
    if (!this.player || !this.player.active) return;
    const x = this.player.x;
    const frontY = this.player.y - this.player.displayWidth / 2; // cab front (top of sprite after -90°)
    this.headlights.setPosition(x, frontY - 45);
    
    // Update volumetric beams
    if (this.headlightBeamVolL && this.headlightBeamVolR) {
      // Flipped volumetric_cone texture + origin (0.5, 1): beam projects NORTH
      this.headlightBeamVolL.setPosition(x - 18, frontY);
      this.headlightBeamVolR.setPosition(x + 18, frontY);
      // Pulse slightly
      const pulse = 0.9 + Math.sin(this.time.now / 300) * 0.1;
      this.headlightBeamVolL.setAlpha(0.15 * pulse);
      this.headlightBeamVolR.setAlpha(0.15 * pulse);
    }
    
    // Left headlight beam forward (graphics fallback)
    this.headlightBeamL.clear();
    this.headlightBeamL.fillStyle(0xffffcc, 0.08);
    this.headlightBeamL.fillTriangle(x - 18, frontY, x - 45, frontY - 110, x - 6, frontY - 110);
    // Right headlight beam forward
    this.headlightBeamR.clear();
    this.headlightBeamR.fillStyle(0xffffcc, 0.08);
    this.headlightBeamR.fillTriangle(x + 18, frontY, x + 6, frontY - 110, x + 45, frontY - 110);
  }

  generateDailyGoals() {
    // Deterministic daily goals based on seed
    return generateDailyGoals(this.dailySeed);
  }

  checkDailyProgress() {
    if (this.dailyCompleted) return;
    
    let completed = 0;
    for (const goal of this.dailyGoals) {
      let done = false;
      if (goal.type === 'wrecks' && this.dailyProgress.wrecks >= goal.target) done = true;
      if (goal.type === 'distance' && this.dailyProgress.distance >= goal.target) done = true;
      if (goal.type === 'combo' && this.dailyProgress.combo >= goal.target) done = true;
      if (goal.type === 'coins' && this.dailyProgress.coins >= goal.target) done = true;
      if (goal.type === 'perfect' && this.health === 100 && this.distance > 1000) done = true;
      
      if (done) completed++;
    }
    
    if (completed === this.dailyGoals.length) {
      this.dailyCompleted = true;
      this.hud.flashBanner(`DAILY CHALLENGE COMPLETE! +${DAILY_CHALLENGE_BONUS}`);
      this.score += DAILY_CHALLENGE_BONUS;
      this.game.audioManager?.play('level_complete');
    }
  }

  getDailyDisplay() {
    return this.dailyGoals.map(g => {
      let current = 0;
      if (g.type === 'wrecks') current = this.dailyProgress.wrecks;
      if (g.type === 'distance') current = this.dailyProgress.distance;
      if (g.type === 'combo') current = this.dailyProgress.combo;
      if (g.type === 'coins') current = this.dailyProgress.coins;
      if (g.type === 'perfect') current = (this.health === 100 && this.distance > 1000) ? 1 : 0;
      
      return `${g.desc.replace('{target}', g.target)}: ${Math.min(current, g.target)}/${g.target}`;
    }).join('  |  ');
  }

  update(_time, delta) {
    if (!this.started || this.paused) return;
    const dt = Math.min(delta, 40) / 1000;

    // Initialize error capture array if not exists
    if (!this._errors) this._errors = [];

    // Wrap each subsystem so a single error can never freeze the whole game loop.
    // A thrown error inside Phaser's update() would otherwise stop the scene permanently.
    const safe = (name, fn) => {
      try {
        fn();
      } catch (err) {
        const errorMsg = `GameScene error in ${name}: ${err.message}\n${err.stack}`;
        this._errors.push(errorMsg);
        console.error(errorMsg);
      }
    };

    safe('handleInput', () => this.handleInput(dt));
    safe('updatePlayer', () => this.updatePlayer(dt));
    safe('engineAudio', () => this.updateEngineAudio());
    safe('scrollWorld', () => this.scrollWorld(dt));
    safe('updateSpawns', () => this.updateSpawns(dt));
    safe('updateEntities', () => this.updateEntities(dt));
    safe('updateHud', () => this.hud.updateHud());
    safe('updateWeather', () => this.updateWeather(dt));
    safe('checkRewards', () => this.checkRewards());
  }

  handleInput(dt) {
    const left = this.cursors.left.isDown || this.keys.A.isDown;
    const right = this.cursors.right.isDown || this.keys.D.isDown;
    const up = this.cursors.up.isDown || this.keys.W.isDown;
    const down = this.cursors.down.isDown || this.keys.S.isDown;

    const steer = this.rain ? 220 : 280;
    if (left) this.player.x -= steer * dt;
    if (right) this.player.x += steer * dt;
    this.player.x = Phaser.Math.Clamp(this.player.x, ROAD_LEFT + 24, ROAD_RIGHT - 24);

    // Vertical movement - player can now move up and down the screen
    const verticalSpeed = 200;
    if (up) this.player.y -= verticalSpeed * dt;
    if (down) this.player.y += verticalSpeed * dt;
    // Clamp vertical position - player can go from near top to bottom
    this.player.y = Phaser.Math.Clamp(this.player.y, 60, H - 40);

    // Speed control (separate from vertical position)
    if (this.cursors.shift?.isDown) this.speed = Math.min(this.maxSpeed, this.speed + 180 * dt);
    else if (this.cursors.space?.isDown) this.speed = Math.max(this.minSpeed, this.speed - 260 * dt);
    else this.speed = Phaser.Math.Linear(this.speed, 260, 0.4 * dt);

    if (Phaser.Input.Keyboard.JustDown(this.keys.SPACE)) {
      if (this.nitroCharge >= 1) {
        this.nitroCharge = 0;
        this.nitroActive = 3.2;
        this.game.audioManager?.play('nitro');
        
        // Nitro activation screen effects
        this.cameras.main.flash(100, 0, 200, 255, false);
        this.time.timeScale = 1.2;
        this.time.delayedCall(100, () => { this.time.timeScale = 1; });
        
        // Screen shake on nitro activation
        this.cameras.main.shake(200, 0.01);
      } else {
        this.game.audioManager?.play('horn');
      }
    }
  }

  updatePlayer(dt) {
    if (this.nitroActive > 0) {
      this.nitroActive -= dt;
      this.speed = Math.min(this.maxSpeed + 180, this.speed + 80);
      this.flames.emitting = true;
      this.nitroFlames.emitting = true;
      this.nitroFlames.setPosition(this.trailer.x, this.trailer.y + this.trailer.displayWidth / 2);
    } else {
      this.flames.emitting = false;
      this.nitroFlames.emitting = false;
    }
    if (this.shieldTime > 0) {
      this.shieldTime -= dt;
      this.player.setTint(0x66ccff);
    } else {
      this.player.clearTint();
    }

    this.trailer.x = Phaser.Math.Linear(this.trailer.x, this.player.x, 0.18);
    // Hitch: trailer front (top after -90°) meets the truck's rear (bottom).
    // Visual height = displayWidth since both sprites are rotated -90°.
    this.trailer.y = this.player.y + this.player.displayWidth / 2 + this.trailer.displayWidth / 2 - 2;
    const hasTrailer = this.trailer.visible;
    const exhaustY = hasTrailer
      ? this.trailer.y + this.trailer.displayWidth / 2
      : this.player.y + this.player.displayWidth / 2;
    // Wheel anchor: trailer tandem axles (or the pickup's rear axle).
    const wheelX = hasTrailer ? this.trailer.displayHeight * 0.38 : this.player.displayHeight * 0.4;
    const wheelY = hasTrailer
      ? this.trailer.y + this.trailer.displayWidth * 0.31
      : this.player.y + this.player.displayWidth * 0.35;
    const wheelCX = hasTrailer ? this.trailer.x : this.player.x;

    // Realistic vehicle steering lean & trailer articulation
    const turnVel = this.player.body ? this.player.body.velocity.x : 0;
    const cabTilt = Phaser.Math.Clamp(turnVel * 0.035, -8, 8);
    this.player.setAngle(-90 + cabTilt);

    const trailerDx = this.player.x - this.trailer.x;
    const trailerArtic = Phaser.Math.Clamp(trailerDx * 0.75, -18, 18);
    this.trailer.setAngle(-90 + trailerArtic);

    this.exhaust.setPosition(this.trailer.x, exhaustY + 2);
    this.exhaust2.setPosition(this.trailer.x, exhaustY + 6);
    this.heatShimmer.setPosition(this.trailer.x, exhaustY + 2);
    this.flames.setPosition(this.trailer.x, exhaustY);
    this.updateHeadlights();

    // Tire smoke & road spray - emit when accelerating hard or turning
    const isAccelerating = this.cursors.shift?.isDown || this.nitroActive > 0;
    const isTurning = Math.abs(this.player.body?.velocity.x || 0) > 50;
    const isWet = this.rain;
    
    if (isAccelerating || (isTurning && this.speed > 150)) {
      this.tireSmokeL.emitting = true;
      this.tireSmokeR.emitting = true;
      // Position at rear wheels (wheel anchor computed above)
      this.tireSmokeL.setPosition(wheelCX - wheelX, wheelY);
      this.tireSmokeR.setPosition(wheelCX + wheelX, wheelY);
      
      // ENHANCED: More tire smoke particles for visibility
      if (Math.random() < 0.3) {
        this.collision.emitRadial(wheelCX - wheelX, wheelY, 'tire_smoke', 1, { speed: { min: 20, max: 60 }, speedY: { min: 10, max: 40 }, scale: { start: 1, end: 1.5 }, alpha: { start: 0.5, end: 0 }, gravityY: 30, blendMode: 'NORMAL' });
        this.collision.emitRadial(wheelCX + wheelX, wheelY, 'tire_smoke', 1, { speed: { min: 20, max: 60 }, speedY: { min: 10, max: 40 }, scale: { start: 1, end: 1.5 }, alpha: { start: 0.5, end: 0 }, gravityY: 30, blendMode: 'NORMAL' });
      }
    } else {
      this.tireSmokeL.emitting = false;
      this.tireSmokeR.emitting = false;
    }
    
    // Road spray when wet
    if (isWet && this.speed > 100) {
      this.roadSprayL.emitting = true;
      this.roadSprayR.emitting = true;
      this.roadSprayL.setPosition(wheelCX - wheelX, wheelY);
      this.roadSprayR.setPosition(wheelCX + wheelX, wheelY);
      
      // ENHANCED: More road spray
      if (Math.random() < 0.2) {
        this.collision.emitRadial(wheelCX - wheelX, wheelY, 'puddle_ripple', 1, { speed: { min: 10, max: 30 }, speedY: { min: 50, max: 100 }, scale: { start: 0.8, end: 0 }, alpha: { start: 0.8, end: 0 }, gravityY: 100, blendMode: 'NORMAL', tint: 0xAADDFF });
        this.collision.emitRadial(wheelCX + wheelX, wheelY, 'puddle_ripple', 1, { speed: { min: 10, max: 30 }, speedY: { min: 50, max: 100 }, scale: { start: 0.8, end: 0 }, alpha: { start: 0.8, end: 0 }, gravityY: 100, blendMode: 'NORMAL', tint: 0xAADDFF });
      }
    } else {
      this.roadSprayL.emitting = false;
      this.roadSprayR.emitting = false;
    }

    // Distance-based speed progression
    this.updateSpeedFromDistance();
    
    // Update engine audio with current state
    this.updateEngineAudio();

    this.distance += this.speed * dt * 0.08;
    this.dailyProgress.distance = Math.floor(this.distance);
    this.score += distanceScore(this.speed, dt);
    if (this.comboTimer > 0) {
      this.comboTimer -= dt;
      if (this.comboTimer <= 0) this.combo = 1;
    }
    const nextLevel = levelForScore(this.score);
    if (nextLevel > this.level) {
      this.level = nextLevel;
      this.hud.flashBanner('LEVEL ' + this.level);
      this.game.audioManager?.play('level_complete');
      if (this.analytics) {
        this.analytics.trackLevelUp(this.level);
      }
    }
    
    // Check daily challenge
    this.checkDailyProgress();
    
    // Check vehicle upgrade checkpoints
    this.checkVehicleUpgrade();
  }
  
  checkVehicleUpgrade() {
    if (this.vehicleUpgradePending) return;
    
    if (this.nextCheckpoint && this.distance >= this.nextCheckpoint.distance) {
      this.vehicleUpgradePending = true;
      this.upgradeVehicle();
    }
  }
  
  upgradeVehicle() {
    const checkpoint = this.nextCheckpoint;
    if (!checkpoint) return;
    // Scene may have been torn down (game over) - bail out safely
    if (!this.player || !this.player.scene || !this.trailer || !this.trailer.scene) return;
    this.currentVehicleTier++;
    
    // Vehicle-specific physics body configs (width, height, offsetX, offsetY)
    // All vehicles face up (-90 deg), so cab is at top (smaller Y)
    // Use full visual height for body, offset by -visualHeight/2 to align top with visual top
    const bodyConfigs = {
      'pickup': { width: 35, height: 65, offsetX: 0, offsetY: -32.5 },
      'truck': { width: 46, height: 92, offsetX: 0, offsetY: -46 },
      'big_rig': { width: 55, height: 110, offsetX: 0, offsetY: -55 },
      'road_train': { width: 65, height: 130, offsetX: 0, offsetY: -65 },
      'juggernaut': { width: 75, height: 150, offsetX: 0, offsetY: -75 },
    };
    const bodyCfg = bodyConfigs[checkpoint.vehicle] || bodyConfigs['truck'];
    
    // Update player sprite and size
    this.player.setTexture(checkpoint.vehicle);
    this.player.setDisplaySize(...checkpoint.size);
    this.player.body.setSize(bodyCfg.width, bodyCfg.height);
    this.player.body.setOffset(bodyCfg.offsetX, bodyCfg.offsetY);
    
    // Update collision bounds for player + trailer
    this.playerBounds = { 
      width: bodyCfg.width, 
      height: bodyCfg.height 
    };
    
    // Update trailer - handle null trailer for pickup
    if (checkpoint.trailer) {
      this.trailer.setTexture(checkpoint.trailer);
      const trailerSizes = {
        'trailer': [78, 40],
        'trailer_large': [95, 48],
        'trailer_roadtrain': [115, 55],
        'trailer_massive': [135, 65],
      };
      const [tw, th] = trailerSizes[checkpoint.trailer] || [78, 40];
      this.trailer.setDisplaySize(tw, th);
      this.trailer.setVisible(true);
      
      // Update trailer collision bounds
      this.trailerBounds = { 
        width: tw * 0.8, 
        height: th * 0.8 
      };
      
      // Update exhaust position at the trailer's rear (visual height = displayWidth)
      const trailerRearY = this.trailer.y + this.trailer.displayWidth / 2;
      this.exhaust.setPosition(this.trailer.x, trailerRearY + 2);
      this.exhaust2.setPosition(this.trailer.x, trailerRearY + 6);
      this.flames.setPosition(this.trailer.x, trailerRearY);
    } else {
      // No trailer for pickup
      this.trailer.setVisible(false);
      this.trailerBounds = { width: 0, height: 0 };
    }
    
    // Update headlights position - at cab front (top of sprite at -90 deg)
    this.updateHeadlights();
    
    // Flash upgrade banner
    this.hud.flashBanner(checkpoint.label + ' UNLOCKED!');
    this.game.audioManager?.play('level_complete');
    
    // Increase max speed and health with each upgrade
    this.maxSpeed += 40;
    this.minSpeed += 10;
    this.health = Math.min(100, this.health + 20);
    
    // Set next checkpoint
    if (this.currentVehicleTier < this.checkpoints.length) {
      this.nextCheckpoint = this.checkpoints[this.currentVehicleTier];
      this.time.delayedCall(2000, () => {
        this.hud.flashBanner('Next: ' + this.nextCheckpoint.label + ' at ' + this.nextCheckpoint.distance.toLocaleString() + 'm');
      });
    } else {
      this.nextCheckpoint = null;
    }
    
    this.vehicleUpgradePending = false;
    
    // Analytics
    if (this.analytics && typeof this.analytics.track === 'function') {
      this.analytics.track('vehicle_upgrade', {
        tier: this.currentVehicleTier,
        vehicle: checkpoint.vehicle,
        distance: Math.floor(this.distance)
      });
    }
  }

  /**
   * Feed the live engine graph. Maps the truck's speed + input state onto a
   * normalised rpm (0..1) and a load figure (0..1), so the engine idles low,
   * rises through gears under throttle, and barks on gear changes.
   */
  updateEngineAudio() {
    const am = this.game.audioManager;
    if (!am || !am.ctx) return;

    const span = Math.max(1, this.maxSpeed - this.minSpeed);
    const speedNorm = Math.max(0, Math.min(1, (this.speed - this.minSpeed) / span));

    // Throttle: holding up/W is asking the engine to work, braking unloads it.
    const up = this.cursors.up.isDown || this.keys.W.isDown;
    const down = this.cursors.down.isDown || this.keys.S.isDown;
    let load = (up ? 0.85 : 0.35) - (down ? 0.5 : 0);
    if (this.nitroActive > 0) load = 1;
    load = Math.max(0, Math.min(1, load));

    // rpm normalisation: base throttle raises rpm, so the engine "revs in gear"
    // rather than simply tracking road speed.
    let rpmNorm = Math.min(1, speedNorm * 0.78 + (up ? 0.22 : 0) + (this.nitroActive > 0 ? 0.25 : 0));
    am.updateEngine(rpmNorm, load);
  }

  /**
   * Distance-based speed progression.
   * As player travels further, base speed increases automatically.
   * This creates natural difficulty scaling with distance.
   */
  updateSpeedFromDistance() {
    // Every 5000m, increase min/max speed
    const bonusInterval = 5000;
    const newBonus = Math.floor(this.distance / bonusInterval) * 15; // +15 speed per 5km
    
    if (newBonus !== this.distanceSpeedBonus) {
      const diff = newBonus - this.distanceSpeedBonus;
      this.distanceSpeedBonus = newBonus;
      this.maxSpeed += diff;
      this.minSpeed += Math.floor(diff * 0.5);
      
      if (diff > 0) {
        this.hud.flashBanner('SPEED BOOST! Max: ' + Math.round(this.maxSpeed * 0.28) + ' MPH');
        this.game.audioManager?.play('level_complete');
      }
    }
  }

  /**
   * Reward system based on score and level.
   * Grants health, nitro, shields, and bonus points at milestones.
   */
  checkRewards() {
    const oldScore = this.totalScoreEarned;
    this.totalScoreEarned = this.score;
    
    // Score-based rewards
    const scoreMilestones = SCORE_MILESTONES;
    for (const milestone of scoreMilestones) {
      if (oldScore < milestone && this.score >= milestone) {
        this.grantReward('score', milestone);
      }
    }
    
    // Level-based rewards (every 5 levels)
    if (this.level % 5 === 0 && !this.levelUpRewards.includes(this.level)) {
      this.levelUpRewards.push(this.level);
      this.grantReward('level', this.level);
    }
    
    // Distance-based rewards (every 10km)
    const distanceMilestones = DISTANCE_MILESTONES;
    for (const milestone of distanceMilestones) {
      // Check if we just crossed this milestone
      const oldDist = this.distance - this.speed * 0.08; // approximate previous frame
      if (oldDist < milestone && this.distance >= milestone) {
        this.grantReward('distance', milestone);
      }
    }
  }

  grantReward(type, value) {
    let rewardText = '';
    let rewardColor = '#ffcc00';
    
    switch (type) {
      case 'score':
        if (value >= 100000) {
          this.health = Math.min(100, this.health + 30);
          this.nitroCharge = Math.min(1, this.nitroCharge + 0.5);
          this.shieldTime += 8;
          rewardText = 'MEGA REWARD! +30 HP, NITRO, SHIELD';
          rewardColor = '#ff00ff';
        } else if (value >= 50000) {
          this.health = Math.min(100, this.health + 20);
          this.nitroCharge = Math.min(1, this.nitroCharge + 0.3);
          this.shieldTime += 5;
          rewardText = 'BIG REWARD! +20 HP, NITRO, SHIELD';
          rewardColor = '#ff6600';
        } else {
          this.health = Math.min(100, this.health + 10);
          this.nitroCharge = Math.min(1, this.nitroCharge + 0.2);
          rewardText = 'REWARD! +10 HP, NITRO';
        }
        break;
      case 'level':
        this.health = Math.min(100, this.health + 15);
        this.shieldTime += 3;
        this.nitroCharge = Math.min(1, this.nitroCharge + 0.25);
        rewardText = `LEVEL ${value} REWARD! +15 HP, SHIELD, NITRO`;
        rewardColor = '#00ffff';
        break;
      case 'distance':
        this.health = Math.min(100, this.health + 10);
        this.score += value / 10; // Bonus points
        rewardText = `${Math.floor(value/1000)}km BONUS! +10 HP, +${Math.floor(value/10)} PTS`;
        rewardColor = '#66ff66';
        break;
    }
    
    if (rewardText) {
      this.hud.flashBanner(rewardText);
      this.collision.floatText(this.player.x, this.player.y - 50, rewardText, rewardColor);
      this.cameras.main.flash(200, 0, 255, 100, false);
      this.game.audioManager?.play('powerup');
    }
  }

  scrollWorld(dt) {
    const dy = this.speed * dt;
    // Decreasing tilePositionY scrolls the texture content DOWN the screen, so the
    // baked-in asphalt detail (speckles, cracks, oil stains, manhole cap) travels
    // with the lane marks at the player's ground speed instead of sliding against them.
    this.road.tilePositionY -= dy * this.roadTexScale;
    const wrap = (obj, h) => {
      obj.y += dy;
      if (obj.y > H + h) obj.y -= h * 4;
    };
    this.shoulders.forEach((s) => wrap(s, 220));
    this.buildings.forEach((b) => wrap(b, 180));
    this.trees.forEach((t) => wrap(t, 200));
    this.roadMarks.forEach((m) => {
      m.y += dy;
      if (m.y > H + 20) m.y = -40;
    });
  }

  updateEntities(dt) {
    const dy = this.speed * dt;

    // --- PASS 1: cleanup invalid entities + move entities ---
    for (let i = this.entities.length - 1; i >= 0; i--) {
      const e = this.entities[i];

      // Remove invalid or destroyed entities
      if (!e || !e.active || !e.scene || e.destroyed) {
        this.entities.splice(i, 1);
        continue;
      }
      // Collected power-ups are removed immediately
      if (e.collected) {
        try { e.destroy(); } catch (_) {}
        this.entities.splice(i, 1);
        continue;
      }

      // Wrecked entities scroll away, except cars in a spin-out: those are
      // driven by their own tween and must not be dragged down-screen.
      if (e.wrecked) {
        if (!e.spinningOut) e.y += dy;
        if (e.y > H + 80) {
          try { e.destroy(); } catch (_) {}
          this.entities.splice(i, 1);
        }
        continue;
      }

      // AI behavior
      if (e.kind === 'police') {
        e.x = Phaser.Math.Linear(e.x, this.player.x, 0.02 + this.level * 0.002);
      }
      if (e.kind === 'car' && e.agile) {
        // Motorcycle lane weaving
        e.laneChangeTimer -= dt;
        if (e.laneChangeTimer <= 0) {
          e.targetLane = Phaser.Math.RND.pick(LANES);
          e.laneChangeTimer = Phaser.Math.Between(1, 3);
        }
        e.x = Phaser.Math.Linear(e.x, e.targetLane, 0.05);
      }

      // Skip boss - its position is managed entirely by updateBoss()
      if (e.kind === 'boss') {
        // Still sync physics body for collision
        if (e.body) e.body.updateFromGameObject();
        continue;
      }

      // Scroll down the road
      e.y += dy - (e.vy || 0) * dt;
      if (e.kind === 'power') e.y += Math.sin(this.time.now / 200 + e.x) * 0.2;

      // Sync physics body with sprite position for accurate collision
      if (e.body) e.body.updateFromGameObject();

      // Off-screen cleanup
      if (e.y > H + 80) {
        try { e.destroy(); } catch (_) {}
        this.entities.splice(i, 1);
      }
    }

    // --- PASS 2: AI vehicle separation (snapshot so array changes don't break it) ---
    // Exclude boss - its position is managed entirely by updateBoss()
    const traffic = this.entities.filter(e =>
      e && e.active && !e.wrecked && !e.collected && e.scene && !e.destroyed &&
      (e.kind === 'car' || e.kind === 'police' ||
       e.kind === 'hard' || e.kind === 'container' || e.kind === 'debris')
    );

    for (let i = 0; i < traffic.length; i++) {
      const e = traffic[i];
      for (let j = i + 1; j < traffic.length; j++) {
        const other = traffic[j];
        if (!e.active || !other.active) continue;

        const dist = Phaser.Math.Distance.Between(e.x, e.y, other.x, other.y);
        const minDist = 60;
        if (dist < minDist && dist > 0) {
          // Push away from each other - both X and Y
          const pushX = (e.x - other.x) / dist * (minDist - dist) * 0.4;
          const pushY = (e.y - other.y) / dist * (minDist - dist) * 0.3;
          e.x += pushX * dt * 60;
          e.y += pushY * dt * 60;
          other.x -= pushX * dt * 60;
          other.y -= pushY * dt * 60;
          // Clamp to road bounds
          e.x = Phaser.Math.Clamp(e.x, ROAD_LEFT + 30, ROAD_RIGHT - 30);
          other.x = Phaser.Math.Clamp(other.x, ROAD_LEFT + 30, ROAD_RIGHT - 30);
          // Keep Y within reasonable bounds
          e.y = Phaser.Math.Clamp(e.y, -100, H + 100);
          other.y = Phaser.Math.Clamp(other.y, -100, H + 100);
        }
      }
    }

    // Sync physics bodies after separation pass
    for (const e of traffic) {
      if (e.body) e.body.updateFromGameObject();
    }

    // --- PASS 3: collision detection with player ---
    this.collision.checkCollisions();
  }

  // AABB collision detection for player + trailer vs entities
  // Separate massive explosion function for clarity
  // Burst emitters render on the FX band (depth 25): above the street
  // overlay (depth 1-2) and the vehicles (depth 5-12), below the HUD (50).
  // Phaser ignores a `depth` key inside the emitter config, so depth is set
  // on the emitter object itself.
  updateWeather(dt) {
    this.rainTimer -= dt;
    if (this.rainTimer <= 0) {
      this.rain = !this.rain;
      this.rainTimer = this.rain ? Phaser.Math.Between(8, 14) : Phaser.Math.Between(16, 28);
      this.rainEmitter.emitting = this.rain;
      this.rainLayer.setFillStyle(0x0a1424, this.rain ? 0.28 : 0);
    }
    
    // Puddle ripples during rain
    if (this.rain && Math.random() < 0.15) {
      const x = Phaser.Math.Between(0, W);
      const y = Phaser.Math.Between(0, H);
      this.collision.emitRadial(x, y, 'puddle_ripple', 1, { speed: { min: 10, max: 30 }, speedY: { min: 50, max: 100 }, scale: { start: 0.8, end: 0 }, alpha: { start: 0.8, end: 0 }, gravityY: 100, blendMode: 'NORMAL', tint: 0xAADDFF });
    }
    
    // Speed lines effect for nitro / high speed
    if (!this.speedLines) {
      this.speedLines = this.add.graphics().setDepth(45).setScrollFactor(0);
    }
    this.speedLines.clear();
    const speedRatio = Phaser.Math.Clamp((this.speed - this.minSpeed) / (this.maxSpeed - this.minSpeed), 0, 1);
    const nitroActive = this.nitroActive > 0;
    if (nitroActive || speedRatio > 0.85) {
      const intensity = nitroActive ? 1 : (speedRatio - 0.85) / 0.15;
      const numLines = Math.floor(12 * intensity);
      this.speedLines.lineStyle(1.5 * intensity, 0xFFFFFF, 0.3 * intensity);
      for (let i = 0; i < numLines; i++) {
        const x = Phaser.Math.Between(0, W);
        const len = 60 + 100 * intensity;
        const y = Phaser.Math.Between(0, H);
        this.speedLines.lineBetween(x, y, x, y + len);
      }
    }
  }

  gameOver() {
    if (this.health > 0) return;
    this.health = 0;
    this.started = false;
    this.game.audioManager?.stopEngine();
    this.game.audioManager?.play('explosion');
    this.cameras.main.shake(400, 0.02);
    if (this.player && this.player.active) {
      this.collision.emitRadial(this.player.x, this.player.y, 'explosion_particle', 24, { speed: { min: 60, max: 250 }, scale: { start: 1.5, end: 0 }, alpha: { start: 1, end: 0 }, blendMode: 'ADD' });
    }
    
    // Analytics
    if (this.analytics) {
      this.analytics.trackGameEnd(Math.floor(this.score), {
        carsWrecked: this.carsWrecked,
        maxCombo: this.maxCombo,
        distance: Math.floor(this.distance),
        level: this.level,
        dailyComplete: this.dailyCompleted
      });
    }
    
    this.time.delayedCall(700, () => {
      this.scene.start('GameOverScene', {
        score: Math.floor(this.score),
        carsWrecked: this.carsWrecked,
        maxCombo: this.maxCombo,
        distance: Math.floor(this.distance),
        level: this.level,
        dailyComplete: this.dailyCompleted,
      });
    });
  }

  // --- Delegators (kept for the e2e / debug scripts in tests/) ---
  updateSpawns(dt) {
    this.spawner.update(dt);
    this.bossAI.update(dt);
  }

  togglePause() {
    this.hud.togglePause();
  }

  spawnBoss() {
    this.bossAI.spawnBoss();
  }

  updateBoss(dt) {
    this.bossAI.updateBoss(dt);
  }

  damageBoss(amount) {
    this.bossAI.damageBoss(amount);
  }

  checkCollision(entity) {
    return this.collision.checkCollision(entity);
  }

  spawnCar() {
    return this.spawner.spawnCar();
  }

  wreck(e, options) {
    this.collision.wreck(e, options);
  }

  shutdown() {
    // Stop engine audio when leaving this scene (quit to menu or game over)
    this.game.audioManager?.stopEngine();
  }
}
