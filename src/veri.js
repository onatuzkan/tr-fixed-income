// Derleme sırasında gömülen veriyi (window.VERI) hesaplanmış kıymet listesine çevirir.
import * as c from './calc.js'; import { oncekiIsGunu } from './takvim.js';
export const V = window.VERI;
export const TARIHLER = Object.keys(V.tcmb).sort();
export const SON = TARIHLER.at(-1), ONCEKI = TARIHLER.at(-2);
export const v0 = c.gun(SON);
/* İki tarih var. Valör: TCMB dosyasının üstündeki, takasın yapılacağı gün (SON, v0, GUNLER); fiyat, işlemiş faiz ve nakit akımı bununla hesaplanır.
   Veri günü: değerin açıklandığı iş günü, valörden bir iş günü önce (BU, ONCE, VG); ekranda ve başka serilerle karşılaştırmada bu kullanılır. */
export const veriGunu = t => oncekiIsGunu(t), BU = veriGunu(v0), ONCE = veriGunu(c.gun(ONCEKI));

/* ---- TCMB EVDS serileri: seri('tlref') → [[gün, değer], …] ---- */
const sc = {}, gunNo = Object.fromEntries(Object.entries(V.evds.gun).map(([k, l]) => [k, l.map(t => c.gun(t.length === 7 ? t + '-01' : t))]));
export const seri = ad => sc[ad] ??= (([, t, i, v]) => v.map((x, j) => [gunNo[t][i + j], x]).filter(p => p[1] != null))(V.evds.seri[ad]);
export const seriKod = ad => V.evds.seri[ad][0];
export const son = ad => seri(ad).at(-1);
/** Bir serinin g gün önceki (ya da ondan önceki son) değeri. */
export const once = (ad, g) => { const s = seri(ad), t = s.at(-1)[0] - g; return s.findLast(p => p[0] <= t) ?? s[0]; };
export const TUFE = seri('tufe').reduce((o, [t, v]) => { const y = +c.iso(t).slice(0, 4); (o[y] ??= []).push(v); return o; }, {});
/** Yıllık TÜFE değişimi, %. */
export const tufeYil = seri('tufe').slice(12).map(([t, v], i) => [t, (v / seri('tufe')[i][1] - 1) * 100]);
export const tufeAy = seri('tufe').slice(1).map(([t, v], i) => [t, (v / seri('tufe')[i][1] - 1) * 100]);

/* ---- Politika faizi: karar günlerinden basamaklı seri ---- */
const basamak = (l, j) => { const r = l.map(x => [c.gun(x[0]), x[j]]).filter(p => p[1] != null); return [...r, [Math.max(BU, r.at(-1)[0]), r.at(-1)[1]]]; };
export const REPO = basamak(V.politika.repo, 1), GECE_AL = basamak(V.politika.koridor, 1), GECE_VER = basamak(V.politika.koridor, 2);
export const PPK = V.politika.ppk;
const kart = V.politika.kart, ks = s => +s.replace(',', '.');
export const PM = {
  politika: { faiz: V.politika.repo.at(-1)[1], tarih: V.politika.repo.at(-1)[0], borcAlma: V.politika.koridor.at(-1)[1], borcVerme: V.politika.koridor.at(-1)[2], sonraki: PPK.find(t => c.gun(t) > BU) },
  tlref: { deger: son('tlref')[1], tarih: son('tlref')[0] }, aofm: son('aofm')[1], usdtry: son('usd')[1], tufeBeklenti12: son('bekPiyasa')[1],
  mevduat: { brut: son('mev3')[1], tarih: son('mev3')[0], stopaj: 17.5 },
  kredi: Object.fromEntries(['Ihtiyac', 'Tasit', 'Konut', 'Ticari'].map(a => [a, { yillik: son('kredi' + a)[1], aylik: +(son('kredi' + a)[1] / 12).toFixed(2), tarih: son('kredi' + a)[0] }])),
  kart: { gecerli: kart[0], referans: ks(kart[1]), dilim: [['40.000 TL altı', ks(kart[2]), ks(kart[3])], ['40.000–200.000 TL', ks(kart[4]), ks(kart[5])], ['200.000 TL üstü', ks(kart[6]), ks(kart[7])], ['Nakit çekim ve KMH', ks(kart[8]), ks(kart[9])]] },
};

