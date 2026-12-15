// regression test — run from anywhere: node tools/tests/gattacks.js
// Frame-stepped check of every telegraphed guardian / boss attack and every phase change:
//  1) each attack is forced, the frame at mid-telegraph is screenshotted (shots/atk_<kind>_<id>_p<phase>.png)
//  2) a scripted dodge (only moving / jumping — no skills, no parry) must take no damage
//  3) standing still must get hit by it (it is a real threat)
//  4) the phase change runs: mid dialog → staged roar (screenshot) → phase 2 with its arena rule
//  5) parry: batting the guardian's own projectile back staggers it
const GAME_URL = 'file://' + require('path').resolve(__dirname, '../../index.html');
{ const d = require('path').resolve(__dirname, '../../.test-out'); require('fs').mkdirSync(d + '/shots', { recursive: true }); process.chdir(d); }
const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch(); const p = await b.newPage({ viewport: { width: 1280, height: 720 } });
  const errs = []; p.on('pageerror', e => errs.push('PAGEERR ' + e.message + ' ' + (e.stack || '').split('\n')[1]));
  await p.goto(GAME_URL); await p.waitForFunction('typeof GAME !== "undefined" && GAME && GAME.fontsReady');
  await p.keyboard.press('Enter'); await p.waitForTimeout(200);
  await p.evaluate(() => { window.__q = []; window.requestAnimationFrame = f => { window.__q.push(f); return 1; }; });
  await p.waitForTimeout(100);
  await p.evaluate(() => {
    window.__ts = GAME.last || performance.now();
    window.step = n => { for (let i = 0; i < n; i++) { const q = window.__q; window.__q = []; window.__ts += 1000 / 60; q.forEach(f => f(window.__ts)); } };
    window.key = (type, code) => window.dispatchEvent(new KeyboardEvent(type, { code, key: code }));
    window.HURTS = 0;
    window.HLOG = [];
    const oh = GAME.hurt.bind(GAME); GAME.hurt = x => { if (GAME.player.inv > 0 || GAME.respawnT > 0) return; window.HURTS++; const G = GAME.guardian, P = GAME.player; window.HLOG.push({ f: window.FR, px: Math.round(P.x), py: Math.round(P.y), from: Math.round(x), atk: G && G.atk && G.atk.id, t: G && G.atk && +G.atk.t.toFixed(2) }); oh(x); GAME.player.hp = 5; };
    // put A-Yin in a guardian arena, fight running, nothing else going on
    window.arena = (lvl, px) => {
      GAME.save.melodies = ['water', 'wind', 'mountain', 'moon'].slice(0, LEVELS[lvl].chapter + 1);
      GAME.loadLevel(lvl, 0); GAME.state = 'play'; GAME.dialog = null; GAME.script = null; GAME.world.triggers.forEach(t => t.done = true);
      const gd = GAME.world.guardianDef, P = GAME.player; P.x = gd.trigger + 40; P.y = 600; P.vx = P.vy = 0; GAME.snapCam();
      step(3); if (GAME.dialog) { const cb = GAME.dialog.cb; GAME.dialog = null; cb && cb(); }
      const G = GAME.guardian; G.alpha = 1; step(2);
      P.x = px; P.y = 600; P.vx = 0; P.inv = 0; GAME.snapCam(); step(20);
      return G;
    };
    window.force = (id, phase) => {
      const G = GAME.guardian, P = GAME.player;
      G.clearHazards(); G.move = null; G.state = 'fight'; G.phase = phase; G.p2k = phase === 2 ? 1 : 0; G.envT = -99; G.wind = null; G.atkT = 99;
      GAME.world.enemies.forEach(e => { if (e.guard) e.dead = true; });
      if (G.kind === 'wolf' || G.kind === 'lion') { G.x = clamp(P.x + 330, G.def.x0 + 60, G.def.x1 - 60); if (Math.abs(G.x - P.x) < 300) G.x = P.x - 330; G.y = G.floor; }
      if (G.kind === 'kite') { G.x = P.x + 160; G.y = G.floor - 330; }
      P.inv = 0; P.vx = 0; window.HURTS = 0; window.HLOG = [];
      G.beginAtk(id); G.atkT = 99;
    };
    // run an attack to completion; dodge(frame, G, P) may press keys; returns hurts
    window.run = (dodge, maxF = 420) => {
      const G = GAME.guardian; let f = 0;
      for (; f < maxF; f++) {
        window.FR = f;
        if (dodge) dodge(f, G, GAME.player);
        step(1); G.atkT = 99; G.envT = -99;
        if (!G.atk && !G.shots.length && !G.ball && !G.geysers.length && !G.lines.length && f > 20) break;
      }
      ['ArrowLeft', 'ArrowRight', 'Space'].forEach(k => key('keyup', k));
      return { hurts: window.HURTS, frames: f, log: window.HLOG };
    };
    window.hold = (code, on) => key(on ? 'keydown' : 'keyup', code);
  });
  const out = {}; let fails = 0;
  const shot = async (name) => p.screenshot({ path: `shots/${name}.png` });
  // [level, guardian, attack, player x, dodge script (as source)]
  const D = {
    // run away from the guardian for the whole telegraph and a bit
    // pounce: whenever a landing mark is under her, run away from it (toward the open side)
    away: `(f, G, P) => { const a = G.atk; const danger = a && a.id === 'pounce' && Math.abs(a.tx - P.x) < 110; if (danger && !window._run) { window._run = f; window._dir = (P.x - a.tx || (P.x < 6740 ? 1 : -1)) > 0 ? 'ArrowRight' : 'ArrowLeft'; if ((window._dir === 'ArrowLeft' && P.x < G.def.x0 + 200) || (window._dir === 'ArrowRight' && P.x > G.def.x1 - 200)) window._dir = window._dir === 'ArrowLeft' ? 'ArrowRight' : 'ArrowLeft'; hold(window._dir, true); } if (window._run && (!danger || f > window._run + 40)) { hold('ArrowLeft', false); hold('ArrowRight', false); window._run = 0; } const w = G.waves.find(q => Math.abs(q.x - P.x) < 90 && Math.sign(q.dir) === Math.sign(P.x - q.x)); if (w && P.onGround) { hold('Space', true); window._jf = f; } if (window._jf != null && f > window._jf + 3) hold('Space', false); }`,
    // step one gap sideways once the telegraph shows (geysers / lashes centred on her)
    side: `(f, G, P) => { if (f === 2) hold('ArrowLeft', true); if (f === 22) hold('ArrowLeft', false); if (G.atk && G.atk.sets === 2 && !window._s2) { window._s2 = 1; window._s2f = f + 20; } if (window._s2 && f === window._s2f) hold('ArrowRight', true); if (window._s2 && f === window._s2f + 20) hold('ArrowRight', false); }`,
    // lashes: stand still while a string is striking; otherwise walk to the nearest gap of the next set to strike
    gap: `(f, G, P) => { const go = k => { hold('ArrowLeft', k === 'ArrowLeft'); hold('ArrowRight', k === 'ArrowRight'); }; if (G.lines.some(L => L.fired && L.t < L.warn + L.act)) return go(null); const up = G.lines.filter(L => !L.fired); if (!up.length) return go(null); const soon = Math.min(...up.map(L => L.warn - L.t)); const xs = up.filter(L => L.warn - L.t < soon + .05).map(L => L.tx).sort((a, b) => a - b); let best = null; for (let i = 0; i < xs.length - 1; i++) { const m = (xs[i] + xs[i + 1]) / 2; if (best == null || Math.abs(m - P.x) < Math.abs(best - P.x)) best = m; } if (best == null) return go(null); const dx = best - P.x; go(Math.abs(dx) < 10 ? null : dx < 0 ? 'ArrowLeft' : 'ArrowRight'); }`,
    lash2: `(f, G, P) => { if (f === 2) hold('ArrowLeft', true); if (f === 26) hold('ArrowLeft', false); if (f === 63) hold('ArrowLeft', true); if (f === 87) hold('ArrowLeft', false); }`,
    // after the volley leaves, take a short step so she stands between two blobs
    spit: `(f, G, P) => { const n = G.atk ? G.atk.n : 0; if (n > (window._vol || 0)) { window._vol = n; window._st = f; hold('ArrowLeft', true); } if (window._st && f === window._st + 16) hold('ArrowLeft', false); }`,
    // jump whatever rolls or flies low at her
    jumpLow: `(f, G, P) => { const near = (G.ball && Math.abs(G.ball.x - P.x) < 110 && Math.sign(G.ball.vx) === Math.sign(P.x - G.ball.x)) || G.shots.some(s => s.y > G.floor - 40 && Math.abs(s.x - P.x) < 120 && Math.sign(s.vx) === Math.sign(P.x - s.x)); if (near && P.onGround) { hold('Space', true); window._jf = f; } if (window._jf != null && f > window._jf + 3) hold('Space', false); }`,
    // the howl: jump the low lane, stand still under the high lane
    howl: `(f, G, P) => { const coming = q => Math.sign(q.vx) === Math.sign(P.x - q.x); const near = G.shots.some(s => s.y > G.floor - 40 && coming(s) && Math.abs(s.x - P.x) < 150); const hi = G.shots.some(s => s.y < G.floor - 40 && coming(s) && Math.abs(s.x - P.x) < 220); if (near && !hi && P.onGround) { hold('Space', true); window._jf = f; } if (window._jf != null && f > window._jf + 4) hold('Space', false); }`,
    // tracks: when the snow heaves under her, run
    stalk: `(f, G, P) => { const m = G.atk && G.atk.mound; if (m && !m.up && !window._run) { window._run = f; hold(P.x < 6700 ? 'ArrowRight' : 'ArrowLeft', true); } if (window._run && f === window._run + 24) { hold('ArrowLeft', false); hold('ArrowRight', false); window._run = 0; } }`,
    // feathers: keep running away; the fan is aimed where she was
    feathers: `(f, G, P) => { const run = G.atk && G.atk.t > G.atk.wind - .2; if (run || G.shots.length) hold(P.x > G.def.x0 + 60 ? 'ArrowLeft' : 'ArrowRight', true); else { hold('ArrowLeft', false); hold('ArrowRight', false); } }`,
  };
  const cases = [
    [1, 'carp', 'spit', 6250, 'spit'], [1, 'carp', 'geyser', 6250, 'side'],
    [3, 'kite', 'lash', 6700, 'gap'], [3, 'kite', 'feathers', 6700, 'feathers'],
    [5, 'lion', 'pounce', 6500, 'away'], [5, 'lion', 'ball', 6500, 'jumpLow'],
    [7, 'wolf', 'howl', 6500, 'howl'], [7, 'wolf', 'stalk', 6500, 'stalk'],
  ];
  const tele = { spit: 40, geyser: 40, lash: 40, feathers: 30, pounce: 30, ball: 26, howl: 45, stalk: 70 };
  const ONLY = process.argv[2] ? process.argv[2].split(',') : null, want = k => !ONLY || ONLY.includes(k);
  for (const [lvl, kind, id, px, dodge] of cases) {
    if (!want(kind) && !want(id)) continue;
    await p.evaluate(([l, x]) => window.arena(l, x), [lvl, px]);
    for (const phase of [1, 2]) {
      // telegraph screenshot
      await p.evaluate(([id, ph]) => { window.force(id, ph); }, [id, phase]);
      await p.evaluate(n => step(n), tele[id] + (id === 'stalk' && phase === 2 ? 0 : 0));
      await shot(`atk_${kind}_${id}_p${phase}`);
      // standing still: should be hit (threat check, phase 1 only)
      if (phase === 1) {
        await p.evaluate(([l, x]) => { const P = GAME.player; P.x = x; P.y = 600; P.vx = 0; }, [lvl, px]);
        await p.evaluate(([id, ph]) => window.force(id, ph), [id, phase]);
        const still = await p.evaluate(() => window.run(null));
        out[`${kind}.${id}.still`] = still.hurts;
        if (still.hurts < 1) { fails++; console.log('FAIL (no threat)', kind, id); }
      }
      await p.evaluate(([x]) => { const P = GAME.player; P.x = x; P.y = 600; P.vx = 0; ['_s2', '_s2f', '_st', '_st2', '_jf', '_run', '_ff', '_dir', '_vol'].forEach(k => delete window[k]); }, [px]);
      await p.evaluate(([id, ph]) => window.force(id, ph), [id, phase]);
      const dodgeSrc = D[dodge];
      const r = await p.evaluate(src => window.run(eval(src)), dodgeSrc);
      out[`${kind}.${id}.p${phase}.dodge`] = r.hurts;
      if (r.hurts > 0) { fails++; console.log('FAIL (dodge hit)', kind, id, 'phase', phase, JSON.stringify(r)); await shot(`fail_${kind}_${id}_p${phase}`); }
    }
  }
  // phase change: strike once → mid dialog → staged roar → phase 2
  for (const [lvl, kind] of [[1, 'carp'], [3, 'kite'], [5, 'lion'], [7, 'wolf']].filter(([, k]) => want(k) || want('phase'))) {
    await p.evaluate(([l]) => window.arena(l, 6300), [lvl]);
    const r = await p.evaluate(() => {
      const G = GAME.guardian; G.clearHazards(); G.stun(); G.beginCall(); G.state = 'answer'; G.call.time = 99;
      G.call.seq.forEach(n => G.onNote(n));
      const log = [G.state + G.hp];
      for (let i = 0; i < 200 && !GAME.dialog; i++) step(1);
      log.push('dialog:' + !!GAME.dialog);
      while (GAME.dialog) { const cb = GAME.dialog.cb; GAME.dialog = null; cb && cb(); }
      log.push(G.state + ' phase' + G.phase);
      return log;
    });
    for (let f = 0; f < 4; f++) { await p.evaluate(() => step(15)); if (f === 2) await shot(`phase_${kind}_roar`); }
    const after = await p.evaluate(() => { step(140); const G = GAME.guardian; return [G.state, G.phase, +G.p2k.toFixed(2), !!G.wind]; });
    await p.evaluate(() => step(60)); await shot(`phase_${kind}_arena2`);
    out[`${kind}.phase`] = r.concat(after.join(','));
    if (after[0] !== 'fight' || after[1] !== 2) { fails++; console.log('FAIL phase', kind, after); }
  }
  // parry: bat a feather (kite) and a carp ink blob back — the guardian is staggered
  for (const [lvl, id, px] of [[3, 'feathers', 6700], [1, 'spit', 6300]].filter(([, id]) => want(id) || want('parry'))) {
    await p.evaluate(([l, x]) => window.arena(l, x), [lvl, px]);
    const r = await p.evaluate((id) => {
      window.force(id, 1); const G = GAME.guardian, P = GAME.player; let swung = false;
      for (let f = 0; f < 300; f++) {
        step(1); G.atkT = 99; P.inv = Math.max(P.inv, 0);
        const s = G.shots.find(q => !q.mine && Math.abs(q.x - P.x) < 80 && Math.abs(q.y - (P.y - 36)) < 70);
        if (s && !swung) { P.facing = Math.sign(G.x - P.x) || 1; key('keydown', 'KeyF'); step(1); key('keyup', 'KeyF'); swung = true; }
        if (G.staggers > 0 || G.state === 'stun') break;
      }
      return { swung, staggers: G.staggers, state: G.state, mine: G.shots.filter(q => q.mine).length };
    }, id);
    out[`parry.${id}`] = r;
    if (!(r.staggers > 0 || r.state === 'stun')) { fails++; console.log('FAIL parry', id, JSON.stringify(r)); }
  }
  // ---- the final boss: telegraphs, dodges, and the staged turn ----
  if (want('boss')) {
  await p.evaluate(() => {
    GAME.save.melodies = ['water', 'wind', 'mountain', 'moon']; GAME.loadLevel(8, 3); GAME.state = 'play'; GAME.dialog = null; GAME.world.triggers.forEach(t => t.done = true);
    const P = GAME.player; P.x = 5400; P.y = 600; GAME.snapCam(); step(5);
    while (GAME.dialog) { const cb = GAME.dialog.cb; GAME.dialog = null; cb && cb(); }
    GAME.boss.alpha = 1; GAME.boss.spawned = 99; step(30);
  });
  const bossRun = async (id, dodgeSrc, name) => {
    await p.evaluate(([id]) => { const B = GAME.boss, P = GAME.player; GAME.world.enemies.forEach(e => e.dead = true); B.drops.length = 0; B.atk = null; B.dropT = 99; B.atkT = 99; P.x = 5700; P.y = 600; P.vx = 0; P.inv = 0; window.HURTS = 0; window.HLOG = []; B.beginAtk(id); }, [id]);
    await p.evaluate(() => step(36)); await shot(name);
    await p.evaluate(([id]) => { const B = GAME.boss, P = GAME.player; B.atk = null; B.shots.length = 0; B.strokes.length = 0; P.x = 5700; P.y = 600; P.inv = 0; window.HURTS = 0; B.beginAtk(id); }, [id]);
    return p.evaluate(src => { const B = GAME.boss, d = src ? eval(src) : null; for (let f = 0; f < 300; f++) { window.FR = f; d && d(f, B, GAME.player); step(1); B.dropT = 99; B.atkT = 99; if (!B.atk && !B.shots.length && !B.strokes.length && f > 20) break; } ['ArrowLeft', 'ArrowRight', 'Space'].forEach(k => key('keyup', k)); return { hurts: window.HURTS, log: window.HLOG }; }, dodgeSrc);
  };
  const bossDodge = {
    sweep: `(f, B, P) => { const k = B.strokes.find(q => Math.abs(q.head - P.x) < 170 && Math.sign(q.dir) === Math.sign(P.x - q.head)); if (k && P.onGround) { hold('Space', true); window._jf = f; } if (window._jf != null && f > window._jf + 8) hold('Space', false); }`,
    tears: `(f, B, P) => { if (B.shots.length && !window._st) { window._st = f; hold('ArrowLeft', true); } if (window._st && f === window._st + 12) hold('ArrowLeft', false); }`,
  };
  for (const ph of [1.5, 3]) {
    for (const id of ['sweep', 'tears']) {
      await p.evaluate(ph => { GAME.boss.phase = ph; delete window._jf; delete window._st; }, ph);
      const still = ph === 1.5 ? await bossRun(id, null, `atk_boss_${id}_p${ph}`) : null;
      if (still) { out[`boss.${id}.still`] = still.hurts; if (still.hurts < 1) { fails++; console.log('FAIL (no threat) boss', id); } }
      await p.evaluate(() => { delete window._jf; delete window._st; });
      const r = await bossRun(id, bossDodge[id], `atk_boss_${id}_p${ph}`);
      out[`boss.${id}.p${ph}.dodge`] = r.hurts;
      if (r.hurts > 0) { fails++; console.log('FAIL (dodge hit) boss', id, ph, JSON.stringify(r)); }
    }
  }
  // the staged turn into phase 2 (dialog → scream → ink tide)
  const turn = await p.evaluate(() => { const B = GAME.boss; B.phase = 1.5; B.atk = null; B.purified = 6; GAME.world.enemies.forEach(e => e.dead = true); step(2); const r = [B.phase, !!GAME.dialog]; while (GAME.dialog) { const cb = GAME.dialog.cb; GAME.dialog = null; cb && cb(); } r.push(B.phase); step(60); return r; });
  await shot('phase_boss_turn');
  turn.push(await p.evaluate(() => { step(150); const B = GAME.boss; return [B.phase, B.tide, !!B.echo].join(','); }));
  await shot('phase_boss_tide');
  out['boss.turn'] = turn;
  if (!String(turn[turn.length - 1]).startsWith('2,1,true')) { fails++; console.log('FAIL boss turn', turn); }
  }
  console.log(JSON.stringify(out, null, 1));
  console.log(errs.slice(0, 10).join('\n') || 'no errors');
  console.log(fails ? `gattacks: ${fails} FAILED` : 'gattacks: all passed');
  await b.close();
})();
