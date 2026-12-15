'use strict';
// ---------- Themes & level runtime ----------
const THEMES = {
  spring: {
    sky: [[205, 222, 214], .45], sun: { x: .8, y: .2, r: 42, a: .55 },
    mount: [
      { p: .12, baseY: 385, height: 250, freq: .0034, sharp: 1.5, alpha: .2, blur: 2.4, seed: 11, fade: 240 },
      { p: .3, baseY: 455, height: 250, freq: .005, sharp: 1.35, alpha: .3, blur: .9, line: 1.1, cun: .3, dots: .14, seed: 23 },
      { p: .55, baseY: 528, height: 210, freq: .0078, sharp: 1.25, alpha: .42, line: 1.8, cun: .55, dots: .3, trees: .22, seed: 37 }],
    trees: ['willow', 'peach', 'pine', 'peach'], gap: [300, 620], grass: true, particle: 'petal', top: [98, 146, 92], mid: [150, 130, 80],
  },
  summer: {
    sky: [[200, 222, 210], .45], sun: { x: .7, y: .16, r: 36, a: .45 },
    mount: [
      { p: .12, baseY: 385, height: 300, freq: .006, sharp: 2.3, cut: .34, alpha: .2, blur: 2.4, seed: 12, fade: 240 },
      { p: .3, baseY: 455, height: 290, freq: .0085, sharp: 2.1, cut: .33, alpha: .3, blur: .8, line: 1.1, cun: .32, dots: .2, seed: 24, ca: [52, 120, 120], cb: [80, 140, 90] },
      { p: .55, baseY: 528, height: 230, freq: .011, sharp: 1.9, cut: .32, alpha: .4, line: 1.8, cun: .5, dots: .35, trees: .3, seed: 38, ca: [52, 120, 120], cb: [80, 140, 90] }],
    trees: ['bamboo', 'bamboo', 'bamboo', 'pine'], gap: [170, 360], grass: true, particle: 'leaf', top: [80, 140, 96], mid: [120, 140, 90],
  },
  autumn: {
    sky: [[230, 210, 180], .45], sun: { x: .76, y: .28, r: 50, a: .6 },
    mount: [
      { p: .12, baseY: 385, height: 260, freq: .0036, sharp: 1.6, alpha: .2, blur: 2.4, seed: 13, fade: 240, ca: [110, 110, 120], cb: [170, 120, 80], cc: [190, 110, 60] },
      { p: .3, baseY: 455, height: 260, freq: .0055, sharp: 1.5, alpha: .3, blur: .9, line: 1.1, cun: .32, dots: .16, seed: 25, ca: [80, 100, 110], cb: [180, 110, 60], cc: [196, 90, 50] },
      { p: .55, baseY: 528, height: 210, freq: .0082, sharp: 1.3, alpha: .42, line: 1.8, cun: .55, dots: .3, trees: .25, seed: 39, ca: [70, 96, 100], cb: [176, 100, 54], cc: [190, 80, 44] }],
    trees: ['maple', 'pine', 'maple', 'maple'], gap: [280, 560], grass: true, autumn: true, particle: 'maple', top: [178, 112, 60], mid: [170, 110, 70],
  },
  winter: {
    night: true, sky: [[40, 50, 72], .9], moon: { x: .72, y: .18, r: 34 },
    mount: [
      { p: .12, baseY: 385, height: 270, freq: .0036, sharp: 1.6, alpha: .3, blur: 2.2, seed: 14, fade: 240, snow: true },
      { p: .3, baseY: 455, height: 260, freq: .0054, sharp: 1.45, alpha: .42, blur: .8, line: 1.1, cun: .3, seed: 26, snow: true },
      { p: .55, baseY: 528, height: 220, freq: .008, sharp: 1.3, alpha: .55, line: 1.8, cun: .5, trees: .25, seed: 40, snow: true }],
    trees: ['plum', 'pineSnow', 'pineSnow', 'plum'], gap: [320, 640], snow: true, particle: 'snow', top: [220, 228, 240], mid: [150, 160, 180],
  },
  finale: {
    night: true, sky: [[34, 32, 40], .9], moon: { x: .5, y: .2, r: 30 },
    mount: [
      { p: .12, baseY: 385, height: 300, freq: .0045, sharp: 2, alpha: .35, blur: 2.4, seed: 15, fade: 240 },
      { p: .3, baseY: 455, height: 280, freq: .0065, sharp: 1.8, alpha: .45, blur: .9, line: 1.2, cun: .35, seed: 27 },
      { p: .55, baseY: 528, height: 220, freq: .009, sharp: 1.6, alpha: .58, line: 2, cun: .55, dots: .3, seed: 41 }],
    trees: ['dead', 'pine', 'dead'], gap: [380, 700], particle: 'ash', top: [120, 120, 130], mid: [90, 90, 100],
  },
};

let RS = 1; // render scale for pre-painted layers

