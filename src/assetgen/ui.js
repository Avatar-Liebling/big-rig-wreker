// src/assetgen/ui.js — UI textures (logo, buttons, hearts, stars, minimap, banners).
import { textureFactory } from './helpers.js';
import { shade, starPoints } from './style.js';

/**
 * UI textures.
 */
export function generateUI(scene) {
  const makeTexture = textureFactory(scene);

  // =========================================================================
  // Blocky pixel font.
  //
  // Each glyph is a set of [col, row, wBlocks, hBlocks] rectangles on a
  // 6-wide x 10-tall grid. At scale 1 each block is BLOCK_S px, letters
  // advance BLOCK_ADVANCE px and spaces advance BLOCK_SPACE px.
  // =========================================================================
  const BLOCK_S = 5;
  const BLOCK_ADVANCE = 7 * BLOCK_S + 2;
  const BLOCK_SPACE = 14;

  const BLOCK_LETTERS = {
    'B': [[0, 0, 1, 10], [1, 0, 4, 1], [1, 4, 4, 1], [1, 9, 4, 1], [5, 1, 1, 3], [5, 5, 1, 4]],
    'I': [[0, 0, 5, 1], [2, 1, 1, 8], [0, 9, 5, 1]],
    'G': [[1, 0, 4, 1], [0, 1, 1, 8], [1, 9, 4, 1], [5, 5, 1, 4], [3, 5, 2, 1]],
    'R': [[0, 0, 1, 10], [1, 0, 4, 1], [5, 1, 1, 4], [1, 4, 4, 1], [3, 5, 1, 1], [4, 6, 1, 1], [5, 7, 1, 3]],
    'W': [[0, 0, 1, 9], [1, 9, 1, 1], [2, 7, 1, 2], [3, 9, 1, 1], [4, 0, 1, 9], [5, 9, 1, 1]],
    'E': [[0, 0, 1, 10], [1, 0, 5, 1], [1, 4, 4, 1], [1, 9, 5, 1]],
    'C': [[1, 0, 5, 1], [0, 1, 1, 8], [1, 9, 5, 1]],
    'K': [[0, 0, 1, 10], [5, 0, 1, 2], [4, 2, 1, 1], [3, 3, 1, 1], [2, 4, 1, 2], [3, 6, 1, 1], [4, 7, 1, 1], [5, 8, 1, 2]],
    'L': [[0, 0, 1, 10], [0, 9, 5, 1]],
    'U': [[0, 0, 1, 8], [5, 0, 1, 8], [0, 8, 6, 2]],
    'V': [[0, 0, 1, 3], [5, 0, 1, 3], [1, 3, 1, 3], [4, 3, 1, 3], [2, 6, 1, 4], [3, 6, 1, 4]],
    'P': [[0, 0, 1, 10], [1, 0, 4, 1], [5, 1, 1, 3], [1, 4, 4, 1]],
    ' ': []
  };

  function blockTextWidth(text) {
    let w = 0;
    for (const ch of text) w += ch === ' ' ? BLOCK_SPACE : BLOCK_ADVANCE;
    return w;
  }

  /**
   * Draw blocky text with 3D extrusion, outline, bevel and specular pass.
   * Auto-scales to fit `maxWidth`. `x`/`y` are the top-left of the (scaled)
   * text; callers should center with (canvasW - blockTextWidth(text)*scale)/2.
   */
  function drawBlockText(g, text, x, y, opts = {}) {
    const {
      maxWidth,
      base = 0xE8342A,
      extrude = 0x5c0d12,
      outline = 0x14060a,
      bevelLight = null,
      bevelDark = null,
      extrudeDepth = 3
    } = opts;
    const scale = maxWidth ? Math.min(1, maxWidth / blockTextWidth(text)) : 1;
    const P = (v) => v * scale;
    const depth = extrudeDepth * scale;
    const light = bevelLight ?? shade(base, 0.45);
    const dark = bevelDark ?? shade(base, -0.35);

    const rects = [];
    let cx = 0;
    for (const ch of text) {
      const def = BLOCK_LETTERS[ch];
      if (def) {
        for (const b of def) rects.push([cx + b[0] * BLOCK_S, b[1] * BLOCK_S, b[2] * BLOCK_S, b[3] * BLOCK_S]);
      }
      cx += ch === ' ' ? BLOCK_SPACE : BLOCK_ADVANCE;
    }

    // 1. 3D extrusion (offset down-right)
    g.fillStyle(extrude);
    for (const [bx, by, bw, bh] of rects) g.fillRect(x + P(bx) + depth, y + P(by) + depth, P(bw), P(bh));
    // 2. outline — inflated blocks; adjacent blocks merge into one silhouette
    const o = Math.max(1, 1.4 * scale);
    g.fillStyle(outline);
    for (const [bx, by, bw, bh] of rects) g.fillRect(x + P(bx) - o, y + P(by) - o, P(bw) + 2 * o, P(bh) + 2 * o);
    // 3. base fill
    g.fillStyle(base);
    for (const [bx, by, bw, bh] of rects) g.fillRect(x + P(bx), y + P(by), P(bw), P(bh));
    // 4. bevel: light top / dark bottom per block
    g.fillStyle(light, 0.85);
    for (const [bx, by, bw, bh] of rects) g.fillRect(x + P(bx), y + P(by), P(bw), Math.max(1, P(bh) * 0.28));
    g.fillStyle(dark, 0.8);
    for (const [bx, by, bw, bh] of rects) {
      const bh2 = Math.max(1, P(bh) * 0.22);
      g.fillRect(x + P(bx), y + P(by) + P(bh) - bh2, P(bw), bh2);
    }
    // 5. specular top line
    g.fillStyle(0xffffff, 0.35);
    for (const [bx, by, bw, bh] of rects) g.fillRect(x + P(bx), y + P(by), P(bw), Math.max(0.8, 1 * scale));

    return { width: blockTextWidth(text) * scale, height: 10 * BLOCK_S * scale };
  }

  // =========================================================================
  // 28. LOGO (400x100) — "BIG RIG WRECKER", auto-scaled to fit the canvas.
  // =========================================================================
  makeTexture('logo', 400, 100, (g) => {
    const text = 'BIG RIG WRECKER';
    const totalW = blockTextWidth(text);
    const scale = Math.min(1, 380 / totalW);
    const textX = (400 - totalW * scale) / 2;
    const textY = 22;
    const { height: textH } = drawBlockText(g, text, textX, textY, {
      maxWidth: 380,
      base: 0xE23127,
      extrude: 0x4d0b10,
      outline: 0x12050a,
      bevelLight: 0xFF7A5E,
      bevelDark: 0x8E141C,
      extrudeDepth: 3.5
    });

    // Yellow underline that tracks the actual text width
    const uw = totalW * scale;
    const uy = textY + textH + 8;
    g.fillStyle(0x241503);
    g.fillRect(textX - 3, uy + 2, uw + 6, 7);
    g.fillStyle(0xE8A200);
    g.fillRect(textX - 3, uy, uw + 6, 6);
    g.fillStyle(0xFFD84D);
    g.fillRect(textX - 3, uy, uw + 6, 2.5);
    // Diamond end caps
    g.fillStyle(0xFFD84D);
    g.fillTriangle(textX - 11, uy + 3, textX - 3, uy - 2, textX - 3, uy + 10);
    g.fillTriangle(textX + uw + 11, uy + 3, textX + uw + 3, uy - 2, textX + uw + 3, uy + 10);
  });

  // =========================================================================
  // 29. BUTTON (200x50)
  // =========================================================================
  makeTexture('button', 200, 50, (g) => {
    // drop shadow
    g.fillStyle(0x000000, 0.3);
    g.fillRoundedRect(2, 5, 196, 44, 10);
    // outer frame
    g.fillStyle(0x0d1b3a);
    g.fillRoundedRect(0, 0, 200, 50, 11);
    // body base
    g.fillStyle(0x27478f);
    g.fillRoundedRect(1.5, 1.5, 197, 47, 10);
    // bottom shade
    g.fillStyle(0x16295c, 0.9);
    g.fillRect(3, 30, 194, 18);
    // top light
    g.fillStyle(0x3f68c4, 0.95);
    g.fillRect(3, 3, 194, 16);
    // gloss
    g.fillStyle(0xffffff, 0.14);
    g.fillRoundedRect(6, 4, 188, 14, 7);
    // inner edges
    g.fillStyle(0x9fc0ff, 0.5);
    g.fillRect(10, 3.5, 180, 1.5);
    g.fillStyle(0x050d24, 0.6);
    g.fillRect(10, 46.5, 180, 1.5);
    // outline
    g.lineStyle(2, 0x060f26, 0.9);
    g.strokeRoundedRect(1, 1, 198, 48, 10);
  });

  // =========================================================================
  // 30. HEART (20x20)
  // =========================================================================
  makeTexture('heart', 20, 20, (g) => {
    const L = { x: 6.4, y: 7.2, r: 4.6 };
    const R = { x: 13.6, y: 7.2, r: 4.6 };
    const tip = { x: 10, y: 18.6 };
    // shadow
    g.fillStyle(0x000000, 0.28);
    g.fillCircle(L.x, L.y + 1.6, L.r + 0.8);
    g.fillCircle(R.x, R.y + 1.6, R.r + 0.8);
    g.fillTriangle(L.x - 4.6, L.y + 1.6, R.x + 4.6, L.y + 1.6, tip.x, tip.y + 1.6);
    // outline
    g.fillStyle(0x3d040c);
    g.fillCircle(L.x, L.y, L.r + 1);
    g.fillCircle(R.x, R.y, R.r + 1);
    g.fillTriangle(L.x - L.r - 1, L.y, R.x + R.r + 1, L.y, tip.x, tip.y + 1);
    // base
    g.fillStyle(0xE01528);
    g.fillCircle(L.x, L.y, L.r);
    g.fillCircle(R.x, R.y, R.r);
    g.fillTriangle(L.x - L.r, L.y, R.x + R.r, L.y, tip.x, tip.y);
    // bottom shade
    g.fillStyle(0x8E0E1C, 0.75);
    g.fillTriangle(L.x - L.r * 0.8, L.y + 2.5, R.x + R.r * 0.8, L.y + 2.5, tip.x, tip.y - 0.6);
    // top light
    g.fillStyle(0xFF5A4E, 0.8);
    g.fillCircle(L.x - 0.8, L.y - 1, L.r * 0.72);
    g.fillCircle(R.x - 0.8, R.y - 1, R.r * 0.72);
    // gloss
    g.fillStyle(0xFFC9BE, 0.85);
    g.fillCircle(5.2, 5.4, 1.6);
    g.fillStyle(0xffffff, 0.9);
    g.fillCircle(4.9, 5.1, 0.8);
  });

  // =========================================================================
  // 31. STAR (20x20)
  // =========================================================================
  makeTexture('star', 20, 20, (g) => {
    const cx = 10, cy = 10.6;
    // glow
    g.fillStyle(0xFFC400, 0.12);
    g.fillCircle(cx, cy, 10);
    // shadow/outline (slightly larger star offset down)
    g.fillStyle(0x6b4a00, 0.95);
    g.fillPoints(starPoints(cx, cy + 1.2, 9.2, 3.8));
    // base
    g.fillStyle(0xFFC400);
    g.fillPoints(starPoints(cx, cy, 9, 3.7));
    // bottom shade
    g.fillStyle(0xD89B00, 0.55);
    g.fillPoints(starPoints(cx, cy + 1.6, 5.2, 2.1));
    // top light
    g.fillStyle(0xFFE066, 0.75);
    g.fillPoints(starPoints(cx, cy - 1.2, 5.6, 2.3));
    // specular on the top point
    g.fillStyle(0xFFF6C8, 0.9);
    g.fillTriangle(cx - 1.6, cy - 7.2, cx + 1.6, cy - 7.2, cx, cy - 3.4);
  });

  // =========================================================================
  // 32. MINIMAP BG (150x150)
  // =========================================================================
  makeTexture('minimap_bg', 150, 150, (g) => {
    g.fillStyle(0x0c1120, 0.78);
    g.fillRoundedRect(0, 0, 150, 150, 12);
    g.lineStyle(2, 0x334466, 0.8);
    g.strokeRoundedRect(1, 1, 148, 148, 12);
    g.lineStyle(1, 0x223344, 0.4);
    g.strokeRoundedRect(4, 4, 142, 142, 10);
    g.lineStyle(0.5, 0x223344, 0.2);
    for (let i = 15; i < 150; i += 15) {
      g.lineBetween(i, 5, i, 145);
      g.lineBetween(5, i, 145, i);
    }
    g.fillStyle(0x334466, 0.5);
    g.fillRect(5, 5, 8, 2);
    g.fillRect(5, 5, 2, 8);
    g.fillRect(137, 5, 8, 2);
    g.fillRect(143, 5, 2, 8);
    g.fillRect(5, 143, 8, 2);
    g.fillRect(5, 137, 2, 8);
    g.fillRect(137, 143, 8, 2);
    g.fillRect(143, 137, 2, 8);
  });

  // =========================================================================
  // 33. MINIMAP PLAYER (6x6)
  // =========================================================================
  makeTexture('minimap_player', 6, 6, (g) => {
    g.fillStyle(0x00FF00, 0.3);
    g.fillCircle(3, 3, 3);
    g.fillStyle(0x00FF00);
    g.fillCircle(3, 3, 2.5);
    g.fillStyle(0xAAFFAA, 0.6);
    g.fillCircle(3, 3, 1);
  });

  // =========================================================================
  // 34. MINIMAP ENEMY (4x4)
  // =========================================================================
  makeTexture('minimap_enemy', 4, 4, (g) => {
    g.fillStyle(0xFF0000, 0.3);
    g.fillCircle(2, 2, 2);
    g.fillStyle(0xFF0000);
    g.fillCircle(2, 2, 1.5);
    g.fillStyle(0xFF6666, 0.5);
    g.fillCircle(2, 2, 0.7);
  });

  // =========================================================================
  // 50. LEVEL UP BANNER (400x100)
  // =========================================================================
  makeTexture('levelup_banner', 400, 100, (g) => {
    // panel shadow + body
    g.fillStyle(0x000000, 0.55);
    g.fillRoundedRect(3, 6, 394, 92, 14);
    g.fillStyle(0x120d06, 0.94);
    g.fillRoundedRect(0, 0, 400, 100, 14);
    // vertical gradient bands
    g.fillStyle(0x241a0a, 0.9);
    g.fillRect(4, 4, 392, 40);
    g.fillStyle(0x0d0904, 0.9);
    g.fillRect(4, 56, 392, 40);
    // gold trim
    g.fillStyle(0x8a5c00);
    g.fillRect(6, 6, 388, 3);
    g.fillStyle(0xFFC400);
    g.fillRect(6, 4, 388, 3);
    g.fillStyle(0x8a5c00);
    g.fillRect(6, 91, 388, 3);
    g.fillStyle(0xFFC400);
    g.fillRect(6, 89, 388, 3);
    // side chevrons
    g.fillStyle(0xFFC400, 0.5);
    g.fillTriangle(14, 42, 26, 50, 14, 58);
    g.fillTriangle(386, 42, 374, 50, 386, 58);

    // "LEVEL UP" text, auto-scaled to fit
    const text = 'LEVEL UP';
    const tw = blockTextWidth(text);
    const scale = Math.min(1, 360 / tw);
    drawBlockText(g, text, (400 - tw * scale) / 2, 24, {
      maxWidth: 360,
      base: 0xFFC400,
      extrude: 0x7a4a00,
      outline: 0x241503,
      bevelLight: 0xFFE9A8,
      bevelDark: 0xC47F00,
      extrudeDepth: 3
    });
    // underline swoosh
    const uw = tw * scale;
    g.fillStyle(0xFFC400, 0.8);
    g.fillRect((400 - uw) / 2, 86, uw, 2.5);
    g.fillStyle(0xFFE9A8, 0.9);
    g.fillRect((400 - uw) / 2, 86, uw * 0.5, 1.2);
  });
}
