'use strict';
// ---------- painted scenes for title, prologue, epilogue ----------
function paintScene(o) {
  const c = makeCanvas(VW * RS, VH * RS), x = c.getContext('2d');
  x.scale(RS, RS);
  const col = !!o.colored;
  x.drawImage(GAME.paper, 0, 0, VW, VH);
  if (o.night) { const g = x.createLinearGradient(0, 0, 0, VH); g.addColorStop(0, 'rgba(20,22,34,.92)'); g.addColorStop(1, 'rgba(40,40,52,.75)'); x.fillStyle = g; x.fillRect(0, 0, VW, VH); }
  else {
    const g = x.createLinearGradient(0, 0, 0, VH * .7); g.addColorStop(0, col ? 'rgba(200,220,215,.5)' : 'rgba(200,196,186,.3)'); g.addColorStop(1, 'rgba(238,230,212,0)'); x.fillStyle = g; x.fillRect(0, 0, VW, VH);
    if (o.sun !== false) blob(x, VW * .78, 150, 44, 44, col ? rgba(PAL.vermil, .6) : ink(.15));
  }
  const sd = o.seed || 1;
  paintMountains(x, VW, VH, { baseY: 400, height: 250, freq: .0036, sharp: 1.5, alpha: .2, blur: 2.2, seed: sd + 11, fade: 220 }, col);
  paintMountains(x, VW, VH, { baseY: 470, height: 250, freq: .0052, sharp: 1.4, alpha: .3, blur: .8, line: 1.1, cun: .3, dots: .14, seed: sd + 23 }, col);
  paintMountains(x, VW, VH, { baseY: 560, height: 220, freq: .0075, sharp: 1.3, alpha: .42, line: 1.8, cun: .55, dots: .3, trees: .2, seed: sd + 37 }, col);
  if (o.water !== false) {
    const g = x.createLinearGradient(0, 560, 0, VH); g.addColorStop(0, col ? 'rgba(80,130,140,.35)' : 'rgba(60,60,64,.25)'); g.addColorStop(1, col ? 'rgba(40,80,100,.5)' : 'rgba(30,30,32,.45)');
    x.fillStyle = g; x.fillRect(0, 580, VW, VH);
    x.strokeStyle = 'rgba(240,232,215,.35)'; x.lineWidth = 1.2;
    for (let row = 0; row < 6; row++) { x.beginPath(); for (let px = (row % 2) * 24 - 48; px < VW; px += 48) { const yy = 600 + row * 22; x.moveTo(px, yy); x.quadraticCurveTo(px + 12, yy - 8, px + 24, yy); x.quadraticCurveTo(px + 36, yy - 8, px + 48, yy); } x.stroke(); }
  }
  // islet with pavilion
  if (o.pavilion) {
    const r = rng(sd);
    const px = o.pavilion[0], py = o.pavilion[1], s = o.pavilion[2];
    x.fillStyle = 'rgba(238,230,212,1)';
    x.beginPath(); x.moveTo(px - 260 * s, py + 30 * s); x.quadraticCurveTo(px - 200 * s, py - 10, px, py); x.quadraticCurveTo(px + 200 * s, py - 10, px + 280 * s, py + 30 * s); x.closePath(); x.fill();
    const g = x.createLinearGradient(0, py, 0, py + 30 * s); g.addColorStop(0, col ? rgba(PAL.green, .5) : ink(.35)); g.addColorStop(1, ink(.05)); x.fillStyle = g; x.fill();
    brush(x, quad([px - 260 * s, py + 30 * s], [px, py - 14], [px + 280 * s, py + 30 * s], 16), 4, ink(.85), .1, .2);
    paintPine(x, px - 170 * s, py + 4, .9 * s, r, col, o.snow);
    paintWillow(x, px + 210 * s, py + 10, .8 * s, r, col);
    paintPavilion(x, px, py, s, col, o.snow);
    (o.figures || []).forEach(f => paintSeatedFigure(x, px + f.dx * s, py - 16 * s, s * .9, f));
  }
  return c;
}