class World {
  constructor(def, game) {
    this.def = def; this.game = game;
    this.id = def.id; this.theme = def.theme; this.T = THEMES[def.theme];
    this.w = def.w; this.h = def.h; this.seed = def.seed;
    const sv = game.save;
    this.solids = def.solids.map(s => ({ ...s }));
    this.waters = def.waters.map(w => ({ ...w, y: w.isHigh ? w.high : w.low, bottom: this.h + 300, dy: 0 }));
    this.lotus = def.lotus.map(l => ({ ...l, x: l.cx - l.w / 2, y: 0, w: l.w, h: 12, oneway: true, dy: 0 }));
    this.pillars = def.pillars.map(p => ({ ...p, h: p.raised ? p.hi : 0, dy: 0 }));
    this.fogs = def.fogs.map(f => ({ ...f, alpha: 1 }));
    this.hidden = def.hidden.map(h => ({ ...h, h: 12, vis: 0, oneway: true }));
    this.gates = def.gates.map(g => ({ ...g, open: 0, opening: false }));
    this.steles = def.steles.map(s => ({ ...s, progress: 0, solved: false }));
    this.thorns = def.thorns.map(t => ({ ...t }));
    this.enemies = def.enemies.map((e, i) => ({ ...e, x0: e.x, y0: e.y, prog: 0, dying: 0, ph: i * 1.3, face: 1, dead: false, state: 'hover', cd: 1 + (i % 3) }));
    this.projs = [];
    this.strings = (def.strings || []).map(q => ({ ...q, h: 10, oneway: true, on: 0, dy: 0 }));
    this.bells = (def.bells || []).map(b => ({ ...b, lit: 0, swing: 0, solved: false }));
    this.clouds = (def.clouds || []).map(c => ({ ...c, x: c.x0, y: c.y0, h: 14, oneway: true, dx: 0, dy: 0 }));
    this.drafts = (def.drafts || []).map(d => ({ ...d, on: 0 }));
    this.drips = (def.drips || []).map(d => ({ ...d, t: d.ph, drop: null }));
    this.guardianDef = def.guardian || null;
    this.npcs = def.npcs.map(n => ({ ...n, met: false, awake: false }));
    this.scrolls = def.scrolls.filter(s => !sv.scrolls.includes(s.idx)).map(s => ({ ...s }));
    this.cps = def.cps.map(c => ({ ...c, lit: false }));
    this.signs = def.signs.map(s => ({ ...s, a: 0 }));
    this.triggers = def.triggers.map(t => ({ ...t, done: false }));
    this.exit = def.exit; this.arena = def.arena;
    this.lotus.forEach(l => { l.y = this.waters[l.water].y - 3; });
    this.moonT = 0; this.bloom = 0; this.walls = [];
    this.t = 0;
    this.buildDecor();
  }

  // ---------- decor placement ----------
  buildDecor() {
    const r = rng(this.seed), T = this.T;
    const avoid = [...this.npcs, ...this.steles, ...this.cps, ...this.signs, ...this.def.decor, ...this.bells, ...this.drafts.map(d => ({ x: d.x + d.w / 2 })), ...(this.exit ? [this.exit] : [])].map(o => o.x);
    const decor = this.def.decor.map(d => ({ ...d, back: true }));
    const grounds = this.solids.filter(s => s.kind === 'ground');
    for (const g of grounds) {
      let x = g.x + rr(r, 40, 160);
      while (x < g.x + g.w - 50) {
        const ok = !avoid.some(a => Math.abs(a - x) < 110) && !this.pillars.some(p => x > p.x - 50 && x < p.x + p.w + 50) && !this.gates.some(q => Math.abs(q.x - x) < 90);
        if (ok) decor.push({ type: T.trees[(r() * T.trees.length) | 0], x, y: g.y, s: rr(r, .7, 1.05), seed: (r() * 1e6) | 0 });
        x += rr(r, T.gap[0], T.gap[1]);
      }
      if (r() < .5) { const rx = g.x + r() * g.w; if (!avoid.some(a => Math.abs(a - rx) < 80)) decor.push({ type: 'rockDecor', x: rx, y: g.y, s: rr(r, .6, 1), seed: (r() * 1e6) | 0 }); }
    }
    this.decor = decor;
  }

