/*
 * Hatz RCA – Puzzle solver (sliding puzzle 3×3 / 3×4)
 *
 * Mod de folosire: deschide https://hatzrca.ro/puzzle, apasă F12 -> Console,
 * lipește tot fișierul și apasă Enter. Botul citește tabla, calculează
 * soluția cu cele mai puține mutări și apasă singur piesele.
 *
 * După ce a rulat o dată, poți relua cu:  hatzSolve()  sau  hatzSolve({ delay: 250 })
 */

/* ------------------------------------------------------------------ *
 *  1. SOLVER (independent de pagină)                                 *
 * ------------------------------------------------------------------ */

/**
 * @param {number[]} start  starea curentă, rând cu rând. Fiecare valoare e
 *                          "indexul-țintă" al piesei (0..N-1); piesa goală are
 *                          valoarea `blankVal`.
 * @param {number} cols
 * @param {number} rows
 * @param {number} blankVal indexul-țintă al piesei goale (la tine: N-1)
 * @returns {number[]|null} lista pozițiilor (index celulă) pe care se mută
 *                          golul, pas cu pas. null dacă nu are soluție.
 */
function solvePuzzle(start, cols, rows, blankVal) {
  const N = cols * rows;
  if (blankVal === undefined) blankVal = N - 1;
  const s = start.slice();

  // --- solvabilitate (paritatea inversiunilor) ---
  const flat = s.filter((v) => v !== blankVal);
  let inv = 0;
  for (let i = 0; i < flat.length; i++)
    for (let j = i + 1; j < flat.length; j++) if (flat[i] > flat[j]) inv++;
  const blankPos0 = s.indexOf(blankVal);
  const blankRow0 = Math.floor(blankPos0 / cols);
  const blankGoalRow = Math.floor(blankVal / cols);
  let solvable;
  if (cols % 2 === 1) solvable = inv % 2 === 0;
  else solvable = (inv + Math.abs(blankRow0 - blankGoalRow)) % 2 === 0;
  if (!solvable) return null;

  // --- tabele precalculate ---
  const goalRow = new Int8Array(N), goalCol = new Int8Array(N);
  for (let v = 0; v < N; v++) {
    goalRow[v] = Math.floor(v / cols);
    goalCol[v] = v % cols;
  }

  // Euristica: Manhattan + conflict liniar (admisibilă => soluție optimă)
  function heuristic() {
    let h = 0;
    for (let p = 0; p < N; p++) {
      const v = s[p];
      if (v === blankVal) continue;
      h += Math.abs(Math.floor(p / cols) - goalRow[v]) + Math.abs((p % cols) - goalCol[v]);
    }
    // conflicte pe rânduri
    for (let r = 0; r < rows; r++) {
      const line = [];
      for (let c = 0; c < cols; c++) {
        const v = s[r * cols + c];
        if (v !== blankVal && goalRow[v] === r) line.push(goalCol[v]);
      }
      h += 2 * lineConflicts(line);
    }
    // conflicte pe coloane
    for (let c = 0; c < cols; c++) {
      const line = [];
      for (let r = 0; r < rows; r++) {
        const v = s[r * cols + c];
        if (v !== blankVal && goalCol[v] === c) line.push(goalRow[v]);
      }
      h += 2 * lineConflicts(line);
    }
    return h;
  }

  // numărul minim de piese scoase din linie ca să dispară toate conflictele
  function lineConflicts(line) {
    const n = line.length;
    if (n < 2) return 0;
    const cnt = new Array(n).fill(0);
    let total = 0;
    for (let i = 0; i < n; i++)
      for (let j = i + 1; j < n; j++)
        if (line[i] > line[j]) { cnt[i]++; cnt[j]++; total++; }
    let removed = 0;
    while (total > 0) {
      let m = 0;
      for (let i = 1; i < n; i++) if (cnt[i] > cnt[m]) m = i;
      total -= cnt[m];
      for (let j = 0; j < n; j++)
        if (j !== m && cnt[j] > 0 && ((m < j && line[m] > line[j]) || (j < m && line[j] > line[m]))) cnt[j]--;
      cnt[m] = 0;
      removed++;
    }
    return removed;
  }

  // --- IDA* ---
  const FOUND = -1;
  let blank = blankPos0;
  const path = []; // pozițiile succesive ale golului
  const dirs = [-cols, cols, -1, 1];

  function canMove(b, d) {
    if (d === -cols) return b >= cols;
    if (d === cols) return b < N - cols;
    if (d === -1) return b % cols !== 0;
    return b % cols !== cols - 1;
  }

  function search(g, bound, prev) {
    const h = heuristic();
    const f = g + h;
    if (f > bound) return f;
    if (h === 0) return FOUND;
    let min = Infinity;
    for (let k = 0; k < 4; k++) {
      const d = dirs[k];
      if (prev !== null && d === -prev) continue; // nu ne întoarcem
      if (!canMove(blank, d)) continue;
      const nb = blank + d;
      s[blank] = s[nb]; s[nb] = blankVal;
      const old = blank; blank = nb;
      path.push(nb);
      const t = search(g + 1, bound, d);
      if (t === FOUND) return FOUND;
      if (t < min) min = t;
      path.pop();
      blank = old; s[nb] = s[old]; s[old] = blankVal;
    }
    return min;
  }

  let bound = heuristic();
  for (;;) {
    const t = search(0, bound, null);
    if (t === FOUND) return path.slice();
    if (t === Infinity) return null;
    bound = t;
  }
}

