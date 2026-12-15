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

  // Test boss ram attack - trace attack timer
  const result = await page.evaluate(() => {
    const gs = window.__GAME.scene.getScene('GameScene');
    if (!gs) return { error: 'no GameScene' };
    
    gs.level = 10;
    gs.spawnBoss();
    gs.player.x = 400;
    gs.player.y = 340;
    gs.boss.x = 400;
    gs.boss.y = 220;
    gs.boss.attackTimer = 10; // Force attack ready
    gs.boss.attackCooldown = 0;
    
    const positions = [];
    for (let i = 0; i < 180; i++) {
      const before = {
        attackTimer: gs.boss.attackTimer,
        attackCooldown: gs.boss.attackCooldown,
        attacking: gs.boss.attacking,
        phase: gs.boss.phase
      };
      gs.updateBoss(1/60);
      const after = {
        attackTimer: gs.boss.attackTimer,
        attackCooldown: gs.boss.attackCooldown,
        attacking: gs.boss.attacking,
        phase: gs.boss.phase
      };
      
      if (before.attackTimer !== after.attackTimer || before.attackCooldown !== after.attackCooldown || before.attacking !== after.attacking) {
        positions.push({
          frame: i,
          before,
          after,
          bossY: gs.boss.y
        });
      }
    }
    
    return positions;
  });
  
  console.log('Attack state changes:');
  result.forEach(f => console.log(`  Frame ${f.frame}: bossY=${f.bossY.toFixed(1)}, timer ${f.before.attackTimer.toFixed(2)}->${f.after.attackTimer.toFixed(2)}, cooldown ${f.before.attackCooldown.toFixed(2)}->${f.after.attackCooldown.toFixed(2)}, attacking ${f.before.attacking}->${f.after.attacking}`));

  console.log('\n=== ERRORS (' + errors.length + ') ===');
  errors.slice(0, 10).forEach((e) => console.log('ERROR:', e));

  await browser.close();
})();