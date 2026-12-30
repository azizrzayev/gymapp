// Kardio hazırlığı və canlı GPS ekranı.
import * as G from './geo.js';
import { $, km, clock, pace, fmt, today, st, save, bodyWeight, toast, nav, unlockAudio, beep, releaseAwake, kindIcon } from './ui.js';

const GOALS = { free: 'Sərbəst', '3km': '3 km', '5km': '5 km', '25m': '25 dəq', '30m': '30 dəq' };
const GOAL_M = { '3km': 3000, '5km': 5000 }, GOAL_S = { '25m': 1500, '30m': 1800 };
export const prep = { kind: 'run', goal: '30m', gps: true };
let watch = null, gps = { state: 'off', acc: null }, paint = null, holdTimer = null, lastSave = 0, drawn = -1;

/* ---------- GPS ---------- */
function openGps() {
  if (watch !== null) return;
  if (!navigator.geolocation) { gps = { state: 'none', acc: null }; return; }
  gps = { state: 'wait', acc: null };
  watch = navigator.geolocation.watchPosition(onFix, err => {
    if (err.code === 1) { closeGps(); gps = { state: 'denied', acc: null }; }
    else gps = { state: 'wait', acc: null };
    paintGps();
  }, { enableHighAccuracy: true, maximumAge: 1000, timeout: 20000 });
}
export function closeGps() { if (watch !== null) navigator.geolocation.clearWatch(watch); watch = null; gps = { state: 'off', acc: null }; }
const activeSec = l => (l.activeMs + (l.since ? Date.now() - l.since : 0)) / 1000;

function onFix({ coords: c }) {
  gps = { state: 'ok', acc: c.accuracy };
  const l = st().live;
  if (l?.since && l.gps) {
    const before = l.track.splits.length;
    G.addFix(l.track, { lat: c.latitude, lon: c.longitude, acc: c.accuracy, alt: c.altitude, altAcc: c.altitudeAccuracy, speed: c.speed, sec: activeSec(l) }, l.kind);
    if (l.track.splits.length > before) beep();
    announce(l);
  }
  paintGps(); paintLive();
}
const bars = () => gps.state !== 'ok' ? 0 : gps.acc <= 8 ? 4 : gps.acc <= 15 ? 3 : gps.acc <= 30 ? 2 : 1;
const gpsText = () => ({ off: 'GPS söndürülüb', wait: 'Siqnal axtarılır', none: 'Bu cihazda GPS yoxdur', denied: 'Məkan icazəsi bağlıdır' }[gps.state] || `${['', 'Çox zəif', 'Zəif', 'Yaxşı', 'Əla'][bars()]}, ±${Math.round(gps.acc)} m`);
const gpsBar = () => `<span class="bars" aria-hidden="true">${[1, 2, 3, 4].map(n => `<i class="${n <= bars() ? 'on' : ''}"></i>`).join('')}</span><span>${gpsText()}</span>`;
function paintGps() {
  const el = $('#gps');
  if (el) el.innerHTML = gpsBar();
  const help = $('#gpshelp');
  if (help) help.hidden = gps.state !== 'denied';
}

/* ---------- Səsli məlumat. iPhone-da Azərbaycan səsi olmaya bilər, onda türk səsi oxuyur ---------- */
function speak(text) {
  if (!('speechSynthesis' in window)) return;
  const voices = speechSynthesis.getVoices(), v = voices.find(x => x.lang.startsWith('az')) || voices.find(x => x.lang.startsWith('tr'));
  const u = new SpeechSynthesisUtterance(text);
  if (v) { u.voice = v; u.lang = v.lang; } else u.lang = 'tr-TR';
  speechSynthesis.speak(u);
}
function announce(l) {
  const every = st().settings.voice * 1000;
  if (!every) return;
  const n = Math.floor(l.track.dist / every);
  if (n <= l.said) return;
  l.said = n;
  const sec = activeSec(l), p = Math.round(sec / l.track.dist * 1000);
  speak(`${fmt(n * every / 1000, 1)} kilometr. Vaxt ${Math.floor(sec / 60)} dəqiqə. Temp ${Math.floor(p / 60)} dəqiqə ${p % 60} saniyə.`);
}

