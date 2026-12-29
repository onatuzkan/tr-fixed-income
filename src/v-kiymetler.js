import { chart, figur, pano, kivil, n, yz, esc } from './chart.js';
import { $, $$, durum, sakla, dilim } from './ui.js';
import { kay } from './kaynak.js';
import { yildiz } from './izle.js'; import { csvVer } from './tablo.js';
import { SON, liste, tarih, yil, turAdi, TUR, donemGetiri, getiriler, fiyatlar, BU, ONCE } from './veri.js';

const dc = {}; const dg = (k, g) => (dc[k.isin + g] ??= { v: donemGetiri(k.isin, g) }).v;
const KOL = [
  ['isin', 'ISIN', k => k.isin], ['tur', 'Tür', turAdi], ['itfa', 'İtfa', k => k.itfa], ['kalan', 'Kalan yıl', k => k.kalan],
  ['kupon', 'Dönem kuponu', k => k.sik ? k.kupon : null], ['kirli', 'Kirli fiyat', k => k.kirli], ['isl', 'İşlemiş faiz', k => k.isl], ['temiz', 'Temiz fiyat', k => k.temiz],
  ['s', 'Basit', k => k.s], ['y', 'Bileşik', k => k.y], ['dy', 'Değişim (bp)', k => k.dy], ['mod', 'Mod. süre', k => k.r?.mod], ['konv', 'Konveksite', k => k.r?.konv], ['dv', 'DV01', k => k.r && k.r.dv01 * (k.oran || 1)],
  ['g7', '1 hafta', k => dg(k, 7)], ['g30', '1 ay', k => dg(k, 30)], ['g91', '3 ay', k => dg(k, 91)], ['g182', '6 ay', k => dg(k, 182)], ['g364', '1 yıl', k => dg(k, 364)], ['egilim', '12 ay seyir', k => dg(k, 30)]];
const GOR = { ozet: ['Özet', 'isin tur itfa kalan kupon kirli s y dy mod g30 g364 egilim'], fiyat: ['Fiyat', 'isin tur itfa kupon kirli isl temiz s y dy'], getiri: ['Dönem getirisi', 'isin tur itfa y dy g7 g30 g91 g182 g364 egilim'], risk: ['Risk', 'isin tur itfa kalan y mod konv dv'] };
const huc = (k, a) => ({ isin: `${yildiz(k.isin)}<a href="#kiymet-${esc(k.isin)}">${esc(k.isin)}</a>`, tur: turAdi(k), itfa: tarih(k.itfa), kalan: n(yil(k.kalan)), kupon: k.sik && k.kupon ? '%' + n(k.kupon) : '–', kirli: n(k.kirli, k.tur === 'altin' || k.tur === 'doviz' ? 2 : 3), isl: n(k.isl, 3), temiz: n(k.temiz, 3), s: yz(k.s), y: k.y != null ? yz(k.y) + (k.reel ? ' <abbr title="Reel getiri: enflasyonun üzerine">R</abbr>' : '') : '–',
  dy: k.dy == null ? '–' : Math.abs(k.dy) < .5 ? '0' : `<span class="${k.dy > 0 ? 'eksi' : 'arti'}">${k.dy > 0 ? '+' : '−'}${n(Math.abs(k.dy), 0)}</span>`, konv: n(k.r?.konv), egilim: kivil(a === 'egilim' ? (getiriler(k.isin).length > 5 ? getiriler(k.isin) : fiyatlar(k.isin)) : [], { w: 84, h: 20, alan: false, renk: k.tur === 'tufe' ? 3 : getiriler(k.isin).length > 5 ? 1 : 2 }), ...(/^g\d/.test(a) ? { [a]: (v => v == null ? '–' : `<span class="${v < 0 ? 'eksi' : ''}">${yz(v, 1)}</span>`)(dg(k, +a.slice(1))) } : {}), mod: n(k.r?.mod), dv: n(k.r && k.r.dv01 * (k.oran || 1), 4) }[a]);

