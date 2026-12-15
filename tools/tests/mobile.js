// regression test — run from anywhere: node tools/tests/mobile.js
const GAME_URL = 'file://' + require('path').resolve(__dirname, '../../index.html');
{ const d = require('path').resolve(__dirname, '../../.test-out'); require('fs').mkdirSync(d + '/shots', { recursive: true }); process.chdir(d); }
const { chromium, devices } = require('playwright');
const OUT = '/tmp/claude-0/s/959722764552/scratchpad/m/';
const url = GAME_URL;
const sleep = ms => new Promise(r => setTimeout(r, ms));
(async () => {
  const b = await chromium.launch();
  const ctx = await b.newContext({ ...devices['iPhone 13 landscape'], deviceScaleFactor: 1 });
  const p = await ctx.newPage(); await p.addInitScript(() => { Element.prototype.requestFullscreen = function () { window.__fs = (window.__fs || 0) + 1; return Promise.resolve(); }; }); const errs = []; p.on('pageerror', e => errs.push(e.message)); p.on('console', m => m.type() === 'error' && errs.push(m.text()));
  await p.goto(url); await sleep(2500);
  console.log('vp', await p.evaluate(() => [innerWidth, innerHeight, GAME.touch.enabled, GAME.input.device, RS]));
  await p.touchscreen.tap(400, 200); await sleep(1200);
  console.log('state', await p.evaluate(() => GAME.state));
  await p.screenshot({ path: OUT + 'title.png' });
  // tap codex item on title -> menu
  const tapG = async (gx, gy) => { const [x, y] = await p.evaluate(([gx, gy]) => [GAME.ox + gx * GAME.scale, GAME.oy + gy * GAME.scale], [gx, gy]); await p.touchscreen.tap(x, y); await sleep(300); };
  await tapG(380, 430 + 1 * 52); // codex (no save → items: newGame, codex, settings)
  console.log('menu', await p.evaluate(() => GAME.menuStack.map(m => m.type)));
  await tapG(VW = 640 + 200, 124); await sleep(200);
  await p.screenshot({ path: OUT + 'codex.png' });
  // back button
  const back = await p.evaluate(() => { const b = GAME.touch.byId.back; return b && [b.x, b.y]; });
  await p.touchscreen.tap(back[0], back[1]); await sleep(300);
  console.log('menu after back', await p.evaluate(() => GAME.menuStack.length));
  // start chapter 1 directly
  await p.evaluate(() => { GAME.save.started = true; GAME.showCard(0, 0); });
  await sleep(1800); await tapG(640, 360); await sleep(1500);
  console.log('state', await p.evaluate(() => [GAME.state, GAME.touch.mode, GAME.touch.btns.map(b => b.id).join(',')]));
  await p.waitForFunction(() => GAME.state === 'play', null, { timeout: 20000 }); await sleep(1500);
  console.log('state', await p.evaluate(() => [GAME.state, GAME.touch.mode]));
  await p.screenshot({ path: OUT + 'play.png' });
  const hold = async (id, ms, pid) => {
    await p.evaluate(([id, pid]) => { const b = GAME.touch.byId[id]; GAME.cv.dispatchEvent(new PointerEvent('pointerdown', { pointerId: pid, pointerType: 'touch', clientX: b.x, clientY: b.y, bubbles: true, cancelable: true })); }, [id, pid]);
    await sleep(ms);
    await p.evaluate(pid => window.dispatchEvent(new PointerEvent('pointerup', { pointerId: pid, pointerType: 'touch', bubbles: true })), pid);
  };
  const x0 = await p.evaluate(() => GAME.player.x);
  await hold('R', 700, 11);
  const x1 = await p.evaluate(() => GAME.player.x);
  console.log('move right', Math.round(x0), '->', Math.round(x1));
  console.log('dialog', await p.evaluate(() => !!GAME.dialog));
  const y0 = await p.evaluate(() => GAME.player.y);
  await hold('jump', 200, 12); await sleep(50);
  console.log('jump dy', y0 - await p.evaluate(() => GAME.player.y), 'fs requests', await p.evaluate(() => window.__fs));
  await sleep(900);
  await hold('n2', 50, 13); await sleep(100); await hold('n4', 50, 14); await sleep(200);
  console.log('notes', await p.evaluate(() => GAME.noteBuf.map(n => n.n)));
  // hold right while jumping (multitouch)
  await p.evaluate(() => { const b = GAME.touch.byId.R; GAME.cv.dispatchEvent(new PointerEvent('pointerdown', { pointerId: 21, pointerType: 'touch', clientX: b.x, clientY: b.y, bubbles: true, cancelable: true })); });
  await sleep(200); await hold('jump', 200, 22); await sleep(150);
  await p.screenshot({ path: OUT + 'play_hold.png' });
  await p.evaluate(() => window.dispatchEvent(new PointerEvent('pointerup', { pointerId: 21, pointerType: 'touch', bubbles: true })));
  // pause
  await hold('pause', 50, 30); await sleep(300);
  console.log('pause', await p.evaluate(() => GAME.menuStack.map(m => m.type)));
  await p.screenshot({ path: OUT + 'pause.png' });
  await tapG(640, (720 - (90 + 4 * 60)) / 2 + 100); // resume
  console.log('after resume', await p.evaluate(() => GAME.menuStack.length));
  // portrait
  await p.setViewportSize({ width: 390, height: 664 }); await sleep(600);
  console.log('portrait', await p.evaluate(() => [GAME.touch.portrait, GAME.menuStack.map(m => m.type)]));
  await p.screenshot({ path: OUT + 'portrait.png' });
  await p.setViewportSize({ width: 844, height: 390 }); await sleep(600);
  console.log('errors', errs);
  // iPad
  const c2 = await b.newContext({ ...devices['iPad Pro 11 landscape'], deviceScaleFactor: 1 });
  const q = await c2.newPage(); await q.goto(url); await sleep(2500); await q.touchscreen.tap(400, 300); await sleep(500);
  await q.evaluate(() => { GAME.save.started = true; GAME.showCard(2, 0); }); await sleep(7000);
  await q.screenshot({ path: OUT + 'ipad.png' });
  // desktop: no controls, mouse click on title works
  const c3 = await b.newContext({ viewport: { width: 1280, height: 720 } });
  const d = await c3.newPage(); await d.goto(url); await sleep(2500); await d.mouse.click(640, 360); await sleep(500);
  console.log('desktop', await d.evaluate(() => [GAME.touch.enabled, GAME.state, GAME.touch.btns.length]));
  await d.mouse.click(380, 430 + 52 * 2); await sleep(300);
  console.log('desktop menu', await d.evaluate(() => GAME.menuStack.map(m => m.type)));
  await b.close();
})();
