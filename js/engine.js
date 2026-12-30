// Proqramın qaydaları. DOM və yaddaş yoxdur, ona görə Node-da test olunur.
import { EXERCISES, WORKOUTS, SCHEDULE, PHASES, TARGETS } from './plan.js';

export const PROGRAM_WEEKS = 12;
export const KCAL_FLOOR = 2000; // tətbiq bundan aşağı kalori təklif etmir

/* ---------- Tarix (yerli gün, "YYYY-MM-DD") ---------- */
export function toKey(d) {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}
const utc = key => { const [y, m, d] = key.split('-').map(Number); return Date.UTC(y, m - 1, d); };
export const diffDays = (a, b) => Math.round((utc(b) - utc(a)) / 864e5);
export const addDays = (key, n) => new Date(utc(key) + n * 864e5).toISOString().slice(0, 10);
export const weekday = key => (new Date(utc(key)).getUTCDay() + 6) % 7; // bazar ertəsi = 0
export const mondayOf = key => addDays(key, -weekday(key));

/* ---------- Həftə və mərhələ ---------- */
export function rawWeek(start, date) { return Math.floor(diffDays(start, date) / 7) + 1; }
export function programWeek(start, date) { return Math.min(PROGRAM_WEEKS, Math.max(1, rawWeek(start, date))); }
export const phaseOf = week => PHASES.find(p => week >= p.from && week <= p.to);

// long: geniş həcm. Əsas əzələlər 3-cü həftədən həftədə 10+ setə çatır (yüngül həftə dəyişmir).
export function setsFor(slot, index, week, recovery = false, long = false) {
  const base = EXERCISES[slot].sets;
  let n = base;
  if (week <= 2) n = long ? base : 2;
  else if (index < 4 && (long || week >= 9)) n = 4;
  else if (long && week >= 9) n = base + 1;
  if (week === 7 || recovery) n = Math.ceil((week === 7 ? base : n) / 2);
  return n;
}

/* ---------- Cədvəl ---------- */
// sched: [{ from, days }] – günlərin yeri dəyişəndə keçmiş günlərin planı dəyişmir.
export const daysOn = (date, sched = []) => sched.filter(x => x.from <= date).at(-1)?.days || SCHEDULE;
export const kindOn = (date, sched) => daysOn(date, sched)[weekday(date)];
// Eyni növlər qalmalı, iki güc məşqi yan-yana düşməməlidir (bazar → bazar ertəsi də daxil).
export const validDays = days => Array.isArray(days) && [...days].sort().join() === [...SCHEDULE].sort().join()
  && days.every((k, i) => k !== 'strength' || days[(i + 1) % 7] !== 'strength');
export const closesCardio = s => s.type === 'cardio' && s.minutes >= 10;

const strengthOf = sessions => sessions.filter(s => s.type === 'strength').sort((a, b) => a.date < b.date ? -1 : a.date > b.date ? 1 : 0);

export function nextLetter(sessions) {
  const last = strengthOf(sessions).at(-1);
  return last?.letter === 'A' ? 'B' : 'A';
}

// Bu günün planı: kind = strength | cardio | walk | rest.
// blocked: dünən güc məşqi olub, bu gün bərpa lazımdır. makeup: buraxılmış məşqi bu gün etmək olar.
export function dayPlan(start, date, sessions, sched) {
  const letter = nextLetter(sessions);
  const base = { date, letter, week: programWeek(start, date), blocked: false, makeup: false, done: null };
  const todays = sessions.filter(s => s.date === date);
  const strengthDone = todays.find(s => s.type === 'strength');
  if (strengthDone) return { ...base, kind: 'strength', letter: strengthDone.letter, done: strengthDone };
  const nominal = kindOn(date, sched);
  const restedOk = !sessions.some(s => s.type === 'strength' && s.date === addDays(date, -1));
  if (nominal === 'strength') return restedOk ? { ...base, kind: 'strength' } : { ...base, kind: 'walk', blocked: true, done: todays.find(s => s.type === 'mobility') || null };

  const plan = { ...base, kind: nominal };
  if (nominal === 'cardio') plan.done = todays.find(closesCardio) || null;
  else plan.done = todays.find(s => s.type === 'mobility') || null;
  if (restedOk && diffDays(start, date) >= 0) {
    const monday = mondayOf(date);
    let due = 0;
    for (let i = 0; i < weekday(date); i++) if (addDays(monday, i) >= start && kindOn(addDays(monday, i), sched) === 'strength') due++;
    const did = strengthOf(sessions).filter(s => s.date >= monday && s.date < date).length;
    plan.makeup = did < due;
  }
  return plan;
}

