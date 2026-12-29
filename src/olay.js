// Olay incelemesi: bir PPK kararı ya da duyuru gününün çevresinde eğri, TLREF ve kur ne yaptı?
import * as c from './calc.js'; import { gecelik, ort, yuzdelik } from './model.js';
import { V, BU, VG, sabitVade } from './veri.js';
import { faizAt, A, ayEkle } from './tahmin.js'; import { ton, konu } from './metin.js';
import { oncekiIsGunu, isGunu } from './takvim.js';
const son = (s, t) => s.findLast(p => p[0] <= t);
const sonraki = t => { do t++; while (!isGunu(t)); return t; };
/** s serisinin olaydan önceki iş gününden, olaydan g gün sonrasına değişimi. Henüz o güne gelinmediyse null. */
export function degisim(s, t, g, yuzde = false) {
  const b = g <= 1 ? sonraki(t) : t + g, a = son(s, oncekiIsGunu(t)), z = son(s, b); if (!a || !z || b > s.at(-1)[0] || t < s[0][0]) return null;
  return yuzde ? (z[1] / a[1] - 1) * 100 : (z[1] - a[1]) * 100;
}
/** Kısa faiz sinyali, baz puan: 3 ay getirisinin (geceliğe çevrilmiş) politika faizine farkı, 12 aylık ortancasından ne kadar sapıyor? Eksi: piyasa olağandan çok indirim fiyatlıyor. */
export const SINYAL = (() => { const s = sabitVade(91).map(([t, y]) => [t, (gecelik(y / 100) - faizAt(t)) * 100]), o = yuzdelik(s.map(x => x[1]), .5); return s.map(([t, x]) => [t, x - o]); })();
export const VADE4 = [[91, '3 ay'], [728, '2 yıl'], [1820, '5 yıl'], [2912, '8 yıl']];
/** Her toplantı: anket, eğri, karar, ton ve piyasa tepkisi tek kayıtta. */
export const DOSYA = V.haber.ppk.map(p => {
  const t = c.gun(p.tarih), once = faizAt(t), karar = faizAt(t + 4) ?? once, ay = +p.tarih.slice(8) >= 18 ? p.tarih.slice(0, 7) : ayEkle(p.tarih.slice(0, 7), -1);
  const x = k => A[k].find(q => q[0] === ay)?.[1] ?? null, ank = x('faiz1') == null ? null : { ay, ort: x('faiz1'), mod: x('faiz1Mod'), min: x('faiz1Min'), mak: x('faiz1Mak'), sap: x('faiz1Sap'), say: x('faiz1Say') };
  const q = SINYAL.findLast(z => z[0] < t), egri = q && t - q[0] < 6 ? q[1] : null;
  return { ...p, t, once, karar, ank, egri, ton: ton(p.metin), fark: Math.round((karar - once) * 100), surpriz: ank ? Math.round((karar - ank.mod) * 100) : null };
});
/** Bir günün getiri tepkisi: önceki iş gününden sonraki iş gününe, baz puan. */
export const tepki = (t, vade = 728, g = 1) => (t <= VG[0] ? null : degisim(sabitVade(vade), t, g));
/* Olağan iki iş günlük hareket: karşılaştırma ölçüsü */
const ol = {}; export const olagan = vade => ol[vade] ??= (() => { const s = sabitVade(vade); return yuzdelik(s.slice(2).map((p, i) => Math.abs(p[1] - s[i][1]) * 100), .5); })();
/** Duyuru günleri konu konu: aynı gündeki aynı konu bir kez sayılır. */
export const AKIS = [...V.haber.akis, ...V.dis.akis].map(x => ({ t: c.gun(x[0]), kurum: x[1], ad: x[2], url: x[3], konu: konu(x[2], x[1]) })).sort((a, b) => b.t - a.t);
export function benzer(ad) {
  const G = [...new Set([...AKIS.filter(x => x.konu[1] === ad).map(x => x.t), ...(ad === 'Faiz kararı' ? DOSYA.map(x => x.t) : ad === 'İhale' ? V.ihale.satir.map(r => c.gun(r[3])) : [])])].filter(t => t <= BU && tepki(t) != null).sort((a, b) => b - a);
  const T = G.map(t => ({ t, y: VADE4.map(([v]) => tepki(t, v)) })), oz = VADE4.map(([v], i) => { const l = T.map(x => x.y[i]).filter(x => x != null), m = l.length ? yuzdelik(l.map(Math.abs), .5) : null; return { artan: l.filter(x => x > 0).length, azalan: l.filter(x => x < 0).length, ortanca: m, kat: m == null ? null : m / olagan(v) }; });
  return { G: T, oz, n: G.length };
}
export const pearson = (a, b) => { const x = ort(a), y = ort(b), s = (p, q, u, w) => p.reduce((t, v, i) => t + (v - u) * (q[i] - w), 0); return s(a, b, x, y) / Math.sqrt(s(a, a, x, x) * s(b, b, y, y)); };
