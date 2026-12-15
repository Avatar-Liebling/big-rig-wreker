# Big Rig Wrecker

A fast-paced semi‑truck arcade game built with **Phaser 3** and **Vite**, designed to ship as a **YouTube Playable**.

Live: https://big-rig-wrecker.onrender.com

## Project structure

```
big-rig-wrecker/
├─ index.html            # Entry point — loads the YouTube Playables SDK before game code
├─ vite.config.js        # Vite config (static build)
├─ render.yaml           # Render.com deploy config (static service)
├─ make-public-for-deploy.bat
├─ make-private-after-deploy.bat
├─ toggle-repo-visibility.ps1
├─ tests/
│  ├─ unit/              # Vitest unit tests (src/utils)
│  └─ test-*.js          # Playwright e2e scripts (run against `vite preview`)
└─ src/
   ├─ main.js            # Game bootstrap, SDK pause/resume, ?debug=1 hooks
   ├─ PlayablesBridge.js # YouTube Playables SDK wrapper
   ├─ AudioManager.js
   ├─ constants.js       # Shared tuning constants
   ├─ scenes/
   │  ├─ BootScene.js    # Asset generation + loading bar
   │  ├─ MenuScene.js
   │  ├─ GameScene.js    # Gameplay orchestration (delegates to systems)
   │  └─ GameOverScene.js
   ├─ systems/
   │  ├─ Hud.js          # HUD / speedometer / score display
   │  ├─ Spawner.js      # Traffic, police, coins, obstacles, boss spawning
   │  ├─ BossAI.js       # Boss truck behavior + defeat sequence
   │  └─ CollisionSystem.js  # Collision resolution + scoring
   ├─ assetgen/         # Procedural texture generation (split by domain)
   │  ├─ index.js
   │  ├─ helpers.js
   │  ├─ vehicles.js
   │  ├─ environment.js
   │  ├─ effects.js
   │  └─ ui.js
   └─ utils/
      ├─ seededRandom.js # Deterministic Park–Miller LCG
      ├─ dailyGoals.js   # Daily challenge goals (seeded by date)
      └─ scoring.js      # Scoring rules, combo, level, milestones
```

## Architecture

- **Scenes** (`src/scenes/`) own the Phaser lifecycle. `GameScene` orchestrates gameplay but delegates all per-frame concerns to four **systems** (`src/systems/`): `Hud`, `Spawner`, `BossAI`, and `CollisionSystem`. Each system receives the scene in its constructor and is called through thin delegator methods on the scene, so existing e2e scripts (`tests/test-*.js`) keep working against the same scene API.
- **Asset generation** (`src/assetgen/`) draws every texture procedurally (no image files). `BootScene` runs it behind an honest, progress-driven loading bar.
- **Utils** (`src/utils/`) are pure ESM modules with no Phaser dependency, so they are directly unit-testable:
  - `seededRandom.js` — `createRng(seed)`, deterministic Park–Miller LCG returning `[0, 1)`.
  - `dailyGoals.js` — `getDailySeed(date)` → `YYYYMMDD`, `generateDailyGoals(seed)` → 3 daily challenge goals (fair: same seed for everyone on a given day).
  - `scoring.js` — scoring rules: `levelForScore`, `wreckPoints`, `distanceScore`, `nextCombo`, plus all scoring constants (level size, combo cap, point values, milestones).
- **Constants** (`src/constants.js`) — shared tuning values used across scene and systems.

## YouTube Playables SDK integration

- **Blocking SDK script.** `index.html` loads `https://youtube.com/game_api/v1` as a **blocking** `<script>` before any game code, as required by the [Playables SDK reference](https://developers.google.com/youtube/gaming/playables/reference/sdk). Outside a Playable environment the SDK is a no-op, so the game also runs standalone in a normal browser.
- **`PlayablesBridge`** (`src/PlayablesBridge.js`) wraps the SDK: `sendScore(value)`, `endGameplay(score, metadata)`, `getIsPlayable()`, `onPause`/`onResume`, and `PlayableAnalytics` (`trackGameEnd`, …). Every call degrades to a no-op outside the Playables environment, so the game never crashes in a plain browser tab.
- **Score reporting.** The final score is sent to the SDK automatically on game over (`GameOverScene.sendScore`), and `PlayableAnalytics.trackGameEnd` also reports it during gameplay. The SDK surfaces the highest value sent — no manual "share score" UI is needed.
- **Pause/resume.** The **Page Visibility API is forbidden in the Playables environment**, so `main.js` only uses `visibilitychange` in standalone mode; inside a Playable it uses the SDK's `onPause`/`onResume` callbacks to pause/resume the Phaser game.
- **Cloud save.** Exempt: this is a start-over-each-session arcade game, so no cloud save is required.

## Running locally

```bash
npm install
npm run dev        # http://localhost:5173
```

Arrow keys or WASD to steer, ESC to pause. `npm run build` outputs a static site to `dist/` (`npm run preview` serves it).

## Testing

```bash
npm test           # vitest run — unit tests in tests/unit/
npm run test:watch
```

- **Unit tests** (`tests/unit/`, Vitest) cover the pure `src/utils` modules: RNG determinism and bounds, daily-goal generation (seed encoding, goal count, types, target ranges), and scoring rules (levels, wreck points, distance score, combo cap, constants).
- **E2E tests** (`tests/test-*.js`, Playwright) run against the built app served by `vite preview` (or `vite dev`). They drive the game through `window.__GAME`.

### `?debug=1` hooks

Append `?debug=1` to any URL (or use the Vite dev server, which is always DEV) to expose debug globals on `window`:

- `__GAME` — the `Phaser.Game` instance (use `__GAME.scene.getScene('Key').isActive()` to inspect scenes; `game.sceneList` does not exist in Phaser 3.90)
- `__PLAYABLES` — the `PlayablesBridge` instance
- `__ANALYTICS` — the `PlayableAnalytics` instance

Example: `http://localhost:4173/?debug=1`, then `node tests/test-body-sync.js`-style scripts can assert on game state.

## Deploying

The game is deployed as a **static site** — two paths are configured:

- **Render.com** — `render.yaml` (`npm ci && npm run build`, publish `./dist`). This is the live URL: https://big-rig-wrecker.onrender.com
- **GitHub Pages** — `.github/workflows/pages.yml` builds and deploys `dist/` to GitHub Pages on push to `main` (or manually via `workflow_dispatch`).

### Repo visibility toggle

The GitHub repo is normally **private**. The deploy flow that needs a public repo is scripted:

1. `make-public-for-deploy.bat` — makes the repo public (for deployment).
2. Deploy.
3. `make-private-after-deploy.bat` — makes the repo private again.

Both `.bat` files call `toggle-repo-visibility.ps1`, which PATCHes `https://api.github.com/repos/Avatar-Liebling/big-rig-wreker` with the GitHub API. Parameters: `-Action Public|Private` (required), optional `-Token` (GitHub PAT with repo admin scope), `-Owner`, `-Repo`.

### YouTube Studio

1. Host the `dist/` build at a public HTTPS URL (Render does this via `render.yaml`).
2. In **YouTube Studio → Monetization → Playables**, provide the HTTPS URL of the hosted `index.html`.
3. YouTube validates the page (fast load, no disallowed APIs, correct dimensions).
4. Enable monetization options and publish — the game appears as an interactive overlay in videos.

## License

MIT — feel free to modify and publish.
