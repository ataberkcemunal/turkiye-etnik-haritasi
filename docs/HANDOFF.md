# Devir özeti

Son güncelleme: 2026-12-13 21:56

## Durum

- Site yayında: <https://ataberkcemunal.github.io/turkiye-etnik-haritasi/> (GitHub Pages, `main`).
- Son yayınlanan iş: PR #30, mobilde tam genişlikte ve alçak lejant (2026-12-07, `29ba496`). CI ve Pages derlemesi başarılı.
- Araştırma kapsamı 81 il ve 973 ilçenin tamamında en az bir yerel kayda ulaştı; iddia denetim kuyruğu boş.
- Yarım kalan kod işi bilinmiyor.

## Kritik kararlar

- Kaynak, Commons'taki 3580×1504 özgün görseldir; etnik katman bu görselden deterministik üretilir.
- 0 km² çıkan 16. sınıf ("Diğer") arayüzde gösterilmez; 15 grup vardır.
- Komşu grupların sınırları ortak yaylarla çizilir (`traceLabelBoundaries`); ayrı çizim arada sahte şerit bırakıyordu.
- Tek kişinin DNA sonucu harita için kanıt sayılmaz.
- Logo tek kırmızı karoda beyaz silüettir; grup renklerini ve ay-yıldızı bilerek kullanmaz.
- Hazırlayan adı, konu hassas olduğu için yalnızca Veri & Yöntem penceresinde ve README'de yer alır.
- Varsayılan tema açıktır. Dış altlık yalnızca kara ve kıyı bağlamı sağlar.

## Açık sorunlar

- Mobil davranış (yakınlaştırma, pencere kaydırma, lejant) fiziksel telefonda ve Safari'de denenmedi.
- Yetkili idari sınır geometrisi bulunamadı; sınırlar yalnızca HGM çizgileriyle karşılaştırıldı
  ([ayrıntı](../research/SINIR-KARSILASTIRMA.md)).
- Beş ilçede yalnızca düşük güvenli yerel bulgu var ([rapor](../research/YEDINCI-TUR.md)).
- İmranlı/Cerit: Andrews s. 347 doğrudan görülmedi; köyün Kurmanci mi Zazaca mı konuştuğu belirsiz.
- Büyük grupların sınırlarında piksel düzeyinde sınıflandırma hatası olabilir.

## Sıradaki adımlar

1. Canlı siteyi gerçek telefonda ve Safari'de dene.
2. İstenirse `js/app.js` içindeki arama dizini gibi parçaları ayır.

## Doğrulama

- `node --test`; arayüz işlerinde masaüstü ve 375 px mobil tarayıcı kontrolü.
- Veri üretimi: `node tools/build-data.mjs`, araştırma: `node tools/build-research.mjs` (ön koşullar README'de).
- Eski işlerin ayrıntısı: [progress-archive.md](progress-archive.md) (yalnızca arayarak kullan).
