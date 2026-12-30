import test from 'node:test';
import assert from 'node:assert/strict';
import * as E from '../js/engine.js';
import { WORKOUTS, EXERCISES, MEALS } from '../js/plan.js';

const START = '2027-01-04';
const S = (date, letter, extra = {}) => ({ type: 'strength', date, letter, week: E.programWeek(START, date), items: [], ...extra });
const bench = (date, w, reps, o = {}) => S(date, 'A', { light: o.light, items: [{ slot: 'bench', variant: 'bench-barbell', planned: o.planned ?? reps.length, sets: reps.map(r => ({ w, r })) }] });
const sug = (sessions, light = false) => E.suggest('bench', 'bench-barbell', sessions, light);

test('tarix və həftə sərhədləri', () => {
  assert.equal(E.weekday(START), 0);
  assert.equal(E.rawWeek(START, '2027-01-10'), 1);
  assert.equal(E.rawWeek(START, '2027-01-11'), 2);
  assert.equal(E.rawWeek(START, '2027-03-28'), 12);
  assert.equal(E.rawWeek(START, '2027-03-29'), 13);
  assert.equal(E.programWeek(START, '2026-12-30'), 1);
  assert.equal(E.addDays('2027-02-28', 1), '2027-03-01');
});

test('bütün 12 həftə: buraxılış olmasa PDF cədvəli alınır', () => {
  const sessions = [];
  for (let i = 0; i < 84; i++) {
    const date = E.addDays(START, i), wd = i % 7, odd = Math.floor(i / 7) % 2 === 0;
    const p = E.dayPlan(START, date, sessions);
    const want = [odd ? 'A' : 'B', null, odd ? 'B' : 'A', null, odd ? 'A' : 'B', null, null][wd];
    if (want) { assert.equal(p.kind, 'strength', date); assert.equal(p.letter, want, date); sessions.push(S(date, p.letter)); }
    else { assert.equal(p.kind, { 1: 'cardio', 3: 'walk', 5: 'cardio', 6: 'rest' }[wd], date); assert.equal(p.makeup, false, date); }
  }
  assert.equal(sessions.length, 36);
});

test('buraxılmış məşq: sıra davam edir, 1 gün fasilə qalır', () => {
  assert.equal(E.dayPlan(START, '2027-01-05', []).makeup, true);
  const s = [S('2027-01-05', 'A')];
  const wed = E.dayPlan(START, '2027-01-06', s);
  assert.equal(wed.blocked, true);
  const thu = E.dayPlan(START, '2027-01-07', s);
  assert.equal(thu.makeup, true);
  assert.equal(thu.letter, 'B');
  assert.equal(E.dayPlan(START, '2027-01-01', []).makeup, false);
});

test('həftə görünüşü', () => {
  const v = E.weekView(START, '2027-01-06', [S('2027-01-04', 'A')]);
  assert.deepEqual(v.filter(d => d.kind === 'strength').map(d => [d.letter, d.state]), [['A', 'done'], ['B', 'planned'], ['A', 'planned']]);
  assert.equal(v[1].state, 'missed');
  assert.equal(E.weekView(START, '2026-12-30', [])[0].date, START);
});

test('set sayı mərhələyə görə', () => {
  const total = (l, w, r) => WORKOUTS[l].reduce((n, s, i) => n + E.setsFor(s, i, w, r), 0);
  assert.equal(total('A', 1), 14);
  assert.equal(total('A', 3), 19);
  assert.equal(total('B', 3), 20);
  assert.equal(E.setsFor('squat', 0, 7), 2);
  assert.equal(E.setsFor('lateral', 4, 7), 1);
  assert.equal(total('A', 8), 19);
  assert.equal(total('A', 9), 23);
  assert.equal(total('B', 12), 24);
  assert.equal(E.setsFor('squat', 0, 10, true), 2);
});

test('çəki artımı: yalnız bütün setlər yuxarı həddə olanda', () => {
  assert.equal(sug([]).weight, null);
  assert.equal(sug([bench('2027-01-18', 40, [10, 10, 10])]).weight, 42.5);
  assert.equal(sug([bench('2027-01-18', 40, [10, 10, 9])]).weight, 40);
  assert.equal(sug([bench('2027-01-18', 40, [10, 10], { planned: 3 })]).weight, 40);
  const mixed = bench('2027-01-18', 40, [10, 10, 10]); mixed.items[0].sets[2].w = 35;
  assert.equal(sug([mixed]).weight, 40);
});

