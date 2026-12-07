// Tüm harita verisini kaynaklardan yeniden üretir.
//
//   python tools/decode_source.py source/kaynak-harita.webp build/kaynak.ppm
//   node tools/build-data.mjs
//
// Girdiler:  data/*.json (altlık, iller, ilçe düzeltmeleri, renk paleti, elle inceleme)
//            build/kaynak.ppm (source/kaynak-harita.webp'nin çözülmüş hali)
// Çıktılar:  js/generated/harita.js      — altlık + il/ilçe geometrisi + etnik grup poligonları
//            js/generated/raster.js      — sınıf ve ilçe kimlik rasterleri (RLE) + meta
//            js/generated/istatistik.js  — eşit alanlı (km²) grup, il ve ilçe istatistikleri
//            data/uretilen-ozet.json     — testler ve README için insan okunur özet
import fs from 'node:fs';
import path from 'node:path';
import { readPpm } from './lib/image.mjs';
import {
  parsePath, ringsToPath, fillRings, traceLabelBoundaries, smoothArc, components,
  encodeRle, encodeRleWide, unionOutline, signedArea, bbox,
} from './lib/geometry.mjs';
import { normalizeDistricts, assignAdminRings } from './lib/admin.mjs';
import { classifyImage } from './lib/classify.mjs';

const root = path.resolve(path.dirname(new URL(import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, '$1')), '..');
const rd = (p) => JSON.parse(fs.readFileSync(path.join(root, p), 'utf8'));
const log = (...a) => console.log(...a);

const basemap = rd('data/basemap.json');
const surrounding = rd('data/genis-altlik.json');
const provinces = rd('data/iller.json');
const fixes = rd('data/ilce-duzeltmeleri.json');
const palette = rd('data/renk-paleti.json');
const curation = rd('data/manuel-inceleme.json');

const MAP_W = 1024, MAP_H = 430;
const PROJ = { ax: 51.936551, bx: -1316.074890, cy: -52.027192, dy: 2422.620879 };
const R_KM_PER_DEG = (Math.PI / 180) * 6371.0088;
const project = ([lon, lat]) => {
  const mercator = Math.log(Math.tan(Math.PI / 4 + lat * Math.PI / 360)) * 180 / Math.PI;
  return [PROJ.ax * lon + PROJ.bx, PROJ.cy * mercator + PROJ.dy];
};

// ---------------------------------------------------------------------------
// 1) İdari birimler
// ---------------------------------------------------------------------------
const img = readPpm(path.join(root, 'build/kaynak.ppm'));
const W = img.w, H = img.h;
const S = W / MAP_W; // harita birimi -> raster pikseli
const { districts, log: fixLog } = normalizeDistricts(basemap.districts, provinces, fixes);
log(`ilçe düzeltmeleri: ${fixLog.length}`);
const admin = assignAdminRings(basemap, districts, provinces, W, H, S);
if (admin.issues.length) {
  console.error(admin.issues.join('\n'));
  process.exit(1);
}
const perProv = new Map();
for (const d of districts) perProv.set(d.p, (perProv.get(d.p) || 0) + 1);
for (const p of provinces) {
  if (perProv.get(p.name) !== fixes.resmiIlceSayilari[p.name]) {
    console.error(`İlçe sayısı uyuşmuyor: ${p.name} ${perProv.get(p.name)} != ${fixes.resmiIlceSayilari[p.name]}`);
    process.exit(1);
  }
}

// Kara sınırı: ilçe poligonlarının birleşimi (kıyı çizgisi il/ilçe sınırlarıyla birebir örtüşür)
const allDistrictRings = admin.districtRings.flat();
const landRings = unionOutline(allDistrictRings).filter((r) => signedArea(r) > 0.05) // ortak kenar kayması sonucu oluşan iç delikler atılır; nonzero kuralıyla çizilir;
log(`kara halkası: ${landRings.length}`);

// ---------------------------------------------------------------------------
// 2) Geçerli alan maskesi ve sınıflandırma
// ---------------------------------------------------------------------------
const valid = new Uint8Array(W * H);
for (let i = 0; i < W * H; i++) if (admin.distRaster[i]) valid[i] = 1;
const lake = new Uint8Array(W * H);
fillRings(lake, W, H, parsePath(basemap.inlandLakes), 1, S);
for (const l of basemap.extraLakes) fillRings(lake, W, H, parsePath(l), 1, S);
for (let i = 0; i < W * H; i++) if (lake[i]) valid[i] = 0;

