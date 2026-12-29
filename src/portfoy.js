// Portföy hesabı: tek kıymetin değeri, faiz ve kur şokundaki değeri, beklenen nakit akışı.
import * as c from './calc.js';
/** TCMB değerinin ait olduğu nominal: altında 1 gram, dövizde 1.000 birim, diğerlerinde 100 TL. */
export const birim = k => (k.tur === 'altin' ? 1 : k.tur === 'doviz' || (k.tur === 'ozel' && k.kirli > 5000) ? 1000 : 100);
export const birimAd = k => (k.tur === 'altin' ? 'gram' : k.tur === 'doviz' ? k.para : 'TL');
/** Vadeye bağlı şok: paralel + eğim. Eğim 2 yılda sıfır, 8 yılda tam; kısa uçta ters işaretle en çok üçte biri. */
export const sokAt = (s, T) => ((s.par || 0) + (s.egim || 0) * Math.max(-1 / 3, Math.min(1, (T - 2) / 6))) / 1e4;
/** Şok sonrası birim değer. s: {par, egim, reel (bp), kur (%)}; kuponF: TLREF şokunu dönem kuponuna çeviren işlev. */
export function sokluDeger(k, v, s, kuponF) {
  if (k.tur === 'altin' || k.tur === 'doviz') return k.kirli * (1 + (s.kur || 0) / 100);
  if (k.tur === 'ozel') return k.kirli;
  if (k.tur === 'tufe') return k.y == null ? k.kirli : k.kirli * c.kirliFiyat(k, Math.max(-.9, k.y + (s.reel || 0) / 1e4), v) / c.kirliFiyat(k, k.y, v);
  if (k.tur === 'degisken') { const x = sokAt(s, .25), yb = Math.max(-.9, k.yp + x * (1 + k.yp)); return c.kirliFiyat({ ...k, sonra: kuponF(x, k) }, yb, v); }
  return c.kirliFiyat(k, Math.max(-.9, k.y + sokAt(s, k.r.mac)), v);
}
/** Alıştan bugüne toplam kazanç, birim değer başına. kuponlar: [{t, tutar}]; stopaj oran (0–1), fiyat farkı ve kuponun toplam kazancına uygulanır; E(t): fonlanan liranın büyümesi. */
export function toplamGetiri({ alis, v, fiyat, deger, kuponlar = [], stopaj = 0, E }) {
  const fark = deger - fiyat, kupon = kuponlar.reduce((s, x) => s + x.tutar, 0), brut = fark + kupon, vergi = stopaj * Math.max(0, brut), net = brut - vergi, gun = v - alis, donem = net / fiyat;
  const e0 = E?.(alis), e1 = E?.(v), fon = e0 && e1 ? fiyat * (e1 / e0 - 1) - kuponlar.reduce((s, x) => s + x.tutar * (e1 / E(x.t) - 1), 0) : null; // alınan kupon borcu azaltır
  return { fark, kupon, brut, vergi, net, gun, donem, yillik: gun >= 30 && donem > -1 ? (1 + donem) ** (c.YIL / gun) - 1 : null, fon, kalan: fon == null ? null : net - fon };
}
/** 1 baz puanlık değişimin birim değere etkisi (nominal faiz ya da TÜFE'ye endekslide reel faiz). */
export const dv01 = (k, v, kuponF) => { const a = k.tur === 'tufe' ? 'reel' : 'par'; return (sokluDeger(k, v, { [a]: -1 }, kuponF) - sokluDeger(k, v, { [a]: 1 }, kuponF)) / 2; };
/** Beklenen ödemeler: [{o, kupon, ana}] TL, N nominal için. endeks(t): TÜFE endeks oranı. */
export function odemeler(k, v, N, endeks) {
  if (k.tur === 'ozel') return [];
  const q = k.tur === 'altin' || k.tur === 'doviz' ? k.kirli / birim(k) / 100 : 1 / 100;
  return c.akimlar(k, v).map(f => { const e = k.tur === 'tufe' ? endeks(k, f.t) : 1; return { o: f.o, kupon: f.kupon * q * N * e, ana: f.ana * q * N * e }; });
}
