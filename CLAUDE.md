# 弦外 Beyond the Strings — working agreement for every session

An original ink-wash musical puzzle-platformer (Steam target, also playable on the web via GitHub Pages).
Read `STUDIO.md` for roles, file ownership and the current milestone, and `STORY.md` for the story canon.

## Tech
- Plain JavaScript classic scripts, no bundler, no framework. Open `index.html` directly (file://) — it must keep working that way and inside Electron (`electron/`).
- Canvas 2D at a fixed 1280×720 logical view (`VW`/`VH`), letterboxed. The heroine is rendered in 3D by `js/hero3d.js` (three.js r159, vendored in `js/vendor/`), driven by the 2D skeleton in `js/rig.js`; 2D fallback without WebGL.
- Script order is in `index.html`. Globals are shared across files (e.g. `GAME`, `SND`, `STR`, `tr()`, `brush()`, `blob()`, `ink()`, `rgba()`, `PAL`, `clamp`, `lerp`, `TAU`).
- Map of the code: `game.js` (state machine, input, play loop, HUD, menus), `world.js` (level runtime, enemies AI, prerendered scenery), `levels.js` (level data via the `LB` builder), `player.js` (movement), `rig.js` / `hero3d.js` (heroine), `enemies.js` / `paint2.js` (creature art), `paint.js` / `arch.js` (scenery & buildings), `guardian.js` / `boss.js` (set-piece fights), `cutscene.js`, `story.js` / `i18n.js` (all text), `audio.js` (everything you hear — all synthesized with Web Audio), `fx.js` (particles), `touch.js` (mobile controls).

## Rules
- Original work only. Hollow Knight (or any game) is a quality bar, never something to copy: no names, characters, art, music, levels or look from existing games.
- All player-facing text is bilingual: `{ zh: '…', en: '…' }`, shown with `tr()`. Put NEW strings in your own module with `Object.assign(STR, { … })` rather than editing the shared `STR` block in `i18n.js` (avoids merge conflicts).
- Fonts are subset to the characters actually used. After adding any new Chinese text run `tools/get_font_sources.sh` locally to see it render — but **do not commit `css/fonts.css`** (`git checkout css/fonts.css` before committing); the producer rebuilds it after merging.
- Must stay smooth on phones: no per-frame allocation storms, cache gradients/sprites, prerender static art (see `World.prerender`). Respect the touch controls (`touch.js`) when adding inputs.
- No network assets at runtime; everything ships in the repo.
- Never put model identifiers in commits, code or docs.

## Testing
- Playwright + Chromium are preinstalled. Regression tests live in `tools/tests/` and run from anywhere: `node tools/tests/smoke9.js` etc. `tools/tests/run_all.sh` runs everything (~15 min). Screenshots go to `.test-out/shots/` (git-ignored).
- For 3D in headless Chromium launch with `args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader']`.
- Deterministic frames: replace `window.requestAnimationFrame` with a queue and call the callbacks with fake timestamps (see `tools/tests/move2.js`), so you can step exact frames, press keys between them and screenshot.
- Look at your work: take screenshots of anything visual and inspect them before calling it done.
- Before handing off: run the tests that touch your area plus `smoke9.js`, and report exact results (pass/fail lines), not impressions.

## Git
- Work only on the branch you were assigned (`studio/<area>`). Small, focused commits. Never push to `main` — the producer session reviews, merges, runs the full suite and deploys.
- Rebase on `origin/main` before your final push if main has moved.
