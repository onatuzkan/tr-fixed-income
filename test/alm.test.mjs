import test from 'node:test'; import assert from 'node:assert/strict'; import * as m from '../src/model.js'; import { bilancoCoz } from '../src/dosya.js'; import { tekle } from '../scripts/gecmis.mjs';
const top = a => a.reduce((s, x) => s + x[1], 0), yakin = (a, b, e = 1e-6) => assert.ok(Math.abs(a - b) <= e, `beklenen ${b}, bulunan ${a}`), spot = () => .4;
test('Erken ödeme anaparayı korur, ömrü kısaltır; hız sıfırsa akış değişmez', () => {
  const a = m.anaparaAkisi({ tutar: 1200, ay: 60, bicim: 'esit' }), b = m.erkenOdeme(a, .1); yakin(top(b), 1200); assert.ok(m.omur(b) < m.omur(a)); assert.equal(m.erkenOdeme(a, 0), a);
  const t = m.erkenOdeme(m.anaparaAkisi({ tutar: 100, ay: 24, bicim: 'tek' }), .1); yakin(t.filter(x => x[0] <= 12).reduce((s, x) => s + x[1], 0), 10); // vade sonunda ödenen kredide ilk yıl tam yüzde 10
});
test('Senaryo akışı değişmediyse değer aynıdır; faiz düşerken erken ödeme kazancı azaltır', () => {
  const a = m.erkenOdeme(m.anaparaAkisi({ tutar: 100, ay: 60, bicim: 'esit' }), .1), s = () => -400, h = m.erkenOdeme(m.anaparaAkisi({ tutar: 100, ay: 60, bicim: 'esit' }), .2);
  yakin(m.akisDegeri(a, spot, s, a).deger, m.akisDegeri(a, spot, s).deger, 1e-9); yakin(m.akisDegeri(a, spot).deger, 100, 1e-9); assert.ok(m.akisDegeri(a, spot, s, h).deger < m.akisDegeri(a, spot, s).deger);
});
test('Mevduat yenileme tutarı korur; sıfır yenileme sözleşme akışıdır', () => {
  const a = m.anaparaAkisi({ tutar: 90, ay: 3, bicim: 'esit' }); yakin(top(m.yenile(a, .85)), 90); assert.deepEqual(m.yenile(a, 0).filter(x => x[1] > 1e-9), a); yakin(m.yenile(a, .85)[0][1], 4.5);
});
test('Likidite karşılama oranı: giriş, çıkışın yüzde 75’iyle sınırlı', () => { yakin(m.lko(100, 100, 40).oran, 100 / 60); yakin(m.lko(100, 100, 400).oran, 4); assert.equal(m.lko(1, 0, 0).oran, null); });
test('Kur şoku: pozisyon sıfırken de döviz kredisi oranı düşürür', () => { const x = { sermaye: 16, rav: 100, net: 0, krediYP: 50 }; yakin(m.kurSoku(x, 0).syr, .16); yakin(m.kurSoku(x, .2).syr, 16 / 110); yakin(m.kurSoku({ ...x, net: 5 }, .2).sermaye, 17); });
test('Bilanço dosyasında erken ödeme ve para sütunu', () => {
  const { S, H } = bilancoCoz([['Kalem', 'Yön', 'Tutar', 'Faiz %', 'Süre (ay)', 'Biçim', 'Geçişkenlik', 'Erken ödeme %', 'Para'], ['Konut', 'varlık', '100', '33', '84', 'eşit', '1', '12', 'TL'], ['USD kredi', 'varlık', '50', '9', '24', 'eşit', '1', '', 'USD'], ['Mevduat', 'yükümlülük', '120', '40', '1', 'eşit', '1', '5', '']]);
  assert.equal(H.length, 0); assert.deepEqual(S.map(x => [x[8], x[9]]), [[12, 'TL'], [0, 'USD'], [0, 'TL']]);
  assert.equal(bilancoCoz([['Kredi', 'varlık', '10', '40', '12', 'eşit', '1']]).S[0][9], 'TL');
});
test('Aynı gün açıklanan ikinci valör atılır, seriler hizalı kalır', () => {
  // 31.12.2026 valörü 30.12'de; 04.01.2027 valörü 31.12'de açıklanır. Araya konan 01.01.2027 (tatil) valörü de 31.12'ye denk gelir.
  const G = { gun: ['2026-12-31', '2027-01-01', '2027-01-04'], fiyat: { A: [0, 1, 2, 3], B: [1, 5, 6] }, strip: { C: [2, 9] } }, tc = { '2027-01-01': [], '2027-01-04': [] }, st = { ...tc }; tekle(G, tc, st);
  assert.deepEqual(G, { gun: ['2026-12-31', '2027-01-01'], fiyat: { A: [0, 1, 2], B: [1, 5] }, strip: {} }); assert.deepEqual(Object.keys(tc), ['2027-01-01']);
});
