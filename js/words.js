// Günün sözləri. tone: calm (sakit) və ya hard (sərt).
export const WORDS = {
  streak: { tag: '#Fokus', list: [
    ['calm', 'Zənciri uzatmaq üçün möcüzə yox, bugünkü planı bağlamaq bəsdir.'],
    ['calm', 'Dünənki iş artıq bazadır; bu gün üstünə qoy.'],
    ['calm', 'Bugünkü temp səndədir.'],
    ['calm', 'Kiçik addım da irəliyə atılır.'],
    ['hard', 'Həvəs gəlib-gedir, plan qalır.'],
    ['hard', 'Bəhanə qısa çəkir, nəticə uzun.'],
    ['hard', 'Zəncir özü uzanmır. Növbəti halqa bugündür.'],
  ] },
  cardio: { tag: '#Ritm', list: [
    ['calm', 'İlk kilometr bəhanədir, üçüncü kilometr ritm.'],
    ['calm', 'Yoxuş nəfəs alır, amma temp xarakter saxlayır.'],
    ['calm', 'Danışa bildiyin temp səni uzağa aparır.'],
    ['hard', 'Yol qısalmır, sən uzanırsan.'],
    ['hard', 'Ayaqqabını bağla. Qalanı yolda həll olunur.'],
    ['hard', 'Temp düşəndə dayanma, addımını qısalt.'],
  ] },
  strength: { tag: '#Güc', list: [
    ['calm', 'Çəki ağırlaşdıqca diqqət sadələşir.'],
    ['calm', 'Təmiz təkrar ağır təkrardan qabaqdır.'],
    ['calm', 'Çəkini yavaş endir, nəticə tez qalxar.'],
    ['hard', 'Son təkrar sənin əsl səviyyəndir.'],
    ['hard', 'Ştanq səni tanımır. Tanış ol.'],
    ['hard', 'Keçən dəfəki rəqəm bugünkü başlanğıcdır.'],
  ] },
  back: { tag: '#Qayıdış', list: [
    ['calm', 'Fasilə sıfır demək deyil — tək setlə yenə oyundasan.'],
    ['calm', 'Buraxdığın gün keçdi. Bu gün hələ səninkidir.'],
    ['hard', 'Yenidən başlamaq da məşqdir. Başla.'],
    ['hard', 'Dünəni düzəltmək olmur, bu günü olur.'],
  ] },
  rest: { tag: '#Bərpa', list: [
    ['calm', 'Əzələ zalda yorulur, istirahətdə böyüyür.'],
    ['calm', 'Bu gün yavaşlamaq planın içindədir.'],
    ['hard', 'İstirahət də tapşırıqdır. Onu da tam yerinə yetir.'],
    ['hard', 'Yaxşı yat. Sabahkı çəki bunu hiss edəcək.'],
  ] },
};
export function pickWord(theme, tone, dayNumber) {
  const { tag, list } = WORDS[theme], fit = list.filter(([t]) => t === tone);
  return { tag, text: fit[((dayNumber % fit.length) + fit.length) % fit.length][1] };
}
