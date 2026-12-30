// Hər hərəkətin 3D pozası: başlanğıc və son vəziyyət, alət, işləyən əzələ. Çəkmə view3d.js-dədir.
// Oynaqlar yandan baxışda yazılıb (x irəli, y aşağı): h baş, n çiyin, p çanaq, k diz, f ayaq, e dirsək, a əl, t ayaq ucu, x tutulan ucluq.
// 2: uzaq tərəf, yoxdursa yaxın tərəfin güzgüsüdür. Üçüncü rəqəm yana məsafədir, yazılmayıbsa oynaq uzunluğundan hesablanır.
import { EXERCISES } from './exercises.js';

/* ---------- Alətlər: hər hissə "x,y,z,x,y,z,radius,rəng,en,düz;" mətnidir, + ilə birləşir ---------- */
const N = v => +v.toFixed(2);
const tube = (a, b, r = .9, c = 'metal', sx = 1, flat = 0) => [...a, ...b].map(N).join() + `,${r},${c},${sx},${flat};`;
const slab = (x, y, X, Y, half = 8) => tube([x, y, 0], [X, Y, 0], 2, 'pad', half / 2);
const segs = d => {
  const out = []; let x = 0, y = 0;
  for (const [, c, args] of d.matchAll(/([MLhvHVlQ])([^MLhvHVlQ]*)/g)) {
    const n = (args.match(/-?\d*\.?\d+/g) || []).map(Number), go = (X, Y) => { out.push([x, y, X, Y]); x = X; y = Y; };
    if (c === 'M') [x, y] = n; else if (c === 'h') go(x + n[0], y); else if (c === 'v') go(x, y + n[0]); else if (c === 'H') go(n[0], y); else if (c === 'V') go(x, n[0]);
    else if (c === 'Q') go(n[2], n[3]); else for (let i = 0; i < n.length; i += 2) c === 'l' ? go(x + n[i], y + n[i + 1]) : go(n[i], n[i + 1]);
  }
  return out.filter(([a, b, c, e]) => Math.hypot(a - c, b - e) > .1);
};
// Şaquli xətt iki dayaqdır, qalanı yastıqdır (skamya, söykənəcək, platforma).
const P = d => segs(d).map(([x, y, X, Y]) => Math.abs(x - X) < 1 ? tube([x, y, 6.5], [X, Y, 6.5]) + tube([x, y, -6.5], [X, Y, -6.5]) : slab(x, y, X, Y)).join('');
const R = (d, z = 0, r = 1) => segs(d).map(([x, y, X, Y]) => tube([x, y, z], [X, Y, z], r)).join('');
const D = d => segs(d).map(([x, y, X, Y]) => tube([x, y, 0], [X, Y, 0], .45, 'cable')).join('');
const O = (x, y, r = 3) => r > 8.5 ? tube([x, y, 0], [x, y + .1, 0], r, 'pad') : tube([x, y, -1.5], [x, y, 1.5], r, 'plate', 1, 1);
const zbar = (x, y, half, r = 1) => tube([x, y, -half], [x, y, half], r, 'metal', 1, 1);
const plAt = ([x, y]) => zbar(x, y, 25, .8) + [-1, 1].map(s => tube([x, y, 18 * s], [x, y, 21 * s], 8, 'plate', 1, 1) + tube([x, y, 21 * s], [x, y, 23 * s], 5.5, 'pad', 1, 1)).join('');
const bell = ([x, y, z], ax) => { const v = { x: [1, 0, 0], y: [0, 1, 0], z: [0, 0, 1] }[ax], at = k => [x + v[0] * k, y + v[1] * k, z + v[2] * k]; return tube(at(-5), at(5), .8) + tube(at(-7), at(-3.5), 3.2, 'plate', 1, 1) + tube(at(3.5), at(7), 3.2, 'plate', 1, 1); };
const hands = q => q.a2 && !q.pair ? [q.J.A[0]] : q.J.A;
const db = q => hands(q).map(a => bell(a, q.ax || 'z')).join(''), dbs = q => q.J.A.map(a => bell(a, 'x')).join('');
const dbV = q => bell([(q.J.A[0][0] + q.J.A[1][0]) / 2, q.a[1] + 3, 0], 'y');
const pl = q => plAt(q.a);
const kb = q => { const [x, y] = q.a; return tube([x, y, -3], [x, y, 3], .9) + tube([x, y, 3], [x, y + 5, 2.5], .9) + tube([x, y, -3], [x, y + 5, -2.5], .9) + tube([x, y + 9, 0], [x, y + 9.2, 0], 5, 'plate'); };
const PART = { a: 'A', e: 'E', f: 'F', k: 'K' };
const cab = (X, Y, j = 'a') => q => (q.one || (q[j + '2'] && j === 'f') ? [q.J[PART[j]][0]] : j === 'x' ? [q.x] : q.J[PART[j]]).map(p => tube([p[0], p[1], p[2] || 0], [X, Y, 0], .45, 'cable')).join('') + O(X, Y);
const cabBar = (X, Y, half) => q => zbar(q.a[0], q.a[1], half) + tube([q.a[0], q.a[1], 0], [X, Y, 0], .45, 'cable') + O(X, Y);
const cab2 = (X, Y, cross) => q => q.J.A.map((a, i) => { const z = (i ? -46 : 46) * (cross ? -1 : 1); return tube(a, [X, Y, z], .45, 'cable') + tube([X, Y, z - 1.5], [X, Y, z + 1.5], 3, 'plate', 1, 1); }).join('');
const lev = (X, Y, j = 'a') => q => zbar(X, Y, 12, 1.6) + q.J[PART[j]].map((p, i) => tube([X, Y, i ? -11 : 11], p, 1) + tube([p[0], p[1], p[2] - 3], [p[0], p[1], p[2] + 3], 1.3, 'pad')).join('');
const arms2 = (X, Y, Z) => q => q.J.A.map((a, i) => tube([X, Y, i ? -Z : Z], a, 1) + tube([a[0], a[1] - 4, a[2]], [a[0], a[1] + 4, a[2]], 1.3, 'pad')).join('');
const pads = (...js) => q => js.filter(j => j.length === 1).map(j => { const [x, y] = q[j]; return j === 'e' ? q.J.E.map(p => tube([p[0] - 3, p[1], p[2] + 3 * Math.sign(p[2])], [p[0] + 8, p[1], p[2] + 3 * Math.sign(p[2])], 2.4, 'pad')).join('') : tube([x, y, -10], [x, y, 10], 3, 'pad'); }).join('');
const back = q => plAt([q.n[0] - 5, q.n[1] - 1]), rail = x => R(`M${x} -4V91`, 24, .9) + R(`M${x} -4V91`, -24, .9);
const all = (...f) => q => f.map(x => typeof x === 'string' ? x : x(q)).join('');
const FLAT = P('M16 68h52M26 68v23M58 68v23'), SEAT = P('M34 78h24M46 78v13'), CHAIR = P('M30 78h28M30 76l-3-38M44 78v13'), INCL = P('M20 42l30 36h16M56 78v13'), HANG = zbar(50, 8, 26, 1.1) + R('M50 8V-8', 26) + R('M50 8V-8', -26), BLOCK = P('M57 87h18M59 88v3M73 88v3');
const DIPS = [10, -10].map(z => tube([42, 53, z], [70, 53, z], 1.1) + tube([66, 53, z], [66, 91, z], 1.1)).join('');

/* ---------- Duruşlar ---------- */
const stand = { h: [50, 17], n: [50, 28], p: [50, 54], k: [51, 73], f: [50, 90], e: [51, 42], a: [52, 56] };
const sit = { h: [46, 33], n: [46, 44], p: [46, 71], k: [66, 71], f: [66, 90], e: [46, 58], a: [57, 64] };
const squat = { h: [53, 37], n: [51, 48], p: [35, 70], k: [61, 68], f: [50, 90] };
const lie = { h: [23, 59], n: [32, 61], p: [60, 61], k: [76, 66], f: [77, 90] };
const hinge = { h: [73, 37], n: [64, 43], p: [38, 52], k: [48, 72], f: [48, 90] };
const bent = { h: [71, 34], n: [62, 41], p: [38, 56], k: [50, 73], f: [47, 90] };
const inc = { h: [25, 37], n: [32, 46], p: [54, 70], k: [73, 68], f: [74, 90] };
const floor = { h: [16, 83], n: [26, 86], p: [52, 88], k: [66, 70], f: [74, 90], e: [38, 90], a: [50, 90] };
const split = { k: [57, 72], f: [61, 90], k2: [44, 73], f2: [36, 90] };
const up1 = { h: [17, 49], n: [27, 54], p: [58, 67], k: [74, 76], f: [90, 88], e: [28, 72], a: [28, 90] };
const down1 = { h: [16, 73], n: [27, 76], p: [58, 80], k: [74, 84], f: [90, 88], e: [39, 73], a: [28, 90] };
const hang = { h: [58, 27], n: [50, 34], p: [50, 60], k: [50, 77], f: [44, 92], e: [50, 21], a: [50, 8] };
const F = (s, e, g, o = {}) => ({ s, e, g: g || (() => ''), ...o });
// Yana hərəkətlər: oynaqların yan məsafəsi də yazılır.
const Z = (base, s, e, g, o) => F({ ...base, ...s }, { ...base, ...e }, g, { d3: true, yaw: 62, ...o });