// Həftə görünüşü: keçmişdə edilənlər, bu gündən sonra gözlənilənlər.
export function weekView(start, today, sessions, sched) {
  const monday = mondayOf(diffDays(start, today) < 0 ? start : today);
  let letter = nextLetter(sessions);
  return SCHEDULE.map((_, i) => {
    const date = addDays(monday, i), kind = kindOn(date, sched);
    const strength = sessions.find(s => s.date === date && s.type === 'strength');
    const cardio = sessions.find(s => s.date === date && closesCardio(s));
    if (strength) return { date, kind: 'strength', letter: strength.letter, state: 'done' };
    if (cardio) return { date, kind: 'cardio', state: 'done' };
    if (sessions.some(s => s.date === date && s.type === 'mobility') && kind !== 'strength' && kind !== 'cardio') return { date, kind, state: 'done' };
    if (date < start) return { date, kind, letter: null, state: 'before' };
    const state = date < today ? (kind === 'strength' || kind === 'cardio' ? 'missed' : 'past') : 'planned';
    if (kind !== 'strength') return { date, kind, state };
    if (state === 'missed') return { date, kind, letter: null, state };
    const item = { date, kind, letter, state };
    letter = letter === 'A' ? 'B' : 'A';
    return item;
  });
}

// Hansı gün hansı məşq: keçmişdə edilənlər, bu gündən sonra A və B növbə ilə.
export function forecast(start, today, sessions, sched, n, fromStart = false) {
  let letter = nextLetter(sessions);
  return Array.from({ length: n }, (_, i) => {
    const date = addDays(fromStart ? start : today, i), kind = kindOn(date, sched), list = sessions.filter(s => s.date === date);
    const strength = list.find(s => s.type === 'strength');
    if (strength) return { date, kind: 'strength', letter: strength.letter, state: 'done' };
    if (list.some(closesCardio)) return { date, kind: 'cardio', state: 'done' };
    if (date < today) return { date, kind, letter: null, state: list.length ? 'done' : kind === 'strength' || kind === 'cardio' ? 'missed' : 'past' };
    if (kind !== 'strength') return { date, kind, state: 'planned' };
    if (date === today && sessions.some(s => s.type === 'strength' && s.date === addDays(date, -1))) return { date, kind: 'walk', state: 'planned' };
    const item = { date, kind, letter, state: 'planned' };
    letter = letter === 'A' ? 'B' : 'A';
    return item;
  });
}

// Məşqin təmiz vaxtı: pauzalar çıxılır.
export const workedMs = (d, now) => Math.max(0, (d.pausedAt || now) - d.startedAt - (d.pausedMs || 0));

/* ---------- Çəki təklifi ---------- */
export const variantOf = (slot, id) => EXERCISES[slot].variants.find(v => v.id === id) || EXERCISES[slot].variants[0];
export const rangeOf = (slot, id) => { const ex = EXERCISES[slot], v = variantOf(slot, id); return { lo: v.lo || ex.lo, hi: v.hi || ex.hi }; };
export const roundTo = (x, step) => Math.round(x / step) * step;

export function historyOf(sessions, slot, variantId) {
  return strengthOf(sessions).flatMap(s => {
    const it = (s.items || []).find(i => i.slot === slot && i.variant === variantId && i.sets.length);
    return it ? [{ date: s.date, week: s.week, light: !!s.light, planned: it.planned, sets: it.sets }] : [];
  });
}

const topWeight = e => Math.max(...e.sets.map(s => s.w));
export function hitTop(e, hi) {
  const w = topWeight(e);
  return e.sets.length >= e.planned && e.sets.every(s => s.w === w && s.r >= hi);
}

// 3 ardıcıl məşqdə eyni çəki və birincidən yaxşı nəticə yoxdursa, irəliləmə dayanıb.
function isStalled(entries) {
  const last = entries.filter(e => e.week > 2).slice(-3);
  if (last.length < 3 || last.some(e => topWeight(e) !== topWeight(last[0]))) return false;
  const n = Math.min(...last.map(e => e.sets.length));
  const reps = last.map(e => e.sets.slice(0, n).reduce((a, s) => a + s.r, 0));
  return reps[1] <= reps[0] && reps[2] <= reps[0];
}

