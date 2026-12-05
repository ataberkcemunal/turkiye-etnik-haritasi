// Üretilmiş verinin tutarlılık testleri:  node --test
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';

const root = new URL('../', import.meta.url);
const read = (p) => fs.readFileSync(new URL(p, root), 'utf8');

const ctx = { window: {} };
vm.createContext(ctx);
for (const f of ['js/generated/harita.js', 'js/generated/raster.js', 'js/generated/istatistik.js', 'js/data.js', 'js/etnografya.js']) {
  vm.runInContext(read(f), ctx, { filename: f });
}
const W = ctx.window;
const fixes = JSON.parse(read('data/ilce-duzeltmeleri.json'));
const palette = JSON.parse(read('data/renk-paleti.json'));

test('81 il, resmi plaka sırasıyla', () => {
  assert.equal(W.TURKEY_PROVINCES.length, 81);
  W.TURKEY_PROVINCES.forEach((p, i) => assert.equal(p.plate, String(i + 1).padStart(2, '0')));
  assert.equal(new Set(W.TURKEY_PROVINCES.map((p) => p.name)).size, 81);
});

test('973 ilçe ve her ilde resmi ilçe sayısı', () => {
  const d = W.VECTOR_MAP_DATA.districts;
  assert.equal(d.length, 973);
  const per = {};
  for (const x of d) per[x.p] = (per[x.p] || 0) + 1;
  for (const p of W.TURKEY_PROVINCES) assert.equal(per[p.name], fixes.resmiIlceSayilari[p.name], p.name);
  assert.equal(Object.values(fixes.resmiIlceSayilari).reduce((a, b) => a + b, 0), 973);
});

test('ilçe adları: her ilin tek merkezi, il içinde tekrar yok, İngilizce/eksik adlar düzeltilmiş', () => {
  const d = W.VECTOR_MAP_DATA.districts;
  for (const p of W.TURKEY_PROVINCES) {
    const list = d.filter((x) => x.p === p.name);
    assert.ok(list.filter((x) => x.m).length <= 1, `${p.name} merkez sayısı`);
    assert.equal(new Set(list.map((x) => x.n)).size, list.length, `${p.name} yinelenen ilçe`);
  }
  const names = new Set(d.map((x) => `${x.p}/${x.n}`));
  for (const bad of ['Prince Islands', 'Imbros', 'Merkez', 'Giresun District', 'Ayvacik']) {
    assert.ok(![...names].some((n) => n.endsWith('/' + bad)), bad);
  }
  for (const good of ['İstanbul/Adalar', 'İstanbul/Kadıköy', 'Çanakkale/Gökçeada', 'Adana/Yumurtalık', 'Balıkesir/Marmara', 'Giresun/Doğankent']) {
    assert.ok(names.has(good), good);
  }
});

test('her il ve ilçenin poligonu var', () => {
  const v = W.VECTOR_MAP_DATA;
  assert.equal(v.provinceShapes.length, 81);
  assert.equal(v.districtShapes.length, 973);
  v.provinceShapes.forEach((s, i) => assert.ok(s.startsWith('M'), `il ${i}`));
  v.districtShapes.forEach((s, i) => assert.ok(s.startsWith('M'), `ilçe ${i}`));
});

test('toplam alan resmi yüzölçümüyle tutarlı (783.562 km², %1 tolerans)', () => {
  const total = W.MAP_META.totalKm2;
  assert.ok(Math.abs(total - 783562) / 783562 < 0.01, String(total));
  const provSum = W.TURKEY_PROVINCES.reduce((s, p) => s + p.km2, 0);
  assert.ok(Math.abs(provSum - total) / total < 0.001);
});

test('grup alanları kara alanını tam olarak paylaşır', () => {
  const gs = W.MAP_META.groupStats;
  const sumKm2 = Object.values(gs).reduce((s, g) => s + g.km2, 0);
  assert.ok(Math.abs(sumKm2 - W.MAP_META.landKm2) < 20, `${sumKm2} vs ${W.MAP_META.landKm2}`);
  const sumPct = Object.values(gs).reduce((s, g) => s + g.pct, 0);
  assert.ok(Math.abs(sumPct - 100) < 0.05);
});

test('il ve ilçe bileşimleri %100 eder', () => {
  for (const p of W.ATLAS_STATS.provinces) {
    const s = p.comp.reduce((a, c) => a + c[1], 0);
    assert.ok(Math.abs(s - 100) < 0.1, String(s));
  }
  let empty = 0;
  for (const c of W.ATLAS_STATS.districts) {
    if (!c.length) { empty++; continue; }
    const s = c.reduce((a, x) => a + x[1], 0);
    assert.ok(Math.abs(s - 100) < 0.1, String(s));
  }
  assert.equal(empty, 0, 'boş ilçe');
});

