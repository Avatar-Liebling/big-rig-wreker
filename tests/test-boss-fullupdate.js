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

  // Test boss ram with full scene update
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
    
    const positions = [];
    for (let i = 0; i < 100; i++) {
      // Call the scene's update method which runs tweens
      gs.update(1/60, 1/60 * 1000);
      
      const boss = gs.boss;
      
      // Check collision
      const pLeft = gs.player.body.left, pRight = gs.player.body.right, pTop = gs.player.body.top, pBottom = gs.player.body.bottom;
      const bLeft = boss.body.left, bRight = boss.body.right, bTop = boss.body.top, bBottom = boss.body.bottom;
      
      const hit = !(pRight < bLeft || pLeft > bRight || pBottom < bTop || pTop > bBottom);
      
      positions.push({
        frame: i,
        bossY: boss.y,
        bossVY: boss.vy,
        distance: gs.player.y - boss.y,
        phase: boss.phase,
        attacking: boss.attacking,
        attackTimer: boss.attackTimer,
        attackCooldown: boss.attackCooldown,
        hit: hit,
        bossBody: { left: bLeft, right: bRight, top: bTop, bottom: bBottom },
        playerBody: { left: pLeft, right: pRight, top: pTop, bottom: pBottom }
      });
      
      if (hit) {
        console.log(`COLLISION at frame ${i}: bossY=${boss.y.toFixed(1)}, dist=${(gs.player.y - boss.y).toFixed(1)}, phase=${boss.phase}, attacking=${boss.attacking}`);
      }
    }
    
    return positions;
  });
  
  // Find frames where boss Y changes significantly (ram)
  const ramFrames = result.filter((p, idx) => {
    const prev = result[Math.max(0, idx-1)];
    return Math.abs(p.bossY - (prev?.bossY || 0)) > 1;
  });
  console.log('Major Y changes (possible ram):');
  ramFrames.slice(0, 20).forEach(f => console.log(`  Frame ${f.frame}: bossY=${f.bossY.toFixed(1)}, dist=${f.distance.toFixed(1)}, phase=${f.phase}, attacking=${f.attacking}`));
  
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