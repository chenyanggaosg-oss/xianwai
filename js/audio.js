'use strict';
// ---------- Audio ----------
// Everything you hear is synthesized live with the Web Audio API: no samples, no network.
//   Voices:  qin 古琴 (Karplus-Strong), zheng 古筝 and pipa 琵琶 (brighter KS variants with bends / 轮指 tremolo),
//            dizi 笛子 (reed-membrane buzz + breath), xiao 箫 (soft flute), sheng 笙 (free-reed drone),
//            bowed strings, temple bell 梵钟, gong 锣, cymbals 钹, drums 大鼓 / 堂鼓 / 木鱼.
//   Foley:   footsteps per surface, landing weight, wall-slide scrape, wall kick, glide wind, qin-swing whooshes.
//   Music:   a bar-by-bar scheduler; every track has its own arrangement. Chapter tracks carry a combat (drum) layer,
//            boss themes carry intensity stages that follow the fight.
//
// ---- API for other roles (everything is a no-op before the first user gesture creates the AudioContext) ----
//   SND.music.play(name, intensity)  chapters: title spring summer autumn winter ending (intensity <= .5 = sparse)
//                                    guardians: g_carp g_kite g_lion g_wolf · final boss: finale · fallback: guardian
//   SND.music.setStage(n, quiet)     boss intensity. Guardians: 0 intro (drone only) · 1 fight · 2 second phase · 3 last stand.
//                                    Ink Wraith: 1 wisps · 2 echo (hushed, so its phrases are clear) · 3 the songs ·
//                                    4..7 = one more season's colour for every melody cast (water, wind, mountain, moon).
//                                    Raising the stage plays the phase stinger (gong + drum roll) unless quiet is true.
//   SND.music.listen(on)             duck the band while a foe sings a phrase and A-Yin answers it.
//   SND.music.stinger(kind)          'phase' (gong + roll) · 'resolve' (held chord + bell) · 'hit' (cymbal + big drum)
//   SND.music.resolve()              the fight is won: the band falls away to a held chord and a bell.
//   SND.motion(player)               once per player update: footsteps per surface, glide wind, wall-slide scrape.
//   SND.land(vy, ground)  SND.wallKick(side)  SND.strum(dir, down)  SND.step(surface, vel)
//   surfaces: earth stone wood snow lotus cloud string — picked from the ground object and the level theme.
const NOTE_NAMES = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };
function noteFreq(name) {
  const m = /^([A-G])(#?)(\d)$/.exec(name);
  const midi = 12 * (+m[3] + 1) + NOTE_NAMES[m[1]] + (m[2] ? 1 : 0);
  return 440 * Math.pow(2, (midi - 69) / 12);
}
// player notes: 宫 商 角 徵 羽 = C D E G A
const PLAYER_NOTES = ['C4', 'D4', 'E4', 'G4', 'A4'].map(noteFreq);
const SCALE = ['C', 'D', 'E', 'G', 'A'];
const sndRnd = (a, b) => a + Math.random() * (b - a);

// Karplus-Strong voices. exc: excitation brightness (lowpass coef), pick: pluck position (comb), blend: loss-filter
// weight (0.5 = darkest, -> 1 brighter sustain), T: seconds to -60 dB, dur: buffer length.
const SND_KS = {
  qin: { exc: .55, pick: .14, blend: .5, T: f => f < 140 ? 5.5 : f < 300 ? 4.2 : 3.0, dur: f => f < 140 ? 6 : f < 300 ? 4.8 : 3.6 },
  zheng: { exc: .82, pick: .08, blend: .6, T: f => f < 200 ? 3.4 : f < 500 ? 2.6 : 1.9, dur: f => f < 200 ? 4 : 3 },
  pipa: { exc: .95, pick: .2, blend: .66, T: f => f < 200 ? 1.5 : 1.0, dur: () => 1.6 },
};

class Sound {
  constructor() { this.ctx = null; this.musicVol = .7; this.sfxVol = .8; this.cache = new Map(); this.ambNodes = []; this.ambTheme = null; this.evTimer = 0; this.loops = {}; this.mot = { ph: 0, gl: 0, sl: 0, idle: 0 }; }

  // ctx: optional context to render into (OfflineAudioContext for tools/audio)
  init(ctx) {
    if (this.ctx && !ctx) { if (this.ctx.state === 'suspended') this.ctx.resume(); return; }
    const AC = window.AudioContext || window.webkitAudioContext;
    const c = this.ctx = ctx || new AC();
    this.master = c.createGain(); this.master.gain.value = .9;
    const comp = c.createDynamicsCompressor();
    comp.threshold.value = -16; comp.ratio.value = 3; comp.attack.value = .01; comp.release.value = .3;
    // safety limiter: nothing reaches the speakers above about -1 dBFS
    const lim = c.createDynamicsCompressor();
    lim.threshold.value = -4; lim.knee.value = 2; lim.ratio.value = 20; lim.attack.value = .002; lim.release.value = .15;
    this.master.connect(comp); comp.connect(lim); lim.connect(c.destination);
    this.reverb = c.createConvolver(); this.reverb.buffer = this.makeIR(4.2);
    const rv = c.createGain(); rv.gain.value = .55; this.reverb.connect(rv); rv.connect(this.master);
    const bus = (v, send) => { const g = c.createGain(); g.gain.value = v; g.connect(this.master); const s = c.createGain(); s.gain.value = send; g.connect(s); s.connect(this.reverb); return g; };
    this.musicBus = bus(this.musicVol, .55);
    this.sfxBus = bus(this.sfxVol, .4);
    this.ambBus = bus(this.sfxVol * .9, .2);
    this.footBus = c.createGain(); this.footBus.gain.value = 3; this.footBus.connect(this.sfxBus);
    const len = c.sampleRate * 2;
    this.noise = c.createBuffer(1, len, c.sampleRate);
    const d = this.noise.getChannelData(0); for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
    // harmonic spectra for the wind instruments
    const wave = amps => { const re = new Float32Array(amps.length + 1), im = new Float32Array(amps.length + 1); amps.forEach((a, k) => im[k + 1] = a); return c.createPeriodicWave(re, im); };
    this.waves = {
      dizi: wave([1, .55, .38, .2, .16, .1, .07, .05, .03, .02]),
      sheng: wave(Array.from({ length: 14 }, (_, k) => ((k + 1) % 2 ? 1 : .7) / Math.pow(k + 1, .85) * (k >= 2 && k <= 5 ? 1.3 : 1))),
    };
    // soft-clip curve for the dizi membrane buzz
    const cv = new Float32Array(1024); for (let i = 0; i < 1024; i++) { const x = i / 511.5 - 1; cv[i] = Math.tanh(x * 4) * .8; }
    this.buzzCurve = cv;
    this.music = new Music(this);
    // pre-warm the most used string buffers
    for (const n of SCALE) for (const o of [2, 3, 4, 5]) this.ks('qin', noteFreq(n + o));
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

  // Karplus-Strong plucked string, tuned exactly through playbackRate. Buffers are cached per voice and pitch.
  ks(kind, freq) {
    const key = kind + freq.toFixed(2);
    if (this.cache.has(key)) return this.cache.get(key);
    const P = SND_KS[kind], c = this.ctx, sr = c.sampleRate;
    const len = Math.floor(sr * P.dur(freq));
    const buf = c.createBuffer(1, len, sr), d = buf.getChannelData(0);
    const fd = 1 - P.blend;                       // loss-filter phase delay (samples)
    const N = Math.max(4, Math.round(sr / freq - fd));
    const line = new Float32Array(N), exc = new Float32Array(N);
    let lp = 0;
    for (let i = 0; i < N; i++) { lp += ((Math.random() * 2 - 1) - lp) * P.exc; exc[i] = lp; }
    const pp = Math.max(1, Math.floor(N * P.pick));
    let mean = 0;
    for (let i = 0; i < N; i++) { line[i] = exc[i] - (i >= pp ? exc[i - pp] * .85 : 0); mean += line[i]; }
    mean /= N; for (let i = 0; i < N; i++) line[i] -= mean;
    const g = Math.pow(.001, 1 / (freq * P.T(freq))), a = P.blend, b = 1 - a;
    let idx = 0, peak = 0;
    for (let i = 0; i < len; i++) {
      const cur = line[idx], nx = line[idx + 1 === N ? 0 : idx + 1];
      d[i] = cur;
      line[idx] = g * (a * cur + b * nx);
      idx = idx + 1 === N ? 0 : idx + 1;
      const v = cur < 0 ? -cur : cur; if (v > peak) peak = v;
    }
    const norm = .8 / (peak || 1);
    const fade = Math.floor(sr * .05);
    for (let i = 0; i < len; i++) { d[i] *= norm; if (i > len - fade) d[i] *= (len - i) / fade; }
    const r = { buf, rate: freq * (N + fd) / sr };
    this.cache.set(key, r);
    return r;
  }
  qin(freq) { return this.ks('qin', freq); }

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
    src.start(t); src.stop(t + (o.dur ? Math.min(buf.duration, o.dur + 1.3) : buf.duration));
    // warm body tone
    if (o.warm !== false) {
      const os = c.createOscillator(); os.frequency.value = freq; const og = c.createGain();
      og.gain.setValueAtTime(0, t); og.gain.linearRampToValueAtTime(v * .12, t + .01); og.gain.exponentialRampToValueAtTime(.0001, t + 1.6);
      os.connect(og); og.connect(pan); os.start(t); os.stop(t + 1.7);
    }
  }

  // 古筝: bright pluck with a resonant body; bend (semitones) presses the string after the attack (按音), vib = 揉弦
  zheng(freq, o = {}) {
    if (!this.ctx) return;
    const c = this.ctx, t = o.t ?? c.currentTime, v = o.vel ?? .4;
    const { buf, rate } = this.ks('zheng', freq);
    const src = c.createBufferSource(); src.buffer = buf;
    src.playbackRate.setValueAtTime(rate, t);
    if (o.bend) { const at = t + (o.bendAt ?? .18); src.playbackRate.setValueAtTime(rate, at); src.playbackRate.exponentialRampToValueAtTime(rate * Math.pow(2, o.bend / 12), at + (o.bendDur ?? .16)); }
    if (o.vib) {
      const lfo = c.createOscillator(); lfo.frequency.value = 5.5; const lg = c.createGain();
      lg.gain.setValueAtTime(0, t); lg.gain.linearRampToValueAtTime(rate * o.vib, t + .5); lfo.connect(lg); lg.connect(src.playbackRate); lfo.start(t); lfo.stop(t + 3);
    }
    const body = c.createBiquadFilter(); body.type = 'peaking'; body.frequency.value = 420; body.gain.value = 4; body.Q.value = 1;
    const air = c.createBiquadFilter(); air.type = 'highshelf'; air.frequency.value = 3000; air.gain.value = 3;
    const lp = c.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = o.bright ?? 7000;
    const g = c.createGain(); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + .002);
    if (o.dur) { g.gain.setValueAtTime(v, t + o.dur); g.gain.exponentialRampToValueAtTime(.0005, t + o.dur + .6); }
    const pan = c.createStereoPanner(); pan.pan.value = o.pan ?? 0;
    src.connect(body); body.connect(air); air.connect(lp); lp.connect(g); g.connect(pan); pan.connect(o.bus || this.sfxBus);
    src.start(t); src.stop(t + (o.dur ? Math.min(buf.duration, o.dur + .7) : buf.duration));
  }

  // 琵琶: short, woody, a nail click on the attack; trem (seconds) = 轮指 tremolo of rapid re-plucks
  pipa(freq, o = {}) {
    if (!this.ctx) return;
    const c = this.ctx, t = o.t ?? c.currentTime, v = o.vel ?? .35;
    const { buf, rate } = this.ks('pipa', freq);
    const pan = c.createStereoPanner(); pan.pan.value = o.pan ?? 0; pan.connect(o.bus || this.sfxBus);
    const body = c.createBiquadFilter(); body.type = 'peaking'; body.frequency.value = 650; body.gain.value = 5; body.Q.value = 1.4;
    const lp = c.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = o.bright ?? 6000;
    body.connect(lp); lp.connect(pan);
    const n = o.trem ? Math.max(1, Math.floor(o.trem * 14)) : 1;
    for (let k = 0; k < n; k++) {
      const tk = t + k / 14 + (k ? sndRnd(-.006, .006) : 0), vk = v * (k ? .55 + .2 * Math.sin(k * 1.7) : 1);
      const src = c.createBufferSource(); src.buffer = buf; src.playbackRate.value = rate;
      const g = c.createGain(); g.gain.setValueAtTime(0, tk); g.gain.linearRampToValueAtTime(vk, tk + .002);
      const len = k < n - 1 ? .12 : Math.min(buf.duration, 1.2);
      g.gain.setValueAtTime(vk, tk + len - .03); g.gain.linearRampToValueAtTime(0, tk + len);
      src.connect(g); g.connect(body); src.start(tk); src.stop(tk + len + .01);
    }
    this.noiseHit({ t, f0: 3800, dur: .025, vel: v * .25, q: 2, att: .001, bus: o.bus || this.sfxBus });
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
      os.connect(g); g.connect(pan); os.start(t); os.stop(t + (o.decay ?? 2.4) / m + .05);
    });
  }

  // 箫 xiao: soft, breathy end-blown flute (the original "flute" voice)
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
  xiao(freq, o) { this.flute(freq, o); }

  // 笛子 dizi: bright bamboo flute. A breath "chiff", a scoop up into the note, the buzzing 笛膜 membrane,
  // delayed vibrato. grace: a quick upper-neighbour 打音 before the note; to: glide to another pitch at the end.
  dizi(freq, o = {}) {
    if (!this.ctx) return;
    const c = this.ctx, t = o.t ?? c.currentTime, dur = o.dur ?? .8, v = o.vel ?? .1, end = t + dur + .35;
    const os = c.createOscillator(); os.setPeriodicWave(this.waves.dizi);
    const f = os.frequency;
    if (o.grace) { f.setValueAtTime(o.grace, t); f.setValueAtTime(freq, t + .055); }
    else { f.setValueAtTime(freq * .97, t); f.exponentialRampToValueAtTime(freq, t + .06); }
    if (o.to) { f.setValueAtTime(freq, t + dur * .55); f.exponentialRampToValueAtTime(o.to, t + dur); }
    const lfo = c.createOscillator(); lfo.frequency.value = 5.6 + Math.random() * .5;
    const lg = c.createGain(); lg.gain.setValueAtTime(0, t); lg.gain.setValueAtTime(0, t + Math.min(.25, dur * .4)); lg.gain.linearRampToValueAtTime(freq * (o.vib ?? .011), t + Math.min(.7, dur));
    lfo.connect(lg); lg.connect(f);
    const env = c.createGain();
    env.gain.setValueAtTime(0, t); env.gain.linearRampToValueAtTime(v, t + .04); env.gain.setTargetAtTime(v * .85, t + .05, .2);
    env.gain.setValueAtTime(v * .85, t + dur); env.gain.linearRampToValueAtTime(0, t + dur + .2);
    // membrane buzz: a soft-clipped copy, band-limited to the 笛膜's crackle range
    const sh = c.createWaveShaper(); sh.curve = this.buzzCurve;
    const bp = c.createBiquadFilter(); bp.type = 'bandpass'; bp.frequency.value = Math.min(5000, freq * 4.5); bp.Q.value = .9;
    const bz = c.createGain(); bz.gain.value = .32;
    const lp = c.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 6000;
    os.connect(lp); os.connect(sh); sh.connect(bp); bp.connect(bz); bz.connect(lp); lp.connect(env);
    // breath: steady air plus the chiff of the tongue
    const n = c.createBufferSource(); n.buffer = this.noise; n.loop = true;
    const nb = c.createBiquadFilter(); nb.type = 'bandpass'; nb.frequency.value = freq * 2; nb.Q.value = 1.2;
    const ng = c.createGain(); ng.gain.setValueAtTime(0, t); ng.gain.linearRampToValueAtTime(.5, t + .015); ng.gain.linearRampToValueAtTime(.09, t + .09);
    n.connect(nb); nb.connect(ng); ng.connect(env);
    const pan = c.createStereoPanner(); pan.pan.value = o.pan ?? .2;
    env.connect(pan); pan.connect(o.bus || this.musicBus);
    os.start(t); lfo.start(t); n.start(t, Math.random()); os.stop(end); lfo.stop(end); n.stop(end);
  }

  // 笙 sheng: free-reed mouth organ — a held cluster that breathes
  sheng(freqs, o = {}) {
    if (!this.ctx) return;
    const c = this.ctx, t = o.t ?? c.currentTime, dur = o.dur ?? 3, v = o.vel ?? .05, att = o.att ?? .35, rel = o.rel ?? .6, end = t + dur + rel + .05;
    const out = c.createGain();
    out.gain.setValueAtTime(0, t); out.gain.linearRampToValueAtTime(v, t + att); out.gain.setValueAtTime(v, t + dur); out.gain.linearRampToValueAtTime(0, t + dur + rel);
    // the player's breath swells the cluster
    const lfo = c.createOscillator(); lfo.frequency.value = o.breath ?? .3; const lg = c.createGain(); lg.gain.value = v * .18;
    lfo.connect(lg); lg.connect(out.gain);
    const lp = c.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = o.bright ?? 2600; lp.Q.value = .5;
    const pk = c.createBiquadFilter(); pk.type = 'peaking'; pk.frequency.value = 1300; pk.gain.value = 3; pk.Q.value = .8;
    const pan = c.createStereoPanner(); pan.pan.value = o.pan ?? 0;
    lp.connect(pk); pk.connect(out); out.connect(pan); pan.connect(o.bus || this.musicBus);
    lfo.start(t); lfo.stop(end);
    for (const f of freqs) for (const det of [-3, 4]) {
      const os = c.createOscillator(); os.setPeriodicWave(this.waves.sheng); os.frequency.value = f; os.detune.value = det;
      const g = c.createGain(); g.gain.value = 1 / (freqs.length * 2.4);
      os.connect(g); g.connect(lp); os.start(t); os.stop(end);
    }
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
    // trem: bowed tremolo (rapid bow strokes) for tension
    if (o.trem) { const tl = c.createOscillator(); tl.frequency.value = o.trem; const tg = c.createGain(); tg.gain.value = v * .45; tl.connect(tg); tg.connect(out.gain); tl.start(t); tl.stop(end); }
    for (const f of freqs) for (const det of [-7, 0, 6]) {
      const os = c.createOscillator(); os.type = 'sawtooth'; os.frequency.value = f; os.detune.value = det + (Math.random() - .5) * 4;
      const vg = c.createGain(); vg.gain.value = f * .004; lg.connect(vg); vg.connect(os.frequency);
      const g = c.createGain(); g.gain.value = 1 / (freqs.length * 3);
      os.connect(g); g.connect(lp); os.start(t); os.stop(end);
    }
  }
  // percussion: 大鼓 big drum, 堂鼓 tang (tuned mid drum), mid, 木鱼 wood, rim
  drum(kind, o = {}) {
    if (!this.ctx) return;
    const t = o.t ?? this.now, v = o.vel ?? .3, bus = o.bus || this.musicBus;
    if (kind === 'big') { this.tone(78, { t, dur: .7, vel: v, f1: 42, bus }); this.noiseHit({ t, f0: 220, f1: 80, dur: .35, vel: v * .5, type: 'lowpass', att: .003, bus }); }
    else if (kind === 'mid') { this.tone(160, { t, dur: .3, vel: v * .8, f1: 110, bus }); this.noiseHit({ t, f0: 700, f1: 300, dur: .16, vel: v * .35, att: .002, bus }); }
    else if (kind === 'tang') { this.tone(o.f || 230, { t, dur: .32, vel: v * .75, f1: (o.f || 230) * .8, bus }); this.tone((o.f || 230) * 1.52, { t, dur: .12, vel: v * .2, bus }); this.noiseHit({ t, f0: 1400, f1: 500, dur: .09, vel: v * .3, att: .001, bus }); }
    else if (kind === 'rim') { this.noiseHit({ t, f0: 3200, dur: .03, vel: v * .4, q: 3, att: .001, bus }); this.tone(1700, { t, dur: .025, vel: v * .2, type: 'triangle', bus }); }
    else { this.tone(o.f || 980, { t, dur: .06, vel: v * .5, type: 'triangle', bus }); this.noiseHit({ t, f0: 2200, dur: .04, vel: v * .25, q: 4, att: .001, bus }); }
  }
  // a drum roll that swells into the next downbeat
  roll(o = {}) {
    const t = o.t ?? this.now, dur = o.dur ?? .8, v = o.vel ?? .25, n = Math.floor(dur * 16);
    for (let k = 0; k < n; k++) this.drum(k % 2 ? 'mid' : 'tang', { t: t + k * dur / n, vel: v * (.25 + .75 * k / n), bus: o.bus, f: 200 + k * 3 });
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
  // 梵钟 temple bell: struck with a swinging log, not a hammer — a soft thud, a deep hum and slowly beating partials
  templeBell(freq, o = {}) {
    if (!this.ctx) return;
    const c = this.ctx, t = o.t ?? c.currentTime, v = o.vel ?? .25, dec = o.decay ?? 10;
    const out = c.createGain(); out.gain.value = v;
    const lp = c.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = o.bright ?? 3200;
    const pan = c.createStereoPanner(); pan.pan.value = o.pan ?? 0;
    out.connect(lp); lp.connect(pan); pan.connect(o.bus || this.sfxBus);
    // [ratio, amp, decay share] — hum, strike, a flat third, fifth, octave and a few unruly uppers
    [[.5, .7, 1.4], [1, 1, 1], [1.19, .42, .7], [1.5, .3, .55], [2, .38, .45], [2.52, .2, .3], [3.01, .14, .22], [4.17, .08, .12]].forEach(([m, a, d], i) => {
      for (const side of [-1, 1]) {
        const os = c.createOscillator(); os.frequency.value = freq * m + side * (.18 + i * .07);
        const g = c.createGain(); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(a * .5, t + .008 + i * .002);
        g.gain.exponentialRampToValueAtTime(.0001, t + dec * d);
        os.connect(g); g.connect(out); os.start(t); os.stop(t + dec * d + .05);
      }
    });
    this.tone(freq * .25 + 20, { t, dur: .3, vel: v * .5, f1: 40, bus: o.bus || this.sfxBus });
    this.noiseHit({ t, f0: 400, f1: 120, dur: .25, vel: v * .35, type: 'lowpass', att: .004, bus: o.bus || this.sfxBus });
  }
  // 锣 gong: bright crash, pitch sags, a long shimmer
  gong(o = {}) {
    if (!this.ctx) return;
    const c = this.ctx, t = o.t ?? c.currentTime, v = o.vel ?? .25, f = o.f ?? 180, dec = o.decay ?? 3.5;
    const out = c.createGain(); out.gain.setValueAtTime(0, t); out.gain.linearRampToValueAtTime(v, t + .01); out.gain.exponentialRampToValueAtTime(.0001, t + dec);
    const pan = c.createStereoPanner(); pan.pan.value = o.pan ?? 0; out.connect(pan); pan.connect(o.bus || this.sfxBus);
    [1, 1.47, 1.98, 2.63, 3.4, 4.7].forEach((m, i) => {
      const os = c.createOscillator(); os.frequency.setValueAtTime(f * m * (o.rise ? .96 : 1.03), t); os.frequency.exponentialRampToValueAtTime(f * m, t + .5);
      const g = c.createGain(); g.gain.value = .35 / (1 + i * .6); os.connect(g); g.connect(out); os.start(t); os.stop(t + dec);
    });
    this.noiseHit({ t, f0: 2500, f1: 1200, dur: dec * .5, vel: v * .25, q: .7, att: .005, bus: o.bus });
  }
  // 钹 cymbals
  cymbal(o = {}) {
    if (!this.ctx) return;
    const t = o.t ?? this.now, v = o.vel ?? .12, dur = o.dur ?? 1.2;
    this.noiseHit({ t, f0: 7000, f1: 5000, dur, vel: v, type: 'highpass', att: .002, bus: o.bus });
    this.noiseHit({ t, f0: 4200, f1: 3400, dur: dur * .7, vel: v * .6, q: 3, att: .002, bus: o.bus });
  }

  noiseHit(o = {}) {
    if (!this.ctx) return;
    const c = this.ctx, t = o.t ?? c.currentTime, dur = o.dur ?? .3;
    const n = c.createBufferSource(); n.buffer = this.noise; n.loop = true;
    const f = c.createBiquadFilter(); f.type = o.type || 'bandpass'; f.Q.value = o.q ?? 1;
    f.frequency.setValueAtTime(o.f0 ?? 800, t); f.frequency.exponentialRampToValueAtTime(o.f1 ?? o.f0 ?? 800, t + dur);
    const g = c.createGain(); const v = o.vel ?? .2;
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + (o.att ?? .02)); g.gain.exponentialRampToValueAtTime(.0005, t + dur);
    let out = g;
    if (o.pan) { out = c.createStereoPanner(); out.pan.value = o.pan; g.connect(out); }
    n.connect(f); f.connect(g); out.connect(o.bus || this.sfxBus);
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

  // ---- foley ----
  // what is A-Yin standing on? (ground objects come from World.colliders())
  surfaceOf(gr) {
    const W = typeof GAME !== 'undefined' && GAME && GAME.world, th = (W && W.theme) || this.ambTheme, snowy = th === 'winter' || th === 'finale';
    if (!gr) return snowy ? 'snow' : 'earth';
    if (gr.note !== undefined && gr.on !== undefined) return 'string';
    if (gr.water !== undefined && gr.cx !== undefined) return 'lotus';
    if (gr.x0 !== undefined && gr.period !== undefined) return 'cloud';
    if (gr.base !== undefined && gr.hi !== undefined) return snowy ? 'snow' : 'stone';   // raised stone pillar
    if (gr.open !== undefined || gr.vis !== undefined) return 'wood';                     // gate top, moonlit plank
    if (snowy) return 'snow';
    if (gr.kind === 'rock' || gr.kind === 'pinnacle') return 'stone';
    return th === 'autumn' ? 'stone' : 'earth';
  }
  step(surface, vel = 1, ground) {
    if (!this.ctx) return;
    const t = this.now, v = vel * sndRnd(.8, 1.15), bus = this.footBus, pan = sndRnd(-.08, .08);
    switch (surface) {
      case 'stone':
        this.noiseHit({ t, f0: sndRnd(2200, 2800), dur: .035, vel: .05 * v, q: 1.6, att: .001, bus, pan });
        this.noiseHit({ t, f0: 900, f1: 500, dur: .05, vel: .035 * v, q: 1, att: .001, bus, pan });
        this.tone(sndRnd(160, 190), { t, dur: .04, vel: .03 * v, f1: 120, bus }); break;
      case 'wood':
        this.tone(sndRnd(190, 230), { t, dur: .09, vel: .033 * v, f1: 160, type: 'triangle', bus });
        this.noiseHit({ t, f0: 1300, dur: .05, vel: .018 * v, q: 3, att: .001, bus, pan }); break;
      case 'snow': {
        const n = 3 + (Math.random() * 3 | 0);
        for (let k = 0; k < n; k++) this.noiseHit({ t: t + k * sndRnd(.008, .02), f0: sndRnd(2400, 4200), dur: .025, vel: .05 * v, q: .8, att: .001, bus, pan });
        this.noiseHit({ t, f0: 700, f1: 300, dur: .11, vel: .065 * v, type: 'lowpass', att: .004, bus, pan }); break;
      }
      case 'lotus':
        this.noiseHit({ t, f0: 380, f1: 1500, dur: .09, vel: .09 * v, q: 2, att: .003, bus, pan });
        this.tone(sndRnd(650, 800), { t: t + .02, dur: .05, vel: .03 * v, f1: 1150, bus }); break;
      case 'cloud':
        this.noiseHit({ t, f0: 500, f1: 250, dur: .14, vel: .1 * v, type: 'lowpass', att: .01, bus, pan }); break;
      case 'string':
        if (ground && ground.note !== undefined) this.pluck(PLAYER_NOTES[ground.note] * 2, { vel: .05 * v, dur: .25, warm: false, bright: 3000, bus });
        this.noiseHit({ t, f0: 800, dur: .03, vel: .02 * v, att: .001, bus }); break;
      default: // earth
        this.noiseHit({ t, f0: sndRnd(800, 1000), f1: 250, dur: .07, vel: .05 * v, type: 'lowpass', att: .002, bus, pan });
        this.tone(sndRnd(85, 100), { t, dur: .05, vel: .035 * v, f1: 60, bus });
        if (Math.random() < .4) this.noiseHit({ t: t + .01, f0: 3400, dur: .04, vel: .012 * v, q: 1, att: .002, bus }); // leaf litter
    }
  }
  // per-frame movement sounds; call once per Player.update
  motion(P) {
    if (!this.ctx || !P) return;
    const m = this.mot; m.idle = 0;
    if (P.onGround && Math.abs(P.vx) > 150 && !(P.dashT > 0)) {
      const ph = Math.floor(P.anim * 14 / Math.PI);
      if (ph !== m.ph) { m.ph = ph; this.step(this.surfaceOf(P.ground), Math.min(1.1, Math.abs(P.vx) / 270), P.ground); }
    }
    const gl = P.gliding ? 1 : 0, sl = P.onWall ? 1 : 0;
    if (gl !== m.gl) { m.gl = gl; this.loop('glide', gl); }
    if (sl !== m.sl) { m.sl = sl; this.loop('slide', sl, this.surfaceOf(null)); }
  }
  // continuous layers (glide wind, wall-slide scrape), created on first use
  loop(name, on, surface) {
    if (!this.ctx) return;
    const c = this.ctx, t = c.currentTime;
    let L = this.loops[name];
    if (!L) {
      const n = c.createBufferSource(); n.buffer = this.noise; n.loop = true;
      const f = c.createBiquadFilter(); f.type = 'bandpass';
      const g = c.createGain(); g.gain.value = 0;
      const lfo = c.createOscillator(), lg = c.createGain();
      if (name === 'glide') { f.frequency.value = 650; f.Q.value = .7; lfo.frequency.value = .6; lg.gain.value = 260; lfo.connect(lg); lg.connect(f.frequency); }
      else { f.frequency.value = 1800; f.Q.value = 1.3; lfo.frequency.value = 11; lg.gain.value = .02; lfo.connect(lg); lg.connect(g.gain); }
      n.connect(f); f.connect(g); g.connect(this.sfxBus); n.start(); lfo.start();
      L = this.loops[name] = { f, g, lfo };
    }
    if (name === 'slide' && surface) L.f.frequency.setValueAtTime(surface === 'snow' ? 1000 : surface === 'stone' ? 2300 : 1600, t);
    const lvl = name === 'glide' ? .07 : .055;
    L.g.gain.cancelScheduledValues(t); L.g.gain.setTargetAtTime(on ? lvl : 0, t, on ? .08 : .06);
    if (name === 'glide' && on) this.noiseHit({ f0: 300, f1: 900, dur: .25, vel: .05, q: .6, att: .05 });   // the sleeves catch the air
  }

  // ---- game sfx ----
  playNote(i) { this.pluck(PLAYER_NOTES[i], { vel: .75, slide: Math.random() < .3 ? .025 : 0, vib: .003, pan: (i - 2) * .12 }); }
  jump() { this.noiseHit({ f0: sndRnd(450, 550), f1: sndRnd(1300, 1700), dur: .18, vel: .05, q: .7 }); }
  // landing weighs as much as the fall: a tap from a hop, a thud and a dust puff from a long drop
  land(vy, ground) {
    if (!this.ctx) return;
    const k = vy === undefined ? .3 : sndClamp01((vy - 250) / 700), surf = this.surfaceOf(ground);
    this.step(surf, .9 + k * .9, ground);
    this.tone(110, { dur: .08 + k * .16, vel: .03 + k * .13, f1: 45 });
    if (k > .4) this.noiseHit({ f0: 420, f1: 110, dur: .2 + k * .15, vel: .1 * k, type: 'lowpass', att: .004 });
  }
  // 飞白 wall kick: a dry-brush scrape off the wall, a push, a whoosh away
  wallKick(side = 1) {
    if (!this.ctx) return; const t = this.now;
    this.noiseHit({ t, f0: 2600, f1: 800, dur: .13, vel: .08, q: .9, att: .002, pan: side * .3 });
    this.tone(150, { t, dur: .07, vel: .07, f1: 80 });
    this.noiseHit({ t: t + .03, f0: 600, f1: 2200, dur: .22, vel: .05, q: .6, att: .03, pan: -side * .2 });
  }
  hurt() {
    this.pluck(noteFreq('F#3'), { vel: .6, slide: -.06 }); this.pluck(noteFreq('C3'), { vel: .5 });
    this.noiseHit({ f0: 200, f1: 60, dur: .35, vel: .25, type: 'lowpass' });
  }
  // the qin swung like a staff: all strings brushed open in one sweep, plus the whoosh of the sleeves (never twice the same)
  strum(dir = 1, down = false) {
    if (!this.ctx) return; const t = this.now, ord = dir < 0 ? [4, 3, 2, 1, 0] : [0, 1, 2, 3, 4];
    ord.forEach((k, j) => this.pluck(PLAYER_NOTES[k] / (down ? 4 : 2), { t: t + j * (down ? .012 : .018), vel: down ? .26 : .3, pan: (k - 2) * .16, dur: .9 }));
    if (down) {
      this.noiseHit({ t, f0: sndRnd(2000, 2600), f1: sndRnd(380, 520), dur: sndRnd(.2, .26), vel: .09, q: .7, att: .015 });
      this.tone(140, { t: t + .05, dur: .14, vel: .05, f1: 70 });
    } else {
      const v = Math.random() * 3 | 0;
      this.noiseHit({ t, f0: sndRnd(550, 800), f1: sndRnd(1900, 2700), dur: sndRnd(.15, .22), vel: .07, q: [.6, .9, 1.3][v], att: .02, pan: dir * .15 });
      this.noiseHit({ t: t + sndRnd(.03, .06), f0: sndRnd(260, 340), f1: sndRnd(600, 800), dur: .12, vel: .035, q: .8, att: .01, pan: -dir * .1 });
    }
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
  // 图鉴新录: a soft brush stroke, then a seal pressed into paper (a muffled wooden thump and a faint harmonic)
  seal() {
    if (!this.ctx) return; const t = this.now;
    this.noiseHit({ t, f0: 1800, f1: 3800, dur: .22, vel: .035, q: .7, att: .06 });
    this.tone(150, { t: t + .26, dur: .12, vel: .09, f1: 95 });
    this.noiseHit({ t: t + .26, f0: 600, f1: 260, dur: .1, vel: .05, type: 'lowpass', att: .003 });
    this.harmonic(noteFreq('A5'), { t: t + .3, vel: .04, decay: 1.4 });
  }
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
    // movement loops fall silent if the player stops being updated (menus, cutscenes)
    const m = this.mot; m.idle += dt;
    if (m.idle > .2 && (m.gl || m.sl)) { m.gl = m.sl = 0; this.loop('glide', 0); this.loop('slide', 0); }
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
      this.templeBell(noteFreq('D3'), { vel: .05, decay: 9, bus: this.ambBus, pan: -.4, bright: 1800 });
    } else if (th === 'winter' || th === 'finale') {
      this.evTimer = 6 + Math.random() * 8;
      this.noiseHit({ f0: 500, f1: 1100, dur: 3, vel: .03, att: 1.2, q: 3, bus: this.ambBus });
    } else this.evTimer = 5;
  }
}
const sndClamp01 = x => x < 0 ? 0 : x > 1 ? 1 : x;

