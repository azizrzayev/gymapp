// Qeydiyyat və gündəlik irəliləyiş pəncərəsi.
import * as P from './plan.js';
import * as E from './engine.js';
import { $, esc, forInput, dateText, today, st, save, streak, planToday, recovering, isLong, ICON, nav, toast, unlockAudio } from './ui.js';
import { mascot } from './art.js';
import { stepsOf, stepBar } from './steps.js';

export const joined = () => !!st().settings.joined;
export const dayText = d => `${P.WEEKDAYS[E.weekday(d)]}, həftənin ${E.weekday(d) + 1}${{ 1: '-ci', 2: '-ci', 3: '-cü', 4: '-cü', 5: '-ci', 6: '-cı', 7: '-ci' }[E.weekday(d) + 1]} günü`;
export const programDay = (d = today()) => E.diffDays(st().settings.start, d) + 1;

/* ---------- Qeydiyyat ---------- */
const FIELDS = [
  ['name', 'Ad', 'text', 'given-name', 1], ['surname', 'Soyad', 'text', 'family-name', 1],
  ['age', 'Yaş', 'numeric', 'off', 1, 'yaş', 14, 90], ['weight', 'Çəki', 'decimal', 'off', 1, 'kq', 35, 300],
  ['height', 'Boy', 'numeric', 'off', 1, 'sm', 120, 230], ['email', 'E-poçt (istəyə görə)', 'email', 'email', 0],
];
export function signupView() {
  const s = st().settings, old = st().sessions.length;
  return `<div class="signup"><header>${mascot('wait')}<h1>12 həftəlik yolun buradan başlayır</h1><p>Özünü tanıt. Hansı gün Məşq A, Məşq B, kardio və ya bərpa olacağına tətbiq özü qərar verəcək.</p></header>
    <form id="signup" novalidate><div class="fields">${FIELDS.map(([k, label, mode, auto, need, unit]) => `<label class="field ${k === 'email' ? 'full' : ''}"><span>${label}</span><span class="inp"><input name="${k}" inputmode="${mode}" autocomplete="${auto}" ${k === 'email' ? 'type="email"' : ''} maxlength="${k === 'email' ? 80 : 30}" ${need ? 'required' : ''} aria-describedby="err-${k}" value="${esc(unit ? forInput(s[k], 1) : s[k] || '')}">${unit ? `<i>${unit}</i>` : ''}</span><small class="err" id="err-${k}"></small></label>`).join('')}</div>
    <p class="muted">Məlumatın yalnız bu telefonda qalır, heç yerə göndərilmir. Bu, onlayn hesab deyil, ona görə parol da yoxdur.${old ? ` Əvvəlki ${old} qeydin yerində qalır.` : ''}</p>
    <button class="btn big">Start My Journey</button></form>
    <label class="textbtn file">Nüsxəm var, bərpa et<input type="file" accept=".json,application/json" id="import"></label></div>`;
}
export function submitSignup(form) {
  const f = new FormData(form), out = {};
  let bad = null;
  for (const [k, label, , , need, unit, lo, hi] of FIELDS) {
    const raw = String(f.get(k) || '').trim(), n = unit ? E.parseNum(raw) : null;
    const err = need && !raw ? `${label} yaz.` : unit && (n === null || n < lo || n > hi) ? `${lo} ilə ${hi} arasında yaz.` : k === 'age' && !Number.isInteger(n) ? 'Tam rəqəm yaz.' : k === 'email' && raw && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(raw) ? 'Ünvanı ad@poct.com kimi yaz.' : '';
    $(`#err-${k}`, form).textContent = err;
    form.elements[k].setAttribute('aria-invalid', !!err);
    if (err) bad ||= form.elements[k];
    out[k] = unit ? n : raw;
  }
  if (bad) return bad.focus();
  const s = st().settings, t = today();
  Object.assign(s, out, { joined: t });
  // Əvvəl məşq qeydi yoxdursa, proqram məhz bu gün başlayır.
  if (!st().sessions.length || s.start > t) s.start = t;
  st().greeted = null;
  if (save()) { nav.go('today'); greet(); }
}

/* ---------- Gündəlik pəncərə: gündə bir dəfə ---------- */
const box = document.createElement('dialog');
box.className = 'picker greet'; box.setAttribute('aria-labelledby', 'greettitle');
document.body.append(box);
box.addEventListener('click', e => { if (e.target === box) box.close(); });

