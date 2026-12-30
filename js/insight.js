// Şəkil + qeyd qaydaları. Şəklin özü analiz olunmur: vizual rəyi istifadəçi verir (better | same | unsure),
// qalan hər şey qeydlərdən hesablanır. DOM yoxdur, Node-da test olunur.
import * as E from './engine.js';
import { EXERCISES } from './plan.js';

export const POSES = { front: 'Ön', side: 'Yan', back: 'Arxa' };
// Bazar ertəsi, çərşənbə, cümə
export const SLOTS = [{ day: 0, pose: 'front' }, { day: 2, pose: 'side' }, { day: 4, pose: 'back' }];
export const WINDOWS = { 14: '2 həftə', 30: '1 ay', 90: '3 ay', 0: 'Başlanğıc' };

const avg = a => a.length ? a.reduce((x, y) => x + y, 0) / a.length : null;

// Bu günün pozu; çəkiliş günü deyilsə, həftənin son buraxılan pozu.
export function poseFor(date, photos) {
  const wd = E.weekday(date), monday = E.mondayOf(date), slot = SLOTS.find(s => s.day === wd);
  if (slot) return slot.pose;
  const missed = SLOTS.filter(s => s.day < wd && !photos.some(p => p.pose === s.pose && p.date >= monday && p.date <= date));
  return (missed.at(-1) || SLOTS.filter(s => s.day < wd).at(-1)).pose;
}

// 7 günlük orta çəki: tək günün sıçrayışı çaşdırmasın.
export function avg7(log, date) {
  const v = [];
  for (let i = 0; i < 7; i++) { const w = log[E.addDays(date, -i)]?.weight; if (w) v.push(w); }
  return avg(v);
}

export function pickPair(photos, pose, days) {
  const list = photos.filter(p => p.pose === pose).sort((a, b) => a.date < b.date ? -1 : a.date > b.date ? 1 : a.id - b.id);
  if (list.length < 2) return null;
  const last = list.at(-1), earlier = list.slice(0, -1);
  if (!days) return [earlier[0], last];
  const off = p => Math.abs(E.diffDays(p.date, last.date) - days);
  return [earlier.reduce((a, b) => off(b) < off(a) ? b : a), last];
}

// (from, to] aralığında orta qaçış tempi, san/km
export function paceIn(sessions, from, to) {
  const runs = sessions.filter(s => s.type === 'cardio' && s.kind === 'run' && s.dist >= 500 && s.date > from && s.date <= to);
  const d = runs.reduce((a, s) => a + s.dist, 0);
  return d ? runs.reduce((a, s) => a + s.sec, 0) / d * 1000 : null;
}

// Eyni hərəkətin bir məşqdəki orta həcmi: son `days` gün əvvəlki `days` günlə müqayisə olunur.
export function volumeChange(sessions, today, days, slots = Object.keys(EXERCISES)) {
  const mean = (from, to) => {
    const m = {};
    for (const s of sessions) if (s.type === 'strength' && !s.light && s.date > from && s.date <= to)
      for (const it of s.items) if (slots.includes(it.slot) && !EXERCISES[it.slot].timed) (m[it.variant] ||= []).push(E.volumeOf({ items: [it] }));
    return m;
  };
  const now = mean(E.addDays(today, -days), today), old = mean(E.addDays(today, -2 * days), E.addDays(today, -days));
  const r = Object.keys(now).filter(k => avg(old[k] || []) > 0).map(k => avg(now[k]) / avg(old[k]) - 1);
  return avg(r);
}

// Bir günün performans nişanları (avtomatik).
export function badges(date, sessions) {
  const out = [];
  for (const s of sessions.filter(x => x.date === date)) {
    if (s.type === 'strength') {
      if (s.light) out.push({ type: 'light' });
      for (const pr of E.strengthPRs(s, sessions)) {
        const before = sessions.filter(x => x.type === 'strength' && x.id < s.id).flatMap(x => x.items.filter(i => i.variant === pr.variant).flatMap(i => i.sets.map(q => q.w)));
        out.push({ type: 'pr', slot: pr.slot, variant: pr.variant, up: pr.w - Math.max(...before), r: pr.r, w: pr.w });
      }
    } else if (s.type === 'cardio' && s.dist) out.push({ type: 'cardio', kind: s.kind, dist: s.dist, pace: s.sec / s.dist * 1000 });
  }
  return out;
}

