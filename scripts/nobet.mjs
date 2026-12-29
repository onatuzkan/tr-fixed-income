// Uyarılar: olağandışı piyasa hareketi ve aksayan güncelleme için GitHub kaydı (issue) açar. GitHub kaydı atanan kişiye e-postayla bildirir; depoda e-posta adresi tutulmaz.
// Kullanım: node scripts/nobet.mjs hareket | ilk | son | deneme   (önce npm run build)
import fs from 'node:fs';
const html = fs.readFileSync(new URL('../dist/index.html', import.meta.url), 'utf8'); globalThis.window = {}; (0, eval)(html.match(/<script>(window\.VERI=[\s\S]*?)<\/script>/)[1]);
const { BU, tarih, seri } = await import('../src/veri.js'), { olagandisi } = await import('../src/olagandisi.js'), { durumOku } = await import('../src/guncel.js'), { AKIS } = await import('../src/olay.js'), c = await import('../src/calc.js');
const [, , mod = 'hareket'] = process.argv, { GITHUB_REPOSITORY: DEPO, GITHUB_TOKEN: JETON, GITHUB_API_URL: API = 'https://api.github.com' } = process.env, KISI = DEPO?.split('/')[0], SITE = DEPO ? `https://${KISI}.github.io/${DEPO.split('/')[1]}/` : '';
const sayi = (x, k = 2) => x.toLocaleString('tr-TR', { minimumFractionDigits: k, maximumFractionDigits: k });
/** Bir günün uyarı metni; işaretli gösterge yoksa null. */
export function hareketMetni(t, l = olagandisi(t)) {
  if (!l.length) return null; const A = AKIS.filter(x => x.t === t).slice(0, 8);
  return { baslik: `Olağandışı hareket: ${tarih(t)}`, govde: [`${tarih(t)} gününde ${l.length} gösterge, son bir yılın olağan günlük hareketinin dışına çıktı.`, '', '| Gösterge | Değer | Değişim | Eşik |', '|---|---|---|---|', ...l.map(x => `| ${x.ad} | %${sayi(x.deger)} | ${x.fark > 0 ? '+' : '−'}${sayi(Math.abs(x.fark), 0)} bp | ${sayi(x.esik, 0)} bp |`), '', ...(A.length ? ['Aynı günün duyuruları:', ...A.map(x => `- ${x.kurum}: ${x.ad}`), ''] : []), `[Günün özeti](${SITE}#ozet-${c.iso(t).replaceAll('-', '')})`, '', 'Kural: günlük değişim, önceki 250 iş gününün yüzde 98’inden büyük ve en az 40 baz puan.'].join('\n') };
}
const iste = async (yol, secenek = {}) => { const r = await fetch(`${API}/repos/${DEPO}/${yol}`, { ...secenek, headers: { authorization: `Bearer ${JETON}`, accept: 'application/vnd.github+json', 'content-type': 'application/json' } }); if (!r.ok) throw new Error(`${yol.split('?')[0]}: ${r.status}`); return r.status === 204 ? null : r.json(); };
const kayitlar = async durum => (await iste(`issues?labels=uyari&state=${durum}&per_page=100`)).filter(x => !x.pull_request);
async function ac({ baslik, govde }) {
  if (!DEPO || !JETON) return console.log(`[deneme çıktısı]\n${baslik}\n\n${govde}`);
  if ((await kayitlar('all')).some(x => x.title === baslik)) return console.log('Zaten var:', baslik);
  const k = await iste('issues', { method: 'POST', body: JSON.stringify({ title: baslik, body: `${govde}\n\n@${KISI}`, labels: ['uyari'], assignees: [KISI] }) }); console.log('Açıldı:', k.html_url);
}
if (mod === 'hareket') {
  const tl = seri('tlref').at(-1)[0]; // TLREF bir gün geriden gelebilir; son günü ayrıca denetlenir
  const G = new Map([[BU, olagandisi(BU)]]); if (tl !== BU) G.set(tl, olagandisi(tl).filter(x => x.ad === 'TLREF')); let var_ = 0; for (const [t, l] of G) { const m = hareketMetni(t, l); if (m) { var_++; await ac(m); } } if (!var_) console.log(`${tarih(BU)}: olağandışı hareket yok`);
} else if (mod === 'deneme') { // son işaretli günün gerçek verisiyle örnek ileti
  const { GUNLER_O } = await import('../src/olagandisi.js'), g = GUNLER_O()[0], m = hareketMetni(g.t, g.l); await ac({ baslik: `Deneme uyarısı: ${tarih(g.t)} hareketi`, govde: `Bu bir denemedir. Gerçek uyarılar aşağıdaki biçimde gelir.\n\n${m.govde}` });
} else {
  const u = durumOku(), eski = u.yanitsiz.filter(x => !x.son || Date.now() / 864e5 - c.gun(x.son) >= 4);
  if (!u.gecikme && !eski.length) { console.log(`Güncel: ${tarih(BU)}`); if (DEPO && JETON) for (const k of (await kayitlar('open')).filter(x => x.title.startsWith('Güncelleme aksadı'))) { await iste(`issues/${k.number}/comments`, { method: 'POST', body: JSON.stringify({ body: `Düzeldi. Sitede ${tarih(BU)} verisi var.` }) }); await iste(`issues/${k.number}`, { method: 'PATCH', body: JSON.stringify({ state: 'closed' }) }); } }
  else if (mod === 'ilk') { console.log('Gecikme var, güncelleme yeniden başlatılıyor'); if (DEPO && JETON) await iste('actions/workflows/yayin.yml/dispatches', { method: 'POST', body: JSON.stringify({ ref: 'main' }) }); }
  else await ac({ baslik: `Güncelleme aksadı: ${tarih(u.beklenen)}`, govde: [...(u.gecikme ? [`Sitedeki fiyatlar ${tarih(BU)} gününe ait; ${tarih(u.beklenen)} değerleri gelmedi (${u.gecikme} iş günü gecikme). Güncelleme bir kez yeniden denendi.`] : []), ...(eski.length ? [`En az dört gündür yanıt vermeyen kaynak: ${eski.map(x => x.ad).join(', ')}.`] : []), '', `[Çalışma kayıtları](https://github.com/${DEPO}/actions/workflows/yayin.yml) · [Site](${SITE})`, '', 'Güncelleme düzelince bu kayıt kendiliğinden kapanır.'].join('\n') });
}
