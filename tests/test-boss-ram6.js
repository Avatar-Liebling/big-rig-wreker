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
  
  // Set level to 10, force boss spawn immediately
  await page.evaluate(() => {
    const gs = window.__GAME.scene.getScene('GameScene');
    if (gs) {
      gs.level = 10;
      gs.bossQueued = false;
      gs.bossActive = false;
      gs.spawnBoss();
      gs.boss.attackTimer = 8.5;
      gs.boss.attackCooldown = 0;
    }
  });
  
  // Wait for boss to appear and stop
  await page.waitForTimeout(5000);
  
  // Position player to ram boss - use nitro
  await page.evaluate(() => {
    const gs = window.__GAME.scene.getScene('GameScene');
    if (gs && gs.boss) {
      gs.speed = 420; // Max speed
      gs.nitroActive = 10; // Active nitro (longer duration)
      gs.player.x = gs.boss.x; // Same lane
      gs.player.y = gs.boss.y + 40; // Just below boss body
      gs.boss.attacking = false;
      gs.boss.attackCooldown = 10;
      gs.bossRamCooldown = 0;
      
      // Patch checkCollision to log
      const originalCheckCollision = gs.checkCollision.bind(gs);
      gs.checkCollision = function(entity) {
        const result = originalCheckCollision(entity);
        if (entity === gs.boss) {
          console.log('checkCollision(boss):', result, 'playerBody:', { 
            left: gs.player.body?.left, right: gs.player.body?.right, 
            top: gs.player.body?.top, bottom: gs.player.body?.bottom 
          }, 'bossBody:', {
            left: entity.body?.left, right: entity.body?.right,
            top: entity.body?.top, bottom: entity.body?.bottom
          });
        }
        return result;
      };
    }
  });
  
  // Let collision happen for several frames
  await page.waitForTimeout(3000);
  
  const result = await page.evaluate(() => {
    const gs = window.__GAME.scene.getScene('GameScene');
    if (!gs) return { error: 'no GameScene' };
    if (!gs.boss || !gs.boss.body) return { error: 'no boss', bossActive: gs.bossActive, bossHealth: gs.bossHealth, bossMaxHealth: gs.bossMaxHealth };
    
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
      bossHealth: gs.bossHealth,
      bossMaxHealth: gs.bossMaxHealth,
      speed: gs.speed,
      playerX: gs.player.x,
      playerY: gs.player.y,
      bossX: boss.x,
      bossRamCooldown: gs.bossRamCooldown,
      nitroActive: gs.nitroActive,
    };
  });
  
  console.log('After ram attempt:', result);
  
  console.log('\n=== ERRORS (' + errors.length + ') ===');
  errors.slice(0, 10).forEach((e) => console.log('ERROR:', e));

  await browser.close();
})();