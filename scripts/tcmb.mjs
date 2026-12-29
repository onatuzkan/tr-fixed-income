// TCMB'nin gösterge niteliğindeki DİBS ve kira sertifikası değerlerini indirir → data/tcmb/GÜN.csv + GÜN.strips.csv
// TCMB son günleri yedi dosyada dönüşümlü tutar; hepsi okunur, eksik günler böylece tamamlanır.
import fs from 'node:fs'; import path from 'node:path'; import { gun, iso, isinItfa } from '../src/calc.js';
const YUVA = { 2: '874a9538-b570-405d-9a73-2b0c0fd014b7', 1: '060e026b-d4e7-4987-8a20-e7e1bc6e4bbe', 3: '0280759e-5e73-4829-b270-2cc86e1bf4ed', 4: '0933e7c2-49b3-4e1e-8089-31f84b103567', 5: '026c083d-a387-4b41-b4e0-dc48223d9c29', 6: '50215595-21eb-4cbb-a51e-be8e7767045a', 7: 'a2b6913d-2351-4d98-8440-644dd67fc0e0' };
const SATIR = /^\s*(\d\d)\.(\d\d)\.(\d{4})\s+(\d+[TDB]\w*)\s+(TR[TBD]\d{6}[A-Z]\d{2})\s+(?:([\d.,]+)\s+)?([\d.,]+)\s*$/;

export function coz(metin) {
  const sat = [], say = x => Number(x.replace(/,/g, '')); let bas = null;
  for (const l of metin.split(/\r?\n/)) {
    const m = l.match(SATIR); if (!m) { if (!sat.length) { const t = l.match(/(\d\d)[./](\d\d)[./](20\d\d)/); if (t) bas ??= gun(`${t[3]}-${t[2]}-${t[1]}`); } continue; }
    sat.push({ itfa: gun(`${m[3]}-${m[2]}-${m[1]}`), code: m[4], isin: m[5], oran: m[6] ? say(m[6]) : null, value: say(m[7]) });
  }
  // İskontolu satırlarda ikinci sayı vadeye kalan gündür; dosyanın valörünü bundan doğrularız.
  const isk = sat.filter(s => /^\d+[TB]$/.test(s.code)), v = isk.length ? isk[0].itfa - isk[0].oran : bas;
  if (!v || isk.some(s => s.itfa - s.oran !== v)) throw new Error('Dosya tarihi doğrulanamadı');
  if (bas && bas !== v) throw new Error(`Başlık ${iso(bas)}, vade günleri ${iso(v)} diyor`);
  const ana = [], gor = new Set(), df = new Map();
  for (const s of sat) {
    if (!(s.value > 0)) continue;
    if (/^[TF]$/.test(s.isin[9])) {
      if (isinItfa(s.isin) !== s.itfa) throw new Error('ISIN ve itfa uyuşmuyor: ' + s.isin);
      const a = [s.isin.slice(0, 9), s.code, s.value].join(); if (gor.has(a)) continue; gor.add(a); // aynı kıymetin ikinci ISIN'i
      ana.push({ ...s, oran: isk.includes(s) ? 0 : /OZ/.test(s.code) && s.oran == null ? 0 : s.oran ?? 0 });
      if (isk.includes(s)) df.set(s.itfa, { v: s.value, p: 100 });
    } else if (/^\d+[TD]2[AK]/.test(s.code)) { // sabit getirilinin parçaları
      const A = s.isin[9] === 'A', p = A ? 100 : s.oran; if (!p || (df.get(s.itfa)?.p ?? 0) >= p) continue;
      df.set(s.itfa, { v: A ? s.value : s.value / s.oran * 100, p });
    }
  }
  if (ana.length < 80 || df.size < 15) throw new Error(`Beklenenden az satır: ${ana.length} kıymet, ${df.size} strip`);
  return { gun: iso(v), kiymet: 'isin,code,rate,value\n' + ana.map(s => [s.isin, s.code, s.oran, s.value].join()).join('\n') + '\n',
    strip: 'maturity,value\n' + [...df].filter(([t]) => t > v).sort((a, b) => a[0] - b[0]).map(([t, x]) => `${iso(t)},${+x.v.toFixed(3)}`).join('\n') + '\n' };
}
if (import.meta.filename === process.argv[1]) {
  const kls = path.resolve(import.meta.dirname, '../data/tcmb'); let ok = 0;
  for (const [n, id] of Object.entries(YUVA)) try {
    const r = await fetch(`https://www.tcmb.gov.tr/wps/wcm/connect/${id}/dibs${n}.txt?MOD=AJPERES`, { signal: AbortSignal.timeout(40000) });
    if (!r.ok) throw new Error('HTTP ' + r.status);
    const s = coz(new TextDecoder('windows-1254').decode(await r.arrayBuffer()));
    if ([0, 6].includes(new Date(s.gun).getUTCDay())) { ok++; continue; } // hafta sonu dosyası son iş gününün tekrarıdır
    fs.writeFileSync(`${kls}/${s.gun}.csv`, s.kiymet); fs.writeFileSync(`${kls}/${s.gun}.strips.csv`, s.strip); ok++; console.log(`dibs${n}: ${s.gun}`);
  } catch (e) { console.error(`dibs${n}: ${e.message}${e.cause ? ' (' + (e.cause.code || e.cause.message) + ')' : ''}`); }
  const df = path.resolve(kls, '../durum.json'), du = fs.existsSync(df) ? JSON.parse(fs.readFileSync(df)) : {}, bg = new Date().toISOString().slice(0, 10); // site eski veriyi bununla bildirir
  du.tcmb = { deneme: bg, basari: ok ? bg : du.tcmb?.basari ?? null }; fs.writeFileSync(df, JSON.stringify(du, null, 1) + '\n');
  if (!ok) { console.error('Hiçbir dosya alınamadı, veri değişmedi.'); process.exit(1); }
}
