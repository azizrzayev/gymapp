// Hər hərəkətin vizualı: başlanğıc və son vəziyyət, alət, işləyən əzələ, canlandırma.
// Oynaqlar (100×100): h baş, n boyun, p çanaq, k diz, f ayaq, e dirsək, a əl, t ayaq ucu, x tutulan ucluq. 2: ikinci tərəf.
import { EXERCISES } from './exercises.js';

/* ---------- Alətlər: oynaqların yerinə görə çəkilir ---------- */
const P = d => `<path class="G" d="${d}"/>`, T = d => `<path class="g" d="${d}"/>`, D = d => `<path class="g dash" d="${d}"/>`;
const O = (x, y, r = 3) => `<circle class="G" cx="${x}" cy="${y}" r="${r}"/>`;
const dbAt = ([x, y]) => T(`M${x - 6} ${y + 1}h14`) + P(`M${x - 6} ${y - 3}v8M${x + 8} ${y - 3}v8`);
const plAt = ([x, y]) => O(x, y, 8) + `<circle class="g" cx="${x}" cy="${y}" r="1.5"/>`;
const kbAt = ([x, y]) => P(`M${x - 3} ${y + 5}v-5h6v5`) + O(x, y + 10, 5);
const db = q => dbAt(q.a), dbs = q => dbAt(q.a) + dbAt(q.a2), pl = q => plAt(q.a), kb = q => kbAt(q.a);
const cab = (X, Y, j = 'a') => q => D(`M${q[j][0]} ${q[j][1]}L${X} ${Y}`) + O(X, Y);
const cab2 = (y, cross) => q => D(`M${q.a[0]} ${q.a[1]}L${cross ? 96 : 4} ${y}M${q.a2[0]} ${q.a2[1]}L${cross ? 4 : 96} ${y}`) + O(4, y) + O(96, y);
const lev = (X, Y, j = 'a') => q => P(`M${X} ${Y}L${q[j][0]} ${q[j][1]}`) + O(X, Y) + O(q[j][0], q[j][1], 2);
const pads = (...js) => q => js.map(j => O(q[j][0], q[j][1], 4)).join('');
const barFront = q => P(`M${q.a[0] - 14} ${q.a[1]}H${q.a2[0] + 14}M${q.a[0] - 14} ${q.a[1] - 7}v14M${q.a2[0] + 14} ${q.a2[1] - 7}v14`);
const back = q => plAt([q.n[0] - 4, q.n[1]]), rail = x => D(`M${x} -4V91`);
const all = (...f) => q => f.map(x => typeof x === 'string' ? x : x(q)).join('');
const FLAT = P('M16 67h52M26 67v24M58 67v24'), SEAT = P('M34 77h24M46 77v14'), CHAIR = P('M30 77h28M30 77l-3-38M44 77v14'), INCL = P('M20 40l30 36h16M56 76v15'), HANG = P('M34 8h32'), BLOCK = P('M57 91v-5h18v5');

