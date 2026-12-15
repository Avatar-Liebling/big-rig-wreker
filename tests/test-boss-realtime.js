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
    const gs = window.__GAME.scene.getScene('GameScene');
    if (!gs) return;
    if (!gs.entities) gs.create();
    gs.started = true;
    gs.paused = false;
    gs.level = 10;
    gs.spawnBoss();
    gs.player.x = 400;
    gs.player.y = 340;
    gs.boss.x = 400;
    gs.boss.y = -100;
    gs.boss.attackTimer = 0;
    gs.boss.attackCooldown = 0;
  });

  // Let game run for 20 real seconds
  await page.waitForTimeout(20000);

  const result = await page.evaluate(() => {
    const gs = window.__GAME.scene.getScene('GameScene');
    if (!gs || !gs.boss || !gs.boss.body) return { error: 'no boss' };
    
    // We can't easily get history, just final state
    const boss = gs.boss;
    const pLeft = gs.player.body.left, pRight = gs.player.body.right, pTop = gs.player.body.top, pBottom = gs.player.body.bottom;
    const bLeft = boss.body.left, bRight = boss.body.right, bTop = boss.body.top, bBottom = boss.body.bottom;
    const hit = !(pRight < bLeft || pLeft > bRight || pBottom < bTop || pTop > bBottom);
    
    return {
      bossSpriteY: boss.y,
      bossBodyTop: bTop,
      bossBodyBottom: bBottom,
      playerBodyTop: pTop,
      playerBodyBottom: pBottom,
      distance: gs.player.y - boss.y,
      phase: boss.phase,
      attacking: boss.attacking,
      attackTimer: boss.attackTimer,
      attackCooldown: boss.attackCooldown,
      bossVy: boss.vy,
      hit: hit,
    };
  });
  
  console.log('Final state:', result);
  
  console.log('\n=== ERRORS (' + errors.length + ') ===');
  errors.slice(0, 10).forEach((e) => console.log('ERROR:', e));

  await browser.close();
})();