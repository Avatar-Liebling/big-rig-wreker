// src/assetgen/effects.js — split from the original monolithic AssetGenerator.
import { textureFactory } from './helpers.js';

/**
 * Pickup, particle and effect textures.
 */
export function generateEffects(scene) {
  const makeTexture = textureFactory(scene);


  // =========================================================================
  // 17. FUEL CANISTER (25x25)
  // =========================================================================
  makeTexture('fuel', 25, 25, (g) => {
    // Shadow
    g.fillStyle(0x000000, 0.2);
    g.fillRoundedRect(3, 3, 22, 22, 3);

    // Green canister body
    g.fillStyle(0x228822);
    g.fillRoundedRect(2, 4, 20, 19, 3);

    // Lighter green top
    g.fillStyle(0x33AA33);
    g.fillRoundedRect(2, 4, 20, 8, 3);

    // Highlight
    g.fillStyle(0x44CC44, 0.4);
    g.fillRect(5, 6, 4, 10);

    // Handle on top
    g.fillStyle(0x444444);
    g.fillRect(8, 1, 8, 4);
    g.fillStyle(0x666666);
    g.fillRect(9, 2, 6, 2);

    // Cap
    g.fillStyle(0x555555);
    g.fillCircle(18, 5, 3);
    g.fillStyle(0x777777);
    g.fillCircle(18, 5, 1.5);

    // "F" label
    g.fillStyle(0xFFFFFF);
    // F vertical bar
    g.fillRect(9, 10, 2, 10);
    // F top horizontal
    g.fillRect(9, 10, 7, 2);
    // F middle horizontal
    g.fillRect(9, 15, 5, 2);

    // Dark edge
    g.lineStyle(1, 0x115511, 0.6);
    g.strokeRoundedRect(2, 4, 20, 19, 3);
  });

  // =========================================================================
  // 15. SHIELD POWER-UP (25x25)
  // =========================================================================
  makeTexture('shield', 25, 25, (g) => {
    // Glow
    g.fillStyle(0x2266FF, 0.15);
    g.fillCircle(12, 13, 12);

    // Shield shape — approximated with triangles and rect
    g.fillStyle(0x2255CC);
    g.fillRect(4, 3, 17, 12);
    g.fillTriangle(4, 15, 12, 23, 21, 15);

    // Inner lighter shield
    g.fillStyle(0x3366DD);
    g.fillRect(6, 5, 13, 8);
    g.fillTriangle(6, 13, 12, 19, 19, 13);

    // Highlight
    g.fillStyle(0x5588FF, 0.4);
    g.fillRect(6, 5, 4, 10);

    // Star in center
    g.fillStyle(0xFFFF00);
    // Star using triangles — simplified 4-pointed star
    g.fillTriangle(12, 6, 10, 12, 14, 12); // top
    g.fillTriangle(12, 18, 10, 12, 14, 12); // bottom
    g.fillTriangle(8, 12, 12, 10, 12, 14); // left
    g.fillTriangle(16, 12, 12, 10, 12, 14); // right

    // Star center
    g.fillStyle(0xFFFFAA);
    g.fillCircle(12, 12, 1.5);

    // Shield outline
    g.lineStyle(1.5, 0x1144AA, 0.8);
    g.strokeRect(4, 3, 17, 12);
  });

  // =========================================================================
  // 16. NITRO (25x25) — Orange flame
  // =========================================================================
  makeTexture('nitro', 25, 25, (g) => {
    // Glow
    g.fillStyle(0xFF6600, 0.15);
    g.fillCircle(12, 13, 12);

    // Outer flame — orange
    g.fillStyle(0xFF5500);
    g.fillTriangle(12, 1, 3, 22, 21, 22);

    // Middle flame — yellow
    g.fillStyle(0xFFAA00);
    g.fillTriangle(12, 5, 6, 22, 18, 22);

    // Inner flame — bright yellow
    g.fillStyle(0xFFDD44);
    g.fillTriangle(12, 9, 8, 22, 16, 22);

    // Core — white hot
    g.fillStyle(0xFFFFAA);
    g.fillTriangle(12, 13, 10, 22, 14, 22);

    // Side flame tendrils
    g.fillStyle(0xFF6600, 0.6);
    g.fillTriangle(6, 8, 2, 18, 9, 16);
    g.fillTriangle(18, 8, 22, 18, 15, 16);

    // Base
    g.fillStyle(0xCC4400);
    g.fillRect(5, 20, 14, 4);
    g.fillStyle(0x884400);
    g.fillRect(5, 22, 14, 2);
  });

  // =========================================================================
  // 17. WRENCH (25x25)
  // =========================================================================
  makeTexture('wrench', 25, 25, (g) => {
    // Shadow
    g.fillStyle(0x000000, 0.15);
    g.fillCircle(13, 13, 11);

    // Wrench handle — diagonal
    g.fillStyle(0x888888);
    // Handle: rotated rect approximated with thick line or rects
    // Diagonal from bottom-left to top-right
    for (let i = 0; i < 14; i++) {
      g.fillRect(5 + i, 19 - i, 4, 4);
    }

    // Handle grip area
    g.fillStyle(0x666666);
    for (let i = 0; i < 5; i++) {
      g.fillRect(5 + i, 19 - i, 5, 5);
    }
    // Grip texture
    g.fillStyle(0x555555);
    g.fillRect(6, 20, 3, 1);
    g.fillRect(7, 18, 3, 1);
    g.fillRect(8, 16, 3, 1);

    // Wrench head at top-right
    g.fillStyle(0x999999);
    g.fillCircle(19, 6, 5);
    // Jaw opening
    g.fillStyle(0x333333);
    g.fillRect(20, 2, 5, 4);
    g.fillRect(20, 7, 5, 4);
    // Inner metal highlight
    g.fillStyle(0xBBBBBB, 0.5);
    g.fillCircle(18, 5, 2);

    // Wrench head at bottom-left
    g.fillStyle(0x999999);
    g.fillCircle(6, 20, 4);
    g.fillStyle(0x333333);
    g.fillRect(0, 18, 5, 2);
    g.fillRect(0, 21, 5, 2);
    g.fillStyle(0xBBBBBB, 0.4);
    g.fillCircle(5, 19, 1.5);

    // Metallic highlight on handle
    g.fillStyle(0xAAAAAA, 0.4);
    for (let i = 5; i < 14; i++) {
      g.fillRect(6 + i, 18 - i, 1, 3);
    }
  });

  // =========================================================================
  // 18. COIN (20x20)
  // =========================================================================
  makeTexture('coin', 20, 20, (g) => {
    // Outer glow
    g.fillStyle(0xFFDD44, 0.15);
    g.fillCircle(10, 10, 10);

    // Shadow
    g.fillStyle(0x000000, 0.2);
    g.fillCircle(11, 11, 9);

    // Gold outer ring
    g.fillStyle(0xCC9900);
    g.fillCircle(10, 10, 9);

    // Gold body
    g.fillStyle(0xFFCC00);
    g.fillCircle(10, 10, 7.5);

    // Inner ring
    g.lineStyle(1, 0xCC9900, 0.5);
    g.strokeCircle(10, 10, 6);

    // Highlight — shine
    g.fillStyle(0xFFEE88, 0.6);
    g.fillCircle(7, 7, 3);

    // Bright spot
    g.fillStyle(0xFFFFCC, 0.7);
    g.fillCircle(6, 6, 1.5);

    // Dollar sign or emblem in center
    g.fillStyle(0xBB8800);
    g.fillRect(9, 5, 2, 10);
    g.fillRect(7, 6, 6, 2);
    g.fillRect(7, 12, 6, 2);

    // Dark edge
    g.lineStyle(1, 0x886600, 0.4);
    g.strokeCircle(10, 10, 9);
  });

  // =========================================================================
  // 19. EXPLOSION PARTICLE (8x8)
  // =========================================================================
  makeTexture('explosion_particle', 8, 8, (g) => {
    // Outer orange glow
    g.fillStyle(0xFF6600, 0.3);
    g.fillCircle(4, 4, 4);

    // Orange mid
    g.fillStyle(0xFF8800, 0.6);
    g.fillCircle(4, 4, 3);

    // Yellow center
    g.fillStyle(0xFFCC00, 0.8);
    g.fillCircle(4, 4, 2);

    // White hot core
    g.fillStyle(0xFFFFAA, 0.9);
    g.fillCircle(4, 4, 1);
  });

  // =========================================================================
  // 20. SMOKE PARTICLE (10x10)
  // =========================================================================
  makeTexture('smoke_particle', 10, 10, (g) => {
    g.fillStyle(0x888888, 0.15);
    g.fillCircle(5, 5, 5);

    g.fillStyle(0x999999, 0.2);
    g.fillCircle(5, 5, 4);

    g.fillStyle(0xAAAAAA, 0.25);
    g.fillCircle(5, 5, 3);

    g.fillStyle(0xBBBBBB, 0.15);
    g.fillCircle(4, 4, 2);
  });

  // =========================================================================
  // 21. SPARK PARTICLE (4x4)
  // =========================================================================
  makeTexture('spark_particle', 4, 4, (g) => {
    g.fillStyle(0xFFFF00, 0.5);
    g.fillCircle(2, 2, 2);

    g.fillStyle(0xFFFFAA, 0.8);
    g.fillCircle(2, 2, 1.2);

    g.fillStyle(0xFFFFFF, 1.0);
    g.fillCircle(2, 2, 0.5);
  });

  // =========================================================================
  // 22. DUST PARTICLE (6x6)
  // =========================================================================
  makeTexture('dust_particle', 6, 6, (g) => {
    g.fillStyle(0x8B7355, 0.15);
    g.fillCircle(3, 3, 3);

    g.fillStyle(0x9B8365, 0.2);
    g.fillCircle(3, 3, 2);

    g.fillStyle(0xAB9375, 0.15);
    g.fillCircle(3, 3, 1);
  });

  // =========================================================================
  // 23. RAIN DROP (2x8)
  // =========================================================================
  makeTexture('rain_drop', 2, 8, (g) => {
    g.fillStyle(0xAABBDD, 0.3);
    g.fillRect(0, 0, 2, 8);

    g.fillStyle(0xCCDDFF, 0.4);
    g.fillRect(0, 1, 1, 6);

    g.fillStyle(0xFFFFFF, 0.3);
    g.fillRect(0, 0, 1, 2);
  });

  // =========================================================================
  // NEW: Enhanced particle textures for visual showcase
  // =========================================================================

  // DEBRIS PARTICLE (8x8) — metal/glass shards from crashes
  makeTexture('debris_particle', 8, 8, (g) => {
    // Random angular shard shape
    const points = [];
    const cx = 4, cy = 4;
    const numPoints = 5 + Math.floor(Math.random() * 3);
    for (let i = 0; i < numPoints; i++) {
      const angle = (i / numPoints) * Math.PI * 2 + Math.random() * 0.3;
      const radius = 2 + Math.random() * 2;
      points.push(cx + Math.cos(angle) * radius, cy + Math.sin(angle) * radius);
    }
    g.fillStyle(0x888888, 0.9);
    g.fillPoints(points, true);
    g.fillStyle(0xAAAAAA, 0.5);
    g.fillPoints(points.map((v, i) => i % 2 === 0 ? v * 0.7 + cx * 0.3 : v * 0.7 + cy * 0.3), true);
  });

  // GLASS SHARD (6x10) — thin elongated glass pieces
  makeTexture('glass_shard', 6, 10, (g) => {
    g.fillStyle(0xAADDFF, 0.7);
    g.fillTriangle(3, 10, 0, 0, 6, 0);
    g.fillStyle(0xCCEEFF, 0.9);
    g.fillTriangle(3, 8, 1, 2, 5, 2);
    g.fillStyle(0xFFFFFF, 0.5);
    g.fillTriangle(3, 6, 2, 4, 4, 4);
  });

  // TIRE SMOKE PARTICLE (16x16) — larger, more realistic smoke puff
  makeTexture('tire_smoke', 16, 16, (g) => {
    g.fillStyle(0x555555, 0.08);
    g.fillCircle(8, 8, 8);
    g.fillStyle(0x666666, 0.12);
    g.fillCircle(8, 8, 6);
    g.fillStyle(0x777777, 0.15);
    g.fillCircle(8, 8, 4);
    g.fillStyle(0x888888, 0.1);
    g.fillCircle(7, 7, 2);
  });

  // HEAT SHIMMER (12x24) — rising heat distortion for exhaust
  makeTexture('heat_shimmer', 12, 24, (g) => {
    // Vertical gradient - hottest at bottom
    for (let y = 0; y < 24; y++) {
      const alpha = 0.04 * (1 - y / 24);
      const hue = y < 8 ? 0xFF4400 : (y < 16 ? 0xFF8800 : 0xFFAA00);
      g.fillStyle(hue, alpha);
      g.fillRect(2, y, 8, 1);
    }
  });

  // PUDDLE RIPPLE (24x24) — expanding ring for rain impacts
  makeTexture('puddle_ripple', 24, 24, (g) => {
    g.lineStyle(1.5, 0x88CCFF, 0.4);
    g.strokeCircle(12, 12, 10);
    g.lineStyle(1, 0xAADDFF, 0.25);
    g.strokeCircle(12, 12, 6);
    g.lineStyle(0.5, 0xCCEEFF, 0.15);
    g.strokeCircle(12, 12, 3);
  });

  // VOLUMETRIC CONE (60x120) — headlight beam texture
  makeTexture('volumetric_cone', 60, 120, (g) => {
    // Gradient from bright near source to transparent at distance
    for (let y = 0; y < 120; y++) {
      const alpha = 0.12 * (1 - y / 120) * (1 - y / 120);
      const width = 8 + (y / 120) * 44;
      const x = 30 - width / 2;
      g.fillStyle(0xFFFFCC, alpha);
      g.fillRect(x, y, width, 1);
    }
    // Dust motes in beam
    for (let i = 0; i < 12; i++) {
      const px = 15 + Math.random() * 30;
      const py = Math.random() * 120;
      const size = 0.5 + Math.random() * 1;
      const alpha = 0.05 + Math.random() * 0.1;
      g.fillStyle(0xFFFFEE, alpha);
      g.fillCircle(px, py, size);
    }
  });

  // SPARK SHOWER (8x8) — for grinding/crash sparks
  makeTexture('spark_shower', 8, 8, (g) => {
    for (let i = 0; i < 6; i++) {
      const x = 1 + Math.random() * 6;
      const y = 1 + Math.random() * 6;
      const color = [0xFF4400, 0xFF8800, 0xFFCC00, 0xFFFFAA, 0xFFFFFF][Math.floor(Math.random() * 5)];
      g.fillStyle(color, 0.8);
      g.fillCircle(x, y, 0.5 + Math.random() * 1);
    }
  });

  // EXPLOSION PARTICLE LARGE (16x16) — bigger explosion fragments
  makeTexture('explosion_particle_large', 16, 16, (g) => {
    // Outer red glow
    g.fillStyle(0xFF3300, 0.4);
    g.fillCircle(8, 8, 8);
    // Orange mid
    g.fillStyle(0xFF6600, 0.7);
    g.fillCircle(8, 8, 6);
    // Yellow
    g.fillStyle(0xFFCC00, 0.9);
    g.fillCircle(8, 8, 4);
    // White hot core
    g.fillStyle(0xFFFFAA, 1.0);
    g.fillCircle(8, 8, 2);
    // Tiny white center
    g.fillStyle(0xFFFFFF, 1.0);
    g.fillCircle(8, 8, 1);
  });

  // SPARK PARTICLE LARGE (8x8) — bigger sparks
  makeTexture('spark_particle_large', 8, 8, (g) => {
    g.fillStyle(0xFFFF00, 0.6);
    g.fillCircle(4, 4, 4);
    g.fillStyle(0xFFFFAA, 0.9);
    g.fillCircle(4, 4, 2.5);
    g.fillStyle(0xFFFFFF, 1.0);
    g.fillCircle(4, 4, 1.2);
  });

  // SPARK SHOWER WHITE (8x8) — bright white sparks
  makeTexture('spark_shower_white', 8, 8, (g) => {
    for (let i = 0; i < 8; i++) {
      const x = 1 + Math.random() * 6;
      const y = 1 + Math.random() * 6;
      const color = [0xFFFFFF, 0xFFFFAA, 0xFFEE88][Math.floor(Math.random() * 3)];
      g.fillStyle(color, 0.9);
      g.fillCircle(x, y, 0.8 + Math.random() * 1.2);
    }
  });

  // METAL SHARD (8x12) — angular metal fragments
  makeTexture('metal_shard', 8, 12, (g) => {
    // Random angular shape
    const points = [];
    const cx = 4, cy = 6;
    const numPoints = 5 + Math.floor(Math.random() * 3);
    for (let i = 0; i < numPoints; i++) {
      const angle = (i / numPoints) * Math.PI * 2 + Math.random() * 0.4;
      const radius = 2 + Math.random() * 2.5;
      points.push(cx + Math.cos(angle) * radius, cy + Math.sin(angle) * radius);
    }
    g.fillStyle(0xAAAAAA, 1.0);
    g.fillPoints(points, true);
    g.fillStyle(0xCCCCCC, 0.7);
    g.fillPoints(points.map((v, i) => i % 2 === 0 ? v * 0.6 + cx * 0.4 : v * 0.6 + cy * 0.4), true);
    // Highlight edge
    g.lineStyle(1, 0xEEEEEE, 0.8);
    g.strokePoints(points, true);
  });

  // SHOCKWAVE RING (64x64) — expanding ring effect
  makeTexture('shockwave_ring', 64, 64, (g) => {
    g.lineStyle(4, 0xFF8800, 0.8);
    g.strokeCircle(32, 32, 28);
    g.lineStyle(2, 0xFFCC00, 0.6);
    g.strokeCircle(32, 32, 20);
    g.lineStyle(1, 0xFFFFAA, 0.4);
    g.strokeCircle(32, 32, 12);
  });

  // SMOKE PLUME (32x32) — rising smoke column
  makeTexture('smoke_plume', 32, 32, (g) => {
    // Main plume body
    g.fillStyle(0x666666, 0.15);
    g.fillEllipse(16, 16, 28, 28);
    g.fillStyle(0x777777, 0.2);
    g.fillEllipse(16, 12, 24, 20);
    g.fillStyle(0x888888, 0.25);
    g.fillEllipse(16, 8, 18, 14);
    g.fillStyle(0x999999, 0.2);
    g.fillEllipse(16, 4, 12, 8);
    // Wisps
    g.fillStyle(0x777777, 0.1);
    g.fillEllipse(8, 20, 12, 8);
    g.fillStyle(0x888888, 0.1);
    g.fillEllipse(24, 18, 10, 6);
  });

  // BLACK SMOKE (32x32) — thick black smoke
  makeTexture('black_smoke', 32, 32, (g) => {
    g.fillStyle(0x111111, 0.3);
    g.fillEllipse(16, 16, 30, 30);
    g.fillStyle(0x222222, 0.4);
    g.fillEllipse(16, 12, 24, 24);
    g.fillStyle(0x333333, 0.5);
    g.fillEllipse(16, 8, 18, 18);
    g.fillStyle(0x000000, 0.6);
    g.fillEllipse(16, 4, 12, 12);
  });

  // FIRE EMBER (8x8) — glowing fire embers for fiery explosions
  makeTexture('fire_ember', 8, 8, (g) => {
    // Outer glow - deep red
    g.fillStyle(0xFF2200, 0.4);
    g.fillCircle(4, 4, 4);
    // Orange-red core
    g.fillStyle(0xFF5500, 0.8);
    g.fillCircle(4, 4, 3);
    // Bright orange
    g.fillStyle(0xFF8800, 1.0);
    g.fillCircle(4, 4, 2);
    // Yellow-white hot center
    g.fillStyle(0xFFCC00, 1.0);
    g.fillCircle(4, 4, 1.2);
    // Tiny white hot spot
    g.fillStyle(0xFFFFFF, 1.0);
    g.fillCircle(4, 4, 0.5);
  });

  // =========================================================================
  // 46. COIN ANIMATED FRAMES (20x20 x 8 frames)
  // =========================================================================
  for (let frame = 0; frame < 8; frame++) {
    const angle = (frame / 8) * Math.PI * 2;
    const scaleX = Math.abs(Math.cos(angle));
    makeTexture(`coin_${frame}`, 20, 20, (g) => {
      // Glow
      g.fillStyle(0xFFDD00, 0.2);
      g.fillCircle(10, 10, 10);
      // Coin body
      g.fillStyle(0xFFCC00);
      g.fillEllipse(10, 10, 16 * scaleX, 16);
      // Edge
      g.fillStyle(0xBB8800);
      g.fillEllipse(10, 10, 18 * scaleX, 18);
      // Inner detail
      g.fillStyle(0xFFDD44);
      g.fillEllipse(10, 10, 10 * scaleX, 10);
      // $ sign
      g.fillStyle(0x886600);
      g.fillRect(9, 5, 2, 10);
      g.fillRect(7, 7, 6, 2);
      g.fillRect(7, 13, 6, 2);
    });
  }

  // =========================================================================
  // 47. SHIELD BUBBLE (40x40) — Shield effect
  // =========================================================================
  makeTexture('shield_bubble', 40, 40, (g) => {
    // Outer glow
    g.fillStyle(0x0088FF, 0.15);
    g.fillCircle(20, 20, 20);
    // Shield ring
    g.lineStyle(3, 0x00AAFF, 0.6);
    g.strokeCircle(20, 20, 18);
    // Inner glow
    g.lineStyle(2, 0x66DDFF, 0.4);
    g.strokeCircle(20, 20, 14);
    // Hexagon pattern
    g.lineStyle(1, 0x0088FF, 0.2);
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2;
      const x1 = 20 + Math.cos(a) * 16;
      const y1 = 20 + Math.sin(a) * 16;
      const x2 = 20 + Math.cos(a) * 10;
      const y2 = 20 + Math.sin(a) * 10;
      g.lineBetween(x1, y1, x2, y2);
    }
  });

  // =========================================================================
  // 48. NITRO FLAME (30x40) — Boost effect
  // =========================================================================
  makeTexture('nitro_flame', 30, 40, (g) => {
    // Base flame
    g.fillStyle(0xFF4400);
    g.fillTriangle(15, 40, 0, 0, 30, 0);
    // Middle
    g.fillStyle(0xFF8800);
    g.fillTriangle(15, 35, 4, 8, 26, 8);
    // Inner
    g.fillStyle(0xFFCC00);
    g.fillTriangle(15, 28, 7, 12, 23, 12);
    // Core
    g.fillStyle(0xFFFF88);
    g.fillTriangle(15, 20, 9, 16, 21, 16);
    // Tip
    g.fillStyle(0xFFFFFF);
    g.fillCircle(15, 12, 3);
  });

  // =========================================================================
  // 49. EXPLOSION RING (60x60) — Big explosion
  // =========================================================================
  makeTexture('explosion_ring', 60, 60, (g) => {
    // Outer ring
    g.fillStyle(0xFF4400, 0.3);
    g.fillCircle(30, 30, 30);
    g.fillStyle(0xFF8800, 0.4);
    g.fillCircle(30, 30, 24);
    g.fillStyle(0xFFCC00, 0.5);
    g.fillCircle(30, 30, 18);
    g.fillStyle(0xFFFF88, 0.6);
    g.fillCircle(30, 30, 12);
    g.fillStyle(0xFFFFFF, 0.7);
    g.fillCircle(30, 30, 6);
  });
}
