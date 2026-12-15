// regression test — run from anywhere: node tools/tests/boss.js
const GAME_URL = 'file://' + require('path').resolve(__dirname, '../../index.html');
{ const d = require('path').resolve(__dirname, '../../.test-out'); require('fs').mkdirSync(d + '/shots', { recursive: true }); process.chdir(d); }
const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch(); const p = await b.newPage({ viewport: { width: 1280, height: 720 } });
  const errs = []; p.on('pageerror', e => errs.push('PAGEERR ' + e.message)); p.on('console', m => { if (m.type() === 'error') errs.push(m.text()); });
  await p.goto(GAME_URL); await p.waitForTimeout(1200);
  await p.keyboard.press('Enter'); await p.waitForTimeout(600);
  const S = '/tmp/claude-0/s/959722764552/scratchpad/shots/';
  await p.evaluate(() => { GAME.save.melodies = ['water','wind','mountain','moon']; GAME.setLang('zh'); GAME.loadLevel(8, 3); GAME.state = 'play'; GAME.fade = 0; GAME.startLevelAudio(); GAME.player.x = 5400; });
  await p.waitForTimeout(1500);
  const adv = async (n=6) => { for (let i = 0; i < 30; i++) { const d = await p.evaluate(() => !!GAME.dialog); if (!d && i > 0) break; if (d) await p.keyboard.press('Enter'); await p.waitForTimeout(150); } };
  await adv();
  console.log('phase', await p.evaluate(() => GAME.boss.phase));
  // purify wisps by cheating: play their notes
  for (let k = 0; k < 40; k++) {
    const notes = await p.evaluate(() => GAME.world.enemies.filter(e => e.boss && !e.dead && e.dying <= 0).map(e => { GAME.player.x = e.x - 60; GAME.player.inv = 5; return e.seq[0]; }));
    for (const n of notes) { await p.keyboard.press('Digit' + (n + 1)); await p.waitForTimeout(100); }
    const ph = await p.evaluate(() => GAME.boss.phase);
    if (ph !== 1.5) break;
    await p.waitForTimeout(600);
  }
  await p.screenshot({ path: S + 'b_p1.png' });
  console.log('phase', await p.evaluate(() => [GAME.boss.phase, GAME.boss.purified]));
  await adv();
  for (let r = 0; r < 3; r++) {
    for (let k = 0; k < 40; k++) { const st = await p.evaluate(() => GAME.boss.echo && GAME.boss.echo.state); if (st === 'input') break; await p.waitForTimeout(250); }
    if (r === 0) await p.screenshot({ path: S + 'b_p2.png' });
    const seq = await p.evaluate(() => GAME.boss.echo ? GAME.boss.echo.seq : []);
    for (const n of seq) { await p.keyboard.press('Digit' + (n + 1)); await p.waitForTimeout(150); }
    await p.waitForTimeout(1300);
  }
  console.log('phase', await p.evaluate(() => GAME.boss.phase));
  await adv();
  const mel = { water: [0,1,2,1], wind: [2,4,3,4], mountain: [4,3,1,0], moon: [0,2,4,2] };
  for (const m of Object.keys(mel)) { await p.evaluate(() => GAME.player.inv = 5); for (const n of mel[m]) { await p.keyboard.press('Digit' + (n + 1)); await p.waitForTimeout(150); } await p.waitForTimeout(900); if (m === 'mountain') await p.screenshot({ path: S + 'b_p3.png' }); }
  console.log('phase', await p.evaluate(() => [GAME.boss.phase, [...GAME.boss.cast]]));
  await adv(4); await p.waitForTimeout(3500);
  console.log('state', await p.evaluate(() => GAME.state));
  await p.waitForTimeout(8000); await p.screenshot({ path: S + 'b_end1.png' });
  await adv(3); await p.waitForTimeout(3000); await p.screenshot({ path: S + 'b_end3.png' });
  console.log(errs.join('\n'));
  await b.close();
})();
