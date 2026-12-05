# PROGRESS.md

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

## 2026-12-05 — Haritada gezinme performansı (dal: `kaynak-wikimedia`, kaydedilmedi)

**Değişiklik:** `js/mapEngine.js` ağır taban katmanını (komşular, gruplar, il/ilçe sınırları, göller) görünümden %40
kenar paylı bir ara tuvale bir kez çiziyor; kaydırmada bu tuval yalnızca kopyalanıyor, yakınlaştırma sürerken
ölçekleniyor ve hareket durunca (200 ms) keskin olarak yeniden çiziliyor. Vurgu, etiketler, küme halkaları ve ölçek
her karede çizilmeye devam ediyor. Büyüteç ve PNG dışa aktarma önbelleği kullanmıyor.

**Doğrulama:** 1600×860 görünümde kare süresi kaydırmada ~4,8 ms, yakınlaştırmada ~4,4 ms; önbellek yenilemesi ~19 ms
(yalnızca kenar payı aşılınca ya da hareket bitince). `node --test` 11/11.