export const TUR = {
  iskontolu: 'İskontolu', sabit: 'Sabit kuponlu', tufe: "TÜFE'ye endeksli", degisken: 'Değişken / TLREF', altin: 'Altın', doviz: 'Döviz', ozel: 'Özel tertip',
};

export const tlrefKupon = (tl, sik) => ((1 + tl / 365) ** (sik === 4 ? 91 : 182) - 1) * 100;

/** Bir satırın ölçülerini valör ve kirli fiyata göre üretir. */
export function olc(satir, valor, kirli) {
  const k = c.tanimla(satir); k.kirli = kirli; k.kalan = k.itfa - valor;
  if (k.kalan <= 0) return k;
  if (k.tur === 'sabit' || k.tur === 'iskontolu') {
    k.y = c.getiri(k, kirli, valor); k.isl = c.islemisFaiz(k, valor);
  } else if (k.tur === 'tufe') {
    k.oran = c.endeksOrani(TUFE, k, valor);
    if (k.oran) { k.rk = kirli / k.oran; k.y = c.getiri(k, k.rk, valor); k.isl = c.islemisFaiz(k, valor); k.reel = true; }
  } else if (k.tur === 'degisken') {
    k.isl = c.islemisFaiz(k, valor); k.cari = c.akimlar(k, valor)[0].t; k.sonra = tlrefKupon(PM.tlref.deger / 100, k.sik);
    k.yp = c.getiri(k, kirli, valor);
  }
  if (k.y != null) { k.s = c.basit(k, k.y, valor); k.r = c.risk(k, k.y, valor); }
  if (k.isl != null) k.temiz = (k.rk ?? kirli) - k.isl;
  return k;
}
const cache = {};
export const liste = t => cache[t] ??= V.tcmb[t].map(r => olc(r, c.gun(t), +r.value));
export const bul = (isin, t = SON) => liste(t).find(k => k.isin === isin);
const onc = Object.fromEntries(liste(ONCEKI).map(k => [k.isin, k]));
for (const k of liste(SON)) if (k.y != null && onc[k.isin]?.y != null) k.dy = (k.y - onc[k.isin].y) * 1e4;

export const egriler = Object.fromEntries(TARIHLER.map(t => [t, c.egri(V.strip[t].map(s => ({ t: c.gun(s.maturity), df: s.value / 100 })), c.gun(t))]));

