// Eurobond hesabı. ABD doları: yılda iki kupon, 30/360. Avro: yılda bir kupon, gerçek gün. Fiyat temizdir, getiri kupon sıklığıyla bileşiktir.
const G = 864e5, D = t => new Date(t * G), gn = (y, m, d) => Date.UTC(y, m, d) / G;
const ayGeri = (t, n) => { const d = D(t), y = d.getUTCFullYear(), m = d.getUTCMonth() - n, son = new Date(Date.UTC(y, m + 1, 0)).getUTCDate(); return gn(y, m, Math.min(d.getUTCDate(), son)); };
const g30 = (a, b) => { const x = D(a), y = D(b), d1 = Math.min(30, x.getUTCDate()), d2 = y.getUTCDate() === 31 && d1 === 30 ? 30 : y.getUTCDate(); return (y.getUTCFullYear() - x.getUTCFullYear()) * 360 + (y.getUTCMonth() - x.getUTCMonth()) * 30 + d2 - d1; };
export const SIK = { USD: 2, EUR: 1 };
export function program(para, itfa, valor) { const f = SIK[para], T = []; let i = 0, t = itfa; while (t > valor) { T.unshift(t); t = ayGeri(itfa, ++i * 12 / f); } const pay = para === 'USD' ? g30(t, valor) / 180 : (valor - t) / (T[0] - t); return { T, f, pay: Math.min(1, pay) }; }
/** b: {para, itfa, kupon} → {kirli, temiz, isl, mod, mac, konv, dv01} */
export function olc(b, y, valor) {
  const { T, f, pay } = program(b.para, b.itfa, valor), k = b.kupon / f; let P = 0, d1 = 0, d2 = 0;
  T.forEach((_, i) => { const n = i + 1 - pay, x = (k + (i === T.length - 1 ? 100 : 0)) / (1 + y / f) ** n; P += x; d1 += n * x; d2 += n * (n + 1) * x; });
  const isl = k * pay, mac = d1 / P / f, mod = mac / (1 + y / f); return { kirli: P, temiz: P - isl, isl, mac, mod, konv: d2 / P / f / f / (1 + y / f) ** 2, dv01: mod * P / 1e4, adet: T.length, ilk: T[0] };
}
export function getiri(b, temiz, valor) { let a = -.5, z = 2; for (let i = 0; i < 80; i++) { const m = (a + z) / 2; olc(b, m, valor).temiz > temiz ? a = m : z = m; } return (a + z) / 2; }