/* ---------- Duruşlar ---------- */
const stand = { h: [50, 17], n: [50, 28], p: [50, 54], k: [51, 73], f: [50, 90], e: [51, 42], a: [52, 56] };
const sit = { h: [46, 33], n: [46, 44], p: [46, 71], k: [66, 71], f: [66, 90], e: [46, 58], a: [57, 64] };
const squat = { h: [53, 37], n: [51, 48], p: [35, 70], k: [61, 68], f: [50, 90] };
const lie = { h: [23, 59], n: [32, 61], p: [60, 61], k: [76, 66], f: [77, 90] };
const hinge = { h: [73, 37], n: [64, 43], p: [38, 52], k: [48, 72], f: [48, 90] };
const bent = { h: [71, 34], n: [62, 41], p: [38, 56], k: [50, 73], f: [47, 90] };
const inc = { h: [25, 37], n: [32, 46], p: [54, 70], k: [73, 68], f: [74, 90] };
const floor = { h: [16, 83], n: [26, 86], p: [52, 88], k: [66, 70], f: [74, 90], e: [38, 90], a: [50, 90] };
const front = { h: [50, 17], n: [50, 28], p: [50, 54], k: [46, 72], f: [44, 90], k2: [54, 72], f2: [56, 90], e: [41, 42], a: [39, 55], e2: [59, 42], a2: [61, 55] };
const frontSit = { h: [50, 25], n: [50, 36], p: [50, 68], k: [43, 72], f: [42, 90], k2: [57, 72], f2: [58, 90], e: [41, 50], a: [39, 63], e2: [59, 50], a2: [61, 63] };
const split = { k: [57, 72], f: [61, 90], k2: [44, 73], f2: [36, 90] };
const up1 = { h: [17, 49], n: [27, 54], p: [58, 67], k: [74, 76], f: [90, 88], e: [28, 72], a: [28, 90] };
const down1 = { h: [16, 73], n: [27, 76], p: [58, 80], k: [74, 84], f: [90, 88], e: [39, 73], a: [28, 90] };
const hang = { h: [58, 27], n: [50, 34], p: [50, 60], k: [50, 77], f: [44, 92], e: [50, 21], a: [50, 8] };
// Öndən görünüşdə sağ tərəf solun güzgüsüdür.
const mir = o => ({ ...o, ...Object.fromEntries(['e', 'a', 'k', 'f'].filter(j => o[j]).map(j => [j + '2', [100 - o[j][0], o[j][1]]])) });
const F = (s, e, g, o = {}) => ({ s, e, g: g || (() => ''), ...o });
const fr = (base, s, e, g, o) => F({ ...base, ...mir(s) }, { ...base, ...mir(e) }, g, { front: true, ...o });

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
const flyOpen = { e: [35, 34], a: [22, 31] }, flat2 = { h: [50, 58], n: [50, 64], p: [50, 69], k: [42, 75], f: [40, 90], k2: [58, 75], f2: [60, 90] };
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
  lateral: fr(front, {}, { e: [34, 31], a: [20, 32] }, dbs), 'seated-lateral': fr(frontSit, {}, { e: [34, 39], a: [20, 40] }, all(P('M36 78h28M50 78v13'), dbs)),
  'cable-lateral': F(front, { ...front, e2: [66, 31], a2: [80, 32] }, cab(8, 88, 'a2'), { front: true }),
  'machine-lateral': fr(frontSit, { e: [41, 50], a: [46, 62] }, { e: [33, 38], a: [31, 52] }, all(P('M36 78h28M50 78v13'), pads('e', 'e2'))),
  'upright-row': fr(front, { e: [40, 42], a: [44, 56] }, { e: [34, 32], a: [42, 38] }, q => P(`M${q.a[0] - 4} ${q.a[1]}H${q.a2[0] + 4}`) + D(`M50 ${q.a[1]}V88`) + O(50, 88)),
  // Triseps
  pushdown: F(...pushArm, cab(68, 2)), 'rope-pushdown': F(pushArm[0], { ...pushArm[1], a: [56, 60] }, q => cab(68, 2)(q) + P(`M${q.a[0] - 3} ${q.a[1] + 5}l3-6l4 5`)),
  'overhead-ext': F({ ...sit, e: [45, 28], a: [32, 34] }, { ...sit, e: [45, 28], a: [45, 12] }, all(SEAT, q => P(`M${q.a[0] - 5} ${q.a[1] - 4}h10M${q.a[0] - 5} ${q.a[1] + 7}h10`) + T(`M${q.a[0]} ${q.a[1] - 4}v11`))),
  'cable-overhead': F({ h: [62, 25], n: [56, 34], p: [46, 57], ...split, e: [68, 25], a: [54, 18] }, { h: [62, 25], n: [56, 34], p: [46, 57], ...split, e: [68, 25], a: [83, 20] }, cab(6, 12)),
  skullcrusher: F({ ...lie, e: [32, 46], a: [33, 31] }, { ...lie, e: [32, 46], a: [18, 43] }, all(FLAT, pl)), 'close-bench': F(benchArm[0], { ...lie, e: [46, 66], a: [40, 53] }, all(FLAT, pl)),
  kickback: F({ ...bent, e: [47, 46], a: [51, 60] }, { ...bent, e: [47, 46], a: [33, 53] }, db),
  'dip-machine': F({ ...sit, e: [32, 50], a: [47, 55] }, { ...sit, e: [43, 58], a: [51, 70] }, all(CHAIR, lev(84, 62))),
  // Statik qarın
  plank: F({ h: [20, 64], n: [30, 70], p: [58, 74], k: [73, 79], f: [90, 87], e: [31, 88], a: [17, 88] }, null, null, { dir: -1 }), 'high-plank': F(up1, null, null, { dir: -1 }),
  'side-plank': F({ h: [20, 50], n: [29, 57], p: [56, 71], k: [73, 79], f: [90, 88], e: [30, 88], a: [44, 89], e2: [34, 43], a2: [38, 29] }, null),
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
  abduction: fr(frontSit, { k: [45, 72], f: [44, 90] }, { k: [31, 73], f: [28, 90] }, q => P('M34 78h32M50 78v13') + O(q.k[0] - 5, q.k[1]) + O(q.k2[0] + 5, q.k2[1])),
  adduction: fr(frontSit, { k: [31, 73], f: [28, 90] }, { k: [45, 72], f: [44, 90] }, q => P('M34 78h32M50 78v13') + O(q.k[0] + 4, q.k[1]) + O(q.k2[0] - 4, q.k2[1])),
  'cable-abduction': F({ ...front, e: [37, 38], a: [24, 45] }, { ...front, e: [37, 38], a: [24, 45], k2: [64, 69], f2: [79, 80] }, q => P('M22 40v51') + cab(6, 88, 'f2')(q), { front: true }),
  clamshell: F({ h: [15, 80], n: [25, 83], p: [52, 85], k: [72, 88], f: [58, 91], k2: [72, 86], f2: [58, 90], e: [20, 90], a: [10, 90] }, { h: [15, 80], n: [25, 83], p: [52, 85], k: [72, 88], f: [58, 91], k2: [65, 68], f2: [59, 88], e: [20, 90], a: [10, 90] }),
  // Baldır
  'standing-calf': F(...calf, q => BLOCK + P(`M${q.n[0] - 8} ${q.n[1] - 2}h16`) + D(`M${q.n[0] - 8} ${q.n[1] - 2}V-6`)), 'bw-calf': F(...calf, () => BLOCK),
  'db-calf': F({ ...calf[0], k2: [55, 73], f2: [40, 81] }, { ...calf[1], k2: [55, 61], f2: [40, 69] }, all(BLOCK, db)),
  'seated-calf': F({ ...sit, k: [66, 72], f: [64, 92], t: [75, 86] }, { ...sit, k: [66, 65], f: [67, 81], t: [75, 86] }, q => SEAT + P('M71 91v-4h16v4') + O(q.k[0], q.k[1] - 6, 4) + P(`M${q.k[0]} ${q.k[1] - 6}L92 70`)),
  'legpress-calf': F({ ...legp[1], k: [62, 58], f: [81, 48], t: [83, 37] }, { ...legp[1], k: [60, 57], f: [76, 43], t: [83, 37] }, () => P('M12 56l24 30M78 26l14 24')),
  // Sinə açma
  'pec-deck': fr(frontSit, { e: [35, 40], a: [24, 32] }, { e: [40, 48], a: [48, 38] }, all(P('M36 78h28M50 78v13'), q => P(`M8 4L${q.a[0]} ${q.a[1]}M92 4L${q.a2[0]} ${q.a2[1]}`))),
  'cable-fly': fr(front, flyOpen, { e: [40, 42], a: [48, 52] }, cab2(4)), 'low-cable-fly': fr(front, { e: [36, 40], a: [25, 50] }, { e: [40, 40], a: [48, 31] }, cab2(88)),
  'db-fly': fr(flat2, { e: [36, 63], a: [22, 58] }, { e: [41, 50], a: [46, 36] }, all(P('M36 73h28M50 73v18'), q => O(...q.a, 5) + O(...q.a2, 5))),
  'incline-fly': fr({ ...flat2, h: [50, 42], n: [50, 52], p: [50, 72] }, { e: [36, 51], a: [22, 46] }, { e: [41, 38], a: [46, 24] }, all(P('M40 40h20M40 40v38h20v-38M50 78v13'), q => O(...q.a, 5) + O(...q.a2, 5))),
  // Düz qolla dartma
  'straight-pulldown': F({ h: [57, 21], n: [53, 31], p: [46, 55], k: [51, 73], f: [50, 90], e: [66, 26], a: [79, 21] }, { h: [57, 21], n: [53, 31], p: [46, 55], k: [51, 73], f: [50, 90], e: [57, 45], a: [58, 59] }, cab(92, 2)),
  'db-pullover': F({ ...lie, e: [33, 46], a: [35, 31] }, { ...lie, e: [20, 50], a: [6, 53] }, all(FLAT, q => P(`M${q.a[0] - 5} ${q.a[1] - 5}h10M${q.a[0] - 5} ${q.a[1] + 5}h10`) + T(`M${q.a[0]} ${q.a[1] - 5}v10`))),
  'machine-pullover': F({ ...sit, e: [55, 32], a: [47, 20] }, { ...sit, e: [57, 54], a: [59, 68] }, q => CHAIR + P(`M46 44L${q.e[0]} ${q.e[1]}`) + O(...q.e, 4) + O(46, 44)),
  // Trapesiya
  'db-shrug': fr({ ...front, h: [50, 16] }, { n: [50, 31] }, {}, dbs), 'barbell-shrug': fr(front, {}, {}, barFront), 'machine-shrug': fr(front, {}, {}, all(D('M22 -4V91M78 -4V91'), barFront)),
  // Arxa çiyin
  'face-pull': F({ ...stand, e: [63, 26], a: [77, 24] }, { ...stand, e: [37, 25], a: [48, 14] }, cab(94, 16)),
  'reverse-pecdeck': fr(frontSit, { e: [40, 46], a: [47, 36] }, { e: [35, 39], a: [21, 36] }, all(P('M36 78h28M50 78v13'), q => P(`M8 4L${q.a[0]} ${q.a[1]}M92 4L${q.a2[0]} ${q.a2[1]}`))),
  'rear-fly': fr({ ...front, h: [50, 43], n: [50, 48], p: [50, 56] }, { e: [44, 61], a: [45, 75] }, { e: [35, 45], a: [20, 43] }, dbs),
  'cable-rear': fr(front, { e: [39, 36], a: [47, 28] }, { e: [35, 30], a: [20, 31] }, cab2(4, true)),
  // Ön çiyin
  'front-raise': F({ ...stand, a: [55, 56] }, { ...stand, e: [64, 30], a: [79, 28] }, db), 'cable-front-raise': F({ ...stand, a: [55, 56] }, { ...stand, e: [64, 30], a: [79, 28] }, cab(14, 88)),
  // Said
  'wrist-curl': F(...wristArm, q => P('M30 77h24M42 77v14') + dbAt([q.x[0], q.x[1]])), 'reverse-wrist': F(...wristArm, q => P('M30 77h24M42 77v14') + O(...q.x, 5)),
  'reverse-curl': F(curlArm[0], { ...curlArm[1], a: [64, 38] }, pl), 'cable-wrist': F(...wristArm, q => P('M30 77h24M42 77v14') + cab(92, 88, 'x')(q)),
  // Yan qarın
  pallof: F({ ...stand, e: [54, 44], a: [62, 35] }, { ...stand, e: [66, 33], a: [82, 35] }, cab(12, 12)),
  woodchop: F({ ...front, e: [60, 21], a: [74, 15], e2: [64, 27], a2: [76, 18] }, { ...front, e: [38, 41], a: [27, 55], e2: [42, 45], a2: [30, 57] }, cab(95, 2), { front: true }),
  'side-bend': F({ ...front, e: [38, 39], a: [46, 50] }, { ...front, h: [66, 22], n: [60, 31], e: [47, 38], a: [47, 52], e2: [67, 45], a2: [68, 60] }, q => dbAt(q.a2), { front: true }),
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
  'wide-pushup': fr({ h: [50, 57], n: [50, 66], p: [50, 72] }, { e: [35, 76], a: [30, 90], k: [47, 80], f: [46, 90] }, { e: [29, 77], a: [30, 90], k: [47, 84], f: [46, 90] }),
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
// Çiyin qaldırmada çiyin xətti qalxır, qollar düz qalır.
for (const id of ['db-shrug', 'barbell-shrug', 'machine-shrug']) {
  Object.assign(FIGURES[id].s, { n: [50, 32], e: [41, 46], a: [39, 60], e2: [59, 46], a2: [61, 60] });
  Object.assign(FIGURES[id].e, { n: [50, 26], e: [41, 39], a: [39, 53], e2: [59, 39], a2: [61, 53] });
}

