// TCMB masası: analitik bilançodan net rezerv, likidite ve pozisyonlar.
import { seri } from './veri.js'; import { iso } from './calc.js';
const harita = ad => new Map(seri(ad));
/** İki günlük serinin ortak günlerinde f(a, b). */
export const birles = (a, b, f) => { const B = harita(b); return seri(a).filter(p => B.has(p[0])).map(([t, v]) => [t, f(v, B.get(t))]); };
export const kurAt = t => seri('usd').findLast(p => p[0] <= t)?.[1];
/** Net uluslararası rezerv: dış varlıklar eksi toplam döviz yükümlülükleri, milyar $ (analitik bilanço, günün kuruyla). */
export const NET = birles('abDis', 'abDovYuk', (a, b) => a - b).map(([t, v]) => [t, v / kurAt(t)]);
export const BRUT = birles('rezAltin', 'rezDoviz', (a, b) => (a + b) / 1e3);
/** Ay sonu net rezerv ve yurt içi para karşılığı bütün swap ile vadeli pozisyonlar (IMF tablosu 2.2) düşülmüş hali. */
export const AYLIK = seri('dlVadeli').map(([t, v]) => { const s = iso(t).slice(0, 7), x = NET.findLast(p => iso(p[0]).slice(0, 7) === s); return x ? { t: x[0], net: x[1], turev: v / 1e3, haric: x[1] + v / 1e3 } : null; }).filter(Boolean);
/** Net fonlama, milyar TL: artı TCMB'nin piyasaya borç verdiği, eksi piyasadan çektiği para. */
export const LIK = seri('netFonlama').map(([t, v]) => [t, v / 1e3]);
export const at = (s, g = 0) => s.findLast(p => p[0] <= s.at(-1)[0] - g) ?? s[0];
export const fark = (s, g) => s.at(-1)[1] - at(s, g)[1];