const squatBar = [{ ...stand, e: [42, 40], a: [47, 30] }, { ...squat, e: [41, 59], a: [47, 49] }];
const benchArm = [{ ...lie, e: [35, 45], a: [35, 30] }, { ...lie, e: [44, 70], a: [40, 53] }];
const inclArm = [{ ...inc, e: [42, 34], a: [46, 20] }, { ...inc, e: [46, 58], a: [47, 42] }];
const rowArm = [{ h: [38, 34], n: [38, 45], p: [36, 72], k: [57, 64], f: [76, 78], e: [52, 52], a: [66, 56] }, { h: [36, 34], n: [36, 45], p: [36, 72], k: [57, 64], f: [76, 78], e: [27, 58], a: [42, 60] }];
const pullArm = [{ ...sit, e: [53, 30], a: [55, 14] }, { ...sit, e: [38, 59], a: [54, 46] }];
const pressArm = [{ ...sit, e: [54, 58], a: [57, 40] }, { ...sit, e: [54, 28], a: [53, 13] }];
const curlArm = [{ ...stand, e: [50, 44], a: [54, 58] }, { ...stand, e: [50, 44], a: [62, 34] }];
const pushArm = [{ ...stand, e: [50, 44], a: [63, 36] }, { ...stand, e: [50, 44], a: [58, 60] }];
const pullUp = [hang, { h: [57, 12], n: [48, 21], p: [46, 47], k: [48, 64], f: [39, 77], e: [37, 26], a: [50, 8] }];
const legp = [{ h: [18, 46], n: [25, 55], p: [40, 76], k: [48, 50], f: [66, 54], e: [31, 70], a: [42, 74] }, { h: [18, 46], n: [25, 55], p: [40, 76], k: [62, 58], f: [84, 40], e: [31, 70], a: [42, 74] }];
const legpG = q => P(`M12 56l24 30M${q.f[0] - 6} ${q.f[1] - 12}l14 24`);
const hack = [{ h: [33, 14], n: [36, 25], p: [46, 51], k: [59, 68], f: [70, 86], t: [79, 82], e: [48, 34], a: [43, 23] }, { h: [39, 31], n: [42, 42], p: [52, 68], k: [73, 65], f: [70, 86], t: [79, 82], e: [54, 51], a: [49, 40] }];
const hackG = P('M26 12L56 90M64 91l24-10');
const bbDead = { h: [69, 42], n: [61, 49], p: [36, 61], k: [56, 71], f: [50, 90], e: [61, 65], a: [60, 82] };
const legextS = { h: [36, 28], n: [36, 40], p: [40, 68], k: [62, 68], e: [31, 55], a: [40, 66] };
const legextG = all(P('M30 74h26M30 74l-4-36M42 74v17'), pads('f'));
const calf = [{ h: [50, 19], n: [50, 30], p: [50, 56], k: [50, 74], f: [50, 91], t: [61, 84], e: [47, 43], a: [50, 56] }, { h: [50, 8], n: [50, 19], p: [50, 45], k: [50, 62], f: [51, 77], t: [61, 84], e: [47, 32], a: [50, 45] }];
const lungeDown = { h: [50, 28], n: [50, 39], p: [49, 65], k: [67, 67], f: [66, 90], k2: [44, 86], f2: [26, 88], e: [51, 52], a: [50, 65] };
const bridge = [floor, { ...floor, n: [26, 86], p: [50, 73], k: [68, 66], f: [74, 90] }];
const ab = P('M22 77h56M50 77v14');
const hipS = { h: [19, 49], n: [29, 56], p: [49, 80], k: [68, 62], f: [70, 90], e: [36, 70], a: [48, 72] }, hipE = { h: [18, 53], n: [29, 57], p: [54, 58], k: [72, 63], f: [72, 90], e: [40, 64], a: [53, 51] };
const BENCHL = P('M10 63h20M15 63v28M26 63v28');
const quad = { h: [75, 55], n: [65, 60], p: [39, 63], k: [41, 88], f: [23, 88], k2: [41, 88], f2: [23, 88], e: [64, 73], a: [64, 90], e2: [64, 73], a2: [64, 90] };
const wrist = { h: [55, 37], n: [49, 47], p: [42, 71], k: [64, 71], f: [64, 90], e: [51, 63], a: [66, 66] };
const wristArm = [{ ...wrist, x: [73, 72] }, { ...wrist, x: [73, 59] }];
const dip = [{ h: [53, 13], n: [48, 23], p: [46, 49], k: [49, 67], f: [36, 78], e: [52, 37], a: [54, 51] }, { h: [54, 30], n: [48, 40], p: [42, 65], k: [48, 82], f: [35, 90], e: [37, 48], a: [54, 51] }];

