# Eski çalışma günlüğü (arşiv)

> Bu dosya 2026-12-07'ye kadarki günlüktür; yeni kayıt eklenmez. Baştan sona okumayın, gerektiğinde arayın.
> Güncel durum: [HANDOFF.md](HANDOFF.md). Kurallar: [AGENTS.md](../AGENTS.md).

## 2026-12-05 — Kapsamlı inceleme ve düzeltmeler (dal: `duzeltmeler`)

**Değişiklikler**
- Veri hattı yeniden yazıldı (`tools/`): kaynak görsel Lab uzayında çok tonlu prototiplerle sınıflandırılıyor;
  sınır karışım tonları, yazı/sınır çizgileri ve gürültü eleniyor; küçük gruplar 8x büyütmede elle doğrulandı
  (`data/manuel-inceleme.json`). Eski hatalı sınıflar düzeltildi (ör. turuncu “Ulah” alanlarının neredeyse
  tamamı kırmızı–sarı sınır artefaktıydı; kırmızı içindeki zeytin tonlu noktalar Kafkas noktalarıydı).
- İlçe kayıtları düzeltildi: İngilizce/eksik adlar (Prince Islands → Adalar, Imbros → Gökçeada…), yanlış il
  atamaları (Anadolu yakası ilçeleri, Yumurtalık, Marmara, Doğankent), merkez ilçeler. 81 il / 973 ilçe ve
  il başına resmi ilçe sayıları testle doğrulanıyor.
- Kıyı çizgisi ilçe poligonlarının birleşiminden kuruluyor; il/ilçe sınırlarıyla birebir örtüşüyor.
- Alanlar eşit alanlı (km²) hesaplanıyor (toplam 783.060 km², resmi 783.562 km²). İl/ilçe bileşimleri
  merkezdeki dairesel örnekleme yerine poligon tabanlı.
- Harita motoru: yalnızca gerektiğinde çizim, poligon tabanlı il/ilçe seçimi ve vurgusu, enleme göre ölçek
  çubuğu, işaretçi olayları (dokunma/pinch), tek/çift tıklama ayrımı, klavyeyle kaydırma, görünümün PNG'si (toBlob).
- Arayüz: lejant satırları gerçek düğmeler, doğrusal çubuklar, ≤1 ondalık yüzde, km² gösterimi, sıralı arama
  (plaka, ilçe), değiştirici tuşlara duyarlı kısayollar, modal odak tuzağı, erişilebilir veri tablosu, erken
  tema betiği ve sistem teması, sistem yazı tipleri (Google Fonts kaldırıldı), `defer` betikler.
- Metinler temkinli ve kaynaklı hale getirildi; il listeleri, odak noktaları ve rota konumları veriden hesaplanıyor.
- Testler (`node --test`, 11 test), GitHub Actions, README, LICENSE (MIT, yalnızca kod), AGENTS.md eklendi.

**Doğrulama**
- `node --test`: 11/11 geçti. `node tools/build-data.mjs` iki kez çalıştırıldı, çıktı aynı.
- Tarayıcıda (masaüstü, koyu tema, 375 px mobil) konsol hatası yok; ilçe tıklama, arama (“6” → Ankara),
  grup filtresi (Türk halkları dahil), Veri & Yöntem penceresi, PNG dışa aktarma denendi.

**Açık sorunlar**
- Komşu ülke geometrisi kaba; kara sınırlarında küçük boşluklar görülebilir.
- Büyük grupların (Türk/Kürt/Zaza) sınırlarında piksel düzeyinde sınıflandırma hatası olabilir; yalnızca küçük
  gruplar tek tek doğrulandı.
- Gökçeada'daki küçük sarı-turuncu nokta belirsiz bırakıldı (Kürt olarak sınıflandı).
- Mobilde dokunma ile ilçe seçimi yalnızca masaüstü öykünmesinde denendi; gerçek cihazda denenmeli.

**Sonraki adım**
- `duzeltmeler` dalı GitHub'a gönderildi (2026-12-05); PR açılıp `main`'e birleştirilince Pages güncellenir.
- Gerçek mobil cihazda test; istenirse komşu ülkeler için daha ayrıntılı altlık.

## 2026-12-05 — Kaynak atfı Wikimedia Commons'a taşındı (dal: `kaynak-wikimedia`)

**Değişiklikler**
- Etnik harita kaynağı Reddit gönderisi yerine asıl eser olarak gösteriliyor: Chepny, “Ethnic Structure of
  Turkish Republic”, Wikimedia Commons, 17.11.2021, CC BY-SA 4.0. Yazarın beyan ettiği kaynak (Nisanyanmap.com,
  köylülerin ifadeleri) arayüze ve README'ye eklendi. Reddit gönderisinin aynı görselin küçültülmüş
  yeniden paylaşımı olduğu karşılaştırmayla doğrulandı.
- Lisans: türetilmiş etnik veri ve kaynak görsel CC BY-SA 4.0 olarak belirtildi (LICENSE, README, arayüz,
  PNG çıktısı). Kod MIT olarak kaldı.
- Kaynak görsel depoya eklendi (`source/kaynak-harita.webp`, `source/KAYNAK.md`); CI artık veriyi yeniden
  üretip depodakiyle karşılaştırıyor.

**Açık sorunlar / sonraki adım**
- Commons'taki asıl dosya 3580×1504 (bizim kopya 2000×840). Daha yüksek çözünürlükten yeniden türetmek
  doğruluğu artırabilir, ancak elle doğrulama koordinatları ve eşikler yeniden ayarlanmalıdır.

## 2026-12-05 — "Türkler" adı ve harita dışının sınırlanması (dal: `kaynak-wikimedia`)

**Değişiklikler**
- 1 numaralı grubun adı "Türk halkları" yerine "Türkler" (`js/data.js`, `data/renk-paleti.json`, yeniden üretilen `data/uretilen-ozet.json`).
- Harita motoru görünümü komşu ülke altlığının kapsadığı kutunun (yaklaşık 18°D–49°K) içinde tutuyor; önceden
  bu kutunun dışına kaydırılınca boş alan deniz rengiyle görünüyordu. Kutu görünümden küçükse (ör. dar dikey ekran)
  ortalanıyor ve dışı nötr zeminle boyanıyor.

**Doğrulama:** `node --test` 11/11; 1900×950 görünümde en uç kaydırmalarda deniz renkli boşluk kalmadığı tarayıcıda denendi.

**Açık:** grup renkleri için iki öneri (A: kaynağa yakın, çakışmalar giderilmiş; B: dil ailelerine göre) kullanıcı onayı bekliyor.

## 2026-12-05 — Bayrak/sembol renkleri (dal: `kaynak-wikimedia`)

**Değişiklikler**
- Kullanıcı isteğiyle grup renkleri bayrak ya da yaygın sembol renklerine göre yeniden seçildi (`js/data.js`):
  Türkler kırmızı, Kürtler yeşil, Araplar siyah (Pan-Arap), Zazalar sarı, Kuzey Kafkas koyu yeşil (Çerkes),
  Gürcüler açık gül (beyaz-kırmızı), Lazlar turkuaz, Ermeniler/Hemşinliler turuncu, Rumlar Yunan mavisi,
  Arnavutlar koyu bordo (kırmızı-siyah), Boşnaklar lacivert, Romanlar açık yeşil, Pomaklar mor, Süryaniler açık mavi,
  Ulahlar altın, Diğer gri. Yaygın bayrağı olmayan gruplarda renk ayırt edicilik için seçildi.
- Arayüz metni, README ve LICENSE (CC BY-SA "değişiklikleri belirt") renklerin kaynaktan farklı olduğunu söylüyor.
  Sınıflandırmada kullanılan kaynak renkleri (`data/renk-paleti.json`) değişmedi; üretilen veri aynı.

**Doğrulama:** `node --test` 11/11; açık ve koyu temada tarayıcıda bakıldı. En yakın renk çifti Zazalar~Ulahlar
(ΔE 22, coğrafi olarak uzak); komşu gruplar arasında ΔE ≥ 54.

**Açık:** koyu temada Arap siyahı arka plana yakın; tema başına renk gerekirse eklenebilir.

## 2026-12-05 — `kaynak-wikimedia` birleştirmesi, tam kaynak izi ve “Diğer” grubunun kaldırılması

**Değişiklikler**
- Açık PR #2 (`kaynak-wikimedia`: Wikimedia Commons / Chepny CC BY-SA 4.0, “Türkler” adı, bayrak/sembol renkleri, sınırlı kaydırma, akarsu katmanının kaldırılması, `source/kaynak-harita.webp` ve yeniden üretilebilirlik CI işi) `main` dalına birleştirildi.
- Kaynak geçmişi daha derin araştırılarak doğrulandı: Wikimedia Commons (`Chepny`, 17.11.2021, CC BY-SA 4.0, Nisanyanmap.com + köy ifadeleri) atfına ek olarak haritanın bilinen daha eski sürümleri (Haziran 2019 **Metin Can Babahan** filigranlı ilk sürüm; 24 Şubat 2020 Facebook **Haritaları Seviyorum** / **Martin J. Brabham**) arayüz, `source/KAYNAK.md` ve `README.md` içine işlendi.
- Haritada 0 km² olan 16. grup **“Diğer”** arayüzden (`js/data.js`, `index.html`, lejant, arama, analiz tablosu) kaldırıldı; lejant 15 grup olarak sadeleştirildi (`data/renk-paleti.json` ve `data/manuel-inceleme.json` içindeki gri artefakt eleme kuralı korundu).
- `test/veri.test.mjs`, 15 aktif grubun `km2 > 0` olmasını ve gizlenen 16. sınıfın `0 km²` olmasını doğrulayacak şekilde güncellendi.