// ---------- Music ----------
// A track: bpm, sections { key: { mel: 'note:beats …', bass: 'roots, one per bar' } }, a form, an optional gap
// (rest beats after each section: [full, sparse]), a loudness trim, and arr(m, b) which arranges one bar.
// b = { t (start time), spb (sec/beat), key, i (bar in section), n (bars in section), pass, root (Hz), mel (events
// starting in this bar, {f, n, d, at}), full, stage, bar (global bar count) }
// Layer helpers on m: m.main / m.perc / m.pad / m.cbus are buses; m.mel(b, voice, opts) plays the bar's melody.
const TRACKS = {
  // ----- chapters: the four songs of the pact, the title and the ending -----
  title: {
    bpm: 58, gap: [2, 7], trim: 1.05,
    sec: {
      A: { mel: 'A3:1 C4:.5 D4:.5 E4:2 G4:1 E4:.5 D4:.5 E4:2 C4:1 D4:1 E4:1 G4:1 A4:3 r:1', bass: 'A2 E3 C3 A2' },
      B: { mel: 'A4:1 G4:.5 E4:.5 D4:2 E4:1 D4:.5 C4:.5 A3:2 C4:1 D4:.5 E4:.5 D4:1 C4:1 A3:4', bass: 'A2 E3 C3 A2' },
    },
    form: ['A', 'B', 'A', 'B'],
    arr(m, b) { musPastoral(m, b, { counter: 'xiao', drone: true }); },
  },
  spring: {
    bpm: 72, gap: [2, 7], trim: .93,
    sec: {
      A: { mel: 'E4:.5 G4:.5 A4:1 G4:.5 E4:.5 D4:1 C4:.5 D4:.5 E4:.5 G4:.5 E4:2 D4:.5 E4:.5 G4:1 A4:.5 C5:.5 A4:1 G4:3 r:1', bass: 'C3 A2 G2 C3' },
      B: { mel: 'C5:1 A4:.5 G4:.5 A4:1 G4:1 E4:.5 G4:.5 D4:1 C4:2 D4:.5 E4:.5 D4:.5 C4:.5 A3:1 C4:1 C4:4', bass: 'C3 A2 G2 C3' },
    },
    form: ['A', 'B', 'A', 'B'],
    arr(m, b) { musPastoral(m, b, { counter: 'dizi', ripple: true }); },
  },
  summer: {
    bpm: 66, gap: [2, 7], trim: 1.06,
    sec: {
      A: { mel: 'G4:1.5 A4:.5 C5:1 A4:1 G4:.5 E4:.5 G4:1 D4:2 E4:1 G4:.5 A4:.5 G4:1 E4:1 D4:4', bass: 'G2 D3 C3 G2' },
      B: { mel: 'D4:.5 E4:.5 G4:1 A4:1 C5:1 D5:1.5 C5:.5 A4:2 G4:.5 A4:.5 G4:.5 E4:.5 D4:1 E4:1 G4:4', bass: 'G2 D3 C3 G2' },
    },
    form: ['A', 'B', 'A', 'B'],
    arr(m, b) { musPastoral(m, b, { counter: 'dizi', bamboo: true, ripple: true }); },
  },
  autumn: {
    bpm: 60, gap: [2, 7], trim: 1.05,
    sec: {
      A: { mel: 'D4:2 E4:1 G4:1 A4:1.5 G4:.5 E4:2 D4:1 E4:.5 D4:.5 C4:1 A3:1 D4:4', bass: 'D3 A2 G2 D3' },
      B: { mel: 'G4:1 A4:1 C5:2 A4:1 G4:.5 A4:.5 G4:2 E4:1 G4:1 E4:.5 D4:.5 C4:1 D4:4', bass: 'D3 A2 G2 D3' },
    },
    form: ['A', 'B', 'A', 'B'],
    arr(m, b) { musPastoral(m, b, { counter: 'xiao', drone: true, temple: true }); },
  },
  winter: {
    bpm: 54, gap: [2, 7], trim: 1.11,
    sec: {
      A: { mel: 'A4:2 E4:2 G4:1 E4:1 D4:2 E4:1 D4:.5 C4:.5 A3:2 A3:4', bass: 'A2 E3 C3 A2' },
      B: { mel: 'C4:1 D4:1 E4:2 G4:1.5 A4:.5 E4:2 D4:1 C4:1 D4:1 E4:1 A3:4', bass: 'A2 E3 C3 A2' },
    },
    form: ['A', 'B', 'A', 'B'],
    arr(m, b) { musPastoral(m, b, { counter: 'xiao', drone: true, snow: true }); },
  },
  ending: {
    bpm: 56, gap: [2, 7], trim: .92,
    sec: {
      A: { mel: 'A3:1 C4:.5 D4:.5 E4:2 G4:1 E4:.5 D4:.5 E4:2 C4:1 D4:1 E4:1 G4:1 A4:3 r:1', bass: 'A2 C3 G2 C3' },
      B: { mel: 'C5:1 A4:.5 G4:.5 A4:2 G4:1 E4:.5 D4:.5 C4:2 D4:1 E4:.5 G4:.5 E4:1 D4:1 C4:4', bass: 'A2 C3 G2 C3' },
    },
    form: ['A', 'B', 'A', 'B'],
    arr(m, b) { musPastoral(m, b, { lead: 'dizi', counter: 'qin', drone: true, ripple: true }); },
  },
  // generic battle track (fallback when a boss has no theme of its own)
  guardian: {
    bpm: 92, trim: .9,
    sec: {
      A: { mel: 'D4:.5 D4:.5 A4:1 G4:.5 A4:.5 C5:1 A4:1 G4:.5 E4:.5 D4:1 r:.5 E4:.5 G4:1 A4:1 G4:.5 E4:.5 D4:2', bass: 'D2 D2 A2 C3' },
      B: { mel: 'A4:.5 C5:.5 D5:1 C5:.5 A4:.5 G4:1 A4:.5 G4:.5 E4:1 D4:1 E4:.5 G4:.5 A4:1 C5:1 A4:1 G4:.5 E4:.5 D4:2', bass: 'D2 D2 A2 C3' },
    },
    form: ['A', 'A', 'B', 'A'],
    arr(m, b) {
      const s = m.snd, { t, spb, root } = b, st = Math.max(1, b.stage);
      m.mel(b, 'qin', { vel: .44 });
      s.strings([root, root * 1.5, root * 2.25], { t, dur: 4 * spb * .95, vel: .05, bus: m.pad, bright: 1900 });
      musDrums(m, b, 'B.w.b.wm', .3, m.perc);
      s.pluck(root, { t, vel: .38, bus: m.main, pan: -.3, bright: 1800 });
      if (st >= 2) for (let k = 1; k < 8; k++) s.pluck(k % 2 ? root * 2 : root * (k === 4 ? 1.5 : 1), { t: t + k * .5 * spb, vel: k % 2 ? .12 : .2, bus: m.main, bright: 1500, warm: false });
    },
  },

  // ----- 墨鲤 Ink Carp · 不信 Denial: "as long as the water stays still, it doesn't hurt" -----
  // 商 mode on D. A rippling zheng that never stops moving on the surface; under it a heartbeat nobody admits to.
  // The B phrase keeps repeating the same note, insisting, and ends on E — it refuses to come home to D.
  g_carp: {
    bpm: 100, trim: 1,
    sec: {
      A: { mel: 'D4:1 E4:.5 G4:.5 A4:2 G4:.5 A4:.5 C5:1 A4:1 G4:1 E4:1 D4:.5 E4:.5 G4:1 E4:1 D4:3 r:1 A4:1 C5:.5 D5:.5 E5:2 D5:.5 C5:.5 A4:1 G4:1 A4:1 C5:1 A4:.5 G4:.5 E4:1 G4:1 D4:4', bass: 'D3 G2 C3 D3 A2 D3 C3 D3' },
      B: { mel: 'A4:.5 A4:.5 A4:1 G4:1 E4:1 G4:.5 G4:.5 G4:1 E4:1 D4:1 E4:1 G4:1 A4:1 C5:1 D5:2 C5:1 A4:1 A4:.5 A4:.5 A4:1 G4:1 E4:1 G4:.5 A4:.5 C5:1 D5:1 E5:1 D5:1 C5:1 A4:1 G4:1 A4:2 G4:1 E4:1', bass: 'A2 G2 C3 D3 A2 G2 D3 A2' },
    },
    form: ['A', 'B'],
    arr(m, b) {
      const s = m.snd, { t, spb, root, stage } = b;
      // stage 0: only the still surface
      const rip = [1, 1.5, 2, 2.25, 3, 2.25, 2, 1.5];
      for (let k = 0; k < 8; k++) s.zheng(root * 2 * rip[k], { t: t + k * spb * .5 + sndRnd(-.008, .008), vel: (k % 4 ? .1 : .16) * (stage ? 1 : .8), bus: m.main, pan: .35 - (k % 4) * .1, dur: spb * .9 });
      s.sheng([root, root * 1.5, root * 2], { t, dur: 4 * spb, vel: .035, bus: m.pad, att: .6, rel: .4, bright: 1800 });
      if (stage < 1) { if (b.i % 2 === 0) s.drum('big', { t, vel: .2, bus: m.perc }); return; }
      m.mel(b, 'qin', { vel: .46, pan: -.15 });
      // heartbeat: lub-dub
      s.drum('big', { t, vel: .34, bus: m.perc }); s.drum('big', { t: t + spb * .45, vel: .2, bus: m.perc });
      s.drum('big', { t: t + 2 * spb, vel: .28, bus: m.perc }); s.drum('big', { t: t + 2.45 * spb, vel: .16, bus: m.perc });
      s.pluck(root, { t, vel: .34, bus: m.main, pan: -.3, bright: 1600 });
      if (stage >= 2) {
        musDrums(m, b, '..w..w.w', .22, m.perc);
        s.strings([root, root * 1.5, root * 2.25], { t, dur: 4 * spb * .95, vel: .045, bus: m.pad, bright: 1700 });
        // dizi answers the qin a bar later, an octave up, on the long notes
        if (b.key === 'A' && b.i % 2 === 1) m.mel(b, 'dizi', { vel: .075, oct: 2, minD: 1, pan: .3 });
        if (b.key === 'B' && b.i >= 4) m.mel(b, 'dizi', { vel: .075, oct: 2, minD: .5, pan: .3 });
      }
      if (stage >= 3) {
        m.mel(b, 'pipa', { vel: .2, oct: 2, trem: true, pan: .25 });
        for (let k = 0; k < 4; k++) s.drum('tang', { t: t + (k + .5) * spb, vel: .2, bus: m.perc, f: 210 });
        if (b.i === 0) s.cymbal({ t, vel: .1, bus: m.perc });
        if (b.i === b.n - 1) s.roll({ t: t + 3 * spb, dur: spb, vel: .22, bus: m.perc });
      }
    },
  },

  // ----- 墨鸢 Ink Kite · 不甘 Anger: "he let go first!" -----
  // 角 mode on E, fast. Pipa 轮指 hammering the root, 堂鼓 and cymbals, a melody that leaps and climbs and won't come down.
  g_kite: {
    bpm: 138, trim: .88,
    sec: {
      A: { mel: 'E4:.5 E4:.5 G4:.5 A4:.5 C5:1 A4:1 D5:.5 C5:.5 A4:.5 G4:.5 A4:2 E5:1 D5:.5 C5:.5 D5:1 A4:1 G4:.5 A4:.5 G4:.5 E4:.5 E4:2', bass: 'E2 C3 D3 E2' },
      B: { mel: 'A4:.5 C5:.5 D5:.5 E5:.5 G5:2 E5:1 D5:.5 E5:.5 G5:1 A5:1 G5:.5 E5:.5 D5:.5 C5:.5 D5:1 E5:1 A4:1 C5:1 E5:2', bass: 'A2 C3 D3 E2' },
    },
    form: ['A', 'A', 'B', 'A'],
    arr(m, b) {
      const s = m.snd, { t, spb, root, stage } = b;
      // the string pulled taut: pipa tremolo on the root and fifth
      s.pipa(root * 2, { t, vel: .13, trem: 2 * spb * .95, bus: m.main, pan: -.25 });
      s.pipa(root * 3, { t: t + 2 * spb, vel: .11, trem: 2 * spb * .95, bus: m.main, pan: -.25 });
      if (stage < 1) { s.strings([root, root * 1.5, root * 2], { t, dur: 4 * spb, vel: .06, bus: m.pad, trem: 9, bright: 1600 }); if (b.i % 2 === 0) s.drum('big', { t, vel: .22, bus: m.perc }); return; }
      m.mel(b, 'zheng', { vel: .3, pan: .1, bendLong: true });
      s.pluck(root, { t, vel: .36, bus: m.main, pan: -.3, bright: 2000 });
      s.pluck(root, { t: t + 1.5 * spb, vel: .26, bus: m.main, pan: -.3, bright: 2000 });
      musDrums(m, b, 'B.t.Bt.t', .3, m.perc);
      if (b.i === 0) s.cymbal({ t, vel: .09, bus: m.perc });
      if (stage >= 2) {
        s.strings([root, root * 1.5, root * 2], { t, dur: 4 * spb * .95, vel: .05, bus: m.pad, trem: 11, bright: 2200 });
        m.mel(b, 'dizi', { vel: .07, oct: 2, minD: .5, pan: .3 });
        for (let k = 0; k < 8; k++) s.drum('rim', { t: t + (k + .5) * spb * .5, vel: .12, bus: m.perc });
      }
      if (stage >= 3) {
        musDrums(m, b, 'BtBtBttt', .2, m.perc);
        s.cymbal({ t: t + 2 * spb, vel: .08, bus: m.perc, dur: .6 });
        if (b.i === b.n - 1) s.roll({ t: t + 3 * spb, dur: spb, vel: .24, bus: m.perc });
      }
    },
  },

  // ----- 石狻 Stone Lion · 不舍 Bargaining: "as long as the 108th never sounds, he is still on his way" -----
  // 宫 mode on C, heavy and slow. The temple bell counts the strikes, the 木鱼 chants, the sheng holds the hall.
  // Every phrase climbs toward C and stops one step short, on D — the 107th. Only resolve() lets it land.
  g_lion: {
    bpm: 80, trim: .92,
    sec: {
      A: { mel: 'C4:1.5 D4:.5 E4:1 G4:1 A4:2 G4:1 E4:1 G4:1 E4:.5 D4:.5 C4:1 A3:1 G3:1 A3:1 C4:1 D4:1', bass: 'C2 A1 G1 G1' },
      B: { mel: 'E4:1 G4:1 A4:1.5 C5:.5 D5:2 C5:1 A4:1 G4:1 A4:.5 G4:.5 E4:1 D4:1 C4:.5 D4:.5 E4:1 D4:2', bass: 'A1 D2 G1 G1' },
    },
    form: ['A', 'B', 'A', 'B'],
    arr(m, b) {
      const s = m.snd, { t, spb, root, stage } = b;
      s.sheng([root * 2, root * 3, root * 4], { t, dur: 4 * spb, vel: .04, bus: m.pad, att: .8, rel: .5, bright: 2000, breath: .2 });
      // the bell: one strike every bar, counting
      s.templeBell(noteFreq('C3'), { t, vel: stage ? .16 : .11, decay: 8, bus: m.perc, pan: -.3, bright: 2400 });
      if (stage < 1) return;
      // 木鱼 chanting: steady quarters, two pitches
      for (let k = 0; k < 4; k++) s.drum('wood', { t: t + k * spb, vel: k % 2 ? .12 : .16, bus: m.perc, f: k % 2 ? 640 : 520 });
      m.mel(b, 'qin', { vel: .48, pan: -.1 });
      s.pluck(root * 2, { t, vel: .36, bus: m.main, pan: -.3, bright: 1500 });
      s.drum('big', { t, vel: .32, bus: m.perc }); s.drum('big', { t: t + 2.5 * spb, vel: .22, bus: m.perc });
      if (stage >= 2) {
        s.strings([root * 2, root * 3, root * 4.5], { t, dur: 4 * spb * .95, vel: .045, bus: m.pad, bright: 1500 });
        m.mel(b, 'xiao', { vel: .09, oct: 1, minD: 1, pan: .3 });
        s.drum('big', { t: t + 3 * spb, vel: .2, bus: m.perc });
      }
      if (stage >= 3) {
        for (let k = 0; k < 8; k++) s.drum(k % 2 ? 'mid' : 'tang', { t: t + k * spb * .5, vel: .16, bus: m.perc, f: 180 });
        s.gong({ t: t + 2 * spb, vel: .06, f: 150, decay: 2.5, bus: m.perc });
        m.mel(b, 'zheng', { vel: .16, oct: 2, pan: .35 });
      }
    },
  },

  // ----- 雪狼 Snow Wolf · 不醒 Despair: nine days of snow. "He's gone. What then?" -----
  // 羽 mode on A, low and slow. Bowed strings tremble, a dizi howls with long falling glides,
  // a lone heartbeat — and in the last stand the drums start to run like a pack.
  g_wolf: {
    bpm: 66, trim: 1.15,
    sec: {
      A: { mel: 'A3:2 C4:1 D4:1 E4:3 D4:.5 C4:.5 D4:2 C4:1 A3:1 G3:1 A3:3', bass: 'A2 C3 D3 E2' },
      B: { mel: 'E5:2 D5:1 C5:1 A4:2 G4:1 E4:1 G4:1 A4:1 C5:1 D5:1 E5:4 D5:2 C5:1 A4:1 G4:2 E4:1 D4:1 E4:1 D4:.5 C4:.5 A3:1 G3:1 A3:4', bass: 'C3 A2 E2 E2 D3 C3 G2 A2' },
    },
    form: ['A', 'B', 'A', 'B'],
    arr(m, b) {
      const s = m.snd, { t, spb, root, stage } = b;
      s.strings([root / 2, root * .75], { t, dur: 4 * spb, vel: .05, bus: m.pad, trem: stage >= 2 ? 8 : 0, dark: 400, bright: 900 });
      s.sheng([root, root * 1.5, root * 2.25], { t, dur: 4 * spb, vel: .028, bus: m.pad, att: 1.2, bright: 1500, breath: .15 });
      // the howl: once every four bars, a long dizi glide down
      if (b.i % 4 === 0) s.dizi(noteFreq('E5'), { t: t + spb, dur: 2.6 * spb, vel: stage ? .06 : .05, to: noteFreq('A4'), bus: m.main, pan: .4, vib: .016 });
      if (stage < 1) return;
      m.mel(b, b.key === 'B' ? 'xiao' : 'qin', { vel: b.key === 'B' ? .1 : .48, pan: -.1 });
      if (b.key === 'B') m.mel(b, 'qin', { vel: .3, oct: .5, pan: -.2 });
      s.drum('big', { t, vel: .34, bus: m.perc }); s.drum('big', { t: t + spb * .4, vel: .2, bus: m.perc });
      s.pluck(root / 2, { t, vel: .3, bus: m.main, pan: -.3, bright: 1200 });
      if (stage >= 2) {
        s.drum('big', { t: t + 2 * spb, vel: .26, bus: m.perc });
        for (let k = 0; k < 4; k++) s.drum('wood', { t: t + (k + .5) * spb, vel: .09, bus: m.perc, f: 760 });
        if (b.i % 2 === 1) s.zheng(root * 2, { t: t + 3 * spb, vel: .16, bend: 2, bendAt: .25, bus: m.main, pan: .3 });
      }
      if (stage >= 3) {
        // the pack runs: a galloping triplet figure
        for (let k = 0; k < 4; k++) { const tk = t + k * spb; s.drum('tang', { t: tk, vel: .2, bus: m.perc, f: 170 }); s.drum('mid', { t: tk + spb * 2 / 3, vel: .14, bus: m.perc }); s.drum('mid', { t: tk + spb * 5 / 6, vel: .16, bus: m.perc }); }
        if (b.i % 4 === 0) s.cymbal({ t, vel: .09, bus: m.perc, dur: 2 });
        m.mel(b, 'dizi', { vel: .065, oct: 2, minD: 1, pan: .35 });
      }
    },
  },

  // ----- 墨魇 Ink Wraith · the final fight: Yunsou's grief itself -----
  // 羽 mode on A. The game's main theme (the title melody) turned dark; the B phrase quotes the four songs in turn
  // (spring, summer, autumn, winter). Each melody A-Yin casts gives the band back one season's instrument.
  finale: {
    bpm: 88, trim: .95, stageMul: [1, .9, 1, .85, .9, .94, .97, 1],
    sec: {
      A: { mel: 'A3:1 C4:.5 E4:.5 A4:2 G4:1 E4:.5 D4:.5 E4:2 C4:1 D4:1 E4:1 G4:1 A4:3 r:1', bass: 'A2 E2 C3 A2' },
      B: { mel: 'E4:.5 G4:.5 A4:1 G4:.5 E4:.5 D4:1 G4:1.5 A4:.5 C5:1 A4:1 D4:2 E4:1 G4:1 A4:2 E4:2', bass: 'C3 G2 D3 A2' },
    },
    form: ['A', 'B'],
    arr(m, b) {
      const s = m.snd, { t, spb, root } = b, stage = b.stage, cast = Math.max(0, stage - 3);
      s.sheng([root, root * 1.5, root * 2], { t, dur: 4 * spb, vel: stage === 2 ? .022 : .032, bus: m.pad, att: 1, bright: 1400, breath: .12 });
      s.drum('big', { t, vel: stage === 2 ? .16 : .3, bus: m.perc });
      if (stage === 2) { if (b.i % 2 === 0) s.harmonic(root * 4, { t: t + 2 * spb, vel: .05, bus: m.main, decay: 3 }); return; }   // the echo: hushed
      // a dark qin ostinato under everything
      for (let k = 0; k < 8; k++) s.pluck(k % 4 === 3 ? root * 1.5 : root, { t: t + k * spb * .5, vel: k % 2 ? .12 : .18, bus: m.main, bright: 1300, warm: false, pan: -.25 });
      if (stage < 3 && b.i % 2) return;
      m.mel(b, 'qin', { vel: .44, pan: -.1 });
      musDrums(m, b, stage >= 3 ? 'B.w.b.wm' : 'b...b...', .28, m.perc);
      if (cast >= 1) for (let k = 0; k < 8; k++) s.zheng(root * 2 * [1, 1.5, 2, 3][k % 4], { t: t + k * spb * .5, vel: .08, bus: m.main, pan: .35 });   // water
      if (cast >= 2) m.mel(b, 'dizi', { vel: .07, oct: 2, minD: .5, pan: .3 });                                                                     // wind
      if (cast >= 3) { if (b.i % 2 === 0) s.templeBell(root, { t, vel: .12, decay: 7, bus: m.perc, pan: -.3, bright: 2400 }); s.drum('big', { t: t + 2 * spb, vel: .26, bus: m.perc }); }   // mountain
      if (cast >= 4) { s.strings([root * 2, root * 3, root * 4.5], { t, dur: 4 * spb * .95, vel: .045, bus: m.pad, bright: 2400 }); s.harmonic(root * 8, { t: t + 3 * spb, vel: .06, bus: m.main, decay: 3 }); }   // moon
    },
  },
};