/* ---------- Marşrut ---------- */
export function routeHtml(pts, w, h, withMap = st().settings.map) {
  const l = G.layout(pts, w, h);
  if (!l) return '<div class="route empty"></div>';
  return `<div class="route" style="aspect-ratio:${w}/${h}">${withMap ? l.tiles.map(t => `<img alt="" src="https://tile.openstreetmap.org/${t.z}/${t.x}/${t.y}.png" style="left:${t.left / w * 100}%;top:${t.top / h * 100}%;width:${25600 / w}%">`).join('') : ''}
    <svg viewBox="0 0 ${w} ${h}" role="img" aria-label="Gedilən yol"><path class="halo" d="${l.d}"/><path class="way" d="${l.d}"/><circle class="s" cx="${l.start[0]}" cy="${l.start[1]}" r="5"/><circle class="e" cx="${l.end[0]}" cy="${l.end[1]}" r="8"/></svg>${withMap ? '<small class="osm">© OpenStreetMap</small>' : ''}</div>`;
}

/* ---------- Hazırlıq ---------- */
export function prepView() {
  return `<header class="wtop"><button class="round" data-act="prepback" aria-label="Geri">‹</button><div><b>Kardio</b><span>30 dəqiqə, danışa bildiyin temp</span></div></header>
    <div class="kinds" role="group" aria-label="Kardio növü">${Object.entries(G.KINDS).map(([k, v]) => `<button data-act="kind" data-id="${k}" aria-pressed="${prep.kind === k}">${kindIcon(k)}<span>${v.name}</span></button>`).join('')}</div>
    <h2>Harada?</h2>
    <div class="seg wide" role="group" aria-label="Yer"><button data-act="place" data-v="1" aria-pressed="${prep.gps}">Küçədə, GPS ilə</button><button data-act="place" data-v="" aria-pressed="${!prep.gps}">Zalda, GPS-siz</button></div>
    ${prep.gps ? `<div class="gpsrow" id="gps" role="status">${gpsBar()}</div><p class="note" id="gpshelp" ${gps.state === 'denied' ? '' : 'hidden'}>iPhone-da Ayarlar → Məxfilik → Məkan xidmətləri → Safari bölməsində icazə ver, sonra bu səhifəyə qayıt. İcazəsiz də “Zalda, GPS-siz” ilə vaxtı ölçə bilərsən.</p>` : '<p class="muted">Velosiped trenajoru və ya maili zolaq üçün. Yalnız vaxt və təxmini kalori yazılır.</p>'}
    <h2>Hədəf</h2><div class="chips" role="group" aria-label="Hədəf">${Object.entries(GOALS).filter(([k]) => prep.gps || !GOAL_M[k]).map(([k, v]) => `<button class="chip" data-act="goal" data-id="${k}" aria-pressed="${prep.goal === k}">${v}</button>`).join('')}</div>
    <button class="btn big go" data-act="golive">BAŞLA</button>
    ${prep.gps ? '<p class="muted">Ekran açıq və tətbiq öndə qalmalıdır: iPhone ekran bağlı olanda veb-tətbiqə GPS vermir. “Kilid” düyməsi təsadüfi toxunuşların qarşısını alır.</p>' : ''}
    ${bodyWeight() ? '' : '<p class="note">Kalori üçün Profildə çəkini yaz.</p>'}`;
}
export function openPrep() { if (st().live) return nav.go('live'); if (st().draft) return toast('Əvvəl açıq qalan güc məşqini bitir.'); if (prep.gps) openGps(); nav.go('prep'); }

