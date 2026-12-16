'use strict';
// ---------- 舆图 The scroll map ----------
// Opened with M (gamepad: a stick click) or from the Archive. The current scroll's terrain is painted
// once per scroll as a small ink map; it shows only where A-Yin has been (fog of war, kept per scroll in
// the save as a bitmask of CELL×CELL squares). Loaded after game.js: it hooks Game through thin wrappers
// so game.js itself only needs its script tag.

const MAP = {
  CELL: 80, Y0: -120, Y1: 900,          // fog grid in world px; rows cover y = Y0..Y1
  S: .4,                                // map px per world px (before the hi-dpi factor)
  RX: 560, RY: 360,                     // reveal ellipse around A-Yin (about one screen)
  VX: 120, VY: 156, VWd: 1040, VHt: 408, // viewport on screen (logical px)
};
MAP.ROWS = Math.ceil((MAP.Y1 - MAP.Y0) / MAP.CELL);

Object.assign(STR, {
  mapTitle: { zh: '舆图', en: 'Map' },
  mapLamp: { zh: '石灯', en: 'Stone lamp' },
  mapPage: { zh: '残页', en: 'Lost page' },
  mapFolk: { zh: '乡人', en: 'Villager' },
  mapTeacher: { zh: '授曲人', en: 'Teacher' },
  mapExit: { zh: '月门', en: 'Moon gate' },
  mapYou: { zh: '阿音', en: 'A-Yin' },
  mapGuard: { zh: '守', en: 'Guardian' },
  mapHintKb: { zh: '◀ ▶ 平移　▲ ▼ 换卷　M 合上', en: '◀ ▶ pan   ▲ ▼ other scrolls   M close' },
  mapHintTouch: { zh: '拖动平移　点 ‹ › 换卷', en: 'Drag to pan   tap ‹ › for other scrolls' },
  mapEntry: { zh: '舆图', en: 'Map' },
  mapNone: { zh: '尚未踏足', en: 'Not yet explored' },
});

// ---------- input: M on the keyboard, a stick click on a gamepad ----------
KEYS.map = ['KeyM'];
PAD[10] = ['map']; PAD[11] = ['map'];

// ---------- save: { [levelId]: { f: base64 fog bits, l: lit-lamp bits } } ----------
const MapFog = {
  cols(def) { return Math.ceil(def.w / MAP.CELL) + 1; },
  rec(game, id) { const m = game.save.map || (game.save.map = {}); return m[id] || (m[id] = { f: '', l: 0 }); },
  // decoded bits live beside the save (not inside it), so a new game starts with a clean slate
  live: new WeakMap(),
  bits(game, def) {
    let L = this.live.get(game.save); if (!L) this.live.set(game.save, L = {});
    const n = Math.ceil(this.cols(def) * MAP.ROWS / 8);
    if (L[def.id] && L[def.id].length === n) return L[def.id];
    const b = L[def.id] = new Uint8Array(n), r = this.rec(game, def.id);
    try { const s = atob(r.f || ''); for (let i = 0; i < Math.min(n, s.length); i++) b[i] = s.charCodeAt(i); } catch (e) { }
    return b;
  },
  store(game, def) { const r = this.rec(game, def.id), b = this.bits(game, def); let s = ''; for (let i = 0; i < b.length; i++) s += String.fromCharCode(b[i]); r.f = btoa(s); },
  has(game, def, x, y) {
    const b = this.bits(game, def), cx = Math.floor(x / MAP.CELL), cy = Math.floor((y - MAP.Y0) / MAP.CELL);
    if (cx < 0 || cy < 0 || cy >= MAP.ROWS || cx >= this.cols(def)) return false;
    const i = cy * this.cols(def) + cx; return !!(b[i >> 3] & (1 << (i & 7)));
  },
  any(game, def) { return this.bits(game, def).some(v => v); },
  // mark the cells around (x, y); returns true if anything new was revealed
  reveal(game, def, x, y) {
    const b = this.bits(game, def), C = MAP.CELL, cols = this.cols(def);
    let fresh = false;
    const c0 = Math.max(0, Math.floor((x - MAP.RX) / C)), c1 = Math.min(cols - 1, Math.floor((x + MAP.RX) / C));
    const r0 = Math.max(0, Math.floor((y - MAP.RY - MAP.Y0) / C)), r1 = Math.min(MAP.ROWS - 1, Math.floor((y + MAP.RY - MAP.Y0) / C));
    for (let r = r0; r <= r1; r++) for (let c = c0; c <= c1; c++) {
      const dx = (c + .5) * C - x, dy = (r + .5) * C + MAP.Y0 - y;
      if ((dx * dx) / (MAP.RX * MAP.RX) + (dy * dy) / (MAP.RY * MAP.RY) > 1) continue;
      const i = r * cols + c; if (!(b[i >> 3] & (1 << (i & 7)))) { b[i >> 3] |= 1 << (i & 7); fresh = true; }
    }
    return fresh;
  },
};