**Doğrulama**
- `python tools/decode_source.py source/kaynak-harita.webp build/kaynak.ppm && node tools/build-data.mjs` çalıştırıldı ve `git diff --exit-code -- js/generated data/uretilen-ozet.json` sıfır farkla geçti.
- `node --test`: 11/11 geçti; tüm `.js` / `.mjs` dosyaları `node --check` ile doğrulandı.
- GitHub Pages canlı sürümü masaüstü ve 375 px mobil görünümde doğrulandı (0 konsol hatası).

## 2026-12-05 — 3580×1504 kayıpsız kaynak yükseltmesi, 81 il / 683 ilçe etnografik araştırması ve 1965 resmi sayımı katmanı

**Değişiklikler**
- **Kayıpsız 3580×1504 Wikimedia Commons kaynağı (`source/kaynak-harita.webp`):** Önceki 2000×840 bulanık WebP yerine Wikimedia Commons'taki özgün 3580×1504 PNG (`File:Ethnic_Structure_of_Turkish_Repuclic.png`) kayıpsız WebP'ye dönüştürülerek yerleştirildi (geometrik hizalama farkı `(0, 0)`). `tools/lib/classify.mjs` RGB kanal farkı kurallarıyla, `tools/lib/curate.mjs` ve `tools/build-data.mjs` 3580×1504 ölçeğiyle, `data/renk-paleti.json` kayıpsız RGB prototipleriyle ve `data/manuel-inceleme.json` 4× pafta gözle doğrulamasıyla güncellendi (`0` uyarı). `tools/review-sheet.mjs` boyutları `build/kaynak.ppm`'den okur hale getirildi.
- **Giderilen sınıflandırma hataları ve kurtarılan yerleşimler:**
  - Temizlenen sahte noktalar: Trabzon/Maçka, Gümüşhane, Antalya/Muratpaşa, Samsun/Terme–Asarcık, Balıkesir/Gönen ve Van/Hakkâri/Iğdır sınır gölgesi sahte `Araplar`; Düzce/Yığılca, Balıkesir/Gönen ve İstanbul/Silivri sahte `Kürtler`; Giresun/Çanakçı sahte `Pomaklar`; Samsun/Bafra ve 50 siyah yazı artefaktı sahte `Arnavutlar`; Rize/İkizdere sahte `Boşnaklar`; İstanbul/Bakırköy deniz artefaktı `Ermeniler/Hemşinliler`.
  - Kurtarılan gerçek topluluklar: `Rumlar/Yunanlar` (6 → 25 küme, 705 km²; Gökçeada, Silivri/Çatalca, Kuşadası/Germencik, Bodrum, Muratpaşa, Trabzon/Maçka vb.), `Ermeniler/Hemşinliler` (4 → 32 küme, 2.755 km²; Hatay/Samandağ Vakıflı, Hopa–Kemalpaşa–Borçka Doğu Hemşinlileri, Düzce/Akçakoca ve Sakarya Hemşinlileri, Kastamonu/Taşköprü, Yozgat/Sarıkaya), `Arnavutlar` (9 → 37 küme, 344 km²), `Boşnaklar` (34 → 50 küme, 870 km²), `Çingeneler/Romanlar` (10 → 40 küme, 407 km²; Roman, Dom, Lom/Poşa), `Süryaniler` (13 → 15 küme, 602 km²; Adıyaman/Gerger), `Ulahlar/Karakaçanlar` (1 → 4 küme, 29 km²; Havsa + Tekirdağ Şarköy/Süleymanpaşa), `Kuzey Kafkas` (5.997 → 8.282 km²), `Gürcüler` (3.037 → 4.054 km², Ordu 99 → 436 km²), `Araplar` (Kilis/Elbeyli kurtarıldı).
- **Akademik araştırma ve 1965 resmi sayımı katmanı (`js/data.js`, `js/etnografya.js`, `js/app.js`, `index.html`):**
  - 15 etnik grubun tamamına `subgroups`, `census1965`, `history` ve `mapNote` alanları eklendi; arama kutusu artık alt grup adlarını da (`Çerkes`, `Hemşin`, `Nusayri`, `Mhallami`, `Tatar`, `Dom`, `Lom`…) eşleştirir.
  - 81 ilin tamamı için DİE 24 Ekim 1965 Genel Nüfus Sayımı resmi anadil tabloları (1989–1999 arası ayrılan 14 yeni ilde ana il bağlamı ve ayrılma notuyla), tarihsel/etnografik özetler ve kaynak harita doğrulama notları (ör. Gümüşhane/Torul Lazlar ve Hatay/Dörtyol Gürcüler uyuşmazlıkları ile metropollerdeki alan ≠ nüfus farkı) eklendi.
  - 81 ilin tamamına yayılan 683 ilçe için tekil ilçe etnografik notları (kalan 290 homojen kırsal ilçe için il bağlamı yedeğiyle birlikte) oluşturuldu.
- **Arayüz, tema ve harita motoru düzeltmeleri (`js/mapEngine.js`, `js/app.js`, `css/styles.css`):**
  - `js/mapEngine.js` içindeki `resize()` metodu aşırı ekran boyutu geçişlerinde (375×812 ↔ 1440×900) ölçeği `[minScale, maxScale]` aralığına sıkıştırıp merkezi koruyacak şekilde düzeltildi (boş/kaymış tuval hatası giderildi).
  - Koyu temada `Araplar` için daha yüksek kontrastlı `#56606E` (`darkColor`) desteği hem harita motoruna hem arayüz örneklerine/çubuklarına eklendi; koyu tema renk noktalarına ince kenarlık eklendi.
  - Mobil (`<= 860px` ve `<= 600px`) üst çubuğu 375 px genişlikte yatay taşma olmayacak şekilde iki satırlı kompakt düzene geçirildi (`scrollWidth <= innerWidth`).
- **Testler (`test/veri.test.mjs`):** 13 test (kayıpsız 3580×1504 regresyon kontrolleri + 81 il / 683 ilçe `ETNOGRAFYA` doğrulaması dahil).

**Doğrulama**
- `python tools/decode_source.py source/kaynak-harita.webp build/kaynak.ppm && node tools/build-data.mjs` iki kez çalıştırılıp determinizm doğrulandı.
- `node --check` tüm `.js` / `.mjs` dosyalarında, `node --test` tüm testlerde geçti.
- GitHub Actions (`test`, `reproducible-data`), GitHub Pages yayını ve canlı site (1440×900 açık/koyu + 375×812 mobil + 375→1440 yeniden boyutlandırma) doğrulandı.

## 2026-12-05 — Topolojik yüksek çözünürlüklü il/ilçe sınırları, boşluksuz komşu altlığı ve gerçek Natural Earth 10m göl/barajlar

**Değişiklikler**
- **Gerçek göl ve baraj poligonları (`data/basemap.json`):** Eski `extraLakes` içindeki 9 adet 4–6 köşeli kaba dikdörtgen/yamuk (Atatürk Barajı, Keban Barajı, Hazar Gölü, İznik, Sapanca, Manyas, Uluabat, Bafa, Çıldır) tamamen kaldırıldı (`extraLakes: []`) ve yerine Natural Earth 10m (Kamu Malı) verisinden **43 gerçek Türkiye gölü ve baraj gölü** (Keban 273 nokta, Van 243 nokta, Atatürk 120 nokta, Tuz 75 nokta, Karakaya 61 nokta, Beyşehir, Eğirdir, Hirfanlı, İznik, Uluabat, Manyas, Bafa, Çıldır, Hazar, Sapanca vb.) ile 110 komşu göl eklendi.
- **Boşluksuz komşu ülke kara sınırları (`data/basemap.json`):** Eski 30–43 noktalık kaba komşu ülke çizimi Natural Earth 10m çözülmüş kara kütleleriyle (91 kara/ada poligonu, 10.644 nokta; Kıbrıs, Girit ve tüm Ege adaları dahil) değiştirildi. Türkiye’nin Trakya (Rezovo–Enez) ve Anadolu (Sarp–Yayladağı) kara sınırları doğrudan geoBoundaries sınır yaylarıyla birleştirilerek Hatay–Suriye ve diğer 7 kara sınırındaki deniz rengi boşluklar tamamen giderildi.
- **Topolojik ilçe/il sınırları ve kesin projeksiyon (`data/basemap.json`, `tools/build-data.mjs`):** Tam çözünürlüklü geoBoundaries TUR ADM2 (575.143 nokta) ortak yaylar üzerinden topolojik olarak sadeleştirildi (`3.062` ortak yay, `0,01` hassasiyet / 2 ondalık; ilçe başına ortalama 92 nokta). 81 il sınırı ve kıyı çizgisi (`51` temiz kara halkası) doğrudan bu ortak kenarlardan türetildiğinden yüksek yakınlaştırmada (`%1400`) çift çizgi veya üçgen yarık oluşmuyor. `tools/build-data.mjs` içindeki `PROJ` katsayıları altlıkla birebir örtüşecek şekilde güncellendi (`ax: 51.936551`, `bx: -1316.074890`, `cy: -52.027192`, `dy: 2422.620879`).
- **Testler ve belgeler (`test/veri.test.mjs`, `index.html`, `README.md`):** Gerçek göller ve yüksek çözünürlüklü komşular için yeni birim testi eklendi (14/14); Natural Earth 10m kaynağı ve yöntem güncellendi.

