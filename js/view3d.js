// 3D manken: bir ortaq WebGL kətanı hər sxemi çəkir, nəticə adi 2D kətana köçürülür.
import { FIGURES, between, parts, groupFor } from './figures.js';

const VS = `attribute vec4 p; uniform vec3 A,B,U,M,C; uniform vec4 R; uniform vec2 S; uniform mat3 V; uniform float flat_, shadow; varying vec3 n, wn; varying float t;
void main(){ vec3 d=B-A; float L=length(d); vec3 ax=L>.001?d/L:vec3(0.,1.,0.); vec3 u=normalize(U-ax*dot(U,ax)), w=cross(ax,u); t=p.x;
 float r=R.x*(1.-t)*(1.-2.*t)+4.*R.y*t*(1.-t)+R.z*t*(2.*t-1.), dr=R.x*(4.*t-3.)+R.y*(4.-8.*t)+R.z*(4.*t-1.), s=sin(p.y), c=cos(p.y);
 float edge=p.w; vec3 rad=u*cos(p.z)*R.w+w*sin(p.z);
 vec3 pos=A+ax*(t*L+s*r*(1.-flat_))+rad*c*r; vec3 nr=normalize(u*cos(p.z)/R.w+w*sin(p.z));
 vec3 round=normalize(nr*c+ax*(s-(edge==0.&&L>8.?dr/L:0.)*c)); wn=mix(round, edge==0.?nr:ax*edge, flat_);
 if(shadow>.5) pos=vec3(pos.x+pos.y*.22, 0., pos.z-pos.y*.16);
 vec3 q=V*(pos-C); n=V*wn; float k=1.-q.z/330.; gl_Position=vec4(q.x*S.x+M.x*k,q.y*S.y+M.y*k,-q.z/260.*k,k); }`;
const FS = `precision highp float; varying vec3 n, wn; varying float t; uniform vec3 col, hot, hd; uniform vec3 hr; uniform float shadow, gloss;
void main(){ if(shadow>.5){ gl_FragColor=vec4(0.,0.,0.,.34); return; } vec3 N=normalize(n); float k=0.;
 if(hr.z>1.5) k=1.; else if(hr.z>.5) k=smoothstep(.05,.45,dot(normalize(wn),hd))*smoothstep(hr.x-.06,hr.x+.06,t)*(1.-smoothstep(hr.y-.06,hr.y+.06,t));
 vec3 base=mix(col,hot,k); float a=max(0.,dot(N,normalize(vec3(-.45,.75,.65)))), b=max(0.,dot(N,normalize(vec3(.8,.1,.35)))), sky=.5+.5*N.y, rim=pow(1.-max(0.,N.z),3.);
 float sp=pow(max(0.,dot(N,normalize(vec3(-.3,.5,1.)))),28.);
 gl_FragColor=vec4(base*(.26+.2*sky+.62*a+.16*b)+rim*.13+sp*gloss,1.); }`;

/* ---------- Hazırlıq ---------- */
let gl = null, cv = null, U = {}, count = 0, broken = false;
function init() {
  if (gl && !gl.isContextLost()) return true;
  if (broken) return false;
  cv = document.createElement('canvas'); cv.width = 800; cv.height = 800;
  gl = cv.getContext('webgl', { antialias: true, alpha: true, stencil: true });
  if (!gl) { broken = true; return false; }
  const make = (type, src) => { const s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s); if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s)); return s; };
  const g = gl.createProgram(); gl.attachShader(g, make(gl.VERTEX_SHADER, VS)); gl.attachShader(g, make(gl.FRAGMENT_SHADER, FS)); gl.linkProgram(g); if (!gl.getProgramParameter(g, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(g)); gl.useProgram(g);
  U = Object.fromEntries(['A', 'B', 'U', 'M', 'C', 'R', 'S', 'V', 'flat_', 'shadow', 'col', 'hot', 'hd', 'hr', 'gloss'].map(k => [k, gl.getUniformLocation(g, k)]));
  // Vahid "kapsul": gövdə halqaları və iki yumru uc. Dördüncü rəqəm düz ucun hansı tərəfdə olduğunu deyir.
  const N = 20, rings = [], P = Math.PI / 2;
  for (let i = 0; i <= 5; i++) rings.push([0, -P + P * i / 5, -1]);
  for (let i = 0; i <= 8; i++) rings.push([i / 8, 0, 0]);
  for (let i = 0; i <= 5; i++) rings.push([1, P * i / 5, 1]);
  const v = [], ix = [];
  rings.forEach(([t, c, e]) => { for (let j = 0; j <= N; j++) v.push(t, c, j / N * 2 * Math.PI, e); });
  for (let i = 0; i < rings.length - 1; i++) for (let j = 0; j < N; j++) { const a = i * (N + 1) + j, b = a + N + 1; ix.push(a, b, a + 1, a + 1, b, b + 1); }
  count = ix.length;
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(v), gl.STATIC_DRAW);
  gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, new Uint16Array(ix), gl.STATIC_DRAW);
  const loc = gl.getAttribLocation(g, 'p'); gl.enableVertexAttribArray(loc); gl.vertexAttribPointer(loc, 4, gl.FLOAT, false, 0, 0);
  gl.enable(gl.DEPTH_TEST); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); gl.enable(gl.SCISSOR_TEST);
  return true;
}

