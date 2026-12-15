// regression test — run from anywhere: node tools/tests/gsim.js
const GAME_URL = 'file://' + require('path').resolve(__dirname, '../../index.html');
{ const d = require('path').resolve(__dirname, '../../.test-out'); require('fs').mkdirSync(d + '/shots', { recursive: true }); process.chdir(d); }
const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch(); const p = await b.newPage({ viewport: { width: 1280, height: 720 } });
  const errs = []; p.on('pageerror', e => errs.push('PAGEERR ' + e.message + ' ' + (e.stack||'').split('\n')[1]));
  await p.goto(GAME_URL); await p.waitForFunction('typeof GAME !== "undefined" && GAME && GAME.fontsReady');
  await p.keyboard.press('Enter'); await p.waitForTimeout(300);
  for (const i of (process.argv[2] ? process.argv[2].split(",").map(Number) : [1, 3, 5, 7])) {
    await p.evaluate(i => {
      GAME.save.melodies = ['water','wind','mountain','moon'].slice(0, LEVELS[i].chapter + 1);
      GAME.loadLevel(i, 0); GAME.state = 'play'; GAME.dialog = null; GAME.script = null;
      GAME.world.triggers.forEach(t => t.done = true);
      const gd = GAME.world.guardianDef; GAME.player.x = gd.trigger + 40; GAME.player.y = 560; GAME.snapCam();
      window.HURTS = 0; const oh = GAME.hurt.bind(GAME); GAME.hurt = x => { if (GAME.player.inv > 0) return; window.HURTS++; oh(x); GAME.player.hp = 5; };
      window.LOG = []; window.ATKS = []; window.T0 = performance.now();
      clearInterval(window.BOT);
      window.BOT = setInterval(() => {
        const G = GAME.guardian, P = GAME.player, W = GAME.world;
        if (GAME.dialog) { const cb = GAME.dialog.cb; GAME.dialog = null; cb && cb(); }
        if (!G) return;
        if (window.LOG[window.LOG.length - 1] !== G.state + G.hp) window.LOG.push(G.state + G.hp);
        if (G.atk && !window.ATKS.includes(G.atk.id + G.phase)) window.ATKS.push(G.atk.id + G.phase);
        const play = seq => seq.forEach(n => GAME.onNote(n));
        if (G.state === 'answer') { play(G.call.seq.slice(G.call.i)); return; }
        if (G.state !== 'fight' || G.castCd > performance.now()) return;
        const k = G.kind;
        if (k === 'carp') { const pd = G.pond; if (!G.move && G.atkT > .3) { P.x = pd.x - 50; P.y = 600; P.vy = 0; play(MELODIES.water.seq); G.castCd = performance.now() + 900; } }
        if (k === 'kite') { play(MELODIES.wind.seq); G.castCd = performance.now() + 1500; }
        if (k === 'wolf') { if (!G.move) { play(MELODIES.moon.seq); G.castCd = performance.now() + 1500; } }
        if (k === 'lion') {
          const pil = W.pillars.filter(q => q.x > G.def.x0 && q.x < G.def.x1);
          const target = G.x < 6720 ? pil[1] : pil[0];
          // stand on the far side of a pillar from the lion (it may have pounced past one), raise it if it is down
          if (!G.move && !G.atk) { P.x = target.x + target.w / 2 + (G.x < target.x ? 140 : -140); P.y = 600; P.vy = 0; if (!target.raised) play(MELODIES.mountain.seq); G.castCd = performance.now() + 900; }
        }
      }, 120);
    }, i);
    let done = false, t = 0;
    for (; t < 100 && !done; t++) { await p.waitForTimeout(1000); done = await p.evaluate(() => !!(GAME.save.guardians && GAME.save.guardians.length && GAME.guardian == null) || (GAME.guardian && GAME.guardian.done && !GAME.dialog)); if (t === 12) await p.screenshot({ path: `shots/g_${i}.png` }); }
    console.log(i, 'secs', t, 'done', done, 'hurts', await p.evaluate(() => HURTS), await p.evaluate(() => LOG.join(' ')), 'walls', await p.evaluate(() => (GAME.world.walls||[]).length), 'guardians', await p.evaluate(() => JSON.stringify(GAME.save.guardians)), 'attacks', await p.evaluate(() => ATKS.join(' ')));
  }
  console.log(errs.slice(0, 10).join('\n'));
  await b.close();
})();
