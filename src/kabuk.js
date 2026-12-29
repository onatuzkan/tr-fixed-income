// Sayfanın kabuğu: kayan piyasa şeridi, açılıp kapanan kenar menü ve üst çubuk.
import { $, $$ } from './ui.js';
import { n, esc } from './chart.js';
import { PM, SON, ONCEKI, liste, tarih, seri, tufeYil, sabitVade, REPO, BU } from './veri.js';
import { KAYNAK } from './kaynak.js';

const oku = (k, v) => { try { return JSON.parse(localStorage.getItem(k)) ?? v; } catch { return v; } };
const yaz = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch { /* özel pencere */ } };

/* ---- Piyasa şeridi ---- */
const son1 = s => s.at(-1)[1], once1 = s => s.at(-2)[1];
function kalemler() {
  const y = [728, 1820, 2912].map(g => sabitVade(g)), L = [];
  const ekle = (ad, deger, fark, d, birim, donem, git) => L.push({ ad, deger, fark, d, birim, donem, git });
  const getiri = (ad, s, git, donem = 'gün') => ekle(ad, '%' + n(son1(s)), (son1(s) - once1(s)) * 100, 0, ' bp', donem, git);
  getiri('2 yıl', y[0], 'egriler'); getiri('5 yıl', y[1], 'egriler'); getiri('8 yıl', y[2], 'egriler');
  const e = i => (y[2].at(i)[1] - y[0].at(i)[1]) * 100; ekle('8Y − 2Y', n(e(-1), 0) + ' bp', e(-1) - e(-2), 0, ' bp', 'gün', 'egriler');
  getiri('TLREF', seri('tlref'), 'faizler');
  ekle('Politika faizi', '%' + n(PM.politika.faiz), (PM.politika.faiz - (REPO.findLast(p => p[0] <= BU - 30) ?? REPO[0])[1]) * 100, 0, ' bp', 'ay', 'beklenti-faiz');
  getiri('Fonlama', seri('aofm'), 'faizler');
  const u = seri('usd'); ekle('USD/TRY', n(son1(u), 4), (son1(u) / once1(u) - 1) * 100, 2, '%', 'gün', 'faizler');
  ekle('TÜFE', '%' + n(son1(tufeYil)), son1(tufeYil) - once1(tufeYil), 2, ' puan', 'ay', 'beklenti-enflasyon');
  const b = seri('bekPiyasa'); ekle('12 ay beklenti', '%' + n(son1(b)), son1(b) - once1(b), 2, ' puan', 'ay', 'beklenti-enflasyon');
  getiri('Mevduat 3 ay', seri('mev3'), 'faizler', 'hafta'); getiri('Ticari kredi', seri('krediTicari'), 'faizler', 'hafta');
  const eski = Object.fromEntries(liste(ONCEKI).map(k => [k.isin, k])), S = liste(SON).filter(k => k.isin.startsWith('TRT') && ['sabit', 'tufe'].includes(k.tur) && k.temiz && eski[k.isin]?.temiz && k.kalan > 300);
  for (const [tur, g] of [['sabit', 728], ['sabit', 1820], ['sabit', 2912], ['tufe', 1456]]) {
    const k = S.filter(x => x.tur === tur && !L.some(l => l.ad === x.isin)).sort((a, c) => Math.abs(a.kalan - g) - Math.abs(c.kalan - g))[0];
    if (k) ekle(k.isin, n(k.temiz), (k.temiz / eski[k.isin].temiz - 1) * 100, 2, '%', 'gün', 'kiymet-' + k.isin);
  }
  return L;
}
const oge = k => {
  const sifir = Math.abs(k.fark) < .5 * 10 ** -k.d, yon = sifir ? 'duz' : k.fark > 0 ? 'yuk' : 'dus';
  return `<a href="#${k.git}" class="${yon}"><span>${esc(k.ad)}</span><b>${k.deger}</b><em>${sifir ? '● değişmedi' : `${k.fark > 0 ? '▲' : '▼'} ${k.birim === '%' ? '%' : ''}${n(Math.abs(k.fark), k.d)}${k.birim === '%' ? '' : k.birim}`}<small>${k.donem}</small></em></a>`;
};
function serit() {
  const kap = $('#serit'), ic = kalemler().map(oge).join('');
  kap.innerHTML = `<p><b>Piyasa</b><time>${tarih(BU).slice(0, 5)}</time></p><div class="bant-pen" tabindex="-1"><div class="bant-yol"><div class="bant-tur">${ic}</div></div></div><button type="button" id="serit-dur"></button>`;
  const yol = $('.bant-yol', kap), tur = $('.bant-tur', kap), pen = $('.bant-pen', kap), dug = $('#serit-dur');
  const kur = () => {
    const w = tur.scrollWidth; if (!w) return;
    const kopya = Math.ceil(pen.clientWidth / w); while (yol.children.length > kopya + 1) yol.lastChild.remove();
    while (yol.children.length < kopya + 1) { const c = tur.cloneNode(true); c.setAttribute('aria-hidden', 'true'); c.inert = false; $$('a', c).forEach(a => { a.tabIndex = -1; }); yol.append(c); }
    yol.style.setProperty('--w', w + 'px'); yol.style.animationDuration = w / 48 + 's';
  };
  let dur = oku('sgt-serit', matchMedia('(prefers-reduced-motion:reduce)').matches);
  const uygula = () => { kap.classList.toggle('dur', dur); dug.innerHTML = dur ? '<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M5 3l8 5-8 5z"/></svg>' : '<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M4 3h3v10H4zM9 3h3v10H9z"/></svg>'; dug.setAttribute('aria-label', dur ? 'Şeridi oynat' : 'Şeridi durdur'); dug.title = dug.getAttribute('aria-label'); };
  dug.onclick = () => { dur = !dur; yaz('sgt-serit', dur); uygula(); };
  uygula(); kur(); new ResizeObserver(kur).observe(pen); document.fonts?.ready.then(kur);
}

