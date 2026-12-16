// Offline audio QA for js/audio.js — run from anywhere: node tools/audio/render.js [--mp3] [name…]
// Renders every music track (and the boss themes through all their stages), plus foley and instrument demos,
// in an OfflineAudioContext; prints peak / integrated loudness (LUFS, BS.1770 gated) / short-term max per track.
// --mp3 also writes previews to docs/audio/ (needs ffmpeg).
const path = require('path'), fs = require('fs'), { execFileSync } = require('child_process');
const { chromium } = require('playwright');
const ROOT = path.resolve(__dirname, '../..'), OUT = path.join(ROOT, 'docs/audio'), TMP = path.join(ROOT, '.test-out/audio');
const args = process.argv.slice(2), mp3 = args.includes('--mp3'), only = args.filter(a => !a.startsWith('--'));
const chapter = (name, dur = 32) => ({ name, dur, skip: 2, events: [[0, `M.play('${name}', 1)`]] });
const guardian = (k) => ({
  name: 'g_' + k, dur: 64, skip: 2,
  events: [[0, `M.play('g_${k}', 1)`], [6, 'M.setStage(1)'], [16, 'M.listen(true)'], [20, 'M.listen(false)'], [26, 'M.setStage(2)'], [44, 'M.setStage(3)'], [58, 'M.resolve()']],
  segments: [[1, 6, 'stage0'], [7, 16, 'stage1'], [16.3, 20, 'listen'], [27, 44, 'stage2'], [45, 58, 'stage3']],
});
const SCENES = [
  chapter('title'), chapter('spring'), chapter('summer'), chapter('autumn'), chapter('winter'), chapter('ending'),
  { name: 'spring_sparse', dur: 32, skip: 2, preview: false, events: [[0, `M.play('spring', .3)`]] },
  { name: 'spring_combat', dur: 24, skip: 2, events: [[0, `M.play('spring', 1)`], [0, 'M.setCombat(1)']] },
  guardian('carp'), guardian('kite'), guardian('lion'), guardian('wolf'),
  { name: 'finale', dur: 72, skip: 2,
    events: [[0, `M.play('finale', 1)`], [3, 'M.setStage(1)'], [14, 'M.setStage(2, true)'], [24, 'M.setStage(3)'], [32, 'M.setStage(4)'], [38, 'M.setStage(5)'], [44, 'M.setStage(6)'], [52, 'M.setStage(7)'], [66, 'M.resolve()']],
    segments: [[4, 14, 'wisps'], [15, 24, 'echo'], [25, 32, 'songs'], [53, 66, 'all four']] },
  { name: 'foley', dur: 26, skip: 0, segments: [[.5, 2.6, 'earth'], [2.9, 5, 'stone'], [5.3, 7.4, 'wood'], [7.7, 9.8, 'snow'], [10.1, 12.2, 'lotus'], [12.5, 14.6, 'cloud'], [14.9, 17.5, 'landings'], [20, 22, 'swings']], events: (() => {
    const e = []; let t = .5;
    for (const s of ['earth', 'stone', 'wood', 'snow', 'lotus', 'cloud']) { for (let k = 0; k < 8; k++) e.push([t + k * .23, `S.step('${s}', 1)`]); t += 2.4; }
    e.push([t, 'S.land(300)'], [t + .8, 'S.land(600)'], [t + 1.8, 'S.land(950)']); t += 3;
    e.push([t, 'S.wallKick(1)'], [t + .6, 'S.wallKick(-1)']); t += 1.5;
    for (let k = 0; k < 4; k++) e.push([t + k * .5, `S.strum(${k % 2 ? -1 : 1})`]); t += 2.2;
    e.push([t, 'S.strum(1, true)']); t += 1.2;
    e.push([t, "S.loop('glide', 1)"], [t + 2, "S.loop('glide', 0)"]); t += 2.6;
    e.push([t, "S.loop('slide', 1, 'stone')"], [t + 1.5, "S.loop('slide', 0)"]);
    return e; })() },
  { name: 'instruments', dur: 34, skip: 0, events: (() => {
    const e = [], N = n => `noteFreq('${n}')`; let t = .3;
    ['D4', 'E4', 'G4', 'A4', 'C5', 'A4', 'G4', 'E4'].forEach((n, k) => e.push([t + k * .3, `S.zheng(${N(n)}, { vel: .4 })`])); t += 2.6;
    e.push([t, `S.zheng(${N('A4')}, { vel: .45, bend: 2, bendAt: .4, vib: .006 })`]); t += 2.2;
    ['E4', 'G4', 'A4', 'E5'].forEach((n, k) => e.push([t + k * .25, `S.pipa(${N(n)}, { vel: .35 })`])); t += 1.2;
    e.push([t, `S.pipa(${N('A4')}, { vel: .35, trem: 1.6 })`]); t += 2.2;
    [['D5', .5], ['E5', .5], ['G5', 1], ['A5', 1.5], ['G5', .5], ['E5', .5], ['D5', 2]].reduce((tt, [n, d]) => { e.push([tt, `S.dizi(${N(n)}, { dur: ${d * .9}, vel: .1, grace: ${d >= 1 ? N(n) + '*1.122' : 0} })`]); return tt + d * .6; }, t); t += 5;
    e.push([t, `S.flute(${N('A4')}, { dur: 2, vel: .12 })`]); t += 2.8;
    e.push([t, `S.sheng([${N('A3')}, ${N('E4')}, ${N('A4')}, ${N('B4')}], { dur: 3, vel: .08 })`]); t += 4;
    e.push([t, `S.templeBell(${N('C3')}, { vel: .3 })`]); t += 5;
    e.push([t, 'S.gong({ vel: .25 })'], [t + 2.5, 'S.cymbal({ vel: .15 })'], [t + 3.5, 'S.roll({ dur: 1 })'], [t + 4.5, "S.drum('big', { vel: .4 })"]);
    return e; })() },
];
(async () => {
  fs.mkdirSync(TMP, { recursive: true }); if (mp3) fs.mkdirSync(OUT, { recursive: true });
  const b = await chromium.launch(); const p = await b.newPage();
  const errs = []; p.on('pageerror', e => errs.push(e.message)); p.on('console', m => { if (m.type() === 'error') errs.push(m.text()); });
  await p.goto('file://' + path.join(__dirname, 'render.html'));
  const rows = [];
  for (const sc of SCENES) {
    if (only.length && !only.includes(sc.name)) continue;
    const { metrics, pcm } = await p.evaluate(s => window.renderScene(s), { ...sc, pcm: mp3 && sc.preview !== false });
    rows.push(metrics);
    console.log(`${metrics.name.padEnd(14)} peak ${metrics.peakDb.toFixed(1).padStart(6)} dBFS  I ${metrics.I.toFixed(1).padStart(6)} LUFS  S-max ${metrics.Smax.toFixed(1).padStart(6)}  M-max ${metrics.Mmax.toFixed(1).padStart(6)}  nan ${metrics.nan}  render ${metrics.renderMs} ms${metrics.errs.length ? '  ERR ' + metrics.errs[0] : ''}`);
    for (const s of metrics.segments) console.log(`    ${s.label.padEnd(10)} I ${s.I.toFixed(1).padStart(6)} LUFS  M-max ${s.Mmax.toFixed(1)}`);
    if (mp3 && pcm) {
      const raw = path.join(TMP, sc.name + '.raw'); fs.writeFileSync(raw, Buffer.from(pcm, 'base64'));
      execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-f', 's16le', '-ar', '48000', '-ac', '2', '-i', raw, '-codec:a', 'libmp3lame', '-b:a', '64k', path.join(OUT, sc.name + '.mp3')]);
    }
  }
  fs.writeFileSync(path.join(TMP, 'levels.json'), JSON.stringify(rows, null, 1));
  if (errs.length) console.log('PAGE ERRORS\n' + errs.join('\n'));
  await b.close();
})();
