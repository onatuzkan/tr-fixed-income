import { pano, esc } from './chart.js';
import { $ } from './ui.js';
import { KAYNAK } from './kaynak.js';
import { kaynakDurumu } from './guncel.js'; import { SURE_SONU, GENEL } from './vergi.js'; import { KESIN } from './takvim.js';
import { V, SON, tarih, SON_TUFE, BU, VG } from './veri.js';
export default function (root, git, no) {
  root.innerHTML = `<header class="bas"><h1>Kaynakça</h1><p>Terminaldeki veriler ${KAYNAK.length} resmi kayda dayanır. Grafik ve tabloların altındaki köşeli parantezli numaralar bu listeye bağlanır.</p></header>
  ${pano('Veri kaynakları', `<div class="scroll"><table class="siki kay-tab"><thead><tr><th>No</th><th>Kurum</th><th>Kayıt</th><th>Nerede kullanılıyor</th><th>Sıklık</th><th>Son veri</th><th>Son güncelleme</th></tr></thead><tbody>${KAYNAK.map(k => `<tr id="K${k.no}"${'K' + k.no === no ? ' class="secili"' : ''}><td>[${k.no}]</td><td class="sar">${esc(k.kurum)}</td><td class="sar genis"><a href="${esc(k.url)}" target="_blank" rel="noopener">${esc(k.ad)}</a>${k.kod ? `<small>${k.kod.join(', ')}</small>` : ''}</td><td class="sar genis">${esc(k.kul)}</td><td>${k.sik}</td><td>${k.son}</td><td>${(s => `<span class="${s.s}">${s.t}</span>`)(kaynakDurumu(k.k))}</td></tr>`).join('')}</tbody></table></div>`, { not: 'EVDS kayıtlarında seri kodları altta yazar; kodu evds3.tcmb.gov.tr arama kutusuna yazarak aynı seriye ulaşabilirsin.' })}
  <div class="iki">${pano('Hesaplama yöntemi', `<dl class="yontem">
   <div><dt>Bileşik ve basit getiri</dt><dd>Yıl 364, kupon dönemi 182 gün (üç ayda bir ödeyenlerde 91). Hazine ihale sonuçlarındaki basit ve bileşik faizlerle aynı kural.</dd></div>
   <div><dt>Ödeme günü</dt><dd>Kupon veya itfa günü hafta sonuna ya da resmi tatile gelirse Hazine izleyen ilk iş günü öder. Fiyat ve getiri TCMB ile aynı biçimde kupon gününe göre hesaplanır; ödeme günleriyle getiri ayrıca gösterilir.</dd></div>
   <div><dt>Veri günü ve valör</dt><dd>TCMB gösterge değerlerini iş günü öğleden sonra, izleyen günün valörüyle açıklar. Ekrandaki “veri günü” açıklandığı gündür ve grafiklerde, duyuru ve ihale karşılaştırmalarında kullanılır. İşlemiş faiz, vadeye kalan gün ve getiri valöre göre hesaplanır.</dd></div>
   <div><dt>Spot eğri</dt><dd>TCMB’nin sabit kuponlu tahvillerin anapara ve kupon parçaları için açıkladığı değerler iskonto çarpanıdır; aradaki günler logaritmik doğrusal tamamlanır.</dd></div>
   <div><dt>2, 5, 8 yıl getirisi</dt><dd>O gün 100 fiyatla çıkarılacak aynı vadeli tahvilin getirisi (par getiri). Tek bir tahvile bağlı değildir. En uzun kıymetin vadesi dokuz yılın altında olduğu için 10 yıl gösterilmez.</dd></div>
   <div><dt>Göreli değer</dt><dd>Bütün sabit kuponlu ve iskontolu tahvillere dört katsayılı düzgün bir eğri (Svensson) süre ağırlıklı en küçük karelerle oturtulur. Sapma, tahvilin getirisi eksi aynı nakit akımına eğrinin biçtiği getiridir. Kira sertifikaları eğriye katılmaz, yalnız ölçülür.</dd></div>
   <div><dt>Sinyal karnesi</dt><dd>Her hafta yalnız o gün bilinen değerlerle eğri kurulur, vadesine 6 aydan çok kalan tahviller sapmaya ve z puanına göre üçe bölünür. En ucuz ve en pahalı üçte birin izleyen 30 ve 91 gündeki kupon dahil getirisi karşılaştırılır. Arındırılmış fark, aynı nakit akımının o günkü eğrilerle hesaplanan getirisini düşer.</dd></div>
   <div><dt>Portföy kazancı</dt><dd>Fiyat farkı artı alınan kuponlar, eksi alış tarihine göre stopaj. Fonlama, alış tutarının BIST TLREF endeksiyle her gün bileşiklenen maliyetidir; alınan kupon borcu azaltır.</dd></div>
   <div><dt>Portföy riski</dt><dd>Son 12 ayın günlük faiz, reel faiz ve fiyat hareketleri bugünkü portföye uygulanır; en kötü yüzde 5 ve yüzde 1’lik günün kaybı okunur. Vade vade DV01, nakit akışlarının bugünkü değer ve süre ağırlığıyla komşu iki vadeye paylaştırılmasıdır.</dd></div>
   <div><dt>Renkler</dt><dd>Bir tahvile ait getiri değişiminde renk fiyat etkisidir: getiri artışı kırmızı, düşüşü yeşil. Kayan şeritte ve piyasa göstergelerinde artış yeşildir.</dd></div>
   <div><dt>Taşıma ve kayma</dt><dd>Eğri ve tahvilin sapması aynı kalır, tahvil yaşlanır. Getiri sabitken kazanılan bölüm taşıma, eğride yer değiştirmeden gelen bölüm kaymadır. Fonlama gecelik faizin bileşiğidir.</dd></div>
   <div><dt>TÜFE’ye endeksli kıymet</dt><dd>Referans endeks, üç ve iki ay önceki TÜFE arasında gün ağırlıklı ara değerdir. Reel getiri, endeks oranına bölünmüş fiyattan hesaplanır.</dd></div>
   <div><dt>Dönem getirisi</dt><dd>Fiyat değişimi artı dönemde ödenen kuponlar. Kuponların yeniden yatırımı, komisyon ve vergi yok.</dd></div>
   <div><dt>Değişken faizli</dt><dd>Bilinen cari kupon sonrası dönemler TLREF varsayımıyla uzatılır, sonuç projeksiyondur.</dd></div>
   <div><dt>Faiz yolu ve eğri</dt><dd>Yol, TCMB anketindeki toplantı ve 12, 24 ay beklentilerinden geçer. Bugünkü getiri ile bu yolun ortalaması arasındaki fark vade primidir. İlerideki eğri, senaryodaki yola aynı primin eklenmesidir.</dd></div>
   <div><dt>Olasılık bantları</dt><dd>Faiz ve enflasyonda anketin geçmiş 12 aylık hatası, eğride son 12 ayın günlük kovaryansı kullanılır. Ürün getirileri 2.000 rastgele çekilişten gelir.</dd></div>
   <div><dt>Toplantı olasılığı</dt><dd>Anketin geçmişte yönü tutturma sayısı. Az gözlem için her sonuca bir gözlem eklenir.</dd></div>
   <div><dt>ALM</dt><dd>Mevduat bankalarının TL kalemleri, altı Basel şoku ve bugünkü spot eğri. Vade ve geçişkenlik varsayımdır. Faiz riski faizin yenilendiği aya, likidite itfa ayına bakar. Likidite sekmesi 30 günlük stresi ve vade açığını, Döviz sekmesi TCMB’nin TL ve döviz ayrımını, kur şokunu ve döviz faizi şokunu, Erken ödeme sekmesi kredilerin erken kapanmasını hesaplar.</dd></div>
   <div><dt>Olağandışı hareket</dt><dd>Sekiz vadenin par getirisi ve TLREF için, günlük değişim önceki 250 iş gününün yüzde 98’inden büyük ve en az 40 baz puansa gün işaretlenir. Günün özetindeki arşivde görünür, site sahibine GitHub üzerinden bildirilir.</dd></div>
   <div><dt>İhale dosyası</dt><dd>Kuyruk, kabul edilen en yüksek faiz eksi ortalamadır. Prim, ortalama faiz eksi aynı kıymetin önceki günkü getirisidir. Talep sözü, teklif / kabul oranı ve kuyruğun aynı tür ve benzer vadedeki önceki 12 ihale arasındaki yerinden çıkar.</dd></div>
   <div><dt>PPK metin tonu</dt><dd>Şahin ve güvercin ifade sayılarının farkı, toplamına bölünür. Karar cümleleri sayılmaz ve puan hiçbir tahmine girmez.</dd></div><div><dt>Net rezerv</dt><dd>TCMB analitik bilançosunda dış varlıklar eksi toplam döviz yükümlülükleri, günün döviz alış kuruyla dolara çevrilir. TCMB bu adla günlük rakam yayımlamaz. Swap ve vadeli hariç hali ay sonlarında, IMF standardındaki tablodan hesaplanır.</dd></div>
   <div><dt>Kısa faiz sinyali</dt><dd>3 ay getirisinin geceliğe çevrilip politika faizinden çıkarılmış hali, son 12 ayın ortancasından sapma olarak. Toplantı bazlı herkese açık swap fiyatı olmadığı için kaba bir ölçüdür.</dd></div>
   <div><dt>Olay incelemesi</dt><dd>Duyurudan önceki iş gününden sonraki iş gününe getiri değişimi. O iki günde olan her şeyi içerir, tek başına duyurunun etkisi değildir.</dd></div>
   <div><dt>Günün özeti</dt><dd>Cümleler sabit kurallarla veriden kurulur; yön tahmini ya da yapay zekâ yorumu içermez.</dd></div>
   <div><dt>Kendi bilançon</dt><dd>Yüklenen dosya yalnız tarayıcıda okunur ve orada saklanır. DİBS ile korunma hesabında alınan ya da satılan tahvil par değerdedir; karşılığı 6 ayda bir yenilenen TLREF’e endeksli tahvil ya da gecelik repodur.</dd></div>
  </dl>`)}
  ${pano('Kapsam ve sınırlar', `<ul class="liste">
   <li>TCMB değerleri gösterge niteliğindedir, işlem fiyatı değildir.</li>
   <li>Fiyat geçmişi ${tarih(VG[0])} ile ${tarih(BU)} arasını kapsar ve bugün itfa edilmemiş kıymetleri içerir.</li>
   <li>Son TÜFE ${SON_TUFE.ad} ayına aittir.</li>
   <li>Özel sektör tahvillerinin günlük fiyatları halka açık bir resmi dosyada yayımlanmadığı için yalnız stok ve SPK ihraç tavanları yer alır.</li>
   <li>Eurobondların günlük fiyatı ve CDS primi için ücretsiz resmi kaynak yoktur; ihraç primleri ve haftalık piyasa değeri kullanılır.</li>
   <li>TCMB arşivinde ihalenin sabit ya da değişken faizli olduğu ancak 2021’den beri tam ayrışır; ihale faizi grafiği bu yüzden 2021’de başlar.</li>
   <li>Beklentiler, ALM, senaryo ve kredi bölümlerindeki sonuçlar varsayımlara dayanır, veri değildir.</li>
   <li>Vade primi sabit alınır; gerçekte değişir. Enflasyon ve faiz şokları birbirinden bağımsız çekilir.</li>
   <li>DİBS stopajında oranı alış tarihi belirler. %0, ${SURE_SONU}’ya kadarki alımlar içindir; sonrasında yeni karar işlenene kadar %${GENEL} genel oran kullanılır.</li>
   <li>Dini bayramlar ${KESIN} sonrasında hicri takvim hesabıdır; ödeme günü bir gün oynayabilir. İdari izinler bilinmediği için hesaba girmez.</li><li>TÜFE açıklama günü resmi takvimden değil, “ayın üçü ya da sonraki ilk iş günü” kuralından hesaplanır.</li><li>Basın başlıkları kullanım koşulları nedeniyle kopyalanmaz; “Basında” bağlantısı haber aramasını açar.</li>
  </ul><p class="ozet">Veri ${tarih(V.evds.cekim)} günü çekildi. Fiyatların açıklandığı gün ${tarih(BU)}, valörü ${tarih(SON)}.</p>`)}</div>`;
  if (no) requestAnimationFrame(() => $('#' + no)?.scrollIntoView({ block: 'center' }));
}
