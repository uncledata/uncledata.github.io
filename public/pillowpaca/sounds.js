// Every sound is made on the spot with Web Audio: a toy music box, soft thumps and a humming alpaca. No audio files.
{
let ac, out, hiss, on = true; const soon = () => ac.currentTime + .02; // a hair ahead, so no attack is cut off
 const SCALE = [0, 2, 4, 7, 9], note = n => 392 * 2 ** ((SCALE[((n % 5) + 5) % 5] + 12 * Math.floor(n / 5)) / 12);
function ready(ctx) {
  if (!ctx && !on) return false;
  if (ctx || !ac) { ac = ctx || new AudioContext(); const lim = ac.createDynamicsCompressor(); lim.threshold.value = -14; lim.ratio.value = 8; out = ac.createGain(); out.gain.value = 1.3; out.connect(lim).connect(ac.destination); hiss = ac.createBuffer(1, ac.sampleRate, ac.sampleRate); const d = hiss.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; }
  if (!ctx && ac.state === 'suspended') ac.resume(); return true;
}
const env = (t, d, v, a = .005) => { const g = ac.createGain(); g.gain.setValueAtTime(.0001, t); g.gain.linearRampToValueAtTime(v, t + a); g.gain.exponentialRampToValueAtTime(.0001, t + d); return g; };
function osc(f, t, d, v, type = 'sine', to, a) { const o = ac.createOscillator(), g = env(t, d, v, a); o.type = type; o.frequency.setValueAtTime(f, t); if (to) o.frequency.exponentialRampToValueAtTime(to, t + d); o.connect(g).connect(out); o.start(t); o.stop(t + d + .02); return o; }
const bell = (n, at = 0, v = .16, d = .55) => { const t = soon() + at, f = note(n); osc(f, t, d, v); osc(f * 3.010, t, d * .35, v * .3); osc(f * 5.400, t, .06, v * .15); };
function puff(at, d, v, f, to, q = .8) { const t = soon() + at, s = ac.createBufferSource(), b = ac.createBiquadFilter(), g = env(t, d, v, d * .15); s.buffer = hiss; s.loop = true; b.type = 'bandpass'; b.Q.value = q; b.frequency.setValueAtTime(f, t); b.frequency.exponentialRampToValueAtTime(to, t + d); s.connect(b).connect(g).connect(out); s.start(t, Math.random() * .5); s.stop(t + d + .02); }
const thump = (at, v, f = 150) => { osc(f, soon() + at, .16, v, 'sine', f * .45); puff(at, .12, v * .5, 700, 250); };
function hum(steps, at = 0, v = .16) { // an alpaca hum: nasal tone through two resonances. steps: [pitch, seconds]
  const t = soon() + at, D = steps.reduce((s, x) => s + x[1], 0), o = ac.createOscillator(), wob = ac.createOscillator(), wg = ac.createGain(), g = ac.createGain(); o.type = 'sawtooth'; let c = t; o.frequency.setValueAtTime(steps[0][0], t); for (const [f, d] of steps) { o.frequency.linearRampToValueAtTime(f, c + d * .6); c += d; }
  wob.frequency.value = 7; wg.gain.value = 7; wob.connect(wg).connect(o.frequency); g.gain.setValueAtTime(.0001, t); g.gain.linearRampToValueAtTime(v, t + .05); g.gain.setValueAtTime(v, t + D * .7); g.gain.linearRampToValueAtTime(.0001, t + D);
  for (const [f, q, k] of [[420, 5, 1], [1050, 7, .5]]) { const b = ac.createBiquadFilter(), k2 = ac.createGain(); b.type = 'bandpass'; b.frequency.value = f; b.Q.value = q; k2.gain.value = k * 1.600; o.connect(b).connect(k2).connect(g); } g.connect(out); o.start(t); wob.start(t); o.stop(t + D + .02); wob.stop(t + D + .02);
}
const run = (a, n, gap = .07, v = .14) => { for (let i = 0; i < n; i++) bell(a + i, i * gap, v); };
const S = {
  tap() { bell(4, 0, .1, .2); }, no() { osc(190, soon(), .12, .14, 'triangle', 140); osc(150, soon() + .11, .16, .14, 'triangle', 105); },
  pick() { osc(260, soon(), .1, .12, 'sine', 430); }, putBack() { osc(420, soon(), .12, .1, 'sine', 240); },
  drop(fell = 1) { thump(0, Math.min(.5, .26 + fell * .04)); }, crumble() { [0, .06, .11, .17].forEach((a, i) => thump(a + .1, .16, 240 - i * 22)); },
  turn() { osc(330, soon(), .16, .13, 'triangle', 660); },
  pop(i, chain) { const f = 300 + i * 38 + chain * 60; osc(f, soon(), .07, .1, 'sine', f * 2.100); }, // one little bubble per pillow
  clear(size, chain, streak) { run((chain - 1) * 2 + Math.min(4, streak - 1), Math.min(8, 2 + size + chain)); puff(0, .35, .1, 900, 2600); },
  big(chain) { hum([[330, .12], [520, .28]], .1); [0, .16, .32].forEach((a, i) => osc(170 + i * 50, soon() + a, .2, .16, 'sine', 420 + i * 90)); run(5 + chain, 5, .06, .1); puff(.1, .9, .1, 500, 3000); },
  picture() { [0, 2, 4, 5, 7].forEach((n, i) => bell(n, i * .09, .15, .8)); }, open() { puff(0, .16, .14, 1800, 4500); bell(8, .06, .1); bell(10, .13, .1); },
  paint() { osc(620, soon(), .13, .13, 'sine', 240); puff(.03, .12, .12, 1400, 500); bell(6, .1, .07, .25); }, splash() { puff(0, .4, .26, 2200, 400); [0, .05, .1, .15].forEach((a, i) => osc(700 - i * 90, soon() + a, .12, .1, 'sine', 260)); },
  bonus() { [5, 7, 9, 12].forEach((n, i) => bell(n, i * .06, .13)); }, gravity() { puff(0, .55, .22, 300, 1800, 1.500); osc(480, soon(), .45, .1, 'sine', 160); }, roll() { puff(0, .6, .2, 250, 1200, 1.500); [0, .14, .28, .42].forEach((a, i) => osc(150 + i * 25, soon() + a, .13, .16, 'sine', 95)); },
  hammer() { osc(760, soon(), .09, .1, 'triangle', 900); thump(.09, .6, 130); puff(.1, .35, .22, 1500, 350); }, trio() { [2, 4, 6].forEach((n, i) => { osc(280 + i * 80, soon() + i * .09, .1, .12, 'sine', 520 + i * 90); bell(n, i * .09, .07); }); },
  win(stars) { [0, 2, 4, 5, 4, 5, 7].forEach((n, i) => bell(n, i * .11, .16, .7)); [0, 1, 2].slice(0, stars).forEach(i => bell(9 + i * 2, 1.150 + i * .19, .2, .9)); hum([[330, .14], [450, .16], [600, .3]], .75); },
  lose() { [4, 2, 1, 0].forEach((n, i) => bell(n - 5, i * .2, .14, .6)); hum([[330, .25], [250, .45]], .55); },
  talk() { hum([[300 + Math.random() * 60, .1], [380 + Math.random() * 60, .14]], 0, .1); }, worry() { hum([[360, .12], [330, .1], [390, .16]], 0, .11); },
};

// ---------- the tune ----------
// 24 bars that loop: the main tune, a middle part, then the main tune again with a bell on top. 8 steps to a bar, MIDI notes, 0 is a rest.
const A = ['74 0 71 74 0 71 67 0', '76 0 71 76 0 74 71 0', '72 0 76 79 0 76 72 0', '74 72 71 69 0 0 74 0', '74 0 71 74 0 71 67 0', '76 0 71 76 0 74 71 0', '72 0 76 79 0 76 74 72', '71 0 69 0 67 0 0 0'],
  MID = ['76 76 0 79 0 76 0 0', '74 74 0 79 0 74 0 0', '72 72 0 76 0 72 0 0', '74 0 76 0 78 0 0 0', '76 76 0 79 0 81 79 0', '74 74 0 79 0 83 79 0', '72 74 76 74 0 72 69 0', '74 0 0 78 0 81 0 0'],
  TUNE = [...A, ...MID, ...A].map(b => b.split(' ').map(Number)), CH = { G: [43, 59, 62], E: [40, 59, 64], C: [48, 60, 64], D: [38, 57, 66], A: [45, 60, 64] }, HARM = ['G', 'E', 'C', 'D', 'G', 'E', 'C', 'DG', 'C', 'G', 'A', 'D', 'C', 'G', 'A', 'D', 'G', 'E', 'C', 'D', 'G', 'E', 'C', 'DG'];
const STEP = 60 / 116 / 2, LOOP = TUNE.length * 8, hz = m => 440 * 2 ** ((m - 69) / 12); let band, want = false, clock = 0, step = 0, next = 0;
function pluck(m, t, d, v, type = 'sine') { const o = ac.createOscillator(), e = env(t, d, v); o.type = type; o.frequency.value = hz(m); o.connect(e).connect(band); o.start(t); o.stop(t + d + .02); }
function beat(i, t) { // everything that sounds on one step
  const bar = i >> 3, k = i & 7, m = TUNE[bar][k], h = HARM[bar], [root, a, b] = CH[h[k >> 2] || h[0]]; if (k & 1) t += STEP * .16; // a little bounce
  if (m) { pluck(m, t, .42, .15, 'triangle'); pluck(m + 24, t, .09, .03); if (bar > 15) pluck(m + 12, t, .5, .045); }
  if (k % 4 === 0) { const r = k && h.length < 2 ? root + 7 : root; pluck(r, t, .5, .2); pluck(r + 12, t, .4, .09, 'triangle'); } // the upper octave is what a phone speaker can play
  if (k % 4 === 2) { pluck(a, t, .3, .08, 'triangle'); pluck(b, t, .3, .08, 'triangle'); }
  if (k & 1) { const s = ac.createBufferSource(), f = ac.createBiquadFilter(), e = env(t, .05, .025); s.buffer = hiss; f.type = 'highpass'; f.frequency.value = 6000; s.connect(f).connect(e).connect(band); s.start(t, (i * .037) % .9, .08); }
}
function stage() { band = ac.createGain(); band.gain.value = LEVEL; band.connect(out); } const LEVEL = .6;
function tick() { if (next < ac.currentTime) next = ac.currentTime + .06; while (next < ac.currentTime + .4) { beat(step, next); step = (step + 1) % LOOP; next += STEP; } }
function music() { // starts or stops the band to match what is wanted
  const go = want && on && !document.hidden; if (go === !!clock) return;
  if (go) { if (!ready()) return; stage(); next = 0; tick(); clock = setInterval(tick, 100); }
  else { clearInterval(clock); clock = 0; const b = band; b.gain.setTargetAtTime(0, ac.currentTime, .05); setTimeout(() => b.disconnect(), 700); }
}
document.addEventListener('visibilitychange', music);
const duck = s => { if (!clock) return; const p = band.gain, t = ac.currentTime; p.cancelScheduledValues(t); p.setTargetAtTime(LEVEL * .15, t, .06); p.setTargetAtTime(LEVEL, t + s, .4); }; // steps aside for the end-of-level sounds
window.Sound = { mute(q) { on = !q; music(); }, music(q, top) { want = q; if (top) step = 0; music(); }, get playing() { return !!clock; }, get step() { return step; }, LOOP: LOOP * STEP, renderTune(ctx, loops = 1) { ready(ctx); stage(); for (let i = 0; i < LOOP * loops; i++) beat(i % LOOP, .05 + i * STEP); }, names: Object.keys(S), play(k, ...a) { try { if (ready()) { S[k](...a); if (k === 'win' || k === 'lose') duck(k === 'win' ? 1.900 : 1.300); } } catch {} }, render(ctx, k, ...a) { ready(ctx); S[k](...a); } };
}
