import test from 'node:test';
import assert from 'node:assert/strict';
import * as E from '../js/engine.js';
import * as S from '../js/store.js';
import { EXERCISES } from '../js/exercises.js';
globalThis.matchMedia ||= () => ({ matches: false });
globalThis.document ||= { querySelectorAll: () => [], addEventListener() {}, documentElement: {} };
for (const n of ['IntersectionObserver', 'MutationObserver']) globalThis[n] ||= class { observe() {} };
const { MISTAKES, OWN } = await import('../js/form.js');
const s = (id, date, letter) => ({ id, type: 'strength', date, letter, minutes: 60, items: [] });

test('proqram istənilən gündən başlayır: hər 7 gündə 3 güc, A və B növbə ilə', () => {
  for (let k = 0; k < 7; k++) {
    const start = E.addDays('2026-12-28', k), f = E.forecast(start, start, [], [], 84, true);
    for (let w = 0; w < 12; w++) { const c = f.slice(w * 7, w * 7 + 7); assert.equal(c.filter(d => d.kind === 'strength').length, 3); assert.equal(c.filter(d => d.kind === 'cardio').length, 2); assert.ok(c.every(d => E.programWeek(start, d.date) === w + 1)); }
    const L = f.filter(d => d.kind === 'strength').map(d => d.letter);
    assert.ok(L.every((l, i) => l === 'AB'[i % 2]), start);
  }
});
test('başlamazdan əvvəlki günlər buraxılmış sayılmır', () => {
  const start = '2026-12-30', v = E.weekView(start, start, []);
  assert.deepEqual(v.slice(0, 3).map(d => d.state), ['before', 'before', 'planned']);
  assert.equal(v[2].letter, 'A');
  assert.equal(E.dayPlan('2026-12-31', '2026-12-31', []).makeup, false);
  assert.deepEqual(Object.values(E.streakInfo({ start, today: start, sessions: [] }).days), []);
  assert.equal(E.streakInfo({ start, today: start, sessions: [s(1, start, 'A')] }).count, 1);
});
test('buraxılan məşqdən sonra sıra sürüşür, plan təqvimi günlə üst-üstə düşür', () => {
  const start = '2026-12-30', all = [s(1, start, 'A')], today = '2027-01-04'; // cümə buraxılıb
  const f = E.forecast(start, today, all, [], 14, true);
  assert.deepEqual(f.filter(d => d.kind === 'strength').map(d => [d.letter, d.state]), [['A', 'done'], [null, 'missed'], ['B', 'planned'], ['A', 'planned'], ['B', 'planned'], ['A', 'planned']]);
  assert.equal(E.dayPlan(start, today, all).letter, f.find(d => d.date === today).letter);
});
test('qeydiyyat nüsxədə qalır, gündəlik pəncərə işarəsi qalmır', () => {
  Object.assign(S.state.settings, { joined: '2026-12-30', start: '2026-12-30', name: 'Ad', surname: 'Soyad', age: 20, email: 'a@b.co' }); S.state.greeted = '2026-12-30';
  const o = S.parseBackup(S.exportBackup([])).state;
  assert.deepEqual([o.settings.joined, o.settings.start, o.settings.surname, o.settings.age, o.settings.email, o.greeted], ['2026-12-30', '2026-12-30', 'Soyad', 20, 'a@b.co', null]);
});
test('pauza məşqin vaxtına düşmür', () => {
  const m = 60000;
  assert.equal(E.workedMs({ startedAt: 0 }, 10 * m), 10 * m);
  assert.equal(E.workedMs({ startedAt: 0, pausedAt: 10 * m }, 99 * m), 10 * m);
  assert.equal(E.workedMs({ startedAt: 0, pausedAt: null, pausedMs: 30 * m }, 50 * m), 20 * m);
});
test('hər hərəkət növünün səhv siyahısı var', () => {
  for (const k of Object.keys(EXERCISES)) assert.equal(MISTAKES[k]?.length, 2, k);
  const ids = Object.values(EXERCISES).flatMap(e => e.variants.map(v => v.id));
  for (const k of Object.keys(OWN)) assert.ok(ids.includes(k), k);
});
