// Bütün məlumat bu cihazda qalır: qeydlər localStorage-da, şəkillər IndexedDB-də.
import { TARGETS, EXERCISES } from './plan.js';
import { cleanHome } from './home.js';
import { validDays } from './engine.js';
import { KINDS } from './geo.js';

const KEY = 'gym-v1';
export const DEFAULT_START = '2027-01-04';

const fresh = () => ({
  version: 1,
  settings: { start: DEFAULT_START, kcal: TARGETS.kcal, kcalChangedAt: null, recoveryUntil: null, sound: true, variants: {},
    joined: null, name: '', surname: '', age: null, email: '', weight: null, height: null, theme: 'electric', freeze: 2, voice: 1, tone: 'calm', volume: 'long', home: { bar: false, dip: false, picks: {} }, map: false, sched: [] },
  sessions: [],
  log: {},   // gün → { weight, waist, sleep, steps }
  food: {},  // gün → [{ name, kcal, protein }]
  notes: {},  // hərəkət → şəxsi qeyd
  verdicts: [], // müqayisə rəyləri: { key, date, v }
  weekly: {},   // bazar ertəsi → seçilən növbəti addım
  quote: null,
  greeted: null, // gündəlik pəncərənin göstərildiyi son gün
  draft: null,
  live: null,
});
export const THEMES = { electric: 'Kömür & Elektrik', copper: 'Alov & Mis', neon: 'Neon Marşrut', mono: 'Monoxrom Minimal' };

const isDate = s => typeof s === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(s) && !Number.isNaN(Date.parse(s));
const num = (x, max = 1e5) => typeof x === 'number' && Number.isFinite(x) && x >= 0 && x <= max ? x : null;

