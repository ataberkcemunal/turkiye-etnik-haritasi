// Türkiye Etnik Haritası (Kütüğe Göre) — Veri ve Ansiklopedik İçerik Katmanı
// Tüm metinler nesnel, ansiklopedik ve haritanın "kütüğe göre" coğrafi kapsamına uygun hazırlanmıştır.

window.ETHNIC_GROUPS = [
  {
    id: 1,
    name: 'Türk halkları',
    shortName: 'Türk halkları',
    color: '#DC1A22',
    legendColor: '#B8363E',
    family: 'Türk Dilleri (Oğuz, Kıpçak vb.)',
    summary: 'Anadolu ve Trakya genelinde haritanın en geniş coğrafi yayılımını oluşturan ana kütük grubudur. Yörük, Türkmen, Manav, Muhacir, Karapapak/Terekeme, Tatar, Gagavuz ve Ahıska Türkleri gibi tarihsel alt toplulukları kapsar.',
    geography: 'Marmara, Ege, Akdeniz, İç Anadolu ve Karadeniz’in tamamına yakınında; Doğu Anadolu’nun batı ve kuzey kesimleri ile Güneydoğu’nun batısında yoğunlaşır.',
    provinces: ['Ankara', 'İzmir', 'Konya', 'Antalya', 'Bursa', 'Samsun', 'Erzurum', 'Trabzon', 'Adana', 'Eskişehir'],
    compareWith: [2, 4, 5],
    focusPoints: [
      { label: 'İç Anadolu (Ankara–Konya)', x: 390, y: 200, zoom: 1.9 },
      { label: 'Ege & Akdeniz Kuşağı', x: 185, y: 310, zoom: 2.0 },
      { label: 'Karadeniz & Kuzeydoğu', x: 640, y: 78, zoom: 2.1 }
    ]
  },
  {
    id: 2,
    name: 'Kürtler',
    shortName: 'Kürtler',
    color: '#E5B815',
    legendColor: '#E5C853',
    family: 'Hint-Avrupa / Kuzeybatı İran Dilleri (Kurmancî)',
    summary: 'Haritada Doğu ve Güneydoğu Anadolu’da kesintisiz geniş bir kuşak oluştururken, İç Anadolu ve Orta Anadolu’nun belirli ilçelerinde tarihsel yerleşim adaları biçiminde görülür.',
    geography: 'Diyarbakır, Van, Hakkâri, Şırnak, Mardin, Batman, Siirt, Bitlis, Muş, Ağrı, Şanlıurfa, Adıyaman, Kars ve Iğdır çevresi ile Konya (Cihanbeyli–Kulu), Ankara (Haymana–Polatlı), Kırşehir ve Çorum’un bazı kesimleri.',
    provinces: ['Diyarbakır', 'Van', 'Hakkâri', 'Şırnak', 'Batman', 'Ağrı', 'Muş', 'Mardin', 'Şanlıurfa', 'Konya'],
    compareWith: [4, 3, 1],
    focusPoints: [
      { label: 'Güneydoğu & Van Havzası', x: 875, y: 275, zoom: 2.3 },
      { label: 'İç Anadolu (Cihanbeyli–Haymana)', x: 385, y: 220, zoom: 3.4 },
      { label: 'Ağrı – Kars – Iğdır', x: 925, y: 155, zoom: 2.8 }
    ]
  },
  {
    id: 3,
    name: 'Araplar',
    shortName: 'Araplar',
    color: '#AE7145',
    legendColor: '#9C816C',
    family: 'Afro-Asyatik / Sami Dilleri (Arapça lehçeleri)',
    summary: 'Türkiye’nin güney sınır hattında ve Güneydoğu Anadolu’nun belirli ilçe ve ovalarında tarihsel olarak yerleşik Arap topluluklarını (Mezopotamya/Mhallami, Harran/Urfa, Çukurova ve Hatay Arapları) temsil eder.',
    geography: 'Şanlıurfa’nın güney ovaları (Harran, Akçakale, Ceylanpınar), Mardin (Midyat, Merkez, Kızıltepe), Siirt (Tillo/Merkez), Batman (Sason–Kozluk) ile Hatay (Samandağ, Defne, Reyhanlı) ve Mersin–Adana kıyı kuşağı.',
    provinces: ['Şanlıurfa', 'Hatay', 'Mardin', 'Siirt', 'Batman', 'Mersin', 'Adana'],
    compareWith: [14, 2, 1],
    focusPoints: [
      { label: 'Harran – Akçakale Ovası', x: 715, y: 355, zoom: 4.0 },
      { label: 'Mardin – Midyat – Siirt', x: 822, y: 315, zoom: 4.2 },
      { label: 'Hatay (Samandağ–Antakya)', x: 560, y: 392, zoom: 4.5 }
    ]
  },
  {
    id: 4,
    name: 'Zazalar',
    shortName: 'Zazalar',
    color: '#0494CF',
    legendColor: '#3F8BA3',
    family: 'Hint-Avrupa / Kuzeybatı İran Dilleri (Zazaca / Kırmanckî)',
    summary: 'Yukarı Fırat ve Murat havzası boyunca belirgin ve yoğun bir coğrafi çekirdek oluşturan Zazaca konuşan toplulukların kütük dağılımını gösterir.',
    geography: 'Tunceli ve Bingöl’ün büyük bölümü, Elazığ (Palu, Kovancılar, Maden), Diyarbakır’ın kuzeyi (Çermik, Çüngüş, Dicle, Hani, Lice, Kulp), Şanlıurfa (Siverek), Erzincan, Muş (Varto), Sivas (Kangal–Zara) ve Aksaray’da belirgin kümeler.',
    provinces: ['Tunceli', 'Bingöl', 'Elazığ', 'Diyarbakır', 'Şanlıurfa', 'Erzincan', 'Sivas', 'Aksaray'],
    compareWith: [2, 1],
    focusPoints: [
      { label: 'Tunceli – Bingöl Çekirdeği', x: 760, y: 215, zoom: 3.2 },
      { label: 'Siverek – Çermik Hattı', x: 718, y: 295, zoom: 4.2 },
      { label: 'Sivas (Kangal–Ulaş) & Aksaray', x: 632, y: 185, zoom: 3.6 }
    ]
  },
  {
    id: 5,
    name: 'Kuzey Kafkas halkları',
    shortName: 'Kuzey Kafkas',
    color: '#26A145',
    legendColor: '#4D9563',
    family: 'Kuzeybatı & Kuzeydoğu Kafkas (Çerkes/Adıge, Abhaz, Çeçen, Oset, Dağıstan)',
    summary: '19. yüzyıl Kafkas göçleriyle Anadolu’nun özellikle iç ve kuzey kuşaklarına iskân edilen Adıge (Çerkes), Abhaz, Ubıh, Çeçen, İnguş, Oset ve Dağıstan halklarının kütük yerleşimlerini gösterir.',
    geography: 'Kayseri–Sivas Uzunyayla kuşağı (Pınarbaşı–Örenşehir), Kahramanmaraş (Göksun), Düzce–Sakarya–Bolu, Samsun–Tokat–Amasya–Çorum–Sinop, Balıkesir (Manyas–Gönen) ve Kars–Ardahan çevresi.',
    provinces: ['Kayseri', 'Düzce', 'Sakarya', 'Kahramanmaraş', 'Samsun', 'Tokat', 'Balıkesir', 'Sivas'],
    compareWith: [6, 7, 1],
    focusPoints: [
      { label: 'Uzunyayla (Kayseri–Pınarbaşı)', x: 588, y: 222, zoom: 4.2 },
      { label: 'Düzce – Sakarya – Bolu', x: 282, y: 100, zoom: 4.2 },
      { label: 'Samsun – Tokat – Çorum', x: 560, y: 105, zoom: 3.2 }
    ]
  },
  {
    id: 6,
    name: 'Gürcüler',
    shortName: 'Gürcüler',
    color: '#ABD41E',
    legendColor: '#B9D066',
    family: 'Güney Kafkas / Kartveli Dilleri (Gürcüce)',
    summary: 'Kuzeydoğu sınırındaki yerli (Çveneburi) Gürcü yerleşimleri ile 1877–78 Osmanlı-Rus Savaşı (93 Harbi) sonrasında Batı Karadeniz ve Marmara’ya kurulan muhacir köylerini kapsar.',
    geography: 'Artvin (Borçka, Murgul, Şavşat, Merkez) ana çekirdeğinin yanı sıra Bursa (İnegöl–İznik), Sakarya, Kocaeli (Gölcük–Karamürsel), Düzce, Ordu (Fatsa–Ünye) ve Samsun çevresinde belirgin kümeler.',
    provinces: ['Artvin', 'Bursa', 'Sakarya', 'Kocaeli', 'Ordu', 'Düzce', 'Samsun'],
    compareWith: [7, 8, 5],
    focusPoints: [
      { label: 'Artvin – Borçka – Şavşat', x: 862, y: 60, zoom: 4.5 },
      { label: 'Marmara (Bursa–Sakarya–Kocaeli)', x: 245, y: 120, zoom: 3.8 },
      { label: 'Ordu – Fatsa – Ünye', x: 642, y: 74, zoom: 4.5 }
    ]
  },
  {
    id: 7,
    name: 'Lazlar',
    shortName: 'Lazlar',
    color: '#3B43B1',
    legendColor: '#4C4F84',
    family: 'Güney Kafkas / Kartveli Dilleri (Lazca)',
    summary: 'Doğu Karadeniz’in en doğu kıyı şeridinde yoğunlaşan yerli Laz yerleşimleri ile 19. yüzyıl sonu göçleriyle Batı Karadeniz ve Doğu Marmara’da kurulan köyleri yansıtır.',
    geography: 'Rize’nin doğusu (Pazar, Ardeşen, Fındıklı) ve Artvin’in kıyı ilçeleri (Arhavi, Hopa) ana coğrafyayı oluşturur; ayrıca Düzce, Sakarya, Kocaeli ve Bursa’da küçük kırsal yerleşimler görülür.',
    provinces: ['Rize', 'Artvin', 'Düzce', 'Sakarya', 'Kocaeli'],
    compareWith: [8, 6, 1],
    focusPoints: [
      { label: 'Ardeşen – Fındıklı – Hopa', x: 825, y: 67, zoom: 5.0 },
      { label: 'Doğu Marmara (Düzce–Sakarya)', x: 280, y: 102, zoom: 4.2 }
    ]
  },
  {
    id: 8,
    name: 'Ermeniler/Hemşinliler',
    shortName: 'Ermeni / Hemşinli',
    color: '#92C2CC',
    legendColor: '#AFD1DA',
    family: 'Hint-Avrupa / Ermenice (Batı Ermenicesi & Homşetsma)',
    summary: 'Doğu Karadeniz’in yüksek yayla ve vadilerindeki Hemşinli (Batı ve Doğu Hemşin) yerleşimleri ile tarihsel Ermeni cemaat noktalarını birlikte gösterir.',
    geography: 'Rize’nin iç kesimleri (Çamlıhemşin, Hemşin, Ayder, İkizdere çevresi) ve Artvin (Hopa–Kemalpaşa–Borçka içleri) haritada belirgin açık camgöbeği blok olarak seçilir; İstanbul ve Hatay (Vakıflı) tarihsel noktaları barındırır.',
    provinces: ['Rize', 'Artvin', 'Erzurum', 'İstanbul', 'Hatay'],
    compareWith: [7, 6, 1],
    focusPoints: [
      { label: 'Hemşin – Çamlıhemşin – Ayder', x: 808, y: 92, zoom: 4.8 },
      { label: 'Doğu Karadeniz Mozaiği', x: 830, y: 76, zoom: 3.6 }
    ]
  },
  {
    id: 9,
    name: 'Rumlar/Yunanlar',
    shortName: 'Rum / Yunan',
    color: '#858B38',
    legendColor: '#767A57',
    family: 'Hint-Avrupa / Yunanca (Romeika / Pontus & Ege lehçeleri)',
    summary: '1923 Nüfus Mübadelesi sonrasında Türkiye’de kalan veya tarihsel dil sürekliliği bulunan Rum/Romeika topluluklarının sınırlı kütük noktalarını işaret eder.',
    geography: 'Çanakkale adaları (Gökçeada, Bozcaada), İstanbul, Trabzon’un bazı iç vadileri (Of, Çaykara, Tonya, Maçka çevresi) ve Hatay/Mersin çevresinde noktasal alanlar.',
    provinces: ['Çanakkale', 'Trabzon', 'İstanbul', 'Hatay'],
    compareWith: [1, 7, 8],
    focusPoints: [
      { label: 'Gökçeada & Çanakkale Boğazı', x: 55, y: 125, zoom: 4.8 },
      { label: 'Trabzon İç Vadileri', x: 755, y: 92, zoom: 4.5 }
    ]
  },
  {
    id: 10,
    name: 'Arnavutlar',
    shortName: 'Arnavutlar',
    color: '#7E1A27',
    legendColor: '#5C141F',
    family: 'Hint-Avrupa / Arnavutça (Geg & Tosk)',
    summary: 'Osmanlı’nın son dönemi ve Cumhuriyet’in ilk yıllarında Balkanlar’dan (Kosova, Kuzey Makedonya, Arnavutluk) göç ederek yerleşen Arnavut kökenli kütük noktalarını gösterir.',
    geography: 'Trakya (Kırklareli, Tekirdağ), İstanbul çevresi, Bursa, Sakarya, İzmir, Manisa ve Aydın çevresinde dağınık, koyu bordo noktasal yerleşimler.',
    provinces: ['Kırklareli', 'İstanbul', 'Bursa', 'İzmir', 'Sakarya', 'Tekirdağ'],
    compareWith: [11, 13, 1],
    focusPoints: [
      { label: 'Trakya – İstanbul Çevresi', x: 165, y: 65, zoom: 3.8 },
      { label: 'Marmara & Kuzey Ege', x: 185, y: 165, zoom: 3.4 }
    ]
  },
  {
    id: 11,
    name: 'Boşnaklar',
    shortName: 'Boşnaklar',
    color: '#2B3E68',
    legendColor: '#273A58',
    family: 'Hint-Avrupa / Güney Slav Dilleri (Boşnakça)',
    summary: '1878 sonrasında Bosna-Hersek ve Sancak bölgesinden göç eden Boşnakların kurduğu ve kütüğe yansıyan kırsal-kentsel yerleşim noktalarını gösterir.',
    geography: 'Kırklareli (Demirköy–İğneada), Sakarya, Kocaeli (Karamürsel), Bursa (İnegöl), İzmir (Foça–Bornova), Balıkesir (Ayvalık–Edremit) ve İç Anadolu’da (Sivas/Niğde) noktasal köyler.',
    provinces: ['Kırklareli', 'Sakarya', 'Bursa', 'İzmir', 'Kocaeli', 'Balıkesir'],
    compareWith: [10, 13, 5],
    focusPoints: [
      { label: 'Kırklareli – İğneada & Marmara', x: 140, y: 45, zoom: 4.2 },
      { label: 'Bursa – Kocaeli – Sakarya', x: 245, y: 118, zoom: 4.2 },
      { label: 'Kuzey Ege (Ayvalık–Foça)', x: 88, y: 215, zoom: 4.5 }
    ]
  },
  {
    id: 12,
    name: 'Çingeneler/Romanlar',
    shortName: 'Çingene / Roman',
    color: '#C3C0D1',
    legendColor: '#C3C0D1',
    family: 'Hint-Avrupa / Hint-Aryan (Romanca / Domca / Lomca)',
    summary: 'Trakya, Marmara ve Ege başta olmak üzere çeşitli kent ve ilçe çevrelerinde kütük kaydı bulunan Roman, Dom ve Lom topluluklarının haritadaki noktasal izlerini yansıtır.',
    geography: 'Edirne, Kırklareli, Tekirdağ, Çanakkale, Balıkesir, İzmir, Aydın ve Denizli çevrelerinde küçük açık eflatun noktalar biçiminde görülür.',
    provinces: ['Edirne', 'Kırklareli', 'Tekirdağ', 'Balıkesir', 'İzmir', 'Aydın'],
    compareWith: [13, 15, 1],
    focusPoints: [
      { label: 'Trakya (Edirne–Kırklareli)', x: 85, y: 55, zoom: 4.5 },
      { label: 'Batı Anadolu (Balıkesir–Aydın)', x: 130, y: 245, zoom: 3.6 }
    ]
  },
  {
    id: 13,
    name: 'Pomaklar/Torbeşler',
    shortName: 'Pomak / Torbeş',
    color: '#9A488C',
    legendColor: '#8A5490',
    family: 'Hint-Avrupa / Güney Slav (Pomakça / Makedonca)',
    summary: 'Rodop Dağları ve Balkanlar’dan 19. yüzyıl sonu ile 20. yüzyıl başında göç ederek Trakya ve Güney Marmara’ya yerleşen Pomak ve Torbeş topluluklarının kütük dağılımıdır.',
    geography: 'Edirne (Keşan–Uzunköprü–İpsala), Kırklareli, Tekirdağ, Çanakkale (Biga–Çan), Balıkesir (Gönen–Manyas), Bursa, İzmir (Kemalpaşa–Turgutlu) ve Samsun (Bafra) çevresinde mor kümeler.',
    provinces: ['Edirne', 'Çanakkale', 'Balıkesir', 'Kırklareli', 'Tekirdağ', 'İzmir', 'Samsun'],
    compareWith: [11, 10, 12],
    focusPoints: [
      { label: 'Trakya – Biga – Gönen Kuşağı', x: 105, y: 105, zoom: 3.6 },
      { label: 'İzmir – Manisa (Kemalpaşa)', x: 112, y: 242, zoom: 4.8 }
    ]
  },
  {
    id: 14,
    name: 'Süryaniler',
    shortName: 'Süryaniler',
    color: '#DF95B8',
    legendColor: '#DFBBC9',
    family: 'Afro-Asyatik / Sami Dilleri (Süryanice / Turoyo)',
    summary: 'Mezopotamya’nın en kadim topluluklarından olan Süryanilerin tarihsel ana yurdu Tur Abdin platosundaki kütük yerleşimlerini pembe kümeler halinde gösterir.',
    geography: 'Mardin (Midyat, Nusaybin, Dargeçit, Merkez) ve Şırnak (İdil) hattında, özellikle Tur Abdin çevresinde son derece belirgin biçimde yoğunlaşır.',
    provinces: ['Mardin', 'Şırnak', 'İstanbul'],
    compareWith: [3, 2],
    focusPoints: [
      { label: 'Tur Abdin (Midyat – İdil)', x: 836, y: 326, zoom: 5.5 }
    ]
  },
  {
    id: 15,
    name: 'Ulahlar/Karakaçanlar',
    shortName: 'Ulah / Karakaçan',
    color: '#DC8548',
    legendColor: '#D28B55',
    family: 'Hint-Avrupa / Doğu Romen (Megleno-Ulahça) & Yunanca (Sarakatsani)',
    summary: 'Balkanlar’dan (özellikle Karacaova/Meglen ve Rodop çevresinden) 20. yüzyıl başında Trakya ve Marmara’ya göç eden Ulah (Megleno-Romen) ve Karakaçan topluluklarının sınırlı kütük noktalarını gösterir.',
    geography: 'Edirne, Kırklareli, Tekirdağ (Şarköy–Malkara) ve Çanakkale/Balıkesir çevrelerinde çok küçük turuncu noktasal yerleşimler halinde görülür.',
    provinces: ['Kırklareli', 'Edirne', 'Tekirdağ', 'Çanakkale'],
    compareWith: [13, 12, 10],
    focusPoints: [
      { label: 'Trakya (Edirne–Kırklareli)', x: 84, y: 52, zoom: 5.2 }
    ]
  },
  {
    id: 16,
    name: 'Diğer',
    shortName: 'Diğer',
    color: '#888888',
    legendColor: '#7B7B7B',
    family: 'Çeşitli Tarihsel Topluluklar',
    summary: 'Haritanın ana 15 kategorisi dışında kalan küçük yerel veya tarihsel toplulukların (Polonezköy/Lehler, Alman/Estonyalı göçmen köyleri, Malakan izleri, Yahudi/Sefarad cemaat noktaları vb.) nötr gri ile işaretlenen alanlarını kapsar.',
    geography: 'İstanbul (Beykoz/Polonezköy), Kars çevresi ve çeşitli kıyı/kent noktalarında çok sınırlı alanlar.',
    provinces: ['İstanbul', 'Kars', 'İzmir'],
    compareWith: [1, 10, 11],
    focusPoints: [
      { label: 'İstanbul – Marmara', x: 210, y: 82, zoom: 4.4 }
    ]
  }
];

