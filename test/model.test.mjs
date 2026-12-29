import test from 'node:test'; import assert from 'node:assert/strict';
import * as m from '../src/model.js'; import * as c from '../src/calc.js';
const yakin = (a, b, e, s = '') => assert.ok(Math.abs(a - b) <= e, `${s} beklenen ${b}, bulunan ${a}`), sbt = r => () => r;
test('Politika yolu: karar günü basamağı ve doğrusal ara değer', () => {
  const f = m.politikaYolu(36, [{ t: 10, p: 35, adim: true }, { t: 30, p: 33 }]); assert.deepEqual([f(9), f(10), f(20), f(30), f(99)], [36, 35, 34, 33, 33]);
});
test('Gecelik ve bileşik dönüşüm birbirinin tersi; haftalık %36 basit → %43,0 civarı bileşik', () => { yakin(m.gecelik((1 + 36 / 36500) ** 364 - 1), 36, 1e-9); yakin(m.bilesikYap(36, 7), .4307, .001); });
test('Eğri modeli: h=0 bugünkü eğriyi verir; faiz yolu sabit ve prim sıfırsa ileride de değişmez', () => {
  const C = m.birikim(() => 36, () => 0, 4000), spot = T => .4 - T / 1e5, e = m.egriModeli(spot, C); for (const T of [91, 728, 2912]) { yakin(e.yeni(0, T), spot(T), 1e-12); yakin(e.yeni(364, T), spot(T), 1e-12); }
  const D = m.birikim(g => (g < 364 ? 36 : 26), () => 0, 4000), q = m.egriModeli(spot, D); assert.ok(q.yeni(364, 364) < spot(364) - .08); yakin(q.yeni(0, 364, 100), spot(364) + .01, 1e-12);
});
test('z farkı fiyatı geri verir', () => { const a = [[182, 18], [364, 118]], z = m.zFark(a, sbt(.4), 97); yakin(m.egriFiyat(a, sbt(.4), z), 97, 1e-8); });
test('Enflasyon doldurma hedef yıllık oranı tutturur', () => {
  const g = Array.from({ length: 13 }, (_, i) => 100 * 1.02 ** i), a = m.aylikDoldur(g, [1, 3], [[13, 24], [25, 18]]), p = m.tufePatika(g, a); assert.equal(p.length, 25); yakin(p[12].yillik, 24, 1e-9); yakin(p[24].yillik, 18, 1e-9); yakin(p[0].yillik, (1.02 ** 11 * 1.01 - 1) * 100, 1e-9);
});
test('Öz değerler: iz korunur, A·v = λ·v', () => {
  const A = [[4, 1, .5], [1, 3, .2], [.5, .2, 2]], o = m.ozdeger(A); yakin(o.reduce((s, x) => s + x.d, 0), 9, 1e-9); for (const { d, v } of o) A.forEach((r, i) => yakin(r.reduce((s, x, j) => s + x * v[j], 0), d * v[i], 1e-9)); const L = m.cholesky(A); A.forEach((r, i) => r.forEach((x, j) => yakin(L[i].reduce((s, y, k) => s + y * L[j][k], 0), x, 1e-9)));
});
test('Basel senaryoları TL için: standarttaki 3,5 yıl örneği (skaler 0,417)', () => {
  const s = { par: 100, kisa: 100, uzun: 100 }; yakin(m.SENARYO.dik[1](s)(3.5), -.65 * 100 * .417 + .9 * 100 * (1 - .417), .05); yakin(m.SENARYO.yatay[1](s)(3.5), .8 * 100 * .417 - .6 * 100 * (1 - .417), .05);
});
test('ALM: şoksuz değer anaparaya eşit, tek ödemeli kalemde şok kapalı formülle aynı', () => {
  const k = { tutar: 100, ay: 24, bicim: 'esit' }, a = m.anaparaAkisi(k); yakin(m.akisDegeri(a, sbt(.4)).deger, 100, 1e-9); assert.ok(m.akisDegeri(a, sbt(.4), () => 400).deger < 100); yakin(a.reduce((s, x) => s + x[1], 0), 100, 1e-9);
  yakin(m.akisDegeri([[0, 50]], sbt(.4), () => 400).deger, 50, 1e-12); yakin(m.nfgEtkisi([[0, 1200]], 1, () => 100), 12, 1e-9); yakin(m.nfgEtkisi([[6, 1200]], .5, () => 100), 3, 1e-9);
  const v = m.vadesizAkisi(100, .7, 4.5); yakin(v.reduce((s, x) => s + x[1], 0), 100, 1e-9); yakin(v.slice(1).reduce((s, [t, x]) => s + t * x, 0) / 70 / 12, 4.5, .05);
});
test('Yön olasılıkları bire toplanır', () => { const o = m.yonOlasilik(5, 5); yakin(o.beklenen + o.diger, 1, 1e-12); });
