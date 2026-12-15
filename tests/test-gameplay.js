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
  
  // Simulate gameplay - drive and change lanes
  for (let i = 0; i < 10; i++) {
    await page.evaluate(() => {
      const gs = window.__GAME.scene.getScene('GameScene');
      if (!gs) return;
      
      // Randomly change lanes or accelerate
      if (Math.random() < 0.3) {
        const lanes = [250, 333, 417, 500, 550];
        gs.player.x = lanes[Math.floor(Math.random() * lanes.length)];
      }
      gs.speed = Math.min(420, gs.speed + 50);
    });
    await page.waitForTimeout(1000);
  }
  
  const result = await page.evaluate(() => {
    const gs = window.__GAME.scene.getScene('GameScene');
    if (!gs) return { error: 'no GameScene' };
    
    return { 
      health: gs.health,
      score: gs.score,
      distance: gs.distance,
      speed: gs.speed,
      level: gs.level,
      playerY: gs.player.y,
      playerBodyTop: gs.player.body?.top,
      playerBodyBottom: gs.player.body?.bottom,
      playerBodyLeft: gs.player.body?.left,
      playerBodyRight: gs.player.body?.right,
      entitiesCount: gs.entities.length,
      currentVehicleTier: gs.currentVehicleTier,
      nextCheckpoint: gs.nextCheckpoint?.label,
    };
  });
  
  console.log('Game state after 10s:', result);
  
  console.log('\n=== ERRORS (' + errors.length + ') ===');
  errors.slice(0, 10).forEach((e) => console.log('ERROR:', e));

  await browser.close();
})();