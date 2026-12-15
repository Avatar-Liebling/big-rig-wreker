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

  // Test boss chase mode - does it overlap player?
  const result = await page.evaluate(() => {
    const gs = window.__GAME.scene.getScene('GameScene');
    if (!gs) return { error: 'no GameScene' };
    
    gs.level = 10;
    gs.spawnBoss();
    gs.player.x = 400;
    gs.player.y = 340;
    gs.boss.x = 400;
    gs.boss.y = 220;
    
    // Force chase mode
    gs.bossChaseMode = true;
    gs.bossChaseTimer = 8;
    
    const positions = [];
    for (let i = 0; i < 120; i++) {
      gs.updateBoss(1/60);
      const boss = gs.boss;
      const playerBody = gs.player.body;
      const bossBody = boss.body;
      
      // Check collision
      const pLeft = playerBody.left, pRight = playerBody.right, pTop = playerBody.top, pBottom = playerBody.bottom;
      const bLeft = bossBody.left, bRight = bossBody.right, bTop = bossBody.top, bBottom = bossBody.bottom;
      
      const hit = !(pRight < bLeft || pLeft > bRight || pBottom < bTop || pTop > bBottom);
      
      positions.push({
        frame: i,
        bossY: boss.y,
        bossVY: boss.vy,
        distance: gs.player.y - boss.y,
        chaseMode: gs.bossChaseMode,
        hit: hit,
        bossBody: { left: bLeft, right: bRight, top: bTop, bottom: bBottom },
        playerBody: { left: pLeft, right: pRight, top: pTop, bottom: pBottom }
      });
      
      if (hit) {
        console.log(`COLLISION at frame ${i}: bossY=${boss.y.toFixed(1)}, dist=${(gs.player.y - boss.y).toFixed(1)}`);
        console.log('  Boss body:', { left: bLeft, right: bRight, top: bTop, bottom: bBottom });
        console.log('  Player body:', { left: pLeft, right: pRight, top: pTop, bottom: pBottom });
      }
    }
    
    return positions;
  });
  
  const collisions = result.filter(p => p.hit);
  console.log(`\nTotal collisions: ${collisions.length}`);
  if (collisions.length > 0) {
    console.log('First collision:', collisions[0]);
    console.log('Last collision:', collisions[collisions.length - 1]);
  }
  
  console.log('\n=== ERRORS (' + errors.length + ') ===');
  errors.slice(0, 10).forEach((e) => console.log('ERROR:', e));

  await browser.close();
})();