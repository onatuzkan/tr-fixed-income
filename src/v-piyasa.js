import { chart, zaman, bars, figur, pano, kivil, n, yz, esc } from './chart.js';
import { $, dilim, durum, sakla } from './ui.js';
import { V, PM, SON, liste, tarih, yil, turAdi, seri, son, once, tufeYil, tufeAy, REPO, GECE_AL, GECE_VER, PPK, sabitVade, geriBak, egriGun, gunIndis, GUNLER, reeller, getiriler, donemGetiri, ayAdi, SON_TUFE, BU, VG, ONCE } from './veri.js';
import { kay } from './kaynak.js';
import * as c from './calc.js';

const yF = v => n(v, v % 1 ? 1 : 0), bp = (a, b) => Math.round((a - b) * 100);
/** Bir tahvilin getiri değişimi: ok yönü getiriyi, renk fiyat etkisini gösterir (getiri artışı elinde tutan için kayıptır). */
export const okF = (x, birim, d) => ok(x, birim, d).replace(/arti|eksi/, a => (a === 'arti' ? 'eksi' : 'arti'));
export const ok = (x, birim = 'bp', d = 0) => x == null || !isFinite(x) ? '<span class="sifir">–</span>' : Math.abs(x) < .5 * 10 ** -d ? `<span class="sifir">0 ${birim}</span>` : `<span class="${x > 0 ? 'arti' : 'eksi'}">${x > 0 ? '▲' : '▼'} ${n(Math.abs(x), d)} ${birim}</span>`;
const kpi = (ad, deger, alt, d, renk = 1, git = '') => `<a class="kpi" href="#${git}"><span>${ad}</span><b>${deger}</b><small>${alt}</small>${d ? kivil(d, { w: 120, h: 30, renk }) : ''}</a>`;
export default function (root, git) {
  const d = durum('piyasa2', { karsi: 30 }), L = liste(SON), y2 = sabitVade(728), y5 = sabitVade(1820), y8 = sabitVade(2912), b = s => s.at(-1)[1], gd = s => ok(bp(b(s), s.at(-2)[1])), ad = s => ok(bp(b(s), geriBak(s, 30)[1]));
  const egim = y2.map((p, i) => [p[0], (y8[i][1] - p[1]) * 100]), e0 = b(egim), y1 = p => p.filter(q => q[0] > BU - 370);
  const r4 = reeller().find(k => k.isin === 'TRT080131T12') || reeller().at(-1), rs = getiriler(r4.isin), bas = ((1 + egriGun(GUNLER.length - 1).spot(r4.itfa)) / (1 + r4.y) - 1) * 100;
  const yab = seri('yabAkim').slice(-13), y13 = yab.reduce((s, p) => s + p[1], 0), bek = seri('bekPiyasa');
  root.innerHTML = `<header class="bas"><h1>${e0 < 0 ? `Eğri ters: 2 yıl, 8 yılın ${n(-e0, 0)} baz puan üzerinde` : `Eğri yukarı eğimli: 8 yıl, 2 yılın ${n(e0, 0)} baz puan üzerinde`}</h1><p>TCMB gösterge değerleri, ${tarih(BU)}. Getiriler yıllık bileşiktir.</p></header>
  <div class="kpiler">
  ${kpi('2 yıl', yz(b(y2) / 100), `gün ${gd(y2)} · ay ${ad(y2)}`, y2, 1, 'egriler')}
  ${kpi('5 yıl', yz(b(y5) / 100), `gün ${gd(y5)} · ay ${ad(y5)}`, y5, 1, 'egriler')}
  ${kpi('8 yıl', yz(b(y8) / 100), `gün ${gd(y8)} · ay ${ad(y8)}`, y8, 1, 'egriler')}
  ${kpi('4 yıl reel', yz(r4.y), `başabaş enflasyon %${n(bas, 1)}`, rs, 3, 'kiymet-' + r4.isin)}
  ${kpi('Politika faizi', '%' + n(PM.politika.faiz), `sonraki PPK ${tarih(PM.politika.sonraki)}`, y1(REPO.flatMap((p, i) => i ? [[p[0] - 1, REPO[i - 1][1]], p] : [p])), 2, 'faizler')}
  ${kpi('TLREF', '%' + n(PM.tlref.deger), `fonlama maliyeti %${n(PM.aofm)}`, y1(seri('tlref')), 2, 'faizler')}
  ${kpi('TÜFE yıllık', '%' + n(b(tufeYil)), `${SON_TUFE.ad}, aylık %${n(b(tufeAy))}`, tufeYil.slice(-24), 4, 'faizler')}
  ${kpi('12 ay beklenti', '%' + n(b(bek)), `önceki ay %${n(bek.at(-2)[1])}`, bek.slice(-24), 4, 'faizler')}
  ${kpi('Yabancı DİBS', `$${n(son('yabStok')[1] / 1e3, 1)} mr`, `13 haftada ${ok(y13 / 1e3, 'mr $', 1)}`, seri('yabStok').slice(-52), 1, 'stok')}
  ${kpi('USD/TRY', n(PM.usdtry, 4), `yıllık ${ok((PM.usdtry / once('usd', 364)[1] - 1) * 100, '%', 1)}`, y1(seri('usd')), 0, 'kaynakca')}</div>
  <div class="iki yedi">
   ${figur('py-egri', 'Verim eğrisi', 'Nokta sabit getirili bir ISIN, çizgi strip fiyatlarından kurulan spot eğridir. Kıymeti açmak için noktaya tıkla.', kay('fiyat')).replace('<div class="eylem">', `<div class="eylem">${dilim('py-karsi', [[7, '1 hafta'], [30, '1 ay'], [91, '3 ay'], [182, '6 ay'], [364, '1 yıl']], d.karsi)}`)}
   ${pano('Vadelere göre getiri', `<div class="scroll"><table class="siki seyir" id="py-vade"></table></div>`, { not: 'Sabit vadeli par getiri ve baz puan değişimi', kaynak: kay('fiyat') })}</div>
  <div class="iki">
   ${figur('py-tarih', 'Getiri geçmişi', '2, 5 ve 8 yıl vadeli par getiri', kay('fiyat'), '1A 3A 6A 1Y')}
   ${figur('py-faiz', 'Politika faizi, koridor ve gecelik faiz', '', kay('politika', 'fon', 'tlref'), '6A 1Y 3Y Tümü')}</div>
  <div class="iki">
   ${pano('Günün hareketleri', `<div class="scroll"><table class="siki tik" id="py-har"></table></div>`, { not: `${tarih(ONCE)} – ${tarih(BU)}, bileşik getiri değişimi`, kaynak: kay('fiyat') })}
   ${pano('Takvim', `<div class="scroll"><table class="siki" id="py-tak"></table></div>`, { not: 'İhraçlar, PPK kararları ve yaklaşan itfalar', kaynak: kay('strateji', 'takvim') })}</div>
  <div class="iki">
   ${figur('py-yab', 'Yurt dışı yerleşiklerin haftalık DİBS alımı', 'Milyon dolar, net kesin alım. Son 26 hafta', kay('stok'))}
   ${figur('py-enf', 'Enflasyon ve beklenti', 'TÜFE yıllık değişim ve piyasa katılımcılarının 12 ay sonrası beklentisi, %', kay('tufe', 'beklenti'), '1Y 3Y Tümü')}</div>`;

  $('#py-vade').innerHTML = `<thead><tr><th>Vade</th><th>Getiri</th><th>1 gün</th><th>1 hafta</th><th>1 ay</th><th>1 yıl</th><th>12 ay</th></tr></thead><tbody>${[[91, '3 ay'], [182, '6 ay'], [364, '1 yıl'], [728, '2 yıl'], [1092, '3 yıl'], [1820, '5 yıl'], [2548, '7 yıl'], [2912, '8 yıl']].map(([g, a]) => { const s = sabitVade(g), z = b(s), q = x => ok(bp(z, geriBak(s, x)[1]), ''); return `<tr><td>${a}</td><td><b>${n(z)}</b></td><td>${ok(bp(z, s.at(-2)[1]), '')}</td><td>${q(7)}</td><td>${q(30)}</td><td>${q(364)}</td><td>${kivil(s, { w: 78, h: 20, alan: false })}</td></tr>`; }).join('')}<tr class="ara"><td>8Y − 2Y</td><td><b>${n(e0, 0)}</b></td><td>${ok(e0 - egim.at(-2)[1], '', 0)}</td><td>${ok(e0 - geriBak(egim, 7)[1], '', 0)}</td><td>${ok(e0 - geriBak(egim, 30)[1], '', 0)}</td><td>${ok(e0 - geriBak(egim, 364)[1], '', 0)}</td><td>${kivil(egim, { w: 78, h: 20, alan: false, renk: 3 })}</td></tr></tbody>`;
  const sab = L.filter(k => (k.tur === 'sabit' && !k.kira || k.tur === 'iskontolu') && k.kalan > 20), i1 = GUNLER.length - 1;
  const egriD = i => { const e = egriGun(i), t = GUNLER[i]; return Array.from({ length: 80 }, (_, j) => { const q = 30 + (Math.min(e.son - t, 3180) - 30) * j / 79; return [yil(q), e.spot(t + q) * 100]; }); };
  const ciz = () => { const i = gunIndis(BU - +d.karsi);
    chart($('#py-egri'), { h: 392, ad: 'Verim eğrisi', xad: 'Vadeye kalan yıl', fx: yF, fxt: v => n(v, 2) + ' yıl', fy: v => '%' + n(v, 1), x0: 0, sec: p => git('kiymet-' + p[2]),
      series: [{ ad: `Spot eğri, ${tarih(VG[i])}`, renk: 2, kesik: true, d: egriD(i) }, { ad: `Spot eğri, ${tarih(BU)}`, renk: 1, d: egriD(i1) }, { ad: 'Kıymetler', renk: 1, tip: 'nokta', d: sab.map(k => [yil(k.kalan), k.y * 100, k.isin]) }] }); };
  root.addEventListener('input', ev => { if (ev.target.name === 'py-karsi') { d.karsi = +ev.target.value; sakla(); ciz(); } }); ciz();
  const pf = v => '%' + n(v, 1);
  zaman($('#py-tarih'), { h: 262, uc: true, varsayilan: '1Y', fy: pf, series: [{ ad: '2 yıl', renk: 1, d: y2 }, { ad: '5 yıl', renk: 2, d: y5 }, { ad: '8 yıl', renk: 3, d: y8 }] });
  zaman($('#py-faiz'), { h: 262, uc: true, varsayilan: '1Y', fy: pf, series: [{ ad: 'Gecelik borç verme', renk: 0, d: GECE_VER, basamak: true, kesik: true }, { ad: 'Politika faizi', renk: 2, d: REPO, basamak: true }, { ad: 'Gecelik borç alma', renk: 0, d: GECE_AL, basamak: true, kesik: true }, { ad: 'TLREF', renk: 1, d: seri('tlref') }] });
  zaman($('#py-enf'), { h: 240, uc: true, varsayilan: '3Y', fxt: ayAdi, fy: pf, series: [{ ad: 'TÜFE yıllık', renk: 4, d: tufeYil }, { ad: '12 ay sonrası beklenti', renk: 1, d: bek }] });
  const ya = seri('yabAkim').slice(-26); bars($('#py-yab'), { h: 240, cats: ya.map(p => tarih(p[0]).slice(0, 5)), tam: ya.map(p => `${tarih(p[0])} haftası`), stacks: [{ ad: 'milyon $', renk: 1, eksi: 2, v: ya.map(p => p[1]) }] });
  const har = L.filter(k => k.dy != null && k.kalan > 90 && !k.kira && k.tur !== 'tufe').sort((a, z) => Math.abs(z.dy) - Math.abs(a.dy)).slice(0, 8);
  $('#py-har').innerHTML = `<thead><tr><th class="name">ISIN</th><th>İtfa</th><th>Kirli fiyat</th><th>Bileşik</th><th>Günlük</th><th>1 ay getiri</th></tr></thead><tbody>${har.map(k => `<tr data-git="kiymet-${esc(k.isin)}"><td class="name"><a href="#kiymet-${esc(k.isin)}">${esc(k.isin)}</a></td><td>${tarih(k.itfa)}</td><td>${n(k.kirli, 3)}</td><td>${yz(k.y)}</td><td>${okF(k.dy)}</td><td>${yz(donemGetiri(k.isin, 30), 1)}</td></tr>`).join('')}</tbody>`;
  const olay = [...V.hazine.strateji.takvim.map(t => [t[0], t[3], t[5].replace(' / ', ', ')]), ...PPK.map(t => [t, 'Para Politikası Kurulu kararı', 'TCMB']), ...L.filter(k => k.kalan < 60 && !['ozel'].includes(k.tur)).map(k => [c.iso(k.itfa), `${k.isin} itfası`, turAdi(k)])].filter(o => c.gun(o[0]) > BU).sort((a, z) => a[0] < z[0] ? -1 : 1).slice(0, 9);
  $('#py-tak').innerHTML = `<thead><tr><th>Tarih</th><th>Olay</th><th>Yöntem</th></tr></thead><tbody>${olay.map(o => `<tr><td>${tarih(o[0])}</td><td class="sar">${esc(o[1])}</td><td>${esc(o[2])}</td></tr>`).join('')}</tbody>`;
}