export const tarih = t => { const [y, m, d] = (typeof t === 'number' ? c.iso(t) : t).split('-'); return `${d}.${m}.${y}`; };
const AY = ['Oca', 'Şub', 'Mar', 'Nis', 'May', 'Haz', 'Tem', 'Ağu', 'Eyl', 'Eki', 'Kas', 'Ara'];
export const kisaTarih = t => { const s = c.iso(t); return `${AY[+s.slice(5, 7) - 1]} ${s.slice(2, 4)}`; };
export const ayAdi = t => { const s = c.iso(t); return `${AY[+s.slice(5, 7) - 1]} ${s.slice(0, 4)}`; };
export const yil = g => g / c.YIL;
export const turAdi = k => (k.kira ? (k.tur === 'sabit' ? 'Sabit getirili kira sert.' : TUR[k.tur] + ' kira sert.') : TUR[k.tur]);
export function tanim(k) {
  const s = k.kira ? 'kira sertifikası' : k.tur === 'iskontolu' ? (k.isin.startsWith('TRB') ? 'hazine bonosu' : 'devlet tahvili') : 'devlet tahvili';
  const o = k.sik === 4 ? 'üç ayda' : 'altı ayda', q = k.kupon.toLocaleString('tr-TR', { minimumFractionDigits: 2 });
  return { iskontolu: `Kuponsuz, iskontolu ${s}. İtfada 100 TL öder, getirisi alış fiyatıyla 100 arasındaki farktır.`,
    sabit: `Altı ayda bir %${q} ${k.kira ? 'kira' : 'kupon'} ödeyen sabit getirili ${s}.`,
    tufe: `Altı ayda bir %${q} reel kupon ödeyen, anaparası TÜFE ile büyüyen ${s}.`,
    degisken: `${o[0].toUpperCase() + o.slice(1)} bir ödeme yapan, kuponu her dönem yenilenen ${s}. Cari dönem kuponu %${q}.`,
    altin: `Gram altına dayalı, altı ayda bir %${q} getiri ödeyen ${s}. Değer 1 gram altın karşılığı TL'dir.`,
    doviz: `${k.para === 'USD' ? 'ABD doları' : 'Euro'} cinsi ${s}, ${k.kupon ? `dönemsel oran %${q}` : 'iskontolu'}. Değer 1.000 ${k.para} nominalin TL karşılığıdır.`,
    ozel: `Doğrudan satışla belirli kurumlara ihraç edilmiş özel tertip ${s}. Bireysel yatırımcıya satılmaz.` }[k.tur];
}
/** Yeterince uzun vadeli TÜFE tahvillerinin reel getirileri; kısa vadede endeks gecikmesi getiriyi bozar. */
export const reeller = (t = SON) => liste(t).filter(k => k.tur === 'tufe' && k.y != null && k.kalan > 364 && !k.kira).sort((a, b) => a.itfa - b.itfa);
const yl = Object.keys(TUFE).map(Number).sort().at(-1);
export const SON_TUFE = { yil: yl, ay: TUFE[yl].length, deger: TUFE[yl].at(-1), yillik: TUFE[yl].at(-1) / TUFE[yl - 1][TUFE[yl].length - 1] - 1 };
SON_TUFE.ad = new Intl.DateTimeFormat('tr-TR', { month: 'long', year: 'numeric', timeZone: 'UTC' }).format(Date.UTC(yl, SON_TUFE.ay - 1, 1));
/** Referans endeksin kesin bilindiği son gün: son TÜFE ayından 3 ay sonraki ayın ilk günü. */
export const SON_REF = Date.UTC(yl, SON_TUFE.ay + 2, 1) / 864e5;
/** Bilinen günler için resmi referans endeks, sonrası için yıllık enflasyon varsayımıyla uzatma. */
export const refProj = (t, enf) => (t <= SON_REF ? c.refEndeks(TUFE, t) : c.refEndeks(TUFE, SON_REF) * (1 + enf) ** ((t - SON_REF) / c.YIL));
export const satirBul = isin => V.tcmb[SON].find(r => r.isin === isin);

/* ---- 12 aylık resmi günlük değerler ---- */
const G = V.gecmis; export const GUNLER = G.gun.map(c.gun), VG = GUNLER.map(veriGunu);
export const fiyatlar = isin => { const f = G.fiyat[isin]; return f ? f.slice(1).map((v, i) => [GUNLER[f[0] + i], v]).filter(p => p[1] != null) : []; };
const gc = {};
/** Kıymetin günlük değer geçmişi, veri gününe göre: grafikler için. */
export const seyir = isin => fiyatlar(isin).map(([t, v]) => [veriGunu(t), v]);
/** Kıymetin günlük bileşik getiri geçmişi (veri gününe göre), %. Yalnız kuponu sabit ve TÜFE'ye endeksli kıymetlerde anlamlıdır. */
export const getiriler = isin => gc[isin] ??= (() => { const s = satirBul(isin); if (!s) return []; const k = c.tanimla(s); if (!['sabit', 'iskontolu', 'tufe'].includes(k.tur)) return [];
  return fiyatlar(isin).map(([t, v]) => [veriGunu(t), olc(s, t, v).y * 100]).filter(p => isFinite(p[1])); })();
