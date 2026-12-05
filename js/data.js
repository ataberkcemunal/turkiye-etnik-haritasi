// Türkiye Etnik Haritası — elle yazılan ansiklopedik içerik katmanı.
//
// İlkeler:
//  - Coğrafi alan iddiaları (hangi il/ilçede, ne kadar km²) ELLE YAZILMAZ; js/generated/* içindeki,
//    kaynak haritadan ölçülen verilerden çalışma anında üretilir (bkz. app.js).
//  - Buradaki metinler yalnızca grubun adı, dil ailesi, alt grupları, 1965 resmi sayımı anadil
//    verileri ve akademik/tarihsel kaynaklara (Andrews 1989/2002, DİE 1965, KONDA 2006) dayalı
//    genel arka planı içerir.
//  - Görüntüleme renkleri kaynak haritadakilerden farklıdır: her gruba bayrağıyla ya da yaygın sembolüyle
//    ilişkilendirilen renk verilmiştir; yaygın bir bayrağı olmayan gruplara ayırt edici bir renk seçilmiştir.
//    Sınıflandırmada kullanılan kaynak lejant renkleri data/renk-paleti.json içindedir.

window.SOURCES = {
  map: {
    label: 'Chepny, “Ethnic Structure of Turkish Republic” (Türkiye Etnik Haritası, kütüğe göre), Wikimedia Commons, 2021, CC BY-SA 4.0',
    short: 'Chepny / Wikimedia Commons (CC BY-SA 4.0)',
    url: 'https://commons.wikimedia.org/wiki/File:Ethnic_Structure_of_Turkish_Repuclic.png',
    license: 'https://creativecommons.org/licenses/by-sa/4.0/',
    note: 'Wikimedia Commons’a 17 Kasım 2021’de Chepny tarafından CC BY-SA 4.0 lisansıyla yüklenmiştir (3580×1504 PNG; yazar kaynak olarak Nisanyanmap.com ve “Türkiye’nin tüm illerindeki köylülerin ifadeleri”ni gösterir). Aynı haritanın daha eski sürümleri Haziran 2019’da Metin Can Babahan imzasıyla ve 24 Şubat 2020’de Facebook Haritaları Seviyorum sayfasında Martin J. Brabham adına paylaşılmıştır. Ayrıntılı köy kaynakçası ve yöntemi yayımlanmamıştır; “kütüğe göre” ifadesi haritanın kendi başlığıdır.'
  },
  census1965: {
    label: 'Devlet İstatistik Enstitüsü (DİE / TÜİK), 24 Ekim 1965 Genel Nüfus Sayımı — Nüfusun Sosyal ve Ekonomik Nitelikleri (anadil verilerinin yayımlandığı son resmi sayım)',
    url: 'https://en.wikipedia.org/wiki/1965_Turkish_census'
  },
  boundaries: {
    label: 'geoBoundaries — Türkiye ADM1/ADM2 (CC BY 4.0)',
    url: 'https://www.geoboundaries.org/'
  },
  andrews: {
    label: 'P. A. Andrews (ed.), Ethnic Groups in the Republic of Turkey, Wiesbaden: Reichert, 1989 (TAVO Beiheft B 60; 2002 Supplement & Index)',
    url: 'https://cir.nii.ac.jp/crid/1130000794971856384?lang=en'
  },
  nisanyan: {
    label: 'Sevan Nişanyan, Türkiye Yerleşim Birimleri Envanteri (Index Anatolicus / Nişanyan Yeradları)',
    url: 'https://www.nisanyanmap.com/'
  },
  konda: {
    label: 'KONDA, Toplumsal Yapı Araştırması (Biz Kimiz), 2006',
    url: 'https://konda.com.tr/report/97/who-are-we-social-structure-survey'
  },
  dundar: {
    label: 'Fuat Dündar, Türkiye Nüfus Sayımlarında Azınlıklar, İstanbul: Doz / Çiviyazıları, 1999'
  },
  jastrow: {
    label: 'Otto Jastrow, Die mesopotamisch-arabischen qǝltu-Dialekte (1978/1981) — Anadolu Kıltu Arapçası çalışmaları'
  }
};

