// src/assetgen/style.js — shared "realistic stylized" drawing helpers.
//
// Every asset in this game is drawn with a Phaser Graphics object. These
// helpers enforce one consistent look across all textures:
//
//   * light comes from the top-left
//   * body panels get a light top band, a dark bottom band, a 1px specular
//     line and a dark outline
//   * glass is dark blue-black with a sky-reflection streak
//   * chrome is a 3-band metallic strip
//   * tires are dark rubber with a sidewall and tread notches
//   * soft drop shadows sit offset down-right under vehicles

/**
 * Lighten (amt > 0) or darken (amt < 0) a 0xRRGGBB color. amt is -1..1.
 */
export function shade(hex, amt) {
  const r = (hex >> 16) & 255;
  const gr = (hex >> 8) & 255;
  const b = hex & 255;
  const t = amt < 0 ? 0 : 255;
  const a = Math.min(1, Math.abs(amt));
  const f = (c) => Math.round(c + (t - c) * a);
  return (f(r) << 16) | (f(gr) << 8) | f(b);
}

/**
 * Soft drop shadow for a rounded-rect footprint, offset down-right.
 * Draw BEFORE the object it belongs to.
 */
export function dropShadow(g, x, y, w, h, r, opts = {}) {
  const { dy = 2.5, alpha = 0.28 } = opts;
  g.fillStyle(0x000000, alpha * 0.5);
  g.fillRoundedRect(x + 2, y + dy + 2, w, h, r);
  g.fillStyle(0x000000, alpha);
  g.fillRoundedRect(x + 1, y + dy, w, h, r);
}

/**
 * Dimensional body panel: base color with a light top band, a dark bottom
 * band, side edge shading, a specular top line and a dark outline.
 *
 * The bands run along the panel's HEIGHT (y). Side-view vehicles use the
 * defaults (strong top-lit / bottom-shaded split, correct for a 3D box).
 * Top-down vehicles pass a gentle preset (see TOP_DOWN_PANEL in
 * vehicles.js): after the -90° rotation the texture's top edge faces
 * screen-left (lit side) and its bottom edge faces screen-right (shadow
 * side), so the bands become thin edge shading and flat roofs read as one
 * mostly-uniform surface instead of a bright half / dark half split.
 */
export function bodyPanel(g, x, y, w, h, r, base, opts = {}) {
  const outline = opts.outline ?? 0x0b0e13;
  const outlineAlpha = opts.outlineAlpha ?? 0.85;
  const topBand = opts.topBand ?? 0.4;
  const botBand = opts.botBand ?? 0.42;
  const topLight = opts.topLight ?? 0.3;
  const botDark = opts.botDark ?? -0.52;
  const topAlpha = opts.topAlpha ?? 0.9;
  const botAlpha = opts.botAlpha ?? 0.85;
  const baseDark = opts.baseDark ?? -0.12;

  // base
  g.fillStyle(shade(base, baseDark));
  g.fillRoundedRect(x, y, w, h, r);
  // bottom shade band
  g.fillStyle(shade(base, botDark), botAlpha);
  g.fillRect(x + 1, y + h * (1 - botBand), w - 2, h * botBand - 1);
  // top light band
  g.fillStyle(shade(base, topLight), topAlpha);
  g.fillRect(x + 1, y + 1, w - 2, h * topBand);
  // mid blend
  g.fillStyle(shade(base, 0.02), 0.5);
  g.fillRect(x + 1, y + h * topBand, w - 2, h * (1 - topBand - botBand) + 1);
  // specular top line
  g.fillStyle(0xffffff, 0.28);
  g.fillRect(x + r, y + 1, w - 2 * r, 1.5);
  // bottom inner shade
  g.fillStyle(0x000000, 0.3);
  g.fillRect(x + 2, y + h - 2.5, w - 4, 1.5);
  // side edge shading (light from left)
  g.fillStyle(0x000000, 0.16);
  g.fillRect(x + 1, y + 2, 1.5, h - 4);
  g.fillStyle(0xffffff, 0.1);
  g.fillRect(x + w - 2.5, y + 2, 1.5, h - 4);
  // outline
  g.lineStyle(1.5, outline, outlineAlpha);
  g.strokeRoundedRect(x + 0.75, y + 0.75, w - 1.5, h - 1.5, r);
}

/**
 * Dark tinted glass with a sky-reflection streak and a frame.
 */
export function glass(g, x, y, w, h, r) {
  g.fillStyle(0x0d1524);
  g.fillRoundedRect(x, y, w, h, r);
  g.fillStyle(0x8fc1ee, 0.22);
  g.fillRect(x + w * 0.12, y + 1.5, Math.max(1.5, w * 0.16), h - 3);
  g.fillStyle(0xcfe6ff, 0.18);
  g.fillRect(x + w * 0.16, y + 1.5, Math.max(1, w * 0.06), h - 3);
  g.fillStyle(0xffffff, 0.2);
  g.fillRect(x + 2, y + 0.8, w - 4, 1);
  g.lineStyle(1.2, 0x0a0f18, 0.9);
  g.strokeRoundedRect(x + 0.6, y + 0.6, w - 1.2, h - 1.2, r);
}

/**
 * Top-down tire block. `w` is along the vehicle axis, `h` across it.
 */
