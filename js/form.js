// Düzgün forma və ən çox edilən səhvlər (hərəkət növü üzrə). Hərəkətin öz izahı exercises.js-dəki "tip"-dir.
import { CUES, GROUPS } from './plan.js';
import { EXERCISES } from './exercises.js';
import { visual } from './view3d.js';

const MISTAKES = {
  squat: ['Dizlər içəri yığılır', 'Bel yumrulanır, daban qalxır'], bench: ['Dirsəklər 90° yana açılır', 'Çəkini sinədən sıçradırsan'],
  row: ['Gövdəni geri ataraq dartırsan', 'Çiyin qulağa qalxır'], rdl: ['Bel yumrulanır', 'Əyilmək yerinə dizi çox bükürsən'],
  lateral: ['Gövdəni yelləyirsən', 'Çiyni qulağa qaldırırsan'], pushdown: ['Dirsək yerindən tərpənir', 'Gövdə ilə kömək edirsən'],
  plank: ['Çanaq aşağı düşür və ya çox qalxır', 'Nəfəsi saxlayırsan'], legpress: ['Çanaq oturacaqdan qalxır', 'Dizləri sərt kilidləyirsən'],
  pulldown: ['Çox arxaya yatırsan', 'Yarımçıq dartırsan, qol tam açılmır'], shoulder: ['Beli arxaya əyirsən', 'Dirsəklər çox arxada qalır'],
  legcurl: ['Çanaq qalxır', 'Geri qayıdışı buraxırsan, nəzarət yoxdur'], incline: ['Çanaq skamyadan qalxır', 'Dirsəklər 90° yana açılır'],
  curl: ['Dirsək irəli qaçır', 'Beli yelləyib qaldırırsan'], crunch: ['Boyundan dartırsan', 'Tələsirsən, hərəkəti inersiya edir'],
  lunge: ['Diz içəri qaçır', 'Addım çox qısadır, öndəki daban qalxır'], legext: ['Çəkini atırsan', 'Tez buraxırsan, yük dizə düşür'],
  hipthrust: ['Yuxarıda beli əyirsən', 'Ayaq barmağı ilə itələyirsən'], hipside: ['Gövdəni yana əyirsən', 'Çəki çoxdur, yol qısalır'],
  calf: ['Sıçrayaraq edirsən', 'Aşağıda tam enmirsən'], fly: ['Dirsəyi büküb sıxmaya çevirirsən', 'Çiyni çox arxaya aparırsan'],
  pullover: ['Dirsəyi bükürsən', 'Bel çox əyilir'], shrug: ['Çiyni fırladırsan', 'Qolu bükürsən'],
  reardelt: ['Çəki çoxdur, kürək trapesiya ilə dartır', 'Gövdəni yelləyirsən'], frontraise: ['Beli arxaya atırsan', 'Göz səviyyəsindən çox yuxarı qaldırırsan'],
  forearm: ['Said yerindən tərpənir', 'Çəki çoxdur, bilək ağrıyır'], oblique: ['Tələsirsən, hərəkəti inersiya edir', 'Beli hədsiz əyirsən'],
  deadlift: ['Bel yumrulanır', 'Ştanq və ya çəki bədəndən uzaqlaşır'], lowback: ['Yuxarıda beli arxaya qatlayırsan', 'Tez və sərt qalxırsan'],
};
// Çanağın və ya gövdənin rolu fərqli olan hərəkətlər.
const OWN = {
  'side-plank': ['Çanaq aşağı düşür', 'Çiyin dirsəkdən irəli qaçır'], 'hollow-hold': ['Bel yerdən ayrılır', 'Nəfəsi saxlayırsan'], 'bear-hold': ['Çanaq çox qalxır', 'Dizlər çox yuxarıdadır'],
  pushup: ['Bel çökür', 'Dirsəklər 90° yana açılır'], 'knee-pushup': ['Çanaq arxada qalır', 'Dirsəklər 90° yana açılır'], 'decline-pushup': ['Bel çökür', 'Baş aşağı sallanır'], 'pike-pushup': ['Çanaq aşağı düşür', 'Dirsəklər yana açılır'],
  'chest-dip': ['Çiyin çox aşağı düşür', 'Yellənirsən'], 'diamond-pushup': ['Bel çökür', 'Dirsəklər yana açılır'], pullup: ['Yellənirsən', 'Aşağıda tam açılmırsan'], chinup: ['Yellənirsən', 'Aşağıda tam açılmırsan'], 'band-pullup': ['Rezinlə sıçrayırsan', 'Aşağıda tam açılmırsan'],
  'inverted-row': ['Çanaq aşağı düşür', 'Çiyin qulağa qalxır'], nordic: ['Çanaqdan bükülürsən', 'Birdən yıxılırsan, eniş nəzarətsizdir'], 'ball-curl': ['Çanaq aşağı düşür', 'Top yana qaçır'],
  'ab-wheel': ['Bel çökür', 'Çox uzağa gedirsən'], 'dead-bug': ['Bel yerdən ayrılır', 'Tələsirsən'], 'reverse-crunch': ['Ayağı atıb qalxırsan', 'Bel sərt enir'], 'knee-raise': ['Yellənirsən', 'Yalnız ayaq qalxır, çanaq bükülmür'], 'leg-raise': ['Yellənirsən', 'Ayağı buraxıb salırsan'],
  'kb-swing': ['Qolla qaldırırsan', 'Bel yumrulanır'], 'cable-kickback': ['Beli əyirsən', 'Ayağı atırsan'], 'cable-pullthrough': ['Qolla dartırsan', 'Bel yumrulanır'], 'back-machine': ['Çox sərt arxaya gedirsən', 'Çəki çoxdur'],
  'bird-dog': ['Bel çökür', 'Çanaq yana dönür'], superman: ['Boynu arxaya qatlayırsan', 'Tez və sərt qalxırsan'], stepup: ['Aşağıdakı ayaqla təkan verirsən', 'Diz içəri qaçır'],
  'upright-row': ['Dirsəyi çiyindən yuxarı qaldırırsan', 'Tutuş çox dardır'], 'close-bench': ['Dirsəklər yana açılır', 'Çox dar tutursan, bilək ağrıyır'], clamshell: ['Çanaq arxaya fırlanır', 'Dabanlar ayrılır'],
  'jump-squat': ['Sərt, düz dizlə enirsən', 'Yorğun olanda da sıçrayırsan'], 'incline-pushup': ['Bel çökür', 'Dayaq sürüşür, stul divara söykənməyib'], 'wide-pushup': ['Bel çökür', 'Əlləri çox geniş qoyursan'],
  'towel-row': ['Kürək yumrulanır', 'Ayaqla müqavimət vermirsən, hərəkət boş qalır'], 'bw-single-rdl': ['Çanaq yana dönür', 'Bel yumrulanır'], 'shoulder-tap': ['Çanaq yana yellənir', 'Tələsirsən'],
  'bar-dip': ['Çox aşağı düşürsən, çiyin irəli qaçır', 'Yellənirsən'], 'chair-dip': ['Çanaq stuldan uzaqlaşır', 'Çiyin çox aşağı düşür'], 'chair-bulgarian': ['Diz içəri qaçır', 'Arxa ayaqla itələyirsən'], 'bw-lunge': ['Diz içəri qaçır', 'Addım çox qısadır'],
  'prone-pulldown': ['Boynu arxaya qatlayırsan', 'Kürəkləri sıxmadan qolu tərpədirsən'], 'sliding-curl': ['Çanaq aşağı düşür', 'Dabanı birdən buraxırsan'], 'towel-curl': ['Dirsək yerindən tərpənir', 'Ayağın öz gücü ilə qalxır'], 'neg-chinup': ['Birdən aşağı düşürsən', 'Çiyin qulağa qalxır'], 'mountain-climber': ['Çanaq yuxarı qalxır', 'Əllər çiyindən irəli qalır'], 'prone-y': ['Boynu arxaya qatlayırsan', 'Çiyin qulağa qalxır'],
  pallof: ['Gövdə bloka tərəf dönür', 'Çiyin qalxır'], 'side-bend': ['İrəli və ya arxaya əyilirsən', 'İki əldə birdən çəki tutursan'],
};
const CUE_SKIP = new Set(['jump-squat', 'towel-row', 'prone-pulldown', 'side-plank', 'hollow-hold', 'bear-hold', 'high-plank', 'kb-swing', 'cable-lateral']);