const { classes, raw: rawClasses, stats: clsStats } = classifyImage(img, valid, palette, curation);
clsStats.raw = rawClasses;
for (const line of clsStats.curation) log('  ' + line);
const classIds = Object.keys(palette.siniflar).map(Number).filter((c) => c > 0).sort((a, b) => a - b);

// ---------------------------------------------------------------------------
// 3) Eşit alan ağırlıkları (Web Mercator piksel alanı ~ cos²(enlem))
// ---------------------------------------------------------------------------
const rowKm2 = new Float64Array(H);
for (let y = 0; y < H; y++) {
  const my = ((y + 0.5) / S - PROJ.dy) / PROJ.cy; // Mercator y (derece)
  const lat = (2 * Math.atan(Math.exp((my * Math.PI) / 180)) - Math.PI / 2);
  const c = Math.cos(lat);
  rowKm2[y] = (R_KM_PER_DEG / (S * PROJ.ax)) * c * (R_KM_PER_DEG / (S * Math.abs(PROJ.cy))) * c;
}

const nD = districts.length;
const distKm2 = new Float64Array(nD + 1);
const distLandKm2 = new Float64Array(nD + 1);
const distCls = new Float64Array((nD + 1) * 17);
const groupKm2 = new Float64Array(17);
let landKm2 = 0, totalKm2 = 0;
for (let y = 0; y < H; y++) {
  const a = rowKm2[y];
  for (let x = 0; x < W; x++) {
    const i = y * W + x;
    const d = admin.distRaster[i];
    if (!d) continue;
    distKm2[d] += a;
    totalKm2 += a;
    if (!valid[i]) continue;
    distLandKm2[d] += a;
    landKm2 += a;
    const c = classes[i];
    groupKm2[c] += a;
    distCls[d * 17 + c] += a;
  }
}
// Sınıflanamayan kara pikselleri (kaynakta renk taşımayan küçük adalar vb.) yüzde paydasından çıkarılır
const unknownKm2 = groupKm2[0];
landKm2 -= unknownKm2;
for (let d = 1; d <= nD; d++) distLandKm2[d] -= distCls[d * 17];
log(`toplam alan ${Math.round(totalKm2)} km² (göller ve sınıflanamayan ${Math.round(unknownKm2)} km² hariç ${Math.round(landKm2)} km²)`);

const round = (v, n = 1) => Math.round(v * 10 ** n) / 10 ** n;
const pctOf = (v, t) => (t > 0 ? (v / t) * 100 : 0);

// ---------------------------------------------------------------------------
// 4) Kümeler (her grup için bitişik alanlar), il/ilçe bileşimleri
// ---------------------------------------------------------------------------
const toMap = (px) => px / S;
const groupClusters = {};
for (const c of classIds) {
  if (c === 1) { groupClusters[c] = []; continue; }
  const { comps } = components(classes, W, H, (v) => v === c);
  const list = comps.map((comp) => {
    let km2 = 0, sx = 0, sy = 0;
    for (const p of comp.pixels) {
      const y = (p / W) | 0;
      km2 += rowKm2[y];
      sx += p % W; sy += y;
    }
    const cx = sx / comp.n, cy = sy / comp.n;
    let bestP = comp.pixels[0], bd = Infinity;
    for (const p of comp.pixels) {
      const d = (p % W - cx) ** 2 + (((p / W) | 0) - cy) ** 2;
      if (d < bd) { bd = d; bestP = p; }
    }
    const dist = districts[admin.distRaster[bestP] - 1];
    return {
      x: round(toMap(cx + 0.5), 1), y: round(toMap(cy + 0.5), 1),
      w: round(toMap(comp.x1 - comp.x0 + 1), 1), h: round(toMap(comp.y1 - comp.y0 + 1), 1),
      km2: round(km2, 0), il: dist ? dist.p : null, ilce: dist ? dist.n : null,
    };
  });
  list.sort((a, b) => b.km2 - a.km2);
  groupClusters[c] = list;
}

