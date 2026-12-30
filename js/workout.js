// Zal rejimi: set cədvəli, istirahət pəncərəsi, plank saniyəölçəni.
import * as P from './plan.js';
import * as E from './engine.js';
import { formSlot } from './form.js';
import { thumb } from './figures.js';
import { homeWorkout, homeVariant, homeOptions } from './home.js';
import { $, esc, fmt, forInput, clock, today, st, save, recovering, isLight, isLong, bodyWeight, toast, hideToast, nav, unlockAudio, beep, keepAwake, releaseAwake, setsText, setText } from './ui.js';

function buildItem(slot, index, week, light, id = st().settings.variants[slot]) {
  const ex = P.EXERCISES[slot], v = E.variantOf(slot, id);
  const g = E.suggest(slot, v.id, st().sessions, light);
  return { slot, variant: v.id, lo: g.lo, hi: g.hi, reason: g.reason, last: g.last && g.last.sets, from: g.last && Math.max(...g.last.sets.map(s => s.w)), to: g.weight,
    sets: Array.from({ length: E.setsFor(slot, index, week, recovering(), isLong()) }, () => ({ w: ex.timed ? '0' : forInput(g.weight), r: '', done: false })) };
}

// Əlavə hərəkətlər bir set az başlayır və həftənin set artımına düşmür.
export function addItem(slot, id) { const d = st().draft, it = buildItem(slot, 99, Math.min(d.week, 8), d.light, id); it.extra = true; d.items.push(it); }
export function applyVariant(slot, id) {
  const d = st().draft, i = d ? d.items.findIndex(x => x.slot === slot) : -1;
  if (i < 0 || d.items[i].variant === id || d.items[i].sets.some(s => s.done)) return;
  const { extra } = d.items[i];
  d.items[i] = { ...buildItem(slot, extra ? 99 : i, extra ? Math.min(d.week, 8) : d.week, d.light, id), ...(extra ? { extra } : {}) };
}

// Evdə çəki yoxdur: 0 hazır yazılır, istəyən bel çantasının çəkisini yaza bilər.
function homeBuild(o, i, week, light) { const it = buildItem(o.slot, i, week, light, o.id); it.plan = o.plan; it.sets.forEach(s => { s.w ||= '0'; }); return it; }
export function setHomeItem(plan, slot, id) {
  const d = st().draft, i = d.items.findIndex(x => x.plan === plan);
  st().settings.home.picks[plan] = `${slot}/${id}`;
  if (i >= 0 && !d.items[i].sets.some(s => s.done)) d.items[i] = homeBuild({ plan, slot, id }, i, d.week, d.light);
}

export function startWorkout(letter) {
  const t = today(), all = st().sessions;
  if (st().live) return toast('Əvvəl açıq qalan kardionu bitir.');
  if (!st().draft) {
    if (all.some(s => s.type === 'strength' && s.date === t)) return toast('Bu gün artıq güc məşqi etmisən.');
    if (all.some(s => s.type === 'strength' && s.date === E.addDays(t, -1)) && !confirm('Dünən güc məşqi etmisən. Plan arada ən azı 1 gün istəyir. Yenə də başlayaq?')) return;
    return askPlace(letter);
  }
  nav.go('workout');
}
function begin(letter, place) {
  const t = today(), week = E.programWeek(st().settings.start, t), light = isLight(week, t), old = st().draft;
  const items = place === 'home' ? homeWorkout(letter, st().settings.home).map((o, i) => homeBuild(o, i, week, light)) : P.WORKOUTS[letter].map((s, i) => buildItem(s, i, week, light));
  st().draft = { letter, date: t, week, light, startedAt: Date.now(), ...(old ? { startedAt: old.startedAt, pausedMs: old.pausedMs } : {}), place, items };
  save(); placeBox.close(); stopTimer(); nav.go('workout'); scrollTo(0, 0);
}