export const FIGURES = {
  // Squat
  goblet: F({ ...stand, e: [57, 42], a: [60, 33] }, { ...squat, e: [58, 60], a: [62, 51] }, q => P(`M${q.a[0] - 3} ${q.a[1] - 3}h10M${q.a[0] - 3} ${q.a[1] + 9}h10`) + T(`M${q.a[0] + 2} ${q.a[1] - 3}v12`)),
  'barbell-squat': F(...squatBar, back),
  'front-squat': F({ ...stand, e: [63, 34], a: [56, 28] }, { ...squat, n: [48, 47], h: [50, 36], e: [62, 52], a: [54, 47] }, q => plAt([q.n[0] + 6, q.n[1] + 1])),
  'smith-squat': F({ ...stand, k: [54, 73], f: [58, 90], e: [42, 40], a: [47, 30] }, { h: [51, 39], n: [50, 50], p: [41, 73], k: [65, 69], f: [58, 90], e: [41, 61], a: [47, 51] }, all(rail(46), back)),
  'db-squat': F(stand, { ...squat, e: [52, 62], a: [51, 75] }, db),
  'box-squat': F(squatBar[0], { ...squatBar[1], p: [33, 71] }, all(P('M20 76h20v15M20 76v15'), back)),
  'kb-goblet': F({ ...stand, e: [57, 43], a: [60, 34] }, { ...squat, e: [58, 61], a: [62, 52] }, kb),
  'bw-squat': F(stand, { ...squat, e: [64, 50], a: [78, 49] }),
  // Düz sıxma
  'bench-barbell': F(...benchArm, all(FLAT, pl)), 'bench-dumbbell': F(...benchArm, all(FLAT, db)), 'smith-bench': F({ ...benchArm[0], a: [39, 30] }, benchArm[1], all(FLAT, rail(39), pl)),
  'chest-press': F({ ...sit, e: [37, 56], a: [54, 50] }, { ...sit, e: [60, 48], a: [74, 49] }, all(CHAIR, lev(76, 10))),
  'floor-press': F({ ...floor, e: [31, 71], a: [32, 56] }, { ...floor, e: [38, 90], a: [37, 74] }, db),
  'cable-press': F({ ...stand, ...split, e: [38, 38], a: [54, 37] }, { ...stand, ...split, e: [64, 33], a: [78, 34] }, cab(6, 32)),
  'decline-press': F({ h: [18, 69], n: [27, 64], p: [54, 53], k: [73, 52], f: [80, 71], e: [29, 48], a: [30, 33] }, { h: [18, 69], n: [27, 64], p: [54, 53], k: [73, 52], f: [80, 71], e: [40, 72], a: [38, 56] }, all(P('M14 76L64 56M24 72v19M58 59v32'), O(78, 74), pl)),
  pushup: F(up1, down1, null, { dir: -1 }), 'diamond-pushup': F(up1, { ...down1, e: [41, 80] }, null, { dir: -1 }),
  'knee-pushup': F({ h: [20, 46], n: [29, 53], p: [54, 70], k: [72, 88], f: [88, 80], e: [30, 72], a: [30, 90] }, { h: [18, 72], n: [28, 76], p: [52, 81], k: [72, 88], f: [88, 80], e: [43, 74], a: [30, 90] }, null, { dir: -1 }),
  'chest-dip': F(...dip, () => P('M44 53h26M64 53v38')),
  // Üfüqi dartma
  row: F(...rowArm, all(SEAT, cab(94, 58))),
  'one-cable-row': F({ ...rowArm[0], e2: [46, 60], a2: [54, 68] }, { ...rowArm[1], e2: [46, 60], a2: [54, 68] }, all(SEAT, cab(94, 58))),
  'db-row': F({ h: [73, 36], n: [64, 42], p: [36, 50], k: [42, 70], f: [40, 90], k2: [54, 66], f2: [38, 67], e2: [69, 55], a2: [72, 67], e: [61, 57], a: [60, 71] }, { h: [73, 36], n: [64, 42], p: [36, 50], k: [42, 70], f: [40, 90], k2: [54, 66], f2: [38, 67], e2: [69, 55], a2: [72, 67], e: [48, 37], a: [51, 52] }, all(P('M46 70h42M80 70v21'), db)),
  'barbell-row': F({ ...bent, e: [62, 56], a: [62, 70] }, { ...bent, e: [46, 43], a: [52, 57] }, pl),
  'chest-supported-row': F({ h: [66, 26], n: [58, 34], p: [38, 60], k: [31, 76], f: [22, 90], e: [60, 49], a: [61, 63] }, { h: [66, 26], n: [58, 34], p: [38, 60], k: [31, 76], f: [22, 90], e: [43, 36], a: [48, 50] }, all(P('M70 38L46 72M58 55v36M50 91h18'), db)),
  'machine-row': F({ ...sit, e: [60, 50], a: [74, 50] }, { ...sit, e: [33, 54], a: [48, 54] }, all(SEAT, P('M55 40v22'), lev(80, 12))),
  'tbar-row': F({ ...bent, e: [62, 56], a: [62, 70] }, { ...bent, e: [46, 43], a: [52, 57] }, q => P(`M12 90L${q.a[0] + 6} ${q.a[1] - 2}`) + plAt([q.a[0] + 8, q.a[1]])),
  'inverted-row': F({ h: [24, 67], n: [34, 71], p: [60, 79], k: [75, 84], f: [90, 88], e: [34, 56], a: [34, 41] }, { h: [22, 46], n: [32, 51], p: [59, 68], k: [74, 78], f: [90, 88], e: [47, 53], a: [34, 41] }, () => O(34, 41, 3) + P('M34 44v0M20 41v50')),
  // Çanaqdan əyilmə
  rdl: F(stand, { ...hinge, e: [62, 57], a: [59, 71] }, db), 'barbell-rdl': F({ ...stand, a: [55, 56] }, { ...hinge, e: [62, 57], a: [58, 71] }, pl),
  'smith-rdl': F({ ...stand, a: [57, 56], e: [54, 42] }, { ...hinge, e: [62, 57], a: [57, 71] }, all(rail(57), pl)),
  'single-rdl': F({ ...stand, k2: [50, 73], f2: [48, 90] }, { h: [75, 41], n: [65, 46], p: [40, 51], k: [48, 71], f: [48, 90], k2: [22, 50], f2: [6, 47], e: [64, 60], a: [62, 74] }, db),
  'cable-pullthrough': F({ ...hinge, e: [56, 56], a: [45, 65] }, { ...stand, e: [53, 42], a: [55, 56] }, cab(6, 84)),
  'good-morning': F(squatBar[0], { ...hinge, e: [58, 55], a: [62, 43] }, q => plAt([q.n[0] - 3, q.n[1] - 2])),
  // Yan çiyin
  
  // Triseps
  pushdown: F(...pushArm, cab(68, 2)), 'rope-pushdown': F(pushArm[0], { ...pushArm[1], a: [56, 60] }, q => cab(68, 2)(q) + P(`M${q.a[0] - 3} ${q.a[1] + 5}l3-6l4 5`)),
  'overhead-ext': F({ ...sit, e: [45, 28], a: [32, 34] }, { ...sit, e: [45, 28], a: [45, 12] }, all(SEAT, q => P(`M${q.a[0] - 5} ${q.a[1] - 4}h10M${q.a[0] - 5} ${q.a[1] + 7}h10`) + T(`M${q.a[0]} ${q.a[1] - 4}v11`))),
  'cable-overhead': F({ h: [62, 25], n: [56, 34], p: [46, 57], ...split, e: [68, 25], a: [54, 18] }, { h: [62, 25], n: [56, 34], p: [46, 57], ...split, e: [68, 25], a: [83, 20] }, cab(6, 12)),
  skullcrusher: F({ ...lie, e: [32, 46], a: [33, 31] }, { ...lie, e: [32, 46], a: [18, 43] }, all(FLAT, pl)), 'close-bench': F(benchArm[0], { ...lie, e: [46, 66], a: [40, 53] }, all(FLAT, pl)),
  kickback: F({ ...bent, e: [47, 46], a: [51, 60] }, { ...bent, e: [47, 46], a: [33, 53] }, db),
  'dip-machine': F({ ...sit, e: [32, 50], a: [47, 55] }, { ...sit, e: [43, 58], a: [51, 70] }, all(CHAIR, lev(84, 62))),
  // Statik qarın
  plank: F({ h: [20, 64], n: [30, 70], p: [58, 74], k: [73, 79], f: [90, 87], e: [31, 88], a: [17, 88] }, null, null, { dir: -1 }), 'high-plank': F(up1, null, null, { dir: -1 }),
  
  'hollow-hold': F({ h: [21, 76], n: [30, 82], p: [54, 88], k: [72, 81], f: [90, 73], e: [18, 72], a: [6, 65] }, null),
  'bear-hold': F({ h: [22, 53], n: [32, 57], p: [64, 59], k: [56, 82], f: [74, 88], e: [32, 73], a: [32, 90] }, null, null, { dir: -1 }),
  // Ayaq presi
  legpress: F(...legp, legpG), 'one-legpress': F({ ...legp[0], k2: [56, 74], f2: [60, 90] }, { ...legp[1], k2: [56, 74], f2: [60, 90] }, legpG),
  'hack-squat': F(...hack, () => hackG), pendulum: F(...hack, q => P(`M${q.n[0] - 6} ${q.n[1] - 4}L${q.p[0] - 6} ${q.p[1]}M64 91l24-10M${q.n[0] - 6} ${q.n[1] - 4}L82 2`) + O(82, 2)),
  'belt-squat': F({ ...stand, e: [62, 38], a: [74, 44] }, { ...squat, e: [63, 54], a: [74, 50] }, q => P('M74 40v51') + D(`M${q.p[0]} ${q.p[1]}L42 84`) + O(42, 85, 6)),
  // Şaquli dartma
  pulldown: F(...pullArm, all(SEAT, cab(55, -2))), 'neutral-pulldown': F(pullArm[0], { ...pullArm[1], e: [40, 58] }, all(SEAT, cab(55, -2), q => P(`M${q.a[0] - 5} ${q.a[1] - 4}v8M${q.a[0] + 5} ${q.a[1] - 4}v8`))),
  'underhand-pulldown': F({ ...sit, e: [56, 31], a: [57, 14] }, { ...sit, e: [47, 60], a: [57, 48] }, all(SEAT, cab(57, -2))),
  'one-pulldown': F({ ...pullArm[0], e2: [50, 58], a2: [62, 66] }, { ...pullArm[1], e2: [50, 58], a2: [62, 66] }, all(SEAT, cab(55, -2))),
  'machine-pulldown': F(...pullArm, all(SEAT, P('M58 66h12'), lev(88, 8))),
  pullup: F(...pullUp, () => HANG), chinup: F({ ...hang, e: [52, 21] }, { ...pullUp[1], e: [40, 28] }, () => HANG),
  'band-pullup': F(...pullUp, q => HANG + D(`M44 8Q${q.f[0] - 14} ${q.f[1] - 30} ${q.f[0]} ${q.f[1]}`)),
  // Yuxarı sıxma
  shoulder: F(...pressArm, all(SEAT, db)), arnold: F({ ...sit, e: [58, 53], a: [59, 38] }, pressArm[1], all(SEAT, db)),
  ohp: F({ ...stand, e: [56, 42], a: [57, 29] }, { ...stand, e: [57, 15], a: [54, 3] }, pl),
  'machine-shoulder': F(...pressArm, all(CHAIR, lev(12, 30))), 'smith-shoulder': F({ ...pressArm[0], a: [55, 40] }, { ...pressArm[1], a: [55, 13] }, all(CHAIR, rail(55), pl)),
  landmine: F({ ...stand, e: [55, 42], a: [60, 31] }, { ...stand, e: [62, 20], a: [71, 9] }, q => P(`M95 90L${q.a[0]} ${q.a[1]}`) + plAt([q.a[0] + 4, q.a[1] + 9])),
  'pike-pushup': F({ h: [28, 72], n: [35, 63], p: [56, 43], k: [67, 66], f: [78, 88], e: [30, 77], a: [24, 90] }, { h: [22, 83], n: [31, 77], p: [54, 53], k: [66, 71], f: [78, 88], e: [42, 85], a: [27, 90] }, null, { dir: -1 }),
  // Diz bükmə
  legcurl: F({ h: [15, 58], n: [25, 61], p: [54, 61], k: [73, 62], f: [92, 63], e: [27, 74], a: [22, 84] }, { h: [15, 58], n: [25, 61], p: [54, 61], k: [73, 62], f: [76, 42], e: [27, 74], a: [22, 84] }, all(FLAT, pads('f')), { dir: -1 }),
  'seated-legcurl': F({ ...sit, f: [85, 66] }, { ...sit, f: [60, 88] }, all(CHAIR, P('M56 64h8'), pads('f'))),
  'standing-legcurl': F({ ...stand, k: [50, 73], f: [50, 90], k2: [52, 73], f2: [53, 90], e: [62, 38], a: [72, 46] }, { ...stand, k: [49, 73], f: [32, 72], k2: [52, 73], f2: [53, 90], e: [62, 38], a: [72, 46] }, all(P('M72 40v51'), pads('f'))),
  'ball-curl': F({ ...floor, p: [50, 76], k: [67, 74], f: [85, 71] }, { ...floor, p: [49, 69], k: [60, 54], f: [70, 71] }, q => O(q.f[0], q.f[1] + 11, 9)),
  nordic: F({ h: [37, 31], n: [36, 42], p: [35, 66], k: [34, 88], f: [14, 88], e: [43, 54], a: [49, 43] }, { h: [83, 58], n: [73, 63], p: [53, 77], k: [34, 88], f: [14, 88], e: [80, 76], a: [84, 89] }, () => P('M8 82h12v9')),
  // Maili sıxma
  incline: F(...inclArm, all(INCL, db)), 'incline-barbell': F(...inclArm, all(INCL, pl)), 'incline-smith': F(...inclArm, all(INCL, rail(47), pl)),
  'incline-machine': F({ ...sit, e: [38, 57], a: [54, 48] }, { ...sit, e: [59, 38], a: [71, 30] }, all(CHAIR, lev(86, 72))),
  'low-cable-press': F({ ...stand, ...split, e: [38, 40], a: [52, 41] }, { ...stand, ...split, e: [63, 25], a: [76, 19] }, cab(6, 86)),
  'decline-pushup': F({ h: [16, 51], n: [26, 56], p: [56, 60], k: [73, 63], f: [90, 66], e: [27, 73], a: [28, 90] }, { h: [14, 75], n: [25, 78], p: [55, 71], k: [73, 69], f: [90, 66], e: [41, 74], a: [28, 90] }, () => P('M78 71h20M84 71v20M95 71v20'), { dir: -1 }),
  // Biseps
  curl: F(...curlArm, db), hammer: F(...curlArm, q => P(`M${q.a[0] - 4} ${q.a[1] - 7}h8M${q.a[0] - 4} ${q.a[1] + 7}h8`) + T(`M${q.a[0]} ${q.a[1] - 7}v14`)),
  'barbell-curl': F(...curlArm, pl), 'ez-curl': F(...curlArm, q => plAt(q.a) + P(`M${q.a[0] - 5} ${q.a[1] + 2}l3-4l4 4l3-4`)),
  'cable-curl': F(...curlArm, cab(84, 88)), 'rope-hammer': F(...curlArm, q => cab(84, 88)(q) + P(`M${q.a[0]} ${q.a[1] - 6}v12`)),
  'incline-curl': F({ ...inc, e: [32, 61], a: [33, 76] }, { ...inc, e: [32, 61], a: [46, 54] }, all(INCL, db)),
  preacher: F({ ...sit, n: [48, 44], h: [50, 33], e: [60, 56], a: [73, 65] }, { ...sit, n: [48, 44], h: [50, 33], e: [60, 56], a: [62, 41] }, all(SEAT, P('M52 49L72 72M64 63v28'), pl)),
  'machine-curl': F({ ...sit, n: [48, 44], h: [50, 33], e: [60, 56], a: [73, 65] }, { ...sit, n: [48, 44], h: [50, 33], e: [60, 56], a: [62, 41] }, all(SEAT, P('M52 50L68 70'), q => lev(q.e[0], q.e[1])(q))),
  concentration: F({ h: [61, 36], n: [54, 45], p: [40, 70], k: [63, 69], f: [63, 90], e: [59, 60], a: [59, 75] }, { h: [61, 36], n: [54, 45], p: [40, 70], k: [63, 69], f: [63, 90], e: [59, 60], a: [70, 50] }, all(P('M28 76h24M40 76v15'), db)),
  // Dinamik qarın
  crunch: F({ h: [56, 28], n: [51, 38], p: [44, 65], k: [48, 89], f: [28, 89], e: [62, 42], a: [62, 29] }, { h: [72, 62], n: [63, 56], p: [44, 65], k: [48, 89], f: [28, 89], e: [66, 72], a: [76, 63] }, cab(68, 2)),
  'machine-crunch': F({ ...sit, e: [58, 50], a: [55, 37] }, { ...sit, h: [69, 48], n: [60, 53], e: [68, 64], a: [73, 52] }, all(CHAIR, lev(34, 14))),
  'floor-crunch': F({ ...floor, e: [23, 72], a: [12, 79] }, { ...floor, h: [27, 69], n: [32, 78], e: [38, 66], a: [27, 63] }),
  'reverse-crunch': F({ ...floor, k: [54, 69], f: [71, 68] }, { ...floor, p: [50, 80], k: [38, 65], f: [52, 54] }),
  'knee-raise': F(hang, { ...hang, p: [51, 59], k: [68, 52], f: [68, 69] }, () => HANG), 'leg-raise': F(hang, { ...hang, p: [51, 59], k: [68, 54], f: [86, 50] }, () => HANG),
  'ab-wheel': F({ h: [66, 54], n: [57, 60], p: [39, 70], k: [34, 88], f: [16, 88], e: [61, 73], a: [62, 85] }, { h: [79, 68], n: [69, 71], p: [47, 74], k: [34, 88], f: [16, 88], e: [82, 77], a: [94, 85] }, q => O(q.a[0], q.a[1], 6)),
  'dead-bug': F({ ...floor, e: [27, 72], a: [28, 58], e2: [27, 72], a2: [28, 58], k: [54, 69], f: [71, 68], k2: [54, 69], f2: [71, 68] }, { ...floor, e: [14, 79], a: [2, 75], e2: [27, 72], a2: [28, 58], k: [70, 82], f: [88, 80], k2: [54, 69], f2: [71, 68] }),
  // Tək ayaq
  'split-squat': F({ h: [50, 19], n: [50, 30], p: [49, 56], k: [61, 72], f: [66, 90], k2: [44, 74], f2: [30, 88], e: [51, 44], a: [51, 58] }, lungeDown, db),
  'reverse-lunge': F({ h: [66, 17], n: [66, 28], p: [66, 54], k: [68, 73], f: [66, 90], k2: [66, 73], f2: [64, 90], e: [67, 42], a: [68, 56] }, lungeDown, db),
  'walking-lunge': F({ h: [30, 17], n: [30, 28], p: [30, 54], k: [32, 73], f: [30, 90], k2: [30, 73], f2: [28, 90], e: [31, 42], a: [32, 56] }, lungeDown, db),
  bulgarian: F({ h: [51, 19], n: [51, 30], p: [50, 56], k: [59, 73], f: [62, 90], k2: [41, 74], f2: [22, 68], e: [52, 44], a: [52, 58] }, { h: [56, 30], n: [54, 41], p: [47, 66], k: [67, 69], f: [62, 90], k2: [38, 86], f2: [22, 70], e: [55, 55], a: [55, 69] }, all(P('M8 74h20M13 74v17M24 74v17'), db)),
  stepup: F({ h: [46, 17], n: [46, 28], p: [45, 54], k: [63, 59], f: [66, 76], k2: [45, 73], f2: [43, 90], e: [47, 42], a: [47, 56] }, { h: [66, 4], n: [66, 15], p: [66, 41], k: [67, 60], f: [66, 76], k2: [65, 60], f2: [63, 76], e: [67, 29], a: [67, 43] }, all(P('M56 79h32v12M56 79v12'), db)),
  // Diz açma
  legext: F({ ...legextS, f: [62, 88] }, { ...legextS, f: [82, 63] }, legextG), 'one-legext': F({ ...legextS, f: [62, 88], k2: [62, 68], f2: [61, 88] }, { ...legextS, f: [82, 63], k2: [62, 68], f2: [61, 88] }, legextG),
  'spanish-squat': F({ h: [55, 17], n: [55, 28], p: [55, 54], k: [57, 73], f: [58, 90], e: [66, 33], a: [78, 36] }, { h: [43, 35], n: [43, 46], p: [40, 72], k: [61, 69], f: [58, 90], e: [55, 50], a: [68, 50] }, q => D(`M${q.k[0] - 2} ${q.k[1]}L94 72`) + P('M94 60v31')),
  // Sağrı
  hipthrust: F(hipS, hipE, q => BENCHL + plAt([q.p[0] + 1, q.p[1] - 8])), 'machine-hipthrust': F(hipS, hipE, q => BENCHL + O(q.p[0], q.p[1] - 6, 4) + P(`M${q.p[0]} ${q.p[1] - 6}L90 80`) + O(90, 80)),
  'glute-bridge': F(...bridge), 'one-bridge': F({ ...bridge[0], k2: [67, 74], f2: [82, 62] }, { ...bridge[1], k2: [66, 61], f2: [82, 49] }),
  'cable-kickback': F({ h: [61, 20], n: [56, 30], p: [48, 54], k: [51, 73], f: [52, 88], k2: [49, 73], f2: [48, 90], e: [67, 39], a: [78, 46] }, { h: [61, 20], n: [56, 30], p: [48, 54], k: [31, 64], f: [16, 74], k2: [49, 73], f2: [48, 90], e: [67, 39], a: [78, 46] }, q => P('M80 40v51') + cab(94, 88, 'f')(q)),
  'kb-swing': F({ ...hinge, e: [55, 56], a: [42, 64] }, { ...stand, e: [64, 32], a: [78, 33] }, q => { const d = [q.a[0] - q.n[0], q.a[1] - q.n[1]], m = Math.hypot(...d) || 1; return O(q.a[0] + d[0] / m * 7, q.a[1] + d[1] / m * 7, 5); }),
  // Yan sağrı, iç bud
  
  // Baldır
  'standing-calf': F(...calf, q => BLOCK + P(`M${q.n[0] - 8} ${q.n[1] - 2}h16`) + D(`M${q.n[0] - 8} ${q.n[1] - 2}V-6`)), 'bw-calf': F(...calf, () => BLOCK),
  'db-calf': F({ ...calf[0], k2: [55, 73], f2: [40, 81] }, { ...calf[1], k2: [55, 61], f2: [40, 69] }, all(BLOCK, db)),
  'seated-calf': F({ ...sit, k: [66, 72], f: [64, 92], t: [75, 86] }, { ...sit, k: [66, 65], f: [67, 81], t: [75, 86] }, q => SEAT + P('M71 91v-4h16v4') + O(q.k[0], q.k[1] - 6, 4) + P(`M${q.k[0]} ${q.k[1] - 6}L92 70`)),
  'legpress-calf': F({ ...legp[1], k: [62, 58], f: [81, 48], t: [83, 37] }, { ...legp[1], k: [60, 57], f: [76, 43], t: [83, 37] }, () => P('M12 56l24 30M78 26l14 24')),
  // Sinə açma
  
  // Düz qolla dartma
  'straight-pulldown': F({ h: [57, 21], n: [53, 31], p: [46, 55], k: [51, 73], f: [50, 90], e: [66, 26], a: [79, 21] }, { h: [57, 21], n: [53, 31], p: [46, 55], k: [51, 73], f: [50, 90], e: [57, 45], a: [58, 59] }, cab(92, 2)),
  'db-pullover': F({ ...lie, e: [33, 46], a: [35, 31] }, { ...lie, e: [20, 50], a: [6, 53] }, all(FLAT, q => P(`M${q.a[0] - 5} ${q.a[1] - 5}h10M${q.a[0] - 5} ${q.a[1] + 5}h10`) + T(`M${q.a[0]} ${q.a[1] - 5}v10`))),
  'machine-pullover': F({ ...sit, e: [55, 32], a: [47, 20] }, { ...sit, e: [57, 54], a: [59, 68] }, q => CHAIR + P(`M46 44L${q.e[0]} ${q.e[1]}`) + O(...q.e, 4) + O(46, 44)),
  // Trapesiya
  // Arxa çiyin
  'face-pull': F({ ...stand, e: [63, 26], a: [77, 24] }, { ...stand, e: [37, 25], a: [48, 14] }, cab(94, 16)),
  
  // Ön çiyin
  'front-raise': F({ ...stand, a: [55, 56] }, { ...stand, e: [64, 30], a: [79, 28] }, db), 'cable-front-raise': F({ ...stand, a: [55, 56] }, { ...stand, e: [64, 30], a: [79, 28] }, cab(14, 88)),
  // Said
  'wrist-curl': F(...wristArm, q => P('M30 77h24M42 77v14') + dbAt([q.x[0], q.x[1]])), 'reverse-wrist': F(...wristArm, q => P('M30 77h24M42 77v14') + O(...q.x, 5)),
  'reverse-curl': F(curlArm[0], { ...curlArm[1], a: [64, 38] }, pl), 'cable-wrist': F(...wristArm, q => P('M30 77h24M42 77v14') + cab(92, 88, 'x')(q)),
  // Yan qarın
  pallof: F({ ...stand, e: [54, 44], a: [62, 35] }, { ...stand, e: [66, 33], a: [82, 35] }, cab(12, 12)),
  bicycle: F({ ...floor, h: [24, 71], n: [31, 79], e: [40, 69], a: [28, 64], k: [54, 69], f: [71, 69], k2: [70, 82], f2: [88, 82] }, { ...floor, h: [24, 71], n: [31, 79], e: [40, 69], a: [28, 64], k: [70, 82], f: [88, 82], k2: [54, 69], f2: [71, 69] }),
  // Deadlift
  deadlift: F(bbDead, { ...stand, a: [55, 56] }, pl), trapbar: F({ h: [63, 37], n: [57, 47], p: [37, 65], k: [58, 70], f: [50, 90], e: [55, 63], a: [52, 79] }, { ...stand, a: [51, 56] }, pl),
  sumo: F({ h: [60, 34], n: [56, 45], p: [40, 67], k: [61, 71], f: [52, 90], e: [57, 62], a: [57, 80] }, { ...stand, a: [55, 56] }, pl), 'kb-deadlift': F({ h: [68, 40], n: [60, 48], p: [36, 62], k: [57, 71], f: [50, 90], e: [58, 62], a: [56, 76] }, { ...stand, a: [54, 56] }, kb),
  // Bel
  'back-ext': F({ h: [73, 88], n: [66, 80], p: [50, 60], k: [35, 73], f: [20, 86], e: [56, 86], a: [58, 73] }, { h: [79, 33], n: [71, 41], p: [50, 60], k: [35, 73], f: [20, 86], e: [73, 56], a: [62, 53] }, () => P('M42 68l14 8M49 72v19M14 80l8 10')),
  'back-machine': F({ ...sit, h: [71, 47], n: [62, 52], e: [66, 66], a: [55, 62] }, { ...sit, h: [36, 34], n: [39, 45], e: [47, 57], a: [38, 60] }, q => SEAT + O(q.n[0] - 6, q.n[1] + 2, 4) + P(`M46 80L${q.n[0] - 6} ${q.n[1] + 2}`)),
  'bird-dog': F(quad, { ...quad, k: [20, 61], f: [4, 58], e: [79, 55], a: [93, 51] }),
  // Ev hərəkətləri
  'pause-squat': F({ ...stand, e: [60, 40], a: [51, 33] }, { ...squat, e: [62, 58], a: [53, 53] }),
  'jump-squat': F({ ...squat, e: [42, 60], a: [30, 68] }, { h: [51, 5], n: [50, 16], p: [50, 42], k: [51, 61], f: [49, 77], t: [55, 82], e: [54, 31], a: [58, 44] }),
  'incline-pushup': F({ h: [20, 35], n: [28, 43], p: [56, 62], k: [73, 74], f: [90, 88], e: [30, 57], a: [26, 70] }, { h: [15, 56], n: [26, 60], p: [56, 71], k: [73, 79], f: [90, 88], e: [41, 60], a: [26, 70] }, () => P('M12 72h22M16 72v19M31 72v19'), { dir: -1 }),
  
  'towel-row': F({ h: [40, 47], n: [37, 58], p: [34, 86], k: [56, 80], f: [78, 87], t: [80, 77], e: [53, 64], a: [68, 70] }, { h: [36, 47], n: [34, 58], p: [34, 86], k: [56, 80], f: [78, 87], t: [80, 77], e: [24, 71], a: [42, 71] }, q => P(`M${q.a[0]} ${q.a[1]}L81 83`)),
  'bw-single-rdl': F({ ...stand, k2: [50, 73], f2: [48, 90] }, { h: [75, 41], n: [65, 46], p: [40, 51], k: [48, 71], f: [48, 90], k2: [22, 50], f2: [6, 47], e: [65, 60], a: [66, 74] }),
  'shoulder-tap': F({ ...up1, e2: [28, 72], a2: [28, 90] }, { ...up1, e: [15, 66], a: [27, 60], e2: [28, 72], a2: [28, 90] }, null, { dir: -1 }),
  'bar-dip': F({ ...dip[0], h: [49, 12], n: [48, 23] }, { h: [48, 29], n: [47, 40], p: [45, 66], k: [50, 83], f: [36, 90], e: [36, 48], a: [54, 51] }, () => P('M44 53h26M64 53v38')),
  'chair-dip': F({ h: [42, 22], n: [40, 33], p: [42, 60], k: [62, 64], f: [66, 90], e: [34, 47], a: [32, 61] }, { h: [43, 39], n: [41, 50], p: [43, 77], k: [62, 66], f: [66, 90], e: [27, 47], a: [32, 61] }, () => P('M12 63h22M16 63v28M31 63v28')),
  'chair-bulgarian': F({ h: [51, 19], n: [51, 30], p: [50, 56], k: [59, 73], f: [62, 90], k2: [41, 74], f2: [22, 68], e: [61, 41], a: [52, 52] }, { h: [56, 30], n: [54, 41], p: [47, 66], k: [67, 69], f: [62, 90], k2: [38, 86], f2: [22, 70], e: [63, 53], a: [51, 61] }, () => P('M8 74h20M8 74V46M11 74v17M25 74v17')),
  'bw-lunge': F({ h: [66, 17], n: [66, 28], p: [66, 54], k: [68, 73], f: [66, 90], k2: [66, 73], f2: [64, 90], e: [75, 40], a: [67, 51] }, { ...lungeDown, e: [59, 51], a: [51, 62] }),
  'prone-pulldown': F({ h: [75, 73], n: [65, 80], p: [39, 88], k: [22, 89], f: [6, 89], e: [79, 73], a: [92, 67] }, { h: [75, 71], n: [65, 78], p: [39, 88], k: [22, 89], f: [6, 89], e: [52, 74], a: [65, 68] }),
  'sliding-curl': F({ ...floor, p: [51, 80], k: [69, 80], f: [88, 88], t: [91, 79] }, { ...floor, p: [49, 70], k: [64, 63], f: [69, 88], t: [76, 86] }, q => P(`M${q.f[0] - 6} 91.500h13`)),
  'towel-curl': F({ ...sit, e: [49, 58], a: [63, 63] }, { ...sit, k: [65, 62], f: [66, 82], e: [49, 58], a: [59, 44] }, q => SEAT + P(`M${q.a[0]} ${q.a[1]}L${q.k[0] - 5} ${q.k[1] + 5}`)),
  'neg-chinup': F({ ...pullUp[1], e: [40, 28] }, { ...hang, e: [52, 21] }, () => HANG + D('M78 24v36M72 53l6 8l6-8')),
  'mountain-climber': F({ ...up1, k2: [44, 73], f2: [62, 74] }, { ...up1, k: [44, 73], f: [62, 74], k2: [74, 76], f2: [90, 88] }, null, { dir: -1 }),
  'prone-y': F({ h: [74, 84], n: [64, 88], p: [38, 88], k: [22, 89], f: [6, 89], e: [79, 89], a: [93, 89] }, { h: [75, 78], n: [65, 84], p: [38, 88], k: [22, 89], f: [6, 89], e: [77, 74], a: [89, 63] }),
  superman: F({ h: [74, 84], n: [64, 88], p: [38, 88], k: [22, 89], f: [6, 89], e: [79, 89], a: [93, 89] }, { h: [75, 73], n: [65, 80], p: [39, 88], k: [22, 84], f: [7, 77], e: [79, 73], a: [92, 67] }),
};
const down = { e: [50, 42, 11], a: [51, 56, 12] }, out = { e: [51, 31, 23], a: [53, 32, 37] }, sitUp = { e: [47, 47, 23], a: [49, 48, 37] };
const shrug = [{ ...stand, n: [50, 31], e: [50, 45, 11], a: [52, 59, 12] }, { ...stand, n: [50, 25], e: [50, 39, 11], a: [52, 53, 12] }];
const knees = [{ k: [65, 71, 8], f: [65, 90, 8] }, { k: [61, 71, 19], f: [61, 90, 21] }], kneePads = q => SEAT + q.J.K.map((k, i) => tube([k[0], k[1] - 5, k[2] + (i ? -4 : 4)], [k[0], k[1] + 5, k[2] + (i ? -4 : 4)], 2.4, 'pad')).join('');
Object.assign(FIGURES, {
  lateral: Z(stand, down, out, dbs), 'seated-lateral': Z(sit, { e: [46, 58, 12], a: [47, 71, 14] }, sitUp, all(SEAT, dbs)),
  'cable-lateral': Z({ ...stand, e2: [50, 42, -11], a2: [51, 56, -12] }, { e: [51, 42, 9], a: [56, 54, 1] }, out, q => tube(q.J.A[0], [54, 88, -40], .45, 'cable') + tube([54, 88, -41.5], [54, 88, -38.5], 3, 'plate', 1, 1)),
  'machine-lateral': Z(sit, { e: [48, 57, 12], a: [61, 53, 10] }, { e: [48, 46, 23], a: [61, 45, 20] }, all(SEAT, pads('e'))),
  'upright-row': Z(stand, { e: [52, 42, 12], a: [55, 55, 8] }, { e: [52, 32, 23], a: [56, 37, 13] }, q => zbar(...q.a.slice(0, 2), 17) + tube([q.a[0], q.a[1], 0], [62, 88, 0], .45, 'cable') + O(62, 88)),
  abduction: Z(sit, ...knees, kneePads), adduction: Z(sit, knees[1], knees[0], q => SEAT + q.J.K.map((k, i) => tube([k[0], k[1] - 5, k[2] + (i ? 4 : -4)], [k[0], k[1] + 5, k[2] + (i ? 4 : -4)], 2.4, 'pad')).join('')),
  'cable-abduction': Z({ ...stand, k2: [51, 73, -5], f2: [50, 90, -5], e: [50, 42, 13], a: [52, 53, 8], e2: [56, 40, -13], a2: [63, 47, -18] }, { k: [51, 73, 5], f: [50, 89, 6] }, { k: [51, 71, 13], f: [51, 86, 23] }, q => R('M63 44V91', -18) + tube(q.J.F[0], [50, 88, -40], .45, 'cable') + tube([50, 88, -41.5], [50, 88, -38.5], 3, 'plate', 1, 1)),
  'pec-deck': Z(sit, { e: [47, 47, 23], a: [51, 38, 32] }, { e: [58, 48, 13], a: [65, 41, 3] }, all(CHAIR, arms2(38, 6, 20))),
  'cable-fly': Z({ ...stand, ...split }, { e: [50, 34, 22], a: [54, 30, 35] }, { e: [58, 40, 14], a: [66, 47, 3] }, cab2(36, 2)), 'low-cable-fly': Z({ ...stand, ...split }, { e: [48, 41, 16], a: [47, 53, 22] }, { e: [60, 36, 13], a: [69, 30, 3] }, cab2(36, 88)),
  'db-fly': Z(lie, { e: [33, 61, 22], a: [33, 55, 35] }, { e: [33, 48, 13], a: [34, 35, 4] }, all(FLAT, dbs), { yaw: -50 }), 'incline-fly': Z(inc, { e: [35, 46, 22], a: [37, 40, 35] }, { e: [42, 37, 13], a: [50, 27, 4] }, all(INCL, dbs)),
  'db-shrug': Z({}, ...shrug, dbs, { yaw: -50 }), 'barbell-shrug': Z({}, { ...shrug[0], a: [57, 58, 11] }, { ...shrug[1], a: [57, 52, 11] }, pl, { yaw: -50 }), 'machine-shrug': Z({}, { ...shrug[0], a: [57, 58, 11] }, { ...shrug[1], a: [57, 52, 11] }, all(rail(57), pl), { yaw: -50 }),
  'reverse-pecdeck': Z(sit, { e: [60, 47, 9], a: [73, 44, 6] }, sitUp, all(SEAT, slab(57, 44, 58, 64, 6), arms2(60, 6, 14)), { yaw: -50 }),
  'rear-fly': Z(bent, { e: [62, 55, 10], a: [62, 69, 8] }, { e: [61, 41, 23], a: [62, 43, 37] }, dbs, { yaw: -40 }),
  'cable-rear': Z(stand, { e: [61, 34, 6], a: [71, 28, -5] }, { e: [48, 32, 23], a: [52, 31, 37] }, cab2(78, 2, true), { yaw: -50 }),
  woodchop: Z(stand, { e: [58, 25, 14], a: [62, 16, 22], e2: [58, 25, 3], a2: [62, 18, 19] }, { e: [58, 41, 3], a: [60, 53, -10], e2: [57, 41, -13], a2: [60, 55, -13] }, q => tube(q.J.A[0], [56, 2, 46], .45, 'cable') + tube([56, 2, 44.5], [56, 2, 47.5], 3, 'plate', 1, 1)),
  'side-bend': Z(stand, { ...down, e2: [54, 40, -16], a2: [52, 52, -9] }, { n: [50, 30, 9], h: [50, 20, 14], e: [51, 44, 19], a: [51, 58, 21], e2: [54, 41, -10], a2: [52, 52, -8] }, q => bell(q.J.A[0], 'x')),
  'wide-pushup': F(up1, down1, null, { dir: -1, hz: 19 }),
  // Yan uzanış: çiyin xətti şaquli, sinə baxana tərəf.
  'side-plank': F({ h: [18, 58], n: [28, 64], p: [56, 73], k: [73, 79], f: [90, 86], e: [26, 87], a: [28, 89, 13], e2: [33, 42], a2: [36, 28] }, null, null, { side: true, d3: true, yaw: -12 }),
  clamshell: F({ h: [15, 78], n: [25, 81], p: [52, 83], k: [65, 86, 13], f: [78, 88, 1], k2: [65, 78, 13], f2: [78, 83, 1], e: [15, 89, 7], a: [9, 84, -1], e2: [33, 83, 13], a2: [41, 89, 19] }, { h: [15, 78], n: [25, 81], p: [52, 83], k: [65, 86, 13], f: [78, 88, 1], k2: [63, 67, 9], f2: [77, 82, 2], e: [15, 89, 7], a: [9, 84, -1], e2: [33, 83, 13], a2: [41, 89, 19] }, null, { side: true, d3: true, yaw: 158 }),
});
// Alətin 3D forması
const GEAR = {
  pulldown: all(SEAT, cabBar(55, -2, 20)), 'underhand-pulldown': all(SEAT, cabBar(57, -2, 13)), pushdown: cabBar(68, 2, 11), 'cable-curl': cabBar(84, 88, 13), 'straight-pulldown': cabBar(92, 2, 13), 'machine-row': all(SEAT, slab(56, 42, 57, 62, 6), lev(80, 12)),
  'goblet': dbV,
  'overhead-ext': all(SEAT, dbV),
  'db-pullover': all(FLAT, dbV),
  'hammer': db,
  'chest-dip': () => DIPS,
  'bar-dip': () => DIPS,
  'tbar-row': q => R(`M12 90L${q.a[0] + 10} ${q.a[1] - 2}`) + O(q.a[0] + 8, q.a[1], 8) + zbar(...q.a, 9),
  'landmine': q => R(`M95 90L${q.a[0]} ${q.a[1]}`) + O(q.a[0] + 4, q.a[1] + 9, 8),
  'inverted-row': () => zbar(34, 41, 24) + R('M34 41V91', 24) + R('M34 41V91', -24),
  'neutral-pulldown': all(SEAT, cab(55, -2)),
  'rope-pushdown': cab(68, 2),
  'rope-hammer': cab(84, 88),
  'ez-curl': pl,
  'pendulum': q => R(`M${q.n[0] - 8} ${q.n[1] - 4}L82 2`, 10) + R(`M${q.n[0] - 8} ${q.n[1] - 4}L82 2`, -10) + zbar(82, 2, 12, 1.6) + slab(q.n[0] - 8, q.n[1] - 4, q.p[0] - 8, q.p[1]) + P('M64 91l24-10'),
  'hack-squat': q => slab(q.n[0] - 8, q.n[1] - 4, q.p[0] - 8, q.p[1]) + R('M24 12L52 90', 9) + R('M24 12L52 90', -9) + P('M64 91l24-10'),
  'machine-hipthrust': q => BENCHL + tube([q.p[0], q.p[1] - 7, -10], [q.p[0], q.p[1] - 7, 10], 2.6, 'pad') + R(`M${q.p[0]} ${q.p[1] - 7}L92 80`, 14) + R(`M${q.p[0]} ${q.p[1] - 7}L92 80`, -14),
  'back-machine': q => SEAT + tube([q.n[0] - 6, q.n[1] + 2, -9], [q.n[0] - 6, q.n[1] + 2, 9], 3, 'pad') + R(`M42 80L${q.n[0] - 6} ${q.n[1] + 2}`, 11) + R(`M42 80L${q.n[0] - 6} ${q.n[1] + 2}`, -11),
  'seated-calf': q => SEAT + P('M69 88h18') + tube([q.k[0], q.k[1] - 7, -9], [q.k[0], q.k[1] - 7, 9], 2.8, 'pad') + R(`M${q.k[0]} ${q.k[1] - 7}L92 70`),
  'standing-calf': q => BLOCK + [8, -8].map(z => tube([q.n[0] - 6, q.n[1] - 5, z], [q.n[0] + 6, q.n[1] - 5, z], 2, 'pad') + R(`M${q.n[0] - 6} ${q.n[1] - 5}V-8`, z)).join(''),
  'towel-row': q => q.J.A.map(a => tube(a, [81, 84, a[2] > 0 ? 6 : -6], .8, 'pad')).join('') + tube([82, 84, -6], [82, 84, 6], .8, 'pad'),
  'towel-curl': q => SEAT + q.J.A.map(a => tube(a, [q.k[0] - 5, q.k[1] + 5, a[2] > 0 ? 6 : -6], .8, 'pad')).join('') + tube([q.k[0] - 5, q.k[1] + 5, -6], [q.k[0] - 5, q.k[1] + 5, 6], .8, 'pad'),
  'sliding-curl': q => tube([q.f[0] - 4, 92, 0], [q.f[0] + 5, 92, 0], .8, 'pad', 11),
  'kb-swing': q => { const u = [q.a[0] - q.n[0], q.a[1] - q.n[1]], m = Math.hypot(...u) || 1; return tube([...q.a, 0], [q.a[0] + u[0] / m * 7, q.a[1] + u[1] / m * 7, 0], 1) + tube([q.a[0] + u[0] / m * 9, q.a[1] + u[1] / m * 9, 0], [q.a[0] + u[0] / m * 9.2, q.a[1] + u[1] / m * 9.2, 0], 5, 'plate'); },
  'cable-kickback': q => R('M80 40V91') + cab(94, 88, 'f')(q),
  'standing-legcurl': q => R('M72 40V91') + tube([q.f[0], q.f[1] - 2, 1], [q.f[0], q.f[1] - 2, 9], 3, 'pad') + O(62, 74) + R(`M62 74L${q.f[0]} ${q.f[1] - 2}`, 10),
  'belt-squat': q => R('M74 44V91', 8) + R('M74 44V91', -8) + zbar(74, 44, 9) + D(`M${q.p[0] + 4} ${q.p[1]}L46 84`) + O(46, 85, 6),
  'machine-crunch': q => CHAIR + tube([34, 14, -9], [34, 14, 9], 1.6) + q.J.A.map((a, i) => tube([34, 14, i ? -9 : 9], a, 1)).join(''),
  'band-pullup': q => HANG + tube([46, 8, 5], [q.f[0], q.f[1], 5], .6, 'pad') + tube([46, 8, -5], [q.f[0], q.f[1], -5], .6, 'pad'),
  'spanish-squat': q => [6, -6].map(z => tube([q.k[0] - 3, q.k[1], z], [94, 72, 0], .6, 'pad')).join('') + R('M94 60V91'),
  'wrist-curl': q => P('M30 78h24M42 78v13') + zbar(...q.x, 12) + tube([...q.x, 11], [...q.x, 14], 3.5, 'plate', 1, 1) + tube([...q.x, -14], [...q.x, -11], 3.5, 'plate', 1, 1),
  'reverse-wrist': q => P('M30 78h24M42 78v13') + zbar(...q.x, 12) + tube([...q.x, 11], [...q.x, 14], 3.5, 'plate', 1, 1) + tube([...q.x, -14], [...q.x, -11], 3.5, 'plate', 1, 1),
  'cable-wrist': q => P('M30 78h24M42 78v13') + zbar(...q.x, 9) + tube([...q.x, 0], [92, 88, 0], .45, 'cable') + O(92, 88),
};
for (const id in GEAR) FIGURES[id].g = GEAR[id];
FIGURES.concentration.s.e2 = FIGURES.concentration.e.e2 = [54, 59]; FIGURES.concentration.s.a2 = FIGURES.concentration.e.a2 = [63, 65];
// Əllərin (hz) və ayaqların (fz) yana məsafəsi, qantelin istiqaməti (ax)
const put = (key, list) => { for (const [v, ids] of Object.entries(list)) for (const id of ids.split(' ')) FIGURES[id][key] ??= isNaN(v) ? v : +v; };
put('hz', { 1.5: 'goblet kb-goblet overhead-ext db-pullover landmine kb-deadlift kb-swing pallof', 2.5: 'diamond-pushup rope-pushdown rope-hammer cable-overhead crunch face-pull cable-pullthrough tbar-row row cable-front-raise', 4: 'ab-wheel front-squat bw-squat pause-squat', 6: 'close-bench skullcrusher ez-curl pushdown straight-pulldown underhand-pulldown plank', 11: 'pushup knee-pushup decline-pushup incline-pushup barbell-squat smith-squat box-squat good-morning ohp barbell-row', 13: 'bench-barbell smith-bench decline-press incline-barbell incline-smith pike-pushup', 15: 'pullup band-pullup pulldown smith-shoulder machine-pulldown', 10: 'chest-dip bar-dip high-plank inverted-row' });
put('fz', { 8: 'goblet barbell-squat front-squat smith-squat db-squat box-squat kb-goblet bw-squat pause-squat jump-squat belt-squat legpress hack-squat pendulum kb-swing', 15: 'sumo', 9: 'plank high-plank shoulder-tap' });
put('ax', { x: 'db-squat rdl single-rdl split-squat reverse-lunge walking-lunge bulgarian stepup db-calf db-row chest-supported-row kickback floor-press' .replace(' floor-press', ''), y: 'hammer' });
FIGURES.abduction.yaw = FIGURES['cable-abduction'].yaw = -50; FIGURES.adduction.inner = true;
for (const id of ['one-cable-row', 'one-pulldown', 'cable-kickback']) { FIGURES[id].s.one = true; if (FIGURES[id].e) FIGURES[id].e.one = true; }

