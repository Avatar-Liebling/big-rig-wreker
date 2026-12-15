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
  await page.waitForTimeout(2000);
  
  // Get player body info
  const result = await page.evaluate(() => {
    const gs = window.__GAME.scene.getScene('GameScene');
    if (!gs) return { error: 'no GameScene' };
    
    const player = gs.player;
    const body = player.body;
    
    return {
      playerX: player.x,
      playerY: player.y,
      playerAngle: player.angle,
      displayWidth: player.displayWidth,
      displayHeight: player.displayHeight,
      bodyWidth: body.width,
      bodyHeight: body.height,
      bodyOffsetX: body.offset.x,
      bodyOffsetY: body.offset.y,
      bodyLeft: body.left,
      bodyRight: body.right,
      bodyTop: body.top,
      bodyBottom: body.bottom,
      bodyCenterX: body.center.x,
      bodyCenterY: body.center.y,
    };
  });
  
  console.log('Player body info:', result);
  
  console.log('\n=== ERRORS (' + errors.length + ') ===');
  errors.slice(0, 10).forEach((e) => console.log('ERROR:', e));

  await browser.close();
})();