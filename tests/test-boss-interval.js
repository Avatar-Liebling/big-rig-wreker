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

  // Test boss ram - check attack interval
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
    
    // Calculate attack interval
    const isFirstBoss = gs.level <= 12;
    const attackInterval = isFirstBoss ? Math.max(8, 10 - gs.level * 0.1) : Math.max(2.5, 4 - gs.level * 0.15);
    console.log(`Level: ${gs.level}, isFirstBoss: ${isFirstBoss}, attackInterval: ${attackInterval}, attackTimer: ${gs.boss.attackTimer}, attackCooldown: ${gs.boss.attackCooldown}`);
    console.log(`Condition: attackTimer (${gs.boss.attackTimer}) > attackInterval (${attackInterval}) && attackCooldown (${gs.boss.attackCooldown}) <= 0`);
    console.log(`Result: ${gs.boss.attackTimer > attackInterval && gs.boss.attackCooldown <= 0}`);
    
    return { attackInterval, isFirstBoss };
  });
  
  console.log('\n=== ERRORS (' + errors.length + ') ===');
  errors.slice(0, 10).forEach((e) => console.log('ERROR:', e));

  await browser.close();
})();