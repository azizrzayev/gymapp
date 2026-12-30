// Ekranların ortaq köməkçiləri.
import * as P from './plan.js';
import * as E from './engine.js';
import * as S from './store.js';

export const $ = (q, el = document) => el.querySelector(q);
export const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
export const fmt = (n, d = 1) => {
  const [a, b] = String(+Number(n).toFixed(d)).split('.');
  return a.replace(/\B(?=(\d{3})+$)/g, '\u00a0') + (b ? ',' + b : '');
};
export const forInput = (n, d = 2) => n === null || n === undefined ? '' : fmt(n, d).replace(/\u00a0/g, '');
export const km = m => (m / 1000).toFixed(2).replace('.', ',');
export const clock = sec => {
  const s = Math.max(0, Math.floor(sec)), h = Math.floor(s / 3600), m = Math.floor(s / 60) % 60, r = String(s % 60).padStart(2, '0');
  return h ? `${h}:${String(m).padStart(2, '0')}:${r}` : `${m}:${r}`;
};
export const pace = (sec, m) => m >= 50 && sec > 0 && sec / m * 1000 < 3600 ? clock(Math.round(sec / m * 1000)) : '–';

const MONTHS = ['yanvar', 'fevral', 'mart', 'aprel', 'may', 'iyun', 'iyul', 'avqust', 'sentyabr', 'oktyabr', 'noyabr', 'dekabr'];
export const dateText = key => { const [, m, d] = key.split('-').map(Number); return `${d} ${MONTHS[m - 1]}`; };
export const today = () => E.toKey(new Date());
export const st = () => S.state;
export const save = () => { const ok = S.save(); if (!ok) toast('Yaddaş doludur, qeyd saxlanmadı. Profildən ehtiyat nüsxəsi çıxar.'); return ok; };
// 1-ci, 3-cü, 6-cı, 9-cu, 10-cu
export const nth = n => n + ({ 3: '-cü', 4: '-cü', 6: '-cı', 9: '-cu', 10: '-cu' }[n] || '-ci');

export const recovering = (date = today()) => !!st().settings.recoveryUntil && date <= st().settings.recoveryUntil;
export const isLong = () => st().settings.volume !== 'pdf';
export const isLight = (week, date) => week === 7 || recovering(date);
export const bodyWeight = () => Object.entries(st().log).filter(([, v]) => v.weight).sort((a, b) => a[0] < b[0] ? 1 : -1)[0]?.[1].weight || st().settings.weight;
export const streak = (sessions = st().sessions) => E.streakInfo({ start: st().settings.start, today: today(), sessions, sched: st().settings.sched, freezePerMonth: st().settings.freeze });
export const planToday = () => E.dayPlan(st().settings.start, today(), st().sessions, st().settings.sched);

let toastTimer;
export function toast(text) {
  const el = $('#toast');
  el.textContent = text;
  el.classList.add('on');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(hideToast, 3500);
}
export function hideToast() { $('#toast').classList.remove('on'); }

const I = d => `<svg class="ic" viewBox="0 0 24 24" aria-hidden="true">${d}</svg>`;
export const ICON = {
  strength: I('<path d="M2 12h20M6 6v12M18 6v12M9 8.5v7M15 8.5v7"/>'),
  cardio: I('<circle cx="15" cy="4.5" r="1.8"/><path d="M7 9l4-2 4 2 1 4 4 1M13 9l-2 5 4 3v5M11 14l-2 4H4"/>'),
  walk: I('<path d="M12 21s-7-4.4-9-9c-1.500-4 3-8 6.500-6 1.300.7 2 1.500 2.500 2.500.5-1 1.200-1.800 2.500-2.500 3.500-2 8 2 6.500 6-2 4.600-9 9-9 9z"/>'),
  rest: I('<path d="M20 14.500A8.500 8.500 0 0 1 9.500 4 8.500 8.500 0 1 0 20 14.500z"/>'),
  run: I('<circle cx="15" cy="4.500" r="1.800"/><path d="M7 9l4-2 4 2 1 4 4 1M13 9l-2 5 4 3v5M11 14l-2 4H4"/>'),
  walking: I('<circle cx="13" cy="4" r="1.800"/><path d="M12 8l-3 3v3M12 8l1 6-3 8M13 14l3 3 1 5M12 8l4 4h2"/>'),
  bike: I('<circle cx="5.500" cy="16.500" r="3.500"/><circle cx="18.500" cy="16.500" r="3.500"/><path d="M5.500 16.500L9 9h6l3.500 7.500M9 9l4 7.500L15 9M8 7h3M15 9l-1-3h3"/>'),
  flame: '<svg class="ic flame" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2c1 4 6 6 6 12a6 6 0 0 1-12 0c0-3 1.500-4.500 2.500-6 .6 1.500 1.200 2 2 2.300C10.300 7.500 10.500 4.500 12 2z"/></svg>',
  shield: I('<path d="M12 3l7 3v5c0 5-3 8-7 10-4-2-7-5-7-10V6z"/>'),
};
export const kindIcon = k => k === 'walk' ? ICON.walking : k === 'bike' ? ICON.bike : ICON.run;

// main.js doldurur: ekranlar bir-birini dairəvi import etmədən dəyişə bilsin.
export const nav = { tab: 'today', go: () => {}, render: () => {} };

/* ---------- Səs və ekranı açıq saxlamaq ---------- */
let audio = null, lock = null;
export function unlockAudio() {
  try { audio ||= new (window.AudioContext || window.webkitAudioContext)(); if (audio.state !== 'running') audio.resume(); } catch { /* səssiz davam et */ }
}
export function beep() {
  if (!st().settings.sound || !audio) return;
  [0, 0.25, 0.5].forEach(t => {
    const o = audio.createOscillator(), g = audio.createGain();
    o.frequency.value = 880; o.connect(g).connect(audio.destination);
    g.gain.setValueAtTime(0.4, audio.currentTime + t);
    g.gain.exponentialRampToValueAtTime(0.001, audio.currentTime + t + 0.2);
    o.start(audio.currentTime + t); o.stop(audio.currentTime + t + 0.2);
  });
}
export async function keepAwake() {
  if (st().draft?.pausedAt) return;
  if (lock || document.hidden || !['workout', 'live'].includes(nav.tab)) return;
  try { lock = await navigator.wakeLock?.request('screen'); lock?.addEventListener('release', () => { lock = null; }); } catch { lock = null; }
}
export function releaseAwake() { lock?.release(); lock = null; }

export async function shareFile(file) {
  if (navigator.canShare?.({ files: [file] })) {
    try { await navigator.share({ files: [file] }); return; } catch (e) { if (e.name === 'AbortError') return; }
  }
  const a = document.createElement('a');
  a.href = URL.createObjectURL(file); a.download = file.name; a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 10000);
}

export const variantName = it => E.variantOf(it.slot, it.variant).name;
export const setText = (s, timed) => timed ? `${s.r} san` : s.w > 0 ? `${fmt(s.w, 2)}×${s.r}` : `${s.r} təkrar`;
export const setsText = (sets, timed) => sets.map(s => setText(s, timed)).join(', ');
export const isTimed = slot => !!P.EXERCISES[slot].timed;
