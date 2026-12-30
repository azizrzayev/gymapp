// Nəticə kartı: 1080×1350 şəkil. Marşrut xəritəsiz, yalnız xətt kimi çəkilir.
import * as E from './engine.js';
import * as G from './geo.js';
import { km, clock, pace, fmt, dateText, streak, variantName, shareFile } from './ui.js';

export async function saveCard(s) {
  const css = getComputedStyle(document.documentElement), col = n => css.getPropertyValue(n).trim();
  const c = document.createElement('canvas'); c.width = 1080; c.height = 1350;
  const x = c.getContext('2d'), font = (size, w = 700) => { x.font = `${w} ${size}px ui-rounded, system-ui, sans-serif`; };
  const text = (t, X, Y, size, color = '--ink', w = 700) => { font(size, w); x.fillStyle = col(color); x.fillText(t, X, Y); };
  x.fillStyle = col('--bg'); x.fillRect(0, 0, 1080, 1350);
  x.fillStyle = col('--card'); x.beginPath(); x.arc(860, 330, 420, 0, 7); x.fill();
  const strength = s.type === 'strength';
  text(strength ? `Məşq ${s.letter}` : G.KINDS[s.kind]?.name || 'Kardio', 80, 170, 84);
  text(dateText(s.date), 80, 235, 40, '--soft', 500);
  const main = strength ? [fmt(E.volumeOf(s), 0), 'kq ümumi həcm'] : s.dist ? [km(s.dist), 'km'] : [clock(s.sec || s.minutes * 60), 'vaxt'];
  text(main[0], 80, 520, 190); text(main[1], 86, 590, 44, '--soft', 500);
  const facts = [[`${s.minutes} dəq`, 'müddət']];
  if (strength) facts.push([String(s.items.reduce((n, i) => n + i.sets.length, 0)), 'set']);
  else if (s.dist) facts.push([pace(s.sec, s.dist), 'dəq/km']);
  if (s.kcal) facts.push([fmt(s.kcal, 0), 'kkal']);
  facts.forEach(([a, b], i) => { text(a, 80 + i * 320, 730, 68); text(b, 80 + i * 320, 780, 36, '--soft', 500); });
  if (!strength && s.pts?.some(Boolean)) {
    const l = G.layout(s.pts, 920, 330, 20);
    x.save(); x.translate(80, 830); x.strokeStyle = col('--cardio'); x.lineWidth = 12; x.lineCap = x.lineJoin = 'round'; x.stroke(new Path2D(l.d)); x.restore();
  } else if (strength) {
    s.items.slice(0, 5).forEach((it, i) => {
      const top = it.sets.reduce((a, b) => b.w > a.w ? b : a);
      let name = variantName(it); font(40, 500);
      while (x.measureText(name).width > 640) name = name.slice(0, -2);
      text(name, 80, 880 + i * 66, 40, '--ink', 500);
      text(top.w ? `${fmt(top.w, 2)}×${top.r}` : `${top.r}`, 800, 880 + i * 66, 42, '--strength');
    });
  }
  text(`${streak().count} gün seriya`, 80, 1270, 52, '--streak');
  const blob = await new Promise(r => c.toBlob(r, 'image/png'));
  await shareFile(new File([blob], `gym-${s.date}.png`, { type: 'image/png' }));
}
