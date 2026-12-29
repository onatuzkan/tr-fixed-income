// Hazine ihale dosyası: talep, fiyatlama ve sonraki piyasa hareketi tek kayıtta.
import * as c from './calc.js'; import { yuzdelik } from './model.js';
import { BU, liste, SON, getiriler, sabitVade, VADELER } from './veri.js'; import { IHALE } from './v-ihraclar.js';
/** Karşılaştırma grubu: aynı türde ve benzer vadede ihaleler. */
export const grup = x => { const g = c.gun(x.vade) - c.gun(x.valor), t = x.isin.startsWith('TRB') || /^\d+T$/.test(x.kod || '') ? 'Kuponsuz' : /T2$/.test(x.kod || '') ? 'Sabit kuponlu' : 'Değişken ya da endeksli'; return `${t}, ${g < 420 ? '1 yıla kadar' : g < 1000 ? '2 yıl' : g < 2000 ? '3 – 5 yıl' : '6 yıl ve üzeri'}`; };
export const kars = x => (x.kabul ? x.teklif / x.kabul : null);
/** Kuyruk: kabul edilen en yüksek faiz eksi ortalama, baz puan. Büyükse Hazine son alıcıyı çekmek için faizi yükseltmiştir. */
export const kuyruk = x => (x.enyuksek == null || x.bilesik == null ? null : (x.enyuksek - x.bilesik) * 100);
const YENI = IHALE.filter(x => x.doviz === 'TRY' && x.ihale >= '2021'), GR = Object.groupBy ? Object.groupBy(YENI, grup) : YENI.reduce((o, x) => ((o[grup(x)] ??= []).push(x), o), {});
const sirala = (l, v) => (l.length < 6 || v == null ? null : l.filter(z => z < v).length / l.length);
export function dosya(x) {
  const t = c.gun(x.ihale), g = grup(x), onc = (GR[g] ?? []).filter(z => z.ihale < x.ihale).slice(-12), k = kars(x), q = kuyruk(x), vade = c.gun(x.vade) - c.gun(x.valor);
  const kp = sirala(onc.map(kars).filter(v => v != null), k), qp = sirala(onc.map(kuyruk).filter(v => v != null), q);
  // Talep sözü: teklif/kabul ve kuyruğun grubun son 12 ihalesindeki yerinden kuralla üretilir.
  const puan = kp == null ? null : kp - (qp ?? .5) + .5, talep = puan == null ? 'karşılaştırma için az ihale' : puan > .7 ? 'güçlü talep' : puan < .3 ? 'zayıf talep' : 'olağan talep';
  const var_ = liste(SON).some(z => z.isin === x.isin && ['sabit', 'iskontolu'].includes(z.tur)), s = var_ ? getiriler(x.isin) : [], kendi = s.length && s[0][0] < t, yk = VADELER.reduce((a, b) => (Math.abs(b[0] - vade) < Math.abs(a[0] - vade) ? b : a));
  const S = kendi ? s : sabitVade(yk[0]), once = S.findLast(p => p[0] < t), taze = once && t - once[0] <= 7, son = n => { const h = t + n; if (h > BU || !taze) return null; const p = S.findLast(z => z[0] <= h); return p[0] > once[0] ? (p[1] - once[1]) * 100 : null; };
  return { x, t, g, onc, kars: k, kuyruk: q, med: { kars: onc.length ? yuzdelik(onc.map(kars).filter(v => v != null), .5) : null, kuyruk: onc.some(z => kuyruk(z) != null) ? yuzdelik(onc.map(kuyruk).filter(v => v != null), .5) : null }, talep, olcu: kendi ? x.isin : `${yk[1]} getiri`, kendi, once: taze ? once[1] : null, prim: kendi && taze && x.bilesik ? (x.bilesik - once[1]) * 100 : null, sonra: [0, 1, 7, 30].map(son), S };
}
