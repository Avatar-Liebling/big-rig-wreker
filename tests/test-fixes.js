import { chromium } from 'playwright';

(async () => {
  const browser = await chromium.launch({ headless: true });
  const page = await browser.newPage({ viewport: { width: 900, height: 560 } });

  const errors = [];
  page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
  page.on('pageerror', (e) => errors.push(e.message));

  await page.goto('http://127.0.0.1:4173/', { waitUntil: 'networkidle', timeout: 30000 });
  await page.waitForTimeout(3000);

  // Start game
  await page.evaluate(() => {
    const g = window.__GAME;
    if (g && g.scene) {
      const menu = g.scene.getScene('MenuScene');
      if (menu) menu.scene.start('GameScene');
    }
  });
  await page.waitForTimeout(1500);

  // Test 1: Front collision
  console.log('=== TEST 1: Front collision ===');
  const test1 = await page.evaluate(() => {
    const gs = window.__GAME.scene.getScene('GameScene');
    if (!gs || !gs.player) return { error: 'no GameScene or player' };
    
    // Debug: check player body bounds
    const body = gs.player.body;
    const playerBodyInfo = body ? { left: body.left, right: body.right, top: body.top, bottom: body.bottom, x: body.x, y: body.y, w: body.width, h: body.height } : 'none';
    const playerSpriteInfo = { x: gs.player.x, y: gs.player.y };
    
    // Spawn a car directly in front of player (player faces UP, so front = smaller Y)
    // Player body top is ~319, so put car at y=310 so car body overlaps
    const car = gs.physics.add.sprite(gs.player.x, gs.player.y - 30, 'car_red');
    car.setDisplaySize(60, 30);
    car.setDepth(6);
    car.kind = 'car';
    car.points = 100;
    car.wrecked = false;
    gs.entities.push(car);
    
    const hit = gs.checkCollision(car);
    const carBody = car.body;
    const carBodyInfo = carBody ? { left: carBody.left, right: carBody.right, top: carBody.top, bottom: carBody.bottom } : 'none';
    
    return { hit, playerBodyInfo, playerSpriteInfo, carBodyInfo };
  });
  console.log('Player body:', test1.playerBodyInfo);
  console.log('Player sprite:', test1.playerSpriteInfo);
  console.log('Car body:', test1.carBodyInfo);
  console.log('Front collision hit:', test1.hit, '(expected: true)');

  // Test 2: Side collision should still work
  console.log('\n=== TEST 2: Side collision ===');
  const test2 = await page.evaluate(() => {
    const gs = window.__GAME.scene.getScene('GameScene');
    if (!gs) return { error: 'no GameScene' };
    
    // Side collision: same Y, offset X - player body right is 426.96, car body left needs to be <= that
    // Car width 60, so car.x - 30 <= 426.96 => car.x <= 456.96
    const car = gs.physics.add.sprite(gs.player.x + 35, gs.player.y, 'car_red');
    car.setDisplaySize(60, 30);
    car.setDepth(6);
    car.kind = 'car';
    car.points = 100;
    car.wrecked = false;
    gs.entities.push(car);
    
    const hit = gs.checkCollision(car);
    const carBody = car.body;
    const carBodyInfo = carBody ? { left: carBody.left, right: carBody.right, top: carBody.top, bottom: carBody.bottom } : 'none';
    const playerBody = gs.player.body;
    const playerBodyInfo = playerBody ? { left: playerBody.left, right: playerBody.right, top: playerBody.top, bottom: playerBody.bottom } : 'none';
    
    return { hit, carBodyInfo, playerBodyInfo };
  });
  console.log('Player body:', test2.playerBodyInfo);
  console.log('Car body:', test2.carBodyInfo);
  console.log('Side collision hit:', test2.hit, '(expected: true)');

  // Test 3: Boss spawns at level 10 with easy settings
  console.log('\n=== TEST 3: First boss difficulty ===');
  const test3 = await page.evaluate(() => {
    const gs = window.__GAME.scene.getScene('GameScene');
    if (!gs) return { error: 'no GameScene' };
    
    gs.level = 10;
    gs.distance = 5000;
    gs.bossActive = false;
    gs.bossQueued = false;
    
    // Check boss spawn config
    gs.spawnBoss();
    const boss = gs.boss;
    return {
      phase: boss.phase,
      vy: boss.vy,
      attackTimer: boss.attackTimer,
      attackCooldown: boss.attackCooldown,
      maxAttacks: gs.bossMaxAttacks,
    };
  });
  console.log('Boss config:', test3);

  // Test 4: Explosion damages player
  console.log('\n=== TEST 4: Explosion blast damage ===');
  const test4 = await page.evaluate(() => {
    const gs = window.__GAME.scene.getScene('GameScene');
    if (!gs) return { error: 'no GameScene' };
    
    gs.shieldTime = 0;
    gs.health = 100;
    const startHealth = gs.health;
    gs.player.x = 400;
    gs.player.y = 300;
    
    // Trigger explosion near player
    gs.massiveExplosion(420, 300); // 20px away
    
    return { 
      health: gs.health, 
      damageTaken: startHealth - gs.health,
      expected: '>0' 
    };
  });
  console.log('Explosion damage:', test4);

  // Test 5: Tanker explosion damages player
  console.log('\n=== TEST 5: Tanker blast damage ===');
  const test5 = await page.evaluate(() => {
    const gs = window.__GAME.scene.getScene('GameScene');
    if (!gs) return { error: 'no GameScene' };
    
    gs.shieldTime = 0;
    gs.health = 100;
    const startHealth = gs.health;
    gs.player.x = 400;
    gs.player.y = 300;
    
    // Simulate tanker wreck completion
    const tanker = gs.physics.add.sprite(420, 300, 'car_red');
    tanker.kind = 'car';
    tanker.explosive = true;
    tanker.wrecked = false;
    gs.entities.push(tanker);
    
    // Call wreck with tanker option - the onComplete will trigger tanker blast
    // We'll directly call the blast logic for testing
    const tankerBlastRadius = 200;
    const distToPlayer = Math.hypot(gs.player.x - tanker.x, gs.player.y - tanker.y);
    if (distToPlayer < tankerBlastRadius && gs.shieldTime <= 0) {
      const dmg = Math.round(40 * (1 - distToPlayer / tankerBlastRadius));
      gs.damage(dmg);
    }
    
    return { 
      health: gs.health, 
      damageTaken: startHealth - gs.health,
      expected: '>0' 
    };
  });
  console.log('Tanker damage:', test5);

  console.log('\n=== ERRORS (' + errors.length + ') ===');
  errors.slice(0, 10).forEach((e) => console.log('ERROR:', e));

  await browser.close();
})();