/* Qarşılıqlı yoxlama. verdicts: [{ date, v }], ən son müqayisə rəyi axırdadır. */
export function signal({ log, sessions, verdicts = [], today }) {
  const recent = Object.entries(log).filter(([d]) => d <= today && E.diffDays(d, today) <= 3).sort((a, b) => a[0] < b[0] ? 1 : -1);
  const sleeps = recent.map(([, v]) => v.sleepQ).filter(Boolean).slice(0, 2);
  if (sleeps.length === 2 && sleeps.every(x => x <= 2)) return 'fatigue';

  const now = log[today], yesterday = log[E.addDays(today, -1)];
  if (now?.bloat >= 4 && now.weight && yesterday?.weight && now.weight - yesterday.weight >= 0.8 - 1e-9) return 'water';

  const verdict = [...verdicts].filter(v => E.diffDays(v.date, today) <= 14).at(-1)?.v;
  const weeks = E.weeklyAverages(log, 'weight').filter(w => w.n >= 2 && E.diffDays(w.week, today) < 28).slice(-3).map(w => w.value);
  const flat = weeks.length === 3 && Math.max(...weeks) - Math.min(...weeks) <= 0.3;
  const main = volumeChange(sessions, today, 21, ['bench', 'row']);
  if (flat && main !== null && main >= 0.08) return verdict === 'better' ? 'recomp' : verdict === 'same' ? null : 'recomp-ask';

  const vol = volumeChange(sessions, today, 28), a = paceIn(sessions, E.addDays(today, -28), today), b = paceIn(sessions, E.addDays(today, -56), E.addDays(today, -28));
  if (verdict === 'same' && vol !== null && vol < 0.02 && a && b && Math.abs(a / b - 1) < 0.02) return 'stall';
  return null;
}

export function weekSummary({ monday, log, sessions, today }) {
  const end = E.addDays(monday, 6), prev = E.addDays(monday, -7), within = (s, a, b) => s.date >= a && s.date <= b;
  const w = (a, b) => avg(Object.entries(log).filter(([d, v]) => d >= a && d <= b && v.weight).map(([, v]) => v.weight));
  const vol = (a, b) => sessions.filter(s => s.type === 'strength' && within(s, a, b)).reduce((n, s) => n + E.volumeOf(s), 0);
  const now = w(monday, end), old = w(prev, E.addDays(monday, -1));
  const p1 = paceIn(sessions, E.addDays(monday, -1), end), p0 = paceIn(sessions, E.addDays(prev, -1), E.addDays(monday, -1));
  const list = sessions.filter(s => within(s, monday, end)), v1 = vol(monday, end), v0 = vol(prev, E.addDays(monday, -1));
  const sleep = avg(Object.entries(log).filter(([d, v]) => d >= monday && d <= end && v.sleepQ).map(([, v]) => v.sleepQ));
  const res = {
    weight: now && old ? now - old : null, volume: v1 && v0 ? v1 / v0 - 1 : null, pace: p1 && p0 ? p1 - p0 : null,
    km: list.filter(s => s.type === 'cardio').reduce((n, s) => n + (s.dist || 0), 0),
    prs: list.filter(s => s.type === 'strength').reduce((n, s) => n + E.strengthPRs(s, sessions).length, 0), count: list.length, sleep,
  };
  const tired = (sleep !== null && sleep <= 2) || E.strengthTrend(sessions, end < today ? end : today) === 'down';
  const last = list.filter(s => s.type === 'strength');
  res.ups = last.flatMap(s => s.items).filter((it, i, all) => all.findIndex(x => x.variant === it.variant) === i && E.suggest(it.slot, it.variant, sessions, false).reason === 'up').length;
  res.state = !list.length && res.weight === null ? 'empty' : tired ? 'tired' : res.prs || (res.pace !== null && res.pace < -3) ? 'works' : 'steady';
  res.next = tired ? 'recover' : res.ups ? 'up' : 'same';
  return res;
}
