// .texdump.mjs — dump every Phaser texture as an 8x-scaled PNG (checkerboard
// background) so we can inspect tires/lights/effects at high zoom.
// Usage: node .texdump.mjs <url> <outDir>
import { chromium } from 'playwright';
import fs from 'fs';
import path from 'path';

const url = process.argv[2] || 'http://localhost:4173/?debug=1';
const outDir = process.argv[3] || '/tmp/texdump';
fs.mkdirSync(outDir, { recursive: true });

const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 900, height: 520 } });
await page.goto(url, { waitUntil: 'load' });

await page.waitForFunction(
  () => window.__GAME && window.__GAME.textures.exists('big_rig'),
  null,
  { timeout: 30000 },
);

const keys = await page.evaluate(() =>
  Object.keys(window.__GAME.textures.list).filter((k) => k !== '__DEFAULT' && k !== '__MISSING'),
);

for (const key of keys) {
  const dataUrl = await page.evaluate((k) => {
    const game = window.__GAME;
    const tex = game.textures.get(k);
    if (!tex) return null;
    const src = tex.getSourceImage();
    if (!src || !src.width) return null;
    const scale = 8;
    const c = document.createElement('canvas');
    c.width = src.width * scale;
    c.height = src.height * scale;
    const ctx = c.getContext('2d');
    // checkerboard so alpha is visible
    ctx.fillStyle = '#8a8a8a';
    ctx.fillRect(0, 0, c.width, c.height);
    ctx.fillStyle = '#5a5a5a';
    const sq = 24;
    for (let y = 0; y < c.height; y += sq)
      for (let x = 0; x < c.width; x += sq)
        if (((x / sq + y / sq) % 2) === 0) ctx.fillRect(x, y, sq, sq);
    ctx.imageSmoothingEnabled = false;
    ctx.drawImage(src, 0, 0, c.width, c.height);
    return c.toDataURL('image/png');
  }, key);
  if (!dataUrl) continue;
  fs.writeFileSync(path.join(outDir, `${key}.png`), Buffer.from(dataUrl.split(',')[1], 'base64'));
}
console.log('dumped', keys.length, 'textures');

// Also grab a live gameplay screenshot (menu -> PLAY) for context.
try {
  const box = await page.locator('canvas').first().boundingBox();
  const map = (gx, gy) => ({
    x: box.x + (gx / 800) * box.width,
    y: box.y + (gy / 450) * box.height,
  });
  const p = map(400, 210);
  await page.mouse.click(p.x, p.y);
  await page.waitForTimeout(2500);
  await page.screenshot({ path: path.join(outDir, '_gameplay.png') });
} catch (e) {
  console.log('screenshot step failed:', e.message);
}

await browser.close();
