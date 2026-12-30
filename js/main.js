import * as P from './plan.js';
import * as E from './engine.js';
import * as S from './store.js';
import * as W from './workout.js';
import * as C from './cardio.js';
import * as F from './photos.js';
import * as L from './library.js';
import * as J from './start.js';
import * as T from './steps.js';
import * as DB from './photodb.js';
import { KINDS } from './geo.js';
import * as U from './update.js';
import { pickWord } from './words.js';
import { scene, mascot } from './art.js';
import { saveCard } from './card.js';
import { $, esc, fmt, forInput, km, clock, pace, dateText, today, st, save, nth, recovering, isLight, isLong, streak, planToday, toast, hideToast, ICON, kindIcon, nav, keepAwake, releaseAwake, unlockAudio, shareFile, variantName, setText, setsText, isTimed } from './ui.js';

const view = $('#view');
let renderedDay = today();
let planOpen = null, moving = false, movePick = null, lift = null, cardioKind = 'run', logOpen = false;
const KIND_NAME = { strength: 'Güc', cardio: 'Kardio', walk: 'Aktiv bərpa', rest: 'Tam istirahət' };
const letterYe = l => l === 'A' ? 'A-ya' : 'B-yə';

/* ================= Bugün ================= */
function weekDots() {
  const t = today(), states = { done: 'edildi', missed: 'buraxıldı', planned: 'planda', past: 'keçdi', before: 'proqramdan əvvəl' };
  return `<ol class="week">${E.weekView(st().settings.start, t, st().sessions, st().settings.sched).map((d, i) => `<li class="${d.state} ${d.date === t ? 'now' : ''}" aria-label="${P.WEEKDAYS[i]}: ${KIND_NAME[d.kind]}, ${states[d.state]}"><span>${P.WEEKDAYS_SHORT[i].replace(/\.$/, '')}</span><i class="${d.kind}">${d.state === 'done' ? '✓' : +d.date.slice(8)}</i></li>`).join('')}</ol>`;
}

function focusCard(p) {
  const raw = E.rawWeek(st().settings.start, today()), light = isLight(p.week, today());
  const wrap = (cls, title, text, body, art = cls) => `<section class="focus ${cls}">${scene(art)}<div><h1>${title}</h1><p>${text}</p>${body}</div></section>`;
  if (raw < 1) return wrap('walk', 'Hazırlıq', `Proqram ${dateText(st().settings.start)} başlayır, ${E.diffDays(today(), st().settings.start)} gün qalıb.`, '<button class="btn" data-act="tab" data-tab="plan">Məşqlərə bax</button>');
  if (p.kind === 'strength') {
    if (p.done) return wrap('strength', `Məşq ${p.letter} edildi`, `${p.done.minutes} dəqiqə, ${p.done.items.reduce((n, i) => n + i.sets.length, 0)} set. Sabah bərpa et.`, `<button class="btn ghost" data-act="summary" data-id="${p.done.id}">Nəticəyə bax</button>`);
    return wrap('strength', `Bugün: Məşq ${p.letter}`, `Tam bədən, ${P.WORKOUTS[p.letter].length} hərəkət, ~${E.estimateMinutes(p.letter, p.week, recovering(), isLong())} dəq.${light ? ' Yüngül həftə.' : ''}`, `<button class="btn" data-act="start" data-letter="${p.letter}">Məşqə Başla</button>`);
  }
  const makeup = p.makeup ? `<button class="textbtn" data-act="start" data-letter="${p.letter}">Buraxılan Məşq ${letterYe(p.letter)} bu gün başla</button>` : '';
  if (p.kind === 'cardio') {
    if (p.done) return wrap('cardio', 'Kardio edildi', `${p.done.dist ? `${km(p.done.dist)} km, ` : ''}${p.done.minutes} dəqiqə.`, `<button class="btn ghost" data-act="summary" data-id="${p.done.id}">Nəticəyə bax</button>${makeup}`);
    return wrap('cardio', 'Bugün: Kardio', '30 dəqiqə, qısa cümlələrlə danışa bildiyin temp.', `<div class="seg" role="group" aria-label="Kardio növü">${Object.entries(KINDS).map(([k, v]) => `<button data-act="kind" data-id="${k}" aria-pressed="${C.prep.kind === k}">${v.name}</button>`).join('')}</div>
      <button class="btn" data-act="prep">GPS ilə Başla</button><button class="textbtn" data-act="quickcardio">Zalda 30 dəqiqə etdim</button>${makeup}`);
  }
  return wrap('walk', p.kind === 'rest' && !p.blocked ? 'Tam istirahət' : 'Aktiv bərpa', p.blocked ? `Dünən güc məşqi etmisən, Məşq ${p.letter} sabaha qalır.` : 'Gəzinti və 10 dəqiqə yüngül mobillik. Seriya bu gün qırılmır.',
    p.done ? '<p class="ok">✓ Mobillik edildi</p>' + makeup : `<button class="btn" data-act="mobility">10 dəq mobillik etdim</button>${makeup}`);
}

// Söz gün ərzində dəyişmir; ton dəyişəndə yenisi seçilir.
function wordOfDay(p, info) {
  const t = today(), tone = st().settings.tone, q = st().quote;
  if (q?.date === t && q.tone === tone) return q;
  const last = Object.entries(info.days).filter(([d, v]) => d < t && ['strength', 'cardio', 'recovery'].includes(v)).map(([d]) => d).sort().at(-1);
  const away = last && (E.diffDays(last, t) >= 4 || info.days[E.addDays(t, -1)] === 'missed');
  const n = E.diffDays('2026-01-01', t);
  const theme = away ? 'back' : p.kind === 'walk' || p.kind === 'rest' ? 'rest' : info.count > 1 && n % 2 ? 'streak' : p.kind;
  const w = pickWord(theme, tone, n);
  st().quote = { date: t, tone, ...w };
  save();
  return st().quote;
}

