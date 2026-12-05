# Türkiye Etnik Haritası — etkileşimli atlas

🌐 **Canlı sürüm (GitHub Pages):** https://ataberkcemunal.github.io/turkiye-etnik-haritasi/

Wikimedia Commons'taki **“Türkiye Etnik Haritası (kütüğe göre)”** görselinin ([Chepny, 2021, CC BY-SA 4.0](https://commons.wikimedia.org/wiki/File:Ethnic_Structure_of_Turkish_Repuclic.png)), 81 il ve 973 ilçe
sınırıyla eşleştirilmiş, eşit alanlı (km²) ölçümlerle incelenebilen etkileşimli sürümü. Bağımlılık ve derleme
adımı gerektirmeyen statik bir sayfadır.

> **Önemli:** Bu proje etnik dağılım verisi üretmez; tek bir kaynak görseli dijitalleştirir ve görselleştirir.
> Kaynak haritanın yazarı kaynak olarak Nisanyanmap.com'u ve köylülerin ifadelerini gösterir; ayrıntılı yöntem ve
> köy düzeyinde veri yayımlanmamıştır. “Kütüğe göre” ifadesi haritanın kendi başlığıdır ve doğrulanamaz. Gösterilen yüzdeler **boyalı yüzeyin payıdır, nüfus oranı değildir.**

## Özellikler

- 15 grubun kaynak haritadaki alanı, il ve ilçe bazında km² ve yüzde olarak (3580×1504 kayıpsız Wikimedia Commons kaynağından; kaynak lejantta 16. sırada bulunan “Diğer” kategorisi arayüzde yer almaz)
- Haritada bir ilçeye tıklayınca ilçenin, il seçince ilin poligon tabanlı alan dağılımı, **1965 Genel Nüfus Sayımı resmi anadil tablosu** ve **81 il / 683 ilçe etnografik araştırma notları** (DİE 1965, Andrews 1989/2002, Nişanyan Yeradları, KONDA 2006)
- Zenginleştirilmiş grup profilleri: alt gruplar/kollar, 1965 resmi anadil verileri, tarihsel yerleşme ve harita doğrulama notu + veriden hesaplanan en geniş iller/ilçeler ve kümeler
- Grup filtreleri, küme halkaları, keşif rotaları, büyüteç, katmanlar
- Arama: il, ilçe, plaka (`6` → Ankara), grup (alt grup adları dahil: `Çerkes`, `Hemşin`, `Nusayri`…) ve rota; Türkçe karakterlere duyarsız
- Ekrandaki görünümü PNG olarak indirme
- Açık/koyu tema (sistem tercihini izler), klavye ile kullanım, `prefers-reduced-motion` desteği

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

## Bilinen sınırlamalar

- **Tek kaynak:** Bütün etnik bilgi doğrulanamayan tek bir görselden gelir. Kaynak haritanın kendisindeki
  hatalar ya da tercihler (ör. Ermeni ve Hemşinlilerin tek renkte gösterilmesi, Zazaların ayrı grup olması)
  aynen yansır.
- **Çözünürlük:** Kaynak görsel Wikimedia Commons’taki özgün 3580×1504 kayıpsız kopyadır; bir piksel kabaca 0,35 km²’dir. Kaynakta küçük noktalarla gösterilen köyler yaklaşık konumdadır; tek köy ölçeğinden küçük ayrıntılar sınırlıdır.
- **Renk ayrıştırma:** Kaynak harita yarı saydam bir katmanın OSM altlığı (orman, kent, yazı) üzerine bindirilmesiyle üretildiğinden bazı tonlar kesişimlerde belirsizleşebilir. Küçük gruplar 4×–8× büyütmede tek tek gözle doğrulandı; büyük grupların sınırlarında piksel düzeyinde hata olabilir. Kaynak 3580×1504 görselde Çukurova ve Manavgat’ta yer alan 5 küçük gri (“Diğer”) işaret arayüzdeki 15 grup lejantına dahil edilmemiş (0 km²), ilgili il/ilçe notlarında belirtilmiştir.
- **Alan ≠ nüfus:** Kentlerdeki karma nüfus ve iç göç bu tür bir kırsal yerleşim haritasında görünmez; bu nedenle il ve ilçe panellerinde 1965 resmi anadil sayımı ve akademik etnografik notlar birlikte sunulur.

