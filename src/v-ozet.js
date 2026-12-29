// Günün özeti: açılış sayfası. Cümleler veriden kuralla kurulur; tahmin ve yorum içermez.
import { bars, figur, pano, n, esc } from './chart.js';
import { $, durum, kpiler } from './ui.js';
import { PM, SON, ONCEKI, v0, liste, tarih, seri, sabitVade, geriBak, bul } from './veri.js';
import * as c from './calc.js'; import { birim } from './portfoy.js'; import { izlenen, yildiz } from './izle.js';
import { NET, LIK, fark } from './masa.js'; import { AKIS, DOSYA, benzer, olagan } from './olay.js'; import { DILIM } from './metin.js'; import { basin } from './v-haber.js';
import { TAKVIM, icinde, gunAdi, kala } from './gundem.js'; import { ok } from './v-piyasa.js'; import { kay } from './kaynak.js';
const VD = [[91, '3 ay'], [182, '6 ay'], [364, '1 yıl'], [728, '2 yıl'], [1092, '3 yıl'], [1820, '5 yıl'], [2548, '7 yıl'], [2912, '8 yıl']];
const son = s => s.at(-1)[1], yon = (x, a = 'yükseldi', b = 'geriledi') => (x > 0 ? a : b), bpS = x => `${n(Math.abs(x), 0)} baz puan`;
export default function (root) {
  const H = VD.map(([g, ad]) => { const s = sabitVade(g), d = i => (s.at(-1)[1] - s.at(i)[1]) * 100; return { g, ad, s, y: son(s), gun: d(-2), hafta: (son(s) - geriBak(s, 7)[1]) * 100 }; });
  const en = H.reduce((a, b) => (Math.abs(b.gun) > Math.abs(a.gun) ? b : a)), art = H.filter(x => x.gun > .5).length, az = H.filter(x => x.gun < -.5).length;
  const yil = en.s.slice(-251), gf = yil.slice(1, -1).map((p, i) => Math.abs(p[1] - yil[i][1]) * 100), sira = Math.round(gf.filter(x => x < Math.abs(en.gun)).length / gf.length * 100);
  const y2 = H[3], y8 = H[7], e1 = (y8.y - y2.y) * 100, e0 = e1 - (y8.gun - y2.gun), tl = seri('tlref'), ust = (son(tl) - PM.politika.faiz) * 100, ya = seri('yabAkim').at(-1), dz = DOSYA.reduce((a, b) => (b.t > a.t ? b : a));
  const duz = Math.abs(en.gun) < 5, bas = duz ? `Eğri yerinde: en büyük günlük hareket ${bpS(en.gun)}` : `${en.ad} getirisi bir günde ${bpS(en.gun)} ${yon(en.gun)}`;
  const M = [
    ['Eğri', `Sekiz vadenin ${art} tanesinde getiri arttı, ${az} tanesinde azaldı. En çok hareket eden ${en.ad}: %${n(en.y, 2)}. ${sira >= 50 ? `Son bir yılda günlerin yüzde ${sira} kadarında hareket bundan küçüktü.` : 'Son bir yılın günlerine göre küçük bir hareket.'}`, 'egriler', 'Verim eğrisi'],
    ['Eğim', `8 yıl ile 2 yıl arasındaki fark ${n(e1, 0)} baz puan. ${Math.abs(e1 - e0) < .5 ? 'Bir önceki güne göre değişmedi.' : `Bir önceki gün ${n(e0, 0)} idi; ${Math.abs(e1) < Math.abs(e0) ? 'eğri yataylaştı' : e1 < 0 ? 'ters eğim derinleşti' : 'eğri dikleşti'}.`}`, 'egriler', 'Eğriyi karşılaştır'],
    ['Gecelik faiz', `TLREF %${n(son(tl), 2)}, politika faizinin ${bpS(ust)} ${ust >= 0 ? 'üzerinde' : 'altında'}. TCMB’nin ortalama fonlama maliyeti %${n(PM.aofm, 2)}.`, 'faizler', 'Faizler'],
    ['TCMB', `Piyasadan net ${n(Math.abs(son(LIK)), 0)} milyar TL ${son(LIK) < 0 ? 'çekiyor' : 'fonluyor'}. Net rezerv $${n(son(NET), 1).replace('−', '-')} milyar, dört haftada ${n(Math.abs(fark(NET, 28)), 1)} milyar dolar ${yon(fark(NET, 28), 'arttı', 'azaldı')}.`, 'tcmb', 'TCMB masası'],
    ['Yabancı yatırımcı', `${tarih(ya[0])} haftasında net ${n(Math.abs(ya[1]), 0)} milyon dolar DİBS ${yon(ya[1], 'aldı', 'sattı')}.`, 'stok', 'Stok ve yatırımcı'],
    ['Son PPK', `${tarih(dz.t)} kararı: ${dz.fark ? `${bpS(dz.fark)} ${yon(dz.fark, 'artış', 'indirim')}` : 'değişiklik yok'}, faiz %${n(dz.karar, 2)}. ${dz.surpriz == null ? '' : dz.surpriz ? `Anketin en sık yanıtından ${bpS(dz.surpriz)} ${dz.surpriz > 0 ? 'yüksek' : 'düşük'}.` : 'Anketin en sık yanıtıyla aynı.'}`, 'ppk', 'PPK dosyası'],
  ];
  const Y = icinde(7), P = TAKVIM.find(x => x.ad === 'PPK kararı'), D = AKIS.filter(x => x.t <= v0 && v0 - x.t <= 14).slice(0, 6), DU = D.length ? D : AKIS.slice(0, 4);
  root.innerHTML = `<header class="bas"><h1>${bas}</h1><p>${tarih(SON)}, ${gunAdi(v0)}. Bir önceki iş günü ${tarih(ONCEKI)} ile karşılaştırılır. Cümleler resmi veriden kuralla kurulur, tahmin içermez.</p></header>
  ${kpiler([['2 yıl', `%${n(y2.y, 2)}`, `gün ${ok(y2.gun)}`, 'egriler'], ['5 yıl', `%${n(H[5].y, 2)}`, `gün ${ok(H[5].gun)}`, 'egriler'], ['TLREF', `%${n(son(tl), 2)}`, `gün ${ok((son(tl) - tl.at(-2)[1]) * 100)}`, 'faizler'], ['Net rezerv', `${son(NET) < 0 ? '−' : ''}$${n(Math.abs(son(NET)), 1)} mr`, `4 hafta ${ok(fark(NET, 28), 'mr $', 1)}`, 'tcmb'], ['Sonraki PPK', P ? kala(P.t) : '–', P ? tarih(P.t) : 'takvim açıklanmadı', 'ppk']])}
  <div class="iki yedi">${pano('Bugün öne çıkanlar', `<dl class="gunluk">${M.map(([a, b, g, l]) => `<div><dt>${a}</dt><dd>${b} <a href="#${g}">${l}</a></dd></div>`).join('')}</dl>`, { kaynak: kay('fiyat', 'tlref', 'analitik', 'stok') })}
  ${figur('oz-vade', 'Hangi vade hareket etti?', 'Par getiri değişimi, baz puan', kay('fiyat'))}</div>
  <div class="iki">${pano('Gelen duyurular ve ilgili vadeler', '<div class="scroll"><table class="siki" id="oz-duy"></table></div>', { not: `Olağan iki iş günlük hareket 2 yılda ${n(olagan(728), 0)} baz puandır. “Benzer günler”, aynı konulu günlerde 2 yıl getirisinin ortanca hareketidir`, kaynak: kay('duyuru', 'dis', 'fiyat'), sag: '<a class="dug" href="#haber">Tüm akış</a>' })}
  ${pano('Önümüzdeki yedi gün', '<div class="scroll"><table class="siki" id="oz-tak"></table></div>', { not: 'TÜFE günü kuraldan hesaplanır, diğerleri resmi takvimdendir', kaynak: kay('takvim', 'strateji') })}</div>
  <div id="oz-ben"></div>`;
  bars($('#oz-vade'), { h: 300, cats: H.map(x => x.ad), fy: v => n(v, 0), stacks: [{ ad: '1 gün', renk: 1, eksi: 2, v: H.map(x => x.gun) }] });
  $('#oz-duy').innerHTML = `<thead><tr><th>Tarih</th><th>Duyuru</th><th>Vade</th><th>Benzer günler</th><th>Haberler</th></tr></thead><tbody>${DU.map(x => { const b = benzer(x.konu[1]), m = b.n >= 5 ? b.oz[1].ortanca : null; return `<tr><td>${tarih(x.t).slice(0, 5)}</td><td class="sar genis"><a href="${esc(x.url)}" target="_blank" rel="noopener"${x.konu[1] === 'Fed ve ECB' ? ' lang="en"' : ''}>${esc(x.ad)}</a> <small>${x.kurum}, ${x.konu[1]}</small></td><td>${DILIM[x.konu[1]] ?? '–'}</td><td>${m == null ? '–' : `±${n(m, 0)} bp`}</td><td><a href="${esc(basin(x.konu[1], x.t))}" target="_blank" rel="noopener noreferrer">Basında</a></td></tr>`; }).join('')}</tbody>`;
  $('#oz-tak').innerHTML = `<thead><tr><th>Gün</th><th>Kalan</th><th>Olay</th><th>Tür</th></tr></thead><tbody>${(Y.length ? Y : TAKVIM.slice(0, 4)).slice(0, 9).map(x => `<tr><td>${tarih(x.t).slice(0, 5)} ${gunAdi(x.t)}</td><td>${kala(x.t)}</td><td class="sar"><a href="#${x.git}">${esc(x.ad)}</a></td><td>${x.tur}</td></tr>`).join('')}</tbody>`;
  const eski = Object.fromEntries(liste(ONCEKI).map(k => [k.isin, k])), vE = c.gun(ONCEKI), yuzde = k => (k.kirli / eski[k.isin].kirli - 1) * 100;
  // Arada kupon ya da itfa ödenen kıymetin fiyatı kendiliğinden düşer; günlük değişime katılmaz.
  const temiz = k => k && eski[k.isin]?.kirli && (k.tur === 'ozel' || !c.akimlar(eski[k.isin], vE).some(f => f.o <= v0));
  const ben = () => {
    const q = durum('portfoy', { satir: [] }).satir.map(s => ({ s, k: bul(s.isin) })), t = q.filter(x => temiz(x.k)), top = q.reduce((a, { s, k }) => a + (k ? s.nominal / birim(k) * k.kirli : 0), 0), dg = t.reduce((a, { s, k }) => a + s.nominal / birim(k) * (k.kirli - eski[k.isin].kirli), 0), I = izlenen().map(bul).filter(Boolean), kutu = $('#oz-ben'); if (!kutu) return;
    kutu.className = 'iki'; kutu.innerHTML = `${pano('Portföyün bugün', q.length ? `${kpiler([['Bugünkü değer', `${n(top, 0)} TL`, `${q.length} kıymet`], ['Günlük değişim', ok(dg, 'TL'), t.length < q.length ? `${q.length - t.length} kıymet hariç: ödeme günü ya da eksik fiyat` : `portföyün %${n(Math.abs(dg) / (top || 1) * 100, 2)} kadarı`]])}` : '<p class="metin">Portföyünü bir kez girersen günlük değer değişimi burada görünür. Bilgiler yalnız bu tarayıcıda kalır.</p>', { sag: `<a class="dug" href="#portfoy">${q.length ? 'Portföyü aç' : 'Portföy gir'}</a>`, kaynak: kay('fiyat') })}
    ${pano('İzlediğin kıymetler', I.length ? `<div class="scroll"><table class="siki"><thead><tr><th></th><th>ISIN</th><th>İtfa</th><th>Getiri</th><th>Günlük</th><th>Fiyat, gün</th></tr></thead><tbody>${I.slice(0, 8).map(k => `<tr data-git="kiymet-${esc(k.isin)}"><td>${yildiz(k.isin)}</td><td><a href="#kiymet-${esc(k.isin)}">${esc(k.isin)}</a></td><td>${tarih(k.itfa)}</td><td>${k.y == null ? '–' : '%' + n(k.y * 100, 2)}</td><td>${ok(k.dy)}</td><td>${temiz(k) ? ok(yuzde(k), '%', 2) : '–'}</td></tr>`).join('')}</tbody></table></div>` : '<p class="metin">Kıymetler listesinde bir ISIN’in yıldızına basarsan günlük değişimi burada görünür.</p>', { sag: '<a class="dug" href="#kiymetler">Kıymet seç</a>', kaynak: kay('fiyat') })}`;
  };
  ben(); const dinle = () => (root.isConnected ? ben() : document.removeEventListener('izle', dinle)); document.addEventListener('izle', dinle);
}