/** (a, b] arasında ödenen kuponlar, birim değer başına TL. Değişken faizlide oranı bilinmeyen eski kupon eksik işaretlenir. */
export function odenenKupon(isin, a, b) {
  const s = satirBul(isin), k = s && c.tanimla(s), R = []; if (!k?.sik || k.tur === 'ozel') return R; const f = ['altin', 'doviz'].includes(k.tur) ? fiyatlar(isin) : null;
  for (let t = k.itfa; t > a; t -= c.donemGun(k)) if (t <= b) { const o = k.tur === 'degisken' ? G.oran[isin]?.findLast(x => c.gun(x[0]) < t)?.[1] : k.kupon, e = k.tur === 'tufe' ? c.endeksOrani(TUFE, k, t) : f ? (q => (q ? q[1] / 100 : null))(f.findLast(p => p[0] <= t)) : 1; R.unshift({ t, tutar: o == null || e == null ? 0 : o * e, eksik: o == null || e == null }); }
  return R;
}
const EN = seri('tlrefEndeks'), TL = son('tlref')[1];
/** t gününe kadar 1 liranın TLREF ile bileşik büyümesi (BIST TLREF endeksi); endeksin son gününden sonrası son oranla uzatılır, başından öncesi bilinmez. */
export const tlrefBuyume = t => { if (t < EN[0][0]) return null; const p = EN.findLast(x => x[0] <= t); return p[1] * (1 + TL / 36500 * (t - p[0])); };
/** n takvim günü öncesine göre toplam getiri (kuponlar dahil, yeniden yatırımsız), oran. */
export function donemGetiri(isin, n) {
  const f = fiyatlar(isin), t0 = v0 - n, b = f.findLast(p => p[0] <= t0); if (!b || t0 - b[0] > 6) return null;
  const k = c.tanimla(satirBul(isin)); if (['altin', 'doviz', 'ozel'].includes(k.tur)) return f.at(-1)[1] / b[1] - 1;
  let kup = 0; if (k.sik) for (let t = k.itfa; t > b[0]; t -= c.donemGun(k)) if (t <= v0) { const o = G.oran[isin]?.findLast(x => c.gun(x[0]) < t)?.[1] ?? k.kupon; kup += o * (k.tur === 'tufe' ? c.endeksOrani(TUFE, k, t) ?? 1 : 1); }
  return (f.at(-1)[1] + kup) / b[1] - 1;
}
const SM = Object.entries(G.strip).map(([m, l]) => [c.gun(m), l]);
const ec = {};
/** i. günün strip eğrisi. */
export const egriGun = i => ec[i] ??= c.egri(SM.map(([t, l]) => ({ t, df: i >= l[0] ? l[i - l[0] + 1] : null })).filter(p => p.df && p.t > GUNLER[i]), GUNLER[i]);
/** Veri günü t ya da ondan önceki son günün sırası. */
export const gunIndis = t => { let i = VG.findLastIndex(g => g <= t); return i < 0 ? 0 : i; };
export const VADELER = [[91, '3 ay'], [182, '6 ay'], [364, '1 yıl'], [728, '2 yıl'], [1092, '3 yıl'], [1820, '5 yıl'], [2548, '7 yıl'], [2912, '8 yıl']];
const cm = {};
/** Sabit vadeli par getiri geçmişi, %: her gün strip eğrisinden yeniden hesaplanır. */
export const sabitVade = g => cm[g] ??= GUNLER.map((t, i) => [VG[i], egriGun(i).par(t + g) * 100]);
export const parBugun = g => sabitVade(g).at(-1)[1];
export const geriBak = (s, g) => s.findLast(p => p[0] <= s.at(-1)[0] - g) ?? s[0];
