// Küçük SVG grafik kütüphanesi: çizgi/nokta (chart) ve yığılmış sütun (bars). Her grafiğin tablo görünümü vardır.
export const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
export const n = (x, d = 2) => x == null || !isFinite(x) ? '–' : x.toLocaleString('tr-TR', { minimumFractionDigits: d, maximumFractionDigits: d, signDisplay: 'negative' }).replace('-', '−');
const yon = f => v => String(f(v)).replace(/^([%$])−/, '−$1');
export const yz = (x, d = 2) => x == null || !isFinite(x) ? '–' : (x < 0 ? '−' : '') + '%' + n(Math.abs(x) * 100, d);

const ipucu = Object.assign(document.createElement('div'), { className: 'ipucu', hidden: true });
document.body.append(ipucu);
const goster = (e, h) => {
  ipucu.innerHTML = h; ipucu.hidden = false;
  const w = ipucu.offsetWidth, b = ipucu.offsetHeight;
  ipucu.style.left = Math.max(8, Math.min(innerWidth - w - 8, e.clientX + (e.clientX + w + 28 > innerWidth ? -w - 14 : 14))) + 'px';
  ipucu.style.top = Math.max(8, Math.min(innerHeight - b - 8, e.clientY - b - 12)) + 'px';
};
const gizle = () => { ipucu.hidden = true; };
addEventListener('scroll', gizle, true);

export function adimlar(a, b, k = 5) {
  const h = (b - a) / k || 1, u = 10 ** Math.floor(Math.log10(h)), s = [1, 2, 2.5, 5, 10].map(x => x * u).find(x => x >= h), r = [];
  for (let v = Math.ceil(a / s - 1e-9) * s; v <= b + s * 1e-6; v += s) r.push(+v.toFixed(10)); return r;
}
const kayit = new WeakMap();
const ro = new ResizeObserver(l => { for (const e of l) { const k = kayit.get(e.target); if (k && k.w !== e.target.clientWidth) k.ciz(); } });

function kur(el, o, ciz, tablo) {
  const kutu = el.closest('figure'), dug = kutu?.querySelector('.tabloya');
  let k = kayit.get(el);
  if (!k) { k = { tablo: false }; kayit.set(el, k); ro.observe(el);
    if (dug) dug.onclick = () => { k.tablo = !k.tablo; dug.setAttribute('aria-pressed', k.tablo); dug.textContent = k.tablo ? 'Grafik' : 'Tablo'; k.ciz(); }; }
  k.ciz = () => { k.w = el.clientWidth; if (!k.w) return; k.tablo ? el.innerHTML = `<div class="scroll kisa">${tablo()}</div>` : ciz(k.w); };
  const L = kutu?.querySelector('.lejant');
  if (L) L.innerHTML = (o.series || o.stacks).filter(s => s.ad && !s.gizli).length > 1 ? (o.series || o.stacks).filter(s => s.ad && !s.gizli).map(s => `<span><i class="${s.tip === 'nokta' ? 'dot' : o.stacks ? 'kare' : 'cizgi'}${s.kesik ? ' kesik' : ''}" style="--c:var(--s${s.renk})"></i>${esc(s.ad)}</span>`).join('') : '';
  k.ciz();
}