export function suggest(slot, variantId, sessions, light) {
  const ex = EXERCISES[slot];
  const { inc, bw } = variantOf(slot, variantId), { lo, hi } = rangeOf(slot, variantId);
  const history = historyOf(sessions, slot, variantId);
  const normal = history.filter(e => !e.light);
  const last = normal.at(-1) || history.at(-1);
  const out = { weight: bw && !ex.timed ? 0 : null, lo, hi, reason: 'first', last: last || null };

  if (ex.timed) {
    // Hədəf ən yaxşı tam nəticədən qurulur: hamısı ≥45 san olanda +5 san.
    let target = ex.hi;
    for (const e of normal) if (e.sets.length >= e.planned) {
      const min = Math.min(...e.sets.map(s => s.r));
      if (min >= target) target = Math.floor(min / 5) * 5 + 5;
    }
    if (target > ex.hi) { out.lo = target - 5; out.hi = target; }
    out.reason = !last ? 'first' : light ? 'light' : last && normal.length && hitTopTimed(last, target) ? 'up' : 'hold';
    return out;
  }
  if (!last) return out;

  const w = topWeight(last);
  out.weight = w;
  if (bw && w === 0) {
    // Çəkisiz hərəkətdə çəki yox, təkrar artır.
    const min = Math.min(...last.sets.map(s => s.r));
    if (light) out.reason = 'light';
    else if (last.sets.length >= last.planned && min >= hi) {
      out.reason = min >= hi + 10 ? 'harder' : 'reps';
      if (out.reason === 'reps') { out.lo = min; out.hi = min + 2; }
    } else out.reason = 'hold';
    return out;
  }
  if (light) out.reason = 'light';
  else if (history.at(-1).light && normal.length) out.reason = 'return';
  else if (hitTop(last, hi)) { out.weight = w + inc; out.reason = 'up'; }
  else if (isStalled(normal)) {
    const cut = Math.floor(w * 0.9 / inc + 1e-9) * inc;
    out.weight = cut > 0 ? cut : w;
    out.reason = cut > 0 ? 'cut' : 'hold';
  } else out.reason = 'hold';
  return out;
}
function hitTopTimed(e, target) {
  return e.sets.length >= e.planned && Math.min(...e.sets.map(s => s.r)) >= target - 5 && target > EXERCISES.plank.hi;
}

export function warmup(weight, inc) {
  if (!(weight > 0)) return [];
  const step = Math.min(inc, 2.5);
  return [{ w: roundTo(weight * 0.5, step), r: 8 }, { w: roundTo(weight * 0.75, step), r: 4 }];
}

export function estimateMinutes(letter, week, recovery = false, long = false) {
  const sec = WORKOUTS[letter].reduce((sum, slot, i) => sum + setsFor(slot, i, week, recovery, long) * (40 + EXERCISES[slot].rest), 0);
  return Math.round((sec / 60 + 10) / 5) * 5; // +10 dəq isinmə
}

/* ---------- Nəticə və məsləhət ---------- */
const avg = a => a.reduce((x, y) => x + y, 0) / a.length;

// log: { "YYYY-MM-DD": { weight, waist, ... } } → həftəlik ortalar
export function weeklyAverages(log, field) {
  const map = new Map();
  for (const [date, v] of Object.entries(log)) {
    if (!(v[field] > 0)) continue;
    const m = mondayOf(date);
    if (!map.has(m)) map.set(m, []);
    map.get(m).push(v[field]);
  }
  return [...map].sort((a, b) => a[0] < b[0] ? -1 : 1).map(([week, vals]) => ({ week, value: avg(vals), n: vals.length }));
}

// Son 14 günün ən yaxşı setləri əvvəlki 14 günlə müqayisə olunur (təxmini 1 təkrar maksimumu).
export function strengthTrend(sessions, today) {
  const best = (from, to) => {
    const m = {};
    for (const s of sessions) {
      if (s.type !== 'strength' || s.light || s.date <= from || s.date > to) continue;
      for (const it of s.items) for (const set of it.sets) {
        if (!(set.w > 0)) continue;
        m[it.variant] = Math.max(m[it.variant] || 0, set.w * (1 + set.r / 30));
      }
    }
    return m;
  };
  const now = best(addDays(today, -14), today);
  const before = best(addDays(today, -28), addDays(today, -14));
  const ratios = Object.keys(now).filter(k => before[k]).map(k => now[k] / before[k] - 1);
  if (ratios.length < 3) return null;
  const change = avg(ratios);
  return change > 0.01 ? 'up' : change < -0.03 ? 'down' : 'flat';
}

export function advise({ log, sessions, today, kcal, kcalChangedAt }) {
  const strength = strengthTrend(sessions, today);
  if (strength === 'down') return { code: 'tired', strength };

  const weeks = weeklyAverages(log, 'weight').filter(w => w.n >= 2 && (!kcalChangedAt || w.week >= mondayOf(kcalChangedAt)));
  const last = weeks.at(-1);
  const prev = last && weeks.find(w => { const d = diffDays(w.week, last.week); return d >= 14 && d <= 21; });
  if (!prev || diffDays(last.week, today) > 13) return { code: kcalChangedAt && diffDays(kcalChangedAt, today) < 21 ? 'wait' : 'need-weight', strength };

  const rate = (last.value - prev.value) / (diffDays(prev.week, last.week) / 7);
  const res = { rate, strength };
  if (rate < -0.8) return { ...res, code: 'raise', kcal: kcal + 150 };
  if (rate <= -0.15) return { ...res, code: 'on-track' };

  const waists = weeklyAverages(log, 'waist');
  const waistNow = waists.filter(w => w.week <= last.week && w.week > prev.week).at(-1);
  const waistPrev = waists.filter(w => w.week <= prev.week).at(-1);
  if (!waistNow || !waistPrev) return { ...res, code: 'need-waist' };
  res.waist = waistNow.value - waistPrev.value;
  if (res.waist <= -1) return { ...res, code: 'recomp' };
  if (kcal - 150 < KCAL_FLOOR) return { ...res, code: 'floor' };
  return { ...res, code: 'lower', kcal: kcal - 150 };
}

