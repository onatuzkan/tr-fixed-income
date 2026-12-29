// DİBS ve Hazine kira sertifikası stopajı: oranı alış (iktisap) tarihi belirler. Yeni karar yayımlanınca KARAR listesine bir satır eklemek yeter.
import { gun, iso } from './calc.js';
export const KARAR = [{ bas: '2021-12-22', son: '2026-12-31', oran: 0, ad: '11444 sayılı karar' }];
/** Süreli karar kapsamı dışındaki alımların genel oranı (gerçek kişi, 2006 sonrası ihraçlar; GİB rehberi). */
export const GENEL = 10;
const tr = s => s.split('-').reverse().join('.');
export const SURE_SONU = tr(KARAR.at(-1).son);
/** t: alış günü (gün numarası) → { oran, karar } ; karar null ise süreli karar yoktur. */
export const dibsStopaj = t => { const s = iso(t), k = KARAR.find(x => s >= x.bas && s <= x.son); return k ? { oran: k.oran, karar: k } : { oran: GENEL, karar: null }; };
export const stopajNotu = t => { const { oran, karar } = dibsStopaj(t); return karar ? `%${oran}, ${tr(karar.son)}’ya kadarki alımlar (${karar.ad})` : `%${oran} genel oran; ${SURE_SONU} sonrası için siteye işlenmiş yeni bir karar yok`; };
/** Ziyaretçinin bugünü ile son veri gününün geç olanı: bugün alım yapılırsa geçerli gün. */
export const alimGunu = v => { const d = new Date(); return Math.max(v, Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) / 864e5); };
/** 'oto' ya da elle seçilmiş oran → oran (%). */
export const stopajOran = (secili, t) => (secili === 'oto' ? dibsStopaj(t).oran : +secili);
export const STOPAJ_SEC = t => [['oto', `Alış tarihine göre: %${dibsStopaj(t).oran}`], [0, '%0'], [10, '%10'], [15, '%15'], [17.5, '%17,5']];