/** series:[{ad,renk,d:[[x,y,etiket?]],tip:'cizgi'|'nokta',kesik,alan}], ref:[{y|x,ad}], isaret:[{x,y,ad}], sec:(nokta)=>{} */
export function chart(el, o) {
  const fx0 = o.fx || (v => n(v, 0)), fy = yon(o.fy || (v => n(v))), H = o.h || 280;
  const S = o.series.filter(s => s.d.length), xs = S.flatMap(s => s.d.map(p => p[0])), ys = S.flatMap(s => s.d.map(p => p[1])).concat((o.bant || []).flatMap(b => b.d.flatMap(p => [p[1], p[2]])), (o.ref || []).filter(r => r.y != null).map(r => r.y));
  let x0 = o.x0 ?? Math.min(...xs), x1 = o.x1 ?? Math.max(...xs), y0 = o.y0 ?? Math.min(...ys), y1 = o.y1 ?? Math.max(...ys);
  if (x0 === x1) { x0 -= 1; x1 += 1; } const pay = (y1 - y0 || 1) * .08; if (o.y0 == null) y0 -= pay; if (o.y1 == null) y1 += pay;
  const ciz = W => {
    const yt = adimlar(y0, y1, H > 220 ? 5 : 4), sol = Math.max(...yt.map(v => fy(v).length)) * 6.8 + 12, sag = o.uc && W > 420 ? 64 : 16, ust = 16, alt = o.xad ? 42 : 26;
    const X = v => sol + (v - x0) / (x1 - x0) * (W - sol - sag), Y = v => ust + (y1 - v) / (y1 - y0) * (H - ust - alt);
    const te = o.tarihli && tarihEkseni(x0, x1, W - sol - sag), fx = te ? te[1] : fx0;
    const xt = (te ? te[0] : o.xt || adimlar(x0, x1, Math.max(2, Math.floor((W - sol) / 95))).filter((v, i, l) => !l.some(q => q !== v && fx0(q) === fx0(v)) && !(o.tam && v % 1))).filter(v => v >= x0 && v <= x1);
    const yol = (d, b) => d.map((p, i) => (!i ? 'M' : b ? `H${X(p[0]).toFixed(1)}L` : 'L') + X(p[0]).toFixed(1) + ' ' + Y(p[1]).toFixed(1)).join('');
    const uc = !o.uc || W <= 420 ? '' : (() => { const l = S.filter(s => s.tip !== 'nokta' && !s.gizli).map(s => ({ s, y: Y(s.d.at(-1)[1]) })).sort((a, b) => a.y - b.y); for (let i = 1; i < l.length; i++) l[i].y = Math.max(l[i].y, l[i - 1].y + 14); const t = l.length ? l.at(-1).y - (H - alt) : 0; if (t > 0) for (let i = l.length - 1, b = H - alt; i >= 0; i--, b -= 14) l[i].y = Math.min(l[i].y, b); return l.map(({ s, y }) => `<rect x="${W - sag + 5}" y="${y - 4}" width="8" height="8" rx="2" style="fill:var(--s${s.renk})"/><text class="uc" x="${W - sag + 17}" y="${y + 4}">${esc(fy(s.d.at(-1)[1]))}</text>`).join(''); })();
    el.innerHTML = `<svg width="${W}" height="${H}" role="img" aria-label="${esc(o.ad || '')}" tabindex="0">
${yt.map(v => `<line class="izg" x1="${sol}" x2="${W - sag}" y1="${Y(v)}" y2="${Y(v)}"/><text x="${sol - 8}" y="${Y(v) + 4}" text-anchor="end">${esc(fy(v))}</text>`).join('')}
<line class="eks" x1="${sol}" x2="${W - sag}" y1="${H - alt}" y2="${H - alt}"/>
${xt.map(v => `<text x="${X(v)}" y="${H - alt + 17}" text-anchor="middle">${esc(fx(v))}</text>`).join('')}
${o.xad ? `<text x="${(sol + W - sag) / 2}" y="${H - 5}" text-anchor="middle">${esc(o.xad)}</text>` : ''}
${(o.ref || []).map(r => r.y != null ? `<line class="ref" x1="${sol}" x2="${W - sag}" y1="${Y(r.y)}" y2="${Y(r.y)}"/><text class="koyu" x="${W - sag}" y="${Y(r.y) - 6}" text-anchor="end">${esc(r.ad)}</text>` : `<line class="ref" x1="${X(r.x)}" x2="${X(r.x)}" y1="${ust}" y2="${H - alt}"/><text class="koyu" x="${X(r.x) + (X(r.x) > W * .6 ? -6 : 6)}" y="${ust + 4}" text-anchor="${X(r.x) > W * .6 ? 'end' : 'start'}">${esc(r.ad)}</text>`).join('')}
${(o.bant || []).map(b => `<path d="${yol(b.d.map(p => [p[0], p[2]]))}${yol([...b.d].reverse().map(p => [p[0], p[1]])).replace('M', 'L')}Z" style="fill:var(--s${b.renk});opacity:.13"/>`).join('')}
${S.map(s => s.tip === 'nokta' ? '' : (s.alan ? `<path d="${yol(s.d, s.basamak)}L${X(s.d.at(-1)[0])} ${H - alt}L${X(s.d[0][0])} ${H - alt}Z" style="fill:var(--s${s.renk});opacity:.1"/>` : '') + `<path class="cz${s.kesik ? ' kes' : ''}" d="${yol(s.d, s.basamak)}" style="stroke:var(--s${s.renk})"/>`).join('')}
${S.map(s => s.tip === 'nokta' ? s.d.map(p => `<circle cx="${X(p[0])}" cy="${Y(p[1])}" r="4.5" style="fill:var(--s${s.renk})"/>`).join('') : '').join('')}
${(o.isaret || []).map(m => `<circle cx="${X(m.x)}" cy="${Y(m.y)}" r="6" style="fill:var(--s${m.renk || 1})"/><text class="koyu" x="${X(m.x) + (X(m.x) > W * .65 ? -11 : 11)}" y="${Y(m.y) - 9}" text-anchor="${X(m.x) > W * .65 ? 'end' : 'start'}">${esc(m.ad)}</text>`).join('')}
${uc}<line class="imlec" y1="${ust}" y2="${H - alt}" visibility="hidden"/><circle class="odak" r="7" visibility="hidden"/></svg>`;
    const svg = el.firstChild, im = svg.querySelector('.imlec'), od = svg.querySelector('.odak'), noktali = S.some(s => s.tip === 'nokta');
    const tumX = [...new Set(xs)].sort((a, b) => a - b); let secili = null;
    const bul = (mx, my) => {
      if (noktali) { let en = null, u = 1e9; for (const s of S) if (s.tip === 'nokta') for (const p of s.d) { const q = Math.hypot(X(p[0]) - mx, Y(p[1]) - my); if (q < u) { u = q; en = { s, p }; } }
        if (u < 26) return { en, x: en.p[0] }; }
      let x = tumX[0]; for (const v of tumX) if (Math.abs(X(v) - mx) < Math.abs(X(x) - mx)) x = v; return { x };
    };
    const yaz = (b, e) => {
      secili = b; const px = X(b.x); im.setAttribute('x1', px); im.setAttribute('x2', px); im.setAttribute('visibility', 'visible');
      if (b.en) { od.setAttribute('cx', px); od.setAttribute('cy', Y(b.en.p[1])); od.setAttribute('visibility', 'visible'); od.style.stroke = `var(--s${b.en.s.renk})`; } else od.setAttribute('visibility', 'hidden');
      const sat = b.en ? [[b.en.s, b.en.p]] : S.filter(s => s.tip !== 'nokta').map(s => { let p = s.d[0]; if (s.basamak) for (const q of s.d) { if (q[0] <= b.x) p = q; } else for (const q of s.d) if (Math.abs(q[0] - b.x) <= Math.abs(p[0] - b.x)) p = q; return [s, p]; }).filter(([s, p]) => b.x >= s.d[0][0] - 1e-9 && b.x <= s.d.at(-1)[0] + 1e-9);
      if (!sat.length) return gizle();
      goster(e, `<b>${esc(b.en?.p[2] ?? (o.fxt || fx)(b.x))}</b>${sat.map(([s, p]) => `<div><i class="cizgi" style="--c:var(--s${s.renk})"></i><strong>${esc(fy(p[1]))}</strong> ${esc(s.ad || '')}</div>`).join('')}${b.en ? `<small>${esc((o.fxt || fx)(b.x))}${o.sec ? ', açmak için tıkla' : ''}</small>` : ''}`);
    };
    svg.onpointermove = e => { const r = svg.getBoundingClientRect(); yaz(bul(e.clientX - r.left, e.clientY - r.top), e); };
    svg.onpointerleave = svg.onblur = () => { gizle(); im.setAttribute('visibility', 'hidden'); od.setAttribute('visibility', 'hidden'); };
    svg.onclick = () => { if (o.sec && secili?.en) { gizle(); o.sec(secili.en.p); } };
    svg.onkeydown = e => { const d = { ArrowRight: 1, ArrowLeft: -1 }[e.key]; if (!d) return; e.preventDefault(); const i = tumX.indexOf(secili?.x ?? tumX[0]), x = tumX[Math.max(0, Math.min(tumX.length - 1, i + d))], r = svg.getBoundingClientRect(); yaz({ x }, { clientX: r.left + X(x), clientY: r.top + 60 }); };
  };
  kur(el, o, ciz, () => {
    if (S.some(s => s.tip === 'nokta')) return `<table><thead><tr><th>${esc(o.xad || 'x')}</th><th></th><th>Seri</th><th>Değer</th></tr></thead><tbody>${S.filter(s => s.tip === 'nokta').flatMap(s => s.d.map(p => `<tr><td>${esc((o.fxt || fx0)(p[0]))}</td><td>${esc(p[2] || '')}</td><td>${esc(s.ad)}</td><td>${esc(fy(p[1]))}</td></tr>`)).join('')}</tbody></table>`;
    const X = [...new Set(xs)].sort((a, b) => o.tarihli ? b - a : a - b), ad = o.tarihli ? 1 : Math.ceil(X.length / 60);
    const M = new Map(S.map(s => [s, new Map(s.d.map(p => [p[0], p]))]));
    return `<table><thead><tr><th>${esc(o.xad || (o.tarihli ? 'Tarih' : ''))}</th>${S.map(s => `<th>${esc(s.ad || 'Değer')}</th>`).join('')}</tr></thead><tbody>${X.filter((_, i) => i % ad === 0).map(x => `<tr><td>${esc((o.fxt || fx0)(x))}</td>${S.map(s => { const p = M.get(s).get(x); return `<td>${p ? esc(fy(p[1])) : ''}</td>`; }).join('')}</tr>`).join('')}</tbody></table>`;
  });
}

