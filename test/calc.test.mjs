import test from 'node:test'; import assert from 'node:assert/strict'; import fs from 'node:fs';
import * as c from '../src/calc.js';
const csv = f => { const [h, ...r] = fs.readFileSync(new URL('../data/' + f, import.meta.url), 'utf8').trim().split('\n').map(l => l.split(',')); return r.map(x => Object.fromEntries(h.map((k, i) => [k, x[i]]))); };
const oku = f => JSON.parse(fs.readFileSync(new URL('../data/' + f, import.meta.url)));
const tufe = oku('evds.json').seri.tufe.v.reduce((o, [t, v]) => ((o[t.slice(0, 4)] ??= []).push(v), o), {});
const yakin = (a, b, e, m) => assert.ok(Math.abs(a - b) <= e, `${m ?? ''} beklenen ${b}, bulunan ${a}`);
const T = (isin, code, rate) => c.tanimla({ isin, code, rate });

test('Hazine ihale sonuçları: bileşik faizden ortalama fiyat', () => {
  for (const [isin, code, kup, valor, y, fiyat] of [
    ['TRT081128T15', '61T2', 15.54, '2026-12-09', .4272, 92.219],
    ['TRT130928T38', '24T2', 18, '2026-10-07', .3987, 101.226],
    ['TRT160431T35', '61T2', 16.63, '2026-10-07', .3871, 110.261],
    ['TRB061027T19', '10B', 0, '2026-12-09', .4065, 75.421]])
    yakin(c.kirliFiyat(T(isin, code, kup), y, c.gun(valor)), fiyat, .02, isin);
});
test('İhale basit/bileşik dönüşümü', () => {
  yakin(c.basit(T('TRT081128T15', '61T2', 15.54), .4272, 0), .3894, 1e-4);
  yakin(c.basit(T('TRB061027T19', '10B', 0), .4065, c.gun('2026-12-09')), .3941, 1e-4);
});
test('TÜFE tahvili: 16.02.2026 ihalesi (%5,37 reel → 101,541)', () => {
  const k = T('TRT080131T12', '61T2D', 2.65), v = c.gun('2026-02-18');
  assert.equal(c.iso(c.ihracGunu(k)), '2026-01-14');
  yakin(c.kirliFiyat(k, .0537, v) * c.endeksOrani(tufe, k, v), 101.541, .03);
});
test('TCMB: her sabit kuponlu kıymet, kendi strip eğrisinin toplamına eşit (veri aktarım denetimi)', () => {
  for (const d of ['2026-12-28', '2026-12-24', '2026-12-07']) {
    const v = c.gun(d), e = c.egri(csv(`tcmb/${d}.strips.csv`).map(s => ({ t: c.gun(s.maturity), df: s.value / 100 })), v);
    let n = 0;
    for (const r of csv(`tcmb/${d}.csv`)) { const k = c.tanimla(r); if (k.tur !== 'sabit' && k.tur !== 'iskontolu') continue;
      const m = c.akimlar(k, v).reduce((s, f) => s + (f.kupon + f.ana) * e.df(f.t), 0); n++;
      yakin(m, +r.value, d === '2026-12-28' ? .1 : .6, d + ' ' + r.isin) /* eski tarihlerde strip noktaları seyrek */; }
    assert.ok(n > 40);
  }
});
test('Getiri ters fonksiyon, sayısal türevle uyumlu risk', () => {
  const k = T('TRT050935T13', '121T2', 15.03), v = c.gun('2026-12-28'), y = c.getiri(k, 95.5, v), r = c.risk(k, y, v);
  yakin(c.kirliFiyat(k, y, v), 95.5, 1e-8);
  yakin((c.kirliFiyat(k, y - 5e-5, v) - c.kirliFiyat(k, y + 5e-5, v)), r.dv01, 1e-6);
});
test('Vadeye kadar elde tut + aynı getiriden yeniden yatırım = getiri', () => {
  const k = T('TRT130928T38', '24T2', 18), v = c.gun('2026-12-28'), y = c.getiri(k, 107.392, v);
  yakin(c.eldeTut(k, 107.392, v, k.itfa - v, y, y).yillik, y, 1e-9);
  yakin(c.eldeTut(k, 107.392, v, 200, y, y).yillik, y, 1e-9);
});
test('Kredi: plan kapanır, vergisiz-masrafsız maliyet = bileşik faiz, taksitten faiz geri bulunur', () => {
  const s = c.kredi({ tutar: 1e5, vade: 24, faiz: .04 }); yakin(s.plan.at(-1).kalan, 0, 1e-6); yakin(s.yillik, 1.04 ** 12 - 1, 1e-9);
  const t = c.kredi({ tutar: 1e5, vade: 12, faiz: .05, kkdf: 1, bsmv: 1 }); yakin(t.aylik, .065, 1e-9); yakin(c.taksittenFaiz(1e5, 12, t.taksit, .3), .05, 1e-9);
  yakin(t.plan.reduce((a, p) => a + p.ana, 0), 1e5, 1e-6);
});

test('TCMB ihale arşivi: 2021 sonrası sabit kuponlu ihalelerde faizden ortalama fiyat', () => {
  const D = oku('ihale.json'), g = oku('gecmis.json'), A = Object.fromEntries(D.alan.map((a, i) => [a, i])); let say = 0;
  for (const r of D.satir) { const isin = r[A.isin], o = g.oran[isin]?.at(-1)?.[1]; if (!/T2$/.test(r[A.kod] || '') || !o || r[A.ihale] < '2021') continue;
    const k = T(isin, r[A.kod], o); yakin(c.kirliFiyat(k, r[A.bilesik] / 100, c.gun(r[A.valor])), r[A.fiyat], .06, `${r[A.ihale]} ${isin}`); say++; }
  assert.ok(say > 60, 'ihale sayısı ' + say);
});
test('EVDS günlük değerleri ile TCMB günlük dosyaları aynı', () => {
  const g = oku('gecmis.json'); let say = 0;
  for (const f of fs.readdirSync(new URL('../data/tcmb/', import.meta.url)).filter(f => /^[\d-]+\.csv$/.test(f))) { const i = g.gun.indexOf(f.slice(0, 10)); if (i < 0) continue;
    for (const r of csv('tcmb/' + f)) { const q = g.fiyat[r.isin]; if (!q || i < q[0]) continue; yakin(q[i - q[0] + 1], +r.value, .0011, f + r.isin); say++; } }
  assert.ok(say > 500);
});