/* ---------- İşləyən əzələ ---------- */
const mid = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
function muscle(q, group, fig) {
  const side = fig.front ? 0 : fig.dir || 1;
  // side +1: bədənin ön tərəfi, −1: arxa tərəfi
  const seg = (a, b, from, to, face) => {
    if (!a || !b) return '';
    const dx = b[0] - a[0], dy = b[1] - a[1], m = Math.hypot(dx, dy) || 1, ox = dy / m * 2.6 * face * side, oy = -dx / m * 2.6 * face * side;
    const [x, y] = mid(a, b, from), [X, Y] = mid(a, b, to);
    return `<path class="M" d="M${x + ox} ${y + oy}L${X + ox} ${Y + oy}"/>`;
  };
  const dot = (p, dx = 0) => `<circle class="MD" cx="${p[0] + dx}" cy="${p[1]}" r="5"/>`;
  const both = (a, b, ...r) => seg(q[a], q[b], ...r) + (fig.front && q[b + '2'] ? seg(q[a + '2'] || q[a], q[b + '2'], ...r) : '');
  return { quads: () => both('p', 'k', .15, .85, 1), hams: () => both('p', 'k', .15, .85, -1), calves: () => seg(q.k, q.f, .1, .6, -1),
    glutes: () => { const m = mid(q.p, q.n, .05), dx = q.p[0] - q.n[0], dy = q.p[1] - q.n[1], l = Math.hypot(dx, dy) || 1; return dot([m[0] - dy / l * 3 * side, m[1] + dx / l * 3 * side]); },
    chest: () => seg(q.n, q.p, .1, .42, 1), back: () => seg(q.n, q.p, .08, .62, -1), lower: () => seg(q.n, q.p, .55, 1, -1), core: () => seg(q.n, q.p, .42, .92, 1),
    shoulder: () => dot(q.n), biceps: () => seg(q.n, q.e, .25, .9, 1), triceps: () => seg(q.n, q.e, .25, .9, -1), forearm: () => seg(q.e, q.a, .1, .85, 0) }[group]?.() || '';
}