/* ---------- Rənglər mövzudan götürülür ---------- */
let pal = null, palKey = '';
function palette() {
  const key = document.documentElement.dataset.theme || document.body.dataset.theme || '';
  if (pal && key === palKey) return pal;
  const css = getComputedStyle(document.documentElement), cb = getComputedStyle(document.body);
  const rgb = (name, f = 1) => { const x = document.createElement('canvas').getContext('2d'); x.fillStyle = (css.getPropertyValue(name) || cb.getPropertyValue(name)).trim() || '#888'; x.fillRect(0, 0, 1, 1); return [...x.getImageData(0, 0, 1, 1).data].slice(0, 3).map(v => v / 255 * f); };
  palKey = key; cache.clear();
  return pal = { body: [.8, .84, .91], metal: [.62, .67, .76], plate: [.3, .35, .45], pad: rgb('--accent', .62), cable: [.6, .66, .76], hot: rgb('--muscle') };
}

/* ---------- Kadr: bütün hərəkət boyu sabit miqyas ---------- */
const boxes = new Map();
function frame(id) {
  if (boxes.has(id)) return boxes.get(id);
  const f = FIGURES[id]; let x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9, zz = 0;
  for (const t of f.e ? [0, .5, 1] : [0]) for (const p of parts(between(f, t), f, '')) if (p.c !== 'cable') for (const q of [p.a, p.b]) {
    const r = p.r[1] * (p.flat ? .8 : 1); x0 = Math.min(x0, q[0] - r); x1 = Math.max(x1, q[0] + r); y0 = Math.min(y0, q[1] - r); y1 = Math.max(y1, q[1] + r); zz = Math.max(zz, Math.abs(q[2]) + r);
  }
  y1 = Math.max(y1, 93); y0 = Math.max(y0, -12);
  const b = { c: [(x0 + x1) / 2, 93 - (y0 + y1) / 2, 0], w: (x1 - x0) / 2, h: (y1 - y0) / 2, z: Math.min(zz, 34) };
  boxes.set(id, b); return b;
}
const DEG = Math.PI / 180, BACK = ['back', 'hams', 'glutes', 'calves', 'lower', 'triceps'];
// Başlanğıc bucaq: işləyən əzələ görünsün.
export function yaw0(id) { const f = FIGURES[id]; return f.yaw ?? (f.dir === -1 || f.s.p[0] - f.s.n[0] > 18 ? -32 : BACK.includes(groupFor(id)) ? -42 : 38); }

