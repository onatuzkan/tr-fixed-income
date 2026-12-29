// Beklenti ve ALM hesapları. Saf fonksiyonlardır: ekran ve veri katmanından bağımsız, test/model.test.mjs ile denetlenir.
// Oranlar yüzde, süreler gündür. Sürekli bileşik hesaplar 364 günlük yıl üzerinden yapılır.
import { YIL } from './calc.js';

/** Politika faizi yolu. dugum: [{t (gün), p (%), adim}]; adim olanlar karar günü basamağı, diğerleri arası doğrusaldır. */
export function politikaYolu(simdi, dugum) {
  const D = [...dugum].sort((a, b) => a.t - b.t);
  return t => { let o = { t: 0, p: simdi, adim: true }; for (const x of D) { if (x.t <= t) { o = x; continue; } return x.adim ? o.p : o.p + (x.p - o.p) * (t - o.t) / (x.t - o.t); } return o.p; };
}
/** Gecelik basit faizlerin günlük birikimi: C[g] = ilk g günün log getirisi. fark(t): TLREF ile politika faizi arası. */
export function birikim(yol, fark, gun) { const C = new Float64Array(gun + 1); for (let g = 0; g < gun; g++) C[g + 1] = C[g] + Math.log(1 + (yol(g) + fark(g)) / 36500); return C; }
/** Yıllık bileşik oranı (0,41) gecelik basit faize (%) çevirir. */
export const gecelik = y => ((1 + y) ** (1 / YIL) - 1) * 36500;
export const bilesikYap = (p, gun = 1) => (1 + p * gun / 36500) ** (365 / gun) - 1;

/** Beklenti + vade primi modeli. spot(T): bugünkü eğri. Vade primi bugünkü eğriden artık olarak bulunur ve sabit kabul edilir. */
export function egriModeli(spot, C) {
  const son = C.length - 1, bek = (a, T) => (C[Math.min(son, a + T)] - C[a]) / (Math.min(son, a + T) - a) * YIL;
  const prim = T => Math.log(1 + spot(T)) - bek(0, T);
  return { prim, beklenen: T => Math.exp(bek(0, T)) - 1, yeni: (h, T, ek = 0) => Math.exp(bek(h, T) + prim(T)) - 1 + ek / 1e4 };
}
/** Nakit akımlarını (gün, tutar) spot eğriyle değerler; z: kıymete özgü sabit fark (sürekli). */
export const egriFiyat = (akim, spot, z = 0) => akim.reduce((s, [T, a]) => s + a * (1 + spot(T)) ** (-T / YIL) * Math.exp(-z * T / YIL), 0);
export function zFark(akim, spot, fiyat) { let a = -.5, b = .5; for (let i = 0; i < 60; i++) { const m = (a + b) / 2; egriFiyat(akim, spot, m) > fiyat ? a = m : b = m; } return (a + b) / 2; }

/* ---- Enflasyon ---- */
/** Aylık değişimlerden yıllık enflasyon patikası. gecmis: son 12+ endeks. */
export function tufePatika(gecmis, aylik) { const E = [...gecmis]; return aylik.map(a => { E.push(E.at(-1) * (1 + a / 100)); return { endeks: E.at(-1), yillik: (E.at(-1) / E.at(-13) - 1) * 100 }; }); }
/** Bilinen ilk aylardan sonra, hedef aylarda yıllık enflasyonu tutturan eşit aylık artışlar. hedef: [[ay sırası (1 tabanlı), yıllık %]] */
export function aylikDoldur(gecmis, ilk, hedef) {
  const a = [...ilk], E = [...gecmis]; for (const x of ilk) E.push(E.at(-1) * (1 + x / 100));
  for (const [m, y] of hedef) { const k = m - a.length; if (k <= 0) continue; const taban = E[gecmis.length + m - 13], g = (taban * (1 + y / 100) / E.at(-1)) ** (1 / k) - 1; for (let i = 0; i < k; i++) { a.push(g * 100); E.push(E.at(-1) * (1 + g)); } }
  return a;
}

