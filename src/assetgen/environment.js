// src/assetgen/environment.js — split from the original monolithic AssetGenerator.
import { textureFactory } from './helpers.js';

/**
 * Environment & scenery textures.
 */
export function generateEnvironment(scene) {
  const makeTexture = textureFactory(scene);


  // =========================================================================
  // 9. ROAD SEGMENT (800x600)
  // =========================================================================
  makeTexture('road_segment', 800, 600, (g) => {
    // Dark asphalt base
    g.fillStyle(0x333333);
    g.fillRect(0, 0, 800, 600);

    // Subtle asphalt texture — random darker speckles
    const rng = (seed) => {
      let s = seed;
      return () => { s = (s * 16807 + 0) % 2147483647; return s / 2147483647; };
    };
    const rand = rng(42);

    for (let i = 0; i < 800; i++) {
      const x = Math.floor(rand() * 800);
      const y = Math.floor(rand() * 600);
      const shade = Math.floor(rand() * 30);
      g.fillStyle(0x222222 + shade * 0x010101, 0.3 + rand() * 0.3);
      g.fillRect(x, y, 2 + Math.floor(rand() * 3), 2 + Math.floor(rand() * 3));
    }

    // Lighter gray shoulders on left and right edges (40px each)
    g.fillStyle(0x555555);
    g.fillRect(0, 0, 40, 600);
    g.fillRect(760, 0, 40, 600);

    // Shoulder edge lines
    g.fillStyle(0x666666);
    g.fillRect(38, 0, 2, 600);
    g.fillRect(760, 0, 2, 600);

    // Curb/sidewalk texture on shoulders
    g.fillStyle(0x606060);
    for (let y = 0; y < 600; y += 30) {
      g.fillRect(0, y, 40, 1);
      g.fillRect(760, y, 40, 1);
    }

    // White solid line — road edge left
    g.fillStyle(0xDDDDDD);
    g.fillRect(42, 0, 3, 600);

    // White solid line — road edge right
    g.fillStyle(0xDDDDDD);
    g.fillRect(755, 0, 3, 600);

    // Yellow center dashed line (between lane 2 and lane 3)
    // Road area is 42..755 → ~713px, divide into 3+ lanes
    // Lane boundaries at roughly 42, 280, 520, 755
    const laneWidth = Math.floor((755 - 45) / 3); // ~236px per lane
    const lane1Right = 45 + laneWidth;     // ~281
    const lane2Right = 45 + laneWidth * 2; // ~517

    // Yellow center dashes (center of road ~400)
    const centerX = Math.floor((45 + 755) / 2); // ~400
    for (let y = 0; y < 600; y += 40) {
      g.fillStyle(0xDDCC00);
      g.fillRect(centerX - 1, y, 3, 25);
      // Slight bright center
      g.fillStyle(0xFFEE44, 0.5);
      g.fillRect(centerX, y + 2, 1, 21);
    }

    // White lane dashes — left lane divider
    for (let y = 0; y < 600; y += 50) {
      g.fillStyle(0xCCCCCC);
      g.fillRect(lane1Right - 1, y, 2, 30);
    }

    // White lane dashes — right lane divider
    for (let y = 0; y < 600; y += 50) {
      g.fillStyle(0xCCCCCC);
      g.fillRect(lane2Right - 1, y, 2, 30);
    }

    // Oil stains — random semi-transparent dark spots
    for (let i = 0; i < 8; i++) {
      const ox = 60 + Math.floor(rand() * 680);
      const oy = Math.floor(rand() * 580);
      const osize = 8 + Math.floor(rand() * 20);
      g.fillStyle(0x1a1a1a, 0.15 + rand() * 0.15);
      g.fillCircle(ox, oy, osize);
      g.fillStyle(0x111111, 0.1);
      g.fillCircle(ox + 3, oy + 2, osize * 0.7);
    }

    // Tire marks
    for (let i = 0; i < 3; i++) {
      const tx = 100 + Math.floor(rand() * 600);
      const ty = Math.floor(rand() * 500);
      g.fillStyle(0x222222, 0.12);
      g.fillRect(tx, ty, 3, 40 + Math.floor(rand() * 60));
    }
  });

  // =========================================================================
  // 10. BARRIER METAL (80x20)
  // =========================================================================
  makeTexture('barrier_metal', 80, 20, (g) => {
    // Shadow
    g.fillStyle(0x000000, 0.2);
    g.fillRect(2, 2, 80, 20);

    // Base metal
    g.fillStyle(0x888888);
    g.fillRect(0, 0, 78, 18);

    // Lighter top highlight
    g.fillStyle(0xBBBBBB);
    g.fillRect(0, 0, 78, 6);

    // Bright highlight strip
    g.fillStyle(0xDDDDDD, 0.5);
    g.fillRect(0, 2, 78, 2);

    // Darker bottom
    g.fillStyle(0x666666);
    g.fillRect(0, 12, 78, 6);

    // Bolt details
    g.fillStyle(0x555555);
    for (let x = 8; x < 78; x += 18) {
      g.fillCircle(x, 9, 2);
      g.fillStyle(0x999999, 0.5);
      g.fillCircle(x - 0.5, 8.5, 1);
      g.fillStyle(0x555555);
    }

    // Vertical support posts
    g.fillStyle(0x777777);
    g.fillRect(0, 0, 4, 18);
    g.fillRect(37, 0, 4, 18);
    g.fillRect(74, 0, 4, 18);
    g.fillStyle(0x999999);
    g.fillRect(1, 0, 1, 18);
    g.fillRect(38, 0, 1, 18);
    g.fillRect(75, 0, 1, 18);

    // Edge outline
    g.lineStyle(1, 0x444444, 0.6);
    g.strokeRect(0, 0, 78, 18);
  });

  // =========================================================================
  // 11. BARRIER CONCRETE (80x25)
  // =========================================================================
  makeTexture('barrier_concrete', 80, 25, (g) => {
    // Shadow
    g.fillStyle(0x000000, 0.2);
    g.fillRect(3, 3, 80, 25);

    // Base concrete — trapezoidal shape approximated
    g.fillStyle(0xBBBBAA);
    g.fillRect(2, 0, 76, 23);

    // Lighter top
    g.fillStyle(0xCCCCBB);
    g.fillRect(5, 0, 70, 8);

    // Concrete texture — speckles
    const rng2 = (seed) => {
      let s = seed;
      return () => { s = (s * 16807 + 0) % 2147483647; return s / 2147483647; };
    };
    const cRand = rng2(99);
    for (let i = 0; i < 60; i++) {
      const cx = Math.floor(cRand() * 76) + 2;
      const cy = Math.floor(cRand() * 23);
      g.fillStyle(0x999988, 0.2 + cRand() * 0.2);
      g.fillRect(cx, cy, 1 + Math.floor(cRand() * 2), 1 + Math.floor(cRand() * 2));
    }

    // Darker bottom edge
    g.fillStyle(0x888877);
    g.fillRect(2, 18, 76, 5);

    // Wear marks / stains
    g.fillStyle(0x777766, 0.3);
    g.fillRect(10, 5, 20, 3);
    g.fillRect(50, 10, 15, 2);

    // Edge line
    g.lineStyle(1, 0x888877, 0.5);
    g.strokeRect(2, 0, 76, 23);

    // Top highlight
    g.fillStyle(0xDDDDCC, 0.4);
    g.fillRect(5, 1, 70, 1);
  });

  // =========================================================================
  // 12. CONE (15x15)
  // =========================================================================
  makeTexture('cone', 15, 15, (g) => {
    // Shadow
    g.fillStyle(0x000000, 0.2);
    g.fillCircle(8, 9, 6);

    // Orange cone body
    g.fillStyle(0xFF6600);
    g.fillTriangle(7, 1, 2, 14, 12, 14);

    // Darker orange shade on right
    g.fillStyle(0xCC4400, 0.5);
    g.fillTriangle(7, 1, 8, 14, 12, 14);

    // White stripe
    g.fillStyle(0xFFFFFF);
    g.fillRect(4, 7, 7, 3);

    // Base
    g.fillStyle(0xDD5500);
    g.fillRect(1, 12, 12, 3);

    // Highlight
    g.fillStyle(0xFFAA44, 0.4);
    g.fillRect(4, 3, 2, 6);
  });

  // =========================================================================
  // 13. BARREL (20x20)
  // =========================================================================
  makeTexture('barrel', 20, 20, (g) => {
    // Shadow
    g.fillStyle(0x000000, 0.2);
    g.fillCircle(11, 11, 9);

    // Orange barrel body
    g.fillStyle(0xFF6600);
    g.fillCircle(10, 10, 9);

    // White stripes
    g.fillStyle(0xFFFFFF);
    g.fillRect(2, 4, 16, 3);
    g.fillRect(2, 13, 16, 3);

    // Orange middle
    g.fillStyle(0xFF7700);
    g.fillRect(2, 8, 16, 4);

    // Highlight
    g.fillStyle(0xFFAA44, 0.4);
    g.fillCircle(7, 7, 4);

    // Dark edge
    g.lineStyle(1, 0xCC4400, 0.5);
    g.strokeCircle(10, 10, 9);
  });

  // =========================================================================
  // 14. CARGO CONTAINER (60x35)
  // =========================================================================
  makeTexture('container', 60, 35, (g) => {
    // Shadow
    g.fillStyle(0x000000, 0.25);
    g.fillRoundedRect(3, 3, 54, 32, 4);

    // Container body - weathered metal
    const bodyColor = Phaser.Math.RND.pick([0x666677, 0x777766, 0x555566, 0x665555]);
    g.fillStyle(bodyColor);
    g.fillRoundedRect(0, 0, 56, 32, 4);

    // Top ridge
    g.fillStyle(0x888899);
    g.fillRect(4, 0, 48, 3);
    
    // Side corrugations
    g.lineStyle(1, 0x444455, 0.6);
    for (let x = 8; x < 48; x += 8) {
      g.lineBetween(x, 3, x, 29);
    }
    
    // Corner castings
    g.fillStyle(0x444455);
    g.fillRect(0, 0, 6, 6);
    g.fillRect(50, 0, 6, 6);
    g.fillRect(0, 26, 6, 6);
    g.fillRect(50, 26, 6, 6);
    
    // Door handles / latches
    g.fillStyle(0x333344);
    g.fillRect(8, 12, 12, 3);
    g.fillRect(36, 12, 12, 3);
    g.fillStyle(0x555566);
    g.fillRect(9, 13, 10, 1);
    g.fillRect(37, 13, 10, 1);
    
    // Hazard/reflective tape on corners
    g.fillStyle(0xff6600);
    g.fillRect(0, 2, 4, 8);
    g.fillRect(52, 2, 4, 8);
    g.fillRect(0, 22, 4, 8);
    g.fillRect(52, 22, 4, 8);
    
    // Rust spots
    g.fillStyle(0x884422, 0.4);
    for (let i = 0; i < 8; i++) {
      const rx = Phaser.Math.Between(10, 46);
      const ry = Phaser.Math.Between(8, 24);
      g.fillCircle(rx, ry, Phaser.Math.Between(1, 3));
    }
    
    // Edge highlight
    g.lineStyle(1, 0x9999aa, 0.3);
    g.strokeRoundedRect(0, 0, 56, 32, 4);
  });

  // =========================================================================
  // 15. OIL SLICK (50x40)
  // =========================================================================
  makeTexture('oil_slick', 50, 40, (g) => {
    // Shadow
    g.fillStyle(0x000000, 0.15);
    g.fillEllipse(25, 22, 44, 34);

    // Base dark puddle - simulate gradient with layered ellipses
    g.fillStyle(0x0a0a0a);
    g.fillEllipse(25, 20, 44, 34);
    g.fillStyle(0x050505);
    g.fillEllipse(25, 20, 38, 28);
    g.fillStyle(0x0a0a0a);
    g.fillEllipse(25, 20, 32, 22);

    // Rainbow iridescence - multiple ellipses
    const colors = [0xff0044, 0xff8800, 0xffff00, 0x00ff88, 0x0088ff, 0x8800ff];
    for (let i = 0; i < colors.length; i++) {
      const scale = 0.9 - i * 0.12;
      g.fillStyle(colors[i], 0.15 - i * 0.02);
      g.fillEllipse(25 + Math.sin(i) * 2, 20 + Math.cos(i) * 2, 44 * scale, 34 * scale);
    }
    
    // Specular highlights
    g.fillStyle(0xffffff, 0.08);
    g.fillEllipse(18, 14, 12, 8);
    g.fillStyle(0xffffff, 0.05);
    g.fillEllipse(32, 24, 10, 6);
    
    // Edge shimmer
    g.lineStyle(2, 0xffcc00, 0.2);
    g.strokeEllipse(25, 20, 44, 34);
    g.lineStyle(1, 0x00ffff, 0.15);
    g.strokeEllipse(25, 20, 40, 30);
  });

  // =========================================================================
  // 16. DEBRIS PILE (40x30)
  // =========================================================================
  makeTexture('debris', 40, 30, (g) => {
    // Shadow
    g.fillStyle(0x000000, 0.2);
    g.fillEllipse(20, 17, 36, 22);

    // Base pile - dark rubble
    g.fillStyle(0x332211);
    g.fillEllipse(20, 15, 36, 24);
    
    // Layered debris pieces
    const debrisColors = [0x554433, 0x665544, 0x443322, 0x776655, 0x887766, 0x332211];
    for (let i = 0; i < 12; i++) {
      g.fillStyle(Phaser.Math.RND.pick(debrisColors));
      const dx = Phaser.Math.Between(6, 34);
      const dy = Phaser.Math.Between(5, 22);
      const dw = Phaser.Math.Between(4, 14);
      const dh = Phaser.Math.Between(3, 10);
      g.fillRoundedRect(dx, dy, dw, dh, 2);
    }
    
    // Metal scraps
    g.fillStyle(0x666677);
    g.fillRect(8, 10, 6, 3);
    g.fillRect(26, 8, 8, 4);
    g.fillRect(12, 18, 5, 5);
    
    // Broken glass / shiny bits
    g.fillStyle(0x88aaff, 0.6);
    g.fillCircle(15, 12, 2);
    g.fillCircle(28, 9, 1.5);
    g.fillCircle(22, 16, 2);
    
    // Oil stain
    g.fillStyle(0x000000, 0.4);
    g.fillEllipse(20, 22, 18, 8);
    
    // Highlight on top
    g.fillStyle(0x776655, 0.3);
    g.fillEllipse(18, 10, 20, 8);
    
    // Edge
    g.lineStyle(1, 0x221100, 0.5);
    g.strokeEllipse(20, 15, 36, 24);
  });

  // =========================================================================
  // 24. BUILDING 1 (60x80)
  // =========================================================================
  makeTexture('building_1', 60, 80, (g) => {
    // Shadow
    g.fillStyle(0x000000, 0.3);
    g.fillRect(4, 4, 60, 80);

    // Dark building silhouette
    g.fillStyle(0x2a2a3a);
    g.fillRect(0, 0, 58, 78);

    // Slightly lighter facade
    g.fillStyle(0x333344);
    g.fillRect(2, 2, 54, 74);

    // Roof darker area
    g.fillStyle(0x222233);
    g.fillRect(0, 0, 58, 6);

    // Lit windows — yellow squares (3 columns x 5 rows)
    const winColors = [0xFFDD44, 0xFFCC33, 0xFFEE66, 0xDDBB22, 0x444444];
    const wRng = rng(123);
    for (let row = 0; row < 5; row++) {
      for (let col = 0; col < 3; col++) {
        const wx = 8 + col * 16;
        const wy = 12 + row * 13;
        // Some windows lit, some dark
        const lit = wRng() > 0.3;
        if (lit) {
          const colorIdx = Math.floor(wRng() * 3);
          g.fillStyle(winColors[colorIdx]);
          g.fillRect(wx, wy, 10, 8);
          // Warm glow around window
          g.fillStyle(winColors[colorIdx], 0.15);
          g.fillRect(wx - 1, wy - 1, 12, 10);
        } else {
          g.fillStyle(0x1a1a2a);
          g.fillRect(wx, wy, 10, 8);
        }
        // Window frame
        g.lineStyle(0.5, 0x222233, 0.5);
        g.strokeRect(wx, wy, 10, 8);
      }
    }

    // Ground floor
    g.fillStyle(0x222233);
    g.fillRect(0, 72, 58, 6);
    // Door
    g.fillStyle(0x444455);
    g.fillRect(22, 68, 14, 10);
    g.fillStyle(0x555566);
    g.fillRect(24, 70, 10, 8);

    // Edge lines
    g.lineStyle(1, 0x1a1a2a, 0.5);
    g.strokeRect(0, 0, 58, 78);

    // Roof detail
    g.fillStyle(0x444455);
    g.fillRect(20, 0, 18, 3);
  });

  // =========================================================================
  // 25. BUILDING 2 (80x100)
  // =========================================================================
  makeTexture('building_2', 80, 100, (g) => {
    // Shadow
    g.fillStyle(0x000000, 0.3);
    g.fillRect(4, 4, 80, 100);

    // Building body
    g.fillStyle(0x2a2a3a);
    g.fillRect(0, 0, 78, 98);

    // Facade
    g.fillStyle(0x303042);
    g.fillRect(2, 2, 74, 94);

    // Roof
    g.fillStyle(0x222233);
    g.fillRect(0, 0, 78, 6);

    // Lit windows — 4 columns x 7 rows
    const bRng = rng(456);
    const bWinColors = [0xFFDD44, 0xFFCC33, 0xFFEE66, 0xDDBB22];
    for (let row = 0; row < 7; row++) {
      for (let col = 0; col < 4; col++) {
        const wx = 7 + col * 17;
        const wy = 10 + row * 12;
        const lit = bRng() > 0.25;
        if (lit) {
          const ci = Math.floor(bRng() * 4);
          g.fillStyle(bWinColors[ci]);
          g.fillRect(wx, wy, 10, 7);
          g.fillStyle(bWinColors[ci], 0.12);
          g.fillRect(wx - 1, wy - 1, 12, 9);
        } else {
          g.fillStyle(0x1a1a2a);
          g.fillRect(wx, wy, 10, 7);
        }
        g.lineStyle(0.5, 0x222233, 0.4);
        g.strokeRect(wx, wy, 10, 7);
      }
    }

    // Ground level
    g.fillStyle(0x222233);
    g.fillRect(0, 92, 78, 6);

    // Entrance
    g.fillStyle(0x444455);
    g.fillRect(30, 86, 18, 12);
    g.fillStyle(0xDDCC88, 0.3);
    g.fillRect(32, 88, 14, 10);

    // Ledge lines
    g.fillStyle(0x444455);
    g.fillRect(0, 45, 78, 2);

    g.lineStyle(1, 0x1a1a2a, 0.5);
    g.strokeRect(0, 0, 78, 98);
  });

  // =========================================================================
  // 26. BUILDING 3 (50x120) — Skyscraper
  // =========================================================================
  makeTexture('building_3', 50, 120, (g) => {
    // Shadow
    g.fillStyle(0x000000, 0.3);
    g.fillRect(4, 4, 50, 120);

    // Building body
    g.fillStyle(0x252535);
    g.fillRect(0, 0, 48, 118);

    // Glass facade
    g.fillStyle(0x2a2a3d);
    g.fillRect(2, 5, 44, 111);

    // Spire / antenna on top
    g.fillStyle(0x555566);
    g.fillRect(22, 0, 4, 8);
    g.fillStyle(0xFF0000);
    g.fillCircle(24, 1, 1.5);

    // Windows — 3 columns x 10 rows
    const sRng = rng(789);
    const sWinColors = [0x88BBDD, 0xFFDD44, 0xFFCC33, 0x88AACC];
    for (let row = 0; row < 10; row++) {
      for (let col = 0; col < 3; col++) {
        const wx = 6 + col * 14;
        const wy = 12 + row * 10;
        const lit = sRng() > 0.2;
        if (lit) {
          const ci = Math.floor(sRng() * 4);
          g.fillStyle(sWinColors[ci]);
          g.fillRect(wx, wy, 9, 6);
          g.fillStyle(sWinColors[ci], 0.1);
          g.fillRect(wx - 1, wy - 1, 11, 8);
        } else {
          g.fillStyle(0x1a1a2a);
          g.fillRect(wx, wy, 9, 6);
        }
        g.lineStyle(0.5, 0x222233, 0.4);
        g.strokeRect(wx, wy, 9, 6);
      }
    }

    // Ground level
    g.fillStyle(0x222233);
    g.fillRect(0, 112, 48, 6);

    // Entrance
    g.fillStyle(0x444455);
    g.fillRect(16, 108, 16, 10);
    g.fillStyle(0xDDCC88, 0.2);
    g.fillRect(18, 110, 12, 8);

    // Horizontal ledges
    g.fillStyle(0x444455);
    for (let y = 35; y < 118; y += 35) {
      g.fillRect(0, y, 48, 2);
    }

    g.lineStyle(1, 0x1a1a2a, 0.5);
    g.strokeRect(0, 0, 48, 118);
  });

  // =========================================================================
  // 27. TREE (30x30) — Top-down
  // =========================================================================
  makeTexture('tree', 30, 30, (g) => {
    // Shadow
    g.fillStyle(0x000000, 0.2);
    g.fillCircle(16, 16, 13);

    // Outer canopy — medium green
    g.fillStyle(0x226622);
    g.fillCircle(15, 15, 13);

    // Mid canopy — lighter
    g.fillStyle(0x338833);
    g.fillCircle(14, 14, 10);

    // Inner canopy — lightest
    g.fillStyle(0x44AA44);
    g.fillCircle(13, 13, 7);

    // Center highlight
    g.fillStyle(0x55CC55, 0.5);
    g.fillCircle(12, 12, 4);

    // Trunk visible in center — brown dot
    g.fillStyle(0x553311);
    g.fillCircle(15, 15, 2.5);
    g.fillStyle(0x664422, 0.6);
    g.fillCircle(14, 14, 1.5);

    // Leaf texture — small variations
    g.fillStyle(0x1a5511, 0.3);
    g.fillCircle(8, 10, 3);
    g.fillCircle(20, 12, 3);
    g.fillCircle(12, 20, 3);
    g.fillCircle(18, 8, 2);

    g.fillStyle(0x55BB55, 0.25);
    g.fillCircle(10, 8, 2);
    g.fillCircle(18, 18, 2);
  });

  // Helper RNG function used by buildings and road (defined inline for building usage)
  function rng(seed) {
    let s = seed;
    return () => { s = (s * 16807 + 0) % 2147483647; return s / 2147483647; };
  }
}
