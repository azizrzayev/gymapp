// Hərəkət Kitabxanası və əvəz etmə pəncərəsi.
import * as P from './plan.js';
import * as E from './engine.js';
import { formSlot, fillForms } from './form.js';
import { thumb, toggle, turn, wake } from './view3d.js';
import { $, esc, dateText, st, save, setsText, toast, nav, planToday } from './ui.js';
import { applyVariant, addItem, setHomeItem } from './workout.js';
import { homeOptions, homeVariant, fitsHome } from './home.js';

let group = null;
const atHome = () => nav.tab === 'workout' && st().draft?.place === 'home';
const plannedSlots = () => { const p = planToday(); return p.kind === 'strength' && !p.done && p.letter ? P.WORKOUTS[p.letter] : null; };
const heading = slot => { const { group: g, title } = P.EXERCISES[slot]; return title === P.GROUPS[g] ? title : `${P.GROUPS[g]}: ${title.toLowerCase()}`; };
const chosen = slot => E.variantOf(slot, st().settings.variants[slot]).id;
const hay = (slot, v) => `${v.name} ${v.en} ${v.equip} ${P.EXERCISES[slot].muscle}`.toLocaleLowerCase('az').replace(/i̇/g, 'i');
const lastOf = (slot, v) => E.historyOf(st().sessions, slot, v.id).at(-1);

function row(slot, v) {
  const ex = P.EXERCISES[slot], on = !ex.extra && chosen(slot) === v.id, h = lastOf(slot, v), r = E.rangeOf(slot, v.id);
  return `<details class="lib" data-hay="${esc(hay(slot, v))}"><summary>${thumb(v.id)}<span>${v.name}<small>${v.equip}, ${ex.muscle.toLowerCase()}${v.hard ? ', məşqçi ilə öyrən' : ''}</small></span>${on ? '<em>Planda</em>' : ''}</summary>
    ${formSlot(slot, v.id)}<p class="muted">${r.lo}–${r.hi} ${ex.timed ? 'saniyə' : 'təkrar'}, fasilə ${ex.restText}. İngiliscə: ${v.en}.${h ? ` Son dəfə ${dateText(h.date)}: ${setsText(h.sets, ex.timed)}.` : ''}</p>
    ${!ex.extra && !on ? `<button class="btn small" data-act="pickvar" data-slot="${slot}" data-id="${v.id}">Planda bunu et</button>` : ex.extra ? '<p class="muted">Məşq zamanı “Hərəkət əlavə et” ilə seçilir.</p>' : ''}
    <label class="field"><span>Şəxsi qeyd</span><textarea data-note="${v.id}" rows="2" maxlength="500" placeholder="Məsələn: oturacaq 4-cü pillədə">${esc(st().notes[v.id] || '')}</textarea></label></details>`;
}
const section = (slot, title) => `<section class="libgroup"><h3>${title}</h3>${P.EXERCISES[slot].variants.map(v => row(slot, v)).join('')}</section>`;

export function libraryView() {
  const plan = plannedSlots(), slots = Object.keys(P.EXERCISES), total = slots.reduce((n, s) => n + P.EXERCISES[s].variants.length, 0);
  let cur = group || (plan ? 'today' : 'all');
  if (cur === 'today' && !plan) cur = 'all';
  const chips = { ...(plan ? { today: 'Bu gün' } : {}), all: 'Hamısı', ...P.GROUPS };
  const body = cur === 'today'
    ? `<p class="muted">Bu günün məşqi əzələ qrupları üzrə. Hər bölmədən bir hərəkət et, seçimin sonrakı məşqlərdə də qalır.</p>${plan.map((s, i) => section(s, `${i + 1}. ${heading(s)}`)).join('')}`
    : Object.keys(P.GROUPS).filter(g => cur === 'all' || g === cur).map(g => slots.filter(s => P.EXERCISES[s].group === g).map(s => section(s, heading(s))).join('')).join('');
  return `<h2 id="library">Hərəkət Kitabxanası</h2>
    <label class="field"><span>${total} hərəkət</span><input type="search" class="micro" data-filter autocomplete="off" placeholder="Ad, alət və ya əzələ"></label>
    <div class="chips scrollx" role="group" aria-label="Əzələ qrupu">${Object.entries(chips).map(([k, v]) => `<button class="chip" data-act="muscle" data-id="${k}" aria-pressed="${cur === k}">${v}</button>`).join('')}</div>
    <div class="libs">${body}<p class="muted nores" hidden>Bu bölmədə tapılmadı. “Hamısı”nı seç və ya başqa söz yaz.</p></div>`;
}

/* ---------- Pəncərə: əvəz et və ya əlavə et ---------- */
const box = document.createElement('dialog');
box.className = 'picker'; box.setAttribute('aria-labelledby', 'picktitle');
document.body.append(box);
box.addEventListener('click', e => { if (e.target === box) box.close(); });
const option = (slot, v, act, on, plan) => { const h = lastOf(slot, v), t = P.EXERCISES[slot].timed; return `<button class="opt" data-act="${act}" data-slot="${slot}" data-id="${v.id}" data-hay="${esc(hay(slot, v))}" ${plan ? `data-plan="${plan}"` : ''} ${act !== 'pickadd' ? `aria-pressed="${on}"` : ''}>${thumb(v.id)}<span><b>${v.name}</b><small>${v.equip}${v.hard ? ', məşqçi ilə öyrən' : ''}${h ? `, son dəfə ${setsText(h.sets, t)}` : ''}</small></span></button>`; };
function show(title, note, body, search) {
  box.innerHTML = `<header><h2 id="picktitle">${title}</h2><button class="round" data-act="closepick" aria-label="Bağla">×</button></header><p class="muted">${note}</p>${search ? '<input type="search" class="micro" data-filter autocomplete="off" aria-label="Hərəkət axtar" placeholder="Ad, alət və ya əzələ">' : ''}<div class="opts libs">${body}<p class="muted nores" hidden>Tapılmadı. Başqa söz yaz.</p></div>`;
  if (!box.open) box.showModal();
  box.scrollTop = 0;
}

