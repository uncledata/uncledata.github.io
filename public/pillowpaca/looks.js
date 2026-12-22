// The Pillow fort look: colors, block drawing, pop effects and the alpaca guide.
{
const LOOKS = window.LOOKS = {
  pillow: { name: 'Pillow fort', tone: 'Pastel', who: 'Snooze', c: ['', '#f78fa3', '#ffd569', '#83d09c', '#7fa4f2', '#c794f0'], bg: '#b9e1f6', tray: '#fffdf6', cell: '#dcecf4', hole: '#b9e1f6', ink: '#2b4066', acc: '#d9502d', on: '#fff', edge: '#2b4066', bit: 'feather', font: 'Sniglet' },
};
const INK = '#2c1233', L = 1, U = 2, R = 4, D = 8;
// mask says which sides join a neighbor from the same piece, so a piece reads as one soft body
function shape(c, m, q, r = 40) { const x = m & L ? -1 : q, y = m & U ? -1 : q, X = m & R ? 101 : 100 - q, Y = m & D ? 101 : 100 - q; c.beginPath(); c.roundRect(x, y, X - x, Y - y, [m & (L | U) ? 0 : r, m & (R | U) ? 0 : r, m & (R | D) ? 0 : r, m & (L | D) ? 0 : r]); }
function mark(c, v) { // one mark per color, so colors differ in more than color
  c.beginPath(); if (v === 1) { c.arc(50, 50, 11, 0, 7); c.fill(); } if (v === 2) { c.moveTo(50, 36); c.lineTo(65, 61); c.lineTo(35, 61); c.closePath(); c.stroke(); } if (v === 3) { c.moveTo(50, 35); c.lineTo(50, 65); c.moveTo(35, 50); c.lineTo(65, 50); c.stroke(); } if (v === 4) { c.arc(50, 50, 14, 0, 7); c.stroke(); } if (v === 5) { c.moveTo(50, 33); c.lineTo(67, 50); c.lineTo(50, 67); c.lineTo(33, 50); c.fill(); }
}
const BODY = {
  pillow(c, v, m, col, plain) {
    shape(c, m, 3); c.fillStyle = col; c.fill(); c.save(); c.clip(); if (!(m & D)) { c.fillStyle = '#20305022'; c.fillRect(-1, 88, 102, 14); } if (!(m & U)) { const g = c.createLinearGradient(0, 0, 0, 46); g.addColorStop(0, '#ffffff66'); g.addColorStop(1, '#ffffff00'); c.fillStyle = g; c.fillRect(-1, -1, 102, 48); } c.restore();
    c.strokeStyle = '#fffd'; c.lineWidth = 4; c.lineCap = 'round'; c.setLineDash([9, 9]); c.save(); c.beginPath(); c.rect(0, 0, 100, 100); c.clip(); const x = m & L ? -40 : 13, y = m & U ? -40 : 13, X = m & R ? 140 : 87, Y = m & D ? 140 : 85; c.beginPath(); c.roundRect(x, y, X - x, Y - y, 28); c.stroke(); c.restore(); c.setLineDash([]);
    if (!plain) { c.strokeStyle = c.fillStyle = '#2b406638'; c.lineWidth = 8; c.lineCap = c.lineJoin = 'round'; mark(c, v); }
  },
};
window.paintBlock = (c, k, v, m, plain) => { const col = LOOKS[k].c[v % 10]; if (v < 10) return BODY[k](c, v, m, col, plain); BODY[k](c, v - 10, 0, col, true); c.save(); shape(c, 0, k === 'fruit' ? 9 : 5); c.clip(); c.fillStyle = '#fff'; c.fillRect(41, 0, 18, 100); c.fillRect(0, 44, 100, 18); c.restore(); c.fillStyle = LOOKS[k].acc; c.strokeStyle = '#fff'; c.lineWidth = 4; for (const s of [-1, 1]) { c.beginPath(); c.ellipse(50 + s * 18, 42, 19, 12, -s * .5, 0, 7); c.fill(); c.stroke(); } c.beginPath(); c.arc(50, 50, 10, 0, 7); c.fill(); c.stroke(); };
// Face on one block of each piece. mood: happy or not; gx, gy: where it looks
window.paintFace = (c, k, v, happy, blink, gx, gy) => {
  c.lineCap = 'round'; c.strokeStyle = c.fillStyle = INK; c.lineWidth = 6; const arc = (x, y, r, up) => { c.beginPath(); up ? c.arc(x, y, r, Math.PI, 0) : c.arc(x, y, r, .2, 2.940); c.stroke(); }, dot = (x, y, r, f) => { c.fillStyle = f; c.beginPath(); c.arc(x, y, r, 0, 7); c.fill(); };
  for (const e of [-18, 18]) { if (happy) arc(e, 0, 9, true); else if (blink || !gx) arc(e, -5, 8); else { dot(e + gx, -3 + gy, 8, INK); dot(e + gx + 2.500, -6 + gy, 3, '#fff'); } } // asleep until a pillow is on the move
  dot(-30, 11, 7, '#ff5c8266'); dot(30, 11, 7, '#ff5c8266'); c.fillStyle = INK; if (happy) { c.beginPath(); c.arc(0, 13, 11, 0, Math.PI); c.closePath(); c.fill(); } else arc(0, 7, 7);
};
// The guide is an alpaca, dressed for each look. Feet at 0,0, about 105 units tall. mood: idle, talk, happy, worry, sad
const WOOL = [[-20, -34, 13], [20, -34, 13], [-11, -43, 13], [12, -43, 13], [0, -34, 17], [-13, -27, 10], [13, -27, 10], [0, -29, 11], [0, -54, 11], [-5, -64, 9.5], [5, -64, 9.5], [0, -74, 10]], TOP = [[-9, -92, 7], [9, -92, 7], [0, -98, 9], [0, -91, 7]];
const HERD = {
  pillow: { wool: '#ffffff', shade: '#c5d6ea', skin: '#e9cdb8', leg: '#a98672', ear: '#f7b1a4', sleepy: true },
};
function alpaca(c, k, A) {
  const h = HERD[k], blob = ([x, y, r], f, g = 0) => { c.fillStyle = f; c.beginPath(); if (h.spiky) for (let i = 0; i <= 22; i++) { const a = i * .2856, q = r + g + (i % 2 ? 2.500 : -1.500); c.lineTo(x + Math.cos(a) * q, y + Math.sin(a) * q); } else c.arc(x, y, r + g, 0, 7); c.fill(); };
  const fluff = l => { if (h.line) l.forEach(b => blob(b, INK, h.line)); l.forEach(([x, y, r]) => blob([x, y + 3, r], h.shade)); l.forEach(([x, y, r]) => blob([x, y - 1, r - .5], h.wool)); };
  const oval = (x, y, a, b, f, r = 0) => { if (h.line) { c.fillStyle = INK; c.beginPath(); c.ellipse(x, y, a + h.line, b + h.line, r, 0, 7); c.fill(); } c.fillStyle = f; c.beginPath(); c.ellipse(x, y, a, b, r, 0, 7); c.fill(); };
  for (const x of [-20, -7, 7, 20]) { // legs; the outer two kick when it is happy, one waves when it talks
    const kick = Math.abs(x) > 10 ? Math.sign(x) * -(A.mood === 'happy' ? .5 + A.flap * .5 : A.mood === 'talk' && x > 0 ? .3 + A.flap * 1.5 : 0) : 0; c.save(); c.translate(x, -26); c.rotate(kick);
    if (h.line) { c.fillStyle = INK; c.beginPath(); c.roundRect(-9, 0, 18, 29, 7); c.fill(); } c.fillStyle = h.wool; c.beginPath(); c.roundRect(-5, 0, 10, 20, 4); c.fill(); c.fillStyle = h.leg; c.beginPath(); c.roundRect(-5, 15, 10, 11, 4); c.fill(); c.restore(); }
  fluff(WOOL);
  if (k === 'pillow') { c.fillStyle = '#f78fa3'; c.beginPath(); c.roundRect(-27, -44, 54, 17, 8); c.fill(); c.strokeStyle = '#fff'; c.lineWidth = 2; c.setLineDash([4, 4]); c.beginPath(); c.roundRect(-24, -41, 48, 11, 6); c.stroke(); c.setLineDash([]); }
  c.save(); c.translate(0, -14); // head
  for (const q of [-1, 1]) { const droop = A.mood === 'sad' || h.sleepy && A.mood === 'idle' ? 1.300 : A.mood === 'worry' ? .9 : .45 + A.flap * .45; c.save(); c.translate(q * 16, -80); c.rotate(q * droop); oval(0, -10, 5.500, 12, h.wool); c.fillStyle = h.ear; c.beginPath(); c.ellipse(0, -9, 2.800, 8, 0, 0, 7); c.fill(); c.restore(); }
  oval(0, -72, 18, 17, h.skin); fluff(TOP);
  if (k === 'pillow') { c.fillStyle = '#5a63c9'; c.beginPath(); c.moveTo(-17, -88); c.quadraticCurveTo(-8, -116, 16, -110); c.quadraticCurveTo(30, -106, 30, -88); c.quadraticCurveTo(22, -96, 17, -88); c.closePath(); c.fill(); c.fillStyle = '#ffd569'; for (const [x, y, r] of [[-3, -99, 3.600], [11, -103, 2.800], [22, -97, 2.600]]) { c.beginPath(); for (let i = 0; i < 10; i++) { const q = i % 2 ? r * .5 : r * 1.150, a = i * .628 - 1.570; c.lineTo(x + Math.cos(a) * q, y + Math.sin(a) * q); } c.fill(); } c.fillStyle = '#8c94ee'; c.beginPath(); c.roundRect(-20, -92, 40, 9, 4.500); c.fill(); c.fillStyle = '#ffd569'; c.beginPath(); c.arc(30, -84, 6, 0, 7); c.fill(); }
  c.fillStyle = h.shade; c.globalAlpha = .55; c.beginPath(); c.ellipse(0, -65, 11, 8, 0, 0, 7); c.fill(); c.globalAlpha = 1; c.fillStyle = INK; c.beginPath(); c.ellipse(0, -69, 3.500, 2.200, 0, 0, 7); c.fill();
  h.big ? A.eyes(10, -76, 8, '#fff', false, 0, true) : A.eyes(12, -75, h.line ? 5 : 4.500); A.cheeks(15, -67, '#ff5c82'); A.mouth(-64, 5);
  if (h.big && A.mood !== 'sad') { c.fillStyle = '#fff'; c.beginPath(); c.moveTo(-5, -63); c.lineTo(0, -63); c.lineTo(-2.500, -57); c.fill(); }
  c.restore();
}
window.paintGuide = (c, k, x, y, size, mood, t, look = [0, 0], still = false) => {
  const happy = mood === 'happy', talk = mood === 'talk', hop = happy && !still ? Math.abs(Math.sin(t / 150)) : 0, breath = Math.sin(t / 420) * .02, sq = happy ? (hop < .25 ? .1 : -.05) : mood === 'sad' ? .1 : 0, blink = t % 3300 < 130, z = size / 134;
  c.save(); c.translate(x, y); c.scale(z, z); if (!still) { c.fillStyle = '#00000022'; c.beginPath(); c.ellipse(0, 0, 32 - hop * 8, 5, 0, 0, 7); c.fill(); } c.translate(mood === 'worry' ? Math.sin(t / 35) * 1.500 : 0, -hop * 13); c.rotate(happy ? Math.sin(t / 150) * .09 : Math.sin(t / 900) * .025); c.scale(1 + sq - breath, 1 - sq + breath);
  const flap = happy ? .5 + .5 * Math.sin(t / 70) : talk ? .2 + .2 * Math.sin(t / 160) : 0, open = happy ? 1 : talk ? .5 + .5 * Math.sin(t / 75) : 0;
  const A = { mood, flap, open,
    eyes(X, Y, r, white, one, off = 0, dark = false) { for (const s of one ? [1] : [-1, 1]) { const ex = one ? 0 : off + s * X; if (happy || blink || HERD[k].sleepy && mood === 'idle') { c.strokeStyle = white && !one && !dark ? '#fff' : INK; c.lineWidth = one ? 6 : 4; c.lineCap = 'round'; c.beginPath(); happy ? c.arc(ex, Y + r * .4, r, Math.PI, 0) : c.arc(ex, Y - r * .4, r, .3, 2.840); c.stroke(); continue; } if (white) { c.fillStyle = '#fff'; c.beginPath(); c.arc(ex, Y, r, 0, 7); c.fill(); } c.fillStyle = INK; const q = white ? r * .55 : r; c.beginPath(); c.arc(ex + look[0] * r * .4, Y + look[1] * r * .4, q, 0, 7); c.fill(); c.fillStyle = '#fff'; c.beginPath(); c.arc(ex + look[0] * r * .4 + q * .3, Y + look[1] * r * .4 - q * .35, q * .32, 0, 7); c.fill(); if (mood === 'worry' || mood === 'sad') { c.strokeStyle = white && !one && !dark ? '#fff' : INK; c.lineWidth = 3.500; c.beginPath(); c.moveTo(ex - s * r, Y - r - 7); c.lineTo(ex + s * r, Y - r - 2); c.stroke(); } } },
    cheeks(X, Y, col) { c.fillStyle = col + '99'; for (const s of [-1, 1]) { c.beginPath(); c.arc(s * X, Y, 5, 0, 7); c.fill(); } },
    mouth(Y, w, col = INK) { c.strokeStyle = c.fillStyle = col; c.lineWidth = 3.500; c.lineCap = 'round'; c.beginPath(); if (mood === 'sad' || mood === 'worry') { c.arc(0, Y + w * .8, w * .8, Math.PI + .3, -.3); c.stroke(); } else if (open > .1) { c.ellipse(0, Y, w, Math.max(1, w * open), 0, 0, Math.PI); c.closePath(); c.fill(); } else { c.arc(0, Y - w * .5, w, .4, 2.740); c.stroke(); } },
  };
  alpaca(c, k, A); c.restore();
};
// Bits that fly off a popped block, one kind per look
window.paintBit = (c, kind, r, col, a) => {
  c.fillStyle = col; c.beginPath();
  if (kind === 'drop') { c.arc(0, 0, r, 0, 7); c.fill(); c.fillStyle = '#fffa'; c.beginPath(); c.arc(-r * .3, -r * .35, r * .28, 0, 7); c.fill(); }
  else if (kind === 'feather') { c.rotate(a); c.fillStyle = '#fff'; c.strokeStyle = col; c.lineWidth = Math.max(1.500, r * .24); c.moveTo(-r * 1.500, 0); c.quadraticCurveTo(-r * .6, -r * 1.250, r * 1.500, -r * .35); c.quadraticCurveTo(r * .9, r * 1.050, -r * 1.500, 0); c.fill(); c.stroke(); c.beginPath(); c.moveTo(-r * 1.900, 0); c.lineTo(r, 0); c.stroke(); }
  else if (kind === 'eye') { c.fillStyle = '#fff'; c.arc(0, 0, r, 0, 7); c.fill(); c.fillStyle = INK; c.beginPath(); c.arc(Math.cos(a * 3) * r * .4, Math.sin(a * 3) * r * .4, r * .5, 0, 7); c.fill(); }
  else if (kind === 'seed') { c.rotate(a); c.strokeStyle = INK; c.lineWidth = Math.max(1.500, r * .3); c.moveTo(0, -r * 1.500); c.quadraticCurveTo(r * 1.300, r * .3, 0, r); c.quadraticCurveTo(-r * 1.300, r * .3, 0, -r * 1.500); c.fill(); c.stroke(); }
  else if (kind === 'star') { c.rotate(a); for (let i = 0; i < 10; i++) { const q = i % 2 ? r * .6 : r * 1.300; c.lineTo(Math.cos(i * .628) * q, Math.sin(i * .628) * q); } c.closePath(); c.fill(); }
  else { c.rotate(a); c.roundRect(-r, -r, r * 2, r * 2, r * .6); c.fill(); }
};
// Background shapes shared by the home screen and the board
window.paintCloud = (c, x, y, w, f = '#ffffff') => { c.fillStyle = f; c.beginPath(); for (const [a, b, r] of [[-.34, 0, .16], [-.12, -.09, .22], [.14, -.05, .19], [.35, .01, .14]]) { c.moveTo(x + a * w + r * w, y + b * w); c.arc(x + a * w, y + b * w, r * w, 0, 7); } c.roundRect(x - w * .5, y - w * .02, w, w * .17, w * .085); c.fill(); };
window.paintBunting = (c, x, y, w, sag, n, t) => { const at = k => [x + w * k, y + sag * 4 * k * (1 - k)]; c.strokeStyle = '#2b4066'; c.lineWidth = 2.500; c.beginPath(); for (let i = 0; i <= 30; i++) c.lineTo(...at(i / 30)); c.stroke(); for (let i = 0; i < n; i++) { const k = (i + .5) / n, [a, b] = at(k), z = w / n * .36; c.save(); c.translate(a, b); c.rotate(Math.sin(t / 700 + i) * .1 + (.5 - k) * -.25); c.fillStyle = LOOKS.pillow.c[1 + i % 5]; c.beginPath(); c.moveTo(-z, 0); c.lineTo(z, 0); c.quadraticCurveTo(z * .7, z * 1.100, 0, z * 1.700); c.quadraticCurveTo(-z * .7, z * 1.100, -z, 0); c.fill(); c.strokeStyle = '#fffc'; c.lineWidth = 1.500; c.setLineDash([3, 3]); c.beginPath(); c.moveTo(-z * .6, z * .25); c.lineTo(z * .6, z * .25); c.stroke(); c.restore(); } };
}