function streakCard(p, info) {
  const needs = (p.kind === 'strength' || p.kind === 'cardio') && E.rawWeek(st().settings.start, today()) >= 1, hour = new Date().getHours();
  const mood = p.done ? 'done' : needs && info.count && hour >= 18 ? 'danger' : info.count ? 'wait' : 'start';
  const status = { done: 'Bugünkü plan bağlandı', danger: info.freezesLeft ? 'Gün bitir. Plan bağlanmasa, Freeze işlənəcək' : 'Seriya təhlükədədir, gün bitir', wait: `${needs ? 'Bugünkü planı et' : '10 dəqiqə mobillik et'}: ${info.count} → ${J.streakAfter(p)} gün`, start: `${needs ? 'Bugünkü planı et' : '10 dəqiqə mobillik et'}, seriyan ${J.streakAfter(p)} gün olsun` }[mood];
  const w = wordOfDay(p, info);
  return `<section class="streak ${mood}"><div class="stop"><div><b class="num">${info.count}</b><span>gün seriya</span></div>${mascot(mood)}</div>
    <p class="status">${status}</p><p class="word">${w.text} <span>${w.tag}</span></p></section>`;
}

function lastPR() {
  const all = st().sessions;
  for (const s of [...all].sort((a, b) => b.id - a.id)) {
    const pr = s.type === 'strength' ? E.strengthPRs(s, all)[0] : null;
    if (pr) return `${variantName(pr)}: ${setText(pr, isTimed(pr.slot))}`;
    const c = s.type === 'cardio' ? E.cardioPRs(s, all)[0] : null;
    if (c) return `${KINDS[s.kind].name}: ${c === 'longest' ? `${km(s.dist)} km` : `ən sürətli km ${clock(Math.min(...s.splits))}`}`;
  }
  return 'Hələ yoxdur';
}
const ratio = list => {
  const a = list.filter(s => s.type === 'strength').reduce((n, s) => n + s.minutes, 0), b = list.filter(s => s.type === 'cardio').reduce((n, s) => n + s.minutes, 0);
  return `<div class="ratio" aria-hidden="true">${a + b ? `<i class="strength" style="flex:${a}"></i><i class="cardio" style="flex:${b}"></i>` : ''}</div><p class="legend"><span><i class="strength"></i>Güc ${a} dəq</span><span><i class="cardio"></i>Kardio ${b} dəq</span></p>`;
};

const field = (name, label, unit, value, hint) => `<label class="field"><span>${label}</span><span class="inp"><input inputmode="decimal" autocomplete="off" data-log="${name}" value="${value ? forInput(value, 1) : ''}" placeholder="–"><i>${unit}</i></span><small>${hint}</small></label>`;

function todayView() {
  const t = today(), p = planToday(), info = streak(), day = st().log[t] || {}, food = totals(t), raw = E.rawWeek(st().settings.start, t), name = st().settings.name;
  const standalone = navigator.standalone || matchMedia('(display-mode: standalone)').matches;
  const monday = E.mondayOf(t);
  return `<header class="top"><div><p class="date">${name ? `Salam, ${esc(name)}` : 'Salam'}</p><p class="sub">${dateText(t)}, ${J.dayText(t).toLocaleLowerCase('az')}${raw < 1 ? '' : raw > 12 ? '. 12 həftə tamamlandı' : `<br>Proqram: ${nth(raw)} həftə, gün ${J.programDay(t)}/84`}</p></div><span class="pill" aria-label="Seriya ${info.count} gün">${ICON.flame}${info.count} gün</span></header>
    ${S.loadError ? '<aside class="note warn">Köhnə qeydlər oxunmadı, amma silinməyib. Ehtiyat faylın varsa, Profildən bərpa et.</aside>' : ''}
    ${weekDots()}${F.sundayCard()}${focusCard(p)}${streakCard(p, info)}${T.stepsCard()}
    <section class="quiet"><h3>Bu həftə</h3>${ratio(st().sessions.filter(s => s.date >= monday))}
      <div class="row"><span>Son rekord</span><b>${lastPR()}</b></div>
      <button class="row" data-act="tab" data-tab="food"><span>Qida</span><b>${fmt(food.kcal, 0)} / ${fmt(st().settings.kcal, 0)} kkal</b></button></section>
    <details class="daylog" id="daylog" ${logOpen ? 'open' : ''}><summary>30 saniyəlik qeyd</summary><div class="notes">${F.noteFields(day, t)}</div><div class="fields">
      ${field('waist', 'Bel', 'sm', day.waist, 'Göbək səviyyəsi, həftədə 1 dəfə')}
      ${field('sleep', 'Yuxu müddəti', 'saat', day.sleep, 'Hədəf 7–9 saat')}</div></details>
    ${standalone ? '' : '<aside class="note"><b>Ana ekrana əlavə et.</b> Safari-də Paylaş → “Ana ekrana əlavə et”. Safari-də yazdığın qeydlər ora keçmir, ona görə qeydlərə ikondan başla.</aside>'}`;
}

