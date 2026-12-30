import test from 'node:test';
import assert from 'node:assert/strict';
globalThis.matchMedia ||= () => ({ matches: false });
const { EXERCISES } = await import('../js/exercises.js');
const { FIGURES, between, parts, lift, groupFor } = await import('../js/figures.js');
const all = Object.values(EXERCISES).flatMap(e => e.variants);
const d = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);

test('hər hərəkətin öz vizualı var', () => {
  for (const v of all) { assert.ok(FIGURES[v.id], v.id); for (const t of [0, .3, 1]) for (const p of parts(between(FIGURES[v.id], t), FIGURES[v.id], groupFor(v.id))) assert.ok([...p.a, ...p.b, ...p.r, p.sx].every(Number.isFinite), v.id); }
  assert.deepEqual(Object.keys(FIGURES).filter(id => !all.some(v => v.id === id)), []);
});
test('bədən nisbətləri real qalır, fiqur çərçivədən çıxmır', () => {
  const bad = [];
  for (const [id, f] of Object.entries(FIGURES)) {
    const flat = f.d3;
    for (const t of f.e ? [0, .25, .5, .75, 1] : [0]) {
      const q = f.e ? between(f, t) : f.s;
      for (const [j, v] of Object.entries(q)) { if (!Array.isArray(v)) continue; const [x, y] = v; if (x < 0 || x > 100 || y < -8 || y > 93) bad.push(`${id}@${t} ${j} çöldə ${x.toFixed()},${y.toFixed()}`); }
      if (flat) { const J = lift(q, f); for (const i of [0, 1]) for (const [n, a, b, lo, hi] of [['qol', J.S[i], J.E[i], 8, 21], ['said', J.E[i], J.A[i], 9, 23], ['bud', J.H[i], J.K[i], 13, 24], ['baldır', J.K[i], J.F[i], 12, 25]]) { const l = Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]); if (l < lo || l > hi) bad.push(`${id}@${t} ${n}${i} ${l.toFixed(1)}`); } }
      if (flat) continue;
      for (const [a, b, lo, hi] of [['n', 'e', 9.5, 19.5], ['e', 'a', 9, 22.5], ['n', 'p', 20, 34], ['p', 'k', 14, 28.5], ['k', 'f', 13, 28.5], ['h', 'n', 8, 14], ['p', 'k2', 14, 28.5], ['k2', 'f2', 13, 28.5]])
        if (q[a] && q[b] && (d(q[a], q[b]) < lo || d(q[a], q[b]) > hi)) bad.push(`${id}@${t} ${a}-${b} ${d(q[a], q[b]).toFixed(1)}`);
    }
  }
  assert.deepEqual(bad, []);
});
test('işləyən əzələ hər hərəkətdə rənglənir', () => { for (const v of all) assert.ok(parts(FIGURES[v.id].s, FIGURES[v.id], groupFor(v.id)).some(p => p.hi), v.id); });
