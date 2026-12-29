// Takvim: PPK, TCMB raporları, Hazine ihraçları, itfalar ve hesaplanan TÜFE günü tek listede.
import { V, SON, v0, liste, turAdi, tarih } from './veri.js'; import * as c from './calc.js'; import { isGunu } from './takvim.js';
/** TÜİK, TÜFE'yi izleyen ayın üçünde ya da sonraki ilk iş gününde açıklar; resmi takvim değil, kuraldan hesaplanır. */
const tufeGunleri = Array.from({ length: 4 }, (_, i) => { const d = new Date(v0 * 864e5); let t = Date.UTC(d.getUTCFullYear(), d.getUTCMonth() + i, 3) / 864e5; while (!isGunu(t)) t++; return t; });
export const TAKVIM = [
  ...V.hazine.strateji.takvim.map(t => ({ t: c.gun(t[0]), ad: t[3], ek: t[5].replace(' / ', ', '), tur: 'Hazine ihracı', git: 'ihraclar' })),
  ...(V.politika.olay ?? []).map(([t, ad]) => ({ t: c.gun(t), ad, ek: 'TCMB', tur: 'TCMB', git: ad === 'PPK kararı' ? 'beklenti-faiz' : ad === 'Enflasyon Raporu' ? 'beklenti-enflasyon' : 'ppk' })),
  ...tufeGunleri.map(t => { const d = new Date(t * 864e5); d.setUTCDate(0); return { t, ad: `TÜFE, ${new Intl.DateTimeFormat('tr-TR', { month: 'long', timeZone: 'UTC' }).format(d)}`, ek: 'TÜİK, beklenen gün', tur: 'Veri', git: 'beklenti-enflasyon' }; }),
  ...liste(SON).filter(k => k.kalan > 0 && k.kalan < 60 && k.tur !== 'ozel').map(k => ({ t: k.itfa, ad: `${k.isin} itfası`, ek: turAdi(k), tur: 'İtfa', git: 'kiymet-' + k.isin })),
].filter(x => x.t >= v0).sort((a, b) => a.t - b.t);
export const icinde = g => TAKVIM.filter(x => x.t - v0 <= g);
export const gunAdi = t => new Intl.DateTimeFormat('tr-TR', { weekday: 'long', timeZone: 'UTC' }).format(t * 864e5);
export const kala = t => (t === v0 ? 'bugün' : t === v0 + 1 ? 'yarın' : `${t - v0} gün`);
