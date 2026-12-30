import test from 'node:test';
import assert from 'node:assert/strict';
import * as E from '../js/engine.js';
import * as N from '../js/insight.js';

const T = '2027-03-07', ago = n => E.addDays(T, -n); // bazar
let id = 1;
const lift = (n, w, o = {}) => ({ id: id++, type: 'strength', date: ago(n), letter: 'A', week: 5, light: false, ...o,
  items: [{ slot: 'bench', variant: 'bench-barbell', planned: 3, sets: [1, 2, 3].map(() => ({ w, r: 8 })) }, { slot: 'row', variant: 'row', planned: 3, sets: [1, 2, 3].map(() => ({ w, r: 10 })) }] });
const run = (n, pace) => ({ id: id++, type: 'cardio', kind: 'run', date: ago(n), minutes: 25, dist: 5000, sec: pace * 5 });
const flatLog = () => Object.fromEntries(Array.from({ length: 28 }, (_, i) => [ago(i), { weight: 78 }]));
const sig = o => N.signal({ log: {}, sessions: [], today: T, ...o });

test('günün pozu: B.e ön, Ç yan, C arxa, sonra buraxılan', () => {
  assert.deepEqual([0, 2, 4].map(d => N.poseFor(E.addDays('2027-03-01', d), [])), ['front', 'side', 'back']);
  assert.equal(N.poseFor('2027-03-02', []), 'front');
  assert.equal(N.poseFor('2027-03-06', [{ pose: 'back', date: '2027-03-05' }]), 'side');
});

test('müqayisə cütü: eyni poz, pəncərəyə ən yaxın', () => {
  const p = [[1, 90], [2, 31], [3, 15], [4, 0]].map(([i, n]) => ({ id: i, date: ago(n), pose: 'front' })).concat({ id: 9, date: ago(14), pose: 'side' });
  const ids = d => N.pickPair(p, 'front', d).map(x => x.id);
  assert.deepEqual([ids(14), ids(30), ids(90), ids(0)], [[3, 4], [2, 4], [1, 4], [1, 4]]);
  assert.equal(N.pickPair(p, 'side', 14), null);
});

test('yorğunluq: son iki qeyddə yuxu ≤ 2', () => {
  assert.equal(sig({ log: { [T]: { sleepQ: 2 }, [ago(1)]: { sleepQ: 1 } } }), 'fatigue');
  assert.equal(sig({ log: { [T]: { sleepQ: 2 }, [ago(1)]: { sleepQ: 3 } } }), null);
  assert.equal(sig({ log: { [T]: { sleepQ: 2 } } }), null);
});

test('su: şişkinlik 4–5 və bir gündə +0,8 kq', () => {
  const log = (b, w) => ({ [T]: { bloat: b, weight: w }, [ago(1)]: { weight: 78 } });
  assert.equal(sig({ log: log(4, 78.8) }), 'water');
  assert.equal(sig({ log: log(3, 78.8) }), null);
  assert.equal(sig({ log: log(5, 78.5) }), null);
});

test('rekompozisiya: çəki sabit, həcm +8%, rəy istifadəçidən', () => {
  const sessions = [30, 26, 23].map(n => lift(n, 40)).concat([12, 8, 3].map(n => lift(n, 44)));
  const verdicts = v => [{ date: ago(1), v }];
  assert.equal(sig({ log: flatLog(), sessions, verdicts: verdicts('better') }), 'recomp');
  assert.equal(sig({ log: flatLog(), sessions }), 'recomp-ask');
  assert.equal(sig({ log: flatLog(), sessions, verdicts: verdicts('same') }), null);
  assert.equal(sig({ log: flatLog(), sessions: sessions.slice(0, 3), verdicts: verdicts('better') }), null);
});

test('durğunluq: foto, həcm və temp üçü də dəyişmir', () => {
  const sessions = [50, 40, 32, 20, 10, 3].map(n => lift(n, 40)).concat([45, 35, 15, 5].map(n => run(n, 330)));
  const verdicts = [{ date: ago(1), v: 'same' }];
  assert.equal(sig({ sessions, verdicts }), 'stall');
  assert.equal(sig({ sessions, verdicts: [{ date: ago(1), v: 'unsure' }] }), null);
  assert.equal(sig({ sessions: sessions.filter(s => s.type === 'strength'), verdicts }), null);
});

test('həftəlik yekun və nişanlar', () => {
  const monday = E.mondayOf(T), a = lift(10, 40), b = lift(4, 42.5), sessions = [a, run(9, 340), b, run(3, 328)];
  const log = { [ago(9)]: { weight: 78.4 }, [ago(2)]: { weight: 78 } };
  const w = N.weekSummary({ monday, log, sessions, today: T });
  assert.ok(Math.abs(w.weight + 0.4) < 1e-9);
  assert.equal(Math.round(w.pace), -12);
  assert.equal(w.prs, 2);
  assert.equal(w.state, 'works');
  assert.equal(N.weekSummary({ monday, log: { ...log, [T]: { sleepQ: 1 } }, sessions, today: T }).next, 'recover');
  assert.equal(N.weekSummary({ monday, log: {}, sessions: [], today: T }).state, 'empty');
  assert.equal(N.badges(b.date, sessions)[0].up, 2.5);
  assert.equal(N.avg7({ [T]: { weight: 79 }, [ago(6)]: { weight: 77 }, [ago(7)]: { weight: 10 } }, T), 78);
});
