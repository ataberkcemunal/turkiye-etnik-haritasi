# Türkiye Etnik Haritası — etkileşimli atlas

🌐 **Canlı sürüm (GitHub Pages):** https://ataberkcemunal.github.io/turkiye-etnik-haritasi/

Wikimedia Commons'taki **“Türkiye Etnik Haritası (kütüğe göre)”** görselinin ([Chepny, 2021, CC BY-SA 4.0](https://commons.wikimedia.org/wiki/File:Ethnic_Structure_of_Turkish_Repuclic.png)), 81 il ve 973 ilçe
sınırıyla eşleştirilmiş, eşit alanlı (km²) ölçümlerle incelenebilen etkileşimli sürümü. Bağımlılık ve derleme
adımı gerektirmeyen statik bir sayfadır.

> **Önemli:** Bu proje etnik dağılım verisi üretmez; tek bir kaynak görseli dijitalleştirir ve görselleştirir.
> Kaynak haritanın yazarı kaynak olarak Nisanyanmap.com'u ve köylülerin ifadelerini gösterir; ayrıntılı yöntem ve
> köy düzeyinde veri yayımlanmamıştır. “Kütüğe göre” ifadesi haritanın kendi başlığıdır ve doğrulanamaz. Gösterilen yüzdeler **boyalı yüzeyin payıdır, nüfus oranı değildir.**

## Özellikler

- 15 grubun kaynak haritadaki alanı, il ve ilçe bazında km² ve yüzde olarak (kaynak lejantta 16. sırada bulunan “Diğer” kategorisi 0 km² olduğundan arayüzde yer almaz)
- Haritada bir ilçeye tıklayınca ilçenin, il seçince ilin poligon tabanlı alan dağılımı
- Grup profilleri: en geniş alan kapladığı iller/ilçeler, en büyük kümeler (tümü veriden hesaplanır)
- Grup filtreleri, küme halkaları, keşif rotaları, büyüteç, katmanlar
- Arama: il, ilçe, plaka (`6` → Ankara), grup ve rota; Türkçe karakterlere duyarsız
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
| Sınıflandırma | `tools/lib/classify.mjs` | Her pikseli Lab uzayında en yakın lejant tonuna atar (`data/renk-paleti.json`); sınır karışım tonlarını, yazı çizgilerini ve tek piksellik gürültüyü eler; boşlukları en yakın komşudan doldurur |
| Elle doğrulama | `tools/lib/curate.mjs` | En küçük grupların noktaları 8x büyütmede tek tek doğrulanmıştır (`data/manuel-inceleme.json`) |
| Alan hesabı | `tools/build-data.mjs` | Web Mercator piksel alanını enleme göre (cos²) düzelterek km² hesaplar; toplam 783.060 km² (resmi 783.562 km²) |
| Çıktı | `js/generated/` | Grup poligonları, il/ilçe geometrisi, sınıf ve ilçe rasterleri (RLE), istatistikler; `data/uretilen-ozet.json` |

İnceleme araçları: `tools/review-sheet.mjs` (aday bileşen listesi) ve `tools/inceleme-paftasi.py` (8x pafta).

## Bilinen sınırlamalar

- **Tek kaynak:** Bütün etnik bilgi doğrulanamayan tek bir görselden gelir. Kaynak haritanın kendisindeki
  hatalar ya da tercihler (ör. Ermeni ve Hemşinlilerin tek renkte gösterilmesi, Zazaların ayrı grup olması)
  aynen yansır.
- **Çözünürlük:** Kaynak görsel 2000×840 pikseldir; bir piksel kabaca 1–1,5 km²'dir. Kaynakta 3–5 piksellik
  noktalarla gösterilen köyler yaklaşık konumdadır; daha küçük ayrıntılar kaybolmuştur.
- **Renk ayrıştırma:** Kaynak harita yarı saydam bir katmanın altlık harita (orman, kent, yazı) üzerine
  bindirilmesiyle üretildiğinden bazı tonlar belirsizdir. Küçük gruplar elle doğrulandı, büyük grupların
  sınırlarında piksel düzeyinde hata olabilir. Kaynak lejanttaki “Diğer” (gri) grubuna ait doğrulanabilir alan bulunamadığından (0 km²) arayüzden çıkarılmış ve 15 grup gösterilmiştir; Ulah/Karakaçan
  için yalnızca bir nokta güvenilir bulundu.
- **Alan ≠ nüfus:** Kentlerdeki karma nüfus ve iç göç bu tür bir yerleşim haritasında görünmez.
- **Altlık:** Komşu ülke geometrisi kaba ölçeklidir; kara sınırlarında küçük boşluk/örtüşmeler görülebilir.

## Kaynaklar ve lisanslar

- Uygulama kodu: [MIT](LICENSE).
- Etnik harita: Chepny, [“Ethnic Structure of Turkish Republic”](https://commons.wikimedia.org/wiki/File:Ethnic_Structure_of_Turkish_Repuclic.png), Wikimedia Commons, 17 Kasım 2021,
  [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/) (yazarın beyan ettiği kaynak: Nisanyanmap.com ve Türkiye’deki köylülerin ifadeleri). Aynı köy tabanlı haritanın bilinen daha eski sürümleri Haziran 2019’da **Metin Can Babahan** imzasıyla ve 24 Şubat 2020’de Facebook [Haritaları Seviyorum](https://www.facebook.com/haritalariseviyorum/posts/yeni-bir-g%C3%BCncelleme-ile-t%C3%BCrkiye-etnisite-haritas%C4%B1-harita-i%C3%A7in-martin-j-brabham-t/206106744110237/) sayfasında **Martin J. Brabham** adına paylaşılmıştır (2022’deki Reddit `r/MapPorn` paylaşımı yalnızca yeniden paylaşımdır). Bu projede yeniden sınıflandırılmış, gruplar bayrak/sembol renkleriyle yeniden renklendirilmiş, küçük
  gruplar elle düzeltilmiş, 0 km² alanlı “Diğer” kategorisi arayüzden çıkarılmış ve il/ilçe sınırlarıyla eşleştirilmiştir. Türetilmiş etnik veri (`js/generated/`,
  `data/renk-paleti.json`, `data/manuel-inceleme.json`, `data/uretilen-ozet.json`) ve kaynak görsel aynı lisansla,
  **CC BY-SA 4.0** altında paylaşılır.
- İl ve ilçe sınırları: [geoBoundaries](https://www.geoboundaries.org/) (CC BY 4.0).
- Grup tanımları için genel başvuru: P. A. Andrews (ed.), *Ethnic Groups in the Republic of Turkey*,
  Wiesbaden: Reichert, 1989; nüfus ölçeği için [KONDA, Toplumsal Yapı Araştırması (2006)](https://konda.com.tr/report/97/who-are-we-social-structure-survey).

## Proje yapısı

```
index.html, css/styles.css
js/data.js            elle yazılan grup metinleri ve rota tanımları
js/mapEngine.js       Canvas harita motoru
js/app.js             arayüz
js/generated/         tools/build-data.mjs çıktısı (elle düzenlemeyin)
data/                 altlık, il listesi, düzeltmeler, renk paleti, elle doğrulama kararları
tools/                veri hattı
test/                 node --test
```
