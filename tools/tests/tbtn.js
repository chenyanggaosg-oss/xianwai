// regression test — run from anywhere: node tools/tests/tbtn.js
const GAME_URL = 'file://' + require('path').resolve(__dirname, '../../index.html');
{ const d = require('path').resolve(__dirname, '../../.test-out'); require('fs').mkdirSync(d + '/shots', { recursive: true }); process.chdir(d); }
const { chromium, devices } = require('playwright');
(async () => {
  const b = await chromium.launch(); const ctx = await b.newContext({ ...devices['iPhone 13 landscape'] }); const p = await ctx.newPage();
  const errs = []; p.on('pageerror', e => errs.push(e.message));
  await p.goto(GAME_URL); await p.waitForFunction('typeof GAME !== "undefined" && GAME && GAME.fontsReady');
  await p.evaluate(() => { GAME.loadLevel(0, 0); GAME.state = 'play'; GAME.dialog = null; GAME.world.triggers.forEach(t => t.done = true); });
  await p.waitForTimeout(600);
  const bt = await p.evaluate(() => GAME.touch.byId.atk && [GAME.touch.byId.atk.x, GAME.touch.byId.atk.y]);
  await p.touchscreen.tap(bt[0], bt[1]); await p.waitForTimeout(60);
  const sw = await p.evaluate(() => GAME.player.swingT);
  await p.screenshot({ path: 'shots/tbtn.png' });
  console.log('atk at', bt, 'swingT after tap', sw, errs.join('|') || 'no errors'); await b.close();
})();
