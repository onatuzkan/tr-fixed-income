import test from 'node:test'; import assert from 'node:assert/strict'; import fs from 'node:fs'; import { coz } from '../scripts/tcmb.mjs';
// Örnek satır düzeni TCMB dosyasından; gövde, depodaki 28.12.2026 verisinden aynı düzende yeniden kurulur.
const oku = f => fs.readFileSync(new URL('../data/tcmb/' + f, import.meta.url), 'utf8').trim().split('\n').slice(1).map(l => l.split(','));
const tr = s => s.split('-').reverse().join('.');
test('TCMB dosya çözücü', () => {
  const K = oku('2026-12-28.csv'), S = oku('2026-12-28.strips.csv'), sat = [];
  for (const [i, c, r, v] of K) { const d = `20${i.slice(7, 9)}-${i.slice(5, 7)}-${i.slice(3, 5)}`, g = (Date.parse(d) - Date.parse('2026-12-28')) / 864e5, isk = /^\d+[TB]$/.test(c), b = Number(v).toLocaleString('en-US', { minimumFractionDigits: 3, maximumFractionDigits: 6 });
    sat.push(`${tr(d)} ${c.padEnd(15)} ${i} ${isk ? g : Number(r).toFixed(2)} ${b}`); if (!isk) sat.push(`${tr(d)} ${c.padEnd(15)} ${i.slice(0, 10)}99 ${Number(r).toFixed(2)} ${b}`); }
  for (const [d, v] of S) sat.push(`${tr(d)} 121T2A${d.slice(8)} TRT${d.slice(8)}${d.slice(5, 7)}${d.slice(2, 4)}A10 10.00 ${v}`);
  const o = coz('TÜRKİYE CUMHURİYET MERKEZ BANKASI  28.12.2026\r\n\r\n' + sat.join('\r\n'));
  assert.equal(o.gun, '2026-12-28'); assert.equal(o.kiymet.trim().split('\n').length - 1, K.length); assert.equal(o.strip.trim().split('\n').length - 1, S.length);
  assert.throws(() => coz('28.12.2026\nbozuk'));
});