/* ---------- Canlı ---------- */
export function liveView() {
  const l = st().live, on = !!l.since;
  return `<div class="live ${l.gps ? '' : 'indoor'}"><div id="route">${l.gps ? routeHtml(l.track.pts, 390, 300) : ''}</div>
    <div class="liverow"><span class="tag">${kindIcon(l.kind)}${G.KINDS[l.kind].name}${l.goal === 'free' ? '' : `, hədəf ${GOALS[l.goal]}`}</span><b id="ltime" role="timer"></b></div>
    <div class="goalbar"><i id="lgoal"></i></div>
    <div class="huge">${l.gps ? '<div class="main"><b id="ldist"></b><span>km</span></div>' : '<div class="main"><b id="lbig"></b><span>vaxt</span></div>'}
      ${l.gps ? '<div><b id="lpace"></b><span>temp, dəq/km</span></div>' : ''}<div><b id="lkcal"></b><span>kkal, təxmini</span></div></div>
    ${l.gps ? '<div class="climb"><span><b id="lup"></b> qalxış</span><span><b id="ldown"></b> eniş</span><span><b id="lgrade"></b> meyillilik</span></div>' : ''}
    ${l.gps ? `<div class="gpsrow" id="gps" role="status">${gpsBar()}</div>` : ''}
    <p class="laps" id="llaps"></p>
    <div class="ctrl"><button class="round big" data-act="lock" aria-label="Ekranı kilidlə">Kilid</button>
      <button class="pause ${on ? '' : 'off'}" id="pause" data-act="pause" aria-label="${on ? 'Pauza. Bitirmək üçün basıb saxla' : 'Davam et. Bitirmək üçün basıb saxla'}"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="${on ? 'M8 5v14M16 5v14' : 'M8 5l11 7-11 7z'}"/></svg></button>
      <button class="round big" data-act="lap" ${on ? '' : 'disabled'}>Lap</button></div>
    <p class="muted center">Bitirmək üçün ortadakı düyməni basıb saxla.</p>
    ${on ? '' : '<button class="btn big" data-act="stoplive">Bitir</button>'}</div>
    <div id="lockscreen" ${l.locked ? '' : 'hidden'}><button id="unlock">Açmaq üçün basıb saxla</button></div>`;
}
export function paintLive() {
  const l = st().live;
  if (!l || nav.tab !== 'live' || !$('#ltime')) return;
  const sec = activeSec(l), t = l.track, set = (id, v) => { const el = $(id); if (el) el.textContent = v; };
  const kcal = G.kcalOf(l.kind, bodyWeight(), t.dist, sec), grade = G.gradeOf(t);
  set('#ltime', clock(sec)); set('#lbig', clock(sec)); set('#ldist', km(t.dist)); set('#lpace', pace(sec, t.dist));
  set('#lkcal', kcal === null ? '–' : fmt(kcal, 0));
  set('#lup', t.alt === null ? '–' : `+${Math.round(t.up)} m`); set('#ldown', t.alt === null ? '–' : `−${Math.round(t.down)} m`); set('#lgrade', grade === null ? '–' : `${fmt(grade)}%`);
  set('#llaps', l.laps.length ? `Lap ${l.laps.length}: ${clock(l.laps.at(-1))}` : '');
  const part = GOAL_M[l.goal] ? t.dist / GOAL_M[l.goal] : GOAL_S[l.goal] ? sec / GOAL_S[l.goal] : 0;
  $('#lgoal').style.width = `${Math.min(1, part) * 100}%`;
  if (part >= 1 && !l.reached) { l.reached = true; beep(); toast('Hədəf tamamlandı. İstəsən, davam et.'); }
  if (l.gps && t.pts.length !== drawn && $('#route')) { drawn = t.pts.length; $('#route').innerHTML = routeHtml(t.pts, 390, 300); }
  if (l.since && Date.now() - lastSave > 5000) { lastSave = Date.now(); l.seen = Date.now(); save(); }
}
export function enterLive() {
  drawn = -1;
  if (st().live.gps && st().live.since) openGps();
  clearInterval(paint); paint = setInterval(paintLive, 500); paintLive();
}
// Tətbiq bağlanıbsa, son yazılan ana qədər olan vaxt sayılır və pauzadan davam edilir.
export function restoreLive() {
  const l = st().live;
  if (!l?.since) return;
  l.activeMs += Math.max(0, (l.seen || l.since) - l.since);
  l.since = null; G.breakTrack(l.track);
  save();
}
function toggle() {
  const l = st().live;
  if (l.since) { l.activeMs += Date.now() - l.since; l.since = null; G.breakTrack(l.track); }
  else { l.since = l.seen = Date.now(); if (l.gps) openGps(); }
  save(); nav.render();
}
function stopLive() {
  const l = st().live;
  if (l.since) toggle();
  const sec = Math.round(l.activeMs / 1000), dist = Math.round(l.track.dist);
  if (sec < 60 && !confirm('Bir dəqiqədən az olub. Yenə də saxlayaq? “Ləğv et” seçsən, pauzada qalır.')) return;
  const minutes = Math.round(sec / 60), kcal = G.kcalOf(l.kind, bodyWeight(), dist, sec), id = Date.now();
  st().sessions.push({ id, type: 'cardio', date: l.date, kind: l.kind, minutes, sec, ...(kcal ? { kcal: Math.round(kcal) } : {}), laps: l.laps,
    ...(dist ? { dist, up: Math.round(l.track.up), down: Math.round(l.track.down), splits: l.track.splits.map(Math.round), pts: G.thin(l.track.pts) } : {}) });
  st().live = null;
  save(); leave(); releaseAwake();
  if (minutes < 10) toast('Saxlandı. Günün planını bağlamaq üçün ən azı 10 dəqiqə lazımdır.');
  nav.summary = id;
  nav.go('summary');
}
export function leave() { clearInterval(paint); closeGps(); }

