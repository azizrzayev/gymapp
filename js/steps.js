// Addımlar. Veb tətbiq iPhone-un addımsayanını oxuya bilmir: rəqəm Sağlamlıqdan yapışdırılır və ya əllə yazılır.
import { TARGETS } from './plan.js';
import { $, fmt, today, st, save, toast, nav } from './ui.js';

// "8 234", "8.234", "8234.6 steps" → addım sayı. Başqa mətn qəbul olunmur.
export function parseSteps(text) {
  const m = String(text ?? '').trim().match(/^(\d[\d.,\s\u00a0\u202f’']*)\s*(\p{L}{0,12})$/u);
  if (!m) return null;
  const s = m[1].trim(), n = /^\d{1,3}([.,\s\u00a0\u202f’']\d{3})+$/.test(s) ? +s.replace(/\D/g, '') : /^\d+([.,]\d+)?$/.test(s) ? Math.round(+s.replace(',', '.')) : NaN;
  return n >= 0 && n <= 100000 ? n : null;
}
export const stepsOf = (d = today()) => st().log[d]?.steps || 0;
export const stepBar = () => { const n = stepsOf(), goal = TARGETS.steps; return `<div class="bar" role="img" aria-label="${n} addım, hədəf ${goal}"><i style="width:${Math.min(100, n / goal * 100)}%"></i></div>`; };
function write(n) { const t = today(); st().log[t] = { ...st().log[t], steps: n }; save(); nav.render(); }

let help = false;
export function stepsCard() {
  const n = stepsOf(), goal = TARGETS.steps;
  return `<section class="stepcard"><div class="stephead"><div><b class="num">${n ? fmt(n, 0) : '–'}</b><span>addım, hədəf ${fmt(goal, 0)}</span></div>${n >= goal ? '<em>Hədəf tamam</em>' : ''}</div>${stepBar()}
    <div class="btns"><button class="chip" data-act="pastesteps">Sağlamlıqdan yapışdır</button><button class="chip" data-act="typesteps">Əllə yaz</button></div>
    <details id="stephelp" ${help ? 'open' : ''}><summary>iPhone-da bir dəfə qur</summary><p>Telefon addımı onsuz da sayır, tətbiq bağlı olanda da. Rəqəmi bura gətirmək üçün Shortcuts tətbiqində belə qısayol yarat:</p>
    <ol><li>+ düyməsi, adı: <b>Addim</b></li><li><b>Find Health Samples</b>: növ Steps, Start Date is today</li><li><b>Calculate Statistics</b>: Sum</li><li><b>Copy to Clipboard</b></li></ol>
    <p>Sonra hər dəfə qısayolu işlət, bura qayıt və “Sağlamlıqdan yapışdır” düyməsinə bas. Apple Watch da varsa, addım iki dəfə sayılmasın deyə 2-ci addımda bir mənbə seç.</p><a class="chip" href="shortcuts://run-shortcut?name=Addim">Qısayolu işlət</a></details></section>`;
}
document.addEventListener('toggle', e => { if (e.target.id === 'stephelp') help = e.target.open; }, true);

export const ACT = {
  pastesteps: async () => {
    let text;
    try { text = await navigator.clipboard.readText(); } catch { return toast('Rəqəmi oxumaq olmadı. “Əllə yaz” ilə daxil et.'); }
    const n = parseSteps(text), old = stepsOf();
    if (!n) return toast('Kopyalanan mətndə addım sayı yoxdur. Əvvəl qısayolu işlət.');
    if (n < old) return toast(`Kopyalanan ${fmt(n, 0)} yazılandan azdır. Qısayolu yenidən işlət.`);
    write(n); toast(`${fmt(n, 0)} addım yazıldı.`);
  },
  typesteps: () => {
    const text = prompt('Bu gün neçə addım atmısan?', stepsOf() || '');
    if (text === null) return;
    const n = parseSteps(text);
    if (n === null) return toast('Addımı rəqəmlə yaz, məsələn 8200.');
    write(n);
  },
};
