# Araştırma yöntemi ve çalışma planı

1. **Başlangıç sürümü.** Harita üretim hattını, kaynak görseli, elle işaretlenmiş pikselleri, idari geometriyi ve eski profilleri ayrı ayrı envantere al. Karşılaştırma tabanı `788d874` sürümüdür.
2. **Kaynak taraması.** Sayım serisini ve idari kapsamı resmî yayın ve akademik aktarımlardan kontrol et. Grupları ve yerleri hakemli araştırma, akademik monografi, arşiv veya resmî belgede doğrudan adı geçen gözlem birimine göre kaydet. İkincil atfı veya ortak temel veriyi ikinci bağımsız kanıt sayma.
3. **Yer başına inceleme.** Kaynağın yazısını, gözlem yılını, coğrafi kapsamını ve ilgili sayfa, tablo veya bölümünü kaydet. İl toplamını ilçeye, tek mahalle çalışmasını ilçe geneline taşımadan bulguyu kendi ölçeğinde yaz. Tarihsel yerleşim, yakın dönem saha gözlemi ve güncel sayısal dağılım farklı sorulardır.
4. **Harita karşılaştırması.** Boya sınıfını kaynak görüntünün gözlemi olarak kaydet. Bir topluluğun bir yerleşimde belgelenmesi o yerin tamamı için renk veya çoğunluk kararı doğurmaz. Piksel işleme hatası görsel karşılaştırmayla doğrulanırsa gerekçesi `data/manuel-inceleme.json` dosyasına eklenir ve türetilmiş dosyalar yeniden üretilir.
5. **Kayıt ve yayın öncesi kontrol.** İl ve ilçe kayıtlarını tekil anahtar, kaynak kimliği, bağlantı ve güven etiketi açısından denetle. Arayüz, Markdown ve JSON aynı kanıt dosyasından üretilir. Tam sayım, etnik kimliğe dayalı bir örneklem ve boyalı yüzey birbirine çevrilmez.

## Eski notların denetimi

Eski ilçe notları sayısal pay ve çoğunluk ifadeleri için tarandı. İlk öncelik grubundaki açık oranlar elle okundu. Her oran için kaynak, dönem ve payda arandı. Aynı ilçenin boyalı alanı yalnızca karşılaştırma için verildi. Bir saha çalışmasında bir topluluğun kaydedilmesi, eski nottaki oranı destekleyen bir ölçüm sayılmadı. Çoğunluk sözcükleriyle işaretlenen kalan kayıtlar bir inceleme kuyruğu oluşturur. [Sonuçlar ve inceleme kuyruğu](ILCE-IDDIALARI.md)

## Güven düzeyleri

| Düzey | Kapsam |
| --- | --- |
| Yüksek | Birbirinden bağımsız güçlü kanıtların doğrudan desteklediği dar iddia veya bir resmî tablonun tanımlı dönem ve kapsamına ilişkin doğrudan kayıt. |
| Orta | Tek sağlam çalışma, sınırlı alan araştırması veya dolaylı belge. Bulguyu araştırılan dönem ve yere bağlamak gerekir. |
| Düşük | Örneklem, kapsam veya kaynaklar arası uyuşmazlık nedeniyle teyidi sınırlı bulgu. |
| Belirsiz | Eldeki taramada iddiayı doğrulayacak yerel kanıt yok. Bu durum topluluğun yokluğuna ilişkin bilgi vermez. |

## Veri sınırları

- Afyonkarahisar, Artvin, Tokat ve Tunceli’nin 1965 payları, özgün Tablo 19’daki pozitif hücre sayılarının il nüfusuna bölünmesiyle hesaplandı. Her satır il toplamına eşit. Diğer il tabloları Livny aktarımına dayanır. [Özgün tablo](https://kutuphane.tuik.gov.tr/pdf/0015257.pdf#page=200) · [Doğrulanmış hücreler](sayim-1965-asli.json)
- 1965 tabloları dönemin idari sınırları ve konuşulan anadil sınıflarıyla okunur. Bazı eski iller bugün birden fazla ile bölünmüştür. 1965’te il statüsü olmayan yerler için dönemin başka bir iline ait yüzdeler gösterilmez.
- 2007 sonrası ADNKS ikamet, vatandaşlık ve diğer kayıtlı nüfus özelliklerini yayımlar. Bu istatistikler etnik öz kimlik dağılımı olarak kullanılamaz.
- KONDA 2010–2015 derlemesi örnekleme ve kategori bakımından sınırlıdır. İlçe dosyasında örneklem sayıları görünmediği ve pek çok tahminin yayımlanan aralığı sıfır genişlikte olduğu için bu aşamada atlasın ilçe panellerinde sayısal oran olarak kullanılmaz.
- Bir dil, inanç, mezhep, vatandaşlık veya bölgesel ad tek başına kişinin etnik kimliğini belirlemez. Kaynağın terimi amaca uygun yerde aktarılır. Tartışmalı kimlik ve dil sınıflandırmalarında ilgili çalışmanın kapsamı belirtilir.
- Kaynak haritanın beyanı ile akademik kanıt arasında doğrulanabilir köy envanteri ve örnekleme protokolü bulunamadı. Yüzölçümü istatistiği bir görsel ölçüm olarak kalır. Nüfus tahmini veya doğrulanmış etnik sınır çıkarılmaz.
- İlçelerin idari varlığı ve proje kapsamı ile etnografik kanıt durumu ayrı sayılır. Tamamlanan araştırma ve kaynak bulunamamış inceleme de ayrı durumlardır. Tek bulgulu bir kaydın yerel araştırması açıktır.

[Araştırma dizini](README.md) · [Kaynakça](KAYNAKLAR.md)

## Kaynak kaydı ve iddia denetiminin kapsamı

İdari dizindeki her il ve ilçede yerel bir kaynak kaydı bulunur. Güven düzeyi bulguya uygulanır. Yer adı, tarihsel belge, kurum veya seçili konuşurlar hakkında güçlü bir kaynak, aynı yerin bütün güncel demografik yapısını ölçmüş sayılmaz. Yalnızca düşük güvenli veya belirsiz dayanağı bulunan yerler sonuç raporunda ayrıca işaretlenir.

Önceki notların denetimi sayısal ifadeler ile çoğunluk belirten sözcüklere göre oluşturulan kuyruğu kapsar. Her denetim önceki ifadeyi, karşılaştırılan ölçeği ve ilgili kaynakları gösterir. Bir notun tarihsel ayrıntılarının desteklenmesi, güncel çoğunluk iddiasının doğrulandığı anlamına gelmez. HTTP denetimi ana kaynak adresinin erişim yanıtını ölçer. Akademik kanıtın içeriğini veya geçerliliğini değerlendirmek için kaynak metni ve yöntem ayrıca okunur. [Sonuç raporu](YEDINCI-TUR.md) · [İddia denetimi](ILCE-IDDIALARI.md)