**Doğrulama**
- `node tools/build-data.mjs` iki kez çalıştırılıp sıfır uyarı ve birebir determinizm doğrulandı; `node --test` 14/14 geçti.
- GitHub Actions (`test`, `reproducible-data`), GitHub Pages yayını ve canlı sitede Hatay (`%1400`) ve Elazığ/Keban/Atatürk (`%400`) yakınlaştırmaları doğrulandı.

## 2026-12-05 — Veri & Yöntem araştırma dizini, 11 maddelik kaynakça ve anasayfa kaynak düzenlemesi

**Değişiklikler**
- **Anasayfa kaynak alanı (`index.html`, `css/styles.css`):** Sol lejant altındaki kaynak özeti 3 düzenli satıra (Harita / Araştırma / Sınırlar) ayrıldı, satır sonu yetim parantez taşması giderildi ve doğrudan `Veri & Yöntem` kaynakça bölümüne atlayan `Tüm kaynaklar →` düğmesi eklendi.
- **Genişletilmiş `Veri & Yöntem` penceresi (`index.html`, `js/app.js`, `js/data.js`, `css/styles.css`):**
  - Üstte bölüm içi atlama çubuğu (`Alan dağılımı`, `Yöntem & çapraz doğrulama`, `Tüm kaynaklar (11)`, `81 İl & 683 İlçe araştırması`).
  - Harita ↔ 1965 Sayımı & Literatür çapraz doğrulama özeti (temizlenen hatalar, kurtarılan yerleşimler, doğrulanan şaşırtıcı noktalar, uyuşmayan/ihtiyatlı noktalar ve kentsel/alt-grup sınırları).
  - 11 maddelik numaralı tam kaynakça (Chepny 2021, Martin J. Brabham / Haritaları Seviyorum 2020, Metin Can Babahan 2019, Reddit 2022 değerlendirmesi, DİE 1965, geoBoundaries + resmi 81 il/973 ilçe, Andrews 1989/2002, Nişanyan Yeradları, KONDA 2006, Fuat Dündar 1999, Otto Jastrow Kıltu Arapçası).
  - Arama kutulu **81 İl ve 683 İlçe Etnografik Araştırma Dizini**: her ilin harita alanı, 1965 resmi sayımı, etnografik özeti, harita doğrulama notu ve açılır ilçe araştırmaları tek ekranda filtrelenip doğrudan haritaya odaklanabilir hale getirildi.
- **Anlık yeniden boyutlandırma çizimi (`js/mapEngine.js`):** `resize()` içinde `canvas.width` sıfırlamasından hemen sonra senkron `_frame()` çağrısı yapılarak aşırı ekran boyutu geçişlerindeki geçici boş tuval parlaması ortadan kaldırıldı.

**Doğrulama**
- `node --check` (tüm `.js`/`.mjs`) ve `node --test` (13/13) geçti; GitHub Actions (`test`, `reproducible-data`), GitHub Pages yayını ve canlı site tarayıcıda doğrulandı.

## 2026-12-05 — Lejantlı PNG dışa aktarma, büyükten küçüğe lejant sıralaması ve GitHub bağlantısı

**Değişiklikler**
- **Lejantlı poster PNG dışa aktarma (`js/mapEngine.js`, `js/app.js`):** İndirilen PNG artık yalnızca haritayı değil; başlık/rozet + GitHub adresi, ölçek çubuğu köşeye hizalanmış harita, alt bölümde 3 sütun × 5 satır **büyükten küçüğe sıralı 15 gruplu lejant** (renk karesi, grup adı, orantılı çubuk, yüzde, km² ve aktif filtre vurgusu) ve çift satırlı kaynakça/lisans şeridini içerir. Dar mobil ekranlarda da en az `1120px` (`2240px` @2x) dengeli yatay poster üretir.
- **Lejant sıralaması (`js/app.js`):** Sol harita lejantı (ve PNG lejantı) grupların haritadaki alanına göre en yüksekten en düşüğe sıralandı (`Türkler` → `Kürtler` → `Zazalar` → `Araplar` → `Kuzey Kafkas halkları` → … → `Ulahlar/Karakaçanlar`).
- **GitHub bağlantısı (`index.html`, `css/styles.css`):** `github.com/ataberkcemunal/turkiye-etnik-haritasi` bağlantısı üst araç çubuğuna, anasayfa lejant altındaki kaynak kutusuna ve `Veri & Yöntem` kaynakça bölümüne eklendi (375 px mobil üst çubukta sıfır taşma korunarak).
- **Üst başlık ve PNG rozet sadeleştirmesi (`index.html`, `js/app.js`, `css/styles.css`):** Yanıltıcı algı oluşturabilen `kaynak: “kütüğe göre”` rozeti üst çubuktan ve PNG başlığından kaldırıldı; ifadenin yalnızca kaynak görselin özgün başlığı olduğu ve doğrulanamadığı açıklaması `Veri & Yöntem` penceresinde ve `README.md` içinde korundu.

**Doğrulama**
- `node --check` ve `node --test` (13/13) geçti; GitHub Actions, GitHub Pages ve canlı sitede (masaüstü, 375 px mobil, `Veri & Yöntem` araştırma dizini, sıralı lejant, GitHub bağlantıları ve indirilen PNG görselinin bizzat incelenmesi) doğrulandı.
## 2026-12-05 — Haritada gezinme performansı (dal: `hiz-onbellek`)

**Değişiklik:** `js/mapEngine.js` ağır taban katmanını (komşular, gruplar, il/ilçe sınırları, göller) görünümden %40
kenar paylı bir ara tuvale bir kez çiziyor; kaydırmada bu tuval yalnızca kopyalanıyor, yakınlaştırma sürerken
ölçekleniyor ve hareket durunca (200 ms) keskin olarak yeniden çiziliyor. Vurgu, etiketler, küme halkaları ve ölçek
her karede çizilmeye devam ediyor. Büyüteç ve PNG dışa aktarma önbelleği kullanmıyor.

**Doğrulama:** 1600×860 görünümde kare süresi kaydırmada ~4,8 ms, yakınlaştırmada ~4,4 ms; önbellek yenilemesi ~19 ms
(yalnızca kenar payı aşılınca ya da hareket bitince). `node --test` 11/11.

## 2026-12-06 — Alan çubukları ortak doğrusal ölçekte

- PR #6 lejant ve Veri & Yöntem alan çubuklarını ortak doğrusal ölçeğe döndürür. `index.html` içindeki CSS ve uygulama JavaScript dosyalarının sürüm sorguları yenilendi.
- `node --test` 14/14 ve `node --check js/app.js` geçti. Chrome’da 1440 px masaüstü ve 375 px mobil görünümde lejant ve analiz çubuklarının sıralaması ve ölçeği doğrulandı.
- Sonraki adım GitHub Pages yayınını doğrulamak. Yerel kontrolde açık sorun görülmedi.

## 2026-12-06 — Bağımsız araştırma ve veri denetiminin ilk sürümü

- 181 kaynak, 42 topluluk profili, 24 il ve 282 ilçeye ait yerel bulgular kaynak, dönem ve güven düzeyiyle kaydedildi. 81 il ve 973 ilçe için ayrı araştırma durumları ve karşılaştırma kayıtları üretildi ([dizin](../research/README.md), [rapor](../research/RAPOR.md)).
- Karakeçili ilçe adı resmî yazıma getirildi. Tarihsel anadil tablosu 67 eski il için ayrı bir bağlama alındı. Tokat ve Tunceli sayım notları ile Silopi’de Herbol eşleştirmesi düzeltildi. Afyonkarahisar ve Artvin aktarım farkları işaretlendi.
- Kaynak görsel RGB düzeyinde doğrulandı, harita ve araştırma verileri yeniden üretildi, 17 test geçti. Chrome’da 1440 ve 375 pikselde harita, arama, profiller, kaynaklar ve araştırma dizini kontrol edildi.
- Açık işler yerel kanıtı kaydedilmemiş 57 il ve 691 ilçenin incelemesi, yalnız tek dönemi kapsayan kayıtların genişletilmesi, 1965 sayımındaki uyuşmazlıkların asıl ciltte kontrolü ve idari poligonların resmî paftalarla karşılaştırılmasıdır.

## 2026-12-06 — Öncelikli ilçe iddialarının ikinci turu

- 21 sayısal not ve 6 çoğunluk ifadesi elle denetlendi. Yirmi sayısal ilçe veya kırsal pay iddiası, altı çoğunluk ifadesiyle birlikte doğrulanamadı. Gümüşhane örneği tarihsel il anadil tablosuyla destekleniyor. 229 eski not sonraki inceleme için sözcük temelli ön elemede işaretli.
- Kaynaklı yerel bulgu bulunan ilçe sayısı 282’den 304’e, merkezi kayıt sayısı 181’den 227’ye yükseldi. [İlçe bazlı gerekçeler ve kaynaklar](../research/ILCE-IDDIALARI.md)
- Denetim sonuçları ilçe profiline, JSON’a ve Markdown raporlarına işlendi. 18 test geçti. Chrome’da masaüstü ve 375 px görünümde harita, arama, bulgular ve ilçe denetim notu çalıştı.
- Afyonkarahisar ve Artvin için kullanılan tarihsel aktarımlar arasındaki uyuşmazlık açık. Asıl cildin ilgili tablosunun erişilebilir bir kopyası bu turda bulunamadı.

