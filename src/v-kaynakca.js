import { pano, esc } from './chart.js';
import { $ } from './ui.js';
import { KAYNAK } from './kaynak.js';
import { V, SON, tarih, SON_TUFE, GUNLER } from './veri.js';
export default function (root, git, no) {
  root.innerHTML = `<header class="bas"><h1>Kaynakça</h1><p>Terminaldeki veriler ${KAYNAK.length} resmi kayda dayanır. Grafik ve tabloların altındaki köşeli parantezli numaralar bu listeye bağlanır.</p></header>
  ${pano('Veri kaynakları', `<div class="scroll"><table class="siki kay-tab"><thead><tr><th>No</th><th>Kurum</th><th>Kayıt</th><th>Nerede kullanılıyor</th><th>Sıklık</th><th>Son veri</th></tr></thead><tbody>${KAYNAK.map(k => `<tr id="K${k.no}"${'K' + k.no === no ? ' class="secili"' : ''}><td>[${k.no}]</td><td class="sar">${esc(k.kurum)}</td><td class="sar genis"><a href="${esc(k.url)}" target="_blank" rel="noopener">${esc(k.ad)}</a>${k.kod ? `<small>${k.kod.join(', ')}</small>` : ''}</td><td class="sar genis">${esc(k.kul)}</td><td>${k.sik}</td><td>${k.son}</td></tr>`).join('')}</tbody></table></div>`, { not: 'EVDS kayıtlarında seri kodları altta yazar; kodu evds3.tcmb.gov.tr arama kutusuna yazarak aynı seriye ulaşabilirsin.' })}
  <div class="iki">${pano('Hesaplama yöntemi', `<dl class="yontem">
   <div><dt>Bileşik ve basit getiri</dt><dd>Yıl 364, kupon dönemi 182 gün (üç ayda bir ödeyenlerde 91). Hazine ihale sonuçlarındaki basit ve bileşik faizlerle aynı kural.</dd></div>
   <div><dt>Spot eğri</dt><dd>TCMB’nin sabit kuponlu tahvillerin anapara ve kupon parçaları için açıkladığı değerler iskonto çarpanıdır; aradaki günler logaritmik doğrusal tamamlanır.</dd></div>
   <div><dt>2, 5, 8 yıl getirisi</dt><dd>O gün 100 fiyatla çıkarılacak aynı vadeli tahvilin getirisi (par getiri). Tek bir tahvile bağlı değildir. En uzun kıymetin vadesi dokuz yılın altında olduğu için 10 yıl gösterilmez.</dd></div>
   <div><dt>TÜFE’ye endeksli kıymet</dt><dd>Referans endeks, üç ve iki ay önceki TÜFE arasında gün ağırlıklı ara değerdir. Reel getiri, endeks oranına bölünmüş fiyattan hesaplanır.</dd></div>
   <div><dt>Dönem getirisi</dt><dd>Fiyat değişimi artı dönemde ödenen kuponlar. Kuponların yeniden yatırımı, komisyon ve vergi yok.</dd></div>
   <div><dt>Değişken faizli</dt><dd>Bilinen cari kupon sonrası dönemler TLREF varsayımıyla uzatılır, sonuç projeksiyondur.</dd></div>
   <div><dt>Faiz yolu ve eğri</dt><dd>Yol, TCMB anketindeki toplantı ve 12, 24 ay beklentilerinden geçer. Bugünkü getiri ile bu yolun ortalaması arasındaki fark vade primidir. İlerideki eğri, senaryodaki yola aynı primin eklenmesidir.</dd></div>
   <div><dt>Olasılık bantları</dt><dd>Faiz ve enflasyonda anketin geçmiş 12 aylık hatası, eğride son 12 ayın günlük kovaryansı kullanılır. Ürün getirileri 2.000 rastgele çekilişten gelir.</dd></div>
   <div><dt>Toplantı olasılığı</dt><dd>Anketin geçmişte yönü tutturma sayısı. Az gözlem için her sonuca bir gözlem eklenir.</dd></div>
   <div><dt>ALM</dt><dd>Mevduat bankalarının TL kalemleri, altı Basel şoku ve bugünkü spot eğri. Vade ve geçişkenlik varsayımdır.</dd></div>
   <div><dt>PPK metin tonu</dt><dd>Şahin ve güvercin ifade sayılarının farkı, toplamına bölünür. Karar cümleleri sayılmaz ve puan hiçbir tahmine girmez.</dd></div></dl>`)}
  ${pano('Kapsam ve sınırlar', `<ul class="liste">
   <li>TCMB değerleri gösterge niteliğindedir, işlem fiyatı değildir.</li>
   <li>Fiyat geçmişi ${tarih(GUNLER[0])} ile ${tarih(SON)} arasını kapsar ve bugün itfa edilmemiş kıymetleri içerir.</li>
   <li>Son TÜFE ${SON_TUFE.ad} ayına aittir.</li>
   <li>Özel sektör tahvillerinin günlük fiyatları halka açık bir resmi dosyada yayımlanmadığı için yalnız stok ve SPK ihraç tavanları yer alır.</li>
   <li>TCMB arşivinde ihalenin sabit ya da değişken faizli olduğu ancak 2021’den beri tam ayrışır; ihale faizi grafiği bu yüzden 2021’de başlar.</li>
   <li>Beklentiler, ALM, senaryo ve kredi bölümlerindeki sonuçlar varsayımlara dayanır, veri değildir.</li>
   <li>Vade primi sabit alınır; gerçekte değişir. Enflasyon ve faiz şokları birbirinden bağımsız çekilir.</li>
   <li>DİBS için %0 stopaj 31.12.2026’ya kadarki alımlar içindir. Sonraki alımların oranı yeni karara bağlıdır.</li></ul><p class="ozet">Veri ${tarih(V.evds.cekim)} günü çekildi. Fiyatların ait olduğu gün ${tarih(SON)}.</p>`)}</div>`;
  if (no) requestAnimationFrame(() => $('#' + no)?.scrollIntoView({ block: 'center' }));
}
