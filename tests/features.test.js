import test from 'node:test';
import assert from 'node:assert/strict';
import * as E from '../js/engine.js';
import * as G from '../js/geo.js';
import { SCHEDULE } from '../js/plan.js';
import { WORDS, pickWord } from '../js/words.js';
import { sanitize } from '../js/store.js';

const START = '2027-01-04', day = n => E.addDays(START, n);
let id = 1;
const str = (n, letter = 'A') => ({ id: id++, type: 'strength', date: day(n), letter, items: [] });
const car = (n, minutes = 30) => ({ id: id++, type: 'cardio', date: day(n), minutes });
const mob = n => ({ id: id++, type: 'mobility', date: day(n), minutes: 10 });
const streak = (sessions, n, freezePerMonth = 2) => E.streakInfo({ start: START, today: day(n), sessions, freezePerMonth });

test('seriya: plan günləri artırır, bərpa günü qırmır', () => {
  const s = [str(0), car(1), str(2)];
  assert.equal(streak(s, 2).count, 3);
  assert.equal(streak(s, 3).count, 3);
  assert.equal(streak([...s, mob(3)], 3).count, 4);
  assert.equal(streak(s, 4).count, 3, 'bu gün hələ bitməyib');
  assert.equal(streak([car(0, 3)], 0).count, 0, 'qısa kardio planı bağlamır');
});

test('Freeze özü işlənir, haqq bitəndə seriya sıfırlanır', () => {
  const s = [str(0)];
  const a = streak(s, 2);
  assert.deepEqual([a.count, a.freezesLeft, a.days[day(1)]], [1, 1, 'freeze']);
  const b = streak(s, 6);
  assert.deepEqual([b.count, b.freezesLeft, b.days[day(4)]], [0, 0, 'missed']);
  assert.equal(streak(s, 2, 1).freezesLeft, 0);
});

test('günləri dəyişmək: iki güc məşqi yan-yana olmur, keçmiş dəyişmir', () => {
  assert.equal(E.validDays(SCHEDULE), true);
  const swapped = [...SCHEDULE]; [swapped[4], swapped[5]] = [swapped[5], swapped[4]];
  assert.equal(E.validDays(swapped), true);
  const bad = [...SCHEDULE]; [bad[0], bad[1]] = [bad[1], bad[0]];
  assert.equal(E.validDays(bad), false);
  const wrap = [...SCHEDULE]; [wrap[4], wrap[6]] = [wrap[6], wrap[4]];
  assert.equal(E.validDays(wrap), false);
  const sched = [{ from: day(7), days: swapped }];
  assert.equal(E.kindOn(day(4), sched), 'strength');
  assert.equal(E.kindOn(day(11), sched), 'cardio');
});

test('rekord yalnız əvvəlki nəticə keçiləndə sayılır', () => {
  const s = (n, w, r) => ({ ...str(n), items: [{ slot: 'bench', variant: 'bench-barbell', planned: 1, sets: [{ w, r }] }] });
  const a = s(0, 40, 8), b = s(4, 40, 10), c = s(7, 40, 9), all = [a, b, c];
  assert.equal(E.strengthPRs(a, all).length, 0);
  assert.equal(E.strengthPRs(b, all).length, 1);
  assert.equal(E.strengthPRs(c, all).length, 0);
  assert.equal(E.volumeOf(a), 320);
  assert.equal(E.volumeOf({ items: [{ slot: 'rdl', variant: 'rdl', sets: [{ w: 10, r: 10 }] }] }), 200);
});

const M = 1 / 111195; // 1 metr, en dərəcəsi ilə
const fix = (m, sec, o = {}) => ({ lat: 40 + m * M, lon: 49, acc: 5, alt: null, altAcc: null, sec, ...o });

test('GPS: məsafə, kilometr bölgüsü, titrəmə və sıçrayış', () => {
  const t = G.newTrack();
  for (let i = 0; i <= 210; i++) G.addFix(t, fix(i * 10, i * 3), 'run');
  assert.ok(Math.abs(t.dist - 2100) < 5, String(t.dist));
  assert.equal(t.splits.length, 2);
  assert.ok(Math.abs(t.splits[0] - 300) < 2 && Math.abs(t.splits[1] - 300) < 2);
  const d = t.dist;
  assert.equal(G.addFix(t, fix(2101, 640), 'run'), 'still');
  assert.equal(G.addFix(t, fix(5000, 645), 'run'), 'jump');
  assert.equal(G.addFix(t, fix(2130, 650, { acc: 80 }), 'run'), 'weak');
  assert.equal(t.dist, d);
  G.breakTrack(t);
  G.addFix(t, fix(3000, 651), 'run');
  assert.equal(t.dist, d, 'pauzada qət edilən yol sayılmır');
});

