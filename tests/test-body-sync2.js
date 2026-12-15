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

  // Test: spawn car via game logic and run updateEntities to sync
  const result = await page.evaluate(() => {
    const gs = window.__GAME.scene.getScene('GameScene');
    if (!gs) return { error: 'no GameScene' };
    
    gs.player.x = 400;
    gs.player.y = 340;
    gs.player.body.updateFromGameObject();
    
    // Spawn car using game logic
    gs.spawnCar();
    const car = gs.entities[gs.entities.length - 1];
    
    // Move car to player position like the game does (simulating it moving down)
    car.x = 400;
    car.y = 305; // 35px ahead
    
    // Now run updateEntities which should sync the body
    gs.updateEntities(1/60);
    
    const carBody = car.body;
    const playerBody = gs.player.body;
    
    return {
      carSprite: { x: car.x, y: car.y },
      carBody: carBody ? { left: carBody.left, right: carBody.right, top: carBody.top, bottom: carBody.bottom } : 'none',
      carBodyExists: !!carBody,
      playerBody: { left: playerBody.left, right: playerBody.right, top: playerBody.top, bottom: playerBody.bottom },
      bodyInSync: carBody && Math.abs(carBody.center.x - car.x) < 1 && Math.abs(carBody.center.y - car.y) < 1,
      collisionHit: gs.checkCollision(car)
    };
  });
  
  console.log('Car sprite:', result.carSprite);
  console.log('Car body:', result.carBody);
  console.log('Car body exists:', result.carBodyExists);
  console.log('Player body:', result.playerBody);
  console.log('Body in sync with sprite:', result.bodyInSync);
  console.log('Collision hit:', result.collisionHit);
  
  console.log('\n=== ERRORS (' + errors.length + ') ===');
  errors.slice(0, 10).forEach((e) => console.log('ERROR:', e));

  await browser.close();
})();