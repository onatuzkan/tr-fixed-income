// Beklenti modelinin veri bağlantısı: anket, eğri ve geçmiş hatalar burada birleşir.
import { dibsStopaj, alimGunu } from './vergi.js';
import * as c from './calc.js'; import * as m from './model.js';
import { V, v0, PM, PPK, REPO, TUFE, seri, sabitVade, egriGun, GUNLER, VADELER, son, BU } from './veri.js';
export const B = V.beklenti, A = Object.fromEntries(Object.entries(B.anket).map(([k, x]) => [k, x.v])), sonA = k => A[k].at(-1)[1], ANKET_AY = A.faiz1.at(-1)[0];
export const ayGun = (a, g = 1) => c.gun(`${a}-${String(g).padStart(2, '0')}`);
export const ayEkle = (a, k) => { const [y, q] = a.split('-').map(Number), t = y * 12 + q - 1 + k; return `${Math.floor(t / 12)}-${String(t % 12 + 1).padStart(2, '0')}`; };
export const faizAt = t => REPO.findLast(p => p[0] <= t)?.[1];
export const TOPLANTI = PPK.map(c.gun).filter(t => t > BU);
export const FARK0 = +(PM.tlref.deger - PM.politika.faiz).toFixed(2);

/* ---- Karne: anketin geçmiş hataları ---- */
const sonAy = c.iso(BU).slice(0, 7), T = Object.fromEntries(seri('tufe').map(([t, v]) => [c.iso(t).slice(0, 7), v])), yil = a => (T[a] && T[ayEkle(a, -12)] ? (T[a] / T[ayEkle(a, -12)] - 1) * 100 : null);
const olc = l => ({ n: l.length, hata: m.kok(l.map(x => x.anket - x.oldu)), sapma: m.ort(l.map(x => x.anket - x.oldu)), naif: m.kok(l.map(x => x.naif - x.oldu)) });
export const KARNE = {
  faiz12: A.faiz12.filter(([a]) => ayEkle(a, 12) <= sonAy).map(([a, v]) => ({ ay: a, hedef: ayEkle(a, 12), anket: v, oldu: faizAt(Math.min(BU, ayGun(ayEkle(a, 12), 28))), naif: faizAt(ayGun(a, 20)) })),
  tufe12: A.tufe12.filter(([a]) => yil(ayEkle(a, 12)) != null && yil(ayEkle(a, -1)) != null).map(([a, v]) => ({ ay: a, hedef: ayEkle(a, 12), anket: v, oldu: yil(ayEkle(a, 12)), naif: yil(ayEkle(a, -1)) })),
  tufe24: A.tufe24.filter(([a]) => yil(ayEkle(a, 24)) != null && yil(ayEkle(a, -1)) != null).map(([a, v]) => ({ ay: a, hedef: ayEkle(a, 24), anket: v, oldu: yil(ayEkle(a, 24)), naif: yil(ayEkle(a, -1)) })),
};
export const YAKIN = ayEkle(sonAy, -36); // yakın dönem: son üç yılda yapılan tahminler
export const HATA = Object.fromEntries(Object.entries(KARNE).map(([k, l]) => [k, { tum: olc(l), yakin: olc(l.filter(x => x.ay >= YAKIN)) }]));
/** Her toplantıdan önceki son anket ile karar. Anket ay ortasında yayımlandığından ayın 18'inden önceki toplantıda bir önceki ayın anketi geçerlidir. */
export const ISABET = V.haber.ppk.map(p => { const t = c.gun(p.tarih), a = +p.tarih.slice(8) >= 18 ? p.tarih.slice(0, 7) : ayEkle(p.tarih.slice(0, 7), -1), x = A.faiz1Mod.find(q => q[0] === a); if (!x) return null; const once = faizAt(t), karar = faizAt(t + 4) ?? once; return { t, anketAy: a, once, anket: x[1], karar, yon: Math.sign(x[1] - once), oldu: Math.sign(karar - once) }; }).filter(Boolean);
export const SIRADAKI = (() => { const mod = A.faiz1Mod.at(-1)[1], cari = PM.politika.faiz, y = Math.sign(mod - cari), ben = ISABET.filter(x => x.yon === y), tut = ben.filter(x => x.oldu === y).length, o = m.yonOlasilik(tut, ben.length), P = { [-1]: o.diger / 2, 0: o.diger / 2, 1: o.diger / 2 }; P[y] = o.beklenen; return { mod, yon: y, tutan: tut, toplam: ben.length, P }; })();

