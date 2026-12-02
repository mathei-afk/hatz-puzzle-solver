# Hatz Puzzle Solver

Solver automat pentru jocul **Puzzle Hatz** de pe [hatzrca.ro/puzzle](https://hatzrca.ro/puzzle) (sliding puzzle / 8-puzzle), în variantele **3×3** și **3×4**.

Scriptul citește tabla direct din pagină, calculează soluția cu **cel mai mic număr posibil de mutări** și apasă singur piesele.

## Utilizare

1. Deschide <https://hatzrca.ro/puzzle>.
2. Apasă `F12` și deschide tab-ul **Console** (dacă Chrome nu permite lipirea, scrie întâi `allow pasting`).
3. Lipește tot conținutul din [`solver.js`](solver.js) și apasă Enter.
4. Pentru o rundă nouă: apasă „Amestecă” / „Mai joc o dată”, apoi rulează în consolă `hatzSolve()`.
   Pentru viteză mai mică: `hatzSolve({ delay: 400 })` (implicit 190 ms între mutări).

## Cum funcționează

**Citirea jocului** – fiecare piesă e un `<button>` cu:
- poziția curentă în `transform: translate(col%, rând%)` a elementului părinte;
- poziția țintă în `background-position` (0% / 50% / 100% etc.);
- piesa goală are `aria-label="Loc gol"` (după victorie apare „Piesa 9”).

Dimensiunea grilei se deduce din lățimea/înălțimea relativă a unei piese.

**Rezolvarea** – algoritm **IDA\*** cu euristică **Manhattan + conflict liniar** (admisibilă, deci soluția e optimă). Înainte se verifică paritatea inversiunilor, ca să se detecteze configurațiile nerezolvabile.

**Execuția** – pentru fiecare mutare se re-citește tabla și se apasă (`click()`) piesa de pe celula spre care trebuie să se mute golul, cu o pauză pentru animația de 150 ms.

## Performanță

| Grilă | Mutări maxime observate | Timp mediu | Cel mai lent caz |
|-------|-------------------------|------------|------------------|
| 3×3   | 30 (max teoretic 31)    | < 1 ms     | ~15 ms           |
| 3×4   | 46                      | ~40-70 ms  | ~1.5 s           |

## Teste

```bash
node test/test_solver.js
```

Rezolvă amestecări aleatorii și verifică legalitatea mutărilor, starea finală și cazul nerezolvabil.

## Notă

Proiect de învățare/demonstrație pentru algoritmi de căutare. Nu este afiliat cu Hatz RCA. Dacă jocul are clasament sau premii, nu folosi scriptul pentru scoruri trimise ca și cum ar fi jucate manual.

## Licență

MIT