// a quiet, songful chapter arrangement (the original score, with new voices)
function musPastoral(m, b, o) {
  const s = m.snd, { t, spb, root, full, key } = b, second = (b.sec % 2) === 1;
  const lead = o.lead || 'qin';
  if (lead === 'dizi' && full) { m.mel(b, 'dizi', { vel: .09, pan: .2 }); m.mel(b, 'qin', { vel: .3, chance: .35, pan: -.15 }); }
  else m.mel(b, 'qin', { vel: full ? .42 : .34, pan: -.15, orn: true });
  if (full && key === 'B' && !second && o.counter && o.counter !== 'qin') m.mel(b, o.counter, { vel: o.counter === 'dizi' ? .055 : .055, oct: 2, minD: .5, pan: .25 });
  if (full && key === 'B' && second) m.mel(b, 'harm', { vel: .07, oct: 2, minD: 1, chance: .5, pan: .3 });
  // bed: bowed open chord under every bar (root, fifth, ninth); the sheng breathes under the darker songs
  if (full || b.i % 2 === 0) s.strings([root, root * 1.5, root * 2.25], { t, dur: 4 * spb * .95, vel: full ? .036 : .024, bus: m.pad, pan: .05, bright: 1300 });
  if (o.drone && full && b.i % 2 === 0) s.sheng([root, root * 1.5], { t, dur: 8 * spb * .9, vel: .02, bus: m.pad, att: 1.5, rel: 1.5, bright: 1600, breath: .12 });
  if (full && key === 'B') s.strings([root * 4, root * 6], { t: t + spb, dur: 3 * spb, vel: .011, bus: m.pad, pan: .35, bright: 2600, dark: 1400 });
  // the zheng ripples softly through the second A
  if (o.ripple && full && key === 'A' && second) for (let k = 0; k < 4; k++) s.zheng(root * [2, 3, 4, 4.5][k], { t: t + (k * 2 + 1) * spb * .5, vel: .07, bus: m.main, pan: .35 });
  if (o.temple && b.i === 0 && b.sec % 2 === 0) s.templeBell(root, { t, vel: .07, decay: 9, bus: m.pad, pan: -.35, bright: 1600 });
  if (o.bamboo && full) for (let k = 0; k < 4; k++) s.drum('wood', { t: t + (k + .5) * spb, vel: .045, bus: m.main, f: k % 2 ? 1200 : 900 });
  if (o.snow && full && b.i % 2 === 1) s.harmonic(root * 6, { t: t + 2.5 * spb, vel: .035, bus: m.main, decay: 3.5, pan: .4 });
  // bass
  if (full || b.i % 2 === 0) s.pluck(root, { t, vel: full ? .38 : .25, bus: m.main, pan: -.3, bright: 1800 });
  if (full) s.pluck(root * 1.5, { t: t + 2 * spb, vel: .16, bus: m.main, pan: .1, bright: 2200 });
  // combat layer: drums that only swell in when A-Yin is hunted
  musDrums(m, b, 'B.w.m.wW', .3, m.cbus);
}
// one bar of percussion from a pattern of 8 eighth-notes: B big, b soft big, m mid, t tang, w wood, W accented wood, . rest
function musDrums(m, b, pat, v, bus) {
  const s = m.snd;
  for (let k = 0; k < 8; k++) {
    const ch = pat[k], tk = b.t + k * b.spb * .5 + (k ? sndRnd(-.006, .006) : 0);
    if (ch === 'B') s.drum('big', { t: tk, vel: v, bus });
    else if (ch === 'b') s.drum('big', { t: tk, vel: v * .65, bus });
    else if (ch === 'm') s.drum('mid', { t: tk, vel: v * .65, bus });
    else if (ch === 't') s.drum('tang', { t: tk, vel: v * .7, bus });
    else if (ch === 'w') s.drum('wood', { t: tk, vel: v * .3, bus });
    else if (ch === 'W') s.drum('wood', { t: tk, vel: v * .45, bus });
  }
}
function parsePhrase(s) {
  return s.trim().split(/\s+/).map(tok => { const [n, d] = tok.split(':'); return { n: n === 'r' ? null : n, d: +d }; });
}
// split each section into bars of 4 beats
for (const k in TRACKS) {
  const tr = TRACKS[k];
  tr.secs = {};
  for (const key in tr.sec) {
    const S = tr.sec[key], ev = parsePhrase(S.mel), bass = S.bass.split(/\s+/).map(noteFreq);
    let beat = 0; const notes = [];
    for (const e of ev) { if (e.n) notes.push({ n: e.n, f: noteFreq(e.n), d: e.d, beat }); beat += e.d; }
    const mk = gap => { const n = Math.max(1, Math.ceil((beat + gap) / 4 - 1e-6)), bars = []; for (let i = 0; i < n; i++) bars.push(notes.filter(e => e.beat >= i * 4 && e.beat < i * 4 + 4).map(e => ({ ...e, at: e.beat - i * 4 }))); return bars; };
    const g = tr.gap || [0, 0];
    tr.secs[key] = { full: mk(g[0]), sparse: mk(g[1]), bass, beats: beat };
  }
}

