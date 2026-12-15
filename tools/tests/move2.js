// regression test — run from anywhere: node tools/tests/move2.js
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
    window.setup = (lvl, x, y, guards) => { GAME.save.guardians = guards; GAME.loadLevel(lvl, 0); GAME.state = 'play'; GAME.dialog = null; GAME.world.triggers.forEach(t => t.done = true); const P = GAME.player; P.x = x; P.y = y; P.vx = P.vy = 0; GAME.snapCam(); };
    // climb a shaft: jump in, then press toward a wall, kick when sliding, switch sides
    window.climb = (maxF) => {
      const P = GAME.player; let side = -1, minY = P.y, f = 0, kicks = 0;
      key('keydown', 'Space'); step(2); key('keyup', 'Space');
      for (; f < maxF; f++) {
        const code = side < 0 ? 'ArrowLeft' : 'ArrowRight', other = side < 0 ? 'ArrowRight' : 'ArrowLeft';
        key('keyup', other); key('keydown', code); step(1);
        if (P.onWall === side || (P.wallT > 0 && P.wallSide === side && P.usedWall !== side)) { key('keydown', 'Space'); step(1); key('keyup', 'Space'); kicks++; side = -side; }
        minY = Math.min(minY, P.y);
        if (P.onGround && f > 30 && P.y < 300) break;
      }
      key('keyup', 'ArrowLeft'); key('keyup', 'ArrowRight');
      return { minY: Math.round(minY), endY: Math.round(P.y), ground: P.onGround, kicks, f };
    };
  });
  const out = {};
  // 1) spitters snap to ground
  out.spit = await p.evaluate(() => { const r = []; for (let l = 0; l < 9; l++) { GAME.loadLevel(l, 0); GAME.world.update(1 / 60); for (const e of GAME.world.enemies) if (e.type === 'spit') r.push([l, e.x, Math.round(e.y), GAME.world.neighborTop(e.x)]); } return r; });
  // 2) shaft in level 0: with and without 飞白
  for (const [name, g] of [['noWall', []], ['wall', [1]]]) {
    await p.evaluate(g => setup(0, 1680, 560, g), g); await p.evaluate(() => step(10));
    out[name] = await p.evaluate(() => { const r = climb(600); r.page28 = GAME.save.scrolls.includes(28); return r; });
  }
  await p.evaluate(() => setup(2, 5960, 600, [1])); await p.evaluate(() => step(10));
  out.lvl2 = await p.evaluate(() => { const r = climb(600); r.page29 = GAME.save.scrolls.includes(29); return r; });
  // 3) lone cliff wall must NOT be climbable: level 0 step at x=1000 (ground 600 → 520)
  await p.evaluate(() => setup(0, 900, 600, [1])); await p.evaluate(() => step(10));
  out.loneWall = await p.evaluate(() => { const P = GAME.player; key('keydown', 'ArrowRight'); let minY = P.y; for (let i = 0; i < 240; i++) { if (i % 20 === 0) { key('keydown', 'Space'); step(1); key('keyup', 'Space'); } else step(1); minY = Math.min(minY, P.y); if (P.x > 1010) break; } key('keyup', 'ArrowRight'); return { x: Math.round(P.x), y: Math.round(P.y), minY: Math.round(minY) }; });
  // 4) pogo: fall onto a wisp, press down + F
  await p.evaluate(() => { setup(0, 700, 300, []); const W = GAME.world; W.enemies.length = 0; W.enemies.push({ type: 'wisp', x: 700, y: 520, x0: 700, y0: 520, r: 15, seq: [2], prog: 0, ph: 0, range: 0, dying: 0, face: -1, calm: true }); });
  out.pogo = await p.evaluate(() => { const P = GAME.player; for (let i = 0; i < 60 && P.y < 470; i++) step(1); const y0 = Math.round(P.y); key('keydown', 'ArrowDown'); key('keydown', 'KeyF'); step(1); key('keyup', 'KeyF'); key('keyup', 'ArrowDown'); step(2); return { atY: y0, vy: Math.round(P.vy), hp: P.hp, stun: +(GAME.world.enemies[0].stun || 0).toFixed(2) }; });
  // 5) spitter fires; ink hurts; parry stuns it
  await p.evaluate(() => { setup(0, 900, 600, []); const W = GAME.world; W.enemies.length = 0; W.enemies.push({ type: 'spit', x: 1300, y: 500, x0: 1300, y0: 500, r: 22, seq: [1, 4], prog: 0, ph: 0, range: 0, dying: 0, face: -1, cd: .2 }); GAME.save.spitHint = false; });
  out.spitFire = await p.evaluate(() => { const W = GAME.world, P = GAME.player, hp = P.hp; let shots = 0; for (let i = 0; i < 200; i++) { step(1); if (W.projs.length) shots = Math.max(shots, W.projs.length); } return { y: Math.round(W.enemies[0].y), shots, hpLost: hp - P.hp, toast: GAME.toasts.map(t => t.text.slice(0, 8)) }; });
  await p.evaluate(() => { GAME.player.hp = 5; GAME.player.inv = 0; GAME.world.enemies[0].cd = .1; GAME.world.enemies[0].stun = 0; });
  out.parry = await p.evaluate(() => { const W = GAME.world, P = GAME.player; let swung = false, stun = 0; for (let i = 0; i < 400; i++) { step(1); const b = W.projs.find(q => !q.mine); if (!swung && b && Math.abs(b.x - P.x) < 70 && Math.abs(b.y - (P.y - 36)) < 60) { P.facing = 1; key('keydown', 'KeyF'); step(1); key('keyup', 'KeyF'); swung = true; } stun = Math.max(stun, W.enemies[0].stun || 0); if (swung && stun > 1) break; } return { swung, maxStun: +stun.toFixed(2), hp: P.hp }; });
  console.log(JSON.stringify(out, null, 1)); console.log(errs.join('\n') || 'no errors'); await b.close();
})();
