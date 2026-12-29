// Hesap motoru. Tarihler "gün numarası" (1970'ten beri gün) olarak tutulur.
// Hazine kuralı: kupon dönemi 182 (3 aylıkta 91) gün, yıl 364 gün. Kupon oranı dönemseldir.
import { odemeGunu } from './takvim.js';
export const YIL = 364;

export const gun = iso => { const [y, m, d] = iso.split('-').map(Number); return Date.UTC(y, m - 1, d) / 864e5; };
export const iso = n => new Date(n * 864e5).toISOString().slice(0, 10);

/** ISIN'in 4-9. karakterleri itfa tarihidir: TRT081128T15 → 08.11.2028 */
export const isinItfa = isin => gun(`20${isin.slice(7, 9)}-${isin.slice(5, 7)}-${isin.slice(3, 5)}`);

const KUPON_SAYISI = { 12: 2, 18: 3, 24: 4, 36: 6, 49: 8, 61: 10, 64: 10.5, 85: 14, 121: 20 };

/** TCMB kodu ve ISIN'den kıymetin yapısını çıkarır. Kod örn. 61T2D: 61 ay, tahvil, yılda 2 ödeme, değişken. */
export function tanimla({ isin, code, rate }) {
  const ay = parseInt(code), itfa = isinItfa(isin), kira = isin.startsWith('TRD');
  const m = code.match(/^\d+([TDB])(.*)$/), ek = m[2];
  const k = { isin, kod: code, ay, itfa, kira, kupon: rate ? +rate : 0, sik: 2 };
  if (m[1] === 'B' || ek === '') return { ...k, tur: 'iskontolu', kupon: 0, sik: 0 };
  if (/OZ/.test(ek)) return { ...k, tur: 'ozel' };
  if (ek === 'A2') return { ...k, tur: 'altin' };
  if (/^20[1]$|^232$/.test(ek)) return { ...k, tur: 'doviz', para: ek === '201' ? 'USD' : 'EUR' };
  if (ek === '2') return { ...k, tur: 'sabit' };
  k.sik = +ek[0];
  // TCMB dosyasında TÜFE'ye endeksli ve değişken faizli kıymetler aynı "D" ekini taşır; reel kupon %5'in altındadır.
  if (k.sik === 2 && k.kupon < 5) return { ...k, tur: 'tufe' };
  return { ...k, tur: 'degisken' };
}

export const donemGun = k => (k.sik === 4 ? 91 : 182);
export const ihracGunu = k => { const n = KUPON_SAYISI[k.ay]; return n ? k.itfa - Math.round(n * 182) : null; };

/** Kalan nakit akımları (100 nominal). t: kupon dönemi sonu (Hazine ve TCMB hesaplarının günü), o: paranın yattığı iş günü. Değişken faizlide k.cari sonrası kuponlar k.sonra varsayımıyla projekte edilir. */
export function akimlar(k, valor) {
  const p = donemGun(k), a = [];
  if (!k.sik) return [{ t: k.itfa, o: odemeGunu(k.itfa), kupon: 0, ana: 100 }];
  for (let t = k.itfa; t > valor; t -= p) a.unshift({ t, o: odemeGunu(t), kupon: k.sonra != null && t > k.cari ? k.sonra : k.kupon, ana: t === k.itfa ? 100 : 0 });
  return a;
}

export const kirliFiyat = (k, y, valor) =>
  akimlar(k, valor).reduce((s, c) => s + (c.kupon + c.ana) / (1 + y) ** ((c.t - valor) / YIL), 0);

export function islemisFaiz(k, valor) {
  if (!k.sik) return 0;
  const p = donemGun(k), ilk = akimlar(k, valor)[0].t;
  const c = akimlar(k, valor)[0].kupon;
  return c * (p - (ilk - valor)) / p;
}

/** Yıllık bileşik getiri; fiyat y'ye göre azalan olduğundan ikiye bölme her zaman yakınsar. */
export function getiri(k, kirli, valor) {
  let a = -0.9, b = 20;
  for (let i = 0; i < 90; i++) { const m = (a + b) / 2; kirliFiyat(k, m, valor) > kirli ? a = m : b = m; }
  return (a + b) / 2;
}

/** Aynı fiyatla, ödemeler gerçekten yatacakları iş günlerinde alınırsa bileşik getiri. */
export function getiriFiili(k, kirli, valor) {
  const F = akimlar(k, valor); let a = -0.9, b = 20;
  for (let i = 0; i < 90; i++) { const m = (a + b) / 2; F.reduce((s, c) => s + (c.kupon + c.ana) / (1 + m) ** ((c.o - valor) / YIL), 0) > kirli ? a = m : b = m; }
  return (a + b) / 2;
}

/** Bileşik → basit. Kuponluda dönemsel oran × yıldaki dönem; iskontoluda vadeye orantılı. */
export function basit(k, y, valor) {
  if (!k.sik) { const g = k.itfa - valor; return ((1 + y) ** (g / YIL) - 1) * YIL / g; }
  return ((1 + y) ** (1 / k.sik) - 1) * k.sik;
}
export function bilesik(k, s, valor) {
  if (!k.sik) { const g = k.itfa - valor; return (1 + s * g / YIL) ** (YIL / g) - 1; }
  return (1 + s / k.sik) ** k.sik - 1;
}

export function risk(k, y, valor) {
  const P = kirliFiyat(k, y, valor); let d = 0, c = 0;
  for (const f of akimlar(k, valor)) {
    const T = (f.t - valor) / YIL, pv = (f.kupon + f.ana) / (1 + y) ** T;
    d += T * pv; c += T * (T + 1) * pv;
  }
  const mac = d / P, mod = mac / (1 + y);
  return { mac, mod, konv: c / P / (1 + y) ** 2, dv01: mod * P / 1e4 };
}

