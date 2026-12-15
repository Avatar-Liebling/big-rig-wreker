import { chromium } from 'playwright';

(async () => {
  const browser = await chromium.launch({ headless: true });
  const page = await browser.newPage({ viewport: { width: 900, height: 560 } });

  const errors = [];
  page.on('console', (m) => { console.log('BROWSER:', m.text()); if (m.type() === 'error') errors.push(m.text()); });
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

  // Detailed collision debug - use page.evaluate with console.log inside
  const result = await page.evaluate(() => {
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
    
    // Test car directly in front (same X, 30px ahead)
    const car = gs.physics.add.sprite(400, 305, 'car_red'); // 35px ahead
    car.setDisplaySize(60, 30);
    car.setDepth(6);
    car.kind = 'car';
    car.points = 100;
    car.wrecked = false;
    gs.entities.push(car);
    car.body.updateFromGameObject();
    
    const carBody = car.body;
    
    // Check AABB
    const pLeft = playerBody.left, pRight = playerBody.right, pTop = playerBody.top, pBottom = playerBody.bottom;
    const eLeft = carBody.left, eRight = carBody.right, eTop = carBody.top, eBottom = carBody.bottom;
    
    const playerHit = !(pRight < eLeft || pLeft > eRight || pBottom < eTop || pTop > eBottom);
    
    // Also test checkCollision method
    const methodHit = gs.checkCollision(car);
    
    return { 
      playerSprite, 
      playerBody: { left: pLeft, right: pRight, top: pTop, bottom: pBottom },
      carBody: { left: eLeft, right: eRight, top: eTop, bottom: eBottom },
      aabbHit: playerHit,
      methodHit: methodHit,
      checks: {
        pRight_lt_eLeft: pRight < eLeft,
        pLeft_gt_eRight: pLeft > eRight,
        pBottom_lt_eTop: pBottom < eTop,
        pTop_gt_eBottom: pTop > eBottom
      }
    };
  });
  
  console.log('Player sprite:', result.playerSprite);
  console.log('Player body:', result.playerBody);
  console.log('Car body:', result.carBody);
  console.log('AABB checks:', result.checks);
  console.log('AABB hit:', result.aabbHit);
  console.log('Method hit:', result.methodHit);
  
  console.log('\n=== ERRORS (' + errors.length + ') ===');
  errors.slice(0, 10).forEach((e) => console.log('ERROR:', e));

  await browser.close();
})();