test('raster RLE uzunlukları doğru', () => {
  const N = W.MAP_META.maskW * W.MAP_META.maskH;
  let n = 0;
  for (const m of W.MAP_MASK_RLE.matchAll(/([A-Q])([0-9a-z]*)/g)) n += m[2] ? parseInt(m[2], 36) : 1;
  assert.equal(n, N);
  let k = 0;
  for (const part of W.MAP_DISTRICT_RLE.split(';')) {
    const c = part.indexOf(':');
    k += c < 0 ? 1 : parseInt(part.slice(c + 1), 36);
  }
  assert.equal(k, N);
});

test('grup tanımları paletle ve istatistiklerle eşleşir (boş "Diğer" arayüzden çıkarılmış)', () => {
  const ids = W.ETHNIC_GROUPS.map((g) => g.id);
  assert.equal(JSON.stringify(ids), JSON.stringify(Array.from({ length: 15 }, (_, i) => i + 1)));
  for (const g of W.ETHNIC_GROUPS) {
    assert.equal(g.name, palette.siniflar[g.id].ad, `ad ${g.id}`);
    assert.ok(W.MAP_META.groupStats[g.id] && W.MAP_META.groupStats[g.id].km2 > 0, `istatistik ${g.id}`);
    for (const field of ['family', 'subgroups', 'census1965', 'summary', 'history', 'mapNote']) {
      assert.ok(typeof g[field] === 'string' && g[field].length > 20, `grup ${g.id} ${field}`);
    }
    for (const c of g.compareWith) assert.ok(ids.includes(c));
  }
  for (const [id, st] of Object.entries(W.MAP_META.groupStats)) {
    if (!ids.includes(Number(id))) assert.equal(st.km2, 0, `arayüzde gizlenen grup ${id} sıfır olmalı`);
  }
});

test('keşif rotalarındaki iller ve gruplar geçerli', () => {
  const names = new Set(W.TURKEY_PROVINCES.map((p) => p.name));
  const ids = new Set(W.ETHNIC_GROUPS.map((g) => g.id));
  for (const t of W.REGIONAL_TOURS) {
    for (const p of t.provinces) assert.ok(names.has(p), `${t.id}: ${p}`);
    for (const g of t.groups) assert.ok(ids.has(g), `${t.id}: grup ${g}`);
  }
});

test('bilinen yerleşimler beklenen gruba düşer (örnek noktalar)', () => {
  // [enlem, boylam, beklenen grup] — kaynak haritada açıkça görülen çekirdek alanlar
  const samples = [
    [39.93, 32.85, 1], // Ankara
    [39.11, 39.55, 4], // Tunceli
    [37.57, 44.28, 2], // Yüksekova
  ];
  const { ax, bx, cy, dy } = W.MAP_META.proj;
  const mask = decode(W.MAP_MASK_RLE, W.MAP_META.maskW * W.MAP_META.maskH);
  for (const [lat, lon, g] of samples) {
    const my = (Math.log(Math.tan(Math.PI / 4 + (lat * Math.PI) / 360)) * 180) / Math.PI;
    const x = Math.floor((ax * lon + bx) / W.MAP_META.maskScale);
    const y = Math.floor((cy * my + dy) / W.MAP_META.maskScale);
    assert.equal(mask[y * W.MAP_META.maskW + x], g, `${lat},${lon}`);
  }
});

