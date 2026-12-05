// Türkiye Etnik Haritası — elle yazılan içerik katmanı.
//
// İlkeler:
//  - Coğrafi iddialar (hangi il/ilçede, ne kadar alan) ELLE YAZILMAZ; js/generated/* içindeki,
//    kaynak haritadan ölçülen verilerden çalışma anında üretilir (bkz. app.js → groupGeography).
//  - Buradaki metinler yalnızca grubun adı, dili ve genel, kaynaklı arka planıdır.
//  - Görüntüleme renkleri kaynak haritadakilerden farklıdır: her gruba bayrağıyla ya da yaygın sembolüyle
//    ilişkilendirilen renk verilmiştir; yaygın bir bayrağı olmayan gruplara ayırt edici bir renk seçilmiştir.
//    Sınıflandırmada kullanılan kaynak lejant renkleri data/renk-paleti.json içindedir.

window.SOURCES = {
  map: {
    label: 'Chepny, “Ethnic Structure of Turkish Republic” (Türkiye Etnik Haritası, kütüğe göre), Wikimedia Commons, 2021, CC BY-SA 4.0',
    short: 'Chepny / Wikimedia Commons (CC BY-SA 4.0)',
    url: 'https://commons.wikimedia.org/wiki/File:Ethnic_Structure_of_Turkish_Repuclic.png',
    license: 'https://creativecommons.org/licenses/by-sa/4.0/',
    note: 'Yazar kaynak olarak Nisanyanmap.com ve “Türkiye’nin tüm illerindeki köylülerin ifadeleri”ni gösterir; ayrıntılı yöntem ve köy düzeyinde veri yayımlanmamıştır. “Kütüğe göre” ifadesi haritanın kendi başlığıdır; bu proje tarafından doğrulanamaz.'
  },
  boundaries: {
    label: 'geoBoundaries — Türkiye ADM1/ADM2 (CC BY 4.0)',
    url: 'https://www.geoboundaries.org/'
  },
  andrews: {
    label: 'P. A. Andrews (ed.), Ethnic Groups in the Republic of Turkey, Wiesbaden: Reichert, 1989 (TAVO Beiheft B 60)',
    url: 'https://cir.nii.ac.jp/crid/1130000794971856384?lang=en'
  },
  konda: {
    label: 'KONDA, Toplumsal Yapı Araştırması (Biz Kimiz), 2006',
    url: 'https://konda.com.tr/report/97/who-are-we-social-structure-survey'
  }
};

