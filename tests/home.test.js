import test from 'node:test';
import assert from 'node:assert/strict';
globalThis.matchMedia ||= () => ({ matches: false });
globalThis.document ||= { querySelectorAll: () => [], querySelector: () => null, addEventListener() {}, createElement: () => ({ setAttribute() {}, addEventListener() {}, append() {} }), body: { append() {} } };
import { EXERCISES, WORKOUTS } from '../js/plan.js';
import * as H from '../js/home.js';
import * as S from '../js/store.js';
const gears = [{}, { bar: true }, { dip: true }, { bar: true, dip: true }];

test('ev məşqi: hər hərəkət tapılır, çəkisizdir, seçilməyən alət tələb etmir, təkrarlanmır', () => {
  for (const L of 'AB') for (const g of gears) {
    const w = H.homeWorkout(L, g);
    assert.equal(w.length, WORKOUTS[L].length);
    assert.equal(new Set(w.map(o => o.slot)).size, w.length);
    for (const o of w) assert.ok(H.fitsHome(H.homeVariant(o), g), L + JSON.stringify(g) + o.key);
  }
  for (const plan of Object.keys(H.HOME)) for (const g of gears) for (const o of H.homeOptions(plan, g)) assert.ok(H.homeVariant(o) && H.fitsHome(H.homeVariant(o), g), plan + o.key);
});
test('istənilən seçim kombinasiyasında bir hərəkət növü iki dəfə düşmür', () => {
  const g = { bar: true, dip: true };
  for (const L of 'AB') for (const a of WORKOUTS[L]) for (const b of WORKOUTS[L]) if (a < b) for (const x of H.homeOptions(a, g)) for (const y of H.homeOptions(b, g)) assert.notEqual(x.slot, y.slot, `${a}:${x.key} ${b}:${y.key}`);
});
test('alət götürüləndə seçim evdə mümkün olana qayıdır, nüsxə təmizlənir', () => {
  assert.equal(H.homeItem('pulldown', { bar: true, picks: { pulldown: 'pulldown/chinup' } }).id, 'chinup');
  assert.equal(H.homeItem('pulldown', { bar: false, picks: { pulldown: 'pulldown/chinup' } }).id, 'prone-pulldown');
  const o = S.sanitize({ version: 1, sessions: [{ id: 1, type: 'strength', date: '2026-12-30', letter: 'A', minutes: 40, week: 1, place: 'home', items: [] }], settings: { home: { bar: true, dip: 'x', picks: { squat: 'squat/pause-squat', bench: 'zibil' } } } });
  assert.deepEqual(o.settings.home, { bar: true, dip: false, picks: { squat: 'squat/pause-squat' } });
  assert.equal(o.sessions[0].place, 'home');
});
test('addım sayı oxunur, başqa mətn qəbul olunmur', async () => {
  const { parseSteps } = await import('../js/steps.js');
  for (const [a, b] of [['8234', 8234], ['8 234', 8234], ['8,234', 8234], ['8.234', 8234], ['12\u00a0045 steps', 12045], ['8234.6', 8235], ['0', 0], ['+994501234567', null], ['994501234567', null], ['salam', null], ['', null], ['2026-12-30', null], ['999999', null]]) assert.equal(parseSteps(a), b, a);
});
