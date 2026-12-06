# İdari sınır çizgilerinin 2026 karşılaştırması

Atlasta gösterilen 81 il ve 973 ilçenin sınır çizgileri, Harita Genel Müdürlüğünün (HGM) 2026 çizgi katmanlarıyla karşılaştırıldı. HGM ürün açıklaması bu veri için gösterim amaçlı, itibari sınırlar tanımlıyor. Hukuki sınırların teyidi için yetkili sınır kayıtları açık. Atlasta kullanılan çizimler bu araştırma turunda değiştirilmedi. [HGM ürün açıklaması](https://www.harita.gov.tr/urun/turkiye-mulki-idare-sinirlari/232) · [HGM 2026 dosyası](https://www.harita.gov.tr/uploads/files/products/turkiye-mulki-idare-sinirlari-2083.rar)

| Atlas çizgileri | Kayıt | 250 m içinde | 1 km içinde | 5 km içinde |
| --- | ---: | ---: | ---: | ---: |
| İl sınırları | 81 | %42,77 | %71,89 | %98,38 |
| İlçe sınırları | 973 | %36,21 | %70,80 | %98,92 |

Yüzdeler, atlasın çizim uzunluğunun ilgili mesafe içinde kalan payı. İl çizgilerinde en yakın HGM il veya ülke çizgisi, ilçe çizgilerinde de en yakın HGM ilçe, il veya ülke çizgisi kullanıldı. Ortak sınırlar, çevresi ölçülen her idari birim için hesaba girdi. Ölçüm atlasta başlayıp HGM çizgisine gider ve en yakın çizginin idari kimliğini eşleştirmez. Poligon örtüşmesi, sınırların hukuki statüsü ve farkların nedeni bu ölçümle belirlenemez.

1 km eşiğinde en düşük pay görülen il çizgileri Karaman (%33,59) ve Konya (%48,00). Aynı eşikte ilçe çizgilerinde en düşük değerler Antalya / İbradı (%14,25), Antalya / Gündoğmuş (%26,86), Aksaray / Sultanhanı (%28,61), Mersin / Mut (%28,97) ve Karaman / Ayrancı (%29,98). Bu kayıtlar, farkın nedenini yerel düzeyde incelemek için başlangıç noktalarıdır. [81 il ve 973 ilçenin sonuçları](sinir-karsilastirma.json)

## Yeniden üretim

Ölçümde sitenin üretilmiş il ve ilçe yolları ile HGM dosyasındaki çizgi katmanları kullanıldı. Atlas koordinatları ters Mercator dönüşümüyle coğrafi koordinatlara, ardından HGM’nin metre cinsinden Albers koordinat sistemine çevrildi. Her çizgi parçası en çok 250 metrelik aralıklara bölündü. Aralıkların orta noktalarının en yakın HGM çizgisine uzaklığı çizgi uzunluğuyla ağırlıklandırıldı. HGM arşivinin SHA-256 özeti `da8efe4dcbe47e5e8a8a34068e1e729832420634b519fab62303b86254471284`. [Karşılaştırma betiği](../tools/compare-admin.py)