/** cats:[etiket], stacks:[{ad,renk,v:[]}]; eksi değerler sıfırın altına çizilir. cizgi:{ad,renk,v} aynı eksende ek çizgi. */
export function bars(el, o) {
  const fy = yon(o.fy || (v => n(v, 0))), H = o.h || 260, N = o.cats.length, top = o.cats.map((_, i) => o.stacks.reduce((s, k) => s + Math.max(0, k.v[i] || 0), 0)), dip = o.cats.map((_, i) => o.stacks.reduce((s, k) => s + Math.min(0, k.v[i] || 0), 0));
  const mx = Math.max(0, ...top) * 1.08 || (Math.min(...dip) < 0 ? 0 : 1), mn = Math.min(0, ...dip) * 1.08;
  const ciz = W => {
    const yt = adimlar(mn, mx, 4), sol = Math.max(...yt.map(v => fy(v).length)) * 6.8 + 12, ust = 12, alt = 28, b = Math.max(1, (W - sol - 8) / N), w = Math.min(o.kalin || 24, Math.max(1, b - (b > 6 ? 2 : .5)));
    const Y = v => ust + (mx - v) / (mx - mn) * (H - ust - alt), at = Math.max(1, Math.ceil(N * (o.etg || 58) / (W - sol)));
    el.innerHTML = `<svg width="${W}" height="${H}" role="img" aria-label="${esc(o.ad || '')}">
${yt.map(v => `<line class="izg" x1="${sol}" x2="${W}" y1="${Y(v)}" y2="${Y(v)}"/><text x="${sol - 8}" y="${Y(v) + 4}" text-anchor="end">${esc(fy(v))}</text>`).join('')}
${o.cats.map((c, i) => { let a = 0, e = 0; const x = sol + b * i + (b - w) / 2, art = o.stacks.filter(s => s.v[i] > 0), eks = o.stacks.filter(s => s.v[i] < 0);
      return `<g data-i="${i}">${art.map((s, j) => { const y1 = Y(a), y0 = Y(a + s.v[i]); a += s.v[i]; const h = Math.max(.5, y1 - y0 - (j ? 2 : 0)), r = j === art.length - 1 ? Math.min(3, w / 2, h) : 0; return `<path style="fill:var(--s${s.renk})" d="M${x} ${y0 + h}V${y0 + r}q0 ${-r} ${r} ${-r}h${w - 2 * r}q${r} 0 ${r} ${r}V${y0 + h}z"/>`; }).join('')}${eks.map(s => { const y0 = Y(e), y1 = Y(e + s.v[i]); e += s.v[i]; const h = Math.max(.5, y1 - y0), r = Math.min(3, w / 2, h); return `<path style="fill:var(--s${s.eksi ?? s.renk})" d="M${x} ${y0}V${y0 + h - r}q0 ${r} ${r} ${r}h${w - 2 * r}q${r} 0 ${r} ${-r}V${y0}z"/>`; }).join('')}<rect x="${sol + b * i}" y="${ust}" width="${b}" height="${H - ust - alt}" fill="transparent"/></g>${i % at ? '' : `<text x="${sol + b * (i + .5)}" y="${H - 9}" text-anchor="middle">${esc(c)}</text>`}`; }).join('')}
<line class="eks" x1="${sol}" x2="${W}" y1="${Y(0)}" y2="${Y(0)}"/></svg>`;
    el.firstChild.onpointermove = e => { const g = e.target.closest('g'); if (!g) return gizle(); const i = +g.dataset.i;
      goster(e, `<b>${esc((o.tam || o.cats)[i])}</b>${o.stacks.map(s => `<div><i class="kare" style="--c:var(--s${s.v[i] < 0 ? s.eksi ?? s.renk : s.renk})"></i><strong>${esc(fy(s.v[i] || 0))}</strong> ${esc(s.ad)}</div>`).join('')}${o.stacks.length > 1 && !o.toplamsiz ? `<small>Toplam ${esc(fy(top[i] + dip[i]))}</small>` : ''}`); };
    el.firstChild.onpointerleave = gizle;
  };
  kur(el, o, ciz, () => `<table><thead><tr><th></th>${o.stacks.map(s => `<th>${esc(s.ad)}</th>`).join('')}</tr></thead><tbody>${o.cats.map((c, i) => `<tr><td>${esc((o.tam || o.cats)[i])}</td>${o.stacks.map(s => `<td>${esc(fy(s.v[i] || 0))}</td>`).join('')}</tr>`).join('')}</tbody></table>`);
}
/** kaynak: kay(...) çıktısı; aralik: tarih grafiğinde gösterilecek dönem düğmeleri. */
export const figur = (id, baslik, not = '', kaynak = '', aralik = '') => `<figure class="pan"><figcaption><div><h3>${baslik}</h3>${not ? `<p class="not">${not}</p>` : ''}</div><div class="eylem">${aralik ? `<div class="aralik" role="group" aria-label="Dönem">${aralik.split(' ').map(a => `<button type="button" data-a="${a}">${a}</button>`).join('')}</div>` : ''}<button class="tabloya" aria-pressed="false">Tablo</button></div></figcaption><div class="lejant"></div><div class="cizim" id="${id}"></div>${kaynak}</figure>`;
export const pano = (baslik, govde, { not = '', kaynak = '', sag = '', sinif = '', id = '' } = {}) => `<section class="pan ${sinif}"${id ? ` id="${id}"` : ''}><header><div><h3>${baslik}</h3>${not ? `<p class="not">${not}</p>` : ''}</div>${sag ? `<div class="eylem">${sag}</div>` : ''}</header>${govde}${kaynak}</section>`;

