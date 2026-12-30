// GPS hesablamaları. Brauzer API-si yoxdur, ona görə Node-da test olunur.
export const KINDS = {
  run: { name: 'Qaçış', maxSpeed: 8, met: 8.3 },
  walk: { name: 'Yerimə', maxSpeed: 3.5, met: 4.3 },
  bike: { name: 'Velosiped', maxSpeed: 22, met: 6.8 },
};
const rad = x => x * Math.PI / 180;
export function haversine(a, b) {
  const h = Math.sin(rad(b[0] - a[0]) / 2) ** 2 + Math.cos(rad(a[0])) * Math.cos(rad(b[0])) * Math.sin(rad(b[1] - a[1]) / 2) ** 2;
  return 12742000 * Math.asin(Math.sqrt(h));
}

// pts: [en, uzunluq, məsafə, hündürlük|null] və ya null (pauza, xətt kəsilir)
export const newTrack = () => ({ dist: 0, up: 0, down: 0, pts: [], last: null, alt: null, altRef: null, splits: [], splitAt: 0 });

// GPS yeri yavaş-yavaş sürüşdürür. Ona görə məsafə son sayılan nöqtədən kifayət qədər uzaqlaşanda yazılır:
// siqnal zəiflədikcə addım böyüyür (8–25 m), duranda isə gözləyir. Gözləyən yol itmir, növbəti addıma düşür.
const WINDOW = 10, STILL = 0.5;
const stepOf = acc => Math.max(8, Math.min(25, acc * 1.5));

function commit(t, p, sec, d, alt) {
  if (d > 0) {
    const before = t.dist, dt = sec - t.last.sec;
    t.dist += d;
    while (t.dist >= (t.splits.length + 1) * 1000) {
      const at = t.last.sec + dt * ((t.splits.length + 1) * 1000 - before) / d;
      t.splits.push(at - t.splitAt);
      t.splitAt = at;
    }
  }
  if (alt !== null) {
    t.alt = t.alt === null ? alt : t.alt + (1 - 0.7 ** (d / 10)) * (alt - t.alt);
    t.altRef ??= t.alt;
    const diff = t.alt - t.altRef;                              // 3 m-dən kiçik dəyişmə səs-küy sayılır
    if (Math.abs(diff) >= 3) { if (diff > 0) t.up += diff; else t.down -= diff; t.altRef = t.alt; }
  }
  t.last = { p, sec }; t.near = null;
  t.pts.push([+p[0].toFixed(5), +p[1].toFixed(5), Math.round(t.dist), t.alt === null ? null : +t.alt.toFixed(1)]);
}

// fix.sec pauzasız keçən saniyə, fix.speed cihazın ölçdüyü sürətdir (m/s, olmaya bilər).
export function addFix(t, fix, kind) {
  if (!(fix.acc <= 30)) return 'weak';
  const p = [fix.lat, fix.lon], { sec } = fix, alt = fix.alt !== null && fix.altAcc !== null && fix.altAcc <= 20 ? fix.alt : null;
  t.win ??= [];
  t.win.push({ p, sec });
  while (t.win.length > 1 && sec - t.win[1].sec >= WINDOW) t.win.shift();
  if (!t.last) { commit(t, p, sec, 0, alt); return 'ok'; }
  const d = haversine(t.last.p, p), dt = sec - t.last.sec, need = stepOf(fix.acc);
  if (d >= 4 && (dt <= 0 || d / dt > KINDS[kind].maxSpeed)) return 'jump';
  const from = t.win[0], gap = sec - from.sec;
  const slow = fix.speed >= 0 && fix.speed !== null ? fix.speed < 0.3 : gap >= WINDOW * 0.8 && haversine(from.p, p) / gap < STILL;
  t.near = !slow && d >= need / 2 ? { p, sec, d, alt } : null;
  if (d < need || (slow && d < need * 2)) return 'still';
  commit(t, p, sec, d, alt);
  return 'ok';
}
// Pauza və bitiş: gözləyən son addım da yazılır, sonra xətt kəsilir.
export function breakTrack(t) {
  if (t.last && t.near) commit(t, t.near.p, t.near.sec, t.near.d, t.near.alt);
  t.last = t.near = null; t.win = [];
  if (t.pts.length && t.pts.at(-1)) t.pts.push(null);
}

export function gradeOf(t) {
  const now = t.pts.at(-1);
  if (!now || now[3] === null) return null;
  for (let i = t.pts.length - 2; i >= 0 && t.pts[i]; i--) {
    const p = t.pts[i], d = now[2] - p[2];
    if (d >= 80) return p[3] === null ? null : (now[3] - p[3]) / d * 100;
  }
  return null;
}

// Təxmini kalori. Məsafə varsa məsafəyə, yoxdursa vaxta görə.
export function kcalOf(kind, kg, dist, sec) {
  if (!(kg > 0)) return null;
  const hours = sec / 3600;
  if (dist > 0 && kind === 'run') return kg * dist / 1000;
  if (dist > 0 && kind === 'walk') return kg * dist / 1000 * 0.75;
  if (dist > 0 && hours > 0) {
    const v = dist / 1000 / hours;
    return (v < 16 ? 5 : v < 19 ? 6.8 : v < 22 ? 8 : 10) * kg * hours;
  }
  return KINDS[kind].met * kg * hours;
}

export function thin(pts, max = 300) {
  const step = Math.ceil(pts.length / max);
  return step < 2 ? pts : pts.filter((p, i) => !p || i % step === 0 || i === pts.length - 1);
}

// Merkator proyeksiyası: marşrut və xəritə kafelləri eyni ölçüdə düşür.
const world = ([lat, lon], z) => {
  const n = 256 * 2 ** z, s = Math.sin(rad(lat));
  return [(lon + 180) / 360 * n, (0.5 - Math.log((1 + s) / (1 - s)) / (4 * Math.PI)) * n];
};
export function layout(pts, w, h, pad = 24) {
  const real = pts.filter(Boolean);
  if (!real.length) return null;
  const base = real.map(p => world(p, 0));
  const xs = base.map(p => p[0]), ys = base.map(p => p[1]);
  const x0 = Math.min(...xs), x1 = Math.max(...xs), y0 = Math.min(...ys), y1 = Math.max(...ys);
  const fit = Math.min((w - 2 * pad) / Math.max(x1 - x0, 1e-9), (h - 2 * pad) / Math.max(y1 - y0, 1e-9));
  const z = Math.max(1, Math.min(17, Math.floor(Math.log2(fit)))), k = 2 ** z;
  const ox = (x0 + x1) / 2 * k - w / 2, oy = (y0 + y1) / 2 * k - h / 2;
  const xy = p => { const [x, y] = world(p, z); return [x - ox, y - oy]; };
  let d = '', pen = false;
  for (const p of pts) {
    if (!p) { pen = false; continue; }
    const [x, y] = xy(p);
    d += `${pen ? 'L' : 'M'}${x.toFixed(1)} ${y.toFixed(1)}`;
    pen = true;
  }
  const tiles = [];
  for (let tx = Math.floor(ox / 256); tx * 256 < ox + w; tx++) for (let ty = Math.floor(oy / 256); ty * 256 < oy + h; ty++)
    if (ty >= 0 && ty < k) tiles.push({ z, x: ((tx % k) + k) % k, y: ty, left: tx * 256 - ox, top: ty * 256 - oy });
  return { d, tiles, start: xy(real[0]), end: xy(real.at(-1)) };
}
