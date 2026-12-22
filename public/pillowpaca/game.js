{
const { N, VOID, WRAP, SHAPES, PICS, DIRS } = Engine, $ = id => document.getElementById(id), LV = window.LEVELS;
// Kinds of level on the path. Snooze explains each one the first time it comes up.
const svg = d => `<svg viewBox="0 0 24 24">${d}</svg>`, KIND = {
  std: { name: '' },
  color: { name: 'Color pop', c: 1, icon: svg('<circle cx="8" cy="9" r="4"/><circle cx="16" cy="9" r="4"/><circle cx="12" cy="16" r="4"/>'), text: 'From now on, 10 touching blocks of one color pop all by themselves.' },
  pic: { name: 'Picture', c: 2, icon: svg('<path d="M12 20s-8-5-8-10a4 4 0 018-2 4 4 0 018 2c0 5-8 10-8 10z"/>'), text: 'Fill every outlined square and the picture pops.' },
  tum: { name: 'Color tumble', c: 5, icon: svg('<rect x="3" y="3" width="7" height="7" rx="2"/><rect x="14" y="7" width="7" height="7" rx="2"/><rect x="5" y="14" width="7" height="7" rx="2"/>'), text: 'Pieces fall apart here! Get 4 tiles of one color touching and they pop. Full rows stay put.' },
  gift: { name: 'Presents', c: 1, icon: svg('<path d="M4 10h16v10H4zM12 10v10M12 10C8 10 6 4 9 4s3 6 3 6 0-6 3-6 1 6-3 6"/>'), text: 'A present needs two clears. The first one unwraps it.' },
  dye: { name: 'Paint pots', c: 4, icon: svg('<path d="M12 3c4 5 6 8 6 11a6 6 0 01-12 0c0-3 2-6 6-11z"/>'), text: 'No pieces here! Pick a color, then tap a tile to paint it. Get 5 of one color touching before the paint runs out.' },
  tiny: { name: 'Small pillows', c: 3, icon: svg('<rect x="4" y="13" width="7" height="7" rx="2"/><rect x="13" y="13" width="7" height="7" rx="2"/>'), text: 'Only little pillows today. Tuck them into the gaps.' },
  gap: { name: 'Bumpy bed', c: 4, icon: svg('<path d="M3 9h6v6h6V9h6v11H3z"/>'), text: 'This bed has gaps. A line only needs the squares that are there.' },
  side: { name: 'Sideways', c: 2, icon: svg('<path d="M4 12h13M12 7l5 5-5 5M21 4v16"/>'), text: 'Pillows do not fall down here. They fall toward the bright edge.' },
  roll: { name: 'Rolling bed', c: 5, icon: svg('<path d="M19 12a7 7 0 11-2.500-5.400M17 2.500v4.500h-4.500"/>'), text: 'Every few pieces the bed rolls over, and everything slides to a new side. Watch the counter!' },
  mix: { name: 'Big mix', c: 3, icon: svg('<path d="M12 3l2.600 5.700 6.200.7-4.600 4.200 1.300 6.100L12 16.600 6.500 19.700l1.300-6.100L3.200 9.400l6.200-.7z"/>'), text: 'A bit of everything at once. Take your time!' },
};
const BOOST = { t: 'Turn', g: 'Gravity', h: 'Hammer', s: 'New trio', p: 'More paint', w: 'Splash', r: 'Roller' }, bag = () => lv.q ? ['p', 'w', 'r'] : ['t', 'g', 'h', 's'], calm = matchMedia('(prefers-reduced-motion:reduce)').matches;
const KEY = 'popomino-2', fresh = () => ({ v: 2, stars: {}, boosts: { t: 2, g: 1, h: 0, s: 0, p: 1, w: 1, r: 1 }, snd: true, mus: true, tips: {}, cur: null, last: 0 });
let save = fresh();
// Saves under the old name are dropped once, for a clean start. From here on, change KEY only to wipe everyone's progress.
// Admin mode opens every level and has a save of its own, so testing never changes the real progress. It ends when the page is closed.
// Hold the title for two seconds, or add #unlock to the address.
let admin = false; const slot = () => admin ? KEY + '-admin' : KEY;
function load() { save = fresh(); if (admin) for (const k in save.boosts) save.boosts[k] = 9; try { const old = JSON.parse(localStorage.getItem(slot()) || '{}'); save = { ...save, ...old, boosts: { ...save.boosts, ...old.boosts } }; } catch {} }
const keep = () => { try { localStorage.setItem(slot(), JSON.stringify(save)); } catch {} };
try { localStorage.removeItem('popomino'); admin = location.hash === '#unlock' || !!sessionStorage.getItem('admin'); } catch {} load();
function setAdmin(q) { if (q !== admin) { const { snd, mus } = save; admin = q; load(); save.snd = snd; save.mus = mus; keep(); } try { q ? sessionStorage.setItem('admin', 1) : sessionStorage.removeItem('admin'); } catch {} if (!q && location.hash) history.replaceState(null, '', location.pathname + location.search); paint(); home(); }
const LK = 'pillow', pal = () => LOOKS[LK], now = () => performance.now(), wait = ms => new Promise(r => setTimeout(r, calm ? ms * .5 : ms));

const play = Sound.play;

// ---------- drawing blocks ----------
const cv = $('cv'), g = cv.getContext('2d'); let dpr = 1, sprites = {};
const rr = (c, x, y, w, h, r) => { c.beginPath(); c.roundRect(x, y, w, h, r); };
function sprite(v, s, m = 0, plain = false) {
  const key = LK + v + '_' + s + '_' + m + plain; if (sprites[key]) return sprites[key];
  const o = document.createElement('canvas'), n = o.width = o.height = Math.ceil(s * dpr), c = o.getContext('2d'); c.scale(n / 100, n / 100); paintBlock(c, LK, v, m, plain); return sprites[key] = o;
}
let gaze = null, happy = 0;
function block(c, v, x, y, s, f, sx = 1, sy = 1, rot = 0, m = 0) {
  const has = f && v < VOID, S = Math.max(8, Math.round(B.s)); c.save(); c.translate(x + s / 2, y + s / 2 + s / 2 * (1 - sy)); if (rot) c.rotate(rot); c.scale(sx, sy); c.drawImage(sprite(v, S, m, !!has), -s / 2, -s / 2, s, s);
  if (has) { const t = now(); let gx = 0, gy = 0; if (gaze) { const a = Math.atan2(gaze[1] - y, gaze[0] - x); gx = Math.cos(a) * 5; gy = Math.sin(a) * 5; } c.scale(s / 100, s / 100); paintFace(c, LK, v, t < happy, (t + v * 700) % 3600 < 130, gx, gy); }
  c.restore();
}
const MASK = {}; function joins(cells, n, k) { k += n; return MASK[k] ??= [[-1, 0], [0, -1], [1, 0], [0, 1]].reduce((m, [a, b], i) => m | (cells.some(q => q[0] === cells[n][0] + a && q[1] === cells[n][1] + b) ? 1 << i : 0), 0); }
// pc is a tray piece. In Color tumble its tiles have their own colors, and only equal ones are sewn together
function body(c, pc, r, X, Y, s) { const cells = SHAPES[pc.s][r], q = pc.q, face = Math.min(1, cells.length - 1); cells.forEach(([x, y], n) => block(c, q ? q[n] : pc.c, X + x * s, Y + y * s, s, n === face, 1, 1, 0, q ? joins(cells.map((p, i) => q[i] === q[n] ? p : [9, 9]), n, `${pc.s}${r}${q.map(v => +(v === q[n])).join('')}_`) : joins(cells, n, `${pc.s}${r}`))); }
function boardMask(i) { const p = face[i] >> 1, a = anim[i], tile = lv.m; if (!tile && !p || vis[i] > VOID) return 0; let m = 0; [i % N ? i - 1 : -1, i - N, i % N < 7 ? i + 1 : -1, i + N].forEach((j, k) => { if (j < 0 || j > 63 || (tile ? vis[j] !== vis[i] : face[j] >> 1 !== p) || !vis[j]) return; const b = anim[j]; if (!a && !b || a && b && a.t === b.t && a.dx === b.dx && a.dy === b.dy) m |= 1 << k; }); return m; }

// ---------- guide ----------
let mood = 'idle', moodT = 0, said = '';
let spoke = 0;
function say(text, m = 'talk', ms = 2600) { if (text && text !== said && now() - spoke > 5000 && (m === 'talk' || m === 'worry')) { spoke = now(); play(m); } mood = m; moodT = now() + ms; if (text && text !== said) { said = text; const e = $('hint'); e.textContent = text; e.classList.remove('in'); void e.offsetWidth; e.classList.add('in'); } dirty = 1; }
const pick = a => a[Math.floor(Math.random() * a.length)];
const CHEER = ['Flump!', 'Fluffy work!', 'Hmmm, dreamy!', 'Pillow fight!', 'So cozy!', 'Boing!'];
function goalText() { const o = []; if (st.l) o.push(`clear ${st.l} line${st.l > 1 ? 's' : ''}`); if (Object.values(st.c).some(v => v)) o.push('pop the colors shown'); if (lv.g.p && st.p < lv.g.p.length) o.push('fill the outlined picture'); if (st.w) o.push('open every present'); if (st.x) o.push(`make ${st.x} chain${st.x > 1 ? 's' : ''}`); if (o.length > 2) return 'Finish every card up there!'; const t = o.join(' and '); return t ? t[0].toUpperCase() + t.slice(1) + '.' : ''; }
const TIP = { t: 'Need to turn a piece? Tap Turn, then the piece.', g: 'You have a Gravity boost. Tap it to choose which side everything falls to.', h: 'You have a Hammer. It breaks a 3 by 3 patch.', s: 'You have a New trio. It swaps all three pieces.', p: 'More paint gives you 2 extra paints.', w: 'Splash paints a plus shape in the color you picked.', r: 'Roller paints a whole row in the color you picked.' };
// First meetings are shown, not told: a card with a looping demo. Tapping Snooze plays the level's demo again.
const TITLE = { drag: "Hi, I'm Snooze!", t: 'Turn', g: 'Gravity', h: 'Hammer', s: 'New trio', p: 'More paint', w: 'Splash', r: 'Roller' };
function show(k, after) { const kind = KIND[k]; busy = true; mode = null; const me = run; cardMood = 'talk'; $('stars').innerHTML = ''; play('talk'); card(kind ? kind.name : TITLE[k], k === 'drag' ? 'Drag a piece and let go. Fill a whole row and it pops!' : kind ? kind.text : TIP[k], '', '▶ Play', () => { if (me !== run) return; save.tips['d' + k] = 1; keep(); $('veil').hidden = true; busy = false; hud(); after(); }, '', null, k); }
function greet() {
  const y = lv.y === 'std' ? 'drag' : lv.y, seen = k => save.tips['d' + k]; if (!st.used && !seen(y) && (y !== 'drag' || id === 0)) return show(y, () => say(goalText()));
  const b = !st.used && id > 0 && bag().find(k => save.boosts[k] && !seen(k)); if (b) return show(b, () => say(goalText())); say(goalText());
}
$('guide').onclick = () => { if (!busy && !held) show(lv.y === 'std' ? 'drag' : lv.y, () => say(goalText())); };
const mc = $('mc'), mg = mc.getContext('2d');
function guide(t) { const w = mc.clientWidth, h = mc.clientHeight; if (mc.width !== Math.round(w * dpr) || mc.height !== Math.round(h * dpr)) { mc.width = Math.round(w * dpr); mc.height = Math.round(h * dpr); } mg.setTransform(dpr, 0, 0, dpr, 0, 0); mg.clearRect(0, 0, w, h); if (t > moodT) mood = st.won ? 'happy' : lv.q ? (st.q < 3 ? 'worry' : 'idle') : vis.filter(v => v).length > 46 ? 'worry' : 'idle'; let l = [Math.sin(t / 1900) * .5, .4]; if (gaze) { const r = mc.getBoundingClientRect(), a = Math.atan2(gaze[1] - r.y, gaze[0] - r.x); l = [Math.cos(a), Math.sin(a)]; } paintGuide(mg, LK, w / 2, h - 4, h * .9, mood, t, l); if (mood === 'idle' && !calm) for (let i = 0; i < 2; i++) { const p = (t / 2400 + i * .5) % 1; mg.globalAlpha = Math.sin(p * Math.PI); mg.fillStyle = pal().ink; mg.font = `800 ${9 + p * 8}px '${pal().font}',sans-serif`; mg.fillText('z', w * .72 + p * 10, h * .4 - p * h * .28); mg.globalAlpha = 1; } }

// ---------- level state ----------
let id = 0, lv, st, vis, face, anim = [], busy = false, run = 0, held = null, mode = null, aim = null, trayR = [0, 0, 0], trayT = [0, 0, 0], fx = [], parts = [], shake = 0, B = { x: 0, y: 0, s: 40 }, T = [], picN = 0, picT = 0, glow = 0, dirty = 1, open = false;
function layout() {
  if ($('play').hidden) return;
  dpr = Math.min(devicePixelRatio || 1, 2.500); cv.width = innerWidth * dpr; cv.height = innerHeight * dpr; sprites = {};
  const r = $('board').getBoundingClientRect(), s = Math.floor((Math.min(r.width, r.height) - 20) / N); B = { s, x: r.x + (r.width - s * N) / 2, y: r.y + (r.height - s * N) / 2 };
  const t = $('tray').getBoundingClientRect(), w = t.width / 3; T = [0, 1, 2].map(i => ({ x: t.x + i * w, y: t.y, w, h: t.height, s: Math.floor(Math.min(w / 4.200, t.height / 4.200, s * .8)) })); dirty = 1;
}
const at = i => [B.x + (i % N) * B.s, B.y + (i >> 3) * B.s], mid = i => at(i).map(v => v + B.s / 2);
const size = c => [Math.max(...c.map(p => p[0])) + 1, Math.max(...c.map(p => p[1])) + 1];
let dir = 0; // which way things fall on screen

function goalSvg(k) {
  const c = pal().c, q = (x, y, w, f, r = 3) => `<rect x="${x}" y="${y}" width="${w}" height="${w}" rx="${r}" fill="${f}"/>`;
  if (k === 'l') return '<svg viewBox="0 0 40 40">' + [0, 1, 2, 3].map(i => q(1 + i * 9.700, 15.500, 9, c[1 + i])).join('') + '</svg>';
  if (k === 'x') return `<svg viewBox="0 0 40 40">${q(2, 3, 15, c[2], 6)}${q(13, 13, 15, c[1], 6)}${q(23, 23, 15, c[4], 6)}</svg>`;
  if (k === 'w') return `<img alt="" src="${sprite(14, 38).toDataURL()}">`;
  if (k === 'p') { const p = (lv.g.p[Math.min(st.p, lv.g.p.length - 1)])[0], rows = PICS[p].split('/'), m = Math.max(rows.length, rows[0].length), z = 38 / m; return '<svg viewBox="0 0 40 40">' + rows.map((r, y) => [...r].map((h, x) => h === 'X' ? q(1 + x * z + (m - r.length) * z / 2, 1 + y * z + (m - rows.length) * z / 2, z - 1, pal().acc, 2) : '').join('')).join('') + '</svg>'; }
  return `<img alt="" src="${sprite(+k, 38).toDataURL()}">`;
}
function goals(left = st) {
  const v = { ...(lv.g.l ? { l: left.l } : {}), ...left.c, ...(lv.g.p ? { p: lv.g.p.length - left.p } : {}), ...(lv.g.w ? { w: left.w } : {}), ...(lv.g.x ? { x: left.x } : {}) }, word = { l: 'lines', x: 'chains', p: 'pictures', w: 'wrapped blocks' }, box = $('goals');
  const old = {}; for (const e of box.children) old[e.dataset.k] = e.dataset.v;
  const roll = lv.v ? `<div class="goal count" aria-label="pieces until the bed rolls">${KIND.roll.icon}<span>${lv.v - st.used % lv.v}</span></div>` : '';
  const brush = lv.q ? `<div class="goal count${st.q < 3 ? ' low' : ''}" aria-label="paints left">${KIND.dye.icon}<span>${st.q}</span></div>` : '';
  box.innerHTML = roll + brush + Object.keys(v).map(k => `<div class="goal${v[k] ? '' : ' done'}${old[k] && +old[k] !== v[k] ? ' bump' : ''}" data-k="${k}" data-v="${v[k]}" aria-label="${v[k]} ${word[k] || 'blocks of color ' + k} left">${goalSvg(k)}<span>${v[k] || '✓'}</span></div>`).join('');
}
let owed = { t: 0, g: 0, h: 0, s: 0, p: 0, w: 0, r: 0 }; // bonuses already saved, still to be shown
function hud() {
  for (const k in BOOST) { const b = $('b-' + k); b.hidden = !bag().includes(k); b.querySelector('b').textContent = save.boosts[k] - owed[k]; b.classList.toggle('none', !save.boosts[k]); b.classList.toggle('on', mode === k); }
  if (mode === 't') say('Tap the piece you want to turn.'); else if (mode === 'w') say('Tap where the plus should go.'); else if (mode === 'r') say('Tap the row you want to paint.'); else if (mode === 'g') say('Tap the side everything should fall to.'); else if (mode === 'h') say('Tap the board to break a 3 by 3 patch.');
}
// Boosts won inside a try count against `spent`, so starting over takes them back
function earn(list) { for (const w of list) if (w.bonus) { for (const k of w.bonus) { save.boosts[k]++; owed[k]++; const s = save.cur.spent; s[k] = (s[k] || 0) - 1; } } }
function pay(b) { // the bonus flies to its counter
  const go = (el, draw, i) => { const r = el.getBoundingClientRect(), X = r.x + r.width / 2, Y = r.y + r.height / 2, x = B.x + B.s * 4, y = B.y + B.s * 5; add(800, p => { const e = p < .35 ? 0 : ((p - .35) / .65) ** 2, z = B.s * .75 * (p < .3 ? back(p / .3) : 1 - e * .4); g.save(); g.translate(x + (X - x) * e, y + (Y - y) * e - Math.sin(e * 3.140) * B.s); g.fillStyle = pal().acc; g.beginPath(); g.arc(0, 0, z, 0, 7); g.fill(); g.lineWidth = 4; g.strokeStyle = '#fff'; g.stroke(); g.fillStyle = '#fff'; g.font = `900 ${z * .8}px Rubik,sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(draw, 0, z * .05); g.restore(); }, i * 160); };
  const me = run; b.forEach((k, i) => go($('b-' + k), '+1', i));
  setTimeout(() => { if (me !== run) return; b.forEach(k => owed[k]--); hud(); play('bonus'); }, 950);
}
const bonusText = b => b.map(k => `+1 ${BOOST[k]}`).join(', ');
function sync() { vis = st.b.slice(); face = st.f.slice(); trayR = st.tray.map((p, i) => p.u && trayR[i] != null ? trayR[i] : p.r); dir = st.d; }
function store() { save.cur = { id, seed: lv.s, st, spent: save.cur?.id === id ? save.cur.spent : {} }; save.last = id; keep(); }
function refund() { const s = save.cur?.spent; if (s) for (const k in s) save.boosts[k] += s[k]; save.cur = null; }
function begin(n, fresh) {
  run++; id = n; lv = LV[n]; pot = +Object.keys(lv.g.c || { 1: 0 })[0]; aim = hint = null; busy = false; mode = held = gaze = null; trayR = []; owed = { t: 0, g: 0, h: 0, s: 0, p: 0, w: 0, r: 0 }; fx = []; parts = []; anim = []; glow = 0; happy = 0;
  if (fresh || save.cur?.id !== n || save.cur.seed !== lv.s) { refund(); st = Engine.start(lv); } else st = save.cur.st;
  picN = st.p; picT = now(); sync(); store(); Sound.music(save.mus, $('play').hidden); open = true;
  $('home').hidden = true; $('play').hidden = false; $('veil').hidden = true; $('goals').innerHTML = '';
  $('name').innerHTML = `Level ${n + 1}<small>${KIND[lv.y].name}</small>`; scrollTo(0, 0); layout(); goals(); hud(); said = ''; greet();
  const t = now(); vis.forEach((v, i) => { if (v && v !== VOID) anim[i] = { k: 'grow', t: t + (i % N + (i >> 3)) * 25, d: 260 }; }); trayT = [t, t + 80, t + 160];
  if (Engine.stuck(st, lv)) lose();
}

// ---------- effects ----------
const add = (d, draw, delay = 0) => { fx.push({ t: now() + delay, d: calm ? d * .5 : d, draw }); };
function burst(x, y, col, n, v = 1, kind = pal().bit) { if (calm) return; if (parts.length > 500) n = Math.ceil(n / 3); for (let i = 0; i < n; i++) { const a = Math.random() * 6.300, s = (.1 + Math.random() * .3) * v; parts.push({ x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s - .12 * v, r: B.s * (.09 + Math.random() * .13), a, w: (Math.random() - .5) * .02, col, t: now(), d: 500 + Math.random() * 500, kind }); } }
const out = p => 1 - (1 - p) ** 3, back = p => 1 + 2.700 * (p - 1) ** 3 + 1.700 * (p - 1) ** 2;
function shout(big, small, tier) {
  const s = Math.min(B.s * (1.150 + tier * .16), innerWidth / (big.length * .68)), cx = B.x + B.s * 4, cy = B.y + B.s * 3.700, cols = pal().c;
  add(900 + tier * 120, p => {
    const k = p < .22 ? back(p / .22) : 1, a = p > .75 ? (1 - p) * 4 : 1; g.save(); g.globalAlpha = a; g.translate(cx, cy - out(p) * B.s * .5); g.rotate(-.05); g.scale(k, k); g.textAlign = 'center'; g.lineJoin = 'round'; g.font = `800 ${s}px '${pal().font}',Rubik,sans-serif`;
    const w = [...big].map(c => g.measureText(c).width), tot = w.reduce((x, y) => x + y, 0); let x = -tot / 2; g.textAlign = 'left';
    [...big].forEach((c, i) => { const hop = calm ? 0 : -Math.max(0, Math.sin(p * 16 - i * .55)) * s * .16 * (tier > 1); g.strokeStyle = pal().edge; g.lineWidth = s * .26; g.strokeText(c, x, hop); x += w[i]; }); x = -tot / 2;
    [...big].forEach((c, i) => { const hop = calm ? 0 : -Math.max(0, Math.sin(p * 16 - i * .55)) * s * .16 * (tier > 1); g.fillStyle = tier > 1 ? cols[1 + i % 5] : '#fff'; g.fillText(c, x, hop); x += w[i]; });
    if (small) { g.textAlign = 'center'; g.font = `700 ${B.s * .5}px Rubik,sans-serif`; g.lineWidth = B.s * .2; g.strokeText(small, 0, B.s * .8); g.fillStyle = '#fff'; g.fillText(small, 0, B.s * .8); }
    g.restore();
  });
}
function beam(a, row) { // light runs along a full line
  add(420, p => { const w = B.s * (1 - p) * .9, L = B.s * N * out(Math.min(1, p * 2)); g.save(); g.globalAlpha = 1 - p; g.fillStyle = '#fff'; const c = B.s * (a + .5), m = B.s * 4; if (row) rr(g, B.x + m - L / 2, B.y + c - w / 2, L, w, w / 2); else rr(g, B.x + c - w / 2, B.y + m - L / 2, w, L, w / 2); g.fill(); g.restore(); });
}
const ring = (x, y, R, col, delay = 0, lw = .5) => add(560, p => { g.save(); g.globalAlpha = 1 - p; g.strokeStyle = col; g.lineWidth = B.s * lw * (1 - p) + 1; g.beginPath(); g.arc(x, y, R * out(p), 0, 7); g.stroke(); g.restore(); }, delay);
function rays(x, y) { add(900, p => { g.save(); g.translate(x, y); g.rotate(p * 1.500); g.globalAlpha = Math.sin(p * Math.PI) * .75; for (let i = 0; i < 10; i++) { g.rotate(Math.PI / 5); g.fillStyle = pal().c[1 + i % 5]; g.beginPath(); g.moveTo(0, 0); const R = B.s * 4.500 * out(p); g.lineTo(R, -R * .13); g.lineTo(R, R * .13); g.fill(); } g.restore(); }); }
function orb(i, c, delay) { const el = $('goals').querySelector(`[data-k="${c}"]`); if (!el || calm) return; const r = el.getBoundingClientRect(), [x, y] = mid(i), X = r.x + 27, Y = r.y + r.height / 2, bend = (Math.random() - .5) * B.s * 4; add(480, p => { const e = p * p, s = B.s * .45 * (1 - p * .4), px = x + (X - x) * e + Math.sin(p * 3.140) * bend, py = y + (Y - y) * e; g.drawImage(sprite(c, B.s), px - s / 2, py - s / 2, s, s); }, delay); }
function storm(n) { if (calm) return; for (let i = 0; i < n; i++) parts.push({ x: B.x + Math.random() * B.s * 8, y: B.y - Math.random() * B.s * 3, vx: (Math.random() - .5) * .25, vy: .02 + Math.random() * .1, r: B.s * (.14 + Math.random() * .16), a: Math.random() * 6, w: (Math.random() - .5) * .006, col: pal().c[1 + i % 5], t: now() + i * 8, d: 1500 + Math.random() * 900, kind: 'feather' }); }
function tumble() { // Snooze rolls across the board
  if (calm) return; const left = Math.random() < .5, z = B.s * 2.600; add(1250, p => { const x = left ? -z + (innerWidth + z * 2) * p : innerWidth + z - (innerWidth + z * 2) * p, y = B.y + B.s * 6.500 - Math.abs(Math.sin(p * Math.PI * 3)) * B.s * 2.200; g.save(); g.translate(x, y - z / 2); g.rotate((left ? 1 : -1) * p * Math.PI * 6); paintGuide(g, LK, 0, z / 2, z, 'happy', now(), [0, 0], true); g.restore(); });
}
function confetti(n) { if (calm) return; for (let i = 0; i < n; i++) parts.push({ x: Math.random() * innerWidth, y: -20 - Math.random() * innerHeight * .4, vx: (Math.random() - .5) * .1, vy: .15 + Math.random() * .2, r: 5 + Math.random() * 6, a: Math.random() * 6, w: (Math.random() - .5) * .02, col: pal().c[1 + i % 5], t: now(), d: 3000, kind: i % 3 ? pal().bit : 'star' }); }

// ---------- playing out a move ----------
function slide(moves, extra = 0) {
  const t = now(), a2 = [], v = [], f = [];
  for (const [i, j] of moves) { v.push([j, vis[i], face[i]]); a2[j] = { k: 'move', dx: i % N - j % N, dy: (i >> 3) - (j >> 3), t: t + extra, d: 230 }; }
  for (const [i] of moves) { vis[i] = 0; face[i] = 0; anim[i] = null; }
  for (const [j, c, h] of v) { vis[j] = c; face[j] = h; anim[j] = a2[j]; }
}
const n8 = f => 25 * Math.max(0, ...f.map(x => x[2]));
async function waves(list, from, me) {
  let chain = 0;
  for (const w of list) {
    chain++; const lines = w.rows.length + w.cols.length, cross = w.rows.length && w.cols.length, t = now(), src = from != null ? mid(from) : [B.x + B.s * 4, B.y + B.s * 4]; let far = 0;
    if (w.pic) { // the picture traces itself in light, then jumps out together
      add(420, p => { g.save(); g.strokeStyle = '#fff'; g.lineWidth = B.s * .16; w.pic.forEach((i, n) => { if (n / w.pic.length < p * 1.500) { const [x, y] = at(i); g.globalAlpha = 1 - p * .5; rr(g, x + 2, y + 2, B.s - 4, B.s - 4, B.s * .24); g.stroke(); } }); g.restore(); });
      play('picture'); happy = t + 900; await wait(330); if (me !== run) return;
    }
    const t1 = now(), isPic = new Set(w.pic || []), grp = new Set(w.groups.flat()), style = i => isPic.has(i) ? 'jump' : grp.has(i) ? 'swell' : 'pop';
    for (const { i, c } of w.popped) {
      const [x, y] = mid(i), dist = Math.hypot(x - src[0], y - src[1]) / B.s, k = style(i), delay = calm ? 0 : k === 'jump' ? 0 : dist * 32, f = face[i] & 1, D = k === 'pop' ? 260 : 420; far = Math.max(far, delay + D);
      add(D, p => {
        const X = x - B.s / 2, Y = y - B.s / 2;
        if (k === 'jump') block(g, c, X, Y - Math.sin(p * Math.PI) * B.s * 1.300, B.s, 1, 1 + p * .25, 1 + p * .25, p * 6.280);
        else if (k === 'swell') { const z = p < .7 ? 1 + Math.sin(p * 22) * .08 + p * .3 : 1.200 * (1 - p) / .3; block(g, c, X, Y, B.s, f, z, z); }
        else { const z = p < .3 ? 1 + p * .6 : 1.180 * (1 - p) / .7; block(g, c, X, Y, B.s, f, z, z, p * .8); }
      }, delay);
      if (delay) add(delay, () => block(g, c, x - B.s / 2, y - B.s / 2, B.s, f)); // stay put until its turn
      vis[i] = 0; face[i] = 0; anim[i] = null;
      setTimeout(() => { if (me !== run) return; burst(x, y, pal().c[c], k === 'swell' ? 8 : 5, k === 'jump' ? 1.700 : k === 'swell' ? 1.300 : 1)
; if (Math.random() < .3) burst(x, y, pal().acc, 1, 1.200, 'star'); play('pop', dist, chain); }, delay + D * .7);
      if (lv.g.c?.[c]) orb(i, c, delay + D * .6);
    }
    for (const i of w.opened) { vis[i] -= WRAP; anim[i] = { k: 'grow', t: t1, d: 380 }; const [x, y] = mid(i); burst(x, y, pal().acc, 6, 1.100); burst(x, y, '#fff', 6, 1.100); }
    if (w.opened.length) play('open');
    w.rows.forEach(a => beam(a, true)); w.cols.forEach(a => beam(a, false));
    for (const gr of w.groups) { const xs = gr.map(i => mid(i)), cx = xs.reduce((s, p) => s + p[0], 0) / gr.length, cy = xs.reduce((s, p) => s + p[1], 0) / gr.length, col = pal().c[vis[gr[0]] || w.popped.find(p => p.i === gr[0])?.c || 1]; [0, 90, 180].forEach(d => ring(cx, cy, B.s * 3.600, col, d)); }
    if (cross) { const x = B.x + B.s * (w.cols[0] + .5), y = B.y + B.s * (w.rows[0] + .5); rays(x, y); ring(x, y, B.s * 5, '#fff', 60, .8); }
    if (lines > 2) [0, 110, 220].forEach((d, i) => ring(B.x + B.s * 4, B.y + B.s * 4, B.s * 6, pal().c[1 + i], d, .9));
    const kinds = (lines > 0) + (w.groups.length > 0) + !!w.pic, size = w.n;
    let word = w.pic ? 'Picture!' : w.groups.length && lines ? 'Color crash!' : w.groups.length > 1 ? 'Color storm!' : w.groups.length ? (!lv.m ? 'Color pop!' : w.groups[0].length > 6 ? 'Big pop!' : '') : cross ? 'Crossfire!' : ['', '', 'Double!', 'Triple!', 'Quad!'][Math.min(lines, 4)];
    if (kinds > 1 && w.pic) word = 'Masterpiece!';
    let small = chain > 1 ? `Chain ×${chain}` : st.streak > 2 ? `Streak ×${st.streak}` : ''; if (w.bonus) small = bonusText(w.bonus); if (chain > 1 && !word) word = ['', '', 'Chain!', 'Cascade!', 'Avalanche!'][Math.min(chain, 4)]; if (lv.m && chain > 2) word = chain > 3 ? 'Avalanche!' : 'Cascade!';
    if (word) shout(word, small, Math.min(4, size - 1 + chain - 1 + (w.pic ? 2 : 0))); else if (small) shout(small, '', 0);
    if (size + chain > 2) { shake = Math.min(12, 3 * (size + chain - 1)); happy = now() + 1100; glow = now() + 900; }
    if (w.bonus) { pay(w.bonus); say(lv.m ? `Chain of ${chain}! ${bonusText(w.bonus)}. Nice chain!` : lines > 3 ? `${lines} lines at once! ${bonusText(w.bonus)}!` : `${bonusText(w.bonus)}! More lines at once, bigger bonus.`, 'happy', 2600); }
    if (lines > 3 || lv.m && chain > 3) { confetti(120); storm(60); }
    if (size + chain > 3 || w.pic) storm(18 + 10 * (size + chain)); if (size > 2 || chain > 2 || kinds > 1) tumble();
    if (!w.bonus) if (word || chain > 1 || w.opened.length) say(pick(CHEER), 'happy', 1700); else say('', 'happy', 900);
    play('clear', size, chain, st.streak); if (size + chain > 3) play('big', chain); try { navigator.vibrate?.(15 * Math.min(4, size)); } catch {}
    setTimeout(() => { if (me === run) { goals(w.left); if (w.pic) { picN = w.left.p; picT = now(); } } }, w.pic ? 420 : 380);
    await wait(Math.min(620, far + 40)); if (me !== run) return;
    if (w.clean) { shout('Spotless!', 'Board cleared', 4); confetti(60); for (let i = 0; i < 64; i++) if (vis[i] !== VOID) { const [x, y] = at(i), c = pal().c[1 + (i % N + (i >> 3)) % 5]; add(420, p => { g.globalAlpha = Math.sin(p * 3.140); g.fillStyle = c; rr(g, x + 3, y + 3, B.s - 6, B.s - 6, B.s * .24); g.fill(); g.globalAlpha = 1; }, (i % N + (i >> 3)) * 45); } await wait(500); if (me !== run) return; }
    if (w.moves.length || w.fill) { slide(w.moves); if (w.fill) { const t = now(); for (const [i, c, n] of w.fill) { vis[i] = c; face[i] = 0; anim[i] = { k: 'move', dx: 0, dy: -n, t, d: 230 + n * 25 }; } await wait(n8(w.fill)); } await wait(250); if (me !== run) return; play('drop', 0); from = null; }
  }
}
function gust(d) { const [dx, dy] = DIRS[d]; dir = d; shake = 6; for (let i = 0; i < 26 && !calm; i++) { const x = B.x + Math.random() * B.s * 8, y = B.y + Math.random() * B.s * 8, L = B.s * (1 + Math.random() * 2); add(420, p => { g.save(); g.globalAlpha = Math.sin(p * 3.140) * .7; g.strokeStyle = '#fff'; g.lineWidth = 3; g.lineCap = 'round'; const o = (p - .5) * B.s * 5; g.beginPath(); g.moveTo(x + dx * o, y + dy * o); g.lineTo(x + dx * (o + L), y + dy * (o + L)); g.stroke(); g.restore(); }, Math.random() * 120); } }
async function settleUp(list, from, me, roll) {
  await waves(list, from, me); if (me !== run) return;
  if (roll) { say('Roll over!', 'happy', 1500); play('roll'); gust(roll.d); slide(roll.moves); await wait(330); if (me !== run) return; await waves(roll.waves, null, me); if (me !== run) return; }
  sync(); goals(); hud(); busy = false; dirty = 1;
  if (lv.q && !st.won) { if (st.q && st.q < 3) say(`Only ${st.q} paint${st.q > 1 ? 's' : ''} left!`, 'worry', 2500); } else if (!st.won && ![...list, ...(roll?.waves || [])].some(w => w.bonus)) { const full = vis.filter(v => v).length; if (full > 48) say(bag().some(k => save.boosts[k]) ? 'It is getting full! A boost could help.' : lv.m ? 'It is getting full! Match some colors.' : 'It is getting full! Go for a line.', 'worry', 2500); else if (st.used % 3 === 0 || (id === 0 && st.used === 1)) say(id === 0 && st.used < 3 ? 'Fill a whole row or column to clear it.' : goalText(), 'talk', 1800); }
  if (st.won) win(); else if (Engine.stuck(st, lv)) lose();
}
async function drop(h) {
  const r = Engine.place(lv, st, h.slot, h.r, ...h.cell); if (!r) return false;
  const me = run, [dx, dy] = DIRS[st.d], ev = r.ev, d = 90 + 45 * ev.fell, others = trayR.slice(); busy = true; st = r.st; earn([...ev.waves, ...(ev.roll ? ev.roll.waves : [])]); store();
  ev.put.forEach((i, n) => { vis[i] = ev.colors[n]; face[i] = (lv.m ? 0 : st.used * 2) + (n === Math.min(1, ev.put.length - 1)); anim[i] = { k: 'move', dx: -dx * ev.fell, dy: -dy * ev.fell, t: now(), d }; });
  trayR = others; trayR[h.slot] = st.tray[h.slot].r; trayT[h.slot] = now() + 120; const kept = trayR.slice(); hud();
  await wait(d); if (me !== run) return true; play('drop', ev.fell);
  if (!calm && ev.fell > 1) ev.put.forEach(i => { const [x, y] = mid(i); burst(x + dx * B.s * .5, y + dy * B.s * .5, '#fff', 2, .5, 'drop'); });
  if (lv.m) { ev.put.forEach(i => { anim[i] = { k: 'nudge', t: now(), d: 200 }; }); if (ev.crumble.length) { await wait(130); if (me !== run) return true; slide(ev.crumble); play('crumble'); await wait(270); if (me !== run) return true; } }
  else if (ev.fell || !ev.waves.length) { const put = new Set(ev.put); for (const i of ev.put) for (const j of [i % N ? i - 1 : -1, i % N < 7 ? i + 1 : -1, i - N, i + N]) if (j >= 0 && j < 64 && !put.has(j) && vis[j] && vis[j] !== VOID) { const pid = face[j] >> 1, t = now(); vis.forEach((v, q) => { if (q === j || pid && face[q] >> 1 === pid) anim[q] ||= { k: 'nudge', t, d: 300 }; }); } }
  await settleUp(ev.waves, ev.rest[1] ?? ev.rest[0], me, ev.roll); if (me === run) { trayR = kept; hud(); }
  return true;
}
// ---------- painting (recolor levels) ----------
let pot = 1, hint = null; // hint: { cells, hit } while a finger is over the board
const reach = i => mode === 'w' ? Engine.plus(i) : mode === 'r' ? Engine.row(i) : [i];
function dab(ev) { const t = now(); play(ev.painted.length > 1 ? 'splash' : 'paint'); ev.painted.forEach((i, n) => { vis[i] = ev.color; face[i] = n === 0; anim[i] = { k: 'grow', t: t + n * 25, d: 240 }; const [x, y] = mid(i); burst(x, y, pal().c[ev.color], 7, 1, 'drop'); }); goals(); }
function peekPaint(i) { if (i === aim && hint?.pot === pot) return; aim = i; hint = null; dirty = 1; if (i == null) return; const cells = reach(i), r = Engine.paint(lv, st, cells, pot, 0), w = r?.ev.waves[0]; hint = { pot, cells: new Set(cells), hit: w ? new Set(w.popped.map(p => p.i)) : null }; }
async function brush(i) {
  if (vis[i] === pot) { play('no'); return say('That one is already this color.'); } const r = Engine.paint(lv, st, [i], pot); if (!r) return; const me = run; busy = true; st = r.st; earn(r.ev.waves); store(); dab(r.ev); await wait(r.ev.waves.length ? 260 : 160); if (me !== run) return; await settleUp(r.ev.waves, i, me);
}
const potAt = e => { const t = $('tray').getBoundingClientRect(); return Math.min(lv.n, Math.max(1, 1 + Math.floor((e.clientX - t.x) / (t.width / lv.n)))); };
function spend(k) { save.boosts[k]--; const s = save.cur.spent; s[k] = (s[k] || 0) + 1; mode = null; aim = null; }
async function boost(k, arg) {
  const r = Engine[{ g: 'gravity', h: 'hammer', s: 'swap', p: 'morePaint', w: 'splash', r: 'roller' }[k]](lv, st, arg); if (!r) return; const me = run; busy = true; spend(k); st = r.st; earn(r.ev.waves); store(); hud();
  if (k === 'g') { play('gravity'); gust(arg); }
  if (k === 'p') { play('bonus'); goals(); } if (r.ev.painted) { dab(r.ev); await wait(330); if (me !== run) return; }
  if (k === 'h') { const [x, y] = mid(arg); for (const b of r.ev.broke) { vis[b.i] = 0; face[b.i] = 0; burst(...mid(b.i), pal().c[b.c], 12, 1.500); } ring(x, y, B.s * 2.600, '#fff', 0, .8); shake = 11; play('hammer'); await wait(200); if (me !== run) return; }
  if (k === 's') { trayR = st.tray.map(p => p.r); trayT = [now(), now() + 80, now() + 160]; play('trio'); }
  if (r.ev.moves) { slide(r.ev.moves); await wait(280); if (me !== run) return; }
  await settleUp(r.ev.waves, null, me);
}

// ---------- end of level ----------
const STAR = '<path d="M12 1.800l3 6.500 7.100.8-5.300 4.800 1.500 7L12 17.300 5.700 20.900l1.500-7L1.900 9.100 9 8.300z"/>';
function win() {
  const me = run, n = st.used <= lv.t[0] ? 3 : st.used <= lv.t[1] ? 2 : 1, first = !save.stars[id], got = first ? (lv.q ? [['p', 'w', 'r'][id % 3], 't'] : id % 10 === 9 ? ['t', 'g', 'h', 's'] : id % 2 ? [['g', 'h', 's'][(id >> 1) % 3]] : ['t']) : [];
  save.stars[id] = Math.max(n, save.stars[id] || 0); got.forEach(k => save.boosts[k]++); save.cur = null; const end = LV.length - 1; save.last = Math.min(end, id + 1); keep(); busy = true; open = false;
  say('You did it!', 'happy', 9000); confetti(110); storm(50); play('win', n); happy = now() + 4000; const t = now(); vis.forEach((v, i) => { if (v && v !== VOID) anim[i] = { k: 'hop', t: t + (i % N) * 60, d: 500 }; });
  setTimeout(() => { if (me !== run) return; cardMood = 'happy'; $('stars').innerHTML = [1, 2, 3].map(i => `<svg viewBox="0 0 24 24" class="${i <= n ? 'y' : ''}">${STAR}</svg>`).join(''); $('stars').setAttribute('aria-label', `${n} of 3 stars`);
    card(id === end ? 'Every level done!' : `Level ${id + 1} done!`, `You used ${st.used} ${lv.q ? 'paint' : 'piece'}${st.used === 1 ? '' : 's'}.` + (n < 3 ? ` ${lv.t[0]} or fewer gets three stars.` : ''), got.length ? 'You earned: ' + got.map(k => BOOST[k]).join(', ') : '', id < end ? 'Next level' : 'All levels', () => id < end ? begin(id + 1) : toLevels(), 'Play it again', () => begin(id, true), null, id < end ? toLevels : null); }, 1100);
}
function lose() {
  const me = run, any = bag().some(k => save.boosts[k] > 0); say(lv.q ? 'Oh no, the paint ran out.' : 'Oh no, no room left.', 'sad', 9000); busy = true; play('lose'); const t = now(); vis.forEach((v, i) => { if (v && v !== VOID) anim[i] = { k: 'sag', t: t + (i >> 3) * 40, d: 500 }; });
  setTimeout(() => { if (me !== run) return; cardMood = 'sad'; $('stars').innerHTML = ''; card(lv.q ? 'Out of paint' : 'The board is full', lv.q ? (any ? 'So close! A boost could still save it.' : 'Have another go. The tiles will be the same, so you know what is coming.') : any ? 'None of your pieces fit. A boost could still save it.' : 'None of your pieces fit any more. Boosts you used in this try come back.', '', any ? 'Use a boost' : 'Try again', () => { if (any) { $('veil').hidden = true; busy = false; } else begin(id, true); }, any ? 'Start over' : 'All levels', () => any ? begin(id, true) : quit(), null, any ? quit : null); }, 800);
}
const toLevels = () => { home(); ($('sets').querySelector('.now') || $('map')).scrollIntoView({ block: 'center' }); }, quit = () => { refund(); keep(); toLevels(); };
let cardMood = 'happy';
let cardDemo = null, demoT = 0; const ICONS = Object.fromEntries(Object.keys(BOOST).map(k => [k, $('b-' + k).querySelector('path').getAttribute('d')]));
const CUE = { drag: 'pick', pop: 'pop', open: 'open', icon: 'tap', turn: 'turn', gust: 'gravity', hit: 'hammer', swap: 'trio', paint: 'paint', plus: 'bonus' };
function cardGuide() {
  if ($('veil').hidden) return; requestAnimationFrame(cardGuide); const e = $('cm'), c = e.getContext('2d'), W = cardDemo ? Math.min(308, innerWidth - 70) : 150, H = cardDemo ? 226 : 140; if (e.height !== Math.round(H * dpr) || e.width !== Math.round(W * dpr)) { e.width = Math.round(W * dpr); e.height = Math.round(H * dpr); e.style.width = W + 'px'; e.style.height = H + 'px'; } c.setTransform(dpr, 0, 0, dpr, 0, 0); c.clearRect(0, 0, W, H);
  if (cardDemo) paintDemo(c, cardDemo, now() - demoT, W, H, block, ICONS, pal(), k => CUE[k] && play(CUE[k], 1, 1)); else paintGuide(c, LK, 75, 134, 120, cardMood, now());
}
function card(t, p, gift, a, fa, b, fb, demo = null, all = null) { const running = !$('veil').hidden; cardDemo = demo; demoT = now(); $('cm').className = demo ? 'demo' : ''; $('ct').textContent = t; $('cp').textContent = p; $('gift').textContent = gift; $('c1').textContent = a; $('c2').textContent = b; $('c2').hidden = !b; $('c3').hidden = !all; $('c3').onclick = () => { play('tap'); all(); }; $('c1').onclick = () => { play('tap'); fa(); }; $('c2').onclick = () => { play('tap'); fb(); }; $('veil').hidden = false; if (!running) cardGuide(); $('c1').focus({ preventScroll: true }); }

// ---------- input ----------
function track(h) {
  const c = SHAPES[st.tray[h.slot].s][h.r], [w, hh] = size(c), L = h.px - w * B.s / 2, U = h.py - h.lift - hh * B.s / 2; h.L = L; h.U = U; const fx0 = (L - B.x) / B.s, fy = (U - B.y) / B.s; let best = 1.100; h.cell = null;
  for (let y = Math.floor(fy); y <= fy + 1; y++) for (let x = Math.floor(fx0); x <= fx0 + 1; x++) { const d = Math.hypot(x - fx0, y - fy); if (d < best && Engine.fits(st.b, c, x, y)) { best = d; h.cell = [x, y]; } }
  peek(h);
}
function peek(h) { // where it will land and what it would clear
  const k = h.cell + '|' + h.r; if (k === h.k) return; h.k = k; h.put = null; if (!h.cell) return;
  const r = Engine.place(lv, st, h.slot, h.r, ...h.cell); if (r) { h.put = r.ev.rest; h.cols = r.ev.colors; const w = r.ev.waves[0]; h.hit = w ? new Set([...w.popped.map(p => p.i), ...w.opened]) : null; }
}
function turn(i) {
  if (busy) return; if (mode === 't' && !st.tray[i].u) { spend('t'); st = Engine.free(lv, st, i).st; } else if (!st.tray[i].u) { play('no'); nope = now() + 350; nopeAt = i; dirty = 1; return say(save.boosts.t ? 'Tap Turn first, then the piece.' : 'You need a Turn boost to turn pieces. Finish levels or clear 2 lines at once to get one.'); }
  mode = null; trayR[i] = (trayR[i] + 1) % 4; trayT[i] = now() - 120; play('turn'); store(); hud(); if (st.tray[i].u) say('Tap it again to keep turning, then drop it.'); dirty = 1;
}
let nope = 0, nopeAt = 0;
$('tray').onpointerdown = e => {
  if (lv.q) { if (busy) return; pot = potAt(e); trayT[0] = now(); play('tap'); dirty = 1; return; }
  if (busy || held) return; const i = T.findIndex(t => e.clientX >= t.x && e.clientX < t.x + t.w); if (i < 0) return; if (mode && mode !== 't') { mode = null; hud(); }
  try { $('tray').setPointerCapture(e.pointerId); } catch {} held = { slot: i, r: trayR[i], px: e.clientX, py: e.clientY, sx: e.clientX, sy: e.clientY, t: now(), lift: e.pointerType === 'mouse' ? 0 : B.s * 1.900, moved: false, id: e.pointerId };
};
$('tray').onpointermove = e => { const h = held; if (!h || h.id !== e.pointerId) return; h.px = e.clientX; h.py = e.clientY; if (!h.moved && Math.hypot(h.px - h.sx, h.py - h.sy) > 9) { h.moved = true; h.t = now(); play('pick'); if (mode) { mode = null; hud(); } } if (h.moved) { gaze = [h.px, h.py]; track(h); } dirty = 1; };
$('tray').onpointerup = e => { const h = held; if (!h || h.id !== e.pointerId) return; held = gaze = null; dirty = 1; if (!h.moved) return turn(h.slot); if (h.cell) drop(h); else fly(h); };
$('tray').onpointercancel = () => { held = gaze = null; dirty = 1; };
function fly(h) { play('putBack'); const t = T[h.slot], c = SHAPES[st.tray[h.slot].s][h.r], pc = st.tray[h.slot], [w, hh] = size(c), X = t.x + t.w / 2 - w * t.s / 2, Y = t.y + t.h / 2 - hh * t.s / 2; trayT[h.slot] = now() + 200; add(200, p => { const e = out(p), s = B.s + (t.s - B.s) * e; body(g, pc, h.r, h.L + (X - h.L) * e, h.U + (Y - h.U) * e, s); }); }
const cellAt = e => { const x = Math.floor((e.clientX - B.x) / B.s), y = Math.floor((e.clientY - B.y) / B.s); return x < 0 || y < 0 || x > 7 || y > 7 ? null : y * N + x; };
const sideAt = e => { const x = e.clientX - B.x - B.s * 4, y = e.clientY - B.y - B.s * 4; return Math.abs(x) > Math.abs(y) ? (x < 0 ? 1 : 3) : y > 0 ? 0 : 2; };
$('board').onpointerdown = $('board').onpointermove = e => { if (busy) return; if (lv.q) { if (e.type === 'pointermove' && e.pointerType !== 'mouse' && !e.buttons) return; return peekPaint(cellAt(e)); } if (!mode || mode === 't') return; aim = mode === 'h' ? cellAt(e) : sideAt(e); dirty = 1; };
$('board').onpointerleave = $('board').onpointercancel = () => { if (lv.q) { hint = null; aim = null; dirty = 1; } };
$('board').onpointerup = e => { if (lv.q) { if (busy) return; const i = cellAt(e), k = mode; hint = aim = null; dirty = 1; if (i == null) return; return k ? boost(k, [i, pot]) : brush(i); } if (busy || !mode || mode === 't') return; const k = mode, a = k === 'h' ? cellAt(e) : sideAt(e); aim = null; dirty = 1; if (a == null || (k === 'g' && a === st.d)) return; boost(k, a); };
$('boosts').onclick = e => { const b = e.target.closest('button'); if (!b || busy) return; const k = b.dataset.b; if (!save.boosts[k]) { play('no'), say('Finish new levels to earn boosts.'); return; } held = null; play('tap'); if (k === 's' || k === 'p') return boost(k); mode = mode === k ? null : k; aim = null; hud(); dirty = 1; };
addEventListener('keydown', e => {
  if ($('play').hidden || !$('veil').hidden || busy || e.ctrlKey || e.metaKey || e.altKey) return; const D = { ArrowDown: 0, ArrowLeft: 1, ArrowUp: 2, ArrowRight: 3 }[e.key];
  if (lv.q) { const n = +e.key; if (n >= 1 && n <= lv.n) { pot = n; if (aim != null) peekPaint(aim); } else if (D != null) { const a = aim ?? 27, x = Math.min(7, Math.max(0, a % N + DIRS[D][0])), y = Math.min(7, Math.max(0, (a >> 3) + DIRS[D][1])); peekPaint(y * N + x); } else if ((e.key === 'Enter' || e.key === ' ') && aim != null) { const i = aim, k = mode; hint = aim = null; k ? boost(k, [i, pot]) : brush(i); } else return; e.preventDefault(); dirty = 1; return; }
  if (mode === 'g' && D != null) { e.preventDefault(); if (D !== st.d) boost('g', D); return; }
  if ('123'.includes(e.key)) { const i = +e.key - 1; if (mode === 't') turn(i); held = { slot: i, r: trayR[i], kb: true, x: 3, y: st.d === 0 ? 0 : 3 }; }
  else if (!held?.kb) return;
  else if (e.key === 'Escape') { held = null; dirty = 1; return; } else if (e.key === 'r' || e.key === 'R') { turn(held.slot); held.r = trayR[held.slot]; }
  else if (D != null) { held.x += DIRS[D][0]; held.y += DIRS[D][1]; } else if (e.key === 'Enter' || e.key === ' ') { const h = held; e.preventDefault(); if (h.cell) { held = null; drop(h); } return; } else return;
  e.preventDefault(); const h = held, c = SHAPES[st.tray[h.slot].s][h.r], [w, hh] = size(c); h.x = Math.max(0, Math.min(8 - w, h.x)); h.y = Math.max(0, Math.min(8 - hh, h.y)); h.moved = true; h.L = B.x + h.x * B.s; h.U = B.y + h.y * B.s; h.cell = Engine.fits(st.b, c, h.x, h.y) ? [h.x, h.y] : null; h.k = null; peek(h); dirty = 1;
});

// ---------- frame ----------
let prev = 0;
function frame(t) {
  requestAnimationFrame(frame); if ($('play').hidden || document.hidden) return; const dt = Math.min(40, t - prev); prev = t; t = now();
  // about 60 fps while something moves, otherwise a slow tick for blinking
  const live = dirty || id === 0 && !st.used || held || fx.length || parts.length || busy || mode || shake > .2 || t < glow || t < moodT || t < nope || st.tray.some(p => p.u) || t - picT < 700 || anim.some(a => a && t < a.t + a.d + 60) || trayT.some(q => t < q + 400);
  if (!live && t - (frame.last || 0) < 60) return; frame.last = t; dirty = 0; guide(t);
  const c = pal(), s = B.s; g.setTransform(dpr, 0, 0, dpr, 0, 0); g.clearRect(0, 0, innerWidth, innerHeight); g.save();
  if (shake > .2) { if (!calm) g.translate((Math.random() - .5) * shake, (Math.random() - .5) * shake); shake *= .88; } else shake = 0;
  g.fillStyle = '#8fc3df'; rr(g, B.x - 9, B.y - 4, s * 8 + 18, s * 8 + 19, s * .4 + 8); g.fill(); rr(g, B.x - 9, B.y - 9, s * 8 + 18, s * 8 + 18, s * .4 + 8); g.fillStyle = c.tray; g.fill();
  g.strokeStyle = '#9cc3dc'; g.lineWidth = 2; g.lineCap = 'round'; g.setLineDash([6, 7]); rr(g, B.x - 4.500, B.y - 4.500, s * 8 + 9, s * 8 + 9, s * .4 + 4); g.stroke(); g.setLineDash([]);
  if (t < glow) { g.strokeStyle = c.c[1 + Math.floor(t / 90) % 5]; g.lineWidth = 6; g.stroke(); }
  { const [dx, dy] = DIRS[dir], x = B.x + s * 4 + dx * (s * 4 + 5), y = B.y + s * 4 + dy * (s * 4 + 5), L = s * 7; g.fillStyle = c.acc; dx ? rr(g, x - 3, y - L / 2, 6, L, 3) : rr(g, x - L / 2, y - 3, L, 6, 3); g.fill(); } // the floor
  const want = lv.g.p && picN < lv.g.p.length ? new Set(Engine.picCells(lv.g.p[picN])) : null, pa = Math.min(1, (t - picT) / 500);
  for (let i = 0; i < 64; i++) { const [x, y] = at(i); if (vis[i] === VOID) { const L = i % N && vis[i - 1] === VOID, U = vis[i - N] === VOID, R = i % N < 7 && vis[i + 1] === VOID, D = vis[i + N] === VOID, q = s * .36; g.fillStyle = c.hole; g.beginPath(); g.roundRect(x - .5, y - .5, s + 1, s + 1, [L || U ? 0 : q, R || U ? 0 : q, R || D ? 0 : q, L || D ? 0 : q]); g.fill(); continue; } g.fillStyle = c.cell; rr(g, x + 1.500, y + 1.500, s - 3, s - 3, s * .36); g.fill(); if (((i % N) + (i >> 3)) % 2) { g.fillStyle = '#e6f3f8'; g.fill(); } if (want?.has(i)) { g.globalAlpha = .3 * pa; g.fillStyle = c.acc; g.fill(); g.globalAlpha = 1; } }
  if (lv.q) { g.save(); rr(g, B.x - 5, B.y - 5, s * 8 + 10, s * 8 + 10, s * .4); g.clip(); } const H = busy ? null : hint;
  for (let i = 0; i < 64; i++) {
    const v = H?.cells.has(i) ? H.pot : vis[i]; if (!v || v === VOID) continue; let [x, y] = at(i), sx = 1, sy = 1; const a = anim[i];
    if (a) { const p = (t - a.t) / a.d; if (a.k === 'move') { const e = 1 - Math.min(1, Math.max(0, p)) ** 2; x += a.dx * e * s; y += a.dy * e * s; if (p > 1 && p < 1.900) { const q = Math.sin((p - 1) / .9 * Math.PI) * .13; sy = 1 - q; sx = 1 + q; } else if (p >= 1.900) anim[i] = null; }
      else if (p >= 1) { if (a.k !== 'sag') anim[i] = null; else { sy = .86; sx = 1.040; } } else if (a.k === 'grow') sx = sy = p <= 0 ? 0 : back(p); else if (p > 0) { if (a.k === 'nudge') { const q = Math.sin(p * Math.PI * 2) * (1 - p) * .1; sy = 1 - q; sx = 1 + q; } else if (a.k === 'hop') y -= Math.sin(p * Math.PI) * s * .5; else { sy = 1 - p * .14; sx = 1 + p * .04; } } }
    if (sx > 0) block(g, v, x, y, s, face[i] & 1, sx, sy, 0, boardMask(i));
    if (held?.hit?.has(i) || H?.hit?.has(i)) { g.globalAlpha = .35 + Math.sin(t / 90) * .2; g.fillStyle = '#fff'; rr(g, x + 2, y + 2, s - 4, s - 4, s * .38); g.fill(); g.globalAlpha = 1; }
  }
  if (lv.q) { g.restore(); if (H) for (const i of H.cells) { const [x, y] = at(i); g.strokeStyle = c.ink; g.lineWidth = 3.500; rr(g, x + 1, y + 1, s - 2, s - 2, s * .38); g.stroke(); } }
  if (want) { g.strokeStyle = c.acc; g.lineWidth = Math.max(2.500, s * .08); g.lineCap = 'round'; g.globalAlpha = pa; g.beginPath(); for (const i of want) { const [x, y] = at(i), X = i % N, Y = i >> 3; if (!X || !want.has(i - 1)) { g.moveTo(x, y); g.lineTo(x, y + s); } if (X === 7 || !want.has(i + 1)) { g.moveTo(x + s, y); g.lineTo(x + s, y + s); } if (!want.has(i - N)) { g.moveTo(x, y); g.lineTo(x + s, y); } if (!want.has(i + N)) { g.moveTo(x, y + s); g.lineTo(x + s, y + s); } } g.stroke(); g.globalAlpha = 1; }
  const h = held;
  if (h?.moved && h.put) { for (const [n, i] of h.put.entries()) { const [x, y] = at(i), col = c.c[h.cols[n]]; g.fillStyle = col; g.globalAlpha = h.hit?.has(i) ? .85 : .5; rr(g, x + 2, y + 2, s - 4, s - 4, s * .38); g.fill(); g.globalAlpha = 1; g.strokeStyle = col; g.lineWidth = 3; g.stroke(); } }
  if (mode === 'g') for (let d = 0; d < 4; d++) if (d !== st.d) { const [dx, dy] = DIRS[d], pulse = Math.sin(t / 160) * s * .12, x = B.x + s * 4 + dx * (s * 2.700 + pulse), y = B.y + s * 4 + dy * (s * 2.700 + pulse); g.save(); g.translate(x, y); g.fillStyle = aim === d ? c.acc : c.tray; g.beginPath(); g.arc(0, 0, s * .95, 0, 7); g.fill(); g.rotate(Math.atan2(dy, dx)); g.strokeStyle = aim === d ? c.tray : c.ink; g.lineWidth = s * .16; g.lineCap = g.lineJoin = 'round'; g.beginPath(); g.moveTo(-s * .4, 0); g.lineTo(s * .4, 0); g.moveTo(s * .08, -s * .34); g.lineTo(s * .42, 0); g.lineTo(s * .08, s * .34); g.stroke(); g.restore(); }
  if (mode === 'h' && aim != null) { const X = aim % N, Y = aim >> 3, x0 = Math.max(0, X - 1), y0 = Math.max(0, Y - 1); g.strokeStyle = c.acc; g.lineWidth = 5; rr(g, B.x + x0 * s, B.y + y0 * s, (Math.min(7, X + 1) - x0 + 1) * s, (Math.min(7, Y + 1) - y0 + 1) * s, s * .3); g.stroke(); }
  if (lv.q) { const t0 = $('tray').getBoundingClientRect(), w = t0.width / lv.n, z = Math.min(w * .72, t0.height * .6, s * 1.300); for (let k = 1; k <= lv.n; k++) { const on = k === pot, p = on ? Math.min(1, (t - trayT[0]) / 260) : 1, e = on ? 1 + .2 * (p > 0 ? back(p) : 0) : .86, X = t0.x + w * (k - .5), Y = t0.y + t0.height / 2 + (on ? -3 : 3); if (on) { g.strokeStyle = c.acc; g.lineWidth = 4; rr(g, X - z * e / 2 - 5, Y - z * e / 2 - 5, z * e + 10, z * e + 10, z * .45); g.stroke(); } block(g, k, X - z * e / 2, Y - z * e / 2, z * e, on); } }
  else T.forEach((q, i) => { if (h?.moved && h.slot === i) return; const p = (t - trayT[i]) / 260; if (p <= 0) return; const pc = st.tray[i], cells = SHAPES[pc.s][trayR[i]], [w, hh] = size(cells), z = p < 1 ? back(p) : 1, z2 = q.s * z, ox = t < nope && nopeAt === i ? Math.sin(t / 22) * 5 : 0; if (pc.u || mode === 't') { const R = Math.min(q.w, q.h) * .52, a = calm ? 0 : t / 900; g.save(); g.translate(q.x + q.w / 2, q.y + q.h / 2); g.strokeStyle = c.acc; g.lineWidth = 3.500; g.lineCap = 'round'; g.globalAlpha = pc.u ? 1 : .55 + Math.sin(t / 160) * .3; for (const o of [0, Math.PI]) { g.beginPath(); g.arc(0, 0, R, a + o, a + o + 2.300); g.stroke(); const e = a + o + 2.300, X = Math.cos(e) * R, Y = Math.sin(e) * R; g.save(); g.translate(X, Y); g.rotate(e + Math.PI / 2); g.beginPath(); g.moveTo(-7, -6); g.lineTo(1, 0); g.lineTo(-7, 6); g.stroke(); g.restore(); } g.restore(); } body(g, pc, trayR[i], q.x + q.w / 2 - w / 2 * z2 + ox, q.y + q.h / 2 - hh / 2 * z2 - (calm ? 0 : Math.max(0, Math.sin(t / 500 + i * 2)) * 2), z2); });
  if (id === 0 && !st.used && !h && !busy && $('veil').hidden) { const p = ((t / 2200) % 1), q = T[0], e = p < .15 ? 0 : p > .75 ? 1 : (1 - Math.cos((p - .15) / .6 * Math.PI)) / 2, x = q.x + q.w / 2 + (B.x + s * 4 - q.x - q.w / 2) * e, y = q.y + q.h / 2 + (B.y + s * 5 - q.y - q.h / 2) * e; g.globalAlpha = p > .85 ? (1 - p) / .15 : Math.min(1, p * 10); if (p > .15) { const a = g.globalAlpha, [w, hh] = size(SHAPES[st.tray[0].s][trayR[0]]); g.globalAlpha = a * .5; body(g, st.tray[0], trayR[0], x - w * s / 2, y - s * .6 - hh * s, s); g.globalAlpha = a; } paintHand(g, x, y, s / 34, p > .1 && p < .78); g.globalAlpha = 1; }
  fx = fx.filter(f => { const p = (t - f.t) / f.d; if (p >= 1) return false; if (p >= 0) f.draw(p); return true; });
  if (h?.moved) { if (h.kb) g.globalAlpha = h.cell ? .8 : .4; body(g, st.tray[h.slot], h.r, h.L, h.U, s); g.globalAlpha = 1; }
  parts = parts.filter(p => { const k = (t - p.t) / p.d; if (k >= 1) return false; if (k < 0) return true; p.vy += (p.kind === 'feather' ? .00025 : .0009) * dt; if (p.kind === 'feather') { p.vx *= .97; p.x += Math.sin(t / 130 + p.a) * .8; } if (p.d > 2000) p.vy = Math.min(p.vy, .38); p.x += p.vx * dt; p.y += p.vy * dt; p.a += p.w * dt; g.save(); g.translate(p.x, p.y); paintBit(g, p.kind, p.r * (1 - k * .6), p.col, p.a); g.restore(); return true; });
  g.restore();
}

// ---------- home ----------
function home() {
  run++; open = false; $('play').hidden = true; $('veil').hidden = true; $('home').hidden = false; g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, cv.width, cv.height);
  const cont = save.cur ? save.cur.id : save.last, all = admin; Sound.music(false); $('admin').hidden = !admin; $('reset').hidden = admin; $('go').textContent = cont ? `Play level ${cont + 1}` : 'Play'; $('go').onclick = () => { play('tap'); begin(cont); };
  const m = document.createElement('canvas'); m.width = 160; m.height = 180; paintGuide(m.getContext('2d'), LK, 80, 174, 160, 'idle', 1000, [0, .4]); const pal1 = pal().c, rows = [];
  for (let r = 0; r < LV.length / 5; r++) rows.push(`<div class="row${r && Math.floor(cont / 5) === r ? ' here' : ''}">` + [0, 1, 2, 3, 4].map(k => { const i = r * 5 + k, y = KIND[LV[i].y], ok = i === 0 || save.stars[i - 1] || save.stars[i] || all, n = save.stars[i] || 0; return `<button data-l="${i}" id="l${i + 1}" class="${y.icon ? 'sp' : ''}${i === cont ? ' now' : ''}" ${ok ? '' : 'disabled'} style="--cc:${y.icon ? pal1[y.c] : '#cfe0fb'}" aria-label="Level ${i + 1}${y.name ? ', ' + y.name : ''}${ok ? n ? `, ${n} stars` : '' : ', locked'}">${i === cont ? `<img alt="" src="${m.toDataURL()}">` : ''}${y.icon || ''}<b>${i + 1}</b><small>${'★'.repeat(n)}</small></button>`; }).join('') + '</div>');
  $('sets').innerHTML = rows.join('');
  pile();
}
$('sets').onclick = e => { const b = e.target.closest('button'); if (b) { play('tap'); begin(+b.dataset.l); } };
$('reset').onclick = () => { play('tap'); cardMood = 'worry'; $('stars').innerHTML = ''; card('Start over?', 'Every level, star and boost goes back to the very beginning. This cannot be undone.', '', 'Keep my progress', () => { $('veil').hidden = true; }, 'Yes, start over', () => { save = { ...fresh(), snd: save.snd, mus: save.mus }; keep(); home(); scrollTo(0, 0); }); };
addEventListener('hashchange', () => { if (location.hash === '#unlock') setAdmin(true); });
{ let t; const h = document.querySelector('h1'), off = () => clearTimeout(t); h.onpointerdown = () => { off(); t = setTimeout(() => { setAdmin(true); play('open'); }, 2000); }; h.onpointerup = h.onpointerleave = h.onpointercancel = off; h.oncontextmenu = e => e.preventDefault(); $('leave').onclick = () => { play('tap'); setAdmin(false); }; }
let pileRun = 0;
function pile() { // a heap of pieces falls in under the title
  const c = $('pile'), k = c.getContext('2d'), W = c.clientWidth, H = c.clientHeight, s = Math.max(38, Math.min(60, W / 9)), cols = Math.ceil(W / s), hs = new Array(cols).fill(0), rows = Math.max(2, Math.floor((H - (document.querySelector('#go').offsetTop + 60 + 120)) / s)), ps = [], x0 = (W - cols * s) / 2, me = ++pileRun; if (!W) return; c.width = W * dpr; c.height = H * dpr;
  for (let i = 0; i < 90; i++) { const sh = SHAPES[Math.floor(Engine.rnd(5, i * 3) * 7)][Math.floor(Engine.rnd(5, i * 3 + 1) * 4)], [w, h] = size(sh); let best = null; for (let x = 0; x <= cols - w; x++) { let y = 0; sh.forEach(([a, b]) => y = Math.max(y, hs[x + a] - (h - 1 - b))); let gap = 0; sh.forEach(([a, b]) => gap += Math.max(0, y + h - 1 - b - hs[x + a])); const v = y * 3 + gap * 2; if (y + h <= rows && (!best || v < best.v)) best = { x, y, v }; } if (!best) continue; sh.forEach(([a, b]) => hs[best.x + a] = Math.max(hs[best.x + a], best.y + h - b)); ps.push({ sh, h, w, x: best.x, y: best.y, c: 1 + i % 5, t: ps.length * 28, id: i }); }
  const t0 = now(); let last = 0; (function draw() { if (me !== pileRun || $('home').hidden) return; requestAnimationFrame(draw); const t = now() - t0, moving = t < ps.length * 28 + 600; if (!moving && t - last < 45) return; last = t; k.setTransform(dpr, 0, 0, dpr, 0, 0); k.clearRect(0, 0, W, H); { const d = now() / 1000; for (const [a, b, w, v] of [[.12, .3, 120, 5], [.78, .24, 150, 7], [.45, .52, 100, 9], [.95, .5, 130, 4]]) paintCloud(k, ((a * W + (calm ? 0 : d * v) + w) % (W + w * 2)) - w, b * H, w, '#ffffff8c'); paintBunting(k, -10, 6, W + 20, 26, Math.max(9, Math.round(W / 46)), calm ? 0 : now()); } for (const p of ps) { const q = calm ? 1 : Math.min(1, Math.max(0, (t - p.t) / 420)), off = (1 - q * q) * -H; p.sh.forEach(([a, b], n) => block(k, p.c, x0 + (p.x + a) * s, H - (p.y + p.h - b) * s + off, s, n === 1, 1, 1, 0, joins(p.sh, n, 'h' + p.id + '_'))); } const mid = Math.floor(cols / 2), top = Math.max(hs[mid], hs[mid - 1] || 0), q = calm ? 1 : Math.min(1, Math.max(0, (t - ps.length * 28) / 400)); paintGuide(k, LK, x0 + mid * s, H - top * s + 2 - (1 - q * q) * H, 108, t < ps.length * 28 + 2600 ? 'happy' : 'idle', now()); })();
}
function paint() { Sound.mute(!save.snd); $('snd').setAttribute('aria-pressed', save.snd); $('snd').classList.toggle('off', !save.snd); $('mus').setAttribute('aria-pressed', save.mus); $('mus').classList.toggle('off', !save.mus); $('mus').classList.toggle('quiet', !save.snd); dirty = 1; }
$('snd').onclick = () => { save.snd = !save.snd; keep(); paint(); play('talk'); };
$('mus').onclick = () => { save.mus = !save.mus; if (save.mus) save.snd = true; keep(); paint(); play('tap'); Sound.music(save.mus); };
$('back').onclick = home; $('again').onclick = () => begin(id, true);
let rz; addEventListener('resize', () => { clearTimeout(rz); rz = setTimeout(() => { layout(); if (!$('home').hidden) pile(); }, 80); });
dpr = Math.min(devicePixelRatio || 1, 2.500); paint(); home(); requestAnimationFrame(frame); document.fonts?.ready.then(() => dirty = 1); document.fonts?.load(`800 30px '${pal().font}'`).catch(() => {});
window.popomino = { get state() { return st; }, get busy() { return busy; }, get admin() { return admin; }, get box() { return { B, T, trayR }; }, begin, home, demoSheet(c, keys, n, W, H) { keys.forEach((k, r) => { for (let i = 0; i < n; i++) { c.save(); c.translate(i * W, r * H); c.beginPath(); c.rect(0, 0, W, H); c.clip(); paintDemo(c, k, (i + .6) / n * paintDemo.span(k), W, H, block, ICONS, pal(), () => {}); c.restore(); } }); } };
}