/* ---- İstatistik ---- */
export const kok = l => Math.sqrt(l.reduce((s, x) => s + x * x, 0) / l.length), ort = l => l.reduce((a, b) => a + b, 0) / l.length;
export const yuzdelik = (l, q) => { const s = [...l].sort((a, b) => a - b), i = (s.length - 1) * q, k = Math.floor(i); return s[k] + ((s[k + 1] ?? s[k]) - s[k]) * (i - k); };
/** seriler: aynı uzunlukta düzey listeleri; dönen değer günlük değişimlerin kovaryansı (ortalama sıfır alınır). */
export function kovaryans(seriler) { const d = seriler.map(s => s.slice(1).map((v, i) => v - s[i])), m = d[0].length; return d.map(a => d.map(b => a.reduce((s, x, i) => s + x * b[i], 0) / m)); }
export function cholesky(A) { const k = A.length, L = A.map(() => Array(k).fill(0)); for (let i = 0; i < k; i++) for (let j = 0; j <= i; j++) { let s = A[i][j]; for (let q = 0; q < j; q++) s -= L[i][q] * L[j][q]; L[i][j] = i === j ? Math.sqrt(Math.max(s, 1e-12)) : s / L[j][j]; } return L; }
/** Simetrik matrisin öz değer ve vektörleri (Jacobi), büyükten küçüğe. */
export function ozdeger(M) {
  const k = M.length, A = M.map(r => [...r]), V = M.map((_, i) => M.map((_, j) => +(i === j)));
  for (let t = 0; t < 60; t++) for (let p = 0; p < k; p++) for (let q = p + 1; q < k; q++) { if (Math.abs(A[p][q]) < 1e-14) continue; const f = Math.atan2(2 * A[p][q], A[q][q] - A[p][p]) / 2, c = Math.cos(f), s = Math.sin(f);
    for (let i = 0; i < k; i++) { const x = A[i][p], y = A[i][q]; A[i][p] = c * x - s * y; A[i][q] = s * x + c * y; } for (let i = 0; i < k; i++) { const x = A[p][i], y = A[q][i]; A[p][i] = c * x - s * y; A[q][i] = s * x + c * y; const v = V[i][p], w = V[i][q]; V[i][p] = c * v - s * w; V[i][q] = s * v + c * w; } }
  return M.map((_, i) => ({ d: A[i][i], v: V.map(r => r[i]) })).sort((a, b) => b.d - a.d);
}
export function rasgele(t = 7) { const u = () => { t |= 0; t = t + 0x6D2B79F5 | 0; let x = Math.imul(t ^ t >>> 15, 1 | t); x = x + Math.imul(x ^ x >>> 7, 61 | x) ^ x; return ((x ^ x >>> 14) >>> 0) / 4294967296; }; return () => Math.sqrt(-2 * Math.log(1 - u())) * Math.cos(2 * Math.PI * u()); }

/* ---- PPK ---- */
/** Anketin yönü tuttu mu sayımından üç sonuçlu olasılık (Laplace düzeltmesi: her sonuca bir ek gözlem). */
export const yonOlasilik = (tutan, toplam) => ({ beklenen: (tutan + 1) / (toplam + 3), diger: (toplam - tutan + 2) / (toplam + 3) });