/* ---------- Zaldasan, yoxsa evdə? ---------- */
const placeBox = document.createElement('dialog');
placeBox.className = 'picker placebox'; placeBox.setAttribute('aria-labelledby', 'placetitle');
document.body.append(placeBox);
placeBox.addEventListener('click', e => { if (e.target === placeBox) placeBox.close(); });
const HOUSE = '<svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><path d="M4 11l8-7 8 7v9h-5v-6H9v6H4z"/></svg>', BAR = '<svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><path d="M3 9v6M6 6v12M18 6v12M21 9v6M6 12h12"/></svg>';
function askPlace(letter, home = false) {
  const h = st().settings.home, week = E.programWeek(st().settings.start, today());
  const head = t => `<header><h2 id="placetitle">${t}</h2><button class="round" data-act="closeplace" aria-label="Bağla">×</button></header>`;
  placeBox.innerHTML = !home
    ? `${head('Zaldasan, yoxsa evdə?')}<div class="places"><button data-act="placegym" data-letter="${letter}">${BAR}<b>Zalda</b><small>Məşq ${letter}, çəki və trenajorla</small></button><button data-act="placehome" data-letter="${letter}">${HOUSE}<b>Evdə</b><small>Məşq ${letter}, eyni əzələlərə alətsiz</small></button></div>`
    : `${head(`Evdə Məşq ${letter}`)}<p>Evdə nə var? Heç biri yoxdursa, elə başla.</p><div class="btns gear">${[['bar', 'Turnik'], ['dip', 'Paralel qol']].map(([k, n]) => `<button class="chip" data-act="homegear" data-id="${k}" data-letter="${letter}" aria-pressed="${h[k]}">${n}</button>`).join('')}</div>
      <ul class="homelist">${homeWorkout(letter, h).map((o, i) => { const v = homeVariant(o), q = E.rangeOf(o.slot, o.id); return `<li>${thumb(o.id)}<span><b>${v.name}</b><small>${P.GROUPS[P.EXERCISES[o.slot].group]}, ${E.setsFor(o.slot, i, week, recovering(), isLong())} × ${q.lo}–${q.hi}${P.EXERCISES[o.slot].timed ? ' san' : ''}</small></span></li>`; }).join('')}</ul>
      <button class="btn big" data-act="gohome" data-letter="${letter}">Evdə Başla</button>`;
  if (!placeBox.open) placeBox.showModal();
  if (home) placeBox.scrollTop = 0;
}

const hint = (it, ex) => {
  switch (it.reason) {
    case 'up': return ex.timed ? 'Bu gün +5 saniyə' : `Bu gün +${fmt(it.to - it.from, 2)} kq`;
    case 'reps': return `Bu gün hədəf ${it.lo}–${it.hi} təkrar`;
    case 'harder': return 'Asanlaşıb: çəki əlavə et və ya çətin variant seç';
    case 'cut': return 'Bu gün −10%, yenidən qalx';
    case 'light': return 'Yüngül həftə: eyni çəki, az set';
    case 'return': return 'Əvvəlki çəkiyə qayıt';
    case 'deload': return 'Deload: çəki 10% azaldı';
    case 'first': return ex.timed ? 'İlk dəfə: 30–45 saniyə saxla' : E.variantOf(it.slot, it.variant).bw ? 'Texnika pozulmamış dayan, 2–3 təkrar ehtiyatda qalsın' : `Elə çəki seç ki, ${it.lo} təkrardan sonra daha 3 təkrar edə biləsən`;
    default: return '';
  }
};
const warmText = item => {
  if (E.variantOf(item.slot, item.variant).bw && !E.parseNum(item.sets[0].w)) return 'İsinmə: asan variantla 5–8 təkrar';
  const w = E.warmup(E.parseNum(item.sets[0].w), E.variantOf(item.slot, item.variant).inc);
  return w.length ? `İsinmə: ${w.map(x => `${fmt(x.w, 2)}×${x.r}`).join(', sonra ')}` : 'İsinmə: iş çəkisinin 50%-i ilə 8, 75%-i ilə 4 təkrar';
};