// Basıb saxlamaq: pauza düyməsi → bitir, kilid → aç.
let held = false;
document.addEventListener('pointerdown', e => {
  const p = e.target.closest?.('#pause, #unlock');
  if (!p) return;
  held = false; p.classList.add('holding');
  holdTimer = setTimeout(() => {
    held = p.id === 'pause'; p.classList.remove('holding');
    if (p.id === 'unlock') { st().live.locked = false; $('#lockscreen').hidden = true; } else stopLive();
  }, 900);
});
for (const ev of ['pointerup', 'pointercancel', 'pointerleave']) document.addEventListener(ev, () => { clearTimeout(holdTimer); document.querySelectorAll('.holding').forEach(x => x.classList.remove('holding')); });
document.addEventListener('contextmenu', e => { if (e.target.closest?.('#pause, #unlock')) e.preventDefault(); });

export const ACT = {
  prep: b => { if (b.dataset.kind) prep.kind = b.dataset.kind; openPrep(); },
  prepback: () => { closeGps(); nav.go('today'); },
  kind: b => { prep.kind = b.dataset.id; nav.render(); },
  place: b => { prep.gps = !!b.dataset.v; if (prep.gps) openGps(); else { closeGps(); if (GOAL_M[prep.goal]) prep.goal = '30m'; } nav.render(); },
  goal: b => { prep.goal = b.dataset.id; nav.render(); },
  golive: () => {
    unlockAudio();
    if ('speechSynthesis' in window && st().settings.voice) speechSynthesis.speak(new SpeechSynthesisUtterance(' '));
    const now = Date.now();
    st().live = { kind: prep.kind, goal: prep.goal, gps: prep.gps, date: today(), activeMs: 0, since: now, seen: now, laps: [], lapAt: 0, said: 0, reached: false, locked: false, track: G.newTrack() };
    save(); nav.go('live');
  },
  pause: () => { if (held) { held = false; return; } toggle(); },
  stoplive: stopLive,
  lap: () => { const l = st().live, s = activeSec(l); l.laps.push(Math.round(s - l.lapAt)); l.lapAt = s; save(); paintLive(); },
  lock: () => { st().live.locked = true; $('#lockscreen').hidden = false; },
};
