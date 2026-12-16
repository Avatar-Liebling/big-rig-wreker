// .hitchshot.mjs — force the first checkpoint (pickup -> truck + trailer)
// and screenshot the hitch so we can verify the trailer sits flush.
// Usage: node .hitchshot.mjs <url> <outDir>
import { chromium } from 'playwright';
import fs from 'fs';
import path from 'path';

const url = process.argv[2] || 'http://localhost:4173/?debug=1';
const outDir = process.argv[3] || '/tmp/hitch';
fs.mkdirSync(outDir, { recursive: true });

const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 900, height: 520 } });
await page.goto(url, { waitUntil: 'load' });

await page.waitForFunction(
  () => window.__GAME && window.__GAME.textures.exists('big_rig'),
  null,
  { timeout: 30000 },
);

// Let the menu finish its intro before clicking.
await page.waitForTimeout(3000);

const box = await page.locator('canvas').first().boundingBox();
const map = (gx, gy) => ({
  x: box.x + (gx / 800) * box.width,
  y: box.y + (gy / 450) * box.height,
});

// Start the run (PLAY button is at game (400,210) per MenuScene).
const p = map(400, 210);
await page.mouse.click(p.x, p.y);

await page.waitForFunction(
  () => window.__GAME.scene.isActive('GameScene'),
  null,
  { timeout: 8000 },
);
await page.waitForTimeout(1500);

// Force the truck checkpoint through the normal upgrade path.
const state = await page.evaluate(() => {
  const s = window.__GAME.scene.getScene('GameScene');
  if (!s || !('distance' in s)) return { ok: false, why: 'no scene state' };
  s.distance = 5000;
  return { ok: true };
});
console.log('force checkpoint:', JSON.stringify(state));

await page.waitForTimeout(2500);

const after = await page.evaluate(() => {
  const s = window.__GAME.scene.getScene('GameScene');
  if (!s || !('distance' in s)) return null;
  return {
    tier: s.currentVehicleTier,
    player: s.player ? { x: s.player.x, y: s.player.y, dw: s.player.displayWidth, dh: s.player.displayHeight } : null,
    trailer: s.trailer ? { x: s.trailer.x, y: s.trailer.y, dw: s.trailer.displayWidth, dh: s.trailer.displayHeight, visible: s.trailer.visible } : null,
  };
});
console.log('post-upgrade state:', JSON.stringify(after, null, 2));

await page.screenshot({ path: path.join(outDir, 'hitch.png') });

// One more shot a few seconds later while driving.
await page.waitForTimeout(4000);
await page.screenshot({ path: path.join(outDir, 'hitch_drive.png') });

await browser.close();
console.log('done ->', outDir);
