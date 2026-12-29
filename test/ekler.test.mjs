import test from 'node:test'; import assert from 'node:assert/strict'; import fs from 'node:fs';
import * as c from '../src/calc.js'; import * as tk from '../src/takvim.js'; import * as vg from '../src/vergi.js'; import * as eb from '../src/eurobond.js'; import * as g from '../src/goreli.js'; import * as p from '../src/portfoy.js';
const yakin = (a, b, e, m) => assert.ok(Math.abs(a - b) <= e, `${m ?? ''} beklenen ${b}, bulunan ${a}`);
const T = (isin, code, rate) => c.tanimla({ isin, code, rate });
test('Ödeme günü: hafta sonu, resmi ve dini tatil', () => {
  for (const [a, b] of [['2026-12-29', '2026-12-29'], ['2027-01-01', '2027-01-04'], ['2027-01-02', '2027-01-04'], ['2027-03-09', '2027-03-12'], ['2027-05-16', '2027-05-20'], ['2027-10-29', '2027-11-01']])
    assert.equal(tk.odemeGunu(c.gun(a)), c.gun(b), a);
});
test('Stopaj alış tarihine göre değişir', () => {
  assert.equal(vg.dibsStopaj(c.gun('2026-12-31')).oran, 0); assert.equal(vg.dibsStopaj(c.gun('2027-01-01')).oran, 10);
  assert.equal(vg.stopajOran('oto', c.gun('2026-12-31')), 0); assert.equal(vg.stopajOran('17.5', c.gun('2026-12-31')), 17.5);
});
test('Eurobond getirisi Hazine duyurularıyla tutar', () => {
  const S = JSON.parse(fs.readFileSync(new URL('../data/eurobond.json', import.meta.url))).satir; assert.ok(S.length > 25); let kotu = [];
  for (const [ih, para, , itfa, kupon, fiyat, y] of S) { const h = eb.getiri({ para, itfa: c.gun(itfa), kupon }, fiyat, c.gun(ih)) * 100; if (Math.abs(h - y) > .06) kotu.push([ih, itfa, y, h]); }
  assert.ok(kotu.length <= 2, JSON.stringify(kotu));
});
test('Oturtulan eğri düzgün bir eğriyi geri bulur, sapma sıfır çıkar', () => {
  const E0 = { z: t => .33 + .02 * Math.exp(-t / 1.2) }, akim = Array.from({ length: 12 }, (_, i) => [[.4 * (i + 1) / 2, 8], [.4 * (i + 1), 108]]);
  const f = g.enIyi(akim.map(a => ({ akim: a, P: a.reduce((s, [t, x]) => s + x * Math.exp(-t * E0.z(t)), 0) }))); assert.ok(f.hata < 3, f.hata);
  const k = T('TRT081128T15', '61T2', 15.54), v = c.gun('2026-12-09'); yakin(g.sapma(k, f.fiyat(g.akimYil(k, v)), v, f), 0, .01);
  const t = g.tasima(k, f.fiyat(g.akimYil(k, v)), v, f, 91, 39); yakin(t.faiz + t.kayma, t.toplam, 1e-12); yakin(t.net, t.toplam - t.fonlama, 1e-12);
});
test('Portföy DV01 tahvilin modifiye süresiyle tutar', () => {
  const k = T('TRT081128T15', '61T2', 15.54), v = c.gun('2026-12-09'), y = .4272, h = 1e-5, P = c.kirliFiyat(k, y, v), dv = (c.kirliFiyat(k, y - h, v) - c.kirliFiyat(k, y + h, v)) / (2 * h) / 1e4;
  yakin(p.dv01({ ...k, y, kirli: P, tur: 'sabit', r: { mac: 1.5 } }, v, () => 0), dv, 1e-4);
});
