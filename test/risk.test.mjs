import test from 'node:test'; import assert from 'node:assert/strict'; import * as c from '../src/calc.js'; import * as rk from '../src/risk.js'; import * as p from '../src/portfoy.js'; import * as kr from '../src/karne.js'; import * as g from '../src/goreli.js'; import { bilancoCoz } from '../src/dosya.js';
const yakin = (a, b, e = 1e-9) => assert.ok(Math.abs(a - b) <= e, `beklenen ${b}, bulunan ${a}`), D = [.25, .5, 1, 2, 3, 5, 7, 8];
test('Vade vade DV01 toplamı tek sayılık DV01’e eşittir', () => {
  yakin(rk.pay(1.5, D).reduce((a, b) => a + b), 1); assert.deepEqual(rk.pay(20, D).at(-1), 1); yakin(rk.pay(1.25, D)[3], .25);
  const v = c.gun('2026-12-30'), k = { tur: 'sabit', kupon: 15, itfa: v + 364 * 4, kalan: 364 * 4, sik: 2, donem: 182, y: .4 }, w = rk.vadeDV01(k, v, D, 2.5); yakin(w.reduce((a, b) => a + b), 2.5); assert.ok(w[5] > w[2] && w[7] === 0);
});
test('Kayıp eşiği: 100 günde en kötü yüzde 5', () => { const L = Array.from({ length: 101 }, (_, i) => i - 50), k = rk.kayip(L, .95); yakin(k.var, 45); yakin(k.ortalama, 47.5); assert.equal(k.adet, 6); assert.equal(rk.kayip([1, 2, 3], .95).var, 0); });
test('Toplam getiri: kupon dahil, stopaj düşülür, kupon fonlama borcunu azaltır', () => {
  const E = t => Math.exp(.001 * t), r = p.toplamGetiri({ alis: 0, v: 100, fiyat: 100, deger: 98, kuponlar: [{ t: 50, tutar: 12 }], stopaj: .1, E });
  yakin(r.brut, 10); yakin(r.vergi, 1); yakin(r.net, 9); yakin(r.fon, 100 * (Math.exp(.1) - 1) - 12 * (Math.exp(.05) - 1)); yakin(r.kalan, r.net - r.fon);
  yakin(p.toplamGetiri({ alis: 0, v: 10, fiyat: 100, deger: 90, stopaj: .1 }).vergi, 0); assert.equal(p.toplamGetiri({ alis: 0, v: 10, fiyat: 100, deger: 90 }).yillik, null);
});
test('Sinyal karnesi: kapanan sapma artı, hiç kapanmayan sıfıra yakın çıkar', () => {
  const gunler = Array.from({ length: 80 }, (_, i) => 10000 + i * 2), K = Array.from({ length: 18 }, (_, i) => ({ isin: 'T' + i, tur: 'iskontolu', kupon: 0, itfa: 10000 + 500 + i * 90, ek: (i % 3 - 1) * .004 })), z = T => .33 + .01 * T;
  const kur = sonuk => kr.karne({ K, gunler, adim: 5, enAzGecmis: 99, kupon: () => 0, fiyat: (n, i) => { const k = K.find(x => x.isin === n), T = (k.itfa - gunler[i]) / c.YIL; return 100 * Math.exp(-T * (z(T) + k.ek * (sonuk ? Math.exp(-i / 15) : 1))); } }).sonuc[0];
  const a = kur(true), b = kur(false); assert.ok(a.R.length > 5 && a.net.ort > .002 && a.net.pay === 1); assert.ok(b.net.ort > 0 && b.net.ort < a.net.ort / 3);
});
test('Bilanço dosyasında itfa ve faiz yenileme ayrı sütunlardır', () => {
  const bas = ['Kalem', 'Yön', 'Tutar', 'Faiz yenileme (ay)', 'İtfa (ay)', 'Faiz %', 'Biçim', 'Para'], { S, H } = bilancoCoz([bas, ['Değişken tahvil', 'varlık', '100', '6', '60', '39', 'tek', 'EUR'], ['Mevduat', 'yükümlülük', '80', '3', '', '40', 'eşit', 'USD']]);
  assert.equal(H.length, 0); assert.deepEqual(S.map(x => [x[3], x[4], x[5], x[9], x[11]]), [[39, 6, 'tek', 'EUR', 60], [40, 3, 'esit', 'USD', null]]);
  const e = bilancoCoz([['Kalem', 'Yön', 'Tutar', 'Süre (ay)', 'İtfa biçimi'], ['Kredi', 'varlık', '10', '12', 'tek']]).S[0]; assert.deepEqual([e[4], e[5], e[11]], [12, 'tek', null]); // eski dosyalar
});
test('Döviz mevduatının vade dilimleri toplamı verir', async () => { const { readFileSync } = await import('node:fs'), s = JSON.parse(readFileSync(new URL('../data/beklenti.json', import.meta.url))).sektor, x = k => s[k].v.at(-1)[1]; yakin(['mevYPvadesiz', 'mevYP1', 'mevYP3', 'mevYP6', 'mevYP12'].reduce((t, k) => t + x(k), 0) / x('mevYP'), 1, .01); });
