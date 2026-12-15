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

  // Debug: check updateSpawns logic
  const result = await page.evaluate(() => {
    const gs = window.__GAME.scene.getScene('GameScene');
    if (!gs) return { error: 'no GameScene' };
    
    gs.level = 10;
    gs.spawnBoss();
    gs.player.x = 400;
    gs.player.y = 340;
    gs.boss.x = 400;
    gs.boss.y = 220;
    gs.boss.attackTimer = 10;
    gs.boss.attackCooldown = 0;
    
    console.log('bossActive:', gs.bossActive);
    console.log('boss:', !!gs.boss);
    console.log('boss.active:', gs.boss?.active);
    
    // Manually call updateSpawns
    gs.updateSpawns(1/60);
    
    console.log('After updateSpawns:');
    console.log('boss.attackTimer:', gs.boss.attackTimer);
    console.log('boss.attackCooldown:', gs.boss.attackCooldown);
    console.log('boss.attacking:', gs.boss.attacking);
    console.log('boss.y:', gs.boss.y);
    console.log('boss.vy:', gs.boss.vy);
    console.log('boss.phase:', gs.boss.phase);
    
    return { bossY: gs.boss.y, attacking: gs.boss.attacking };
  });
  
  console.log('\n=== ERRORS (' + errors.length + ') ===');
  errors.slice(0, 10).forEach((e) => console.log('ERROR:', e));

  await browser.close();
})();