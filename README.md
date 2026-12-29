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
| `data/beklenti.json` | Piyasa Katılımcıları Anketi, Enflasyon Raporu tahmini, mevduat bankaları bilançosu | TCMB |
| `data/haber.json` | PPK karar metinleri ve resmi duyurular | TCMB, Hazine, SPK |
| `data/spk.json` | Onaylanan borçlanma aracı ihraç tavanları | SPK |

`npm run guncelle` hepsini yeniler. Python 3 ve `pip install xlrd pypdf` gerekir. Tek kaynak için: `python3 scripts/resmi.py spk`.

## Hesap esasları

364 günlük yıl, 182 (üç aylıkta 91) günlük kupon dönemi. Hazine'nin yayımladığı ihale bileşik faizlerinden ortalama fiyatı yaklaşık 0,02 TL içinde geri verir (`test/calc.test.mjs`). TÜFE'ye endekslilerde referans endeks Hazine yatırımcı kılavuzuna göre hesaplanır. Değişken faizlilerin gelecek kuponları varsayıma dayanır.

`src/calc.js` fiyat ve getiri, `src/model.js` faiz yolu, eğri, enflasyon ve ALM, `src/metin.js` PPK metin analizi, `src/kabuk.js` kayan şerit ve kenar menü, `src/tablo.js` tablo görünümü ve CSV, `src/chart.js` grafikler, `src/v-*.js` bölümlerdir.