const mid = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];

// Aralıq vəziyyət: sərbəst əl və ayaq qövslə, yerdə və ya alətdə sabit olan düz xəttlə hərəkət edir.
const arc = (p0, c0, p1, c1, p, t) => {
  const a0 = Math.atan2(c0[1] - p0[1], c0[0] - p0[0]), l0 = Math.hypot(c0[0] - p0[0], c0[1] - p0[1]), l1 = Math.hypot(c1[0] - p1[0], c1[1] - p1[1]);
  let d = Math.atan2(c1[1] - p1[1], c1[0] - p1[0]) - a0;
  if (d > Math.PI) d -= 2 * Math.PI; if (d < -Math.PI) d += 2 * Math.PI;
  const l = l0 + (l1 - l0) * t, a = a0 + d * t;
  return [p[0] + l * Math.cos(a), p[1] + l * Math.sin(a)];
};
// Əl və ya ayaq sabitdirsə, dirsək (diz) iki oynağın arasında hesablanır ki, uzunluqlar pozulmasın.
const joint = (r, m, x, l1, l2) => {
  const dx = x[0] - r[0], dy = x[1] - r[1], len = Math.hypot(dx, dy) || .01, D = Math.min(len, l1 + l2 - .01), c = (l1 * l1 - l2 * l2 + D * D) / (2 * D), h = Math.sqrt(Math.max(0, l1 * l1 - c * c)), side = dx * (m[1] - r[1]) - dy * (m[0] - r[0]) >= 0 ? 1 : -1;
  return [r[0] + dx / len * c - dy / len * h * side, r[1] + dy / len * c + dx / len * h * side];
};
const gap = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);
// Yana hərəkətlər üçün eyni qövs 3D-də: istiqamət fırlanır, uzunluq qorunur.
const sub = (a, b) => [a[0] - b[0], a[1] - b[1], (a[2] || 0) - (b[2] || 0)], add = (a, b, k = 1) => [a[0] + b[0] * k, a[1] + b[1] * k, (a[2] || 0) + (b[2] || 0) * k], len = v => Math.hypot(v[0], v[1], v[2] || 0), unit = v => { const l = len(v) || 1; return v.map(x => x / l); };
const slerp = (u, v, t) => { const a = unit(u), b = unit(v), c = Math.min(1, Math.max(-1, a[0] * b[0] + a[1] * b[1] + a[2] * b[2])), o = Math.acos(c), l = len(u) * (1 - t) + len(v) * t; if (o < .001) return a.map(x => x * l); const p = Math.sin((1 - t) * o) / Math.sin(o), r = Math.sin(t * o) / Math.sin(o); return a.map((x, i) => (x * p + b[i] * r) * l); };
function between3(s, e, t) {
  const q = {}, z3 = p => [p[0], p[1], p[2] || 0];
  for (const j of Object.keys(s)) { if (typeof s[j] === 'boolean') { q[j] = s[j]; continue; } const a = z3(s[j]), b = z3(e[j] || s[j]); q[j] = a.map((x, i) => x + (b[i] - x) * t); }
  for (const [r, m, x, off] of [['n', 'e', 'a', 8.5], ['n', 'e2', 'a2', -8.5], ['p', 'k', 'f', 4.5], ['p', 'k2', 'f2', -4.5]]) {
    if (s[m]?.[2] === undefined) { if (s[m]) { q[m] = q[m].slice(0, 2); q[x] = q[x].slice(0, 2); } continue; }
    const R = o => { const c = z3(o[r]); c[2] += off; return c; }, S = { ...s }, X = { ...s, ...e };
    q[m] = add(R(q), slerp(sub(z3(S[m]), R(S)), sub(z3(X[m]), R(X)), t)); q[x] = add(q[m], slerp(sub(z3(S[x]), z3(S[m])), sub(z3(X[x]), z3(X[m])), t));
  }
  return q;
}
export function between(fig, t) {
  const { s, e } = fig, q = {};
  if (!t || !e) return { ...s };
  if (t === 1) return { ...s, ...e };
  if (fig.d3) return between3(s, e, t);
  for (const j of Object.keys(s)) q[j] = typeof s[j] === 'boolean' ? s[j] : mid(s[j], e[j] || s[j], t);
  q.n = arc(s.p, s.n, e.p, e.n, q.p, t); q.h = arc(s.n, s.h, e.n, e.h, q.n, t);
  for (const [root, a, b] of [['n', 'e', 'a'], ['n', 'e2', 'a2'], ['p', 'k', 'f'], ['p', 'k2', 'f2']]) {
    if (!s[b] || !e[b]) continue;
    if (gap(s[b], e[b]) < 5) {
      // əyilmə tərəfi: daha çox bükülən vəziyyətdən götürülür
      const bend = o => gap(o[root], o[a]) + gap(o[a], o[b]) - gap(o[root], o[b]), o = bend(s) > bend(e) ? s : e, m = [q[root][0] + o[a][0] - o[root][0], q[root][1] + o[a][1] - o[root][1]];
      q[a] = joint(q[root], m, q[b], gap(s[root], s[a]) * (1 - t) + gap(e[root], e[a]) * t, gap(s[a], s[b]) * (1 - t) + gap(e[a], e[b]) * t);
      continue;
    }
    q[a] = arc(s[root], s[a], e[root], e[a], q[root], t);
    q[b] = arc(s[a], s[b], e[a], e[b], q[a], t);
  }
  return q;
}
const groupOf = {};
for (const ex of Object.values(EXERCISES)) for (const v of ex.variants) groupOf[v.id] = ex.group;

