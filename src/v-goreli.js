import { chart, bars, zaman, figur, pano, n, yz, esc } from './chart.js';
import { $, ayar, dilim, durum, sakla, bagla } from './ui.js';
import { kay } from './kaynak.js';
import { V, PM, SON, v0, liste, tarih, yil, turAdi, GUNLER, fiyatlar, getiriler } from './veri.js';
import { IHALE } from './v-ihraclar.js';
import * as c from './calc.js'; import * as g from './goreli.js';
export const bp = (v, d = 0) => (v == null || !isFinite(v) ? '–' : `${Math.abs(v) < .5 * 10 ** -d ? '' : v > 0 ? '+' : '−'}${n(Math.abs(v), d)}`);
const kpi = l => `<div class="kpiler">${l.map(([a, b, x]) => `<div class="kpi"><span>${a}</span><b>${b}</b><small>${x}</small></div>`).join('')}</div>`;

/* ---- Bugünün eğrisi ve 12 aylık sapma geçmişi; ilk açılışta bir kez hesaplanır ---- */
let bellek;
export function analiz() {
  if (bellek) return bellek;
  const N = GUNLER.length - 1, uy = liste(SON).filter(k => ['sabit', 'iskontolu'].includes(k.tur) && k.y != null), G = V.gecmis.fiyat;
  const at = (k, i) => { const f = G[k.isin]; return f && i >= f[0] ? f[i - f[0] + 1] : null; };
  const kur = i => uy.filter(k => !k.kira && k.itfa - GUNLER[i] > 30).map(k => ({ k, P: i === N ? k.kirli : at(k, i), akim: g.akimYil(k, GUNLER[i]) })).filter(x => x.P);
  const E = g.enIyi(kur(N)), S = Object.fromEntries(uy.map(k => [k.isin, []])); let b = E.beta;
  for (let i = N; i >= 0; i--) { const s = kur(i); if (s.length < 10) break; const e = i === N ? E : g.oturt(s, E.tau, b); if (e.beta.every(isFinite)) b = e.beta; else continue;
    for (const k of uy) { const P = i === N ? k.kirli : at(k, i), t = GUNLER[i]; if (!P || k.itfa - t <= 30) continue; // fiyat farkı süreye bölünerek baz puana çevrilir
      const a = g.akimYil(k, t), m = e.fiyat(a); let D = 0; for (const [T, x] of a) D += T * x * Math.exp(-T * e.z(T)); S[k.isin].unshift([t, i === N ? g.sapma(k, P, t, e) : (m - P) / D * (1 + e.spot(D / m)) * 1e4]); } }
  const L = uy.filter(k => S[k.isin].length).map(k => { const s = S[k.isin].map(p => p[1]), o = s.reduce((a, x) => a + x, 0) / s.length, sd = Math.sqrt(s.reduce((a, x) => a + (x - o) ** 2, 0) / s.length), sp = s.at(-1); return { k, sp, ort: o, sd, gozlem: s.length, z: s.length >= 60 && sd > 1 ? (sp - o) / sd : null, model: k.y - sp / 1e4, seri: S[k.isin] }; });
  return bellek = { E, L, uy };
}
export const goreliBul = isin => analiz().L.find(x => x.k.isin === isin);

