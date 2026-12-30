// İrəliləyiş: müqayisə, zaman xətti, həftəlik kolaj, çəkiliş köməkçisi və gündəlik qeyd.
import * as P from './plan.js';
import * as E from './engine.js';
import * as N from './insight.js';
import * as DB from './photodb.js';
import { $, esc, fmt, forInput, km, clock, dateText, today, st, save, toast, nav, streak, variantName, setText, unlockAudio, beep, shareFile } from './ui.js';

const ui = { mode: 'compare', pose: 'front', win: 14, shown: false, x: 50, pick: [], custom: null, week: null };
let photos = null, stream = null, shot = null, cam = { pose: 'front', face: 'user', delay: 5, ghost: true, error: '' }, busy = false;
const DOW = d => P.WEEKDAYS_SHORT[E.weekday(d)].replace(/\.$/, '');

export async function load(force) {
  if (photos && !force) return;
  try { photos = await DB.list(); } catch { photos ||= []; toast('Şəkil yaddaşı açılmadı. Tətbiqi bağlayıb yenidən aç.'); }
  if (nav.tab === 'photos') nav.render();
}
export function hide() { ui.shown = false; DB.forget(); }
export const reset = () => { photos = null; ui.custom = null; ui.pick = []; hide(); };

/* ---------- 30 saniyəlik gündəlik qeyd ---------- */
const SCALES = { energy: 'Enerji', sleepQ: 'Yuxu', bloat: 'Şişkinlik, su' };
const badgeText = b => b.type === 'light' ? 'Yüngül məşq' : b.type === 'pr' ? `PR ${variantName(b)} ${b.up > 0 ? `+${fmt(b.up, 2)} kq` : setText(b, P.EXERCISES[b.slot].timed)}` : `${km(b.dist)} km @ ${clock(Math.round(b.pace))}`;
export function noteFields(day, t) {
  const marks = N.badges(t, st().sessions);
  return `<label class="field"><span>Bədən çəkisi</span><span class="inp"><input inputmode="decimal" autocomplete="off" data-log="weight" value="${day.weight ? forInput(day.weight, 1) : ''}" placeholder="–"><i>kq</i></span></label>
    ${Object.entries(SCALES).map(([k, label]) => `<div class="scale"><span>${label}</span><div role="group" aria-label="${label}, 1-dən 5-ə">${[1, 2, 3, 4, 5].map(n => `<button data-act="rate" data-key="${k}" data-v="${n}" aria-pressed="${day[k] === n}">${n}</button>`).join('')}</div></div>`).join('')}
    ${marks.length ? `<p class="marks">${marks.map(b => `<span>${badgeText(b)}</span>`).join('')}</p>` : ''}
    <label class="field"><span>Mikro-qeyd</span><input class="micro" data-log="note" maxlength="90" autocomplete="off" value="${esc(day.note || '')}" placeholder="Məsələn: axşam duzlu yemək"></label>`;
}

/* ---------- Siqnal ---------- */
const SIGNALS = {
  fatigue: ['Bərpa zəifdir', 'Son iki qeyddə yuxu 2 və ya azdır. Bu gün PR yox, texnika və normal set saxla.'],
  water: ['Yağ artımı ehtimalı azdır', 'Şişkinlik yüksəkdir, çəki bir gündə 0,8 kq və ya daha çox qalxıb. 48 saat sonra yenidən müqayisə et.'],
  recomp: ['Rekompozisiya gedir', 'Çəki 3 həftədir sabitdir, həcm artıb və fərqi şəkildə görürsən. Kalorini kəsmə.'],
  'recomp-ask': ['Rekompozisiya ola bilər', 'Çəki 3 həftədir sabitdir, həcm isə artıb. Kalorini hələ kəsmə, şəkilləri müqayisə edib rəyini seç.'],
  stall: ['Planı yenilə', 'Şəkil, həcm və qaçış tempi 4 həftədir dəyişmir. Bir hərəkəti dəyiş və ya həftəlik kardioya 1 interval əlavə et.'],
};
export const signalNow = () => N.signal({ log: st().log, sessions: st().sessions, verdicts: st().verdicts, today: today() });
export function signalCard(code = signalNow()) { return code ? `<section class="advice"><h2>${SIGNALS[code][0]}</h2><p>${SIGNALS[code][1]}</p></section>` : ''; }