/* ================= Plan ================= */
function planView() {
  const t = today(), { start, sched } = st().settings, week = E.programWeek(start, t), raw = E.rawWeek(start, t);
  const days = E.weekView(start, t, st().sessions, sched);
  const info = d => d.state === 'before' ? [KIND_NAME[d.kind], 'Proqram hələ başlamamışdı', '–'] : d.kind === 'strength' ? [`Məşq ${d.letter || ''}`, d.letter ? `Ağırlıq, ${P.WORKOUTS[d.letter].length} hərəkət` : 'Buraxılıb, sıradakı günə keçir', d.letter ? `${E.estimateMinutes(d.letter, E.programWeek(start, d.date), recovering(), isLong())} dəq` : '–']
    : d.kind === 'cardio' ? ['Kardio', 'Qaçış, yerimə və ya velosiped', '30 dəq'] : d.kind === 'walk' ? ['Aktiv bərpa', 'Gəzinti və mobillik', '10 dəq'] : ['Tam istirahət', 'Yuxu və bərpa', '–'];
  const detail = d => d.kind === 'strength' && d.letter ? `<ul class="list">${P.WORKOUTS[d.letter].map((slot, i) => { const ex = P.EXERCISES[slot], v = E.variantOf(slot, st().settings.variants[slot]), q = E.rangeOf(slot, v.id); return `<li><button class="swaprow" data-act="swap" data-slot="${slot}"><span>${v.name}<small>${ex.muscle}. <u>Dəyiş</u></small></span></button><b>${E.setsFor(slot, i, E.programWeek(start, d.date), recovering(), isLong())} × ${q.lo}–${q.hi}${ex.timed ? ' san' : ''}<small>${ex.restText}</small></b></li>`; }).join('')}</ul>${d.state === 'done' ? '' : `<button class="btn" data-act="start" data-letter="${d.letter}">Məşq ${letterYe(d.letter)} indi başla</button>`}`
    : d.kind === 'cardio' ? '<p>Velosiped trenajoru, maili zolaqda sürətli yeriş və ya küçədə GPS ilə. Qısa cümlələrlə danışa bildiyin temp saxla.</p><button class="btn" data-act="prep">Kardioya keç</button>'
      : d.kind === 'walk' ? '<p>Güc məşqi yoxdur. Addımlarını gəzinti ilə 8 000–10 000-ə çatdır, 10 dəqiqə yüngül dartınma et.</p>' : '<p>Yaxşı ye və 7–9 saat yat. İstəsən, 10 dəqiqə mobillik et.</p>';
  const wk = d => E.programWeek(start, d.date);
  return `<header class="top"><div><p class="date">Plan</p><p class="sub">${raw < 1 ? '1-ci həftə' : `${nth(week)} həftə`}: ${E.phaseOf(week).goal.toLowerCase()}</p></div><button class="chip" data-act="move" aria-pressed="${moving}">${moving ? 'Bitdi' : 'Günləri dəyiş'}</button></header>
    ${moving ? `<p class="note">Yerini dəyişmək üçün iki günə toxun. İki güc məşqi arasında ən azı 1 gün qalmalıdır. Dəyişiklik bu gündən başlayır.${sched.length ? ' <button class="textbtn" data-act="resetdays">İlkin cədvələ qayıt</button>' : ''}</p>` : ''}
    <ul class="days">${days.map((d, i) => { const [title, sub, dur] = info(d), open = planOpen === i && !moving; return `<li class="${d.kind} ${d.state} ${d.date === t ? 'now' : ''} ${movePick === i ? 'picked' : ''}"><button data-act="day" data-i="${i}" aria-expanded="${open}"><span class="wd">${P.WEEKDAYS_SHORT[i].replace(/\.$/, '')}<small>${+d.date.slice(8)}</small></span><span class="what"><b>${title}</b><small>${sub}</small></span><span class="dur">${d.state === 'done' ? '✓' : dur}</span>${ICON[d.kind]}</button>${open ? `<div class="detail">${detail(d)}</div>` : ''}</li>`; }).join('')}</ul>
    ${J.calendar()}
    ${L.libraryView()}
    <h2>12 həftə</h2><ol class="phases">${P.PHASES.map(p => `<li class="${raw >= p.from && raw <= p.to ? 'now' : ''}"><b>${p.from === p.to ? p.from : `${p.from}–${p.to}`}</b><span>${p.goal}<small>${isLong() && p.long || p.sets}. Ehtiyatda ${p.rir} təkrar.</small></span></li>`).join('')}</ol>
    <h2>Çəki qaydası</h2><p>Bütün setlərdə yuxarı təkrar həddinə çatanda çəki artır. Eyni çəkidə 3 məşq irəliləmə yoxdursa, 10% azalır. Tətbiq bunu özü hesablayır.</p>
    <h2>Təhlükəsizlik</h2><ul class="plain">${P.SAFETY.map(x => `<li>${x}</li>`).join('')}</ul>`;
}

/* ================= Qida ================= */
const totals = d => (st().food[d] || []).reduce((a, f) => ({ kcal: a.kcal + f.kcal, protein: a.protein + f.protein }), { kcal: 0, protein: 0 });
function gauge(value, goal) {
  const n = 41, part = Math.min(1, value / goal);
  return `<svg class="gauge" viewBox="0 0 240 132" role="img" aria-label="${fmt(value, 0)} / ${fmt(goal, 0)} kkal">${Array.from({ length: n }, (_, i) => { const a = Math.PI * (1 - i / (n - 1)), c = Math.cos(a), s = Math.sin(a); return `<path class="${value > 0 && i / (n - 1) <= part ? 'on' : ''}" d="M${120 + 84 * c} ${120 - 84 * s}L${120 + 106 * c} ${120 - 106 * s}"/>`; }).join('')}<text x="120" y="98" text-anchor="middle">${fmt(value, 0)}</text><text class="s" x="120" y="121" text-anchor="middle">/ ${fmt(goal, 0)} kkal</text></svg>`;
}
function foodView() {
  const t = today(), list = st().food[t] || [], sum = totals(t), T = P.TARGETS;
  return `<header class="top"><div><p class="date">Qida</p><p class="sub">${dateText(t)}</p></div></header>${gauge(sum.kcal, st().settings.kcal)}
    <div class="meter"><div><span>Zülal</span><b>${fmt(sum.protein, 0)} / ${T.proteinLo}–${T.proteinHi} q</b></div><div class="bar" role="progressbar" aria-label="Zülal" aria-valuemin="0" aria-valuemax="${T.proteinLo}" aria-valuenow="${Math.min(T.proteinLo, Math.round(sum.protein))}"><i style="width:${Math.min(100, sum.protein / T.proteinLo * 100)}%"></i></div></div>
    <p class="muted">Yağ ${T.fat}, karbohidrat ${T.carbs}, çoxu məşqə yaxın vaxtda.</p>
    <h2>Bu gün yediklərin</h2>${list.length ? `<ul class="list">${list.map((f, i) => `<li><span>${esc(f.name)}<small>${fmt(f.kcal, 0)} kkal, ${fmt(f.protein, 0)} q zülal</small></span><button class="mini" data-act="delfood" data-i="${i}" aria-label="${esc(f.name)}: sil">Sil</button></li>`).join('')}</ul>` : '<p class="muted">Hələ qeyd yoxdur. Aşağıdan yemək əlavə et.</p>'}
    <form id="foodform" class="foodform"><input name="name" maxlength="60" placeholder="Yemək" aria-label="Yeməyin adı"><input name="kcal" inputmode="decimal" placeholder="kkal" aria-label="Kalori"><input name="protein" inputmode="decimal" placeholder="zülal, q" aria-label="Zülal, qram"><button class="btn">Əlavə et</button></form>
    <h2>Nümunə menyu</h2><ul class="list">${P.MEALS.map((m, i) => `<li><span>${m.name}<small>${m.text}</small><small>~${m.kcal} kkal, ${m.protein} q zülal</small></span><button class="mini" data-act="meal" data-i="${i}" aria-label="${m.name}: əlavə et">Əlavə et</button></li>`).join('')}</ul>
    <p class="muted">Yemək üzrə kalorilər təxminidir. Şirin içkiləri su, çay və ya ayranla əvəz et. Zülal tozu məcburi deyil. Kreatin (gündə 3–5 q) istəyə bağlıdır; böyrək xəstəliyin varsa və ya dərman qəbul edirsənsə, əvvəl həkimlə danış.</p>`;
}

