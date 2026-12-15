// regression test — run from anywhere: node tools/tests/reach2.js
const GAME_URL = 'file://' + require('path').resolve(__dirname, '../../index.html');
{ const d = require('path').resolve(__dirname, '../../.test-out'); require('fs').mkdirSync(d + '/shots', { recursive: true }); process.chdir(d); }
const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch(); const p = await b.newPage();
  p.on('pageerror', e => console.log('PAGEERR ' + e.message));
  await p.goto(GAME_URL); await p.waitForTimeout(1000);
  const res = await p.evaluate(() => {
    const out = [];
    // scenario: [name, chapter, setup(W,P), program: array of [frames, buttons[], action?]]
    function run(name, ch, sx, sy, plan, setup, check) {
      const W = new World(LEVELS[ch], GAME); GAME.world = W; GAME.boss = null;
      const P = new Player(sx, sy); P.game = GAME; GAME.player = P;
      setup && setup(W, P);
      let held = new Set(), prev = new Set();
      const inp = { down: b => held.has(b), pressed: b => held.has(b) && !prev.has(b) };
      const dt = 1 / 120; let minY = 1e9;
      for (const seg of plan) {
        if (seg.act) seg.act(W, P);
        if (seg.wait) { for (let f = 0; f < 2400 && !seg.wait(W, P); f++) { W.update(dt); P.update(dt, { down: () => false, pressed: () => false }, W, false); } }
        for (let f = 0; f < (seg.f || 160); f++) {
          prev = new Set(held); held = new Set();
          if (seg.jump && f >= 2 && f < (seg.hold || 400)) held.add('jump');
          if (seg.toF) seg.to = seg.toF(W);
          if (seg.to !== undefined && Math.abs(P.x - seg.to) > 4) held.add(P.x < seg.to ? 'right' : 'left');
          W.update(dt); P.update(dt, inp, W, false); minY = Math.min(minY, P.y);
          if (P.y > W.h + 80) break;
          if (seg.until && f > 14 && P.onGround && Math.abs(P.vy) < 1 && Math.abs(P.x - seg.to) < 8) break;
        }
      }
      out.push([name, Math.round(P.x), Math.round(P.y), check(P, W) ? 'OK' : 'FAIL', 'minY', Math.round(minY)]);
    }
    const wind = (W, P) => { GAME.cast('wind'); };
    const S = (k) => [k];
    GAME.save.melodies = ['water', 'wind', 'mountain', 'moon'];
    GAME.fx = GAME.fx; 
    const J = (to, o = {}) => Object.assign({ jump: true, to, until: true, f: 400 }, o);
    const M = (to) => ({ to, f: 200, until: false });
    run('c0 step up to 520', 0, 950, 600, [J(1060)], null, P => Math.abs(P.y - 520) < 3);
    run('c0 pit 1420', 0, 1400, 520, [J(1620)], null, P => Math.abs(P.y - 560) < 3);
    run('c0 rocks', 0, 2200, 560, [J(2290), J(2450)], null, P => Math.abs(P.y - 390) < 3);
    run('c0 glide gap', 0, 2570, 560, [J(2960)], null, P => Math.abs(P.y - 640) < 3);
    run('c0 bank->lotus', 0, 3390, 640, [{ act: W => { W.waters[0].isHigh = true; W.waters[0].y = 652; W.update(.01); }, f: 1 }, J(3520)], null, P => P.y < 660);
    run('c0 lotus chain', 0, 3520, 649, [{ act: W => { W.waters[0].isHigh = true; W.waters[0].y = 652; W.update(.01); }, f: 1 }, J(3760), J(3880), J(4000), J(4240), J(4470), J(4600)], null, P => Math.abs(P.y - 640) < 3 && P.x > 4560);
    run('c0 rock 360', 0, 5530, 470, [J(5650)], null, P => Math.abs(P.y - 360) < 3);
    run('c1 bank->lotus', 2, 880, 600, [{ act: W => { W.waters[0].isHigh = true; W.waters[0].y = 612; W.update(.01); }, f: 1 }, J(1180)], null, P => P.y < 620);
    run('c1 pond->ledge', 2, 1180, 609, [{ act: W => { W.waters[0].isHigh = true; W.waters[0].y = 612; W.update(.01); }, f: 1 }, J(1340)], null, P => Math.abs(P.y - 490) < 3);
    run('c1 wind cliff', 2, 2770, 600, [{ act: wind, f: 1 }, { to: 2900, f: 200 }], null, P => Math.abs(P.y - 340) < 3);
    run('c1 chasm wind', 2, 4540, 640, [{ act: wind, f: 1 }, { to: 5150, jump: true, f: 600, until: true }], null, P => Math.abs(P.y - 640) < 3 && P.x > 5070);
    run('c1 chasm rock', 2, 4540, 640, [{ act: wind, f: 1 }, { to: 4810, jump: true, f: 600, until: true }], null, P => Math.abs(P.y - 420) < 3);
    run('c2 wind 380', 4, 1180, 600, [{ act: wind, f: 1 }, { to: 1300, f: 200 }], null, P => Math.abs(P.y - 380) < 3);
    run('c2 pillars stairs', 4, 2760, 600, [{ act: W => W.pillars.forEach(p => { if (p.x < 3000) { p.raised = true; p.h = p.hi; } }), f: 1 }, J(2845), J(2950), J(3050)], null, P => Math.abs(P.y - 300) < 3);
    run('c2 chasm pillars', 4, 3780, 300, [{ act: W => W.pillars.forEach(p => { if (p.x > 3900 && p.x < 4300) { p.raised = true; p.h = p.hi; } }), f: 1 }, J(3995), J(4195), J(4450)], null, P => P.x > 4400 && Math.abs(P.y - 320) < 3);
    run('c2 page rock (ride pillar)', 4, 5740, 520, [{ f: 20 }, { act: () => GAME.cast('mountain'), f: 200 }, J(5850)], null, P => Math.abs(P.y - 180) < 3);
    run('c1 ride lotus up', 2, 1180, 600, [{ to: 1180, f: 200 }, { act: () => GAME.cast('water'), f: 400 }, J(1340)], null, P => Math.abs(P.y - 490) < 3);
    run('c3 ride pillar', 6, 1335, 600, [{ f: 20 }, { act: () => GAME.cast('mountain'), f: 200 }, J(1450)], null, P => Math.abs(P.y - 400) < 3);
    run('c3 pillar->ridge', 6, 1230, 600, [{ act: W => { const p = W.pillars[0]; p.raised = true; p.h = p.hi; }, f: 1 }, J(1335), J(1450)], null, P => Math.abs(P.y - 400) < 3);
    run('c3 hidden chasm', 6, 2390, 400, [{ act: W => { W.moonT = 99; W.hidden.forEach(h => h.vis = 1); }, f: 1 }, J(2580), J(2810), J(3040), J(3240), J(3360)], null, P => P.x > 3300 && Math.abs(P.y - 420) < 3);
    run('c3 hidden page', 6, 2810, 420, [{ act: W => { W.moonT = 99; W.hidden.forEach(h => h.vis = 1); }, f: 1 }, { act: wind, f: 1 }, { to: 2900, jump: true, f: 500, until: true }], null, P => Math.abs(P.y - 270) < 3);
    run('c3 floes', 6, 4190, 420, [{ act: W => { W.waters[0].isHigh = true; W.waters[0].y = 432; W.fogs.forEach(f => { f.cleared = true; f.alpha = 0; }); W.update(.01); }, f: 1 }, J(4310), J(4520), J(4720), J(4850)], null, P => P.x > 4800 && Math.abs(P.y - 420) < 3);
    run('c3 final climb', 6, 5050, 420, [{ act: W => { W.moonT = 99; W.hidden.forEach(h => h.vis = 1); const p = W.pillars[1]; p.raised = true; p.h = p.hi; }, f: 1 }, J(5140), J(5280), J(5450)], null, P => Math.abs(P.y - 160) < 3);
    run('c4 lotus', 8, 680, 600, [{ act: W => { W.waters[0].isHigh = true; W.waters[0].y = 612; W.update(.01); }, f: 1 }, J(900), J(1150)], null, P => P.x > 1100 && Math.abs(P.y - 600) < 3);
    run('c4 wind cliff', 8, 1470, 600, [{ act: wind, f: 1 }, { to: 1600, f: 200 }], null, P => Math.abs(P.y - 340) < 3);
    run('c4 hidden', 8, 1990, 340, [{ act: W => { W.moonT = 99; W.hidden.forEach(h => h.vis = 1); }, f: 1 }, J(2135), J(2315), J(2500)], null, P => P.x > 2450 && Math.abs(P.y - 600) < 3);
    const strOn = W => W.strings.forEach(q => q.on = 999);
    const drOn = W => W.drafts.forEach(d => d.on = 999);
    const moonOn = W => { W.moonT = 999; W.hidden.forEach(h => h.vis = 1); };
    const C = (i, o = {}) => Object.assign({ jump: true, toF: W => W.clouds[i].x + W.clouds[i].w / 2, until: true, f: 400 }, o);
    const cl = (i, lo, hi) => ({ wait: W => { const c = W.clouds[i]; return c.x > lo && c.x < hi; } });
    const pondHi = i => W => { W.waters[i].isHigh = true; W.waters[i].y = W.waters[i].high; W.update(.01); };
    // I-b carp pool
    run('1 string bridge', 1, 860, 600, [{ act: strOn, f: 1 }, { to: 1300, f: 400 }], null, P => P.x > 1280 && Math.abs(P.y - 600) < 3);
    run('1 no-string falls', 1, 860, 600, [{ to: 1100, f: 300 }], null, P => P.y > 700);
    run('1 pond1 pads', 1, 2560, 600, [{ act: pondHi(0), f: 1 }, J(2720), J(2950), J(3180), J(3410), J(3560)], null, P => P.x > 3500 && Math.abs(P.y - 600) < 3);
    run('1 cloud page', 1, 2950, 609, [{ act: pondHi(0), f: 1 }, cl(0, 2930, 2990), J(3060)], null, P => P.y < 520);
    run('1 secret moon', 1, 3600, 600, [{ act: moonOn, f: 1 }, J(3750), J(3935)], null, P => Math.abs(P.y - 390) < 3);
    run('1 pond2 + cloud', 1, 4170, 600, [{ act: pondHi(1), f: 1 }, J(4330), J(4560), cl(0, -1e9, 1e9), { wait: W => W.clouds[1].x < 4700 }, C(1), { wait: W => W.clouds[1].x > 4900 }, J(5260)], null, P => P.x > 5200 && Math.abs(P.y - 600) < 3);
    // II-b kite peak
    run('3 draft up', 3, 600, 640, [{ act: drOn, f: 1 }, { to: 735, f: 300 }, { to: 900, f: 300 }], null, P => Math.abs(P.y - 420) < 3);
    run('3 rock page', 3, 2150, 420, [J(2300)], null, P => Math.abs(P.y - 310) < 3);
    run('3 draft 2', 3, 2450, 420, [{ act: drOn, f: 1 }, { to: 2560, jump: true, f: 300 }, { to: 2700, f: 300 }], null, P => Math.abs(P.y - 220) < 3);
    run('3 clouds', 3, 3380, 220, [cl(0, -1e9, 1e9), { wait: W => W.clouds[0].y > 270 }, C(0), { wait: W => W.clouds[1].x < 3700 }, C(1), { wait: W => W.clouds[1].x > 3860 }, C(2), J(4360)], null, P => P.x > 4300 && Math.abs(P.y - 260) < 3);
    run('3 secret pillar', 3, 4560, 260, [{ act: W => { const p = W.pillars[0]; p.raised = true; p.h = p.hi; }, f: 1 }, J(4690)], null, P => Math.abs(P.y - 130) < 3);
    // III-b bell tower
    run('5 pillars to 340', 5, 1220, 600, [{ act: W => W.pillars.forEach(p => { if (p.x < 1500) { p.raised = true; p.h = p.hi; } }), f: 1 }, J(1345), J(1495), J(1620)], null, P => Math.abs(P.y - 340) < 3);
    run('5 rock bell', 5, 2700, 600, [J(2880)], null, P => Math.abs(P.y - 495) < 3);
    run('5 draft 280', 5, 4200, 600, [{ act: drOn, f: 1 }, { to: 4350, jump: true, f: 300 }, { to: 4480, f: 300 }], null, P => Math.abs(P.y - 280) < 3);
    run('5 secret hide', 5, 4450, 280, [{ act: moonOn, f: 1 }, J(4575)], null, P => Math.abs(P.y - 175) < 3);
    run('5 strings+cloud', 5, 4900, 280, [{ act: strOn, f: 1 }, { to: 5350, f: 500, until: true }, { to: 5560, f: 300 }, { to: 6000, f: 600 }], null, P => P.x > 5950 && Math.abs(P.y - 360) < 3);
    run('5 cloud page', 5, 5330, 360, [{ wait: W => W.clouds[0].y > 260 }, C(0)], null, P => P.y < 280 && P.onGround);
    // IV-b frozen lake
    run('7 lake pads', 7, 860, 600, [{ act: pondHi(0), f: 1 }, J(1010), J(1240), J(1470), J(1700), J(1930), J(2150)], null, P => P.x > 2100 && Math.abs(P.y - 600) < 3);
    run('7 hidden page', 7, 2200, 600, [{ act: moonOn, f: 1 }, J(2350), J(2550), J(2750)], null, P => Math.abs(P.y - 300) < 3);
    run('7 strings+hide', 7, 3600, 600, [{ act: W => { strOn(W); moonOn(W); }, f: 1 }, { to: 3985, f: 400, until: true }, J(4150), J(4300), { to: 4600, f: 400 }], null, P => P.x > 4550 && Math.abs(P.y - 600) < 3);
    run('7 cloud crossing', 7, 5350, 600, [{ wait: W => W.clouds[0].x < 5380 }, C(0), { wait: W => W.clouds[0].x > 5600 }, J(5980)], null, P => P.x > 5900 && Math.abs(P.y - 600) < 3);
    // finale
    run('8 pillar chasm', 8, 3000, 600, [{ act: W => W.pillars.forEach(p => { p.raised = true; p.h = p.hi; }), f: 1 }, J(3195), J(3395), J(3600)], null, P => P.x > 3560 && Math.abs(P.y - 600) < 3);
    run('8 draft 330', 8, 3900, 600, [{ act: drOn, f: 1 }, { to: 4010, jump: true, f: 300 }, { to: 4200, f: 300 }], null, P => Math.abs(P.y - 330) < 3);
    run('8 string', 8, 4500, 330, [{ act: strOn, f: 1 }, { to: 5000, f: 500 }], null, P => P.x > 4950 && Math.abs(P.y - 330) < 3);
    return out;
  });
  res.forEach(r => console.log(r.join(' ')));
  await b.close();
})();
