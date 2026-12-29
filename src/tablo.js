// Bütün tabloların ortak görünümü: eşit tuğla hücreler, sütun içi ısı rengi, ekrana sığdırma, CSV.
import { $, $$ } from './ui.js';
import { tarih, SON } from './veri.js';

const TARIH = /^\d{2}\.\d{2}\.\d{4}/, SAYI = /^([▲▼+−-]?)\s*([%$]?)\s*([+−-]?)\s*(\d[\d.]*(?:,\d+)?)\s*(bp|puan|%|kat|yıl|ay|gün|(?:mr|tr|mn)?\s*(?:TL|\$)?|R|×)?$/;
/** Türkçe biçimli hücreyi sayıya çevirir; sayı değilse null. */
export const coz = ham => {
  const s = ham.replace(/\s+/g, ' ').trim(); if (TARIH.test(s)) return null; const m = s.match(SAYI); if (!m) return null;
  const sayi = /^\d{1,3}(\.\d{3})+(,|$)/.test(m[4]) ? m[4].replace(/\./g, '') : m[4], v = parseFloat(sayi.replace(',', '.'));
  return { v: /[▼−-]/.test(m[1] + m[3]) ? -v : v, isaret: !!(m[1] || m[3]), yuzde: m[2] === '%' || m[5] === '%', metin: sayi };
};
const NOTR = /^(no|gün|yıl|yıl sonu|ay|taksit|dönem|sıra|gözlem|vade|süre|kalan yıl|isin)$/i;
const bas = t => [...(t.tHead?.rows[0]?.cells ?? [])], metin = c => c.textContent.replace(/\s+/g, ' ').trim();
const satirlar = t => [...t.tBodies].flatMap(b => [...b.rows]);

/** Sütunları sınıflar, hücreleri değerine göre boyar. */
function boya(t) {
  const B = bas(t), N = B.length, R = satirlar(t).filter(r => r.cells.length === N), veri = R.filter(r => !r.matches('.ara,.toplam')), tur = [];
  const elle = t.matches('.isi');
  for (let j = 0; j < N; j++) {
    const h = veri.map(r => r.cells[j]), dolu = h.filter(c => !/^[–-]?$/.test(metin(c))), cz = h.map(c => c.querySelector('input,svg,a') ? null : coz(metin(c))), say = cz.filter(Boolean).length;
    const giris = h.some(c => c.querySelector('input')), cizim = h.some(c => c.querySelector('svg')), sayisal = giris || cizim || (say && say >= dolu.length * .6) || dolu.length && dolu.every(c => /^[%\d−-][\d.,% ]*( [–-] [%\d−-][\d.,% ]*)?$/.test(metin(c)) && !TARIH.test(metin(c)));
    tur[j] = j === 0 || !sayisal ? 'm' : 's';
    for (const r of [t.tHead.rows[0], ...R, ...(t.tFoot ? [...t.tFoot.rows].filter(r => r.cells.length === N) : [])]) { const c = r.cells[j]; c.classList.toggle('k-m', tur[j] === 'm'); c.classList.toggle('k-s', tur[j] === 's'); if (r !== t.tHead.rows[0]) c.dataset.b = metin(B[j]).replace(/ [↑↓]$/, ''); }
    if (elle || h.some(c => c.matches('.hucre'))) continue;
    const V = cz.filter(Boolean).map(x => x.v), ic = j > 0 && !giris && !cizim && tur[j] === 's' && !NOTR.test(metin(B[j])) && new Set(V).size > 1 && V.length > 2;
    const cift = cz.some(x => x && (x.isaret || x.v < 0)) || h.some(c => c.querySelector('.arti,.eksi'));
    const mx = Math.max(...V.map(Math.abs)), mn = Math.min(...V), ar = Math.max(...V) - mn, sr = V.length > 20 && !cift ? [...V].sort((a, b) => a - b) : null;
    h.forEach((c, i) => {
      const x = cz[i]; c.classList.remove('isi-a', 'isi-e', 'isi-t'); c.style.removeProperty('--g'); if (!ic || !x || (cift && !x.v)) return;
      const g = cift ? .1 + .9 * Math.sqrt(Math.abs(x.v) / mx) : .06 + .94 * (sr ? sr.indexOf(x.v) / (sr.length - 1) : (x.v - mn) / ar); // uzun listede uç değer rengi ezmesin diye sıra kullanılır
      c.classList.add(cift ? (x.v > 0 ? 'isi-a' : 'isi-e') : 'isi-t'); c.style.setProperty('--g', g.toFixed(3));
    });
  }
  return tur;
}