/* ================= Xülasə ================= */
function summaryView() {
  const all = st().sessions, s = all.find(x => x.id === nav.summary);
  if (!s) { nav.tab = 'today'; return todayView(); }
  const now = streak().count, before = streak(all.filter(x => x.id !== s.id)).count, strength = s.type === 'strength';
  const prs = strength ? E.strengthPRs(s, all).map(p => [variantName(p), setText(p, isTimed(p.slot))]) : E.cardioPRs(s, all).map(c => c === 'longest' ? ['Ən uzun məsafə', `${km(s.dist)} km`] : ['Ən sürətli kilometr', clock(Math.min(...s.splits))]);
  const facts = [[`${s.minutes}`, 'dəqiqə'], strength ? [fmt(E.volumeOf(s), 0), 'kq həcm'] : [s.dist ? km(s.dist) : '–', 'km'], [s.kcal ? fmt(s.kcal, 0) : '–', 'kkal, təxmini']];
  const stride = !strength && s.kind === 'walk' && s.dist && st().settings.height ? Math.round(s.dist / (st().settings.height / 100 * 0.414) / 100) * 100 : 0;
  return `<header class="sumhead"><p class="sub">${dateText(s.date)}</p><h1>${strength ? `Məşq ${s.letter} ${s.place === 'home' ? 'evdə ' : ''}bitdi` : `${KINDS[s.kind]?.name || 'Kardio'} bitdi`}</h1></header>
    <div class="facts">${facts.map(([a, b]) => `<div><b>${a}</b><span>${b}</span></div>`).join('')}</div>
    ${s.date === today() ? `<div class="grow"><span>${ICON.flame}</span><b>${now > before ? `${before} → ${now} gün` : `${now} gün`}</b><small>${now > before ? 'Seriya uzandı' : 'Seriya yerindədir'}</small></div>` : ''}
    ${prs.length ? `<h2>Yeni rekordlar</h2><ul class="list prs">${prs.map(([a, b]) => `<li><span>${a}</span><b>${b}</b></li>`).join('')}</ul>` : ''}
    ${!strength && s.pts?.some(Boolean) ? C.routeHtml(s.pts, 390, 260) : ''}
    ${!strength && s.dist ? `<p class="muted">Orta temp ${pace(s.sec, s.dist)} dəq/km${s.up || s.down ? `, qalxış +${s.up || 0} m, eniş −${s.down || 0} m` : ''}${stride ? `, təxminən ${fmt(stride, 0)} addım` : ''}.</p>` : ''}
    ${s.splits?.length ? `<h2>Kilometrlər</h2><table><thead><tr><th>km</th><th>Vaxt</th></tr></thead><tbody>${s.splits.map((x, i) => `<tr><td>${i + 1}</td><td>${clock(x)}</td></tr>`).join('')}</tbody></table>` : ''}
    ${s.laps?.length ? `<h2>Lap</h2><p>${s.laps.map((x, i) => `${i + 1}: ${clock(x)}`).join(', ')}</p>` : ''}
    ${strength ? `<h2>Növbəti dəfə</h2><ul class="list">${s.items.map(it => { const g = E.suggest(it.slot, it.variant, all, false), up = g.reason === 'up'; return `<li><span>${variantName(it)}<small>${setsText(it.sets, isTimed(it.slot))}</small></span><b class="${up ? 'up' : ''}">${up ? '↑ ' : g.reason === 'cut' ? '↓ ' : ''}${isTimed(it.slot) ? `${g.hi} san` : g.weight > 0 ? `${fmt(g.weight, 2)} kq` : `${g.lo}–${g.hi} təkrar`}</b></li>`; }).join('')}</ul>` : ''}
    <button class="btn big" data-act="tab" data-tab="today">Bugünə qayıt</button><button class="btn ghost wide" data-act="card" data-id="${s.id}">Nəticə kartını şəkil kimi saxla</button>`;
}

/* ================= Proqres ================= */
function heatmap(info) {
  const t = today(), { start } = st().settings, raw = E.rawWeek(start, t), first = raw > 12 ? E.addDays(E.mondayOf(t), -77) : E.mondayOf(start);
  const L = { strength: ['G', 'güc'], cardio: ['K', 'kardio'], recovery: ['B', 'bərpa'], freeze: ['F', 'Freeze'], missed: ['·', 'buraxılıb'] };
  const cells = [];
  for (let d = 0; d < 7; d++) { cells.push(`<span class="hd">${P.WEEKDAYS_SHORT[d].replace(/\.$/, '')}</span>`); for (let w = 0; w < 12; w++) { const date = E.addDays(first, w * 7 + d), k = info.days[date]; cells.push(`<i class="${k || ''} ${date === t ? 'now' : ''}" title="${dateText(date)}${k ? `: ${L[k][1]}` : ''}">${k ? L[k][0] : ''}</i>`); } }
  const n = k => Object.values(info.days).filter(v => v === k).length;
  return `<div class="heat" role="img" aria-label="12 həftə: ${n('strength')} güc, ${n('cardio')} kardio, ${n('recovery')} bərpa günü">${cells.join('')}</div><p class="legend"><span><i class="strength"></i>G güc</span><span><i class="cardio"></i>K kardio</span><span><i class="recovery"></i>B bərpa</span><span><i class="freeze"></i>F Freeze</span></p>`;
}
function chart(title, points, { unit = '', f = v => fmt(v), bars = false, cls = '', step = 1, empty = 'Qrafik üçün ən azı 2 həftənin qeydi lazımdır.' } = {}) {
  if (points.length < (bars ? 1 : 2)) return `<div class="chart"><h3>${title}</h3><p class="muted">${empty}</p></div>`;
  const Wd = 340, H = 140, L = 10, R = 48, T = 12, B = 22, vals = points.map(p => p.value);
  let lo = bars ? 0 : Math.floor(Math.min(...vals) / step - 0.5) * step, hi = Math.ceil(Math.max(...vals) / step + (bars ? 0 : 0.5)) * step;
  if (hi <= lo) hi = lo + step;
  const span = Math.max(1, E.diffDays(points[0].week, points.at(-1).week)), w = Wd - L - R, bw = bars ? Math.min(24, w / (span / 7 + 1) - 2) : 0;
  const x = p => L + bw / 2 + E.diffDays(points[0].week, p.week) / span * (w - bw), y = v => T + (hi - v) / (hi - lo) * (H - T - B), last = points.at(-1);
  const end = `Son: ${f(last.value)} ${unit}`, tip = p => `${dateText(p.week)}: ${f(p.value)} ${unit}`;
  return `<div class="chart ${cls}"><h3>${title}</h3><figure><svg viewBox="0 0 ${Wd} ${H}" role="group" aria-label="${title}. ${end}">
    ${[lo, hi].map(v => `<line class="grid" x1="${L}" x2="${Wd - R}" y1="${y(v)}" y2="${y(v)}"/><text x="${Wd - R + 6}" y="${y(v) + 4}">${f(v)}</text>`).join('')}
    ${bars ? '' : `<polyline points="${points.map(p => `${x(p).toFixed(1)},${y(p.value).toFixed(1)}`).join(' ')}"/>`}
    ${points.map((p, i) => `<g class="pt" data-tip="${tip(p)}" tabindex="0" role="img" aria-label="${tip(p)}">${bars ? `<rect class="hit" x="${x(p) - bw / 2}" y="${T}" width="${bw}" height="${H - T - B}"/>${p.value ? `<path class="b" d="M${x(p) - bw / 2} ${y(0)}V${y(p.value) + 4}q0-4 4-4h${bw - 8}q4 0 4 4V${y(0)}z"/>` : ''}` : `<circle class="hit" cx="${x(p)}" cy="${y(p.value)}" r="16"/><circle cx="${x(p)}" cy="${y(p.value)}" r="${i === points.length - 1 ? 5 : 4}"/>`}</g>`).join('')}
    <text x="${L}" y="${H - 5}">${dateText(points[0].week)}</text>${points.length > 1 ? `<text x="${Wd - R}" y="${H - 5}" text-anchor="end">${dateText(last.week)}</text>` : ''}</svg><figcaption>${end}</figcaption></figure></div>`;
}