/* ------------------------------------------------------------------ *
 *  2. BOT PENTRU PAGINA hatzrca.ro/puzzle                            *
 * ------------------------------------------------------------------ */

function hatzReadBoard() {
  const btns = [...document.querySelectorAll('button[aria-label^="Piesa"], button[aria-label="Loc gol"]')];
  if (!btns.length) throw new Error('Nu am găsit piesele puzzle-ului. Ești pe /puzzle?');

  const first = btns[0].parentElement;
  const cols = Math.round(100 / parseFloat(first.style.width));
  const rows = Math.round(100 / parseFloat(first.style.height));
  const N = cols * rows;

  const cells = new Array(N).fill(null); // cells[poziție] = { btn, goal, blank }
  for (const btn of btns) {
    const w = btn.parentElement;
    const m = /translate\(\s*(-?[\d.]+)%\s*,\s*(-?[\d.]+)%\s*\)/.exec(w.style.transform);
    if (!m) throw new Error('Nu pot citi poziția piesei: ' + w.style.transform);
    const col = Math.round(parseFloat(m[1]) / 100);
    const row = Math.round(parseFloat(m[2]) / 100);

    // locul țintă = poziția din imagine (background-position)
    const bp = /(-?[\d.]+)%\s+(-?[\d.]+)%/.exec(btn.style.backgroundPosition);
    if (!bp) throw new Error('Nu pot citi background-position: ' + btn.style.backgroundPosition);
    const gc = cols > 1 ? Math.round((parseFloat(bp[1]) / 100) * (cols - 1)) : 0;
    const gr = rows > 1 ? Math.round((parseFloat(bp[2]) / 100) * (rows - 1)) : 0;

    cells[row * cols + col] = {
      btn,
      goal: gr * cols + gc,
      blank: btn.getAttribute('aria-label') === 'Loc gol',
    };
  }
  if (cells.some((c) => !c)) throw new Error('Tabla citită e incompletă (animație în curs?).');
  const state = cells.map((c) => c.goal);
  // după victorie jocul "umple" locul gol (apare "Piesa 9"), deci nu mai există piesă goală
  const blankCell = cells.find((c) => c.blank);
  const blankVal = blankCell ? blankCell.goal : N - 1;
  return { cols, rows, N, cells, state, blankVal };
}

function hatzPress(btn) {
  // un singur click = o singură mutare (evenimentele pointer ar număra dublu)
  btn.click();
}

const hatzSleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function hatzSolve(options) {
  const delay = (options && options.delay) || 190; // animația durează 150 ms
  const board = hatzReadBoard();
  const { cols, rows, state, blankVal } = board;
  if (state.every((v, i) => v === i)) { console.log('[Hatz solver] Puzzle-ul e deja rezolvat. Apasă „Amestecă” / „Mai joc o dată”.'); return true; }
  console.log(`[Hatz solver] grila ${cols}×${rows}, stare:`, state.join(','));

  const t0 = performance.now();
  const moves = solvePuzzle(state, cols, rows, blankVal);
  const ms = Math.round(performance.now() - t0);
  if (moves === null) { console.warn('[Hatz solver] Configurația nu are soluție.'); return null; }
  console.log(`[Hatz solver] soluție optimă: ${moves.length} mutări (calculată în ${ms} ms)`);

  for (let i = 0; i < moves.length; i++) {
    const cur = hatzReadBoard();
    const target = cur.cells[moves[i]]; // piesa de pe celula spre care se mută golul
    if (!target || target.blank) throw new Error('Tabla s-a desincronizat la mutarea ' + (i + 1));
    hatzPress(target.btn);
    await hatzSleep(delay);
  }

  const end = hatzReadBoard();
  const ok = end.state.every((v, i) => v === i);
  console.log(ok ? '[Hatz solver] Rezolvat ✔' : '[Hatz solver] Ceva nu a mers, starea finală: ' + end.state.join(','));
  return ok;
}

if (typeof window !== 'undefined') {
  window.hatzSolve = hatzSolve;
  window.hatzSolvePuzzle = solvePuzzle;
  hatzSolve().catch((e) => console.error('[Hatz solver]', e));
}
if (typeof module !== 'undefined') module.exports = { solvePuzzle };
