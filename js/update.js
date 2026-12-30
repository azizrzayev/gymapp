// Yenilənmə: iPhone ana ekran tətbiqini bağlamır, arxada saxlayır. Ona görə hər qayıdışda yeni versiya axtarılır.
import { $, st, nav, toast } from './ui.js';

const BUSY = ['workout', 'prep', 'live', 'camera', 'photos', 'signup'];
let reg = null, ready = false, asked = 0;

// Məşq, kardio, açıq pəncərə və ya yazı vaxtı səhifə yenilənmir, növbəti rahat anı gözləyir.
const idle = () => !BUSY.includes(nav.tab) && !st().draft && !st().live && !document.querySelector('dialog[open]') && !document.activeElement?.matches?.('input, textarea, select');
function apply() { if (ready && idle()) { ready = false; location.reload(); } }
async function check(force) {
  if (!reg || (!force && Date.now() - asked < 60000)) return;
  asked = Date.now();
  await reg.update();
}
export async function paintVersion() {
  const el = $('#version');
  if (el && 'caches' in window) el.textContent = (await caches.keys()).filter(k => k.startsWith('gym-')).map(k => +k.slice(4)).sort((a, b) => b - a)[0] || '–';
}
export async function startUpdates() {
  if (!('serviceWorker' in navigator)) return;
  const sw = navigator.serviceWorker;
  let had = !!sw.controller; // ilk quraşdırmada yenidən açmağa ehtiyac yoxdur
  sw.addEventListener('controllerchange', () => { if (had) { ready = true; apply(); } had = true; paintVersion(); });
  document.addEventListener('visibilitychange', () => { if (document.hidden) return; apply(); check().catch(() => {}); });
  setInterval(apply, 20000);
  try { reg = await sw.register('./sw.js', { updateViaCache: 'none' }); await check(true); } catch { /* internet yoxdur */ }
}
export const ACT = {
  update: async () => {
    toast('Yoxlanılır…');
    try { await check(true); } catch { return toast('Yoxlamaq alınmadı. İnterneti yoxla.'); }
    if (!reg) return toast('Yoxlamaq alınmadı. Tətbiqi bağlayıb yenidən aç.');
    if (ready) return idle() ? apply() : toast('Yeni versiya hazırdır. Məşq bitəndən sonra açılacaq.');
    toast(reg.installing || reg.waiting ? 'Yeni versiya yüklənir, özü açılacaq.' : 'Ən son versiyadır.');
  },
};
