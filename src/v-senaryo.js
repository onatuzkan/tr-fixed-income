import { chart, figur, pano, n, yz, esc } from './chart.js';
import { kay } from './kaynak.js';
import { $, ayar, secim, durum, sakla, bagla, tl } from './ui.js';
import { PM, SON, v0, liste, bul, tarih, refProj, tlrefKupon, SON_TUFE, BU } from './veri.js';
import * as c from './calc.js'; import { stopajOran, STOPAJ_SEC, stopajNotu, alimGunu } from './vergi.js';
export function hesapla(d, ay) {
  const h = Math.round(ay * 364 / 12), t = v0 + h, enf = d.enf / 100, tl = d.tlref / 100, ef = (1 + tl / 365) ** 365 - 1, sh = d.kayma / 1e4, st = stopajOran(d.vergi, alimGunu(BU)) / 100, o = {};
  const S = bul(d.sabit), U = bul(d.tufe), T = { ...bul(d.deg) }; if (!h) return { sabit: 1, tufe: 1, deg: 1, mev: 1, enf: 1 };
  o.sabit = c.eldeTut(S, S.kirli, v0, h, S.y + sh, ef, st).deger / S.kirli;
  o.enf = refProj(t, enf) / refProj(v0, enf);
  o.tufe = c.eldeTut(U, U.rk, v0, h, U.y, (1 + ef) / (1 + enf) - 1, st).deger / U.rk * o.enf;
  T.sonra = tlrefKupon(tl, T.sik); const yt = c.getiri(T, T.kirli, v0);
  o.deg = c.eldeTut(T, T.kirli, v0, h, yt, ef, st).deger / T.kirli;
  o.mev = (1 + d.mev / 100 * (1 - PM.mevduat.stopaj / 100) * 92 / 365) ** (h / 92);
  return o;
}
export default function (root, git) {
  const uy = (t, min = 150) => liste(SON).filter(k => k.tur === t && !k.kira && k.kalan > min && (t !== 'tufe' || k.y != null)).sort((a, b) => a.itfa - b.itfa), et = k => [k.isin, `${tarih(k.itfa)}, ${k.isin}`];
  const d = durum('senaryo2', { tutar: 100000, ay: 12, enf: PM.tufeBeklenti12, tlref: +PM.tlref.deger.toFixed(2), kayma: 0, mev: PM.mevduat.brut, vergi: 'oto', sabit: 'TRT130928T38', tufe: 'TRT080131T12', deg: 'TRT110930T36' });
  for (const [a, t] of [['sabit', 'sabit'], ['tufe', 'tufe'], ['deg', 'degisken']]) if (!uy(t).some(k => k.isin === d[a])) d[a] = uy(t).at(-1).isin;
  root.innerHTML = `<header class="bas"><h1 id="se-bas"></h1><p id="se-alt"></p></header><div class="tezgah"><form class="panel" onsubmit="return false">
  ${ayar('se-tutar', 'Yatırılan tutar', 1000, 1000000, 1000, d.tutar, 'TL')}${ayar('se-ay', 'Süre', 1, 36, 1, d.ay, 'ay')}${ayar('se-enf', 'Yıllık enflasyon', 0, 80, .5, d.enf, '%')}${ayar('se-tlref', 'Ortalama TLREF', 5, 60, .5, d.tlref, '%')}${ayar('se-kayma', 'Satışta sabit getirinin değişimi', -2000, 2000, 50, d.kayma, 'bp')}${ayar('se-mev', 'Mevduat faizi (brüt, 3 ay yenilemeli)', 5, 60, .5, d.mev, '%')}
  ${secim('se-sabit', 'Sabit kuponlu', uy('sabit').map(et), d.sabit)}${secim('se-tufe', "TÜFE'ye endeksli", uy('tufe', 364).map(et), d.tufe)}${secim('se-deg', "Değişken / TLREF'e endeksli", uy('degisken').map(et), d.deg)}${secim('se-vergi', 'DİBS stopajı', STOPAJ_SEC(alimGunu(BU)), d.vergi)}</form>
  <div class="sonuc"><div id="se-sira" class="sira"></div>${figur('se-yol', 'Paranın yolculuğu')}<div id="se-esik"></div></div></div>
  ${pano('Varsayımlar', `<p class="metin">Sabit kuponlu tahvil sürenin sonunda bugünkü getirisi artı seçtiğin değişimle satılır. TÜFE tahvilinin reel getirisi ve değişken faizlinin iskonto marjı sabit kabul edilir. Kuponlar TLREF'ten değerlendirilir. Referans endeks ${SON_TUFE.ad} TÜFE'sine kadar gerçek, sonrası senin enflasyon varsayımındır; endeks iki üç ay geriden geldiği için ilk aylarda geçmiş enflasyonu taşır. DİBS stopajı alış gününe göre: ${stopajNotu(alimGunu(BU))}. Alım satım farkı ve komisyon yoktur. Bu bir senaryo aracıdır, tahmin veya yatırım tavsiyesi değildir.</p>`, { not: `Başlangıç değerleri: enflasyon için piyasa katılımcılarının 12 ay beklentisi %${n(PM.tufeBeklenti12)}, mevduat için 3 aya kadar vadeli ortalama %${n(PM.mevduat.brut)}, TLREF için son değer %${n(PM.tlref.deger)}`, kaynak: kay('fiyat', 'tufe', 'beklenti', 'faiz', 'tlref', 'stopaj') })}`;
  const AD = { sabit: 'Sabit kuponlu', tufe: "TÜFE'ye endeksli", deg: 'Değişken / TLREF', mev: 'Mevduat' }, RK = { sabit: 1, tufe: 3, deg: 2, mev: 4 };
  const ciz = () => {
    const o = hesapla(d, d.ay), sira = Object.keys(AD).sort((a, b) => o[b] - o[a]), mx = o[sira[0]], yi = x => x ** (12 / d.ay) - 1;
    $('#se-bas').textContent = `Bu senaryoda ${AD[sira[0]].toLocaleLowerCase('tr').replace('tüfe', 'TÜFE').replace('tlref', 'TLREF')} öne geçiyor`;
    $('#se-alt').textContent = `${n(d.tutar, 0)} TL, ${d.ay} ay sonunda ${n(d.tutar * mx, 0)} TL olur. Aynı alım gücünü korumak için ${n(d.tutar * o.enf, 0)} TL gerekir.`;
    $('#se-sira').innerHTML = `<h3>${d.ay} ay sonunda net tutar</h3>` + sira.map(a => `<div><span>${AD[a]}</span><i><b style="width:${Math.max(1, o[a] / mx * 100)}%;background:var(--s${RK[a]})"></b><u style="left:${Math.min(100, o.enf / mx * 100)}%"></u></i><strong>${n(d.tutar * o[a], 0)} TL</strong><small>yıllık ${yz(yi(o[a]), 1)}, reel ${yz((o[a] / o.enf) ** (12 / d.ay) - 1, 1)}</small></div>`).join('') + '<p class="not">Dikey çizgi enflasyon kadar büyüyen tutardır. Solunda kalan reel olarak kaybeder.</p>';
    const M = Array.from({ length: Math.round(d.ay * 2) + 1 }, (_, i) => i / 2), Y = M.map(m => hesapla(d, m));
    chart($('#se-yol'), { h: 300, xad: 'Ay', tam: true, fx: x => n(x, 0), fxt: x => n(x, 1) + '. ay', fy: x => n(x, 0), series: [...Object.keys(AD).map(a => ({ ad: AD[a], renk: RK[a], d: M.map((m, i) => [m, d.tutar * Y[i][a]]) })), { ad: 'Enflasyon', renk: 0, kesik: true, d: M.map((m, i) => [m, d.tutar * Y[i].enf]) }] });
    let a = 0, b = 150; for (let i = 0; i < 50; i++) { const m = (a + b) / 2, q = hesapla({ ...d, enf: m }, d.ay); q.tufe > q.sabit ? b = m : a = m; }
    let x = 0, y = 100; for (let i = 0; i < 50; i++) { const m = (x + y) / 2, q = hesapla({ ...d, tlref: m }, d.ay); q.deg > q.sabit ? y = m : x = m; }
    $('#se-esik').innerHTML = `<h3>Karar eşikleri</h3><p class="cumle">${b > 149 || a < 1e-6 ? 'Bu sürede enflasyon ne olursa olsun TÜFE ve sabit kuponlu arasındaki sıralama değişmiyor.' : `TÜFE'ye endeksli, sabit kuponluyu yıllık enflasyon <strong>%${n(a, 1)}</strong> üzerindeyse geçer.`} ${y > 99 || x < 1e-6 ? '' : `Değişken faizli, ortalama TLREF <strong>%${n(x, 1)}</strong> üzerindeyse geçer.`}</p>`;
    sakla();
  };
  bagla(root, d, ciz); ciz();
}
