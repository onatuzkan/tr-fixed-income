// Sinyal karnesi: "ucuz" denen tahviller sonra gerçekten daha çok kazandırdı mı? Her gün yalnız o gün bilinen fiyatlarla sınanır.
import * as g from './goreli.js';
const ort = l => l.reduce((a, b) => a + b, 0) / l.length;
export const tDeger = l => { if (l.length < 3) return null; const o = ort(l), s = Math.sqrt(l.reduce((a, x) => a + (x - o) ** 2, 0) / (l.length - 1)); return s ? o / (s / Math.sqrt(l.length)) : null; };
/** Sinyali büyükten küçüğe sıralayıp üst ve alt üçte biri ayırır. */
export function uclar(L) { const s = [...L].sort((a, b) => b.x - a.x), m = Math.floor(s.length / 3); return m < 3 ? null : { ucuz: s.slice(0, m), pahali: s.slice(-m) }; }
/** Kıymet: {isin, itfa, ...}; gunler: gün listesi; fiyat(isin, i) → değer ya da null; kupon(isin, a, b) → aradaki kuponların toplamı. */
export function karne({ K, gunler, fiyat, kupon, adim = 5, enAz = 182, enAzGecmis = 12 }) {
  const N = gunler.length, F = {}, gec = {}, uy = i => K.filter(k => k.itfa - gunler[i] > 30 && fiyat(k.isin, i)), egri = i => { if (i in F) return F[i]; const l = uy(i).map(k => ({ P: fiyat(k.isin, i), akim: g.akimYil(k, gunler[i]) })); return F[i] = l.length >= 10 ? g.enIyi(l) : null; };
  const G = []; for (let i = 0; i < N; i += adim) { const E = egri(i); if (!E) continue; const L = [];
    for (const k of uy(i)) { if (k.itfa - gunler[i] <= enAz) continue; const s = g.sapma(k, fiyat(k.isin, i), gunler[i], E), h = gec[k.isin] ??= [], o = h.length ? ort(h) : 0, sd = h.length >= enAzGecmis ? Math.sqrt(ort(h.map(x => (x - o) ** 2))) : 0; L.push({ k, s, z: sd > 1 ? (s - o) / sd : null }); h.push(s); }
    G.push({ i, L }); }
  const dene = (sinyal, h) => { const R = []; for (const { i, L } of G) { const j = gunler.findIndex(t => t >= gunler[i] + h); if (j < 0) break; const A = egri(i), B = egri(j); if (!B) continue;
      const l = L.filter(x => x[sinyal] != null && fiyat(x.k.isin, j)).map(({ k, ...x }) => { const p = fiyat(k.isin, i), q = fiyat(k.isin, j), u = kupon(k.isin, gunler[i], gunler[j]), r = (q + u) / p - 1; return { isin: k.isin, x: x[sinyal], r, e: r - ((B.fiyat(g.akimYil(k, gunler[j])) + u) / A.fiyat(g.akimYil(k, gunler[i])) - 1) }; });
      const c = uclar(l); if (!c) continue; const f = a => ort(c.ucuz.map(x => x[a])) - ort(c.pahali.map(x => x[a])); R.push({ i, t: gunler[i], son: gunler[j], adet: c.ucuz.length, ucuz: ort(c.ucuz.map(x => x.r)), pahali: ort(c.pahali.map(x => x.r)), ham: f('r'), net: f('e') }); }
    const bag = []; for (const r of R) if (!bag.length || r.t >= bag.at(-1).son) bag.push(r);
    const oz = a => ({ ort: R.length ? ort(R.map(r => r[a])) : null, pay: R.length ? R.filter(r => r[a] > 0).length / R.length : null, bagOrt: bag.length ? ort(bag.map(r => r[a])) : null, bagArti: bag.filter(r => r[a] > 0).length, t: tDeger(bag.map(r => r[a])) }); return { sinyal, h, R, bag, ham: oz('ham'), net: oz('net') }; };
  return { gun: G.length, sonuc: [['s', 30], ['s', 91], ['z', 30], ['z', 91]].map(a => dene(...a)) };
}