## 2026-12-06 — Yerel kaynak taramasının üçüncü turu

- 3 il profili ve 123 ilçe için ilk yerel kayıt, 10 ilçe için ek bulgu girildi. Kaynakça 288 kayda ulaştı. İlk kaydı eklenen 5 ilçede düşük güvenli dilbilim derlemesi ön kayıt olarak işaretlendi. [Üçüncü tur kapsamı](../research/UCUNCU-TUR.md)
- 7 eski çoğunluk iddiası elle değerlendirildi. Dönem, sınır veya ölçüm birimi eşleşmediği için iddialar doğrulanamadı. Birikimli sonuç 21 sayısal ve 13 nitel iddia denetimi. [İddia denetimi](../research/ILCE-IDDIALARI.md)
- 18 test geçti. Chrome’da 1440 ve 375 piksel genişlikte 973 ilçelik dizin, Hazro’nun tarihsel bulgusu, denetim notu ve üçüncü tur rapor bağlantısı doğrulandı.
- Yerel kayıt 54 il profili ve 546 ilçe için bekliyor. Sözcük taramasından kalan 222 eski notun elle incelenmesi gerekiyor. Toplu HTTP denetimi 207 bağlantı için 2xx yanıtı verdi.

## 2026-12-06 — Yerel kaynak taramasının dördüncü turu

- 1 il profili ve 87 ilçeye ilk yerel kayıt, 10 ilçeye ek bulgu eklendi. Mardin’deki beş düşük güvenli kayıt yerel saha çalışmaları, arşiv belgeleri ve envanterlerle desteklendi. Kaynakça 352 kayda ulaştı. [Dördüncü tur raporu](../research/DORDUNCU-TUR.md)
- 7 eski çoğunluk iddiası daha incelendi. Kaynaklar iddiaları ilgili dönem, sınır ve ölçüm biriminde doğrulamadı. Toplam 41 iddia denetlendi, 215 not ön inceleme kuyruğunda. [İlçe iddiaları denetimi](../research/ILCE-IDDIALARI.md)
- Harita ve araştırma üretimi tamamlandı. 19 test geçti. Chrome’da 1440 ve 375 piksel genişlikte dizin, arama, Yomra’nın tarihsel bulgusu ve denetim notu doğrulandı. Birikimli HTTP denetiminde 252 bağlantı 2xx yanıtı verdi.
- 53 il profili ile 459 ilçeye yerel kayıt eklenmesi, Afyonkarahisar ve Artvin’in 1965 anadil tablolarının asıl ciltte incelenmesi ve idari sınırların geometrik karşılaştırması açık.

## 2026-12-06 — Yerel araştırmanın beşinci turu ve özgün 1965 tablosu

- 1 il profili ve 131 ilçeye ilk yerel kayıt, 9 ilçeye ek bulgu eklendi. Afyonkarahisar, Eskişehir, Kayseri ve Konya’nın tüm ilçelerinde en az bir yerel kaynak kaydı var. Kaynakça 428 kayda ulaştı. [Beşinci tur raporu](../research/BESINCI-TUR.md)
- Altı eski çoğunluk ve yerleşim iddiası değerlendirildi. Kaynakların dönem ve örneklem kapsamı iddiaları doğrulamadı. Toplam 47 iddia denetlendi, 211 eski not ön inceleme kuyruğunda. [İlçe iddiaları denetimi](../research/ILCE-IDDIALARI.md)
- TÜİK’in yayımladığı 1965 sayım cildinde Tablo 19’un basılı 184–187. sayfaları görüntüden kontrol edildi. Afyonkarahisar (499.461) ve Artvin (190.183) Türkçe anadil beyanları doğrulandı. Sayılar il toplamlarıyla karşılaştırılıp profil yüzdeleri yeniden eklendi. Tokat ve Tunceli satırları da özgün kaynaktan doğrulandı. [Doğrulanmış satırlar](../research/sayim-1965-asli.json)
- Veri üretimi ve 19 otomatik test geçti. Chrome’da masaüstü ve 375 piksel mobil görünümde arama, bağlantılar ve iki ilde Türkçe anadil yüzdesi doğrulandı. Birikimli HTTP denetiminde 300 bağlantı 2xx yanıtı verdi.
- HGM 2026 çizgi katmanlarıyla 81 il ve 973 ilçe karşılaştırıldı. İl çevrelerinin %71,89’u ve ilçe çevrelerinin %70,80’i en yakın HGM çizgisine 1 km içinde. [Sınır karşılaştırması](../research/SINIR-KARSILASTIRMA.md)
- Yerel kayıt 52 il profili ve 328 ilçe için açık. Hukuki sınır kayıtlarıyla teyit ve en düşük yakınlık oranlarının yerel düzeyde incelenmesi açık.

### 2026-12-06 — Altıncı araştırma turu

- İlk yerel kaynak kaydı 20 il profili ve 132 ilçe için eklendi. Güzelbahçe’nin mevcut kaydı genişletildi. Toplam 49 il profili ve 777 ilçenin yerel kaydı var. Çukurova ve Balçova’nın ilk bulguları düşük güvenli olarak işaretlendi. [Altıncı tur raporu](../research/ALTINCI-TUR.md)
- 17 eski çoğunluk iddiası ek kaynaklarla incelendi. Toplam 64 iddia denetlendi, 194 eski not ön inceleme kuyruğunda. [İlçe iddiaları denetimi](../research/ILCE-IDDIALARI.md)
- İbradı’nın resmî yazımı uygulandı. İbradı, Sultanhanı ve Ayrancı için kuruluş belgeleri ve İbradı/Gündoğmuş için plan raporu kaydedildi. [Sınır karşılaştırması](../research/SINIR-KARSILASTIRMA.md)
- Harita ve araştırma üretim hattı yeniden çalıştırıldı. 19 otomatik test geçti. Chrome’da 1440 ve 375 pikselde İbradı araması, yeni kayıtlar ve eski iddia uyarıları doğrulandı. Birikimli kaynakça 511 kayıt içeriyor. HTTP denetiminde 354 bağlantı 2xx yanıtı verdi.
- Yerel kayıt 32 il profili ve 196 ilçe için açık. Sınır farklarını yorumlamak için yetkili çizgi verisi ve güncel sınır tutanaklarıyla karşılaştırma açık.

### 2026-12-06 — Kaynak taramasının son teslimi

- 32 il profili ve 196 ilçe için ilk yerel kayıt eklendi. Mevcut 5 ilçe kaydı genişletildi. Yerel kaynak kapsamı 81 il ve 973 ilçeye ulaştı. Beş ilçede yalnız düşük güvenli yerel bulgu var. [Sonuç raporu](../research/YEDINCI-TUR.md)
- Ön inceleme kuyruğundaki son 194 eski not kaynak ve ölçüm ölçeğiyle birlikte değerlendirildi. Birikimli dosyada 258 denetim ve sıfır kuyruk kaydı var. Sonuçlar ilgili kaynaklarla il ve ilçe dosyalarında gösterildi. [İddia denetimleri](../research/ILCE-IDDIALARI.md)
- Kaynakça 642 kayda ulaştı. Birikimli HTTP denetiminde 425 ana adres 2xx yanıtı verdi. [Kaynakça](../research/KAYNAKLAR.md)
- TUCBS katman tanımları ve ilgili mevzuat kaydedildi. HGM karşılaştırması bulunuyor. Yetkili sınır geometrileri veya eksiksiz onaylı tutanaklar elde edilemedi. [Sınır karşılaştırması](../research/SINIR-KARSILASTIRMA.md)
- 19 otomatik test, veri üretim hattı ve masaüstü ile 375 piksel Chrome kontrolleri tamamlandı. Bütün yerel bulgular ve 1965 sayım tabloları önceki kayıtlarıyla karşılaştırıldı. Hukuki sınır teyidi, güncel nüfus payları ve düşük güvenli bulguların bağımsız teyidi açık.

## 2026-12-06 — Lejant çubukları, keşif rotaları ve büyütecin kaldırılması

- PR #8: `.legend-bar-fill` satır içi `<span>` kaldığı için lejant yüzde çubukları 0×0 çiziliyordu; `display: block` eklendi.
- PR #9: Alt şeritteki keşif rotaları (`REGIONAL_TOURS`, rota çekmecesi, arama sonuçları) ve büyüteç (düğmeler, `L` kısayolu, motorun büyüteç çizimi) kaldırıldı. İlgili CSS, test ve README satırları temizlendi.
- `node --test` 18/18; canlı sitede ve yerelde denendi.

## 2026-12-06 — Gruplar arasında ortak sınırlar (dal: `sinir-boslugu-duzeltme`)

**Sorun:** Her grubun sınırı ayrı izlenip sadeleştiriliyor ve yumuşatılıyordu. Komşu iki grubun (ör. Kürtler–Zazalar,
Kürtler–Araplar) kenarları örtüşmüyor, aradaki boşluktan Türkler rengindeki taban görünüyordu. Siverek–Hilvan
görünümünde (%1446) iki grup arasındaki ince kırmızı şeritlerin 114'ünden 108'inin kaynak rasterde karşılığı yoktu.

**Değişiklik:** `tools/lib/geometry.mjs` içindeki `traceLabelBoundaries`, etiket rasterindeki sınırları komşu
etiketler arasında ortak yaylar olarak izler. Her yay bir kez sadeleştirilip (Douglas–Peucker, uçlar sabit) Chaikin ile
yumuşatılır; iki komşu grup aynı çizgiyi kullanır. `tools/build-data.mjs` grup yollarını bununla üretir; eski
grup başına `traceMask` + yumuşatma kaldırıldı. Toleranslar aynı (0,7 ve 0,2 × ölçek). `harita.js` 2,52 MB → 2,51 MB.