export const groupFor = id => groupOf[id];

/* ---------- 2D poza → 3D oynaqlar ---------- */
export function lift(q, fig) {
  const s = fig.dir || 1, ax = unit(sub(q.p, q.n)), side = !!fig.side;
  // L: bədənin yan istiqaməti, F: sinənin baxdığı tərəf
  const L = side ? [-ax[1] * Math.sign(ax[0] || 1), ax[0] * Math.sign(ax[0] || 1), 0] : unit([0 - ax[0] * ax[2], 0 - ax[1] * ax[2], 1 - ax[2] * ax[2]]), front = side ? [0, 0, 1] : [ax[1] * s, -ax[0] * s, 0];
  const at = (p, off) => p[2] !== undefined && !side ? [p[0], p[1], p[2]] : side ? add([p[0], p[1], p[2] || 0], [0, 0, 0]) : [p[0], p[1], off];
  const J = { h: add(q.h, [0, 0, 0]), n: add(q.n, [0, 0, 0]), p: add(q.p, [0, 0, 0]), L, front, side: s, S: [], H: [], E: [], A: [], K: [], F: [], T: [], X: [] };
  const miss = (l, a, b) => Math.sqrt(Math.max(0, l * l - (a[0] - b[0]) ** 2 - (a[1] - b[1]) ** 2));
  for (const i of [0, 1]) {
    const m = i ? -1 : 1, e2 = i && q.e2, k2 = i && q.k2, e = e2 || q.e, a = e2 ? q.a2 : q.a, k = k2 || q.k, f = k2 ? q.f2 : q.f, flip = p => p[2] !== undefined && i && !side ? [p[0], p[1], -p[2]] : p;
    const S = add(J.n, L, 8.5 * m), H = add(J.p, L, 4.5 * m); J.S.push(S); J.H.push(H);
    const E = e2 ? e : flip(e), A = e2 ? a : flip(a), K = k2 ? k : flip(k), T = k2 ? f : flip(f);
    const hz = fig.hz ?? 9.5, fz = fig.fz ?? 6;
    // dirsək və diz: yan baxışda qısalan hissə yana açılmadır
    const ez = Math.min(8.5 + miss(16, q.n, e), hz + miss(16, e, a) + 2, 17), kz = Math.min(4.5 + miss(18.5, q.p, k), 4.5 + Math.max(1, fz - 4.5) + 2);
    J.E.push(at(E, ez * m)); J.A.push(at(A, hz * m));
    if (side && K[2] === undefined) { J.K.push(add([...K, 0], L, 3.5 * m)); J.F.push(add([...T, 0], L, 2.6 * m)); } else { J.K.push(at(K, kz * m)); J.F.push(at(T, fz * m)); }
    // ayaq pəncəsi
    const kk = J.K[i], ff = J.F[i], sh = unit(sub(ff, kk)); let toe;
    if (q.t && !k2) toe = [q.t[0], q.t[1], ff[2] * 1.15];
    else if (side) toe = add(ff, [0, 0, 7]);
    else if (ff[1] >= 86 && kk[1] < ff[1] - 10 && s === 1 && Math.abs(kk[0] - ff[0]) < 15) toe = [ff[0] + 8, 90.5, ff[2] * 1.25];
    else { toe = add(ff, [sh[1] * s * 7, -sh[0] * s * 7, 0]); toe[1] = Math.min(toe[1], 91); if (len(sub(toe, ff)) < 4.5) toe = add(ff, sh, 7); toe[1] = Math.min(toe[1], 91); }
    J.T.push(toe); J.X.push(q.x ? [q.x[0], q.x[1], J.A[i][2]] : null);
  }
  return J;
}

