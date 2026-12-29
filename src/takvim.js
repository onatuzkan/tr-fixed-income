// İş günü takvimi. Kural: ödeme günü hafta sonu ya da resmi tatilse ödeme izleyen ilk iş günü yapılır (Hazine, DİBS İhalelerine Katılım Esasları, madde 12).
const G = 864e5, no = (y, m, d) => Date.UTC(y, m - 1, d) / G, isoGun = s => { const [y, m, d] = s.split('-').map(Number); return no(y, m, d); };
const SABIT = [[1, 1, 'Yılbaşı'], [4, 23, 'Ulusal Egemenlik ve Çocuk Bayramı'], [5, 1, 'Emek ve Dayanışma Günü'], [5, 19, 'Gençlik ve Spor Bayramı'], [7, 15, 'Demokrasi ve Milli Birlik Günü'], [8, 30, 'Zafer Bayramı'], [10, 29, 'Cumhuriyet Bayramı']];
// Bayramların ilk günü. KESIN yılına kadar yayımlanan takvim, sonrası hicri takvim hesabıdır ve bir gün oynayabilir.
export const KESIN = 2027;
const RAMAZAN = '2025-03-30 2026-03-20 2027-03-09 2028-02-26 2029-02-14 2030-02-04 2031-01-24 2032-01-14 2033-01-03 2033-12-23 2034-12-12 2035-12-01 2036-11-19'.split(' ');
const KURBAN = '2025-06-06 2026-05-27 2027-05-16 2028-05-05 2029-04-24 2030-04-13 2031-04-02 2032-03-22 2033-03-12 2034-03-01 2035-02-19 2036-02-08'.split(' ');
const DINI = new Map();
for (const [l, n, ad] of [[RAMAZAN, 3, 'Ramazan Bayramı'], [KURBAN, 4, 'Kurban Bayramı']]) for (const s of l) for (let i = 0; i < n; i++) DINI.set(isoGun(s) + i, ad);
/** Resmi tatilin adı ya da null. Yarım günler (arife, 28 Ekim) iş günü sayılır. */
export const tatil = t => { const d = new Date(t * G); return SABIT.find(x => x[0] === d.getUTCMonth() + 1 && x[1] === d.getUTCDate())?.[2] ?? DINI.get(t) ?? null; };
export const isGunu = t => { const g = new Date(t * G).getUTCDay(); return g > 0 && g < 6 && !tatil(t); };
export const odemeGunu = t => { while (!isGunu(t)) t++; return t; };
export const oncekiIsGunu = t => { do t--; while (!isGunu(t)); return t; };
/** Kaymanın nedeni; kayma yoksa boş. Bayram tarihi henüz kesin değilse belirtir. */
export const kaymaNedeni = t => { if (isGunu(t)) return ''; const a = tatil(t); return a ? a + (DINI.has(t) && new Date(t * G).getUTCFullYear() > KESIN ? ' (hesaplanan tarih)' : '') : 'hafta sonu'; };
/** İki tarih arasındaki iş günü sayısı (a hariç, b dahil). */
export const isGunuFarki = (a, b) => { let n = 0; for (let t = a + 1; t <= b; t++) if (isGunu(t)) n++; return n; };