/* ---------- Kadrlar ---------- */
const img = (p, cls = '') => `<img class="${cls} ${ui.shown ? '' : 'covered'}" ${ui.shown ? `data-photo="${p.id}"` : ''} alt="${ui.shown ? `${N.POSES[p.pose]}, ${dateText(p.date)}` : 'Örtülü şəkil'}">`;
const kgAt = d => st().log[d]?.weight || N.avg7(st().log, d);
const tag = p => `${dateText(p.date)}${kgAt(p.date) ? `, ${fmt(kgAt(p.date))} kq` : ''}`;
export async function hydrate() {
  for (const el of document.querySelectorAll('img[data-photo]')) {
    try { el.src = await DB.url(+el.dataset.photo); } catch { el.alt = 'Şəkil açılmadı'; }
  }
}
const showBtn = () => ui.shown ? '<button class="chip" data-act="cover">Gizlət</button>' : '<button class="btn small" data-act="show">Göstər</button>';

function pair() {
  const c = ui.custom?.map(id => photos.find(p => p.id === id)).filter(Boolean);
  return c?.length === 2 ? c : N.pickPair(photos, ui.pose, ui.win);
}
function pairLine([a, b]) {
  const { log, sessions } = st(), days = E.diffDays(a.date, b.date), parts = [];
  const w0 = N.avg7(log, a.date), w1 = N.avg7(log, b.date), sign = x => `${x <= 0 ? '−' : '+'}${fmt(Math.abs(x))}`;
  if (w0 && w1) parts.push(`${sign(w1 - w0)} kq`);
  const waist = d => E.weeklyAverages(log, 'waist').filter(x => x.week <= d).at(-1)?.value, b0 = waist(a.date), b1 = waist(b.date);
  if (b0 && b1 && Math.abs(b1 - b0) >= 0.1) parts.push(`bel ${sign(b1 - b0)} sm`);
  const p0 = N.paceIn(sessions, E.addDays(a.date, -14), a.date), p1 = N.paceIn(sessions, E.addDays(b.date, -Math.min(14, Math.max(1, days))), b.date);
  if (p0 && p1) parts.push(`qaçış tempi ${clock(Math.round(p0))} → ${clock(Math.round(p1))}`);
  const span = days >= 14 && days % 7 === 0 ? `${days / 7} həftədə` : `${days} gündə`;
  return parts.length ? `${span} ${parts.join(', ')}.` : `${span} müqayisə. Rəqəm üçün çəkini də qeyd et.`;
}
function compareView() {
  const two = pair();
  const pills = `<div class="chips scrollx" role="group" aria-label="Pəncərə">${Object.entries(N.WINDOWS).sort((a, b) => (a[0] === '0') - (b[0] === '0') || a[0] - b[0]).map(([d, t]) => `<button class="chip" data-act="pwin" data-v="${d}" aria-pressed="${!ui.custom && ui.win === +d}">${t}</button>`).join('')}${ui.custom ? '<button class="chip" aria-pressed="true" data-act="pwin" data-v="14">Seçilmiş 2 kadr ×</button>' : ''}</div>`;
  if (!two) return `${pills}<div class="emptyshot"><p><b>${N.POSES[ui.pose]} pozunda ən azı 2 şəkil lazımdır.</b></p><p class="muted">İndi ${photos.filter(p => p.pose === ui.pose).length} şəkil var. Birincisini bu gün çək, fərq 2 həftədən sonra görünür.</p></div>`;
  const id = `${two[0].id}-${two[1].id}`, v = st().verdicts.find(x => x.key === id)?.v;
  return `${pills}<div class="split" id="split" style="--x:${ui.x}%">${img(two[1])}${img(two[0], 'before')}<span class="lab l">${tag(two[0])}</span><span class="lab r">${tag(two[1])}</span>
      <i class="line"></i><input type="range" min="0" max="100" value="${ui.x}" id="splitrange" aria-label="Müqayisə xətti">${ui.shown ? '' : '<div class="cover"><button class="btn" data-act="show">Göstər</button></div>'}</div>
    <p class="pairline">${pairLine(two)}</p>
    <div class="verdict"><span>Fərqi necə görürsən?</span><div class="seg" role="group" aria-label="Fərq">${[['better', 'Daha yaxşı'], ['same', 'Eyni'], ['unsure', 'Əmin deyiləm']].map(([k, t]) => `<button data-act="verdict" data-key="${id}" data-v="${k}" aria-pressed="${v === k}">${t}</button>`).join('')}</div></div>
    <div class="btns">${showBtn()}<button class="chip" data-act="pexport">Tarixsiz şəkil saxla</button></div>`;
}
function timelineView() {
  const list = photos.filter(p => p.pose === ui.pose).reverse();
  if (!list.length) return '<div class="emptyshot"><p><b>Bu pozda hələ şəkil yoxdur.</b></p></div>';
  return `<div class="btns">${showBtn()}${ui.pick.length === 2 ? '<button class="btn small" data-act="picked">Müqayisə et</button>' : '<span class="muted">Müqayisə üçün 2 kadr seç</span>'}</div>
    <ul class="timeline">${list.map(p => { const d = st().log[p.date] || {}, a = N.avg7(st().log, p.date), marks = N.badges(p.date, st().sessions); return `<li>${img(p)}<div><b>${dateText(p.date)}</b><p>${a ? `7 günlük orta ${fmt(a)} kq` : 'Bu həftə çəki qeydi yoxdur'}</p>${d.energy || d.sleepQ || d.bloat ? `<small>Enerji ${d.energy || '–'}, yuxu ${d.sleepQ || '–'}, şişkinlik ${d.bloat || '–'}</small>` : ''}${marks.length ? `<small>${marks.map(badgeText).join(', ')}</small>` : ''}${d.note ? `<small>“${esc(d.note)}”</small>` : ''}
      <div class="btns"><button class="chip" data-act="pickphoto" data-id="${p.id}" aria-pressed="${ui.pick.includes(p.id)}">${ui.pick.includes(p.id) ? 'Seçilib' : 'Seç'}</button><button class="mini" data-act="delphoto" data-id="${p.id}">Sil</button></div></div></li>`; }).join('')}</ul>`;
}