**Doğrulama:** Aynı görünümde kaynakta karşılığı olmayan kırmızı şerit 108 → 0. Beş bölgede (Siverek, Doğu Karadeniz,
Hatay, Bingöl–Muş, Trakya) kaynak rasterde 1,5 piksel içinde Türkler pikseli olmayan kırmızı 1 nokta. Ekrandaki renkler
kaynak rasterle %97,6 örtüşüyor (fark kenar yumuşatmasından). `node --test` 18/18; veri üretimi deterministik.

**Açık:** Kenar yumuşatması nedeniyle iki yayın birbirine çok yakın geçtiği yerlerde nadiren küçük kesişmeler olabilir.

## 2026-12-06 — Lejant alt bilgisi sadeleştirildi

- Alan/nüfus notu tek satıra, atıflar (Chepny / Wikimedia Commons CC BY-SA 4.0, © OpenStreetMap, geoBoundaries, Tüm kaynaklar) iki satıra indirildi. GitHub satırı kaldırıldı (üst çubukta var); araştırma tarihi Veri & Yöntem'deki araştırma dizini paragrafına taşındı. PNG çıktısındaki atıf değişmedi.
- 312 px lejant genişliğinde atıflar 2 satır; `node --test` 18/18; konsolda hata yok.

## 2026-12-06 — Yeni logo, favicon ve paylaşım görseli

- Üç taslaktan (mozaik siluet, atlas ağı, T harfi) mozaik siluet seçildi. `tools/build-logo.mjs` siluetini `turkeyLand`
  kara sınırından (Anadolu + Trakya) sadeleştirip yumuşatır; `assets/logo.svg`, `assets/favicon.svg`, `assets/og-image.svg`
  ve başlık amblemini (index.html içindeki `logo:başla/bitir` işaretleri arası) üretir.
- Renkler sitenin sıcak tonlarıdır; grup renklerinden (kırmızı/yeşil/sarı) uzak tutuldu. Dikey bantlar bayrak gibi
  okunduğu için yamalı düzene geçildi; vurgu kırmızısı orta-kuzeye alındı ki yamalar bölge/grup gibi okunmasın.
- Sitede favicon yoktu: SVG favicon, 32 px PNG yedeği, 180 px Apple simgesi, `theme-color`, Open Graph ve Twitter kartı
  etiketleri eklendi (paylaşım görseli 1200×630 PNG).
- Başlıktaki pusula yerine 46×20 px mozaik amblem; yama çizgileri başlık zemininin rengini alır (açık/koyu tema).
- Masaüstü açık/koyu temada denendi; konsolda hata yok. Açık: paylaşım önizlemesi ancak yayından sonra sosyal
  medya hata ayıklayıcılarıyla doğrulanabilir.

## 2026-12-06 — Logo: kırmızı karoda beyaz siluet

- Mozaik yamalar haritayı keyfî biçimde bölüyor gibi okunduğu için logo sadeleştirildi. Denenen ve bırakılan taslaklar:
  tek tonlu 7 coğrafi bölge, üçgen dokulu siluet, sadeleştirilmiş kaynak harita (küçük gruplar kayboluyor, batı/doğu
  ikiye bölünmüş okunuyor), grup renklerinden iplikler (gökkuşağı gibi okundu).
- Seçilen: tek işaret, kırmızı (`#C8102E`) yuvarlak köşeli karoda beyaz Türkiye silueti; başlık amblemi (38 px), favicon,
  logo, Apple simgesi ve paylaşım görseli aynı. Kırmızı, Türkler grup renginden (`#E30A17`) ayrı; siluet beyaz kaldığı
  için işaret Türkiye'yi bir grubun rengiyle özdeşleştirmez. Ay-yıldız bilinçli olarak kullanılmadı.
- `assets/apple-touch-icon.svg` artık betikten üretiliyor; favicon bağlantılarına önbellek etiketi (`?v=20261206-karo`).
- Masaüstü açık/koyu tema ve 375 px mobilde denendi (mobilde amblem tasarım gereği gizli); konsolda hata yok.

## 2026-12-06 — Ölçek çubuğu sol alt köşeye indi

- Ölçek, alttan 96 px yukarıda boşlukta duruyordu (alt kenardaki rota şeridinden kalma pay). Artık sol alt köşede,
  sağ alttaki durum kutusuyla aynı hizada. Durum kutusu içeriğe göre sola genişlediği için harita alanı 760 px'ten dar
  olduğunda ölçek kutunun üstüne alınır. PNG çıktısındaki konum değişmedi.
- 1280 px masaüstü ve 375 px mobilde denendi; konsolda hata yok.

## 2026-12-06 — Dar ekranda kompakt lejant

- 860 px ve altında tam lejant soldaki çekmecede (☰) kaldığı için haritada lejant görünmüyordu. Harita üzerine sol alta
  kompakt bir lejant kartı eklendi: 15 grubun rengi ve adı (alan sırasıyla, iki sütun); dokununca grup seçilir (ana
  lejantla aynı davranış), "Ayrıntılı lejant →" çekmeceyi açar. Kart katlanabilir (renk noktalarına iner); tercih
  `localStorage` `atlas_mapkey` anahtarında saklanır.
- Kart açıkken güney kıyısını örtmesin diye ilk sığdırma kart yüksekliğinin üçte biri kadar yukarı kayar
  (`engine.fitLift`; altlık görünümden küçükken `_clampView` de bu payı uygular). Geniş ekranda kart gizli, pay 0.
- 375 px mobil, 650 px ve 1280 px masaüstünde, açık/koyu temada denendi; konsolda hata yok.

## 2026-12-07 — Lejant hover geçişinde tüm haritanın yanıp sönmesi giderildi

- Lejant satırları arasında 2 px boşluk vardı ve vurgu satırdan çıkınca hemen kalkıyordu; satırdan satıra geçerken
  bir kare boyunca tüm harita görünüyordu. Satırlar artık bitişik (`.legend-list` gap 0; satır yüksekliği aynı kalsın
  diye `.legend-main` dikey dolgusu 1 px arttı) ve vurgu tüm satıra girince değişir. Vurgu yalnızca listenin
  tamamından çıkınca (`mouseleave`/`focusout` `#legendList` üzerinde) kalkar.
- Doğrulama (gerçek fare, satır sınırının iki yanı): Türkler → Kürtler → Zazalar → harita; motor çağrıları
  `1, 2, 4, null`.

## 2026-12-07 — Veri & Yöntem penceresinde kaydırma kasması ve yanıp sönme

- Pencere ~40.000 px ve ~14.700 öğeydi; bunun ~10.800'ü il kartlarındaki kapalı "İlçe kayıtları" listeleriydi (973
  ilçenin kayıtları açılmasa da sayfadaydı). Arkada tam ekran `backdrop-filter: blur` de vardı.
- İlçe listeleri artık yalnızca açılınca dolduruluyor (`toggle`, yakalama aşamasında `#researchDirectoryList`);
  aramada ilçe eşleşen iller açık ve dolu gelir. Bulanıklık kaldırıldı (perde 0.62 → 0.72 koyuluk).
- Ölçüm (1280×800, 253 adımda 38.000 px programlı kaydırma, adım başına zorunlu yerleşim): öğe 14.721 → 3.960,
  toplam 1.620 → 299 ms, en kötü adım 15,1 → 4,3 ms.
- Denenip geri alınan: `content-visibility: auto`. Tahmini yükseklikler kaydırma sırasında 212 kez değişip sayfayı
  zıplatıyordu ve ilk atlamada hedefi 3.128 px kaçırıyordu; öğe sayısı düşünce gerek kalmadı.

## 2026-12-07 — Hazırlayan satırı

- Veri & Yöntem penceresinin başlığının altına ve README'nin başına "Hazırlayan: Ataberk Cem Ünal · GitHub" eklendi.
  Hassas konu nedeniyle ad bilinçli olarak üst başlığa, lejanta ve PNG çıktısına konmadı. LICENSE değişmedi.
- 1280 px masaüstü ve 375 px mobilde denendi (mobilde tek satır).

## 2026-12-07 — Arama örnekleri

- Arama kutusundaki örnekler "62, Lazlar, Midyat" → "33, Türkler, İskenderun" (üçü de azınlık odaklıydı; aynı üç
  arama türü — plaka, grup, ilçe — daha tarafsız örneklerle). Üçü de sonuç veriyor; 375 px'te sığıyor (292/295 px).

## 2026-12-07 — Harita dışına tıklayınca seçim kalkar

- Türkiye dışına (deniz, komşu ülke) tıklama artık il/ilçe seçimini kaldırıyor ve bilgi panelini kapatıyor
  (`onMapClick`, `districtIndex < 0`). Lejanttan seçilen grup filtreleri korunur; sürükleme seçimi etkilemez.
- Denendi: Kulu seç → denize tıkla (seçim ve panel kalktı); Kürtler + Kulu → denize tıkla (Kürtler kaldı);
  Kulu seçiliyken denizden sürükleme (seçim kaldı). Konsolda hata yok.

## 2026-12-07 — İl ve ilçe sınırları aşamalı açılıyor