// called every play frame: cheap unless A-Yin enters a new cell
function mapTrack(game) {
  const W = game.world, P = game.player; if (!W || !P) return;
  const def = W.def, cx = Math.floor(P.x / MAP.CELL), cy = Math.floor((P.y - 22) / MAP.CELL), T = mapTrack;
  let dirty = false;
  if (T.w !== W || T.cx !== cx || T.cy !== cy) {   // no allocation unless she enters a new cell
    T.w = W; T.cx = cx; T.cy = cy;
    if (MapFog.reveal(game, def, P.x, P.y - 22)) { MapFog.store(game, def); dirty = true; }
  }
  let lit = 0; for (let i = 0; i < W.cps.length; i++) if (W.cps[i].lit) lit |= 1 << i;
  const r = MapFog.rec(game, def.id);
  if ((r.l | lit) !== r.l) { r.l |= lit; dirty = true; }
  if (dirty && game.t - (game._mapSaved || 0) > 4) { game._mapSaved = game.t; game.persist(); }
}

// ---------- the painted terrain (once per scroll) ----------
const MapArt = {
  cache: null,
  k() { return GAME && GAME.touch && GAME.touch.enabled ? 1 : 1.25; },   // hi-dpi factor; keeps a 7600px scroll under 4096px wide (phones: 1, to save memory)
  terrain(def) {
    if (this.cache && this.cache.id === def.id) return this.cache;
    if (this.cache) { this.cache.c.width = this.cache.c.height = 0; if (this.cache.m) this.cache.m.width = this.cache.m.height = 0; }
    const S = MAP.S * this.k(), H = MAP.Y1 - MAP.Y0;
    const c = makeCanvas(def.w * S, H * S), x = c.getContext('2d'), r = rng(def.seed + 7);
    x.scale(S, S); x.translate(0, -MAP.Y0);
    const theme = def.theme, tint = { spring: [70, 110, 96], summer: [60, 110, 90], autumn: [150, 96, 60], winter: [80, 96, 130], finale: [60, 56, 64] }[theme] || [24, 21, 19];
    // water: a pale band with ripple lines at its high level
    for (const w of def.waters) {
      const top = Math.min(w.high, w.low);
      x.fillStyle = rgba(PAL.azure, .16); x.fillRect(w.x, top, w.w, MAP.Y1 - top);
      for (let k = 0; k < 3; k++) { const yy = top + 8 + k * 22, pts = []; for (let px = w.x + 10; px <= w.x + w.w - 10; px += 30) pts.push([px, yy + Math.sin(px * .03 + k) * 4]); if (pts.length > 1) brush(x, pts, 3.5 - k, rgba(PAL.azure, .55 - k * .12), .1, .1, .3); }
    }
    for (const l of def.lotus) { const w = def.waters[l.water]; blob(x, l.cx, Math.min(w.high, w.low) - 2, l.w * .45, 9, rgba(PAL.green, .55)); }
    // earth: a wash that fades downward, dry-brush ridge on top
    const grounds = def.solids.filter(s => s.kind === 'ground' || s.kind === 'pinnacle');
    for (const s of grounds) {
      const g = x.createLinearGradient(0, s.y, 0, s.y + 260);
      g.addColorStop(0, rgba(tint, .5)); g.addColorStop(.35, rgba(tint, .22)); g.addColorStop(1, rgba(tint, 0));
      x.fillStyle = g; x.fillRect(s.x, s.y, s.w, MAP.Y1 - s.y);
      const top = []; for (let px = s.x; px <= s.x + s.w; px += 24) top.push([Math.min(px, s.x + s.w), s.y + (noise1(px * .02, s.x) - .5) * 4]);
      if (top.length < 2) top.push([s.x + s.w, s.y]);
      brush(x, top, 9, ink(.85), .02, .02, .5);
      dryBrush(x, top.map(p => [p[0], p[1] + 8]), 10, a => ink(.15 + a * .25), r, 3);
      // a few hemp-fibre strata and moss dots, so the earth reads as painted, not filled
      for (let yy = s.y + 46; yy < s.y + 200; yy += rr(r, 34, 56)) {
        const pts = []; for (let px = s.x + 14; px <= s.x + s.w - 14; px += 40) pts.push([px, yy + (noise1(px * .02, yy) - .5) * 10]);
        if (pts.length > 2) dryBrush(x, pts, 6, a => ink(.05 + a * .09 * (1 - (yy - s.y) / 220)), r, 2);
      }
      for (let k = 0; k < s.w / 60; k++) blob(x, s.x + r() * s.w, s.y + 3 + r() * 6, rr(r, 2, 4), rr(r, 1.5, 3), ink(.55));
      for (const sx of [s.x, s.x + s.w]) brush(x, [[sx, s.y], [sx + (sx === s.x ? 3 : -3), s.y + 90], [sx, s.y + 180]], 6, ink(.45), 0, 1, .1);
    }
    // stones: solid little blocks
    for (const s of def.solids) if (s.kind === 'rock') {
      x.fillStyle = ink(.55); x.fillRect(s.x, s.y, s.w, s.h);
      brush(x, [[s.x - 2, s.y], [s.x + s.w + 2, s.y + 1]], 7, ink(.9), .05, .05, .4);
    }
    // stone pillars (raised extent, dotted), gates, strings, clouds, drafts, thorns, bells
    x.setLineDash([10, 10]); x.lineWidth = 4; x.strokeStyle = ink(.45);
    for (const p of def.pillars) x.strokeRect(p.x, p.base - p.hi, p.w, p.hi);
    for (const q of def.strings) { x.beginPath(); x.moveTo(q.x, q.y); x.lineTo(q.x + q.w, q.y); x.stroke(); }
    for (const c of def.clouds) { x.beginPath(); x.moveTo(c.x0 - c.ax, c.y0 - c.ay); x.lineTo(c.x0 + c.w + c.ax, c.y0 + c.ay); x.stroke(); }
    x.setLineDash([]);
    for (const c of def.clouds) for (let k = 0; k < 3; k++) blob(x, c.x0 + c.w * (.25 + k * .25), c.y0 + 2 - (k === 1 ? 6 : 0), c.w * .2, 10, 'rgba(250,248,240,.9)'), blob(x, c.x0 + c.w * (.25 + k * .25), c.y0 + 4, c.w * .2, 8, ink(.12));
    for (const g of def.gates) { x.fillStyle = ink(.7); x.fillRect(g.x, g.y, g.w, g.h); }
    for (const d of def.drafts) for (let k = 0; k < 3; k++) { const px = d.x + d.w * (.2 + k * .3), pts = []; for (let yy = d.bottom; yy >= d.top; yy -= 30) pts.push([px + Math.sin(yy * .04 + k) * 8, yy]); brush(x, pts, 4, rgba(PAL.green, .5), .2, .2, .2); }
    for (const t of def.thorns) { x.beginPath(); for (let px = t.x, k = 0; px <= t.x + t.w; px += 14, k++) x.lineTo(px, t.y + (k % 2 ? 0 : 22)); x.strokeStyle = rgba(PAL.vermil, .75); x.lineWidth = 4; x.stroke(); }
    for (const b of def.bells) { blob(x, b.x, b.y - 40, 12, 16, ink(.55)); }
    // rice-paper grain over the ink
    if (typeof World !== 'undefined' && World.grain) { x.setTransform(1, 0, 0, 1, 0, 0); x.globalCompositeOperation = 'source-atop'; x.fillStyle = x.createPattern(World.grain, 'repeat'); x.globalAlpha = .6; x.fillRect(0, 0, c.width, c.height); x.globalAlpha = 1; x.globalCompositeOperation = 'source-over'; }
    this.cache = { id: def.id, c, m: null, S };
    return this.cache;
  },
  // terrain masked by the revealed cells; rebuilt each time the map is opened
  masked(game, def) {
    const T = this.terrain(def), S = T.S, C = MAP.CELL;
    const m = T.m || (T.m = makeCanvas(T.c.width, T.c.height)), x = m.getContext('2d');
    x.setTransform(1, 0, 0, 1, 0, 0); x.globalCompositeOperation = 'source-over'; x.clearRect(0, 0, m.width, m.height);
    if (!this.spot) {
      const s = this.spot = makeCanvas(64, 64), g = s.getContext('2d'), rg = g.createRadialGradient(32, 32, 0, 32, 32, 32);
      rg.addColorStop(0, 'rgba(0,0,0,1)'); rg.addColorStop(.55, 'rgba(0,0,0,.9)'); rg.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = rg; g.fillRect(0, 0, 64, 64);
    }
    const cols = MapFog.cols(def), b = MapFog.bits(game, def), R = C * 1.25 * S;
    for (let rI = 0; rI < MAP.ROWS; rI++) for (let cI = 0; cI < cols; cI++) {
      const i = rI * cols + cI; if (!(b[i >> 3] & (1 << (i & 7)))) continue;
      x.drawImage(this.spot, (cI + .5) * C * S - R, (rI + .5) * C * S - R, R * 2, R * 2);
    }
    x.globalCompositeOperation = 'source-in'; x.drawImage(T.c, 0, 0);
    x.globalCompositeOperation = 'source-over';
    return T;
  },
};

