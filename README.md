# Türkiye Etnik Haritası — Kütüğe Göre İnteraktif Vektör Atlas

Türkiye’nin kütüğe dayalı tarihsel etnik dağılım haritasını etkileşimli olarak incelemek için **%100 saf vektör (`Path2D`) kartografi motoru** ile geliştirilmiş statik web uygulaması.

🌐 **Canlı Demo (GitHub Pages):** https://ataberkcemunal.github.io/turkiye-etnik-haritasi/

> **Sorumluluk Notu ve Kaynakça:** Bu depo yalnızca **etkileşimli web uygulamasını (yazılımı)** içerir; etnik dağılım verileri bu proje kapsamında üretilmemiştir.
> - **Etnik Harita Kaynağı:** [Reddit — r/MapPorn: Ethnic map of Turkey](https://www.reddit.com/r/MapPorn/comments/zdetyl/ethnic_map_of_turkey)
> - **81 İl (ADM1) ve 973 İlçe (ADM2) İdari Sınırları:** [geoBoundaries](https://www.geoboundaries.org/) (William & Mary geoLab — CC BY 4.0)

## Özellikler

- **%100 Saf Vektör Harita Motoru:** Hazır raster harita görseli kullanmaz; Türkiye kıyı şeritleri, adalar, komşu ülkeler (*Bulgaristan, Yunanistan, Gürcistan, Ermenistan, İran, Irak, Suriye, Kıbrıs*), **81 il ve 973 ilçe sınırı**, 14 ana akarsu, göller, enlem/boylam koordinat ağı ve 16 etnik grubun poligonları her yakınlaştırma düzeyinde net çizilir.
- **16 Topluluk İzolasyonu ve Çoklu Karşılaştırma:** Sol lejanttan herhangi bir topluluğu tek tıkla izole edebilir veya birden fazla topluluğu seçerek yan yana karşılaştırabilirsiniz. Nadir ve küçük yerleşimler **Küme Odak** moduyla parlak halka işaretçileriyle vurgulanır.
- **81 İl ve 973 İlçe Arama + Yerel Dağılım Analizi:** Üst arama çubuğunda herhangi bir ili, ilçeyi (*Midyat, Ovacık, Pülümür, Ardeşen, Hopa, Borçka, Pınarbaşı, Cihanbeyli, Harran, Siverek, Biga* vb.) veya topluluğu aradığınızda harita o bölgeye yakınlaşır ve çevresindeki harita renk dağılımını hesaplar.
- **8 Bölgesel Keşif Rotası:** *Doğu Karadeniz Mozaiği*, *Yukarı Fırat & Zaza Kuşağı*, *Mardin – Tur Abdin & Harran*, *Trakya & Güney Marmara*, *Uzunyayla & İç Anadolu*, *Hatay & Doğu Akdeniz*, *Doğu & Güneydoğu Anadolu* ve *Ege & Batı Anadolu* rotaları.
- **Açık / Koyu Çift Temalı Harita, Vektör Büyüteç (`L`) ve 2× PNG İndirme:** Tema değiştiğinde hem arayüz hem harita renkleri dönüşür; büyüteç doğrudan vektör çizer ve PNG dışa aktarım aracı kaynakça notuyla birlikte `2048px` genişliğinde çıktı üretir.

## Metodolojik Hatırlatma

- Harita güncel ikamet adreslerini değil, ailelerin tarihsel **nüfus kütüğü** kökenlerini yansıtır.
- Arayüzde gösterilen yüzdeler **nüfus oranı değil**, yalnızca haritanın boyalı görsel yüzey alanı oranıdır.

## Yerel Olarak Çalıştırma

Uygulama tamamen statik HTML, CSS ve JavaScript dosyalarından oluşur; hiçbir kurulum veya derleme adımı gerektirmez:

1. `index.html` dosyasını doğrudan tarayıcıda açabilirsiniz, **veya**
2. Proje klasöründe basit bir yerel sunucu başlatabilirsiniz:
   ```bash
   python -m http.server 8765
   ```
   Ardından tarayıcıda `http://127.0.0.1:8765` adresini açın.

## GitHub Pages ile Yayınlama

Bu proje doğrudan **GitHub Pages** üzerinde ücretsiz olarak yayınlanabilir (kök dizinde `.nojekyll` dosyası hazırdır):

1. Dosyaları GitHub’da bir depoya (`main` dalına) yükleyin.
2. Depo sayfasında **Settings → Pages** menüsüne gidin.
3. **Build and deployment → Source** altında **Deploy from a branch** seçin.
4. Dal olarak **`main`**, klasör olarak **`/ (root)`** seçip **Save** butonuna tıklayın.
5. 1–2 dakika içinde siteniz `https://<kullanici-adin>.github.io/<depo-adi>/` adresinde yayına alınır.

## Proje Yapısı

```text
turkiye-etnik-haritasi/
├── index.html          # Ana sayfa, lejant, bilgi paneli ve analiz/kaynakça modalı
├── css/
│   └── styles.css      # Açık arşiv & koyu atlas temaları, duyarlı tasarım
├── js/
│   ├── vectorMapData.js # 81 il, 973 ilçe, 16 etnik grup, akarsular ve komşu ülkeler (Path2D)
│   ├── maskData.js      # RLE sıkıştırılmış piksel sorgu maskesi ve Web Mercator kalibrasyonu
│   ├── data.js          # 16 topluluk profili, 8 bölgesel rota ve 81 il verileri
│   ├── mapEngine.js     # Vektör Canvas harita, büyüteç, katmanlar ve 2x PNG motoru
│   └── app.js           # Arama, filtreleme, sağ panel ve arayüz kontrolcüsü
├── .nojekyll           # GitHub Pages doğrudan statik yayın ayarı
├── .gitignore
└── README.md
```
