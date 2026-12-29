# Sabit getiri terminali

Türkiye'deki DİBS, bono ve kira sertifikalarını ISIN bazında incelemek ve öğrenmek için tarayıcıda çalışan terminal.

    npm install
    npm start        # derler, http://localhost:5173
    npm test         # hesap ve veri denetimleri
    npm run guncelle # resmi kaynaklardan son verileri çeker

`dist/index.html` tek dosyadır, çift tıklayınca da açılır.

## Veri

Bütün rakamlar resmi kaynaktan gelir. Kaynak listesi ve EVDS seri kodları uygulamadaki Kaynakça bölümündedir (`src/kaynak.js`).

| Dosya | İçerik | Kaynak |
|---|---|---|
| `data/tcmb/*.csv` | Günlük gösterge değerleri ve strip'ler | TCMB |
| `data/gecmis.json` | ISIN başına son 12 ayın günlük değeri | TCMB EVDS |
| `data/evds.json` | TLREF, fonlama, mevduat, kredi, TÜFE, beklenti, stok | TCMB EVDS |
| `data/ihale.json` | 2006'dan bugüne ihale arşivi | TCMB |
| `data/hazine.json` | Strateji, ihale ve doğrudan satış sonuçları, dış borçlanma | Hazine ve Maliye Bakanlığı |
| `data/politika.json` | Politika faizi, koridor, PPK takvimi, kart faizleri | TCMB |
| `data/beklenti.json` | Piyasa Katılımcıları Anketi, Enflasyon Raporu tahmini, mevduat bankaları bilançosu, bankacılıkta TL ve döviz ayrımı | TCMB |
| `data/haber.json` | PPK karar metinleri ve resmi duyurular | TCMB, Hazine, SPK |
| `data/dis.json` | Fed ve ECB para politikası duyuru başlıkları | Federal Reserve, ECB |
| `data/eurobond.json` | 2021 sonrası eurobond ve yurt dışı kira sertifikası ihraçları | Hazine ve Maliye Bakanlığı |
| `data/durum.json` | Her kaynağın son başarılı çekim günü | Güncelleme betikleri |
| `data/spk.json` | Onaylanan borçlanma aracı ihraç tavanları | SPK |

`npm run guncelle` hepsini yeniler. Python 3 ve `pip install xlrd pypdf` gerekir. Tek kaynak için: `python3 scripts/resmi.py spk`.

## Hesap esasları

364 günlük yıl, 182 (üç aylıkta 91) günlük kupon dönemi. Hazine'nin yayımladığı ihale bileşik faizlerinden ortalama fiyatı yaklaşık 0,02 TL içinde geri verir (`test/calc.test.mjs`). TÜFE'ye endekslilerde referans endeks Hazine yatırımcı kılavuzuna göre hesaplanır. Değişken faizlilerin gelecek kuponları varsayıma dayanır.

`src/calc.js` fiyat ve getiri, `src/model.js` faiz yolu, eğri, enflasyon ve ALM, `src/metin.js` PPK metin analizi, `src/kabuk.js` kayan şerit ve kenar menü, `src/tablo.js` tablo görünümü ve CSV, `src/chart.js` grafikler, `src/v-*.js` bölümlerdir.

`src/takvim.js` tatil ve ödeme günleri, `src/vergi.js` stopaj kararları, `src/guncel.js` veri gecikme uyarısı, `src/goreli.js` eğri oturtma ve taşıma, `src/portfoy.js` portföy, `src/risk.js` VaR ve vade vade DV01, `src/karne.js` ucuz/pahalı sinyalinin geçmiş sınaması, `src/eurobond.js` eurobond hesabıdır.

`src/v-ozet.js` açılış sayfası, `src/masa.js` TCMB rezerv ve likidite hesabı, `src/olay.js` PPK dosyası ve olay incelemesi, `src/gundem.js` takvim, `src/dosya.js` tarayıcıda Excel/CSV okuma, `src/v-dogrula.js` hesapların resmi sonuçlarla karşılaştırmasıdır.

`src/v-alm.js` ALM laboratuvarının faiz sekmesi, `src/v-alm-ek.js` likidite, döviz ve erken ödeme sekmeleri, `src/ihale.js` ihale dosyası, `src/olagandisi.js` olağandışı hareket kuralı, `src/v-rapor.js` A4 günlük rapordur (`#rapor`, geçmiş gün için `#rapor-YYYYAAGG`; özet arşivi `#ozet-YYYYAAGG`).

TCMB günlük değerleri izleyen günün valörüyle yayımlar. Kodda `SON` ve `v0` valör, `BU` veri günüdür: fiyat ve işlemiş faiz valörle, ekran ve olay karşılaştırmaları veri günüyle yapılır.

## Otomatik güncelleme ve uyarılar

`yayin.yml` hafta içi 16.47 ve 18.23'te veriyi çeker, dener, yayımlar. `nobet.yml` akşam kontrol eder: günün değerleri gelmediyse güncellemeyi bir kez yeniden başlatır, yine gelmezse uyarı açar. Uyarılar (`scripts/nobet.mjs`) `uyari` etiketli GitHub kaydıdır ve depo sahibine atanır; e-postayı GitHub gönderir, depoda adres tutulmaz. E-posta gelmesi için GitHub'da Settings, Notifications altında e-posta bildirimi açık olmalıdır. Deneme: Actions, “Güncelleme nöbeti”, Run workflow, `deneme`.

## Elle güncellenenler

Finansal İstikrar Raporu yayımlandıkça `src/v-alm-ek.js` içindeki `FIR` (sermaye yeterliliği ve net döviz pozisyonu) ve `src/kaynak.js` içindeki rapor kaydı yenilenir.

DİBS stopajı için yeni bir Cumhurbaşkanı Kararı çıkınca `src/vergi.js` içindeki `KARAR` listesine satır eklenir. Eklenmezse 31.12.2026 sonrası alımlarda genel oran (%10) kullanılır. 2027 sonrası dini bayramlar `src/takvim.js` içinde hesaplanan tarihlerdir.