// ---------- menu: open / update / draw ----------
Game.prototype.mapLevels = function () { return LEVELS.map((L, i) => i).filter(i => i <= this.save.chapter || (this.save.map && this.save.map[i])); };
Game.prototype.openMap = function (lvl) {
  if (lvl == null) {
    if (this.world && this.state === 'play') lvl = this.world.def.id;
    else { const seen = this.mapLevels().filter(i => MapFog.any(this, LEVELS[i])); lvl = seen.length ? seen[seen.length - 1] : Math.min(this.save.chapter, LEVELS.length - 1); }   // from the title: the last scroll explored
  }
  if (this.world && this.player && this.state === 'play') { mapTrack(this); MapFog.store(this, this.world.def); }
  this.persist();
  const m = { type: 'map', lvl, ox: 0, t: 0 };
  this.menuStack.push(m); SND.ui(); this.mapFocus(m);
};
Game.prototype.mapFocus = function (m) {
  const def = LEVELS[m.lvl], here = this.world && this.player && this.world.def.id === m.lvl;
  const fx = here ? this.player.x : def.start[0];
  m.ox = this.mapClamp(def, fx - MAP.VWd / MAP.S / 2);
  MapArt.masked(this, def);
};
Game.prototype.mapClamp = function (def, ox) { return clamp(ox, 0, Math.max(0, def.w - MAP.VWd / MAP.S)); };
Game.prototype.mapSwitch = function (m, d) {
  const lv = this.mapLevels(), i = lv.indexOf(m.lvl), j = clamp((i < 0 ? 0 : i) + d, 0, lv.length - 1);
  if (lv[j] === m.lvl) { SND.fail && SND.fail(); return; }
  m.lvl = lv[j]; this.mapFocus(m); SND.ui();
};
Game.prototype.updateMap = function (m, inp) {
  const dt = this.dt || 1 / 60, def = LEVELS[m.lvl];
  m.t += dt;
  if (inp.pressed('back') || inp.pressed('map') || inp.pressed('codex') || inp.pressed('pause')) { this.closeMenu(); return; }
  const dir = (inp.down('right') ? 1 : 0) - (inp.down('left') ? 1 : 0);
  if (dir) { m.vel = clamp((m.vel || 0) + dir * dt * 4000, -1600, 1600); } else m.vel = (m.vel || 0) * Math.pow(.0005, dt);
  m.ox = this.mapClamp(def, m.ox + (m.vel || 0) * dt);
  if (inp.pressed('up')) this.mapSwitch(m, -1);
  if (inp.pressed('down')) this.mapSwitch(m, 1);
};
// panel geometry shared by drawing and taps
const MAP_PANEL = { x: 70, y: 52, w: VW - 140, h: VH - 104 };
Game.prototype.drawMap = function (ctx, m) {
  const def = LEVELS[m.lvl], T = MapArt.terrain(def), S = MAP.S, k = T.S / S, t = this.t;
  const { x, y, w, h } = MAP_PANEL, V = MAP;
  ctx.drawImage(this.paper, 0, 0, Math.min(w, this.paper.width), Math.min(h, this.paper.height), x, y, w, h);
  ctx.fillStyle = 'rgba(110,70,40,1)'; ctx.fillRect(x - 16, y - 8, 16, h + 16); ctx.fillRect(x + w, y - 8, 16, h + 16);
  ctx.strokeStyle = ink(.7); ctx.lineWidth = 1.5; ctx.strokeRect(x + 14, y + 14, w - 28, h - 28);
  // title: 舆图 · scroll name
  const ch = CHAPTERS[def.chapter], sc = SCROLLS[m.lvl] || {};
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.font = BF(34); ctx.fillStyle = ink(.9); ctx.fillText(tr(STR.mapTitle), VW / 2, y + 46);
  drawSeal(ctx, VW / 2 + (LANG === 'zh' ? 52 : 58), y + 44, 26, ['春', '夏', '秋', '冬', '亭'][def.chapter] || '亭');
  ctx.font = '19px XWBody'; ctx.fillStyle = ink(.6);
  ctx.fillText(tr(ch.num) + (sc.part ? ' · ' + tr(sc.part) : '') + '　' + tr(ch.name) + (sc.sub ? ' · ' + tr(sc.sub) : ''), VW / 2, y + 80);
  // scroll switch arrows
  const lv = this.mapLevels(), li = lv.indexOf(m.lvl);
  ctx.font = BF(40);
  ctx.fillStyle = ink(li > 0 ? .7 : .15); ctx.fillText('‹', x + 44, y + 60);
  ctx.fillStyle = ink(li >= 0 && li < lv.length - 1 ? .7 : .15); ctx.fillText('›', x + w - 44, y + 60);
  // the map itself
  ctx.save(); ctx.beginPath(); ctx.rect(V.VX, V.VY, V.VWd, V.VHt); ctx.clip();
  ctx.fillStyle = 'rgba(214,204,180,.35)'; ctx.fillRect(V.VX, V.VY, V.VWd, V.VHt);
  const src = T.m || T.c, sx = m.ox * T.S, sw = Math.min(src.width - sx, V.VWd * k);
  if (T.m && sw > 0) ctx.drawImage(src, sx, 0, sw, src.height, V.VX, V.VY, sw / k, src.height / k);
  const toX = wx => V.VX + (wx - m.ox) * S, toY = wy => V.VY + (wy - MAP.Y0) * S;
  const seen = (wx, wy) => MapFog.has(this, def, wx, wy);
  const here = this.world && this.world.def.id === m.lvl && this.state === 'play';
  const rec = MapFog.rec(this, def.id);
  if (!MapFog.any(this, def)) { ctx.font = '22px XWBody'; ctx.fillStyle = ink(.45); ctx.fillText(tr(STR.mapNone), VW / 2, V.VY + V.VHt / 2); }
  // markers
  def.cps.forEach((c, i) => { if (seen(c.x, c.y - 30)) mapIcon.lamp(ctx, toX(c.x), toY(c.y), here ? this.world.cps[i].lit : !!(rec.l & (1 << i)), t); });
  if (def.guardian && !(this.save.guardians || []).includes(m.lvl) && seen(def.guardian.trigger, 560)) drawSeal(ctx, toX(def.guardian.trigger + 200), toY(420), 22, '守');
  if (def.exit && seen(def.exit.x, def.exit.y - 40)) mapIcon.exit(ctx, toX(def.exit.x), toY(def.exit.y));
  for (const n of def.npcs) if (seen(n.x, n.y - 30)) mapIcon.npc(ctx, toX(n.x), toY(n.y), !n.folk);
  for (const s of def.scrolls) { const got = this.save.scrolls.includes(s.idx); if (seen(s.x, s.y)) mapIcon.page(ctx, toX(s.x), toY(s.y), got, t); }
  if (here) mapIcon.you(ctx, toX(this.player.x), toY(this.player.y), this.player.facing, t);
  ctx.restore();
  ctx.strokeStyle = ink(.5); ctx.lineWidth = 1.2; ctx.strokeRect(V.VX, V.VY, V.VWd, V.VHt);
  // scroll bar under the map
  const span = Math.max(1, def.w), bw = V.VWd * Math.min(1, V.VWd / S / span), bx = V.VX + (m.ox / span) * V.VWd;
  brush(ctx, [[V.VX, V.VY + V.VHt + 12], [V.VX + V.VWd, V.VY + V.VHt + 12]], 2, ink(.15), 0, 0, 1);
  brush(ctx, [[bx, V.VY + V.VHt + 12], [bx + bw, V.VY + V.VHt + 12]], 5, ink(.55), .1, .1, .4);
  // legend
  const ly = V.VY + V.VHt + 44, items = [['lamp', STR.mapLamp], ['page', STR.mapPage], ['npc', STR.mapFolk], ['teacher', STR.mapTeacher], ['exit', STR.mapExit], ['you', STR.mapYou]];
  ctx.font = '16px XWBody'; ctx.textAlign = 'left';
  const widths = items.map(([, s]) => 34 + ctx.measureText(tr(s)).width + 26), total = widths.reduce((a, b) => a + b, 0);
  let lx = VW / 2 - total / 2;
  items.forEach(([kind, s], i) => {
    const cx = lx + 12;
    if (kind === 'lamp') mapIcon.lamp(ctx, cx, ly + 10, true, t);
    else if (kind === 'page') mapIcon.page(ctx, cx, ly, false, t);
    else if (kind === 'npc') mapIcon.npc(ctx, cx, ly + 10, false);
    else if (kind === 'teacher') mapIcon.npc(ctx, cx, ly + 10, true);
    else if (kind === 'exit') mapIcon.exit(ctx, cx, ly + 10);
    else mapIcon.you(ctx, cx, ly + 10, 1, t);
    ctx.textAlign = 'left'; ctx.textBaseline = 'middle'; ctx.font = '16px XWBody'; ctx.fillStyle = ink(.7); ctx.fillText(tr(s), lx + 30, ly);
    lx += widths[i];
  });
  ctx.textAlign = 'center'; ctx.font = '15px XWBody'; ctx.fillStyle = ink(.45);
  const got = def.scrolls.filter(s => this.save.scrolls.includes(s.idx)).length;
  ctx.fillText((def.scrolls.length ? tr(STR.pages) + ` ${got}/${def.scrolls.length}　·　` : '') + tr(this.input.device === 'touch' ? STR.mapHintTouch : STR.mapHintKb), VW / 2, y + h - 34);
};