/* ---------- Həftəlik yekun ---------- */
const lastMonday = () => E.mondayOf(today());
const signed = (x, d, u) => `${x <= 0 ? '−' : '+'}${fmt(Math.abs(x), d)}${u}`;
export function weekCard(monday = lastMonday()) {
  const { log, sessions } = st(), w = N.weekSummary({ monday, log, sessions, today: today() });
  const parts = [w.weight !== null && `Çəki ${signed(w.weight, 1, ' kq')}`, w.pace !== null && `qaçış ${signed(w.pace, 0, ' san/km')}`, w.prs && `${w.prs} PR`].filter(Boolean).join(', ');
  const end = { empty: 'Bu həftə üçün hələ qeyd yoxdur.', tired: 'bərpa zəifdir.', works: 'rejim işləyir.', steady: 'ritm sabitdir.' }[w.state];
  const line = w.state === 'empty' ? end : parts ? `${parts[0].toUpperCase()}${parts.slice(1)}: ${end}` : `${w.count} qeyd var, ${end}`;
  const next = { same: 'Eyni planla davam', up: `${w.ups} hərəkətdə çəki artımı`, recover: 'Yüngül bərpa həftəsi' }[w.next], chosen = st().weekly[monday];
  const frame = s => { const d = E.addDays(monday, s.day), p = (photos || []).filter(x => x.date === d).sort((a, b) => (b.pose === s.pose) - (a.pose === s.pose))[0] || (photos || []).find(x => x.pose === s.pose && x.date >= monday && x.date <= E.addDays(monday, 6)); return `<figure>${p ? img(p) : `<div class="blank">${d > today() ? 'Gözləyir' : 'Yoxdur'}</div>`}<figcaption>${DOW(d)}, ${N.POSES[s.pose]}</figcaption></figure>`; };
  return `<section class="weekcard"><div class="weeknav"><button class="round" data-act="week" data-v="-7" aria-label="Əvvəlki həftə">‹</button><b>${dateText(monday)} – ${dateText(E.addDays(monday, 6))}</b><button class="round" data-act="week" data-v="7" aria-label="Növbəti həftə" ${monday >= lastMonday() ? 'disabled' : ''}>›</button></div>
    <div class="three">${N.SLOTS.map(frame).join('')}</div>
    <div class="facts"><div><b>${w.weight === null ? '–' : signed(w.weight, 1, '')}</b><span>kq, orta çəki</span></div><div><b>${w.volume !== null ? signed(w.volume * 100, 0, '%') : w.km ? km(w.km) : '–'}</b><span>${w.volume !== null ? 'həcm' : 'km'}</span></div><div><b>${streak().count}</b><span>gün seriya</span></div></div>
    <p class="diag">${line}</p>${w.state === 'empty' ? '' : chosen ? '<p class="muted">✓ Növbəti addım seçilib</p>' : `<button class="btn wide" data-act="weeknext" data-week="${monday}" data-v="${w.next}">${next}</button>`}</section><div class="btns">${showBtn()}</div>`;
}