  // ---------- pre-painting ----------
  paintLayers(colored) {
    const T = this.T, layers = [];
    for (const o of T.mount) {
      const lw = VW + (this.w - VW) * o.p + 60, lh = VH + 120;
      const c = makeCanvas(lw * RS, lh * RS), x = c.getContext('2d');
      x.scale(RS, RS);
      paintMountains(x, lw, lh, o, colored);
      if (this.theme === 'autumn' && o.p === .3) { const pr = rng(5); for (let k = 0; k < 3; k++) paintPagoda(x, 500 + k * 1100 + rr(pr, 0, 300), ridgeY(500 + k * 1100, o) + 40, .7, colored ? .55 : .4); }
      if (this.theme === 'spring' && o.p === .55) for (let k = 0; k < 4; k++) paintBridgeArch(x, 700 + k * 1300, 640, 90, 1, .35);
      layers.push({ p: o.p, c });
    }
    return layers;
  }
  paintWorld(colored) {
    const c = makeCanvas(this.w * RS, this.h * RS), x = c.getContext('2d');
    x.scale(RS, RS);
    const T = this.T, snow = !!T.snow;
    // big back structures
    for (const d of this.decor.filter(d => d.back)) this.paintDecor(x, d, colored);
    const gs = this.solids.filter(s => s.kind === 'ground').sort((a, b) => b.y - a.y);
    gs.forEach((s, i) => this.paintGroundFaded(x, s, colored, rng(this.seed + i * 7 + 1)));
    for (const d of this.decor.filter(d => !d.back)) this.paintDecor(x, d, colored);
    this.solids.forEach((s, i) => { if (s.kind === 'rock' || s.kind === 'pinnacle') this.paintRock(x, s, colored, rng(this.seed + i * 13)); });
    // grass
    if (T.grass) for (const s of gs) { const r = rng(this.seed + s.x); for (let gx = s.x + 10; gx < s.x + s.w - 10; gx += rr(r, 18, 60)) paintGrass(x, gx, s.y + 1, rr(r, .7, 1.3), r, colored, T.autumn); }
    if (T.autumn && colored) for (const s of gs) { const r = rng(s.x + 3); for (let k = 0; k < s.w / 25; k++) blob(x, s.x + r() * s.w, s.y + rr(r, -1, 3), rr(r, 2, 4), rr(r, 1, 2), rgba([lerp(170, 220, r()), lerp(60, 120, r()), 40], .75)); }
    this.thorns.forEach(t => drawThorns(x, t, 0));
    if (this.exit) paintMoonGate(x, this.exit.x, this.exit.y, 1, colored, snow);
    // rice-paper fibre over everything painted (baked in, so it costs nothing per frame)
    if (!World.grain) World.grain = makeGrain(256);
    x.save(); x.globalCompositeOperation = 'source-atop'; x.fillStyle = x.createPattern(World.grain, 'repeat'); x.globalAlpha = .9; x.fillRect(0, 0, this.w, this.h); x.restore();
    return c;
  }
  paintDecor(x, d, colored) {
    const r = rng(d.seed * 977 + 13), snow = !!this.T.snow;
    switch (d.type) {
      case 'pine': paintPine(x, d.x, d.y, d.s, r, colored, false); break;
      case 'pineSnow': paintPine(x, d.x, d.y, d.s, r, colored, true); break;
      case 'willow': paintWillow(x, d.x, d.y, d.s, r, colored); break;
      case 'peach': paintBlossomTree(x, d.x, d.y, d.s, r, colored, 'peach'); break;
      case 'plum': paintBlossomTree(x, d.x, d.y, d.s, r, colored, 'plum'); break;
      case 'maple': paintBlossomTree(x, d.x, d.y, d.s * 1.1, r, colored, 'maple'); break;
      case 'bamboo': paintBamboo(x, d.x, d.y, d.s, r, colored); break;
      case 'dead': paintDeadTree(x, d.x, d.y, d.s, r); break;
      case 'rockDecor': paintRockDecor(x, d.x - 30 * d.s, d.y + 2, 60 * d.s, 26 * d.s, r, colored, snow); break;
      case 'hut': paintHut(x, d.x, d.y, d.s, r, colored); break;
      case 'pavilion': paintPavilion(x, d.x, d.y, d.s, colored, snow); break;
      case 'temple': paintTemple(x, d.x, d.y, d.s, colored, snow); break;
      case 'bridgeArch': paintBridgeArch(x, d.x, d.y + 30, 160, 1, .5); break;
      case 'pagoda': paintPagoda(x, d.x, d.y, d.s, colored ? .8 : .6); break;
      case 'moonGate': paintMoonGate(x, d.x, d.y, d.s, colored, snow); break;
    }
  }
  neighborTop(x) { // highest ground top at column x (excluding)
    let best = Infinity;
    for (const s of this.solids) if (s.kind === 'ground' && x >= s.x && x < s.x + s.w) best = Math.min(best, s.y);
    return best;
  }
  // the earth below a ledge melts into cloud, as mountains do in a landscape scroll
  paintGroundFaded(x, s, colored, r) {
    const ox = s.x - 40, oy = s.y - 50, w = s.w + 80, h = this.h + 40 - oy;
    const c = makeCanvas(w * RS, h * RS), t = c.getContext('2d');
    t.scale(RS, RS); t.translate(-ox, -oy);
    this.paintGround(t, s, colored, r);
    this.paintEarth(t, s, colored, r);
    t.setTransform(1, 0, 0, 1, 0, 0); t.scale(RS, RS); t.translate(-ox, -oy);
    t.globalCompositeOperation = 'destination-out';
    const f0 = s.y + 150, f1 = s.y + 440;
    const g = t.createLinearGradient(0, f0, 0, f1); g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(.55, 'rgba(0,0,0,.55)'); g.addColorStop(1, 'rgba(0,0,0,1)');
    t.fillStyle = g; t.fillRect(ox, f0, w, Math.max(f1, this.h + 40) - f0 + 1);
    t.fillStyle = '#000'; t.fillRect(ox, f1, w, this.h + 60);
    x.drawImage(c, ox, oy, w, h);
    c.width = c.height = 0;
  }
  // boulders, soil and roots inside the cliff body (斧劈皴 on the stones, moss dots)
  paintEarth(x, s, colored, r) {
    const T = this.T, snow = !!T.snow, night = !!T.night;
    const tint = colored ? (this.theme === 'autumn' ? [150, 100, 60] : this.theme === 'winter' ? [96, 110, 140] : PAL.azure) : [24, 21, 19];
    // soil band under the turf
    const band = []; for (let px = s.x + 4; px <= s.x + s.w - 4; px += 16) band.push([px, s.y + 22 + (noise1(px * .02, s.y) - .5) * 10]);
    if (band.length > 2) dryBrush(x, band, 16, a => colored ? rgba([96, 74, 48], .06 + a * .1) : ink(.05 + a * .1), r, 5);
    // roots hanging from the turf
    for (let k = 0; k < s.w / 90; k++) {
      const rx = s.x + 20 + r() * (s.w - 40), L = rr(r, 26, 70), sw = rr(r, -14, 14);
      brush(x, quad([rx, s.y + 8], [rx + sw * .4, s.y + 8 + L * .5], [rx + sw, s.y + 8 + L], 8), rr(r, 1.2, 2.6), colored ? rgba([90, 66, 44], .5) : ink(.42), .1, .9, .05);
      if (r() < .6) brush(x, quad([rx + sw * .3, s.y + 8 + L * .3], [rx + sw * .3 + 8, s.y + L * .6], [rx + sw * .3 + rr(r, 4, 16), s.y + 10 + L * .8], 6), 1, colored ? rgba([90, 66, 44], .35) : ink(.3), .1, .9, .05);
    }
    // stones: angular tops, bases that melt into the wash (no outline below)
    const n = Math.floor(s.w / 85);
    for (let k = 0; k < n; k++) {
      const du = Math.pow(r(), 1.2), by = s.y + 70 + du * 300, bw = rr(r, 70, 190) * (1 - du * .3), bh = bw * rr(r, .35, .6);
      const bx = s.x + 14 + bw / 2 + r() * Math.max(1, s.w - 28 - bw);
      if (bx + bw / 2 > s.x + s.w - 12) continue;
      const fade = 1 - du * .6, top = by - bh, peak = bx + rr(r, -bw * .25, bw * .2);
      // silhouette: left foot → shoulders → peak → shoulders → right foot
      const sil = [[bx - bw / 2, by], [bx - bw * .46, by - bh * rr(r, .35, .6)], [bx - bw * rr(r, .2, .32), top + bh * rr(r, .1, .3)], [peak, top],
        [bx + bw * rr(r, .15, .3), top + bh * rr(r, .05, .25)], [bx + bw * .44, by - bh * rr(r, .3, .55)], [bx + bw / 2, by]];
      x.beginPath(); sil.forEach((p, i) => i ? x.lineTo(p[0], p[1]) : x.moveTo(p[0], p[1])); x.closePath();
      const g = x.createLinearGradient(bx - bw / 2, top, bx + bw * .2, by);
      g.addColorStop(0, rgba(tint, (colored ? .2 : .15) * fade)); g.addColorStop(.6, rgba(tint, .07 * fade)); g.addColorStop(1, rgba(tint, 0));
      x.fillStyle = g; x.fill();
      // the lit facet right of the peak is left almost bare (留白)
      x.save(); x.clip();
      x.beginPath(); x.moveTo(peak, top); x.lineTo(sil[4][0], sil[4][1]); x.lineTo(sil[5][0], sil[5][1]); x.lineTo(peak + bw * .08, by); x.closePath();
      x.fillStyle = `rgba(244,238,224,${.32 * fade})`; x.fill();
      // axe-cut strokes falling from the ridge
      for (let q = 0; q < 6; q++) {
        const u = r(), i0 = Math.min(5, Math.floor(u * 6)), p0 = sil[i0], p1 = sil[i0 + 1], f = r();
        const sx2 = lerp(p0[0], p1[0], f), sy2 = lerp(p0[1], p1[1], f) + 3, L = rr(r, 10, bh * .7);
        brush(x, [[sx2, sy2], [sx2 + L * .25, sy2 + L * .5], [sx2 + L * .32, sy2 + L]], rr(r, 2, 4.5), ink(.13 * fade), .05, .95, .05);
      }
      x.restore();
      // ridge line only, dry and broken
      dryBrush(x, sil.slice(1, 6), rr(r, 2.5, 4), a => ink((night ? .42 : .34) * fade * (.4 + a * .6)), r, 3);
      // moss dots / snow on the shoulders
      for (let q = 0; q < 6; q++) { const i0 = 1 + Math.floor(r() * 4), p0 = sil[i0], p1 = sil[i0 + 1], f = r(); blob(x, lerp(p0[0], p1[0], f), lerp(p0[1], p1[1], f) - 1, rr(r, 1.4, 3), rr(r, 1, 2), snow ? `rgba(250,250,255,${.85 * fade})` : colored ? rgba(PAL.green, .55 * fade) : ink(.42 * fade)); }
    }
  }
  paintGround(x, s, colored, r) {
    const T = this.T, snow = !!T.snow, bottom = this.h + 20;
    const top = [];
    for (let px = s.x; px <= s.x + s.w; px += 8) top.push([Math.min(px, s.x + s.w), s.y + Math.sin(px * .05) * 1.2 + (noise1(px * .02, s.x) - .5) * 3]);
    const leftExposed = this.neighborTop(s.x - 2) > s.y + 4, rightExposed = this.neighborTop(s.x + s.w + 2) > s.y + 4;
    const lx = s.x + (leftExposed ? 6 : 0), rx = s.x + s.w - (rightExposed ? 6 : 0);
    x.beginPath(); x.moveTo(lx - 2, bottom);
    x.lineTo(lx + 2, s.y + 30); x.lineTo(s.x, s.y + 2);
    top.forEach(p => x.lineTo(p[0], p[1]));
    x.lineTo(rx - 2, s.y + 30); x.lineTo(rx + 2, bottom); x.closePath();
    x.fillStyle = rgba(PAL.paper, 1); x.fill();
    const g = x.createLinearGradient(0, s.y, 0, s.y + 320);
    if (colored) { g.addColorStop(0, rgba(T.top, .62)); g.addColorStop(.2, rgba(T.mid, .42)); g.addColorStop(.7, rgba(PAL.ochre, .12)); g.addColorStop(1, rgba(PAL.ochre, .04)); }
    else { g.addColorStop(0, ink(snow ? .16 : .42)); g.addColorStop(.25, ink(.22)); g.addColorStop(.8, ink(.07)); g.addColorStop(1, ink(.03)); }
    x.fillStyle = g; x.fill();
    // concentrated ink under the edge
    for (let k = 0; k < 2; k++) {
      x.beginPath(); top.forEach((p, i) => i ? x.lineTo(p[0], p[1]) : x.moveTo(p[0], p[1]));
      for (let i = top.length - 1; i >= 0; i--) x.lineTo(top[i][0], top[i][1] + (10 + k * 22) * (.5 + noise1(top[i][0] * .013, s.x + k)));
      x.closePath(); x.fillStyle = colored ? rgba(T.top, snow ? .12 : .22) : ink(snow ? .05 : .1); x.fill();
    }
    // earth texture
    for (let k = 0; k < s.w / 5; k++) {
      const ex = s.x + r() * s.w, ey = s.y + 8 + Math.pow(r(), 1.8) * 200;
      if (ey > s.y + 260) continue;
      brush(x, [[ex, ey], [ex + rr(r, 6, 18), ey + rr(r, -2, 3)]], rr(r, 1, 2.4), colored ? rgba([70, 60, 40], .12 + r() * .15) : ink(.07 + r() * .16), .3, .4);
    }
    for (let k = 0; k < s.w / 40; k++) blob(x, s.x + r() * s.w, s.y + 4 + r() * 18, rr(r, 1, 2.4), rr(r, .8, 1.6), ink(.5));
    // strata & hemp-fibre strokes across the body (披麻皴)
    for (let yy = s.y + 70; yy < Math.min(bottom, s.y + 520); yy += rr(r, 40, 70)) {
      const pts = []; for (let px = s.x + 10; px <= s.x + s.w - 10; px += 24) pts.push([px, yy + Math.sin(px * .01 + yy) * 6 + (noise1(px * .03, yy) - .5) * 8]);
      if (pts.length > 2) dryBrush(x, pts, 5, a => colored ? rgba([90, 70, 50], .06 + a * .08) : ink(.04 + a * .08), r, 3);
    }
    for (let k = 0; k < s.w / 30; k++) {
      const hx = s.x + 10 + r() * (s.w - 20), hy = s.y + 40 + Math.pow(r(), 1.4) * 380, L = rr(r, 20, 60);
      brush(x, [[hx, hy], [hx + rr(r, -4, 4), hy + L * .5], [hx + rr(r, -6, 6), hy + L]], rr(r, 1, 2), colored ? rgba([70, 60, 40], .1 + r() * .12) : ink(.06 + r() * .12), .2, .5);
    }
    // top edge (dry brush)
    dryBrush(x, top, 7, a => ink(.55 + a * .35), r, 5);
    brush(x, top, 2.2, ink(.8), .02, .02, .6);
    // sides
    const side = (sx, dir) => {
      const pts = []; for (let k = 0; k <= 12; k++) pts.push([sx + dir * (Math.sin(k * 1.3) * 3 + k * .4), s.y + k * 22]);
      brush(x, pts, 7, ink(.8), 0, 1, .15); dryBrush(x, pts.map(p => [p[0] + dir * 6, p[1]]), 6, a => ink(.25 + a * .3), r, 4);
      for (let k = 0; k < 8; k++) { const yy = s.y + 20 + k * 28; brush(x, [[sx + dir * 4, yy], [sx + dir * 18, yy + 10], [sx + dir * 22, yy + 24]], 1.6, ink(.35), .2, .5); }
    };
    if (leftExposed) side(s.x, 1);
    if (rightExposed) side(s.x + s.w, -1);
    if (snow) {
      brush(x, top.map(p => [p[0], p[1] - 2]), 9, 'rgba(252,252,255,.97)', .03, .03, .6);
      brush(x, top.map(p => [p[0], p[1] + 6]), 3, colored ? 'rgba(120,140,180,.45)' : ink(.2), .05, .05, .4);
    }
  }
  paintRock(x, s, colored, r) {
    const T = this.T, snow = !!T.snow;
    const pin = s.kind === 'pinnacle', depth = pin ? Math.min(s.h, 420) : s.h + 26;
    const tint = colored ? (this.theme === 'autumn' ? [150, 100, 60] : PAL.azure) : [24, 21, 19];
    let L = [], R = [];
    if (pin) {
      for (let k = 0; k <= 12; k++) { const t = k / 12; L.push([s.x - 2 - t * 22 + Math.sin(k * 1.9) * 4, s.y + t * depth]); R.push([s.x + s.w + 2 + t * 20 + Math.sin(k * 2.3 + 1) * 4, s.y + t * depth]); }
    } else {
      const n = 10;
      for (let i = 0; i <= n; i++) { const t = i / n; L.push([s.x + s.w * t, s.y + depth * (.35 + .65 * Math.sin(t * Math.PI)) * rr(r, .8, 1.1)]); }
    }
    x.beginPath(); x.moveTo(s.x - 3, s.y); x.lineTo(s.x + s.w + 3, s.y);
    if (pin) { R.forEach(p => x.lineTo(p[0], p[1])); for (let i = L.length - 1; i >= 0; i--) x.lineTo(L[i][0], L[i][1]); }
    else for (let i = L.length - 1; i >= 0; i--) x.lineTo(L[i][0], L[i][1]);
    x.closePath();
    x.fillStyle = rgba(PAL.paper, 1); x.fill();
    const g = x.createLinearGradient(0, s.y, 0, s.y + depth);
    if (colored) { g.addColorStop(0, rgba(tint, .75)); g.addColorStop(.45, rgba(PAL.green, .38)); g.addColorStop(1, rgba(PAL.ochre, .12)); }
    else { g.addColorStop(0, ink(.6)); g.addColorStop(.5, ink(.3)); g.addColorStop(1, ink(.06)); }
    x.fillStyle = g; x.fill();
    // light face on one side (留白)
    x.save(); x.clip();
    const lg = x.createLinearGradient(s.x, 0, s.x + s.w, 0); lg.addColorStop(0, 'rgba(238,230,212,0)'); lg.addColorStop(.65, 'rgba(238,230,212,.45)'); lg.addColorStop(1, 'rgba(238,230,212,0)');
    x.fillStyle = lg; x.fillRect(s.x - 30, s.y + 10, s.w + 60, depth);
    // axe-cut strokes (斧劈皴)
    const k = pin ? s.w * .9 + depth * .25 : s.w * .3;
    for (let i = 0; i < k; i++) {
      const sx = s.x - 10 + r() * (s.w + 20), sy = s.y + 8 + Math.pow(r(), 1.3) * (pin ? depth * .9 : depth * .6), len = rr(r, 10, pin ? 34 : 18);
      brush(x, [[sx, sy], [sx - len * .35, sy + len * .5], [sx - len * .3, sy + len]], rr(r, 1.4, pin ? 4 : 2.6), colored ? rgba([30, 40, 40], .18 + r() * .25) : ink(.18 + r() * .3), .1, .6, .1);
    }
    for (let i = 0; i < (pin ? depth / 40 : 2); i++) { const yy = s.y + 20 + r() * depth * .9; brush(x, [[s.x - 20, yy], [s.x + s.w * .5, yy + rr(r, -4, 6)], [s.x + s.w + 20, yy + rr(r, -3, 8)]], 1.4, ink(.25), .3, .3); }
    x.restore();
    const topLine = []; for (let px = s.x - 3; px <= s.x + s.w + 3; px += 6) topLine.push([px, s.y + (noise1(px * .1, s.x) - .5) * 2]);
    brush(x, topLine, 4.5, ink(.9), .05, .05, .5);
    if (pin) { brush(x, wobble(L, 1, r), 4.5, ink(.85), 0, 1, .15); brush(x, wobble(R, 1, r), 3.5, ink(.75), 0, 1, .15); }
    else brush(x, wobble(L, 1.2, r), 3, ink(.8), .1, .1, .3);
    for (let i = 0; i < s.w / 22; i++) blob(x, s.x + r() * s.w, s.y + 2 + r() * 4, rr(r, 1.2, 2.6), rr(r, 1, 1.8), colored ? 'rgba(40,80,50,.8)' : ink(.7));
    if (snow) brush(x, topLine.map(p => [p[0], p[1] - 3]), 7, 'rgba(252,252,255,.97)', .1, .1, .5);
  }
  paintFront() {
    const p = 1.25, lw = VW + (this.w - VW) * p + 60, lh = VH + 240;
    const c = makeCanvas(lw * RS * .5, lh * RS * .5), x = c.getContext('2d');
    x.scale(RS * .5, RS * .5);
    const r = rng(this.seed + 99);
    x.filter = 'blur(3px)';
    for (let px = 600; px < lw; px += rr(r, 700, 1300)) {
      const kind = r();
      if (kind < .5) { for (let k = 0; k < 9; k++) { const a = -Math.PI / 2 + rr(r, -.9, .9), L = rr(r, 60, 150); brush(x, quad([px + k * 6, lh], [px + k * 6 + Math.cos(a) * L * .3, lh - L * .7], [px + k * 6 + Math.cos(a) * L, lh + Math.sin(a) * L], 8), rr(r, 5, 9), ink(.72), 0, 1, .05); } }
      else if (this.theme === 'summer') { for (let k = 0; k < 7; k++) { const sx = px + rr(r, -40, 40); brush(x, quad([sx, -10], [sx + 20, 40], [sx + rr(r, 40, 90), rr(r, 70, 130)], 8), rr(r, 10, 16), ink(.7), .05, .9, .03); } }
      else { const pts = bez([px, -20], [px + 60, 30], [px + 140, 20], [px + 260, 60], 14); brush(x, pts, 14, ink(.75), 0, 1, .2); if (this.T.trees.includes('pine') || this.T.trees.includes('pineSnow')) pineCluster(x, px + 250, 60, 44, r, false, !!this.T.snow); }
    }
    return { c, p };
  }
  // painting is split into steps so the loader can spread it over several frames
  prerenderSteps(colored) {
    const g = {};
    return [
      () => { g.layers = this.paintLayers(colored); },
      () => { g.world = this.paintWorld(colored); },
      () => { if (colored) this.gfxColor = g; else this.gfxInk = g; if (!this.front) this.front = this.paintFront(); },
    ];
  }
  prerender(colored) {
    if (colored ? this.gfxColor : this.gfxInk) return;
    for (const step of this.prerenderSteps(colored)) step();
  }
  // release one painted set (ink or colour); width=0 frees the bitmap at once on iOS/Android
  freeSet(colored) {
    const g = colored ? this.gfxColor : this.gfxInk; if (!g) return;
    (g.layers || []).forEach(l => { l.c.width = l.c.height = 0; });
    if (g.world) g.world.width = g.world.height = 0;
    if (colored) this.gfxColor = null; else this.gfxInk = null;
  }
  dispose() {
    this.freeSet(false); this.freeSet(true);
    if (this.front) { this.front.c.width = this.front.c.height = 0; this.front = null; }
  }