window.ETHNIC_GROUPS = [
  {
    id: 1,
    name: 'Türkler',
    color: '#E30A17',
    family: 'Türk dilleri (ağırlıkla Oğuz/Güneybatı kolu; ayrıca Kıpçak kolu lehçeleri)',
    subgroups: 'Yörükler ve Türkmenler (Avşar, Çepni, Tahtacı, Barak, Abdal vb.), yerli Marmara/Batı Anadolu Türkleri (Manavlar), Balkan ve Girit muhacirleri, Azerbaycan Türkleri, Karapapaklar/Terekemeler, Ahıska Türkleri, Kırım ve Nogay Tatarları, Gagavuz ve diğer Türk dilli topluluklar.',
    census1965: '28.289.680 kişi anadil (%90,12); ek olarak 1.387.139 kişi ikinci dil olarak Türkçe beyan etmiştir (toplam 31.391.421 nüfus içinde).',
    summary: 'Anadolu ve Trakya’nın büyük bölümünü oluşturan en geniş dil ve kimlik grubudur. Kaynak harita, Türk dilli tüm tarihsel ve göçmen alt toplulukları tek renkte birleştirir.',
    history: '11. yüzyıldan itibaren Oğuz-Türkmen boylarının Anadolu’ya yerleşmesiyle şekillenmiş; 19. ve 20. yüzyıllarda Kırım, Kafkasya (Ahıska, Karapapak, Azerbaycan) ve Balkanlar’dan (Rumeli, Girit, Bulgaristan, Yunanistan, Yugoslavya) gelen büyük muhacir ve mübadil dalgalarıyla zenginleşmiştir. P. A. Andrews (1989), Türkiye’deki Türk dilli toplulukları Sünni/Alevi, Yörük/Türkmen, Tahtacı, Azeri, Karapapak, Kırım Tatarı, Nogay, Karaçay-Malkar, Kumuk ve Özbek/Kazak gibi alt başlıklarda ayrıntılı inceler.',
    mapNote: 'Kaynak harita Yörük, Manav, Çepni, Tahtacı, Azerbaycan Türkü (Iğdır/Kars), Karapapak/Terekeme (Kars/Ardahan/Erzurum/Sivas), Ahıska Türkü, Kırım/Nogay Tatarı (Eskişehir/Polatlı/Konya) ve Balkan Türklerini ayırmadan tek “Türkler” renginde gösterir. Bazı yerlerdeki Afro-Türk veya Giritli yerleşimleri de bu geniş alanın içinde kalır.',
    note: 'KONDA (2006) araştırmasında yetişkin nüfus içinde kendini Türk olarak tanımlayanların oranı %78,1 (yerel/Türkmen vb. alt tanımlarla birlikte %80’in üzerinde) ölçülmüştür.',
    compareWith: [2, 4, 5]
  },
  {
    id: 2,
    name: 'Kürtler',
    color: '#2E9E48',
    family: 'Hint-Avrupa · Batı İranî (ağırlıkla Kurmanci; yer yer Şeyhbızınî/Güney Kürtçe ağızları)',
    subgroups: 'Doğu ve Güneydoğu Anadolu Kurmanci konuşurları (ağırlıkla Şafii Sünni, ayrıca Alevi ve tarihsel olarak Yezidi topluluklar), Orta Anadolu Kürtleri (Canbeg, Rişvan, Şeyhbızınî, Cihanbeyli/Haymana/Kulu/Kırşehir havzası), Koçgiri ve Fırat boyu Alevi Kürt toplulukları.',
    census1965: '2.219.502–2.233.071 kişi anadil (~%7,08) ve 429.168 kişi ikinci dil olarak kaydedilmiştir (1965 sayımında Zazaca ayrı kalem olarak yazılmıştır).',
    summary: 'Türkiye’nin en kalabalık ikinci etnik-dilsel grubudur. Kırsal yerleşim olarak Doğu ve Güneydoğu Anadolu’da geniş bir kuşak oluştururken, 17.–19. yüzyıl iskânlarıyla oluşmuş Orta Anadolu Kürt yerleşimleri ve büyük metropollerdeki yoğun kentsel nüfusla ülkenin geneline yayılır.',
    history: 'Geleneksel olarak Doğu ve Güneydoğu Anadolu’da yerleşik olan Kurmanci konuşan topluluklar, Osmanlı döneminde (özellikle 16.–19. yüzyıllar arasında) yürütülen aşiret iskânları ve göçlerle Konya, Ankara (Haymana, Polatlı, Balâ, Şereflikoçhisar), Kırşehir, Aksaray, Sivas, Yozgat, Çorum ve Tokat kırsalına da yerleşmiştir. 1960’lardan itibaren hızlanan iç göçle İstanbul, İzmir, Adana, Mersin, Antalya, Bursa ve Ankara’da büyük kentsel Kürt nüfusları oluşmuştur.',
    mapNote: 'Alan ≠ nüfus: Haritada boyanan yüzey yalnızca kırsal yerleşme dokusunu yansıtır; İstanbul, İzmir, Mersin, Adana, Antalya ve Bursa gibi metropollerdeki milyonlarca kentsel Kürt nüfusu bu haritada görünmez. Ayrıca Sivas–Tunceli–Malatya–Erzincan–Bingöl geçiş hattında Kurmanci ile Zazaca konuşan köyler iç içe geçtiğinden kaynak haritadaki sınırlar yaklaşık kabul edilmelidir.',
    note: 'KONDA’nın 2006 araştırmasında Kürt ve Zaza kimliğini birlikte benimseyenlerin toplam nüfus içindeki tahmini payı yaklaşık %15,7 (yetişkinlerde %13,4) olarak hesaplanmıştır; haritadaki alan payıyla doğrudan kıyaslanmamalıdır.',
    compareWith: [4, 3, 1]
  },
  {
    id: 3,
    name: 'Araplar',
    color: '#2B2B2B',
    darkColor: '#56606E',
    family: 'Afro-Asyatik · Sami (Levant/Çukurova Arapçası, Kuzey Mezopotamya Kıltu Arapçası ve Bedevi/Şavî lehçeleri)',
    subgroups: 'Hatay–Adana–Mersin Arap Alevileri (Nusayriler), Hatay Ortodoks Hristiyan Arapları (Antakya Rum Ortodoks cemaati) ve Sünni Arapları; Şanlıurfa (Harran–Akçakale–Ceylanpınar–Viranşehir) Şavî/Bedevi Arapları; Mardin–Siirt–Batman–Bitlis (Mutki)–Muş (Hasköy)–Diyarbakır (Lice/Oyuklu) Kıltu Arapçası konuşan yerleşik Araplar ve Mhallamiler.',
    census1965: '365.340 kişi anadil (%1,16) ve 167.924 kişi ikinci dil olarak kaydedilmiştir (en yüksek iller: Hatay 127.072, Mardin 79.687, Şanlıurfa 51.090, Siirt 38.273, Adana 22.356, Mersin 9.430, Muş 3.575, Bitlis 3.263).',
    summary: 'Türkiye’nin güney sınır kuşağında ve Güneydoğu–Doğu Anadolu’nun belirli dağlık ve ova havzalarında köklü tarihsel yerleşimlere sahip toplulukları kapsar; dilsel ve mezhepsel açıdan üç ana kola ayrılır.',
    history: 'Akdeniz kıyısındaki Levant/Çukurova Arapları (başta Hatay, Adana ve Mersin’deki Arap Alevileri/Nusayriler ile Antakya’daki Hristiyan Ortodoks ve Sünni Araplar) köklü yerel topluluklardır. Şanlıurfa ovasındaki (Harran, Akçakale, Ceylanpınar) Arap aşiretleri Kuzey Suriye/Cezire sürekliliğinin parçasıdır. Mardin (Artuklu, Midyat, Ömerli, Savur, Yeşilli), Siirt (Merkez, Tillo), Batman (Sason, Kozluk, Gercüş), Bitlis (Mutki, Güroymak), Muş (Hasköy) ve Diyarbakır (Lice/Oyuklu) hattında ise dilbilimde Otto Jastrow’un sınıfladığı kadim Anadolu Kıltu (Qeltu) Arapçası konuşan topluluklar ve Mhallamiler yaşar.',
    mapNote: 'Kaynak harita Türkiye Cumhuriyeti vatandaşı yerli Arap topluluklarının kırsal dağılımını hedef alır (2011 sonrası Suriyeli göçmen nüfusunu göstermez). Adana (Seyhan, Yüreğir), Mersin (Akdeniz, Tarsus) ve İskenderun/Antakya kent merkezlerindeki yoğun Arap Alevi nüfusu, kırsal haritada gerçek nüfus ağırlığından daha küçük görünür. Eskişehir/Seyitgazi’deki tekil kahverengi nokta kaynak haritadan gelmekte olup yerel tarihsel yerleşme iddiası olarak temkinle okunmalıdır.',
    compareWith: [14, 2, 1]
  },
  {
    id: 4,
    name: 'Zazalar',
    color: '#F2C200',
    family: 'Hint-Avrupa · Kuzeybatı İranî (Zazaca / Kırmancki, Dimilki, Kirmancki)',
    subgroups: 'Kuzey Zazaları (ağırlıkla Alevi: Tunceli/Dersim, Erzincan, Sivas doğusu, Muş/Varto, Erzurum/Hınıs–Tekman–Çat, Bingöl/Kiğı–Yayladere–Adaklı); Merkez ve Güney Zazaları (ağırlıkla Sünni [Şafii ve Hanefi]: Bingöl/Merkez–Genç–Solhan, Elazığ/Palu–Kovancılar–Maden–Arıcak–Alacakaya, Diyarbakır/Dicle–Hani–Lice–Kulp–Ergani–Çermik–Eğil, Şanlıurfa/Siverek, Adıyaman/Gerger, Aksaray/Ekecik, Bitlis/Mutki).',
    census1965: '150.644 kişi anadil (%0,48) ve 20.413 kişi ikinci dil olarak kaydedilmiştir; ancak araştırmacılar (Dündar 1999, Andrews 1989) 1965 sayımında birçok Zazaca konuşurunun Kürtçe veya Türkçe hanelerine yazıldığını belirtir.',
    summary: 'Yukarı Fırat ve Yukarı Dicle havzasında yoğunlaşan, Kuzeybatı İranî dillerin Zaza-Gorani koluna bağlı Zazacayı konuşan topluluktur. Kuzeyde Alevi, güneyde ve merkezde ağırlıkla Sünni iki büyük kültürel-mezhepsel kuşak oluşturur.',
    history: 'Tunceli (Dersim), Bingöl, Elazığ, Diyarbakır kuzeyi, Erzincan ve Şanlıurfa (Siverek) Zazaların tarihsel ana yerleşim alanıdır. Osmanlı dönemindeki göçlerle Sivas (Kangal, Ulaş, Zara, Divriği), Erzurum (Hınıs, Tekman, Çat, Aşkale), Muş (Varto), Aksaray (Ekecik köyleri) ve Konya (Ereğli) kırsalında da Zaza köyleri oluşmuştur. Zazaların Kürt üst kimliği içinde mi yoksa ayrı bir etnik topluluk olarak mı değerlendirileceği toplumsal ve akademik alanda farklı yaklaşımlara konu olmaktadır; dilbilimsel olarak Zazaca ve Kurmanci karşılıklı anlaşılabilirlik düzeyi sınırlı iki ayrı Kuzeybatı İranî dildir.',
    mapNote: '1965 resmi sayımında Tunceli’de Zazaca anadil yalnızca %1,54 (2.370) görünürken kaynak harita Tunceli’nin büyük bölümünü Zaza boyar; bu fark 1965 sayımındaki kodlama/beyan pratiklerinden kaynaklanır. Kaynak harita Zazaları Kürtlerden ayrı bir sınıf olarak gösterir.',
    compareWith: [2, 1]
  },
  {
    id: 5,
    name: 'Kuzey Kafkas halkları',
    color: '#0B5D3B',
    family: 'Kuzeybatı Kafkas (Adigece/Çerkesçe, Abhazca/Abazaca, Ubıhça), Kuzeydoğu Kafkas (Çeçence, İnguşça, Avarca, Lezgice, Dargince, Lakça) ve İranî (Osetçe) + Türkî (Karaçay-Malkar, Kumuk)',
    subgroups: 'Adıgeler/Çerkesler (Kabardey, Abzeh, Şapsığ, Hatukay, Bjeduğ, Besleney, Çemguy, Mahoş), Abhazlar ve Abazalar (Apsuva, Aşharuva, Tapanta), Ubıhlar (dili 1992’de Tevfik Esenç ile son bulmuştur), Çeçenler ve İnguşlar, Osetler (Digor/İron), Dağıstan halkları (Avar, Lezgi, Lak, Dargin, Kumuk) ve tarihsel göç bağlamında Karaçay-Malkarlar.',
    census1965: 'Çerkesçe 58.339 (%0,19), Abazaca 4.563–10.643, Çeçence 7.563 kişi anadil olarak kaydedilmiştir (ikinci dil bilenlerle birlikte 120.000’in üzerinde konuşur; 1965’te pek çok Kuzey Kafkas kökenli yurttaş anadilini Türkçe beyan etmiştir).',
    summary: '19. yüzyıldaki Rus-Kafkas Savaşları ve 1864 Büyük Kafkas Sürgünü sonrasında Osmanlı topraklarına iskân edilen çok dilli Kuzey Kafkas topluluklarını tek çatıda toplar.',
    history: '1858–1864 arasındaki büyük sürgün ve 1877–1878 (93 Harbi) göçleriyle yüz binlerce Kuzey Kafkasyalı Anadolu’ya yerleştirilmiştir. Başlıca yoğunlaşma kuşakları şunlardır: Kayseri–Sivas–Kahramanmaraş–Adana (Uzunyayla: Pınarbaşı, Göksun, Gürün, Şarkışla, Yıldızeli, Tufanbeyli), Güney Marmara (Balıkesir Manyas–Gönen–Susurluk–Bandırma, Bursa İnegöl–Mustafakemalpaşa–Karacabey, Çanakkale Biga), Doğu Marmara–Batı Karadeniz (Sakarya Hendek–Akyazı–Sapanca, Düzce Merkez–Gölyaka–Gümüşova–Kaynaşlı, Kocaeli Kartepe), Orta Karadeniz (Samsun Çarşamba–Terme–Ladik–Vezirköprü–Kavak, Sinop Erfelek–Ayancık, Tokat Erbaa–Turhal–Zile–Pazar, Çorum, Amasya, Yozgat) ile Doğu Anadolu’da Muş (Varto, Bulanık), Bitlis (Ahlat, Adilcevaz), Bingöl (Yedisu) ve Kars (Sarıkamış) Çeçen/Oset/Çerkes köyleridir.',
    mapNote: 'Kaynak harita Adıge/Çerkes, Abhaz, Çeçen, Oset ve Dağıstanlı köylerini tek renkte birleştirir. Eskişehir, Kayseri, Düzce, Sakarya, Samsun ve Balıkesir kent merkezlerindeki yoğun Kuzey Kafkas nüfusu kırsal noktalara ek olarak değerlendirilmelidir.',
    compareWith: [6, 1]
  },
  {
    id: 6,
    name: 'Gürcüler',
    color: '#F6B5B5',
    family: 'Güney Kafkas / Kartvel (Gürcüce — Acar, Şavşat/İmerhev, Maçahel ve Batum ağızları)',
    subgroups: 'Artvin’in yerli (otokton) Gürcüleri (Borçka/Maçahel, Murgul, Şavşat/İmerhev, Artvin Merkez, Ardanuç, Yusufeli) ve 1877–1878 (93 Harbi) sonrası Batum–Çürüksu–Acaristan hattından göç ederek Karadeniz ile Marmara’da köyler kuran muhacir Gürcüler (Çveneburiler).',
    census1965: '34.330 kişi anadil (%0,11) ve 44.934 kişi ikinci dil olarak kaydedilmiştir (en yüksek iller: Artvin 7.698, Ordu 4.815, Sakarya 4.535, Bursa 2.938, Kocaeli 2.755, Samsun 2.350, Giresun 2.029, Bolu/Düzce 1.541, Amasya 1.378, Balıkesir 1.273, Sinop 1.144).',
    summary: 'Güney Kafkas (Kartvel) dil ailesine mensup Gürcüce konuşan Müslüman topluluklardır. Artvin’de köklü yerli yerleşimler, Orta Karadeniz ve Doğu/Güney Marmara’da ise çok sayıda 93 Harbi muhacir köyü oluştururlar.',
    history: 'Artvin (Borçka, Murgul, Şavşat, Merkez) tarihsel Tao-Klarceti/Acaristan kültür alanının parçasıdır. 1877–1878 Osmanlı-Rus Savaşı’nda Batum ve çevresinin Rus yönetimine geçmesiyle on binlerce Müslüman Gürcü Anadolu’ya göç ederek Ordu (Ünye, Fatsa, Kumru, Perşembe, Çaybaşı), Giresun (Bulancak, Keşap, Dereli), Samsun (Salıpazarı, Terme, Çarşamba, Bafra), Amasya (Merkez, Taşova), Tokat (Niksar, Erbaa), Sinop, Düzce (Yığılca, Çilimli, Kaynaşlı), Sakarya (Sapanca, Hendek, Kocaali, Geyve), Kocaeli (Gölcük), Yalova, Bursa (İnegöl, İznik, Gemlik, Karacabey, Kestel, Orhangazi), Bilecik (Osmaneli) ve Balıkesir (Gönen, Manyas) kırsalına iskân edilmiştir.',
    mapNote: 'Kayıpsız 3580×1504 görselde Ordu (Ünye/Fatsa), Balıkesir (Gönen/Manyas) ve Sakarya/Samsun’daki çok sayıda Gürcü köyü net biçimde ayrışır. Hatay (Dörtyol/Payas) ve Adana (Ceyhan) çevresindeki birkaç açık yeşil nokta kaynak haritada Gürcü boyanmış olup yerel iskân kayıtlarıyla temkinli karşılaştırılmalıdır.',
    compareWith: [7, 5, 1]
  },
  {
    id: 7,
    name: 'Lazlar',
    color: '#1BA6B5',
    family: 'Güney Kafkas / Kartvel · Zan kolu (Lazca / Lazuri — Pazar, Ardeşen, Fındıklı-Arhavi ve Hopa ağızları)',
    subgroups: 'Doğu Karadeniz yerli Lazları (Rize: Pazar, Ardeşen, Fındıklı, Çamlıhemşin; Artvin: Arhavi, Hopa, Kemalpaşa, Borçka) ve 1877–1878 (93 Harbi) sonrasında Batum/Hopa hattından Marmara ve Batı/Orta Karadeniz’e yerleşen muhacir Lazlar.',
    census1965: '26.007 kişi anadil (%0,08) ve 55.158 kişi ikinci dil olarak kaydedilmiştir (en yüksek iller: Artvin 12.093, Rize 5.754, Sakarya 2.671, Kocaeli 2.264, Bolu/Düzce 1.791, Bursa 517).',
    summary: 'Güney Kafkas dil ailesinin Zan kolundan Lazcayı konuşan, tarihsel olarak Rize’nin doğusu ile Artvin kıyısında (Lazona) yerleşik Karadeniz halkıdır.',
    history: 'Antik Kolkhis/Lazika kültürünün devamı olan Lazlar, Rize’nin Pazar (Atina) ilçesinden başlayarak Ardeşen, Fındıklı, Arhavi, Hopa ve Kemalpaşa kıyı ve vadilerinde otokton olarak yaşarlar. 93 Harbi sonrasında Batum ve çevresinden göç eden Laz muhacirler Düzce (Merkez, Akçakoca), Sakarya (Sapanca, Pamukova, Geyve), Kocaeli (Kartepe, Gölcük, Karamürsel), Yalova (Merkez, Çınarcık, Termal, Armutlu), Bursa (Gemlik, Karacabey, Gürsu, İznik) ile Samsun, Tokat ve Amasya’nın bazı köylerine yerleşmiştir.',
    mapNote: 'Halk arasında tüm Doğu Karadenizliler için kullanılan “Laz” sözcüğü etnik tanım değildir; Trabzon ve Rize’nin batısı etnik olarak Laz değildir. Kaynak haritada Gümüşhane (Torul, Merkez) ve Bayburt’ta görünen birkaç çivit mavisi nokta 93 Harbi muhacirliği veya kaynak haritanın geniş yorumu olarak değerlendirilmeli; akademik kaynaklar (Andrews 1989, DİE 1965) Torul ve Bayburt’ta yerli Lazca dil havzası kaydetmez.',
    compareWith: [6, 8, 1]
  },
  {
    id: 8,
    name: 'Ermeniler/Hemşinliler',
    color: '#F28C28',
    family: 'Hint-Avrupa · Ermeni kolu (Batı Ermenicesi ve Doğu Hemşince / Homşetsma); Batı Hemşinlileri Türkçe konuşur',
    subgroups: 'Batı Hemşinlileri (Müslüman, Türkçe konuşan: Rize Çamlıhemşin, Hemşin, Çayeli, İkizdere, Pazar ve Trabzon Araklı/Sürmene ile Erzurum İspir/Tortum ve Artvin Yusufeli vadileri); Doğu Hemşinlileri (Müslüman, Ermenicenin arkaik lehçesi Homşetsma konuşan: Artvin Hopa, Kemalpaşa, Borçka ile 93 Harbi muhaciri Düzce/Akçakoca ve Sakarya/Hendek–Kocaali–Karasu köyleri); Hristiyan Ermeniler (başta İstanbul cemaati ve Hatay/Samandağ Vakıflı Köyü).',
    census1965: '33.094 kişi anadil (%0,11) ve 22.260 kişi ikinci dil olarak kaydedilmiştir (İstanbul 29.479; Kastamonu 849, Bolu/Düzce 488, Hatay 376, Sinop 228, Sivas 217, Amasya 208, Malatya 148, Diyarbakır 134, Yozgat 118, Siirt 98). 1965 sayımında Rize ve Artvin’deki Müslüman Hemşinliler büyük ölçüde Türkçe hanesinde sayılmıştır.',
    summary: 'Kaynak harita, Hristiyan Ermeniler ile Doğu Karadeniz kökenli Müslüman Hemşinlileri tarihsel-dilsel akrabalık gerekçesiyle tek kategoride birleştirir; oysa iki topluluk dinî, kültürel ve öz-tanımlama bakımından belirgin biçimde ayrışır.',
    history: 'Hemşinliler, Orta Çağ’da Hemşin (Rize) yöresine yerleşen toplulukların Osmanlı döneminde İslamiyet’i kabul eden torunlarıdır. Rize’deki Batı Hemşinlileri günlük yaşamda Karadeniz Türkçesi konuşurken, Artvin Hopa/Kemalpaşa’daki Doğu Hemşinlileri ve 93 Harbi’nde Düzce (Akçakoca Hemşin Köyü) ile Sakarya’ya (Hendek, Kocaali, Karasu) göçen toplulukların bir kısmı Hemşinceyi (Homşetsma) korumuştur. Erzurum İspir (Hodiçor/Sırakonaklar) ve Tortum/Yusufeli hattına 1915 sonrasında Rize’den Hemşinli yaylacı aileler yerleşmiştir. Türkiye’deki Hristiyan Ermeni nüfusunun büyük çoğunluğu İstanbul’da yaşarken, Hatay Samandağ’daki Vakıflı Türkiye’nin kalan tek Ermeni köyüdür.',
    mapNote: 'Kayıpsız 3580×1504 görselde Hatay/Samandağ (Vakıflı), Artvin (Hopa/Kemalpaşa/Borçka Doğu Hemşinlileri), Düzce/Akçakoca, Sakarya (Hendek/Kocaali/Karasu), Kastamonu (Taşköprü) ve Yozgat (Sarıkaya) noktaları açıkça seçilir. Buna karşılık İstanbul’daki on binlerce Ermeni yurttaş kırsal haritada görünmez.',
    compareWith: [7, 6, 1]
  },
  {
    id: 9,
    name: 'Rumlar/Yunanlar',
    color: '#0D5EAF',
    family: 'Hint-Avrupa · Yunan (Helen) kolu (Doğu Karadeniz Romeykası / Pontus Rumcası, Ege-İstanbul Rumcası ve Girit Rumcası)',
    subgroups: 'Trabzon iç vadilerinde (Çaykara, Dernekpazarı, Köprübaşı, Tonya, Maçka, Of) yaşayan ve arkaik Yunanca (Romeyka) konuşan Müslüman yerli topluluklar; Lozan Mübadelesi’nden muaf tutulan İstanbul, Gökçeada (İmroz) ve Bozcaada (Tenedos) Ortodoks Rum cemaati; ayrıca 1897–1924 arasında adadan göçen ve kuşaklar boyunca Girit Rumcasını (Kritika) konuşan Müslüman Giritli muhacir/mübadil yerleşimleri (Ege, Marmara, Antalya, Mersin).',
    census1965: '48.096 kişi anadil (%0,15) ve 78.941 kişi ikinci dil olarak kaydedilmiştir (İstanbul 35.097, Çanakkale/Gökçeada–Bozcaada 5.258, Trabzon 4.535, İzmir 898, Hatay 767, Balıkesir 236, Afyon 169, Mersin 137, Ankara 124).',
    summary: 'Kaynak harita; Trabzon’daki Romeyka konuşan Müslüman toplulukları, Gökçeada’daki Ortodoks Rum köylerini ve Batı/Güney kıyılarındaki Giritli/Rumca konuşan muhacir izlerini tek renkte toplar.',
    history: '1923 Türkiye-Yunanistan Nüfus Mübadelesi ile Anadolu’daki Ortodoks Rum nüfusunun büyük bölümü Yunanistan’a göç etmiş; yalnızca İstanbul, Gökçeada (Dereköy, Tepeköy, Zeytinliköy, Bademli) ve Bozcaada Rumları mübadeleden muaf tutulmuştur. 1955 ve 1964 olayları sonrası İstanbul ve Gökçeada Rum nüfusu keskin biçimde azalmıştır. Buna karşılık Trabzon’un Çaykara, Dernekpazarı, Tonya, Maçka ve Köprübaşı vadilerindeki Müslüman halk arasında antik Yunancaya yakın arkaik Romeyka bugün de yaşatılmaktadır. Ege ve Akdeniz kıyılarında (Kuşadası, Bodrum, Erdek, Antalya, Mersin, Silivri) ise 19.–20. yüzyıl Girit/Ege muhacirlerinin kültürel izleri bulunur.',
    mapNote: 'Kayıpsız 3580×1504 görselde Gökçeada (Zeytinliköy–Tepeköy–Dereköy hattı) ve Trabzon Romeyka vadileri (Çaykara, Dernekpazarı, Maçka, Köprübaşı, Tonya) net biçimde görünür. Silivri, Çatalca, Kuşadası, Germencik, Bodrum, Muratpaşa, Mersin, Erzin, Orhangazi ve Niğde’deki küçük zeytin yeşili noktalar kaynak haritada işaretlenmiş olup bunların önemli bölümü Giritli/mübadil veya tarihsel Rumca konuşan topluluk izlerine işaret eder.',
    compareWith: [7, 1]
  },
  {
    id: 10,
    name: 'Arnavutlar',
    color: '#6B0F1A',
    family: 'Hint-Avrupa · Arnavutça (Gega ve Toska lehçeleri)',
    subgroups: '19. yüzyıl sonu (93 Harbi), 1912–1913 Balkan Savaşları ve 1950’ler Yugoslavya (Kosova, Makedonya, Sancak, Karadağ) göçleriyle gelen Müslüman Arnavut toplulukları.',
    census1965: '12.832 kişi anadil (%0,04) ve 39.613 kişi ikinci dil olarak kaydedilmiştir (en yüksek iller: İstanbul 4.341, Bursa 1.928, İzmir 1.265, Tokat 964, Ankara 833, Sakarya 794, Samsun 610, Adana 483, Amasya 336, Manisa 192, Kayseri 160, Kırklareli 144).',
    summary: 'Balkan göçleriyle Türkiye’ye yerleşen Arnavut kökenli topluluklardır. Büyük çoğunluğu kentlerde (İstanbul, Bursa, İzmir, Ankara, Tekirdağ, Sakarya) yaşamakla birlikte kırsal köy yerleşimleri de bulunur.',
    history: '1877–1878 Osmanlı-Rus Savaşı, 1912–1913 Balkan Savaşları ve 1953–1967 arasında Yugoslavya ile yapılan serbest göç anlaşmaları sonucunda Kosova, Kuzey Makedonya, Güney Sırbistan ve Arnavutluk’tan yüz binlerce Arnavut Türkiye’ye göç etmiştir. Çoğunlukla İstanbul (Bayrampaşa, Gaziosmanpaşa, Zeytinburnu, Küçükçekmece, Pendik), Bursa, İzmir ve Sakarya gibi sanayi kentlerine yerleşmiş; ayrıca Trakya (Keşan, Meriç, Uzunköprü, Malkara), Samsun (Bafra, 19 Mayıs, Alaçam), Ege (Urla, Foça, Kuşadası, Koçarlı), Eskişehir, Bursa, Adana (Ceyhan), Niğde ve Yozgat kırsalında Arnavut köyleri kurulmuştur.',
    mapNote: 'Kayıpsız 3580×1504 görselde 37 Arnavut köy noktası doğrulanmıştır; ancak Arnavut kökenli Türkiye vatandaşlarının ezici çoğunluğu kentlerde yaşadığı için kırsal haritada küçük noktalar olarak görünürler.',
    compareWith: [11, 13, 1]
  },
  {
    id: 11,
    name: 'Boşnaklar',
    color: '#1C2F8F',
    family: 'Hint-Avrupa · Güney Slav (Boşnakça / Bosanski)',
    subgroups: '1878 Avusturya-Macaristan işgali sonrası Bosna-Hersek’ten göç edenler ve 1912–1968 arasında Sancak (Novi Pazar, Sjenica, Tutin, Bijelo Polje) ve Karadağ’dan gelen Boşnak muhacirleri.',
    census1965: '17.627 kişi anadil (%0,06) ve 34.892 kişi ikinci dil olarak kaydedilmiştir (1965 sayımında ek olarak 6.599 kişi Sırpça anadil ve 58.802 kişi ikinci dil beyan etmiştir; en yüksek iller: Kocaeli 3.827, İstanbul 3.072, Sakarya 2.899, İzmir 2.349, Bursa 1.169, Kırklareli 1.148, Çanakkale 516, Sivas 515, Edirne 329, Balıkesir 314, Adana 312).',
    summary: 'Bosna-Hersek ve Sancak kökenli Müslüman Güney Slav göçmenlerinin kurduğu kent mahalleleri ve kırsal köyleri kapsar.',
    history: '1878 Berlin Antlaşması’yla Bosna-Hersek’in Avusturya-Macaristan yönetimine bırakılmasının ardından başlayan göçler, 1908 ilhakı, Balkan Savaşları ve 1950’ler–1960’lar Yugoslavya göçleriyle sürmüştür. Kentlerde İstanbul (Bayrampaşa/Yıldırım, Gaziosmanpaşa, Pendik/Sapanbağları, Çekmeköy), İzmir (Bornova/Çamdibi, Foça, Aliağa, Urla), Sakarya (Adapazarı, Serdivan), Kocaeli (Karamürsel, Gölcük) ve Bursa (İnegöl, Orhangazi, Kestel) başlıca merkezlerdir; kırsalda ise Kırklareli (Demirköy, Pınarhisar), Çanakkale (Lapseki), Balıkesir (Burhaniye, Gömeç, Ayvalık), Eskişehir (Sivrihisar, Mihalıççık), Ankara (Polatlı, Haymana), Kütahya, Afyonkarahisar (Sandıklı), Kayseri (Yeşilhisar, Sarıoğlan), Sivas (Zara, Gemerek), Niğde, Adana (Sarıçam, Ceyhan), Aydın (Söke, Didim, Kuşadası) ve Antalya (Elmalı) köyleri dikkat çeker.',
    mapNote: 'Kayıpsız 3580×1504 görselde 50 doğrulanmış Boşnak yerleşim kümesi (İstanbul Bayrampaşa ve Gaziosmanpaşa dahil) seçilebilmektedir; yine de metropollerdeki geniş Boşnak nüfusunun tamamı kırsal ölçeğe sığmaz.',
    compareWith: [10, 13, 1]
  },
  {
    id: 12,
    name: 'Çingeneler/Romanlar',
    color: '#8BC34A',
    family: 'Hint-Aryan (Romanca / Romani, Domari ve Ermenice karma sözvarlıklı Lomavren)',
    subgroups: 'Romanlar (Romlar — ağırlıkla Trakya, Marmara, Ege, Batı Karadeniz ve Batı/Orta Anadolu); Domlar (yerelde Mıtırb/Karaçi/Gurbet — Güneydoğu Anadolu, Doğu Anadolu ve Çukurova); Lomlar / Poşalar (Kuzeydoğu Anadolu ve Doğu Karadeniz: Artvin, Erzurum, Ardahan, Kars, Bayburt, Sivas, Tokat). (Anadolu Abdalları ise kültürel-tarihsel olarak Türkmen/Alevi kökenli ayrı bir topluluk sayılır.)',
    census1965: '1965 sayımında Romanca/Domari/Lomavren ayrı dil sütunu olarak yayımlanmamış, büyük çoğunluk Türkçe veya Kürtçe anadil hanelerinde kaydedilmiştir.',
    summary: 'Kökeni Hint altkıtasına uzanan, Türkiye’de üç farklı tarihsel-dilsel kol (Batı’da Romanlar, Güney/Güneydoğu’da Domlar, Kuzeydoğu’da Lomlar/Poşalar) hâlinde yaşayan toplulukları kapsar.',
    history: 'Bizans ve Osmanlı dönemlerinden bu yana Anadolu ve Trakya’da yaşayan Romanlar; Edirne (Menzilahır, Kaleiçi, Uzunköprü, Keşan), Kırklareli, Tekirdağ, İstanbul (Fatih/Sulukule, Beyoğlu/Hacıhüsrev, Şişli/Kuştepe, Sarıyer/Çayırbaşı), İzmir (Konak/Ege, Tepecik, Bornova, Buca, Karşıyaka, Torbalı, Menemen), Balıkesir, Çanakkale, Aydın, Denizli (Sarayköy, Honaz, Çivril, Merkezefendi), Eskişehir, Ankara, Samsun, Zonguldak, Bartın ve Karabük’te yoğun mahalleler oluşturur. Güneydoğu ve Çukurova’da (Adana, Mersin, Gaziantep, Şanlıurfa, Diyarbakır, Mardin, Van, Muş) Dom toplulukları; Artvin (Ardanuç, Şavşat, Arhavi, Yusufeli), Erzurum (Olur, Oltu, Palandöken), Ardahan (Göle, Hanak, Merkez) ve Kars çevresinde ise Lom/Poşa toplulukları yerleşiktir.',
    mapNote: 'Kayıpsız 3580×1504 görselde 40 yerleşim noktası (Trakya–Ege Romanları, Artvin–Erzurum–Ardahan Lom/Poşaları ve Van–Muş Dom yerleşimleri dahil) yakalanmıştır. Ancak Roman/Dom nüfusunun çok büyük kısmı kent mahallelerinde yaşadığı için yüzölçümü payı gerçek nüfus büyüklüğünü kesinlikle yansıtmaz.',
    compareWith: [10, 11, 1]
  },
  {
    id: 13,
    name: 'Pomaklar/Torbeşler',
    color: '#8E44AD',
    family: 'Hint-Avrupa · Güney Slav (Pomakça / Rodop Bulgarcası lehçeleri ve Makedonya Torbeşçesi)',
    subgroups: 'Rodop Dağları ve Lofça (Bulgaristan–Batı Trakya–Karacaova) kökenli Müslüman Pomaklar ile Kuzey Makedonya (Debre, Kırçova, Struga) kökenli Müslüman Torbeşler.',
    census1965: '23.138 kişi Pomakça anadil (%0,07) ve 34.234 kişi ikinci dil olarak kaydedilmiştir (ayrıca 4.088 Bulgarca anadil; en yüksek iller: Edirne 10.285, Çanakkale 3.675, Kırklareli 3.375, Balıkesir 1.707, Tekirdağ 1.627, İzmir 1.289, Kocaeli 381, Samsun 319, İstanbul 165).',
    summary: '1877–1878 (93 Harbi), Balkan Savaşları ve 1923–1924 Mübadelesi ile Balkanlardan Türkiye’ye göç eden Müslüman Güney Slav topluluklarıdır.',
    history: 'Özellikle 93 Harbi (Lofça ve Rodop göçleri) ile 1924 Türk-Yunan Nüfus Mübadelesi’nde (Karacaova, Drama, Kavala, Tikveş) Anadolu ve Trakya’ya iskân edilmişlerdir. En yoğun kırsal kuşak Edirne (Keşan, Havsa, İpsala, Meriç, Uzunköprü, Enez, Lalapaşa, Süloğlu), Kırklareli (Vize, Pehlivanköy, Pınarhisar, Demirköy, Babaeski, Lüleburgaz), Tekirdağ (Malkara, Hayrabolu, Şarköy), İstanbul (Çatalca, Silivri, Sarıyer), Çanakkale (Biga, Gelibolu, Çan, Yenice, Lapseki), Balıkesir (Erdek, Gönen, Bandırma, Manyas), Bursa (Gemlik, Mudanya, Osmangazi, Nilüfer, İnegöl) ve Kocaeli’dir (Karamürsel). Ayrıca İzmir (Kemalpaşa, Bayındır, Torbalı), Manisa (Akhisar, Şehzadeler, Soma), Eskişehir (Alpu, Beylikova), Bilecik, Kütahya, Konya (Çumra, Ilgın), Afyonkarahisar (Sandıklı) ve Samsun’da (Bafra, Çarşamba, Havza) Pomak köyleri bulunur.',
    mapNote: 'Kaynak haritadaki 121 Pomak/Torbeş kümesi, 1965 sayımı ve Andrews (1989) kırsal envanteriyle yüksek ölçüde örtüşür.',
    compareWith: [11, 10, 1]
  },
  {
    id: 14,
    name: 'Süryaniler',
    color: '#6FA8DC',
    family: 'Afro-Asyatik · Sami (Batı Yeni Aramice / Turoyo, Doğu Yeni Aramice / Suret ve kilise dili Klasik Süryanice)',
    subgroups: 'Süryani Ortodokslar (Tur Abdin ve İstanbul), Süryani Katolikler, Süryani Protestanlar ve Doğu Süryani geleneğine mensup Keldani Katolikler (Diyarbakır, Şırnak/Cizre–Silopi–Uludere, Mardin, İstanbul).',
    census1965: '1965 sayımında Süryanice ayrı sütunda yayımlanmamış, çoğu konuşur “diğer” veya Arapça/Türkçe hanelerine yazılmıştır; aynı sayımda din hanesinde Türkiye genelinde Hristiyan nüfus içinde Süryani/Keldani toplulukları yer almıştır.',
    summary: 'Yukarı Mezopotamya’nın (özellikle Tur Abdin platosunun) binlerce yıllık kadim Aramice konuşan Hristiyan halkıdır.',
    history: 'Mardin’in Midyat, Nusaybin, Dargeçit, Savur, Yeşilli ve Artuklu ilçeleri ile Şırnak’ın İdil (Azakh) ve Batman’ın Gercüş ilçelerini kapsayan Tur Abdin (Deyrulzafaran ve Mor Gabriel manastırları), Süryani kültürünün tarihsel kalbidir. Tarihsel olarak Adıyaman (Merkez, Gerger), Diyarbakır, Elazığ, Şanlıurfa ve Hakkâri’de de Süryani/Keldani yerleşimleri bulunmaktaydı. 1960’lar–1990’lar arasındaki yoğun göçler nedeniyle Tur Abdin kırsalındaki nüfus büyük ölçüde Avrupa’ya ve İstanbul’a (Yeşilköy, Bakırköy, Beyoğlu) taşınmış; 2000’lerden sonra bazı köylere kısmi geri dönüşler yaşanmıştır.',
    mapNote: 'Kayıpsız 3580×1504 görselde Tur Abdin’deki 14 köy kümesine ek olarak Adıyaman/Gerger’deki tarihsel Süryani/Hristiyan yerleşim noktası da belirginleşmiştir. Günümüzde Türkiye’deki en büyük Süryani cemaati (yaklaşık 15–20 bin kişi) İstanbul’da yaşamaktadır ve kırsal haritada görünmez.',
    compareWith: [3, 2, 1]
  },
  {
    id: 15,
    name: 'Ulahlar/Karakaçanlar',
    color: '#C9A227',
    family: 'Ulahlar (Aromenler/Meglenoromenler): Hint-Avrupa · Doğu Romen · Karakaçanlar (Sarakatsanlar): Hint-Avrupa · Yunanca konuşan göçer çoban topluluğu',
    subgroups: '1923–1924 Mübadelesi’nde Yunanistan Makedonyası’ndaki Karacaova’dan (Notya/Nantiya) Trakya’ya iskân edilen Müslüman Meglenoromenler (Ulahlar) ve tarihsel olarak Istranca–Trakya yaylalarında konargöçerlik yapmış Karakaçan toplulukları.',
    census1965: '1965 sayımında 406 kişi Romence/Ulahça anadil ve 6.909 kişi ikinci dil olarak kaydedilmiştir (çoğunluğu Doğu Trakya’da Türkçe beyan etmiştir).',
    summary: 'Balkan kökenli iki küçük topluluğu birleştirir: Mübadeleyle Trakya’ya yerleştirilen Müslüman Megleno-Ulahlar ile tarihsel göçer Karakaçanlar.',
    history: 'Türkiye’deki Ulah (Meglenoromen) yerleşiminin ana çekirdeği, 1924 Mübadelesi’nde Yunanistan’ın Karacaova bölgesindeki Notya (Nantiya) köyünden göç ederek Edirne (Havsa, Keşan, Uzunköprü, Edirne Merkez), Kırklareli (Babaeski, Lüleburgaz) ve Tekirdağ (Şarköy, Mürefte, Süleymanpaşa, Malkara, Çorlu) çevrelerine iskân edilen Müslüman Ulah aileleridir (Andrews 1989, Kahl 2002). Karakaçanlar ise tarihsel olarak Balkan dağlarında yaylacılık yapan ve büyük kısmı 20. yüzyılda Bulgaristan ile Yunanistan’da kalan göçer çoban topluluklarıdır.',
    mapNote: 'Kayıpsız 3580×1504 görselde Edirne/Havsa’nın yanı sıra Tekirdağ’daki (Şarköy ve Süleymanpaşa) 3 turuncu yerleşim noktası da doğrulanmıştır (toplam 4 nokta).',
    compareWith: [10, 13, 1]
  }
];

