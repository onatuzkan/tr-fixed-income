// Göreli değer: düzgün bir eğri (Svensson) bütün sabit getirili tahvillere birlikte oturtulur, her tahvilin bu eğriden sapması ölçülür.
import * as c from './calc.js';
const L = (T, a) => (T < 1e-9 ? 1 : (1 - Math.exp(-T / a)) / (T / a));
/** T yıl için sürekli bileşik spot oranın taban fonksiyonları. */
const taban = (T, [a, b]) => { const x = L(T, a), y = L(T, b); return [1, x, x - Math.exp(-T / a), y - Math.exp(-T / b)]; };
export function coz4(A, b) { // Gauss yok etme
  const N = b.length, M = A.map((r, i) => [...r, b[i]]);
  for (let i = 0; i < N; i++) { let p = i; for (let j = i + 1; j < N; j++) if (Math.abs(M[j][i]) > Math.abs(M[p][i])) p = j; [M[i], M[p]] = [M[p], M[i]]; for (let j = i + 1; j < N; j++) { const q = M[j][i] / M[i][i]; for (let k = i; k <= N; k++) M[j][k] -= q * M[i][k]; } }
  const x = Array(N).fill(0); for (let i = N - 1; i >= 0; i--) { x[i] = M[i][N]; for (let k = i + 1; k < N; k++) x[i] -= M[i][k] * x[k]; x[i] /= M[i][i]; } return x;
}
/** K: [{akim:[[yıl, tutar]], P}] → {beta, tau, z(T), fiyat(akim), hata (getiri cinsinden kök ortalama kare, bp)}. Ağırlık 1/(fiyat × süre): getiri hatası küçültülür. */
export function oturt(K, tau, bas) {
  let be = bas ?? [.33, .02, .01, .01]; const z = (T, b = be) => { const f = taban(T, tau); return b[0] * f[0] + b[1] * f[1] + b[2] * f[2] + b[3] * f[3]; };
  const H = K.map(k => k.akim.map(([T, x]) => [T, x, taban(T, tau)]));
  for (let t = 0; t < 12; t++) {
    const A = Array.from({ length: 4 }, (_, i) => Array.from({ length: 4 }, (_, j) => (i === j ? 1e-7 : 0))), g = [0, 0, 0, 0];
    H.forEach((h, n) => { let P = 0, D = 0; const J = [0, 0, 0, 0]; for (const [T, x, f] of h) { const v = x * Math.exp(-T * (be[0] * f[0] + be[1] * f[1] + be[2] * f[2] + be[3] * f[3])); P += v; D += T * v; for (let i = 0; i < 4; i++) J[i] -= T * v * f[i]; }
      const e = (K[n].P - P) / D; for (let i = 0; i < 4; i++) { g[i] += J[i] / D * e; for (let j = 0; j < 4; j++) A[i][j] += J[i] * J[j] / D / D; } });
    const d = coz4(A, g); be = be.map((x, i) => x + d[i]); if (Math.max(...d.map(Math.abs)) < 1e-8) break;
  }
  const fiyat = a => a.reduce((s, [T, x]) => s + x * Math.exp(-T * z(T)), 0);
  const kare = K.reduce((s, k) => { let D = 0; for (const [T, x] of k.akim) D += T * x * Math.exp(-T * z(T)); return s + ((k.P - fiyat(k.akim)) / D) ** 2; }, 0);
  return { beta: be, tau, z, fiyat, spot: T => Math.exp(z(T)) - 1, hata: Math.sqrt(kare / K.length) * 1e4 };
}
/** Bükülme noktalarını (tau) ızgarada arar. */
export function enIyi(K) {
  let en = null; for (const a of [.3, .5, .8, 1.2, 1.8]) for (const b of [2, 3, 4.5, 7]) { if (b / a < 1.6) continue; const f = oturt(K, [a, b]); if (f.beta.every(isFinite) && (!en || f.hata < en.hata)) en = f; } return en;
}
export const akimYil = (k, t) => c.akimlar(k, t).map(f => [(f.t - t) / c.YIL, f.kupon + f.ana]);
/** Tahvilin getirisi eksi eğrinin aynı nakit akımına biçtiği getiri, baz puan. Artı: eğriye göre ucuz. */
export const sapma = (k, P, t, E) => (c.getiri(k, P, t) - c.getiri(k, E.fiyat(akimYil(k, t)), t)) * 1e4;

/** Eğri olduğu yerde kalırsa h gün sonunda getiri. Tahvil h gün yaşlanır, eğrinin daha kısa noktasına kayar; bugünkü sapması korunur. */
export function tasima(k, P, t, E, h, fon) {
  const y = c.getiri(k, P, t), s = sapma(k, P, t, E) / 1e4, son = t + h, yn = (1 + fon / 36500) ** c.YIL - 1, fonlama = (1 + fon / 36500) ** h - 1;
  if (son >= k.itfa) return null;
  const y1 = c.getiri(k, E.fiyat(akimYil(k, son)), son) + s, tut = q => c.eldeTut(k, P, t, h, q, yn).donem, toplam = tut(y1), faiz = tut(y);
  let a = -.5, b = 1.5; for (let i = 0; i < 60; i++) { const m = (a + b) / 2; tut(y1 + m) > fonlama ? a = m : b = m; }
  return { toplam, faiz, kayma: toplam - faiz, fonlama, net: toplam - fonlama, y1, basabas: (a + b) / 2 * 1e4 };
}
