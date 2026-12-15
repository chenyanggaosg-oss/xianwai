// Renders Steam store/library images and gameplay screenshots with the game's own painter.
// usage: node tools/make_store_assets.js   (needs Playwright + Chromium)
const { chromium } = require('playwright');
const fs = require('fs'), path = require('path');
const ROOT = path.resolve(__dirname, '..'), OUT = path.join(ROOT, 'build', 'store');
fs.mkdirSync(OUT, { recursive: true });

const SIZES = [
  ['header_capsule', 920, 430, true], ['small_capsule', 462, 174, true], ['main_capsule', 1232, 706, true],
  ['vertical_capsule', 748, 896, true], ['page_background', 1438, 810, false], ['library_capsule', 600, 900, true],
  ['library_hero', 3840, 1240, false], ['library_logo', 1280, 720, 'logo'], ['community_icon', 184, 184, 'icon'],
];

(async () => {
  const b = await chromium.launch();
  const p = await b.newPage({ viewport: { width: 1920, height: 1080 } });
  await p.goto('file://' + path.join(ROOT, 'index.html'));
  await p.waitForTimeout(1500);
  await p.keyboard.press('Enter'); await p.waitForTimeout(800);
  for (const [name, w, h, mode] of SIZES) {
    const data = await p.evaluate(([w, h, mode]) => {
      const c = document.createElement('canvas'); c.width = w; c.height = h; const x = c.getContext('2d');
      if (mode === 'logo') {
        x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillStyle = 'rgba(24,21,19,.95)'; x.font = '300px XWBrush'; x.fillText('弦外', w / 2, h / 2 - 40);
        x.font = '44px XWBody'; x.fillText('B E Y O N D   T H E   S T R I N G S', w / 2, h / 2 + 170);
        drawSeal(x, w / 2 + 330, h / 2 - 150, 100, '知音');
        return c.toDataURL('image/png');
      }
      const old = RS; RS = Math.max(1, Math.min(3, Math.max(w / VW, h / VH)));
      const art = paintScene({ colored: true, pavilion: [880, 590, .95], figures: [{ dx: -34, qin: true }, { dx: 30 }], seed: 21 });
      RS = old;
      const s = Math.max(w / VW, h / VH), dw = VW * s, dh = VH * s;
      const ax = mode === 'icon' ? -dw * .55 : (w - dw) * (h > w ? .72 : .5);
      x.drawImage(art, ax, (h - dh) / 2, dw, dh);
      if (mode === 'icon') { x.fillStyle = 'rgba(238,230,212,.55)'; x.fillRect(0, 0, w, h); drawSeal(x, w / 2, h / 2, w * .62, '弦'); return c.toDataURL('image/png'); }
      if (mode) {
        const k = Math.min(w / 920, h / 430) * (h > w ? 1.25 : 1);
        const g = x.createLinearGradient(0, 0, w * .7, 0); g.addColorStop(0, 'rgba(238,230,212,.85)'); g.addColorStop(1, 'rgba(238,230,212,0)');
        x.fillStyle = g; x.fillRect(0, 0, w, h);
        const tx = h > w ? w / 2 : w * .27, ty = h > w ? h * .26 : h * .44;
        x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillStyle = 'rgba(24,21,19,.95)';
        x.font = `${Math.round(150 * k)}px XWBrush`; x.fillText('弦外', tx, ty);
        x.font = `${Math.max(10, Math.round(20 * k))}px XWBody`; x.fillStyle = 'rgba(24,21,19,.7)';
        x.fillText('B E Y O N D   T H E   S T R I N G S', tx, ty + 105 * k);
        drawSeal(x, tx + 160 * k, ty - 60 * k, 48 * k, '知音');
      }
      return c.toDataURL('image/png');
    }, [w, h, mode]);
    fs.writeFileSync(path.join(OUT, name + '.png'), Buffer.from(data.split(',')[1], 'base64'));
    console.log('wrote', name);
  }
  // gameplay screenshots at 1920x1080
  const shots = [[0, 3, 3300, ['water']], [1, 2, 3200, ['water', 'wind']], [2, 4, 4500, ['water', 'wind', 'mountain']], [3, 1, 2150, ['water', 'wind', 'mountain', 'moon']], [2, 1, 2300, ['water', 'wind']]];
  let i = 0;
  for (const [ch, cp, x, mel] of shots) {
    await p.evaluate(([ch, cp, x, mel]) => { GAME.save.melodies = mel; GAME.menuStack = []; GAME.loadLevel(ch, cp); GAME.state = 'play'; GAME.fade = 0; GAME.fadeTarget = 0; GAME.world.triggers.forEach(t => t.done = true); GAME.world.npcs.forEach(n => n.met = true); GAME.dialog = null; GAME.script = null; GAME.player.x = x; GAME.snapCam(); }, [ch, cp, x, mel]);
    await p.waitForTimeout(2500);
    await p.screenshot({ path: path.join(OUT, `screenshot_${++i}.png`), timeout: 120000 });
    console.log('screenshot', i);
  }
  await b.close();
})();
