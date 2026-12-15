import Phaser from 'phaser';
import { ROAD_LEFT, ROAD_RIGHT, LANES } from '../constants.js';
import { POLICE_SPAWN_SCORE } from '../utils/scoring.js';

// Traffic spawner for GameScene: cars, obstacles, power-ups and police,
// driven by the scene's spawn timers (scene.spawnTimer, scene.obstacleTimer,
// scene.powerTimer, scene.policeTimer). Boss scheduling lives in BossAI.
export default class Spawner {
  constructor(scene) {
    this.scene = scene;
  }

  update(dt) {
    const scene = this.scene;
    const density = Math.max(0.45, 1.35 - scene.level * 0.08);
    scene.spawnTimer -= dt;
    if (scene.spawnTimer <= 0) {
      this.spawnCar();
      scene.spawnTimer = density + Math.random() * 0.6;
    }
    scene.obstacleTimer -= dt;
    if (scene.obstacleTimer <= 0) {
      this.spawnObstacle();
      scene.obstacleTimer = Math.max(1.1, 3.2 - scene.level * 0.15);
    }
    scene.powerTimer -= dt;
    if (scene.powerTimer <= 0) {
      this.spawnPower();
      scene.powerTimer = 5 + Math.random() * 4;
    }
    if (scene.score > POLICE_SPAWN_SCORE) {
      scene.policeTimer -= dt;
      if (scene.policeTimer <= 0) {
        this.spawnPolice();
        scene.policeTimer = Math.max(6, 16 - scene.level);
      }
    }
  }

  spawnCar() {
    const scene = this.scene;
    const key = Phaser.Math.RND.pick(scene.carTypes);
    const lane = Phaser.Math.RND.pick(LANES);
    const car = scene.physics.add.sprite(lane, -40, key);
    
    // Size based on vehicle type
    const sizes = {
      'car_red': [50, 30], 'car_blue': [50, 30], 'car_green': [50, 30],
      'car_yellow': [48, 26], 'car_white': [58, 32],
      'motorcycle': [35, 18], 'pickup': [65, 35], 'bus': [85, 40],
      'sports_low': [55, 28], 'ambulance': [60, 35], 'firetruck': [70, 40], 'tanker': [110, 55]
    };
    const [dw, dh] = sizes[key] || [50, 30];
    car.setDisplaySize(dw, dh);
    car.setAngle(-90);
    car.setDepth(6);
    car.body.setSize(dw * 0.8, dh * 0.8);
    
    // Different behaviors by type
    const difficulty = 1 + scene.level * 0.12;
    car.kind = 'car';
    car.vehicleType = key;
    car.wrecked = false;
    
    if (key === 'motorcycle') {
      car.vy = Phaser.Math.Between(180, 280) * difficulty;
      car.hp = 1;
      car.points = 200;
      car.agile = true; // Weaves between lanes
      car.targetLane = lane;
      car.laneChangeTimer = Phaser.Math.Between(1, 3);
    } else if (key === 'bus') {
      car.vy = Phaser.Math.Between(50, 100) * difficulty;
      car.hp = 3;
      car.points = 300;
      car.slow = true;
    } else if (key === 'tanker') {
      car.vy = Phaser.Math.Between(60, 110) * difficulty;
      car.hp = 2;
      car.points = 400;
      car.explosive = true;
    } else if (key === 'sports_low') {
      car.vy = Phaser.Math.Between(200, 300) * difficulty;
      car.hp = 1;
      car.points = 350;
      car.fast = true;
    } else if (key === 'ambulance' || key === 'firetruck') {
      car.vy = Phaser.Math.Between(120, 200) * difficulty;
      car.hp = 2;
      car.points = 250;
      car.emergency = true;
      scene.game.audioManager?.play('siren');
    } else if (key === 'pickup') {
      car.vy = Phaser.Math.Between(70, 150) * difficulty;
      car.hp = 1;
      car.points = 150;
    } else {
      car.vy = Phaser.Math.Between(70, 180) * difficulty;
      car.hp = 1;
      car.points = 100;
    }
    car.lane = lane;
    scene.entities.push(car);
    return car;
  }

  spawnPolice() {
    const scene = this.scene;
    const lane = Phaser.Math.RND.pick(LANES);
    const car = scene.physics.add.sprite(lane, -50, 'police');
    car.setDisplaySize(52, 30);
    car.setAngle(-90);
    car.setDepth(7);
    car.kind = 'police';
    car.vy = 160 + scene.level * 8;
    car.wrecked = false;
    car.hp = 2;
    car.points = 500;
    scene.entities.push(car);
    scene.game.audioManager?.play('siren');
    return car;
  }

  spawnObstacle() {
    const scene = this.scene;
    const cluster = Phaser.Math.Between(0, 1) === 0;
    const count = cluster ? Phaser.Math.Between(2, 4) : 1;
    for (let i = 0; i < count; i++) {
      const roll = Math.random();
      let key, w, h, kind, points;
      
      if (roll < 0.25) {
        // Soft: Cone
        key = 'cone'; w = 22; h = 22; kind = 'soft'; points = 10;
      } else if (roll < 0.45) {
        // Soft: Barrel
        key = 'barrel'; w = 22; h = 22; kind = 'soft'; points = 15;
      } else if (roll < 0.6) {
        // Hard: Metal barrier
        key = 'barrier_metal'; w = 70; h = 22; kind = 'hard'; points = 25;
      } else if (roll < 0.72) {
        // Hard: Concrete barrier
        key = 'barrier_concrete'; w = 70; h = 22; kind = 'hard'; points = 30;
      } else if (roll < 0.82) {
        // New: Cargo container (wide, destructible)
        key = 'container'; w = 60; h = 35; kind = 'hard'; points = 100;
      } else if (roll < 0.9) {
        // New: Oil slick (slows, no damage)
        key = 'oil_slick'; w = 50; h = 40; kind = 'oil'; points = 0;
      } else {
        // New: Debris pile (multi-hit)
        key = 'debris'; w = 40; h = 30; kind = 'debris'; points = 50;
      }
      
      const x = Phaser.Math.Between(ROAD_LEFT + 30, ROAD_RIGHT - 30);
      const y = -30 - i * 40;
      const obj = scene.physics.add.sprite(x, y, key);
      obj.setDisplaySize(w, h);
      obj.setDepth(5);
      obj.kind = kind;
      obj.vy = 0;
      obj.wrecked = false;
      obj.points = points;
      obj.hits = (kind === 'debris') ? 3 : 1;
      scene.entities.push(obj);
    }
  }

  spawnPower() {
    const scene = this.scene;
    const kinds = [
      { key: 'fuel', type: 'fuel' },
      { key: 'shield', type: 'shield' },
      { key: 'nitro', type: 'nitro' },
      { key: 'wrench', type: 'wrench' },
      { key: 'coin', type: 'coin' },
      { key: 'drone', type: 'drone' }, // New: drone drops random powerup
    ];
    const pick = Phaser.Math.RND.pick(kinds);
    const x = Phaser.Math.RND.pick(LANES);
    const p = scene.physics.add.sprite(x, -30, pick.key);
    p.setDisplaySize(pick.key === 'drone' ? 20 : 26, pick.key === 'drone' ? 20 : 26);
    p.setDepth(6);
    p.kind = 'power';
    p.power = pick.type;
    p.baseY = 0;
    p.vy = 0;
    scene.entities.push(p);
    scene.tweens.add({ targets: p, scaleX: p.scaleX * 1.15, scaleY: p.scaleY * 1.15, yoyo: true, repeat: -1, duration: 400 });
  }
}
