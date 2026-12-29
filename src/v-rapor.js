// Tek sayfa A4 rapor: seçilen günün özeti ve isteğe bağlı portföy. PDF'i tarayıcının yazdırma penceresi üretir.
import { chart, n, esc } from './chart.js'; import { $, anahtar, durum, sakla } from './ui.js';
import { BU, VG, v0, seri, tarih, geriBak, egriGun, GUNLER, gunIndis, yil, tufeYil, REPO, turAdi, PM, tlrefKupon } from './veri.js';
import * as c from './calc.js'; import * as p from './portfoy.js'; import { gunOzeti, portfoyGunu } from './v-ozet.js'; import { TAKVIM, gunAdi } from './gundem.js'; import { AKIS } from './olay.js';
const son = s => s.at(-1)[1], isa = (v, d = 0) => (v == null ? '–' : `${v > .5 * 10 ** -d ? '+' : v < -.5 * 10 ** -d ? '−' : ''}${n(Math.abs(v), d)}`);
export default function (root, git, secilen) {
  const d = durum('rapor', { pf: true }), ist = /^\d{8}$/.test(secilen || '') ? c.gun(secilen.replace(/^(\d{4})(\d\d)(\d\d)$/, '$1-$2-$3')) : BU, t = VG.findLast(x => x <= Math.max(VG[7], ist)) ?? BU, bugun = t === BU;
  const z = gunOzeti(t), kes = s => s.slice(0, s.findLastIndex(q => q[0] <= t) + 1), P = portfoyGunu(), pf = bugun && P.say > 0, usd = kes(seri('usd')), A = AKIS.filter(x => x.t <= t && t - x.t <= 14).slice(0, 5), T = bugun ? TAKVIM.slice(0, 5) : [];
  const KPI = [['Politika faizi', '%' + n(son(kes(REPO)), 2)], ['TLREF', '%' + n(son(z.tl), 2)], ...(bugun ? [['TÜFE, yıllık', '%' + n(son(tufeYil), 2)]] : []), ['USD/TRY', n(son(usd), 4)], ['Net rezerv', `${son(z.net) < 0 ? '−' : ''}$${n(Math.abs(son(z.net)), 1)} mr`], ['Net fonlama', `${n(son(z.lik), 0)} mr TL`]];
  const liste = (ad, l) => (l.length ? `<section><h2>${ad}</h2><ul>${l.map(([a, b]) => `<li><b>${tarih(a).slice(0, 5)}</b> ${esc(b)}</li>`).join('')}</ul></section>` : '');
  root.innerHTML = `<div class="rapor-arac"><a class="dug" href="#ozet${bugun ? '' : '-' + c.iso(t).replaceAll('-', '')}">‹ Özete dön</a><button type="button" class="dug ana" id="ra-yaz">PDF olarak kaydet</button>${pf ? anahtar('ra-pf', 'Portföyümü ekle', d.pf) : ''}<p class="not">Açılan pencerede hedef olarak “PDF olarak kaydet” seçeneğini seç.${bugun && !P.say ? ' Portföyünü girersen rapora eklenir.' : ''}</p></div>
  <article class="rapor"><header><div><b>Sabit Getiri Terminali</b><span>Günlük rapor</span></div><p>${tarih(t)} ${gunAdi(t)}<small>valör ${tarih(GUNLER[z.i])}</small></p></header>
  <h1>${z.baslik}</h1>
  <div class="ra-kpi">${KPI.map(([a, b]) => `<div><span>${a}</span><b>${b}</b></div>`).join('')}</div>
  <div class="ra-iki"><section><h2>Getiriler</h2><table data-ham><thead><tr><th>Vade</th><th>Getiri, %</th><th>1 gün</th><th>1 hafta</th><th>1 ay</th></tr></thead><tbody>${z.H.map(x => `<tr><td>${x.ad}</td><td><b>${n(x.y, 2)}</b></td><td>${isa(x.gun)}</td><td>${isa(x.hafta)}</td><td>${isa((x.y - geriBak(x.s, 30)[1]) * 100)}</td></tr>`).join('')}</tbody></table><p class="dip">Par getiri, yıllık bileşik. Değişimler baz puan.</p></section><section><h2>Verim eğrisi</h2><div id="ra-egri"></div></section></div>
  <section><h2>Öne çıkanlar</h2><dl>${z.M.map(([a, b]) => `<div><dt>${a}</dt><dd>${b}</dd></div>`).join('')}</dl></section>
  <div class="ra-iki">${liste('Son duyurular', A.map(x => [x.t, `${x.kurum}: ${x.ad}`]))}${liste('Takvim', T.map(x => [x.t, x.ad]))}</div>
  <div id="ra-port"></div>
  <footer>Kaynak: TCMB, Hazine ve Maliye Bakanlığı, Borsa İstanbul, TÜİK. Fiyatlar TCMB’nin gösterge niteliğindeki değerleridir, işlem fiyatı değildir. Yatırım tavsiyesi değildir. onatuzkan.github.io/tr-fixed-income</footer></article>`;
  const E = [[gunIndis(t - 30), 'Bir ay önce', 0, true], [z.i, tarih(t), 1, false]].map(([i, ad, renk, kesik]) => { const e = egriGun(i), g = GUNLER[i], u = Math.min(e.son - g, 3100); return { ad, renk, kesik, d: Array.from({ length: 60 }, (_, j) => { const q = 60 + (u - 60) * j / 59; return [yil(q), e.spot(g + q) * 100]; }) }; });
  chart($('#ra-egri'), { h: 205, x0: 0, xad: 'Vade (yıl)', fx: v => n(v, 0), fxt: v => n(v, 1) + ' yıl', fy: v => '%' + n(v, 0), series: E });
  const port = () => {
    const kutu = $('#ra-port'); if (!pf || !d.pf) { kutu.innerHTML = ''; return; }
    const kF = (x, k) => tlrefKupon(PM.tlref.deger / 100 + x, k.sik), R = P.q.filter(x => x.k).map(({ s, k }) => { const q = s.nominal / p.birim(k); return { s, k, d: q * k.kirli, dv: p.dv01(k, v0, kF) * q }; }).sort((a, b) => b.d - a.d), dv = R.reduce((a, x) => a + x.dv, 0);
    kutu.innerHTML = `<section><h2>Portföy</h2><p class="ra-satir"><span>Değer <b>${n(P.top, 0)} TL</b></span><span>Günlük değişim <b>${isa(P.dg)} TL</b></span><span>DV01 <b>${n(dv, 0)} TL</b></span></p><table data-ham><thead><tr><th>ISIN</th><th>Tür</th><th>İtfa</th><th>Nominal</th><th>Değer (TL)</th><th>Pay</th><th>Getiri</th><th>DV01</th></tr></thead><tbody>${R.slice(0, 8).map(x => `<tr><td>${esc(x.k.isin)}</td><td>${turAdi(x.k)}</td><td>${tarih(x.k.itfa)}</td><td>${n(x.s.nominal, 0)}</td><td>${n(x.d, 0)}</td><td>%${n(x.d / P.top * 100, 1)}</td><td>${x.k.y == null ? '–' : '%' + n(x.k.y * 100, 2) + (x.k.reel ? ' reel' : '')}</td><td>${n(x.dv, 0)}</td></tr>`).join('')}</tbody></table>${R.length > 8 ? `<p class="dip">En büyük 8 kıymet gösteriliyor, toplam ${R.length}.</p>` : ''}</section>`;
  };
  port(); if (pf) $('#ra-pf').onchange = e => { d.pf = e.target.checked; sakla(); port(); };
  $('#ra-yaz').onclick = () => { const b = document.title; document.title = `sabit-getiri-${c.iso(t)}`; print(); document.title = b; };
}
