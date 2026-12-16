// regression test for the narrative layer — run from anywhere: node tools/tests/narr1.js
// bestiary unlocks + Archive tab (zh/en screenshots), progress-aware repeat talk, longest lines in the dialog box
const GAME_URL = 'file://' + require('path').resolve(__dirname, '../../index.html');
{ const d = require('path').resolve(__dirname, '../../.test-out'); require('fs').mkdirSync(d + '/shots', { recursive: true }); process.chdir(d); }
const { chromium } = require('playwright');
let fails = 0; const check = (name, ok, extra = '') => { console.log((ok ? 'PASS ' : 'FAIL ') + name + (extra ? ' ' + extra : '')); if (!ok) fails++; };
(async () => {
  const b = await chromium.launch(); const p = await b.newPage({ viewport: { width: 1280, height: 720 } });
  const errs = []; p.on('pageerror', e => errs.push('PAGEERR ' + e.message));
  await p.goto(GAME_URL); await p.waitForFunction('typeof GAME !== "undefined" && GAME && GAME.fontsReady');
  await p.keyboard.press('Enter'); await p.waitForTimeout(500); await p.keyboard.press('Enter');
  await p.waitForFunction(() => GAME.state === 'cutscene', null, { timeout: 20000 });
  await p.keyboard.down('Escape'); await p.waitForTimeout(1300); await p.keyboard.up('Escape');
  await p.waitForFunction(() => GAME.state === 'play', null, { timeout: 30000 });
  await p.evaluate(() => { GAME.world.triggers.forEach(t => t.done = true); GAME.dialog = null; });

  // 1. every bestiary entry is complete and bilingual
  const bad = await p.evaluate(() => BESTIARY.filter(b => !['name', 'tag', 'desc', 'lore'].every(k => b[k] && b[k].zh && b[k].en) || (b.guardian && !(b.words && b.words.zh && b.words.en))).map(b => b.id));
  check('bestiary entries complete', bad.length === 0, bad.join(','));
  check('bestiary covers guardians', await p.evaluate(() => ['carp', 'kite', 'lion', 'wolf', 'wraith', 'wisp', 'shade', 'crow', 'spit', 'drip'].every(id => BESTIARY.some(b => b.id === id))));

  // 2. laying a wisp to rest unlocks it (once) and toasts
  const r = await p.evaluate(() => {
    const e = GAME.world.enemies.find(e => !e.type && e.seq.length === 1);
    const before = (GAME.save.beasts || []).length; GAME.purify(e);
    const t1 = GAME.toasts.length; bestiaryNote(GAME, 'wisp'); const t2 = GAME.toasts.length;
    const saved = JSON.parse(localStorage.getItem(SAVE_KEY)).beasts || [];
    return { before, after: GAME.save.beasts.length, saved: saved.includes('wisp'), dup: t2 - t1, toast: GAME.toasts[GAME.toasts.length - 1].text };
  });
  check('purify unlocks wisp', r.before === 0 && r.after === 1 && r.saved, JSON.stringify(r));
  check('unlock is once only', r.dup === 0);

  // 3. repeat talk follows progress
  const talk = await p.evaluate(() => {
    const n = GAME.world.npcs.find(n => n.again === 'childAgain'), out = [];
    const S = GAME.save, said = () => { const k = npcAgain(GAME, n); return [k, DIALOG[k] && DIALOG[k].length]; };
    out.push(said(), said(), said());
    S.melodies = ['water']; out.push(said(), said());
    S.guardians = [1]; out.push(said());
    S.guardians = [1, 3, 5, 7]; out.push(said());
    S.finished = true; out.push(said());
    S.melodies = []; S.guardians = []; S.finished = false;
    // every registered variant has lines with both languages
    const broken = Object.keys(DIALOG).filter(k => k.includes('~') && !DIALOG[k].every(l => l.zh && l.en && SPEAKER[l.s]));
    return { out, broken };
  });
  console.log('  talk keys', JSON.stringify(talk.out));
  check('repeat talk rotates', talk.out[0][0] !== talk.out[1][0] && talk.out[0][0] === talk.out[2][0]);
  check('repeat talk advances with story', new Set(talk.out.slice(3).map(x => x[0].split('~')[1])).size >= 4);
  check('all talk variants valid', talk.broken.length === 0, talk.broken.join(','));

  // 4. Archive: bestiary tab, all unlocked, zh + en
  await p.evaluate(() => { GAME.save.beasts = BESTIARY.map(b => b.id); GAME.openMenu('codex'); const m = GAME.menuStack[GAME.menuStack.length - 1]; m.tab = 3; m.sel = 0; });
  for (const lang of ['zh', 'en']) {
    await p.evaluate(l => { LANG = l; }, lang);
    for (const i of [0, 1, 3, 5, 8, 10]) {
      await p.evaluate(i => { GAME.menuStack[GAME.menuStack.length - 1].sel = i; }, i);
      await p.waitForTimeout(250);
      await p.screenshot({ path: `shots/narr_beast_${lang}_${i}.png` });
    }
  }
  // locked view
  await p.evaluate(() => { LANG = 'zh'; GAME.save.beasts = ['wisp']; GAME.menuStack[GAME.menuStack.length - 1].sel = 4; });
  await p.waitForTimeout(200); await p.screenshot({ path: 'shots/narr_beast_locked.png' });
  // tap a row and a tab
  const tap = await p.evaluate(() => { const m = GAME.menuStack[GAME.menuStack.length - 1]; GAME.uiTap(200, bestiaryRowY(190, 7)); const s1 = m.sel; GAME.uiTap(VW / 2 - 1.5 * 190, 124); return [s1, m.tab]; });
  check('bestiary tap selects row / tabs', tap[0] === 7 && tap[1] === 0, JSON.stringify(tap));
  await p.evaluate(() => { GAME.menuStack = []; });

  // 5. the longest repeat-talk lines fit the dialog box
  for (const lang of ['zh', 'en']) {
    const key = await p.evaluate(l => { LANG = l; let best = null, bl = 0; for (const k in DIALOG) if (k.includes('~')) for (const ln of DIALOG[k]) if (ln[l].length > bl) { bl = ln[l].length; best = k; } return best; }, lang);
    await p.evaluate(k => { GAME.say(k); GAME.dialog.i = DIALOG[k].reduce((bi, l, i, a) => l[LANG].length > a[bi][LANG].length ? i : bi, 0); GAME.dialog.ch = 999; }, key);
    await p.waitForTimeout(250); await p.screenshot({ path: `shots/narr_talk_${lang}.png` });
    await p.evaluate(() => { GAME.dialog = null; });
    console.log('  longest', lang, key);
  }
  // 6. route pages 30–33 live in story.js and fit the page view
  check('pages 30-33 present', await p.evaluate(() => PAGES.length === 34 && [30, 31, 32, 33].every(i => PAGES[i].zh && PAGES[i].en)));
  for (const lang of ['zh', 'en']) {
    await p.evaluate(l => { LANG = l; GAME.pageView = { idx: 32, t: 5 }; }, lang);
    await p.waitForTimeout(300); await p.screenshot({ path: `shots/narr_page32_${lang}.png` });
  }
  await p.evaluate(() => { GAME.pageView = null; });
  check('no page errors', errs.length === 0, errs.join('\n'));
  console.log(fails ? `${fails} FAILED` : 'ALL PASS'); await b.close(); process.exit(fails ? 1 : 0);
})();