export default function (root, git) {
  const d = durum('kiymetler', { tur: '', ihr: '', q: '', sira: 'itfa', yon: 1, gor: 'ozet' }), L = liste(SON);
  root.innerHTML = `<header class="bas"><h1>${L.length} kıymet, tek liste</h1><p>TCMB’nin ${tarih(BU)} günü değer açıkladığı tüm devlet tahvili, bono ve Hazine kira sertifikaları. Fiyat 100 TL nominal içindir, günlük değişim ${tarih(ONCE)} gününe göredir. Getiri değişiminde renk fiyat etkisidir: getiri artışı fiyatı düşürdüğü için kırmızıdır.</p></header>
  ${figur('kl-har', 'Getiri haritası', 'Yatay eksen vade, dikey eksen yıllık bileşik getiri. Kıymeti açmak için noktaya tıkla', kay('fiyat', 'tufe'))}
  ${pano('Tarayıcı', `<div class="arac"><input id="kl-q" type="search" placeholder="ISIN veya yıl ara" aria-label="ISIN veya yıl ara" value="${esc(d.q)}"><div class="cipler" id="kl-tur"></div><select id="kl-ihr" aria-label="Tahvil veya kira sertifikası"><option value="">Tahvil ve kira sertifikası</option><option value="t">Yalnız tahvil ve bono</option><option value="k">Yalnız kira sertifikası</option></select></div><p class="not" id="kl-say" aria-live="polite"></p><div class="scroll uzun boy"><table class="siki tik" id="kl"></table></div>`, { sag: dilim('kl-gor', Object.entries(GOR).map(([a, b]) => [a, b[0]]), d.gor) + '<button id="kl-kop" class="dug">CSV</button>', kaynak: kay('fiyat', 'tufe', '+R işaretli getiriler reeldir. TÜFE’ye endekslilerde temiz fiyat ve işlemiş faiz endekssiz tutardır. Değişken faizlilerde gelecek kuponlar bilinmediği için getiri yazılmaz. Seyir sütunu getiri, getirisi olmayanlarda fiyattır.') })}`;
  const yd = v => n(v, 0), h = t => L.filter(k => k.tur === t && k.y != null && k.kalan > (t === 'tufe' ? 364 : 20)).map(k => [yil(k.kalan), k.y * 100, k.isin]);
  chart($('#kl-har'), { h: 300, xad: 'Vadeye kalan yıl', x0: 0, y0: 0, fx: yd, fxt: v => n(v, 2) + ' yıl', fy: v => '%' + n(v, v % 1 ? 1 : 0), sec: p => git('kiymet-' + p[2]), series: [{ ad: 'Sabit kuponlu', renk: 1, tip: 'nokta', d: h('sabit') }, { ad: 'İskontolu', renk: 2, tip: 'nokta', d: h('iskontolu') }, { ad: "TÜFE'ye endeksli (reel)", renk: 3, tip: 'nokta', d: h('tufe') }] });
  $('#kl-ihr').value = d.ihr;
  let G = [];
  const ciz = () => {
    const uy = k => (!d.ihr || (d.ihr === 'k') === k.kira) && (!d.q || k.isin.includes(d.q.toLocaleUpperCase('en')) || tarih(k.itfa).includes(d.q));
    $('#kl-tur').innerHTML = [['', 'Tümü'], ...Object.entries(TUR)].map(([a, b]) => { const s = L.filter(k => uy(k) && (!a || k.tur === a)).length; return `<button aria-pressed="${d.tur === a}" data-t="${a}">${b} <small>${s}</small></button>`; }).join('');
    const KG = GOR[d.gor][1].split(' ').map(a => KOL.find(x => x[0] === a)), f = KOL.find(x => x[0] === d.sira)[2];
    G = L.filter(k => uy(k) && (!d.tur || k.tur === d.tur)).sort((a, b) => { const x = f(a), y = f(b); if (x == null) return 1; if (y == null) return -1; return (x < y ? -1 : x > y ? 1 : 0) * d.yon; });
    $('#kl-say').textContent = G.length ? `${G.length} kıymet` : 'Bu süzgeçlere uyan kıymet yok. Aramayı temizle ya da türü Tümü yap.';
    $('#kl').innerHTML = `<thead><tr>${KG.map(([a, b]) => `<th${a === 'isin' ? ' class="name"' : ''} aria-sort="${d.sira === a ? (d.yon > 0 ? 'ascending' : 'descending') : 'none'}"><button data-s="${a}">${b}${d.sira === a ? (d.yon > 0 ? ' ↑' : ' ↓') : ''}</button></th>`).join('')}</tr></thead><tbody>${G.map(k => `<tr data-git="kiymet-${esc(k.isin)}">${KG.map(([a]) => `<td${a === 'isin' ? ' class="name"' : ''}>${huc(k, a)}</td>`).join('')}</tr>`).join('')}</tbody>`;
    sakla();
  };
  root.addEventListener('input', e => { if (e.target.id === 'kl-q') d.q = e.target.value.trim(); if (e.target.name === 'kl-gor') d.gor = e.target.value; if (e.target.id === 'kl-ihr') d.ihr = e.target.value; ciz(); });
  root.addEventListener('click', e => {
    const t = e.target.closest('[data-t]'), s = e.target.closest('[data-s]');
    if (t) { d.tur = t.dataset.t; ciz(); } if (s) { const a = s.dataset.s; d.yon = d.sira === a ? -d.yon : 1; d.sira = a; ciz(); }
    if (e.target.id === 'kl-kop') { const KC = KOL.filter(x => x[0] !== 'egilim'), csv = [KC.map(x => x[1]).join(';'), ...G.map(k => KC.map(([a, , f]) => { const v = f(k); return a === 'itfa' ? tarih(v) : a === 'kalan' ? n(yil(v)) : a === 's' || a === 'y' || /^g\d/.test(a) ? (v == null ? '' : n(v * 100, 4)) : typeof v === 'number' ? String(+v.toFixed(6)).replace('.', ',') : v ?? ''; }).join(';'))].join('\n');
      csvVer('Kıymetler', csv.replace(/−/g, '-'), e.target); }
  });
  ciz();
}