window.ETHNIC_GROUPS = [
  {
    id: 1,
    name: 'Türkler',
    color: '#E30A17',
    family: 'Türk dilleri (ağırlıkla Oğuz kolu)',
    summary: 'Kaynak haritada Anadolu ve Trakya’nın büyük bölümünü kaplayan ana renktir. Yörük, Türkmen, Manav, Balkan ve Kafkas muhaciri Türk toplulukları ile Tatar, Karapapak/Terekeme, Ahıska Türkleri gibi Türk dilli toplulukları birlikte gösterir; kaynak harita bu alt grupları ayırmaz.',
    compareWith: [2, 4, 5]
  },
  {
    id: 2,
    name: 'Kürtler',
    color: '#2E9E48',
    family: 'Hint-Avrupa · Batı İrani (Kurmanci)',
    summary: 'Kaynak haritada Doğu ve Güneydoğu Anadolu’da geniş, kesintisiz bir alan; İç Anadolu’da (Tuz Gölü çevresi) ve başka bölgelerde ise ayrık yerleşim adaları olarak görünür.',
    note: 'Alan ≠ nüfus: KONDA’nın 2006 araştırmasında kendini Kürt olarak tanımlayanların oranı basına yaklaşık %15,7 olarak yansımıştır; bu oran haritadaki alan payıyla karşılaştırılmamalıdır (bkz. Metodoloji).',
    compareWith: [4, 3, 1]
  },
  {
    id: 3,
    name: 'Araplar',
    color: '#2B2B2B',
    family: 'Afro-Asyatik · Sami (Arapçanın Mezopotamya ve Levant lehçeleri)',
    summary: 'Kaynak haritada güney sınır kuşağında görünür: Harran ve Akçakale ovaları, Mardin–Siirt–Batman çevresindeki Arapça konuşan (Mhallami dahil) yerleşimler ve Hatay.',
    compareWith: [14, 2, 1]
  },
  {
    id: 4,
    name: 'Zazalar',
    color: '#F2C200',
    family: 'Hint-Avrupa · Batı İrani (Zazaca / Kırmancki, Dimilki)',
    summary: 'Kaynak haritada Tunceli, Bingöl ve çevresinde yoğun bir çekirdek; Elazığ, Diyarbakır’ın kuzeyi, Erzincan, Siverek ve Orta Anadolu’da ayrık alanlar olarak görünür. Zazaların Kürtlerden ayrı bir grup olarak sınıflanması tartışmalıdır; kaynak harita onları ayrı gösterir.',
    compareWith: [2, 1]
  },
  {
    id: 5,
    name: 'Kuzey Kafkas halkları',
    color: '#0B5D3B',
    family: 'Kuzeybatı Kafkas (Adigece, Abhazca, Ubıhça), Kuzeydoğu Kafkas (Çeçence, Dağıstan dilleri) ve Osetçe (İrani)',
    summary: '19. yüzyıl Kafkas göçleriyle Osmanlı topraklarına iskân edilen Çerkes (Adıge), Abhaz, Çeçen, Oset ve Dağıstanlı toplulukları birlikte gösterir. Kaynak haritada Uzunyayla (Kayseri–Sivas) en geniş küme, geri kalanı çok sayıda küçük köy noktasıdır.',
    compareWith: [6, 1]
  },
  {
    id: 6,
    name: 'Gürcüler',
    color: '#F6B5B5',
    family: 'Kartvel (Gürcüce)',
    summary: 'Kaynak haritada Artvin’in Gürcistan sınırına yakın kesimlerinde ve 1877–78 sonrası göçlerle kurulan Karadeniz ve Marmara köylerinde (Ordu, Giresun, Sakarya, Bursa vb.) görünür.',
    compareWith: [7, 5, 1]
  },
  {
    id: 7,
    name: 'Lazlar',
    color: '#1BA6B5',
    family: 'Kartvel (Lazca)',
    summary: 'Kaynak haritada Rize’nin doğusu ile Artvin kıyısında (Pazar–Hopa hattı) yoğun; Marmara’daki (Yalova, Sakarya, Bursa) göçmen köyleri küçük noktalar olarak görünür.',
    compareWith: [6, 8, 1]
  },
  {
    id: 8,
    name: 'Ermeniler/Hemşinliler',
    color: '#F28C28',
    family: 'Hint-Avrupa · Ermeni kolu (Hemşince); Hemşinlilerin bir bölümü Türkçe konuşur',
    summary: 'Kaynak haritada bu renk Rize’nin iç kesimleri (Çamlıhemşin, Hemşin) ve Artvin–Erzurum hattındaki Hemşinli alanlarında görünür. Kaynak harita Ermenileri ve Müslüman Hemşinlileri tek renkte birleştirir.',
    compareWith: [7, 6, 1]
  },
  {
    id: 9,
    name: 'Rumlar/Yunanlar',
    color: '#0D5EAF',
    family: 'Hint-Avrupa · Yunan kolu (Pontus Rumcası / Romeyka)',
    summary: 'Kaynak haritada yalnızca Trabzon’un güney ilçelerinde (Çaykara, Dernekpazarı, Maçka, Tonya) görünür; bu bölge Romeyka konuşan Müslüman toplulukların bilinen yerleşim alanıyla örtüşür.',
    compareWith: [7, 1]
  },
  {
    id: 10,
    name: 'Arnavutlar',
    color: '#6B0F1A',
    family: 'Hint-Avrupa · Arnavutça',
    summary: 'Kaynak haritada Trakya, Marmara, Ege ve Çukurova’da küçük, tekil köy noktaları olarak görünür. Bu noktalar 4–7 piksellik olduğundan konumları yaklaşık olarak okunmalıdır.',
    compareWith: [11, 13, 1]
  },
  {
    id: 11,
    name: 'Boşnaklar',
    color: '#1C2F8F',
    family: 'Hint-Avrupa · Güney Slav (Boşnakça)',
    summary: 'Balkan göçleriyle gelen toplulukların köy yerleşimleri; kaynak haritada Trakya, Marmara, Eskişehir, Ankara’nın batısı, Kayseri ve Çukurova’da dağınık noktalar olarak görünür.',
    compareWith: [10, 13, 1]
  },
  {
    id: 12,
    name: 'Çingeneler/Romanlar',
    color: '#8BC34A',
    family: 'Hint-Aryan (Romanca), ayrıca Domari ve Lomavren konuşan topluluklar',
    summary: 'Kaynak haritada az sayıda küçük nokta olarak görünür (ör. Uzunköprü, Sarayköy, Erzurum ve Ardahan çevresi). Kentlerde yaşayan büyük Roman nüfusu bu tür bir yerleşim haritasında görünmez.',
    compareWith: [10, 11, 1]
  },
  {
    id: 13,
    name: 'Pomaklar/Torbeşler',
    color: '#8E44AD',
    family: 'Hint-Avrupa · Güney Slav (Pomakça, Torbeşçe)',
    summary: 'Balkanlardan göç eden Müslüman Slav toplulukları; kaynak haritada Trakya ve Güney Marmara’da (Edirne, Kırklareli, Tekirdağ, Çanakkale, Balıkesir, Bursa) çok sayıda köy noktası olarak görünür.',
    compareWith: [11, 10, 1]
  },
  {
    id: 14,
    name: 'Süryaniler',
    color: '#6FA8DC',
    family: 'Afro-Asyatik · Sami (Turoyo / Yeni Aramice)',
    summary: 'Kaynak haritada Tur Abdin bölgesinde (Midyat, Nusaybin, İdil, Dargeçit çevresi) görünür.',
    compareWith: [3, 2, 1]
  },
  {
    id: 15,
    name: 'Ulahlar/Karakaçanlar',
    color: '#C9A227',
    family: 'Ulahlar: Doğu Roman (Aromence) · Karakaçanlar: Yunanca konuşan göçer topluluk',
    summary: 'Kaynak haritanın lejantında yer alır. Elle doğrulamada yalnızca Edirne Havsa’daki tek nokta güvenilir bulundu; kaynak haritadaki diğer turuncu pikseller kırmızı–sarı sınırlarının sıkıştırma artefaktıydı.',
    compareWith: [10, 13, 1]
  },
  {
    id: 16,
    name: 'Diğer',
    color: '#8C8C8C',
    family: '—',
    summary: 'Kaynak haritanın lejantında yer alır, ancak harita üzerinde bu renge ait doğrulanabilir bir alan bulunamadı (gri tonlu adayların tümü kıyı, göl kenarı veya yazı artefaktıydı).',
    compareWith: []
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
    subtitle: 'Balkan göçmeni toplulukların köyleri',
    provinces: ['Edirne', 'Kırklareli', 'Tekirdağ', 'Çanakkale', 'Balıkesir', 'Bursa'],
    groups: [13, 11, 10, 12, 15]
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
    subtitle: 'Arap, Kafkas ve Balkan izleri',
    provinces: ['Hatay', 'Adana', 'Osmaniye'],
    groups: [3, 5, 11, 10]
  },
  {
    id: 'dogu-anadolu',
    title: 'Doğu Anadolu',
    subtitle: 'Van, Ağrı, Kars, Erzurum',
    provinces: ['Van', 'Ağrı', 'Kars', 'Iğdır', 'Erzurum', 'Ardahan'],
    groups: [2, 12]
  },
  {
    id: 'ege',
    title: 'Ege',
    subtitle: 'Küçük Balkan ve Kafkas yerleşimleri',
    provinces: ['İzmir', 'Manisa', 'Aydın', 'Denizli'],
    groups: [11, 10, 5, 12]
  }
];