## Kaynaklar ve lisanslar

- Uygulama kodu: [MIT](LICENSE).
- Etnik harita: Chepny, [“Ethnic Structure of Turkish Republic”](https://commons.wikimedia.org/wiki/File:Ethnic_Structure_of_Turkish_Repuclic.png), Wikimedia Commons, 17 Kasım 2021 (3580×1504 PNG),
  [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/) (yazarın beyan ettiği kaynak: Nisanyanmap.com ve Türkiye’deki köylülerin ifadeleri). Aynı köy tabanlı haritanın bilinen daha eski sürümleri Haziran 2019’da **Metin Can Babahan** imzasıyla ve 24 Şubat 2020’de Facebook [Haritaları Seviyorum](https://www.facebook.com/haritalariseviyorum/posts/yeni-bir-g%C3%BCncelleme-ile-t%C3%BCrkiye-etnisite-haritas%C4%B1-harita-i%C3%A7in-martin-j-brabham-t/206106744110237/) sayfasında **Martin J. Brabham** adına paylaşılmıştır (2022’deki Reddit `r/MapPorn` paylaşımı yalnızca yeniden paylaşımdır). Bu projede yeniden sınıflandırılmış, gruplar bayrak/sembol renkleriyle yeniden renklendirilmiş, küçük
  gruplar elle düzeltilmiş, 0 km² alanlı “Diğer” kategorisi arayüzden çıkarılmış ve il/ilçe sınırlarıyla eşleştirilmiştir. Türetilmiş etnik veri (`js/generated/`,
  `data/renk-paleti.json`, `data/manuel-inceleme.json`, `data/uretilen-ozet.json`) ve kaynak görsel aynı lisansla,
  **CC BY-SA 4.0** altında paylaşılır.
- İl ve ilçe sınırları: [geoBoundaries](https://www.geoboundaries.org/) (CC BY 4.0, tam çözünürlükten topolojik sadeleştirme).
- Komşu ülke kıyıları, uluslararası sınır çizgileri ve göl/baraj poligonları: [Natural Earth 10m](https://www.naturalearthdata.com/) (Public Domain / CC0).
- Resmi anadil verileri ve akademik başvuru: Devlet İstatistik Enstitüsü (DİE / TÜİK), [24 Ekim 1965 Genel Nüfus Sayımı](https://en.wikipedia.org/wiki/1965_Turkish_census); P. A. Andrews (ed.), *Ethnic Groups in the Republic of Turkey*,
  Wiesbaden: Reichert, 1989 (ve 2002 Supplement); Sevan Nişanyan, [Nişanyan Yeradları (`nisanyanmap.com`)](https://www.nisanyanmap.com/); [KONDA, Toplumsal Yapı Araştırması (2006)](https://konda.com.tr/report/97/who-are-we-social-structure-survey); Fuat Dündar, *Türkiye Nüfus Sayımlarında Azınlıklar* (1999); Otto Jastrow, Anadolu *Kıltu (Qeltu)* Arapçası diyalektoloji çalışmaları.

## Proje yapısı

```
index.html, css/styles.css
js/data.js            15 grup profili (alt gruplar, 1965 sayımı, tarihçe, harita notu) ve rota tanımları
js/etnografya.js      81 il (1965 resmi anadil sayımı dahil) ve 683 ilçe etnografik araştırma katmanı
js/mapEngine.js       Canvas harita motoru
js/app.js             arayüz
js/generated/         tools/build-data.mjs çıktısı (elle düzenlemeyin)
data/                 altlık, il listesi, düzeltmeler, renk paleti, elle doğrulama kararları
tools/                veri hattı
test/                 node --test
```