/* ---------- Bədən və alət hissələri: view3d.js bunları çəkir ---------- */
export function parts(q, fig, group) {
  if (fig.inner && group) group = 'inner';
  const J = lift(q, fig), s = J.side, out = [];
  const bone = (a, b, r, o = {}) => out.push({ a, b, r, sx: 1, u: J.L, flat: 0, c: 'body', ...o });
  const face = (a, b, f) => { const d = unit(sub(b, a)); return fig.side ? J.front.map(x => x * f) : unit([d[1] * f * s, -d[0] * f * s, 0]); };
  const on = (g, a, b, f, t0, t1) => g === group ? { hi: { d: f ? face(a, b, f) : [0, 0, 0], all: !f, t0, t1 } } : {};
  const F = J.front, B = F.map(x => -x), T = t => add(J.n, sub(J.p, J.n), t);
  const torso = { chest: on('chest', J.n, J.p, 1, -.2, .42), back: on('back', J.n, J.p, -1, -.2, .66), lower: on('lower', J.n, J.p, -1, .55, 1.2), core: on('core', J.n, J.p, 1, .42, 1.05) }[group] || {};
  bone(T(.1), T(.94), [5.6, 4.3, 4.9], { sx: 1.65, ...torso });
  bone(add(J.H[0], J.L, .5), add(J.H[1], J.L, -.5), [5, 4.9, 5], group === 'glutes' ? { hi: { d: B, all: false, t0: -1, t1: 2 } } : {});
  bone(J.n, J.h, [2.9, 2.5, 2.6]);
  const up = unit(sub(J.h, J.n)), nose = fig.side ? [0, 0, 1] : [-up[1] * s, up[0] * s, 0];
  bone(add(J.h, up, -1), add(J.h, up, 2.5), [4.9, 5.3, 5.1]); bone(add(J.h, nose, 4.8), add(J.h, nose, 5.5), [1.1, 1.1, 1]);
  for (const i of [0, 1]) {
    const m = i ? -1 : 1, S = J.S[i], E = J.E[i], A = J.A[i], K = J.K[i], f = J.F[i], H = J.H[i];
    bone(add(J.n, J.L, 3 * m), S, [3.8, 3.7, 3.5]);
    bone(add(S, J.L, -.6 * m), add(S, sub(E, S), .24), [4, 4, 3.2], on('shoulder', 0, 0, 0, -1, 2));
    const pec = add(T(.2), J.L, 4 * m); bone(add(add(pec, F, 2.8), J.L, -1.5 * m), add(add(pec, F, 2.5), J.L, 1.8 * m), [3.5, 3.5, 3.3], { ...(group === 'chest' ? { hi: { d: [0, 0, 0], all: true, t0: -1, t1: 2 } } : {}) });
    const gl = add(add(H, B, 2.8), J.L, -.3 * m); bone(gl, add(gl, sub(K, H), .1), [4.5, 4.5, 4.2], on('glutes', 0, 0, 0, -1, 2));
    const arm = { biceps: on('biceps', S, E, 1, .12, .92), triceps: on('triceps', S, E, -1, .1, .95) }[group] || {};
    bone(S, E, [3.2, 3.2, 2.3], arm); bone(E, A, [2.5, 2.4, 1.6], on('forearm', 0, 0, 0, -1, .9)); bone(A, J.X[i] || add(A, unit(sub(A, E)), 2.6), [2, 2.1, 1.7]);
    const leg = { quads: on('quads', H, K, 1, .08, .95), hams: on('hams', H, K, -1, .1, .95), inner: { hi: { d: J.L.map(x => -x * m), t0: .05, t1: .95 } } }[group] || {};
    bone(H, K, [5.1, 4.7, 3.2], leg); bone(K, f, [3.2, 3.3, 1.9], on('calves', K, f, -1, -.05, .68)); bone(f, J.T[i], [2.1, 2, 1.5]);
  }
  const g = fig.g({ ...q, J, pair: !q.a2, ax: fig.ax });
  for (const x of g.split(';').filter(Boolean)) { const v = x.split(','), n = v.slice(0, 7).map(Number); out.push({ a: n.slice(0, 3), b: n.slice(3, 6), r: [n[6], n[6], n[6]], c: v[7], sx: +v[8], flat: +v[9], u: [0, 0, 1] }); }
  return out;
}