export const defaultKcal = TARGETS.kcal;

// "72,5" və "72.5" eyni oxunur (Azərbaycan klaviaturası vergül verir).
export function parseNum(text) {
  const n = Number(String(text ?? '').trim().replace(',', '.'));
  return String(text ?? '').trim() !== '' && Number.isFinite(n) && n >= 0 ? n : null;
}

/* ---------- Seriya ----------
   Güc və kardio günü planı bağlayanda +1. Bərpa günü mobillik edilsə +1, edilməsə zəncir qırılmır.
   Buraxılan plan günündə ayın Freeze haqqı özü işlənir, haqq yoxdursa seriya sıfırlanır. */
export function streakInfo({ start, today, sessions, sched, freezePerMonth = 2 }) {
  const by = new Map();
  for (const s of sessions) by.set(s.date, [...(by.get(s.date) || []), s]);
  const has = (d, f) => (by.get(d) || []).some(f);
  const strength = s => s.type === 'strength';
  let first = start;
  for (const d of by.keys()) if (d < first) first = d;
  const days = {}, used = {};
  let count = 0, best = 0;
  for (let d = first; d <= today; d = addDays(d, 1)) {
    const kind = d < start ? 'free' : kindOn(d, sched);
    const s = has(d, strength), c = has(d, closesCardio), m = has(d, x => x.type === 'mobility');
    const rest = kind === 'walk' || kind === 'rest' || kind === 'free' || (kind === 'strength' && has(addDays(d, -1), strength));
    const ok = kind === 'strength' && !rest ? s : kind === 'cardio' ? s || c : s || c || m;
    if (s || c || m) days[d] = s ? 'strength' : c ? 'cardio' : 'recovery';
    if (ok) count++;
    else if (!rest && d < today) {
      const month = d.slice(0, 7);
      if (count > 0 && (used[month] || 0) < freezePerMonth) { used[month] = (used[month] || 0) + 1; days[d] ||= 'freeze'; }
      else { count = 0; days[d] ||= 'missed'; }
    }
    best = Math.max(best, count);
  }
  return { count, best, days, freezesLeft: Math.max(0, freezePerMonth - (used[today.slice(0, 7)] || 0)) };
}

/* ---------- Rekordlar və həcm ---------- */
// Çəkisiz setlərdə təkrar müqayisə olunur, əlavə çəkili set həmişə üstündür.
const e1rm = s => s.w > 0 ? s.w * (1 + s.r / 30) : s.r / 1000;
export function strengthPRs(session, sessions) {
  const earlier = sessions.filter(s => s.type === 'strength' && s.id < session.id);
  return (session.items || []).flatMap(it => {
    const timed = EXERCISES[it.slot].timed, score = timed ? s => s.r : e1rm;
    const old = earlier.flatMap(s => s.items.filter(x => x.variant === it.variant).flatMap(x => x.sets.map(score)));
    if (!old.length) return [];
    const top = it.sets.reduce((a, b) => score(b) > score(a) ? b : a);
    return score(top) > Math.max(...old) + 1e-9 ? [{ slot: it.slot, variant: it.variant, ...top, date: session.date }] : [];
  });
}
export function cardioPRs(session, sessions) {
  const old = sessions.filter(s => s.type === 'cardio' && s.kind === session.kind && s.id < session.id && s.dist > 0);
  const fastest = s => Math.min(Infinity, ...(s.splits || []));
  if (!old.length || !(session.dist > 0)) return [];
  const out = [];
  if (session.dist > Math.max(...old.map(s => s.dist))) out.push('longest');
  const before = Math.min(...old.map(fastest));
  if (before < Infinity && fastest(session) < before) out.push('fastest');
  return out;
}
// "Bir qantel" yazılan hərəkətlərdə iki qantel işləyir.
export const volumeOf = session => session.items.reduce((sum, it) => {
  const k = variantOf(it.slot, it.variant).unit === 'bir qantel' ? 2 : 1;
  return sum + it.sets.reduce((a, s) => a + (EXERCISES[it.slot].timed ? 0 : s.w * s.r * k), 0);
}, 0);
