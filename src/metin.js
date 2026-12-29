// PPK metinlerinde kural tabanlı ton ölçümü. Sözlük açıktır, her cümlenin neden işaretlendiği ekranda görünür.
const SAHIN = /yukarı yönlü|risk(?!li| iştah)|bozulma|katılı[kğ]|sıkılaştır|jeopolitik|yüksek (?:seyir|seviye|seyr|enflasyon)|güçlü(?: talep| seyr)|canlı|ihtiyatlı|belirsizli|yüksel(?:iş|t|en|miş)|art(?:ış|arak|tığı|an)|baskı/gi;
const GUVERCIN = /gerile(?!t)|iyileş|düzelme|zayıf|yavaşla|ılımlı|düşüş|dengelen|sınırlı|dezenflasyonist|azal|aşağı yönlü|indir/gi;
export const cumleler = t => t.replace(/([’'])\s/g, '$1 ').split(/(?<=[.;])\s+(?=[A-ZÇĞİÖŞÜ])/).map(x => x.trim()).filter(x => x.length > 15);
const KARAR = /ihale faiz oranı|gecelik vadede|düzeyine|sabit tutulmasına|indirilmesine|yükseltilmesine|Toplantı Özeti/i;
/** Karar cümleleri ölçüm dışıdır, yoksa ton faizin kendisini ölçerdi. */
export function ton(metin) {
  const C = cumleler(metin).map(c => { const k = KARAR.test(c), s = k ? [] : c.match(SAHIN) || [], g = k ? [] : c.match(GUVERCIN) || []; return { c, k, s, g }; }), s = C.reduce((a, x) => a + x.s.length, 0), g = C.reduce((a, x) => a + x.g.length, 0);
  return { C, s, g, puan: s + g ? (s - g) / (s + g) * 100 : 0 };
}
const sade = c => c.toLocaleLowerCase('tr').replace(/[^\p{L}\d ]/gu, '').split(/\s+/).filter(Boolean);
/** İki metnin cümle eşleşmesi: her yeni cümle için en benzer eski cümle ve kelime farkı. */
export function fark(eski, yeni) {
  const E = cumleler(eski), Y = cumleler(yeni), kul = new Set(), benzer = (a, b) => { const A = new Set(sade(a)), B = new Set(sade(b)); let k = 0; for (const x of A) if (B.has(x)) k++; return 2 * k / (A.size + B.size); };
  const s = Y.map(y => { let en = -1, u = .5; E.forEach((e, i) => { if (kul.has(i)) return; const b = benzer(e, y); if (b > u) { u = b; en = i; } }); if (en < 0) return { tip: 'yeni', y }; kul.add(en); return sade(E[en]).join() === sade(y).join() ? { tip: 'ayni', y } : { tip: 'degisti', y, e: E[en], k: kelime(E[en], y) }; });
  return { s, cikan: E.filter((_, i) => !kul.has(i)) };
}
function kelime(a, b) { const A = a.split(' '), B = b.split(' '), L = Array.from({ length: A.length + 1 }, () => new Uint16Array(B.length + 1)); for (let i = A.length - 1; i >= 0; i--) for (let j = B.length - 1; j >= 0; j--) L[i][j] = A[i] === B[j] ? L[i + 1][j + 1] + 1 : Math.max(L[i + 1][j], L[i][j + 1]);
  const o = []; let i = 0, j = 0; const ek = (t, w) => { if (o.at(-1)?.[0] === t) o.at(-1)[1] += ' ' + w; else o.push([t, w]); }; while (i < A.length || j < B.length) { if (i < A.length && j < B.length && A[i] === B[j]) { ek('=', A[i]); i++; j++; } else if (i < A.length && (j >= B.length || L[i + 1][j] >= L[i][j + 1])) ek('-', A[i++]); else ek('+', B[j++]); } return o; }
/** Duyuru başlığından konu ve etki kanalı. Yön tahmini değil, nereye bakılacağını söyler. */
export const KONU = [[/^Faiz Oranlarına/, 'Faiz kararı', 'Kısa vadeli getiri, TLREF ve mevduat', 'beklenti-faiz'], [/Toplantı Özeti/, 'PPK özeti', 'Sonraki toplantı beklentisi, eğrinin kısa ucu', 'haber'], [/Makroihtiyati/, 'Makroihtiyati', 'Kredi ve mevduat faizi, bankaların DİBS talebi', 'faizler'], [/Likidite|Depo|Swap|Vadeli Döviz/i, 'Likidite', 'TLREF ile politika faizi arasındaki fark', 'faizler'], [/Enflasyon Raporu/, 'Enflasyon Raporu', 'Yıl sonu tahminleri, reel faiz', 'beklenti-enflasyon'], [/İhale/, 'İhale', 'İhale vadesinde arz ve getiri', 'ihraclar-ihale'], [/Strateji|Finansman Program/, 'Borçlanma programı', 'Vadelere göre arz, vade primi', 'ihraclar'], [/Borç Stoku|Alacak/, 'Borç stoku', 'Borç yapısı', 'stok'], [/Nakit/, 'Nakit dengesi', 'Gelecek ayların borçlanma ihtiyacı', 'ihraclar'], [/Kira Sertifika|Doğrudan Satış|Altın|Tahvil|Eurobond|Dolar|Euro|Avro/i, 'İhraç', 'Arz, kira sertifikası ve döviz cinsi kıymetler', 'ihraclar-dogrudan'], [/Piyasa Yapıcı/, 'Piyasa yapıcılığı', 'İkincil piyasa likiditesi', 'ihraclar'], [/SPK Bülteni/, 'SPK bülteni', 'Özel sektör ihraç tavanları', 'ihraclar-ozel']];
/** Konunun en çok ilgilendirdiği vade dilimi. Sabit eşlemedir. */
export const DILIM = { 'Faiz kararı': 'Kısa', 'PPK özeti': 'Kısa', Makroihtiyati: 'Kısa', Likidite: 'Kısa', 'Enflasyon Raporu': 'Orta, uzun', İhale: 'İhale vadesi', 'Borçlanma programı': 'Tüm eğri', 'Borç stoku': 'Uzun', 'Nakit dengesi': 'Tüm eğri', İhraç: 'İhraç vadesi', 'Piyasa yapıcılığı': 'Tüm eğri', 'SPK bülteni': 'Özel sektör', 'Fed ve ECB': 'Eurobond, uzun' };
export const konu = (t, kurum = '') => (kurum === 'Fed' || kurum === 'ECB' ? [null, 'Fed ve ECB', 'Dolar ve avro faizi, eurobond primi, yabancı girişi', 'eurobond'] : KONU.find(k => k[0].test(t)) || [null, 'Diğer', '', '']);
