// regression test — run from anywhere: node tools/tests/routes.js
// M1 ability-gated routes (one per season) + the scroll map. Every route is driven with real key events on
// deterministic frames; each is also tried without the ability it needs, and with Clear Breeze as a cheat.
const GAME_URL = 'file://' + require('path').resolve(__dirname, '../../index.html');
{ const d = require('path').resolve(__dirname, '../../.test-out'); require('fs').mkdirSync(d + '/shots', { recursive: true }); process.chdir(d); }
const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch(); const p = await b.newPage({ viewport: { width: 1280, height: 720 } });
  const errs = []; p.on('pageerror', e => errs.push(e.message + ' ' + (e.stack || '').split('\n')[1]));
  await p.goto(GAME_URL); await p.waitForFunction('typeof GAME !== "undefined" && GAME && GAME.fontsReady');
  await p.keyboard.press('Enter'); await p.waitForTimeout(200);
  await p.evaluate(() => { window.__q = []; window.requestAnimationFrame = f => { window.__q.push(f); return 1; }; });
  await p.waitForTimeout(100);
  await p.evaluate(() => {
    window.__ts = GAME.last || performance.now();
    window.step = n => { for (let i = 0; i < n; i++) { const q = window.__q; window.__q = []; window.__ts += 1000 / 60; q.forEach(f => f(window.__ts)); } };
    window.key = (type, code) => window.dispatchEvent(new KeyboardEvent(type, { code, key: code }));
    window.tap = code => { key('keydown', code); step(1); key('keyup', code); };
    window.releaseAll = () => ['ArrowLeft', 'ArrowRight', 'ArrowDown', 'Space', 'KeyF'].forEach(c => key('keyup', c));
    // lvl, start, guardians beaten (1 = Ink Carp → 飞白), melodies known; enemies are calmed so only geometry is tested
    window.setup = (lvl, x, y, guards, mel = []) => {
      releaseAll(); GAME.menuStack = []; GAME.save.guardians = guards; GAME.save.melodies = mel.slice(); GAME.save.scrolls = [];
      const old = GAME.world;
      if (old && old.def.id === lvl) {   // same scroll: fresh state, reuse the painted layers (painting is slow headless)
        const W = new World(LEVELS[lvl], GAME); W.gfxInk = old.gfxInk; W.gfxColor = old.gfxColor; W.front = old.front; W.bloom = old.bloom;
        GAME.world = W; GAME.setupLevel(lvl, 0);
      } else GAME.loadLevel(lvl, 0);
      GAME.state = 'play'; GAME.dialog = null; GAME.script = null; GAME.pageView = null;
      GAME.world.triggers.forEach(t => t.done = true); GAME.world.enemies.forEach(e => { e.calm = true; e.dead = true; });
      const P = GAME.player; P.x = x; P.y = y; P.vx = P.vy = 0; GAME.snapCam(); step(5);
    };
    window.trace = { minY: 1e9, hurt: 0 };
    const watch = () => { const P = GAME.player; trace.minY = Math.min(trace.minY, P.y); if (GAME.pageView) GAME.pageView = null; };
    const steer = tx => { const P = GAME.player; if (tx == null || Math.abs(P.x - tx) < 5) { key('keyup', 'ArrowLeft'); key('keyup', 'ArrowRight'); } else if (P.x < tx) { key('keyup', 'ArrowLeft'); key('keydown', 'ArrowRight'); } else { key('keyup', 'ArrowRight'); key('keydown', 'ArrowLeft'); } };
    // the thorn patch right under her (inside the down-strike's reach)
    // only the stone she is aiming for counts, and she strikes once over it (or at the last moment before the thorns)
    const thornBelow = tx => { const P = GAME.player; return GAME.world.thorns.find(t => Math.abs(t.x + t.w / 2 - tx) < 40 && P.x > t.x - 24 && P.x < t.x + t.w + 24 && t.y - P.y > 8 && t.y - P.y < 76 && (Math.abs(P.x - tx) < 22 || t.y - P.y < 20)); };
    // bounce along `targets` (x of the next stone, then of the reward): strike down whenever a thorn is below while falling
    // jump is held throughout, as a player would: like a jump, a bounce is cut short when it's let go
    window.bounce = (targets, { jumpAt = null, maxF = 900, keep = false } = {}) => {
      const P = GAME.player; let i = 0, bounces = 0, jumped = jumpAt == null; const log = [];
      if (jumped) key('keydown', 'Space');
      for (let f = 0; f < maxF; f++) {
        steer(targets[Math.min(i, targets.length - 1)]);
        if (!jumped && P.onGround && Math.abs(P.x - jumpAt) < 8) { key('keydown', 'Space'); step(1); jumped = true; watch(); continue; }
        if (jumped && !P.onGround && P.vy > 0 && thornBelow(targets[Math.min(i, targets.length - 1)])) {
          key('keydown', 'ArrowDown'); key('keydown', 'KeyF'); step(1); key('keyup', 'KeyF'); key('keyup', 'ArrowDown'); watch();
          if (P.vy < -400) { bounces++; i++; log.push([Math.round(P.x), Math.round(P.y)]); }
          continue;
        }
        step(1); watch();
        if (i >= targets.length && (keep || P.vy > 0)) break;
        if (jumped && P.onGround && f > 20) break;
      }
      if (!keep) releaseAll();
      return { bounces, x: Math.round(P.x), y: Math.round(P.y), log: log.join(' ') };
    };
    // kick wall to wall up a shaft until she lands on top (move2's climber, without the opening jump)
    window.climb = (maxF, side = -1, jumpIn = false) => {
      const P = GAME.player; let kicks = 0, f = 0;
      if (jumpIn) { key('keydown', 'Space'); step(2); }
      for (let k = 0; k < 60 && P.vy < -60; k++) { key('keydown', side < 0 ? 'ArrowLeft' : 'ArrowRight'); step(1); watch(); }   // ride the rise, jump still held
      key('keyup', 'Space');
      for (; f < maxF; f++) {
        const code = side < 0 ? 'ArrowLeft' : 'ArrowRight', other = side < 0 ? 'ArrowRight' : 'ArrowLeft';
        key('keyup', other); key('keydown', code); step(1); watch();
        if (P.onWall === side || (P.wallT > 0 && P.wallSide === side && P.usedWall !== side)) { tap('Space'); watch(); kicks++; side = -side; }
        if (P.onGround && f > 20) break;
      }
      releaseAll();
      return { kicks, x: Math.round(P.x), y: Math.round(P.y) };
    };
    // Clear Breeze cast instantly at the top of a jump (the cheat each route must resist)
    window.windJump = (glideTo = null, maxF = 600) => {
      const P = GAME.player; key('keydown', 'Space'); step(2);
      for (let f = 0; f < 40 && P.vy < -60; f++) { step(1); watch(); }
      GAME.cast('wind'); let f = 0;
      for (; f < maxF; f++) { steer(glideTo); step(1); watch(); if (P.onGround && f > 10) break; }
      releaseAll(); return { x: Math.round(P.x), y: Math.round(P.y) };
    };
    window.walkTo = (x, maxF = 600) => { const P = GAME.player; for (let f = 0; f < maxF && Math.abs(P.x - x) > 5; f++) { steer(x); step(1); watch(); } releaseAll(); step(4); };
    window.got = i => GAME.save.scrolls.includes(i);
    window.res = (extra = {}) => Object.assign({ minY: Math.round(trace.minY), x: Math.round(GAME.player.x), y: Math.round(GAME.player.y), hp: GAME.player.hp }, extra);
  });
  const R = []; const rec = (name, ok, info) => { R.push(name); console.log((ok ? 'OK   ' : 'FAIL ') + name + ' ' + JSON.stringify(info)); };
  const ONLY = process.env.ONLY;   // e.g. ONLY=summer node tools/tests/routes.js
  const run = async (name, fn, check) => { if (ONLY && !name.startsWith(ONLY)) return; const r = await p.evaluate(fn); rec(name, check(r), r); return r; };
  const shot = async n => { if (ONLY && !n.startsWith(ONLY)) return; await p.evaluate(() => { GAME.snapCam(); step(2); }); await p.screenshot({ path: `shots/route_${n}.png` }); };
  
  // ===== Spring · carp pool: thorn bed under a hanging shaft (needs 飞白; reachable only on a replay after the carp) =====
  await run('spring: bounce + kick → page 30', () => { setup(1, 1380, 600, [1]); trace.minY = 1e9; const a = bounce([1486], { jumpAt: 1400, maxF: 120, keep: true }); const c = climb(700, -1); return res({ a, c, page: got(30) }); }, r => r.page && r.a.bounces >= 1);
  await shot('spring_top');
  await run('spring: no 飞白 → no page', () => { setup(1, 1380, 600, []); trace.minY = 1e9; for (let k = 0; k < 3; k++) { bounce([1486], { jumpAt: 1400, maxF: 120, keep: true }); climb(200, -1); walkTo(1380); } return res({ page: got(30) }); }, r => !r.page && r.minY > 330);
  await run('spring: plain jump can\'t cling', () => { setup(1, 1486, 600, [1]); trace.minY = 1e9; const c = climb(160, -1, true); return res({ c, page: got(30) }); }, r => !r.page && r.c.kicks === 0);
  await run('spring: wind jump (replay) still needs kicks', () => { setup(1, 1486, 600, [], ['water', 'wind']); GAME.world.thorns = GAME.world.thorns.filter(t => t.x !== 1446); trace.minY = 1e9; windJump(1486); return res({ page: got(30) }); }, r => !r.page && r.minY > 100);
  await run('spring: jump + glide off the top can\'t cross the pond', () => { setup(1, 1549, 70, [1]); trace.minY = 1e9; key('keydown', 'ArrowRight'); key('keydown', 'Space'); let f = 0; for (; f < 900 && !(GAME.player.onGround && f > 10); f++) step(1); releaseAll(); return res(); }, r => r.x < 3500);
  await run('spring: walking path still passes under the shaft', () => { setup(1, 1310, 600, []); GAME.player.hp = 5; walkTo(1440); tap('Space'); for (let k = 0; k < 2; k++) { key('keydown', 'ArrowRight'); step(40); } walkTo(1650); return res(); }, r => r.x > 1640 && r.y === 600);

  // ===== Summer · kite peak: zigzag stair of thorn stones (down strike) =====
  await run('summer: five bounces → page 31', () => { setup(2, 860, 600, []); trace.minY = 1e9; const a = bounce([715, 565, 415, 265, 115, 75], { jumpAt: 830, maxF: 900 }); return res({ a, page: got(31) }); }, r => r.page && r.a.bounces >= 5);
  await shot('summer_stair');
  await run('summer: wind jump from the floor → no page', () => { setup(2, 75, 600, [1], ['water', 'wind']); GAME.world.solids = GAME.world.solids.filter(s => !(s.kind === 'rock' && s.x <= 680)); GAME.world.thorns = []; trace.minY = 1e9; windJump(75); return res({ page: got(31) }); }, r => !r.page);
  await run('summer: wind jump off the 490 ledge, glide back → no page', () => { setup(2, 1310, 490, [1], ['water', 'wind']); trace.minY = 1e9; windJump(75); return res({ page: got(31) }); }, r => !r.page);
  await run('summer: bounce, then turn back right: can\'t glide onto the 490 ledge', () => { setup(2, 860, 600, []); const a = bounce([715, 565, 415, 265, 115], { jumpAt: 830, maxF: 900, keep: true });
    GAME.world.solids = GAME.world.solids.filter(s => !(s.kind === 'rock' && s.x <= 680)); GAME.world.thorns = [];   // a perfect flight back over the stones
    const P = GAME.player; key('keyup', 'ArrowLeft'); key('keydown', 'Space'); key('keydown', 'ArrowRight'); for (let f = 0; f < 900 && !(P.onGround && f > 10) && P.y < 900; f++) step(1); releaseAll();
    return res({ a, landedHigh: P.y < 500 && P.x > 1300 }); }, r => !r.landedHigh);

  // ===== Autumn · bell tower: two thorn stones bounce A-Yin up into a high shaft =====
  await run('autumn: bounce ×2 + kick → page 32', () => { setup(5, 540, 600, [1]); trace.minY = 1e9; const a = bounce([405, 246], { jumpAt: 510, maxF: 200, keep: true }); const c = climb(700, -1); return res({ a, c, page: got(32) }); }, r => r.page && r.a.bounces >= 2);
  await shot('autumn_top');
  await run('autumn: no 飞白 → no page', () => { setup(5, 540, 600, []); trace.minY = 1e9; bounce([405, 246], { jumpAt: 510, maxF: 200, keep: true }); climb(300, -1); return res({ page: got(32) }); }, r => !r.page && r.minY > 150);
  await run('autumn: glide off the top stops at the bell gate', () => { setup(5, 309, 70, [1]); trace.minY = 1e9; key('keydown', 'ArrowRight'); key('keydown', 'Space'); let f = 0; for (; f < 900 && !(GAME.player.onGround && f > 10); f++) step(1); releaseAll(); return res(); }, r => r.x < 1100 && r.y === 600);

  // ===== Winter · frozen lake: tall shaft on the shore, then a thorn-stone traverse at its height =====
  await run('winter: kick up + jump off + bounce ×2 → page 33', () => { setup(7, 386, 600, [1]); trace.minY = 1e9; const c = climb(900, -1, true); const a = bounce([575, 775, 830], { jumpAt: GAME.player.x, maxF: 600 }); return res({ c, a, page: got(33) }); }, r => r.page && r.a.bounces >= 2);
  await shot('winter_traverse');
  await run('winter: no 飞白 → no page', () => { setup(7, 386, 600, []); trace.minY = 1e9; climb(300, -1, true); return res({ page: got(33) }); }, r => !r.page && r.minY > 400);
  await run('winter: wind jump into the shaft can\'t top it', () => { setup(7, 386, 600, [], ['water', 'wind', 'mountain', 'moon']); trace.minY = 1e9; windJump(386); return res({ page: got(33) }); }, r => !r.page && r.minY > 120);
  await run('winter: wind jump under the page → no page', () => { setup(7, 830, 600, [1], ['water', 'wind', 'mountain', 'moon']); trace.minY = 1e9; windJump(830); return res({ page: got(33) }); }, r => !r.page);
  await run('winter: from the page, a glide right ends in the lake', () => { setup(7, 386, 600, [1]); climb(900, -1, true); bounce([575, 775, 3000], { jumpAt: GAME.player.x, maxF: 900 }); return res({ crossed: GAME.player.x > 2100 && GAME.player.y <= 600 }); }, r => !r.crossed);

  // ===== The map: fog of war, persistence, markers, open/close by key =====
  await run('map: fog reveals as she walks and is saved', () => {
    GAME.save.map = {}; setup(1, 200, 600, [1]); walkTo(1300, 900); step(300);
    const def = LEVELS[1], saved = JSON.parse(localStorage.getItem('xianwai_save_v1')).map;
    return { near: MapFog.has(GAME, def, 800, 560), far: MapFog.has(GAME, def, 6000, 560), saved: !!(saved && saved[1] && saved[1].f.length > 10) };
  }, r => r.near && !r.far && r.saved);
  await run('map: M opens, arrows pan, M closes', () => {
    tap('KeyM'); step(2); const m = GAME.menuStack[GAME.menuStack.length - 1], open = m && m.type === 'map', ox0 = m.ox;
    key('keydown', 'ArrowRight'); step(40); key('keyup', 'ArrowRight'); step(30); const ox1 = m.ox;
    tap('KeyM'); step(2); return { open, panned: Math.round(ox1 - ox0), closed: !GAME.menuStack.length };
  }, r => r.open && r.panned > 100 && r.closed);
  await run('map: opens from the Archive (C, then M) and closes back to it', () => {
    tap('KeyC'); step(2); const a = GAME.menuStack.map(m => m.type).join(); tap('KeyM'); step(2); const b2 = GAME.menuStack.map(m => m.type).join();
    tap('Escape'); step(2); const c = GAME.menuStack.map(m => m.type).join(); tap('Escape'); step(2); return { a, b: b2, c, d: GAME.menuStack.length };
  }, r => r.a === 'codex' && r.b === 'codex,map' && r.c === 'codex' && r.d === 0);
  // screenshot: carp pool half explored, one page found
  if (!ONLY) await p.evaluate(() => { setup(1, 200, 600, [1]); GAME.save.map = {}; GAME.save.scrolls = [30]; walkTo(3300, 1600); GAME.world.cps[1].lit = true; step(4); tap('KeyM'); step(3); });
  if (!ONLY) { await p.screenshot({ path: 'shots/route_map_carp.png' }); await p.evaluate(() => { tap('Escape'); step(2); }); }
  // touch: tapping the codex map entry opens it; a drag pans it
  await run('map: tap entry in the Archive, drag to pan', () => {
    GAME.openMenu('codex'); GAME.uiTap(200, 120); const open = GAME.menuStack[GAME.menuStack.length - 1].type === 'map';
    const m = GAME.menuStack[GAME.menuStack.length - 1], ox0 = m.ox, cv = GAME.cv;
    cv.dispatchEvent(new PointerEvent('pointerdown', { pointerId: 7, clientX: 700, clientY: 400, bubbles: true }));
    window.dispatchEvent(new PointerEvent('pointermove', { pointerId: 7, clientX: 500, clientY: 400 }));
    window.dispatchEvent(new PointerEvent('pointerup', { pointerId: 7, clientX: 500, clientY: 400 }));
    const ox1 = m.ox; GAME.menuStack = []; return { open, dragged: Math.round(ox1 - ox0) };
  }, r => r.open && r.dragged > 100);

  console.log(`${R.length} checks`); console.log(errs.join('\n') || 'no errors'); await b.close();
})();
