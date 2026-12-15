// regression test — run from anywhere: node tools/tests/flow2.js
const GAME_URL = 'file://' + require('path').resolve(__dirname, '../../index.html');
{ const d = require('path').resolve(__dirname, '../../.test-out'); require('fs').mkdirSync(d + '/shots', { recursive: true }); process.chdir(d); }
const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch(); const p = await b.newPage({ viewport: { width: 1280, height: 720 } });
  const errs = []; p.on('pageerror', e => errs.push('PAGEERR ' + e.message)); p.on('console', m => { if (m.type() === 'error') console.log('CONSOLE', m.text().slice(0, 300)); });
  await p.goto(GAME_URL); await p.waitForFunction('typeof GAME !== "undefined" && GAME && GAME.fontsReady');
  await p.keyboard.press('Enter'); await p.waitForTimeout(500); await p.keyboard.press('Enter');
  await p.waitForFunction(() => GAME.state === 'cutscene', null, { timeout: 20000 });
  await p.keyboard.down('Escape'); await p.waitForTimeout(1300); await p.keyboard.up('Escape');
  await p.waitForFunction(() => GAME.state === 'play', null, { timeout: 30000 });
  await p.evaluate(() => { GAME.world.triggers.forEach(t => t.done = true); GAME.dialog = null; GAME.player.x = 3150; GAME.player.y = 640; GAME.snapCam(); });
  const pump = async (cond, ms = 30000) => { const t0 = Date.now(); while (!(await p.evaluate(cond))) { if (Date.now() - t0 > ms) return false; await p.keyboard.press('Enter'); await p.waitForTimeout(200); } return true; };
  console.log("teach reached", await pump(() => GAME.teach && GAME.teach.phase === "input"), await p.evaluate(() => JSON.stringify({ st: GAME.state, teach: GAME.teach && GAME.teach.phase, dlg: !!GAME.dialog, script: !!GAME.script })));
  for (const k of ['Digit1', 'Digit2', 'Digit3', 'Digit2']) { await p.keyboard.press(k); await p.waitForTimeout(250); }
  console.log('after notes', await p.evaluate(() => JSON.stringify({ teach: GAME.teach && { ph: GAME.teach.phase, i: GAME.teach.i, msg: GAME.teach.msg }, snap: GAME.snapT, mel: GAME.save.melodies, st: GAME.state })));
  await p.waitForFunction(() => GAME.save.melodies.includes('water'), null, { timeout: 15000 });
  console.log('learned', await p.evaluate(() => GAME.save.melodies));
  console.log('dialogs done', await pump(() => !GAME.dialog && !GAME.script && !GAME.teach));
  await p.evaluate(() => { GAME.player.x = 3380; GAME.player.y = 640; });
  for (const k of ['Digit1', 'Digit2', 'Digit3', 'Digit2']) { await p.keyboard.press(k); await p.waitForTimeout(250); }
  await p.waitForTimeout(1500);
  console.log('water', await p.evaluate(() => GAME.world.waters.map(w => [w.isHigh, Math.round(w.y)])), 'bloom', await p.evaluate(() => GAME.world.bloom.toFixed(2)));
  console.log(errs.join('\n') || 'no errors'); await b.close();
})();