// 8 Curated Cartographic Discovery Tours (Keşif Rotaları)
window.REGIONAL_TOURS = [
  {
    id: 'dogu-karadeniz',
    title: 'Doğu Karadeniz Mozaiği',
    subtitle: 'Lazlar, Gürcüler, Hemşinliler ve Türk halkları',
    x: 828, y: 78, zoom: 3.8,
    groups: [7, 6, 8, 1],
    note: 'Rize ve Artvin arasındaki dar kıyı ve yüksek vadi kuşağı, haritanın en keskin coğrafi renk geçişlerinden birini barındırır: kıyıda Lazlar, iç vadilerde Hemşinliler ve Artvin içlerinde Gürcüler.'
  },
  {
    id: 'yukari-firat',
    title: 'Yukarı Fırat & Zaza Kuşağı',
    subtitle: 'Tunceli, Bingöl, Elazığ ve Siverek',
    x: 760, y: 222, zoom: 2.9,
    groups: [4, 2, 1],
    note: 'Tunceli ve Bingöl merkezli yoğun mavi Zaza çekirdeği, güneyde Siverek’e, batıda ise Sivas–Kangal ve Aksaray adalarına kadar uzanan belirgin bir coğrafi hat çizer.'
  },
  {
    id: 'tur-abdin',
    title: 'Mardin – Tur Abdin & Harran',
    subtitle: 'Süryaniler, Araplar ve Kürtler',
    x: 780, y: 332, zoom: 3.6,
    groups: [14, 3, 2],
    note: 'Şanlıurfa’nın güney ovalarında genişleyen kahverengi Arap kuşağı, doğuda Mardin ve Midyat çevresinde pembe Tur Abdin Süryani yerleşimleri ve sarı Kürt dokusuyla buluşur.'
  },
  {
    id: 'trakya-marmara',
    title: 'Trakya & Güney Marmara',
    subtitle: 'Pomaklar, Boşnaklar, Arnavutlar, Romanlar, Kafkaslar',
    x: 155, y: 88, zoom: 2.8,
    groups: [13, 11, 10, 12, 5, 6],
    note: '19. ve 20. yüzyıl Balkan ve Kafkas göçlerinin kütük haritasına en zengin biçimde yansıdığı bölgedir; Türk çoğunluk içinde çok sayıda Pomak, Boşnak, Arnavut, Gürcü ve Çerkes köyü seçilir.'
  },
  {
    id: 'uzunyayla',
    title: 'Uzunyayla & İç Anadolu',
    subtitle: 'Kuzey Kafkas (Çerkes) ve İç Anadolu Kürt yerleşimleri',
    x: 505, y: 205, zoom: 2.4,
    groups: [5, 2, 4],
    note: 'Kayseri Pınarbaşı’ndaki belirgin yeşil Uzunyayla Çerkes kuşağı ile Tuz Gölü’nün batı ve kuzeyindeki (Cihanbeyli–Haymana–Kulu) İç Anadolu Kürt yerleşimleri dikkat çeker.'
  },
  {
    id: 'hatay-cukurova',
    title: 'Hatay & Doğu Akdeniz',
    subtitle: 'Arap, Türk, Kuzey Kafkas ve Kürt dokusu',
    x: 575, y: 365, zoom: 3.5,
    groups: [3, 1, 2, 5],
    note: 'Amik Ovası ve Samandağ kıyı hattı boyunca Hatay’daki Arap yerleşimleri ile Gaziantep–Osmaniye çevresindeki Türk ve Kürt geçiş kuşağı haritada net biçimde izlenir.'
  },
  {
    id: 'dogu-guneydogu',
    title: 'Doğu & Güneydoğu Anadolu',
    subtitle: 'Van, Diyarbakır, Hakkâri, Ağrı, Erzurum',
    x: 860, y: 235, zoom: 2.1,
    groups: [2, 1, 4, 3],
    note: 'Van Gölü havzasından Hakkâri ve Diyarbakır’a uzanan geniş Kürt yerleşim alanı, kuzeyde Erzurum–Kars–Ardahan boyunca Türk halkları ve batıda Zaza bölgesiyle kesişir.'
  },
  {
    id: 'ege-bati',
    title: 'Ege & Batı Anadolu',
    subtitle: 'Türk halkları içinde Balkan ve Kafkas izleri',
    x: 155, y: 265, zoom: 2.5,
    groups: [1, 13, 5, 11, 10],
    note: 'Ege kıyı ve iç ovalarında kesintisiz kırmızı Türk (Yörük/Türkmen/Manav/Muhacir) dağılımı içinde Balıkesir, Manisa ve İzmir çevresinde küçük Pomak, Çerkes ve Boşnak yerleşimleri yer alır.'
  }
];

