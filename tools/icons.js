// İkonları çəkir: mavi disk, qrif deşiyi. Kitabxana lazım deyil.
import { deflateSync, crc32 } from 'node:zlib';
import { mkdirSync, writeFileSync } from 'node:fs';

const BG = [21, 32, 43], BLUE = [28, 85, 184], WHITE = [238, 241, 244];
const colorAt = (x, y) => {
  const r = Math.hypot(x - 0.5, y - 0.5);
  if (r > 0.38) return BG;
  if (r > 0.335) return WHITE;
  if (r > 0.17) return BLUE;
  if (r > 0.075) return WHITE;
  return BG;
};
const chunk = (type, data) => {
  const body = Buffer.concat([Buffer.from(type), data]), out = Buffer.alloc(body.length + 8);
  out.writeUInt32BE(data.length); body.copy(out, 4); out.writeUInt32BE(crc32(body), body.length + 4);
  return out;
};
function png(n) {
  const raw = Buffer.alloc(n * (n * 3 + 1)), k = 4;
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
    const sum = [0, 0, 0];
    for (let a = 0; a < k; a++) for (let b = 0; b < k; b++) colorAt((x + (a + .5) / k) / n, (y + (b + .5) / k) / n).forEach((v, i) => { sum[i] += v; });
    sum.forEach((v, i) => { raw[y * (n * 3 + 1) + 1 + x * 3 + i] = Math.round(v / k / k); });
  }
  const head = Buffer.alloc(13); head.writeUInt32BE(n, 0); head.writeUInt32BE(n, 4); head[8] = 8; head[9] = 2;
  return Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), chunk('IHDR', head), chunk('IDAT', deflateSync(raw)), chunk('IEND', Buffer.alloc(0))]);
}
const dir = new URL('../icons/', import.meta.url);
mkdirSync(dir, { recursive: true });
for (const n of [180, 192, 512]) writeFileSync(new URL(`icon-${n}.png`, dir), png(n));