function advice() {
  const s = st().settings;
  if (recovering()) return `<section class="advice"><h2>Yüngül həftə davam edir</h2><p>${dateText(s.recoveryUntil)} gününə qədər setlər yarıya enib. Yuxuna fikir ver.</p></section>`;
  const sig = F.signalNow();
  if (sig) return F.signalCard(sig);
  const a = E.advise({ log: st().log, sessions: st().sessions, today: today(), kcal: s.kcal, kcalChangedAt: s.kcalChangedAt });
  const rate = a.rate === undefined ? '' : `Çəki həftədə orta hesabla ${a.rate <= 0 ? '−' : '+'}${fmt(Math.abs(a.rate), 2)} kq dəyişir. `, to = `Hədəfi ${fmt(a.kcal || 0, 0)} kkal et`;
  const [title, text, act, label] = {
    'need-weight': ['Məsləhət üçün qeyd azdır', 'Həftədə ən azı 2–3 dəfə çəkil. Təxminən 3 həftəlik qeyd olanda kalori üçün təklif çıxacaq.'],
    wait: ['Yeni kalori hədəfinin nəticəsini gözlə', 'Dəyişiklikdən sonra 2–3 həftə çəkilməyə davam et.'],
    'need-waist': ['Belini də ölç', `${rate}Növbəti addımı seçmək üçün həftədə 1 dəfə bel ölçüsü lazımdır.`],
    raise: ['Çəki çox sürətlə düşür', `${rate}Gündəlik kalorini 150 kkal artır.`, 'kcal', to], lower: ['Çəki və bel azalmır', `${rate}Gündəlik kalorini 150 kkal azalt.`, 'kcal', to],
    floor: ['Kalorini daha azaltma', `${rate}Hədəf artıq aşağıdır. Yemək qeydlərinin dəqiqliyini yoxla, lazım olsa həkim və ya dietoloqla danış.`],
    recomp: ['Heç nəyi dəyişmə', `${rate}Bel ${fmt(Math.abs(a.waist || 0))} sm kiçilib, plan işləyir.`], 'on-track': ['Plan işləyir', `${rate}Hədəf həftədə 0,4–0,6 kq azalmaqdır.`],
    tired: ['Gücün düşüb', 'Son 2 həftədə nəticələr əvvəlkindən zəifdir. Daim yorğunsansa, yuxunu düzəlt və bir həftə setləri yarıya endir.', 'recover', 'Bir həftə yüngül məşq et'],
  }[a.code];
  return `<section class="advice"><h2>${title}</h2><p>${text}</p>${act ? `<button class="btn" data-act="${act}" data-v="${a.kcal || ''}">${label}</button>` : ''}</section>`;
}