/* ---- Faiz yolu ve eğri ---- */
export const UZUN = +(sonA('tufe60') + sonA('faiz24') - sonA('tufe24')).toFixed(1); // 5 yıl sonrası TÜFE beklentisi + anketin 24 ay sonrası için ima ettiği reel faiz
const sp = +(-HATA.faiz12.yakin.sapma).toFixed(1), F = PM.politika.faiz, an = { m1: sonA('faiz1'), m2: sonA('faiz2'), m3: sonA('faiz3'), y1: sonA('faiz12'), y2: sonA('faiz24'), uz: UZUN, prim: 0 }, yv = (o, k) => Object.fromEntries(Object.entries(o).map(([a, v]) => [a, +Math.max(1, v + k(a)).toFixed(2)]));
export const HAZIR = {
  anket: ['Anket', an, 'TCMB Piyasa Katılımcıları Anketi'],
  duzeltme: ['Anket, geçmiş hata düzeltmeli', { ...yv(an, a => ({ m1: 0, m2: sp * .15, m3: sp * .3, y1: sp, y2: sp, uz: sp / 2, prim: 0 }[a])), prim: 0 }, `Anket son üç yılda 12 ay sonrası faizi ortalama ${Math.abs(sp).toFixed(1).replace('.', ',')} puan ${sp > 0 ? 'düşük' : 'yüksek'} tahmin etti; yol o kadar kaydırılır`],
  sabit: ['Faiz bir yıl değişmez', { m1: F, m2: F, m3: F, y1: F, y2: +((F + an.y2) / 2).toFixed(2), uz: UZUN, prim: 0 }, 'Politika faizi 12 ay bugünkü düzeyde'],
  hizli: ['Hızlı indirim', { m1: F - 1, m2: F - 3, m3: F - 5, y1: +(an.y1 - 2 * sonA('faiz12Sap')).toFixed(2), y2: +(an.y2 - 4).toFixed(2), uz: +(UZUN - 2).toFixed(1), prim: 0 }, 'Anketten iki standart sapma daha düşük 12 ay sonrası faiz'],
  sok: ['Faiz artışı', { m1: F + 2, m2: F + 5, m3: F + 6, y1: F + 4, y2: +(an.y2 + 8).toFixed(2), uz: UZUN + 3, prim: 200 }, 'Yılın ilk toplantılarında 600 baz puan artış, vade primi +200 bp'],
};
const ayG = a => Math.round(a * 365 / 12);
const yolKur = d => { const t = TOPLANTI.slice(0, 3).map(x => x - v0); return m.politikaYolu(F, [...['m1', 'm2', 'm3'].map((k, i) => ({ t: t[i] ?? 60 * (i + 1), p: d[k], adim: true })), { t: ayG(12), p: d.y1 }, { t: ayG(24), p: d.y2 }, { t: ayG(60), p: d.uz }].filter((x, i, l) => !i || x.t > l[i - 1].t)); };
/** Vade primi, bugünkü eğri ile anket yolu arasındaki farktır. Senaryo faiz yolunu değiştirir, prim (ve seçilen ek) sabit kalır. */
export function modelKur(d) {
  const fs = ayG(d.fark ?? 3), fark = g => (g < fs ? FARK0 * (1 - g / fs) : 0), yol = yolKur(d), C = m.birikim(yol, fark, 4400), A0 = m.birikim(yolKur(an), fark, 4400), e = egriGun(GUNLER.length - 1), son = e.son - v0, spot = T => e.spot(v0 + Math.max(7, Math.min(son, T)));
  const prim = T => Math.log(1 + spot(T)) - A0[T] / T * c.YIL, bek = (h, T) => (C[h + T] - C[h]) / T * c.YIL;
  return { yol, fark, C, spot, son, prim, bek, yeni: (h, T) => { const q = Math.max(1, Math.round(T)); return Math.exp(bek(h, q) + prim(q)) - 1 + (d.prim || 0) / 1e4; } };
}
/** Toplantılar arasındaki dönem için eğrinin ima ettiği gecelik basit faiz. */
export const IMA = (() => { const e = egriGun(GUNLER.length - 1), D = [v0, ...TOPLANTI.filter(t => t > v0).slice(0, 9)]; return D.slice(0, -1).map((a, i) => ({ a, b: D[i + 1], r: m.gecelik(e.forward(a, D[i + 1])) })); })();

/* ---- Enflasyon ---- */
const g = seri('tufe').map(p => p[1]), sonT = c.iso(seri('tufe').at(-1)[0]).slice(0, 7), fk = (a, b) => (+b.slice(0, 4) - +a.slice(0, 4)) * 12 + +b.slice(5) - +a.slice(5);
export function enfYol(ek = 0) { // ek: 4. aydan itibaren her ay eklenen sapma, puan
  const bas = fk(sonT, ANKET_AY), ilk = [0, 1, 2].filter(i => bas + i >= 1).map(i => sonA('tufeAy' + i)), gec = g.slice(-13);
  const ay = m.aylikDoldur(gec, ilk, [[bas + 12, sonA('tufe12')], [bas + 24, sonA('tufe24')]]).map((x, i) => (i >= ilk.length ? x + ek : x));
  return m.tufePatika(gec, ay).map((x, i) => ({ ...x, ay: ayEkle(sonT, i + 1), aylik: ay[i], anket: i < ilk.length }));
}