  // ---------- runtime ----------
  colliders() {
    const out = this.solids.slice();
    for (const l of this.lotus) out.push(l);
    for (const p of this.pillars) if (p.h > 1) { p.x2 = p.x; out.push({ x: p.x, y: p.base - p.h, w: p.w, h: p.h, ref: p, dy: p.dy }); }
    for (const f of this.fogs) if (f.alpha > .4) out.push(f);
    for (const h of this.hidden) if (h.vis > .6) out.push(h);
    for (const g of this.gates) if (g.open < .7) out.push({ x: g.x, y: g.y + g.h * easeInOut(g.open), w: g.w, h: g.h * (1 - easeInOut(g.open)), ref: g });
    for (const q of this.strings) if (q.on > 0) out.push(q);
    for (const c of this.clouds) out.push(c);
    for (const w of this.walls) out.push(w);
    return out;
  }
  update(dt) {
    this.t += dt;
    for (const w of this.waters) {
      const tgt = w.isHigh ? w.high : w.low, prev = w.y;
      w.y += clamp(tgt - w.y, -150 * dt, 150 * dt); w.dy = w.y - prev;
    }
    for (const l of this.lotus) { const prev = l.y; l.y = this.waters[l.water].y - 3; l.dy = l.y - prev; }
    for (const p of this.pillars) {
      const tgt = p.raised ? p.hi : 0, prev = p.h;
      p.h += clamp(tgt - p.h, -280 * dt, 280 * dt); p.dy = -(p.h - prev);
    }
    for (const f of this.fogs) if (f.cleared) f.alpha = Math.max(0, f.alpha - dt * 1.2);
    if (this.moonT > 0) this.moonT -= dt;
    for (const h of this.hidden) h.vis = clamp(h.vis + (this.moonT > 0 ? dt * 3 : -dt * (this.moonT > -1.5 ? .6 : 1.5)), 0, 1);
    for (const g of this.gates) if (g.opening) g.open = Math.min(1, g.open + dt * .7);
    for (const q of this.strings) q.on = Math.max(0, q.on - dt);
    for (const b of this.bells) { b.swing *= Math.pow(.2, dt); if (!b.solved && b.lit > 0) { b.lit -= dt; if (b.lit <= 0) { b.lit = 0; this.game.bellsFaded && this.game.bellsFaded(b); } } }
    for (const c of this.clouds) {
      const a = Math.sin((this.t / c.period) * TAU + c.ph), nx = c.x0 + a * c.ax, ny = c.y0 + a * c.ay;
      c.dx = nx - c.x; c.dy = ny - c.y; c.x = nx; c.y = ny;
    }
    for (const d of this.drafts) d.on = Math.max(0, d.on - dt);
    for (const d of this.drips) {
      d.t += dt;
      if (!d.drop && d.t >= d.period) { d.t = 0; d.drop = { y: d.y, vy: 0, warn: .7 }; }
      const q = d.drop; if (!q) continue;
      if (q.warn > 0) { q.warn -= dt; continue; }
      q.vy += 2000 * dt; q.y += q.vy * dt;
      if (q.y >= d.y2) { d.drop = null; this.game.fx && this.game.fx.burst(d.x, d.y2 - 4, false, 4, [24, 21, 19]); }
    }
    const P = this.game.player;
    this.updateProjs(dt);
    for (const e of this.enemies) {
      if (e.dead) continue;
      if (e.hitT > 0) e.hitT -= dt;
      if (e.kb) { e.x += e.kb * dt; if (e.x0 !== undefined && !e.guard) e.x0 += e.kb * dt * .3; e.kb *= Math.exp(-dt * 11); if (Math.abs(e.kb) < 6) e.kb = 0; }
      if (e.dying > 0) { e.dying += dt * 1.6; if (e.dying >= 1) e.dead = true; continue; }
      const ox = e.x;
      if (e.type === 'crow') this.updateCrow(e, dt, P);
      else if (e.type === 'spit') this.updateSpit(e, dt, P);
      else this.updateWisp(e, dt, P);
      if (Math.abs(e.x - ox) > .01) e.face = e.x > ox ? 1 : -1;
    }
  }
  // is the player someone an ink creature should hunt right now?
  huntable(P, e) {
    const g = this.game;
    if (e && !e.guard && !e.boss && g.guardian && !g.guardian.done) return false;   // a guardian's duel is its own
    return P && P.hp > 0 && !g.dialog && !g.teach && !g.script && !(g.respawnT > 0) && !g.exiting;
  }
  // wisps (one note) and shades (a phrase): patrol → notice → chase → (shades) wind up & lunge → return home
  updateWisp(e, dt, P) {
    if (e.y0 === undefined) e.y0 = e.y;
    if (!e.state || e.state === 'hover') e.state = 'patrol';
    const big = e.seq.length > 1, hunt = this.huntable(P, e) && !e.calm;
    e.cd = (e.cd || 0) - dt; e.rage = Math.max(0, (e.rage || 0) - dt); e.stun = Math.max(0, (e.stun || 0) - dt); e.st = (e.st || 0) + dt;
    const tx = P ? P.x : e.x, ty = P ? P.y - 30 : e.y, d = Math.hypot(tx - e.x, ty - e.y);
    const sight = big ? 340 : 300, leash = e.guard || e.boss ? 1e9 : 540;
    const set = st => { e.state = st; e.st = 0; };
    const toward = (x, y, sp) => { const dx = x - e.x, dy = y - e.y, l = Math.hypot(dx, dy); if (l <= sp * dt) { e.x = x; e.y = y; return true; } e.x += dx / l * sp * dt; e.y += dy / l * sp * dt; return false; };
    if (e.stun > 0) { e.x += Math.sin(this.t * 40) * .6; return; }
    switch (e.state) {
      case 'patrol': {
        const px = e.x0 + Math.sin(this.t * .7 + e.ph) * e.range;
        toward(px, e.y0, 160);
        if (hunt && d < sight && Math.abs(ty - e.y) < 240) { set('alert'); SND.tone(big ? 300 : 520, { dur: .18, vel: .07, f1: big ? 240 : 700, type: 'triangle' }); }
        break;
      }
      case 'alert':
        e.face = Math.sign(tx - e.x) || e.face;
        if (e.st > (e.rage > 0 ? .15 : .45)) set('chase');
        break;
      case 'chase': {
        const sp = (big ? 85 : 125) * (e.rage > 0 ? 1.7 : 1);
        toward(tx, clamp(ty, e.y0 - 150, e.y0 + 70), sp);
        if (!hunt || Math.abs(e.x - e.x0) > leash || d > sight * 1.7) { set('return'); break; }
        if (big && d < 175 && e.cd <= 0) { set('windup'); e.dir = Math.sign(tx - e.x) || 1; }
        break;
      }
      case 'windup':
        e.face = e.dir;
        if (e.st > (e.rage > 0 ? .3 : .55)) { set('lunge'); SND.noiseHit({ f0: 300, f1: 900, dur: .3, vel: .14 }); }
        break;
      case 'lunge':
        e.x += e.dir * 430 * dt;
        if (e.st > .38) { set('chase'); e.cd = 2.2; }
        break;
      case 'return':
        if (toward(e.x0 + Math.sin(this.t * .7 + e.ph) * e.range, e.y0, 110)) set('patrol');
        else if (hunt && d < sight * .7) set('alert');
        break;
    }
  }
  // inkstone spirit: squats on the ground and lobs ink at A-Yin; batted-back ink stuns it
  updateSpit(e, dt, P) {
    if (!e.snapped) { e.snapped = true; const gy = this.neighborTop(e.x); if (isFinite(gy) && gy > e.y - 80 && gy < e.y + 260) e.y = e.y0 = gy - 17; }
    e.cd -= dt; e.st = (e.st || 0) + dt; e.stun = Math.max(0, (e.stun || 0) - dt);
    if (e.kb) { e.x = e.x0 + clamp(e.x - e.x0, -30, 30); }
    if (e.stun > 0) { e.state = 'idle'; e.swell = Math.max(0, (e.swell || 0) - dt * 3); return; }
    const hunt = this.huntable(P, e) && !e.calm, dx = P.x - e.x, dy = (P.y - 26) - e.y;
    e.alert = hunt && Math.abs(dx) < 520 && Math.abs(dy) < 300;
    if (e.alert && !this.game.save.spitHint) { this.game.save.spitHint = true; this.game.persist(); this.game.toast(tr(STR.spitHint)); }
    if (e.alert) e.face = Math.sign(dx) || e.face;
    if (e.state === 'wind') {
      e.swell = Math.min(1, e.st / .55);
      if (e.st > .55) {
        // ballistic lob that lands where she is standing (leading her a little)
        const T = clamp(Math.abs(dx) / 420, .55, 1.1), g = 900, tx = dx + P.vx * T * .5;
        const sx = e.x + e.face * 16, sy = e.y - 12;
        this.projs.push({ x: sx, y: sy, vx: (tx + e.x - sx) / T, vy: (dy - 12 - .5 * g * T * T) / T, g, life: 3, r: 8, owner: e });
        SND.noiseHit({ f0: 500, f1: 180, dur: .2, vel: .12, type: 'lowpass' }); e.state = 'idle'; e.st = 0; e.cd = 2.1 + Math.random() * .6; e.recoil = 1;
      }
    } else {
      e.swell = Math.max(0, (e.swell || 0) - dt * 3); e.state = 'idle';
      if (e.alert && e.cd <= 0) { e.state = 'wind'; e.st = 0; }
    }
    e.recoil = Math.max(0, (e.recoil || 0) - dt * 4);
  }
  updateProjs(dt) {
    const cols = this.solids;
    for (const b of this.projs) {
      if (b.dead) continue;
      b.vy += b.g * dt; b.x += b.vx * dt; b.y += b.vy * dt; b.life -= dt;
      if (b.life <= 0 || b.y > this.h + 100) { b.dead = true; continue; }
      if (cols.some(c => b.x > c.x && b.x < c.x + c.w && b.y > c.y && b.y < c.y + c.h)) { b.dead = true; this.game.fx.splat(b.x, b.y - 4, 7, Math.sign(b.vx) || 1, null, b.y); this.game.stain && this.game.stain(b.x, b.y, 2); continue; }
      if (b.mine) for (const e of this.enemies) {
        if (e.dead || e.dying > 0 || Math.hypot(e.x - b.x, e.y - b.y) > (e.r || 16) + 10) continue;
        b.dead = true; e.stun = Math.max(e.stun || 0, 2.2); e.hitT = .2; e.kb = Math.sign(b.vx) * 300;
        this.game.fx.slash(e.x, e.y, Math.atan2(b.vy, b.vx), 80, null, 2); this.game.fx.splat(e.x, e.y, 10, Math.sign(b.vx) || 1);
        this.game.hitStop = Math.max(this.game.hitStop || 0, .07); SND.qinThud(); break;
      }
    }
    this.projs = this.projs.filter(b => !b.dead);
  }
  updateCrow(e, dt, P) {
    e.cd -= dt;
    if (e.stun > 0) { e.stun -= dt; e.y += 60 * dt; return; }
    const toward = (tx, ty, sp) => { const dx = tx - e.x, dy = ty - e.y, l = Math.hypot(dx, dy); if (l < sp * dt) { e.x = tx; e.y = ty; return true; } e.x += dx / l * sp * dt; e.y += dy / l * sp * dt; return false; };
    if (e.state === 'dive') { e.dt = (e.dt || 0) + dt; if (toward(e.tx, e.ty, 430) || e.dt > 1.5) { e.state = 'back'; e.dt = 0; } }
    else if (e.state === 'back') { if (toward((e.hx ?? e.x0) + Math.sin(this.t * .9 + e.ph) * e.range, e.y0, 230)) e.state = 'hover'; }
    else {
      if (e.hx === undefined) e.hx = e.x0;
      const hunting = this.huntable(P, e) && !e.calm && Math.abs(P.x - e.x) < 460 && P.y > e.y && P.y - e.y < 420;
      e.alert = hunting;
      e.hx += clamp((hunting ? P.x : e.x0) - e.hx, -(hunting ? 120 : 70) * dt, (hunting ? 120 : 70) * dt);
      e.hx = clamp(e.hx, e.x0 - (e.guard ? 1e9 : 360), e.x0 + (e.guard ? 1e9 : 360));
      e.x = e.hx + Math.sin(this.t * .9 + e.ph) * e.range * (hunting ? .4 : 1); e.y = e.y0 + Math.sin(this.t * 1.7 + e.ph) * 14;
      if (this.huntable(P, e) && e.cd <= 0 && Math.abs(P.x - e.x) < 330 && P.y - 20 > e.y && P.y - e.y < 380 && !e.calm) {
        e.state = 'dive'; e.dt = 0; e.cd = 3.4; e.tx = P.x + P.vx * .25; e.ty = P.y - 22;
      }
    }
  }
  draftAt(P) {
    for (const d of this.drafts) if (d.on > 0 && P.x > d.x && P.x < d.x + d.w && P.y > d.top && P.y < d.bottom + 10) return d;
    return null;
  }
  revealed() { return this.moonT > 0; }
}
