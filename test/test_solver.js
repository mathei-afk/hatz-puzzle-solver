const { solvePuzzle } = require('../solver.js');

function shuffle(cols, rows, steps) {
  const N = cols * rows;
  const s = Array.from({ length: N }, (_, i) => i);
  let b = N - 1, prev = -1;
  for (let i = 0; i < steps; i++) {
    const opts = [];
    if (b >= cols) opts.push(b - cols);
    if (b < N - cols) opts.push(b + cols);
    if (b % cols) opts.push(b - 1);
    if (b % cols !== cols - 1) opts.push(b + 1);
    const cand = opts.filter((x) => x !== prev);
    const nb = cand[Math.floor(Math.random() * cand.length)];
    s[b] = s[nb]; s[nb] = N - 1; prev = b; b = nb;
  }
  return s;
}

function apply(state, moves, cols, rows) {
  const s = state.slice(); const blankVal = cols * rows - 1;
  let b = s.indexOf(blankVal);
  for (const nb of moves) {
    const d = Math.abs(nb - b);
    if (!(d === cols || (d === 1 && Math.floor(nb / cols) === Math.floor(b / cols)))) throw new Error('mutare ilegală');
    s[b] = s[nb]; s[nb] = blankVal; b = nb;
  }
  return s;
}

// starea reală din pagină (blank = 8):  _ 2 6 / 4 3 1 / 7 8 5  -> valori țintă
const real = [8, 1, 5, 3, 2, 0, 6, 7, 4];
let m = solvePuzzle(real, 3, 3, 8);
console.log('starea din pagină:', m.length, 'mutări', apply(real, m, 3, 3).join('') === '012345678' ? 'OK' : 'GREȘIT');

for (const [cols, rows, n, steps] of [[3, 3, 300, 200], [3, 4, 100, 300]]) {
  let worst = 0, maxMs = 0, total = 0, bad = 0;
  for (let i = 0; i < n; i++) {
    const st = shuffle(cols, rows, steps);
    const t = Date.now();
    const mv = solvePuzzle(st, cols, rows, cols * rows - 1);
    const dt = Date.now() - t;
    maxMs = Math.max(maxMs, dt); total += dt;
    const fin = apply(st, mv, cols, rows);
    if (!fin.every((v, k) => v === k)) bad++;
    worst = Math.max(worst, mv.length);
  }
  console.log(`${cols}×${rows}: ${n} teste, erori=${bad}, mutări max=${worst}, timp mediu=${(total / n).toFixed(1)} ms, max=${maxMs} ms`);
}

// nesolvabil: schimbă două piese
const bad = [1, 0, 2, 3, 4, 5, 6, 7, 8];
console.log('nesolvabil ->', solvePuzzle(bad, 3, 3, 8));