const provIdx = new Map(provinces.map((p, i) => [p.name, i]));
const provKm2 = new Float64Array(provinces.length);
const provLandKm2 = new Float64Array(provinces.length);
const provCls = provinces.map(() => new Float64Array(17));
districts.forEach((d, k) => {
  const pi = provIdx.get(d.p);
  provKm2[pi] += distKm2[k + 1];
  provLandKm2[pi] += distLandKm2[k + 1];
  for (let c = 1; c <= 16; c++) provCls[pi][c] += distCls[(k + 1) * 17 + c];
});
const composition = (arr, total) => {
  const items = [];
  for (let c = 1; c <= 16; c++) if (arr[c] > 0) items.push([c, round(pctOf(arr[c], total), 2), round(arr[c], 1)]);
  items.sort((a, b) => b[2] - a[2]);
  return items;
};

const groupStats = {};
for (const c of classIds) {
  const provRank = provinces
    .map((p, i) => ({ il: p.name, km2: provCls[i][c], pay: pctOf(provCls[i][c], provLandKm2[i]) }))
    .filter((r) => r.km2 > 0)
    .sort((a, b) => b.km2 - a.km2);
  const distRank = districts
    .map((d, k) => ({ il: d.p, ilce: d.n, km2: distCls[(k + 1) * 17 + c], pay: pctOf(distCls[(k + 1) * 17 + c], distLandKm2[k + 1]) }))
    .filter((r) => r.km2 > 0)
    .sort((a, b) => b.km2 - a.km2);
  groupStats[c] = {
    km2: round(groupKm2[c], 0),
    pct: round(pctOf(groupKm2[c], landKm2), 3),
    ilSayisi: provRank.length,
    ilceSayisi: distRank.length,
    ilceCogunluk: distRank.filter((r) => r.pay >= 50).length,
    kumeSayisi: groupClusters[c].length,
    clusters: groupClusters[c].slice(0, 40),
    topProvinces: provRank.slice(0, 12).map((r) => [r.il, round(r.km2, 0), round(r.pay, 1)]),
    topDistricts: distRank.slice(0, 12).map((r) => [r.il, r.ilce, round(r.km2, 0), round(r.pay, 1)]),
  };
}

// ---------------------------------------------------------------------------
// 5) Grup poligonları: sınıf maskesi kıyıdan biraz taşırılır (kırpma kara sınırıyla yapılır).
//    Sınırlar gruplar arasında ortak yaylar olarak izlenir; her yay bir kez sadeleştirilip
//    yumuşatıldığı için komşu iki grubun kenarı birebir örtüşür (arada boşluk kalmaz).
// ---------------------------------------------------------------------------
const grown = classes.slice();
{
  const dist = new Uint8Array(W * H);
  let frontier = [];
  for (let i = 0; i < W * H; i++) if (grown[i]) frontier.push(i);
  for (let step = 1; step <= Math.round(4 * S / 1.953); step++) {
    const nextF = [];
    for (const p of frontier) {
      const x = p % W;
      for (const q of [x > 0 ? p - 1 : -1, x < W - 1 ? p + 1 : -1, p - W, p + W]) {
        if (q < 0 || q >= W * H || grown[q]) continue;
        grown[q] = grown[p];
        dist[q] = step;
        nextF.push(q);
      }
    }
    frontier = nextF;
  }
}
const groupPaths = {};
const simpScale = S / (2000 / MAP_W);
const boundaryRings = traceLabelBoundaries(grown, W, H, classIds.filter((c) => c !== 1),
  (pts, closed) => smoothArc(pts, closed, 0.7 * simpScale, 0.2 * simpScale));
for (const [c, rings] of boundaryRings) {
  groupPaths[c] = ringsToPath(rings.map((r) => r.map(([x, y]) => [x / S, y / S])), 1);
}

// ---------------------------------------------------------------------------
// 6) Çıktılar
// ---------------------------------------------------------------------------
const outDir = path.join(root, 'js/generated');
fs.mkdirSync(outDir, { recursive: true });
const header = '// OTOMATİK ÜRETİLDİ — elle düzenlemeyin. Kaynak: tools/build-data.mjs\n';
const writeJs = (file, assigns) => {
  const body = Object.entries(assigns).map(([k, v]) => `window.${k} = ${JSON.stringify(v)};`).join('\n');
  fs.writeFileSync(path.join(outDir, file), header + body + '\n');
  log(`${file}: ${(fs.statSync(path.join(outDir, file)).size / 1024).toFixed(0)} KB`);
};