function card(item, i, d) {
  const ex = P.EXERCISES[item.slot], v = E.variantOf(item.slot, item.variant), t = ex.timed;
  const started = item.sets.some(s => s.done), all = item.sets.every(s => s.done), note = st().notes[item.variant];
  return `<article class="ex ${all ? 'all' : ''}">
    <div class="exhead"><h2>${v.name}</h2><button class="zoom" data-act="zoomfig" data-form-id="${item.slot}/${v.id}" aria-label="${v.name}: vizualı böyüt">${thumb(v.id)}</button></div>
    <p class="meta">${item.sets.length} × ${item.lo}–${item.hi}${t ? ' san' : ''}, fasilə ${ex.restText}${v.unit && !t ? `, çəki: ${v.unit}` : ''}</p>
    ${started ? '' : `<div class="btns">${item.plan && homeOptions(item.plan, st().settings.home).length < 2 ? '' : `<button class="chip" data-act="swap" data-slot="${item.slot}" data-id="${v.id}" data-plan="${item.plan || ''}">Başqa hərəkət</button>`}${item.extra ? `<button class="chip" data-act="dropex" data-i="${i}">Çıxar</button>` : ''}</div>`}
    <p class="last">${item.last ? `<span>Keçən dəfə: ${setsText(item.last, t)}</span>` : ''}${hint(item, ex) ? `<b class="${item.reason}">${hint(item, ex)}</b>` : ''}</p>
    ${note ? `<p class="mynote">${esc(note)}</p>` : ''}
    ${i < 2 ? `<p class="warm" data-warm="${i}">${warmText(item)}</p>` : ''}
    <div class="sets ${t ? 'timed' : ''}">
      <div class="sethead"><span>Set</span><span>Əvvəlki</span>${t ? '' : '<span>kq</span>'}<span>${t ? 'Saniyə' : 'Təkrar'}</span><span></span></div>
      ${item.sets.map((s, j) => {
        const at = `data-i="${i}" data-j="${j}"`, off = s.done ? 'disabled' : '', prev = item.last?.[j];
        return `<div class="set ${s.done ? 'done' : ''}"><b>${j + 1}</b><span class="prev">${prev ? setText(prev, t) : '–'}</span>
        ${t ? '' : `<span class="step"><button data-act="step" data-by="-1" ${at} ${off} aria-label="${j + 1}. set, çəkini azalt">−</button><input inputmode="decimal" autocomplete="off" aria-label="${j + 1}. set, çəki" data-set="w" ${at} value="${esc(s.w)}" placeholder="kq" ${off}><button data-act="step" data-by="1" ${at} ${off} aria-label="${j + 1}. set, çəkini artır">+</button></span>`}
        <span class="rep"><input inputmode="numeric" autocomplete="off" aria-label="${j + 1}. set, ${t ? 'saniyə' : 'təkrar'}" data-set="r" ${at} value="${esc(s.r)}" placeholder="${item.lo}–${item.hi}" ${off}>${t && !s.done ? `<button class="mini" data-act="hold" ${at}>Başla</button>` : ''}</span>
        <button class="check" data-act="check" ${at} aria-pressed="${s.done}" aria-label="${j + 1}. set edildi">✓</button></div>`;
      }).join('')}
    </div>
    <details><summary>Düzgün forma</summary>${formSlot(item.slot, v.id)}${ex.coach && d.week <= 2 ? '<p><b>İlk 2 həftə məşqçidən texnikana baxmasını xahiş et.</b></p>' : ''}</details>
  </article>`;
}

