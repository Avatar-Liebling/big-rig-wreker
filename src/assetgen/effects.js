// src/assetgen/effects.js — split from the original monolithic AssetGenerator.
import { textureFactory } from './helpers.js';
import { glow, starPoints } from './style.js';

/**
 * Particles, pickups and VFX.
 *
 * Every texture is a soft, layered billboard: a low-alpha outer glow, a
 * mid body, and a hot/bright core — so the built-in particle emitter
 * (alpha/scale tweens) composites cleanly over the road.
 */
export function generateEffects(scene) {
  const makeTexture = textureFactory(scene);

  // =========================================================================
  // 1. FUEL (25x25) — red jerry can
  // =========================================================================
  makeTexture('fuel', 25, 25, (g) => {
    // Shadow
    g.fillStyle(0x000000, 0.25);
    g.fillEllipse(13, 22, 18, 6);
    // Can body
    g.fillStyle(0x8E2620);
    g.fillRoundedRect(4, 8, 17, 15, 2);
    g.fillStyle(0xC8362A);
    g.fillRoundedRect(4, 8, 17, 10, 2);
    g.fillStyle(0xE85A4A);
    g.fillRect(5, 9, 15, 3);
    // Ribs
    g.fillStyle(0x000000, 0.18);
    g.fillRect(4, 15, 17, 1.5);
    g.fillRect(4, 19, 17, 1.5);
    // Handle (arch)
    g.lineStyle(2.5, 0x8E2620);
    g.arc(12.5, 9, 5, Math.PI, Math.PI * 2);
    g.lineStyle(1, 0xE85A4A, 0.8);
    g.arc(12.5, 9, 5, Math.PI, Math.PI * 1.5);
    // Cap
    g.fillStyle(0x39404b);
    g.fillRoundedRect(15, 4, 6, 5, 1);
    g.fillStyle(0x6a7280);
    g.fillRect(16, 5, 4, 2);
    // Label plate
    g.fillStyle(0xf2f0ea);
    g.fillRoundedRect(8, 12, 9, 6, 1);
    g.fillStyle(0x8E2620);
    g.fillRect(9.5, 13.5, 6, 1);
    g.fillRect(9.5, 15.5, 4, 1);
    // Specular
    g.fillStyle(0xffffff, 0.25);
    g.fillRect(5, 9, 2, 8);
    // Outline
    g.lineStyle(1, 0x0b0e13, 0.8);
    g.strokeRoundedRect(4.5, 8.5, 16, 14, 2);
  });

  // =========================================================================
  // 2. SHIELD (25x25) — heater-shield pickup
  // =========================================================================
  makeTexture('shield', 25, 25, (g) => {
    glow(g, 12.5, 12.5, 12, 0x33aaff, 0.35);
    // Shield body (heater shape)
    g.fillStyle(0x1560b0);
    g.fillPoints([
      { x: 12.5, y: 2 },
      { x: 21, y: 4.5 },
      { x: 21, y: 13 },
      { x: 12.5, y: 22 },
      { x: 4, y: 13 },
      { x: 4, y: 4.5 },
    ], true);
    // Gradient bands (top lit)
    g.fillStyle(0x2a7fd4);
    g.fillPoints([
      { x: 12.5, y: 3 },
      { x: 20, y: 5 },
      { x: 20, y: 9 },
      { x: 12.5, y: 13 },
      { x: 5, y: 9 },
      { x: 5, y: 5 },
    ], true);
    g.fillStyle(0x0d4a8c);
    g.fillPoints([
      { x: 20, y: 13 },
      { x: 12.5, y: 21 },
      { x: 5, y: 13 },
      { x: 12.5, y: 15 },
    ], true);
    // White border
    g.lineStyle(1.5, 0xe8f4ff, 0.95);
    g.lineBetween(12.5, 2, 21, 4.5);
    g.lineBetween(21, 4.5, 21, 13);
    g.lineBetween(21, 13, 12.5, 22);
    g.lineBetween(12.5, 22, 4, 13);
    g.lineBetween(4, 13, 4, 4.5);
    g.lineBetween(4, 4.5, 12.5, 2);
    // Center star emblem
    g.fillStyle(0xffffff, 0.95);
    g.fillPoints(starPoints(12.5, 11.5, 4, 1.7), true);
  });

  // =========================================================================
  // 3. NITRO (25x25) — nitrous pickup: blue-white flame in a canister
  // =========================================================================
  makeTexture('nitro', 25, 25, (g) => {
    glow(g, 12.5, 12.5, 12, 0x22ccff, 0.4);
    // Canister
    g.fillStyle(0x144a66);
    g.fillRoundedRect(6, 10, 13, 12, 2);
    g.fillStyle(0x1e6a94);
    g.fillRoundedRect(6, 10, 13, 8, 2);
    g.fillStyle(0x35c8ff);
    g.fillRect(7, 11, 11, 2);
    g.lineStyle(1, 0x0b2a3a, 0.9);
    g.strokeRoundedRect(6.5, 10.5, 12, 11, 2);
    // Flame (pointing up out of the can)
    g.fillStyle(0x22ccff, 0.9);
    g.fillTriangle(12.5, 2, 8, 12, 17, 12);
    g.fillStyle(0x66e8ff);
    g.fillTriangle(12.5, 5, 10, 12, 15, 12);
    g.fillStyle(0xffffff);
    g.fillTriangle(12.5, 8, 11.2, 12, 13.8, 12);
    // "N" hint on the can
    g.fillStyle(0xbfefff);
    g.fillRect(10, 15, 1.5, 5);
    g.fillRect(13.5, 15, 1.5, 5);
    g.fillRect(10, 15, 5, 1.5);
    g.fillRect(10, 18.5, 5, 1.5);
  });

  // =========================================================================
  // 4. WRENCH (25x25) — mechanic tool: thick handle + open C-head
  // =========================================================================
  makeTexture('wrench', 25, 25, (g) => {
    g.fillStyle(0x000000, 0.25);
    g.fillEllipse(13.5, 13.5, 20, 18);
    // Handle (diagonal, thick)
    g.lineStyle(4.5, 0x6a7280);
    g.lineBetween(6, 20, 16, 10);
    g.lineStyle(2, 0x9aa3b2);
    g.lineBetween(6.8, 19.2, 15.2, 10.8);
    // C-head: ring with a wedge cut (open end top-right)
    g.lineStyle(4, 0x6a7280);
    g.arc(18.5, 7.5, 4.5, Math.PI * 0.25, Math.PI * 1.75);
    g.lineStyle(1.5, 0xd6dde8);
    g.arc(18.5, 7.5, 4.5, Math.PI * 0.3, Math.PI * 0.9);
    // Jaw notches
    g.fillStyle(0x9aa3b2);
    g.fillTriangle(21.5, 3.5, 24, 5, 22.5, 7);
    g.fillTriangle(15, 4, 16.5, 1.8, 18.5, 3);
    // Handle end
    g.fillStyle(0x39404b);
    g.fillCircle(5.5, 20.5, 2.5);
  });

  // =========================================================================
  // 5. COIN (20x20) — beveled gold coin with $ emblem
  // =========================================================================
  makeTexture('coin', 20, 20, (g) => {
    glow(g, 10, 10, 10, 0xffdd00, 0.3);
    // Rim
    g.fillStyle(0xBB8800);
    g.fillCircle(10, 10, 9);
    // Face
    g.fillStyle(0xFFCC00);
    g.fillCircle(10, 10, 8);
    // Bevel: light top-left, dark bottom-right
    g.fillStyle(0xFFE455);
    g.fillCircle(10, 10, 8);
    g.fillStyle(0xFFCC00);
    g.fillCircle(10.8, 10.8, 7.4);
    g.fillStyle(0xFFE455);
    g.fillCircle(9.2, 9.2, 5.5);
    // Inner ring
    g.lineStyle(1, 0xBB8800, 0.9);
    g.arc(10, 10, 6.5, 0, Math.PI * 2);
    // $ emblem
    g.fillStyle(0x886600);
    g.fillRect(9, 5.5, 2, 9);
    g.fillRect(7, 7, 6, 1.8);
    g.fillRect(7, 11.5, 6, 1.8);
    // Specular dot
    g.fillStyle(0xffffff, 0.6);
    g.fillCircle(6.5, 6, 1.2);
  });

  // =========================================================================
  // 6. EXPLOSION PARTICLE (8x8) — fireball with white-hot core
  // =========================================================================
  makeTexture('explosion_particle', 8, 8, (g) => {
    glow(g, 4, 4, 4, 0xff4400, 0.5);
    g.fillStyle(0xFF6600, 0.9);
    g.fillCircle(4, 4, 2.8);
    g.fillStyle(0xFFCC00);
    g.fillCircle(4, 4, 1.8);
    g.fillStyle(0xFFFFFF);
    g.fillCircle(4, 4, 0.9);
  });

  // =========================================================================
  // 7. SMOKE PARTICLE (10x10) — soft layered puff
  // =========================================================================
  makeTexture('smoke_particle', 10, 10, (g) => {
    g.fillStyle(0x888888, 0.12);
    g.fillCircle(5, 5, 5);
    g.fillStyle(0x999999, 0.14);
    g.fillCircle(4.5, 4.5, 3.8);
    g.fillStyle(0xaaaaaa, 0.16);
    g.fillCircle(4, 4, 2.6);
    g.fillStyle(0xcccccc, 0.12);
    g.fillCircle(3.5, 3.5, 1.6);
  });

  // =========================================================================
  // 8. SPARK PARTICLE (4x4) — hot spark dot
  // =========================================================================
  makeTexture('spark_particle', 4, 4, (g) => {
    glow(g, 2, 2, 2, 0xffcc00, 0.6);
    g.fillStyle(0xFFFF00, 0.9);
    g.fillCircle(2, 2, 0.9);
    g.fillStyle(0xFFFFFF);
    g.fillCircle(2, 2, 0.45);
  });

  // =========================================================================
  // 9. DUST PARTICLE (6x6) — soft tan puff
  // =========================================================================
  makeTexture('dust_particle', 6, 6, (g) => {
    g.fillStyle(0x8B7355, 0.15);
    g.fillCircle(3, 3, 3);
    g.fillStyle(0x9c8565, 0.18);
    g.fillCircle(2.7, 2.7, 2.2);
    g.fillStyle(0xb8a080, 0.14);
    g.fillCircle(2.4, 2.4, 1.4);
  });

  // =========================================================================
  // 10. RAIN DROP (2x8) — streak
  // =========================================================================
  makeTexture('rain_drop', 2, 8, (g) => {
    g.fillStyle(0xAABBDD, 0.3);
    g.fillRect(0.5, 0, 1, 8);
    g.fillStyle(0xCCDDEE, 0.5);
    g.fillRect(0.7, 1, 0.6, 6);
    g.fillStyle(0xffffff, 0.4);
    g.fillRect(0.8, 2, 0.4, 3);
  });

  // =========================================================================
  // 11. DEBRIS PARTICLE (8x8) — angular shard
  // =========================================================================
  makeTexture('debris_particle', 8, 8, (g) => {
    g.fillStyle(0x4a4f58);
    g.fillPoints([
      { x: 1, y: 5 }, { x: 3, y: 1 }, { x: 7, y: 2 },
      { x: 7, y: 6 }, { x: 4, y: 7 },
    ], true);
    g.fillStyle(0x8b93a1);
    g.fillPoints([
      { x: 3, y: 1 }, { x: 7, y: 2 }, { x: 5.5, y: 3.5 }, { x: 2.5, y: 2.8 },
    ], true);
    g.fillStyle(0x2a2f38);
    g.fillPoints([
      { x: 1, y: 5 }, { x: 2.5, y: 2.8 }, { x: 5.5, y: 3.5 }, { x: 4, y: 7 },
    ], true);
  });

  // =========================================================================
  // 12. GLASS SHARD (6x10) — thin elongated glass piece
  // =========================================================================
  makeTexture('glass_shard', 6, 10, (g) => {
    g.fillStyle(0xAADDFF, 0.7);
    g.fillPoints([
      { x: 2, y: 0 }, { x: 4.5, y: 1 }, { x: 3.5, y: 9 }, { x: 1.5, y: 8 },
    ], true);
    g.fillStyle(0xE8F6FF, 0.8);
    g.fillPoints([
      { x: 2, y: 0 }, { x: 4.5, y: 1 }, { x: 3.2, y: 4 }, { x: 1.8, y: 3 },
    ], true);
    g.fillStyle(0xffffff, 0.7);
    g.fillRect(2.4, 1, 0.6, 6);
  });

  // =========================================================================
  // 13. TIRE SMOKE (16x16) — larger soft dark puff
  // =========================================================================
  makeTexture('tire_smoke', 16, 16, (g) => {
    g.fillStyle(0x555555, 0.10);
    g.fillCircle(8, 8, 8);
    g.fillStyle(0x666666, 0.12);
    g.fillCircle(7.5, 7.5, 6.5);
    g.fillStyle(0x777777, 0.14);
    g.fillCircle(7, 7, 4.5);
    g.fillStyle(0x888888, 0.12);
    g.fillCircle(6.5, 6.5, 2.8);
  });

  // =========================================================================
  // 14. HEAT SHIMMER (12x24) — rising heat distortion (hottest at bottom)
  // =========================================================================
  makeTexture('heat_shimmer', 12, 24, (g) => {
    g.fillStyle(0xffffff, 0.05);
    g.fillRect(2, 14, 8, 10);
    g.fillStyle(0xffffff, 0.07);
    g.fillRect(3, 10, 6, 12);
    g.fillStyle(0xffffff, 0.09);
    g.fillRect(4, 18, 4, 6);
    g.fillStyle(0x9adfff, 0.08);
    g.fillRect(5, 16, 2, 8);
  });

  // =========================================================================
  // 15. PUDDLE RIPPLE (24x24) — expanding ring
  // =========================================================================
  makeTexture('puddle_ripple', 24, 24, (g) => {
    g.lineStyle(1.5, 0x88CCFF, 0.4);
    g.strokeCircle(12, 12, 9);
    g.lineStyle(1, 0xAADFFF, 0.25);
    g.strokeCircle(12, 12, 5.5);
    g.fillStyle(0xCCF0FF, 0.3);
    g.fillCircle(12, 12, 1.5);
  });

  // =========================================================================
  // 16. VOLUMETRIC CONE (60x120) — headlight beam, bright at the BOTTOM
  //     (y=120). Placed with origin (0.5, 1) so it projects NORTH (up) from
  //     the truck's front.
  // =========================================================================
  makeTexture('volumetric_cone', 60, 120, (g) => {
    // Stacked bands: narrow+bright at the source (bottom), wide+dim far away
    const bands = 16;
    for (let i = 0; i < bands; i++) {
      const t = i / bands; // 0 = source (bottom), 1 = far (top)
      const y = 120 - (i + 1) * (120 / bands);
      const bh = 120 / bands + 1;
      const halfW = 6 + t * 24;
      g.fillStyle(0xfff3c4, 0.16 * (1 - t) + 0.01);
      g.fillRect(30 - halfW, y, halfW * 2, bh);
    }
    // Hot core near the source (bottom)
    g.fillStyle(0xffffff, 0.35);
    g.fillRect(24, 90, 12, 30);
    g.fillStyle(0xfff8e1, 0.25);
    g.fillRect(22, 70, 16, 50);
  });

  // =========================================================================
  // 17. SPARK SHOWER (8x8) — grinding/crash sparks
  // =========================================================================
  makeTexture('spark_shower', 8, 8, (g) => {
    const spots = [[1, 1], [4, 2], [6, 1], [2, 5], [5, 5], [7, 4], [3, 3]];
    for (const [x, y] of spots) {
      g.fillStyle(0xFFCC00, 0.7);
      g.fillCircle(x, y, 0.8);
      g.fillStyle(0xFFFFFF, 0.8);
      g.fillCircle(x, y, 0.35);
    }
  });

  // =========================================================================
  // 18. EXPLOSION PARTICLE LARGE (16x16) — big fireball
  // =========================================================================
  makeTexture('explosion_particle_large', 16, 16, (g) => {
    glow(g, 8, 8, 8, 0xff2200, 0.55);
    g.fillStyle(0xFF4400, 0.95);
    g.fillCircle(8, 8, 5.5);
    g.fillStyle(0xFF8800);
    g.fillCircle(8, 8, 4);
    g.fillStyle(0xFFCC00);
    g.fillCircle(8, 8, 2.6);
    g.fillStyle(0xFFFF88);
    g.fillCircle(8, 8, 1.5);
    g.fillStyle(0xFFFFFF);
    g.fillCircle(8, 8, 0.8);
  });

  // =========================================================================
  // 19. SPARK PARTICLE LARGE (8x8)
  // =========================================================================
  makeTexture('spark_particle_large', 8, 8, (g) => {
    glow(g, 4, 4, 4, 0xffcc00, 0.6);
    g.fillStyle(0xFFFF00, 0.8);
    g.fillCircle(4, 4, 1.8);
    g.fillStyle(0xFFFFFF);
    g.fillCircle(4, 4, 0.9);
  });

  // =========================================================================
  // 20. SPARK SHOWER WHITE (8x8)
  // =========================================================================
  makeTexture('spark_shower_white', 8, 8, (g) => {
    const spots = [[1, 1], [3, 2], [5, 1], [7, 2], [2, 5], [4, 6], [6, 5], [4, 3]];
    for (const [x, y] of spots) {
      g.fillStyle(0xffffff, 0.7);
      g.fillCircle(x, y, 0.7);
    }
  });

  // =========================================================================
  // 21. METAL SHARD (8x12) — angular metal fragment
  // =========================================================================
  makeTexture('metal_shard', 8, 12, (g) => {
    g.fillStyle(0x4a4f58);
    g.fillPoints([
      { x: 2, y: 1 }, { x: 6, y: 0 }, { x: 7, y: 8 }, { x: 4, y: 11 }, { x: 1, y: 9 },
    ], true);
    g.fillStyle(0x8b93a1);
    g.fillPoints([
      { x: 2, y: 1 }, { x: 6, y: 0 }, { x: 5, y: 3 }, { x: 3, y: 3.5 },
    ], true);
    g.fillStyle(0x2a2f38);
    g.fillPoints([
      { x: 3, y: 3.5 }, { x: 5, y: 3 }, { x: 7, y: 8 }, { x: 4, y: 11 }, { x: 1, y: 9 },
    ], true);
  });

  // =========================================================================
  // 22. SHOCKWAVE RING (64x64)
  // =========================================================================
  makeTexture('shockwave_ring', 64, 64, (g) => {
    glow(g, 32, 32, 30, 0xff8800, 0.25);
    g.lineStyle(4, 0xFF8800, 0.8);
    g.strokeCircle(32, 32, 26);
    g.lineStyle(2, 0xFFCC44, 0.6);
    g.strokeCircle(32, 32, 21);
    g.lineStyle(1.5, 0xFFFFFF, 0.4);
    g.strokeCircle(32, 32, 17);
  });

  // =========================================================================
  // 23. SMOKE PLUME (32x32) — rising smoke column (dark low, light high)
  // =========================================================================
  makeTexture('smoke_plume', 32, 32, (g) => {
    const puffs = [
      [16, 26, 7, 0.20], [14, 20, 8, 0.18], [18, 14, 9, 0.16],
      [15, 8, 10, 0.14], [17, 3, 8, 0.10],
    ];
    for (const [cx, cy, r, a] of puffs) {
      g.fillStyle(0x666677, a);
      g.fillCircle(cx, cy, r);
      g.fillStyle(0x888899, a * 0.7);
      g.fillCircle(cx - 1, cy - 1, r * 0.7);
    }
  });

  // =========================================================================
  // 24. BLACK SMOKE (32x32) — thick black smoke
  // =========================================================================
  makeTexture('black_smoke', 32, 32, (g) => {
    g.fillStyle(0x111111, 0.3);
    g.fillCircle(16, 16, 15);
    g.fillStyle(0x1a1a1a, 0.35);
    g.fillCircle(15, 15, 12);
    g.fillStyle(0x222222, 0.4);
    g.fillCircle(14, 14, 9);
    g.fillStyle(0x2e2e2e, 0.35);
    g.fillCircle(13, 13, 6);
  });

  // =========================================================================
  // 25. FIRE EMBER (8x8)
  // =========================================================================
  makeTexture('fire_ember', 8, 8, (g) => {
    glow(g, 4, 4, 4, 0xcc2200, 0.6);
    g.fillStyle(0xFF5500, 0.95);
    g.fillCircle(4, 4, 2.2);
    g.fillStyle(0xFFAA33);
    g.fillCircle(4, 4, 1.4);
    g.fillStyle(0xFFEEAA);
    g.fillCircle(4, 4, 0.7);
  });

  // =========================================================================
  // 26. COIN ANIMATED FRAMES (20x20 x 8 frames) — spinning coin
  // =========================================================================
  for (let frame = 0; frame < 8; frame++) {
    const angle = (frame / 8) * Math.PI * 2;
    const scaleX = Math.abs(Math.cos(angle));
    makeTexture(`coin_${frame}`, 20, 20, (g) => {
      // Glow
      glow(g, 10, 10, 10, 0xFFDD00, 0.25);
      // Rim edge
      g.fillStyle(0x996F00);
      g.fillEllipse(10, 10, 18 * scaleX, 18);
      // Face
      g.fillStyle(0xFFCC00);
      g.fillEllipse(10, 10, 16 * scaleX, 16);
      // Bevel (light top-left)
      g.fillStyle(0xFFE455);
      g.fillEllipse(10, 10, 12 * scaleX, 12);
      g.fillStyle(0xFFCC00);
      g.fillEllipse(10, 10, 8 * scaleX, 8);
      // $ emblem (squashes with the coin)
      g.fillStyle(0x886600);
      g.fillRect(10 - scaleX, 5.5, 2 * scaleX, 9);
      g.fillRect(10 - 3 * scaleX, 7, 6 * scaleX, 1.8);
      g.fillRect(10 - 3 * scaleX, 11.5, 6 * scaleX, 1.8);
    });
  }

  // =========================================================================
  // 27. SHIELD BUBBLE (40x40)
  // =========================================================================
  makeTexture('shield_bubble', 40, 40, (g) => {
    // Outer glow
    g.fillStyle(0x0088FF, 0.15);
    g.fillCircle(20, 20, 20);
    // Main ring
    g.lineStyle(3, 0x00AAFF, 0.6);
    g.strokeCircle(20, 20, 18);
    // Inner glow ring
    g.lineStyle(2, 0x66DDFF, 0.4);
    g.strokeCircle(20, 20, 14);
    // Hexagon energy spokes
    g.lineStyle(1, 0x0088FF, 0.2);
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2;
      g.lineBetween(20 + Math.cos(a) * 16, 20 + Math.sin(a) * 16,
        20 + Math.cos(a) * 10, 20 + Math.sin(a) * 10);
    }
    // Specular arc (top-left)
    g.lineStyle(2, 0xffffff, 0.5);
    g.arc(20, 20, 18, Math.PI * 1.1, Math.PI * 1.45);
  });

  // =========================================================================
  // 28. NITRO FLAME (30x40) — exhaust boost flame, tip pointing down
  // =========================================================================
  makeTexture('nitro_flame', 30, 40, (g) => {
    // Outer (deep blue)
    g.fillStyle(0x1177ff, 0.5);
    g.fillTriangle(15, 40, 0, 0, 30, 0);
    // Mid blue
    g.fillStyle(0x33ccff, 0.8);
    g.fillTriangle(15, 35, 4, 8, 26, 8);
    // Inner cyan
    g.fillStyle(0x88eeff);
    g.fillTriangle(15, 28, 7, 12, 23, 12);
    // White-hot core
    g.fillStyle(0xffffff);
    g.fillTriangle(15, 20, 9, 16, 21, 16);
    // Tip
    g.fillStyle(0xffffff);
    g.fillCircle(15, 12, 3);
  });

  // =========================================================================
  // 29. EXPLOSION RING (60x60)
  // =========================================================================
  makeTexture('explosion_ring', 60, 60, (g) => {
    glow(g, 30, 30, 30, 0xff4400, 0.35);
    g.lineStyle(6, 0xFF4400, 0.5);
    g.strokeCircle(30, 30, 24);
    g.lineStyle(4, 0xFFCC00, 0.6);
    g.strokeCircle(30, 30, 18);
    g.lineStyle(3, 0xFFFF88, 0.7);
    g.strokeCircle(30, 30, 12);
    g.fillStyle(0xFFFFFF, 0.7);
    g.fillCircle(30, 30, 6);
  });
}
