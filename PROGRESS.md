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

## 2026-12-05 — Kaynak araştırması, “Diğer” grubunun kaldırılması ve canlı yayın güncellemesi

**Değişiklikler**
- Kaynak haritanın izi sürüldü: Reddit `r/MapPorn` (Aralık 2022, `u/Sinfestival`) paylaşımının yalnızca yeniden paylaşım olduğu, ilk sürümün Haziran 2019’da **Metin Can Babahan** imzasıyla, “Türkiye Etnik Haritası (kütüğe göre)” başlıklı güncellenmiş sürümün ise 24 Şubat 2020’de Facebook **Haritaları Seviyorum** sayfasında **Martin J. Brabham** adına yayımlandığı doğrulandı.
- Tüm arayüz (`index.html`, `js/data.js`, `js/app.js` PNG alt bilgisi) ve dokümantasyon (`README.md`, `AGENTS.md`, `package.json`) gerçek birincil kaynağa göre güncellendi.
- Haritada 0 km² / 0 doğrulanabilir piksel içeren 16. grup **“Diğer”** arayüzden (`js/data.js`, `index.html`, lejant, arama, analiz tablosu) kaldırıldı; lejant 15 grup gösterecek şekilde güncellendi (sınıflandırıcıdaki gri artefakt eleme kuralı korundu).
- `test/veri.test.mjs`, 15 aktif grubun `km2 > 0` olmasını ve gizlenen herhangi bir sınıfın kesinlikle `0 km²` olmasını doğrulayacak şekilde güncellendi.

**Doğrulama**
- `node --test`: 11/11 geçti.
- Masaüstü ve 375 px mobil görünümde tarayıcı doğrulaması yapıldı (0 konsol hatası).
- `main` dalına gönderildi ve GitHub Pages canlı yayınının yeni commit ile güncellendiği doğrulandı.

**Açık sorunlar**
- Metin Can Babahan / Martin J. Brabham kaynak haritasının ayrıntılı köy kaynakçası kamuya açık olarak bulunamadı; arayüzde bu sınırlılık açıkça belirtilmeye devam ediyor.

**Sonraki adım**
- Gerçek mobil cihazda dokunma testi; istenirse komşu ülke sınır altlığının detaylandırılması.
