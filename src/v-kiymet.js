import { chart, zaman, figur, pano, n, yz, esc } from './chart.js';
import { kay } from './kaynak.js'; import { ok } from './v-piyasa.js'; import { IHALE } from './v-ihraclar.js';
import { $, $$, dilim, ayar, secim, anahtar, yaz, bagla, kv, durum, sakla, tl } from './ui.js';
import { PM, SON, v0, liste, olc, tarih, kisaTarih, yil, turAdi, tanim, tlrefKupon, satirBul, refProj, SON_REF, TUFE, V, getiriler, fiyatlar, donemGetiri } from './veri.js';
import * as c from './calc.js';

export default function (root, git, isin) {
  const ust = durum('kiymet', { isin: 'TRT081128T15', nominal: 100000, stopaj: 0, enf: PM.tufeBeklenti12, tlref: PM.tlref.deger });
  if (isin && satirBul(isin)) ust.isin = isin; if (!satirBul(ust.isin)) ust.isin = liste(SON).find(k => k.tur === 'sabit').isin; sakla();
  const satir = satirBul(ust.isin), ilk = olc(satir, v0, +satir.value), hesap = ['sabit', 'iskontolu', 'tufe', 'degisken'].includes(ilk.tur) && (ilk.tur !== 'tufe' || ilk.oran);
  const L = liste(SON), ops = Object.entries(L.reduce((o, k) => ((o[turAdi(k)] ??= []).push(k), o), {}));
  const d = { ...ust, y: 0, fiyat: 0, valor: SON }, tufe = ilk.tur === 'tufe', deg = ilk.tur === 'degisken', kuponlu = ilk.sik > 0;
  const gm = getiriler(ust.isin), fm = fiyatlar(ust.isin), ar = fm.map(p => p[1]), ih = IHALE.filter(x => x.isin === ust.isin).reverse(), ds = V.hazine.dogrudan.filter(r => r[3] === ust.isin);
  const kur = () => { const k = { ...c.tanimla(satir) }; if (deg) { k.cari = ilk.cari; k.sonra = tlrefKupon(d.tlref / 100, k.sik); } return k; };
  root.innerHTML = `<header class="bas kiymet"><div><h1>${esc(ust.isin)}</h1><p>${tanim(ilk)}</p></div>
  <div class="ayar"><label for="ky-isin">Kıymet seç</label><select id="ky-isin" data-serbest>${ops.map(([a, l]) => `<optgroup label="${a}">${l.sort((x, y) => x.itfa - y.itfa).map(k => `<option value="${esc(k.isin)}"${k.isin === ust.isin ? ' selected' : ''}>${esc(k.isin)}, ${tarih(k.itfa)}</option>`).join('')}</optgroup>`).join('')}</select></div></header>
  <dl class="kunye"><div><dt>İtfa</dt><dd>${tarih(ilk.itfa)}</dd></div><div><dt>Kalan</dt><dd>${n(ilk.kalan, 0)} gün</dd></div>${c.ihracGunu(ilk) ? `<div><dt>İlk ihraç (hesaplanan)</dt><dd>${tarih(c.ihracGunu(ilk))}</dd></div>` : ''}${kuponlu ? `<div><dt>Ödeme</dt><dd>Yılda ${ilk.sik}</dd></div><div><dt>${tufe ? 'Reel kupon' : 'Dönem kuponu'}</dt><dd>%${n(ilk.kupon)}</dd></div>` : ''}<div><dt>TCMB kodu</dt><dd>${esc(ilk.kod)}</dd></div><div><dt>TCMB değeri, ${tarih(SON)}</dt><dd>${n(ilk.kirli, 3)}</dd></div></dl>
  <div class="iki yedi">${figur('ky-gec', 'Geçmiş', '<span id="ky-gnot"></span>', kay('fiyat'), '1A 3A 6A 1Y').replace('<div class="eylem">', `<div class="eylem">${gm.length ? dilim('ky-gt', [['f', 'Fiyat'], ['g', ilk.reel ? 'Reel getiri' : 'Getiri']], 'g') : ''}`)}
  ${pano('Performans', `<div class="scroll"><table class="siki"><thead><tr><th>Dönem</th><th>Toplam getiri</th><th>Yıllıklandırılmış</th>${gm.length ? '<th>Getiri değişimi</th>' : ''}</tr></thead><tbody>${[[7, '1 hafta'], [30, '1 ay'], [91, '3 ay'], [182, '6 ay'], [364, '1 yıl']].map(([g, a]) => { const x = donemGetiri(ust.isin, g), y0 = gm.findLast(p => p[0] <= v0 - g); return `<tr><td>${a}</td><td>${x == null ? '–' : yz(x)}</td><td>${x == null || g < 30 ? '–' : yz((1 + x) ** (364 / g) - 1, 1)}</td>${gm.length ? `<td>${y0 && gm[0][0] <= v0 - g ? ok((gm.at(-1)[1] - y0[1]) * 100) : '–'}</td>` : ''}</tr>`; }).join('')}</tbody></table></div><p class="ozet">${ar.length ? `12 aylık fiyat aralığı ${n(Math.min(...ar), 2)} – ${n(Math.max(...ar), 2)}.` : ''}</p>`, { not: 'Fiyat değişimi ve ödenen kuponlar, vergi öncesi', kaynak: kay('fiyat', '+Hesaplanmıştır.') })}</div>
  ${ih.length ? pano('Bu ISIN’in ihaleleri', `<div class="scroll"><table class="siki"><thead><tr><th>İhale</th><th>Valör</th><th>Ort. fiyat</th><th>Basit</th><th>Bileşik</th><th>Teklif</th><th>Kabul</th><th>ROT + ek</th><th>Teklif / kabul</th><th>İhraç sonrası stok</th></tr></thead><tbody>${ih.map(x => `<tr><td>${tarih(x.ihale)}</td><td>${tarih(x.valor)}</td><td>${n(x.fiyat, 3)}</td><td>%${n(x.basit)}</td><td><b>%${n(x.bilesik)}</b></td><td>${n(x.teklif / 1e3, 1)}</td><td>${n(x.kabul / 1e3, 1)}</td><td>${n((x.kamu + x.rot + (x.ek || 0)) / 1e3, 1)}</td><td>${n(x.teklif / x.kabul)}×</td><td>${V.hazine.ihaleSonuc[x.no]?.stok ? n(V.hazine.ihaleSonuc[x.no].stok / 1e3, 1) : ''}</td></tr>`).join('')}</tbody></table></div>`, { not: `${ih.length} ihale, milyar TL nominal${tufe ? '. TÜFE’ye endekslilerde faiz reeldir' : ''}`, kaynak: kay('ihale', 'sonuc') }) : ds.length ? pano('İhraç bilgisi', `<p class="ozet">${ds.map(r => `${tarih(r[0])} günü doğrudan satışla ihraç edildi: ${n(r[5], 0)} ${r[6].replace('mn', 'milyon')}, valör ${tarih(r[1])}.`).join(' ')}</p>`, { kaynak: kay('dogrudan') }) : ''}
  ${hesap ? '<h2>Hesap tezgâhı</h2><div id="ky-govde"></div>' : `<p class="bilgi">${ilk.tur === 'ozel' ? 'Bu özel tertip senet için ihraç koşulları kamuya açık dosyada yer almadığından getiri hesaplanmıyor.' : 'Bu kıymetin TL getirisi, gelecekteki ' + (ilk.tur === 'altin' ? 'gram altın fiyatına' : 'döviz kuruna') + ' bağlı. Aşağıda ödeme takvimi yer alıyor; TL değeri TCMB’nin gösterge değeridir.'}</p>${ilk.tur !== 'ozel' ? `<div class="scroll"><table><thead><tr><th>Ödeme tarihi</th><th>Getiri (%)</th><th>Anapara (%)</th></tr></thead><tbody>${c.akimlar(ilk, v0).map(f => `<tr><td>${tarih(f.t)}</td><td>${n(f.kupon)}</td><td>${f.ana ? '100' : ''}</td></tr>`).join('')}</tbody></table></div>` : ''}`}`;
  $('#ky-isin').onchange = e => git('kiymet-' + e.target.value);
  const gec = g => { $('#ky-gnot').textContent = g ? `Yıllık bileşik ${tufe ? 'reel ' : ''}getiri, %` : `Kirli fiyat${ilk.kirli > 1000 ? ', TL' : ', 100 nominal'}`; zaman($('#ky-gec'), { h: 270, uc: true, varsayilan: '1Y', fy: v => (g ? '%' : '') + n(v, g || ilk.kirli < 1000 ? 1 : 0), series: [{ ad: g ? 'Getiri' : 'Kirli fiyat', renk: g ? (tufe ? 3 : 1) : 2, d: g ? gm : fm }] }); };
  gec(gm.length > 0); root.addEventListener('input', e => { if (e.target.name === 'ky-gt') gec(e.target.value === 'g'); });
  if (!hesap) return;

  const yAd = tufe ? 'Reel bileşik getiri' : deg ? 'Projekte bileşik getiri' : 'Bileşik getiri', ym = Math.max(5, Math.ceil((ilk.y ?? ilk.yp) * 200 / 5) * 5);
  $('#ky-govde').innerHTML = `<div class="tezgah"><form class="panel" onsubmit="return false">
    ${ayar('ky-y', yAd, tufe ? -5 : 1, Math.max(ym, tufe ? 20 : 80), .05, 0, '%')}
    ${ayar('ky-fiyat', 'Kirli fiyat', 1, Math.ceil(ilk.kirli * 1.6), .01, 0, 'TL')}
    <div class="ayar"><label for="ky-valor">Valör (takas günü)</label><input id="ky-valor" type="date" min="${SON}" max="${c.iso(ilk.itfa - 1)}" value="${SON}"><input type="range" id="ky-gunr" data-serbest aria-label="Valörü ileri al" min="0" max="${ilk.kalan - 1}" value="0"></div>
    ${tufe ? ayar('ky-enf', 'Yıllık enflasyon varsayımı', 0, 80, .5, d.enf, '%') : ''}${deg ? ayar('ky-tlref', 'Ortalama TLREF varsayımı', 5, 60, .25, d.tlref, '%') : ''}
    <div class="ayar"><label for="ky-nominal">Nominal tutar</label><span class="kutu"><input id="ky-nominal" type="number" min="100" step="any" value="${d.nominal}"><em>TL</em></span></div>
    ${secim('ky-stopaj', 'Stopaj', [[0, '%0 (31.12.2026’ya kadar alınan DİBS)'], [10, '%10'], [15, '%15'], [17.5, '%17,5']], d.stopaj)}
    <button class="dug" id="ky-sifir" type="button">TCMB değerine dön</button></form>
   <div class="sonuc"><div class="buyuk"><div><span>${yAd}</span><b id="ky-by"></b></div><div><span>Basit</span><b id="ky-bs"></b></div><div><span>Kirli fiyat</span><b id="ky-bk"></b></div></div>
    <div id="ky-ayrim"></div><div id="ky-olcu"></div></div></div>
  ${kuponlu ? `<section class="pan"><header><div><h3>Kupon yaprağı</h3><p class="not">Eski basılı tahvillerde kuponlar makasla kesilip tahsil edilirdi. Her parça ayrı bir alacaktır: üstte ödenecek tutar, altta bugünkü değeri. Bir parçaya tıklayıp yapraktan kopar, kalan yaprağın kaç lira ettiğini gör.</p></div></header><div class="yaprak" id="ky-yaprak"></div><p id="ky-yozet" aria-live="polite"></p></section>` : ''}
  <div class="iki">${figur('ky-py', 'Getiri oynarsa fiyat ne olur?', 'Kesikli çizgi yalnızca modifiye sürenin tahmini. Eğriyle arasındaki boşluk konveksitedir.')}
  ${figur('ky-yol', 'Fiyatın itfaya yolculuğu', kuponlu ? 'Getiri sabit kalırsa: kirli fiyat faiz biriktirir, kupon günü düşer. Temiz fiyat 100’e doğru yürür.' : 'Getiri sabit kalırsa fiyat her gün biraz artarak 100’e ulaşır.')}</div>
  <section class="pan"><header><div><h3>Vadesinden önce satarsan</h3><p class="not">Yıllık bileşik ${tufe ? 'reel ' : ''}getiri, stopaj sonrası. Satırlar elde tutma süresi, sütunlar satış günündeki getirinin bugüne göre farkı. Kuponların alış getirisinden değerlendirildiği varsayılır.</p></div></header><div class="scroll"><table class="isi" id="ky-mat"></table></div></section>
  <section class="pan"><header><div><h3>Nakit akım tablosu</h3><p class="not" id="ky-anot"></p></div></header><div class="scroll"><table class="siki" id="ky-akim"></table></div></section>`;
  const kopuk = new Set();
  const ciz = (nereden = '') => {
    if (!(c.gun(d.valor) >= v0 && c.gun(d.valor) < ilk.itfa)) return;
    let k = kur(); const v = c.gun(d.valor), or = tufe ? refProj(v, d.enf / 100) / c.refEndeks(satirTufe(), c.ihracGunu(k)) : 1;
    if (nereden === 'sifir' || (nereden === 'tlref')) d.y = c.getiri(k, +satir.value / ilkOran(), v0) * 100;
    if (nereden === 'fiyat') d.y = Math.max(tufe ? -5 : .01, c.getiri(k, d.fiyat / or, v) * 100);
    const y = d.y / 100, P = c.kirliFiyat(k, y, v), isl = c.islemisFaiz(k, v), r = c.risk(k, y, v), s = c.basit(k, y, v), F = c.akimlar(k, v), st = d.stopaj / 100, g = k.itfa - v;
    d.fiyat = P * or; yaz('ky-y', +d.y.toFixed(3)); if (nereden !== 'fiyat') yaz('ky-fiyat', +d.fiyat.toFixed(3)); else $('#ky-fiyat-r').value = d.fiyat; yaz('ky-valor', d.valor); $('#ky-gunr').value = v - v0;
    $('#ky-by').textContent = yz(y); $('#ky-bs').textContent = yz(s); $('#ky-bk').textContent = n(P * or, 3);
    const net = c.eldeTut(k, P, v, g, y, y, st).yillik, nom = tufe ? (1 + y) * (1 + d.enf / 100) - 1 : y;
    $('#ky-ayrim').innerHTML = `<div class="ayrim" role="img" aria-label="Kirli fiyat = temiz + işlemiş"><span style="flex:${Math.max(0, P - isl)}">Temiz ${n(P - isl, 3)}</span>${isl > 0.005 ? `<span class="b" style="flex:${isl}"></span>` : ''}</div><p>${kuponlu ? `Temiz ${n(P - isl, 3)} + işlemiş faiz ${n(isl, 3)} = ${n(P, 3)}` : `İskontolu kıymette işlemiş faiz yoktur. 100 TL için bugün ${n(P, 3)} TL ödenir`}${tufe ? `. Endeks oranı ${n(or, 5)} ile çarpılınca ödenecek kirli fiyat ${n(P * or, 3)} TL${v > SON_REF ? ' (endeks varsayımla uzatıldı)' : ''}` : ''}.</p>`;
    $('#ky-olcu').innerHTML = kv([
      ['Ödenecek tutar', tl(d.nominal * P * or / 100, 2), `${n(d.nominal, 0)} TL nominal`],
      ...(tufe ? [['Nominal karşılığı', yz(nom), `yıllık %${n(d.enf, 1)} enflasyonla`]] : []),
      ['Net getiri, vadeye kadar', yz(net), `bileşik${tufe ? ', reel' : ''}, %${n(d.stopaj, d.stopaj % 1 ? 1 : 0)} stopajla`],
      ...(tufe ? [] : [['Mevduat eşleniği', yz(c.basit(k, net, v) / (1 - PM.mevduat.stopaj / 100)), `aynı neti veren brüt basit faiz, %${n(PM.mevduat.stopaj, 1)} stopajla`]]),
      ...(deg ? [] : [['Macaulay süresi', n(r.mac) + ' yıl', 'paranın ortalama dönüş süresi'], ['Modifiye süre', n(r.mod), 'getiri 1 puan artarsa fiyat yaklaşık %' + n(r.mod) + ' düşer'], ['Konveksite', n(r.konv)], ['DV01', tl(d.nominal * r.dv01 * or / 100, 2), '1 baz puanın pozisyona etkisi']])]);
    if (kuponlu) {
      $('#ky-yaprak').innerHTML = F.map((f, i) => { const x = f.kupon + f.ana, pv = x / (1 + y) ** ((f.t - v) / c.YIL); return `<button type="button" data-i="${f.t}" aria-pressed="${kopuk.has(f.t)}" class="${f.ana ? 'ana' : ''}"><time>${tarih(f.t)}</time><b>${n(x)}</b><span>${f.ana ? 'anapara + kupon' : 'kupon'}</span><em>bugün ${n(pv)}</em></button>`; }).join('');
      const kal = F.filter(f => !kopuk.has(f.t)).reduce((a, f) => a + (f.kupon + f.ana) / (1 + y) ** ((f.t - v) / c.YIL), 0);
      const kp = F.reduce((a, f) => a + f.kupon / (1 + y) ** ((f.t - v) / c.YIL), 0);
      $('#ky-yozet').innerHTML = F.some(f => kopuk.has(f.t)) ? `Kopardıkların <b>${n(P - kal, 3)}</b>, kalan yaprak <b>${n(kal, 3)}</b> TL ediyor. Toplam yine ${n(P, 3)}.` : `Yaprağın bugünkü değeri <b>${n(P, 3)}</b>. Bunun %${n(kp / P * 100, 0)}'i kuponlardan, %${n(100 - kp / P * 100, 0)}'i anaparadan geliyor.`;
    }
    const a = Math.max(tufe ? -3 : 1, d.y - (tufe ? 8 : 20)), b = d.y + (tufe ? 8 : 20), X = Array.from({ length: 61 }, (_, i) => a + (b - a) * i / 60);
    chart($('#ky-py'), { h: 290, ad: 'Getiri ve fiyat', xad: `Yıllık bileşik ${tufe ? 'reel ' : ''}getiri`, fx: x => '%' + n(x, 0), fxt: x => '%' + n(x, 2), fy: x => n(x, 1), series: [{ ad: 'Kirli fiyat', renk: 1, d: X.map(x => [x, c.kirliFiyat(k, x / 100, v) * or]) }, { ad: 'Modifiye süre tahmini', renk: 2, kesik: true, d: X.map(x => [x, P * or * (1 - r.mod * (x - d.y) / 100)]) }], isaret: [{ x: d.y, y: P * or, ad: `${n(P * or, 2)} TL, %${n(d.y, 2)}` }] });
    const T = new Set([v, k.itfa - 1]); for (let i = 0; i <= 90; i++) T.add(Math.round(v + (g - 1) * i / 90)); F.forEach(f => { if (f.t < k.itfa) { T.add(f.t - 1); T.add(f.t); } });
    const Z = [...T].filter(t => t >= v && t < k.itfa).sort((p, q) => p - q);
    chart($('#ky-yol'), { h: 290, ad: 'Fiyatın itfaya yolculuğu', fx: kisaTarih, fxt: tarih, fy: x => n(x, 0), xad: tufe ? 'Endeks hariç (reel) fiyat' : '', series: [{ ad: 'Kirli fiyat', renk: 1, d: Z.map(t => [t, c.kirliFiyat(k, y, t)]) }, ...(kuponlu ? [{ ad: 'Temiz fiyat', renk: 2, d: Z.map(t => [t, c.kirliFiyat(k, y, t) - c.islemisFaiz(k, t)]) }] : [])], ref: [{ y: 100, ad: 'İtfa 100' }] });
    const H = [91, 182, 364, 728, 1092].filter(x => x < g - 20).slice(0, 4).concat(g), B = tufe ? [-300, -200, -100, 0, 100, 200, 300] : [-1000, -500, -200, 0, 200, 500, 1000];
    const M = H.map(x => B.map(q => c.eldeTut(k, P, v, x, Math.max(-.5, y + q / 1e4), y, st).yillik)), mx = Math.max(.02, ...M.flat().map(x => Math.min(1, Math.abs(x - y))));
    $('#ky-mat').innerHTML = `<thead><tr><th>Süre</th>${B.map(q => `<th>${q > 0 ? '+' : q < 0 ? '−' : ''}${Math.abs(q)} bp</th>`).join('')}</tr></thead><tbody>${H.map((x, i) => `<tr><th>${x === g ? 'İtfaya kadar' : Math.round(x / 30.33) + ' ay'}</th>${M[i].map(m => `<td style="--g:${Math.min(1, Math.abs(m - y) / mx).toFixed(2)};--h:var(--${m >= y ? 'ust' : 'alt'})">${yz(m, 1)}</td>`).join('')}</tr>`).join('')}</tbody>`;
    const birim = d.nominal / 100, orF = t => (tufe ? refProj(t, d.enf / 100) / c.refEndeks(satirTufe(), c.ihracGunu(k)) : 1);
    $('#ky-anot').textContent = `${n(d.nominal, 0)} TL nominal için, stopaj öncesi.` + (tufe ? ` TL tutarlar yıllık %${n(d.enf, 1)} enflasyon varsayımıyla büyütüldü.` : deg ? ` ${tarih(ilk.cari)} sonrasındaki kuponlar ortalama %${n(d.tlref, 2)} TLREF varsayımıyla projekte edildi, ek getiri ve ihraç koşulu farkları hariç.` : '');
    $('#ky-akim').innerHTML = `<thead><tr><th>Tarih</th><th>Gün</th><th>Kupon</th><th>Anapara</th>${tufe ? '<th>Endeksli tutar (TL)</th>' : ''}<th>İskonto çarpanı</th><th>Bugünkü değer</th><th>Payı</th></tr></thead><tbody>${F.map(f => { const q = (1 + y) ** (-(f.t - v) / c.YIL), x = f.kupon + f.ana; return `<tr><td>${tarih(f.t)}</td><td>${n(f.t - v, 0)}</td><td>${n(f.kupon * birim)}</td><td>${f.ana ? n(100 * birim) : ''}</td>${tufe ? `<td>${n(x * birim * orF(f.t))}</td>` : ''}<td>${n(q, 5)}</td><td>${n(x * q * birim * or)}</td><td>%${n(x * q / P * 100, 1)}</td></tr>`; }).join('')}</tbody><tfoot><tr><td>Toplam</td><td></td><td>${n(F.reduce((a, f) => a + f.kupon, 0) * birim)}</td><td>${n(100 * birim)}</td>${tufe ? `<td>${n(F.reduce((a, f) => a + (f.kupon + f.ana) * orF(f.t), 0) * birim)}</td>` : ''}<td></td><td>${n(P * birim * or)}</td><td>%100,0</td></tr></tfoot>`;
    Object.assign(ust, { nominal: d.nominal, stopaj: d.stopaj, enf: d.enf, tlref: d.tlref }); sakla();
  };
  const satirTufe = () => TUFE, ilkOran = () => (tufe ? ilk.oran : 1);
  bagla($('#ky-govde'), d, a => { d.stopaj = +d.stopaj; ciz(a); });
  $('#ky-gunr').oninput = e => { d.valor = c.iso(v0 + +e.target.value); ciz(); };
  $('#ky-valor').onchange = e => { if (!e.target.value || c.gun(e.target.value) < v0 || c.gun(e.target.value) >= ilk.itfa) { d.valor = SON; e.target.value = SON; ciz(); } };
  $('#ky-sifir').onclick = () => { d.valor = SON; kopuk.clear(); ciz('sifir'); };
  $('#ky-yaprak')?.addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; const t = +b.dataset.i; kopuk.has(t) ? kopuk.delete(t) : kopuk.add(t); ciz(); $(`#ky-yaprak [data-i="${t}"]`)?.focus(); });
  ciz('sifir');
}
