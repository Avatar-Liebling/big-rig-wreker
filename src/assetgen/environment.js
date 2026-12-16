// src/assetgen/environment.js — split from the original monolithic AssetGenerator.
import { textureFactory } from './helpers.js';
import { chrome, ribs, rivet } from './style.js';

// Deterministic RNG so procedural noise is stable between reloads.
function makeRng(seed) {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

/** Speckle noise: count dots of random size/alpha inside a rect. */
function speckle(g, x, y, w, h, count, rng, colors, aMin, aMax) {
  for (let i = 0; i < count; i++) {
    const px = x + rng() * w;
    const py = y + rng() * h;
    const r = 0.5 + rng() * 1.1;
    g.fillStyle(colors[i % colors.length], aMin + rng() * (aMax - aMin));
    g.fillCircle(px, py, r);
  }
}

/**
 * A jagged crack polyline, dark with a 1px light offset for a chipped
 * look. Keep endpoints inside the safe tiling band.
 */
function crack(g, x, y, len, angle, rng) {
  g.lineStyle(1, 0x05070a, 0.35);
  g.lineStyle(1, 0xffffff, 0.05);
  let cx = x, cy = y;
  const pts = [];
  for (let i = 0; i < 5; i++) {
    const nx = cx + Math.cos(angle) * (len / 5) + (rng() - 0.5) * 8;
    const ny = cy + Math.sin(angle) * (len / 5) + (rng() - 0.5) * 8;
    pts.push({ x: cx, y: cy }, { x: nx, y: ny });
    cx = nx; cy = ny;
  }
  for (let i = 0; i < pts.length - 1; i += 2) {
    g.lineBetween(pts[i].x, pts[i].y, pts[i + 1].x, pts[i + 1].y);
  }
}

/** Oil stain: layered dark ellipses with a faint iridescent sheen. */
function oilStain(g, cx, cy, rx, ry) {
  g.fillStyle(0x0c0f14, 0.30);
  g.fillEllipse(cx, cy, rx, ry);
  g.fillStyle(0x0c0f14, 0.35);
  g.fillEllipse(cx + 3, cy + 2, rx * 0.7, ry * 0.7);
  g.fillStyle(0x7a4fd0, 0.10);
  g.fillEllipse(cx - 2, cy - 1, rx * 0.5, ry * 0.5);
  g.fillStyle(0x2aa8a0, 0.07);
  g.fillEllipse(cx + 4, cy + 3, rx * 0.3, ry * 0.3);
  g.fillStyle(0xffffff, 0.05);
  g.fillEllipse(cx - rx * 0.25, cy - ry * 0.25, rx * 0.35, ry * 0.25);
}

/** Manhole cover: dark ring, plate, cross bar, sheen. */
function manhole(g, cx, cy, r) {
  g.fillStyle(0x05070a, 0.5);
  g.fillCircle(cx + 1, cy + 1.5, r);
  g.fillStyle(0x1a1f27);
  g.fillCircle(cx, cy, r);
  g.fillStyle(0x39404b);
  g.fillCircle(cx, cy, r * 0.78);
  g.fillStyle(0x232830);
  g.fillRect(cx - r * 0.6, cy - 1, r * 1.2, 2);
  g.fillRect(cx - 1, cy - r * 0.6, 2, r * 1.2);
  g.fillStyle(0x8b93a1, 0.5);
  g.fillCircle(cx - r * 0.3, cy - r * 0.3, r * 0.18);
}

/**
 * Shared asphalt surface: base fill, speckle, wear streaks (vertical soft
 * bands), cracks, oil stains, manhole. All detail stays inside the safe
 * tiling band (y 20..580) except full-height bands, which tile seamlessly.
 */
function asphalt(g, x, y, w, h, seed, wearXs) {
  const rng = makeRng(seed);
  g.fillStyle(0x2a2e34);
  g.fillRect(x, y, w, h);
  // broad tonal patches (dark potholes only — light pools removed)
  for (let i = 0; i < 14; i++) {
    const isLight = rng() > 0.5;
    const a = 0.02 + rng() * 0.03;
    const px = x + rng() * w;
    const py = y + rng() * h;
    const pw = 40 + rng() * 90;
    const ph = 20 + rng() * 60;
    if (!isLight) {
      g.fillStyle(0x000000, a);
      g.fillEllipse(px, py, pw, ph);
    }
  }
  // tire-wear streaks under lane centers
  for (const wx of wearXs) {
    g.fillStyle(0x000000, 0.05);
    g.fillRect(x + wx - 9, y, 18, h);
    g.fillStyle(0x000000, 0.05);
    g.fillRect(x + wx - 5, y, 10, h);
  }
  speckle(g, x, y + 2, w, h - 4, 320, rng, [0x000000, 0xffffff, 0x9aa3b2], 0.03, 0.09);
  // cracks + oil + manhole (positions proportional to h so short tiles work)
  for (let i = 0; i < 4; i++) {
    crack(g, x + 30 + rng() * (w - 60), h * 0.1 + rng() * (h * 0.8),
      24 + rng() * 30, rng() * Math.PI, rng);
  }
  oilStain(g, x + w * 0.3, h * 0.2 + rng() * (h * 0.4), 26, 14);
  oilStain(g, x + w * 0.7, h * 0.5 + rng() * (h * 0.3), 20, 11);
  manhole(g, x + w * 0.5, h * 0.5, 9);
}

/** Gravel shoulder strip with pebbles. */
function gravel(g, x, y, w, h, seed) {
  const rng = makeRng(seed);
  g.fillStyle(0x262a31);
  g.fillRect(x, y, w, h);
  for (let i = 0; i < 10; i++) {
    g.fillStyle(0x000000, 0.05);
    g.fillEllipse(x + rng() * w, y + rng() * h, 20 + rng() * 40, 10 + rng() * 24);
  }
  speckle(g, x, y, w, h, 160, rng, [0x3a3f48, 0x565c66, 0x1a1e24, 0x6a7280], 0.15, 0.4);
}

export function generateEnvironment(scene) {
  const makeTexture = textureFactory(scene);

  // =========================================================================
  // ROAD_SEGMENT (260x600) — menu road. 600px tall so the feature repeat
  // period (manhole/oil/cracks/speckle) is ~screen height instead of 64px,
  // killing the horizontal banding from stacked-tile repetition. 1:1 with
  // the menu's 260px display width (no horizontal compression). Gravel
  // shoulders x 0..65 / 195..260, asphalt x 65..195, white edge lines at
  // x 63..67 / 193..197. Center dashes drawn by MenuScene.
  // =========================================================================
  makeTexture('road_segment', 260, 600, (g) => {
    gravel(g, 0, 0, 65, 600, 101);
    gravel(g, 195, 0, 65, 600, 202);
    asphalt(g, 65, 0, 130, 600, 303, [22, 65, 108]);
    // Edge lines (full height — constant in Y)
    g.fillStyle(0xe8e6e0, 0.75);
    g.fillRect(63, 0, 4, 600);
    g.fillRect(193, 0, 4, 600);
    // Worn nicks in the edge lines
    const rng = makeRng(404);
    for (let i = 0; i < 10; i++) {
      const yy = rng() * 600;
      g.fillStyle(0x2a2e34, 0.8);
      g.fillRect(62, yy, 6, 3 + rng() * 6);
      g.fillRect(192, yy, 6, 3 + rng() * 6);
    }
  });

  // =========================================================================
  // ROAD_GAME (400x600) — in-game asphalt, seamless vertical tiling.
  // Maps to screen x 200..600. Wear streaks under the five lane centers
  // (screen 250/333/417/500/550 → texture 50/133/217/300/350). Lane dashes
  // are drawn by GameScene, NOT here.
  // =========================================================================
  makeTexture('road_game', 400, 600, (g) => {
    asphalt(g, 0, 0, 400, 600, 505, [50, 133, 217, 300, 350]);
    // Edge shadows where asphalt meets the curbs
    g.fillStyle(0x000000, 0.28);
    g.fillRect(0, 0, 5, 600);
    g.fillRect(395, 0, 5, 600);
    g.fillStyle(0x000000, 0.16);
    g.fillRect(5, 0, 5, 600);
    g.fillRect(390, 0, 5, 600);
    g.fillStyle(0x000000, 0.08);
    g.fillRect(10, 0, 4, 600);
    g.fillRect(386, 0, 4, 600);
  });

  // =========================================================================
  // BARRIER_METAL (80x20) — top-down guardrail: steel beam on posts
  // =========================================================================
  makeTexture('barrier_metal', 80, 20, (g) => {
    g.fillStyle(0x000000, 0.25);
    g.fillEllipse(41, 12, 76, 14);
    // Posts
    g.fillStyle(0x14181f);
    g.fillRect(6, 3, 6, 14);
    g.fillRect(37, 3, 6, 14);
    g.fillRect(68, 3, 6, 14);
    // Beam
    chrome(g, 2, 6, 76, 8);
    // Rivets along the beam
    rivet(g, 12, 10, 1.2);
    rivet(g, 28, 10, 1.2);
    rivet(g, 52, 10, 1.2);
    rivet(g, 68, 10, 1.2);
  });

  // =========================================================================
  // BARRIER_CONCRETE (80x25) — jersey barrier, top-down
  // =========================================================================
  makeTexture('barrier_concrete', 80, 25, (g) => {
    g.fillStyle(0x000000, 0.25);
    g.fillEllipse(41, 14, 78, 18);
    // Base shadow band
    g.fillStyle(0x3a3f46);
    g.fillRoundedRect(1, 4, 78, 18, 3);
    // Concrete body with bevel
    g.fillStyle(0x8f8b80);
    g.fillRoundedRect(1, 2, 78, 17, 3);
    g.fillStyle(0xb8b4a8);
    g.fillRect(2, 3, 76, 6);
    g.fillStyle(0xd0ccc0);
    g.fillRect(2, 3, 76, 2);
    g.fillStyle(0x6f6b60);
    g.fillRect(2, 15, 76, 4);
    // Reflective stripe
    g.fillStyle(0xf2f0ea, 0.85);
    g.fillRect(2, 9, 76, 2.5);
    // Hairline cracks
    g.lineStyle(0.8, 0x000000, 0.25);
    g.lineBetween(20, 5, 26, 12);
    g.lineBetween(58, 6, 54, 15);
    // Outline
    g.lineStyle(1.2, 0x0b0e13, 0.8);
    g.strokeRoundedRect(1.6, 2.6, 76.8, 15.8, 2.5);
  });

  // =========================================================================
  // CONE (15x15) — traffic cone, top-down
  // =========================================================================
  makeTexture('cone', 15, 15, (g) => {
    g.fillStyle(0x000000, 0.25);
    g.fillEllipse(8.5, 8.5, 13, 12);
    // Square base
    g.fillStyle(0x2a2f38);
    g.fillRoundedRect(2, 2, 11, 11, 2);
    g.fillStyle(0x39404b);
    g.fillRoundedRect(2.5, 2.5, 10, 10, 2);
    // Cone: orange, white band, orange tip
    g.fillStyle(0xE8641E);
    g.fillCircle(7.5, 7.5, 6);
    g.fillStyle(0xf2f0ea);
    g.fillCircle(7.5, 7.5, 4.2);
    g.fillStyle(0xE8641E);
    g.fillCircle(7.5, 7.5, 2.7);
    g.fillStyle(0xc94f12);
    g.fillCircle(7.5, 7.5, 1.2);
    // Sheen
    g.fillStyle(0xffffff, 0.35);
    g.fillCircle(5.8, 5.6, 1);
  });

  // =========================================================================
  // BARREL (20x20) — steel drum, top-down
  // =========================================================================
  makeTexture('barrel', 20, 20, (g) => {
    g.fillStyle(0x000000, 0.25);
    g.fillEllipse(11, 11, 18, 16);
    // Rim
    g.fillStyle(0x3a3f46);
    g.fillCircle(10, 10, 9);
    // Body
    g.fillStyle(0x9aa3b2);
    g.fillCircle(10, 10, 8);
    // Top sheen (light from top-left)
    g.fillStyle(0xd6dde8);
    g.fillCircle(10, 10, 6.5);
    g.fillStyle(0xffffff, 0.3);
    g.fillCircle(7.5, 7.5, 3.5);
    // Center cap + bolt
    g.fillStyle(0x6a7280);
    g.fillCircle(10, 10, 2.2);
    g.fillStyle(0x454d59);
    g.fillCircle(10, 10, 1.2);
    // Rust flecks
    const rng = makeRng(606);
    for (let i = 0; i < 8; i++) {
      g.fillStyle(0x8a5a2a, 0.3 + rng() * 0.3);
      g.fillCircle(10 + (rng() - 0.5) * 12, 10 + (rng() - 0.5) * 12, 0.6 + rng());
    }
  });

  // =========================================================================
  // CONTAINER (60x35) — shipping container. NOTE: vehicles.js generates the
  // same key later and wins (see index.js order). Kept here as fallback.
  // =========================================================================
  makeTexture('container', 60, 35, (g) => {
    g.fillStyle(0x000000, 0.22);
    g.fillEllipse(31, 19, 56, 31);
    g.fillStyle(0xC8452E);
    g.fillRoundedRect(3, 2, 54, 31, 2);
    ribs(g, 3, 2, 54, 31, 7, 0x000000, 0.2);
    g.fillStyle(0x000000, 0.12);
    g.fillRect(5, 17, 50, 1.5);
    g.fillStyle(0x8E2620);
    g.fillRect(3, 2, 3, 31);
    g.fillRect(54, 2, 3, 31);
    g.lineStyle(1.2, 0x0b0e13, 0.8);
    g.strokeRoundedRect(3.6, 2.6, 52.8, 29.8, 1.8);
  });

  // =========================================================================
  // OIL_SLICK (50x40) — wet iridescent puddle
  // =========================================================================
  makeTexture('oil_slick', 50, 40, (g) => {
    oilStain(g, 25, 20, 44, 34);
    oilStain(g, 30, 24, 30, 22);
  });

  // =========================================================================
  // DEBRIS (40x30) — rubble chunks
  // =========================================================================
  makeTexture('debris', 40, 30, (g) => {
    const rng = makeRng(707);
    g.fillStyle(0x000000, 0.25);
    g.fillEllipse(21, 17, 36, 24);
    const tones = [0x6a7280, 0x4a4f58, 0x8b93a1, 0x565c66];
    for (let i = 0; i < 6; i++) {
      const cx = 8 + rng() * 24;
      const cy = 8 + rng() * 14;
      const r = 3 + rng() * 4;
      const a0 = rng() * Math.PI * 2;
      const pts = [];
      for (let k = 0; k < 5; k++) {
        const a = a0 + (k / 5) * Math.PI * 2;
        const rr = r * (0.6 + rng() * 0.5);
        pts.push({ x: cx + Math.cos(a) * rr, y: cy + Math.sin(a) * rr });
      }
      g.fillStyle(tones[i % tones.length]);
      g.fillPoints(pts, true);
      g.fillStyle(0xffffff, 0.15);
      g.fillCircle(cx - r * 0.3, cy - r * 0.3, r * 0.25);
    }
    speckle(g, 4, 4, 32, 22, 10, rng, [0x14181f], 0.3, 0.5);
  });

  // =========================================================================
  // BUILDING_1 (60x80) — brick storefront facade
  // =========================================================================
  makeTexture('building_1', 60, 80, (g) => {
    const rng = makeRng(808);
    // Facade base (gradient faked with stacked bands)
    g.fillStyle(0x4a4440);
    g.fillRect(0, 0, 60, 80);
    g.fillStyle(0x564f49);
    g.fillRect(0, 0, 60, 26);
    g.fillStyle(0x3f3a36);
    g.fillRect(0, 54, 60, 26);
    // Roofline / parapet
    g.fillStyle(0x2a2f38);
    g.fillRect(0, 0, 60, 5);
    g.fillStyle(0x6a7280);
    g.fillRect(0, 5, 60, 1.5);
    // Window grid 2x3 (upper floors)
    for (let r = 0; r < 3; r++) {
      for (let c = 0; c < 2; c++) {
        const wx = 8 + c * 26;
        const wy = 12 + r * 14;
        const lit = rng() > 0.45;
        g.fillStyle(0x1c2734);
        g.fillRect(wx, wy, 18, 10);
        g.fillStyle(lit ? 0xffd9a0 : 0x27354a, lit ? 0.9 : 0.9);
        g.fillRect(wx + 1, wy + 1, 16, 8);
        g.fillStyle(0xffffff, lit ? 0.25 : 0.08);
        g.fillRect(wx + 1, wy + 1, 16, 2);
        g.lineStyle(1, 0x0b0e13, 0.8);
        g.strokeRect(wx, wy, 18, 10);
      }
    }
    // Storefront: awning stripes + door
    g.fillStyle(0x8E2620);
    g.fillRect(0, 56, 60, 6);
    g.fillStyle(0xe8e6e0);
    for (let x = 0; x < 60; x += 12) g.fillRect(x, 56, 6, 6);
    g.fillStyle(0x1c2734);
    g.fillRect(6, 64, 22, 16);
    g.fillStyle(0x27354a);
    g.fillRect(7, 65, 20, 14);
    g.fillStyle(0x0b0e13);
    g.fillRect(28, 64, 2, 16);
    g.fillStyle(0x14181f);
    g.fillRect(34, 64, 20, 16);
    g.fillStyle(0xffd9a0, 0.5);
    g.fillRect(36, 66, 16, 4);
    // Sidewalk edge
    g.fillStyle(0x39404b);
    g.fillRect(0, 78, 60, 2);
  });

  // =========================================================================
  // BUILDING_2 (80x100) — concrete office block with AC units
  // =========================================================================
  makeTexture('building_2', 80, 100, (g) => {
    const rng = makeRng(909);
    g.fillStyle(0x3d434e);
    g.fillRect(0, 0, 80, 100);
    g.fillStyle(0x4a515e);
    g.fillRect(0, 0, 80, 30);
    g.fillStyle(0x333944);
    g.fillRect(0, 70, 80, 30);
    // Roofline + parapet + AC units
    g.fillStyle(0x2a2f38);
    g.fillRect(0, 0, 80, 6);
    g.fillStyle(0x6a7280);
    g.fillRect(0, 6, 80, 1.5);
    g.fillStyle(0x8b93a1);
    g.fillRect(10, 1, 12, 5);
    g.fillRect(58, 1, 14, 5);
    g.fillStyle(0x454d59);
    g.fillRect(12, 2, 8, 3);
    g.fillRect(60, 2, 10, 3);
    // Vertical panel seams
    g.fillStyle(0x000000, 0.12);
    for (let x = 16; x < 80; x += 16) g.fillRect(x, 8, 1, 92);
    // Window grid 3x5
    for (let r = 0; r < 5; r++) {
      for (let c = 0; c < 3; c++) {
        const wx = 8 + c * 24;
        const wy = 14 + r * 16;
        const lit = rng() > 0.5;
        g.fillStyle(0x1c2734);
        g.fillRect(wx, wy, 18, 11);
        g.fillStyle(lit ? 0xcfe6ff : 0x27354a, 0.9);
        g.fillRect(wx + 1, wy + 1, 16, 9);
        g.fillStyle(0xffffff, lit ? 0.2 : 0.07);
        g.fillRect(wx + 1, wy + 1, 16, 2);
        g.lineStyle(1, 0x0b0e13, 0.8);
        g.strokeRect(wx, wy, 18, 11);
      }
    }
    // Ground floor: entrance + sign band
    g.fillStyle(0x2a2f38);
    g.fillRect(0, 88, 80, 12);
    g.fillStyle(0x8b93a1);
    g.fillRect(30, 90, 20, 8);
    g.fillStyle(0x27354a);
    g.fillRect(32, 92, 16, 6);
    g.fillStyle(0xe8e6e0);
    g.fillRect(4, 89, 20, 3);
  });

  // =========================================================================
  // BUILDING_3 (50x120) — tall narrow brick tower
  // =========================================================================
  makeTexture('building_3', 50, 120, (g) => {
    const rng = makeRng(1010);
    g.fillStyle(0x46403a);
    g.fillRect(0, 0, 50, 120);
    g.fillStyle(0x524b44);
    g.fillRect(0, 0, 50, 40);
    g.fillStyle(0x3a352f);
    g.fillRect(0, 88, 50, 32);
    // Cornice bands
    g.fillStyle(0x2a2f38);
    g.fillRect(0, 0, 50, 6);
    g.fillStyle(0x6a7280);
    g.fillRect(0, 6, 50, 1.5);
    g.fillStyle(0x2a2f38);
    g.fillRect(0, 44, 50, 2);
    g.fillRect(0, 86, 50, 2);
    // Window grid 2x7
    for (let r = 0; r < 7; r++) {
      for (let c = 0; c < 2; c++) {
        const wx = 7 + c * 22;
        const wy = 12 + r * 15;
        const lit = rng() > 0.5;
        g.fillStyle(0x1c2734);
        g.fillRect(wx, wy, 16, 10);
        g.fillStyle(lit ? 0xffd9a0 : 0x27354a, 0.9);
        g.fillRect(wx + 1, wy + 1, 14, 8);
        g.fillStyle(0xffffff, lit ? 0.22 : 0.07);
        g.fillRect(wx + 1, wy + 1, 14, 2);
        g.lineStyle(1, 0x0b0e13, 0.8);
        g.strokeRect(wx, wy, 16, 10);
      }
    }
    // Rooftop water tank
    g.fillStyle(0x5a4632);
    g.fillRect(14, 1, 14, 6);
    g.fillStyle(0x6a5238);
    g.fillRect(15, 1, 12, 2);
  });

  // =========================================================================
  // TREE (30x30) — top-down layered organic canopy
  // =========================================================================
  makeTexture('tree', 30, 30, (g) => {
    const rng = makeRng(1111);
    // Shadow (offset down-right)
    g.fillStyle(0x000000, 0.28);
    g.fillEllipse(17, 18, 24, 20);
    // Canopy: dark base, mid layer, light highlights (top-left lit)
    g.fillStyle(0x1d3a24);
    g.fillCircle(14, 15, 12);
    g.fillCircle(19, 11, 9);
    g.fillCircle(10, 11, 8);
    g.fillStyle(0x2a5233);
    g.fillCircle(12, 13, 9);
    g.fillCircle(17, 9, 7);
    g.fillCircle(9, 9, 6);
    g.fillCircle(15, 16, 7);
    g.fillStyle(0x3f7a4a);
    for (let i = 0; i < 6; i++) {
      g.fillCircle(8 + rng() * 10, 6 + rng() * 8, 1.5 + rng() * 2);
    }
    // Dark hollows
    g.fillStyle(0x122718, 0.7);
    for (let i = 0; i < 4; i++) {
      g.fillCircle(10 + rng() * 12, 10 + rng() * 10, 1 + rng() * 1.5);
    }
  });
}
