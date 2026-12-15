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

  // Debug: check if update runs updateSpawns
  const result = await page.evaluate(() => {
    const gs = window.__GAME.scene.getScene('GameScene');
    if (!gs) return { error: 'no GameScene' };
    
    gs.started = true;
    gs.paused = false;
    
    gs.level = 10;
    gs.spawnBoss();
    gs.player.x = 400;
    gs.player.y = 340;
    gs.boss.x = 400;
    gs.boss.y = 220;
    gs.boss.attackTimer = 10;
    gs.boss.attackCooldown = 0;
    
    // Wrap updateSpawns
    const originalUpdateSpawns = gs.updateSpawns.bind(gs);
    gs.updateSpawns = function(dt) {
      console.log('updateSpawns called with dt:', dt, 'bossActive:', gs.bossActive);
      return originalUpdateSpawns(dt);
    };
    
    // Wrap updateBoss
    const originalUpdateBoss = gs.updateBoss.bind(gs);
    gs.updateBoss = function(dt) {
      console.log('updateBoss called with dt:', dt);
      return originalUpdateBoss(dt);
    };
    
    const tweenEvents = [];
    const originalTweenAdd = gs.tweens.add.bind(gs.tweens);
    gs.tweens.add = function(config) {
      if (config.targets === gs.boss && config.y !== undefined) {
        tweenEvents.push({ frame: currentFrame, config: { y: config.y, duration: config.duration, ease: config.ease } });
        console.log(`TWEEN CREATED at frame ${currentFrame}: targetY=${config.y}, duration=${config.duration}, ease=${config.ease}`);
      }
      return originalTweenAdd(config);
    };
    
    const positions = [];
    for (let i = 0; i < 10; i++) {
      currentFrame = i;
      gs.update(i * 1000/60, 1000/60);
      
      const boss = gs.boss;
      positions.push({
        frame: i,
        bossY: boss.y,
        bossVY: boss.vy,
        distance: gs.player.y - boss.y,
        phase: boss.phase,
        attacking: boss.attacking,
        attackTimer: boss.attackTimer,
        attackCooldown: boss.attackCooldown,
      });
    }
    
    return { positions, tweenEvents };
  });
  
  console.log('Tween events:', result.tweenEvents);
  
  console.log('\n=== ERRORS (' + errors.length + ') ===');
  errors.slice(0, 10).forEach((e) => console.log('ERROR:', e));

  await browser.close();
})();