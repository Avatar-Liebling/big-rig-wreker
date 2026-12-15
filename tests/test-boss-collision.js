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
  
  // Test boss spawn and collision
  const result = await page.evaluate(() => {
    const gs = window.__GAME.scene.getScene('GameScene');
    if (!gs) return { error: 'no GameScene' };
    
    // Force level 10 and spawn boss
    gs.level = 10;
    gs.bossQueued = false;
    gs.bossActive = false;
    gs.spawnBoss();
    
    return { 
      bossSpawned: !!gs.boss,
      bossY: gs.boss?.y,
      bossBodyTop: gs.boss?.body?.top,
      bossBodyBottom: gs.boss?.body?.bottom,
      bossBodyLeft: gs.boss?.body?.left,
      bossBodyRight: gs.boss?.body?.right,
      playerY: gs.player.y,
      playerBodyTop: gs.player.body?.top,
      playerBodyBottom: gs.player.body?.bottom,
      playerBodyLeft: gs.player.body?.left,
      playerBodyRight: gs.player.body?.right,
    };
  });
  
  console.log('Boss spawn:', result);
  
  // Wait for boss to appear
  await page.waitForTimeout(5000);
  
  const result2 = await page.evaluate(() => {
    const gs = window.__GAME.scene.getScene('GameScene');
    if (!gs) return { error: 'no GameScene' };
    
    return { 
      bossY: gs.boss?.y,
      bossBodyTop: gs.boss?.body?.top,
      bossBodyBottom: gs.boss?.body?.bottom,
      bossBodyLeft: gs.boss?.body?.left,
      bossBodyRight: gs.boss?.body?.right,
      bossPhase: gs.boss?.phase,
      bossAttacking: gs.boss?.attacking,
      playerY: gs.player.y,
      playerBodyTop: gs.player.body?.top,
      playerBodyBottom: gs.player.body?.bottom,
      playerBodyLeft: gs.player.body?.left,
      playerBodyRight: gs.player.body?.right,
      health: gs.health,
    };
  });
  
  console.log('After 5s:', result2);
  
  // Test player ramming boss
  await page.evaluate(() => {
    const gs = window.__GAME.scene.getScene('GameScene');
    if (gs && gs.boss) {
      gs.player.x = gs.boss.x;
      gs.player.y = gs.boss.y + 40;
      gs.speed = 420;
      gs.nitroActive = 5;
      gs.boss.attacking = false;
      gs.boss.attackCooldown = 10;
      gs.bossRamCooldown = 0;
    }
  });
  
  await page.waitForTimeout(3000);
  
  const result3 = await page.evaluate(() => {
    const gs = window.__GAME.scene.getScene('GameScene');
    if (!gs) return { error: 'no GameScene' };
    
    return { 
      bossY: gs.boss?.y,
      bossHealth: gs.bossHealth,
      bossMaxHealth: gs.bossMaxHealth,
      playerY: gs.player.y,
      health: gs.health,
      speed: gs.speed,
    };
  });
  
  console.log('After ram:', result3);
  
  console.log('\n=== ERRORS (' + errors.length + ') ===');
  errors.slice(0, 10).forEach((e) => console.log('ERROR:', e));

  await browser.close();
})();