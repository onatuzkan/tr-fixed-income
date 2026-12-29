// Olağandışı hareket kuralı: günlük değişim, son 250 iş gününün yüzde 98'inden büyükse ve en az 40 baz puansa işaretlenir. Aynı kural hem sayfada hem e-posta uyarısında kullanılır.
import { sabitVade, seri, VADELER, VG } from './veri.js'; import { yuzdelik } from './model.js';
export const PAY = .98, EN_AZ = 40;
const D = VADELER.map(([g, ad]) => { const s = sabitVade(g); return { ad, tur: 'getiri', d: s.map((p, i) => [p[0], i ? (p[1] - s[i - 1][1]) * 100 : null, p[1]]) }; });
D.push({ ad: 'TLREF', tur: 'faiz', d: seri('tlref').map((p, i, s) => [p[0], i ? (p[1] - s[i - 1][1]) * 100 : null, p[1]]) });
/** t gününde kuralı aşan göstergeler: [{ad, fark (bp), esik, deger}], büyükten küçüğe. */
export const olagandisi = t => D.map(x => { const i = x.d.findIndex(p => p[0] === t); if (i < 60) return null; const o = x.d.slice(Math.max(1, i - 250), i).map(p => Math.abs(p[1])), e = Math.max(EN_AZ, yuzdelik(o, PAY)), f = x.d[i][1]; return Math.abs(f) > e ? { ad: x.ad, fark: f, esik: e, deger: x.d[i][2] } : null; }).filter(Boolean).sort((a, b) => Math.abs(b.fark) - Math.abs(a.fark));
/** Son 12 ayın işaretli günleri, yeniden eskiye. */
export const GUNLER_O = () => VG.map(t => ({ t, l: olagandisi(t) })).filter(x => x.l.length).reverse();
