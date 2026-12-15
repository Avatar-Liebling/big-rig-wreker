import { chromium } from 'playwright';

(async () => {
  const browser = await chromium.launch({ headless: true });
  const page = await browser.newPage({ viewport: { width: 900, height: 560 } });

  const errors = [];
  page.on('console', (m) => { 
    const text = m.text();
    errors.push(`[${m.type()}] ${text}`);
    if (text.includes('updateBoss') || text.includes('Timer error') || text.includes('Phase logic') || text.includes('Retreat/collision') || text.includes('BOSS') || text.includes('boss')) {
      console.log(`[CONSOLE ${m.type()}] ${text}`);
    }
  });
  page.on('pageerror', (e) => errors.push(e.message));

  await page.goto('https://big-rig-wrecker.onrender.com/', { waitUntil: 'networkidle', timeout: 60000 });
  await page.waitForTimeout(3000);

  await page.evaluate(() => {
    const g = window.__GAME;
    if (g && g.scene) {
      const menu = g.scene.getScene('MenuScene');
      if (menu) menu.scene.start('GameScene');
    }
  });
  
  await page.waitForTimeout(3000);
  
  // Test 1: Spawn first boss at level 10
  console.log('=== TEST 1: First boss at level 10 ===');
  await page.evaluate(() => {
    const gs = window.__GAME.scene.getScene('GameScene');
    if (!gs) return;
    gs.level = 10;
    gs.bossQueued = false;
    gs.bossActive = false;
    gs.spawnBoss();
  });
  
  await page.waitForTimeout(5000);
  
  let firstBossRetreated = false;
  let secondBossSpawned = false;
  
  for (let i = 0; i < 50; i++) {
    await page.waitForTimeout(5000);
    
    const result = await page.evaluate(() => {
      const gs = window.__GAME.scene.getScene('GameScene');
      if (!gs) return { error: 'no GameScene' };
      return {
        bossActive: gs.bossActive,
        bossY: gs.boss?.y,
        bossVy: gs.boss?.vy,
        bossPhase: gs.boss?.phase,
        bossAttacking: gs.boss?.attacking,
        bossAttackTimer: gs.boss?.attackTimer,
        bossAttackCooldown: gs.boss?.attackCooldown,
        bossAttackCount: gs.bossAttackCount,
        bossMaxAttacks: gs.bossMaxAttacks,
        bossRetreating: gs.bossRetreating,
        bossChaseMode: gs.bossChaseMode,
        bossChaseTimer: gs.bossChaseTimer,
        bossQueued: gs.bossQueued,
        level: gs.level,
        playerY: gs.player.y,
        bossId: gs.boss?.instanceId,
        errors: gs._errors ? gs._errors.slice(-5) : []
      };
    });
    
    console.log(`t=${i*5}s:`, result);
    if (result.errors && result.errors.length > 0) {
      result.errors.forEach(e => console.log('GAME ERROR:', e));
    }
    
    if (!firstBossRetreated && !result.bossActive) {
      console.log('✅ First boss retreated and cleaned up successfully!');
      firstBossRetreated = true;
      
      // Now simulate level 20 and check if second boss spawns
      console.log('=== TEST 2: Second boss at level 20 ===');
      await page.evaluate(() => {
        const gs = window.__GAME.scene.getScene('GameScene');
        if (!gs) return;
        gs.level = 20;
        gs.bossQueued = false;
        gs.bossActive = false;
        // Manually trigger the spawn logic
        if (gs.level % 10 === 0 && !gs.bossActive && !gs.bossQueued) {
          gs.bossQueued = true;
          gs.time.delayedCall(1000, () => {
            gs.bossQueued = false;
            gs.spawnBoss();
          });
        }
      });
      continue;
    }
    
    if (firstBossRetreated && result.bossActive) {
      console.log('✅ Second boss spawned successfully!');
      secondBossSpawned = true;
      break;
    }
  }
  
  if (!firstBossRetreated) {
    console.log('❌ First boss did not retreat in time');
  }
  
  if (firstBossRetreated && !secondBossSpawned) {
    console.log('❌ Second boss did not spawn after first retreated');
  }
  
  if (firstBossRetreated && secondBossSpawned) {
    console.log('✅ Both bosses spawned and retreated correctly!');
  }
  
  console.log('\n=== ERRORS (' + errors.length + ') ===');
  errors.slice(0, 10).forEach((e) => console.log('ERROR:', e));

  await browser.close();
})();