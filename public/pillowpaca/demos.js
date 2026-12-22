// Short looping lessons: a hand plays a tiny board, so nobody has to read. One per level kind and boost.
// A demo is a start board plus steps. Each frame replays the steps up to the current time, so nothing is stored.
{
const I = [[0, 0], [1, 0], [2, 0], [3, 0]], BAR = [[0, 0], [1, 0], [2, 0]], V = [[0, 0], [0, 1], [0, 2]], O = [[0, 0], [1, 0], [0, 1], [1, 1]], T = [[1, 0], [0, 1], [1, 1], [2, 1]], TWO = [[0, 0], [1, 0]], ONE = [[0, 0]], L = [[0, 0], [0, 1], [1, 1]];
const pc = (cells, c, at = 2.5) => ({ cells, c: Array.isArray(c) ? c : cells.map(() => c), at });
// board rows: . empty, # gap, 1-5 color, a-e wrapped color
const DEMOS = {
  drag: { b: ['......', '......', '......', '3....1'], p: pc(I, 4), s: [['drag', 1, 0], ['pop', 'row3'], ['wait', 900]] },
  color: { b: ['......', '3.....', '33...1', '133..3'], p: pc([[0, 0], [1, 0], [0, 1], [1, 1]], 3), s: [['drag', 3, 1], ['pop', 'c3'], ['settle'], ['wait', 900]] },
  pic: { b: ['......', '......', '......', '......'], pic: ['2,2', '1,3', '2,3', '3,3'], p: pc(T, 2), s: [['wait', 300], ['drag', 1, 0], ['pop', 'pic'], ['wait', 900]] },
  tum: { b: ['......', '......', '..1...', '.1155.'], p: pc(I, [5, 1, 5, 5], 2.5), s: [['drag', 1, 0], ['settle'], ['wait', 150], ['pop', 'c1'], ['settle'], ['wait', 150], ['pop', 'c5'], ['wait', 900]] },
  gift: { b: ['......', '......', '......', '2.aa.2'], p: pc(ONE, 4, 1), q: [pc(ONE, 4, 2.5), pc(TWO, 3, 1.500), pc(TWO, 3, 4)], s: [['drag', 1, 0], ['next'], ['drag', 4, 0], ['open', 'row3'], ['next'], ['drag', 0, 0], ['next'], ['drag', 4, 0], ['pop', 'row3'], ['wait', 900]] },
  gap: { b: ['......', '......', '......', '1##..5'], p: pc(TWO, 4), s: [['drag', 3, 0], ['pop', 'row3'], ['wait', 900]] },
  side: { d: 3, b: ['.....2', '.....2', '......', '......'], p: pc([[0, 0], [0, 1]], 4), s: [['drag', 1, 2], ['pop', 'col5'], ['wait', 900]] },
  roll: { b: ['......', '......', '....3.', '.1..33'], p: pc(TWO, 4), s: [['drag', 2, 0], ['wait', 250], ['gust', 1], ['wait', 1000]] },
  dye: { pots: [1, 3, 4], b: ['431434', '143341', '313143', '341431'], s: [['pot', 3], ['paint', ['3,2'], 3], ['pop', 'c3'], ['settle'], ['refill'], ['wait', 900]] },
  t: { b: ['......', '22.33.', '22.33.', '22.331'], icon: 't', p: pc(BAR, 4), s: [['icon'], ['turn', V], ['drag', 2, 0], ['wait', 900]] },
  g: { b: ['......', '1.....', '12..3.', '12443.'], icon: 'g', s: [['icon'], ['arrow', 3], ['gust', 3], ['wait', 1100]] },
  h: { b: ['......', '123451', '341523', '215342'], icon: 'h', s: [['icon'], ['hit', 2, 2], ['settle'], ['wait', 1000]] },
  s: { b: ['......', '......', '......', '1.22.3'], icon: 's', trio: [pc(I, 2, 1.500), pc(O, 1, 4.300)], q: [pc(ONE, 4, 1.500), pc(L, 5, 4)], s: [['icon'], ['swap'], ['wait', 1200]] },
  p: { pots: [1, 3, 4], b: ['431434', '143341', '313143', '341431'], icon: 'p', drops: 1, s: [['icon'], ['plus', 2], ['wait', 1300]] },
  w: { pots: [1, 3, 4], b: ['431434', '143141', '314143', '341431'], icon: 'w', s: [['icon'], ['paint', ['2,1', '1,2', '2,2', '3,2', '2,3'], 3], ['pop', '2,1 1,2 2,2 3,2 2,3'], ['settle'], ['refill'], ['wait', 900]] },
  r: { pots: [1, 3, 4], b: ['431434', '143141', '314143', '341431'], icon: 'r', s: [['icon'], ['paint', ['0,2', '1,2', '2,2', '3,2', '4,2', '5,2'], 4], ['pop', 'row2'], ['settle'], ['refill'], ['wait', 900]] },
};
DEMOS.mix = { ...DEMOS.gift };
DEMOS.tiny = { b: ['......', '......', '......', '112.55'], p: pc(ONE, 4), s: [['drag', 3, 0], ['pop', 'row3'], ['wait', 900]] };
const MS = { drag: 2300, pop: 750, settle: 330, open: 600, next: 250, icon: 1000, turn: 900, gust: 700, arrow: 900, hit: 1000, swap: 500, plus: 700, pot: 900, paint: 950, refill: 350 }, DIR = [[0, 1], [-1, 0], [0, -1], [1, 0]];
const ease = p => p < .5 ? 2 * p * p : 1 - (2 - 2 * p) ** 2 / 2, clamp = p => Math.min(1, Math.max(0, p)), lerp = (a, b, p) => a + (b - a) * p;
window.paintHand = (c, x, y, z, down) => { // fingertip at x,y
  c.save(); c.translate(x, y); c.rotate(-.32); c.scale(z * (down ? .92 : 1), z * (down ? .92 : 1)); c.lineJoin = c.lineCap = 'round'; c.strokeStyle = '#2b4066'; c.fillStyle = '#fff'; c.lineWidth = 4;
  c.beginPath(); c.moveTo(-7, 8); c.quadraticCurveTo(-7, -1, 0, -1); c.quadraticCurveTo(7, -1, 7, 8); c.lineTo(7, 28); c.quadraticCurveTo(13, 23, 18, 29); c.quadraticCurveTo(25, 26, 28, 33); c.quadraticCurveTo(36, 32, 36, 41); c.lineTo(35, 54); c.quadraticCurveTo(32, 68, 18, 68); c.lineTo(6, 68); c.quadraticCurveTo(-4, 67, -9, 57); c.lineTo(-20, 41); c.quadraticCurveTo(-22, 33, -14, 34); c.lineTo(-7, 40); c.closePath(); c.fill(); c.stroke();
  c.lineWidth = 3; c.beginPath(); c.moveTo(18, 30); c.lineTo(18, 40); c.moveTo(28, 34); c.lineTo(28, 42); c.stroke(); c.restore();
};
const length = k => DEMOS[k].s.reduce((n, s) => n + (s[0] === 'wait' ? s[1] : MS[s[0]]), 0) + 500;
// c: canvas context sized W by H. block: the game's own tile painter. icons: svg path strings for boosts. cue(name): sounds, first loop only
let lastStep = '';
window.paintDemo = (c, key, time, W, H, block, icons, look, cue) => {
  const D = DEMOS[key], total = length(key), loop = Math.floor(time / total); let t = time % total, happy = false, hand = null, edge = D.d || 0, piece = D.p, trio = D.trio, queue = (D.q || []).slice(), pot = null, drops = D.drops, press = false, iconOn = 0, fx = [];
  const bw = 6, bh = 4, s = Math.min((W - 74) / 6, (H - 14) / 6.500), X = W - bw * s - 14, Y = 14, floorY = Y + bh * s + 18, trayY = floorY + (H - floorY) / 2 - 4, col = look.c;
  let tiles = [], id = 1; const holes = new Set(); D.b.forEach((r, y) => [...r].forEach((h, x) => { if (h === '#') holes.add(x + ',' + y); else if (h !== '.') tiles.push({ x, y, c: h >= 'a' ? h.charCodeAt(0) - 96 : +h, w: h >= 'a', g: 0, id: id++ }); }));
  const has = (x, y, not) => x < 0 || y < 0 || x >= bw || y >= bh || holes.has(x + ',' + y) || tiles.some(q => q.x === x && q.y === y && !(not && not.includes(q)));
  const pick = q => q === 'pic' ? tiles.filter(a => D.pic.includes(a.x + ',' + a.y)) : q.startsWith('row') ? tiles.filter(a => a.y === +q[3]) : q.startsWith('col') ? tiles.filter(a => a.x === +q[3]) : q.startsWith('c') ? (() => { const v = +q[1], same = tiles.filter(a => a.c === v); let best = []; for (const a of same) { const g = [a]; for (const z of g) for (const n of same) if (!g.includes(n) && Math.abs(n.x - z.x) + Math.abs(n.y - z.y) === 1) g.push(n); if (g.length > best.length) best = g; } return best; })() : tiles.filter(a => q.split(' ').includes(a.x + ',' + a.y));
  const settled = d => { const [dx, dy] = DIR[d], out = new Map(tiles.map(q => [q, [q.x, q.y]])), pos = q => out.get(q), busy = (x, y) => x < 0 || y < 0 || x >= bw || y >= bh || holes.has(x + ',' + y) || tiles.some(q => pos(q)[0] === x && pos(q)[1] === y); for (let go = true; go;) { go = false; for (const q of tiles) { const [x, y] = pos(q); if (!busy(x + dx, y + dy)) { out.set(q, [x + dx, y + dy]); go = true; } } } return out; };
  const home = p => [X + (p.at + .5) * s, trayY], iconAt = [X - 34, trayY], cell = (x, y) => [X + (x + .5) * s, Y + (y + .5) * s], potAt = v => [X + (D.pots.indexOf(v) * 1.900 + 1.100) * s, trayY];
  const drawPiece = (p, x, y, z) => { const w = Math.max(...p.cells.map(q => q[0])) + 1, h = Math.max(...p.cells.map(q => q[1])) + 1; p.cells.forEach(([a, b], n) => { let m = 0; [[-1, 0], [0, -1], [1, 0], [0, 1]].forEach(([i, j], k) => { const o = p.cells.findIndex(q => q[0] === a + i && q[1] === b + j); if (o >= 0 && p.c[o] === p.c[n]) m |= 1 << k; }); block(c, p.c[n], x + (a - w / 2) * z, y + (b - h / 2) * z, z, n === Math.min(1, p.cells.length - 1), 1, 1, 0, m); }); };
  let off = new Map(), swell = new Map(), carry = null, gone = 0, wave = null, spin = 0;
  for (const [n, [k, a, b]] of D.s.entries()) {
    const ms = k === 'wait' ? a : MS[k], on = t < ms, p = clamp(t / ms), mark = key + loop + '_' + n; if (on && loop === 0 && lastStep !== mark) { lastStep = mark; cue(k, p); }
    if (k === 'drag') {
      const P = piece, w = Math.max(...P.cells.map(q => q[0])) + 1, h = Math.max(...P.cells.map(q => q[1])) + 1, [dx, dy] = DIR[edge]; let x = a, y = b; while (P.cells.every(([i, j]) => !has(x + i + dx, y + j + dy))) { x += dx; y += dy; }
      if (on) { const from = home(P), to = [X + (a + w / 2) * s, Y + (b + h / 2) * s]; if (p < .2) { hand = [lerp(from[0] + 40, from[0], ease(p / .2)), lerp(from[1] + 50, from[1], ease(p / .2))]; } else if (p < .75) { const e = ease(clamp((p - .27) / .43)); hand = [lerp(from[0], to[0], e), lerp(from[1], to[1], e)]; press = true; carry = [P, ...hand, lerp(s * .8, s, clamp(e * 3))]; piece = null; } else { const e = clamp((p - .75) / .13) ** 2; hand = [to[0] + (p - .75) * 60, to[1] + (p - .75) * 60]; carry = [P, to[0] + (x - a) * s * e, to[1] + (y - b) * s * e, s]; piece = null; } break; }
      P.cells.forEach(([i, j], q) => tiles.push({ x: x + i, y: y + j, c: P.c[q], g: P.c.every(v => v === P.c[0]) ? 100 + n : 0, f: q === Math.min(1, P.cells.length - 1), id: id++ })); piece = null;
    } else if (k === 'pop' || k === 'open' || k === 'hit') {
      const hit = k === 'hit' ? tiles.filter(q => Math.abs(q.x - a) <= 1 && Math.abs(q.y - b) <= 1) : pick(a), q0 = k === 'hit' ? .5 : 0;
      if (on) { if (k === 'hit') { const e = ease(clamp(p / .45)), to = cell(a, b); hand = [lerp(iconAt[0], to[0], e), lerp(iconAt[1], to[1], e)]; press = p > .45 && p < .7; } const e = clamp((p - q0) / (1 - q0)); if (p >= q0) { happy = true; hit.forEach((q, i) => { const z = q.w && k !== 'hit' ? 1 + Math.sin(e * 3.140) * .25 : e < .35 ? 1 + e : Math.max(0, 1.350 * (1 - (e - .35) / .3)); swell.set(q, z); fx.push([...cell(q.x, q.y), e, col[q.c], i]); }); } break; }
      happy = true; for (const q of hit) if (q.w && k !== 'hit') q.w = false; else tiles.splice(tiles.indexOf(q), 1);
    } else if (k === 'settle' || k === 'gust') { if (k === 'gust') { edge = a; if (on) wave = [a, p]; } const to = settled(edge); if (on) { const e = clamp(k === 'gust' ? (p - .25) / .6 : p) ** 2; for (const [q, [x, y]] of to) off.set(q, [(x - q.x) * e, (y - q.y) * e]); break; } for (const [q, [x, y]] of to) { q.x = x; q.y = y; if (D.pots || k === 'gust' || key === 'tum') q.g = 0; }
    } else if (k === 'refill') { const add = []; for (let x = 0; x < bw; x++) { let n2 = 0; while (n2 < bh && !has(x, n2)) n2++; for (let y = 0; y < n2; y++) add.push([{ x, y, c: [1, 4, 3][(x + y * 2) % 3], g: 0, id: id++ }, n2]); } add.forEach(([q, h]) => { tiles.push(q); if (on) off.set(q, [0, -h * (1 - p * p)]); }); if (on) break;
    } else if (k === 'icon') { const e = ease(clamp(p / .5)); if (on) { hand = [lerp(iconAt[0] + 50, iconAt[0] + 4, e), lerp(iconAt[1] - 60, iconAt[1] + 4, e)]; press = p > .5 && p < .8; iconOn = p > .5; break; } iconOn = 1;
    } else if (k === 'turn') { if (on) { const to = home(piece), e = ease(clamp(p / .45)); hand = [lerp(iconAt[0], to[0], e), lerp(iconAt[1], to[1], e)]; press = p > .45 && p < .7; spin = clamp((p - .5) / .3) * Math.PI / 2; if (p > .8) { piece = { ...piece, cells: a }; spin = 0; } break; } piece = { ...piece, cells: a };
    } else if (k === 'arrow') { if (on) { const to = [X + bw * s - s * .7, Y + bh * s / 2], e = ease(clamp(p / .6)); hand = [lerp(iconAt[0], to[0], e), lerp(iconAt[1], to[1], e)]; press = p > .6; fx.push(['arrow', ...to, p]); break; }
    } else if (k === 'pot') { if (on) { const to = potAt(a), e = ease(clamp(p / .55)); hand = [lerp(to[0] + 40, to[0], e), lerp(to[1] + 40, to[1], e)]; press = p > .55 && p < .85; if (p > .55) pot = a; break; } pot = a;
    } else if (k === 'paint') { const to = cell(...(a.length === 6 ? [2, 2] : a.length > 1 ? [2, 2] : a[0].split(',').map(Number))), from = D.icon ? iconAt : potAt(b), done = p > .6; pot = b; if (!on || done) for (const q of tiles) if (a.includes(q.x + ',' + q.y)) { q.c = b; if (on) swell.set(q, 1 + Math.sin(clamp((p - .6) / .4) * 3.140) * .25); } if (on) { const e = ease(clamp(p / .55)); hand = [lerp(from[0], to[0], e), lerp(from[1], to[1], e)]; press = p > .55 && p < .8; break; }
    } else if (k === 'swap') { if (on) { gone = p; break; } trio = queue; } else if (k === 'plus') { drops += a; happy = true; if (on) { swell.set('drops', 1 + Math.sin(p * 3.140) * .4); break; } } else if (k === 'next') { piece = queue.shift(); if (on) { swell.set('piece', p); break; } }
    else if (on) { happy = D.s[n - 1] && D.s[n - 1][0] !== 'wait'; break; }
    t -= ms;
  }
  // board
  const rr = (x, y, w, h, r) => { c.beginPath(); c.roundRect(x, y, w, h, r); }; c.fillStyle = look.tray; rr(X - 7, Y - 7, bw * s + 14, bh * s + 14, s * .45); c.fill();
  for (let y = 0; y < bh; y++) for (let x = 0; x < bw; x++) { c.fillStyle = holes.has(x + ',' + y) ? look.bg : look.cell; holes.has(x + ',' + y) ? c.fillRect(X + x * s, Y + y * s, s, s + 7) : (rr(X + x * s + 1, Y + y * s + 1, s - 2, s - 2, s * .36), c.fill()); }
  { const [dx, dy] = DIR[edge], x = X + bw * s / 2 + dx * (bw * s / 2 + 5), y = Y + bh * s / 2 + dy * (bh * s / 2 + 5); c.fillStyle = look.acc; dx ? rr(x - 2.500, Y + 6, 5, bh * s - 12, 3) : rr(X + 6, y - 2.500, bw * s - 12, 5, 3); c.fill(); }
  if (D.pic) { c.strokeStyle = look.acc; c.lineWidth = 3; for (const q of D.pic) { const [x, y] = q.split(',').map(Number); rr(X + x * s + 2, Y + y * s + 2, s - 4, s - 4, s * .3); c.stroke(); } }
  c.save(); c.beginPath(); c.rect(X - 7, Y - 7, bw * s + 14, bh * s + 14); if (off.size) c.clip();
  for (const q of tiles) { const [ox, oy] = off.get(q) || [0, 0], z = swell.get(q) ?? 1; if (z <= 0) continue; let m = 0; if (q.g && !swell.size) [[-1, 0], [0, -1], [1, 0], [0, 1]].forEach(([i, j], k) => { if (tiles.some(o => o.g === q.g && o.x === q.x + i && o.y === q.y + j)) m |= 1 << k; }); block(c, q.w ? q.c + 10 : q.c, X + (q.x + ox) * s, Y + (q.y + oy) * s, s, q.f || q.id % 4 === 1, z, z, 0, m); } c.restore();
  if (D.pots) for (const v of D.pots) { const [x, y] = potAt(v), z = s * (v === pot ? 1.200 : .95); if (v === pot) { c.strokeStyle = look.acc; c.lineWidth = 3.500; rr(x - z / 2 - 4, y - z / 2 - 4, z + 8, z + 8, z * .45); c.stroke(); } block(c, v, x - z / 2, y - z / 2, z, v === pot); }
  if (piece) { c.save(); const [x, y] = home(piece), z = s * .8 * (swell.get('piece') ?? 1); c.translate(x, y); c.rotate(spin); if (z > 1) drawPiece(piece, 0, 0, z); c.restore(); }
  if (trio) for (const p of gone > .5 ? queue : trio) drawPiece(p, ...home(p), s * .8 * (gone ? Math.abs(1 - gone * 2) : 1) + .01);
  if (carry) drawPiece(...carry);
  if (D.icon) { const [x, y] = iconAt; c.fillStyle = iconOn ? look.acc : look.tray; rr(x - 22, y - 22, 44, 44, 14); c.fill(); c.save(); c.translate(x - 13, y - 13); c.scale(1.080, 1.080); c.strokeStyle = iconOn ? '#fff' : look.ink; c.lineWidth = 2.500; c.lineCap = c.lineJoin = 'round'; c.stroke(new Path2D(icons[D.icon])); c.restore(); }
  if (drops != null) { const z = swell.get('drops') || 1; c.save(); c.translate(26, Y + s * .8); c.scale(z, z); c.fillStyle = look.tray; rr(-23, -17, 46, 34, 13); c.fill(); c.fillStyle = look.ink; c.font = '900 19px Rubik,sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(drops, 9, 1); c.beginPath(); c.moveTo(-9, -9); c.quadraticCurveTo(-1, 1, -4, 5); c.quadraticCurveTo(-9, 11, -14, 5); c.quadraticCurveTo(-17, 1, -9, -9); c.fill(); c.restore(); }
  if (wave) { const [d, p] = wave, [dx, dy] = DIR[d]; c.strokeStyle = '#fff'; c.lineCap = 'round'; c.lineWidth = 3; c.globalAlpha = Math.sin(p * 3.140); for (let i = 0; i < 9; i++) { const x = X + ((i * 37) % 100) / 100 * bw * s, y = Y + ((i * 61) % 100) / 100 * bh * s, o = (p - .5) * s * 3; c.beginPath(); c.moveTo(x + dx * o, y + dy * o); c.lineTo(x + dx * (o + s), y + dy * (o + s)); c.stroke(); } c.globalAlpha = 1; }
  for (const f of fx) { if (f[0] === 'arrow') { const [, x, y, p] = f; c.fillStyle = p > .6 ? look.acc : look.tray; c.beginPath(); c.arc(x, y, s * .62, 0, 7); c.fill(); c.strokeStyle = p > .6 ? '#fff' : look.ink; c.lineWidth = 3.500; c.lineCap = c.lineJoin = 'round'; c.beginPath(); c.moveTo(x - s * .28, y); c.lineTo(x + s * .28, y); c.moveTo(x + s * .05, y - s * .22); c.lineTo(x + s * .28, y); c.lineTo(x + s * .05, y + s * .22); c.stroke(); continue; } const [x, y, e, v, i] = f; if (e > .3) for (let k = 0; k < 5; k++) { const a = i * 1.700 + k * 1.257, r = s * 1.300 * (e - .3); c.save(); c.translate(x + Math.cos(a) * r, y + Math.sin(a) * r + (e - .3) ** 2 * s * 1.500); c.globalAlpha = clamp((1 - e) * 2.500); paintBit(c, k ? 'feather' : 'star', s * .13, v, a + e * 4); c.restore(); } }
  paintGuide(c, 'pillow', 28, Y + bh * s + 7, Math.min(84, s * 2.500), happy ? 'happy' : 'talk', time, [.8, .3]);
  if (hand) { if (press) { c.strokeStyle = look.acc; c.lineWidth = 3; c.globalAlpha = .7; c.beginPath(); c.arc(hand[0], hand[1], 11 + (time / 30) % 8, 0, 7); c.stroke(); c.globalAlpha = 1; } paintHand(c, hand[0], hand[1], s / 40, press); }
};
window.DEMOS = DEMOS; paintDemo.span = length; // how long one loop takes
}