// Vizual yalnız açılanda çəkilir ki, 156 sxem ekranı ağırlaşdırmasın.
export const formSlot = (slot, id) => `<div data-form="${slot}/${id}"></div>`;
function formHtml(slot, id) {
  const ex = EXERCISES[slot], v = ex.variants.find(x => x.id === id);
  const good = [...new Set([v.tip, ...(ex.timed || CUE_SKIP.has(id) || (v.bw && ex.cue === 'tempo') ? [] : [CUES[ex.cue]]), ex.timed ? 'Rahat nəfəs al, forma pozulanda dayan.' : v.bw ? 'Geri qayıdışı 2–3 saniyəyə nəzarətlə et.' : id === 'kb-swing' ? 'Hərəkət sürətlidir, amma bel düz qalır.' : CUES.tempo])];
  const li = (list, cls, mark) => `<ul class="form ${cls}">${list.map(x => `<li><b aria-hidden="true">${mark}</b><span>${x}</span></li>`).join('')}</ul>`;
  return `${visual(v)}<p class="works"><i></i>İşləyən əsas əzələ: ${id === 'adduction' ? 'iç bud' : GROUPS[ex.group].toLowerCase()}</p><h4>Düzgün forma</h4>${li(good, 'good', '✓')}<h4>Bunlardan qaç</h4>${li(OWN[id] || MISTAKES[slot], 'bad', '×')}`;
}
export function fillForms(root) {
  root.querySelectorAll('[data-form]:empty').forEach(el => { el.innerHTML = formHtml(...el.dataset.form.split('/')); });
}
export { MISTAKES, OWN };