class Cutscene {
  constructor(game, lines, panels, panelOf, done, o = {}) {
    this.g = game; this.lines = lines; this.panels = panels; this.panelOf = panelOf; this.done = done;
    this.i = 0; this.t = 0; this.lt = 0; this.hold = 0; this.dur = o.dur || 6; this.fin = false; this.o = o;
  }
  update(dt, inp) {
    this.t += dt; this.lt += dt;
    if (inp.down('pause')) { this.hold += dt; if (this.hold > .9) return this.finish(); } else this.hold = 0;
    if ((inp.pressed('confirm') || inp.pressed('jump')) && this.lt > .8) this.next();
    if (this.lt > this.dur) this.next();
  }
  next() { this.i++; this.lt = 0; if (this.i >= this.lines.length) this.finish(); }
  finish() { if (this.fin) return; this.fin = true; this.done(); }
  draw(ctx) {
    const i = Math.min(this.i, this.lines.length - 1);
    const pi = this.panelOf(i), prev = i > 0 ? this.panelOf(i - 1) : pi;
    const fadeP = pi !== prev ? clamp(this.lt / 1.2, 0, 1) : 1;
    const drawPanel = (k, a) => {
      const p = this.panels[k]; if (!p) return;
      const z = 1.06 - .05 * clamp(this.t / 40, 0, 1);
      ctx.save(); ctx.globalAlpha = a; ctx.translate(VW / 2, VH / 2); ctx.scale(z, z); ctx.translate(-VW / 2, -VH / 2);
      if (p.c) ctx.drawImage(p.c, 0, 0, VW, VH);
      if (p.dyn) p.dyn(ctx, this.lt, this.t);
      ctx.restore();
    };
    ctx.fillStyle = rgba(PAL.paper, 1); ctx.fillRect(0, 0, VW, VH);
    if (fadeP < 1) drawPanel(prev, 1);
    drawPanel(pi, fadeP);
    ctx.drawImage(this.g.vignette, 0, 0, VW, VH);
    // caption
    const line = this.lines[i], a = clamp(this.lt / .7, 0, 1) * clamp((this.dur - this.lt) / .6, 0, 1);
    const g = ctx.createLinearGradient(0, VH - 170, 0, VH); g.addColorStop(0, 'rgba(238,230,212,0)'); g.addColorStop(.45, 'rgba(238,230,212,.85)'); g.addColorStop(1, 'rgba(238,230,212,.95)');
    ctx.fillStyle = g; ctx.fillRect(0, VH - 170, VW, 170);
    ctx.globalAlpha = a; ctx.fillStyle = ink(.92); ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.font = LANG === 'zh' ? '30px XWBody' : '24px XWBody';
    wrapText(ctx, tr(line), VW / 2, VH - 82, 1000, LANG === 'zh' ? 42 : 34);
    ctx.globalAlpha = 1;
    ctx.font = '15px XWBody'; ctx.fillStyle = ink(.4); ctx.textAlign = 'right'; ctx.fillText(tr(GAME && GAME.input.device === 'touch' ? STR_TOUCH.skip : STR.skip), VW - 30, VH - 24);
    if (this.hold > 0) { ctx.strokeStyle = rgba(PAL.vermil, .9); ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(VW - 200, VH - 25, 9, -Math.PI / 2, -Math.PI / 2 + TAU * this.hold / .9); ctx.stroke(); }
  }
}
function wrapText(ctx, text, x, y, maxW, lh) {
  const out = [];
  for (const para of String(text).split('\n')) {
    const words = LANG === 'zh' ? [...para] : para.split(' ');
    let line = '';
    for (const w of words) {
      const test = line ? (LANG === 'zh' ? line + w : line + ' ' + w) : w;
      // kinsoku: closing punctuation never starts a line (it may hang past the margin)
      if (ctx.measureText(test).width > maxW && line && !(LANG === 'zh' && '，。、；：！？”’）》」…'.includes(w))) { out.push(line); line = w; } else line = test;
    }
    out.push(line);
  }
  const y0 = y - (out.length - 1) * lh / 2;
  out.forEach((l, i) => ctx.fillText(l, x, y0 + i * lh));
  return out.length;
}

