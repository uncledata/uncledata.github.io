// Pillowpaca rules. No drawing here, so the level tester in tools/ can run the same code.
(function (root) {
  const N = 8, GROUP = 10, VOID = 9, WRAP = 10; // cell: 0 empty, 1-5 color, 11-15 wrapped color, 9 hole in the board
  const BASE = [
    { w: 1.2, c: [[0, 0], [1, 0], [2, 0], [3, 0]] }, // I
    { w: 1.2, c: [[0, 0], [1, 0], [0, 1], [1, 1]] }, // O
    { w: 1.0, c: [[0, 0], [1, 0], [2, 0], [1, 1]] }, // T
    { w: 1.0, c: [[0, 0], [0, 1], [0, 2], [1, 2]] }, // L
    { w: 1.0, c: [[1, 0], [1, 1], [1, 2], [0, 2]] }, // J
    { w: 0.6, c: [[1, 0], [2, 0], [0, 1], [1, 1]] }, // S
    { w: 0.6, c: [[0, 0], [1, 0], [1, 1], [2, 1]] }, // Z
    // small pillows, only dealt in levels with z
    { w: 0, c: [[0, 0]] }, { w: 0, c: [[0, 0], [1, 0]] }, { w: 0, c: [[0, 0], [1, 0], [2, 0]] }, { w: 0, c: [[0, 0], [0, 1], [1, 1]] },
  ];
  const turn = c => { const h = Math.max(...c.map(p => p[1])); return c.map(([x, y]) => [h - y, x]); };
  const SHAPES = BASE.map(b => { const r = [b.c]; for (let i = 0; i < 3; i++) r.push(turn(r[i])); return r; });
  // Rotations that look different, used when checking whether a piece still fits
  const UNIQUE = SHAPES.map(rs => { const seen = new Set(); return rs.map((_, i) => i).filter(i => { const k = JSON.stringify([...rs[i]].sort((a, b) => a[1] - b[1] || a[0] - b[0])); return !seen.has(k) && seen.add(k); }); });
  const PICS = {
    plus: '.X./XXX/.X.', ring: 'XXX/X.X/XXX', heart: '.X.X./XXXXX/XXXXX/.XXX./..X..', smile: 'X...X/...../X...X/.XXX.',
    arrow: '..X../.XXX./XXXXX/..X../..X..', stairs: 'X.../XX../XXX./XXXX', diamond: '..X../.X.X./X...X/.X.X./..X..',
    crown: 'X.X.X/XXXXX/XXXXX', house: '..X../.XXX./XXXXX/XX.XX', mushroom: '.XXX./XXXXX/..X../..X..', cross: 'X...X/.X.X./..X../.X.X./X...X',
    fish: 'X..XX./XXXXXX/X..XX.', bolt: '..XX/.XX./XXXX/.XX./XX..', cup: 'X..X/X..X/XXXX/.XX.', tree: '..X../.XXX./.XXX./XXXXX/..X..',
    key: 'XXX.../X.XXXX/XXX..X', bug: 'X..X/.XX./XXXX/XXXX/X..X', wave: 'XX..../.XX.XX/..XXX.', gate: 'XXXXX/X...X/X...X', duck: '.XX../XXX../.XXXX/.XXX.',
  };
  function picCells([name, ox, oy]) { const o = []; PICS[name].split('/').forEach((r, y) => [...r].forEach((ch, x) => ch === 'X' && o.push((y + oy) * N + x + ox))); return o; }
  function rnd(seed, i) { let t = (seed * 7919 + i * 104729 + 0x6D2B79F5) | 0; t = Math.imul(t ^ t >>> 15, t | 1); t ^= t + Math.imul(t ^ t >>> 7, t | 61); return ((t ^ t >>> 14) >>> 0) / 4294967296; }
  const TOTAL = BASE.reduce((s, b) => s + b.w, 0);
  // Piece i of a level is always the same, so a level is a fixed puzzle
  function deal(lv, i) {
    let r = rnd(lv.s, i * 3) * TOTAL, s = 0; while ((r -= BASE[s].w) > 0 && s < 6) s++;
    if (lv.z) s = [7, 8, 8, 9, 10, 10][Math.floor(rnd(lv.s, i * 3) * 6)];
    const want = Object.keys(lv.g.c || {}).map(Number);
    let c = 1 + Math.floor(rnd(lv.s, i * 3 + 1) * lv.n);
    if (want.length && rnd(lv.s, i * 3 + 2) < .22) c = want[i % want.length];
    if (lv.m) { // color match: each piece mixes two colors
      const o = 1 + (c + Math.floor(rnd(lv.s, i * 3 + 4e5) * (lv.n - 1))) % lv.n, mix = ['0011', '0110', '0001', '0101'][Math.floor(rnd(lv.s, i * 3 + 5e5) * 4)];
      return { s, c, q: [...mix].map(k => k === '1' ? o : c), r: Math.floor(rnd(lv.s, i * 3 + 2) * 40) % 4 };
    }
    return { s, c, r: Math.floor(rnd(lv.s, i * 3 + 2) * 40) % 4 };
  }
  const DIRS = [[0, 1], [-1, 0], [0, -1], [1, 0]]; // gravity: 0 down, 1 left, 2 up, 3 right
  // 'drop': a piece falls from where it is let go. 'free': it stays exactly there. One switch, to compare both.
  // match: how many touching tiles pop in color match levels (lv.m). After changing it, rebuild those levels.
  const RULES = { landing: 'drop', match: 4, paintMatch: 5, morePaint: 2 };
  // Recolor levels have lv.q, the number of paints. The board starts full and refills from the top. The refill is a fixed
  // stream per level, so the bot's win proves the level and luck cannot spoil it.
  const tile = (lv, k) => 1 + Math.floor(rnd(lv.s, 7e5 + k) * lv.n);
  // Bonuses by lines cleared at once, or by chain length in color match (for lines, 4 means 4 or more; a chain pays at its 3rd and 4th pop). t: Turn boosts, any: other free boosts
  const BONUS = { lines: { 2: { t: 1, any: 0 }, 3: { t: 0, any: 1 }, 4: { t: 1, any: 1 } }, chain: { 3: { t: 1, any: 0 }, 4: { t: 1, any: 1 } } };
  const loose = v => v && v !== VOID;
  // Every block slides on its own as far as it can in direction d; holes in the board stop it
  function settle(b, f, d) {
    const [dx, dy] = DIRS[d], moves = [];
    for (let a = 0; a < N; a++) {
      let free = N - 1;
      for (let k = N - 1; k >= 0; k--) {
        const at = q => dx ? a * N + (dx > 0 ? q : N - 1 - q) : (dy > 0 ? q : N - 1 - q) * N + a, i = at(k);
        if (b[i] === VOID) free = k - 1;
        else if (b[i]) { const j = at(free--); if (j !== i) { b[j] = b[i]; f[j] = f[i]; b[i] = 0; f[i] = 0; moves.push([i, j]); } }
      }
    }
    return moves;
  }
  function groupAt(b, s) { const seen = new Set([s]), g = [s]; for (const i of g) { const X = i % N; for (const j of [X ? i - 1 : -1, X < 7 ? i + 1 : -1, i - N, i + N]) if (j >= 0 && j < 64 && !seen.has(j) && b[j] === b[s]) { seen.add(j); g.push(j); } } return g.length; }
  function start(lv) {
    const b = new Array(64).fill(0), f = new Array(64).fill(0), d = lv.d || 0;
    if (lv.b) [...lv.b].forEach((ch, i) => { b[i] = ch === '.' ? 0 : ch === '#' ? VOID : ch >= 'a' ? ch.charCodeAt(0) - 96 : ch.charCodeAt(0) - 64 + WRAP; });
    settle(b, f, d); let rf = 0;
    if (lv.q) for (let i = 0; i < 64; i++) { // full, with no group bigger than 3
      do { b[i] = tile(lv, rf++); } while (groupAt(b, i) > 3); f[i] = i % 5 === 2 ? 1 : 0;
    }
    return { q: lv.q || 0, rf, b, f, d, tray: [0, 1, 2].map(i => deal(lv, i)), next: 3, used: 0, streak: 0, l: lv.g.l || 0, c: { ...(lv.g.c || {}) }, w: lv.g.w ? b.filter(v => v > WRAP).length : 0, p: 0, x: lv.g.x || 0, won: false };
  }
  function fits(b, cells, x, y) { for (const [cx, cy] of cells) { const X = x + cx, Y = y + cy; if (X < 0 || Y < 0 || X >= N || Y >= N || b[Y * N + X]) return false; } return true; }
  function land(b, cells, x, y, d) {
    if (!fits(b, cells, x, y)) return null;
    if (RULES.landing === 'drop') while (fits(b, cells, x + DIRS[d][0], y + DIRS[d][1])) { x += DIRS[d][0]; y += DIRS[d][1]; }
    return [x, y];
  }
  // The level is lost when no piece in the tray fits anywhere, counting pieces a Turn boost has freed
  function stuck(st, lv) {
    if (lv && lv.q) return st.q < 1;
    for (const p of st.tray) for (const r of p.u ? UNIQUE[p.s] : [p.r]) for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) if (fits(st.b, SHAPES[p.s][r], x, y)) return false;
    return true;
  }
  function find(lv, b, p) {
    const rows = [], cols = [], groups = [];
    if (!lv.m) for (let a = 0; a < N; a++) {
      let R = 0, C = 0, rv = 0, cv = 0;
      for (let k = 0; k < N; k++) { const p = b[a * N + k], q = b[k * N + a]; if (p === VOID) rv++; else if (p) R++; if (q === VOID) cv++; else if (q) C++; }
      if (R && R + rv === N) rows.push(a);
      if (C && C + cv === N) cols.push(a);
    }
    if (lv.k) {
      const seen = new Uint8Array(64);
      for (let s = 0; s < 64; s++) {
        const v = b[s]; if (!v || v >= VOID || seen[s]) continue;
        const g = [s]; seen[s] = 1;
        for (let h = 0; h < g.length; h++) { const i = g[h], X = i % N; for (const j of [X ? i - 1 : -1, X < 7 ? i + 1 : -1, i - N, i + N]) if (j >= 0 && j < 64 && !seen[j] && b[j] === v) { seen[j] = 1; g.push(j); } }
        if (g.length >= (lv.q ? RULES.paintMatch : lv.m ? RULES.match : GROUP)) groups.push(g);
      }
    }
    const pics = lv.g.p || []; let pic = null;
    if (p < pics.length) { const c = picCells(pics[p]); if (c.every(i => b[i])) pic = c; }
    return { rows, cols, groups, pic, n: rows.length + cols.length + groups.length + (pic ? 1 : 0) };
  }
  const done = (lv, st) => !st.l && !st.w && !st.x && st.p >= (lv.g.p || []).length && Object.values(st.c).every(v => !v);
  // Clear, let everything fall, and repeat while the fall makes new clears. Changes st, returns one entry per wave.
  function resolve(lv, st) {
    const waves = [], b = st.b, f = st.f;
    for (;;) {
      const w = find(lv, b, st.p); if (!w.n) break;
      const hit = new Set(w.pic || []);
      for (const a of w.rows) for (let k = 0; k < N; k++) hit.add(a * N + k);
      for (const a of w.cols) for (let k = 0; k < N; k++) hit.add(k * N + a);
      for (const g of w.groups) for (const i of g) hit.add(i);
      w.popped = []; w.opened = [];
      for (const i of hit) {
        const v = b[i]; if (!loose(v)) continue;
        if (v > WRAP) { b[i] = v - WRAP; w.opened.push(i); if (st.w) st.w--; }
        else { w.popped.push({ i, c: v }); b[i] = 0; f[i] = 0; if (st.c[v]) st.c[v]--; }
      }
      st.l = Math.max(0, st.l - w.rows.length - w.cols.length); if (w.pic) st.p++;
      if (waves.length && st.x) st.x--;
      const many = lv.m ? waves.length + 1 : Math.min(4, w.rows.length + w.cols.length), bonus = BONUS[lv.m ? 'chain' : 'lines'][many]; if (bonus) w.bonus = [...(lv.q ? 'p' : 't').repeat(bonus.t), ...Array.from({ length: bonus.any }, (_, i) => { const k = lv.q ? 'wr' : 'ghs'; return k[(st.used + waves.length + i) % k.length]; })];
      w.left = { l: st.l, c: { ...st.c }, w: st.w, p: st.p, x: st.x }; w.clean = !b.some(loose); w.moves = settle(b, f, st.d);
      if (lv.q) { w.fill = []; for (let x = 0; x < N; x++) { let n = 0; while (n < N && !b[n * N + x]) n++; for (let y = 0; y < n; y++) { const i = y * N + x; b[i] = tile(lv, st.rf++); f[i] = st.rf % 5 ? 0 : 1; w.fill.push([i, b[i], n]); } } }
      waves.push(w); if (st.won = done(lv, st)) if (lv.q) break;
    }
    st.won = done(lv, st);
    return waves;
  }
  const copy = st => ({ ...st, b: st.b.slice(), f: st.f.slice(), c: { ...st.c }, tray: st.tray.slice() });
  // Put tray piece `slot`, turned to r, down at x,y. Only a piece freed by a Turn boost (u) may be turned.
  function place(lv, st, slot, r, x, y) {
    const pc = st.tray[slot], cells = SHAPES[pc.s][r], to = land(st.b, cells, x, y, st.d);
    if (!to || (r !== pc.r && !pc.u)) return null;
    const s2 = copy(st), face = Math.min(1, cells.length - 1), put = cells.map(([cx, cy]) => (to[1] + cy) * N + to[0] + cx);
    put.forEach((i, n) => { s2.b[i] = pc.q ? pc.q[n] : pc.c; s2.f[i] = (pc.q ? 0 : (st.used + 1) * 2) + (n === face); }); // f: which piece a block came from, and whether it has the face
    s2.tray[slot] = deal(lv, s2.next++); s2.used++;
    const crumble = lv.m ? settle(s2.b, s2.f, s2.d) : [], went = new Map(crumble), rest = put.map(i => went.get(i) ?? i); // color match: the piece falls apart
    const waves = resolve(lv, s2); s2.streak = waves.length ? st.streak + 1 : 0;
    let roll = null; // rolling bed: every lv.v pieces the bed turns a quarter and everything slides
    if (lv.v && !s2.won && s2.used % lv.v === 0) { s2.d = (s2.d + 1) % 4; const moves = settle(s2.b, s2.f, s2.d); roll = { d: s2.d, moves, waves: resolve(lv, s2) }; }
    return { st: s2, ev: { roll, put, rest, crumble, colors: pc.q || put.map(() => pc.c), fell: Math.abs(to[0] - x) + Math.abs(to[1] - y), waves } };
  }
  // Recolor levels: paint some tiles, then clear, drop and refill
  function paint(lv, st, cells, c, cost = 1) { const s2 = copy(st), painted = cells.filter(i => s2.b[i] !== c); if (!painted.length || s2.q < cost) return null; for (const i of painted) s2.b[i] = c; s2.q -= cost; s2.used += cost; return { st: s2, ev: { painted, color: c, waves: resolve(lv, s2) } }; }
  const plus = i => { const X = i % N, Y = i >> 3, x = Math.min(6, Math.max(1, X)), y = Math.min(6, Math.max(1, Y)), k = y * N + x; return [k, k - 1, k + 1, k - N, k + N]; }, row = i => Array.from({ length: N }, (_, x) => (i >> 3) * N + x);
  const splash = (lv, st, [i, c]) => paint(lv, st, plus(i), c, 0), roller = (lv, st, [i, c]) => paint(lv, st, row(i), c, 0);
  function morePaint(lv, st) { const s2 = copy(st); s2.q += RULES.morePaint; return { st: s2, ev: { waves: [] } }; }
  // Boosts
  function free(lv, st, i) { const s2 = copy(st); s2.tray[i] = { ...s2.tray[i], u: 1 }; return { st: s2, ev: { waves: [] } }; }
  function gravity(lv, st, d) { const s2 = copy(st); s2.d = d; const moves = settle(s2.b, s2.f, d); return { st: s2, ev: { moves, waves: resolve(lv, s2) } }; }
  function hammer(lv, st, i) { // breaks a 3 by 3 patch
    const s2 = copy(st), broke = [], X = i % N, Y = i >> 3;
    for (let y = Math.max(0, Y - 1); y <= Math.min(7, Y + 1); y++) for (let x = Math.max(0, X - 1); x <= Math.min(7, X + 1); x++) { const j = y * N + x, v = s2.b[j]; if (loose(v)) { const c = v % WRAP; broke.push({ i: j, c }); if (v > WRAP && s2.w) s2.w--; if (s2.c[c]) s2.c[c]--; s2.b[j] = 0; s2.f[j] = 0; } }
    if (!broke.length) return null;
    const moves = settle(s2.b, s2.f, s2.d); return { st: s2, ev: { broke, moves, waves: resolve(lv, s2) } };
  }
  function swap(lv, st) { const s2 = copy(st); s2.tray = [0, 1, 2].map(() => deal(lv, s2.next++)); return { st: s2, ev: { waves: [] } }; }
  root.Engine = { N, GROUP, VOID, WRAP, SHAPES, UNIQUE, PICS, DIRS, RULES, BONUS, picCells, deal, start, fits, land, stuck, find, place, paint, plus, row, splash, roller, morePaint, free, gravity, hammer, swap, rnd };
})(typeof window === 'undefined' ? globalThis : window);
