import Phaser from 'phaser';
import BootScene from './scenes/BootScene.js';
import MenuScene from './scenes/MenuScene.js';
import GameScene from './scenes/GameScene.js';
import GameOverScene from './scenes/GameOverScene.js';
import { PlayablesBridge, PlayableAnalytics } from './PlayablesBridge.js';

const config = {
  type: Phaser.AUTO,
  width: 800,
  height: 450,
  parent: 'game',
  backgroundColor: '#111111',
  scale: {
    mode: Phaser.Scale.FIT,
    autoCenter: Phaser.Scale.CENTER_BOTH,
  },
  physics: {
    default: 'arcade',
    arcade: {
      gravity: { y: 0 },
      debug: false,
    },
  },
  scene: [BootScene, MenuScene, GameScene, GameOverScene],
  render: {
    pixelArt: false,
    antialias: true,
  },
};

const game = new Phaser.Game(config);

// Initialize the YouTube Playables bridge & analytics once the game is ready.
game.events.once('ready', () => {
  // The ytgame SDK script (index.html) exposes window.ytgame; outside a
  // Playable environment everything below degrades to no-ops.
  game.playables = new PlayablesBridge(game);

  // Analytics: GA / custom endpoint via env vars, falling back to the legacy
  // window globals used by older deploy scripts.
  const GA_ID = import.meta.env.VITE_GA_MEASUREMENT_ID || (typeof window !== 'undefined' && window.GA_MEASUREMENT_ID) || null;
  const ANALYTICS_ENDPOINT = import.meta.env.VITE_ANALYTICS_ENDPOINT || (typeof window !== 'undefined' && window.ANALYTICS_ENDPOINT) || null;
  game.analytics = new PlayableAnalytics(game.playables, { gaId: GA_ID, customEndpoint: ANALYTICS_ENDPOINT });

  // First frame — idempotent in the bridge; BootScene also calls this while
  // its loading screen is visible.
  game.playables.firstFrameReady();

  // Debug globals — enabled in dev or with ?debug=1 in the URL (e2e scripts).
  const debugEnabled = import.meta.env.DEV || new URLSearchParams(window.location.search).has('debug');
  if (debugEnabled) {
    window.__GAME = game;
    window.__PLAYABLES = game.playables;
    window.__ANALYTICS = game.analytics;
  }

  console.log('Big Rig Wrecker initialized - Playables env:', game.playables.inPlayablesEnv);
});

// Pause / resume.
// In a Playable environment the ytgame SDK owns pause/resume and the Page
// Visibility API must not be used (certification requirement). Standalone,
// we fall back to visibilitychange for an active GameScene only.
if (typeof document !== 'undefined') {
  game.events.once('ready', () => {
    if (game.playables.inPlayablesEnv) {
      // Pause ALL execution; resume only when the SDK says so.
      game.playables.onPause(() => { if (!game.isPaused) game.pause(); });
      game.playables.onResume(() => { if (game.isPaused) game.resume(); });
    } else {
      document.addEventListener('visibilitychange', () => {
        if (document.hidden && game.scene.isActive('GameScene')) {
          const scene = game.scene.getScene('GameScene');
          if (scene.started && !scene.paused) {
            scene.togglePause();
          }
        }
      });
    }
  });
}

export default game;
