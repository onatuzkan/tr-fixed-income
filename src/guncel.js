// Verinin güncelliği ziyaretçinin saatine göre denetlenir: günlük değerler gecikmişse veya bir kaynak yanıt vermemişse sayfanın üstünde yazar.
import { V, tarih, BU } from './veri.js';
import { gun } from './calc.js';
import { isGunu, oncekiIsGunu, isGunuFarki } from './takvim.js';
const AD = { tcmb: 'TCMB günlük değerleri', fiyatlar: 'TCMB fiyat geçmişi', istatistik: 'TCMB istatistikleri (TLREF, kur, mevduat, stok)', ihaleler: 'TCMB ihale arşivi', hazine: 'Hazine duyuruları', eurobond: 'Hazine yurt dışı ihraçları', politika: 'Politika faizi ve PPK takvimi', spk: 'SPK bültenleri', beklenti: 'TCMB beklenti anketi', haber: 'PPK metinleri ve duyurular', dis: 'Fed ve ECB duyuruları' };
/** İş → Kaynakça anahtarları. */
export const IS = { tcmb: ['fiyat'], ihaleler: ['ihale'], politika: ['politika', 'takvim', 'kart'], istatistik: ['fon', 'analitik', 'rezerv', 'swap', 'likidite', 'tlref', 'faiz', 'kur', 'tufe', 'beklenti', 'stok', 'bis'], hazine: ['strateji', 'program', 'sonuc', 'dogrudan', 'borc'], eurobond: ['disari'], spk: ['spk'], beklenti: ['anket', 'sektor', 'banka', 'rapor'], haber: ['ppk', 'duyuru'], dis: ['dis'] };
/** Türkiye saatine göre, sitede bulunması gereken son günlük değer. Güncelleme 16.47'de başlar, pay bırakıp 19.00 esas alınır. */
export function beklenen(simdi = Date.now()) { const t = simdi + 3 * 36e5, g = Math.floor(t / 864e5); return isGunu(g) && t % 864e5 >= 19 * 36e5 ? g : oncekiIsGunu(g); }
export function durumOku(simdi = Date.now()) {
  const b = beklenen(simdi), gecikme = isGunuFarki(BU, b), D = V.durum, yanitsiz = Object.keys(AD).filter(k => D[k] && D[k].basari !== D[k].deneme).map(k => ({ k, ad: AD[k], son: D[k].basari }));
  return { gecikme: BU < b ? gecikme : 0, beklenen: b, yanitsiz };
}
export function uyari(simdi) {
  const u = durumOku(simdi), l = [];
  if (u.gecikme) l.push(`<b>Fiyatlar ${tarih(BU)} gününe ait.</b> ${tarih(u.beklenen)} değerleri henüz siteye gelmedi (${u.gecikme} iş günü gecikme). Getiri ve risk hesapları eski fiyatla yapılıyor.`);
  if (u.yanitsiz.length) l.push(`Son güncellemede yanıt vermeyen kaynak: ${u.yanitsiz.map(x => `${x.ad}${x.son ? ` (${tarih(x.son)} verisi gösteriliyor)` : ''}`).join(', ')}.`);
  return l.length ? `<p>${l.join('</p><p>')}</p><a href="#kaynakca">Kaynakların durumu</a>` : '';
}
/** Kaynakça satırı için durum. */
export const kaynakDurumu = k => { const i = Object.keys(IS).find(x => IS[x].includes(k)); if (!i) return { t: 'Sabit belge', s: '' }; const d = V.durum[i]; if (!d) return { t: '–', s: '' }; if (d.basari !== d.deneme) return { t: d.basari ? `Yanıt yok, ${tarih(d.basari)} verisi` : 'Yanıt yok', s: 'eksi' }; if (k === 'fiyat' && durumOku().gecikme) return { t: `${durumOku().gecikme} iş günü gecikmeli`, s: 'eksi' }; return { t: 'Alındı, ' + tarih(d.basari), s: '' }; };
