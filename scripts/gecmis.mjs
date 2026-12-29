import { oncekiIsGunu } from '../src/takvim.js'; import { gun } from '../src/calc.js';
/** EVDS geçmişi günlük dosyanın gerisinde kaldıysa eksik günleri günlük dosyadan ekler; yoksa "günlük değişim" bir gün geriden hesaplanır.
 *  Aynı vadede birden çok strip olabildiği için strip'te günlük dosyanın kendi değişimi geçmişin son değerine uygulanır. */
export function tamamla(G, tcmb, strip) {
  G.ek = []; let once = G.gun.at(-1);
  for (const g of Object.keys(tcmb).sort()) {
    if (g <= G.gun.at(-1) || !tcmb[once]) continue; const n = G.gun.push(g) - 1, deg = l => new Map(l.map(r => [r.isin ?? r.maturity, +r.value])), F = deg(tcmb[g]), S = deg(strip[g]), E = deg(strip[once]);
    const ekle = (o, k, v) => { const s = o[k]; while (s.length < n - s[0] + 1) s.push(null); s.push(v ?? null); };
    for (const k in G.fiyat) ekle(G.fiyat, k, F.get(k)); for (const [k, v] of F) G.fiyat[k] ??= [n, v];
    for (const k in G.strip) { const a = G.strip[k], s = a[n - 1 - a[0] + 1]; ekle(G.strip, k, s != null && k > g && S.has(k) && E.has(k) ? +(s * S.get(k) / E.get(k)).toFixed(6) : null); }
    G.ek.push(g); once = g;
  }
  return G;
}
/** TCMB değeri açıklandığı günün değil, sonraki günün valörünü taşır. Tatil yüzünden aynı gün açıklanan ikinci valör yalnız faiz işlemiş kopyadır; atılır. */
export function tekle(G, tcmb, strip) {
  const olus = new Set(), at = new Set(); G.gun.forEach((t, i) => { const p = oncekiIsGunu(gun(t)); if (olus.has(p)) at.add(i); else olus.add(p); });
  if (at.size) { const yeni = []; let j = 0; G.gun.forEach((_, i) => { yeni[i] = at.has(i) ? -1 : j++; }); for (const o of [G.fiyat, G.strip]) for (const k in o) { const [b, ...v] = o[k], s = v.map((x, q) => [yeni[b + q], x]).filter(x => x[0] >= 0); if (s.length) o[k] = [s[0][0], ...s.map(x => x[1])]; else delete o[k]; } G.gun = G.gun.filter((_, i) => !at.has(i)); }
  const gor = new Set(); for (const t of Object.keys(tcmb).sort()) { const p = oncekiIsGunu(gun(t)); if (gor.has(p)) { delete tcmb[t]; delete strip[t]; } gor.add(p); }
}