const PP = play => `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${play ? 'M8 5l11 7-11 7z' : 'M8 5v14M16 5v14'}"/></svg>`;
export function workoutView() {
  const d = st().draft, sum = f => d.items.reduce((n, i) => n + i.sets.filter(f).length, 0);
  const done = sum(s => s.done), total = sum(() => true);
  return `<header class="wtop"><button class="round" data-act="tab" data-tab="today" aria-label="Bugün səhifəsinə qayıt">‹</button>
      <div class="${d.pausedAt ? 'off' : ''}"><b id="elapsed" role="timer">${clock(E.workedMs(d, Date.now()) / 1000)}</b><span>${d.pausedAt ? 'Pauzada' : `${d.place === 'home' ? 'Evdə ' : 'Məşq '}${d.letter}`}, ${done}/${total} set</span></div>
      <button class="round wpause ${d.pausedAt ? 'on' : ''}" data-act="wpause" aria-label="${d.pausedAt ? 'Məşqə davam et' : 'Məşqi pauza et'}">${PP(d.pausedAt)}</button><button class="btn small" data-act="finish">Bitir</button><i style="transform:scaleX(${done / total})"></i></header>
    <div class="btns wacts">${d.place === 'home' ? '' : `<button class="chip" data-act="deload" ${d.deload ? 'disabled' : ''}>Deload −10%</button>`}${done ? '' : `<button class="chip" data-act="changeplace">${d.place === 'home' ? 'Zala keç' : 'Evə keç'}</button>`}<button class="chip bad" data-act="discard">Məşqi ləğv et</button></div>
    <p class="lead">${d.place === 'home' ? `5 dəqiqə yerində yeriş və oynaq isinməsi ilə başla. Stul, turnik və masa möhkəm dayansın. ${d.light ? '' : `Çəki az olduğu üçün seti axıra yaxın apar: ${d.week <= 2 ? '2–3' : '1–2'} təkrar ehtiyatda qalsın.`}` : `5 dəqiqə yüngül velosiped və ya yerişlə başla. ${d.light ? 'Setin sonunda 4 təkrar ehtiyatda qalsın.' : `Setin sonunda ${E.phaseOf(d.week).rir} təkrar ehtiyatda qalsın.`}`}</p>
    ${d.items.map((it, i) => card(it, i, d)).join('')}
    <button class="btn ghost wide" data-act="addex">Hərəkət əlavə et</button>
    <aside class="note warn">Sinə ağrısı, bayılma, güclü təngnəfəslik və ya kəskin oynaq ağrısı olarsa, məşqi dayandır və həkimə müraciət et.</aside>
    <button class="btn big" data-act="finish">Məşqi bitir</button><button class="btn ghost danger" data-act="discard">Məşqi ləğv et</button>`;
}
setInterval(() => { const el = $('#elapsed'); if (el && st().draft) el.textContent = clock(E.workedMs(st().draft, Date.now()) / 1000); }, 1000);

/* ---------- Pauza: məşqin və istirahətin vaxtı birlikdə dayanır ---------- */
const box = document.createElement('dialog');
box.className = 'picker pausebox'; box.setAttribute('aria-labelledby', 'pausetitle');
document.body.append(box);
box.addEventListener('click', e => { if (e.target === box) box.close(); });
function pause() {
  const d = st().draft;
  if (timer?.mode === 'hold') stopTimer(); // yarımçıq plank yazılmır
  d.pausedAt = Date.now(); save(); releaseAwake();
  if (timer) $('#timer').hidden = true;
  nav.render();
  const all = d.items.flatMap(i => i.sets), done = all.filter(s => s.done).length;
  box.innerHTML = `<h2 id="pausetitle">Məşq pauzadadır</h2><p class="bigtime">${clock(E.workedMs(d, Date.now()) / 1000)}</p><p class="muted">${done}/${all.length} set edilib. Qeydlərin yadda qalır, tətbiqi bağlaya da bilərsən.</p>
    <button class="btn big" data-act="wpause">Davam et</button><button class="btn ghost wide" data-act="finish">Məşqi bitir</button><button class="btn ghost wide danger" data-act="discard">Məşqi ləğv et</button>`;
  box.showModal();
}
function resume() {
  const d = st().draft, gap = Date.now() - d.pausedAt;
  d.pausedMs = (d.pausedMs || 0) + gap; d.pausedAt = null;
  if (timer) { timer.end += gap; timer.from += gap; $('#timer').hidden = false; paintTimer(); }
  save(); box.close(); keepAwake(); nav.render();
}
function discard() {
  const n = st().draft.items.flatMap(i => i.sets).filter(s => s.done).length;
  if (!confirm(n ? `Məşqi ləğv edək? ${n} edilmiş set silinəcək və geri qayıtmayacaq.` : 'Məşqi ləğv edək? Heç nə yadda saxlanmayacaq.')) return;
  st().draft = null;
  save(); box.close(); stopTimer(); releaseAwake(); nav.go('today'); toast('Məşq ləğv edildi.');
}

