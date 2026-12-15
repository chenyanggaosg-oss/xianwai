'use strict';
// ---------- Audio: synthesized guqin (Karplus-Strong), xiao flute, bells, ambience, music ----------
const NOTE_NAMES = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };
function noteFreq(name) {
  const m = /^([A-G])(#?)(\d)$/.exec(name);
  const midi = 12 * (+m[3] + 1) + NOTE_NAMES[m[1]] + (m[2] ? 1 : 0);
  return 440 * Math.pow(2, (midi - 69) / 12);
}
// player notes: 宫 商 角 徵 羽 = C D E G A
const PLAYER_NOTES = ['C4', 'D4', 'E4', 'G4', 'A4'].map(noteFreq);
const SCALE = ['C', 'D', 'E', 'G', 'A'];

class Sound {
  constructor() { this.ctx = null; this.musicVol = .7; this.sfxVol = .8; this.cache = new Map(); this.ambNodes = []; this.ambTheme = null; this.evTimer = 0; }

  init() {
    if (this.ctx) { if (this.ctx.state === 'suspended') this.ctx.resume(); return; }
    const AC = window.AudioContext || window.webkitAudioContext;
    const c = this.ctx = new AC();
    this.master = c.createGain(); this.master.gain.value = .9;
    const comp = c.createDynamicsCompressor();
    comp.threshold.value = -16; comp.ratio.value = 3; comp.attack.value = .01; comp.release.value = .3;
    this.master.connect(comp); comp.connect(c.destination);
    this.reverb = c.createConvolver(); this.reverb.buffer = this.makeIR(4.2);
    const rv = c.createGain(); rv.gain.value = .55; this.reverb.connect(rv); rv.connect(this.master);
    const bus = (v, send) => { const g = c.createGain(); g.gain.value = v; g.connect(this.master); const s = c.createGain(); s.gain.value = send; g.connect(s); s.connect(this.reverb); return g; };
    this.musicBus = bus(this.musicVol, .55);
    this.sfxBus = bus(this.sfxVol, .4);
    this.ambBus = bus(this.sfxVol * .9, .2);
    const len = c.sampleRate * 2;
    this.noise = c.createBuffer(1, len, c.sampleRate);
    const d = this.noise.getChannelData(0); for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
    this.music = new Music(this);
    // pre-warm qin buffers
    for (const n of SCALE) for (const o of [2, 3, 4, 5]) this.qin(noteFreq(n + o));
  }
  setVolumes(m, s) {
    this.musicVol = m; this.sfxVol = s;
    if (!this.ctx) return;
    const t = this.ctx.currentTime;
    this.musicBus.gain.setTargetAtTime(m, t, .05);
    this.sfxBus.gain.setTargetAtTime(s, t, .05);
    this.ambBus.gain.setTargetAtTime(s * .9, t, .05);
  }
  get now() { return this.ctx ? this.ctx.currentTime : 0; }

  makeIR(sec) {
    const c = this.ctx, sr = c.sampleRate, len = Math.floor(sr * sec);
    const b = c.createBuffer(2, len, sr);
    for (let ch = 0; ch < 2; ch++) {
      const d = b.getChannelData(ch); let lp = 0;
      for (let i = 0; i < len; i++) {
        const t = i / len;
        const k = .15 + .8 * (1 - t);           // darker tail
        lp += ((Math.random() * 2 - 1) - lp) * k;
        d[i] = lp * Math.pow(1 - t, 2.6) * (i < sr * .012 ? i / (sr * .012) : 1);
      }
    }
    return b;
  }

  // Karplus-Strong plucked string, tuned exactly through playbackRate
  qin(freq) {
    const key = freq.toFixed(2);
    if (this.cache.has(key)) return this.cache.get(key);
    const c = this.ctx, sr = c.sampleRate;
    const dur = freq < 140 ? 6 : freq < 300 ? 4.8 : 3.6;
    const len = Math.floor(sr * dur);
    const buf = c.createBuffer(1, len, sr), d = buf.getChannelData(0);
    const N = Math.max(4, Math.round(sr / freq - .5));
    const line = new Float32Array(N);
    let lp = 0;
    const exc = new Float32Array(N);
    for (let i = 0; i < N; i++) { lp += ((Math.random() * 2 - 1) - lp) * .55; exc[i] = lp; }
    const pp = Math.max(1, Math.floor(N * .14));
    let mean = 0;
    for (let i = 0; i < N; i++) { line[i] = exc[i] - (i >= pp ? exc[i - pp] * .85 : 0); mean += line[i]; }
    mean /= N; for (let i = 0; i < N; i++) line[i] -= mean;
    const T = freq < 140 ? 5.5 : freq < 300 ? 4.2 : 3.0;
    const g = Math.pow(.001, 1 / (freq * T));
    let idx = 0, peak = 0;
    for (let i = 0; i < len; i++) {
      const cur = line[idx], nx = line[(idx + 1) % N];
      d[i] = cur;
      line[idx] = g * (.5 * cur + .5 * nx);
      idx = (idx + 1) % N;
      const a = Math.abs(cur); if (a > peak) peak = a;
    }
    const norm = .8 / (peak || 1);
    const fade = Math.floor(sr * .05);
    for (let i = 0; i < len; i++) { d[i] *= norm; if (i > len - fade) d[i] *= (len - i) / fade; }
    const rate = freq * (N + .5) / sr;
    const r = { buf, rate };
    this.cache.set(key, r);
    return r;
  }

  pluck(freq, o = {}) {
    if (!this.ctx) return;
    const c = this.ctx, t = o.t ?? c.currentTime;
    const { buf, rate } = this.qin(freq);
    const src = c.createBufferSource(); src.buffer = buf;
    const slide = o.slide || 0;
    if (slide) { src.playbackRate.setValueAtTime(rate * (1 - slide), t); src.playbackRate.exponentialRampToValueAtTime(rate, t + .14); }
    else src.playbackRate.setValueAtTime(rate, t);
    if (o.vib) {
      const lfo = c.createOscillator(); lfo.frequency.value = 4 + Math.random() * 1.5;
      const lg = c.createGain(); lg.gain.setValueAtTime(0, t); lg.gain.linearRampToValueAtTime(rate * o.vib, t + .6);
      lfo.connect(lg); lg.connect(src.playbackRate); lfo.start(t); lfo.stop(t + 5);
    }
    const body = c.createBiquadFilter(); body.type = 'peaking'; body.frequency.value = 190; body.gain.value = 5; body.Q.value = 1.1;
    const lp = c.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = o.bright ?? 3600;
    const g = c.createGain(); const v = o.vel ?? .6;
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + .004);
    if (o.dur) { g.gain.setValueAtTime(v, t + o.dur); g.gain.exponentialRampToValueAtTime(.0005, t + o.dur + 1.2); }
    const pan = c.createStereoPanner(); pan.pan.value = o.pan ?? 0;
    src.connect(body); body.connect(lp); lp.connect(g); g.connect(pan); pan.connect(o.bus || this.sfxBus);
    src.start(t); src.stop(t + buf.duration);
    // warm body tone
    if (o.warm !== false) {
      const os = c.createOscillator(); os.frequency.value = freq; const og = c.createGain();
      og.gain.setValueAtTime(0, t); og.gain.linearRampToValueAtTime(v * .12, t + .01); og.gain.exponentialRampToValueAtTime(.0001, t + 1.6);
      os.connect(og); og.connect(pan); os.start(t); os.stop(t + 1.7);
    }
  }

  // guqin harmonic (泛音): bell-like
  harmonic(freq, o = {}) {
    if (!this.ctx) return;
    const c = this.ctx, t = o.t ?? c.currentTime, v = o.vel ?? .2;
    const pan = c.createStereoPanner(); pan.pan.value = o.pan ?? 0; pan.connect(o.bus || this.sfxBus);
    [[1, 1], [2, .25], [3, .08]].forEach(([m, a]) => {
      const os = c.createOscillator(); os.type = 'sine'; os.frequency.value = freq * m;
      const g = c.createGain(); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v * a, t + .006);
      g.gain.exponentialRampToValueAtTime(.0001, t + (o.decay ?? 2.4) / m);
      os.connect(g); g.connect(pan); os.start(t); os.stop(t + 3);
    });
  }

  flute(freq, o = {}) {
    if (!this.ctx) return;
    const c = this.ctx, t = o.t ?? c.currentTime, dur = o.dur ?? 1, v = o.vel ?? .12;
    const out = c.createGain();
    out.gain.setValueAtTime(0, t); out.gain.linearRampToValueAtTime(v, t + Math.min(.22, dur * .4));
    out.gain.setValueAtTime(v * .9, t + dur); out.gain.linearRampToValueAtTime(0, t + dur + .45);
    const lp = c.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 2400; lp.Q.value = .3;
    const pan = c.createStereoPanner(); pan.pan.value = o.pan ?? .2;
    lp.connect(out); out.connect(pan); pan.connect(o.bus || this.musicBus);
    const o1 = c.createOscillator(); o1.type = 'triangle'; o1.frequency.value = freq;
    const o2 = c.createOscillator(); o2.type = 'sine'; o2.frequency.value = freq * 2;
    const g2 = c.createGain(); g2.gain.value = .15;
    const lfo = c.createOscillator(); lfo.frequency.value = 5.1;
    const lg = c.createGain(); lg.gain.setValueAtTime(0, t); lg.gain.linearRampToValueAtTime(freq * .007, t + Math.min(.6, dur));
    lfo.connect(lg); lg.connect(o1.frequency); lg.connect(o2.frequency);
    o1.connect(lp); o2.connect(g2); g2.connect(lp);
    const n = c.createBufferSource(); n.buffer = this.noise; n.loop = true;
    const bp = c.createBiquadFilter(); bp.type = 'bandpass'; bp.frequency.value = freq * 1.6; bp.Q.value = 1.4;
    const ng = c.createGain(); ng.gain.setValueAtTime(.0, t); ng.gain.linearRampToValueAtTime(.35, t + .05); ng.gain.linearRampToValueAtTime(.12, t + .3);
    n.connect(bp); bp.connect(ng); ng.connect(lp);
    const end = t + dur + .5;
    [o1, o2, lfo, n].forEach(s => { s.start(t); s.stop(end); });
  }

  // bowed string ensemble (a soft erhu/strings section): detuned saws, slow swell, gentle vibrato
  strings(freqs, o = {}) {
    if (!this.ctx) return;
    const c = this.ctx, t = o.t ?? c.currentTime, dur = o.dur ?? 2, v = o.vel ?? .05, att = o.att ?? Math.min(.8, dur * .35);
    const out = c.createGain(); out.gain.setValueAtTime(0, t); out.gain.linearRampToValueAtTime(v, t + att);
    out.gain.setValueAtTime(v, t + dur); out.gain.linearRampToValueAtTime(0, t + dur + (o.rel ?? 1.1));
    const lp = c.createBiquadFilter(); lp.type = 'lowpass'; lp.Q.value = .7;
    lp.frequency.setValueAtTime(o.dark ?? 700, t); lp.frequency.linearRampToValueAtTime(o.bright ?? 1500, t + att); lp.frequency.linearRampToValueAtTime(o.dark ?? 700, t + dur + 1);
    const pan = c.createStereoPanner(); pan.pan.value = o.pan ?? 0;
    lp.connect(out); out.connect(pan); pan.connect(o.bus || this.musicBus);
    const end = t + dur + (o.rel ?? 1.1) + .1;
    const lfo = c.createOscillator(); lfo.frequency.value = 4.6; const lg = c.createGain(); lg.gain.value = 0; lg.gain.linearRampToValueAtTime(1, t + att + .3);
    lfo.connect(lg); lfo.start(t); lfo.stop(end);
    for (const f of freqs) for (const det of [-7, 0, 6]) {
      const os = c.createOscillator(); os.type = 'sawtooth'; os.frequency.value = f; os.detune.value = det + (Math.random() - .5) * 4;
      const vg = c.createGain(); vg.gain.value = f * .004; lg.connect(vg); vg.connect(os.frequency);
      const g = c.createGain(); g.gain.value = 1 / (freqs.length * 3);
      os.connect(g); g.connect(lp); os.start(t); os.stop(end);
    }
  }
  // percussion: 大鼓 (deep drum), 堂鼓 (mid drum), 木鱼 (woodblock)
  drum(kind, o = {}) {
    if (!this.ctx) return;
    const t = o.t ?? this.now, v = o.vel ?? .3, bus = o.bus || this.musicBus;
    if (kind === 'big') { this.tone(78, { t, dur: .7, vel: v, f1: 42, bus }); this.noiseHit({ t, f0: 220, f1: 80, dur: .35, vel: v * .5, type: 'lowpass', att: .003, bus }); }
    else if (kind === 'mid') { this.tone(160, { t, dur: .3, vel: v * .8, f1: 110, bus }); this.noiseHit({ t, f0: 700, f1: 300, dur: .16, vel: v * .35, att: .002, bus }); }
    else { this.tone(980, { t, dur: .06, vel: v * .5, type: 'triangle', bus }); this.noiseHit({ t, f0: 2200, dur: .04, vel: v * .25, q: 4, att: .001, bus }); }
  }
  bell(freq, o = {}) {
    if (!this.ctx) return;
    const c = this.ctx, t = o.t ?? c.currentTime, v = o.vel ?? .3, dec = o.decay ?? 6;
    const pan = c.createStereoPanner(); pan.pan.value = o.pan ?? 0; pan.connect(o.bus || this.sfxBus);
    [[.5, .5, 1.3], [1, 1, 1], [2.01, .45, .6], [2.76, .35, .45], [5.4, .18, .25], [8.9, .08, .15]].forEach(([m, a, d]) => {
      const os = c.createOscillator(); os.frequency.value = freq * m;
      const g = c.createGain(); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v * a, t + .003);
      g.gain.exponentialRampToValueAtTime(.0001, t + dec * d);
      os.connect(g); g.connect(pan); os.start(t); os.stop(t + dec * d + .1);
    });
  }

  noiseHit(o = {}) {
    if (!this.ctx) return;
    const c = this.ctx, t = o.t ?? c.currentTime, dur = o.dur ?? .3;
    const n = c.createBufferSource(); n.buffer = this.noise; n.loop = true;
    const f = c.createBiquadFilter(); f.type = o.type || 'bandpass'; f.Q.value = o.q ?? 1;
    f.frequency.setValueAtTime(o.f0 ?? 800, t); f.frequency.exponentialRampToValueAtTime(o.f1 ?? o.f0 ?? 800, t + dur);
    const g = c.createGain(); const v = o.vel ?? .2;
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + (o.att ?? .02)); g.gain.exponentialRampToValueAtTime(.0005, t + dur);
    n.connect(f); f.connect(g); g.connect(o.bus || this.sfxBus);
    n.start(t, Math.random()); n.stop(t + dur + .05);
  }

  tone(freq, o = {}) {
    if (!this.ctx) return;
    const c = this.ctx, t = o.t ?? c.currentTime, dur = o.dur ?? .5;
    const os = c.createOscillator(); os.type = o.type || 'sine';
    os.frequency.setValueAtTime(freq, t); if (o.f1) os.frequency.exponentialRampToValueAtTime(o.f1, t + dur);
    const g = c.createGain(); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(o.vel ?? .2, t + (o.att ?? .01)); g.gain.exponentialRampToValueAtTime(.0001, t + dur);
    os.connect(g); g.connect(o.bus || this.sfxBus); os.start(t); os.stop(t + dur + .05);
  }

  // ---- game sfx ----
  playNote(i) { this.pluck(PLAYER_NOTES[i], { vel: .75, slide: Math.random() < .3 ? .025 : 0, vib: .003, pan: (i - 2) * .12 }); }
  jump() { this.noiseHit({ f0: 500, f1: 1500, dur: .18, vel: .05, q: .7 }); }
  land() { this.noiseHit({ f0: 300, f1: 120, dur: .12, vel: .07, type: 'lowpass' }); }
  hurt() {
    this.pluck(noteFreq('F#3'), { vel: .6, slide: -.06 }); this.pluck(noteFreq('C3'), { vel: .5 });
    this.noiseHit({ f0: 200, f1: 60, dur: .35, vel: .25, type: 'lowpass' });
  }
  // the qin swung like a staff: all strings brushed open in one sweep, plus the whoosh of the sleeves
  strum(dir = 1) {
    if (!this.ctx) return; const t = this.now, ord = dir < 0 ? [4, 3, 2, 1, 0] : [0, 1, 2, 3, 4];
    ord.forEach((k, j) => this.pluck(PLAYER_NOTES[k] / 2, { t: t + j * .018, vel: .3, pan: (k - 2) * .16, dur: .9 }));
    this.noiseHit({ f0: 700, f1: 2200, dur: .2, vel: .07, q: .6 });
  }
  // the qin's body meets ink: a hollow wooden knock
  qinThud() {
    if (!this.ctx) return;
    this.tone(120, { dur: .18, vel: .3, f1: 55 }); this.tone(380, { dur: .07, vel: .12, f1: 240, type: 'triangle' });
    this.noiseHit({ f0: 1400, f1: 500, dur: .12, vel: .12, q: 1.2 });
  }
  // a note lands: string attack + body thump + paper tear; heavier for the final note
  impact(i, final) {
    if (!this.ctx) return; const t = this.now;
    this.tone(final ? 140 : 190, { dur: final ? .28 : .14, vel: final ? .32 : .2, f1: final ? 48 : 70 });
    this.noiseHit({ f0: final ? 2600 : 3400, f1: 900, dur: final ? .22 : .11, vel: final ? .16 : .1, q: .8 });
    this.pluck(PLAYER_NOTES[i] * 2, { t: t + .005, vel: .22, bright: 6000, warm: false, dur: .12 });
  }
  // the hero is struck: a string snaps against wood
  snapHit() {
    if (!this.ctx) return; const t = this.now;
    this.tone(95, { dur: .35, vel: .38, f1: 40 });
    this.noiseHit({ f0: 5000, f1: 1600, dur: .16, vel: .18, q: 1.4 });
    this.pluck(noteFreq('B2'), { t, vel: .35, slide: .08, dur: .2, bright: 2400 });
  }
  purify(i) {
    const f = PLAYER_NOTES[i] * 2;
    this.harmonic(f, { vel: .18, decay: 2.8 }); this.harmonic(f * 1.5, { vel: .08, t: this.now + .08 });
    this.noiseHit({ f0: 2500, f1: 6000, dur: .5, vel: .04, q: .5 });
  }
  pickup() { const n = ['E5', 'G5', 'A5', 'C6'].map(noteFreq); n.forEach((f, k) => this.harmonic(f, { t: this.now + k * .09, vel: .14 })); this.noiseHit({ f0: 3000, dur: .25, vel: .05 }); }
  checkpoint() { this.bell(noteFreq('G4'), { vel: .14, decay: 3 }); }
  ui() { this.tone(900, { dur: .07, vel: .06, type: 'triangle' }); }
  uiOk() { this.harmonic(noteFreq('E5'), { vel: .12, decay: 1.2 }); }
  gate() { this.noiseHit({ f0: 180, f1: 90, dur: 1.4, vel: .18, type: 'lowpass', att: .2 }); this.bell(noteFreq('C4'), { vel: .12, decay: 4 }); }
  cast(kind) {
    const t = this.now;
    const arp = { water: ['C4', 'D4', 'E4', 'G4', 'C5'], wind: ['E4', 'A4', 'G4', 'A4', 'E5'], mountain: ['A3', 'G3', 'D3', 'C3', 'C2'], moon: ['C5', 'E5', 'A5', 'E6', 'A6'] }[kind];
    arp.forEach((n, k) => (kind === 'moon' ? this.harmonic(noteFreq(n), { t: t + k * .07, vel: .14, decay: 3.5 }) : this.pluck(noteFreq(n), { t: t + k * .06, vel: .45 })));
    if (kind === 'water') this.noiseHit({ f0: 300, f1: 1400, dur: 1.6, vel: .22, att: .5, q: .6 });
    if (kind === 'wind') this.noiseHit({ f0: 400, f1: 3000, dur: 1.2, vel: .25, att: .15, q: .8 });
    if (kind === 'mountain') { this.noiseHit({ f0: 160, f1: 50, dur: 1.8, vel: .45, type: 'lowpass', att: .1 }); this.tone(48, { dur: 1.6, vel: .35, f1: 38 }); }
    if (kind === 'moon') this.noiseHit({ f0: 5000, f1: 9000, dur: 2.2, vel: .04, att: .6, q: .3 });
  }
  fail() { this.pluck(noteFreq('C3'), { vel: .4, slide: .05 }); }
  success() { ['C5', 'E5', 'G5', 'A5', 'C6', 'E6'].forEach((n, k) => this.harmonic(noteFreq(n), { t: this.now + k * .11, vel: .14, decay: 3 })); }
  boom() { this.noiseHit({ f0: 220, f1: 40, dur: 1.5, vel: .5, type: 'lowpass', att: .01 }); this.tone(55, { dur: 1.2, vel: .4, f1: 30 }); }
  drip() { this.tone(1400, { dur: .12, vel: .05, f1: 500 }); }

  // ---- ambience ----
  setAmbience(theme) {
    if (!this.ctx || theme === this.ambTheme) return;
    this.ambTheme = theme;
    const c = this.ctx, t = c.currentTime;
    this.ambNodes.forEach(n => { n.g.gain.setTargetAtTime(0, t, .8); setTimeout(() => n.srcs.forEach(s => { try { s.stop(); } catch (e) { } }), 4000); });
    this.ambNodes = [];
    const layer = (type, freq, q, vol, lfoRate, lfoDepth) => {
      const n = c.createBufferSource(); n.buffer = this.noise; n.loop = true;
      const f = c.createBiquadFilter(); f.type = type; f.frequency.value = freq; f.Q.value = q;
      const g = c.createGain(); g.gain.value = 0; g.gain.setTargetAtTime(vol, t + .5, 1.5);
      const lfo = c.createOscillator(); lfo.frequency.value = lfoRate; const lg = c.createGain(); lg.gain.value = lfoDepth;
      lfo.connect(lg); lg.connect(f.frequency);
      n.connect(f); f.connect(g); g.connect(this.ambBus); n.start(t, Math.random() * 1.5); lfo.start(t);
      this.ambNodes.push({ g, srcs: [n, lfo] });
    };
    if (theme === 'spring') { layer('bandpass', 1100, .5, .05, .13, 300); layer('lowpass', 450, .3, .03, .07, 120); }
    if (theme === 'summer') { layer('lowpass', 650, .4, .055, .09, 350); layer('bandpass', 3200, 1.2, .006, .3, 600); }
    if (theme === 'autumn') { layer('lowpass', 500, .4, .045, .06, 250); }
    if (theme === 'winter') { layer('bandpass', 700, 4, .03, .05, 260); layer('lowpass', 320, .3, .05, .04, 120); }
    if (theme === 'finale') { layer('lowpass', 260, .3, .06, .05, 100); layer('bandpass', 900, 3, .012, .07, 300); }
    if (theme === 'title') { layer('lowpass', 520, .3, .03, .05, 200); }
    this.evTimer = 3;
  }
  update(dt) {
    if (!this.ctx) return;
    this.music && this.music.update();
    this.evTimer -= dt;
    if (this.evTimer > 0) return;
    const th = this.ambTheme;
    if (th === 'spring' || th === 'summer') {
      this.evTimer = 4 + Math.random() * 7;
      const t = this.now, base = 2600 + Math.random() * 1400, k = 2 + (Math.random() * 3 | 0);
      for (let i = 0; i < k; i++) this.tone(base * (1 + Math.random() * .2), { t: t + i * .11, dur: .09, vel: .012, f1: base * 1.35, bus: this.ambBus });
      if (th === 'summer' && Math.random() < .5) this.noiseHit({ t: t + .5, f0: 900, dur: .06, vel: .05, q: 6, bus: this.ambBus });
    } else if (th === 'autumn') {
      this.evTimer = 18 + Math.random() * 10;
      this.bell(noteFreq('D3'), { vel: .07, decay: 9, bus: this.ambBus, pan: -.4 });
    } else if (th === 'winter' || th === 'finale') {
      this.evTimer = 6 + Math.random() * 8;
      this.noiseHit({ f0: 500, f1: 1100, dur: 3, vel: .03, att: 1.2, q: 3, bus: this.ambBus });
    } else this.evTimer = 5;
  }
}

