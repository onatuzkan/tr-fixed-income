import { chart, bars, figur, pano, n, yz, esc } from './chart.js';
import { kay } from './kaynak.js';
import { $, ayar, anahtar, dilim, durum, sakla, bagla, kv, yaz, tl } from './ui.js';
import { PM, SON, egriler, v0, tarih } from './veri.js';
import * as c from './calc.js';
const HAZIR = { ihtiyac: ['İhtiyaç', { tutar: 100000, vade: 12, faiz: PM.kredi.Ihtiyac.aylik, kkdf: true, bsmv: true, tahsis: .5, sigorta: 0 }], tasit: ['Taşıt', { tutar: 500000, vade: 24, faiz: PM.kredi.Tasit.aylik, kkdf: true, bsmv: true, tahsis: .5, sigorta: 0 }], konut: ['Konut', { tutar: 2000000, vade: 120, faiz: PM.kredi.Konut.aylik, kkdf: false, bsmv: false, tahsis: .5, sigorta: 15000 }] };
export default function (root, git) {
  const d = durum('kredi2', { tip: 'ihtiyac', ...HAZIR.ihtiyac[1], mod: 'faiz', taksit: 12000, araAy: 6, araTutar: 0, enf: PM.tufeBeklenti12, reel: false });
  root.innerHTML = `<header class="bas"><h1 id="kr-bas"></h1><p id="kr-alt"></p></header><div class="tezgah"><form class="panel" onsubmit="return false">
  ${dilim('kr-tip', Object.entries(HAZIR).map(([a, b]) => [a, b[0]]), d.tip)}${dilim('kr-mod', [['faiz', 'Faizi biliyorum'], ['taksit', 'Taksiti biliyorum']], d.mod)}
  ${ayar('kr-tutar', 'Kredi tutarı', 1000, 5000000, 1000, d.tutar, 'TL')}${ayar('kr-vade', 'Vade', 2, 120, 1, d.vade, 'ay')}
  <div id="kr-f1">${ayar('kr-faiz', 'Bankanın söylediği aylık faiz', 0, 12, .01, d.faiz, '%')}</div><div id="kr-f2">${ayar('kr-taksit', 'Teklifteki aylık taksit', 100, 500000, 10, d.taksit, 'TL')}</div>
  ${anahtar('kr-kkdf', 'KKDF', d.kkdf, 'Faizin %15’i, konutta yok')}${anahtar('kr-bsmv', 'BSMV', d.bsmv, 'Faizin %15’i, ilk konutta yok')}
  ${ayar('kr-tahsis', 'Tahsis ücreti', 0, 3, .05, d.tahsis, '%')}${ayar('kr-sigorta', 'Sigorta ve diğer masraf', 0, 100000, 100, d.sigorta, 'TL')}
  ${ayar('kr-araTutar', 'Ara ödeme', 0, 1000000, 1000, d.araTutar, 'TL')}${ayar('kr-araAy', 'Ara ödeme ayı', 1, 120, 1, d.araAy, 'ay')}
  ${anahtar('kr-reel', 'Bugünün parasıyla göster', d.reel, 'Ödemeleri enflasyondan arındır')}${ayar('kr-enf', 'Yıllık enflasyon varsayımı', 0, 80, .5, d.enf, '%')}</form>
  <div class="sonuc"><div class="buyuk"><div><span>Aylık taksit</span><b id="kr-t"></b></div><div><span>Gerçek yıllık maliyet</span><b id="kr-y"></b></div><div><span>Toplam geri ödeme</span><b id="kr-o"></b></div></div>
  <div id="kr-mer" class="sira"></div>${figur('kr-plan', 'Her taksitin içinde ne var?')}<div id="kr-kv"></div></div></div>
  <div class="iki">${figur('kr-bor', 'Kalan borç')}${pano('Krediyi tahville kıyasla', '<p class="metin" id="kr-dibs"></p>', { kaynak: kay('fiyat') })}</div>
  ${pano('Ödeme planı', '<div class="scroll uzun"><table class="siki" id="kr-tab"></table></div>')}
  ${pano('Başlangıç faizleri nereden geliyor?', `<p class="metin">Her kredi türü, bankaların ${tarih(PM.kredi.Ihtiyac.tarih)} haftasında kullandırdığı kredilerin ağırlıklı ortalamasıyla açılır: ihtiyaç yıllık %${n(PM.kredi.Ihtiyac.yillik)}, taşıt %${n(PM.kredi.Tasit.yillik)}, konut %${n(PM.kredi.Konut.yillik)}. Aylık oran bunun on ikide biridir, vergiler hariçtir. Sigorta ve tahsis ücreti örnek değerdir, kendi teklifindeki tutarı gir.</p>`, { kaynak: kay('faiz', 'vergi') })}`;
  const ciz = ad => {
    if (ad === 'tip') { Object.assign(d, HAZIR[d.tip][1], { araTutar: 0 }); for (const a of ['tutar', 'vade', 'faiz', 'tahsis', 'sigorta', 'araTutar']) { const e = $('#kr-' + a); e.value = d[a]; yaz('kr-' + a, d[a]); } $('#kr-kkdf').checked = d.kkdf; $('#kr-bsmv').checked = d.bsmv; }
    d.vade = Math.round(d.vade); d.araAy = Math.round(d.araAy); const vergi = (d.kkdf ? c.KKDF : 0) + (d.bsmv ? c.BSMV : 0);
    if (ad === 'mod' && d.mod === 'taksit' || ad === 'tip') { d.taksit = +c.taksit(d.tutar, d.faiz / 100 * (1 + vergi), d.vade).toFixed(2); $('#kr-taksit').value = d.taksit; yaz('kr-taksit', d.taksit); }
    $('#kr-f1').hidden = d.mod !== 'faiz'; $('#kr-f2').hidden = d.mod !== 'taksit';
    let hata = ''; if (d.mod === 'taksit') { if (d.taksit * d.vade < d.tutar) hata = `${n(d.taksit, 0)} TL taksitle ${d.vade} ayda ${n(d.taksit * d.vade, 0)} TL ödenir, bu kredi tutarının altında. Taksiti ya da vadeyi artır.`; else { d.faiz = +(c.taksittenFaiz(d.tutar, d.vade, d.taksit, vergi) * 100).toFixed(4); yaz('kr-faiz', d.faiz); } }
    if (hata) { $('#kr-bas').textContent = 'Bu taksit krediyi kapatmıyor'; $('#kr-alt').textContent = hata; return; }
    const o = { tutar: d.tutar, vade: d.vade, faiz: d.faiz / 100, kkdf: d.kkdf, bsmv: d.bsmv, tahsis: d.tahsis / 100, sigorta: d.sigorta, ara: { ay: d.araAy, tutar: d.araTutar } };
    if (o.tutar <= o.tutar * o.tahsis * 1.15 + o.sigorta) { $('#kr-bas').textContent = 'Masraflar kredi tutarını aşıyor'; $('#kr-alt').textContent = 'Sigorta ve masraf tutarını azalt.'; return; }
    const s = c.kredi(o), b = c.kredi({ ...o, ara: null }), im = (1 + d.enf / 100) ** (1 / 12), df = i => (d.reel ? im ** -i : 1), reelTop = s.odemeler.reduce((a, x, i) => a + x / im ** (i + 1), 0);
    $('#kr-bas').textContent = `Aylık %${n(d.faiz)} denilen kredinin gerçek yıllık maliyeti ${yz(s.yillik, 1)}`;
    $('#kr-alt').textContent = `${n(d.tutar, 0)} TL çekiyorsun, masraflardan sonra eline ${n(s.ele, 0)} TL geçiyor, ${s.plan.length} ayda ${n(s.odenen, 0)} TL geri ödüyorsun.`;
    $('#kr-t').textContent = tl(s.taksit, 0); $('#kr-y').textContent = yz(s.yillik, 1); $('#kr-o').textContent = tl(s.odenen, 0);
    const r = d.faiz / 100, bas = [['Aylık faiz × 12', r * 12, 'bankanın söylediği'], ['Vergilerle', r * (1 + vergi) * 12, 'KKDF ve BSMV eklendi'], ['Bileşik', (1 + r * (1 + vergi)) ** 12 - 1, 'her ay ödediğin için'], ['Masraflarla', b.yillik, 'eline daha az geçtiği için'], ...(d.araTutar ? [['Ara ödemeyle', s.yillik, 'masraf daha kısa süreye yayılır']] : [])], mx = Math.max(...bas.map(x => x[1]), .01);
    $('#kr-mer').innerHTML = '<h3>Söylenen faizden gerçek maliyete</h3>' + bas.map(([a, x, q]) => `<div><span>${a}</span><i><b style="width:${Math.max(.5, x / mx * 100)}%"></b></i><strong>${yz(x, 1)}</strong><small>${q}</small></div>`).join('');
    const P = s.plan, k = (f) => P.map(p => f(p) * df(p.ay));
    bars($('#kr-plan'), { h: 270, cats: P.map(p => p.ay), tam: P.map(p => p.ay + '. ay'), etg: 40, stacks: [{ ad: 'Anapara', renk: 1, v: k(p => p.ana) }, { ad: 'Faiz', renk: 2, v: k(p => p.faiz) }, { ad: 'Vergi', renk: 3, v: k(p => p.vergi) }, ...(d.araTutar ? [{ ad: 'Ara ödeme', renk: 4, v: k(p => p.ek) }] : [])] });
    $('#kr-kv').innerHTML = kv([['Faiz', tl(s.faiz)], ['KKDF + BSMV', tl(s.vergi)], ['Peşin masraf', tl(s.masraf), 'tahsis ücreti, varsa BSMV’si ve sigorta'], ['Aylık gerçek maliyet', yz(s.aylik)], ['Reel yıllık maliyet', yz((1 + s.yillik) / (1 + d.enf / 100) - 1, 1), `%${n(d.enf, 1)} enflasyonla`], ['Bugünün parasıyla ödenen', tl(reelTop)], ...(d.araTutar ? [['Ara ödemenin kazancı', tl(b.odenen - s.odenen), `kredi ${b.plan.length - s.plan.length} ay erken biter`]] : [])]);
    chart($('#kr-bor'), { h: 280, xad: 'Ay', tam: true, y0: 0, fx: x => n(x, 0), fxt: x => n(x, 0) + '. ay', fy: x => n(x, 0), series: [{ ad: 'Kalan borç', renk: 1, alan: true, d: [[0, d.tutar], ...P.map(p => [p.ay, p.kalan * df(p.ay)])] }, ...(d.araTutar ? [{ ad: 'Ara ödeme olmasaydı', renk: 2, kesik: true, d: [[0, d.tutar], ...b.plan.map(p => [p.ay, p.kalan * df(p.ay)])] }] : [])] });
    const e = egriler[SON], t = Math.min(e.son, v0 + Math.max(30, Math.round(d.vade * 364 / 12))), sp = e.spot(t);
    $('#kr-dibs').innerHTML = `Devlet aynı vadeye (${tarih(t)}) yıllık bileşik <b>${yz(sp, 1)}</b> ile borçlanıyor, senin maliyetin <b>${yz(s.yillik, 1)}</b>. Aradaki <b>${n((s.yillik - sp) * 100, 1)} puan</b> kredi riski, vergi, masraf ve banka marjıdır. ${s.yillik > sp ? 'Kredi çekip aynı parayla DİBS almak bu yüzden zarar ettirir. Elinde nakit varsa borcu erken kapatmak, vergisiz ve risksiz biçimde bu orandan yatırım yapmak gibidir.' : 'Maliyetin devlet tahvili getirisinin altında kalıyor. Teklifte eksik girilmiş bir masraf olup olmadığını kontrol et.'}`;
    $('#kr-tab').innerHTML = `<thead><tr><th>Ay</th><th>Taksit</th><th>Anapara</th><th>Faiz</th><th>KKDF + BSMV</th>${d.araTutar ? '<th>Ara ödeme</th>' : ''}<th>Kalan borç</th><th>Bugünün parasıyla taksit</th></tr></thead><tbody>${P.map(p => `<tr><td>${p.ay}</td><td>${n(p.taksit)}</td><td>${n(p.ana)}</td><td>${n(p.faiz)}</td><td>${n(p.vergi)}</td>${d.araTutar ? `<td>${p.ek ? n(p.ek) : ''}</td>` : ''}<td>${n(p.kalan)}</td><td>${n(p.taksit / im ** p.ay)}</td></tr>`).join('')}</tbody>`;
    sakla();
  };
  bagla(root, d, ciz); ciz();
}
