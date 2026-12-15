import { chromium } from 'playwright';

(async () => {
  const browser = await chromium.launch({ headless: true });
  const page = await browser.newPage({ viewport: { width: 900, height: 560 } });

  const errors = [];
  page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
  page.on('pageerror', (e) => errors.push(e.message));

  await page.goto('http://127.0.0.1:4173/', { waitUntil: 'networkidle', timeout: 30000 });
  await page.waitForTimeout(2500);

  await page.evaluate(() => {
    const g = window.__GAME;
    if (!g) return;
    g.scene.getScene('MenuScene')?.scene?.start?.('GameScene');
    const gs = g.scene.getScene('GameScene');
    if (gs) { gs.started = true; gs.health = 100; }
  });
  await page.waitForTimeout(1200);

  const result = await page.evaluate(() => {
    const gs = window.__GAME.scene.getScene('GameScene');
    if (!gs) return { error: 'no GameScene' };

    // Hook the explosion so we observe the real call, not emitter counts.
    let explosionAt = null;
    let explosionTime = -1;
    const realExplosion = gs.massiveExplosion.bind(gs);
    gs.massiveExplosion = function (x, y) {
      explosionAt = { x: Math.round(x), y: Math.round(y) };
      explosionTime = Math.round(performance.now());
      return realExplosion(x, y);
    };

    // Spawn a real car sprite so the tween has a genuine Phaser object.
    const car = gs.physics.add.sprite(gs.player.x + 30, gs.player.y - 20, 'car_red');
    car.setDisplaySize(60, 30);
    car.setDepth(6);
    car.kind = 'car';
    car.points = 100;
    car.wrecked = false;
    gs.entities.push(car);

    const samples = [];
    const startAngle = car.angle;
    const startX = car.x;
    const startY = car.y;
    const wreckTime = performance.now();

    gs.wreck(car);

    return new Promise((resolve) => {
      const iv = setInterval(() => {
        const elapsed = Math.round(performance.now() - wreckTime);
        samples.push({
          t: elapsed,
          alive: !!(car.scene && !car.destroyed),
          angle: Math.round(car.angle),
          moved: Math.round(Math.hypot(car.x - startX, car.y - startY)),
        });
        if (elapsed >= 1600) {
          clearInterval(iv);
          resolve({
            startAngle,
            startX: Math.round(startX),
            startY: Math.round(startY),
            samples,
            explosionAt,
            explosionDelay: explosionTime >= 0 ? explosionTime - Math.round(wreckTime) : null,
            finalDestroyed: !!car.destroyed,
          });
        }
      }, 100);
    });
  });

  console.log('START angle:', result.startAngle, 'pos:', result.startX, result.startY);
  console.log('\n=== TIMELINE (t ms | alive | angle | moved px) ===');
  result.samples.forEach((s) => {
    console.log(
      `  ${String(s.t).padStart(4)} | ${s.alive ? 'yes' : 'NO '} | ${String(s.angle).padStart(5)} | ${String(s.moved).padStart(4)}`
    );
  });
  console.log('\nFinal destroyed:', result.finalDestroyed);

  const angles = result.samples.filter((s) => s.alive).map((s) => s.angle);
  const rotated = Math.max(...angles) - Math.min(...angles);
  const maxMoved = Math.max(...result.samples.map((s) => s.moved));
  console.log('\n=== CHECKS ===');
  console.log('  Rotated during spin:', rotated, 'deg');
  console.log('  Max displacement:', maxMoved, 'px');
  console.log('  Explosion fired:', result.explosionDelay !== null);
  console.log('  Explosion delay:', result.explosionDelay, 'ms');
  console.log('  Explosion at:', JSON.stringify(result.explosionAt));
  console.log('  Car survived past impact:', result.samples.filter((s) => s.alive).length, 'samples');

  console.log('\n=== ERRORS (' + errors.length + ') ===');
  errors.slice(0, 10).forEach((e) => console.log('ERROR:', e));

  await browser.close();
})();