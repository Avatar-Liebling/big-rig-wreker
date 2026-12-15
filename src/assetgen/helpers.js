// src/assetgen/helpers.js — shared texture-creation helper for the asset modules.

/**
 * Returns a `makeTexture(key, w, h, drawFn)` function bound to the given scene.
 *
 * Each call creates a temporary graphics object, lets the caller draw into it,
 * bakes the drawing into a texture with the given key, and destroys the
 * graphics object so nothing is left on the scene.
 *
 * Note: if a texture key already exists, the new texture replaces it
 * (Phaser TextureManager behavior) — the asset modules rely on that for
 * duplicate keys.
 */
export function textureFactory(scene) {
  return (key, w, h, drawFn) => {
    const g = scene.make.graphics({ x: 0, y: 0, add: false });
    drawFn(g, w, h);
    g.generateTexture(key, w, h);
    g.destroy();
  };
}