function makePrologue(game, done) {
  const P0 = { c: paintScene({ colored: true, pavilion: [820, 560, 1.15], figures: [{ dx: -32, qin: true }, { dx: 34, brush: true, beard: true }], seed: 3 }) };
  const P1 = { c: paintScene({ colored: false, pavilion: [820, 560, 1.15], figures: [{ dx: 34, beard: true, alpha: .8 }], seed: 3 }) };
  const P2 = {
    c: null, dyn: (ctx, lt) => {
      ctx.fillStyle = 'rgba(18,18,24,1)'; ctx.fillRect(0, 0, VW, VH);
      ctx.save(); ctx.globalAlpha = .9; ctx.drawImage(P1.c, 240, 120, 800, 450); ctx.restore();
      ctx.fillStyle = 'rgba(18,18,24,.45)'; ctx.fillRect(240, 120, 800, 450);
      const lamp = ctx.createRadialGradient(640, 330, 20, 640, 330, 600); lamp.addColorStop(0, 'rgba(255,200,120,.18)'); lamp.addColorStop(1, 'rgba(0,0,0,.6)'); ctx.fillStyle = lamp; ctx.fillRect(0, 0, VW, VH);
      // brush
      ctx.save(); ctx.translate(700, 0); ctx.rotate(.12);
      ctx.fillStyle = 'rgba(110,80,50,1)'; ctx.fillRect(-8, -60, 16, 230);
      ctx.fillStyle = ink(.95); ctx.beginPath(); ctx.moveTo(-10, 170); ctx.quadraticCurveTo(-12, 210, 0, 236); ctx.quadraticCurveTo(12, 210, 10, 170); ctx.fill();
      ctx.restore();
      const t = clamp((lt - 1.2) / 1.6, 0, 1);
      if (t < 1) { const dy = 240 + easeInOut(t) * 260; blob(ctx, 670 + t * 4, dy, 6, 9, ink(.95)); }
      else { const k = clamp((lt - 2.8) / .8, 0, 1); for (let i = 0; i < 9; i++) { const a = i / 9 * TAU; blob(ctx, 674 + Math.cos(a) * 26 * k, 500 + Math.sin(a) * 9 * k, 4 * (1 - k * .5), 3, ink(.9)); } blob(ctx, 674, 500, 14 * k + 4, 5, ink(.95)); }
    },
  };
  return new Cutscene(game, PROLOGUE, [P0, P1, P2], i => i < 3 ? 0 : i < 5 ? 1 : 2, done, { dur: 6.2 });
}
// Yunsou's study at night; the scroll on the wall has regained colour up to `progress` (0–1)
function paintStudy(progress, ch) {
  const c = makeCanvas(VW * RS, VH * RS), x = c.getContext('2d');
  x.scale(RS, RS);
  x.drawImage(GAME.paper, 0, 0, VW, VH);
  const wall = x.createLinearGradient(0, 0, 0, VH); wall.addColorStop(0, 'rgba(44,36,30,.92)'); wall.addColorStop(1, 'rgba(24,20,18,.96)');
  x.fillStyle = wall; x.fillRect(0, 0, VW, VH);
  // window
  const wx = 90, wy = 110, ww = 260, wh = 300;
  const sky = [['rgba(60,70,80,1)', 'rgba(90,100,110,1)'], ['rgba(150,180,170,1)', 'rgba(200,214,200,1)'], ['rgba(170,120,80,1)', 'rgba(220,180,130,1)'], ['rgba(30,36,56,1)', 'rgba(70,80,100,1)']][ch];
  const sg = x.createLinearGradient(0, wy, 0, wy + wh); sg.addColorStop(0, sky[0]); sg.addColorStop(1, sky[1]); x.fillStyle = sg; x.fillRect(wx, wy, ww, wh);
  x.strokeStyle = 'rgba(70,50,34,1)'; x.lineWidth = 10; x.strokeRect(wx, wy, ww, wh);
  x.lineWidth = 4; for (let i = 1; i < 4; i++) { x.beginPath(); x.moveTo(wx + ww * i / 4, wy); x.lineTo(wx + ww * i / 4, wy + wh); x.stroke(); x.beginPath(); x.moveTo(wx, wy + wh * i / 4); x.lineTo(wx + ww, wy + wh * i / 4); x.stroke(); }
  // the scroll on the wall: ink on the right, colour returning from the left
  const fx = 470, fy = 80, fw = 620, fh = 340;
  const inkS = paintScene({ colored: false, pavilion: [880, 590, .9], seed: 21 }), colS = paintScene({ colored: true, pavilion: [880, 590, .9], seed: 21 });
  x.fillStyle = 'rgba(120,80,50,1)'; x.fillRect(fx - 14, fy - 22, fw + 28, 14); x.fillRect(fx - 14, fy + fh + 8, fw + 28, 14);
  x.drawImage(inkS, fx, fy, fw, fh);
  x.save(); x.beginPath(); x.rect(fx, fy, fw * progress, fh); x.clip(); x.drawImage(colS, fx, fy, fw, fh); x.restore();
  inkS.width = inkS.height = 0; colS.width = colS.height = 0;
  x.strokeStyle = 'rgba(60,40,26,1)'; x.lineWidth = 3; x.strokeRect(fx, fy, fw, fh);
  // desk, lamp, painter
  x.fillStyle = 'rgba(58,38,26,1)'; x.fillRect(120, 560, 1040, 26); x.fillRect(160, 586, 20, 134); x.fillRect(1100, 586, 20, 134);
  const lamp = x.createRadialGradient(300, 520, 10, 300, 520, 520); lamp.addColorStop(0, 'rgba(255,200,120,.45)'); lamp.addColorStop(.5, 'rgba(255,190,110,.12)'); lamp.addColorStop(1, 'rgba(0,0,0,0)');
  x.fillStyle = lamp; x.fillRect(0, 0, VW, VH);
  x.fillStyle = 'rgba(180,120,70,1)'; x.fillRect(288, 500, 24, 60); blob(x, 300, 494, 9, 12, 'rgba(255,220,150,.95)');
  paintSeatedFigure(x, 560, 560, 1.9, { beard: true, brush: true, robe: 'rgba(214,206,190,.97)' });
  return c;
}
function makeInterlude(game, ch, done) {
  const study = { c: paintStudy((ch + 1) / 4, ch), dyn: (ctx, lt) => {
    ctx.save(); ctx.beginPath(); ctx.rect(90, 110, 260, 300); ctx.clip();
    for (let i = 0; i < 40; i++) {
      const sd = i * 97.13, px = 90 + ((sd * 13.7) % 260), sp = [420, 14, 40, 55][ch];
      const py = 110 + (((sd * 7.1) + lt * sp) % 300);
      if (ch === 0) { ctx.strokeStyle = 'rgba(200,210,220,.5)'; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(px, py); ctx.lineTo(px - 4, py + 18); ctx.stroke(); }
      else if (ch === 1) { if (i < 10) blob(ctx, px + Math.sin(lt + i) * 10, 110 + ((sd * 3.3) % 300) + Math.cos(lt * .8 + i) * 8, 2.2, 2.2, `rgba(255,240,150,${.4 + .4 * Math.sin(lt * 3 + i)})`); }
      else if (ch === 2) { if (i < 14) blob(ctx, px + Math.sin(lt * 1.5 + i) * 16, py, 4, 2.5, 'rgba(196,90,40,.85)'); }
      else blob(ctx, px + Math.sin(lt + i) * 8, py, 2.2, 2.2, 'rgba(250,250,255,.9)');
    }
    ctx.restore();
  } };
  const scenes = [
    { colored: true, pavilion: [820, 570, 1.1], figures: [{ dx: -30, qin: true }], seed: 3 },
    { colored: true, pavilion: [760, 570, 1.05], figures: [{ dx: 30, beard: true }], seed: 12, water: false },
    { colored: true, pavilion: [640, 580, 1], figures: [{ dx: 26, beard: true }], seed: 25, water: false },
    { colored: false, night: true, snow: true, pavilion: [700, 590, 1], figures: [{ dx: 30, beard: true }], seed: 31, sun: false },
  ];
  const mem = { c: paintScene(scenes[ch]) };
  return new Cutscene(game, INTERLUDES[ch], [study, mem], i => i < 2 ? 0 : 1, done, { dur: 5.6 });
}
function makeEpilogue(game, done) {
  const base = paintScene({ colored: false, pavilion: [640, 560, 1.2], seed: 9, sun: false });
  const E0 = { c: base, dyn: (ctx, lt) => { const k = clamp(lt / 5, 0, 1); for (let i = 0; i < 14; i++) { const a = i / 14 * TAU + lt * .2; const d = 40 + k * 380; blob(ctx, 640 + Math.cos(a) * d, 300 + Math.sin(a) * d * .5, 70 * (1 - k) + 6, 40 * (1 - k) + 4, ink(.85 * (1 - k))); } } };
  const E1 = { c: paintScene({ colored: true, pavilion: [640, 560, 1.2], figures: [{ dx: -20, qin: true, robe: 'rgba(250,247,240,1)' }], seed: 9 }) };
  const E2 = { c: paintScene({ colored: true, pavilion: [640, 560, 1.2], figures: [{ dx: -34, qin: true }, { dx: 30, qin: false, beard: false }], seed: 9 }) };
  const E3 = { c: paintScene({ colored: true, pavilion: [880, 590, .9], figures: [{ dx: -34, qin: true }, { dx: 30 }], seed: 21 }) };
  const all = PAGES.every((_, i) => game.save.scrolls.includes(i));
  const lines = all ? EPILOGUE.concat(TRUE_END) : EPILOGUE;
  return new Cutscene(game, lines, [E0, E1, E2, E3], i => Math.min(i, 3), done, { dur: 7 });
}
