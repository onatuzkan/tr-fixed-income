// Bütün tabloların ortak görünümü: sütun türleri, renk kuralları, ekrana sığdırma, CSV.
import { $, $$ } from './ui.js';
import { BU } from './veri.js'; import { iso } from './calc.js';

const TARIH = /^\d{2}\.\d{2}\.\d{4}/, SAYI = /^±?([▲▼+−-]?)\s*([%$]?)\s*([+−-]?)\s*(\d[\d.]*(?:,\d+)?)\s*(bp|puan|%|kat|yıl|ay|gün|(?:mr|tr|mn)?\s*(?:TL|\$)?|R|×)?$/;
/** Türkçe biçimli hücreyi sayıya çevirir; sayı değilse null. */
export const coz = ham => {
  const s = ham.replace(/\s+/g, ' ').trim(); if (TARIH.test(s)) return null; const m = s.match(SAYI); if (!m) return null;
  const sayi = /^\d{1,3}(\.\d{3})+(,|$)/.test(m[4]) ? m[4].replace(/\./g, '') : m[4], v = parseFloat(sayi.replace(',', '.'));
  return { v: /[▼−-]/.test(m[1] + m[3]) ? -v : v, isaret: !!(m[1] || m[3]), yuzde: m[2] === '%' || m[5] === '%', metin: sayi };
};
const bas = t => [...(t.tHead?.rows[0]?.cells ?? [])], metin = c => c.textContent.replace(/\s+/g, ' ').trim();
const satirlar = t => [...t.tBodies].flatMap(b => [...b.rows]);

/** Sütunları sınıflar (metin, sayı, çizim) ve yalnız anlam taşıyan yerleri renklendirir. */
function boya(t) {
  const B = bas(t), N = B.length, b0 = t.tHead.rows[0], R = satirlar(t).filter(r => r.cells.length === N), veri = R.filter(r => !r.matches('.ara,.toplam')), tur = [];
  const alt = t.tFoot ? [...t.tFoot.rows].filter(r => r.cells.length === N) : [], matris = t.matches('.matris') && !t.querySelector('.hucre'), hep = [];
  for (let j = 0; j < N; j++) {
    const h = veri.map(r => r.cells[j]), dolu = h.filter(c => !/^[–-]?$/.test(metin(c))), cz = h.map(c => c.querySelector('input,svg,a') ? null : coz(metin(c))), say = cz.filter(Boolean).length;
    const giris = h.some(c => c.querySelector('input')), cizim = h.some(c => c.querySelector('svg')), aralik = dolu.length && dolu.every(c => /^[%\d−-][\d.,% ]*( [–-] [%\d−-][\d.,% ]*)?$/.test(metin(c)) && !TARIH.test(metin(c)));
    tur[j] = j === 0 ? 'm' : cizim ? 'c' : giris || aralik || (say && say >= dolu.length * .6) || (!dolu.length && h.some(c => metin(c))) ? 's' : 'm';
    for (const r of [b0, ...R, ...alt]) { const c = r.cells[j]; for (const x of 'msc') c.classList.toggle('k-' + x, tur[j] === x); if (r !== b0) c.dataset.b = metin(B[j]).replace(/ [↑↓]$/, ''); }
    if (tur[j] !== 's' || giris || t.matches('.isi,.yalin')) continue;
    const isaretli = cz.some(x => x && (x.isaret || x.v < 0));
    h.forEach((c, i) => {
      const x = cz[i]; c.classList.remove('dg-a', 'dg-e'); if (!c.matches('.hucre')) c.style.removeProperty('--g'); if (!x) return;
      if (matris) hep.push([c, x.v, isaretli]);
      else if (x.isaret && x.v && !c.querySelector('.arti,.eksi')) c.classList.add(x.v > 0 ? 'dg-a' : 'dg-e');
    });
  }
  if (hep.length) { // matriste bütün hücreler tek ölçekte
    const v = hep.map(x => x[1]), cift = hep.some(x => x[2]), mn = Math.min(...v), ar = Math.max(...v) - mn || 1, mx = Math.max(...v.map(Math.abs)) || 1;
    for (const [c, x] of hep) { c.style.setProperty('--g', (cift ? Math.sqrt(Math.abs(x) / mx) : (x - mn) / ar).toFixed(3)); if (cift && x) c.classList.add(x > 0 ? 'dg-a' : 'dg-e'); }
  }
  return tur;
}

