// Takvim: PPK, TCMB raporları, Hazine ihraçları, itfalar ve hesaplanan TÜFE günü tek listede.
import { V, SON, liste, turAdi, tarih } from './veri.js'; import * as c from './calc.js'; import { isGunu } from './takvim.js';
/** TÜİK, TÜFE'yi izleyen ayın üçünde ya da sonraki ilk iş gününde açıklar; resmi takvim değil, kuraldan hesaplanır. */
/** Ziyaret günü (Türkiye saati). Gösterge değerleri bir sonraki iş gününün valörünü taşıdığı için veri gününden farklı olabilir. */
export const BUGUN = Math.floor((Date.now() + 3 * 36e5) / 864e5);
const tufeGunleri = Array.from({ length: 4 }, (_, i) => { const d = new Date(BUGUN * 864e5); let t = Date.UTC(d.getUTCFullYear(), d.getUTCMonth() + i, 3) / 864e5; while (!isGunu(t)) t++; return t; });
export const TAKVIM = [
  ...V.hazine.strateji.takvim.map(t => ({ t: c.gun(t[0]), ad: t[3], ek: t[5].replace(' / ', ', '), tur: 'Hazine ihracı', git: 'ihraclar' })),
  ...(V.politika.olay ?? []).map(([t, ad]) => ({ t: c.gun(t), ad, ek: 'TCMB', tur: 'TCMB', git: ad === 'PPK kararı' ? 'beklenti-faiz' : ad === 'Enflasyon Raporu' ? 'beklenti-enflasyon' : 'ppk' })),
  ...tufeGunleri.map(t => { const d = new Date(t * 864e5); d.setUTCDate(0); return { t, ad: `TÜFE, ${new Intl.DateTimeFormat('tr-TR', { month: 'long', timeZone: 'UTC' }).format(d)}`, ek: 'TÜİK, beklenen gün', tur: 'Veri', git: 'beklenti-enflasyon' }; }),
  ...liste(SON).filter(k => k.itfa >= BUGUN && k.itfa - BUGUN < 60 && k.tur !== 'ozel').map(k => ({ t: k.itfa, ad: `${k.isin} itfası`, ek: turAdi(k), tur: 'İtfa', git: 'kiymet-' + k.isin })),
].filter(x => x.t >= BUGUN).sort((a, b) => a.t - b.t);
export const icinde = g => TAKVIM.filter(x => x.t - BUGUN <= g);
export const gunAdi = t => new Intl.DateTimeFormat('tr-TR', { weekday: 'long', timeZone: 'UTC' }).format(t * 864e5);
export const kala = t => (t === BUGUN ? 'bugün' : t === BUGUN + 1 ? 'yarın' : `${t - BUGUN} gün`);
