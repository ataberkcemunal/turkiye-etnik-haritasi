# Türkiye Etnik Haritası — etkileşimli atlas

🌐 **Canlı sürüm (GitHub Pages):** https://ataberkcemunal.github.io/turkiye-etnik-haritasi/

Hazırlayan: **Ataberk Cem Ünal** ([@ataberkcemunal](https://github.com/ataberkcemunal))

Wikimedia Commons'taki **“Türkiye Etnik Haritası (kütüğe göre)”** görselinin ([Chepny, 2021, CC BY-SA 4.0](https://commons.wikimedia.org/wiki/File:Ethnic_Structure_of_Turkish_Repuclic.png)), 81 il ve 973 ilçe
sınırıyla eşleştirilmiş, eşit alanlı (km²) ölçümlerle incelenebilen etkileşimli sürümü. Bağımlılık ve derleme
adımı gerektirmeyen statik bir sayfadır.

**Harita alanı** Chepny’nin kaynak görselindeki renklerin poligonlarla kesişiminden ölçülür. Görselin köy düzeyinde yöntem ve veri dökümü yayımlanmamıştır. “Kütüğe göre” ifadesi kaynak görselin başlığıdır ve doğrulanamamıştır. **Araştırma kayıtları** ayrı literatür, arşiv ve sayım kaynaklarına dayanır. Her bulguda dönem, kaynak konumu ve güven düzeyi bulunur.

## Özellikler

- 15 grubun kaynak haritadaki alanı, il ve ilçe bazında km² ve yüzde olarak (3580×1504 kayıpsız Wikimedia Commons kaynağından; kaynak lejantta 16. sırada bulunan “Diğer” kategorisi arayüzde yer almaz)
- İl ve ilçe çekmecelerinde boyalı alan dağılımı ve o birime ilişkin kaynaklı bulgular. 1965 anadil aktarımı yalnızca tarihsel il panelinde ayrı başlık altında yer alır.
- Harita lejantındaki kategoriler ve araştırmayla belgelenen diğer topluluklar için arama ve ayrı profiller. Kaynak haritada alan ölçümü olan renkler filtrelenebilir.
- **Veri & Yöntem** içinde 81 il ve 973 ilçeyi kapsayan dizin, kayıt durumu, literatür bulguları ve ortak kaynakça. Dizin kapsamı ve yerel kanıt sayıları ayrı gösterilir.
- Grup filtreleri, küme halkaları, katmanlar
- Arama: il, ilçe, plaka (`6` → Ankara), grup (alt grup adları dahil: `Çerkes`, `Hemşin`, `Nusayri`…); Türkçe karakterlere duyarsız
- PNG indirme. İl veya ilçe seçildiğinde çıktı o yere odaklanır ve yerel alan dağılımını, araştırma kayıtlarını ve kaynaklarını içerir. Seçim yoksa ekrandaki görünüm indirilir.
- Varsayılan açık tema, üst çubuktan seçilebilen ve kaydedilen koyu tema, klavye ile kullanım ve `prefers-reduced-motion` desteği

## Çalıştırma

```bash
python -m http.server 8000   # ya da herhangi bir statik sunucu
# http://localhost:8000
```

`index.html` dosyası `file://` ile de açılabilir.

## Veri hattı

Uygulamanın okuduğu `js/generated/*.js` dosyaları depoya dahildir; yeniden üretmek gerekmez.
Yeniden üretmek için kaynak görsel depodadır (`source/kaynak-harita.webp`, bkz. `source/KAYNAK.md`):

```bash
python tools/decode_source.py source/kaynak-harita.webp build/kaynak.ppm   # Pillow gerekir
node tools/build-data.mjs
node tools/build-research.mjs
node --test
```

| Adım | Dosya | Ne yapar |
| --- | --- | --- |
| İdari birimler | `tools/lib/admin.mjs` | geoBoundaries ilçe kayıtlarını düzeltir (`data/ilce-duzeltmeleri.json`), halkaları ilçelere atar, il sınırlarıyla çapraz denetler, il başına resmi ilçe sayısını doğrular |
| Kara sınırı | `tools/lib/geometry.mjs` → `unionOutline` | Kıyı çizgisini ilçe poligonlarının birleşiminden kurar (il/ilçe sınırlarıyla birebir örtüşür) |
| Sınıflandırma | `tools/lib/classify.mjs` | 3580×1504 kayıpsız kaynakta her pikseli Lab uzayı ve RGB kanal farkı kurallarıyla en yakın lejant tonuna atar (`data/renk-paleti.json`); sınır karışım tonlarını, yazı çizgilerini ve tek piksellik gürültüyü eler; boşlukları en yakın komşudan doldurur |
| Elle doğrulama | `tools/lib/curate.mjs` | Küçük gruplar (Rumlar, Arnavutlar, Boşnaklar, Romanlar, Süryaniler, Ulahlar) ve sınır vakaları 4×–8× büyütmede tek tek gözle doğrulanmıştır (`data/manuel-inceleme.json`) |
| Alan hesabı | `tools/build-data.mjs` | Web Mercator piksel alanını enleme göre (cos²) düzelterek km² hesaplar; toplam 779.401 km² (resmi 783.562 km², ~0,35 km²/piksel) |
| Çıktı | `js/generated/` | Grup poligonları, il/ilçe geometrisi, sınıf ve ilçe rasterleri (RLE), istatistikler; `data/uretilen-ozet.json` |

İnceleme araçları: `tools/review-sheet.mjs` (aday bileşen listesi) ve `tools/inceleme-paftasi.py` (8x pafta).

Logo: `node tools/build-logo.mjs` siluetini haritanın kara sınırından üretir ve `assets/logo.svg`, `assets/favicon.svg`,
`assets/apple-touch-icon.svg`, `assets/og-image.svg` dosyalarını ve `index.html` başlığındaki amblemi yazar. PNG'ler (`apple-touch-icon.png` 180 px,
`favicon-32.png`, `og-image.png` 1200×630) bu SVG'lerin tarayıcıda çizilmiş kopyalarıdır; SVG değişirse yeniden çevrilmelidir.

## Bilinen sınırlamalar

- **Harita kaynağı:** Boyalı alan tek bir görselden ölçülür. Bir rengin kapsamı görselin sınıflandırmasını izler. Ayrı topluluk profillerinde literatür ve kimlik konusundaki farklı sınıflandırmalar ele alınır.
- **Göller ve barajlar:** İdari alan, kaynak sınır poligonunun tamamını kapsar. Altlıkta işaretlenen göl ve barajlar boyalı kara alanı hesabından çıkarılır.
- **Çözünürlük:** Kaynak görsel Wikimedia Commons’taki özgün 3580×1504 kayıpsız kopyadır; bir piksel kabaca 0,35 km²’dir. Kaynakta küçük noktalarla gösterilen köyler yaklaşık konumdadır; tek köy ölçeğinden küçük ayrıntılar sınırlıdır.
- **Renk ayrıştırma:** Kaynak harita yarı saydam bir katmanın OSM altlığı (orman, kent, yazı) üzerine bindirilmesiyle üretildiğinden bazı tonlar kesişimlerde belirsizleşebilir. Küçük gruplar 4×–8× büyütmede tek tek gözle doğrulandı; büyük grupların sınırlarında piksel düzeyinde hata olabilir. Kaynak 3580×1504 görselde Çukurova ve Manavgat’ta yer alan 5 küçük gri (“Diğer”) işaret arayüzdeki 15 grup lejantına dahil edilmemiş (0 km²), ilgili il/ilçe notlarında belirtilmiştir.
- **Tarihsel veri:** 1965 tablosu sayımın dil kategorilerini iletir. Tarihsel idari sınırlar, bugünkü il veya ilçe sınırlarına geriye doğru uygulanmaz.
- **Araştırma kapsamı:** Yerel kanıt bekleyen kayıtlar ve kaynaklar arası çelişkiler raporlarda işaretlidir. [Araştırma dizini](research/README.md) · [Yöntem](research/YONTEM.md) · [Sonuç raporu](research/RAPOR.md) · [Kaynak taramasının sonuçları](research/YEDINCI-TUR.md).

## Kaynaklar ve lisanslar

- Uygulama kodu: [MIT](LICENSE).
- Etnik harita: Chepny, [“Ethnic Structure of Turkish Republic”](https://commons.wikimedia.org/wiki/File:Ethnic_Structure_of_Turkish_Repuclic.png), Wikimedia Commons, 17 Kasım 2021 (3580×1504 PNG),
  [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/) (yazarın beyan ettiği kaynak: Nisanyanmap.com ve Türkiye’deki köylülerin ifadeleri). Aynı köy tabanlı haritanın bilinen daha eski sürümleri Haziran 2019’da **Metin Can Babahan** imzasıyla ve 24 Şubat 2020’de Facebook [Haritaları Seviyorum](https://www.facebook.com/haritalariseviyorum/posts/yeni-bir-g%C3%BCncelleme-ile-t%C3%BCrkiye-etnisite-haritas%C4%B1-harita-i%C3%A7in-martin-j-brabham-t/206106744110237/) sayfasında **Martin J. Brabham** adına paylaşılmıştır (2022’deki Reddit `r/MapPorn` paylaşımı yalnızca yeniden paylaşımdır). Bu projede yeniden sınıflandırılmış, gruplar bayrak/sembol renkleriyle yeniden renklendirilmiş, küçük
  gruplar elle düzeltilmiş, 0 km² alanlı “Diğer” kategorisi arayüzden çıkarılmış ve il/ilçe sınırlarıyla eşleştirilmiştir. Türetilmiş etnik veri (`js/generated/`,
  `data/renk-paleti.json`, `data/manuel-inceleme.json`, `data/uretilen-ozet.json`) ve kaynak görsel aynı lisansla,
  **CC BY-SA 4.0** altında paylaşılır.
- İl ve ilçe sınırları: [geoBoundaries TUR ADM2 arşiv teslimi](https://github.com/wmgeolab/geoBoundaries/tree/9469f09/releaseData/gbOpen/TUR/ADM2) ile eşleşen 973 şekil adı. Arşiv metadatası kaynak olarak OpenStreetMap ve OSM Boundaries’i, lisans olarak ODbL 1.0’ı bildirir. Topolojik olarak sadeleştirilmiştir. [© OpenStreetMap katkıcıları](https://www.openstreetmap.org/copyright).
- Logo ve favicon: Türkiye silueti yukarıdaki geoBoundaries/OSM kökenli kara sınırından sadeleştirilmiştir; işaret, kırmızı karo içinde beyaz siluettir. Kırmızı (`#C8102E`) haritadaki grup renklerinden ayrıdır; işaret hiçbir bölgeyi ya da grubu temsil etmez.
- Komşu ülke kıyıları, uluslararası sınır çizgileri ve göl/baraj poligonları: [Natural Earth 10m](https://www.naturalearthdata.com/) (Public Domain / CC0).
- Dar ekranlarda ayrıntılı altlığın dışına uzanan kara ve kıyı çizimi: [Natural Earth 10m Land 5.1.2](https://github.com/nvkelso/natural-earth-vector/blob/v5.1.2/geojson/ne_10m_land.geojson) (Public Domain). `data/genis-altlik.json` dosyasını yenilemek için bu GeoJSON'u indirip `node tools/build-surrounding-land.mjs ne_10m_land.geojson` çalıştırılabilir.
- Sayım, saha ve arşiv çalışmalarının listesi [kaynakçada](research/KAYNAKLAR.md) yer alır. Bulguya özel sayfa, satır veya bölüm bilgileri [il raporlarında ve ilçelerin ayrı kayıtlarında](research/README.md) ve [topluluk profillerindedir](research/TOPLULUKLAR.md).

## Proje yapısı

```
index.html, css/styles.css
assets/               logo, favicon ve paylaşım görseli (tools/build-logo.mjs)
js/data.js            Kaynak harita kategorileri ve renkler
js/etnografya.js      Önceki il ve ilçe kayıtları. Karşılaştırma arşivi, arayüze yüklenmez.
js/mapEngine.js       Canvas harita motoru
js/app.js             arayüz
js/generated/         Harita ve araştırma üretim çıktıları (elle düzenlemeyin)
data/                 altlık, il listesi, düzeltmeler, renk paleti, elle doğrulama kararları
research/             kaynak ve bulgu kayıtları, kapsam, Markdown ve JSON raporları
docs/                 devir özeti (HANDOFF.md) ve eski çalışma günlüğü
tools/                veri hattı
test/                 node --test
```
