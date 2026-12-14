'use strict';
// ---------- Level data ----------
// Coordinates: y grows downward; "ground(x, w, top)". Jump ≈138px, flat jump ≈190px, wind lift ≈300px.
class LB {
  constructor(o) {
    Object.assign(this, { h: 900 }, o);
    for (const k of ['solids', 'waters', 'lotus', 'pillars', 'fogs', 'hidden', 'gates', 'steles', 'thorns', 'enemies', 'npcs', 'scrolls', 'cps', 'triggers', 'signs', 'decor']) this[k] = [];
    this.exit = null;
  }
  ground(x, w, y) { this.solids.push({ x, y, w, h: this.h - y + 300, kind: 'ground' }); return this; }
  rock(x, y, w, h = 34) { this.solids.push({ x, y, w, h, kind: 'rock' }); return this; }
  pinnacle(x, y, w) { this.solids.push({ x, y, w, h: this.h - y + 300, kind: 'pinnacle' }); return this; }
  water(x, w, low, high, isHigh = false) { this.waters.push({ id: this.waters.length, x, w, low, high, isHigh }); return this.waters.length - 1; }
  pad(water, cx, w = 110, flower = false) { this.lotus.push({ water, cx, w, flower }); return this; }
  pillar(x, w, base, hi, raised = false) { this.pillars.push({ x, w, base, hi, raised }); return this; }
  fog(x, y, w, h) { this.fogs.push({ x, y, w, h }); return this; }
  hide(x, y, w = 110) { this.hidden.push({ x, y, w }); return this; }
  gate(id, x, y, w, h) { this.gates.push({ id, x, y, w, h }); return this; }
  stele(x, y, seq, gate, hidden = null) { this.steles.push({ x, y, seq, gate, hidden }); return this; }
  thorn(x, y, w) { this.thorns.push({ x, y: y - 22, w, h: 22 }); return this; }
  wisp(x, y, n, range = 90) { this.enemies.push({ x, y, seq: [n], range, r: 15 }); return this; }
  shade(x, y, seq, range = 70) { this.enemies.push({ x, y, seq, range, r: 24 }); return this; }
  npc(kind, x, y, melody, pre, post, again) { this.npcs.push({ kind, x, y, melody, pre, post, again }); return this; }
  page(x, y, idx) { this.scrolls.push({ x, y, idx }); return this; }
  cp(x, y) { this.cps.push({ x, y }); return this; }
  sign(x, y, key) { this.signs.push({ x, y, key }); return this; }
  trig(x, dialog) { this.triggers.push({ x, dialog }); return this; }
  exitAt(x, y) { this.exit = { x, y }; return this; }
  deco(type, x, y, s = 1, seed = 1) { this.decor.push({ type, x, y, s, seed }); return this; }
}