/* ---- TÜFE'ye endeksli ---- */
const aySonra = (y, m, n) => { const t = y * 12 + m + n; return [Math.floor(t / 12), t % 12]; };

/** Günlük referans endeks: 3 ve 2 ay önceki TÜFE arasında doğrusal geçiş (Hazine yatırımcı kılavuzu). */
export function refEndeks(tufe, t) {
  const d = new Date(t * 864e5), y = d.getUTCFullYear(), m = d.getUTCMonth(), g = d.getUTCDate();
  const ag = new Date(Date.UTC(y, m + 1, 0)).getUTCDate();
  const [y3, m3] = aySonra(y, m, -3), [y2, m2] = aySonra(y, m, -2);
  const a = tufe[y3]?.[m3], b = tufe[y2]?.[m2];
  if (!a || (!b && g > 1)) return null;
  return g === 1 ? a : a + (g - 1) / ag * (b - a);
}
export function endeksOrani(tufe, k, valor) {
  const i = ihracGunu(k), a = i && refEndeks(tufe, i), b = refEndeks(tufe, valor);
  return a && b ? b / a : null;
}

/* ---- Spot eğri ---- */
/** noktalar: [{t, df}] ; iskonto faktörünün logaritması doğrusal ara değerlenir. */
export function egri(noktalar, valor) {
  const p = [{ t: valor, df: 1 }, ...noktalar.filter(n => n.t > valor)].sort((a, b) => a.t - b.t);
  const df = t => {
    if (t <= valor) return 1;
    let i = p.findIndex(n => n.t >= t); if (i < 0) i = p.length - 1;
    const a = p[i - 1], b = p[i];
    return Math.exp(Math.log(a.df) + (Math.log(b.df) - Math.log(a.df)) * (t - a.t) / (b.t - a.t));
  };
  const spot = t => df(t) ** (-YIL / (t - valor)) - 1;
  const forward = (t1, t2) => (df(t1) / df(t2)) ** (YIL / (t2 - t1)) - 1;
  const par = t => { if (t - valor <= 182) return spot(t); let s = 0; for (let x = t; x > valor; x -= 182) s += df(x) * Math.min(1, (x - valor) / 182); const c = (1 - df(t)) / s; return (1 + c) ** 2 - 1; };
  return { df, spot, forward, par, son: p.at(-1).t, ilk: p[1].t };
}

/* ---- Elde tutma getirisi ---- */
/** valor'da kirli fiyattan al, h gün sonra cikis getirisinden sat; kuponlar yn oranıyla değerlenir. */
export function eldeTut(k, kirli, valor, h, cikis, yn, stopaj = 0) {
  const son = valor + h; let nakit = 0, kup = 0;
  for (const c of akimlar(k, valor)) if (c.t <= son) {
    const g = c.kupon * (1 - stopaj) + c.ana;
    nakit += g * (1 + yn) ** ((son - c.t) / YIL); kup += c.kupon * (1 - stopaj);
  }
  const satis = son < k.itfa ? kirliFiyat(k, cikis, son) : 0;
  const ham = nakit + satis, kazanc = Math.max(0, satis + (son >= k.itfa ? 100 : 0) - kirli);
  const son2 = ham - kazanc * stopaj;
  return { deger: son2, kupon: kup, satis, yenidenYatirim: nakit - kup - (son >= k.itfa ? 100 : 0), donem: son2 / kirli - 1, yillik: (son2 / kirli) ** (YIL / h) - 1 };
}

/* ---- Kredi ---- */
export const KKDF = 0.15, BSMV = 0.15;
export const taksit = (P, r, n) => (r === 0 ? P / n : P * r / (1 - (1 + r) ** -n));

/** o: {tutar, vade, faiz (aylık), kkdf, bsmv, tahsis (oran), sigorta (TL), ara:{ay,tutar}} */
export function kredi(o) {
  const v = (o.kkdf ? KKDF : 0) + (o.bsmv ? BSMV : 0), r = o.faiz * (1 + v), T = taksit(o.tutar, r, o.vade);
  const masraf = o.tutar * (o.tahsis || 0) * (1 + (o.bsmv ? BSMV : 0)) + (o.sigorta || 0);
  let kalan = o.tutar; const plan = [];
  for (let i = 1; i <= o.vade && kalan > 0.005; i++) {
    const faiz = kalan * o.faiz, vergi = faiz * v;
    let ana = Math.min(kalan, T - faiz - vergi), ek = 0;
    if (i === o.vade) ana = kalan;
    if (o.ara?.tutar && o.ara.ay === i) ek = Math.min(kalan - ana, o.ara.tutar);
    kalan -= ana + ek;
    plan.push({ ay: i, taksit: faiz + vergi + ana, faiz, vergi, ana, ek, kalan: Math.max(0, kalan) });
  }
  const ele = o.tutar - masraf, od = plan.map(p => p.taksit + p.ek), aylik = irr(ele, od);
  const top = k => plan.reduce((s, p) => s + p[k], 0);
  return { taksit: T, plan, masraf, ele, aylik, yillik: (1 + aylik) ** 12 - 1, faiz: top('faiz'), vergi: top('vergi'), odenen: od.reduce((a, b) => a + b, 0), odemeler: od };
}
export function irr(ele, od) {
  let a = -0.5, b = 5;
  for (let i = 0; i < 100; i++) { const m = (a + b) / 2; od.reduce((s, x, j) => s + x / (1 + m) ** (j + 1), 0) > ele ? a = m : b = m; }
  return (a + b) / 2;
}
/** Taksitten bankanın vergisiz aylık faizini bul. */
export const taksittenFaiz = (tutar, vade, T, vergi) => irr(tutar, Array(vade).fill(T)) / (1 + vergi);
