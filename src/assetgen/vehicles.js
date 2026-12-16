// src/assetgen/vehicles.js — split from the original monolithic AssetGenerator.
import { textureFactory } from './helpers.js';
import {
  shade, dropShadow, bodyPanel, glass, tire, wheelSide, chrome,
  ribs, glow, headlight, taillight,
} from './style.js';

/**
 * Vehicle textures (player, traffic, bosses).
 *
 * All top-down vehicles are drawn facing RIGHT in texture space: the
 * vehicle's LENGTH runs along the x-axis (front at x = w, rear at x = 0)
 * and its WIDTH runs along the y-axis. GameScene rotates every in-game
 * vehicle -90°, which puts the front on top — so on screen the vehicles
 * face UP (north), the direction they drive, with their length vertical.
 *
 * Trailer textures use the same convention: long axis horizontal, the
 * front/hitch on the RIGHT edge, the rear (axles, doors, taillights) on
 * the LEFT edge. After the -90° rotation the hitch ends up on top,
 * coupled behind the truck.
 *
 * `menu_truck` is the exception: a true SIDE view, used only in the menu.
 */
export function generateVehicles(scene) {
  const makeTexture = textureFactory(scene);

  // =========================================================================
  // Shared builders
  // =========================================================================

  /**
   * Top-down shading preset for bodyPanel: a mostly-flat roof lit from the
   * left. Thin bright edge on the lit side, a gentle dark edge on the
   * shadow side, and a near-uniform base in between — so top-down vehicles
   * never read as a bright half / dark half split.
   */
  const TOP_DOWN_PANEL = {
    topBand: 0.15,
    botBand: 0.18,
    topLight: 0.25,
    botDark: -0.32,
    topAlpha: 0.45,
    botAlpha: 0.4,
    baseDark: -0.03,
  };

  /**
   * Top-down semi TRACTOR, facing RIGHT: long hood at the front (x = w)
   * with grille, headlights and chrome bumper; cab behind it
   * (windshield, roof rack, AC, mirrors, dual chrome exhaust stacks,
   * fuel tanks, taillights, rear bumper).
   */
  function semiCab(w, h, base, opts = {}) {
    return (g) => {
      const cy = h / 2;
      const bodyH = Math.round(opts.bodyH ?? h * 0.46);
      const by = Math.round(cy - bodyH / 2);
      const hoodW = Math.round(opts.hoodW ?? w * 0.36);
      const hoodX = w - 2 - hoodW;                  // hood spans [hoodX, w-2]
      const cabX = Math.max(2, Math.round(w * 0.05)); // cab spans [cabX, hoodX]
      const cabW = hoodX - cabX;
      const tireAx = Math.max(10, Math.round(w * 0.11));  // along the vehicle axis
      const tireAc = Math.max(5, Math.round(h * 0.09));   // lateral (peeks under body)

      // Soft drop shadow
      dropShadow(g, cabX - 3, by - 3, (w - 2 - cabX) + 6, bodyH + 6, 8);

      // Tires — front steering axle under the hood, drive axle under the cab.
      // Long axis runs along the vehicle; they peek ~3px past the body sides.
      const frontX = hoodX + Math.round(hoodW * 0.08);
      const driveX = cabX + Math.round(cabW * 0.42);
      const topY = by - Math.round(tireAc * 0.55);
      const botY = by + bodyH - tireAc + Math.round(tireAc * 0.55);
      tire(g, frontX, topY, tireAx, tireAc);
      tire(g, frontX, botY, tireAx, tireAc);
      tire(g, driveX, topY, tireAx, tireAc);
      tire(g, driveX, botY, tireAx, tireAc);

      // Hood
      bodyPanel(g, hoodX, by, hoodW, bodyH, 5, shade(base, -0.06), TOP_DOWN_PANEL);
      // Hood center seam + side scoops
      g.fillStyle(0x000000, 0.2);
      g.fillRect(hoodX + Math.round(hoodW * 0.1), cy - 1,
        hoodW - Math.round(hoodW * 0.15), 2);
      g.fillStyle(0x000000, 0.12);
      g.fillRect(hoodX + 3, by + Math.round(bodyH * 0.06), hoodW - 5, 1.5);
      g.fillRect(hoodX + 3, by + bodyH - Math.round(bodyH * 0.06) - 1.5,
        hoodW - 5, 1.5);

      // Front grille: thin chrome strip along the front edge (top-down)
      chrome(g, w - 2.5, by + Math.round(bodyH * 0.1), 2.5, bodyH - Math.round(bodyH * 0.2));
      g.fillStyle(0x000000, 0.4);
      const slatY0 = by + Math.round(bodyH * 0.16);
      const slatSpan = bodyH - Math.round(bodyH * 0.32);
      for (let i = 0; i < 5; i++) {
        g.fillRect(w - 4.5, slatY0 + (i * slatSpan) / 4, 1.5, 1);
      }

      // Headlights (inside the front grille strip)
      headlight(g, w - 4, by + Math.round(bodyH * 0.18),
        Math.max(1.8, Math.round(w * 0.014)));
      headlight(g, w - 4, by + bodyH - Math.round(bodyH * 0.18),
        Math.max(1.8, Math.round(w * 0.014)));

      // Air deflector between the cab and the hood
      g.fillStyle(shade(base, -0.45), 0.9);
      g.fillTriangle(hoodX, by + 2, hoodX, by + bodyH - 2, hoodX - 5, cy);

      // Cab
      bodyPanel(g, cabX, by, cabW, bodyH, 6, base, TOP_DOWN_PANEL);
      // Windshield (vertical band at the front of the cab)
      const wsW = Math.round(cabW * 0.17);
      const wsX = hoodX - wsW - Math.round(cabW * 0.05);
      glass(g, wsX, by + Math.round(bodyH * 0.07),
        wsW, bodyH - Math.round(bodyH * 0.14), 2);
      // Cab roof
      g.fillStyle(shade(base, -0.3));
      g.fillRoundedRect(cabX + Math.round(cabW * 0.06),
        by + Math.round(bodyH * 0.07),
        (wsX - Math.round(cabW * 0.05)) - (cabX + Math.round(cabW * 0.06)),
        bodyH - Math.round(bodyH * 0.14), 3);
      // Roof rack rails
      g.fillStyle(0x000000, 0.2);
      const railX0 = cabX + Math.round(cabW * 0.12);
      const railX1 = wsX - Math.round(cabW * 0.12);
      g.fillRect(railX0, cy - Math.round(bodyH * 0.15), railX1 - railX0, 1.5);
      g.fillRect(railX0, cy + Math.round(bodyH * 0.15), railX1 - railX0, 1.5);
      // Roof AC unit
      g.fillStyle(0x2a2f38);
      g.fillRoundedRect(cabX + Math.round(cabW * 0.46), cy - Math.round(bodyH * 0.16),
        Math.round(cabW * 0.32), Math.round(bodyH * 0.32), 2);
      g.fillStyle(0x454d59);
      g.fillRect(cabX + Math.round(cabW * 0.52), cy - Math.round(bodyH * 0.1),
        1.5, Math.round(bodyH * 0.2));
      g.fillRect(cabX + Math.round(cabW * 0.6) - 1.5, cy - Math.round(bodyH * 0.1),
        1.5, Math.round(bodyH * 0.2));
      // Roof marker lights
      g.fillStyle(0xFFB347);
      g.fillCircle(wsX - Math.round(cabW * 0.1), by + Math.round(bodyH * 0.14), 1.2);
      g.fillCircle(wsX - Math.round(cabW * 0.1), cy, 1.2);
      g.fillCircle(wsX - Math.round(cabW * 0.1), by + bodyH - Math.round(bodyH * 0.14), 1.2);
      // Mirrors — small nubs at the cab side edges
      g.fillStyle(0x14181f);
      g.fillRect(hoodX - 3, by - 2, 3, 2.5);
      g.fillRect(hoodX - 3, by + bodyH - 0.5, 3, 2.5);
      // Dual chrome exhaust stacks — short stubs hugging the cab sides
      const exX = cabX + Math.round(cabW * 0.55);
      chrome(g, exX, by - 2, 6, 4.5);
      chrome(g, exX, by + bodyH - 2.5, 6, 4.5);
      // Fuel tanks — slim chrome tanks along the cab sides, behind the drive axle
      const ftX = cabX + Math.round(cabW * 0.08);
      const ftW = Math.round(cabW * 0.18);
      chrome(g, ftX, by + 1, ftW, 2.5);
      chrome(g, ftX, by + bodyH - 3.5, ftW, 2.5);
      // Taillights
      taillight(g, cabX + 1, by + Math.round(bodyH * 0.18),
        Math.max(1.5, Math.round(w * 0.012)));
      taillight(g, cabX + 1, by + bodyH - Math.round(bodyH * 0.18),
        Math.max(1.5, Math.round(w * 0.012)));
      // Rear bumper — thin chrome strip along the rear edge
      chrome(g, cabX - 1.5, by + Math.round(bodyH * 0.12), 2, bodyH - Math.round(bodyH * 0.24));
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

      // Tires — tandem axles toward the rear (left), both long sides.
      // Long axis along the vehicle; peek ~3px past the body sides.
      const tw = Math.max(12, Math.round(w * 0.13));
      const th = Math.max(6, Math.round(h * 0.16));
      const ax1 = 14;
      const ax2 = Math.round(14 + tw * 0.9);
      const topY = 5 - Math.round(th * 0.4);
      const botY = h - 5 - th + Math.round(th * 0.4);
      tire(g, ax1 - Math.round(tw / 2), topY, tw, th);
      tire(g, ax2 - Math.round(tw / 2), topY, tw, th);
      tire(g, ax1 - Math.round(tw / 2), botY, tw, th);
      tire(g, ax2 - Math.round(tw / 2), botY, tw, th);

      // Body
      bodyPanel(g, bodyX, bodyY, bodyW, bodyH, 4, base, TOP_DOWN_PANEL);
      // Corrugation ribs (perpendicular to the long axis)
      ribs(g, bodyX, bodyY, bodyW, bodyH, Math.max(8, Math.round(bodyW / 12)), 0x000000, 0.14);
      // Roof seam (faint panel line along the length)
      g.fillStyle(0x000000, 0.06);
      g.fillRect(bodyX + 2, h / 2, bodyW - 4, 1.5);

      // Landing gear (front, right) — tucked under the body sides
      chrome(g, w - 14, 4, 4, 4);
      chrome(g, w - 14, h - 8, 4, 4);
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
      g.fillRect(ax1 - Math.round(tw / 2) - 1, 2, tw + 2, 3);
      g.fillRect(ax1 - Math.round(tw / 2) - 1, h - 5, tw + 2, 3);
    };
  }

  /** Top-down passenger car (sedan silhouette), facing RIGHT. */
  function car(w, h, base) {
    return (g) => {
      const cy = h / 2;
      // Shadow
      dropShadow(g, 2, h * 0.16, w - 4, h * 0.68, 8);
      // Tires — front & rear axles, both sides (long axis along the vehicle)
      const ax = Math.max(8, Math.round(w * 0.16));
      const ac = Math.max(4, Math.round(h * 0.12));
      const topY = h * 0.13 - Math.round(ac * 0.55);
      const botY = h - h * 0.13 - ac + Math.round(ac * 0.55);
      tire(g, w * 0.05, topY, ax, ac);
      tire(g, w * 0.05, botY, ax, ac);
      tire(g, w - w * 0.05 - ax, topY, ax, ac);
      tire(g, w - w * 0.05 - ax, botY, ax, ac);
      // Body
      bodyPanel(g, 1, h * 0.13, w - 2, h * 0.74, Math.min(10, w * 0.28), base, TOP_DOWN_PANEL);
      // Hood seam
      g.fillStyle(0x000000, 0.18);
      g.fillRect(w - w * 0.16, cy - 1, w * 0.13, 2);
      // Windshield
      glass(g, w * 0.62, h * 0.24, w * 0.16, h * 0.52, 3);
      // Roof
      g.fillStyle(shade(base, -0.28));
      g.fillRoundedRect(w * 0.36, h * 0.22, w * 0.26, h * 0.56, 3);
      g.fillStyle(0xffffff, 0.1);
      g.fillRect(w * 0.38, h * 0.24, 1.5, h * 0.52);
      // Rear window
      glass(g, w * 0.26, h * 0.26, w * 0.12, h * 0.48, 2);
      // Headlights / taillights
      headlight(g, w - 2.5, h * 0.3, Math.max(1.4, w * 0.022));
      headlight(g, w - 2.5, h * 0.7, Math.max(1.4, w * 0.022));
      taillight(g, 1.5, h * 0.28, Math.max(1.2, w * 0.02));
      taillight(g, 1.5, h * 0.72, Math.max(1.2, w * 0.02));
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
    g.fillRect(17, 10, 9, 4);
    g.fillRect(17, 21, 9, 4);
    // Light bar on the roof
    g.fillStyle(0x22262e);
    g.fillRect(25, 12, 3, 14);
    g.fillStyle(0xE03030);
    g.fillRect(25.5, 13, 2, 5);
    g.fillStyle(0x3070E0);
    g.fillRect(25.5, 20, 2, 5);
    glow(g, 26.5, 15.5, 4, 0xE03030, 0.3);
    glow(g, 26.5, 22.5, 4, 0x3070E0, 0.3);
  });

  // =========================================================================
  // 9. BOSS TRUCK (140x70) — menacing dark-red rig with roof beacon
  // =========================================================================
  makeTexture('boss_truck', 140, 70, (g) => {
    semiCab(140, 70, 0x8E1F1A, { bodyH: 32, hoodW: 52 })(g);
    // Roof beacon
    glow(g, 35, 35, 9, 0xFF2020, 0.55);
    g.fillStyle(0xE02020);
    g.fillCircle(35, 35, 3);
    g.fillStyle(0xFF8080);
    g.fillCircle(33.5, 33.5, 1.2);
    // Grille guard bars
    g.lineStyle(2, 0x8b93a1, 0.8);
    for (let y = 22; y <= 49; y += 9) {
      g.lineBetween(131, y, 138, y);
    }
  });

  // =========================================================================
  // 10. BIG RIG (110x55) — checkpoint upgrade #1, blue
  // =========================================================================
  makeTexture('big_rig', 110, 55, semiCab(110, 55, 0x2A6FD8, { bodyH: 25 }));

  // =========================================================================
  // 11. TRAILER_LARGE (115x55) — blue-gray box trailer
  // =========================================================================
  makeTexture('trailer_large', 115, 55, boxTrailer(115, 55, 0x9AA3B2));

  // =========================================================================
  // 12. ROAD TRAIN (130x65) — checkpoint upgrade #2, green long-hood
  // =========================================================================
  makeTexture('road_train', 130, 65, semiCab(130, 65, 0x2E9455, { bodyH: 29, hoodW: 48 }));

  // =========================================================================
  // 13. TRAILER_ROADTRAIN (135x65) — orange box trailer
  // =========================================================================
  makeTexture('trailer_roadtrain', 135, 65, boxTrailer(135, 65, 0xE8842A));

  // =========================================================================
  // 14. JUGGERNAUT (150x75) — checkpoint upgrade #3, armored black/red
  // =========================================================================
  makeTexture('juggernaut', 150, 75, (g) => {
    semiCab(150, 75, 0x3A3F4A, { bodyH: 34, hoodW: 56 })(g);
    // Red armor chevrons on the roof
    g.fillStyle(0xD8402A, 0.85);
    g.fillRect(40, 24, 3, 27);
    g.fillRect(46, 24, 3, 27);
    // Twin roof beacons
    glow(g, 28, 37.5, 7, 0xFF2020, 0.5);
    g.fillStyle(0xE02020);
    g.fillCircle(28, 37.5, 2.5);
    glow(g, 48, 37.5, 7, 0xFF2020, 0.5);
    g.fillStyle(0xE02020);
    g.fillCircle(48, 37.5, 2.5);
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
  makeTexture('tanker', 110, 55, (g) => {
    // Shadow
    dropShadow(g, 8, 5, 100, 45, 8);
    // Tires — front axle under the cab, rear axle under the tank (horizontal)
    tire(g, 12, 8, 12, 6);
    tire(g, 12, 41, 12, 6);
    tire(g, 92, 2, 12, 6);
    tire(g, 92, 47, 12, 6);
    // Cab (front, right)
    bodyPanel(g, 88, 5, 20, 45, 5, 0x2A6FD8, TOP_DOWN_PANEL);
    glass(g, 90, 8, 6, 39, 2);
    chrome(g, 106, 7, 2, 41);
    headlight(g, 107, 12, 2);
    headlight(g, 107, 43, 2);
    // Cylindrical tank (top-down = large-radius rounded rect)
    g.fillStyle(0x2a2f38);
    g.fillRoundedRect(8, 11, 80, 33, 16);
    g.fillStyle(0xC9D1DC);
    g.fillRoundedRect(9, 12, 78, 31, 15);
    // Hoop bands
    g.fillStyle(0x8b93a1);
    g.fillRect(30, 12, 2, 31);
    g.fillRect(60, 12, 2, 31);
    // Top sheen
    g.fillStyle(0xffffff, 0.35);
    g.fillRect(12, 14, 72, 2);
    // Hazard diamond
    g.fillStyle(0xE8842A);
    g.fillTriangle(48, 20, 48, 35, 41, 27.5);
    g.fillTriangle(48, 20, 48, 35, 55, 27.5);
    // Tank outline
    g.lineStyle(1.5, 0x0b0e13, 0.85);
    g.strokeRoundedRect(8.75, 11.75, 79, 31.5, 15);
  });

  // =========================================================================
  // 17. MOTORCYCLE (35x18)
  // =========================================================================
  makeTexture('motorcycle', 35, 18, (g) => {
    const cx = 17.5;
    const cy = 9;
    // Shadow
    g.fillStyle(0x000000, 0.25);
    g.fillEllipse(cx, cy + 1, 30, 14);
    // Tires (rear & front) — horizontal, peeking past the frame
    tire(g, 0, cy - 2, 7, 5);
    tire(g, 28, cy - 2, 7, 5);
    // Frame
    g.fillStyle(0x14181f);
    g.fillRoundedRect(cx - 6, cy - 6, 12, 12, 3);
    // Tank
    g.fillStyle(0xD8402A);
    g.fillRoundedRect(cx - 3, cy - 5, 6, 10, 2);
    // Rider
    g.fillStyle(0x2a2f38);
    g.fillCircle(cx, cy, 3.5);
    // Helmet
    g.fillStyle(0x454d59);
    g.fillCircle(cx, cy, 2.5);
    // Handlebars
    g.lineStyle(1.5, 0x14181f);
    g.lineBetween(cx + 4, cy - 4, cx + 4, cy + 4);
    // Headlight
    headlight(g, 33, cy, 1.5);
  });

  // =========================================================================
  // 18. AMBULANCE (60x35) — white van, red stripe, cross, light bar
  // =========================================================================
  makeTexture('ambulance', 60, 35, (g) => {
    car(60, 35, 0xE8E6E0)(g);
    // Red stripe
    g.fillStyle(0xD8402A, 0.9);
    g.fillRect(17, 8, 4, 19);
    // Light bar
    g.fillStyle(0x22262e);
    g.fillRect(30, 12, 3, 14);
    g.fillStyle(0xE03030);
    g.fillRect(30.5, 13, 2, 5);
    g.fillStyle(0x3070E0);
    g.fillRect(30.5, 20, 2, 5);
    glow(g, 31.5, 15.5, 4, 0xE03030, 0.3);
    glow(g, 31.5, 22.5, 4, 0x3070E0, 0.3);
    // Red cross
    g.fillStyle(0xD8402A);
    g.fillRect(24, 17, 6, 2);
    g.fillRect(26, 15, 2, 6);
  });

  // =========================================================================
  // 19. FIRETRUCK (70x40) — red, ladder, light bar
  // =========================================================================
  makeTexture('firetruck', 70, 40, (g) => {
    dropShadow(g, 3, 3, 64, 34, 7);
    // Tires
    tire(g, 4, 8, 12, 7);
    tire(g, 4, 33, 12, 7);
    tire(g, 55, 2, 12, 7);
    tire(g, 55, 31, 12, 7);
    // Cab (front, right)
    bodyPanel(g, 57, 4, 12, 32, 4, 0xD8302A, TOP_DOWN_PANEL);
    glass(g, 59, 6, 5, 28, 2);
    chrome(g, 68, 6, 2, 28);
    headlight(g, 67, 10, 2);
    headlight(g, 67, 30, 2);
    // Body
    bodyPanel(g, 1, 12, 56, 24, 4, 0xE04038, TOP_DOWN_PANEL);
    // Ladder (two rails + rungs)
    chrome(g, 14, 14, 2, 20, true);
    chrome(g, 54, 14, 2, 20, true);
    g.fillStyle(0x8b93a1);
    for (let y = 16; y < 32; y += 6) {
      g.fillRect(14, y, 42, 1.5);
    }
    // Light bar
    g.fillStyle(0x22262e);
    g.fillRect(49, 14, 2.5, 20);
    g.fillStyle(0xE03030);
    g.fillRect(49.5, 16, 1.5, 7);
    g.fillStyle(0x3070E0);
    g.fillRect(49.5, 25, 1.5, 7);
  });

  // =========================================================================
  // 20. PICKUP (65x35) — silver, open bed, toolbox
  // =========================================================================
  makeTexture('pickup', 65, 35, (g) => {
    dropShadow(g, 2, 2, 61, 31, 7);
    // Tires
    tire(g, 4, 0, 11, 6);
    tire(g, 4, 29, 11, 6);
    tire(g, 50, 0, 11, 6);
    tire(g, 50, 29, 11, 6);
    // Body
    bodyPanel(g, 1, 2, 63, 31, 6, 0xB8B4A8, TOP_DOWN_PANEL);
    // Cab windshield
    glass(g, 48, 5, 6, 25, 2);
    // Bed (rear)
    g.fillStyle(0x6B7280);
    g.fillRoundedRect(2, 4, 38, 27, 3);
    g.fillStyle(0x454d59);
    g.fillRoundedRect(4, 6, 34, 23, 2);
    // Toolbox
    chrome(g, 12, 12, 8, 11);
    // Headlights / taillights
    headlight(g, 63, 8, 1.8);
    headlight(g, 63, 27, 1.8);
    taillight(g, 2, 8, 1.5);
    taillight(g, 2, 27, 1.5);
  });

  // =========================================================================
  // 21. SPORTS_LOW (55x28) — sleek low widebody
  // =========================================================================
  makeTexture('sports_low', 55, 28, (g) => {
    dropShadow(g, 2, 2, 51, 24, 6);
    // Tires (wide)
    tire(g, 3, 0, 12, 5);
    tire(g, 3, 23, 12, 5);
    tire(g, 40, 0, 12, 5);
    tire(g, 40, 23, 12, 5);
    // Sleek body
    bodyPanel(g, 10, 1, 35, 26, 8, 0x3A3F4A, TOP_DOWN_PANEL);
    // Raked windshield
    glass(g, 30, 5, 6, 18, 3);
    // Roof
    g.fillStyle(shade(0x3A3F4A, -0.2));
    g.fillRoundedRect(15, 5, 15, 18, 3);
    // Rear window
    glass(g, 12, 6, 4, 16, 2);
    // Spoiler
    g.fillStyle(0x22262e);
    g.fillRect(8, 4, 2, 20);
    // Headlights / taillights
    headlight(g, 53, 6, 1.5);
    headlight(g, 53, 22, 1.5);
    taillight(g, 2, 6, 1.3);
    taillight(g, 2, 22, 1.3);
  });

  // =========================================================================
  // 22. BUS (85x40) — long yellow transit bus with side windows
  // =========================================================================
  makeTexture('bus', 85, 40, (g) => {
    dropShadow(g, 3, 3, 79, 34, 6);
    // Tires
    tire(g, 5, 0, 13, 7);
    tire(g, 5, 33, 13, 7);
    tire(g, 67, 0, 13, 7);
    tire(g, 67, 33, 13, 7);
    // Body
    bodyPanel(g, 12, 1, 61, 38, 5, 0xE8B81E, TOP_DOWN_PANEL);
    // Windshield (front, right)
    glass(g, 69, 3, 7, 34, 2);
    // Roof
    g.fillStyle(shade(0xE8B81E, -0.25));
    g.fillRoundedRect(15, 11, 55, 26, 3);
    // Side windows along both edges
    g.fillStyle(0x0d1524, 0.85);
    for (let x = 15; x < 65; x += 8) {
      g.fillRect(x, 3, 4, 3);
      g.fillRect(x, 34, 4, 3);
    }
    // Headlights / taillights
    headlight(g, 83, 8, 2);
    headlight(g, 83, 32, 2);
    taillight(g, 13, 8, 1.8);
    taillight(g, 13, 32, 1.8);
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
    bodyPanel(g, 3, 2, 54, 31, 2, 0xC8452E, TOP_DOWN_PANEL);
    // Corrugation ribs
    ribs(g, 3, 2, 54, 31, 7, 0x000000, 0.2);
    // Roof seam
    g.fillStyle(0x000000, 0.06);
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