/* ---- ALM ---- */
/** Kalemin anaparasının aylara dağılımı. bicim: 'esit' (vade boyunca eşit), 'tek' (vade sonunda), 'gecelik' */
export function anaparaAkisi(k) { const M = Math.max(1, Math.round(k.ay)); if (k.bicim === 'gecelik') return [[0, k.tutar]]; if (k.bicim === 'tek') return [[M, k.tutar]]; return Array.from({ length: M }, (_, i) => [i + 1, k.tutar / M]); }
/** Vadesiz mevduat: çekirdek kısım ortalama vadenin iki katına eşit yayılır, kalanı geceliktir. */
export const vadesizAkisi = (tutar, cekirdek, ortYil) => { const M = Math.max(1, Math.round(ortYil * 24)), a = Array.from({ length: M }, (_, i) => [i + 1, tutar * cekirdek / M]); return [[0, tutar * (1 - cekirdek)], ...a]; };
/** Basel SRP31 senaryoları, baz puan. s: {par, kisa, uzun}; T yıl. */
export const SENARYO = {
  yukari: ['Paralel yukarı', s => () => s.par], asagi: ['Paralel aşağı', s => () => -s.par],
  dik: ['Dikleşme', s => T => -.65 * s.kisa * Math.exp(-T / 4) + .9 * s.uzun * (1 - Math.exp(-T / 4))], yatay: ['Yataylaşma', s => T => .8 * s.kisa * Math.exp(-T / 4) - .6 * s.uzun * (1 - Math.exp(-T / 4))],
  kisaYukari: ['Kısa faiz yukarı', s => T => s.kisa * Math.exp(-T / 4)], kisaAsagi: ['Kısa faiz aşağı', s => T => -s.kisa * Math.exp(-T / 4)],
};
/** Anapara akışının bugünkü değeri. Kupon, şoksuz eğride değeri anaparaya eşitleyecek düzeydedir (ticari marj hariç); faiz kalan bakiyeden aylık işler. */
export function akisDegeri(akis, spot, sok = () => 0, sonra = null) {
  const N = akis.at(-1)[0], ana = new Float64Array(N + 1); let bak = 0; for (const [m, a] of akis) { ana[m] += a; bak += a; }
  const df = (m, s) => { const T = m / 12; return m ? Math.exp(-T * (Math.log(1 + spot(Math.max(1, T * YIL))) + s(T) / 1e4)) : 1; };
  let p0 = 0, a0 = 0, p1 = 0, a1 = 0, kal = bak; for (let m = 0; m <= N; m++) { const d0 = df(m, () => 0), d1 = df(m, sok); if (m) { a0 += kal * d0; a1 += kal * d1; } p0 += ana[m] * d0; p1 += ana[m] * d1; kal -= ana[m]; }
  const kup = a0 ? (bak - p0) / a0 : 0;
  if (sonra) { p1 = a1 = 0; kal = bak; for (const [m, a] of sonra) { const d1 = df(m, sok); if (m) a1 += kal * d1; p1 += a * d1; kal -= a; } } // senaryoda nakit akışı da değişir, kupon aynı kalır
  return { deger: p1 + kup * a1, taban: bak };
}
/** Erken ödeme: cpr yıllık oran (0–1). Her ay taksitten sonra kalan bakiyenin aylık karşılığı kapanır, kalan taksitler aynı oranda küçülür. */
export function erkenOdeme(akis, cpr) {
  const s = 1 - (1 - Math.min(.99, Math.max(0, cpr))) ** (1 / 12); if (!s) return akis; const N = akis.at(-1)[0], ana = new Float64Array(N + 1); let top = 0; for (const [m, a] of akis) { ana[m] += a; top += a; }
  const R = []; let sag = 1, kal = top; for (let m = 0; m <= N; m++) { kal -= ana[m]; const e = m && m < N ? kal * s : 0; R.push([m, sag * (ana[m] + e)]); if (m) sag *= 1 - s; } return R;
}
/** Basel SRP31.119: erken ödeme hızının senaryo çarpanı. */
export const CPR_CARPAN = { yukari: .8, asagi: 1.2, dik: .8, yatay: 1.2, kisaYukari: .8, kisaAsagi: 1.2 };
/** Ağırlıklı ortalama ömür, yıl. */
export const omur = akis => akis.reduce((s, [m, a]) => s + m * a, 0) / akis.reduce((s, x) => s + x[1], 0) / 12;
/** Vadesi gelen tutarın r kadarı aynı vadeyle yenilenir; ufuk sonunda kalan son aya yazılır. */
export function yenile(akis, r, ufuk = 120) {
  const N = Math.max(1, akis.at(-1)[0]), top = akis.reduce((s, x) => s + x[1], 0), w = akis.map(([m, a]) => [Math.max(1, m), a / top]), gel = new Float64Array(ufuk + N + 2), R = []; let kal = top; for (const [m, p] of w) gel[m] += top * p;
  for (let m = 1; m < ufuk; m++) { const g = gel[m]; if (!g) { R.push([m, 0]); continue; } const c = g * (1 - r); R.push([m, c]); kal -= c; for (const [k, p] of w) if (m + k < gel.length) gel[m + k] += g * r * p; } R.push([ufuk, Math.max(0, kal)]); return R;
}
/** Likidite karşılama oranı: giriş, çıkışın en çok yüzde 75'i kadar sayılır. */
export const lko = (ykv, cikis, giris) => { const net = cikis - Math.min(giris, .75 * cikis); return { net, oran: net > 0 ? ykv / net : null }; };
/** Kur şoku: net döviz pozisyonu ana sermayeyi, döviz kredileri risk ağırlıklı varlığı değiştirir. */
export const kurSoku = ({ sermaye, rav, net, krediYP }, s) => { const o = sermaye + net * s, r = rav + krediYP * s; return { sermaye: o, rav: r, syr: o / r }; };
/** 12 ay içinde yeniden fiyatlanan anaparanın faiz geliri etkisi. sok(ay): o ayda geçerli faiz değişimi, baz puan. */
export function nfgEtkisi(akis, beta, sok) {
  let t = 0; for (const [m, a] of akis) if (m < 12) for (let j = m; j < 12; j++) t += a * beta * sok(j + .5) / 1e4 / 12; return t;
}