const {
  provinceBorders: _pb, districtBorders: _db, districts: _d, turkeyLand: _tl, ...baseRest
} = basemap;
writeJs('harita.js', {
  VECTOR_MAP_DATA: {
    ...baseRest,
    surroundingLand: ringsToPath(parsePath(surrounding.land).map((ring) => ring.map(project))),
    surroundingBounds: [
      ...project([surrounding.bounds[0], surrounding.bounds[3]]),
      ...project([surrounding.bounds[2], surrounding.bounds[1]])
    ],
    turkeyLand: ringsToPath(landRings, 2),
    groups: groupPaths,
    provinceShapes: provinces.map((p, i) => ringsToPath(admin.provinceRings[i], 2)),
    districtShapes: districts.map((_, k) => ringsToPath(admin.districtRings[k], 2)),
    districts: districts.map((d, k) => ({
      n: d.n, p: d.p, pl: d.pl, m: d.m || undefined, x: d.x, y: d.y, a: round(distKm2[k + 1], 0),
    })),
  },
  TURKEY_PROVINCES: provinces.map((p, i) => {
    const b = bbox(admin.provinceRings[i]);
    return { ...p, km2: round(provKm2[i], 0), bb: [b.x0, b.y0, b.x1, b.y1].map((v) => round(v, 1)) };
  }),
});

writeJs('raster.js', {
  MAP_META: {
    width: MAP_W, height: MAP_H, proj: PROJ,
    maskW: W, maskH: H, maskScale: 1 / S,
    totalKm2: round(totalKm2, 0), landKm2: round(landKm2, 0), unknownKm2: round(unknownKm2, 0),
    groupStats,
  },
  MAP_MASK_RLE: encodeRle(classes),
  MAP_DISTRICT_RLE: encodeRleWide(admin.distRaster),
});

writeJs('istatistik.js', {
  ATLAS_STATS: {
    provinces: provinces.map((p, i) => ({ km2: round(provKm2[i], 0), comp: composition(provCls[i], provLandKm2[i]) })),
    districts: districts.map((_, k) => composition(distCls.subarray((k + 1) * 17, (k + 2) * 17), distLandKm2[k + 1])),
  },
});

// İnceleme araçları (tools/review-sheet.mjs, tools/inceleme-paftasi.py) için ara çıktılar
fs.writeFileSync(path.join(root, 'build/classes.bin'), Buffer.from(classes));
fs.writeFileSync(path.join(root, 'build/raw.bin'), Buffer.from(clsStats.raw));
fs.writeFileSync(path.join(root, 'build/dist.bin'), Buffer.from(admin.distRaster.buffer));
{
  const ppm = Buffer.alloc(W * H * 3);
  for (let i = 0; i < W * H; i++) {
    const c = valid[i] ? (classes[i] ? palette.siniflar[classes[i]].ana : [0, 0, 0]) : [180, 200, 210];
    ppm[i * 3] = c[0]; ppm[i * 3 + 1] = c[1]; ppm[i * 3 + 2] = c[2];
  }
  fs.writeFileSync(path.join(root, 'build/siniflanmis.ppm'), Buffer.concat([Buffer.from(`P6
${W} ${H}
255
`), ppm]));
}
fs.writeFileSync(path.join(root, 'build/districts.json'), JSON.stringify(districts.map((d) => ({ n: d.n, p: d.p }))));

const summary = {
  _aciklama: 'tools/build-data.mjs tarafından üretilir. Alanlar eşit alanlı (km², küresel Dünya) hesaplanmıştır; yüzdeler göller hariç kara alanına göredir.',
  ilSayisi: provinces.length,
  ilceSayisi: districts.length,
  toplamKm2: round(totalKm2, 0),
  karaKm2: round(landKm2, 0),
  gruplar: Object.fromEntries(classIds.map((c) => [c, {
    ad: palette.siniflar[c].ad,
    km2: groupStats[c].km2,
    yuzde: groupStats[c].pct,
    kume: groupStats[c].kumeSayisi,
    il: groupStats[c].ilSayisi,
    ilce: groupStats[c].ilceSayisi,
    ilceCogunluk: groupStats[c].ilceCogunluk,
    enBuyukIller: groupStats[c].topProvinces.slice(0, 6).map((r) => r[0]),
  }])),
};
fs.writeFileSync(path.join(root, 'data/uretilen-ozet.json'), JSON.stringify(summary, null, 1) + '\n');
for (const c of classIds) log(`${String(c).padStart(2)} ${palette.siniflar[c].ad.padEnd(24)} ${String(groupStats[c].km2).padStart(7)} km²  %${groupStats[c].pct}  küme ${groupStats[c].kumeSayisi}`);
