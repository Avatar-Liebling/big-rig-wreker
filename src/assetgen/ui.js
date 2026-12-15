// src/assetgen/ui.js — split from the original monolithic AssetGenerator.
import { textureFactory } from './helpers.js';

/**
 * UI textures (logo, buttons, hearts, minimap).
 */
export function generateUI(scene) {
  const makeTexture = textureFactory(scene);


  // =========================================================================
  // 28. LOGO (400x100) — "BIG RIG WRECKER" in blocky pixel-font
  // =========================================================================
  makeTexture('logo', 400, 100, (g) => {
    // Background — transparent, so just draw letters

    // Define each letter as an array of [x, y, w, h] rectangles (blocky pixel font)
    // Each letter fits in a 24x50 grid, scaled from 5px blocks
    const S = 5; // block size for letter construction

    // Letter definitions - each is array of [col, row, width_blocks, height_blocks]
    const letters = {
      'B': [[0,0,1,10],[1,0,4,1],[1,4,4,1],[1,9,4,1],[5,1,1,3],[5,5,1,4]],
      'I': [[0,0,5,1],[2,1,1,8],[0,9,5,1]],
      'G': [[1,0,4,1],[0,1,1,8],[1,9,4,1],[5,5,1,4],[3,5,2,1]],
      'R': [[0,0,1,10],[1,0,4,1],[5,1,1,4],[1,4,4,1],[3,5,1,1],[4,6,1,1],[5,7,1,3]],
      'W': [[0,0,1,9],[1,9,1,1],[2,7,1,2],[3,9,1,1],[4,0,1,9],[5,9,1,1]],
      'E': [[0,0,1,10],[1,0,5,1],[1,4,4,1],[1,9,5,1]],
      'C': [[1,0,5,1],[0,1,1,8],[1,9,5,1]],
      'K': [[0,0,1,10],[5,0,1,2],[4,2,1,1],[3,3,1,1],[2,4,1,2],[3,6,1,1],[4,7,1,1],[5,8,1,2]],
      ' ': [] // space
    };

    const text = 'BIG RIG WRECKER';
    let cursorX = 12; // starting X position
    const baseY = 18; // Y offset for letters

    // Shadow pass first
    for (let ci = 0; ci < text.length; ci++) {
      const ch = text[ci];
      const def = letters[ch];
      if (!def) { cursorX += 14; continue; }
      if (def.length === 0) { cursorX += 14; continue; }

      g.fillStyle(0x550000);
      for (const block of def) {
        g.fillRect(cursorX + block[0] * S + 2, baseY + block[1] * S + 2,
                   (block[2] || 1) * S, (block[3] || 1) * S);
      }
      cursorX += 7 * S + 2; // letter width + gap
    }

    // Main letters — red
    cursorX = 12;
    for (let ci = 0; ci < text.length; ci++) {
      const ch = text[ci];
      const def = letters[ch];
      if (!def) { cursorX += 14; continue; }
      if (def.length === 0) { cursorX += 14; continue; }

      // Red fill
      g.fillStyle(0xDD2222);
      for (const block of def) {
        g.fillRect(cursorX + block[0] * S, baseY + block[1] * S,
                   (block[2] || 1) * S, (block[3] || 1) * S);
      }

      // Inner highlight — lighter red on top portion
      g.fillStyle(0xFF4444, 0.5);
      for (const block of def) {
        const bh = (block[3] || 1) * S;
        g.fillRect(cursorX + block[0] * S, baseY + block[1] * S,
                   (block[2] || 1) * S, Math.floor(bh / 2));
      }

      cursorX += 7 * S + 2;
    }

    // Yellow accent underline
    g.fillStyle(0xFFCC00);
    g.fillRect(10, baseY + 55, 380, 4);
    g.fillStyle(0xFFEE44, 0.6);
    g.fillRect(10, baseY + 55, 380, 2);

    // Small yellow decorative dots at ends
    g.fillStyle(0xFFDD00);
    g.fillCircle(8, baseY + 57, 3);
    g.fillCircle(392, baseY + 57, 3);
  });

  // =========================================================================
  // 29. BUTTON (200x50)
  // =========================================================================
  makeTexture('button', 200, 50, (g) => {
    // Outer border — lighter blue
    g.fillStyle(0x3366AA);
    g.fillRoundedRect(0, 0, 200, 50, 10);

    // Dark blue fill
    g.fillStyle(0x1a3366);
    g.fillRoundedRect(2, 2, 196, 46, 9);

    // Inner body
    g.fillStyle(0x224488);
    g.fillRoundedRect(4, 4, 192, 42, 8);

    // Top highlight strip — lighter
    g.fillStyle(0x3366BB, 0.6);
    g.fillRoundedRect(6, 5, 188, 14, 6);

    // Bright top edge
    g.fillStyle(0x5588CC, 0.4);
    g.fillRect(10, 6, 180, 4);

    // Bottom darker area
    g.fillStyle(0x112244, 0.4);
    g.fillRect(6, 32, 188, 12);

    // Subtle inner glow
    g.fillStyle(0x4477BB, 0.15);
    g.fillRoundedRect(20, 10, 160, 30, 5);
  });

  // =========================================================================
  // 30. HEART (20x20)
  // =========================================================================
  makeTexture('heart', 20, 20, (g) => {
    // Heart shape using circles and triangle
    // Shadow
    g.fillStyle(0x000000, 0.2);
    g.fillCircle(7, 8, 5);
    g.fillCircle(14, 8, 5);
    g.fillTriangle(2, 9, 18, 9, 10, 19);

    // Deep red base
    g.fillStyle(0xCC0000);
    g.fillCircle(6, 7, 5);
    g.fillCircle(14, 7, 5);
    g.fillTriangle(1, 8, 19, 8, 10, 18);

    // Brighter red overlay
    g.fillStyle(0xEE1111);
    g.fillCircle(6, 7, 4);
    g.fillCircle(14, 7, 4);
    g.fillTriangle(3, 8, 17, 8, 10, 16);

    // Highlight
    g.fillStyle(0xFF6666, 0.6);
    g.fillCircle(5, 5, 2.5);

    // Bright spot
    g.fillStyle(0xFFAAAA, 0.5);
    g.fillCircle(5, 4, 1.2);
  });

  // =========================================================================
  // 31. STAR (20x20)
  // =========================================================================
  makeTexture('star', 20, 20, (g) => {
    // Glow
    g.fillStyle(0xFFDD00, 0.15);
    g.fillCircle(10, 10, 10);

    // Star shape — 5-pointed using overlapping triangles
    // Outer star - dark yellow shadow
    g.fillStyle(0xBB9900);
    // Top point
    g.fillTriangle(10, 0, 7, 8, 13, 8);
    // Right point
    g.fillTriangle(20, 7, 12, 7, 13, 13);
    // Bottom-right
    g.fillTriangle(16, 19, 12, 12, 10, 14);
    // Bottom-left
    g.fillTriangle(4, 19, 8, 12, 10, 14);
    // Left point
    g.fillTriangle(0, 7, 8, 7, 7, 13);

    // Bright yellow star on top
    g.fillStyle(0xFFDD00);
    g.fillTriangle(10, 1, 7.5, 7.5, 12.5, 7.5);
    g.fillTriangle(19, 7.5, 12, 7.5, 13, 12);
    g.fillTriangle(15.5, 18, 12, 11.5, 10, 13.5);
    g.fillTriangle(4.5, 18, 8, 11.5, 10, 13.5);
    g.fillTriangle(1, 7.5, 8, 7.5, 7, 12);

    // Center fill
    g.fillStyle(0xFFDD00);
    g.fillCircle(10, 10, 4);

    // Highlight
    g.fillStyle(0xFFEE66, 0.6);
    g.fillCircle(8, 7, 3);

    g.fillStyle(0xFFFFAA, 0.5);
    g.fillCircle(8, 6, 1.5);
  });

  // =========================================================================
  // 32. MINIMAP BG (150x150)
  // =========================================================================
  makeTexture('minimap_bg', 150, 150, (g) => {
    // Dark semi-transparent rounded square
    g.fillStyle(0x111122, 0.7);
    g.fillRoundedRect(0, 0, 150, 150, 12);

    // Border
    g.lineStyle(2, 0x334466, 0.8);
    g.strokeRoundedRect(1, 1, 148, 148, 12);

    // Inner border
    g.lineStyle(1, 0x223344, 0.4);
    g.strokeRoundedRect(4, 4, 142, 142, 10);

    // Subtle grid lines
    g.lineStyle(0.5, 0x223344, 0.2);
    for (let i = 15; i < 150; i += 15) {
      g.lineBetween(i, 5, i, 145);
      g.lineBetween(5, i, 145, i);
    }

    // Corner decorations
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
    // Bright green glow
    g.fillStyle(0x00FF00, 0.3);
    g.fillCircle(3, 3, 3);

    // Bright green dot
    g.fillStyle(0x00FF00);
    g.fillCircle(3, 3, 2.5);

    // White center
    g.fillStyle(0xAAFFAA, 0.6);
    g.fillCircle(3, 3, 1);
  });

  // =========================================================================
  // 34. MINIMAP ENEMY (4x4)
  // =========================================================================
  makeTexture('minimap_enemy', 4, 4, (g) => {
    // Red glow
    g.fillStyle(0xFF0000, 0.3);
    g.fillCircle(2, 2, 2);

    // Red dot
    g.fillStyle(0xFF0000);
    g.fillCircle(2, 2, 1.5);

    // Bright center
    g.fillStyle(0xFF6666, 0.5);
    g.fillCircle(2, 2, 0.7);
  });

  // =========================================================================
  // 50. LEVEL UP BANNER (400x100)
  // =========================================================================
  makeTexture('levelup_banner', 400, 100, (g) => {
    // Background
    g.fillStyle(0x000000, 0.85);
    g.fillRoundedRect(0, 0, 400, 100, 16);
    g.lineStyle(4, 0xFFCC00, 1);
    g.strokeRoundedRect(2, 2, 396, 96, 14);
    // Gold trim
    g.fillStyle(0xFFCC00);
    g.fillRoundedRect(4, 4, 392, 8, 10);
    g.fillRoundedRect(4, 88, 392, 8, 10);
    // "LEVEL UP" text (blocky)
    g.fillStyle(0xFF4400);
    const letters = 'LEVELUP';
    let x = 50;
    for (const ch of letters) {
      if (ch === 'L') {
        g.fillRect(x, 20, 4, 40);
        g.fillRect(x, 56, 20, 4);
      } else if (ch === 'E') {
        g.fillRect(x, 20, 20, 4);
        g.fillRect(x, 20, 4, 20);
        g.fillRect(x, 40, 16, 4);
        g.fillRect(x, 56, 20, 4);
      } else if (ch === 'V') {
        g.fillRect(x, 20, 4, 30);
        g.fillRect(x+16, 20, 4, 30);
        g.fillTriangle(x, 50, x+10, 50, x+20, 56);
      } else if (ch === 'U') {
        g.fillRect(x, 20, 4, 36);
        g.fillRect(x+16, 20, 4, 36);
        g.fillRect(x, 56, 20, 4);
      } else if (ch === 'P') {
        g.fillRect(x, 20, 4, 36);
        g.fillRect(x, 20, 16, 4);
        g.fillRect(x, 38, 16, 4);
        g.fillRect(x+16, 20, 4, 18);
      }
      x += 28;
    }
    x += 20;
    // "UP"
    g.fillRect(x, 20, 4, 36);
    g.fillRect(x+16, 20, 4, 36);
    g.fillRect(x, 56, 20, 4);
  });
}
