import { chromium } from 'playwright';

(async () => {
  const browser = await chromium.launch({ headless: true });
  const page = await browser.newPage({ viewport: { width: 900, height: 560 } });

  const errors = [];
  page.on('console', (m) => { console.log('BROWSER:', m.text()); if (m.type() === 'error') errors.push(m.text()); });
  page.on('pageerror', (e) => errors.push(e.message));

  await page.goto('http://127.0.0.1:4173/', { waitUntil: 'networkidle', timeout: 30000 });
  await page.waitForTimeout(3000);

  // Start the game properly
  await page.evaluate(() => {
    const g = window.__GAME;
    if (g && g.scene) {
      const menu = g.scene.getScene('MenuScene');
      if (menu) menu.scene.start('GameScene');
    }
  });
  
  // Wait for game to start
  await page.waitForTimeout(3000);
  
  // Test frontal collision - spawn a car at various positions
  await page.evaluate(() => {
    const gs = window.__GAME.scene.getScene('GameScene');
    if (!gs) return;
    
    gs.player.x = 417;
    gs.player.y = 340;
    gs.speed = 420;
  });
  
  await page.waitForTimeout(1000);
  
  // Spawn car at different Y positions to test collision detection
  for (let carY of [280, 300, 310, 320, 330]) {
    await page.evaluate((carY) => {
      const gs = window.__GAME.scene.getScene('GameScene');
      if (!gs) return;
      
      // Clear existing test cars
      gs.entities = gs.entities.filter(e => !e.fromTest);
      
      const car = gs.physics.add.sprite(417, carY, 'car_red');
      car.setDisplaySize(60, 35);
      car.setAngle(-90);
      car.body.setSize(48, 28);
      car.body.setOffset(6, 3.5);
      car.body.setImmovable(true);
      car.fromTest = true;
      gs.entities.push(car);
    }, carY);
    
    await page.waitForTimeout(1500);
    
    const result = await page.evaluate(() => {
      const gs = window.__GAME.scene.getScene('GameScene');
      if (!gs) return { error: 'no GameScene' };
      
      const car = gs.entities.find(e => e.fromTest);
      if (!car) return { hit: true, destroyed: true, reason: 'car destroyed', health: gs.health };
      
      const pTop = gs.player.body.top;
      const pBottom = gs.player.body.bottom;
      const cTop = car.body.top;
      const cBottom = car.body.bottom;
      const hit = !(pBottom < cTop || pTop > cBottom);
      
      return {
        carY: car.y,
        carBodyTop: cTop,
        carBodyBottom: cBottom,
        playerBodyTop: pTop,
        playerBodyBottom: pBottom,
        hit: hit,
        health: gs.health,
        destroyed: false,
      };
    });
    
    console.log(`Car at Y=${carY}:`, result);
    
    if (result.destroyed || (result.hit && result.health < 100)) {
      console.log('Collision detected!');
      break;
    }
  }
  
  console.log('\n=== ERRORS (' + errors.length + ') ===');
  errors.slice(0, 10).forEach((e) => console.log('ERROR:', e));

  await browser.close();
})();