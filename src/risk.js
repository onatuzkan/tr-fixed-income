// Portföy riski: geçmişteki günlük hareketler bugünkü portföye uygulanır (tarihsel benzetim) ve faiz duyarlılığı vadelere dağıtılır.
import * as c from './calc.js'; import * as p from './portfoy.js'; import { yuzdelik } from './model.js';
/** T yılın komşu iki düğüme doğrusal payı; uçların dışında tamamı uç düğüme gider. */
export function pay(T, D) { const w = D.map(() => 0); if (T <= D[0]) w[0] = 1; else if (T >= D.at(-1)) w[D.length - 1] = 1; else { const i = D.findIndex(x => x >= T), u = (T - D[i - 1]) / (D[i] - D[i - 1]); w[i] = u; w[i - 1] = 1 - u; } return w; }
/** Kıymetin DV01'ini nakit akışlarının vadesine göre düğümlere böler; toplamı tek sayılık DV01'e eşittir. */
export function vadeDV01(k, v, D, dv) {
  if (k.tur === 'degisken') return pay(.25, D).map(x => x * dv); if (!['sabit', 'iskontolu', 'tufe'].includes(k.tur) || k.y == null) return D.map(() => 0);
  const w = D.map(() => 0); let top = 0; for (const f of c.akimlar(k, v)) { const T = (f.t - v) / c.YIL, x = T * (f.kupon + f.ana) / (1 + k.y) ** T; top += x; pay(T, D).forEach((q, i) => { w[i] += q * x; }); } return w.map(x => x / top * dv);
}
/** Bir günün hareketinin birim değere etkisi. h: {dugum:[bp], reel(isin) → bp, fiyat(isin) → oran}. */
export function gunEtkisi(k, v, h, D, kuponF) {
  if (k.tur === 'altin' || k.tur === 'doviz') return k.kirli * (h.fiyat(k.isin) ?? 0); if (k.tur === 'ozel') return 0;
  if (k.tur === 'tufe') return p.sokluDeger(k, v, { reel: h.reel(k.isin) }, kuponF) - k.kirli;
  const T = k.tur === 'degisken' ? .25 : k.r.mac, x = pay(T, D).reduce((s, w, i) => s + w * h.dugum[i], 0); return p.sokluDeger(k, v, { par: x }, kuponF) - p.sokluDeger(k, v, {}, kuponF);
}
/** Kâr/zarar listesinden kayıp eşikleri (artı sayı kayıptır): VaR ve eşiğin ötesindeki günlerin ortalaması. */
export function kayip(L, guven) { const e = yuzdelik(L, 1 - guven), kuy = L.filter(x => x <= e); return { var: Math.max(0, -e), ortalama: Math.max(0, -kuy.reduce((a, b) => a + b, 0) / kuy.length), adet: kuy.length }; }
