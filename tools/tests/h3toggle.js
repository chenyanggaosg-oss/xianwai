// regression test — run from anywhere: node tools/tests/h3toggle.js
const GAME_URL = 'file://' + require('path').resolve(__dirname, '../../index.html');
{ const d = require('path').resolve(__dirname, '../../.test-out'); require('fs').mkdirSync(d + '/shots', { recursive: true }); process.chdir(d); }
const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch(); const p = await b.newPage({ viewport: { width: 1280, height: 720 } });
  const errs = []; p.on('pageerror', e => errs.push(e.message));
  await p.goto(GAME_URL); await p.waitForFunction('typeof GAME !== "undefined" && GAME && GAME.fontsReady');
  await p.evaluate(() => { GAME.loadLevel(0, 0); GAME.state = 'play'; GAME.dialog = null; GAME.openMenu('settings'); });
  const items = await p.evaluate(() => GAME.menuItems(GAME.menuStack[GAME.menuStack.length - 1]).map(i => i[0]));
  await p.evaluate(() => { const it = GAME.menuItems(GAME.menuStack[GAME.menuStack.length - 1]).find(i => i[0] === 'hero3d'); it[1](); });
  await p.waitForTimeout(200); await p.screenshot({ path: 'shots/h3_settings.png' });
  console.log(items.join(','), 'off now', await p.evaluate(() => SETTINGS3D.off));
  await p.evaluate(() => { GAME.closeMenu(); }); await p.waitForTimeout(300);
  await p.evaluate(() => { const it = GAME.menuItems({ type: 'settings' }).find(i => i[0] === 'hero3d'); it[1](); });
  console.log('off now', await p.evaluate(() => SETTINGS3D.off), errs.join('|') || 'no errors');
  await b.close();
})();