// GPS xətası: yavaş sürüşmə və kiçik titrəmə, təkrarlanan təsadüfi ədədlərlə
function noisy(kind, v, [acc, slow, fast], secs, path = s => [s, 0]) {
  let sum = 0;
  for (let q = 1; q <= 12; q++) {
    let seed = q * 7919, ex = 0, ey = 0;
    const u = () => (seed = seed * 16807 % 2147483647) / 2147483647, n = () => Math.sqrt(-2 * Math.log(u())) * Math.cos(2 * Math.PI * u());
    const t = G.newTrack(), a = Math.exp(-1 / 40), b = slow * Math.sqrt(1 - a * a);
    for (let i = 0; i < secs; i++) {
      ex = ex * a + n() * b; ey = ey * a + n() * b;
      const [x, y] = path(v * i);
      G.addFix(t, { lat: 40.38 + (x + ex + n() * fast) * M, lon: 49.85 + (y + ey + n() * fast) / 84700, acc, alt: null, altAcc: null, sec: i }, kind);
    }
    G.breakTrack(t); sum += t.dist;
  }
  return sum / 12;
}
const OPEN = [5, 2, 0.3], MID = [10, 4, 0.7], CITY = [20, 8, 1.5];
test('GPS: titrəmə məsafəni şişirtmir', () => {
  const round = s => [60 * Math.sin(s / 60), 60 - 60 * Math.cos(s / 60)];
  for (const [noise, max] of [[OPEN, 0.02], [MID, 0.035], [CITY, 0.07]]) for (const [kind, v] of [['walk', 1.4], ['walk', 0.9], ['run', 2.8], ['bike', 6]]) for (const path of [undefined, round]) {
    const real = v * 1199, off = noisy(kind, v, noise, 1200, path) / real - 1;
    assert.ok(Math.abs(off) < max, `${kind} ${v} acc ${noise[0]} ${path ? 'dairə' : 'düz'}: ${(off * 100).toFixed(1)}%`);
  }
});
test('GPS: yerində duranda məsafə artmır, dayanandan sonra yol itmir', () => {
  for (const [noise, max] of [[OPEN, 5], [MID, 20], [CITY, 60]]) { const d = noisy('walk', 0, noise, 600); assert.ok(d < max, `acc ${noise[0]}: ${d.toFixed()} m`); }
  const t = G.newTrack(); let sec = 0;
  for (let i = 0; i <= 100; i++) G.addFix(t, fix(i * 1.4, sec++, { speed: 1.4 }), 'walk');
  for (let i = 0; i < 60; i++) G.addFix(t, fix(140, sec++, { speed: 0 }), 'walk');
  for (let i = 1; i <= 100; i++) G.addFix(t, fix(140 + i * 1.4, sec++, { speed: 1.4 }), 'walk');
  G.breakTrack(t);
  assert.ok(Math.abs(t.dist - 280) < 5, String(t.dist));
  assert.equal(t.pts.at(-1), null);
  const old = G.newTrack(); // köhnə versiyada başlanmış qeyd də davam edir
  delete old.win; delete old.near;
  assert.equal(G.addFix(old, fix(0, 0), 'walk'), 'ok');
});

test('GPS: qalxış, eniş və meyillilik', () => {
  const t = G.newTrack();
  for (let i = 0; i <= 60; i++) G.addFix(t, fix(i * 10, i * 4, { alt: 100 + i * 0.5, altAcc: 5 }), 'run');
  assert.ok(t.up > 22 && t.up <= 30, String(t.up));
  assert.equal(t.down, 0);
  assert.ok(Math.abs(G.gradeOf(t) - 5) < 0.6, String(G.gradeOf(t)));
  const flat = G.newTrack();
  for (let i = 0; i <= 60; i++) G.addFix(flat, fix(i * 10, i * 4, { alt: 100 + (i % 2), altAcc: 5 }), 'run');
  assert.equal(flat.up, 0);
});

test('kalori və marşrut çertyoju', () => {
  assert.equal(G.kcalOf('run', 70, 5000, 1800), 350);
  assert.equal(G.kcalOf('run', null, 5000, 1800), null);
  const l = G.layout([[40, 49], [40.01, 49.01], null, [40.02, 49]], 300, 200);
  assert.equal(l.d.split('M').length - 1, 2);
  for (const v of l.end) assert.ok(v >= 0 && v <= 300);
  assert.ok(l.tiles.length > 0 && l.tiles.length < 12);
  assert.ok(G.thin(Array.from({ length: 5000 }, () => [1, 1])).length <= 302);
});

test('sözlər: hər mövzuda hər iki ton var, gün ərzində dəyişmir', () => {
  for (const k of Object.keys(WORDS)) for (const tone of ['calm', 'hard']) assert.equal(pickWord(k, tone, 77).text, pickWord(k, tone, 77).text);
});

test('nüsxə: yeni sahələr qalır, yad sahələr atılır', () => {
  const s = sanitize({ version: 1, settings: { theme: 'neon', sched: [{ from: START, days: ['strength'] }], name: 'x', evil: 1 }, notes: { bench: 'tut', yad: 'x' },
    sessions: [{ id: 1, type: 'cardio', date: START, minutes: 30, kind: 'run', dist: 5000, sec: 1800, splits: [300], pts: [[40, 49, 0, null], null, ['x', 1, 1, 1]] }, { id: 2, type: 'mobility', date: START, minutes: 10 }, { id: 3, type: 'cardio', date: START, minutes: 30 }] });
  assert.equal(s.settings.theme, 'neon');
  assert.deepEqual(s.settings.sched, []);
  assert.equal(s.settings.evil, undefined);
  assert.deepEqual(s.notes, { 'bench-barbell': 'tut' });
  assert.deepEqual(s.sessions[0].pts, [[40, 49, 0, null], null]);
  assert.equal(s.sessions.length, 3);
});