// Ehtiyat nüsxəsi kənardan gəlir, ona görə yalnız tanınan sahələr götürülür.
export function sanitize(raw) {
  if (!raw || raw.version !== 1 || !Array.isArray(raw.sessions)) throw new Error('Bu fayl tətbiqin ehtiyat nüsxəsi deyil.');
  const out = fresh();
  const s = raw.settings || {};
  if (isDate(s.start)) out.settings.start = s.start;
  if (num(s.kcal, 10000)) out.settings.kcal = s.kcal;
  if (isDate(s.kcalChangedAt)) out.settings.kcalChangedAt = s.kcalChangedAt;
  if (isDate(s.recoveryUntil)) out.settings.recoveryUntil = s.recoveryUntil;
  out.settings.sound = s.sound !== false;
  out.settings.name = String(s.name || '').slice(0, 30);
  if (isDate(s.joined)) out.settings.joined = s.joined;
  out.settings.surname = String(s.surname || '').slice(0, 30);
  out.settings.email = String(s.email || '').slice(0, 80);
  if (num(s.age, 120)) out.settings.age = s.age;
  if (num(s.weight, 400)) out.settings.weight = s.weight;
  if (num(s.height, 260)) out.settings.height = s.height;
  if (Object.hasOwn(THEMES, s.theme)) out.settings.theme = s.theme;
  if ([1, 2].includes(s.freeze)) out.settings.freeze = s.freeze;
  if ([0, 0.5, 1].includes(s.voice)) out.settings.voice = s.voice;
  if (['calm', 'hard'].includes(s.tone)) out.settings.tone = s.tone;
  if (['long', 'pdf'].includes(s.volume)) out.settings.volume = s.volume;
  out.settings.home = cleanHome(s.home);
  out.settings.map = s.map === true;
  out.settings.sched = (Array.isArray(s.sched) ? s.sched : []).filter(x => isDate(x?.from) && validDays(x.days)).map(x => ({ from: x.from, days: [...x.days] }));
  for (const [slot, ex] of Object.entries(EXERCISES)) {
    const id = s.variants?.[slot];
    if (ex.variants.some(v => v.id === id)) out.settings.variants[slot] = id;
    // Köhnə versiyada qeyd slota yazılırdı, indi konkret hərəkətə yazılır.
    const note = x => typeof raw.notes?.[x] === 'string' && raw.notes[x] ? raw.notes[x].slice(0, 500) : null;
    for (const v of ex.variants) if (note(v.id)) out.notes[v.id] = note(v.id);
    const now = out.settings.variants[slot] || ex.variants[0].id;
    if (!ex.variants.some(v => v.id === slot) && note(slot)) out.notes[now] ||= note(slot);
  }
  out.sessions = raw.sessions.flatMap((x, i) => {
    if (!isDate(x?.date)) return [];
    const base = { id: num(x.id, 1e15) || i + 1, date: x.date, minutes: num(x.minutes, 1440) || 0 };
    if (x.type === 'mobility') return [{ ...base, type: 'mobility' }];
    if (x.type === 'cardio') {
      const c = { ...base, type: 'cardio' };
      if (Object.hasOwn(KINDS, x.kind)) c.kind = x.kind;
      for (const k of ['dist', 'sec', 'up', 'down', 'kcal']) if (num(x[k], 1e6)) c[k] = x[k];
      for (const k of ['splits', 'laps']) if (Array.isArray(x[k])) c[k] = x[k].filter(v => num(v, 1e6) !== null);
      if (Array.isArray(x.pts)) c.pts = x.pts.filter(p => p === null || (Array.isArray(p) && p.length === 4 && Math.abs(p[0]) <= 90 && Math.abs(p[1]) <= 180
        && [p[0], p[1], p[2]].every(Number.isFinite) && (p[3] === null || Number.isFinite(p[3]))));
      return [c];
    }
    if (x.type !== 'strength' || !['A', 'B'].includes(x.letter)) return [];
    const items = (Array.isArray(x.items) ? x.items : []).flatMap(it => {
      if (!Object.hasOwn(EXERCISES, it?.slot) || !EXERCISES[it.slot].variants.some(v => v.id === it.variant)) return [];
      const sets = (Array.isArray(it.sets) ? it.sets : []).filter(q => q && num(q.w) !== null && num(q.r) !== null).map(q => ({ w: q.w, r: q.r }));
      return sets.length ? [{ slot: it.slot, variant: it.variant, planned: num(it.planned, 20) || sets.length, sets }] : [];
    });
    return [{ ...base, type: 'strength', letter: x.letter, week: Math.min(12, Math.max(1, Math.round(num(x.week, 12) || 1))), light: !!x.light, ...(x.place === 'home' ? { place: 'home' } : {}), ...(num(x.kcal, 1e5) ? { kcal: x.kcal } : {}), items }];
  });
  for (const [d, v] of Object.entries(raw.log || {})) {
    if (!isDate(d) || !v) continue;
    const day = {};
    for (const f of ['weight', 'waist', 'sleep', 'steps']) if (num(v[f])) day[f] = v[f];
    for (const f of ['energy', 'sleepQ', 'bloat']) if ([1, 2, 3, 4, 5].includes(v[f])) day[f] = v[f];
    if (typeof v.note === 'string' && v.note.trim()) day.note = v.note.slice(0, 90);
    if (Object.keys(day).length) out.log[d] = day;
  }
  for (const [d, list] of Object.entries(raw.food || {})) {
    if (!isDate(d) || !Array.isArray(list)) continue;
    out.food[d] = list.filter(Boolean).map(f => ({ name: String(f.name || 'Yemək').slice(0, 60), kcal: num(f.kcal) || 0, protein: num(f.protein) || 0 }));
  }
  out.verdicts = (Array.isArray(raw.verdicts) ? raw.verdicts : []).filter(v => isDate(v?.date) && ['better', 'same', 'unsure'].includes(v.v)).map(v => ({ key: String(v.key).slice(0, 40), date: v.date, v: v.v }));
  for (const [d, v] of Object.entries(raw.weekly || {})) if (isDate(d) && ['same', 'up', 'recover'].includes(v)) out.weekly[d] = v;
  return out;
}

export let state = fresh();
export let loadError = false;

export function load() {
  const text = localStorage.getItem(KEY);
  if (!text) return;
  try {
    const raw = JSON.parse(text);
    state = sanitize(raw);
    state.draft = raw.draft || null;
    state.live = raw.live || null;
    state.quote = raw.quote || null;
    state.greeted = raw.greeted || null;
  } catch {
    // Oxunmayan məlumatın üstünə yazmırıq, kənara saxlayırıq.
    localStorage.setItem(`${KEY}-zədəli-${Date.now()}`, text);
    loadError = true;
  }
}

export function save() {
  try { localStorage.setItem(KEY, JSON.stringify(state)); return true; }
  catch { return false; }
}
export function replaceState(next) { state = next; return save(); }
export function resetState() { state = fresh(); return save(); }

// Şəkillər photos.js-də şifrələnib saxlanılır. Nüsxəyə açıq halda yazılır, yoxsa başqa telefonda açılmazdı.
export function exportBackup(photos) {
  const { draft, live, quote, greeted, ...rest } = state;
  return JSON.stringify({ ...rest, photos });
}
export function parseBackup(text) {
  const raw = JSON.parse(text);
  const photos = (Array.isArray(raw.photos) ? raw.photos : []).filter(p =>
    p && isDate(p.date) && num(p.id, 1e15) && /^data:image\/jpeg;base64,[A-Za-z0-9+/=]+$/.test(p.data))
    .map(({ id, date, data, pose }) => ({ id, date, data, pose: ['front', 'side', 'back'].includes(pose) ? pose : 'front' }));
  return { state: sanitize(raw), photos };
}