- Türkiye görünümünde il sınırları ve sığan il adları gösterilir. İl seçimi yakınlaşıp yalnızca o ilin ilçe
  sınırlarını ve sığan ilçe adlarını açar. Seçili ildeki bir sonraki tıklama ilçeyi seçer. Arama doğrudan ilçeye gider.
- Elle 2,5 kat yakınlaşınca tüm ilçe sınırları açılır. Katmanlar menüsü bunları her yakınlıkta gösterme seçeneği
  sunar. Türkiye dışına tıklama paneli kapatıp ülke görünümüne döner ve grup filtrelerini korur.
- Mobilde il ve ilçe paneli haritanın altında açılır. Kompakt lejant panel açıkken gizlenir ve tam lejanta menüden
  erişilir. İl adları ve işaretleri çakışmayı azaltmak için öncelik sırasıyla birlikte yerleştirilir.
- Doğrulama: `node --test` 18/18. Chrome'da `file://` ile 1280 px masaüstü ve 375 px dokunmatik görünümde
  Konya → Çumra → Karaman, harita dışına tıklama, İskenderun araması, elle yakınlaştırma, katman anahtarı ve
  PNG indirme denendi. Masaüstünde sürükleme ve grup filtresinin korunması da doğrulandı. Konsolda hata yok.
- Açık sorun: Test edilen akışlarda açık sorun bulunmadı. Sonraki adım: dal yerelde incelenebilir.

## 2026-12-07 — Seçili yerin PNG çıktısı ve göl yüzeyleri

- İl veya ilçe seçiliyken PNG seçimin tam sınırını kadraja alır ve etnik renkleri o yerde gösterir. Lejant seçili
  yerin boyalı kara alanı paylarını ve km² değerlerini kullanır. Genel PNG indirmesi ekrandaki kadrajı kullanır.
- Seçili yerin araştırma bulguları, kaynak konumları ve adresleri PNG'ye eklenir. İlgili ilde 1965 anadil verileri
  ve ilgili ilçede önceki notun denetimi de yer alır.
- Panelde poligonun toplamı “idari alan” olarak etiketlendi. Üzerine gelme ve seçim çizgileri altlıkta çizilen
  göl yüzeylerinden kırpılır. Alan yüzdelerinin mevcut göl/baraj maskesi korundu.
- Doğrulama: `node --test` 18/18. Chrome'da masaüstü ve 375 px mobilde Türkiye, Van, İskenderun, Konak ve
  Samandağ PNG'leri indirildi. Kadraj, lejant rakamları, kaynak ve lisans metinleri ile il/ilçe seçim akışı doğrulandı.
- Açık sorun: Göl maskesinin ayrıntısı altlık verisiyle sınırlı. Sonraki adım: PNG örnekleri yerelde incelenebilir.

## 2026-12-07 — Açık tema varsayılan

- Kayıtlı tercih yoksa atlas açık temada başlar. Üst çubuktan seçilen tema kaydedilir, tarayıcı arayüzünün renk
  bilgisi ve yerleşik kontroller de seçili temayı izler.
- Doğrulama: `node --test` 18/18. Chrome'da 1280 px masaüstü ve 375 px dokunmatik görünümde koyu sistemle
  ilk açılış, tema geçişleri ve sayfa yenilendikten sonra kayıtlı tercihler denendi.
- Açık sorun: Test edilen akışlarda açık sorun bulunmadı. Sonraki adım: değişiklik yerelde incelenebilir.

## 2026-12-07 — Göl ve baraj kıyıları belirginleştirildi

- Su kıyı çizgisi her iki temada 1 piksele çıkarıldı. Açık temada koyu mavi-gri, koyu temada daha belirgin
  mavi-gri kullanıldı. Kıyı çizgisi il sınırından daha ince kalır.
- Doğrulama: `node --test` 18/18. Van Gölü çevresi Chrome'da 1280 px açık ve 375 px koyu temada
  kontrol edildi. Her iki temada PNG çıktısı da doğrulandı.
- Açık sorun: Test edilen görünümlerde açık sorun bulunmadı. Sonraki adım: kıyı çizgisi yerelde incelenebilir.

## 2026-12-07 — Kara alanı vurgusu ve sade su katmanı

- Seçili il veya ilçe kendi renklerini korur. Ekranda çevredeki kara soldurularak seçim gösterilir. Önceki
  kalın seçim çizgisi kaldırıldı. Kıyılar ve normal idari çizgiler kendi stilleriyle çizilir.
- Deniz ve göl adları harita ile PNG çıktısından kaldırıldı. Su geometrisi, idari veri ve yüzdeler korunur.
- Doğrulama: `node --test` 18/18. Chrome'da 1280 px açık ve 375 px koyu temada Türkiye, Van ve Erciş
  görünümleri ile Van PNG'si kontrol edildi. Su yüzeyinin rengi ve ilçe adları doğrulandı.
- Açık sorun: Test edilen akışlarda açık sorun bulunmadı. Sonraki adım: yeni görünüm yerelde incelenebilir.

## 2026-12-07 — İl işaretçileri düğmesi kaldırıldı

- Düğme harita araç çubuğundan kaldırıldı. İl işaretçileri `P` kısayoluyla açılıp kapanabiliyor.
- Doğrulama: `node --test` 18/18. Chrome'da 1280 px masaüstü ve 375 px mobil görünümde araç çubuğu,
  kısayol ve il/ilçe seçim akışı kontrol edildi.
- Açık sorun: Test edilen akışlarda açık sorun bulunmadı. Sonraki adım: araç çubuğu yerelde incelenebilir.

## 2026-12-07 — İl ve ilçe etiketleri ayrıştırıldı

- Haritada ve PNG'de il adları Türkçe büyük harflerle ve kalın yazılır. İlçe adları normal yazımda ve daha
  ince bir konturla gösterilir. Seçili yerin koyu etiketi için çakışma hesabında yer ayrılır.
- Doğrulama: `node --test` 18/18. Chrome'da 1280 px açık ve 375 px koyu temada Konya ve komşu il etiketleri,
  Çumra seçimi ve PNG indirme akışı denendi.
- Açık sorun: Test edilen akışlarda açık sorun bulunmadı. Sonraki adım: etiket ayrımı yerelde incelenebilir.

## 2026-12-07 — Türkiye dışındaki göller geri plana alındı

- Komşu ülkelerdeki göllerin dolgusu kara zeminine yaklaştırıldı ve kıyı çizgileri inceltildi. Türkiye'deki
  göllerin çizim stili korundu.
- Doğrulama: `node --test` 18/18. Yerel Chrome'da 1280 px açık ve 375 px koyu temada, ekranda ve Van PNG'sinde
  Türkiye içi ve dışı göllerin ayrı stillerle çizildiği doğrulandı.
- Açık sorun: Test edilen görünümlerde açık sorun bulunmadı. Sonraki adım: yeni tonlar yerelde incelenebilir.

## 2026-12-07 — Merkez ilçe adları ve plakasız harita etiketleri

- Seçili il etiketi yalnızca büyük harfli il adını gösterir. Aynı adlı merkez ilçe “Bilecik Merkez”
  biçiminde, diğer ilçeler kendi adıyla etiketlenir. Plaka il bilgi panelinde ve plaka aramasında kullanılır.
- Doğrulama: `node --test` 18/18. Chrome'da 1280 px masaüstü ve 375 px mobilde 11 ile Bilecik araması,
  Bilecik Merkez ve Çumra seçimi ile PNG çıktısı kontrol edildi.
- Açık sorun: Test edilen akışlarda açık sorun bulunmadı. Sonraki adım: etiketler yerelde incelenebilir.

## 2026-12-07 — Mobil yakınlaştırmada kamera sıçraması düzeltildi

- İki parmakla yakınlaştırmada harita parmakların orta noktasını izler. Bir parmak kalkınca kalan parmak
  güncel kamera konumundan kaydırmaya devam eder. Bu hareket il veya ilçe seçimini tetiklemez.
