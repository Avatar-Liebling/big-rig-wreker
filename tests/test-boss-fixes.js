import { chromium } from 'playwright';

(async () => {
  const browser = await chromium.launch({ headless: true });
  const page = await browser.newPage({ viewport: { width: 900, height: 560 } });

  const errors = [];
  page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
  page.on('pageerror', (e) => errors.push(e.message));

  await page.goto('http://127.0.0.1:4173/', { waitUntil: 'networkidle', timeout: 30000 });
  await page.waitForTimeout(3000);

  await page.evaluate(() => {
    const g = window.__GAME;
    if (g && g.scene) {
      const menu = g.scene.getScene('MenuScene');
      if (menu) menu.scene.start('GameScene');
    }
  });
  await page.waitForTimeout(1500);

  // Test 1: Front collision
  console.log('=== TEST 1: Front collision (car at player.y - 30) ===');
  const test1 = await page.evaluate(() => {
    const gs = window.__GAME.scene.getScene('GameScene');
    if (!gs) return { error: 'no GameScene' };
    
    const car = gs.physics.add.sprite(gs.player.x, gs.player.y - 30, 'car_red');
    car.setDisplaySize(60, 30);
    car.setDepth(6);
    car.kind = 'car';
    car.points = 100;
    car.wrecked = false;
    gs.entities.push(car);
    
    const hit = gs.checkCollision(car);
    const playerBody = gs.player.body;
    const carBody = car.body;
    
    return { 
      hit, 
      playerBody: playerBody ? { left: playerBody.left, right: playerBody.right, top: playerBody.top, bottom: playerBody.bottom } : 'none',
      carBody: carBody ? { left: carBody.left, right: carBody.right, top: carBody.top, bottom: carBody.bottom } : 'none',
      playerSprite: { x: gs.player.x, y: gs.player.y }
    };
  });
  console.log('Player sprite:', test1.playerSprite);
  console.log('Player body:', test1.playerBody);
  console.log('Car body:', test1.carBody);
  console.log('Front collision hit:', test1.hit, '(expected: true)');

  // Test 2: Side collision
  console.log('\n=== TEST 2: Side collision ===');
  const test2 = await page.evaluate(() => {
    const gs = window.__GAME.scene.getScene('GameScene');
    if (!gs) return { error: 'no GameScene' };
    
    const car = gs.physics.add.sprite(gs.player.x + 35, gs.player.y, 'car_red');
    car.setDisplaySize(60, 30);
    car.setDepth(6);
    car.kind = 'car';
    car.points = 100;
    car.wrecked = false;
    gs.entities.push(car);
    
    const hit = gs.checkCollision(car);
    const playerBody = gs.player.body;
    const carBody = car.body;
    
    return { 
      hit, 
      playerBody: playerBody ? { left: playerBody.left, right: playerBody.right, top: playerBody.top, bottom: playerBody.bottom } : 'none',
      carBody: carBody ? { left: carBody.left, right: carBody.right, top: carBody.top, bottom: carBody.bottom } : 'none',
    };
  });
  console.log('Player body:', test2.playerBody);
  console.log('Car body:', test2.carBody);
  console.log('Side collision hit:', test2.hit, '(expected: true)');

  // Test 3: Boss collision with physics body
  console.log('\n=== TEST 3: Boss has physics body for collision ===');
  const test3 = await page.evaluate(() => {
    const gs = window.__GAME.scene.getScene('GameScene');
    if (!gs) return { error: 'no GameScene' };
    
    // Force spawn boss
    gs.level = 10;
    gs.spawnBoss();
    // Can't use await here, just return after a short delay
    return new Promise((resolve) => {
      setTimeout(() => {
        const boss = gs.boss;
        const playerBody = gs.player.body;
        
        resolve({
          bossBody: boss.body ? { left: boss.body.left, right: boss.body.right, top: boss.body.top, bottom: boss.body.bottom } : 'none',
          bossDisplaySize: { w: boss.displayWidth, h: boss.displayHeight },
          playerBody: playerBody ? { left: playerBody.left, right: playerBody.right, top: playerBody.top, bottom: playerBody.bottom } : 'none',
          bossY: boss.y,
          playerY: gs.player.y,
        });
      }, 200);
    });
  });
  console.log('Boss body:', test3.bossBody);
  console.log('Boss display size:', test3.bossDisplaySize);
  console.log('Player body:', test3.playerBody);
  console.log('Boss Y:', test3.bossY, 'Player Y:', test3.playerY);
  console.log('Boss body exists:', test3.bossBody !== 'none');

  // Test 4: First boss config
  console.log('\n=== TEST 4: First boss (level 10) difficulty settings ===');
  const test4 = await page.evaluate(() => {
    const gs = window.__GAME.scene.getScene('GameScene');
    if (!gs) return { error: 'no GameScene' };
    
    const boss = gs.boss;
    if (!boss) return { error: 'no boss' };
    
    return {
      phase: boss.phase,
      vy: boss.vy,
      attackTimer: boss.attackTimer,
      attackCooldown: boss.attackCooldown,
      maxAttacks: gs.bossMaxAttacks,
      level: gs.level,
      isFirstBoss: gs.level <= 12,
    };
  });
  console.log('Boss config:', test4);

  console.log('\n=== ERRORS (' + errors.length + ') ===');
  errors.slice(0, 10).forEach((e) => console.log('ERROR:', e));

  await browser.close();
})();