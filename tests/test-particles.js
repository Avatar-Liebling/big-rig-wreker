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
  await page.waitForTimeout(1500);

  const result = await page.evaluate(() => {
    const gs = window.__GAME.scene.getScene('GameScene');
    if (!gs) return { error: 'no GameScene' };
    const fake = { x: 400, y: 300, angle: 0, kind: 'car', wrecked: false, scene: gs, destroyed: false,
      destroy() { this.destroyed = true; } };
    gs.wreck(fake);
    return new Promise((resolve) => {
      setTimeout(() => {
        const emitters = gs.children.list.filter((o) => o.type === 'ParticleEmitter');
        const roadDepth = gs.road ? gs.road.depth : -1;
        const info = emitters.map((e) => ({
          key: e.texture?.key,
          depth: e.depth,
          active: e.activeParticleCount,
        }));
        // Sample particle positions to check the spread is omnidirectional.
        const spread = {};
        for (const e of emitters) {
          if (!e.activeParticleCount) continue;
          const ps = e.getAliveParticles ? e.getAliveParticles() : [];
          if (!ps.length) continue;
          const angs = ps.map((p) => Math.round((Math.atan2(p.y - e.y, p.x - e.x) * 180) / Math.PI));
          const buckets = new Set(angs.map((a) => ((((a + 360) % 360) / 45) | 0)));
          spread[e.texture?.key] = { count: ps.length, octants: buckets.size, angles: angs.slice(0, 12) };
        }
        resolve({ roadDepth, emitterCount: emitters.length, info, spread });
      }, 500);
    });
  });

  console.log('=== ROAD DEPTH ===');
  console.log(result.roadDepth);
  console.log('\n=== EMITTER DEPTHS ===');
  result.info.forEach((e) => console.log(`  key=${e.key} depth=${e.depth} active=${e.active}`));
  console.log('\n=== OCTANTS PER TYPE ===');
  Object.entries(result.spread).forEach(([key, v]) => {
    console.log(`  ${key}: ${v.octants}/16 octants covered (${v.count} particles)`);
  });

  await browser.close();
})();