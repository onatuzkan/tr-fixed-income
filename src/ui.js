import { esc, n } from './chart.js';
export const $ = (s, r = document) => r.querySelector(s);
export const $$ = (s, r = document) => [...r.querySelectorAll(s)];
export const h = esc;

/* Durum: sekmeler arası ve ziyaretler arası hatırlanır. */
let S = {};
try { S = JSON.parse(localStorage.getItem('sgt') || '{}'); } catch { /* özel pencere */ }
if (self.claude?.hot?.data) S = self.claude.hot.data;
self.claude?.hot?.snapshot?.(() => S);
export const durum = (ad, v) => S[ad] = { ...v, ...(S[ad] || {}) };
export const sakla = () => { try { localStorage.setItem('sgt', JSON.stringify(S)); } catch { /* önemsiz */ } };

/** Kaydırıcı + sayı kutusu. */
export const ayar = (id, ad, min, max, adim, v, birim = '') => `<div class="ayar"><label for="${id}">${ad}</label><span class="kutu"><input id="${id}" type="number" inputmode="decimal" min="${min}" max="${max}" step="any" value="${v}">${birim ? `<em>${birim}</em>` : ''}</span><input type="range" id="${id}-r" aria-label="${h(ad)}" min="${min}" max="${max}" step="${adim}" value="${v}"></div>`;
export const secim = (id, ad, ops, v) => `<div class="ayar"><label for="${id}">${ad}</label><select id="${id}">${ops.map(([a, b]) => `<option value="${h(a)}"${String(a) === String(v) ? ' selected' : ''}>${h(b)}</option>`).join('')}</select></div>`;
export const anahtar = (id, ad, v, alt = '') => `<label class="anahtar" for="${id}"><input type="checkbox" role="switch" id="${id}"${v ? ' checked' : ''}><i></i><span>${ad}${alt ? `<small>${alt}</small>` : ''}</span></label>`;
export const dilim = (ad, ops, v) => `<div class="dilim" role="radiogroup" aria-label="${h(ad)}">${ops.map(([a, b]) => `<label><input type="radio" name="${ad}" id="${ad}-${a}" value="${a}"${String(a) === String(v) ? ' checked' : ''}><span>${b}</span></label>`).join('')}</div>`;
export const yaz = (id, v) => { const a = $('#' + id), r = $(`#${id}-r`); if (a && document.activeElement !== a) a.value = v; if (r) r.value = v; };

/** root içindeki id'li girdileri d nesnesine bağlar. */
export function bagla(root, d, cb) {
  root.addEventListener('input', e => {
    const t = e.target; if (t.dataset.serbest != null) return;
    let id = t.type === 'radio' ? t.name : t.id.replace(/-r$/, ''); if (!id) return;
    const ad = id.split('-').pop(); if (!(ad in d)) return;
    let v = t.type === 'checkbox' ? t.checked : t.type === 'range' || t.type === 'number' ? parseFloat(t.value) : t.value;
    if (typeof v === 'number') { if (isNaN(v)) return; v = Math.min(+t.max || Infinity, Math.max(t.min === '' ? -Infinity : +t.min, v)); if (t.type === 'range') $('#' + id).value = v; else { const r = $(`#${id}-r`); if (r) r.value = v; } }
    d[ad] = v; cb(ad); sakla();
  });
  root.addEventListener('change', e => { const t = e.target; if (t.type === 'number' && t.id) { const ad = t.id.split('-').pop(); if (ad in d) t.value = d[ad]; } });
}
export const tl = (x, d = 0) => n(x, d) + ' TL';
export const kv = l => `<dl class="kv">${l.map(([a, b, c]) => `<div><dt>${a}</dt><dd>${b}${c ? `<small>${c}</small>` : ''}</dd></div>`).join('')}</dl>`;
/** Gösterge kutuları: [ad, değer, alt yazı, bağlantı?] */
export const kpiler = l => `<div class="kpiler">${l.map(([a, b, c, g]) => `<${g ? `a href="#${g}"` : 'div'} class="kpi"><span>${a}</span><b>${b}</b><small>${c ?? ''}</small></${g ? 'a' : 'div'}>`).join('')}</div>`;
