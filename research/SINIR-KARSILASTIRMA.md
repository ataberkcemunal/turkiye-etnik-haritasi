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

## Altıncı turda incelenen idari belgeler

| Yer | Belge bulgusu | Kaynak |
| --- | --- | --- |
| Antalya / İbradı ve Gündoğmuş | 3644 sayılı Kanun’un 1. maddesinin 13. bendi, İbradı’nın kuruluşunda ilçe merkezini ve bağlı yerleşimler için bir listeyi belirliyor. 2019 tarihli plan açıklaması iki ilçenin idari geçmişini veriyor ve Şekil 10’da ilçe sınırlarını gösteriyor. | [3644 sayılı Kanun](https://www5.tbmm.gov.tr/tutanaklar/KANUNLAR_KARARLAR/kanuntbmmc073/kanuntbmmc073/kanuntbmmc07303644.pdf#page=1) · [Plan raporu, s. 14 / Şekil 10](https://webdosya.csb.gov.tr/db/antalya/duyurular/1_25000_plan_aciklama_raporu-20191002151627.pdf#page=15) |
| Aksaray / Sultanhanı | YSK’nin 802 sayılı kararı, 694 sayılı KHK’nin 202. maddesindeki kuruluş hükmünü aktarıyor. İlçe, Sultanhanı beldesi ve ek listedeki köyden oluşuyor. Kuruluş hükmü 25 Ağustos 2017’de yürürlüğe girmiş. | [YSK kararı, s. 1](https://www.ysk.gov.tr/doc/karar/dosya/6003/2017-802.pdf#page=1) |
| Karaman / Ayrancı | 3578 sayılı Kanun’un 2. maddesi Karaman’ın il olarak kurulmasını düzenliyor. Ayrancı ve bağlı yerleşimler (9) sayılı listede yer alıyor. | [3578 sayılı Kanun, ilgili liste](https://www5.tbmm.gov.tr/tutanaklar/KANUNLAR_KARARLAR/kanuntbmmc072/kanuntbmmc072/kanuntbmmc07203578.pdf#page=23) |

Kuruluş metinleri idari bağlılığı, plan raporu ise belirli bir tarihteki harita gösterimini belgeliyor. Sayısal ve yetkili sınır geometrisi ile bu ilçelerdeki farkların nedeni açık. Atlas çizgileri bu turda değiştirilmedi.

## Son kaynak taraması

TUCBS’nin İdari Birimler tanımlama belgesi ilçe alanı ve idari sınır için ayrı veri katmanları tanımlıyor. Belge veri şemasını gösteriyor. Tarım ve Orman Bakanlığının indekslenen TATUS dizininde ilçe sınırı katmanı listelendi. Hizmetin geometrisi bu çalışmadaki doğrudan erişim denemesinde alınamadı. [TUCBS katman tanımları](https://tucbs.gov.tr/wp-content/uploads/2025/05/TUCBS_IB-1.pdf#page=84) · [TATUS katman dizini](https://cbs1.tarimorman.gov.tr/server/rest/services/TATUS/FeatureServer/layers)

5442 sayılı İl İdaresi Kanunu’nun 2. maddesi idari sınır işlemlerinin usulünü, İçişleri Bakanlığının valilik teftiş rehberi ise sınır anlaşmazlığı dosyalarının kroki ve tutanaklarını açıklıyor. Bu araştırmada ulusal ölçekte karşılaştırmaya elverişli onaylı sınır geometrileri veya öncelikli ilçelerin eksiksiz tutanakları elde edilemedi. HGM uzaklık ölçümleri gösterim amaçlı coğrafi karşılaştırma olarak değerlendirildi. [5442 sayılı Kanun](https://www.icisleri.gov.tr/kurumlar/icisleri.gov.tr/IcSite/bilgiislem/egitimler/eicisleri_proje/proje_mevzuatlari/5442_il_idare_kanunu_eotoban.pdf#page=1) · [Valilik Teftiş Rehberi](https://www.icisleri.gov.tr/kurumlar/icisleri.gov.tr/IcSite/mulkiyeteftis/Teftis-Rehberleri/VALILIK-TEFTIS-REHBERI.pdf#page=69)
