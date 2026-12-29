import { $, $$, h } from './ui.js';
import { n } from './chart.js';
import { SON, PM, liste, tarih, parBugun, tufeYil } from './veri.js';
import piyasa from './v-piyasa.js'; import kiymetler from './v-kiymetler.js'; import kiymet from './v-kiymet.js'; import egriler from './v-egriler.js';
import faizler from './v-faizler.js'; import stok from './v-stok.js'; import kaynakca from './v-kaynakca.js'; import { KAYNAK } from './kaynak.js';
import senaryo from './v-senaryo.js'; import ihraclar from './v-ihraclar.js'; import kredi from './v-kredi.js'; import ogren from './v-ogren.js';
import beklenti from './v-beklenti.js'; import alm from './v-alm.js'; import haber from './v-haber.js';

const SAYFA = { piyasa: ['Genel bakış', piyasa], egriler: ['Verim eğrisi', egriler], faizler: ['Faizler ve enflasyon', faizler], kiymetler: ['Kıymetler', kiymetler], kiymet: ['Tahvil laboratuvarı', kiymet], senaryo: ['Senaryo', senaryo], beklenti: ['Beklentiler', beklenti], alm: ['ALM laboratuvarı', alm], haber: ['PPK ve haberler', haber], ihraclar: ['İhraçlar', ihraclar], stok: ['Stok ve yatırımcı', stok], kredi: ['Kredi', kredi], ogren: ['Öğren', ogren], kaynakca: ['Kaynakça', kaynakca] };
const GRUP = [['Piyasa', 'piyasa egriler faizler'], ['Kıymet', 'kiymetler kiymet senaryo'], ['Beklenti ve risk', 'beklenti alm haber'], ['Borçlanma', 'ihraclar stok'], ['Araç ve bilgi', 'kredi ogren kaynakca']];
$('#menu').innerHTML = GRUP.map(([g, l]) => `<div><h2>${g}</h2>${l.split(' ').map(a => `<a href="#${a}" data-s="${a}">${SAYFA[a][0]}</a>`).join('')}</div>`).join('');
$('#seviye').innerHTML = [['2Y', parBugun(728)], ['5Y', parBugun(1820)], ['8Y', parBugun(2912)], ['TLREF', PM.tlref.deger], ['Politika', PM.politika.faiz], ['TÜFE', tufeYil.at(-1)[1]]].map(([a, b]) => `<span>${a} <b>%${n(b)}</b></span>`).join('') + `<span>USD/TRY <b>${n(PM.usdtry, 4)}</b></span>`;
$('#gun').innerHTML = `Veri günü<b>${tarih(SON)}</b><a href="#kaynakca">${KAYNAK.length} resmi kaynak</a>`;
const git = s => { if (location.hash === '#' + s) ac(); else location.hash = s; };
function ac() {
  const [, ad, isin] = (location.hash.slice(1) || 'piyasa').match(/^([a-z]+)(?:-([A-Za-z0-9]+))?$/) || [, 'piyasa'], s = SAYFA[ad] ? ad : 'piyasa';
  const eski = $('main'), yeni = document.createElement('main'); yeni.id = 'icerik'; yeni.tabIndex = -1; eski.replaceWith(yeni); // yeni öğe eski dinleyicileri temizler
  document.querySelectorAll('.ipucu').forEach(x => { x.hidden = true; }); $$('#menu a').forEach(a => a.dataset.s === s ? a.setAttribute('aria-current', 'page') : a.removeAttribute('aria-current')); $('#menu [aria-current]').scrollIntoView({ block: 'nearest', inline: 'center' });
  try { SAYFA[s][1](yeni, git, isin); } catch (e) { console.error(e); yeni.innerHTML = `<header class="bas"><h1>Bu bölüm açılamadı</h1><p>${h(e.message)}. Sayfayı yenile; sürerse kayıtlı ayarları sıfırla.</p><button class="dug" id="sifirla">Ayarları sıfırla</button></header>`; $('#sifirla').onclick = () => { try { localStorage.removeItem('sgt'); } catch { /* */ } location.reload(); }; }
  document.title = (s === 'piyasa' ? '' : s === 'kiymet' && isin ? isin + ' · ' : SAYFA[s][0] + ' · ') + 'Sabit getiri terminali'; scrollTo(0, 0);
}
addEventListener('hashchange', ac);
document.addEventListener('click', e => { const r = e.target.closest('tr[data-git]'); if (r && !e.target.closest('a,button') && !getSelection().toString()) git(r.dataset.git); });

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
// Metin sütunlarını sola yasla (sayılar sağda kalır)
const hizala = () => $$('table').forEach(t => { const s = t.tBodies[0]?.rows[0]; if (!s || t.matches('.isi') || t.dataset.hz === s.innerText) return; t.dataset.hz = s.innerText;
  [...s.cells].forEach((c, i) => { if (c.matches('.sar') || /^[A-ZÇĞİÖŞÜ]\p{L}/u.test(c.innerText.trim())) for (const r of t.rows) r.cells[i]?.classList.add('sol'); }); });
new MutationObserver(hizala).observe($('#govde'), { childList: true, subtree: true });
temaYaz(); ac(); hizala();
