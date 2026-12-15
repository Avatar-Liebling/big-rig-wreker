import { chromium } from 'playwright';

(async () => {
  const browser = await chromium.launch({ headless: true });
  const page = await browser.newPage({ viewport: { width: 900, height: 560 } });

  const errors = [];
  page.on('console', (m) => { 
    const text = m.text();
    errors.push(`[${m.type()}] ${text}`);
    if (text.includes('UNLOCKED') || text.includes('upgrade') || text.includes('Vehicle') || text.includes('vehicle') || text.includes('Next:') || text.includes('checkpoint') || text.includes('Checkpoint') || text.includes('PICKUP') || text.includes('SEMI') || text.includes('BIG RIG') || text.includes('ROAD TRAIN') || text.includes('JUGGERNAUT')) {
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
  
  // Set up test: start at distance 0
  await page.evaluate(() => {
    const gs = window.__GAME.scene.getScene('GameScene');
    if (!gs) return;
    gs.distance = 0;
    gs.currentVehicleTier = -1; // Start with pickup
    gs.nextCheckpoint = gs.checkpoints[0]; // First upgrade at 5000m
    gs.vehicleUpgradePending = false;
  });

  await page.waitForTimeout(2000);
  
  // Simulate gameplay to reach upgrade distances
  for (let i = 0; i < 15; i++) {
    await page.waitForTimeout(3000);
    
    const result = await page.evaluate(() => {
      const gs = window.__GAME.scene.getScene('GameScene');
      if (!gs) return { error: 'no GameScene' };
      return {
        distance: gs.distance,
        currentVehicleTier: gs.currentVehicleTier,
        nextCheckpoint: gs.nextCheckpoint ? { distance: gs.nextCheckpoint.distance, vehicle: gs.nextCheckpoint.vehicle, label: gs.nextCheckpoint.label } : null,
        vehicleUpgradePending: gs.vehicleUpgradePending,
        playerTexture: gs.player?.texture?.key,
        level: gs.level,
        score: gs.score,
        speed: gs.speed,
      };
    });
    
    console.log(`t=${i*3}s:`, result);
    if (result.errors && result.errors.length > 0) {
      result.errors.forEach(e => console.log('GAME ERROR:', e));
    }
    
    // Speed up time by simulating distance increase
    await page.evaluate(() => {
      const gs = window.__GAME.scene.getScene('GameScene');
      if (gs) {
        gs.distance += 5000; // Add 5000m each check
      }
    });
  }

  console.log('\n=== ERRORS (' + errors.length + ') ===');
  errors.slice(0, 10).forEach((e) => console.log('ERROR:', e));

  await browser.close();
})();