const CIZIM = 96; // satır içi grafiğin okunur kaldığı en küçük genişlik
/** Tabloyu kabına sığdırır: rahat, sık, daha sık; olmuyorsa iki satırlı düzen ya da kart. */
function sigdir(t, tur) {
  const kap = t.parentElement, W = kap.clientWidth, N = tur.length, r0 = t.tHead.rows[0]; if (!W || !N) return;
  t.querySelector('colgroup')?.remove(); t.classList.remove('sik1', 'sik2', 'kart', 'dizi', 'sabit'); kap.classList.remove('kaydir');
  const olcu = w => { t.style.width = w; const l = [...r0.cells].map((c, i) => Math.max(c.getBoundingClientRect().width, tur[i] === 'c' ? CIZIM : 0)); t.style.width = ''; return l; }, top = l => l.reduce((a, b) => a + b, 0), yer = W - (t.matches('.matris,.isi') ? 3 * (N + 1) : 0);
  const kur = g => { const c = document.createElement('colgroup'); c.innerHTML = g.map(x => `<col style="width:${x.toFixed(1)}px">`).join(''); t.prepend(c); t.classList.add('sabit'); };
  const sayi = g => Math.max(0, ...g.filter((_, i) => tur[i] === 's'));
  for (const s of ['', 'sik1', 'sik2']) {
    t.classList.remove('sik1'); if (s === 'sik2' && (t.matches('.seyir') || W < 560 && tur.filter(x => x === 'm').length > 2)) break; if (s) t.classList.add(s);
    const d = olcu('max-content'), m = olcu('min-content').map(x => Math.ceil(x) + 1); if (top(m) > yer + 1) continue;
    let g = m.map((x, i) => (tur[i] === 's' ? sayi(m) : x)); if (top(g) > yer) g = m; // sayı sütunları eşit
    const ist = g.map((x, i) => Math.max(0, d[i] - x)), ti = top(ist), pay = ti ? Math.min(1, (yer - top(g)) / ti) : 0; g = g.map((x, i) => x + ist[i] * pay);
    const e = sayi(g), eks = top(g.map((x, i) => (tur[i] === 's' ? e - x : 0))); if (top(g) + eks <= yer) g = g.map((x, i) => (tur[i] === 's' ? e : x));
    const kalan = yer - top(g), cz = tur.indexOf('c'); if (cz > 0) { const c = Math.min(kalan, kalan * .6); g[cz] += c; return kur(g.map(x => x + (kalan - c) / N)); }
    return kur(g.map(x => x + kalan / N));
  }
  if (t.matches('.seyir')) t.classList.add('dizi');
  else if (W < 760) { t.classList.remove('sik2'); t.classList.add('kart'); t.style.setProperty('--kol', (W > 560 ? [6, 5, 4] : [3, 4, 2]).sort((a, b) => (a - (N - 1) % a) % a - (b - (N - 1) % b) % b)[0]); } else kap.classList.add('kaydir');
}

/* ---- CSV ---- */
const alan = s => (/[;"\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s);
export const csvYaz = t => {
  const R = satirlar(t).concat(t.tFoot ? [...t.tFoot.rows] : []), B = bas(t), at = B.map((_, j) => R.some(r => r.cells[j]?.querySelector('svg')));
  const oku = c => { if (c.matches('.k-m')) return metin(c); const i = c.querySelector('input'), s = i ? i.value.replace('.', ',') : metin(c), x = coz(s); return s === '–' ? '' : x && !i ? (x.v < 0 ? '-' : '') + x.metin : s.replace(/^−/, '-'); };
  const yz = B.map((_, j) => R.some(r => r.cells[j] && coz(metin(r.cells[j]))?.yuzde));
  return [B.map((c, j) => metin(c).replace(/ [↑↓]$/, '') + (yz[j] && !/%/.test(metin(c)) ? ' (%)' : '')).filter((_, j) => !at[j]), ...R.map(r => [...r.cells].filter((_, j) => !at[j]).map(oku))].map(l => l.map(alan).join(';')).join('\r\n');
};
/** Sitede dosya olarak iner; indirmenin kapalı olduğu yerde panoya kopyalanır. */
export async function csvVer(ad, ic, dug) {
  const eski = dug.textContent, bitti = s => { dug.textContent = s; setTimeout(() => { dug.textContent = eski; }, 1800); };
  if (self.claude) { try { await navigator.clipboard.writeText(ic); bitti('Kopyalandı'); } catch { bitti('Kopyalanamadı'); } return; }
  const TR = { ç: 'c', ğ: 'g', ı: 'i', ö: 'o', ş: 's', ü: 'u' }, a = document.createElement('a'), u = URL.createObjectURL(new Blob(['\ufeff' + ic], { type: 'text/csv;charset=utf-8' }));
  a.href = u; a.download = ad.toLocaleLowerCase('tr').replace(/[çğıöşü]/g, c => TR[c]).replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') + '-' + iso(BU) + '.csv'; a.click(); setTimeout(() => URL.revokeObjectURL(u), 5000); bitti('İndirildi');
}
function csvDugme(p) {
  const T = $$('table', p).filter(t => t.tHead); let d = $('.csv', p); if (!T.length) { d?.remove(); return; } if (d || $('#kl-kop', p)) return;
  const b = $('header,figcaption', p); if (!b) return; let e = $('.eylem', b); if (!e) { e = document.createElement('div'); e.className = 'eylem'; b.append(e); }
  d = document.createElement('button'); d.type = 'button'; d.className = 'csv'; d.textContent = 'CSV'; d.title = 'Tabloyu CSV olarak indir'; e.append(d);
  d.onclick = () => csvVer($('h3', b).textContent, $$('table', p).filter(t => t.tHead).map(csvYaz).join('\r\n\r\n'), d);
}

/* ---- izleme ---- */
const en = new WeakMap(), isle = t => {
  if (t.dataset.ham != null) return; // rapor tablosu kendi düzenini taşır
  if (!t.isConnected || !t.tHead || bas(t).length < 2) return; const tur = boya(t), k = t.parentElement; sigdir(t, tur);
  if (!en.has(k)) ro.observe(k); en.set(k, k.clientWidth);
};
const ro = new ResizeObserver(l => { for (const e of l) if (en.get(e.target) !== e.target.clientWidth) $$('table', e.target).forEach(isle); mo.takeRecords(); });
const mo = new MutationObserver(l => {
  const T = new Set(), P = new Set();
  for (const { target: x } of l) { const t = x.closest?.('table'); if (t) T.add(t); else x.querySelectorAll?.('table').forEach(y => T.add(y)); const p = x.closest?.('.pan'); if (p) P.add(p); else x.querySelectorAll?.('.pan').forEach(y => P.add(y)); }
  P.forEach(csvDugme); T.forEach(isle); mo.takeRecords();
});
export function tablolar(kok) { $$('.pan', kok).forEach(csvDugme); $$('table', kok).forEach(isle); mo.observe(kok, { childList: true, subtree: true }); document.fonts?.ready.then(() => { $$('table', kok).forEach(isle); mo.takeRecords(); }); }
