// İzleme listesi: yıldızlanan ISIN'ler yalnız bu tarayıcıda saklanır.
import { durum, sakla } from './ui.js'; import { esc } from './chart.js';
const d = () => durum('izle', { l: [] });
export const izlenen = () => d().l;
export const yildiz = isin => { const v = d().l.includes(isin); return `<button type="button" class="yildiz" data-yildiz="${esc(isin)}" aria-pressed="${v}" aria-label="${esc(isin)} izleme listesinde" title="İzleme listesine ekle ya da çıkar"><svg viewBox="0 0 20 20" aria-hidden="true"><path d="M10 2.6l2.3 4.700 5.100.7-3.700 3.600.9 5.100L10 14.300l-4.600 2.400.9-5.100L2.600 8l5.100-.7z"/></svg></button>`; };
export const degistir = isin => { const s = d(), i = s.l.indexOf(isin); if (i < 0) s.l.push(isin); else s.l.splice(i, 1); sakla(); document.querySelectorAll('[data-yildiz]').forEach(b => { if (b.dataset.yildiz === isin) b.setAttribute('aria-pressed', i < 0); }); document.dispatchEvent(new CustomEvent('izle')); };