// small painted icons (map px)
const mapIcon = {
  lamp(ctx, x, y, lit, t) {
    if (lit) { const g = ctx.createRadialGradient(x, y - 10, 0, x, y - 10, 16); g.addColorStop(0, 'rgba(255,190,100,.75)'); g.addColorStop(1, 'rgba(255,170,80,0)'); ctx.fillStyle = g; ctx.fillRect(x - 16, y - 26, 32, 32); }
    ctx.fillStyle = ink(.85); ctx.fillRect(x - 1.5, y - 6, 3, 6); ctx.fillRect(x - 5, y - 1, 10, 2);
    ctx.beginPath(); ctx.moveTo(x - 7, y - 14); ctx.lineTo(x + 7, y - 14); ctx.lineTo(x + 3, y - 18); ctx.lineTo(x - 3, y - 18); ctx.closePath(); ctx.fill();
    ctx.lineWidth = 1.3; ctx.strokeStyle = ink(.85); ctx.strokeRect(x - 4, y - 13, 8, 7);
    if (lit) { ctx.fillStyle = 'rgba(255,200,110,1)'; ctx.fillRect(x - 3, y - 12, 6, 5); }
  },
  page(ctx, x, y, got, t) {
    ctx.save(); ctx.translate(x, y); ctx.rotate(-.3);
    if (!got) { const a = .55 + Math.sin(t * 3) * .2; ctx.fillStyle = `rgba(255,230,170,${a * .6})`; ctx.beginPath(); ctx.arc(0, 0, 11, 0, TAU); ctx.fill(); }
    ctx.fillStyle = got ? 'rgba(244,236,214,1)' : 'rgba(244,236,214,.6)'; ctx.fillRect(-8, -4, 16, 8);
    ctx.strokeStyle = ink(got ? .85 : .6); ctx.lineWidth = 1.1; ctx.setLineDash(got ? [] : [2, 2]); ctx.strokeRect(-8, -4, 16, 8); ctx.setLineDash([]);
    ctx.fillStyle = 'rgba(110,70,40,1)'; ctx.fillRect(-10, -5, 2.5, 10); ctx.fillRect(7.5, -5, 2.5, 10);
    if (got) { ctx.fillStyle = rgba(PAL.vermil, 1); ctx.fillRect(-1.2, -5, 2.4, 10); }
    else { ctx.rotate(.3); ctx.font = '11px XWBody'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillStyle = ink(.8); ctx.fillText('?', 0, -12); }
    ctx.restore();
  },
  npc(ctx, x, y, teacher) {
    ctx.fillStyle = teacher ? rgba(PAL.vermil, .9) : ink(.75);
    ctx.beginPath(); ctx.arc(x, y - 14, 3.2, 0, TAU); ctx.fill();
    ctx.beginPath(); ctx.moveTo(x, y - 11); ctx.lineTo(x + 6, y); ctx.lineTo(x - 6, y); ctx.closePath(); ctx.fill();
    if (teacher) { ctx.strokeStyle = rgba(PAL.vermil, .9); ctx.lineWidth = 1.4; ctx.beginPath(); ctx.moveTo(x - 9, y - 6); ctx.lineTo(x + 9, y - 9); ctx.stroke(); }
  },
  exit(ctx, x, y) {
    ctx.strokeStyle = ink(.85); ctx.lineWidth = 2.5; ctx.beginPath(); ctx.arc(x, y - 10, 9, 0, TAU); ctx.stroke();
    ctx.fillStyle = 'rgba(255,236,190,.9)'; ctx.beginPath(); ctx.arc(x, y - 10, 6.5, 0, TAU); ctx.fill();
    ctx.fillStyle = ink(.8); ctx.fillRect(x - 12, y - 1, 24, 2.5);
  },
  you(ctx, x, y, f, t) {
    const p = (t * 1.2) % 1;
    ctx.strokeStyle = rgba(PAL.vermil, .6 * (1 - p)); ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(x, y - 9, 6 + p * 12, 0, TAU); ctx.stroke();
    blob(ctx, x, y - 9, 5, 6, rgba(PAL.vermil, .95));
    ctx.fillStyle = rgba(PAL.vermil, .95); ctx.beginPath(); ctx.moveTo(x + f * 10, y - 9); ctx.lineTo(x + f * 4, y - 13); ctx.lineTo(x + f * 4, y - 5); ctx.closePath(); ctx.fill();
  },
};