const SEK = [['deger', 'Ucuz / pahalı'], ['tasima', 'Taşıma ve kayma'], ['ihale', 'İhale primi']];
export default function (root, git, alt) {
  const d = durum('goreli', { sek: 'deger', kira: '', isin: '', ay: 3, fon: +PM.tlref.deger.toFixed(2) }), { E, L } = analiz(), TL = L.filter(x => !x.k.kira && x.k.kalan > 30), son = Math.max(...TL.map(x => x.k.kalan));
  const uz = [...TL].filter(x => x.z != null).sort((a, b) => b.z - a.z);
  root.innerHTML = `<header class="bas"><h1 id="gd-bas"></h1><p>Bütün sabit getirili tahvillere tek bir düzgün eğri oturtulur. Eğrinin üstünde getiri veren tahvil göreli olarak ucuz, altında kalan pahalıdır.</p></header>
  <div class="sekme" role="tablist">${SEK.map(([a, b]) => `<button role="tab" data-sek="${a}">${b}</button>`).join('')}</div><div id="gd-g" class="izgara"></div>`;
  const G = $('#gd-g'), C = { deger, tasima, ihale };
  const ac = s => { d.sek = s; sakla(); root.querySelectorAll('[data-sek]').forEach(b => b.setAttribute('aria-selected', b.dataset.sek === s)); G.oninput = G.onclick = null; G.innerHTML = ''; C[s](); };
  root.querySelector('.sekme').onclick = e => { const b = e.target.closest('[data-sek]'); if (b) ac(b.dataset.sek); };

  const baslik = s => { $('#gd-bas').textContent = s; };
  function deger() {
    baslik(`${uz[0].k.isin} kendi geçmişine göre en ucuz tahvil`);
    const lik = [...TL].sort((a, b) => b.sp - a.sp), uc = lik[0], pa = lik.at(-1);
    G.innerHTML = `${kpi([['Eğriye göre en ucuz', uc.k.isin, `${bp(uc.sp)} bp, itfa ${tarih(uc.k.itfa)}`], ['Eğriye göre en pahalı', pa.k.isin, `${bp(pa.sp)} bp, itfa ${tarih(pa.k.itfa)}`], ['Geçmişine göre en pahalı', uz.at(-1).k.isin, `z puanı ${bp(uz.at(-1).z, 1)}`], ['Ortalama sapma', `${n(E.hata, 0)} bp`, `${TL.length} tahvil ve bono, eğriye uzaklık`]])}
    ${figur('gd-egri', 'Tahviller eğrinin neresinde?', 'Yıllık bileşik getiri. Çizgi, her tahvilin kendi nakit akımına eğrinin biçtiği getiridir. Açmak için noktaya tıkla', kay('fiyat', '+Eğri hesaplanmıştır.'))}
    <div class="iki">${figur('gd-bar', 'Eğriden sapma', 'Baz puan, itfa sırasıyla. Yukarısı ucuz, aşağısı pahalı', kay('fiyat', '+Hesaplanmıştır.'))}${figur('gd-gec', 'Sapmanın geçmişi', '<span id="gd-gn"></span>', kay('fiyat', '+Hesaplanmıştır.'), '3A 6A 1Y')}</div>
    ${pano('Sıralama', '<div class="scroll uzun"><table class="siki tik" id="gd-tab"></table></div>', { not: 'z puanı: bugünkü sapmanın kendi 12 aylık ortalamasından kaç standart sapma uzakta olduğu. Artı değer geçmişine göre ucuz demektir. 60 günden kısa geçmişte yazılmaz', sag: dilim('gd-kira', [['', 'Tahvil ve bono'], ['k', 'Kira sertifikası']], d.kira), kaynak: kay('fiyat', '+Hesaplanmıştır.') })}
    ${pano('Bu sonuç nasıl okunmalı?', `<p class="metin">TCMB’nin günlük değerleri gösterge niteliğindedir ve kuponlu tahvillerin değeri, aynı günkü parça (strip) değerlerinin toplamına eşittir. Bu yüzden buradaki sapma, işlem gören iki fiyat arasındaki fark değil, bir vadenin çevresindeki vadelere göre ne kadar yukarıda ya da aşağıda değerlendiğidir. Kaynağı likidite, yeni ihraç baskısı, kupon büyüklüğü veya değerleme yöntemi olabilir. Sapma kapanmak zorunda değildir ve alım satım farkı düşülmemiştir. Gerçek işlem fiyatı için İhale primi sekmesine bak.</p>`)}`;
    const X = Array.from({ length: 90 }, (_, i) => .1 + (yil(son) - .1) * i / 89), sirali = [...TL].sort((a, b) => a.k.itfa - b.k.itfa);
    chart($('#gd-egri'), { h: 330, xad: 'Vadeye kalan yıl', x0: 0, fx: v => n(v, 0), fxt: v => n(v, 2) + ' yıl', fy: v => '%' + n(v, 1), sec: p => git('kiymet-' + p[2]), series: [{ ad: 'Oturtulan eğri', renk: 0, d: sirali.map(x => [yil(x.k.kalan), x.model * 100]) }, { ad: 'Ucuz', renk: 1, tip: 'nokta', d: TL.filter(x => x.sp >= 0).map(x => [yil(x.k.kalan), x.k.y * 100, x.k.isin]) }, { ad: 'Pahalı', renk: 2, tip: 'nokta', d: TL.filter(x => x.sp < 0).map(x => [yil(x.k.kalan), x.k.y * 100, x.k.isin]) }] });
    bars($('#gd-bar'), { h: 270, cats: sirali.map(x => tarih(x.k.itfa).slice(3)), tam: sirali.map(x => `${x.k.isin}, ${tarih(x.k.itfa)}`), fy: v => bp(v), stacks: [{ ad: 'Sapma, bp', renk: 1, eksi: 2, v: sirali.map(x => x.sp) }], etg: 66 });
    const gec = () => { const x = goreliBul(d.isin) ?? uz[0]; $('#gd-gn').textContent = `${x.k.isin}, baz puan. Ortalama ${bp(x.ort)}. Kesikli çizgi ortalama. Tablodan başka tahvil seçebilirsin`; zaman($('#gd-gec'), { h: 270, uc: true, varsayilan: '1Y', fy: v => bp(v), ref: [{ y: x.ort, ad: '' }], series: [{ ad: 'Eğriden sapma', renk: 1, d: x.seri }] }); };
    const tab = () => { const l = L.filter(x => x.k.kalan > 30 && (d.kira ? x.k.kira : !x.k.kira)).sort((a, b) => b.sp - a.sp), sec = goreliBul(d.isin) ?? uz[0]; $('#gd-tab').innerHTML = `<thead><tr><th>ISIN</th><th>İtfa</th><th>Bileşik</th><th>Eğri getirisi</th><th>Sapma (bp)</th><th>12 ay ort. (bp)</th><th>z puanı</th><th>Mod. süre</th><th>Geçmiş</th></tr></thead><tbody>${l.map(x => `<tr data-i="${esc(x.k.isin)}"${x === sec ? ' class="secili"' : ''}><td><a href="#kiymet-${esc(x.k.isin)}">${esc(x.k.isin)}</a></td><td>${tarih(x.k.itfa)}</td><td>${yz(x.k.y)}</td><td>${yz(x.model)}</td><td><span class="${x.sp > .5 ? 'arti' : x.sp < -.5 ? 'eksi' : 'sifir'}">${bp(x.sp)}</span></td><td>${n(x.ort, 0)}</td><td>${x.z == null ? '–' : n(x.z, 1)}</td><td>${n(x.k.r.mod)}</td><td><button type="button" class="dug" data-i="${esc(x.k.isin)}" aria-label="${esc(x.k.isin)} sapma geçmişini çiz">Çiz</button></td></tr>`).join('')}</tbody>`; };
    G.oninput = e => { if (e.target.name === 'gd-kira') { d.kira = e.target.value; sakla(); tab(); } };
    G.onclick = e => { const r = e.target.closest('tr[data-i]'); if (!r || e.target.closest('a')) return; d.isin = r.dataset.i; sakla(); gec(); G.querySelectorAll('#gd-tab tr').forEach(x => x.classList.toggle('secili', x === r)); if (e.target.closest('button')) $('#gd-gec').closest('.pan').scrollIntoView({ block: 'center', behavior: 'smooth' }); };
    gec(); tab();
  }

  function tasima() {
    G.innerHTML = `<div id="ta-k"></div><div class="tezgah"><form class="panel" onsubmit="return false"><h3>Varsayım</h3>${ayar('ta-ay', 'Elde tutma süresi', 1, 12, 1, d.ay, 'ay')}${ayar('ta-fon', 'Gecelik fonlama faizi', 5, 60, .25, d.fon, '%')}<p class="not">Fonlama, son TLREF ile başlar (%${n(PM.tlref.deger)}) ve her gün bileşiklenir. Eğrinin hiç değişmediği varsayılır.</p><p class="not"><b>Taşıma</b>, getiri aynı kalırsa kazanılan faizdir. <b>Kayma</b>, tahvil yaşlanıp eğrinin daha kısa noktasına gelince oluşan değer değişimidir.</p></form>
    <div class="sonuc">${figur('ta-bar', 'Fonlama düşüldükten sonra kalan', '', kay('fiyat', 'tlref', '+Hesaplanmıştır.'))}</div></div>
    ${pano('Vade vade', '<div class="scroll uzun"><table class="siki tik" id="ta-tab"></table></div>', { not: 'Dönem getirisi, vergi öncesi. Başabaş: süre sonunda getirinin, kaymadan sonraki düzeyine göre en çok ne kadar yükselebileceği (artı) ya da en az ne kadar düşmesi gerektiği (eksi)', kaynak: kay('fiyat', 'tlref', '+Hesaplanmıştır.') })}`;
    const ciz = () => {
      const h = Math.round(d.ay * 364 / 12), R = TL.filter(x => x.k.kalan > h + 91).map(x => ({ ...x, t: g.tasima(x.k, x.k.kirli, v0, E, h, d.fon) })).filter(x => x.t).sort((a, b) => a.k.itfa - b.k.itfa), en = [...R].sort((a, b) => b.t.net - a.t.net), kz = [...R].sort((a, b) => b.t.kayma - a.t.kayma);
      $('#ta-k').innerHTML = kpi([['En yüksek net getiri', yz(en[0].t.net), `${en[0].k.isin}, ${tarih(en[0].k.itfa)}`], ['En düşük net getiri', yz(en.at(-1).t.net), `${en.at(-1).k.isin}, ${tarih(en.at(-1).k.itfa)}`], ['Kaymadan en çok kazanan', yz(kz[0].t.kayma), `${kz[0].k.isin}, ${tarih(kz[0].k.itfa)}`], ['Fonlama maliyeti', yz(en[0].t.fonlama), `${d.ay} ay, gecelik %${n(d.fon)}`]]);
      baslik(en[0].t.net > 0 ? `${d.ay} ayda fonlamayı en çok ${en[0].k.isin} geçiyor` : `Eğri değişmezse ${d.ay} ayda hiçbir vade gecelik fonlamayı geçemiyor`);
      $('#ta-bar').closest('.pan').querySelector('h3').textContent = `${d.ay} ayda fonlama düşüldükten sonra kalan`;
      bars($('#ta-bar'), { h: 300, cats: R.map(x => tarih(x.k.itfa).slice(3)), tam: R.map(x => `${x.k.isin}, ${tarih(x.k.itfa)}`), fy: v => (v < 0 ? '−' : '') + '%' + n(Math.abs(v), 1), stacks: [{ ad: 'Taşıma eksi fonlama', renk: 1, v: R.map(x => (x.t.faiz - x.t.fonlama) * 100) }, { ad: 'Eğride kayma', renk: 3, v: R.map(x => x.t.kayma * 100) }], etg: 66 });
      $('#ta-tab').innerHTML = `<thead><tr><th>ISIN</th><th>İtfa</th><th>Bugünkü getiri</th><th>Süre sonu getiri</th><th>Taşıma</th><th>Kayma</th><th>Toplam</th><th>Fonlama sonrası</th><th>Başabaş (bp)</th></tr></thead><tbody>${R.map(({ k, t }) => `<tr data-git="kiymet-${esc(k.isin)}"><td><a href="#kiymet-${esc(k.isin)}">${esc(k.isin)}</a></td><td>${tarih(k.itfa)}</td><td>${yz(k.y)}</td><td>${yz(t.y1)}</td><td>${yz(t.faiz)}</td><td>${yz(t.kayma)}</td><td><b>${yz(t.toplam)}</b></td><td><span class="${t.net > 0 ? 'arti' : 'eksi'}">${t.net > 0 ? '+' : '−'}%${n(Math.abs(t.net) * 100)}</span></td><td>${n(t.basabas, 0)}</td></tr>`).join('')}</tbody>`;
    };
    bagla($('form', G), d, ciz); ciz();
  }

  function ihale() {
    const R = IHALE.filter(x => !/D$/.test(x.kod || '')).map(x => { const k = liste(SON).find(q => q.isin === x.isin); if (!k || !['sabit', 'iskontolu'].includes(k.tur) || !x.bilesik) return null; const t = c.gun(x.ihale), o = getiriler(x.isin).findLast(p => p[0] < t); return o && t - o[0] <= 7 ? { x, k, t, once: o[1], prim: (x.bilesik - o[1]) * 100, sonra: getiriler(x.isin).find(p => p[0] >= t + 7)?.[1] } : null; }).filter(Boolean).sort((a, b) => b.t - a.t);
    const o = R.reduce((s, r) => s + r.prim, 0) / R.length, art = R.filter(r => r.prim > 0).length;
    baslik(`Hazine ihalelerde ortalama ${n(o, 0)} baz puan ${o > 0 ? 'fazla' : 'az'} getiri verdi`);
    G.innerHTML = `${kpi([['Ortalama ihale primi', `${bp(o)} bp`, `${R.length} yeniden ihraç, son 12 ay`], ['Primli ihale', `${art} / ${R.length}`, 'yatırımcıya önceki günden yüksek getiri verdi'], ['En yüksek prim', `${bp([...R].sort((a, b) => b.prim - a.prim)[0].prim)} bp`, tarih([...R].sort((a, b) => b.prim - a.prim)[0].t)], ['Son ihale', `${bp(R[0].prim)} bp`, `${R[0].k.isin}, ${tarih(R[0].t)}`]])}
    ${figur('ip-bar', 'İhalede oluşan getiri, bir gün önceki değere göre', 'Baz puan. Yukarısı: ihaleden alan, bir gün önceki gösterge değere göre daha yüksek getiriyle aldı. O günkü piyasa hareketi de içindedir', kay('ihale', 'fiyat', '+Hesaplanmıştır.'))}
    ${pano('İhale ihale', `<div class="scroll uzun"><table class="siki tik"><thead><tr><th>İhale</th><th>ISIN</th><th>Kalan yıl</th><th>Önceki gün</th><th>İhale ortalaması</th><th>Prim (bp)</th><th>Bir hafta sonra</th><th>Teklif / kabul</th></tr></thead><tbody>${R.map(r => `<tr data-git="kiymet-${esc(r.k.isin)}"><td>${tarih(r.t)}</td><td><a href="#kiymet-${esc(r.k.isin)}">${esc(r.k.isin)}</a></td><td>${n(yil(r.k.itfa - r.t), 1)}</td><td>%${n(r.once)}</td><td>%${n(r.x.bilesik)}</td><td><span class="${r.prim > .5 ? 'arti' : r.prim < -.5 ? 'eksi' : 'sifir'}">${bp(r.prim)}</span></td><td>${r.sonra == null ? '–' : '%' + n(r.sonra)}</td><td>${n(r.x.teklif / r.x.kabul)}×</td></tr>`).join('')}</tbody></table></div>`, { not: 'İhale faizi gerçek işlem fiyatıdır; önceki gün sütunu TCMB’nin gösterge değerinden hesaplanır. Prim, ihale günündeki piyasa hareketini de içerir. Yalnız daha önce ihraç edilmiş tahvillerin yeniden ihraçları karşılaştırılabilir', kaynak: kay('ihale', 'fiyat') })}`;
    const s = [...R].reverse(); bars($('#ip-bar'), { h: 280, cats: s.map(r => tarih(r.t).slice(0, 5)), tam: s.map(r => `${r.k.isin}, ${tarih(r.t)}`), fy: v => bp(v), stacks: [{ ad: 'İhale primi, bp', renk: 1, eksi: 2, v: s.map(r => r.prim) }], etg: 60 });
  }
  ac(C[alt?.toLowerCase()] ? alt.toLowerCase() : C[d.sek] ? d.sek : 'deger');
}