function progressView() {
  const { sessions, log } = st(), info = streak(), t = today();
  const lifts = [...new Set(sessions.filter(s => s.type === 'strength').flatMap(s => s.items.filter(i => !isTimed(i.slot) && i.sets.some(q => q.w > 0)).map(i => `${i.slot}/${i.variant}`)))];
  if (!lifts.includes(lift)) lift = lifts.find(l => /^(squat|bench|legpress)/.test(l)) || lifts[0] || null;
  const [slot, variant] = (lift || '/').split('/');
  const best = new Map();
  for (const h of lift ? E.historyOf(sessions, slot, variant) : []) best.set(h.date, Math.max(best.get(h.date) || 0, ...h.sets.map(s => s.w)));
  const weeks = new Map();
  for (const s of sessions) if (s.type === 'cardio' && s.kind === cardioKind && s.dist) { const m = E.mondayOf(s.date), w = weeks.get(m) || { dist: 0, sec: 0 }; w.dist += s.dist; w.sec += s.sec; weeks.set(m, w); }
  const wk = [...weeks].sort((a, b) => a[0] < b[0] ? -1 : 1);
  const hist = [...sessions].sort((a, b) => a.date < b.date ? 1 : a.date > b.date ? -1 : b.id - a.id), logs = Object.entries(log).sort((a, b) => a[0] < b[0] ? 1 : -1);
  return `${F.topSeg('progress')}
    ${chart('Çəki, həftəlik orta', E.weeklyAverages(log, 'weight'), { unit: 'kq', cls: 'body' })}
    ${advice()}
    ${chart('Bel', E.weeklyAverages(log, 'waist'), { unit: 'sm', cls: 'body' })}
    ${lifts.length ? `<label class="field pick"><span>Hərəkət</span><select id="lift">${lifts.map(l => `<option value="${l}" ${l === lift ? 'selected' : ''}>${E.variantOf(...l.split('/')).name}</option>`).join('')}</select></label>` : ''}
    ${chart('Maksimum çəki', [...best].map(([week, value]) => ({ week, value })), { unit: 'kq', cls: 'strength', step: 2.5, empty: 'Eyni hərəkəti 2 dəfə edəndə xətt görünəcək.' })}
    <div class="seg wide" role="group" aria-label="Kardio növü">${Object.entries(KINDS).map(([k, v]) => `<button data-act="ckind" data-id="${k}" aria-pressed="${k === cardioKind}">${v.name}</button>`).join('')}</div>
    ${chart('Həftəlik məsafə', wk.map(([week, w]) => ({ week, value: w.dist / 1000 })), { unit: 'km', bars: true, cls: 'cardio', empty: 'GPS ilə ilk kardiodan sonra görünəcək.' })}
    ${chart('Temp, dəq/km', wk.map(([week, w]) => ({ week, value: w.sec / w.dist * 1000 })), { f: clock, step: 30, cls: 'cardio' })}
    <section class="quiet"><h3>Güc və kardio, son 4 həftə</h3>${ratio(sessions.filter(s => s.date > E.addDays(t, -28)))}</section>
    <h2>Seriya təqvimi</h2><p class="muted">İndi ${info.count} gün, ən uzunu ${info.best} gün.</p>${heatmap(info)}
    <h2>Tarixçə</h2>${hist.length ? hist.map(s => `<div class="hist"><button data-act="${s.type === 'mobility' ? '' : 'summary'}" data-id="${s.id}" ${s.type === 'mobility' ? 'disabled' : ''}><span>${s.type === 'cardio' ? KINDS[s.kind]?.name || 'Kardio' : s.type === 'mobility' ? 'Mobillik' : `Məşq ${s.letter}${s.place === 'home' ? ', evdə' : ''}`}<small>${dateText(s.date)}, ${s.dist ? `${km(s.dist)} km, ` : ''}${s.minutes} dəq</small></span></button><button class="mini" data-act="delsession" data-id="${s.id}" aria-label="${dateText(s.date)} qeydini sil">Sil</button></div>`).join('') : '<p class="muted">İlk məşqdən sonra burada görünəcək.</p>'}
    ${logs.length ? `<h2>Günlük qeydlər</h2><div class="scrollx"><table><thead><tr><th>Gün</th><th>Çəki</th><th>Bel</th><th>Addım</th><th>Yuxu</th></tr></thead><tbody>${logs.map(([d, v]) => `<tr><td>${dateText(d)}</td>${['weight', 'waist', 'steps', 'sleep'].map(f => `<td>${v[f] ? fmt(v[f]) : '–'}</td>`).join('')}</tr>`).join('')}</tbody></table></div>` : ''}`;
}
/* ================= Profil ================= */
const seg = (key, options, label) => `<div class="setting"><span>${label}</span><div class="seg" role="group" aria-label="${label}">${options.map(([v, t]) => `<button data-act="set" data-key="${key}" data-v='${JSON.stringify(v)}' aria-pressed="${st().settings[key] === v}">${t}</button>`).join('')}</div></div>`;
function profileView() {
  const s = st().settings, info = streak();
  return `<header class="top"><div><p class="date">Profil</p><p class="sub">Qeydlərin yalnız bu telefondadır</p></div></header>
    <div class="fields"><label class="field"><span>Ad</span><span class="inp"><input data-prof="name" maxlength="30" autocomplete="off" value="${esc(s.name)}"></span></label>
      <label class="field"><span>Soyad</span><span class="inp"><input data-prof="surname" maxlength="30" autocomplete="off" value="${esc(s.surname)}"></span></label>
      <label class="field"><span>Yaş</span><span class="inp"><input inputmode="numeric" data-prof="age" value="${forInput(s.age, 0)}"><i>yaş</i></span></label>
      <label class="field"><span>E-poçt</span><span class="inp"><input type="email" data-prof="email" maxlength="80" autocomplete="off" value="${esc(s.email)}"></span></label>
      <label class="field"><span>Kalori hədəfi</span><span class="inp"><input inputmode="numeric" id="kcal" value="${s.kcal}"><i>kkal</i></span></label>
      <label class="field"><span>Çəki</span><span class="inp"><input inputmode="decimal" data-prof="weight" value="${forInput(s.weight, 1)}"><i>kq</i></span><small>Kardio kalorisi üçün. Son çəkilmə varsa, o işlənir.</small></label>
      <label class="field"><span>Boy</span><span class="inp"><input inputmode="decimal" data-prof="height" value="${forInput(s.height, 0)}"><i>sm</i></span><small>Yerimədə addım sayını təxmin etmək üçün.</small></label></div>
    <h2>Seriya mövzusu</h2><div class="themes" role="group" aria-label="Mövzu">${Object.entries(S.THEMES).map(([k, v]) => `<button data-act="set" data-key="theme" data-v='"${k}"' data-theme="${k}" aria-pressed="${s.theme === k}"><span class="swatch"><i class="strength"></i><i class="cardio"></i><i class="recovery"></i><i class="pr"></i></span><b>${v}</b></button>`).join('')}</div>
    <h2>Seriya</h2><p class="muted">${ICON.shield} Bu ay ${info.freezesLeft} Freeze qalıb. Plan günü buraxılanda özü işlənir. Bərpa günləri zənciri qırmır.</p>
    ${seg('freeze', [[1, '1'], [2, '2']], 'Ayda Freeze')}${seg('tone', [['calm', 'Sakit'], ['hard', 'Sərt']], 'Söz tonu')}
    <h2>Kardio</h2>${seg('voice', [[0, 'Yox'], [0.5, '0,5 km'], [1, '1 km']], 'Səsli məlumat')}
    <label class="switch"><span>Xəritə fonu<small>Açıq olanda marşrutun ətrafındakı xəritə OpenStreetMap-dan yüklənir, yəni təxmini yerin ora görünür. Bağlı olanda yalnız gedilən xətt çəkilir.</small></span><input type="checkbox" id="map" ${s.map ? 'checked' : ''}></label>
    <label class="switch"><span>Siqnal səsi<small>İstirahət bitəndə və hər kilometrdə</small></span><input type="checkbox" id="sound" ${s.sound ? 'checked' : ''}></label>
    <h2>Proqram</h2>${seg('volume', [['long', 'Geniş'], ['pdf', 'PDF']], 'Məşq həcmi')}<p class="muted">Geniş: 1–2-ci həftə ~${E.estimateMinutes('A', 1, false, true)}, 3–6-cı ~${E.estimateMinutes('A', 4, false, true)}, 9–12-ci ~${E.estimateMinutes('A', 10, false, true)} dəq. PDF: ~${E.estimateMinutes('A', 1)}, ~${E.estimateMinutes('A', 4)}, ~${E.estimateMinutes('A', 10)} dəq. Yorğunluq yığılsa, PDF həcminə qayıt.</p><label class="field"><span>Başlanğıc tarixi</span><span class="inp"><input type="date" id="start" value="${s.start}"></span><small>Həftələr və Məşq A, B bu tarixdən hesablanır.</small></label>
    ${recovering() ? '<button class="btn ghost" data-act="unrecover">Yüngül həftəni dayandır</button>' : ''}
    <h2>Ehtiyat nüsxəsi</h2><p class="muted">Tətbiqi silsən, qeydlər də silinir. Ayda bir nüsxəni Fayllara saxla. Faylda şəkillərin və marşrutların şifrəsiz olur, başqasına göndərmə.</p>
    <button class="btn" data-act="export">Nüsxəni saxla</button> <label class="btn ghost file">Bərpa et<input type="file" accept=".json,application/json" id="import"></label>
    <h2>Versiya</h2><p class="muted">Versiya <b id="version">–</b>. Yenisi çıxanda tətbiq özü yenilənir, qeydlərin qalır.</p><button class="btn ghost" data-act="update">Yenilənməni yoxla</button>
    <h2>Sıfırlama</h2><button class="btn ghost danger" data-act="reset">Bütün məlumatı sil</button>`;
}

