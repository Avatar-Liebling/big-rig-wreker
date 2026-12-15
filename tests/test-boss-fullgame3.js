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
  
  // Set level to 10
  await page.evaluate(() => {
    const gs = window.__GAME.scene.getScene('GameScene');
    if (gs) {
      gs.level = 10;
      gs.bossQueued = false;
      gs.bossActive = false;
    }
  });
  
  // Wait for boss to spawn (5 seconds) + attack interval (9 seconds) + some extra
  await page.waitForTimeout(20000);

  const result = await page.evaluate(() => {
    const gs = window.__GAME.scene.getScene('GameScene');
    if (!gs) return { error: 'no GameScene' };
    if (!gs.boss || !gs.boss.body) return { error: 'no boss', bossActive: gs.bossActive, level: gs.level };
    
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
      bossActive: gs.bossActive,
      started: gs.started,
      level: gs.level,
    };
  });
  
  console.log('State after 20s:', result);
  
  // Let it run more
  await page.waitForTimeout(30000);
  
  const result2 = await page.evaluate(() => {
    const gs = window.__GAME.scene.getScene('GameScene');
    if (!gs) return { error: 'no GameScene' };
    if (!gs.boss || !gs.boss.body) return { error: 'no boss', bossActive: gs.bossActive, level: gs.level };
    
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
      bossActive: gs.bossActive,
      started: gs.started,
      level: gs.level,
    };
  });
  
  console.log('State after 50s:', result2);
  
  console.log('\n=== ERRORS (' + errors.length + ') ===');
  errors.slice(0, 10).forEach((e) => console.log('ERROR:', e));

  await browser.close();
})();