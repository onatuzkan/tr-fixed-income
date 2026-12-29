// data/ + src/ → dist/index.html (tek dosya, sunucu gerektirmez)
import fs from 'node:fs'; import path from 'node:path'; import { build } from 'esbuild'; import { tamamla, tekle } from './gecmis.mjs';
const kok = path.resolve(import.meta.dirname, '..'), oku = f => fs.readFileSync(path.join(kok, f), 'utf8'), json = f => JSON.parse(oku(f));
const csv = f => { const [h, ...r] = oku(f).trim().split('\n').map(l => l.split(',')); return r.map(x => Object.fromEntries(h.map((k, i) => [k, x[i]]))); };
const gunler = fs.readdirSync(path.join(kok, 'data/tcmb')).filter(f => /^\d{4}-\d\d-\d\d\.csv$/.test(f)).map(f => f.slice(0, 10)).sort();
const VERI = { tcmb: {}, strip: {}, ihale: json('data/ihale.json'), hazine: json('data/hazine.json'), politika: json('data/politika.json'), spk: json('data/spk.json'), gecmis: json('data/gecmis.json'), beklenti: json('data/beklenti.json'), haber: json('data/haber.json'), dis: json('data/dis.json'), eurobond: json('data/eurobond.json'), durum: json('data/durum.json') };
for (const g of gunler.slice(-6)) { VERI.tcmb[g] = csv(`data/tcmb/${g}.csv`); VERI.strip[g] = csv(`data/tcmb/${g}.strips.csv`); }
tamamla(VERI.gecmis, VERI.tcmb, VERI.strip); tekle(VERI.gecmis, VERI.tcmb, VERI.strip);
// EVDS serileri: aynı sıklıktaki seriler ortak tarih listesini paylaşır, böylece dosya küçülür
const e = json('data/evds.json'), S = Object.entries(e.seri), tip = v => (v[0][0].length === 7 ? 'ay' : v.length > 600 ? 'gun' : 'hafta');
VERI.evds = { cekim: e.cekim, gun: {}, seri: {} };
for (const t of ['gun', 'hafta', 'ay']) VERI.evds.gun[t] = [...new Set(S.filter(([, s]) => s.v.length && tip(s.v) === t).flatMap(([, s]) => s.v.map(p => p[0])))].sort();
for (const [ad, s] of S) { if (!s.v.length) continue; const t = tip(s.v), m = new Map(s.v), g = VERI.evds.gun[t], i = g.indexOf(s.v[0][0]); VERI.evds.seri[ad] = [s.kod, t, i, g.slice(i).map(x => { const v = m.get(x); return v == null ? null : Math.abs(v) >= 1e5 ? Math.round(v) : v; })]; }
const js = await build({ entryPoints: [path.join(kok, 'src/app.js')], bundle: true, write: false, format: 'iife', charset: 'utf8', target: 'es2022', minify: true });
const font = a => fs.readFileSync(path.join(kok, `node_modules/@fontsource-variable/archivo/files/archivo-${a}-wdth-normal.woff2`)).toString('base64');
const yuz = (a, r) => `@font-face{font-family:Archivo;font-weight:100 900;font-stretch:62% 125%;font-display:swap;src:url(data:font/woff2;base64,${font(a)}) format("woff2");unicode-range:${r}}`;
const stil = oku('src/style.css') + '\n' + yuz('latin', 'U+0000-00FF,U+0131,U+0152-0153,U+02BB-02BC,U+02C6,U+02DA,U+02DC,U+2000-206F,U+20AC,U+2122,U+2191,U+2193,U+2212,U+2215') + yuz('latin-ext', 'U+0100-0130,U+0132-0151,U+0154-02BA,U+20A0-20AB,U+20AD-20C0');
const guvenli = s => s.replace(/<\/script/gi, '<\\/script');
const html = oku('src/index.html').replace('/*STIL*/', () => stil).replace('/*VERI*/', () => 'window.VERI=' + JSON.stringify(VERI).replace(/</g, '\\u003c')).replace('/*KOD*/', () => guvenli(js.outputFiles[0].text));
fs.mkdirSync(path.join(kok, 'dist'), { recursive: true }); fs.writeFileSync(path.join(kok, 'dist/index.html'), html);
console.log(`dist/index.html ${(html.length / 1024).toFixed(0)} KB, son valör ${gunler.at(-1)}`);