/* ================= Render və hadisələr ================= */
const VIEWS = { today: todayView, plan: planView, food: foodView, progress: progressView, profile: profileView, workout: W.workoutView, summary: summaryView, prep: C.prepView, live: C.liveView, photos: F.photosView, camera: F.cameraView, signup: J.signupView };
const FULL = ['workout', 'prep', 'live', 'summary', 'camera', 'signup'];
nav.render = () => {
  if (!J.joined()) nav.tab = 'signup'; else if (nav.tab === 'signup') nav.tab = 'today';
  if ((nav.tab === 'workout' && !st().draft) || (nav.tab === 'live' && !st().live)) nav.tab = 'today';
  document.documentElement.dataset.theme = st().settings.theme;
  $('meta[name=theme-color]').content = getComputedStyle(document.documentElement).getPropertyValue('--bg').trim();
  renderedDay = today();
  view.innerHTML = VIEWS[nav.tab]();
  if (nav.tab === 'profile') U.paintVersion();
  view.className = `v-${nav.tab}`;
  document.querySelectorAll('#tabs button').forEach(b => b.toggleAttribute('aria-current', b.dataset.tab === (nav.tab === 'photos' ? 'progress' : nav.tab)));
  $('#tabs').hidden = FULL.includes(nav.tab);
  const open = st().live ? 'live' : st().draft ? 'workout' : null, r = $('#resume');
  r.hidden = !open || nav.tab === open || ['summary', 'camera', 'signup'].includes(nav.tab);
  if (!r.hidden) r.textContent = open === 'live' ? `${KINDS[st().live.kind].name} davam edir, qayıt` : `Məşq ${st().draft.letter} ${st().draft.pausedAt ? 'pauzadadır' : 'davam edir'}, qayıt`;
  if (nav.tab === 'live') C.enterLive();
  if (nav.tab === 'photos' || nav.tab === 'camera') F.hydrate();
  if (nav.tab === 'camera') F.startCamera();
};
nav.go = tab => {
  if (nav.tab === 'photos' && tab !== 'photos') F.hide();
  if (nav.tab === 'camera' && tab !== 'camera') F.leaveCamera();
  nav.tab = tab;
  if (tab === 'workout' || tab === 'live') keepAwake(); else releaseAwake();
  nav.render(); scrollTo(0, 0);
};

function swapDays(a, b) {
  const { settings } = st(), t = today(), days = [...E.daysOn('9999-12-31', settings.sched)];
  [days[a], days[b]] = [days[b], days[a]];
  if (!E.validDays(days)) return toast('Belə olsa, iki güc məşqi yan-yana düşür. Başqa gün seç.');
  settings.sched = [...settings.sched.filter(x => x.from < t), { from: t, days }];
  save(); toast(`${P.WEEKDAYS[a]} və ${P.WEEKDAYS[b].toLowerCase()} dəyişdi.`);
}
const addFood = f => { (st().food[today()] ||= []).push(f); save(); nav.render(); };

const ACT = {
  ...W.ACT, ...C.ACT, ...F.ACT, ...L.ACT, ...J.ACT, ...T.ACT, ...U.ACT,
  tab: b => { J.closeGreet(); nav.go(b.dataset.tab); },
  start: b => { J.closeGreet(); W.ACT.start(b); },
  prep: b => { J.closeGreet(); C.ACT.prep(b); },
  resume: () => { unlockAudio(); nav.go(st().live ? 'live' : 'workout'); },
  summary: b => { nav.summary = +b.dataset.id; nav.go('summary'); },
  card: async b => { try { await saveCard(st().sessions.find(s => s.id === +b.dataset.id)); } catch { toast('Şəkil hazırlanmadı. Yenidən yoxla.'); } },
  quickcardio: () => { st().sessions.push({ id: Date.now(), type: 'cardio', date: today(), minutes: 30 }); save(); nav.render(); toast('30 dəqiqə kardio qeyd olundu.'); },
  mobility: () => { st().sessions.push({ id: Date.now(), type: 'mobility', date: today(), minutes: 10 }); save(); nav.render(); toast('Mobillik qeyd olundu.'); },
  day: b => {
    const i = +b.dataset.i;
    if (!moving) planOpen = planOpen === i ? null : i;
    else if (movePick === null) movePick = i;
    else { if (movePick !== i) swapDays(movePick, i); movePick = null; }
    nav.render();
  },
  move: () => { moving = !moving; movePick = null; nav.render(); },
  resetdays: () => { const t = today(), old = st().settings.sched.filter(x => x.from < t); st().settings.sched = old.length ? [...old, { from: t, days: [...P.SCHEDULE] }] : []; save(); nav.render(); toast('İlkin cədvəl qayıtdı.'); },
  ckind: b => { cardioKind = b.dataset.id; nav.render(); },
  set: b => { st().settings[b.dataset.key] = JSON.parse(b.dataset.v); save(); nav.render(); },
  meal: b => { const { name, kcal, protein } = P.MEALS[+b.dataset.i]; addFood({ name, kcal, protein }); toast(`${name} əlavə olundu.`); },
  delfood: b => { st().food[today()].splice(+b.dataset.i, 1); save(); nav.render(); },
  kcal: b => { st().settings.kcal = +b.dataset.v; st().settings.kcalChangedAt = today(); save(); nav.render(); toast(`Yeni hədəf: ${fmt(b.dataset.v, 0)} kkal.`); },
  recover: () => { st().settings.recoveryUntil = E.addDays(today(), 6); save(); nav.render(); scrollTo(0, 0); },
  unrecover: () => { st().settings.recoveryUntil = null; save(); nav.render(); },
  delsession: b => { if (confirm('Bu qeyd silinsin? Seriya və çəki təklifləri də buna görə dəyişəcək.')) { st().sessions = st().sessions.filter(s => s.id !== +b.dataset.id); save(); nav.render(); } },
  export: async () => shareFile(new File([S.exportBackup(await DB.exportAll())], `gym-nusxe-${today()}.json`, { type: 'application/json' })),
  reset: async () => {
    if (!confirm('Bütün məşqlər, ölçülər və şəkillər silinsin? Bunu geri qaytarmaq olmur.')) return;
    S.resetState(); W.stopTimer(); C.leave(); try { await DB.clear(); } catch { return toast('Şəkillər silinmədi. Tətbiqi yenidən açıb təkrar yoxla.'); }
    F.reset(); nav.go('today'); toast('Bütün məlumat silindi.');
  },
};