document.addEventListener('input', e => {
  if (!e.target.matches?.('[data-filter]')) return;
  const q = e.target.value.trim().toLocaleLowerCase('az'), root = e.target.closest('dialog') || $('#view');
  let any = false;
  root.querySelectorAll('.libgroup').forEach(g => {
    let n = 0;
    g.querySelectorAll('[data-hay]').forEach(x => { x.hidden = !x.dataset.hay.includes(q); if (!x.hidden) n++; });
    g.hidden = !n; any ||= n > 0;
  });
  $('.nores', root).hidden = any;
});

// Texnika açılanda vizual çəkilir və canlanır.
document.addEventListener('toggle', e => { if (e.target.open && e.target.matches?.('details') && e.target.querySelector('[data-form]')) { fillForms(e.target); wake(e.target); } }, true);

// Məşqdəki kiçik şəkil: basanda böyük pəncərədə açılır.
const big = document.createElement('dialog');
big.className = 'picker'; big.setAttribute('aria-labelledby', 'bigtitle');
document.body.append(big);
big.addEventListener('click', e => { if (e.target === big) big.close(); });
big.addEventListener('close', () => { big.innerHTML = ''; });

export const ACT = {
  zoomfig: b => {
    const [slot, id] = b.dataset.formId.split('/'), v = P.EXERCISES[slot].variants.find(x => x.id === id);
    big.innerHTML = `<header><h2 id="bigtitle">${v.name}</h2><button class="round" data-act="closebig" aria-label="Bağla">×</button></header>${formSlot(slot, id)}`;
    fillForms(big); big.showModal(); big.scrollTop = 0; wake(big);
  },
  closebig: () => big.close(),
  playfig: b => toggle(b),
  turnfig: b => turn(b),
  muscle: b => { group = b.dataset.id; nav.render(); },
  closepick: () => box.close(),
  swap: b => {
    const slot = b.dataset.slot, ex = P.EXERCISES[slot], cur = b.dataset.id || chosen(slot);
    if (atHome()) {
      const { plan } = b.dataset, list = plan ? homeOptions(plan, st().settings.home).map(o => option(o.slot, homeVariant(o), 'pickhome', o.id === cur, plan)) : ex.variants.filter(v => fitsHome(v, st().settings.home)).map(v => option(slot, v, 'pickvar', v.id === cur));
      return show(heading(slot), 'Evdə edilən əvəzlər. Seçim növbəti ev məşqində də qalır, zal planın dəyişmir.', `<section class="libgroup">${list.join('')}</section>`);
    }
    show(heading(slot), ex.extra ? 'Eyni əzələ üçün başqa hərəkət seç.' : 'Eyni əzələni işlədən əvəzlər. Seçim sonrakı məşqlərdə də qalır. 4–6 həftə eynisini saxlasan, irəliləyişi görmək asandır.', `<section class="libgroup">${ex.variants.map(v => option(slot, v, 'pickvar', v.id === cur)).join('')}</section>`);
  },
  pickhome: b => {
    const { slot, id, plan } = b.dataset, v = E.variantOf(slot, id);
    if (v.hard && !lastOf(slot, v) && !confirm(`${v.name}: bu hərəkət çətindir. Texnikasını bilirsən?`)) return;
    setHomeItem(plan, slot, id); save(); box.close(); nav.render(); toast(`Seçildi: ${v.name}.`);
  },
  pickvar: b => {
    const { slot, id } = b.dataset, v = E.variantOf(slot, id);
    if (v.hard && !lastOf(slot, v) && !confirm(`${v.name}: bu hərəkətin texnikasını məşqçi ilə öyrənmisən?`)) return;
    if (!P.EXERCISES[slot].extra && !atHome()) st().settings.variants[slot] = id;
    applyVariant(slot, id);
    save(); box.close(); nav.render(); toast(`Seçildi: ${v.name}.`);
  },
  addex: () => {
    const used = new Set(st().draft.items.map(i => i.slot)), fit = v => !atHome() || fitsHome(v, st().settings.home), slots = Object.keys(P.EXERCISES).filter(s => !used.has(s) && P.EXERCISES[s].variants.some(fit));
    show('Hərəkət əlavə et', 'Yalnız bu məşqə əlavə olunur.', Object.keys(P.GROUPS).flatMap(g => slots.filter(s => P.EXERCISES[s].group === g)).map(s => `<section class="libgroup"><h3>${heading(s)}</h3>${P.EXERCISES[s].variants.filter(fit).map(v => option(s, v, 'pickadd')).join('')}</section>`).join(''), true);
  },
  pickadd: b => {
    const { slot, id } = b.dataset, v = E.variantOf(slot, id);
    if (v.hard && !lastOf(slot, v) && !confirm(`${v.name}: bu hərəkətin texnikasını məşqçi ilə öyrənmisən?`)) return;
    addItem(slot, id); save(); box.close(); nav.render();
    document.querySelectorAll('.ex')[st().draft.items.length - 1]?.scrollIntoView({ block: 'start' });
  },
};
