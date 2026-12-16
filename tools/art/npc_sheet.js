// Character sheet of every villager/teacher (idle + talk, ink + colour) and per-NPC draw cost.
//   node tools/art/npc_sheet.js [out.png] [--old] [--only=kind,kind] [--zoom=2]
const path = require('path'), fs = require('fs');
const GAME_URL = 'file://' + path.resolve(__dirname, '../../index.html');
const args = process.argv.slice(2), opt = k => (args.find(a => a.startsWith('--' + k + '=')) || '').split('=')[1];
const out = path.resolve(args.find(a => !a.startsWith('--')) || path.resolve(__dirname, '../../.test-out/shots/npc_sheet.png'));
const OLD = args.includes('--old'), ONLY = opt('only'), ZOOM = +(opt('zoom') || 2);
fs.mkdirSync(path.dirname(out), { recursive: true });
const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch(); const p = await b.newPage({ viewport: { width: 1280, height: 720 }, deviceScaleFactor: 1 });
  const errs = []; p.on('pageerror', e => errs.push(e.message + ' ' + (e.stack || '').split('\n')[1]));
  await p.goto(GAME_URL); await p.waitForFunction('typeof GAME !== "undefined" && GAME && GAME.fontsReady');
  await p.evaluate(() => { window.requestAnimationFrame = () => 1; });
  const res = await p.evaluate(async ([OLD, ONLY, Z]) => {
    let cast = [['fisher', 'fisherPre', '渔翁 Fisher', 1, -40], ['crane', 'cranePre', '鹤 Crane', 0], ['monk', 'monkPre', '石僧 Stone Monk', 0], ['echo', 'echoPre', '余音 Echo', 0],
      ['child', 'childPre', '牧童 Herd Boy', 0], ['ferryman', 'ferryPre', '艄公 Ferryman', 0], ['woodcutter', 'woodPre', '樵夫 Woodcutter', 0], ['child', 'kitePre', '放鸢女孩 Kite Girl', 0],
      ['novice', 'novicePre', '小沙弥 Novice', 0], ['memory', 'memoryPre', '旧影 Faded Figure', 0], ['lantern', 'lanternPre', '老板娘 Innkeeper', 0], ['woodcutter', 'hunterPre', '猎户 Hunter', 0]];
    if (ONLY) { const o = ONLY.split(','); cast = cast.filter(c => o.includes(c[0]) || o.includes(c[1])); }
    const pw = 130 * Z, ph = 120 * Z, head = 34, cols = Math.min(2, cast.length);
    const cw = pw * 4 + 12, ch = ph + head + 10;
    const c = document.createElement('canvas'); c.width = cols * cw; c.height = Math.ceil(cast.length / cols) * ch + 40;
    const x = c.getContext('2d');
    x.fillStyle = '#e8dfcb'; x.fillRect(0, 0, c.width, c.height);
    x.font = '22px XWBody'; x.fillStyle = 'rgba(24,21,19,.7)'; x.textAlign = 'left'; x.fillText('弦外 · 村人与师者  Villagers & teachers — ink idle · ink talk · colour idle · colour talk', 14, 28);
    const perf = {};
    const paper = [GAME.paper];
    for (let i = 0; i < cast.length; i++) {
      const [kind, pre, label, , dxo = 0] = cast[i], cx = (i % cols) * cw + 6, cy = 40 + Math.floor(i / cols) * ch;
      x.fillStyle = 'rgba(24,21,19,.85)'; x.font = '20px XWBody'; x.textAlign = 'left'; x.fillText(label, cx + 6, cy + 24);
      for (let k = 0; k < 4; k++) {
        const col = k >= 2, talk = k % 2 === 1, px = cx + k * pw, py = cy + head;
        const n = { kind, pre, again: pre, x: 0, y: 0, folk: !['fisher', 'crane', 'monk', 'echo'].includes(kind), melody: null, met: true, awake: true };
        // dialog open with this npc's own line, or nothing
        const lines = DIALOG[pre]; const li = Math.max(0, lines.findIndex(l => l.s !== 'narr'));
        GAME.dialog = talk ? { lines, i: li, ch: 0 } : null;
        GAME.player = { x: talk ? -70 : 900, y: 0 };
        x.save(); x.beginPath(); x.rect(px, py, pw - 4, ph); x.clip();
        x.drawImage(GAME.paper, 0, 0, pw, ph, px, py, pw, ph);
        if (!col) { x.fillStyle = 'rgba(120,116,110,.08)'; x.fillRect(px, py, pw, ph); }
        x.fillStyle = 'rgba(30,25,22,.25)'; x.fillRect(px, py + ph - 10 * Z, pw, 1);
        x.translate(px + pw / 2 + dxo * Z * .5, py + ph - 10 * Z); x.scale(Z, Z);
        if ((typeof NPCS !== "undefined") && !OLD) {
          const T0 = 2 + i * .77;
          for (let f = 0; f < 120; f++) { x.save(); x.globalAlpha = 0; NPCS.draw(x, n, T0 + f / 60, col ? 1 : 0, false); x.restore(); if (talk) GAME.dialog.ch = (f % 40) * .3; }
          GAME.dialog && (GAME.dialog.ch = 1.5);
          NPCS.draw(x, n, T0 + 2, col ? 1 : 0, false);
        } else if (n.folk) drawFolk(x, n, 3, col); else drawNPC(x, n, 3, col, false);
        x.restore();
      }
      // perf: 600 frames into a scratch canvas at 1x, half ink / half colour
      const sc = document.createElement('canvas'); sc.width = 400; sc.height = 300; const sx = sc.getContext('2d');
      const n = { kind, pre, again: pre, x: 200, y: 260, folk: !['fisher', 'crane', 'monk', 'echo'].includes(kind), met: true, awake: true };
      GAME.dialog = null; GAME.player = { x: 260, y: 260 };
      const fr = 600;
      for (let f = 0; f < 30; f++) ((typeof NPCS !== "undefined") && !OLD) ? NPCS.draw(sx, n, f / 60, 0, false) : 0;
      const t0 = performance.now();
      for (let f = 0; f < fr; f++) {
        if ((typeof NPCS !== "undefined") && !OLD) NPCS.draw(sx, n, f / 60, f > 300 ? 1 : 0, false);
        else if (n.folk) drawFolk(sx, n, f / 60, f > 300); else drawNPC(sx, n, f / 60, f > 300, false);
      }
      sx.getImageData(0, 0, 1, 1);
      perf[label] = +((performance.now() - t0) / fr).toFixed(3);
    }
    GAME.dialog = null;
    return { url: c.toDataURL('image/png'), perf };
  }, [OLD, ONLY, ZOOM]);
  fs.writeFileSync(out, Buffer.from(res.url.split(',')[1], 'base64'));
  console.log('ms per NPC per frame:', JSON.stringify(res.perf));
  console.log('wrote', out); console.log(errs.join('\n') || 'no errors'); await b.close();
})();