const showPoint = e => { const pt = e.target.closest?.('.pt'); if (pt) $('figcaption', pt.closest('.chart')).textContent = pt.dataset.tip; };
document.addEventListener('click', e => { const b = e.target.closest('[data-act]'); if (b) return ACT[b.dataset.act]?.(b); showPoint(e); });
document.addEventListener('pointerover', showPoint);
document.addEventListener('focusin', showPoint);
document.addEventListener('toggle', e => { if (e.target.id === 'daylog') logOpen = e.target.open; }, true);

document.addEventListener('input', e => {
  const el = e.target;
  if (el.dataset.set) return W.editSet(el);
  if (el.dataset.note) { if (el.value.trim()) st().notes[el.dataset.note] = el.value; else delete st().notes[el.dataset.note]; return save(); }
  if (el.dataset.log === 'note') { const day = { ...st().log[renderedDay] }; if (el.value.trim()) day.note = el.value.slice(0, 90); else delete day.note; if (Object.keys(day).length) st().log[renderedDay] = day; else delete st().log[renderedDay]; return save(); }
  if (['name', 'surname', 'email'].includes(el.dataset.prof)) { st().settings[el.dataset.prof] = el.value.trim(); return save(); }
  const f = el.dataset.log || el.dataset.prof;
  if (!f) return;
  const n = E.parseNum(el.value), bad = el.value.trim() !== '' && (n === null || n > { weight: 400, waist: 300, steps: 100000, sleep: 24, height: 260, age: 120 }[f]);
  el.setAttribute('aria-invalid', bad);
  if (bad) return;
  if (el.dataset.prof) st().settings[f] = n || null;
  else {
    const day = { ...st().log[renderedDay] };
    if (n) day[f] = n; else delete day[f];
    if (Object.keys(day).length) st().log[renderedDay] = day; else delete st().log[renderedDay];
  }
  save();
});

document.addEventListener('change', async e => {
  const el = e.target;
  try {
    if (el.id === 'lift') { lift = el.value; nav.render(); }
    if (el.id === 'start' && el.value) { st().settings.start = el.value; save(); nav.render(); toast(`Başlanğıc: ${dateText(el.value)}.`); }
    if (el.id === 'kcal') { const n = E.parseNum(el.value); if (n >= 1200 && n <= 6000) { st().settings.kcal = Math.round(n); st().settings.kcalChangedAt = today(); save(); toast('Hədəf dəyişdi.'); } else { el.value = st().settings.kcal; toast('Kalori 1 200 ilə 6 000 arasında olmalıdır.'); } }
    if (el.id === 'sound' || el.id === 'map') { st().settings[el.id] = el.checked; save(); }
    if (el.id === 'photo' && el.files[0]) await F.fromFile(el.files[0]);
    if (el.id === 'import' && el.files[0]) {
      const next = S.parseBackup(await el.files[0].text());
      if (!confirm(`Nüsxədə ${next.state.sessions.length} qeyd və ${next.photos.length} şəkil var. İndiki məlumat bununla əvəz olunsun?`)) { el.value = ''; return; }
      await DB.importAll(next.photos);
      if (!S.replaceState(next.state)) return toast('Yaddaş doludur, nüsxə tam bərpa olunmadı.');
      W.stopTimer(); C.leave(); F.reset(); nav.go('today'); toast('Nüsxə bərpa olundu.');
    }
  } catch { el.value = ''; toast(el.id === 'photo' ? 'Şəkil əlavə olunmadı. Başqa şəkil seç.' : 'Fayl oxunmadı. Bu tətbiqin saxladığı nüsxəni seç.'); }
});
document.addEventListener('submit', e => {
  e.preventDefault();
  if (e.target.id === 'signup') return J.submitSignup(e.target);
  const f = new FormData(e.target), kcal = E.parseNum(f.get('kcal')), protein = E.parseNum(f.get('protein') || '0');
  if (kcal === null || protein === null) return toast('Kalorini rəqəmlə yaz.');
  addFood({ name: f.get('name').trim() || 'Yemək', kcal, protein });
});
document.addEventListener('visibilitychange', () => {
  if (document.hidden) { if (nav.tab === 'photos') { F.hide(); nav.render(); } if (nav.tab === 'camera') F.stopCamera(); if (st().live?.since) { st().live.seen = Date.now(); save(); } return; }
  if (nav.tab === 'today' || (renderedDay !== today() && !FULL.includes(nav.tab))) nav.render();
  if (nav.tab === 'camera') F.startCamera();
  keepAwake(); W.paintTimer(); C.paintLive(); J.greet();
});

S.load();
C.restoreLive();
hideToast();
nav.render();
J.greet();
navigator.storage?.persist?.().catch(() => {});
U.startUpdates();