- Yakınlaştırma sırasında önbellekteki harita görünümü ekrana yetmiyorsa taban katmanı yeniden çizilir.
- Dikey telefonda altlık kutusu en uzak görünümde ekrandan kısa kaldığı için `_clampView` görünümü dikeyde ortaya
  kilitliyordu: iki parmakla yakınlaştırırken parmakların altındaki nokta 300 px'e kadar kayıyor, dikey kaydırma
  çalışmıyordu. Kutu artık en uzak görünümde ilk Türkiye görünümünü (fitLift dahil) tam kaplayacak kadar
  genişletiliyor; ilk görünüm aynı, yakınlaştırma parmak noktasında kalıyor (375 px'de ölçülen kayma 0 px).
  `test/harita-etkilesim.test.mjs` dosyasına uzun ekran testi eklendi.
- Doğrulama: `node --test` 20/20. Canlı sürümde 375 px dokunmatik Chrome testinde, bir parmak kaldıktan
  sonraki ilk kaydırmada yaklaşık 582 px kamera sapması yeniden üretildi. Yerel sürümde aynı hareket 375 ve
  430 px görünümlerde, üç parmağa geçiş ve hareket iptaliyle birlikte geçti. İl/ilçe seçimi ve PNG de denendi.
- Açık sorun: Fiziksel telefonla doğrulama yapılmadı. Sonraki adım: yayın onayından sonra canlı sürümü doğrula.

## 2026-12-07 — Yakınlaştırma/uzaklaştırmadaki kasma giderildi

- Ölçüm (1920×1080, dpr 2): yakınlaştırırken her karede 21 megapiksellik önbellek tuvalinin tamamı ölçekleniyordu
  (kare ortancası ~40 ms); hareket durunca tam yeniden çizim 150–180 ms sürüyordu. Maliyetin çoğu il/ilçe sınır
  çizgilerinin yuvarlak köşe birleşimli çiziminden ve her ortak sınırın iki kez çizilmesinden geliyordu.
- `_drawBaseCached`: önbelleğin yalnızca ekranda görünen bölümü kopyalanır; hareket sürerken gereken yeniden çizim
  yarı çözünürlükte yapılır, hareket durduktan 320 ms sonra keskin çizilir.
- Sınırlar (`sharedEdgeTiles`): komşu şekillerin ortak kenarı bir kez, 8×4 ızgara parçaları hâlinde tutulur; yalnızca
  çizilen alana değen parçalar, düz (bevel) köşe birleşimiyle çizilir (1–2 px çizgide fark görünmez).
- Sonuç: yakınlaştırma karesi ortancası 40 → 10 ms; keskin yeniden çizim Türkiye görünümünde 154 → ~25 ms,
  3 kat yakınlıkta 177 → ~28 ms. 375 px mobilde iki parmak odağı kayması 0 px. PNG çıktısı denendi.
  `node --test` 20/20.
- Açık sorun: Fiziksel cihazlarda ölçülmedi.

## 2026-12-07 — Sağ paneli kapatınca il/ilçe seçimi kalkar

- Paneldeki çarpı ve Esc, seçili il/ilçe varsa seçimi bırakır ve Türkiye görünümüne döner (harita dışına
  tıklamayla aynı, `dismissDrawer`). Yer seçimi olmayan panellerde (ör. grup bilgisi) yalnızca panel kapanır;
  lejant grup filtreleri korunur.
- Doğrulama: `node --test` 20/20. Masaüstünde Ankara seçip çarpı ve Esc, grup panelini kapatma; 375 px mobilde
  Kayseri seçip çarpı denendi.

## 2026-12-07 — Mobil düzen: harita kenarı, durum kutusu, lejant, logo

- Altlık haritanın kenarı (uzun telefon ekranında üstte/altta görünen) keskin çizgiyle kesilmiyor; kenardan içe
  56 px'lik geçişle zemin rengine karışıyor (`_renderBase`).
- Dokunmatik ekranda (`hover: none` ve `pointer: coarse`) imleç altını anlatan durum kutusu gizlendi; ölçek bu
  durumda sol alt köşeye iner (`engine.scaleRaise`).
- Kompakt lejant sağ alta taşındı. Kapalıyken renk noktaları iki satıra sarılıp kutu daralır; açıkken alttan tam
  genişlikte kart olur ve ölçeği tamamen örter.
- Başlık logosu mobilde de görünüyor (28 px).
- Doğrulama: `node --test` 20/20; 375 px mobilde açık/kapalı lejant, 1280 px masaüstünde durum kutusu denendi.

## 2026-12-07 — Kompakt lejant arka planı, kenar geçişi geri alındı

- Önceki değişiklikte lejantın arka plan/kenarlık/gölge kuralları yalnızca açık hâle kalmıştı; kapalı lejant saydam
  görünüyordu. Kurallar yeniden ortak `.map-key` kuralına alındı (kenarlık `--border-strong`).
- Altlık kenarındaki yumuşak geçiş kullanıcı isteğiyle kaldırıldı; kenar eskisi gibi düz.
- Not: Aynı gün `Co-Authored-By: Claude` satırları dört depoda (bu depo dahil) geçmiş yeniden yazılarak silindi;
  dosya içerikleri değişmedi, commit kimlikleri değişti.
- Kompakt lejant artık kapalı başlar (açıkken Türkiye'nin altını örtüyordu); kullanıcı açarsa `atlas_mapkey=acik`
  ile açık hatırlanır.
- Doğrulama: `node --test` 20/20; 375 px mobilde kapalı lejant, ilk açılışta kapalı başlama ve açık tercihin
  hatırlanması denendi.

## 2026-12-07 — İmranlı/Cerit kaynak kontrolü (dal: `imranli-cerit`)

- **Tetikleyici:** Cerit köyünden (İmranlı, Sivas) bir kişinin GEDmatch otozomal DNA sonucu paylaşıldı. Tek kişinin DNA'sı etnik/dil haritası için kanıt sayılmadığından haritaya kanıt olarak girmedi; köyün kendisi kaynaklarla kontrol edildi.
- **Harita kontrolü:** Cerit'in OSM/Vikipedi koordinatı (39,769 K; 38,075 D) kaynak görselde "Kürtler" renginde (Türkler alanının sınırına yakın). Andrews & Benninghaus (1989, s. 347; en-wiki aktarımı) köyü Kürt köyü olarak sayar. Renk düzeltmesi gerekmedi.
- **Değişiklik:** `research/kanit.json` içinde İmranlı'ya Gökbel (2003) bulgusu eklendi: ilçenin 102 köyünün 90'ı Alevi, 10'u Sünni, 2'si karma; Cerit (136 kişi) Alevi köyleri listesinde. Kaynakçaya 1 kaynak eklendi (643). `node tools/build-research.mjs` ile çıktılar yeniden üretildi; `arastirma.js?v=` etiketi güncellendi.
- **Doğrulama:** `node --test` 20/20; İmranlı panelinde bulgu tarayıcıda görüldü.
- **Açık:** Andrews s. 347 doğrudan görülmedi; köyün Kurmanci mi Zazaca mı konuştuğuna dair doğrudan kaynak bulunamadı.

## 2026-12-07 — Seçili ilde yalnızca o ilin ilçeleri (dal: `secili-il-ilceleri`)

- **Sorun:** İl seçiliyken elle 2,5× üzerine yakınlaşınca bütün Türkiye'nin ilçe sınırları ve adları açılıyor, seçili il öne çıkmıyordu.
- **Değişiklik:** `_allDistrictsVisible` artık il seçiliyken yakınlaştırmayla tüm ilçeleri açmaz; yalnızca seçili ilin ilçe sınırı/adı çizilir ve seçilebilir. Seçim yokken yakınlaştırma davranışı ve "İlçe sınırları" katmanı (her zaman tümü) değişmedi. Komşu ildeki ilçeye tıklama önce o ili seçer.
- **Doğrulama:** `node --test` 21/21 (yeni test: seçili il / komşu il / katman açık). Masaüstünde Sivas seçiliyken %1119'da yalnızca Sivas ilçeleri, seçim yokken %243'te tüm ilçeler görüldü. Değişiklik yalnızca çizim mantığında olduğundan mobilde ayrıca denenmedi.

## 2026-12-07 — Seçim yokken yalnızca iller (dal: `yalniz-il`)

- **Değişiklik:** Yakınlaştırmayla bütün ilçelerin açılması tamamen kaldırıldı (`DISTRICT_ZOOM` silindi). İlçe sınırları/adları yalnızca seçili ilde ya da "İlçe sınırları" katmanı açıkken görünür ve seçilebilir; yakın görünümde ilçeye tıklama önce ili seçer.
- **Doğrulama:** `node --test` 21/21 (test seçimsiz yakın görünüm için güncellendi). Masaüstünde seçim yokken %488'de yalnızca il sınırları görüldü. Mobilde ayrıca denenmedi (yalnızca çizim mantığı).

## 2026-12-07 — Lejantta tek yığılmış alan çubuğu (dal: `lejant-yigili-bar`)

- **Değişiklik:** Lejant satırlarındaki tek tek alan çubukları kaldırıldı. Başlığın altına bütün grupların boyalı kara alanı payını kendi renkleriyle gösteren tek yığılmış çubuk eklendi (`#legendStack`). Parçalar üzerine gelince grubu vurgular, tıklayınca seçer; seçim varken seçili olmayan parçalar soluklaşır; ipucunda ad ve yüzde görünür; ekran okuyucu için `aria-label` tüm payları listeler. Tema değişiminde renkler `data-gid-bg` ile güncellenir.
- **Doğrulama:** `node --test` 21/21. Masaüstünde açık/koyu tema ve seçim, 375 px mobilde lejant çekmecesi denendi.

## 2026-12-07 — Vurgula/Kümeler/Tümü yerine "Küme halkaları" anahtarı (dal: `kume-halkalari`)

- **Sorun:** "Tümü" seçim yokken hiçbir şey değiştirmiyordu ve "Tümünü göster" ile örtüşüyordu; "Kümeler" ayrı bir mod değil, Vurgula'ya halka ayarıydı.
- **Değişiklik:** Üçlü mod seçici kaldırıldı. Vurgulama tek davranış; lejantta "Küme halkaları" anahtarı (`#toggleRings`, `role="switch"`) açıkken %20 altındaki seçili grupların en büyük 12 kümesi, kapalıyken yalnızca %1,2 altındaki grupların en büyük 6 kümesi halkalanır. Küçük bir grup aramadan/profilden açılınca anahtar kendiliğinden açılır. Motordaki `original` modu dalları silindi.
- **Doğrulama:** `node --test` 21/21. Masaüstünde Kürtler seçiliyken halkalar açılıp kapatıldı; 375 px mobilde lejant çekmecesi denendi.

## 2026-12-07 — Yığılmış çubukta hover vurgusu kaldırıldı (dal: `bar-hover-kaldir`)

- Lejanttaki yığılmış alan çubuğunun parçalarına gelindiğinde haritada grubu vurgulama kaldırıldı. Tıklayarak seçme ve ad/yüzde ipucu korundu; satırlardaki hover vurgusu değişmedi.
- Doğrulama: `node --test` 21/21; tarayıcıda parça üzerine gelmenin vurgu çağırmadığı, satırın çağırdığı denetlendi.

## 2026-12-07 — PNG lejantında yalnızca bulunan gruplar (dal: `bar-hover-kaldir`)

- İl/ilçe PNG'sinde payı sıfır olan gruplar lejanttan çıkarıldı; seçili bir grup o yerde %0 olsa da gösterilir. Türkiye görünümünde değişiklik yok (bütün gruplar > 0).
- Doğrulama: `node --test` 21/21; Sivas PNG'sinde lejant 15 yerine 6 grup ve 2 satır.

## 2026-12-07 — Ölçek durum kutusuyla aynı hizada, açık lejant daraltıldı (dal: `olcek-lejant`)

- **Ölçek:** Dar ekranda koşulsuz yukarı alınması kaldırıldı. `syncScalePlacement` (app.js) durum kutusunun gerçek sol kenarını ölçer; kutu ölçeğe değerse ölçek üstüne alınır, değmezse alt kenarda kutuyla aynı hizada kalır. Açık kompakt lejant ölçeği örtüyorsa ölçek gizlenir (`engine.scaleHidden`). Motor son çizilen ölçeğin sağ kenarını `scaleRight` olarak tutar.
- **Lejant:** Açık kompakt lejant tam genişlik yerine içeriği kadar (en çok 330 px).
- **Doğrulama:** `node --test` 21/21. 800 px fare ile: ölçek alt kenarda, lejant ~250 px. 375 px dokunmatik: lejant açıkken ölçek gizli, kapalıyken alt kenarda. Konsolda hata yok.

## 2026-12-07 — Veri & Yöntem kaydırma kasması: özel kaydırma çubuğu kaldırıldı (dal: `topluluk-kaydirma`)

- **Neden:** Başsız Chrome 158 izleme kaydında (1280×800, dpr 1) pencere tekerlekle kaydırılırken her karede `#analyticsModal` katmanının tamamı (1280×713) yeniden boyanıyordu. Kaynak, global `::-webkit-scrollbar` özel çubuğu: Chrome bunu ana iş parçacığında çizip kaydırıcı katmanını geçersiz kılıyor. Ana iş parçacığında uzun kare yoktu; kasma boyama/raster yükünden.
- **Değişiklik:** `::-webkit-scrollbar` kuralları silindi; yerine `* { scrollbar-width: thin; scrollbar-color: var(--border-strong) transparent; }`.
- **Ölçüm:** Topluluk profilleri bölgesinde 30 tekerlek adımı: boyama 62 olay / 94 ms → 8 olay / 14 ms; BeginMainFrame 106 → 59 ms.
- **Doğrulama:** `node --test` 21/21; masaüstünde ince çubuk görünüyor. Mobilde tarayıcının kendi kaplama çubukları kullanılır.
- **Not:** Ölçüm betiği depoya girmedi (CDP ile `Tracing` + `Input.dispatchMouseEvent`).

## 2026-12-07 — PNG'de çevredeki iller soluk renkleriyle gösteriliyor

- Seçili il veya ilçenin PNG'sinde, kadraja giren çevre kara alanları ekrandaki haritayla aynı oranda soldurulur.
  Seçili yer tam renkli kalır ve lejant yerel alan paylarını gösterir.
- Doğrulama: `node --test` 21/21. Chrome'da açık tema masaüstü Bilecik ve 375 px koyu tema Bilecik Merkez
  PNG'leri indirildi. Seçimin içindeki ve başka ildeki örnek alanların renkleri ekran çizimiyle birebir eşleşti.
- Açık sorun: Test edilen akışlarda açık sorun bulunmadı. Sonraki adım: PNG örnekleri yerelde incelenebilir.

## 2026-12-07 — Masaüstünde lejant paneli açılıp kapanabiliyor

- Sol üstteki lejant düğmesi masaüstünde de görünür. Panel her sayfa açılışında açık başlar. Kapandığında
  harita alanı genişler ve grup seçimleri korunur. Mobilde tam lejant kapalı başlar ve mevcut çekmeceyi kullanır.
- Doğrulama: `node --test` 21/21. Chrome'da 1280 px masaüstü, 859/861 px görünüm geçişi ve 375 px dokunmatik
  görünümde açma, kapama, klavyeyle kullanım, kompakt lejant ve Kaynakça bağlantısı kontrol edildi.
- Açık sorun: Test edilen görünümlerde açık sorun bulunmadı. Sonraki adım: GitHub Pages yayını doğrulanır.

## 2026-12-07 — Uzun mobil ekranlarda altlık genişletildi

- Dik ekranda Türkiye ekrana sığdığında ayrıntılı altlık üstte ve altta yatay bir çizgiyle bitiyordu. Bu
  alanlar Natural Earth 5.1.2 kara ve kıyı geometrisiyle tamamlandı. İki altlık birleşimde birkaç harita
  birimi üst üste çizilir. İlk Türkiye kadrajı, idari sınırlar ve alan verileri korunur.
- Doğrulama: `node --test` 21/21. Chrome'da 320×1000, 375×812, 575×1000 ve 1280×800 görünümleri kontrol
  edildi. Eski canlı sürümdeki şeritler karşılaştırıldı, yeni birleşim örneklerinde düz kenar kalmadı.
  Van seçimi ve PNG indirme denendi. Ayrı iki veri üretiminde çıktı hash'leri eşleşti.
- Açık sorun: Yeni çevre katmanı yalnızca kara ve kıyı bağlamı sağlar. Sonraki adım: yayın onayından sonra
  aynı mobil görünümü canlı sitede doğrula.

## 2026-12-07 — Saf yardımcı fonksiyonlar ayrı dosyaya çıkarıldı

- **Değişiklik:** `js/app.js` içindeki DOM/motor/global durumdan bağımsız saf yardımcılar (`esc` ve `ESC` tablosu,
  `normalizeTr`, `slugTr`, `formatPct`, `formatCensusPct`, `formatKm2`, `formatCoord`, `rankName`) klasik betik
  olarak `js/yardimcilar.js` dosyasına taşındı ve `window.AtlasYardimci` üzerinden yayınlandı. `js/app.js` bu
  işlevleri yerel `const` destructuring ile alır; `index.html` içinde `js/yardimcilar.js`, `js/app.js` öncesine
  `defer` ve `?v=20261207-yardimcilar` etiketiyle eklendi (`app.js` etiketi de güncellendi). `test/yardimcilar.test.mjs`
  eklendi.
- **Doğrulama:** `node --test` 30/30 geçti; `for f in js/*.js; do node --check "$f"; done` hatasız. Yerel statik
  sunucuda 1280×800 masaüstü (`İskenderun` araması ve ilçe paneli) ile 375×812 mobil (`33` plaka araması,
  Mersin paneli ve 1965 anadil tablosu) konsol hatasız ve yatay taşmasız doğrulandı.
- **Açık sorun:** Yok.
- **Sonraki adım:** Dalı gözden geçirip ana dala birleştir; istenirse `app.js` içindeki diğer ayrıştırılabilir
  parçalar (ör. arama dizini) ayrıca değerlendirilebilir.

## 2026-12-07 — Veri & Yöntem penceresinin kaydırma alanı ayrıldı

- **Değişiklik:** Pencerenin kaydırılan içeriğine `contain: paint` eklendi. Chrome izinde içerik ayrı bir
  boyama bölgesi olarak görünüyor. CSS sürüm etiketi güncellendi.
- **Doğrulama:** `node --test` 56/56 geçti. 1280×800 başsız Chrome'da 4× işlemci yavaşlatmasıyla,
  ilk üç topluluk profili açıkken 30 tekerlek adımında en uzun kare aralığı iki eşleştirilmiş denemede
  83 → 33 ms ve 67 → 17 ms oldu. 375×812 dokunmatik emülasyonda dört kaydırmalık denemede iki sürüm de
  en çok 17 ms ölçüldü. Her iki boyutta bölüm kısayolları, profil açma ve kapatma, ilçe araması ve
  pencereyi kapatıp yeniden açma `file://` üzerinden doğrulandı.
- **Açık sorun ve sonraki adım:** Fiziksel telefon veya Safari ölçülmedi. Cihaza özgü takılma sürerse
  aynı kaydırma akışı o tarayıcıda ölçülebilir.

## 2026-12-07 — Mobilde lejant tam genişlikte ve alçak (dal: `t3/mobil-lejant`)

- **Değişiklik:** Dar ekranda (≤860 px) açık kompakt lejant artık haritanın tam genişliğini kaplıyor; grup adları
  iki sabit sütun yerine içerik genişliğinde satır satır akıyor, "Ayrıntılı lejant" bağlantısı akışın sonuna oturuyor.
  Kapalı lejant değişmedi. Yalnızca CSS değişti; `styles.css` önbellek etiketi `20261207-mobil-lejant` oldu.
- **Doğrulama:** `node --test` geçti. Başsız Chrome'da açık lejant yüksekliği 375 px dokunmatikte 185 → 110 px,
  412 px dokunmatikte ve 430 px farede 185 → 95 px; ad kırpılması, yatay taşma ve konsol hatası yok.
- **Açık sorun:** Fiziksel telefonda ve Safari'de denenmedi. Lejant açıkken ölçek (önceki gibi) gizleniyor.
- **Sonraki adım:** Onaydan sonra yayınla ve canlıda telefonla kontrol et.
