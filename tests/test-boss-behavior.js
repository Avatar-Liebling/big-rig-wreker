import { chromium } from 'playwright';

(async () => {
  const browser = await chromium.launch({ headless: true });
  const page = await browser.newPage({ viewport: { width: 900, height: 560 } });

  const errors = [];
  page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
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

  // Test boss behavior over time - verify it stays far enough back
  console.log('=== TEST: Boss behavior over time (first boss) ===');
  const test = await page.evaluate(() => {
    const gs = window.__GAME.scene.getScene('GameScene');
    if (!gs) return { error: 'no GameScene' };
    
    gs.level = 10;
    gs.spawnBoss();
    gs.player.y = 340; // Standard player position
    gs.player.x = 400;
    
    const positions = [];
    const maxFrames = 180; // ~3 seconds at 60fps
    
    return new Promise((resolve) => {
      const interval = setInterval(() => {
        if (positions.length >= maxFrames) {
          clearInterval(interval);
          resolve({ positions });
          return;
        }
        
        const boss = gs.boss;
        if (boss && boss.active) {
          // Simulate update
          gs.updateBoss(1/60);
          positions.push({
            y: boss.y,
            vy: boss.vy,
            phase: boss.phase,
            attackTimer: boss.attackTimer,
            attackCooldown: boss.attackCooldown,
            distanceToPlayer: gs.player.y - boss.y,
            x: boss.x
          });
        } else {
          clearInterval(interval);
          resolve({ positions });
        }
      }, 16);
    });
  });
  
  console.log('Boss positions over time (first 10, then every 20):');
  test.positions.forEach((p, i) => {
    if (i < 10 || i % 20 === 0) {
      console.log(`  Frame ${i}: y=${p.y.toFixed(1)}, vy=${p.vy.toFixed(1)}, phase=${p.phase}, dist=${p.distanceToPlayer.toFixed(1)}, x=${p.x.toFixed(1)}`);
    }
  });
  
  const maxBossY = Math.max(...test.positions.map(p => p.y));
  const minDistance = Math.min(...test.positions.map(p => p.distanceToPlayer));
  console.log(`\nMax boss Y: ${maxBossY.toFixed(1)}`);
  console.log(`Min distance to player: ${minDistance.toFixed(1)}`);
  console.log(`Boss stays at safe distance (dist > 80): ${minDistance > 80 ? 'YES' : 'NO'}`);
  
  console.log('\n=== ERRORS (' + errors.length + ') ===');
  errors.slice(0, 10).forEach((e) => console.log('ERROR:', e));

  await browser.close();
})();