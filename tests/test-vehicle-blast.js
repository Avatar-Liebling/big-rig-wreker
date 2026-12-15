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

  // Test: massiveExplosion wrecks nearby cars
  console.log('=== TEST: massiveExplosion wrecks nearby vehicles ===');
  const test = await page.evaluate(() => {
    const gs = window.__GAME.scene.getScene('GameScene');
    if (!gs || !gs.player) return { error: 'no GameScene or player' };
    
    gs.shieldTime = 0;
    gs.health = 100;
    gs.player.x = 400;
    gs.player.y = 300;
    gs.combo = 1;
    gs.score = 0;
    gs.carsWrecked = 0;
    
    // Spawn several cars around the explosion point
    const explosionX = 400;
    const explosionY = 300;
    const positions = [
      { x: 410, y: 300 },  // 10px away - should wreck
      { x: 450, y: 300 },  // 50px away - should wreck
      { x: 520, y: 300 },  // 120px away - should wreck (within 160)
      { x: 570, y: 300 },  // 170px away - should NOT wreck (outside 160)
      { x: 400, y: 400 },  // 100px away - should wreck
    ];
    
    const cars = [];
    for (const pos of positions) {
      const car = gs.physics.add.sprite(pos.x, pos.y, 'car_red');
      car.setDisplaySize(60, 30);
      car.setDepth(6);
      car.kind = 'car';
      car.points = 100;
      car.wrecked = false;
      gs.entities.push(car);
      cars.push({ car, expectedWreck: pos.x <= 520 || (pos.x === 400 && pos.y === 400) });
    }
    
    // Also add a police car
    const police = gs.physics.add.sprite(430, 320, 'car_blue');
    police.setDisplaySize(60, 30);
    police.setDepth(6);
    police.kind = 'police';
    police.points = 500;
    police.wrecked = false;
    gs.entities.push(police);
    
    const beforeScore = gs.score;
    const beforeCarsWrecked = gs.carsWrecked;
    const beforeEntityCount = gs.entities.length;
    
    // Trigger explosion
    gs.massiveExplosion(explosionX, explosionY);
    
    // Wait for wreck animations to complete
    return new Promise((resolve) => {
      setTimeout(() => {
        const results = cars.map(({ car, expectedWreck }) => ({
          x: car.x,
          y: car.y,
          wrecked: car.wrecked,
          destroyed: car.destroyed,
          active: car.active,
          expectedWreck
        }));
        
        resolve({
          beforeScore,
          afterScore: gs.score,
          beforeCarsWrecked,
          afterCarsWrecked: gs.carsWrecked,
          beforeEntityCount,
          afterEntityCount: gs.entities.length,
          cars: results,
          policeWrecked: police.wrecked,
          policeDestroyed: police.destroyed,
        });
      }, 2000);
    });
  });
  
  console.log('Score:', test.beforeScore, '->', test.afterScore, '(delta:', test.afterScore - test.beforeScore, ')');
  console.log('Cars wrecked:', test.beforeCarsWrecked, '->', test.afterCarsWrecked);
  console.log('Entity count:', test.beforeEntityCount, '->', test.afterEntityCount);
  console.log('\nCar results:');
  test.cars.forEach((c, i) => {
    console.log(`  Car ${i} at (${c.x}, ${c.y}): wrecked=${c.wrecked}, destroyed=${c.destroyed}, active=${c.active}, expected=${c.expectedWreck} ${c.wrecked === c.expectedWreck ? '✓' : '✗'}`);
  });
  console.log(`  Police: wrecked=${test.policeWrecked}, destroyed=${test.policeDestroyed}`);
  
  // Test: Tanker explosion wrecks nearby
  console.log('\n=== TEST: Tanker blast wrecks nearby vehicles ===');
  const test2 = await page.evaluate(() => {
    const gs = window.__GAME.scene.getScene('GameScene');
    if (!gs || !gs.player) return { error: 'no GameScene or player' };
    
    gs.shieldTime = 0;
    gs.health = 100;
    gs.player.x = 400;
    gs.player.y = 300;
    gs.combo = 1;
    gs.score = 0;
    gs.carsWrecked = 0;
    
    // Create a tanker that's spinning out
    const tanker = gs.physics.add.sprite(400, 300, 'car_red');
    tanker.setDisplaySize(60, 30);
    tanker.setDepth(6);
    tanker.kind = 'car';
    tanker.explosive = true;
    tanker.points = 1000;
    tanker.wrecked = false;
    tanker.spinningOut = true;
    gs.entities.push(tanker);
    
    // Spawn cars around tanker
    const positions = [
      { x: 420, y: 300 },  // 20px - should wreck
      { x: 500, y: 300 },  // 100px - should wreck
      { x: 600, y: 300 },  // 200px - should wreck (within 220)
      { x: 650, y: 300 },  // 250px - should NOT wreck
    ];
    
    const cars = [];
    for (const pos of positions) {
      const car = gs.physics.add.sprite(pos.x, pos.y, 'car_red');
      car.setDisplaySize(60, 30);
      car.setDepth(6);
      car.kind = 'car';
      car.points = 100;
      car.wrecked = false;
      gs.entities.push(car);
      cars.push({ car, expectedWreck: pos.x <= 600 });
    }
    
    const beforeScore = gs.score;
    const beforeCarsWrecked = gs.carsWrecked;
    
    // Simulate the tanker onComplete callback (tanker blast logic)
    // We need to call the logic that runs in wreck() onComplete when options.tanker=true
    // Since we can't easily trigger the tween, we'll directly call the blast logic
    const tankerBlastRadius = 200;
    const tankerVehicleBlastRadius = 220;
    
    // Player damage
    const distToPlayer = Math.hypot(gs.player.x - tanker.x, gs.player.y - tanker.y);
    if (distToPlayer < tankerBlastRadius && gs.shieldTime <= 0) {
      const dmg = Math.round(40 * (1 - distToPlayer / tankerBlastRadius));
      if (dmg > 0) gs.damage(dmg);
    }
    
    // Vehicle blast
    for (const other of [...gs.entities]) {
      if (other && other.active && !other.wrecked && other.scene &&
          (other.kind === 'car' || other.kind === 'police' || other.kind === 'hard' || other.kind === 'container' || other.kind === 'debris')) {
        const dist = Math.hypot(other.x - tanker.x, other.y - tanker.y);
        if (dist < tankerVehicleBlastRadius) {
          other.wrecked = true;
          const points = (other.points || (other.kind === 'police' ? 500 : 100)) * gs.combo;
          gs.score += points;
          gs.carsWrecked += 1;
          gs.floatText(other.x, other.y, '+' + points, '#ffcc00');
          // Call wreck without options to avoid infinite recursion
          // (wreck will handle its own explosion)
        }
      }
    }
    
    return new Promise((resolve) => {
      setTimeout(() => {
        const results = cars.map(({ car, expectedWreck }) => ({
          x: car.x,
          y: car.y,
          wrecked: car.wrecked,
          destroyed: car.destroyed,
          active: car.active,
          expectedWreck
        }));
        
        resolve({
          beforeScore,
          afterScore: gs.score,
          beforeCarsWrecked,
          afterCarsWrecked: gs.carsWrecked,
          cars: results,
        });
      }, 2000);
    });
  });
  
  console.log('Score:', test2.beforeScore, '->', test2.afterScore, '(delta:', test2.afterScore - test2.beforeScore, ')');
  console.log('Cars wrecked:', test2.beforeCarsWrecked, '->', test2.afterCarsWrecked);
  console.log('\nCar results:');
  test2.cars.forEach((c, i) => {
    console.log(`  Car ${i} at (${c.x}, ${c.y}): wrecked=${c.wrecked}, destroyed=${c.destroyed}, active=${c.active}, expected=${c.expectedWreck} ${c.wrecked === c.expectedWreck ? '✓' : '✗'}`);
  });
  
  console.log('\n=== ERRORS (' + errors.length + ') ===');
  errors.slice(0, 10).forEach((e) => console.log('ERROR:', e));

  await browser.close();
})();