/* ---- Eğri belirsizliği: son 12 ayın günlük değişimleri ---- */
const TN = VADELER.map(v => v[0]), DZ = TN.map(v => sabitVade(v).map(p => p[1]));
export const KOV = m.kovaryans(DZ), FAKTOR = m.ozdeger(KOV), CHOL = m.cholesky(KOV);
/** h gün sonrası için v vadesinde bir standart sapma, puan */
export const sapma = (i, h) => Math.sqrt(KOV[i][i] * h * 252 / 365);
/** Eğri tahmin yarışı: h iş günü sonrası için forward ve değişmez varsayımının hatası. */
export function yaris(h) { return [2, 3, 5, 7].map(j => { const T = TN[j], f = [], s = []; for (let i = 0; i + h < GUNLER.length; i += 3) { const e = egriGun(i), a = GUNLER[i], b = GUNLER[i + h]; if (b + T > e.son) continue; const o = egriGun(i + h).spot(b + T) * 100; f.push(e.forward(b, b + T) * 100 - o); s.push(e.spot(a + T) * 100 - o); } return { ad: VADELER[j][1], n: f.length, forward: m.kok(f), sabit: m.kok(s) }; }); }

/* ---- Ürün simülasyonu ----
   Eğri şoku: son 12 ayın günlük kovaryansından, ufka göre ölçeklenmiş ortak normal çekiliş. Kısa faiz şoku 3 aylık vadenin şokudur ve ufka kadar doğrusal birikir.
   Enflasyon şoku: anketin yakın dönem hatası, faiz şokundan bağımsız. TÜFE'ye endekslide reel getiri sabittir. */
export function urunler(d, ay, sabit, tufe, N = 2000) {
  const h = Math.round(ay * 364 / 12), M = modelKur(d), rn = m.rasgele(11), st = PM.mevduat.stopaj / 100, sd = dibsStopaj(alimGunu(BU)).oran / 100, net = x => x - Math.max(0, x - 1) * sd, P = enfYol(d.enfEk || 0), i0 = Math.max(0, P.findIndex(x => x.ay === sonAy)), E = structuredClone(TUFE);
  for (const x of P) (E[+x.ay.slice(0, 4)] ??= [])[+x.ay.slice(5) - 1] = x.endeks;
  const enf = P[i0 + ay].endeks / P[i0].endeks, ref = c.refEndeks(E, v0 + h) / c.refEndeks(E, v0), sE = HATA.tufe12.yakin.hata / 100 * ay / 12, kisa = 1 / (1 + M.spot(91));
  const ara = (z, T) => { const i = TN.findIndex(x => x >= T); return i < 0 ? z.at(-1) : !i ? z[0] : z[i - 1] + (z[i] - z[i - 1]) * (T - TN[i - 1]) / (TN[i] - TN[i - 1]); };
  const K = sabit.map(k => { const ak = c.akimlar(k, v0).map(f => [f.t - v0, f.kupon + f.ana]), z = m.zFark(ak, M.spot, k.kirli); return { k, z, once: ak.filter(f => f[0] <= h).reduce((s, [t, a]) => s + a * Math.exp(M.C[h] - M.C[t]), 0), sonra: ak.filter(f => f[0] > h).map(([t, a]) => [t - h, a, M.yeni(h, t - h)]) }; });
  const bir = (z, ze) => { const k3 = z[0] / 100 * kisa, o = {}; K.forEach((x, i) => { o['k' + i] = (x.once + x.sonra.reduce((s, [T, a, y]) => s + a * (1 + Math.max(.01, y + ara(z, T) / 100)) ** (-T / c.YIL) * Math.exp(-x.z * T / c.YIL), 0)) / x.k.kirli; o['k' + i] = net(o['k' + i]); });
    o.tlref = Math.exp(Math.max(0, M.C[h] + k3 / 2 * h / c.YIL)); let w = 1; for (let g = 0; g < h; g += 92) w *= 1 + Math.max(0, (PM.mevduat.brut + M.yol(g) - F) / 100 + k3 * g / h) * (1 - st) * Math.min(92, h - g) / 365; o.mev = w;
    o.enf = enf + ze * sE; o.tufe = (1 + tufe.y) ** (h / c.YIL) * (ref + ze * sE * Math.max(0, ay - 2.5) / ay); o.tufe = net(o.tufe); return o; };
  const kk = Math.sqrt(h * 252 / 365), S = []; for (let s = 0; s < N; s++) { const e = TN.map(rn), z = CHOL.map(r => r.reduce((a, q, j) => a + q * e[j], 0) * kk); S.push(bir(z, rn())); }
  return { taban: bir(TN.map(() => 0), 0), S };
}
export { an as ANKET };