const input = (f, i, j) => $(`[data-set=${f}][data-i="${i}"][data-j="${j}"]`);
// Çəki sonrakı edilməmiş setlərə də keçir. Ekran yenidən çəkilmir ki, toxunuş itməsin.
export function editSet(el) {
  const i = +el.dataset.i, j = +el.dataset.j, item = st().draft.items[i];
  item.sets[j][el.dataset.set] = el.value;
  if (el.dataset.set === 'w') {
    item.sets.forEach((s, k) => { if (k > j && !s.done) { s.w = el.value; input('w', i, k).value = el.value; } });
    const warm = $(`[data-warm="${i}"]`);
    if (warm) warm.textContent = warmText(item);
  }
  save();
}

function checkSet(i, j) {
  const item = st().draft.items[i], s = item.sets[j], ex = P.EXERCISES[item.slot];
  unlockAudio();
  if (s.done) { s.done = false; save(); return nav.render(); }
  const w = ex.timed ? 0 : E.parseNum(s.w), r = E.parseNum(s.r);
  if (w === null) { toast('Çəkini yaz. Çəkisizdirsə, 0 yaz.'); return input('w', i, j).focus(); }
  if (!r || !Number.isInteger(r)) { toast(ex.timed ? 'Neçə saniyə saxladığını yaz.' : 'Neçə təkrar etdiyini yaz.'); return input('r', i, j).focus(); }
  if (st().draft.pausedAt) resume(); // set qeyd olunursa, məşq davam edir
  s.done = true;
  save(); nav.render();
  const next = st().draft.items.flatMap(x => x.sets.map((y, n) => ({ x, y, n }))).find(o => !o.y.done);
  const same = item.sets.findIndex(y => !y.done);
  if (!next) { stopTimer(); toast('Bütün setlər bitdi. “Bitir” düyməsinə bas.'); }
  else startTimer('rest', ex.rest, null, same >= 0 ? `Növbəti: ${same + 1}. set` : `Növbəti: ${E.variantOf(next.x.slot, next.x.variant).name}`);
}

function finish() {
  const d = st().draft;
  const items = d.items.map(it => ({ slot: it.slot, variant: it.variant, planned: it.sets.length,
    sets: it.sets.filter(s => s.done).map(s => ({ w: E.parseNum(s.w) ?? 0, r: E.parseNum(s.r) })) })).filter(it => it.sets.length);
  if (!items.length) return toast('Hələ heç bir set qeyd olunmayıb.');
  const missing = d.items.reduce((n, i) => n + i.sets.filter(s => !s.done).length, 0);
  if (missing && !confirm(`${missing} set qeyd olunmayıb. Məşqi belə bitirək?`)) return;
  const minutes = Math.min(180, Math.max(1, Math.round(E.workedMs(d, Date.now()) / 60000)));
  const kg = bodyWeight(), id = Date.now();
  st().sessions.push({ id, type: 'strength', date: d.date, letter: d.letter, week: d.week, light: d.light, minutes, ...(d.place === 'home' ? { place: 'home' } : {}), ...(kg ? { kcal: Math.round(5 * kg * minutes / 60) } : {}), items });
  st().draft = null;
  save(); box.close(); stopTimer(); releaseAwake(); hideToast();
  nav.summary = id;
  nav.go('summary');
}

