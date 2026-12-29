import { chart, zaman, figur, pano, n, yz, esc } from './chart.js';
import { $, dilim, durum, sakla, bagla, ayar } from './ui.js';
import { SON, v0, reeller, tarih, yil, GUNLER, egriGun, gunIndis, sabitVade, geriBak, VADELER, getiriler } from './veri.js';
import { ok } from './v-piyasa.js'; import { kay } from './kaynak.js'; import * as c from './calc.js';
const yf = v => n(v, v % 1 ? 1 : 0), yy = v => n(v, 2) + ' yıl', pf = v => '%' + n(v, 1);
export default function (root, git) {
  const N = GUNLER.length - 1, d = durum('egriler2', { tip: 'spot', geri: 65, bas: 12, sure: 12 }), e = egriGun(N);
  root.innerHTML = `<header class="bas"><h1>Verim eğrisi</h1><p>TCMB, sabit kuponlu tahvilleri anapara ve kuponlarına ayrılmış (strip) halde de değerler. Her strip tek ödemedir, fiyatı doğrudan iskonto çarpanı verir. Eğriler son 12 ayın her iş günü için bu çarpanlardan kurulur.</p></header>
  ${figur('eg-ana', 'TL faiz eğrisi', '<span id="eg-acik"></span>', kay('fiyat')).replace('<div class="eylem">', `<div class="eylem">${dilim('eg-tip', [['spot', 'Spot'], ['forward', '6 ay forward'], ['par', 'Par']], d.tip)}`).replace('<div class="lejant">', `<div class="zamanda"><button class="dug" id="eg-oyn" type="button">Oynat</button><input type="range" id="eg-geri" data-serbest min="0" max="${N - 1}" value="${N - d.geri}" aria-label="Karşılaştırma günü"><output id="eg-gun"></output><div class="aralik" id="eg-hiz">${[[5, '1 hafta'], [21, '1 ay'], [65, '3 ay'], [130, '6 ay'], [N, '1 yıl']].map(([a, b]) => `<button type="button" data-g="${a}">${b}</button>`).join('')}</div></div><div class="lejant">`)}
  <div class="iki yedi">${pano('Eğri tablosu', '<div class="scroll"><table class="siki matris" id="eg-tab"></table></div>', { not: 'Par getiri, %. Renk, bugüne göre farkı gösterir', kaynak: kay('fiyat') })}
  ${figur('eg-egim', 'Eğim', 'Baz puan. Sıfırın altı ters eğri', kay('fiyat'), '3A 6A 1Y')}</div>
  <div class="iki">${pano('Piyasa ileride ne fiyatlıyor?', `<form class="ikili" onsubmit="return false">${ayar('eg-bas', 'Kaç ay sonra başlasın', 1, 84, 1, d.bas, 'ay')}${ayar('eg-sure', 'Kaç ay sürsün', 1, 36, 1, d.sure, 'ay')}</form><p class="cumle" id="eg-fwd"></p><div class="scroll"><table class="siki matris" id="eg-ft"></table></div>`, { not: 'Bugünkü eğrinin ima ettiği gelecek faiz. Tahmin değil, başa baş noktasıdır', kaynak: kay('fiyat') })}
  ${figur('eg-bas-g', 'Başabaş enflasyon', "Aynı vadede nominal spot ile TÜFE tahvilinin reel getirisi arasındaki fark. Gerçekleşen enflasyon bunun üstünde kalırsa TÜFE'ye endeksli kazanır", kay('fiyat', 'tufe'))}</div>
  <div class="iki">${figur('eg-reel', 'Reel getiri eğrisi', "TÜFE'ye endeksli tahviller, yıllık bileşik. Bir yıldan kısa vadeler endeks gecikmesi nedeniyle dışarıda", kay('fiyat', 'tufe'))}
  ${figur('eg-rt', 'Reel getirinin geçmişi', '', kay('fiyat', 'tufe'), '3A 6A 1Y')}</div>
  ${pano('Düğüm noktaları', `<div class="scroll kisa"><table class="siki"><thead><tr><th>Vade</th><th>Gün</th><th>İskonto çarpanı</th><th>Spot</th><th>Par</th><th>6 ay forward</th></tr></thead><tbody>${window.VERI.strip[SON].map(s => { const t = c.gun(s.maturity); return `<tr><td>${tarih(t)}</td><td>${n(t - v0, 0)}</td><td>${n(s.value / 100, 5)}</td><td>${yz(e.spot(t))}</td><td>${yz(e.par(t))}</td><td>${t + 182 <= e.son ? yz(e.forward(t, t + 182)) : ''}</td></tr>`; }).join('')}</tbody></table></div>`, { not: `${tarih(SON)} strip değerleri`, kaynak: kay('fiyat') })}`;
  const f = { spot: (e, t) => e.spot(t), forward: (e, t) => e.forward(t, t + 182), par: (e, t) => e.par(t) };
  const D = i => { const e = egriGun(i), g = GUNLER[i], u = Math.min(e.son - g, 3180) - (d.tip === 'forward' ? 182 : 0); return Array.from({ length: 90 }, (_, j) => { const q = 91 + (u - 91) * j / 89; return [q / 364, f[d.tip](e, g + q) * 100]; }); };
  let sinir = null; const sinirBul = () => { let a = 1e9, b = -1e9; for (let i = 0; i <= N; i += 6) for (const p of D(i)) { a = Math.min(a, p[1]); b = Math.max(b, p[1]); } sinir = [Math.floor(a), Math.ceil(b)]; };
  const ciz = () => { const i = N - d.geri; if (!sinir) sinirBul();
    $('#eg-acik').textContent = { spot: 'Bugünden tek bir tarihe kadar, arada ödeme almadan kilitlenen yıllık bileşik getiri', forward: 'Bugünkü fiyatların ima ettiği, ileride başlayacak altı aylık faiz', par: 'Fiyatı tam 100 olacak yeni bir kuponlu tahvilin getirisi' }[d.tip];
    $('#eg-gun').textContent = tarih(GUNLER[i]); $('#eg-geri').value = i; $('#eg-hiz').querySelectorAll('button').forEach(b => b.setAttribute('aria-pressed', +b.dataset.g === d.geri));
    chart($('#eg-ana'), { h: 380, y0: sinir[0], y1: sinir[1], xad: d.tip === 'forward' ? 'Forward dönemin başlangıcı (yıl)' : 'Vade (yıl)', x0: 0, fx: yf, fxt: yy, fy: pf, series: [{ ad: tarih(GUNLER[i]), renk: 2, d: D(i) }, { ad: tarih(SON), renk: 1, d: D(N) }] }); };
  ciz();
  let zam = null; const dur = () => { clearInterval(zam); zam = null; const b = $('#eg-oyn'); if (b) b.textContent = 'Oynat'; };
  $('#eg-geri').oninput = ev => { dur(); d.geri = N - +ev.target.value; sakla(); ciz(); };
  $('#eg-hiz').onclick = ev => { const b = ev.target.closest('button'); if (b) { dur(); d.geri = +b.dataset.g; sakla(); ciz(); } };
  $('#eg-oyn').onclick = () => { if (zam) return dur(); if (d.geri <= 1) d.geri = N; $('#eg-oyn').textContent = 'Durdur'; zam = setInterval(() => { if (!$('#eg-ana')) return clearInterval(zam); d.geri = Math.max(1, d.geri - 2); ciz(); if (d.geri <= 1) dur(); }, 70); };
  const G = [[0, 'Bugün'], [7, '1 hafta'], [30, '1 ay'], [91, '3 ay'], [182, '6 ay'], [364, '1 yıl']];
  $('#eg-tab').innerHTML = `<thead><tr><th>Tarih</th>${VADELER.map(v => `<th>${v[1]}</th>`).join('')}</tr></thead><tbody>${G.map(([g, a]) => `<tr><td>${a}<small> ${tarih(GUNLER[gunIndis(v0 - g)]).slice(0, 5)}</small></td>${VADELER.map(([v]) => { const s = sabitVade(v), z = s.at(-1)[1], q = geriBak(s, g)[1], k = z - q; return `<td class="hucre" style="--g:${(Math.min(1, Math.abs(k) / 8) * .8).toFixed(2)};--h:var(--${k >= 0 ? 'ust' : 'alt'})">${n(q)}</td>`; }).join('')}</tr>`).join('')}</tbody>`;
  const fr = (a, b) => sabitVade(a).map((p, i) => [p[0], (p[1] - sabitVade(b)[i][1]) * 100]), bf = v => n(v, 0);
  zaman($('#eg-egim'), { h: 250, uc: true, varsayilan: '1Y', fy: bf, ref: [{ y: 0, ad: '' }], series: [{ ad: '8 yıl − 2 yıl', renk: 1, d: fr(2912, 728) }, { ad: '5 yıl − 2 yıl', renk: 3, d: fr(1820, 728) }] });
  const fwd = () => { const ay = x => v0 + Math.round(x * 364 / 12), a = Math.min(e.son - 30, ay(d.bas)), b = Math.min(e.son, ay(d.bas + d.sure));
    $('#eg-fwd').innerHTML = `${tarih(a)} ile ${tarih(b)} arası için ima edilen yıllık bileşik faiz <strong>${yz(e.forward(a, b))}</strong>.`;
    $('#eg-ft').innerHTML = `<thead><tr><th>Başlangıç</th><th>3 ay</th><th>6 ay</th><th>1 yıl</th><th>2 yıl</th></tr></thead><tbody>${[3, 6, 12, 24, 36, 60].map(s => `<tr><td>${s < 12 ? s + ' ay' : s / 12 + ' yıl'} sonra</td>${[91, 182, 364, 728].map(u => { const x = ay(s); return `<td>${x + u <= e.son ? yz(e.forward(x, x + u)) : ''}</td>`; }).join('')}</tr>`).join('')}</tbody>`; };
  bagla(root, d, ad => { if (ad === 'tip') { sinir = null; ciz(); } else fwd(); }); fwd();
  const R = reeller().filter(k => k.itfa <= e.son);
  chart($('#eg-bas-g'), { h: 300, xad: 'Vade (yıl)', x0: 0, fx: yf, fxt: yy, fy: pf, sec: p => git('kiymet-' + p[2]), series: [{ ad: 'Başabaş enflasyon', renk: 4, d: R.map(k => [yil(k.kalan), ((1 + e.spot(k.itfa)) / (1 + k.y) - 1) * 100]) }, { ad: 'Kıymet', gizli: true, renk: 4, tip: 'nokta', d: R.map(k => [yil(k.kalan), ((1 + e.spot(k.itfa)) / (1 + k.y) - 1) * 100, k.isin]) }] });
  chart($('#eg-reel'), { h: 260, xad: 'Vade (yıl)', x0: 0, fx: yf, fxt: yy, fy: pf, sec: p => git('kiymet-' + p[2]), series: [{ ad: 'Reel getiri', renk: 3, tip: 'nokta', d: reeller().map(k => [yil(k.kalan), k.y * 100, k.isin]) }] });
  const sec = ['TRT280628T18', 'TRT080131T12', 'TRT070933T13'].filter(i => reeller().some(k => k.isin === i)); const S = sec.length > 1 ? sec : reeller().filter((_, i, l) => [0, l.length >> 1, l.length - 1].includes(i)).map(k => k.isin);
  zaman($('#eg-rt'), { h: 260, uc: true, varsayilan: '1Y', fy: pf, series: S.map((i, j) => ({ ad: `${tarih(c.isinItfa(i)).slice(6)} vadeli, ${i}`, renk: j + 1, d: getiriler(i) })) });
}
