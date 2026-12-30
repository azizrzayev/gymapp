import test from 'node:test';
import assert from 'node:assert/strict';
import { EXERCISES, GROUPS, WORKOUTS, CUES } from '../js/plan.js';
import * as E from '../js/engine.js';
import * as S from '../js/store.js';

const all = Object.entries(EXERCISES).flatMap(([slot, ex]) => ex.variants.map(v => ({ slot, ex, v })));
const ses = (id, date, slot, variant, sets, week = 4) => ({ id, type: 'strength', date, letter: 'A', week, light: false, minutes: 60, items: [{ slot, variant, planned: sets.length, sets: sets.map(([w, r]) => ({ w, r })) }] });

test('kitabxana: id və adlar təkrarlanmır, sahələr doludur', () => {
  assert.ok(all.length >= 120, `${all.length}`);
  for (const f of ['id', 'name', 'en']) assert.equal(new Set(all.map(x => x.v[f])).size, all.length, f);
  for (const { ex, v } of all) { assert.ok(v.tip && v.equip && v.inc > 0, v.id); assert.ok(GROUPS[ex.group] && ex.title && CUES[ex.cue], v.id); assert.ok((v.lo || ex.lo) < (v.hi || ex.hi), v.id); }
  for (const g of Object.keys(GROUPS)) assert.ok(all.some(x => x.ex.group === g), g);
  for (const s of Object.values(WORKOUTS).flat()) assert.ok(!EXERCISES[s].extra && EXERCISES[s].variants.length >= 5, s);
});
test('geniş həcm: əsas əzələlər 3-cü həftədən 10+ set, yüngül həftə dəyişmir', () => {
  const weekly = w => { const n = {}; for (const l of 'AB') WORKOUTS[l].forEach((s, i) => { const g = { squat: 'quads', legpress: 'quads', rdl: 'hams', legcurl: 'hams', bench: 'chest', incline: 'chest', row: 'back', pulldown: 'back' }[s]; if (g) n[g] = (n[g] || 0) + 1.5 * E.setsFor(s, i, w, false, true); }); return n; };
  for (const w of [3, 6, 8, 9, 12]) for (const [g, n] of Object.entries(weekly(w))) assert.ok(n >= 10 && n <= 20, `${w} ${g} ${n}`);
  assert.equal(E.setsFor('squat', 0, 7, false, true), 2);
  for (const l of 'AB') { assert.ok(E.estimateMinutes(l, 1, false, true) >= 55); assert.ok(E.estimateMinutes(l, 12, false, true) <= 90); }
});
test('çəkisiz hərəkətdə təkrar artır, çəki əlavə olunanda adi qayda işləyir', () => {
  const g = E.suggest('bench', 'pushup', [ses(1, '2027-01-20', 'bench', 'pushup', [[0, 15], [0, 15], [0, 16]])], false);
  assert.deepEqual([g.reason, g.weight, g.lo, g.hi], ['reps', 0, 15, 17]);
  assert.equal(E.suggest('bench', 'pushup', [ses(1, '2027-01-20', 'bench', 'pushup', [[0, 9], [0, 8], [0, 8]])], false).reason, 'hold');
  assert.equal(E.suggest('pulldown', 'pullup', [ses(1, '2027-01-20', 'pulldown', 'pullup', [[5, 10], [5, 10]])], false).weight, 7.5);
  const s = [ses(1, '2027-01-18', 'bench', 'pushup', [[0, 10]]), ses(2, '2027-01-20', 'bench', 'pushup', [[0, 12]])];
  assert.equal(E.strengthPRs(s[1], s)[0].r, 12);
});
test('hər variant üçün tarixçə ayrıdır', () => {
  const s = [ses(1, '2027-01-18', 'bench', 'bench-barbell', [[60, 10]])];
  assert.equal(E.suggest('bench', 'chest-press', s, false).weight, null);
});
test('köhnə qeydlər itmir, seçim və həcm nüsxədən keçir', () => {
  const o = S.sanitize({ version: 1, sessions: [], notes: { squat: 'köhnə', row: 'r', 'face-pull': 'yeni', x: 'zibil' }, settings: { variants: { squat: 'barbell-squat', bench: 'yoxdur' }, volume: 'pdf' } });
  assert.deepEqual(o.notes, { 'barbell-squat': 'köhnə', row: 'r', 'face-pull': 'yeni' });
  assert.deepEqual(o.settings.variants, { squat: 'barbell-squat' });
  assert.equal(o.settings.volume, 'pdf');
});
