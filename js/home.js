// Ev versiyası: günün A və ya B məşqindəki hər hərəkətin evdə edilən qarşılığı.
// Hər sətir ən uyğun hərəkətdən başlayır. ":bar" turnik, ":dip" paralel qol tələb edir.
import { EXERCISES, WORKOUTS } from './plan.js';

export const HOME = {
  squat: ['squat/bw-squat', 'squat/pause-squat', 'squat/jump-squat'],
  bench: ['bench/pushup', 'bench/incline-pushup', 'bench/knee-pushup', 'bench/wide-pushup', 'bench/chest-dip:dip'],
  row: ['pulldown/chinup:bar', 'pulldown/band-pullup:bar', 'row/towel-row', 'lowback/superman'],
  rdl: ['rdl/bw-single-rdl', 'hipthrust/one-bridge', 'hipthrust/glute-bridge'],
  lateral: ['lateral/shoulder-tap', 'reardelt/prone-y', 'shoulder/pike-pushup'],
  pushdown: ['pushdown/bar-dip:dip', 'pushdown/diamond-pushup', 'pushdown/chair-dip'],
  plank: ['plank/plank', 'plank/side-plank', 'plank/hollow-hold', 'plank/bear-hold', 'plank/high-plank'],
  legpress: ['legpress/chair-bulgarian', 'legpress/bw-lunge', 'squat/pause-squat'],
  pulldown: ['pulldown/pullup:bar', 'pulldown/chinup:bar', 'pulldown/band-pullup:bar', 'pulldown/prone-pulldown', 'row/towel-row'],
  shoulder: ['shoulder/pike-pushup', 'lateral/shoulder-tap', 'reardelt/prone-y'],
  legcurl: ['legcurl/sliding-curl', 'hipthrust/one-bridge', 'hipthrust/glute-bridge', 'legcurl/nordic'],
  incline: ['incline/decline-pushup', 'bench/pushup', 'bench/incline-pushup'],
  curl: ['curl/towel-curl', 'curl/neg-chinup:bar'],
  crunch: ['crunch/knee-raise:bar', 'crunch/leg-raise:bar', 'crunch/reverse-crunch', 'crunch/floor-crunch', 'crunch/dead-bug', 'crunch/mountain-climber', 'oblique/bicycle'],
};
const parse = x => { const [path, need] = x.split(':'), [slot, id] = path.split('/'); return { slot, id, need, key: path }; };
export const homeOptions = (plan, gear = {}) => HOME[plan].map(parse).filter(o => !o.need || gear[o.need]);
// Seçilən hərəkət yadda qalır, aləti artıq yoxdursa, siyahının birincisinə qayıdır.
export function homeItem(plan, home = {}) { const list = homeOptions(plan, home); return { plan, ...(list.find(o => o.key === home.picks?.[plan]) || list[0]) }; }
export const homeWorkout = (letter, home) => WORKOUTS[letter].map(plan => homeItem(plan, home));

// Məşqə əlavə ediləndə yalnız evdə mümkün olanlar göstərilir.
const BAR = ['pullup', 'chinup', 'band-pullup', 'neg-chinup', 'knee-raise', 'leg-raise', 'inverted-row'], DIP = ['chest-dip', 'bar-dip'], GYM = ['ball-curl', 'spanish-squat', 'back-ext', 'ab-wheel'];
export const fitsHome = (v, gear = {}) => !!v.bw && !GYM.includes(v.id) && (gear.bar || !BAR.includes(v.id)) && (gear.dip || !DIP.includes(v.id));
export const cleanHome = h => {
  const out = { bar: h?.bar === true, dip: h?.dip === true, picks: {} };
  for (const plan of Object.keys(HOME)) if (HOME[plan].some(x => parse(x).key === h?.picks?.[plan])) out.picks[plan] = h.picks[plan];
  return out;
};
export const homeVariant = o => EXERCISES[o.slot].variants.find(v => v.id === o.id);
