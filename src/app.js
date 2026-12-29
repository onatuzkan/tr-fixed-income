import { $, $$, h } from './ui.js';
import { kabuk } from './kabuk.js';
import { tablolar } from './tablo.js';
import { SON, liste, tarih } from './veri.js';
import piyasa from './v-piyasa.js'; import kiymetler from './v-kiymetler.js'; import kiymet from './v-kiymet.js'; import egriler from './v-egriler.js';
import faizler from './v-faizler.js'; import stok from './v-stok.js'; import kaynakca from './v-kaynakca.js';
import senaryo from './v-senaryo.js'; import ihraclar from './v-ihraclar.js'; import kredi from './v-kredi.js'; import ogren from './v-ogren.js';
import beklenti from './v-beklenti.js'; import alm from './v-alm.js'; import haber from './v-haber.js';
import goreli from './v-goreli.js'; import portfoy from './v-portfoy.js'; import karsilastir from './v-karsilastir.js'; import eurobond from './v-eurobond.js';
import tcmb from './v-tcmb.js'; import ppk from './v-ppk.js'; import dogrula from './v-dogrula.js';
import ozet from './v-ozet.js'; import ihale from './v-ihale.js'; import rapor from './v-rapor.js';
import { degistir } from './izle.js'; import { uyari } from './guncel.js';

const SAYFA = { ozet: ['Günün özeti', ozet], piyasa: ['Genel bakış', piyasa], egriler: ['Verim eğrisi', egriler], faizler: ['Faizler ve enflasyon', faizler], kiymetler: ['Kıymetler', kiymetler], kiymet: ['Tahvil laboratuvarı', kiymet], senaryo: ['Senaryo', senaryo], goreli: ['Göreli değer', goreli], karsilastir: ['Karşılaştır ve izle', karsilastir], portfoy: ['Portföy', portfoy], eurobond: ['Eurobond', eurobond], beklenti: ['Beklentiler', beklenti], alm: ['ALM laboratuvarı', alm], tcmb: ['TCMB masası', tcmb], ppk: ['PPK dosyası', ppk], haber: ['Haber akışı', haber], ihraclar: ['İhraçlar', ihraclar], ihale: ['İhale dosyası', ihale], stok: ['Stok ve yatırımcı', stok], kredi: ['Kredi', kredi], ogren: ['Öğren', ogren], kaynakca: ['Kaynakça', kaynakca], dogrula: ['Doğrulama', dogrula], rapor: ['Günlük rapor', rapor] };
// Tek sayfalık grup menüde doğrudan bağlantı olur.
const GRUP = [['Günün özeti', 'ozet'], ['Piyasa', 'piyasa egriler faizler'], ['TCMB ve beklentiler', 'tcmb ppk beklenti'], ['Haber akışı', 'haber'], ['Tahviller', 'kiymetler kiymet karsilastir goreli'], ['Borçlanma', 'ihraclar ihale eurobond stok'], ['Portföy ve risk', 'portfoy senaryo alm'], ['Araçlar', 'kredi ogren'], ['Kaynak ve doğrulama', 'kaynakca dogrula']];
const isaretle = kabuk(GRUP, SAYFA);
const git = s => { if (location.hash === '#' + s) ac(); else location.hash = s; };
function ac() {
  const [, ad, isin] = (location.hash.slice(1) || 'ozet').match(/^([a-z]+)(?:-([A-Za-z0-9]+))?$/) || [, 'ozet'], s = SAYFA[ad] ? ad : 'ozet';
  const eski = $('main'), yeni = document.createElement('main'); yeni.id = 'icerik'; yeni.tabIndex = -1; eski.replaceWith(yeni); // yeni öğe eski dinleyicileri temizler
  document.querySelectorAll('.ipucu').forEach(x => { x.hidden = true; }); isaretle(s === 'rapor' ? 'ozet' : s);
  try { SAYFA[s][1](yeni, git, isin); } catch (e) { console.error(e); yeni.innerHTML = `<header class="bas"><h1>Bu bölüm açılamadı</h1><p>${h(e.message)}. Sayfayı yenile; sürerse kayıtlı ayarları sıfırla.</p><button class="dug" id="sifirla">Ayarları sıfırla</button></header>`; $('#sifirla').onclick = () => { try { localStorage.removeItem('sgt'); } catch { /* */ } location.reload(); }; }
  document.title = (s === 'ozet' ? '' : s === 'kiymet' && isin ? isin + ' · ' : SAYFA[s][0] + ' · ') + 'Sabit getiri terminali'; scrollTo(0, 0);
}
addEventListener('hashchange', ac);
document.addEventListener('click', e => { const y = e.target.closest('[data-yildiz]'); if (y) { e.preventDefault(); degistir(y.dataset.yildiz); return; } const r = e.target.closest('tr[data-git]'); if (r && !e.target.closest('a,button') && !getSelection().toString()) git(r.dataset.git); });