export function tire(g, x, y, w, h) {
  const r = Math.min(3, h / 2.5);
  g.fillStyle(0x0a0c10);
  g.fillRoundedRect(x, y, w, h, r);
  g.fillStyle(0x232830, 0.9);
  g.fillRoundedRect(x + 1, y + 1, w - 2, h - 2, Math.max(1, r - 1));
  g.fillStyle(0x141820);
  g.fillRect(x + 2, y + h * 0.35, w - 4, h * 0.3);
  // Tread grooves run across the tread (perpendicular to the axle)
  g.fillStyle(0x05070a, 0.9);
  for (let tx = x + 2; tx < x + w - 2; tx += 3) {
    g.fillRect(tx, y + 1, 1, h - 2);
  }
}

/**
 * Side-view wheel (used by the menu truck).
 */
export function wheelSide(g, cx, cy, r) {
  g.fillStyle(0x0a0c10);
  g.fillCircle(cx, cy, r);
  g.fillStyle(0x1a1f27);
  g.fillCircle(cx, cy, r - 1.5);
  g.fillStyle(0x39404b);
  g.fillCircle(cx, cy, r * 0.62);
  g.fillStyle(0x8b93a1);
  g.fillCircle(cx, cy, r * 0.45);
  g.fillStyle(0xc9d1dc);
  g.fillCircle(cx, cy, r * 0.2);
  g.fillStyle(0x5a626e);
  for (let i = 0; i < 6; i++) {
    const a = i * (Math.PI / 3) + 0.3;
    g.fillCircle(cx + Math.cos(a) * r * 0.38, cy + Math.sin(a) * r * 0.38, Math.max(0.7, r * 0.08));
  }
  g.lineStyle(1.5, 0x454d59, 0.9);
  g.arc(cx, cy, r - 0.8, Math.PI * 0.9, Math.PI * 1.5);
}

/**
 * Chrome bar. `vertical` flips the band orientation.
 */
export function chrome(g, x, y, w, h, vertical = false) {
  g.fillStyle(0x59616e);
  g.fillRoundedRect(x, y, w, h, 1.5);
  if (!vertical) {
    g.fillStyle(0x9aa3b2);
    g.fillRect(x + 1, y + 1, w - 2, h * 0.35);
    g.fillStyle(0xd6dde8);
    g.fillRect(x + 1, y + 1, w - 2, h * 0.18);
    g.fillStyle(0x3f4753);
    g.fillRect(x + 1, y + h - h * 0.25, w - 2, h * 0.25);
    g.fillStyle(0xffffff, 0.5);
    g.fillRect(x + 1, y + 0.5, w - 2, 0.8);
  } else {
    g.fillStyle(0x9aa3b2);
    g.fillRect(x + 1, y + 1, w * 0.35, h - 2);
    g.fillStyle(0xd6dde8);
    g.fillRect(x + 1, y + 1, w * 0.18, h - 2);
    g.fillStyle(0x3f4753);
    g.fillRect(x + w - w * 0.25, y + 1, w * 0.25, h - 2);
  }
  g.lineStyle(1, 0x232833, 0.9);
  g.strokeRoundedRect(x + 0.5, y + 0.5, w - 1, h - 1, 1);
}

/** Rivet / bolt head. */
export function rivet(g, x, y, r = 1.2) {
  g.fillStyle(0x2a2f38);
  g.fillCircle(x, y, r);
  g.fillStyle(0x8b93a1, 0.9);
  g.fillCircle(x - r * 0.3, y - r * 0.3, r * 0.45);
}

/**
 * Corrugation / rib lines (vertical), for trailers and containers.
 */
export function ribs(g, x, y, w, h, spacing, color = 0x000000, alpha = 0.18) {
  g.fillStyle(color, alpha);
  for (let tx = x + spacing * 0.5; tx < x + w; tx += spacing) {
    g.fillRect(tx, y + 1, 1.5, h - 2);
  }
}

/** Soft radial glow (three layered circles). */
export function glow(g, cx, cy, r, color, alpha = 0.35) {
  g.fillStyle(color, alpha * 0.35);
  g.fillCircle(cx, cy, r);
  g.fillStyle(color, alpha * 0.55);
  g.fillCircle(cx, cy, r * 0.66);
  g.fillStyle(color, alpha);
  g.fillCircle(cx, cy, r * 0.38);
}

/** Headlight for a top-down vehicle front. */
export function headlight(g, x, y, r = 2.5) {
  // Dark lamp housing, then a tight warm halo, then a crisp lens.
  g.fillStyle(0x11141a, 0.9);
  g.fillCircle(x, y, r + 1);
  glow(g, x, y, r * 1.7, 0xfff3c4, 0.38);
  g.fillStyle(0xfff8e1);
  g.fillCircle(x, y, r);
  g.fillStyle(0xffffff);
  g.fillCircle(x - r * 0.25, y - r * 0.25, r * 0.5);
}

/** Taillight. */
export function taillight(g, x, y, r = 2) {
  // Dark housing + tight red halo so the lamp reads as a fixture, not a smear.
  g.fillStyle(0x11141a, 0.9);
  g.fillCircle(x, y, r + 1);
  glow(g, x, y, r * 1.5, 0xff3b30, 0.32);
  g.fillStyle(0xd81e10);
  g.fillCircle(x, y, r);
  g.fillStyle(0xff8a75);
  g.fillCircle(x - r * 0.3, y - r * 0.3, r * 0.45);
}

/**
 * Points of a 5-point star polygon (outer/inner radius, rotation in rad).
 */
export function starPoints(cx, cy, outer, inner, rot = -Math.PI / 2) {
  const pts = [];
  for (let i = 0; i < 10; i++) {
    const r = i % 2 === 0 ? outer : inner;
    const a = rot + (i * Math.PI) / 5;
    pts.push({ x: cx + Math.cos(a) * r, y: cy + Math.sin(a) * r });
  }
  return pts;
}
