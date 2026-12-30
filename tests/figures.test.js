import test from 'node:test';
import assert from 'node:assert/strict';
globalThis.matchMedia ||= () => ({ matches: false });
const { EXERCISES } = await import('../js/exercises.js');
const { FIGURES, between, visual, thumb, phase } = await import('../js/figures.js');
const all = Object.values(EXERCISES).flatMap(e => e.variants);
const d = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);

test('hər hərəkətin öz vizualı var', () => {
  for (const v of all) { assert.ok(FIGURES[v.id], v.id); assert.ok(!/NaN|undefined/.test(visual(v) + thumb(v.id)), v.id); }
  assert.deepEqual(Object.keys(FIGURES).filter(id => !all.some(v => v.id === id)), []);
});
test('bədən nisbətləri real qalır, fiqur çərçivədən çıxmır', () => {
  const bad = [];
  for (const [id, f] of Object.entries(FIGURES)) {
    const flat = f.front || ['clamshell', 'side-plank'].includes(id); // öndən baxışda dərinlik qısalır
    for (const t of f.e ? [0, .25, .5, .75, 1] : [0]) {
      const q = f.e ? between(f, t) : f.s;
      for (const [j, [x, y]] of Object.entries(q)) if (x < 0 || x > 100 || y < -8 || y > 93) bad.push(`${id}@${t} ${j} çöldə ${x.toFixed()},${y.toFixed()}`);
      if (flat) continue;
      for (const [a, b, lo, hi] of [['n', 'e', 9.5, 19.5], ['e', 'a', 9, 22.5], ['n', 'p', 20, 34], ['p', 'k', 14, 28.5], ['k', 'f', 13, 28.5], ['h', 'n', 8, 14], ['p', 'k2', 14, 28.5], ['k2', 'f2', 13, 28.5]])
        if (q[a] && q[b] && (d(q[a], q[b]) < lo || d(q[a], q[b]) > hi)) bad.push(`${id}@${t} ${a}-${b} ${d(q[a], q[b]).toFixed(1)}`);
    }
  }
  assert.deepEqual(bad, []);
});
test('canlandırma başlanğıcdan sona gedib qayıdır', () => { assert.equal(phase(0), 0); assert.equal(phase(2200), 1); assert.ok(phase(4390) < .01); });
