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
  
  // Play the game normally - just drive forward and see if we hit things
  const result = await page.evaluate(() => {
    const gs = window.__GAME.scene.getScene('GameScene');
    if (!gs) return { error: 'no GameScene' };
    
    // Position player in center lane
    gs.player.x = 417; // center lane
    gs.player.y = 340;
    gs.speed = 420; // max speed
    
    // Get all entities and their positions
    const entitiesInfo = gs.entities.map((e, i) => ({
      index: i,
      texture: e.texture?.key || 'none',
      x: e.x,
      y: e.y,
      bodyTop: e.body?.top,
      bodyBottom: e.body?.bottom,
      bodyLeft: e.body?.left,
      bodyRight: e.body?.right,
    }));
    
    return {
      playerY: gs.player.y,
      playerBodyTop: gs.player.body?.top,
      playerBodyBottom: gs.player.body?.bottom,
      playerBodyLeft: gs.player.body?.left,
      playerBodyRight: gs.player.body?.right,
      entities: entitiesInfo,
    };
  });
  
  console.log('Initial state:', result);
  
  // Let game run for a bit
  await page.waitForTimeout(5000);
  
  const result2 = await page.evaluate(() => {
    const gs = window.__GAME.scene.getScene('GameScene');
    if (!gs) return { error: 'no GameScene' };
    
    const entitiesInfo = gs.entities.map((e, i) => ({
      index: i,
      texture: e.texture?.key || 'none',
      x: e.x,
      y: e.y,
      bodyTop: e.body?.top,
      bodyBottom: e.body?.bottom,
      bodyLeft: e.body?.left,
      bodyRight: e.body?.right,
    }));
    
    return {
      playerY: gs.player.y,
      playerBodyTop: gs.player.body?.top,
      playerBodyBottom: gs.player.body?.bottom,
      playerBodyLeft: gs.player.body?.left,
      playerBodyRight: gs.player.body?.right,
      health: gs.health,
      speed: gs.speed,
      entities: entitiesInfo,
    };
  });
  
  console.log('After 5s:', result2);
  
  console.log('\n=== ERRORS (' + errors.length + ') ===');
  errors.slice(0, 10).forEach((e) => console.log('ERROR:', e));

  await browser.close();
})();