function buildLevels() {
  const out = [];
  // ===== I. Spring Stream =====
  {
    const L = new LB({ id: 0, theme: 'spring', w: 6600, music: 'spring', melody: 'water', start: [170, 600], seed: 101 });
    L.ground(0, 1000, 600).ground(1000, 420, 520).ground(1580, 1000, 560);
    L.rock(2240, 470, 110).rock(2400, 390, 110).page(2455, 350, 0);
    L.ground(2900, 500, 640);
    const w = L.water(3400, 1160, 800, 652);
    [3520, 3760, 4000, 4240, 4470].forEach((x, i) => L.pad(w, x, 110, i === 1 || i === 3));
    L.pinnacle(3850, 540, 60).page(3880, 500, 1);
    L.ground(4560, 500, 640).thorn(4890, 640, 70).ground(5060, 400, 560).ground(5460, 300, 470).rock(5600, 360, 110).page(5655, 318, 2);
    L.ground(5760, 840, 600);
    L.wisp(1880, 505, 0).wisp(2150, 485, 2).wisp(2500, 505, 4, 50).wisp(4120, 560, 1, 120).wisp(4740, 590, 3, 80).wisp(5300, 500, 0).wisp(5950, 545, 1).wisp(6160, 540, 4);
    L.sign(360, 600, 'move').sign(880, 600, 'jump').sign(1660, 560, 'note').sign(2520, 560, 'glide').sign(4760, 640, 'codex');
    L.cp(120, 600).cp(2990, 640).cp(4640, 640).cp(5830, 600);
    L.npc('fisher', 3250, 640, 'water', 'fisherPre', 'fisherPost', 'fisherAgain');
    L.trig(240, 'wake');
    L.deco('hut', 3080, 640, 1, 3).deco('bridgeArch', 1500, 600, 1, 1).deco('willow', 3330, 640, 1, 9);
    L.exitAt(6390, 600);
    out.push(L);
  }
  // ===== II. Summer Bamboo =====
  {
    const L = new LB({ id: 1, theme: 'summer', w: 7000, music: 'summer', melody: 'wind', start: [170, 600], seed: 202 });
    L.ground(0, 900, 600);
    const w = L.water(900, 400, 840, 612);
    L.pad(w, 1180, 120, true).page(1180, 792, 3);
    L.ground(1300, 700, 490).ground(2000, 800, 600).ground(2800, 1100, 340);
    L.fog(3400, -260, 90, 600).page(3600, 296, 4);
    L.ground(4050, 500, 640).rock(4760, 420, 100).page(4810, 378, 5);
    L.ground(5070, 700, 640).ground(5770, 1230, 600);
    L.shade(1750, 440, [1, 3]).wisp(3150, 290, 2, 120).shade(5400, 580, [0, 4]).wisp(5650, 585, 3).wisp(6200, 545, 1).shade(6450, 540, [4, 2]);
    L.sign(760, 600, 'water').sign(1420, 490, 'shade').sign(2470, 600, 'wind');
    L.cp(120, 600).cp(2080, 600).cp(3720, 340).cp(4130, 640).cp(5160, 640);
    L.npc('crane', 2620, 600, 'wind', 'cranePre', 'cranePost', 'craneAgain');
    L.deco('hut', 2300, 600, .9, 5).deco('rockDecor', 2720, 600, 1, 4);
    L.exitAt(6760, 600);
    out.push(L);
  }
  // ===== III. Autumn Temple =====
  {
    const L = new LB({ id: 2, theme: 'autumn', w: 7000, music: 'autumn', melody: 'mountain', start: [170, 600], seed: 303 });
    L.ground(0, 1200, 600).ground(1200, 600, 380).ground(1800, 1200, 600);
    L.stele(1960, 600, [2, 0, 3], 0).gate(0, 2200, 80, 40, 520);
    L.pillar(2800, 90, 600, 120).pillar(2910, 80, 600, 250);
    L.ground(3000, 800, 300).page(3450, 250, 6);
    L.pillar(3950, 90, 900, 580).pillar(4150, 90, 900, 580).page(4095, 130, 7);
    L.ground(4400, 600, 320).pillar(4700, 80, 320, 300, true);
    L.ground(5000, 600, 520).stele(5100, 520, [1, 4, 2, 0], 1).gate(1, 5400, 0, 40, 520);
    L.ground(5600, 1400, 520).pillar(5700, 80, 520, 240).rock(5810, 180, 100).page(5860, 140, 8);
    L.wisp(1000, 545, 3).wisp(1500, 330, 0).wisp(3600, 250, 4, 120).shade(4560, 255, [3, 1, 4], 60).wisp(6050, 470, 2).wisp(6300, 465, 4);
    L.sign(1100, 600, 'wind').sign(2690, 600, 'pillar');
    L.cp(120, 600).cp(1260, 380).cp(2300, 600).cp(3080, 300).cp(4470, 320).cp(5190, 520);
    L.npc('monk', 2470, 600, 'mountain', 'monkPre', 'monkPost', 'monkAgain');
    L.trig(1880, 'steleTip');
    L.deco('temple', 3420, 300, 1, 2).deco('pine', 2620, 600, 1.1, 8);
    L.exitAt(6760, 520);
    out.push(L);
  }
  // ===== IV. Winter Ridge =====
  {
    const L = new LB({ id: 3, theme: 'winter', w: 6600, music: 'winter', melody: 'moon', start: [170, 600], seed: 404 });
    L.ground(0, 1400, 600).pillar(1290, 90, 600, 110).page(1335, 300, 9);
    L.ground(1400, 1000, 400);
    [2520, 2750, 2980, 3180].forEach(x => L.hide(x, 420, x === 3180 ? 120 : 120));
    L.hide(2860, 270, 100).page(2910, 230, 10);
    L.ground(3300, 900, 420).stele(3500, 420, [3, 0, 2, 1], 2, [1, 2]).gate(2, 3750, -100, 40, 520);
    const w = L.water(4200, 600, 760, 432);
    [4310, 4520, 4720].forEach(x => L.pad(w, x, 110));
    L.fog(4595, -300, 60, 732).page(4720, 380, 11);
    L.ground(4800, 600, 420).pillar(5100, 80, 420, 140).hide(5230, 210, 100).ground(5400, 1200, 160);
    L.wisp(600, 545, 4).shade(1150, 520, [2, 0, 4]).wisp(3900, 370, 0, 40).wisp(3980, 340, 2, 40).wisp(4060, 370, 4, 40).wisp(4140, 350, 1, 40).wisp(5700, 110, 3).wisp(6000, 105, 0);
    L.sign(1200, 600, 'pillar').sign(2330, 400, 'moon');
    L.cp(120, 600).cp(1470, 400).cp(3370, 420).cp(4870, 420).cp(5470, 160);
    L.npc('echo', 2150, 400, 'moon', 'echoPre', 'echoPost', 'echoAgain');
    L.trig(3440, 'moonTip');
    L.deco('pavilion', 2150, 400, 1, 1);
    L.exitAt(6300, 160);
    out.push(L);
  }
  // ===== V. The Empty Pavilion =====
  {
    const L = new LB({ id: 4, theme: 'finale', w: 3900, music: 'winter', melody: null, start: [170, 600], seed: 505 });
    L.ground(0, 700, 600);
    const w = L.water(700, 400, 840, 612);
    L.pad(w, 900, 120);
    L.ground(1100, 400, 600).ground(1500, 500, 340);
    L.hide(2080, 360, 110).hide(2260, 360, 110);
    L.ground(2450, 1450, 600);
    L.wisp(420, 545, 2).shade(1320, 540, [4, 1, 3]).wisp(1800, 290, 0, 100);
    L.cp(120, 600).cp(1160, 600).cp(1560, 340).cp(2520, 600);
    L.deco('pavilion', 3240, 600, 1.35, 1);
    L.arena = { x0: 2600, x1: 3880, trigger: 2720 };
    out.push(L);
  }
  return out;
}
const LEVELS = buildLevels();