/** Küçük eğilim çizgisi (KPI ve tablo hücresi). */
export function kivil(d, { w = 96, h = 26, renk = 1, alan = true } = {}) {
  const v = d.map(p => p[1]); if (v.length < 2) return ''; const a = Math.min(...v), b = Math.max(...v), x0 = d[0][0], x1 = d.at(-1)[0], X = t => 1 + (t - x0) / (x1 - x0) * (w - 5), Y = q => 2 + (b === a ? .5 : (b - q) / (b - a)) * (h - 5);
  const ad = Math.max(1, Math.floor(d.length / 70)), q = d.filter((_, i) => i % ad === 0 || i === d.length - 1), yol = q.map((p, i) => (i ? 'L' : 'M') + X(p[0]).toFixed(1) + ' ' + Y(p[1]).toFixed(1)).join('');
  return `<svg class="kivil" viewBox="0 0 ${w} ${h}" width="${w}" height="${h}" preserveAspectRatio="none" aria-hidden="true">${alan ? `<path d="${yol}L${X(x1)} ${h}L1 ${h}Z" style="fill:var(--s${renk});opacity:.13"/>` : ''}<path d="${yol}" style="fill:none;stroke:var(--s${renk});stroke-width:1.5"/><circle cx="${X(x1)}" cy="${Y(d.at(-1)[1])}" r="2" style="fill:var(--s${renk});stroke:none"/></svg>`;
}