// Keşif rotaları: konum ve yakınlaştırma, verilen illerin poligon sınırlarından hesaplanır.
// Rotanın açıklamasındaki grup alanları da çalışma anında veriden üretilir.
window.REGIONAL_TOURS = [
  {
    id: 'dogu-karadeniz',
    title: 'Doğu Karadeniz',
    subtitle: 'Laz, Hemşinli, Gürcü ve Rum (Romeyka) alanları',
    provinces: ['Trabzon', 'Rize', 'Artvin'],
    groups: [7, 8, 6, 9]
  },
  {
    id: 'yukari-firat',
    title: 'Yukarı Fırat',
    subtitle: 'Tunceli, Bingöl, Elazığ çevresi',
    provinces: ['Tunceli', 'Bingöl', 'Elazığ'],
    groups: [4, 2]
  },
  {
    id: 'tur-abdin',
    title: 'Tur Abdin & Harran',
    subtitle: 'Mardin, Şırnak ve Şanlıurfa ovaları',
    provinces: ['Mardin', 'Şırnak', 'Şanlıurfa', 'Batman'],
    groups: [14, 3, 2]
  },
  {
    id: 'trakya-marmara',
    title: 'Trakya & Güney Marmara',
    subtitle: 'Balkan göçmeni topluluklar ve Gökçeada',
    provinces: ['Edirne', 'Kırklareli', 'Tekirdağ', 'Çanakkale', 'Balıkesir', 'Bursa'],
    groups: [13, 11, 10, 9, 12, 15]
  },
  {
    id: 'uzunyayla',
    title: 'Uzunyayla & Orta Anadolu',
    subtitle: 'Kafkas köyleri ve Orta Anadolu Kürt yerleşimleri',
    provinces: ['Kayseri', 'Sivas', 'Kırşehir', 'Ankara', 'Konya', 'Aksaray'],
    groups: [5, 2, 4, 11]
  },
  {
    id: 'hatay-cukurova',
    title: 'Hatay & Çukurova',
    subtitle: 'Arap, Kafkas, Vakıflı ve Balkan izleri',
    provinces: ['Hatay', 'Adana', 'Osmaniye', 'Mersin'],
    groups: [3, 5, 8, 11, 10]
  },
  {
    id: 'dogu-anadolu',
    title: 'Doğu Anadolu',
    subtitle: 'Van, Ağrı, Kars, Iğdır, Erzurum, Ardahan',
    provinces: ['Van', 'Ağrı', 'Kars', 'Iğdır', 'Erzurum', 'Ardahan'],
    groups: [2, 4, 8, 12]
  },
  {
    id: 'ege',
    title: 'Ege',
    subtitle: 'Balkan, Kafkas, Rum/Giritli ve Roman izleri',
    provinces: ['İzmir', 'Manisa', 'Aydın', 'Denizli', 'Muğla'],
    groups: [11, 10, 13, 9, 5, 12]
  }
];
