// regression test — run from anywhere: node tools/tests/audio.js
// Starts real audio (a key press), then checks the music/foley hooks: boss themes and stages, the listen duck,
// footsteps per surface, landings, wall kicks, glide/slide loops, and that nothing throws.
const GAME_URL = 'file://' + require('path').resolve(__dirname, '../../index.html');
{ const d = require('path').resolve(__dirname, '../../.test-out'); require('fs').mkdirSync(d + '/shots', { recursive: true }); process.chdir(d); }
const { chromium } = require('playwright');
let fails = 0; const ok = (c, msg) => { console.log((c ? 'PASS ' : 'FAIL ') + msg); if (!c) fails++; };
(async () => {
  const b = await chromium.launch({ args: ['--autoplay-policy=no-user-gesture-required'] }); const p = await b.newPage({ viewport: { width: 1280, height: 720 } });
  const errs = []; p.on('pageerror', e => errs.push('PAGEERR ' + e.message + ' ' + (e.stack || '').split('\n')[1])); p.on('console', m => { if (m.type() === 'error') errs.push(m.text()); });
  await p.goto(GAME_URL); await p.waitForFunction('typeof GAME !== "undefined" && GAME && GAME.fontsReady');
  await p.keyboard.press('Enter'); await p.waitForTimeout(400);
  ok(await p.evaluate(() => !!SND.ctx && SND.music && SND.music.name === 'title'), 'audio started, title theme playing');
  // log every foley call
  await p.evaluate(() => {
    window.__log = [];
    for (const k of ['step', 'land', 'wallKick', 'loop', 'strum']) { const o = SND[k].bind(SND); SND[k] = (...a) => { __log.push([k, ...a.map(x => typeof x === 'object' ? (x && x.kind) || 'obj' : x)]); return o(...a); }; }
    window.closeDialog = () => { const d = GAME.dialog; if (d) { GAME.dialog = null; d.cb && d.cb(); } };
    window.place = (lvl, x, y) => { GAME.loadLevel(lvl, 0); GAME.state = 'play'; GAME.dialog = null; GAME.script = null; GAME.world.triggers.forEach(t => t.done = true); const P = GAME.player; P.x = x; P.y = y; P.vx = P.vy = 0; GAME.snapCam(); };
  });
  // --- guardians: theme, stages, listen duck, resolve ---
  for (const [lvl, kind] of [[1, 'carp'], [3, 'kite'], [5, 'lion'], [7, 'wolf']]) {
    await p.evaluate(([l]) => { GAME.save.melodies = ['water', 'wind', 'mountain', 'moon']; place(l, GAME.world ? 0 : 0, 0); const gd = GAME.world.guardianDef; const P = GAME.player; P.x = gd.trigger + 30; P.y = 560; GAME.snapCam(); }, [lvl]);
    await p.waitForTimeout(500);
    const r = await p.evaluate(() => ({ name: SND.music.name, stage: SND.music.stage, g: !!GAME.guardian }));
    ok(r.g && r.name === 'g_' + kind && r.stage === 0, `${kind}: theme g_${kind} at stage 0 during intro (${JSON.stringify(r)})`);
    await p.evaluate(() => closeDialog()); await p.waitForTimeout(200);
    ok(await p.evaluate(() => SND.music.stage === 1), `${kind}: fight starts -> stage 1`);
    await p.evaluate(() => GAME.guardian.beginCall());
    ok(await p.evaluate(() => SND.music.listening), `${kind}: foe's phrase ducks the band`);
    await p.evaluate(() => GAME.guardian.strike()); await p.waitForTimeout(300);
    ok(await p.evaluate(() => SND.music.stage === 1 && !SND.music.listening), `${kind}: first strike releases the duck`);
    await p.evaluate(() => GAME.guardian.beginPhase2()); await p.waitForTimeout(200);
    ok(await p.evaluate(() => SND.music.stage === 2), `${kind}: phase change (roar) -> stage 2`);
    await p.evaluate(() => { GAME.guardian.beginCall(); GAME.guardian.strike(); }); await p.waitForTimeout(200);
    ok(await p.evaluate(() => SND.music.stage === 3), `${kind}: second strike -> stage 3`);
    await p.evaluate(() => { GAME.guardian.beginCall(); GAME.guardian.strike(); GAME.guardian.defeat(); }); await p.waitForTimeout(300);
    ok(await p.evaluate(() => SND.music.resolved === true), `${kind}: defeat resolves the theme`);
    await p.evaluate(() => { closeDialog(); }); await p.waitForTimeout(300);
    ok(await p.evaluate(l => SND.music.name === LEVELS[l].music, lvl), `${kind}: chapter music returns after the fight`);
    await p.evaluate(() => { GAME.guardian = null; });
  }
  // --- final boss: stages follow the phases and the four melodies ---
  await p.evaluate(() => { place(8, 0, 0); const A = GAME.world.arena; const P = GAME.player; P.x = A.trigger + 30; P.y = 560; GAME.snapCam(); });
  await p.waitForTimeout(500);
  ok(await p.evaluate(() => SND.music.name === 'finale' && !!GAME.boss), 'wraith: finale theme');
  await p.evaluate(() => closeDialog()); await p.waitForTimeout(150);
  ok(await p.evaluate(() => SND.music.stage === 1), 'wraith: stage 1 (wisps)');
  await p.evaluate(() => GAME.boss.beginTurn());
  ok(await p.evaluate(() => SND.music.stage === 2), 'wraith: the turn -> stage 2 (hushed echo)');
  await p.evaluate(() => { const B = GAME.boss; B.phase = 3; ['water', 'wind'].forEach(k => B.onMelody(k)); });
  ok(await p.evaluate(() => SND.music.stage === 5), 'wraith: two melodies cast -> stage 5');
  await p.evaluate(() => { const B = GAME.boss; ['mountain', 'moon'].forEach(k => B.onMelody(k)); });
  ok(await p.evaluate(() => SND.music.resolved === true), 'wraith: all four songs resolve the theme');
  await p.evaluate(() => { GAME.dialog = null; GAME.boss = null; });
  // --- foley: surfaces ---
  const surf = await p.evaluate(() => {
    const out = {};
    const run = (lvl, x, y, label, frames = 60) => {
      place(lvl, x, y); __log.length = 0;
      const W = GAME.world, P = GAME.player;
      for (let i = 0; i < 20; i++) { P.update(1 / 60, GAME.input, W, false); W.update(1 / 60); }
      __log.length = 0; P.vx = 270;
      for (let i = 0; i < frames; i++) { P.vx = 270; P.update(1 / 60, GAME.input, W, false); W.update(1 / 60); }
      out[label] = __log.filter(e => e[0] === 'step').map(e => e[1]);
    };
    run(0, 300, 590, 'spring ground');
    run(4, 300, 590, 'autumn ground');
    run(6, 300, 590, 'winter ground');
    // a lotus pad
    for (let l = 0; l < 9; l++) { place(l, 0, 0); const L = GAME.world.lotus[0]; if (L) { place(l, L.x + 10, L.y - 2); const W = GAME.world, P = GAME.player; __log.length = 0; for (let i = 0; i < 30; i++) { P.vx = 270; P.update(1 / 60, GAME.input, W, false); W.update(1 / 60); } out['lotus pad'] = __log.filter(e => e[0] === 'step').map(e => e[1]); break; } }
    return out;
  });
  for (const [k, v] of Object.entries(surf)) console.log('   ', k, v.slice(0, 6).join(' '));
  ok((surf['spring ground'] || []).length >= 3 && surf['spring ground'].every(s => s === 'earth'), 'footsteps on spring earth');
  ok((surf['autumn ground'] || []).includes('stone'), 'footsteps on autumn stone');
  ok((surf['winter ground'] || []).every(s => s === 'snow') && surf['winter ground'].length >= 3, 'footsteps in winter snow');
  ok(surf['lotus pad'] && surf['lotus pad'][0] === 'lotus', 'lotus pads are their own surface');
  // landing weight, glide loop, wall kick (shaft in level 0, as move2.js does)
  const mv = await p.evaluate(() => {
    place(0, 400, 200); GAME.save.guardians = [1]; __log.length = 0;
    const W = GAME.world, P = GAME.player;
    for (let i = 0; i < 90; i++) { P.update(1 / 60, GAME.input, W, false); W.update(1 / 60); }
    const land = __log.find(e => e[0] === 'land');
    place(0, 400, 100); __log.length = 0; P.vy = 400;
    const inp = { down: k => k === 'jump', pressed: () => false };
    const P2 = GAME.player;
    for (let i = 0; i < 20; i++) P2.update(1 / 60, inp, GAME.world, false);
    const glide = __log.some(e => e[0] === 'loop' && e[1] === 'glide' && e[2] === 1);
    return { land, glide, loops: SND.loops && Object.keys(SND.loops) };
  });
  ok(mv.land && mv.land[1] > 500, 'heavy landing reports its fall speed ' + JSON.stringify(mv.land));
  ok(mv.glide, 'gliding starts the glide-wind loop');
  await p.waitForTimeout(500);
  ok(await p.evaluate(() => SND.mot.gl === 0), 'glide loop stops when the player stops updating');
  ok(await p.evaluate(() => { __log.length = 0; GAME.player.wallSide = 1; SND.wallKick(1); return __log[0][0] === 'wallKick'; }), 'wall kick sound');
  ok(await p.evaluate(() => { place(0, 600, 590); __log.length = 0; GAME.qinStrike(true); GAME.atkAt = 0; GAME.qinStrike(false); return __log.filter(e => e[0] === 'strum').map(e => e[2]).join(); }) === 'true,false', 'qin swing: downward strike has its own whoosh');
  console.log(errs.length ? 'ERRORS\n' + errs.slice(0, 10).join('\n') : 'no page errors');
  if (errs.length) fails++;
  console.log(fails ? `${fails} FAILED` : 'ALL PASS');
  await b.close(); process.exit(fails ? 1 : 0);
})();