export function photosView() {
  if (!photos) { load(); return '<header class="top"><p class="date">İrəliləyiş</p></header><p class="muted">Şəkillər açılır…</p>'; }
  const t = today(), pose = N.poseFor(t, photos), slot = N.SLOTS.some(s => s.day === E.weekday(t)), has = photos.some(p => p.date === t && p.pose === pose);
  const seg = (act, opts, cur, label) => `<div class="seg wide" role="group" aria-label="${label}">${Object.entries(opts).map(([k, v]) => `<button data-act="${act}" data-v="${k}" aria-pressed="${cur === k}">${v}</button>`).join('')}</div>`;
  return `${topSeg('photos')}${seg('pmode', { compare: 'Müqayisə', timeline: 'Zaman Xətti', collage: 'Həftəlik Kolaj' }, ui.mode, 'Rejim')}
    ${ui.mode === 'collage' ? '' : seg('ppose', N.POSES, ui.pose, 'Poz')}
    ${ui.mode === 'compare' ? compareView() : ui.mode === 'timeline' ? timelineView() : weekCard(ui.week || lastMonday())}
    ${signalCard()}
    <section class="shoot"><h3>${has ? `Bugünkü ${N.POSES[pose].toLowerCase()} şəkli var` : slot ? `Bu gün: ${N.POSES[pose]} şəkli` : 'Çəkiliş günləri: B.e, Ç, C'}</h3><p class="muted">Səhər ac qarına, eyni otaq, işıq və məsafə.</p><button class="btn wide" data-act="camera">${has ? 'Yenisini çək' : 'Şəkil çək'}</button></section>
    <section class="quiet"><h3>Bugünkü qeyd</h3><div class="notes">${noteFields(st().log[t] || {}, t)}</div></section>
    <p class="muted">Şəkillər qalereyaya düşmür, bu tətbiqdə şifrələnib saxlanılır. Tətbiq açıq qalsa, onu götürən “Göstər” düyməsi ilə baxa bilər.</p>`;
}
export const topSeg = cur => `<header class="top"><p class="date">Proqres</p></header><div class="seg wide main" role="group" aria-label="Bölmə"><button data-act="tab" data-tab="progress" aria-pressed="${cur === 'progress'}">Analitika</button><button data-act="tab" data-tab="photos" aria-pressed="${cur === 'photos'}">İrəliləyiş</button></div>`;