test('dayanma: 3 məşq irəliləmə yoxdursa 10% azalır', () => {
  const three = [bench('2027-01-18', 40, [8, 8, 7]), bench('2027-01-22', 40, [8, 7, 7]), bench('2027-01-27', 40, [8, 8, 7])];
  assert.deepEqual([sug(three).weight, sug(three).reason], [35, 'cut']);
  three[2] = bench('2027-01-27', 40, [9, 8, 7]);
  assert.equal(sug(three).reason, 'hold');
  const learning = [bench('2027-01-04', 40, [8, 8]), bench('2027-01-08', 40, [8, 8]), bench('2027-01-18', 40, [8, 8, 8])];
  assert.equal(sug(learning).reason, 'hold');
});

test('yüngül həftə: eyni çəki, sonra əvvəlkinə qayıdış', () => {
  const s = [bench('2027-02-12', 50, [10, 10, 10])];
  assert.deepEqual([sug(s, true).weight, sug(s, true).reason], [50, 'light']);
  s.push(bench('2027-02-15', 50, [10, 10], { light: true }));
  assert.deepEqual([sug(s).weight, sug(s).reason], [50, 'return']);
  s.push(bench('2027-02-24', 50, [10, 10, 10]));
  assert.equal(sug(s).weight, 52.5);
});

test('plank 45 saniyədən sonra 5 saniyə artır', () => {
  const p = (date, r) => S(date, 'A', { items: [{ slot: 'plank', variant: 'plank', planned: 3, sets: r.map(x => ({ w: 0, r: x })) }] });
  assert.equal(E.suggest('plank', 'plank', [p('2027-01-18', [45, 45, 40])]).hi, 45);
  const a = E.suggest('plank', 'plank', [p('2027-01-18', [45, 45, 45])]);
  assert.deepEqual([a.lo, a.hi, a.reason], [45, 50, 'up']);
  const b = E.suggest('plank', 'plank', [p('2027-01-18', [45, 45, 45]), p('2027-01-22', [45, 40, 40])]);
  assert.deepEqual([b.hi, b.reason], [50, 'hold']);
});

test('isinmə 50% və 75%', () => {
  assert.deepEqual(E.warmup(40, 2.5), [{ w: 20, r: 8 }, { w: 30, r: 4 }]);
  assert.deepEqual(E.warmup(null, 2.5), []);
});

// Həftədə 3 çəkilmə, 4 həftə
const logOf = (weights, waists = []) => {
  const log = {};
  weights.forEach((w, i) => [0, 2, 4].forEach(d => { log[E.addDays(START, i * 7 + d)] = { weight: w }; }));
  waists.forEach((w, i) => { log[E.addDays(START, i * 7)].waist = w; });
  return log;
};
const adv = (log, o = {}) => E.advise({ log, sessions: [], today: '2027-01-22', kcal: 2300, ...o });

test('nəticə məsləhətləri PDF cədvəlinə uyğundur', () => {
  assert.equal(adv({}).code, 'need-weight');
  assert.equal(adv(logOf([80, 79.5, 79])).code, 'on-track');
  assert.deepEqual([adv(logOf([80, 79, 78])).code, adv(logOf([80, 79, 78])).kcal], ['raise', 2450]);
  assert.equal(adv(logOf([80, 80, 80])).code, 'need-waist');
  assert.equal(adv(logOf([80, 80, 80], [90, 90, 90])).kcal, 2150);
  assert.equal(adv(logOf([80, 80, 80], [90, 89, 88])).code, 'recomp');
  assert.equal(adv(logOf([80, 80, 80], [90, 90, 90]), { kcal: 2100 }).code, 'floor');
  assert.equal(adv(logOf([80, 80, 80], [90, 90, 90]), { kcalChangedAt: '2027-01-18' }).code, 'wait');
});

test('güc düşəndə yorğunluq sualı çıxır', () => {
  const day = (date, k) => S(date, 'A', { items: ['a', 'b', 'c'].map(v => ({ variant: v, sets: [{ w: 50 * k, r: 10 }] })) });
  assert.equal(E.strengthTrend([day('2027-01-20', 1), day('2027-02-05', 0.9)], '2027-02-08'), 'down');
  assert.equal(E.strengthTrend([day('2027-01-20', 1), day('2027-02-05', 1.05)], '2027-02-08'), 'up');
  assert.equal(E.strengthTrend([], '2027-02-08'), null);
});

test('vergüllü rəqəm və məlumat bütövlüyü', () => {
  assert.equal(E.parseNum('72,5'), 72.5);
  assert.equal(E.parseNum(''), null);
  assert.equal(E.parseNum('abc'), null);
  for (const l of 'AB') for (const s of WORKOUTS[l]) assert.ok(EXERCISES[s], s);
  assert.equal(MEALS.reduce((a, m) => a + m.kcal, 0), 2250);
  assert.equal(MEALS.reduce((a, m) => a + m.protein, 0), 157);
});
