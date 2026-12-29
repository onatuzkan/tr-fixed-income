import test from 'node:test'; import assert from 'node:assert/strict'; import fs from 'node:fs';
import { tamamla } from '../scripts/gecmis.mjs'; import { csvCoz, sayiCoz, bilancoCoz } from '../src/dosya.js'; import * as m from '../src/model.js'; import { isGunu } from '../src/takvim.js'; import * as c from '../src/calc.js';
const oku = f => JSON.parse(fs.readFileSync(new URL('../data/' + f, import.meta.url)));
test('Sayı biçimleri okunur', () => { for (const [a, b] of [['1.234,5', 1234.5], ['1,234.5', 1234.5], ['1234.5', 1234.5], ['1.234.567', 1234567], ['%42,5', 42.5], ['12.000 TL', 12000], ['−', null], ['', null], [7, 7]]) assert.equal(sayiCoz(a), b, String(a)); });
test('Bilanço CSV satırları kaleme dönüşür, hatalı satır adıyla bildirilir', () => {
  const { S, H } = bilancoCoz(csvCoz('Kalem;Yön;Tutar;Faiz %;Süre (ay);Biçim;Geçişkenlik\r\n"Kredi; ticari";Varlık;1.000,5;45;24;eşit;1\r\nMevduat;Yükümlülük;800;42;1;tek;90\r\nVadesiz;Pasif;100;;;vadesiz;\r\nBozuk;?;5;1;1;tek;1'));
  assert.deepEqual(S[0].slice(0, 7), ['Kredi; ticari', 1, 1000.5, 45, 24, 'esit', 1]); assert.equal(S[1][6], .9); assert.equal(S[2][1], -1); assert.equal(S[2][6], .1); assert.equal(S.length, 3); assert.match(H[0], /^5\. satır/);
});
test('Sütun sırası başlıktan bulunur', () => { const { S } = bilancoCoz(csvCoz('Tutar,Vade (ay),Aktif/Pasif,Hesap adı,Faiz\n100,12,Aktif,Kredi,40')); assert.deepEqual(S[0].slice(0, 5), ['Kredi', 1, 100, 40, 12]); });
test('Sabit tahvil satıp değişkene geçmek faiz artışında kaybı azaltır', () => { const sp = () => .38, s = () => 400, f = a => m.akisDegeri(a, sp, s).deger; assert.ok(f([[60, 1]]) < f([[6, 1]])); assert.ok(Math.abs(m.akisDegeri([[60, 1]], sp).deger - 1) < 1e-9); });
test('TLREF endeksi günlük orandan yeniden kurulur', () => {
  const E = oku('evds.json').seri, al = k => new Map(E[k].v.map(p => [c.gun(p[0]), p[1]])), r = al('tlref'), x = [...al('tlrefEndeks')]; let n = 0, iyi = 0;
  for (let i = 1; i < x.length - 1; i++) { const o = r.get(x[i][0]), g = x[i + 1][0] - x[i][0]; if (!o || g > 11) continue; n++; if (Math.abs((x[i][1] / x[i - 1][1] - 1) * 36500 / g - o) < .02) iyi++; } assert.ok(n > 500 && iyi / n > .95, `${iyi}/${n}`);
});
test('Duyuru, olay ve takvim kayıtları okunur durumda', () => { const h = oku('haber.json'), p = oku('politika.json'), d = oku('dis.json'); for (const x of [...h.akis, ...d.akis]) { assert.match(x[0], /^\d{4}-\d\d-\d\d$/); assert.match(x[3], /^https:\/\//); } assert.ok(p.olay.length > 5); assert.ok(isGunu(c.gun('2027-01-04'))); });
test('EVDS bir gün geride kalınca geçmiş, günlük dosyayla tamamlanır', () => {
  const r = (k, l) => l.map(([a, v]) => ({ [k]: a, value: String(v) })), G = tamamla({ gun: ['2026-12-28', '2026-12-29'], fiyat: { A: [0, 99, 100], B: [1, 50] }, strip: { '2027-12-28': [0, .7, .701] } }, { '2026-12-29': r('isin', [['A', 100]]), '2026-12-30': r('isin', [['A', 101], ['C', 7]]) }, { '2026-12-29': r('maturity', [['2027-12-28', 70]]), '2026-12-30': r('maturity', [['2027-12-28', 70.07]]) });
  assert.deepEqual(G.gun.at(-1), '2026-12-30'); assert.deepEqual(G.fiyat, { A: [0, 99, 100, 101], B: [1, 50, null], C: [2, 7] }); assert.ok(Math.abs(G.strip['2027-12-28'][3] - .701701) < 1e-9);
  assert.equal(tamamla(G, {}, {}).gun.length, 3);
});
