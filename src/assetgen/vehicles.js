// src/assetgen/vehicles.js — split from the original monolithic AssetGenerator.
import { textureFactory } from './helpers.js';
import {
  shade, dropShadow, bodyPanel, glass, tire, wheelSide, chrome,
  ribs, glow, headlight, taillight,
} from './style.js';

/**
 * Vehicle textures (player, traffic, bosses).
 *
 * All top-down vehicles face UP (front toward y=0) and are drawn with the
 * shared "realistic stylized" helpers in style.js (consistent top-left
 * lighting, dimensional body panels, glass, chrome, tires).
 *
 * Trailer textures are drawn with their LONG AXIS HORIZONTAL: the
 * front/hitch on the RIGHT edge, the rear (axles, doors, taillights) on the
 * LEFT edge. GameScene rotates them -90° so the hitch ends up on top,
 * coupled behind the truck.
 */
export function generateVehicles(scene) {
  const makeTexture = textureFactory(scene);

  // =========================================================================
  // Shared builders
  // =========================================================================

  /**
   * Top-down semi TRACTOR: long hood up front (grille, headlights, chrome
   * bumper), cab behind it (windshield, roof rack, AC, mirrors, dual chrome
   * exhaust stacks, fuel tanks, taillights, rear bumper).
   */
  function semiCab(w, h, base, opts = {}) {
    return (g) => {
      const cx = w / 2;
      const bodyW = Math.round(opts.bodyW ?? w * 0.46);
      const bx = Math.round(cx - bodyW / 2);
      const hoodTop = 2;
      const hoodH = Math.round(opts.hoodH ?? h * 0.36);
      const cabTop = hoodTop + hoodH;
      const rearGap = Math.max(2, Math.round(h * 0.05));
      const cabH = h - cabTop - rearGap;
      const tireW = Math.max(14, Math.round(w * 0.15));
      const tireH = Math.max(7, Math.round(h * 0.14));

      // Soft drop shadow
      dropShadow(g, bx - 3, hoodTop + 3, bodyW + 6, hoodH + cabH, 8);

      // Tires — front steering axle under the hood, drive axle under the cab
      const frontY = hoodTop + Math.round(hoodH * 0.08);
      const driveY = cabTop + Math.round(cabH * 0.42);
      const leftX = bx - Math.round(tireW * 0.5);
      const rightX = bx + bodyW - Math.round(tireW * 0.5);
      tire(g, leftX, frontY, tireW, tireH);
      tire(g, rightX, frontY, tireW, tireH);
      tire(g, leftX, driveY, tireW, tireH);
      tire(g, rightX, driveY, tireW, tireH);

      // Hood
      bodyPanel(g, bx + Math.round(bodyW * 0.04), hoodTop,
        bodyW - Math.round(bodyW * 0.08), hoodH, 5, shade(base, -0.06));
      // Grille surround + slats
      chrome(g, bx + Math.round(bodyW * 0.12), hoodTop + 1,
        bodyW - Math.round(bodyW * 0.24), Math.max(2, Math.round(hoodH * 0.12)));
      g.fillStyle(0x000000, 0.4);
      const slatX0 = bx + Math.round(bodyW * 0.18);
      const slatSpan = bodyW - Math.round(bodyW * 0.36);
      for (let i = 0; i < 5; i++) {
        g.fillRect(slatX0 + (i * slatSpan) / 4, hoodTop + 2, 1.5,
          Math.max(2, Math.round(hoodH * 0.12) - 1));
      }
      // Headlights
      headlight(g, bx + Math.round(bodyW * 0.16), hoodTop + Math.round(hoodH * 0.32),
        Math.max(2, Math.round(w * 0.018)));
      headlight(g, bx + bodyW - Math.round(bodyW * 0.16), hoodTop + Math.round(hoodH * 0.32),
        Math.max(2, Math.round(w * 0.018)));
      // Hood center seam + side scoops
      g.fillStyle(0x000000, 0.2);
      g.fillRect(cx - 1, hoodTop + Math.round(hoodH * 0.15), 2, Math.round(hoodH * 0.7));
      g.fillStyle(0x000000, 0.12);
      g.fillRect(bx + Math.round(bodyW * 0.06), hoodTop + 3, 1.5, hoodH - 5);
      g.fillRect(bx + bodyW - Math.round(bodyW * 0.06) - 1.5, hoodTop + 3, 1.5, hoodH - 5);

      // Air deflector between hood and cab
      g.fillStyle(shade(base, -0.45), 0.9);
      g.fillTriangle(bx + 2, cabTop, bx + bodyW - 2, cabTop, cx, cabTop - 5);

      // Cab
      bodyPanel(g, bx, cabTop, bodyW, cabH, 6, base);
      // Windshield
      glass(g, bx + Math.round(bodyW * 0.07), cabTop + Math.round(cabH * 0.05),
        bodyW - Math.round(bodyW * 0.14), Math.round(cabH * 0.17), 2);
      // Cab roof
      g.fillStyle(shade(base, -0.3));
      g.fillRoundedRect(bx + Math.round(bodyW * 0.07), cabTop + Math.round(cabH * 0.26),
        bodyW - Math.round(bodyW * 0.14), cabH - Math.round(cabH * 0.26) - Math.round(cabH * 0.06), 3);
      // Roof rack rails
      g.fillStyle(0x000000, 0.2);
      g.fillRect(bx + Math.round(bodyW * 0.12), cabTop + Math.round(cabH * 0.32),
        bodyW - Math.round(bodyW * 0.24), 1.5);
      g.fillRect(bx + Math.round(bodyW * 0.12), cabTop + Math.round(cabH * 0.4),
        bodyW - Math.round(bodyW * 0.24), 1.5);
      // Roof AC unit
      g.fillStyle(0x2a2f38);
      g.fillRoundedRect(cx - Math.round(bodyW * 0.16), cabTop + Math.round(cabH * 0.46),
        Math.round(bodyW * 0.32), Math.round(cabH * 0.32), 2);
      g.fillStyle(0x454d59);
      g.fillRect(cx - Math.round(bodyW * 0.1), cabTop + Math.round(cabH * 0.52),
        Math.round(bodyW * 0.2), 1.5);
      g.fillRect(cx - Math.round(bodyW * 0.1), cabTop + Math.round(cabH * 0.6),
        Math.round(bodyW * 0.2), 1.5);
      // Roof marker lights
      g.fillStyle(0xFFB347);
      g.fillCircle(bx + Math.round(bodyW * 0.14), cabTop + Math.round(cabH * 0.24), 1.2);
      g.fillCircle(cx, cabTop + Math.round(cabH * 0.24), 1.2);
      g.fillCircle(bx + bodyW - Math.round(bodyW * 0.14), cabTop + Math.round(cabH * 0.24), 1.2);
      // Mirrors
      g.lineStyle(1.5, 0x14181f, 0.9);
      g.lineBetween(bx, cabTop + Math.round(cabH * 0.08), bx - 4, cabTop + Math.round(cabH * 0.05));
      g.lineBetween(bx + bodyW, cabTop + Math.round(cabH * 0.08), bx + bodyW + 4, cabTop + Math.round(cabH * 0.05));
      g.fillStyle(0x14181f);
      g.fillRect(bx - 6, cabTop + Math.round(cabH * 0.04), 3, 5);
      g.fillRect(bx + bodyW + 3, cabTop + Math.round(cabH * 0.04), 3, 5);
      // Dual chrome exhaust stacks (vertical, both sides of the cab)
      chrome(g, bx - 2, cabTop + Math.round(cabH * 0.3),
        Math.max(3, Math.round(bodyW * 0.05)), Math.round(cabH * 0.45), true);
      chrome(g, bx + bodyW - 1, cabTop + Math.round(cabH * 0.3),
        Math.max(3, Math.round(bodyW * 0.05)), Math.round(cabH * 0.45), true);
      // Fuel tanks (chrome, behind the drive axle)
      chrome(g, bx + Math.round(bodyW * 0.16), cabTop + cabH - Math.round(cabH * 0.14),
        Math.round(bodyW * 0.2), Math.max(4, Math.round(cabH * 0.1)));
      chrome(g, bx + bodyW - Math.round(bodyW * 0.36), cabTop + cabH - Math.round(cabH * 0.14),
        Math.round(bodyW * 0.2), Math.max(4, Math.round(cabH * 0.1)));
      // Taillights
      taillight(g, bx + Math.round(bodyW * 0.18), cabTop + cabH - 2,
        Math.max(1.8, Math.round(w * 0.014)));
      taillight(g, bx + bodyW - Math.round(bodyW * 0.18), cabTop + cabH - 2,
        Math.max(1.8, Math.round(w * 0.014)));
      // Rear bumper (chrome)
      chrome(g, bx + Math.round(bodyW * 0.08), cabTop + cabH + 1,
        bodyW - Math.round(bodyW * 0.16), Math.max(2, Math.round(h * 0.04)));
    };
  }

  /**
   * Top-down box TRAILER, long axis horizontal. Front/hitch on the RIGHT,
   * rear (tandem axles, doors, taillights, mudflaps) on the LEFT.
   */
  function boxTrailer(w, h, base, opts = {}) {
    return (g) => {
      const cx = w / 2;
      const bodyX = 2;
      const bodyY = 5;
      const bodyW = w - 4;
      const bodyH = h - 10;

      // Soft shadow
      g.fillStyle(0x000000, 0.22);
      g.fillEllipse(cx, h / 2 + 2, bodyW - 2, bodyH + 6);

      // Tires — tandem axles toward the rear (left), both long sides
      const tw = Math.max(12, Math.round(w * 0.13));
      const th = Math.max(6, Math.round(h * 0.16));
      const ax1 = 14;
      const ax2 = Math.round(14 + tw * 0.9);
      tire(g, ax1 - Math.round(tw / 2), 0, tw, th);
      tire(g, ax2 - Math.round(tw / 2), 0, tw, th);
      tire(g, ax1 - Math.round(tw / 2), h - th, tw, th);
      tire(g, ax2 - Math.round(tw / 2), h - th, tw, th);

      // Body
      bodyPanel(g, bodyX, bodyY, bodyW, bodyH, 4, base);
      // Corrugation ribs (perpendicular to the long axis)
      ribs(g, bodyX, bodyY, bodyW, bodyH, Math.max(8, Math.round(bodyW / 12)), 0x000000, 0.14);
      // Roof seam (center line along the length)
      g.fillStyle(0x000000, 0.12);
      g.fillRect(bodyX + 2, h / 2, bodyW - 4, 1.5);

      // Landing gear (front, right)
      chrome(g, w - 14, h / 2 - 7, 4, 5, true);
      chrome(g, w - 14, h / 2 + 2, 4, 5, true);
      // Fifth-wheel hitch plate
      g.fillStyle(0x2a2f38);
      g.fillRoundedRect(w - 12, h / 2 - 5, 10, 10, 2);
      g.fillStyle(0x8b93a1);
      g.fillCircle(w - 7, h / 2, 2.5);

      // Rear (left): door bars, reflective tape, taillights
      g.fillStyle(0x000000, 0.3);
      for (let i = 0; i < 4; i++) {
        g.fillRect(bodyX + 1, bodyY + 3 + i * (bodyH / 4), 2, bodyH / 4 - 2);
      }
      g.fillStyle(0xFF8C1A, 0.85);
      g.fillRect(bodyX, h / 2 - 4, 3, 8);
      taillight(g, 3, h / 2 - bodyH / 3, 2);
      taillight(g, 3, h / 2 + bodyH / 3, 2);

      // Mudflaps behind the rear axle
      g.fillStyle(0x14181f);
      g.fillRect(ax1 - Math.round(tw / 2) - 1, 0, tw + 2, 3);
      g.fillRect(ax1 - Math.round(tw / 2) - 1, h - 3, tw + 2, 3);
    };
  }

  /** Top-down passenger car (sedan silhouette). */
  function car(w, h, base) {
    return (g) => {
      const cx = w / 2;
      // Shadow
      dropShadow(g, w * 0.16, 2, w * 0.68, h - 4, 8);
      // Tires — left/right sides, front & rear axles
      const tw = Math.max(8, w * 0.16);
      const th = Math.max(5, h * 0.18);
      const lx = w * 0.05;
      const rx = w - w * 0.05 - tw;
      const fy = h * 0.1;
      const ry = h - h * 0.1 - th;
      tire(g, lx, fy, tw, th);
      tire(g, rx, fy, tw, th);
      tire(g, lx, ry, tw, th);
      tire(g, rx, ry, tw, th);
      // Body
      bodyPanel(g, w * 0.13, 1, w * 0.74, h - 2, Math.min(10, h * 0.28), base);
      // Hood seam
      g.fillStyle(0x000000, 0.18);
      g.fillRect(cx - 1, 2, 2, h * 0.14);
      // Windshield
      glass(g, w * 0.24, h * 0.18, w * 0.52, h * 0.16, 3);
      // Roof
      g.fillStyle(shade(base, -0.28));
      g.fillRoundedRect(w * 0.22, h * 0.36, w * 0.56, h * 0.26, 3);
      g.fillStyle(0xffffff, 0.1);
      g.fillRect(w * 0.24, h * 0.38, w * 0.52, 1.5);
      // Rear window
      glass(g, w * 0.26, h * 0.64, w * 0.48, h * 0.12, 2);
      // Headlights / taillights
      headlight(g, w * 0.3, 2, Math.max(1.5, w * 0.028));
      headlight(g, w * 0.7, 2, Math.max(1.5, w * 0.028));
      taillight(g, w * 0.28, h - 2, Math.max(1.3, w * 0.024));
      taillight(g, w * 0.72, h - 2, Math.max(1.3, w * 0.024));
    };
  }

  // =========================================================================
  // 1. TRUCK (120x60) — player semi cab, top-down
  // =========================================================================
  makeTexture('truck', 120, 60, semiCab(120, 60, 0xD63A30));

  // =========================================================================
  // 2. TRAILER (100x50) — player box trailer (rotated -90° in GameScene)
  // =========================================================================
  makeTexture('trailer', 100, 50, boxTrailer(100, 50, 0xE9E4D6));

  // =========================================================================
  // 3-7. CARS — sedans in five colors
  // =========================================================================
  makeTexture('car_red', 60, 35, car(60, 35, 0xD8402A));
  makeTexture('car_blue', 60, 35, car(60, 35, 0x2A6FD8));
  makeTexture('car_green', 60, 35, car(60, 35, 0x3A9D4A));
  makeTexture('car_yellow', 60, 35, car(60, 35, 0xE8B81E));
  makeTexture('car_white', 60, 35, car(60, 35, 0xE8E6E0));

  // =========================================================================
  // 8. POLICE (60x35) — white sedan, light bar, door stripes
  // =========================================================================
  makeTexture('police', 60, 35, (g) => {
    car(60, 35, 0xE8E6E0)(g);
    // Door stripes
    g.fillStyle(0x1a3a8a, 0.9);
    g.fillRect(11, 17, 4, 9);
    g.fillRect(45, 17, 4, 9);
    // Light bar on the roof
    g.fillStyle(0x22262e);
    g.fillRect(20, 13, 20, 3);
    g.fillStyle(0xE03030);
    g.fillRect(22, 13.5, 7, 2);
    g.fillStyle(0x3070E0);
    g.fillRect(31, 13.5, 7, 2);
    glow(g, 25, 14.5, 5, 0xE03030, 0.3);
    glow(g, 35, 14.5, 5, 0x3070E0, 0.3);
  });

  // =========================================================================
  // 9. BOSS TRUCK (140x70) — menacing dark-red rig with roof beacon
  // =========================================================================
  makeTexture('boss_truck', 140, 70, (g) => {
    semiCab(140, 70, 0x8E1F1A, { bodyW: 64, hoodH: 26 })(g);
    // Roof beacon
    glow(g, 70, 45, 9, 0xFF2020, 0.55);
    g.fillStyle(0xE02020);
    g.fillCircle(70, 45, 3);
    g.fillStyle(0xFF8080);
    g.fillCircle(68.5, 43.5, 1.2);
    // Grille guard bars
    g.lineStyle(2, 0x8b93a1, 0.8);
    for (let x = 52; x <= 88; x += 9) {
      g.lineBetween(x, 2, x, 9);
    }
  });

  // =========================================================================
  // 10. BIG RIG (110x55) — checkpoint upgrade #1, blue
  // =========================================================================
  makeTexture('big_rig', 110, 55, semiCab(110, 55, 0x2A6FD8, { bodyW: 50 }));

  // =========================================================================
  // 11. TRAILER_LARGE (115x55) — blue-gray box trailer
  // =========================================================================
  makeTexture('trailer_large', 115, 55, boxTrailer(115, 55, 0x9AA3B2));

  // =========================================================================
  // 12. ROAD TRAIN (130x65) — checkpoint upgrade #2, green long-hood
  // =========================================================================
  makeTexture('road_train', 130, 65, semiCab(130, 65, 0x2E9455, { bodyW: 58, hoodH: 24 }));

  // =========================================================================
  // 13. TRAILER_ROADTRAIN (135x65) — orange box trailer
  // =========================================================================
  makeTexture('trailer_roadtrain', 135, 65, boxTrailer(135, 65, 0xE8842A));

  // =========================================================================
  // 14. JUGGERNAUT (150x75) — checkpoint upgrade #3, armored black/red
  // =========================================================================
  makeTexture('juggernaut', 150, 75, (g) => {
    semiCab(150, 75, 0x3A3F4A, { bodyW: 68, hoodH: 28 })(g);
    // Red armor chevrons on the roof
    g.fillStyle(0xD8402A, 0.85);
    g.fillRect(60, 46, 30, 3);
    g.fillRect(60, 52, 30, 3);
    // Twin roof beacons
    glow(g, 62, 40, 7, 0xFF2020, 0.5);
    g.fillStyle(0xE02020);
    g.fillCircle(62, 40, 2.5);
    glow(g, 88, 40, 7, 0xFF2020, 0.5);
    g.fillStyle(0xE02020);
    g.fillCircle(88, 40, 2.5);
  });

  // =========================================================================
  // 15. TRAILER_MASSIVE (155x80) — dark box trailer with red stripe
  // =========================================================================
  makeTexture('trailer_massive', 155, 80, (g) => {
    boxTrailer(155, 80, 0x6B7280)(g);
    g.fillStyle(0xD8402A, 0.7);
    g.fillRect(6, 38, 143, 3);
  });

  // =========================================================================
  // 16. TANKER (110x55) — cab + cylindrical tank
  // =========================================================================
  makeTexture('tanker', 110, 55, (g, w, h) => {
    const cx = w / 2;
    dropShadow(g, 25, 4, 60, 48, 8);
    // Tires
    tire(g, 22, 4, 16, 8);
    tire(g, 72, 4, 16, 8);
    tire(g, 22, 30, 16, 8);
    tire(g, 72, 30, 16, 8);
    // Cab (front)
    bodyPanel(g, 33, 2, 44, 18, 5, 0x2A6FD8);
    glass(g, 37, 4, 36, 6, 2);
    chrome(g, 35, 1, 40, 2);
    headlight(g, 39, 8, 2);
    headlight(g, 71, 8, 2);
    // Cylindrical tank (top-down = large-radius rounded rect)
    g.fillStyle(0x2a2f38);
    g.fillRoundedRect(29, 22, 52, 30, 15);
    g.fillStyle(0xC9D1DC);
    g.fillRoundedRect(30, 23, 50, 28, 14);
    // Hoop bands
    g.fillStyle(0x8b93a1);
    g.fillRect(30, 30, 50, 2);
    g.fillRect(30, 42, 50, 2);
    // Top sheen
    g.fillStyle(0xffffff, 0.35);
    g.fillRect(32, 25, 46, 2);
    // Hazard diamond
    g.fillStyle(0xE8842A);
    g.fillTriangle(55, 34, 65, 34, 60, 29);
    g.fillTriangle(55, 34, 65, 34, 60, 39);
    // Tank outline
    g.lineStyle(1.5, 0x0b0e13, 0.85);
    g.strokeRoundedRect(29.75, 22.75, 50.5, 28.5, 14);
  });

  // =========================================================================
  // 17. MOTORCYCLE (35x18)
  // =========================================================================
  makeTexture('motorcycle', 35, 18, (g, w, h) => {
    const cx = w / 2;
    g.fillStyle(0x000000, 0.25);
    g.fillEllipse(cx, h / 2 + 1, w - 6, h - 4);
    // Tires (front/rear)
    tire(g, cx - 5, 0, 10, 5);
    tire(g, cx - 5, h - 5, 10, 5);
    // Frame + tank
    g.fillStyle(0x14181f);
    g.fillRoundedRect(cx - 6, 3, 12, 12, 3);
    g.fillStyle(0xD8402A);
    g.fillRoundedRect(cx - 5, 4, 10, 6, 2);
    // Rider + helmet
    g.fillStyle(0x2a2f38);
    g.fillCircle(cx, 9, 3.5);
    g.fillStyle(0x454d59);
    g.fillCircle(cx, 8, 2.5);
    // Handlebars
    g.lineStyle(1.5, 0x14181f);
    g.lineBetween(cx - 4, 4, cx + 4, 4);
    // Headlight
    headlight(g, cx, 1.5, 1.5);
  });

  // =========================================================================
  // 18. AMBULANCE (60x35) — white van, red stripe, cross, light bar
  // =========================================================================
  makeTexture('ambulance', 60, 35, (g) => {
    car(60, 35, 0xE8E6E0)(g);
    // Red stripe
    g.fillStyle(0xD8402A, 0.9);
    g.fillRect(13, 18, 34, 4);
    // Light bar
    g.fillStyle(0x22262e);
    g.fillRect(20, 13, 20, 3);
    g.fillStyle(0xE03030);
    g.fillRect(22, 13.5, 7, 2);
    g.fillStyle(0x3070E0);
    g.fillRect(31, 13.5, 7, 2);
    // Red cross
    g.fillStyle(0xD8402A);
    g.fillRect(27, 24, 6, 2);
    g.fillRect(29, 22, 2, 6);
  });

  // =========================================================================
  // 19. FIRETRUCK (70x40) — red, ladder, light bar
  // =========================================================================
  makeTexture('firetruck', 70, 40, (g) => {
    dropShadow(g, 10, 3, 50, 34, 7);
    // Tires
    tire(g, 8, 4, 12, 7);
    tire(g, 50, 4, 12, 7);
    tire(g, 8, 29, 12, 7);
    tire(g, 50, 29, 12, 7);
    // Cab (front)
    bodyPanel(g, 14, 1, 42, 13, 4, 0xD8302A);
    glass(g, 18, 3, 34, 5, 2);
    chrome(g, 16, 0, 38, 2);
    headlight(g, 20, 5, 1.8);
    headlight(g, 50, 5, 1.8);
    // Body
    bodyPanel(g, 12, 14, 46, 24, 4, 0xE04038);
    // Ladder (two rails + rungs)
    chrome(g, 14, 17, 42, 2);
    chrome(g, 14, 31, 42, 2);
    g.fillStyle(0x8b93a1);
    for (let x = 16; x < 54; x += 6) {
      g.fillRect(x, 17, 1.5, 16);
    }
    // Light bar
    g.fillStyle(0x22262e);
    g.fillRect(24, 14, 22, 2.5);
    g.fillStyle(0xE03030);
    g.fillRect(26, 14.5, 8, 1.5);
    g.fillStyle(0x3070E0);
    g.fillRect(36, 14.5, 8, 1.5);
  });

  // =========================================================================
  // 20. PICKUP (65x35) — silver, open bed, toolbox
  // =========================================================================
  makeTexture('pickup', 65, 35, (g) => {
    dropShadow(g, 8, 2, 48, 31, 7);
    // Tires
    tire(g, 7, 4, 11, 6);
    tire(g, 47, 4, 11, 6);
    tire(g, 7, 25, 11, 6);
    tire(g, 47, 25, 11, 6);
    // Body
    bodyPanel(g, 11, 1, 43, 33, 6, 0xB8B4A8);
    // Cab windshield
    glass(g, 16, 5, 33, 6, 2);
    // Bed (rear)
    g.fillStyle(0x6B7280);
    g.fillRoundedRect(14, 13, 37, 18, 3);
    g.fillStyle(0x454d59);
    g.fillRoundedRect(16, 15, 33, 14, 2);
    // Toolbox
    chrome(g, 20, 18, 12, 8);
    // Headlights / taillights
    headlight(g, 18, 2, 1.8);
    headlight(g, 47, 2, 1.8);
    taillight(g, 16, 33, 1.5);
    taillight(g, 49, 33, 1.5);
  });

  // =========================================================================
  // 21. SPORTS_LOW (55x28) — sleek low widebody
  // =========================================================================
  makeTexture('sports_low', 55, 28, (g) => {
    const cx = 27.5;
    dropShadow(g, 8, 2, 39, 24, 6);
    // Tires (wide)
    tire(g, 6, 3, 12, 5);
    tire(g, 37, 3, 12, 5);
    tire(g, 6, 20, 12, 5);
    tire(g, 37, 20, 12, 5);
    // Sleek body
    bodyPanel(g, 10, 1, 35, 26, 8, 0x3A3F4A);
    // Raked windshield
    glass(g, 15, 5, 25, 6, 3);
    // Roof
    g.fillStyle(shade(0x3A3F4A, -0.2));
    g.fillRoundedRect(14, 11, 27, 8, 3);
    // Rear window
    glass(g, 16, 19, 23, 4, 2);
    // Spoiler
    g.fillStyle(0x22262e);
    g.fillRect(12, 25, 31, 2);
    // Headlights / taillights
    headlight(g, 17, 2, 1.5);
    headlight(g, 38, 2, 1.5);
    taillight(g, 15, 26, 1.3);
    taillight(g, 40, 26, 1.3);
  });

  // =========================================================================
  // 22. BUS (85x40) — long yellow transit bus with side windows
  // =========================================================================
  makeTexture('bus', 85, 40, (g) => {
    dropShadow(g, 12, 3, 61, 34, 6);
    // Tires
    tire(g, 10, 5, 13, 7);
    tire(g, 62, 5, 13, 7);
    tire(g, 10, 28, 13, 7);
    tire(g, 62, 28, 13, 7);
    // Body
    bodyPanel(g, 12, 1, 61, 38, 5, 0xE8B81E);
    // Windshield (front)
    glass(g, 16, 3, 53, 7, 2);
    // Roof
    g.fillStyle(shade(0xE8B81E, -0.25));
    g.fillRoundedRect(15, 11, 55, 26, 3);
    // Side windows along both edges
    g.fillStyle(0x0d1524, 0.85);
    for (let y = 14; y < 34; y += 5) {
      g.fillRect(13, y, 3, 3);
      g.fillRect(69, y, 3, 3);
    }
    // Headlights / taillights
    headlight(g, 20, 2, 2);
    headlight(g, 65, 2, 2);
    taillight(g, 17, 38, 1.8);
    taillight(g, 68, 38, 1.8);
  });

  // =========================================================================
  // 23. HELICOPTER (50x50) — top-down with rotor cross
  // =========================================================================
  makeTexture('helicopter', 50, 50, (g) => {
    const cx = 25;
    const cy = 25;
    // Shadow
    g.fillStyle(0x000000, 0.18);
    g.fillEllipse(cx, cy + 3, 40, 30);
    // Tail boom
    g.fillStyle(0x2a2f38);
    g.fillRoundedRect(cx - 3, cy + 8, 6, 24, 3);
    // Tail rotor
    g.fillStyle(0x8b93a1);
    g.fillRect(cx + 3, cy + 26, 9, 2);
    // Fuselage
    g.fillStyle(0x2a2f38);
    g.fillRoundedRect(cx - 12, cy - 14, 24, 30, 10);
    g.fillStyle(0x454d59);
    g.fillRoundedRect(cx - 10, cy - 12, 20, 26, 8);
    // Cockpit glass (front)
    glass(g, cx - 8, cy - 12, 16, 8, 4);
    // Main rotor hub
    g.fillStyle(0x14181f);
    g.fillCircle(cx, cy, 3);
    // Rotor blades
    g.lineStyle(2.5, 0x8b93a1, 0.8);
    g.lineBetween(cx - 22, cy, cx + 22, cy);
    g.lineBetween(cx, cy - 22, cx, cy + 22);
    g.fillStyle(0x454d59);
    g.fillCircle(cx - 22, cy, 2);
    g.fillCircle(cx + 22, cy, 2);
    g.fillCircle(cx, cy - 22, 2);
    g.fillCircle(cx, cy + 22, 2);
  });

  // =========================================================================
  // 24. DRONE (20x20) — quadcopter
  // =========================================================================
  makeTexture('drone', 20, 20, (g) => {
    const cx = 10;
    const cy = 10;
    g.fillStyle(0x000000, 0.15);
    g.fillEllipse(cx, cy + 2, 16, 12);
    // Arms + rotors
    const off = 7;
    for (const [dx, dy] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) {
      g.lineStyle(1.5, 0x2a2f38);
      g.lineBetween(cx, cy, cx + dx * off, cy + dy * off);
      g.fillStyle(0x8b93a1, 0.7);
      g.fillCircle(cx + dx * off, cy + dy * off, 3);
    }
    // Body
    g.fillStyle(0x2a2f38);
    g.fillRoundedRect(cx - 4, cy - 4, 8, 8, 2);
    g.fillStyle(0x454d59);
    g.fillRoundedRect(cx - 3, cy - 3, 6, 6, 2);
    // Camera
    g.fillStyle(0x0d1524);
    g.fillCircle(cx, cy, 1.5);
  });

  // =========================================================================
  // 25. CONTAINER (60x35) — shipping container (vehicles.js wins over the
  //     environment.js duplicate — see index.js generation order)
  // =========================================================================
  makeTexture('container', 60, 35, (g) => {
    // Shadow
    dropShadow(g, 4, 3, 52, 29, 3);
    // Body
    bodyPanel(g, 3, 2, 54, 31, 2, 0xC8452E);
    // Corrugation ribs
    ribs(g, 3, 2, 54, 31, 7, 0x000000, 0.2);
    // Roof seam
    g.fillStyle(0x000000, 0.12);
    g.fillRect(5, 17, 50, 1.5);
    // Corner posts
    g.fillStyle(0x8E2620);
    g.fillRect(3, 2, 3, 31);
    g.fillRect(54, 2, 3, 31);
    // Locking rods
    g.fillStyle(0x2a2f38);
    g.fillRect(5, 16, 50, 2);
  });

  // =========================================================================
  // 26. MENU TRUCK (160x80) — SIDE-VIEW big rig for the menu (faces right,
  //     the direction it drives). Bold high-contrast shapes: it displays at
  //     only 64x32.
  // =========================================================================
  makeTexture('menu_truck', 160, 80, (g) => {
    const groundY = 72;
    // Ground shadow
    g.fillStyle(0x000000, 0.25);
    g.fillEllipse(80, groundY + 2, 150, 10);

    // ── TRAILER (rear, left): big off-white box ──
    bodyPanel(g, 4, 14, 90, 42, 4, 0xE9E4D6);
    ribs(g, 4, 14, 90, 42, 9, 0x000000, 0.16);
    g.fillStyle(0x000000, 0.12);
    g.fillRect(6, 35, 86, 1.5);
    // Red/white reflective tape strip along the bottom
    for (let x = 8; x < 90; x += 12) {
      g.fillStyle(0xD8402A, 0.85);
      g.fillRect(x, 50, 6, 5);
      g.fillStyle(0xffffff, 0.85);
      g.fillRect(x + 6, 50, 6, 5);
    }
    // Rear door (left edge)
    g.fillStyle(0x000000, 0.3);
    g.fillRect(4, 16, 3, 38);
    // Chassis rail
    g.fillStyle(0x14181f);
    g.fillRect(6, 56, 88, 4);
    // Trailer tandem wheels
    wheelSide(g, 24, 64, 9);
    wheelSide(g, 42, 64, 9);

    // ── FIFTH WHEEL / GAP ──
    g.fillStyle(0x14181f);
    g.fillRect(94, 44, 22, 12);

    // ── TRACTOR (front, right) ──
    // Cab
    bodyPanel(g, 112, 20, 40, 38, 5, 0xD63A30);
    // Cab roof
    g.fillStyle(shade(0xD63A30, -0.3));
    g.fillRoundedRect(114, 22, 36, 6, 2);
    // Windshield (front, raked) + door glass
    glass(g, 138, 26, 12, 18, 2);
    glass(g, 120, 28, 15, 13, 2);
    // Hood (in front of the cab, lower)
    g.fillStyle(shade(0xD63A30, -0.1));
    g.fillPoints([
      { x: 152, y: 44 },
      { x: 158, y: 46 },
      { x: 158, y: 58 },
      { x: 152, y: 58 },
    ], true);
    // Grille
    g.fillStyle(0x14181f);
    g.fillRect(154, 48, 4, 10);
    // Front bumper (chrome)
    chrome(g, 152, 58, 8, 5);
    // Headlight (warm)
    headlight(g, 156, 50, 2.5);
    // Exhaust stack (vertical chrome, behind the cab)
    chrome(g, 108, 22, 4, 36, true);
    // Mirror
    g.fillStyle(0x14181f);
    g.fillRect(110, 26, 2, 6);
    // Fuel tank (chrome)
    chrome(g, 118, 58, 14, 5);
    // Drive wheel (under the cab)
    wheelSide(g, 122, 64, 10);
    // Steering wheel (under the hood, front)
    wheelSide(g, 150, 64, 9);
  });
}