/* ---------- İstirahət pəncərəsi: bitmə vaxtı saxlanılır, arxa planda da vaxt düzgün qalır ---------- */
let timer = null, tick = null;
const R = 34, LEN = 2 * Math.PI * R;
function startTimer(mode, seconds, target, next = '') {
  timer = { mode, target, total: seconds, end: Date.now() + seconds * 1000, from: Date.now(), rang: false };
  clearInterval(tick);
  tick = setInterval(paintTimer, 250);
  const hold = mode === 'hold', el = $('#timer');
  el.hidden = false; el.classList.remove('rang');
  document.body.classList.add('timing');
  el.innerHTML = `<div class="dial"><svg viewBox="0 0 80 80" aria-hidden="true"><circle cx="40" cy="40" r="${R}"/><circle class="run" cx="40" cy="40" r="${R}" stroke-dasharray="${LEN}"/></svg><b role="timer"></b></div>
    <div class="tinfo"><span class="ttitle">${hold ? E.variantOf(st().draft.items[target.i].slot, st().draft.items[target.i].variant).name : 'İstirahət'}</span><small>${hold ? `Hədəf ${seconds} saniyə` : next}</small>
    <div>${hold ? '<button class="btn small" data-act="holdstop">Bitir</button>' : '<button class="mini" data-act="rest-15">−15</button><button class="mini" data-act="rest+15">+15</button><button class="btn small" data-act="restskip">Keç</button>'}</div></div>`;
  paintTimer();
}
export function paintTimer() {
  if (!timer || st().draft?.pausedAt) return;
  const hold = timer.mode === 'hold', left = (timer.end - Date.now()) / 1000;
  $('#timer b').textContent = clock(hold ? (Date.now() - timer.from) / 1000 : Math.ceil(left));
  const part = Math.min(1, Math.max(0, hold ? 1 - left / timer.total : left / timer.total));
  $('#timer .run').style.strokeDashoffset = LEN * (1 - part);
  if (left <= 0 && !timer.rang) { timer.rang = true; beep(); $('#timer').classList.add('rang'); if (!hold) $('.ttitle').textContent = 'Növbəti set vaxtıdır'; }
  if (!hold && left < -20) stopTimer();
}
export function stopTimer() {
  timer = null; clearInterval(tick);
  $('#timer').hidden = true;
  document.body.classList.remove('timing');
}

export const ACT = {
  start: b => { unlockAudio(); startWorkout(b.dataset.letter); },
  placegym: b => begin(b.dataset.letter, 'gym'),
  placehome: b => askPlace(b.dataset.letter, true),
  gohome: b => begin(b.dataset.letter, 'home'),
  closeplace: () => placeBox.close(),
  homegear: b => { const h = st().settings.home; h[b.dataset.id] = !h[b.dataset.id]; save(); const y = placeBox.scrollTop; askPlace(b.dataset.letter, true); placeBox.scrollTop = y; $(`.gear [data-id=${b.dataset.id}]`, placeBox).focus(); },
  changeplace: () => { const d = st().draft; if (d.place === 'home') begin(d.letter, 'gym'); else askPlace(d.letter, true); },
  check: b => checkSet(+b.dataset.i, +b.dataset.j),
  step: b => {
    const i = +b.dataset.i, j = +b.dataset.j, it = st().draft.items[i], el = input('w', i, j);
    el.value = forInput(Math.max(0, (E.parseNum(it.sets[j].w) || 0) + b.dataset.by * E.variantOf(it.slot, it.variant).inc));
    editSet(el);
  },
  deload: () => {
    const d = st().draft;
    if (!confirm('Qalan setlərin çəkisi 10% azalsın? Bu məşq yüngül sayılacaq, növbəti dəfə əvvəlki çəkiyə qayıdacaqsan.')) return;
    for (const it of d.items) {
      const { inc } = E.variantOf(it.slot, it.variant);
      let cut = false;
      for (const s of it.sets) { const w = E.parseNum(s.w); if (!s.done && w > 0 && inc) { s.w = forInput(Math.max(inc, Math.floor(w * 0.9 / inc + 1e-9) * inc)); cut = true; } }
      if (cut) it.reason = 'deload';
    }
    d.light = d.deload = true;
    save(); nav.render();
  },
  dropex: b => { st().draft.items.splice(+b.dataset.i, 1); save(); nav.render(); },
  hold: b => { unlockAudio(); if (st().draft.pausedAt) resume(); startTimer('hold', st().draft.items[+b.dataset.i].hi, { i: +b.dataset.i, j: +b.dataset.j }); },
  holdstop: () => {
    const { i, j } = timer.target, sec = Math.floor((Date.now() - timer.from) / 1000);
    stopTimer();
    if (sec < 1) return;
    st().draft.items[i].sets[j].r = String(sec);
    checkSet(i, j);
  },
  'rest-15': () => { timer.end -= 15000; paintTimer(); },
  'rest+15': () => { timer.end = Math.max(timer.end, Date.now()) + 15000; timer.total = Math.max(timer.total, (timer.end - Date.now()) / 1000); timer.rang = false; $('#timer').classList.remove('rang'); $('.ttitle').textContent = 'İstirahət'; paintTimer(); },
  restskip: stopTimer,
  finish,
  wpause: () => { if (st().draft.pausedAt) resume(); else pause(); },
  discard,
};