/* ---- Tarih eksenli grafik ---- */
const AYL = ['Oca', 'Şub', 'Mar', 'Nis', 'May', 'Haz', 'Tem', 'Ağu', 'Eyl', 'Eki', 'Kas', 'Ara'], GN = { '1A': 31, '3A': 92, '6A': 183, '1Y': 366, '2Y': 731, '3Y': 1096, '5Y': 1827 };
const tr = t => { const d = new Date(t * 864e5); return `${String(d.getUTCDate()).padStart(2, '0')}.${String(d.getUTCMonth() + 1).padStart(2, '0')}.${d.getUTCFullYear()}`; };
function tarihEkseni(x0, x1, W) {
  const g = x1 - x0, k = Math.max(2, Math.floor(W / 84)), a = new Date(x0 * 864e5), r = [];
  if (g < 75) { const s = Math.max(1, Math.ceil(g / k / 7)) * 7; for (let t = Math.ceil((x1 - 3) / 1); t >= x0; t -= s) r.unshift(t); return [r, t => tr(t).slice(0, 5)]; }
  const ay = g / 30.4, s = [1, 2, 3, 6, 12, 24, 36, 60].find(q => ay / q <= k) || 120; let m = a.getUTCFullYear() * 12 + a.getUTCMonth(); m = Math.ceil(m / s) * s;
  for (; ; m += s) { const t = Date.UTC(Math.floor(m / 12), m % 12, 1) / 864e5; if (t > x1) break; if (t >= x0) r.push(t); }
  return [r, t => { const d = new Date(t * 864e5); return s >= 12 ? String(d.getUTCFullYear()) : `${AYL[d.getUTCMonth()]} ${String(d.getUTCFullYear()).slice(2)}`; }];
}
const secAralik = {};
export function zaman(el, o) {
  const kutu = el.closest('figure'), dugler = [...(kutu?.querySelectorAll('.aralik button') || [])];
  const son = Math.max(...o.series.flatMap(s => s.d.length ? [s.d.at(-1)[0]] : [])), ilk = Math.min(...o.series.flatMap(s => s.d.length ? [s.d[0][0]] : []));
  const ciz = () => {
    const a = secAralik[el.id] ?? o.varsayilan ?? 'Tümü', bas = a === 'Tümü' ? ilk : Math.max(ilk, son - GN[a]);
    dugler.forEach(b => b.setAttribute('aria-pressed', b.dataset.a === a));
    const series = o.series.map(s => { const i = Math.max(0, s.d.findLastIndex(p => p[0] <= bas)); const d = s.d.slice(i).map((p, j) => j === 0 && p[0] < bas && s.basamak ? [bas, ...p.slice(1)] : p).filter(p => p[0] >= bas); return { ...s, d }; });
    chart(el, { fxt: tr, ...o, series, tarihli: true, isaret: (o.isaret || []).filter(m => m.x >= bas), x0: bas, x1: son });
  };
  dugler.forEach(b => { b.onclick = () => { secAralik[el.id] = b.dataset.a; ciz(); }; }); ciz();
}
