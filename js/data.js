// Kaynak harita kategorileri, renkler ve keşif rotaları.

window.SOURCES = {
  "map": {
    "short": "Chepny / Wikimedia Commons (CC BY-SA 4.0)",
    "url": "https://commons.wikimedia.org/wiki/File:Ethnic_Structure_of_Turkish_Repuclic.png",
    "license": "https://creativecommons.org/licenses/by-sa/4.0/"
  }
};

window.ETHNIC_GROUPS = [
  {"id":1,"name":"Türkler","color":"#E30A17","compareWith":[2,4,5]},
  {"id":2,"name":"Kürtler","color":"#2E9E48","compareWith":[4,3,1]},
  {"id":3,"name":"Araplar","color":"#2B2B2B","darkColor":"#56606E","compareWith":[14,2,1]},
  {"id":4,"name":"Zazalar","color":"#F2C200","compareWith":[2,1]},
  {"id":5,"name":"Kuzey Kafkas halkları","color":"#0B5D3B","compareWith":[6,1]},
  {"id":6,"name":"Gürcüler","color":"#F6B5B5","compareWith":[7,5,1]},
  {"id":7,"name":"Lazlar","color":"#1BA6B5","compareWith":[6,8,1]},
  {"id":8,"name":"Ermeniler/Hemşinliler","color":"#F28C28","compareWith":[7,6,1]},
  {"id":9,"name":"Rumlar/Yunanlar","color":"#0D5EAF","compareWith":[7,1]},
  {"id":10,"name":"Arnavutlar","color":"#6B0F1A","compareWith":[11,13,1]},
  {"id":11,"name":"Boşnaklar","color":"#1C2F8F","compareWith":[10,13,1]},
  {"id":12,"name":"Çingeneler/Romanlar","color":"#8BC34A","compareWith":[10,11,1]},
  {"id":13,"name":"Pomaklar/Torbeşler","color":"#8E44AD","compareWith":[11,10,1]},
  {"id":14,"name":"Süryaniler","color":"#6FA8DC","compareWith":[3,2,1]},
  {"id":15,"name":"Ulahlar/Karakaçanlar","color":"#C9A227","compareWith":[10,13,1]}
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