/* ---- Kenar menü ---- */
const IKON = {
  piyasa: 'M3 3h6v7H3zM11 3h6v4h-6zM11 9h6v8h-6zM3 12h6v5H3z', egriler: 'M3 3v14h14M5 13c2-7 5-8 11-5', faizler: 'M5 15L15 5M6.5 8a1.8 1.8 0 100-3.600 1.800 1.800 0 000 3.600M13.500 15.600a1.800 1.800 0 100-3.600 1.800 1.800 0 000 3.600',
  kiymetler: 'M3 5h14M3 10h14M3 15h14M7 3v14', kiymet: 'M8 3v5L3.500 16a1 1 0 001 1.500h11a1 1 0 001-1.500L12 8V3M6.500 3h7M6 13h8', senaryo: 'M3 6h8M15 6h2M3 14h2M9 14h8M13 4v4M7 12v4',
  goreli: 'M3 14c3-7 7-8 14-8M6 5v3M11 11v3M15 9v3', karsilastir: 'M6 4v12M14 4v12M3 8l3-4 3 4M11 12l3 4 3-4', portfoy: 'M3 7h14v9H3zM7 7V4h6v3M3 11h14', eurobond: 'M10 3a7 7 0 100 14 7 7 0 000-14M3 10h14M10 3c-5 5-5 9 0 14M10 3c5 5 5 9 0 14',
  beklenti: 'M3 12c3 0 4-2 7-2M10 10l7-6M10 10h7M10 10l7 6', alm: 'M10 3v14M6 17h8M4 6h12M4 6l-2 6h4zM16 6l-2 6h4z', haber: 'M3 4h11v12H5a2 2 0 01-2-2zM14 8h3v6a2 2 0 01-2 2M6 7h5M6 10h5M6 13h3',
  ihale: 'M4 17h8M11 3l6 6M9 5l6 6M12.500 4.500l-5 5 3 3 5-5M8.500 10.500L3 16',
  ihraclar: 'M3 5h14v12H3zM3 9h14M7 3v4M13 3v4', stok: 'M10 3a7 7 0 107 7h-7zM13 3a5 5 0 014 4h-4z', kredi: 'M3 5h14v10H3zM3 8.500h14M6 12h3',
  tcmb: 'M3 8l7-4 7 4M4 8h12M5 8v7M8.300 8v7M11.700 8v7M15 8v7M3 15h14M3 17h14', ppk: 'M4 3h9l3 3v11H4zM7 9h6M7 12h6M7 6h3', ozet: 'M10 3v2M10 15v2M3 10h2M15 10h2M5 5l1.400 1.400M13.600 13.600L15 15M5 15l1.400-1.400M13.600 6.400L15 5M10 7a3 3 0 100 6 3 3 0 000-6', dogrula: 'M10 3l6 2.500v4.500c0 4-3 6-6 7-3-1-6-3-6-7V5.500zM7 10l2 2 4-4',
  ogren: 'M10 6C8 4 5 4 3 4.500v11c2-.5 5-.5 7 1.500 2-2 5-2 7-1.500v-11C15 4 12 4 10 6zM10 6v11', kaynakca: 'M5 3h7l3 3v11H5zM12 3v3h3M8 10h4M8 13h4',
};
const svg = p => `<svg viewBox="0 0 20 20" aria-hidden="true"><path d="${p}"/></svg>`;
export function kabuk(GRUP, SAYFA) {
  let etkin = -1, elle = null; const kok = document.documentElement, dar = matchMedia('(max-width:900px)'), dug = $('#menu-dug'), yan = $('#yan'), perde = $('#perde');
  $('#menu').innerHTML = GRUP.map(([g, l], i) => !l.includes(' ') ? `<section class="tek" data-g="${i}"><a href="#${l}" data-s="${l}" title="${g}">${svg(IKON[l])}<span>${g}</span></a></section>` : `<section data-g="${i}"><h2><button type="button" aria-controls="gr${i}">${g}<svg viewBox="0 0 12 12" aria-hidden="true"><path d="M3 4.500l3 3 3-3"/></svg></button></h2><div id="gr${i}">${l.split(' ').map(a => `<a href="#${a}" data-s="${a}" title="${SAYFA[a][0]}">${svg(IKON[a])}<span>${SAYFA[a][0]}</span></a>`).join('')}</div></section>`).join('');
  $('#gun').innerHTML = `Veri günü<b>${tarih(BU)}</b><small title="Fiyatlar bu takas gününe göre hesaplanır">valör ${tarih(SON)}</small><a href="#kaynakca">${KAYNAK.length} resmi kaynak</a>`;
  /* Akordeon: yalnız bulunulan bölüm ya da elle açılan bölüm açıktır. */
  const grup = () => $$('#menu section:not(.tek)').forEach(s => { const k = +s.dataset.g !== (elle ?? etkin); s.classList.toggle('kapali', k); $('button', s).setAttribute('aria-expanded', !k); });
  $('#menu').addEventListener('click', e => { const b = e.target.closest('h2 button'); if (b) { const i = +b.closest('section').dataset.g; elle = i === (elle ?? etkin) ? -1 : i; grup(); } else if (e.target.closest('a') && dar.matches) cekmece(false); });
  let ray = oku('sgt-menu', false), acik = false;
  const uygula = () => {
    const c = dar.matches; kok.classList.toggle('ray', ray && !c); kok.classList.toggle('cekmece', acik && c); perde.hidden = !(acik && c); yan.inert = c && !acik;
    const gor = c ? acik : !ray; dug.setAttribute('aria-expanded', gor); dug.title = gor ? 'Menüyü daralt (M)' : 'Menüyü aç (M)'; dug.setAttribute('aria-label', gor ? 'Menüyü daralt' : 'Menüyü aç');
  };
  function cekmece(a) { const eski = acik; acik = a; uygula(); if (a) $('#menu [aria-current]')?.focus(); else if (eski) dug.focus(); }
  const degis = () => { if (dar.matches) cekmece(!acik); else { ray = !ray; yaz('sgt-menu', ray); uygula(); } };
  dug.onclick = degis; perde.onclick = () => cekmece(false); dar.addEventListener('change', () => { acik = false; uygula(); });
  addEventListener('keydown', e => { if (e.key === 'Escape' && acik) cekmece(false); if (e.key.toLowerCase() === 'm' && !e.ctrlKey && !e.metaKey && !e.altKey && !/INPUT|SELECT|TEXTAREA/.test(document.activeElement.tagName)) degis(); });
  grup(); uygula(); serit();
  /** Etkin sayfayı işaretler, grubunu açar, üst çubuktaki yolu yazar. */
  return s => {
    $$('#menu a').forEach(a => a.dataset.s === s ? a.setAttribute('aria-current', 'page') : a.removeAttribute('aria-current'));
    const i = Math.max(0, GRUP.findIndex(g => g[1].split(' ').includes(s))); etkin = i; elle = null; grup();
    $$('#menu section').forEach(x => x.classList.toggle('etkin', +x.dataset.g === i));
    $('#yol').innerHTML = `${GRUP[i][1].includes(' ') ? `<span>${GRUP[i][0]}</span>` : ''}<b>${SAYFA[s][0]}</b>`;
    const a = $('#menu [aria-current]'), m = $('#menu'), r = a.getBoundingClientRect(), q = m.getBoundingClientRect(); if (r.top < q.top) m.scrollTop -= q.top - r.top + 40; else if (r.bottom > q.bottom) m.scrollTop += r.bottom - q.bottom + 20;
  };
}