/* ---------- Çəkmə ---------- */
const line = (...p) => p.every(Boolean) ? `<path class="m" d="M${p.map(q => q.map(v => +v.toFixed(1)).join(' ')).join('L')}"/>` : '';
function body(q, fig, group) {
  const toe = q.t || (!fig.front && q.f[1] >= 88 && q.k[1] < q.f[1] - 10 && Math.abs(q.k[0] - q.f[0]) < 14 ? [q.f[0] + 7, 90.5] : null);
  return `<path class="g" d="M4 93h92"/>${fig.g(q)}<g class="${fig.front ? '' : 'far'}">${line(q.p, q.k2, q.f2)}${line(q.n, q.e2, q.a2)}</g>${line(q.n, q.p, q.k, q.f)}${toe ? line(q.f, toe) : ''}${line(q.n, q.e, q.a)}${q.x ? line(q.a, q.x) : ''}<circle class="H" cx="${q.h[0]}" cy="${q.h[1]}" r="6.5"/>${muscle(q, group, fig)}`;
}
const svg = (inner, label, cls = '') => `<svg class="fig ${cls}" viewBox="0 -10 100 106" ${label ? `role="img" aria-label="${label}"` : 'aria-hidden="true"'}>${inner}</svg>`;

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
export function between(fig, t) {
  const { s, e } = fig, q = {};
  for (const j of Object.keys(s)) q[j] = mid(s[j], e[j] || s[j], t);
  q.n = arc(s.p, s.n, e.p, e.n, q.p, t); q.h = arc(s.n, s.h, e.n, e.h, q.n, t);
  if (!t) return { ...s };
  if (t === 1) return { ...s, ...e };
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

export const thumb = id => svg(body(FIGURES[id].e || FIGURES[id].s, FIGURES[id], groupOf[id]), '', 'thumb');
export function visual(v) {
  const f = FIGURES[v.id], g = groupOf[v.id];
  if (!f.e) return `<div class="viz one">${svg(body(f.s, f, g), `${v.name}: düzgün vəziyyət`)}</div>`;
  return `<div class="viz"><button class="play" data-act="playfig" data-id="${v.id}" aria-label="${v.name}: hərəkəti dayandır və ya davam etdir" aria-pressed="true">${svg(body(f.s, f, g), '', 'anim')}<span>Dayandır</span></button>
    <div class="frames"><figure>${svg(body(f.s, f, g), `${v.name}: başlanğıc`)}<figcaption>1. Başlanğıc</figcaption></figure><figure>${svg(body(f.e, f, g), `${v.name}: son vəziyyət`)}<figcaption>2. Son vəziyyət</figcaption></figure></div></div>`;
}

/* ---------- Canlandırma: yalnız açıq və ekranda olan sxemlər ---------- */
const still = matchMedia('(prefers-reduced-motion: reduce)');
const ease = x => x < .5 ? 2 * x * x : 1 - (2 - 2 * x) ** 2 / 2;
export function phase(ms) { const c = ms % 4400; return c < 400 ? 0 : c < 2000 ? ease((c - 400) / 1600) : c < 2400 ? 1 : c < 4400 ? ease(1 - (c - 2400) / 2000) : 0; }
let running = false, last = 0;
function loop(now) {
  const list = [...document.querySelectorAll('.play[aria-pressed=true]')].filter(b => b.offsetParent);
  if (!list.length) { running = false; return; }
  if (now - last > 32) {
    last = now;
    for (const b of list) {
      const r = b.getBoundingClientRect();
      if (r.bottom < 0 || r.top > innerHeight) continue;
      const f = FIGURES[b.dataset.id];
      b.firstElementChild.innerHTML = body(between(f, phase(now)), f, groupOf[b.dataset.id]);
    }
  }
  requestAnimationFrame(loop);
}
export function wake(root) {
  if (still.matches) root.querySelectorAll('.play').forEach(b => { b.setAttribute('aria-pressed', 'false'); b.lastElementChild.textContent = 'Oynat'; });
  if (!running) { running = true; requestAnimationFrame(loop); }
}
export function toggle(b) {
  const on = b.getAttribute('aria-pressed') !== 'true';
  b.setAttribute('aria-pressed', on); b.lastElementChild.textContent = on ? 'Dayandır' : 'Oynat';
  if (on && !running) { running = true; requestAnimationFrame(loop); }
}
