'use strict';
// ---------- touch controls & mobile support ----------
// On-screen buttons are laid out in CSS pixels on top of the letterboxed game view,
// so they stay thumb-sized on any phone or tablet and respect the notch safe areas.
class TouchUI {
  constructor(game) {
    this.g = game;
    this.enabled = (matchMedia && matchMedia('(pointer: coarse)').matches) || (navigator.maxTouchPoints > 0 && 'ontouchstart' in window);
    this.ptrs = new Map();   // pointerId -> { id: button id | null }
    this.btns = []; this.byId = {};
    this.taps = new Set(); this.flash = {};
    this.inset = { l: 0, r: 0, t: 0, b: 0 };
    this.portrait = false; this.mode = 'none'; this.prompt = false;
    const cv = game.cv;
    cv.addEventListener('pointerdown', e => this.down(e), { passive: false });
    addEventListener('pointermove', e => this.move(e), { passive: false });
    addEventListener('pointerup', e => this.up(e));
    addEventListener('pointercancel', e => this.up(e));
    cv.addEventListener('contextmenu', e => e.preventDefault());
    // stop iOS pinch / double-tap zoom and rubber-band scrolling
    document.addEventListener('touchmove', e => e.preventDefault(), { passive: false });
    document.addEventListener('gesturestart', e => e.preventDefault());
    document.addEventListener('dblclick', e => e.preventDefault());
    this.probe = document.getElementById('safe');
  }
  readInsets() {
    if (!this.probe) return;
    const cs = getComputedStyle(this.probe), f = k => parseFloat(cs[k]) || 0;
    this.inset = { l: f('paddingLeft'), r: f('paddingRight'), t: f('paddingTop'), b: f('paddingBottom') };
  }
  // ----- unlocking things that need a user gesture -----
  gesture() {
    try {
      if (navigator.audioSession) navigator.audioSession.type = 'playback';   // iOS: play even with the silent switch on
      if (!SND.ctx) SND.init(); else if (SND.ctx.state !== 'running') SND.ctx.resume();
    } catch (e) { }
    if (this.enabled && this.g.state === 'boot' && !NATIVE && !document.fullscreenElement) {
      const el = document.documentElement, req = el.requestFullscreen || el.webkitRequestFullscreen;
      if (req) { try { const p = req.call(el, { navigationUI: 'hide' }); p && p.then && p.then(() => this.lockLandscape()).catch(() => { }); } catch (e) { } }
    }
  }
  lockLandscape() { try { screen.orientation && screen.orientation.lock && screen.orientation.lock('landscape').catch(() => { }); } catch (e) { } }
  // ----- pointer handling -----
  down(e) {
    e.preventDefault();
    if (e.pointerType === 'touch' || e.pointerType === 'pen') { if (!this.enabled) { this.enabled = true; this.g.resize(); } this.g.input.device = 'touch'; }
    this.gesture();
    try { this.g.cv.setPointerCapture(e.pointerId); } catch (err) { }
    const b = this.enabled ? this.hit(e.clientX, e.clientY) : null;
    this.ptrs.set(e.pointerId, { id: b ? b.id : null });
    if (b) { this.press(b); return; }
    if (this.portrait) return;
    const g = this.g, gx = (e.clientX - g.ox) / g.scale, gy = (e.clientY - g.oy) / g.scale;
    if (g.uiTap(gx, gy)) return;
    // a tap on empty space advances text-like screens
    const st = g.state;
    if (g.menuStack.length) return;
    if (st === 'cutscene' || st === 'card' || st === 'credits' || (st === 'play' && g.pageView)) this.taps.add('confirm');
  }
  move(e) {
    const p = this.ptrs.get(e.pointerId); if (!p || !p.id) return;
    const cur = this.byId[p.id]; if (!cur || !cur.slide) return;
    const b = this.hit(e.clientX, e.clientY);
    if (b && b.slide && b.id !== p.id) { p.id = b.id; this.press(b); }   // slide thumb between ◀ ▶
  }
  up(e) { this.ptrs.delete(e.pointerId); }
  press(b) {
    this.flash[b.id] = 1;
    if (b.note != null) this.g.input.noteQ.push(b.note);
    b.binds.forEach(x => this.taps.add(x));
  }
  hit(x, y) {
    let best = null, bd = 1e9;
    for (const b of this.btns) {
      const d = Math.hypot(x - b.x, y - b.y);
      if (d < b.r * 1.3 && d < bd) { bd = d; best = b; }
    }
    return best;
  }
  // bindings held this frame (merged into Input.poll)
  collect(v, fresh) {
    for (const p of this.ptrs.values()) { const b = p.id && this.byId[p.id]; if (b) b.binds.forEach(x => v.add(x)); }
    this.taps.forEach(x => { v.add(x); fresh && fresh.add(x); }); this.taps.clear();
  }
  // ----- layout -----
  layout() {
    const g = this.g, w = innerWidth, h = innerHeight, I = this.inset;
    this.portrait = this.enabled && h > w * 1.05;
    const btns = [];
    const add = (id, x, y, r, binds, extra) => btns.push(Object.assign({ id, x, y, r, binds }, extra || {}));
    let mode = 'none';
    if (this.enabled && !this.portrait && g.state !== 'boot') {
      const u = clamp(Math.min(w, h) * .068, 22, 40);
      const menu = g.menuStack.length > 0;
      if (menu) {
        mode = 'ui';
        const r = u * .85; add('back', w - I.r - 12 - r, I.t + 12 + r, r, ['back'], { icon: 'x' });
      } else if (g.state === 'cutscene' || g.state === 'credits') {
        mode = 'ui';
        const r = u * .85; add('skip', w - I.r - 12 - r, I.t + 12 + r, r, ['pause'], { icon: 'skip' });
      } else if (g.state === 'play' && !g.pageView) {
        mode = 'play';
        const pr = u * 1.45, py = h - I.b - 14 - pr, lx = I.l + 16 + pr, rx = lx + pr * 2.25;
        add('L', lx, py, pr, ['left'], { icon: 'left', slide: true });
        add('R', rx, py, pr, ['right'], { icon: 'right', slide: true });
        add('act', (lx + rx) / 2, py - pr * 2.05, u * .95, ['interact'], { icon: 'act', slide: true });
        const R = u * 1.7, jx = w - I.r - 16 - R, jy = h - I.b - 14 - R, A = R + u * 2.9;
        add('jump', jx, jy, R, ['jump'], { icon: 'jump' });
        { const a = 222 * Math.PI / 180, d = R + u * .98; add('atk', jx + Math.cos(a) * d, jy + Math.sin(a) * d, u * .8, ['attack'], { icon: 'qin' }); }
        for (let i = 0; i < 5; i++) {
          const a = (170 + i * 27.5) * Math.PI / 180;
          add('n' + i, jx + Math.cos(a) * A, jy + Math.sin(a) * A, u, ['n' + i], { note: i });
        }
        const sr = u * .8, sx = w - I.r - 12 - sr, sy = I.t + 12 + sr;
        add('pause', sx, sy, sr, ['pause'], { icon: 'pause' });
        add('codex', sx - sr * 2.4, sy, sr, ['codex'], { icon: 'codex' });
      }
    }
    this.mode = mode; this.btns = btns; this.byId = {};
    btns.forEach(b => this.byId[b.id] = b);
    // drop holds on buttons that no longer exist (mode changed)
    for (const p of this.ptrs.values()) if (p.id && !this.byId[p.id]) p.id = null;
  }
  // ----- drawing (screen space, CSS px) -----
  draw(ctx, dt) {
    const g = this.g;
    for (const k in this.flash) this.flash[k] = Math.max(0, this.flash[k] - dt * 4);
    if (this.portrait) return this.drawRotate(ctx);
    if (!this.btns.length) return;
    const held = new Set(); for (const p of this.ptrs.values()) if (p.id) held.add(p.id);
    const night = g.world && g.world.T && g.world.T.night && g.state === 'play';
    for (const b of this.btns) {
      const on = held.has(b.id), f = this.flash[b.id] || 0, k = Math.max(on ? 1 : 0, f);
      const pulse = b.id === 'act' && this.prompt ? .5 + .5 * Math.sin(g.t * 6) : 0;
      ctx.save();
      // paper disc with an ink ring
      ctx.beginPath(); ctx.arc(b.x, b.y, b.r * (1 + k * .06), 0, TAU);
      ctx.fillStyle = `rgba(244,238,224,${(night ? .34 : .28) + k * .3 + pulse * .15})`; ctx.fill();
      ctx.lineWidth = Math.max(1.5, b.r * .07);
      ctx.strokeStyle = k > 0 || pulse > 0 ? rgba(PAL.vermil, .55 + k * .4 + pulse * .3) : (night ? 'rgba(244,238,224,.55)' : ink(.5));
      ctx.stroke();
      const col = k > 0 ? rgba(PAL.vermil, .95) : ink(.82);
      ctx.fillStyle = col; ctx.strokeStyle = col;
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      if (b.note != null) {
        ctx.font = `${Math.round(b.r * 1.15)}px XWBrush, serif`; ctx.fillText(NOTE_GLYPH[b.note], b.x, b.y + b.r * .04);
        ctx.font = `${Math.round(b.r * .38)}px XWBody, sans-serif`; ctx.fillStyle = ink(.45); ctx.fillText(String(b.note + 1), b.x + b.r * .62, b.y + b.r * .6);
      } else this.icon(ctx, b, col, k);
      ctx.restore();
    }
  }
  icon(ctx, b, col, k) {
    const s = b.r, x = b.x, y = b.y;
    ctx.lineCap = 'round'; ctx.lineJoin = 'round'; ctx.lineWidth = Math.max(2, s * .12);
    const tri = (pts) => { ctx.beginPath(); ctx.moveTo(pts[0][0], pts[0][1]); pts.slice(1).forEach(p => ctx.lineTo(p[0], p[1])); ctx.closePath(); ctx.fill(); };
    switch (b.icon) {
      case 'left': tri([[x - s * .38, y], [x + s * .25, y - s * .36], [x + s * .25, y + s * .36]]); break;
      case 'right': tri([[x + s * .38, y], [x - s * .25, y - s * .36], [x - s * .25, y + s * .36]]); break;
      case 'jump':
        ctx.beginPath(); ctx.moveTo(x - s * .32, y + s * .12); ctx.lineTo(x, y - s * .22); ctx.lineTo(x + s * .32, y + s * .12); ctx.stroke();
        ctx.beginPath(); ctx.moveTo(x - s * .22, y + s * .36); ctx.lineTo(x, y + s * .12); ctx.lineTo(x + s * .22, y + s * .36); ctx.globalAlpha = .55; ctx.stroke(); ctx.globalAlpha = 1; break;
      case 'act':
        ctx.beginPath(); ctx.arc(x, y, s * .34, 0, TAU); ctx.lineWidth = Math.max(1.5, s * .09); ctx.stroke();
        ctx.beginPath(); ctx.arc(x, y, s * .13, 0, TAU); ctx.fill(); break;
      case 'qin': ctx.font = `${Math.round(s * 1.05)}px XWBrush, serif`; ctx.fillText('琴', x, y + s * .04); break;
      case 'pause': ctx.fillRect(x - s * .28, y - s * .32, s * .18, s * .64); ctx.fillRect(x + s * .1, y - s * .32, s * .18, s * .64); break;
      case 'codex':
        ctx.lineWidth = Math.max(1.5, s * .09);
        ctx.strokeRect(x - s * .3, y - s * .36, s * .6, s * .72);
        for (let i = 0; i < 3; i++) { ctx.beginPath(); ctx.moveTo(x - s * .16 + i * s * .16, y - s * .22); ctx.lineTo(x - s * .16 + i * s * .16, y + s * .22); ctx.stroke(); }
        break;
      case 'x':
        ctx.beginPath(); ctx.moveTo(x - s * .28, y - s * .28); ctx.lineTo(x + s * .28, y + s * .28); ctx.moveTo(x + s * .28, y - s * .28); ctx.lineTo(x - s * .28, y + s * .28); ctx.stroke(); break;
      case 'skip': {
        tri([[x - s * .34, y - s * .3], [x, y], [x - s * .34, y + s * .3]]); tri([[x, y - s * .3], [x + s * .34, y], [x, y + s * .3]]);
        const c = this.g.cut, hold = this.g.state === 'cutscene' && c ? clamp(c.hold / .9, 0, 1) : 0;
        if (hold > 0) { ctx.beginPath(); ctx.arc(x, y, s * 1.12, -Math.PI / 2, -Math.PI / 2 + hold * TAU); ctx.strokeStyle = rgba(PAL.vermil, .9); ctx.lineWidth = 3; ctx.stroke(); }
        break;
      }
    }
  }
  drawRotate(ctx) {
    const w = innerWidth, h = innerHeight, t = this.g.t;
    ctx.fillStyle = '#efe7d6'; ctx.fillRect(0, 0, w, h);
    if (this.g.vignette) ctx.drawImage(this.g.vignette, 0, 0, w, h);
    ctx.save(); ctx.translate(w / 2, h * .4);
    const a = -Math.PI / 2 * clamp((Math.sin(t * 1.6) + 1) / 2 * 1.4 - .2, 0, 1);
    ctx.rotate(a);
    const pw = Math.min(w * .22, 90), ph = pw * 1.8;
    ctx.lineWidth = 4; ctx.strokeStyle = ink(.85); ctx.lineJoin = 'round';
    ctx.strokeRect(-pw / 2, -ph / 2, pw, ph);
    ctx.fillStyle = rgba(PAL.vermil, .9); ctx.beginPath(); ctx.arc(0, ph / 2 - 12, 4, 0, TAU); ctx.fill();
    ctx.restore();
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillStyle = ink(.9); ctx.font = `${Math.round(Math.min(w * .09, 40))}px XWBrush, serif`;
    ctx.fillText('请横屏游玩', w / 2, h * .66);
    ctx.fillStyle = ink(.6); ctx.font = `${Math.round(Math.min(w * .045, 20))}px XWBody, sans-serif`;
    ctx.fillText('Rotate your device to landscape', w / 2, h * .66 + Math.min(w * .09, 40));
  }
}