// ---------- Music: composed pentatonic phrases, humanised, layered ----------
const TRACKS = {
  title: {
    bpm: 58, tonic: 'A', xiao: true,
    A: 'A3:1 C4:.5 D4:.5 E4:2 G4:1 E4:.5 D4:.5 E4:2 C4:1 D4:1 E4:1 G4:1 A4:3 r:1',
    B: 'A4:1 G4:.5 E4:.5 D4:2 E4:1 D4:.5 C4:.5 A3:2 C4:1 D4:.5 E4:.5 D4:1 C4:1 A3:4',
    form: ['A', 'B', 'A', 'B'], bass: ['A2', 'E3', 'C3', 'A2'],
  },
  spring: {
    bpm: 72, xiao: true,
    A: 'E4:.5 G4:.5 A4:1 G4:.5 E4:.5 D4:1 C4:.5 D4:.5 E4:.5 G4:.5 E4:2 D4:.5 E4:.5 G4:1 A4:.5 C5:.5 A4:1 G4:3 r:1',
    B: 'C5:1 A4:.5 G4:.5 A4:1 G4:1 E4:.5 G4:.5 D4:1 C4:2 D4:.5 E4:.5 D4:.5 C4:.5 A3:1 C4:1 C4:4',
    form: ['A', 'B', 'A', 'B'], bass: ['C3', 'A2', 'G2', 'C3'],
  },
  summer: {
    bpm: 66, xiao: true,
    A: 'G4:1.5 A4:.5 C5:1 A4:1 G4:.5 E4:.5 G4:1 D4:2 E4:1 G4:.5 A4:.5 G4:1 E4:1 D4:4',
    B: 'D4:.5 E4:.5 G4:1 A4:1 C5:1 D5:1.5 C5:.5 A4:2 G4:.5 A4:.5 G4:.5 E4:.5 D4:1 E4:1 G4:4',
    form: ['A', 'B', 'A', 'B'], bass: ['G2', 'D3', 'C3', 'G2'],
  },
  autumn: {
    bpm: 60, xiao: true,
    A: 'D4:2 E4:1 G4:1 A4:1.5 G4:.5 E4:2 D4:1 E4:.5 D4:.5 C4:1 A3:1 D4:4',
    B: 'G4:1 A4:1 C5:2 A4:1 G4:.5 A4:.5 G4:2 E4:1 G4:1 E4:.5 D4:.5 C4:1 D4:4',
    form: ['A', 'B', 'A', 'B'], bass: ['D3', 'A2', 'G2', 'D3'],
  },
  winter: {
    bpm: 54, xiao: true,
    A: 'A4:2 E4:2 G4:1 E4:1 D4:2 E4:1 D4:.5 C4:.5 A3:2 A3:4',
    B: 'C4:1 D4:1 E4:2 G4:1.5 A4:.5 E4:2 D4:1 C4:1 D4:1 E4:1 A3:4',
    form: ['A', 'B', 'A', 'B'], bass: ['A2', 'E3', 'C3', 'A2'],
  },
  finale: {
    bpm: 84, xiao: false, ostinato: true,
    A: 'A4:1 r:.5 E4:.5 G4:1 A4:1 C5:1.5 A4:.5 G4:2 E4:1 G4:.5 E4:.5 D4:1 C4:1 D4:2 E4:2',
    B: 'A3:.5 C4:.5 D4:.5 E4:.5 G4:1 E4:1 A4:.5 G4:.5 E4:.5 D4:.5 E4:2 C5:1 A4:1 G4:1 E4:1 A4:4',
    form: ['A', 'B', 'A', 'B'], bass: ['A2', 'A2', 'G2', 'E2'],
  },
  guardian: {
    bpm: 92, xiao: false, ostinato: true,
    A: 'D4:.5 D4:.5 A4:1 G4:.5 A4:.5 C5:1 A4:1 G4:.5 E4:.5 D4:1 r:.5 E4:.5 G4:1 A4:1 G4:.5 E4:.5 D4:2',
    B: 'A4:.5 C5:.5 D5:1 C5:.5 A4:.5 G4:1 A4:.5 G4:.5 E4:1 D4:1 E4:.5 G4:.5 A4:1 C5:1 A4:1 G4:.5 E4:.5 D4:2',
    form: ['A', 'A', 'B', 'A'], bass: ['D2', 'D2', 'A2', 'C3'],
  },
  ending: {
    bpm: 56, xiao: true, xiaoLead: true,
    A: 'A3:1 C4:.5 D4:.5 E4:2 G4:1 E4:.5 D4:.5 E4:2 C4:1 D4:1 E4:1 G4:1 A4:3 r:1',
    B: 'C5:1 A4:.5 G4:.5 A4:2 G4:1 E4:.5 D4:.5 C4:2 D4:1 E4:.5 G4:.5 E4:1 D4:1 C4:4',
    form: ['A', 'B', 'A', 'B'], bass: ['A2', 'C3', 'G2', 'C3'],
  },
};
function parsePhrase(s) {
  return s.trim().split(/\s+/).map(tok => { const [n, d] = tok.split(':'); return { n: n === 'r' ? null : n, d: +d }; });
}
for (const k in TRACKS) { const t = TRACKS[k]; t.pA = parsePhrase(t.A); t.pB = parsePhrase(t.B); }