/** Tabloyu kabına sığdırır: önce eşit sütun, sonra sık yazım, dar ekranda satır başına kart. */
function sigdir(t, tur) {
  const kap = t.parentElement, W = kap.clientWidth, N = tur.length, r0 = t.tHead.rows[0]; if (!W || !N) return;
  t.querySelector('colgroup')?.remove(); t.classList.remove('sik1', 'sik2', 'kart', 'sabit'); kap.classList.remove('kaydir');
  const olcu = w => { t.style.width = w; return [...r0.cells].map(c => c.getBoundingClientRect().width); }, bosluk = 3 * (N + 1), top = l => l.reduce((a, b) => a + b, 0), yer = W - bosluk;
  const kur = g => { const c = document.createElement('colgroup'); c.innerHTML = g.map(x => `<col style="width:${x.toFixed(1)}px">`).join(''); t.prepend(c); t.classList.add('sabit'); };
  for (const s of ['', 'sik1', 'sik2']) {
    t.classList.remove('sik1'); if (s === 'sik2' && W < 560 && tur.filter(x => x === 'm').length > 2) break; if (s) t.classList.add(s);
    const d = olcu('max-content'), esit = Math.max(...d); if (esit * N <= yer) { t.style.width = ''; return kur(d.map(() => yer / N)); }
    const m = olcu('min-content'); t.style.width = ''; if (top(m) > yer + 1) continue;
    const sy = Math.max(0, ...m.filter((_, i) => tur[i] === 's')), g = m.map((x, i) => (tur[i] === 's' ? sy : x)); if (top(g) > yer) return kur(m.map(x => x + (yer - top(m)) / N));
    let kalan = yer - top(g); const ist = g.map((x, i) => Math.max(0, d[i] - x)), ti = top(ist), pay = Math.min(1, ti ? kalan / ti : 0); g.forEach((x, i) => { g[i] += ist[i] * pay; }); kalan = yer - top(g);
    const sd = Math.max(0, ...g.filter((_, i) => tur[i] === 's')), eks = top(g.map((x, i) => (tur[i] === 's' ? sd - x : 0))); if (eks <= kalan) g.forEach((x, i) => { if (tur[i] === 's') g[i] = sd; });
    kalan = yer - top(g); return kur(g.map(x => x + kalan / N));
  }
  if (W < 760) { t.classList.remove('sik2'); t.classList.add('kart'); t.style.setProperty('--kol', (W > 560 ? [6, 5, 4] : [3, 4, 2]).sort((a, b) => (a - (N - 1) % a) % a - (b - (N - 1) % b) % b)[0]); } else kap.classList.add('kaydir');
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
  a.href = u; a.download = ad.toLocaleLowerCase('tr').replace(/[çğıöşü]/g, c => TR[c]).replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') + '-' + SON + '.csv'; a.click(); setTimeout(() => URL.revokeObjectURL(u), 5000); bitti('İndirildi');
}
function csvDugme(p) {
  const T = $$('table', p).filter(t => t.tHead); let d = $('.csv', p); if (!T.length) { d?.remove(); return; } if (d || $('#kl-kop', p)) return;
  const b = $('header,figcaption', p); if (!b) return; let e = $('.eylem', b); if (!e) { e = document.createElement('div'); e.className = 'eylem'; b.append(e); }
  d = document.createElement('button'); d.type = 'button'; d.className = 'csv'; d.textContent = 'CSV'; d.title = 'Tabloyu CSV olarak indir'; e.append(d);
  d.onclick = () => csvVer($('h3', b).textContent, $$('table', p).filter(t => t.tHead).map(csvYaz).join('\r\n\r\n'), d);
}

/* ---- izleme ---- */
const en = new WeakMap(), isle = t => {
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