const STAGE_MUL = [1, .8, .88, 1];
class Music {
  constructor(snd) { this.snd = snd; this.name = null; this.bus = null; this.intensity = 1; this.next = 0; this.combat = 0; this.stage = 0; this.listening = false; }
  // 0..1, how hard the world is pressing on A-Yin right now: fades in the drum layer (chapter tracks)
  setCombat(k) { if (!this.cbus || Math.abs(k - this.combat) < .01) return; this.combat = k; this.cbus.gain.setTargetAtTime(k, this.snd.ctx.currentTime, k > .5 ? .25 : 1.2); }
  play(name, intensity = 1) {
    const s = this.snd; if (!s.ctx) return;
    if (!TRACKS[name]) name = name && name.startsWith('g_') ? 'guardian' : 'title';
    this.intensity = intensity;
    if (this.name === name) return;
    this.stop();
    this.name = name; this.track = TRACKS[name]; this.stage = 0; this.listening = false; this.resolved = false;
    const c = s.ctx; this.bus = c.createGain(); this.bus.gain.value = 0; this.bus.gain.setTargetAtTime(this.level(), c.currentTime, .8);
    this.bus.connect(s.musicBus);
    const sub = v => { const g = c.createGain(); g.gain.value = v; g.connect(this.bus); return g; };
    this.main = sub(1); this.pad = sub(1); this.perc = sub(1); this.cbus = sub(this.combat);
    this.next = c.currentTime + .6; this.idx = 0; this.bi = 0; this.barN = 0;
  }
  stop() {
    if (!this.bus) return;
    const b = this.bus, c = this.snd.ctx; b.gain.cancelScheduledValues(c.currentTime); b.gain.setTargetAtTime(0, c.currentTime, .7);
    setTimeout(() => b.disconnect(), 5000);
    this.bus = null; this.name = null;
  }
  // track trim x stage loudness: each stage of a fight sits a little louder than the last
  level() { const tr = this.track, sm = tr.stageMul || STAGE_MUL; return (tr.trim || 1) * (sm[Math.min(this.stage, sm.length - 1)] ?? 1); }
  // boss intensity stage (see the API notes at the top of this file)
  setStage(n, quiet) {
    if (!this.bus || n === this.stage) return;
    const up = n > this.stage; this.stage = n; this.resolved = false;
    this.bus.gain.setTargetAtTime(this.level(), this.snd.ctx.currentTime, .6);
    if (up && !quiet && n >= 2) this.stinger('phase');
    if (this.listening) this.listen(false);
  }
  // duck the band while a phrase is sung and answered
  listen(on) {
    if (!this.bus) return;
    this.listening = !!on;
    const t = this.snd.ctx.currentTime;
    this.main.gain.setTargetAtTime(on ? .55 : 1, t, on ? .12 : .4);
    this.perc.gain.setTargetAtTime(on ? .45 : 1, t, on ? .12 : .4);
    this.pad.gain.setTargetAtTime(on ? .75 : 1, t, .3);
  }
  resolve() { if (this.bus) { this.resolved = true; this.listen(false); this.stinger('resolve'); } }
  stinger(kind) {
    const s = this.snd; if (!s.ctx || !this.bus) return;
    const t = s.ctx.currentTime + .02, tr = this.track;
    if (kind === 'phase') { s.gong({ t, vel: .22, f: 160, bus: this.bus }); s.roll({ t, dur: .9, vel: .26, bus: this.bus }); s.drum('big', { t: t + .9, vel: .4, bus: this.bus }); }
    else if (kind === 'hit') { s.cymbal({ t, vel: .14, bus: this.bus }); s.drum('big', { t, vel: .4, bus: this.bus }); }
    else if (kind === 'resolve') {
      // the phrase finally lands home: a held open chord on the tonic and a bell
      const home = { g_carp: 'D3', g_kite: 'E3', g_lion: 'C3', g_wolf: 'A2', finale: 'A2' }[this.name] || 'C3', r = noteFreq(home);
      s.sheng([r, r * 1.5, r * 2, r * 3], { t, dur: 3.5, vel: .05, bus: this.bus, att: .4, rel: 2 });
      s.templeBell(r * 2, { t, vel: .18, decay: 9, bus: this.bus });
      s.pluck(r, { t, vel: .5, bus: this.bus }); s.pluck(r * 2, { t: t + .08, vel: .3, bus: this.bus }); s.pluck(r * 3, { t: t + .16, vel: .25, bus: this.bus });
    }
  }
  update() {
    if (!this.bus) return;
    const c = this.snd.ctx;
    // after a stall (backgrounded tab, long load) skip ahead instead of firing every missed bar at once
    if (this.next < c.currentTime - .05) this.next = c.currentTime + .05;
    while (this.next < c.currentTime + .4) this.bar();
  }
  bar() {
    const tr = this.track, spb = 60 / tr.bpm, full = this.intensity > .5;
    const key = tr.form[this.idx % tr.form.length], S = tr.secs[key], bars = full ? S.full : S.sparse;
    const b = { t: this.next, spb, key, i: this.bi, n: bars.length, sec: this.idx, pass: Math.floor(this.idx / tr.form.length), bar: this.barN, root: S.bass[this.bi % S.bass.length], mel: bars[this.bi], full, stage: this.resolved ? -1 : this.stage };
    if (this.resolved) { if (this.bi % 2 === 0) this.snd.sheng([b.root, b.root * 1.5], { t: b.t, dur: 8 * spb, vel: .025, bus: this.pad, att: 1.5 }); }
    else tr.arr(this, b);
    this.next += 4 * spb; this.barN++;
    if (++this.bi >= bars.length) { this.bi = 0; this.idx++; }
  }
  // play this bar's melody notes on a voice. o: vel, oct (pitch multiplier), minD (skip shorter notes), chance, pan, orn (grace notes), trem, bendLong
  mel(b, voice, o = {}) {
    const s = this.snd, spb = b.spb, oct = o.oct || 1, bus = this.main;
    for (const e of b.mel) {
      if (o.minD && e.d < o.minD) continue;
      if (o.chance && Math.random() > o.chance) continue;
      const fr = e.f * oct, tt = b.t + e.at * spb + sndRnd(-.012, .012), dur = e.d * spb, v = (o.vel ?? .4) * sndRnd(.88, 1.1), pan = o.pan ?? 0;
      if (voice === 'qin') {
        if (o.orn && Math.random() < .12 && e.d >= 1) { const i = SCALE.indexOf(e.n[0]); const up = SCALE[(i + 1) % 5] + (i === 4 ? (+e.n[1] + 1) : e.n[1]); s.pluck(noteFreq(up) * oct, { t: tt - .07, vel: v * .5, bus, warm: false }); }
        s.pluck(fr, { t: tt, vel: v, slide: Math.random() < .2 ? .03 : 0, vib: e.d >= 2 ? .004 : 0, bus, pan });
      }
      else if (voice === 'zheng') s.zheng(fr, { t: tt, vel: v, bus, pan, vib: e.d >= 1.5 ? .005 : 0, bend: o.bendLong && e.d >= 2 && Math.random() < .5 ? 1 : 0, bendAt: dur * .5 });
      else if (voice === 'pipa') s.pipa(fr, { t: tt, vel: v, bus, pan, trem: o.trem && e.d >= 1 ? dur * .9 : 0 });
      else if (voice === 'dizi') s.dizi(fr, { t: tt, dur: dur * .92, vel: v, bus, pan, grace: e.d >= 1 && Math.random() < .25 ? fr * 1.122 : 0 });
      else if (voice === 'xiao') s.flute(fr, { t: tt, dur: dur * .95, vel: v, bus, pan });
      else if (voice === 'harm') s.harmonic(fr, { t: tt, vel: v, bus, pan });
    }
  }
}
const SND = new Sound();