/* ---------- Çəkiliş köməkçisi ---------- */
const GUIDE = {
  front: ['Boşalmış duruş. Çiyin və dizini xətlərə uyğunlaşdır.', '<path d="M150 60a26 26 0 1 0 .1 0M112 128q38-14 76 0l14 96M112 128L98 224M118 132l6 104-4 134M182 132l-6 104 4 134"/><path class="k" d="M40 128h220M40 312h220"/>'],
  side: ['Həmişə eyni tərəf. Kürək və qarın konturunu xəttə uyğunlaşdır.', '<path d="M156 60a26 26 0 1 0 .1 0"/><path class="k" d="M134 116q-22 44-6 92q-10 24-2 50l4 112M172 116q18 50 8 92q6 30-4 60l-2 102"/>'],
  back: ['Arxanı dön. Kürək və kürəkaltını xətlərə uyğunlaşdır.', '<path d="M150 60a26 26 0 1 0 .1 0M112 128q38-14 76 0l14 96M112 128L98 224M122 236l-4 134M178 236l4 134"/><path class="k" d="M40 128h220M112 132q4 60 22 104M188 132q-4 60-22 104"/>'],
};
export function cameraView() {
  const day = N.poseFor(today(), photos || []);
  if (shot) {
    const near = photos.filter(p => p.pose === cam.pose && Math.abs(shot.id - p.id) < 864e5).at(-1);
    return `<header class="wtop"><button class="round" data-act="retake" aria-label="Yenidən çək">‹</button><div><b>Yoxla</b><span>${dateText(shot.date)}</span></div></header><img class="review" src="${shot.url}" alt="Çəkilən şəkil">
      <div class="seg wide" role="group" aria-label="Poz">${Object.entries(N.POSES).map(([k, v]) => `<button data-act="campose" data-v="${k}" aria-pressed="${cam.pose === k}">${v}</button>`).join('')}</div>
      ${shot.dark ? '<p class="note">İşıq zəifdir, müqayisədə fərq görünməyə bilər.</p>' : ''}
      ${cam.pose !== day && E.weekday(shot.date) % 2 === 0 && E.weekday(shot.date) < 5 ? `<p class="note">Bu günün pozu “${N.POSES[day]}” idi, şəkil “${N.POSES[cam.pose]}” kimi işarələnib.</p>` : ''}
      ${near ? `<p class="note">Son 24 saatda ${N.POSES[cam.pose].toLowerCase()} şəkli artıq var. Əvəz edilsin?</p><button class="btn big" data-act="saveshot" data-id="${near.id}">Əvəz et</button><button class="btn ghost wide" data-act="saveshot">İkisini də saxla</button>` : '<button class="btn big" data-act="saveshot">Saxla</button>'}`;
  }
  const last = photos?.filter(p => p.pose === cam.pose).at(-1);
  return `<div class="cam"><div class="lens ${cam.face}"><video id="video" playsinline muted autoplay></video>${cam.ghost && last ? `<img class="ghost" data-photo="${last.id}" alt="">` : ''}</div>
      <svg class="guide" viewBox="0 0 300 400" aria-hidden="true">${GUIDE[cam.pose][1]}</svg><b id="count" role="timer"></b>
      <div class="camtop"><button class="round" data-act="tab" data-tab="photos" aria-label="Bağla">×</button><div class="seg" role="group" aria-label="Poz">${Object.entries(N.POSES).map(([k, v]) => `<button data-act="campose" data-v="${k}" aria-pressed="${cam.pose === k}">${v}</button>`).join('')}</div></div>
      <div class="cambot"><p>${cam.error || GUIDE[cam.pose][0]}</p><div class="camrow"><button class="chip" data-act="camdelay">${cam.delay ? `${cam.delay} san` : 'Dərhal'}</button><button class="shutter" data-act="shoot" aria-label="Şəkil çək" ${cam.error ? 'disabled' : ''}></button><button class="chip" data-act="camflip">${cam.face === 'user' ? 'Arxa kamera' : 'Ön kamera'}</button></div>
      <div class="camrow">${last ? `<button class="chip" data-act="camghost" aria-pressed="${cam.ghost}">Keçən şəkil fonda</button>` : ''}<label class="chip file">Fayldan seç<input type="file" accept="image/*" id="photo"></label></div></div></div>`;
}
let camRun = 0;
export async function startCamera() {
  const run = ++camRun, v = $('#video');
  if (!v) return;
  if (stream) { v.srcObject = stream; return; }
  try {
    const s = await navigator.mediaDevices.getUserMedia({ video: { facingMode: cam.face, width: { ideal: 1920 }, height: { ideal: 1440 } }, audio: false });
    if (run !== camRun || nav.tab !== 'camera') return s.getTracks().forEach(t => t.stop());
    stream = s;
    const now = $('#video'); if (now) now.srcObject = s;
  } catch (e) {
    if (run !== camRun || nav.tab !== 'camera') return;
    cam.error = e?.name === 'NotAllowedError' ? 'Kamera icazəsi bağlıdır. iPhone Ayarlarında icazə ver və ya “Fayldan seç”.' : 'Kamera açılmadı. “Fayldan seç” ilə əlavə et.';
    nav.render();
  }
}
let counting = null;
export function stopCamera() { camRun++; clearInterval(counting); counting = null; stream?.getTracks().forEach(t => t.stop()); stream = null; }
function dropShot() { if (shot) URL.revokeObjectURL(shot.url); shot = null; }
export function leaveCamera() { stopCamera(); dropShot(); }