// Bu günün planı bağlansa seriya neçə olar: sabit "+1" yox, eyni qaydalarla hesablanır.
export function streakAfter(p = planToday()) {
  const add = { id: Date.now(), date: today(), minutes: 30, type: p.kind === 'strength' ? 'strength' : p.kind === 'cardio' ? 'cardio' : 'mobility', items: [], letter: p.letter };
  return streak([...st().sessions, add]).count;
}
export function task(p) {
  if (p.kind === 'strength') return { title: `Məşq ${p.letter}`, text: `${P.WORKOUTS[p.letter].length} hərəkət, təxminən ${E.estimateMinutes(p.letter, p.week, recovering(), isLong())} dəqiqə`, btn: `<button class="btn big" data-act="start" data-letter="${p.letter}">Məşqə Başla</button>` };
  if (p.kind === 'cardio') return { title: 'Kardio', text: '30 dəqiqə qaçış, yerimə və ya velosiped', btn: '<button class="btn big" data-act="prep">Kardioya Başla</button>' };
  return { title: p.blocked || p.kind === 'walk' ? 'Aktiv bərpa' : 'Tam istirahət', text: `${p.blocked ? 'Dünən güc məşqi etmisən. ' : ''}10 dəqiqə yüngül mobillik et`, btn: '<button class="btn big" data-act="tab" data-tab="today">Bugünə bax</button>' };
}
export function greet() {
  const t = today(), n = programDay(t);
  if (!joined() || st().greeted === t || box.open || document.querySelector('dialog[open]') || st().draft || st().live || nav.tab !== 'today' || n < 1) return;
  const p = planToday();
  if (p.done) return;
  const info = streak(), k = task(p), next = streakAfter(p), name = st().settings.name, rest = p.kind === 'walk' || p.kind === 'rest';
  const next3 = E.forecast(st().settings.start, t, st().sessions, st().settings.sched, 7).slice(1, 4);
  st().greeted = t; save();
  box.innerHTML = `<header><p class="muted">${dayText(t)}</p><button class="round" data-act="closegreet" aria-label="Bağla">×</button></header>
    <h2 id="greettitle">${n === 1 ? `${name ? `${esc(name)}, birinci` : 'Birinci'} günün` : 'Bugünkü irəliləyişin'}: ${k.title}</h2><p>${k.text}.</p>
    <div class="grow greetgrow">${ICON.flame}<b>${info.count} → ${next} gün</b><span>${rest ? 'mobillik etsən' : 'bunu etsən'}</span></div>
    ${n <= 84 ? `<div class="bar" role="img" aria-label="Proqramın ${n}-ci günü, cəmi 84"><i style="width:${Math.max(2, (n - 1) / 84 * 100)}%"></i></div><p class="muted">Proqramın ${n}/84 günü, ${E.programWeek(st().settings.start, t)}/12 həftə</p>` : ''}
    ${stepBar()}<p class="muted">Addım: ${stepsOf().toLocaleString('ru-RU')} / ${P.TARGETS.steps.toLocaleString('ru-RU')}</p>
    ${k.btn}<p class="muted">Sonra: ${next3.map(d => `${P.WEEKDAYS_SHORT[E.weekday(d.date)].replace(/\.$/, '')} ${d.kind === 'strength' ? `Məşq ${d.letter}` : { cardio: 'kardio', walk: 'bərpa', rest: 'istirahət' }[d.kind]}`).join(', ')}</p>`;
  box.showModal();
}
export const closeGreet = () => { if (box.open) box.close(); };
export const ACT = { closegreet: closeGreet };

/* ---------- 12 həftənin təqvimi ---------- */
export function calendar() {
  const { start, sched } = st().settings, t = today(), days = E.forecast(start, t, st().sessions, sched, 84, true), now = E.rawWeek(start, t);
  const mark = d => d.kind === 'strength' ? d.letter || '·' : { cardio: 'K', walk: '♥', rest: 'İ' }[d.kind];
  const name = d => d.kind === 'strength' ? d.letter ? `Məşq ${d.letter}` : 'buraxılıb' : { cardio: 'kardio', walk: 'aktiv bərpa', rest: 'istirahət' }[d.kind];
  return `<h2>Hansı gün nə var</h2><div class="cal"><div class="calrow calhead" aria-hidden="true"><b></b>${days.slice(0, 7).map(d => `<span>${P.WEEKDAYS_SHORT[E.weekday(d.date)].replace(/\.$/, '')}</span>`).join('')}</div>${Array.from({ length: 12 }, (_, w) => `<div class="calrow ${w + 1 === now ? 'now' : ''}"><b>${w + 1}<small>həftə</small></b>${days.slice(w * 7, w * 7 + 7).map(d => `<span class="${d.kind} ${d.state} ${d.date === t ? 'today' : ''}" title="${dateText(d.date)}: ${name(d)}" aria-label="${dateText(d.date)}: ${name(d)}"><small>${+d.date.slice(8)}</small>${mark(d)}</span>`).join('')}</div>`).join('')}</div>
    <p class="muted">A və B: güc məşqi, K: kardio, ♥: aktiv bərpa, İ: istirahət. Məşq buraxsan, A və B sırası özü düzəlir.</p>`;
}