/* Komut kutusu: ISIN, itfa yılı veya bölüm adı */
const ara = $('#ara'), oner = $('#oneri'); let sec = 0, bulunan = [];
const doldur = () => {
  const q = ara.value.trim().toLocaleUpperCase('tr'), a = q.replace(/İ/g, 'I'); sec = 0;
  bulunan = !q ? [] : [...Object.entries(SAYFA).filter(([, b]) => b[0].toLocaleUpperCase('tr').includes(q)).map(([s, b]) => [s, b[0], 'Bölüm']), ...liste(SON).filter(k => k.isin.includes(a) || tarih(k.itfa).includes(q)).map(k => ['kiymet-' + k.isin, k.isin, tarih(k.itfa)])].slice(0, 8);
  ciz();
};
const ciz = () => { oner.hidden = !ara.value.trim(); ara.setAttribute('aria-expanded', !oner.hidden); oner.innerHTML = bulunan.length ? bulunan.map((b, i) => `<li role="option" id="o${i}" aria-selected="${i === sec}" data-g="${h(b[0])}"><b>${h(b[1])}</b><span>${h(b[2])}</span></li>`).join('') : '<li class="bos">Eşleşme yok. ISIN, 2028 gibi bir yıl ya da bölüm adı yaz.</li>'; ara.setAttribute('aria-activedescendant', bulunan.length ? 'o' + sec : ''); };
const gitVe = g => { ara.value = ''; oner.hidden = true; ara.blur(); git(g); };
ara.oninput = doldur; ara.onblur = () => setTimeout(() => { oner.hidden = true; }, 150);
ara.onkeydown = e => { if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { e.preventDefault(); sec = Math.max(0, Math.min(bulunan.length - 1, sec + (e.key === 'ArrowDown' ? 1 : -1))); ciz(); } if (e.key === 'Enter' && bulunan[sec]) gitVe(bulunan[sec][0]); if (e.key === 'Escape') { ara.value = ''; doldur(); ara.blur(); } };
oner.onmousedown = e => { const l = e.target.closest('[data-g]'); if (l) { e.preventDefault(); gitVe(l.dataset.g); } };
addEventListener('keydown', e => { if (e.key === '/' && !/INPUT|SELECT|TEXTAREA/.test(document.activeElement.tagName)) { e.preventDefault(); ara.focus(); } });

const kok = document.documentElement, karanlik = () => (kok.dataset.theme || (matchMedia('(prefers-color-scheme:dark)').matches ? 'dark' : 'light')) === 'dark';
const temaYaz = () => { $('#tema').textContent = karanlik() ? 'Açık tema' : 'Koyu tema'; };
$('#tema').onclick = () => { kok.dataset.theme = karanlik() ? 'light' : 'dark'; try { localStorage.setItem('sgt-tema', kok.dataset.theme); } catch { /* */ } temaYaz(); };
new MutationObserver(temaYaz).observe(kok, { attributes: true, attributeFilter: ['data-theme'] });
// Kaydırıcının dolu kısmı
const doldurIz = () => $$('input[type=range]').forEach(r => r.style.setProperty('--p', (r.value - r.min) / (r.max - r.min) * 100 + '%'));
for (const o of ['input', 'click', 'hashchange']) addEventListener(o, () => requestAnimationFrame(doldurIz));
const uy = uyari(); $('#uyari').hidden = !uy; $('#uyari').innerHTML = uy;
temaYaz(); ac(); tablolar($('#govde')); doldurIz();
