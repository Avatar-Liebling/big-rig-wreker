/**
 * YouTube Playables bridge — wraps the official ytgame SDK.
 *
 * Docs:      https://developers.google.com/youtube/gaming/playables/reference/sdk
 * Cert reqs: https://developers.google.com/youtube/gaming/playables/certification/requirements_integration
 *
 * The SDK script (https://youtube.com/game_api/v1) is loaded in index.html as a
 * blocking <script> before any game code and exposes `window.ytgame`. When the
 * game runs outside a Playable environment (local dev, standalone embeds) every
 * method here degrades to a safe no-op.
 */

export class PlayablesBridge {
  constructor(game) {
    this.game = game;
    this._firstFrameSent = false;
  }

  /** The SDK global, or null when the script failed to load. */
  get sdk() {
    return (typeof window !== 'undefined' && window.ytgame) || null;
  }

  /** True when running inside a YouTube Playable iframe. */
  get inPlayablesEnv() {
    const yt = this.sdk;
    return !!(yt && yt.IN_PLAYABLES_ENV);
  }

  // ─── Lifecycle (required by certification) ──────────────────────

  /**
   * Signal that the first frame is ready. Must be called while a loading
   * screen is still visible. Idempotent — safe to call from both main.js
   * and BootScene regardless of boot ordering.
   */
  firstFrameReady() {
    if (this._firstFrameSent) return;
    const yt = this.sdk;
    if (!yt || !this.inPlayablesEnv) return;
    try {
      yt.game.firstFrameReady();
      this._firstFrameSent = true;
    } catch (e) {
      console.warn('Playables: firstFrameReady failed', e);
    }
  }

  /** Signal that the game is fully ready for interaction (main menu). */
  gameReady() {
    const yt = this.sdk;
    if (!yt || !this.inPlayablesEnv) return;
    try {
      yt.game.gameReady();
    } catch (e) {
      console.warn('Playables: gameReady failed', e);
    }
  }

  // ─── Engagement ────────────────────────────────────────────────

  /**
   * Report a score to YouTube. The highest value sent is what shows in the
   * Playable UI, so it must match the in-game high-score display.
   */
  sendScore(value) {
    const yt = this.sdk;
    if (!yt || !this.inPlayablesEnv) return;
    try {
      yt.engagement.sendScore({ value: Math.floor(Number(value) || 0) });
    } catch (e) {
      console.warn('Playables: sendScore failed', e);
    }
  }

  // ─── System: audio & pause/resume ──────────────────────────────

  /** Whether the user has audio enabled in the Playable UI. */
  isAudioEnabled() {
    const yt = this.sdk;
    if (!yt || !this.inPlayablesEnv) return true;
    try {
      return !!yt.system.isAudioEnabled();
    } catch (e) {
      console.warn('Playables: isAudioEnabled failed', e);
      return true;
    }
  }

  /** Subscribe to audio enable/disable changes. cb(enabled: boolean). */
  onAudioEnabledChange(cb) {
    const yt = this.sdk;
    if (!yt || !this.inPlayablesEnv) return;
    try {
      yt.system.onAudioEnabledChange((enabled) => cb(!!enabled));
    } catch (e) {
      console.warn('Playables: onAudioEnabledChange failed', e);
    }
  }

  /** Subscribe to Playable pause. All execution must stop while paused. */
  onPause(cb) {
    const yt = this.sdk;
    if (!yt || !this.inPlayablesEnv) return;
    try {
      yt.system.onPause(() => cb());
    } catch (e) {
      console.warn('Playables: onPause failed', e);
    }
  }

  /** Subscribe to Playable resume. */
  onResume(cb) {
    const yt = this.sdk;
    if (!yt || !this.inPlayablesEnv) return;
    try {
      yt.system.onResume(() => cb());
    } catch (e) {
      console.warn('Playables: onResume failed', e);
    }
  }

  // ─── Compat surface for legacy postMessage callers ─────────────

  /** @returns {boolean} whether we're inside a Playable iframe. */
  getIsPlayable() {
    return this.inPlayablesEnv;
  }

  startGameplay() {}

  updateScore(score) {
    this.sendScore(score);
  }

  endGameplay(score = 0, metadata = {}) {
    this.sendScore(score);
    if (typeof console !== 'undefined' && console.debug) {
      console.debug('Playables: gameplay ended', metadata || {});
    }
  }

  reportEvent(eventName, data = {}) {
    if (typeof console !== 'undefined' && console.debug) {
      console.debug(`Playables event: ${eventName}`, data);
    }
  }
}

/**
 * Analytics — Google Analytics + optional custom endpoint.
 * Config comes from Vite env vars with fallback to the legacy window globals,
 * so existing deploy scripts keep working unchanged.
 */
export class PlayableAnalytics {
  constructor(playables, options = {}) {
    this.playables = playables;
    this.gaId = options.gaId || null;
    this.customEndpoint = options.customEndpoint || null;
    this.sessionId = 'sid_' + Math.random().toString(36).slice(2) + Date.now().toString(36);
    this._initGA();
  }

  _initGA() {
    if (!this.gaId) return;
    if (window.gtag) return;
    window.dataLayer = window.dataLayer || [];
    window.gtag = function gtag() { dataLayer.push(arguments); };
    window.gtag('js', new Date());
    window.gtag('config', this.gaId, {
      send_page_view: false,
      custom_map: { session_id: 'session_id' }
    });
    // Load GA script
    const script = document.createElement('script');
    script.async = true;
    script.src = `https://www.googletagmanager.com/gtag/js?id=${this.gaId}`;
    document.head.appendChild(script);
  }

  _sendGA(eventName, params = {}) {
    if (!this.gaId || !window.gtag) return;
    window.gtag('event', eventName, {
      session_id: this.sessionId,
      ...params
    });
  }

  _sendCustom(eventName, data) {
    if (!this.customEndpoint) return;
    fetch(this.customEndpoint, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ event: eventName, sessionId: this.sessionId, timestamp: Date.now(), ...data }),
      keepalive: true
    }).catch(() => { /* ignore */ });
  }

  track(eventName, data = {}) {
    this._sendGA(eventName, data);
    this._sendCustom(eventName, data);
  }

  // Convenience methods (kept for existing call sites in GameScene/GameOverScene)
  trackGameStart(mode = 'normal') {
    this.track('game_start', { mode });
  }

  trackGameEnd(score, metadata = {}) {
    this.track('game_end', { score, ...metadata });
    if (this.playables) this.playables.sendScore(score);
  }

  trackScore(score) {
    this.track('score_update', { score });
    if (this.playables) this.playables.updateScore(score);
  }

  trackWreck(type, points, combo) {
    this.track('car_wrecked', { type, points, combo });
  }

  trackPowerup(type) {
    this.track('powerup_collected', { type });
  }

  trackLevelUp(level) {
    this.track('level_up', { level });
  }

  trackError(error, context = {}) {
    this.track('error', { message: error.message || String(error), ...context });
  }
}
