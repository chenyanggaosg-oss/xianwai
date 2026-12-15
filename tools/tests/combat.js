// regression test — run from anywhere: node tools/tests/combat.js
const GAME_URL = 'file://' + require('path').resolve(__dirname, '../../index.html');
{ const d = require('path').resolve(__dirname, '../../.test-out'); require('fs').mkdirSync(d + '/shots', { recursive: true }); process.chdir(d); }
const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch(); const p = await b.newPage({ viewport: { width: 1280, height: 720 } });
  const errs = []; p.on('pageerror', e => errs.push('PAGEERR ' + e.message + ' ' + (e.stack||'').split('\n')[1]));
  await p.goto(GAME_URL); await p.waitForFunction('typeof GAME !== "undefined" && GAME && GAME.fontsReady');
  await p.keyboard.press('Enter'); await p.waitForTimeout(300);
  const setup = (lvl, x, y, guardians = []) => p.evaluate(([lvl, x, y, guardians]) => {
    GAME.save.guardians = guardians; GAME.save.melodies = [];
    GAME.loadLevel(lvl, 0); GAME.state = 'play'; GAME.dialog = null; GAME.script = null; GAME.world.triggers.forEach(t => t.done = true);
    GAME.world.npcs.forEach(n => n.met = true);
    const P = GAME.player; P.x = x; P.y = y; GAME.snapCam(); window.HURT = 0; const oh = GAME.hurt.bind(GAME); GAME.hurt = f => { if (GAME.player.inv <= 0 && !(GAME.player.shield > 0)) window.HURT++; oh(f); window.HLOG = (window.HLOG||[]).concat([[GAME.player.hp, GAME.respawnT.toFixed(2), Math.round(performance.now())]]); };
  }, [lvl, x, y, guardians]);
  const st = () => p.evaluate(() => GAME.world.enemies.filter(e => !e.dead && Math.abs(e.x - GAME.player.x) < 700).map(e => `${e.type||'w'}${e.seq.join('')}@${Math.round(e.x)}:${e.state}${e.dying > 0 ? '(dying)' : ''}`).join(' '));
  // 1. aggro on wisps in I上 (wisps at 5950 & 6160, ground 600)
  await setup(0, 5700, 600);
  console.log('t0', await st());
  await p.waitForTimeout(1200); console.log('t1.2', await st(), 'combat', await p.evaluate(() => GAME.inCombat()));
  await p.screenshot({ path: 'shots/c_alert.png' });
  await p.waitForTimeout(1500); console.log('t2.7', await st(), 'hurts', await p.evaluate(() => HURT));
  // 2. pluck
  await p.evaluate(() => { GAME.player.facing = 1; [0, 0, 1].forEach(n => GAME.onNote(n)); });
  await p.waitForTimeout(120); await p.screenshot({ path: 'shots/c_pluck.png' });
  await p.waitForTimeout(500); console.log('after pluck', await st(), 'cd', await p.evaluate(() => JSON.stringify(GAME.skillCd)));
  // 3. discord → snap
  await setup(0, 5800, 600); await p.waitForTimeout(1300);
  console.log('combat', await p.evaluate(() => GAME.inCombat()), await st());
  for (const n of [2, 3, 2, 3]) { await p.evaluate(n => GAME.onNote(n), n); await p.waitForTimeout(150); }
  console.log('snap', await p.evaluate(() => [GAME.snapT.toFixed(2), GAME.dis.toFixed(2)]));
  await p.screenshot({ path: 'shots/c_snap.png' });
  await p.evaluate(() => GAME.onNote(4)); console.log('note while snapped ignored', await st());
  // single deliberate notes never punished
  await setup(0, 5800, 600); await p.waitForTimeout(1300);
  for (const n of [1, 3, 2]) { await p.evaluate(n => GAME.onNote(n), n); await p.waitForTimeout(1200); }
  console.log('slow notes dis', await p.evaluate(() => [GAME.snapT.toFixed(2), GAME.dis.toFixed(2)]));
  // 4. shade lunge in II上 (shade [1,3] at 1750 y440 on ledge 490)
  await setup(2, 1500, 490);
  for (let i = 0; i < 6; i++) { await p.waitForTimeout(500); console.log(' shade', await p.evaluate(() => { const e = GAME.world.enemies.find(e => e.seq.join('') === '13'); return e.state + ' ' + Math.round(e.x) + ' cd' + (e.cd||0).toFixed(1); }), 'hurts', await p.evaluate(() => HURT)); if (i === 2) await p.screenshot({ path: 'shots/c_shade.png' }); }
  // wrong note mid-phrase enrages
  await p.evaluate(() => { GAME.onNote(1); }); await p.waitForTimeout(200); await p.evaluate(() => GAME.onNote(4));
  console.log('hlog', await p.evaluate(() => JSON.stringify(window.HLOG))); console.log('rage', await p.evaluate(() => GAME.world.enemies.find(e => e.seq.join('') === '13').rage.toFixed(1)));
  // 5. ripple blocks a hit, gale dashes, quake
  await setup(2, 1500, 490, [1, 3, 5]);
  console.log('known', await p.evaluate(() => GAME.knownSkills().join(',')));
  await p.evaluate(() => [1, 1, 4].forEach(n => GAME.onNote(n)));
  await p.waitForTimeout(200); await p.screenshot({ path: 'shots/c_ripple.png' });
  await p.evaluate(() => { GAME.player.inv = 0; GAME.hurt(GAME.player.x + 10); });
  console.log('ripple: hp', await p.evaluate(() => [GAME.player.hp, GAME.player.shield]));
  await p.waitForTimeout(1500);
  const x0 = await p.evaluate(() => { GAME.player.facing = -1; const x = GAME.player.x; [2, 2, 3].forEach(n => GAME.onNote(n)); return x; });
  await p.waitForTimeout(500); console.log('gale dx', Math.round(await p.evaluate(() => GAME.player.x) - x0));
  await setup(4, 1350, 380, [1, 3, 5]); await p.waitForTimeout(300);
  console.log('before quake', await st());
  await p.evaluate(() => { GAME.player.x = 1500; GAME.player.y = 380; [3, 3, 0].forEach(n => GAME.onNote(n)); });
  await p.waitForTimeout(300); await p.screenshot({ path: 'shots/c_quake.png' }); console.log('after quake', await st());
  // codex
  await p.keyboard.press('Tab'); await p.waitForTimeout(600); await p.screenshot({ path: 'shots/c_codex.png' });
  console.log(errs.join('\n') || 'no errors');
  await b.close();
})();