// All 81 Provinces of Turkey with accurate geographic coordinates (lat, lon) & region
window.TURKEY_PROVINCES = [
  { plate: '01', name: 'Adana', region: 'Akdeniz', lat: 37.000, lon: 35.321 },
  { plate: '02', name: 'Adıyaman', region: 'Güneydoğu Anadolu', lat: 37.764, lon: 38.278 },
  { plate: '03', name: 'Afyonkarahisar', region: 'Ege', lat: 38.758, lon: 30.539 },
  { plate: '04', name: 'Ağrı', region: 'Doğu Anadolu', lat: 39.719, lon: 43.050 },
  { plate: '05', name: 'Amasya', region: 'Karadeniz', lat: 40.650, lon: 35.835 },
  { plate: '06', name: 'Ankara', region: 'İç Anadolu', lat: 39.933, lon: 32.859 },
  { plate: '07', name: 'Antalya', region: 'Akdeniz', lat: 36.897, lon: 30.713 },
  { plate: '08', name: 'Artvin', region: 'Karadeniz', lat: 41.183, lon: 41.818 },
  { plate: '09', name: 'Aydın', region: 'Ege', lat: 37.856, lon: 27.842 },
  { plate: '10', name: 'Balıkesir', region: 'Marmara', lat: 39.648, lon: 27.883 },
  { plate: '11', name: 'Bilecik', region: 'Marmara', lat: 40.145, lon: 29.980 },
  { plate: '12', name: 'Bingöl', region: 'Doğu Anadolu', lat: 38.885, lon: 40.498 },
  { plate: '13', name: 'Bitlis', region: 'Doğu Anadolu', lat: 38.401, lon: 42.108 },
  { plate: '14', name: 'Bolu', region: 'Karadeniz', lat: 40.735, lon: 31.606 },
  { plate: '15', name: 'Burdur', region: 'Akdeniz', lat: 37.720, lon: 30.291 },
  { plate: '16', name: 'Bursa', region: 'Marmara', lat: 40.189, lon: 29.061 },
  { plate: '17', name: 'Çanakkale', region: 'Marmara', lat: 40.155, lon: 26.414 },
  { plate: '18', name: 'Çankırı', region: 'İç Anadolu', lat: 40.601, lon: 33.613 },
  { plate: '19', name: 'Çorum', region: 'Karadeniz', lat: 40.551, lon: 34.955 },
  { plate: '20', name: 'Denizli', region: 'Ege', lat: 37.777, lon: 29.086 },
  { plate: '21', name: 'Diyarbakır', region: 'Güneydoğu Anadolu', lat: 37.914, lon: 40.231 },
  { plate: '22', name: 'Edirne', region: 'Marmara', lat: 41.677, lon: 26.556 },
  { plate: '23', name: 'Elazığ', region: 'Doğu Anadolu', lat: 38.674, lon: 39.222 },
  { plate: '24', name: 'Erzincan', region: 'Doğu Anadolu', lat: 39.750, lon: 39.500 },
  { plate: '25', name: 'Erzurum', region: 'Doğu Anadolu', lat: 39.905, lon: 41.268 },
  { plate: '26', name: 'Eskişehir', region: 'İç Anadolu', lat: 39.777, lon: 30.521 },
  { plate: '27', name: 'Gaziantep', region: 'Güneydoğu Anadolu', lat: 37.066, lon: 37.383 },
  { plate: '28', name: 'Giresun', region: 'Karadeniz', lat: 40.913, lon: 38.390 },
  { plate: '29', name: 'Gümüşhane', region: 'Karadeniz', lat: 40.460, lon: 39.481 },
  { plate: '30', name: 'Hakkâri', region: 'Doğu Anadolu', lat: 37.574, lon: 43.741 },
  { plate: '31', name: 'Hatay', region: 'Akdeniz', lat: 36.202, lon: 36.160 },
  { plate: '32', name: 'Isparta', region: 'Akdeniz', lat: 37.765, lon: 30.557 },
  { plate: '33', name: 'Mersin', region: 'Akdeniz', lat: 36.812, lon: 34.641 },
  { plate: '34', name: 'İstanbul', region: 'Marmara', lat: 41.008, lon: 28.978 },
  { plate: '35', name: 'İzmir', region: 'Ege', lat: 38.424, lon: 27.143 },
  { plate: '36', name: 'Kars', region: 'Doğu Anadolu', lat: 40.601, lon: 43.095 },
  { plate: '37', name: 'Kastamonu', region: 'Karadeniz', lat: 41.389, lon: 33.783 },
  { plate: '38', name: 'Kayseri', region: 'İç Anadolu', lat: 38.731, lon: 35.479 },
  { plate: '39', name: 'Kırklareli', region: 'Marmara', lat: 41.733, lon: 27.225 },
  { plate: '40', name: 'Kırşehir', region: 'İç Anadolu', lat: 39.142, lon: 34.171 },
  { plate: '41', name: 'Kocaeli', region: 'Marmara', lat: 40.765, lon: 29.940 },
  { plate: '42', name: 'Konya', region: 'İç Anadolu', lat: 37.875, lon: 32.493 },
  { plate: '43', name: 'Kütahya', region: 'Ege', lat: 39.417, lon: 29.983 },
  { plate: '44', name: 'Malatya', region: 'Doğu Anadolu', lat: 38.355, lon: 38.309 },
  { plate: '45', name: 'Manisa', region: 'Ege', lat: 38.619, lon: 27.429 },
  { plate: '46', name: 'Kahramanmaraş', region: 'Akdeniz', lat: 37.585, lon: 36.937 },
  { plate: '47', name: 'Mardin', region: 'Güneydoğu Anadolu', lat: 37.313, lon: 40.735 },
  { plate: '48', name: 'Muğla', region: 'Ege', lat: 37.215, lon: 28.364 },
  { plate: '49', name: 'Muş', region: 'Doğu Anadolu', lat: 38.743, lon: 41.491 },
  { plate: '50', name: 'Nevşehir', region: 'İç Anadolu', lat: 38.625, lon: 34.714 },
  { plate: '51', name: 'Niğde', region: 'İç Anadolu', lat: 37.967, lon: 34.680 },
  { plate: '52', name: 'Ordu', region: 'Karadeniz', lat: 40.984, lon: 37.876 },
  { plate: '53', name: 'Rize', region: 'Karadeniz', lat: 41.020, lon: 40.523 },
  { plate: '54', name: 'Sakarya', region: 'Marmara', lat: 40.757, lon: 30.378 },
  { plate: '55', name: 'Samsun', region: 'Karadeniz', lat: 41.287, lon: 36.330 },
  { plate: '56', name: 'Siirt', region: 'Güneydoğu Anadolu', lat: 37.933, lon: 41.950 },
  { plate: '57', name: 'Sinop', region: 'Karadeniz', lat: 42.027, lon: 35.153 },
  { plate: '58', name: 'Sivas', region: 'İç Anadolu', lat: 39.748, lon: 37.018 },
  { plate: '59', name: 'Tekirdağ', region: 'Marmara', lat: 40.978, lon: 27.511 },
  { plate: '60', name: 'Tokat', region: 'Karadeniz', lat: 40.317, lon: 36.554 },
  { plate: '61', name: 'Trabzon', region: 'Karadeniz', lat: 41.003, lon: 39.717 },
  { plate: '62', name: 'Tunceli', region: 'Doğu Anadolu', lat: 39.108, lon: 39.548 },
  { plate: '63', name: 'Şanlıurfa', region: 'Güneydoğu Anadolu', lat: 37.167, lon: 38.795 },
  { plate: '64', name: 'Uşak', region: 'Ege', lat: 38.682, lon: 29.408 },
  { plate: '65', name: 'Van', region: 'Doğu Anadolu', lat: 38.489, lon: 43.409 },
  { plate: '66', name: 'Yozgat', region: 'İç Anadolu', lat: 39.820, lon: 34.815 },
  { plate: '67', name: 'Zonguldak', region: 'Karadeniz', lat: 41.456, lon: 31.799 },
  { plate: '68', name: 'Aksaray', region: 'İç Anadolu', lat: 38.369, lon: 34.037 },
  { plate: '69', name: 'Bayburt', region: 'Karadeniz', lat: 40.255, lon: 40.225 },
  { plate: '70', name: 'Karaman', region: 'İç Anadolu', lat: 37.176, lon: 33.229 },
  { plate: '71', name: 'Kırıkkale', region: 'İç Anadolu', lat: 39.847, lon: 33.515 },
  { plate: '72', name: 'Batman', region: 'Güneydoğu Anadolu', lat: 37.881, lon: 41.135 },
  { plate: '73', name: 'Şırnak', region: 'Güneydoğu Anadolu', lat: 37.516, lon: 42.461 },
  { plate: '74', name: 'Bartın', region: 'Karadeniz', lat: 41.634, lon: 32.338 },
  { plate: '75', name: 'Ardahan', region: 'Doğu Anadolu', lat: 41.110, lon: 42.702 },
  { plate: '76', name: 'Iğdır', region: 'Doğu Anadolu', lat: 39.920, lon: 44.045 },
  { plate: '77', name: 'Yalova', region: 'Marmara', lat: 40.650, lon: 29.267 },
  { plate: '78', name: 'Karabük', region: 'Karadeniz', lat: 41.206, lon: 32.620 },
  { plate: '79', name: 'Kilis', region: 'Güneydoğu Anadolu', lat: 36.718, lon: 37.121 },
  { plate: '80', name: 'Osmaniye', region: 'Akdeniz', lat: 37.074, lon: 36.247 },
  { plate: '81', name: 'Düzce', region: 'Karadeniz', lat: 40.844, lon: 31.157 }
];