async function take(source, w, h) {
  const k = Math.min(1, 1280 / Math.max(w, h)), c = document.createElement('canvas');
  c.width = Math.round(w * k); c.height = Math.round(h * k);
  const x = c.getContext('2d'); x.drawImage(source, 0, 0, c.width, c.height);
  const s = document.createElement('canvas'); s.width = s.height = 32;
  const y = s.getContext('2d'); y.drawImage(c, 0, 0, 32, 32);
  const d = y.getImageData(0, 0, 32, 32).data; let light = 0;
  for (let i = 0; i < d.length; i += 4) light += 0.2126 * d[i] + 0.7152 * d[i + 1] + 0.0722 * d[i + 2];
  const blob = await new Promise(r => c.toBlob(r, 'image/jpeg', 0.85));
  if (!blob) throw new Error('blob');
  dropShot();
  shot = { id: Date.now(), date: today(), blob, url: URL.createObjectURL(blob), dark: light / 1024 < 60 };
  stopCamera(); nav.render();
}
export async function fromFile(file) {
  const url = URL.createObjectURL(file);
  try { const i = new Image(); i.src = url; await i.decode(); await take(i, i.naturalWidth, i.naturalHeight); } finally { URL.revokeObjectURL(url); }
}
async function exportPair() {
  const two = pair();
  const im = await Promise.all(two.map(async p => { const i = new Image(); i.src = await DB.url(p.id); await i.decode(); return i; }));
  const c = document.createElement('canvas'); c.width = 1204; c.height = 800;
  const x = c.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, 1204, 800);
  im.forEach((i, n) => { const k = Math.max(600 / i.naturalWidth, 800 / i.naturalHeight), w = 600 / k, h = 800 / k; x.drawImage(i, (i.naturalWidth - w) / 2, (i.naturalHeight - h) / 2, w, h, n * 604, 0, 600, 800); });
  const blob = await new Promise(r => c.toBlob(r, 'image/jpeg', 0.9));
  await shareFile(new File([blob], 'muqayise.jpg', { type: 'image/jpeg' }));
}

// Müqayisə xətti: barmaq sağa-sola, səhifə yuxarı-aşağı sürüşməyə davam edir.
const slide = x => { ui.x = Math.min(100, Math.max(0, x)); const s = $('#split'); if (s) { s.style.setProperty('--x', `${ui.x}%`); $('#splitrange').value = ui.x; } };
let sliding = false;
const at = e => { const r = $('#split').getBoundingClientRect(); slide((e.clientX - r.left) / r.width * 100); };
document.addEventListener('pointerdown', e => { const s = e.target.closest?.('#split'); if (s && ui.shown) { sliding = true; at(e); } });
document.addEventListener('pointermove', e => { if (sliding && $('#split')) at(e); });
for (const ev of ['pointerup', 'pointercancel']) document.addEventListener(ev, () => { sliding = false; });
document.addEventListener('input', e => { if (e.target.id === 'splitrange') slide(+e.target.value); });

