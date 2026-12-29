// Ziyaretçinin seçtiği dosyayı tarayıcıda okur: CSV, sekmeli metin ya da Excel (.xlsx). Hiçbir yere gönderilmez.
const metinOku = b => { const u = new TextDecoder('utf-8').decode(b); return u.includes('\uFFFD') ? new TextDecoder('windows-1254').decode(b) : u.replace(/^\uFEFF/, ''); };
export function csvCoz(s) {
  const ilk = s.split(/\r?\n/).find(x => x.trim()) ?? '', ay = ['\t', ';', ','].map(a => [a, ilk.split(a).length]).sort((a, b) => b[1] - a[1])[0][0], R = []; let r = [''], q = false;
  for (let i = 0; i < s.length; i++) { const c = s[i]; if (q) { if (c === '"') { if (s[i + 1] === '"') { r[r.length - 1] += '"'; i++; } else q = false; } else r[r.length - 1] += c; } else if (c === '"' && !r.at(-1)) q = true; else if (c === ay) r.push(''); else if (c === '\n') { R.push(r); r = ['']; } else if (c !== '\r') r[r.length - 1] += c; }
  R.push(r); return R.map(x => x.map(y => y.trim())).filter(x => x.some(Boolean));
}
const xml = s => s.replace(/&#x([0-9a-f]+);/gi, (_, h) => String.fromCodePoint(parseInt(h, 16))).replace(/&#(\d+);/g, (_, n) => String.fromCodePoint(+n)).replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&apos;/g, "'").replace(/&amp;/g, '&');
async function zip(b) { // merkezi dizinden dosya adları, istenince açılır
  const v = new DataView(b.buffer, b.byteOffset, b.byteLength), D = {}; let e = b.length - 22; while (e >= 0 && v.getUint32(e, true) !== 0x06054b50) e--; if (e < 0) throw new Error('Excel dosyası okunamadı');
  let p = v.getUint32(e + 16, true); for (let i = v.getUint16(e + 10, true); i > 0 && v.getUint32(p, true) === 0x02014b50; i--) { const n = v.getUint16(p + 28, true), ad = new TextDecoder().decode(b.subarray(p + 46, p + 46 + n)); D[ad] = { y: v.getUint16(p + 10, true), k: v.getUint32(p + 20, true), o: v.getUint32(p + 42, true) }; p += 46 + n + v.getUint16(p + 30, true) + v.getUint16(p + 32, true); }
  return async ad => { const d = D[ad]; if (!d) return null; const o = d.o + 30 + v.getUint16(d.o + 26, true) + v.getUint16(d.o + 28, true), h = b.subarray(o, o + d.k); if (!d.y) return new TextDecoder().decode(h);
    const ok = new Blob([h]).stream().pipeThrough(new DecompressionStream('deflate-raw')).getReader(), dec = new TextDecoder(); let s = '', say = 0; for (;;) { const { done, value } = await ok.read(); if (done) break; say += value.length; if (say > 2e7) { ok.cancel(); throw new Error('Dosya çok büyük'); } s += dec.decode(value, { stream: true }); } return s + dec.decode(); };
}
export async function xlsxCoz(b) {
  const al = await zip(b), kitap = await al('xl/workbook.xml'), bag = await al('xl/_rels/workbook.xml.rels'); let yol = 'xl/worksheets/sheet1.xml'; const id = kitap?.match(/<sheet\b[^>]*r:id="([^"]+)"/)?.[1], h = id && bag?.match(/<Relationship\b[^>]*>/g)?.find(x => x.includes(`Id="${id}"`))?.match(/Target="([^"]+)"/)?.[1]; if (h) yol = h[0] === '/' ? h.slice(1) : 'xl/' + h;
  const met = s => [...s.matchAll(/<t\b[^>]*>([\s\S]*?)<\/t>/g)].map(m => xml(m[1])).join(''), ort = [...((await al('xl/sharedStrings.xml')) ?? '').matchAll(/<si\b[^>]*>([\s\S]*?)<\/si>/g)].map(m => met(m[1])), s = await al(yol); if (!s) throw new Error('İlk sayfa bulunamadı');
  return [...s.matchAll(/<row\b[^>]*>([\s\S]*?)<\/row>/g)].slice(0, 2000).map(m => { const r = []; for (const c of m[1].matchAll(/<c\b([^>]*?)(?:\/>|>([\s\S]*?)<\/c>)/g)) { const a = c[1].match(/r="([A-Z]+)\d+"/)?.[1], j = a ? [...a].reduce((t, x) => t * 26 + x.charCodeAt(0) - 64, 0) - 1 : r.length, t = c[1].match(/\bt="(\w+)"/)?.[1], w = c[2]?.match(/<v>([\s\S]*?)<\/v>/)?.[1]; if (j < 60) r[j] = t === 's' ? ort[+w] ?? '' : t === 'inlineStr' ? met(c[2] ?? '') : w == null ? '' : t === 'str' ? xml(w) : isFinite(w) ? +w : w; } return Array.from(r, x => x ?? ''); }).filter(r => r.some(x => x !== ''));
}
export async function tabloOku(f) { if (f.size > 5e6) throw new Error('Dosya 5 MB’tan büyük'); const b = new Uint8Array(await f.arrayBuffer()); return b[0] === 0x50 && b[1] === 0x4b ? xlsxCoz(b) : csvCoz(metinOku(b)); }
/** "1.234,5", "1234.5", "%42" ya da sayı → sayı */
export const sayiCoz = x => { if (typeof x === 'number') return x; const t = String(x ?? '').replace(/[%\s₺]|TL/g, ''); if (!t) return null; const v = +(/,/.test(t) ? (/,\d{3}(\D|$)/.test(t) && /\./.test(t) && t.lastIndexOf('.') > t.lastIndexOf(',') ? t.replace(/,/g, '') : t.replace(/\./g, '').replace(',', '.')) : /^-?\d{1,3}(\.\d{3})+$/.test(t) ? t.replace(/\./g, '') : t); return isFinite(v) ? v : null; };
const sade = s => String(s ?? '').toLocaleLowerCase('tr').replace(/[^\p{L}]/gu, '');
/** Bilanço satırları: Kalem; Yön; Tutar; Faiz %; Süre (ay); Biçim; Geçişkenlik. İlk satır başlıksa sütunlar adından bulunur. */
export function bilancoCoz(R) {
  const B = R[0]?.map(sade) ?? [], ara = l => B.findIndex(x => l.some(a => x.startsWith(a))), bas = ara(['tutar', 'bakiye']) >= 0, J = bas ? [ara(['kalem', 'ad', 'açıklama', 'hesap']), ara(['yön', 'tür', 'aktif']), ara(['tutar', 'bakiye']), ara(['faiz', 'oran']), ara(['süre', 'vade']), ara(['biçim', 'itfa']), ara(['geçişken'])] : [0, 1, 2, 3, 4, 5, 6];
  const S = [], H = []; R.slice(bas ? 1 : 0).forEach((r, i) => { const g = j => (J[j] < 0 ? '' : r[J[j]] ?? ''), no = i + (bas ? 2 : 1), ad = String(g(0)).slice(0, 80), y = sade(g(1)), t = sayiCoz(g(2)), bi = sade(g(5)); if (!ad && t == null) return;
    const yon = /^(v|a)/.test(y) ? 1 : /^(y|p|k)/.test(y) ? -1 : 0; if (!yon) return H.push(`${no}. satır: yön “varlık” ya da “yükümlülük” olmalı`); if (t == null || t < 0) return H.push(`${no}. satır: tutar okunamadı`); if (!t) return;
    const ay = sayiCoz(g(4)), b = /^gece/.test(bi) ? 'gecelik' : /^vadesiz/.test(bi) ? 'vadesiz' : /^(tek|vade|bullet)/.test(bi) ? 'tek' : 'esit'; if (['esit', 'tek'].includes(b) && !(ay > 0)) return H.push(`${no}. satır: süre (ay) gerekli`); if (b === 'vadesiz' && yon > 0) return H.push(`${no}. satır: vadesiz biçimi yalnız yükümlülükte kullanılır`);
    let ge = sayiCoz(g(6)); if (ge == null) ge = b === 'vadesiz' ? .1 : 1; if (ge > 1.5) ge /= 100; S.push([ad || `Kalem ${no}`, yon, t, sayiCoz(g(3)) ?? 0, Math.min(600, Math.round(ay ?? 0)), b, Math.min(1.5, Math.max(0, ge)), 'kendi']); });
  return { S: S.slice(0, 200), H };
}
export const indir = (ad, s) => { const a = document.createElement('a'), u = URL.createObjectURL(new Blob(['\uFEFF' + s], { type: 'text/csv;charset=utf-8' })); a.href = u; a.download = ad; a.click(); setTimeout(() => URL.revokeObjectURL(u), 4000); };