test('3580×1504 kayıpsız sınıflandırma: kurtarılan gerçek yerleşimler ve temizlenen sahte noktalar', () => {
  const distComp = (il, ilce) => {
    const idx = W.VECTOR_MAP_DATA.districts.findIndex((d) => d.p === il && d.n === ilce);
    assert.ok(idx >= 0, `ilçe bulunamadı: ${il}/${ilce}`);
    return new Map(W.ATLAS_STATS.districts[idx].map(([gid, pct, km2]) => [gid, { pct, km2 }]));
  };
  const provComp = (il) => {
    const idx = W.TURKEY_PROVINCES.findIndex((p) => p.name === il);
    assert.ok(idx >= 0, `il bulunamadı: ${il}`);
    return new Map(W.ATLAS_STATS.provinces[idx].comp.map(([gid, pct, km2]) => [gid, { pct, km2 }]));
  };
  // Kurtarılan küçük yerleşimler
  assert.ok((distComp('Çanakkale', 'Gökçeada').get(9)?.km2 || 0) > 0, 'Gökçeada Rumları');
  assert.ok((distComp('Hatay', 'Samandağ').get(8)?.km2 || 0) > 0, 'Samandağ/Vakıflı Ermenileri');
  assert.ok((distComp('Artvin', 'Hopa').get(8)?.km2 || 0) > 0, 'Hopa Doğu Hemşinlileri');
  assert.ok((distComp('Tekirdağ', 'Şarköy').get(15)?.km2 || 0) > 0, 'Tekirdağ/Şarköy Ulahları');
  assert.ok((distComp('Adıyaman', 'Gerger').get(14)?.km2 || 0) > 0, 'Adıyaman/Gerger Süryanileri');
  // Temizlenen 2000×840 artefaktları
  assert.equal(provComp('Trabzon').get(3), undefined, 'Trabzon sahte Araplar temizlenmeli');
  assert.equal(provComp('Gümüşhane').get(3), undefined, 'Gümüşhane sahte Araplar temizlenmeli');
  assert.equal(distComp('Düzce', 'Yığılca').get(2), undefined, 'Yığılca sahte Kürtler temizlenmeli');
  assert.equal(distComp('Giresun', 'Çanakçı').get(13), undefined, 'Çanakçı sahte Pomaklar temizlenmeli');
  assert.equal(distComp('Rize', 'İkizdere').get(11), undefined, 'İkizdere sahte Boşnaklar temizlenmeli');
});

test('etnografya katmanı: 81 il (1965 sayımı dahil) ve geçerli ilçe anahtarları', () => {
  const E = W.ETNOGRAFYA;
  assert.ok(E && E.iller && E.ilceler);
  const provNames = new Set(W.TURKEY_PROVINCES.map((p) => p.name));
  assert.equal(Object.keys(E.iller).length, 81);
  for (const name of provNames) {
    const p = E.iller[name];
    assert.ok(p, `eksik il etnografyası: ${name}`);
    assert.ok(typeof p.ozet === 'string' && p.ozet.length > 40, `ozet: ${name}`);
    assert.ok(typeof p.haritaNotu === 'string' && p.haritaNotu.length > 30, `haritaNotu: ${name}`);
    assert.ok(p.c1965 && p.c1965.nufus > 50000 && Array.isArray(p.c1965.diller) && p.c1965.diller.length > 0, `c1965: ${name}`);
  }
  const distKeys = new Set(W.VECTOR_MAP_DATA.districts.map((d) => `${d.p}/${d.n}`));
  const coveredProvs = new Set();
  const ilceKeys = Object.keys(E.ilceler);
  assert.ok(ilceKeys.length >= 600, `ilçe notu sayısı beklenenden az: ${ilceKeys.length}`);
  for (const key of ilceKeys) {
    assert.ok(distKeys.has(key), `geçersiz ilçe anahtarı: ${key}`);
    assert.ok(typeof E.ilceler[key] === 'string' && E.ilceler[key].length > 20, `boş ilçe notu: ${key}`);
    coveredProvs.add(key.split('/')[0]);
  }
  assert.equal(coveredProvs.size, 81, 'ilçe notları tüm 81 ili kapsamalı');
});

test('altlık geometrisi: gerçek göller (kaba extraLakes yok) ve yüksek çözünürlüklü komşular', () => {
  const v = W.VECTOR_MAP_DATA;
  assert.equal(v.extraLakes.length, 0, 'kaba 4-6 köşeli extraLakes yer tutucuları kaldırılmış olmalı');
  const lakeRings = v.inlandLakes.split(/(?=M)/).filter(Boolean);
  assert.ok(lakeRings.length >= 30, `en az 30 gerçek göl/baraj halkası olmalı: ${lakeRings.length}`);
  const nbrPts = v.neighbors.reduce((s, n) => s + (n.d.match(/[ML]/g) || []).length, 0);
  assert.ok(nbrPts >= 5000, `komşu altlığı yüksek çözünürlüklü olmalı: ${nbrPts} nokta`);
});

function decode(rle, len) {
  const out = new Uint8Array(len);
  let pos = 0;
  for (const m of rle.matchAll(/([A-Q])([0-9a-z]*)/g)) {
    const n = m[2] ? parseInt(m[2], 36) : 1;
    out.fill(m[1].charCodeAt(0) - 65, pos, pos + n);
    pos += n;
  }
  return out;
}