const set = (k, v) => { ui[k] = v; nav.render(); };
export const ACT = {
  show: () => set('shown', true),
  cover: () => { hide(); nav.render(); },
  pmode: b => { ui.pick = []; set('mode', b.dataset.v); },
  ppose: b => { ui.custom = null; ui.pick = []; set('pose', b.dataset.v); },
  pwin: b => { ui.custom = null; set('win', +b.dataset.v); },
  pickphoto: b => { const id = +b.dataset.id; ui.pick = ui.pick.includes(id) ? ui.pick.filter(x => x !== id) : [...ui.pick, id].slice(-2); nav.render(); },
  picked: () => { ui.custom = photos.filter(p => ui.pick.includes(p.id)).map(p => p.id); ui.pick = []; set('mode', 'compare'); scrollTo(0, 0); },
  verdict: b => { const { key, v } = b.dataset; st().verdicts = [...st().verdicts.filter(x => x.key !== key), { key, date: today(), v }]; save(); nav.render(); },
  pexport: async () => { try { await exportPair(); } catch { toast('Müqayisə şəkli hazırlanmadı. Yenidən yoxla.'); } },
  week: b => { const m = E.addDays(ui.week || lastMonday(), +b.dataset.v); set('week', m > lastMonday() ? lastMonday() : m); },
  weeknext: b => {
    st().weekly[b.dataset.week] = b.dataset.v;
    if (b.dataset.v === 'recover') st().settings.recoveryUntil = E.addDays(today(), 7);
    save(); nav.render();
    toast({ recover: 'Növbəti 7 gün setlər yarıya enir, çəki eyni qalır.', up: 'Çəki artımı növbəti məşqdə hazır olacaq.', same: 'Plan eyni qalır.' }[b.dataset.v]);
  },
  openweek: () => { ui.mode = 'collage'; ui.week = null; nav.go('photos'); },
  rate: b => { const t = today(), k = b.dataset.key, v = +b.dataset.v, day = { ...st().log[t] }; if (day[k] === v) delete day[k]; else day[k] = v; if (Object.keys(day).length) st().log[t] = day; else delete st().log[t]; save(); nav.render(); },
  delphoto: async b => { if (!confirm('Bu şəkil silinsin? Geri qaytarmaq olmur.')) return; try { await DB.remove(+b.dataset.id); } catch { return toast('Şəkil silinmədi. Yenidən yoxla.'); } ui.pick = ui.pick.filter(x => x !== +b.dataset.id); ui.custom = null; load(true); },
  camera: async () => { await load(); cam.pose = N.poseFor(today(), photos); cam.error = ''; dropShot(); nav.go('camera'); },
  campose: b => { cam.pose = b.dataset.v; nav.render(); },
  camflip: () => { cam.face = cam.face === 'user' ? 'environment' : 'user'; cam.error = ''; stopCamera(); nav.render(); },
  camdelay: () => { cam.delay = { 0: 5, 5: 10, 10: 0 }[cam.delay]; nav.render(); },
  camghost: () => { cam.ghost = !cam.ghost; nav.render(); },
  retake: () => { dropShot(); nav.render(); },
  shoot: () => {
    unlockAudio();
    if (counting) { clearInterval(counting); counting = null; $('#count').textContent = ''; return; }
    const fire = async () => { for (let i = 0; i < 20 && nav.tab === 'camera' && !$('#video')?.videoWidth; i++) await new Promise(r => setTimeout(r, 100)); const v = $('#video'); if (!v?.videoWidth) return toast('Kamera hələ açılır.'); beep(); take(v, v.videoWidth, v.videoHeight).catch(() => toast('Şəkil alınmadı. Yenidən çək.')); };
    let n = cam.delay;
    if (!n) return fire();
    $('#count').textContent = n;
    counting = setInterval(() => { n--; const el = $('#count'); if (el) el.textContent = n || ''; if (!n) { clearInterval(counting); counting = null; fire(); } }, 1000);
  },
  saveshot: async b => {
    if (busy || !shot) return;
    busy = true;
    try {
      await DB.put({ id: shot.id, date: shot.date, pose: cam.pose }, shot.blob);
      if (b.dataset.id) await DB.remove(+b.dataset.id);
      ui.pose = cam.pose; ui.mode = 'compare'; ui.custom = null;
      await load(true); nav.go('photos'); toast('Şəkil saxlandı.');
    } catch { toast('Şəkil saxlanmadı. Yaddaşda yer olduğunu yoxla.'); } finally { busy = false; }
  },
};
export const sundayCard = () => { const n = new Date(), m = lastMonday(); return E.weekday(today()) === 6 && n.getHours() >= 18 && !st().weekly[m] ? '<button class="sunday" data-act="openweek"><b>Həftənin yekunu hazırdır</b><span>3 kadr, 3 rəqəm, növbəti addım</span></button>' : ''; };
