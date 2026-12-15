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

  // Detailed collision debug
  console.log('=== DETAILED COLLISION DEBUG ===');
  const test = await page.evaluate(() => {
    const gs = window.__GAME.scene.getScene('GameScene');
    if (!gs) return { error: 'no GameScene' };
    
    // Reset player to known position
    gs.player.x = 400;
    gs.player.y = 340;
    gs.player.body.setSize(56, 40);
    gs.player.body.setOffset(17, 3);
    
    // Update physics body position
    gs.player.body.updateFromGameObject();
    
    const playerBody = gs.player.body;
    const playerSprite = { x: gs.player.x, y: gs.player.y };
    
    console.log('Player sprite:', playerSprite);
    console.log('Player body bounds:', { left: playerBody.left, right: playerBody.right, top: playerBody.top, bottom: playerBody.bottom });
    console.log('Player body center:', { x: playerBody.center.x, y: playerBody.center.y });
    
    // Test car directly in front (same X, 30px ahead)
    // Player body top = 319.3, so car bottom should be > 319.3 to overlap
    // Car height 30, so car center Y = 292.5 gives top=277.5, bottom=307.5 - NO overlap
    // Car center Y = 304 gives top=289, bottom=319 - BARELY touch
    // Car center Y = 305 gives top=290, bottom=320 - overlaps
    
    const car = gs.physics.add.sprite(400, 305, 'car_red'); // 35px ahead
    car.setDisplaySize(60, 30);
    car.setDepth(6);
    car.kind = 'car';
    car.points = 100;
    car.wrecked = false;
    gs.entities.push(car);
    car.body.updateFromGameObject();
    
    const carBody = car.body;
    console.log('Car body bounds:', { left: carBody.left, right: carBody.right, top: carBody.top, bottom: carBody.bottom });
    
    // Check AABB
    const pLeft = playerBody.left, pRight = playerBody.right, pTop = playerBody.top, pBottom = playerBody.bottom;
    const eLeft = carBody.left, eRight = carBody.right, eTop = carBody.top, eBottom = carBody.bottom;
    
    const playerHit = !(pRight < eLeft || pLeft > eRight || pBottom < eTop || pTop > eBottom);
    
    console.log('AABB check:');
    console.log('  pRight < eLeft:', pRight, '<', eLeft, '=', pRight < eLeft);
    console.log('  pLeft > eRight:', pLeft, '>', eRight, '=', pLeft > eRight);
    console.log('  pBottom < eTop:', pBottom, '<', eTop, '=', pBottom < eTop);
    console.log('  pTop > eBottom:', pTop, '>', eBottom, '=', pTop > eBottom);
    console.log('  playerHit:', playerHit);
    
    // Also test checkCollision method
    const methodHit = gs.checkCollision(car);
    console.log('checkCollision() result:', methodHit);
    
    return { playerHit: playerHit, methodHit: methodHit };
  });
  
  console.log('\n=== BOSS CHASE MODE TEST ===');
  const test2 = await page.evaluate(() => {
    const gs = window.__GAME.scene.getScene('GameScene');
    if (!gs) return { error: 'no GameScene' };
    
    gs.level = 10;
    gs.spawnBoss();
    gs.player.x = 400;
    gs.player.y = 340;
    gs.boss.x = 400;
    gs.boss.y = 220; // At clamp position
    
    // Force chase mode
    gs.bossChaseMode = true;
    gs.bossChaseTimer = 8;
    
    const positions = [];
    for (let i = 0; i < 60; i++) {
      gs.updateBoss(1/60);
      const boss = gs.boss;
      positions.push({
        y: boss.y,
        playerY: gs.player.y,
        distance: gs.player.y - boss.y,
        chaseMode: gs.bossChaseMode
      });
    }
    
    return positions;
  });
  
  console.log('Boss positions during chase (first 5, then every 10):');
  test2.forEach((p, i) => {
    if (i < 5 || i % 10 === 0) {
      console.log(`  Frame ${i}: bossY=${p.y.toFixed(1)}, dist=${p.distance.toFixed(1)}, chase=${p.chaseMode}`);
    }
  });
  
  const minDist = Math.min(...test2.map(p => p.distance));
  console.log(`Min distance during chase: ${minDist.toFixed(1)}`);
  
  console.log('\n=== ERRORS (' + errors.length + ') ===');
  errors.slice(0, 10).forEach((e) => console.log('ERROR:', e));

  await browser.close();
})();