// ---------- hooks into Game ----------
{
  const G = Game.prototype;
  const updatePlay = G.updatePlay;
  G.updatePlay = function (dt, inp) {
    if (inp.pressed('map') && this.world && !this.dialog && !this.teach && !this.pageView && !this.exiting && !this.script) { this.openMap(); return; }
    updatePlay.call(this, dt, inp);
    if (this.state === 'play') mapTrack(this);
  };
  const updateMenu = G.updateMenu;
  G.updateMenu = function (inp) {
    const m = this.menuStack[this.menuStack.length - 1];
    if (m.type === 'map') return this.updateMap(m, inp);
    if (m.type === 'codex' && inp.pressed('map')) { this.openMap(); return; }
    return updateMenu.call(this, inp);
  };
  // the masked copy is only needed while the map is open
  const closeMenu = G.closeMenu;
  G.closeMenu = function () {
    const m = this.menuStack[this.menuStack.length - 1];
    if (m && m.type === 'map' && MapArt.cache && MapArt.cache.m) { MapArt.cache.m.width = MapArt.cache.m.height = 0; MapArt.cache.m = null; }
    return closeMenu.call(this);
  };
  const drawMenu = G.drawMenu;
  G.drawMenu = function (ctx, m) {
    if (m.type === 'map') { ctx.fillStyle = 'rgba(20,18,16,.5)'; ctx.fillRect(0, 0, VW, VH); return this.drawMap(ctx, m); }
    drawMenu.call(this, ctx, m);
    if (m.type === 'codex') this.drawMapEntry(ctx);
  };
  // the Archive's map entry: a small seal-framed tag clipped to the top-left of the codex
  const ENTRY = { x: 150, y: 14, w: 104, h: 50 };   // a bookmark tag above the scroll's top edge (the codex has 4 tabs)
  G.drawMapEntry = function (ctx) {
    const E = ENTRY;
    ctx.save();
    ctx.fillStyle = 'rgba(244,236,214,1)'; ctx.fillRect(E.x, E.y, E.w, E.h);
    ctx.strokeStyle = rgba(PAL.vermil, .85); ctx.lineWidth = 2; ctx.strokeRect(E.x + 3, E.y + 3, E.w - 6, E.h - 6);
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.font = BF(24); ctx.fillStyle = ink(.85);
    ctx.fillText(tr(STR.mapEntry), E.x + E.w / 2 - (this.input.device === 'touch' ? 0 : 10), E.y + E.h / 2);
    if (this.input.device !== 'touch') { ctx.font = '13px XWBody'; ctx.fillStyle = ink(.45); ctx.fillText(this.input.device === 'pad' ? 'L3' : 'M', E.x + E.w - 16, E.y + E.h / 2 + 1); }
    ctx.restore();
  };
  const uiTap = G.uiTap;
  G.uiTap = function (gx, gy) {
    const m = this.menuStack[this.menuStack.length - 1];
    if (m && m.type === 'map') {
      const P = MAP_PANEL;
      if (gy < P.y + 110 && gx < P.x + 110) { this.mapSwitch(m, -1); return true; }
      if (gy < P.y + 110 && gx > P.x + P.w - 110) { this.mapSwitch(m, 1); return true; }
      return true;   // everything else is a drag (see below); close with the ✕ button
    }
    if (m && m.type === 'codex' && gx >= ENTRY.x && gx <= ENTRY.x + ENTRY.w && gy >= ENTRY.y && gy <= ENTRY.y + ENTRY.h) { this.openMap(); return true; }
    return uiTap.call(this, gx, gy);
  };
  // drag to pan (touch or mouse)
  addEventListener('load', () => {
    const cv = document.getElementById('game'); if (!cv) return;
    let drag = null;
    const top = () => GAME && GAME.menuStack.length && GAME.menuStack[GAME.menuStack.length - 1];
    cv.addEventListener('pointerdown', e => { const m = top(); if (m && m.type === 'map') drag = { id: e.pointerId, x: e.clientX, ox: m.ox }; });
    addEventListener('pointermove', e => {
      const m = top(); if (!drag || e.pointerId !== drag.id || !m || m.type !== 'map') return;
      m.ox = GAME.mapClamp(LEVELS[m.lvl], drag.ox - (e.clientX - drag.x) / GAME.scale / MAP.S); m.vel = 0;
    });
    const end = e => { if (drag && e.pointerId === drag.id) drag = null; };
    addEventListener('pointerup', end); addEventListener('pointercancel', end);
  });
}
