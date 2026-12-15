// regression test — run from anywhere: node tools/tests/smoke9.js
const GAME_URL = 'file://' + require('path').resolve(__dirname, '../../index.html');
{ const d = require('path').resolve(__dirname, '../../.test-out'); require('fs').mkdirSync(d + '/shots', { recursive: true }); process.chdir(d); }
const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch(); const p = await b.newPage({ viewport: { width: 1280, height: 720 } });
  const errs = []; p.on('pageerror', e => errs.push('PAGEERR ' + e.message + ' ' + (e.stack||'').split('\n')[1])); p.on('console', m => { if (m.type() === 'error') errs.push(m.text()); });
  await p.goto(GAME_URL); await p.waitForFunction('typeof GAME !== "undefined" && GAME && GAME.fontsReady');
  console.log('levels', await p.evaluate(() => LEVELS.map(l => [l.id, l.chapter, l.part, l.w].join('/')).join(' ')));
  for (let i = 0; i < 9; i++) {
    await p.evaluate(i => { GAME.save.melodies = ['water','wind','mountain','moon'].slice(0, Math.min(4, LEVELS[i].chapter + (i%2))); GAME.loadLevel(i, 0); GAME.state = 'play'; GAME.dialog = null; GAME.script = null; }, i);
    await p.waitForTimeout(600);
    const st = await p.evaluate(() => ({ st: GAME.state, n: GAME.world.npcs.length, g: !!GAME.world.guardianDef, s: GAME.world.strings.length, b: GAME.world.bells.length }));
    await p.evaluate(() => { GAME.dialog = null; GAME.script = null; });
    await p.screenshot({ path: `shots/s9_${i}.png` });
    // jump to arena / mid
    await p.evaluate(() => { const W = GAME.world, gd = W.guardianDef; GAME.player.x = gd ? gd.trigger + 30 : W.w * .55; GAME.player.y = 200; GAME.player.vy = 0; GAME.snapCam(); });
    await p.waitForTimeout(2500);
    await p.evaluate(() => { GAME.dialog = null; GAME.script = null; });
    await p.waitForTimeout(1500);
    await p.screenshot({ path: `shots/s9_${i}b.png` });
    console.log(i, JSON.stringify(st), await p.evaluate(() => GAME.state + ' G=' + (GAME.guardian ? GAME.guardian.state : '-')));
  }
  console.log(errs.slice(0, 15).join('\n'));
  await b.close();
})();