class Music {
  constructor(snd) { this.snd = snd; this.name = null; this.bus = null; this.intensity = 1; this.next = 0; this.combat = 0; }
  // 0..1, how hard the world is pressing on A-Yin right now: fades in the drum layer
  setCombat(k) { if (!this.cbus || Math.abs(k - this.combat) < .01) return; this.combat = k; this.cbus.gain.setTargetAtTime(k, this.snd.ctx.currentTime, k > .5 ? .25 : 1.2); }
  play(name, intensity = 1) {
    const s = this.snd; if (!s.ctx) return;
    this.intensity = intensity;
    if (this.name === name) return;
    this.stop();
    this.name = name; this.track = TRACKS[name];
    const c = s.ctx; this.bus = c.createGain(); this.bus.gain.value = 0; this.bus.gain.setTargetAtTime(1, c.currentTime, .8);
    this.bus.connect(s.musicBus);
    this.cbus = c.createGain(); this.cbus.gain.value = this.combat; this.cbus.connect(this.bus);
    this.next = c.currentTime + 1.2; this.idx = 0; this.loop = 0;
  }
  stop() {
    if (!this.bus) return;
    const b = this.bus, c = this.snd.ctx; b.gain.cancelScheduledValues(c.currentTime); b.gain.setTargetAtTime(0, c.currentTime, .7);
    setTimeout(() => b.disconnect(), 5000);
    this.bus = null; this.name = null;
  }
  update() {
    if (!this.bus) return;
    const c = this.snd.ctx;
    // after a stall (backgrounded tab, long load) skip ahead instead of firing every missed phrase at once
    if (this.next < c.currentTime) this.next = c.currentTime + .1;
    while (this.next < c.currentTime + 1.0) this.schedule();
  }
  schedule() {
    const s = this.snd, tr = this.track, spb = 60 / tr.bpm, bus = this.bus, full = this.intensity > .5;
    const key = tr.form[this.idx % tr.form.length];
    const ph = key === 'A' ? tr.pA : tr.pB;
    const t0 = this.next;
    let beat = 0, prev = null;
    const second = this.idx % 2 === 1;
    for (const ev of ph) {
      if (ev.n) {
        const f = noteFreq(ev.n), tt = t0 + beat * spb + (Math.random() - .5) * .025;
        const dur = ev.d * spb;
        const lead = tr.xiaoLead && full;
        if (!lead || Math.random() < .35) {
          // ornament: grace note from above
          if (Math.random() < .12 && ev.d >= 1) {
            const i = SCALE.indexOf(ev.n[0]); const up = SCALE[(i + 1) % 5] + (i === 4 ? (+ev.n[1] + 1) : ev.n[1]);
            s.pluck(noteFreq(up), { t: tt - .07, vel: .22, bus, warm: false });
          }
          s.pluck(f, { t: tt, vel: (full ? .42 : .34) + Math.random() * .1, slide: Math.random() < .2 ? .03 : 0, vib: ev.d >= 2 ? .004 : 0, bus, pan: -.15 });
        }
        if (tr.xiao && full && ((key === 'B' && !second) || lead) && ev.d >= .5)
          s.flute(f * (lead ? 1 : 2), { t: tt, dur: dur * .95, vel: lead ? .1 : .055, bus, pan: .25 });
        if (full && key === 'B' && second && ev.d >= 1 && Math.random() < .5) s.harmonic(f * 2, { t: tt, vel: .07, bus, pan: .3 });
        prev = ev;
      }
      beat += ev.d;
    }
    // bass & ostinato
    const bars = Math.ceil(beat / 4), battle = !!tr.ostinato;
    for (let b = 0; b < bars; b++) {
      const bn = tr.bass[b % tr.bass.length], bf = noteFreq(bn), tb = t0 + b * 4 * spb;
      // a bowed chord bed under every bar: root, fifth, and the ninth above (open, pentatonic)
      if (full || b % 2 === 0) s.strings([bf, bf * 1.5, bf * 2.25], { t: tb, dur: 4 * spb * .95, vel: full ? (battle ? .05 : .04) : .025, bus, pan: .05, bright: battle ? 1900 : 1300 });
      if (full && key === 'B' && !battle) s.strings([bf * 4, bf * 6], { t: tb + spb, dur: 3 * spb, vel: .012, bus, pan: .35, bright: 2600, dark: 1400 });
      // drums: always in battle tracks; elsewhere they live on the combat layer and only swell in when hunted
      const dbus = battle ? bus : this.cbus;
      for (let k = 0; k < 4; k++) {
        const tk = tb + k * spb;
        if (k === 0) s.drum('big', { t: tk, vel: .32, bus: dbus });
        if (k === 2) s.drum(battle ? 'big' : 'mid', { t: tk, vel: .22, bus: dbus });
        if (k === 3 && b % 2 === 1) s.drum('mid', { t: tk + spb * .5, vel: .18, bus: dbus });
        s.drum('wood', { t: tk + spb * .5, vel: k % 2 ? .14 : .08, bus: dbus });
      }
      if (full || b % 2 === 0) s.pluck(bf, { t: tb, vel: full ? .38 : .25, bus, pan: -.3, bright: 1800 });
      if (full) s.pluck(bf * 1.5, { t: tb + 2 * spb, vel: .16, bus, pan: .1, bright: 2200 });
      if (tr.ostinato && full) for (let k = 0; k < 8; k++) {
        if (k === 0) continue;
        const nn = k % 2 ? bf * 2 : bf * (k === 4 ? 1.5 : 1);
        s.pluck(nn, { t: tb + k * .5 * spb, vel: k % 2 ? .12 : .2, bus, bright: 1500, warm: false });
      }
    }
    this.next = t0 + beat * spb + (full ? spb * 2 : spb * 7);
    this.idx++;
  }
}
const SND = new Sound();