function render(id, t, yaw, W, H) {
  if (!init()) return false;
  const f = FIGURES[id], P = palette(), b = frame(id), c = Math.cos(yaw * DEG), s = Math.sin(yaw * DEG), tilt = 13 * DEG, ct = Math.cos(tilt), st = Math.sin(tilt);
  if (cv.width < W || cv.height < H) { cv.width = Math.max(cv.width, W); cv.height = Math.max(cv.height, H); }
  gl.viewport(0, 0, W, H); gl.scissor(0, 0, W, H); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT | gl.STENCIL_BUFFER_BIT);
  // y → fırlat → yuxarıdan bax (sütun ardıcıllığı)
  gl.uniformMatrix3fv(U.V, false, [c, -s * st, s * ct, 0, ct, st, -s, -c * st, c * ct]);
  const halfW = Math.max(Math.abs(c) * b.w + Math.abs(s) * b.z, b.w * .72, 26) + 3, halfH = b.h * ct + (Math.abs(s) * b.w + Math.abs(c) * b.z) * st + 3, k = Math.min(W / halfW, H / halfH) / 1.06;
  gl.uniform2f(U.S, k / W, k / H); gl.uniform3f(U.M, 0, 0, 0); gl.uniform3fv(U.C, b.c);
  const list = parts(between(f, t), f, groupFor(id)), up = p => [p[0], 93 - p[1], p[2] || 0], dir = v => [v[0], -v[1], v[2] || 0];
  const draw = (x, sh) => {
    const a = up(x.a), e = up(x.b), ax = [e[0] - a[0], e[1] - a[1], e[2] - a[2]], l = Math.hypot(...ax) || 1; let u = dir(x.u);
    if (Math.abs(ax[0] * u[0] + ax[1] * u[1] + ax[2] * u[2]) / l > .95) u = [1, 0.01, 0];
    gl.uniform3fv(U.A, a); gl.uniform3fv(U.B, e); gl.uniform3fv(U.U, u); gl.uniform4f(U.R, x.r[0], x.r[1], x.r[2], x.sx); gl.uniform1f(U.flat_, x.flat);
    if (!sh) { gl.uniform3fv(U.col, P[x.c]); gl.uniform1f(U.gloss, x.c === 'body' ? .1 : .22); const h = x.hi; gl.uniform3f(U.hr, h ? h.t0 : 0, h ? h.t1 : 0, h ? h.all ? 2 : 1 : 0); gl.uniform3fv(U.hd, h ? dir(h.d) : [0, 0, 1]); }
    gl.drawElements(gl.TRIANGLES, count, gl.UNSIGNED_SHORT, 0);
  };
  gl.uniform3fv(U.hot, P.hot);
  gl.enable(gl.STENCIL_TEST); gl.stencilFunc(gl.EQUAL, 0, 255); gl.stencilOp(gl.KEEP, gl.KEEP, gl.INCR); gl.depthMask(false); gl.uniform1f(U.shadow, 1);
  for (const x of list) if (x.c !== 'cable') draw(x, true);
  gl.disable(gl.STENCIL_TEST); gl.depthMask(true); gl.uniform1f(U.shadow, 0);
  for (const x of list) draw(x, false);
  return true;
}

const cache = new Map();
function paint(el, t) {
  const id = el.dataset.fig, small = el.classList.contains('thumb'), dpr = Math.min(2, devicePixelRatio || 1);
  const W = small ? 128 : Math.round((el.clientWidth || 300) * dpr), H = small ? 136 : Math.round((el.clientHeight || 300) * dpr);
  if (el.width !== W || el.height !== H) { el.width = W; el.height = H; }
  const x = el.getContext('2d'); palette();
  if (small && cache.has(id)) { x.clearRect(0, 0, W, H); x.drawImage(cache.get(id), 0, 0); return; }
  let ok = false; try { ok = render(id, t, el._yaw ?? yaw0(id), W, H); } catch (e) { console.error(e); broken = true; }
  if (!ok) { x.fillStyle = '#9fadc4'; x.font = `${small ? 40 : 26}px system-ui`; x.textAlign = 'center'; x.fillText(small ? '–' : '3D bu cihazda açılmır', W / 2, H / 2); return; }
  x.clearRect(0, 0, W, H); x.drawImage(cv, 0, cv.height - H, W, H, 0, 0, W, H);
  if (small) { const k = document.createElement('canvas'); k.width = W; k.height = H; k.getContext('2d').drawImage(el, 0, 0); cache.set(id, k); }
}
const still = matchMedia('(prefers-reduced-motion: reduce)');
const poseT = el => ({ s: 0, e: 1 })[el.dataset.pose] ?? phase(el._ms || 0);

/* ---------- Ekrana düşən kətanlar çəkilir ---------- */
const see = new IntersectionObserver(list => { for (const x of list) if (x.isIntersecting) { see.unobserve(x.target); paint(x.target, poseT(x.target)); } }, { rootMargin: '250px' });
const watch = root => { const l = root.matches?.('canvas[data-fig]') ? [root] : root.querySelectorAll?.('canvas[data-fig]') || []; for (const el of l) { if (el.classList.contains('thumb') && cache.has(el.dataset.fig) && palette()) paint(el, 1); else see.observe(el); } };
new MutationObserver(ms => { for (const m of ms) for (const n of m.addedNodes) if (n.nodeType === 1) watch(n); }).observe(document.documentElement, { childList: true, subtree: true });

