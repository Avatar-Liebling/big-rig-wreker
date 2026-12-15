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
    // Don't set attackTimer - let it start at 0
    gs.boss.x = 400;
    gs.boss.y = -100;
    gs.boss.attackTimer = 0;
    gs.boss.attackCooldown = 0;
    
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
    for (let i = 0; i < 1200; i++) {  // 20 seconds
      currentFrame = i;
      gs.update(i * 1000/60, 1000/60);
      
      const boss = gs.boss;
      if (!boss || !boss.body) break;
      const pLeft = gs.player.body.left, pRight = gs.player.body.right, pTop = gs.player.body.top, pBottom = gs.player.body.bottom;
      const bLeft = boss.body.left, bRight = boss.body.right, bTop = boss.body.top, bBottom = boss.body.bottom;
      
      const hit = !(pRight < bLeft || pLeft > bRight || pBottom < bTop || pTop > bBottom);
      
      positions.push({
        frame: i,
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
        hit: hit,
      });
    }
    
    return { positions, tweenEvents };
  });
  
  console.log('Tween events:', result.tweenEvents);
  
  const collisions = result.positions.filter(p => p.hit);
  console.log(`Total collisions: ${collisions.length}`);
  if (collisions.length > 0) {
    console.log('First collision:', collisions[0]);
    console.log('Last collision:', collisions[collisions.length - 1]);
  }
  
  // Show body vs sprite
  console.log('\nBody vs sprite at key frames:');
  [0, 10, 20, 30, 40, 50, 60, 70, 80, 90, 100, 110, 200, 300, 400, 500, 530, 540, 550, 560, 570, 580, 590, 600, 610, 620, 630, 640, 650].forEach(i => {
    const p = result.positions[i];
    if (p) console.log(`Frame ${i}: spriteY=${p.bossSpriteY.toFixed(1)}, bodyTop=${p.bossBodyTop.toFixed(1)}, bodyBottom=${p.bossBodyBottom.toFixed(1)}, playerTop=${p.playerBodyTop.toFixed(1)}, dist=${p.distance.toFixed(1)}, attacking=${p.attacking}, hit=${p.hit}`);
  });
  
  console.log('\n=== ERRORS (' + errors.length + ') ===');
  errors.slice(0, 10).forEach((e) => console.log('ERROR:', e));

  await browser.close();
})();