const canvas = (id, pose, cls, label) => `<canvas class="fig ${cls}" data-fig="${id}" data-pose="${pose}" ${label ? `role="img" aria-label="${label}"` : 'aria-hidden="true"'}></canvas>`;
export const thumb = id => canvas(id, FIGURES[id].e ? 'e' : 's', 'thumb');
export function visual(v) {
  const moves = !!FIGURES[v.id].e;
  return `<div class="viz"><div class="stage">${canvas(v.id, moves ? 'anim' : 's', 'anim', `${v.name}: 3D görünüş`)}${moves ? '<button class="play" data-act="playfig" aria-pressed="true">Dayandır</button>' : ''}<small>Barmağınla fırlat</small></div>
    <div class="turn" role="group" aria-label="Baxış tərəfi">${[['0', 'Yandan'], ['82', 'Öndən'], ['-90', 'Arxadan']].map(([y, n]) => `<button class="chip" data-act="turnfig" data-yaw="${y}">${n}</button>`).join('')}</div>
    ${moves ? `<div class="frames"><figure>${canvas(v.id, 's', 'frame', `${v.name}: başlanğıc`)}<figcaption>1. Başlanğıc</figcaption></figure><figure>${canvas(v.id, 'e', 'frame', `${v.name}: son vəziyyət`)}<figcaption>2. Son vəziyyət</figcaption></figure></div>` : ''}</div>`;
}

/* ---------- Canlandırma: yalnız açıq və ekranda olan sxem ---------- */
const ease = x => x < .5 ? 2 * x * x : 1 - (2 - 2 * x) ** 2 / 2;
export function phase(ms) { const c = ms % 4400; return c < 400 ? 0 : c < 2000 ? ease((c - 400) / 1600) : c < 2400 ? 1 : c < 4400 ? ease(1 - (c - 2400) / 2000) : 0; }
let running = false, last = 0;
function loop(now) {
  const list = [...document.querySelectorAll('.play[aria-pressed=true]')].filter(b => b.offsetParent);
  if (!list.length) { running = false; return; }
  if (now - last > 30) {
    const dt = Math.min(100, now - last); last = now;
    for (const b of list) { const el = b.parentNode.firstElementChild, r = el.getBoundingClientRect(); if (r.bottom < 0 || r.top > innerHeight) continue; el._ms = (el._ms || 0) + dt; paint(el, phase(el._ms)); }
  }
  requestAnimationFrame(loop);
}
const run = () => { if (!running) { running = true; requestAnimationFrame(loop); } };
const set = (b, on) => { b.setAttribute('aria-pressed', on); b.textContent = on ? 'Dayandır' : 'Oynat'; if (on) run(); };
export function wake(root) { if (still.matches) root.querySelectorAll('.play').forEach(b => set(b, false)); run(); }
export const toggle = b => set(b, b.getAttribute('aria-pressed') !== 'true');

/* ---------- Fırlatma ---------- */
function spin(viz, yaw) { viz.querySelectorAll('canvas').forEach(el => { el._yaw = yaw; paint(el, poseT(el)); }); }
export function turn(b) {
  const viz = b.closest('.viz'), el = viz.querySelector('.anim'), from = el._yaw ?? yaw0(el.dataset.fig), to = +b.dataset.yaw, d = ((to - from + 540) % 360) - 180, t0 = performance.now(), key = viz._turn = {};
  if (still.matches) return spin(viz, to);
  const step = now => { if (viz._turn !== key || !viz.isConnected) return; const k = Math.min(1, Math.max(0, (now - t0) / 380)); spin(viz, from + d * ease(k)); if (k < 1) requestAnimationFrame(step); };
  requestAnimationFrame(step);
}
let drag = null;
document.addEventListener('pointerdown', e => { const el = e.target.closest?.('canvas.anim'); if (!el) return; drag = { el, x: e.clientX, yaw: el._yaw ?? yaw0(el.dataset.fig), id: e.pointerId }; el.setPointerCapture?.(e.pointerId); el.closest('.viz')._turn = null; });
document.addEventListener('pointermove', e => { if (drag && e.pointerId === drag.id) spin(drag.el.closest('.viz'), drag.yaw + (e.clientX - drag.x) * .7); });
for (const n of ['pointerup', 'pointercancel']) document.addEventListener(n, () => { drag = null; });
