// İl ve ilçe poligonlarını basemap halkalarından yeniden kurar, ilçe kayıtlarını
// düzeltir ve il poligonlarıyla geometrik olarak çapraz doğrular.
import { parsePath, pointInRings, fillRings, signedArea } from './geometry.mjs';

export function normalizeDistricts(rawDistricts, provinces, fixes) {
  const provByName = new Map(provinces.map((p) => [p.name, p]));
  const merkezRe = new RegExp(fixes.merkezDeseni);
  const log = [];
  const out = rawDistricts.map((d) => {
    let name = d.n;
    let prov = d.p;
    let merkez = false;
    if (fixes.adDuzeltmeleri[name]) {
      log.push(`ad: ${name} -> ${fixes.adDuzeltmeleri[name]}`);
      name = fixes.adDuzeltmeleri[name];
    }
    if (fixes.ilDuzeltmeleri[name] && fixes.ilDuzeltmeleri[name] !== prov) {
      log.push(`il: ${name} ${prov} -> ${fixes.ilDuzeltmeleri[name]}`);
      prov = fixes.ilDuzeltmeleri[name];
    }
    if (fixes.merkezAdlari.includes(name) || merkezRe.test(name) || name === prov) {
      merkez = true;
      name = prov;
    }
    const p = provByName.get(prov);
    if (!p) throw new Error(`Bilinmeyen il: ${prov} (${d.n})`);
    return { n: name, p: prov, pl: p.plate, m: merkez, x: d.x, y: d.y, lat: d.lat, lon: d.lon };
  });
  return { districts: out, log };
}

/** Halkanın alan ağırlıklı merkezi ve alanı. */
export function ringCentroid(ring) {
  let a = 0, cx = 0, cy = 0;
  for (let i = 0, n = ring.length; i < n; i++) {
    const p = ring[i];
    const q = ring[(i + 1) % n];
    const c = p[0] * q[1] - q[0] * p[1];
    a += c;
    cx += (p[0] + q[0]) * c;
    cy += (p[1] + q[1]) * c;
  }
  if (Math.abs(a) < 1e-9) return { x: ring[0][0], y: ring[0][1], area: 0 };
  return { x: cx / (3 * a), y: cy / (3 * a), area: Math.abs(a / 2) };
}

/**
 * İlçe ve il halkalarını sahiplerine atar, kimlik rasterlerini üretir.
 *
 * İlçe noktaları kaynakta poligonların ağırlık merkezidir; C biçimli ilçelerde merkez
 * poligonun dışına düşebilir. Bu yüzden önce ağırlık merkezi eşleşmesi, sonra
 * "noktayı içeren en küçük halka", en son da il içindeki en yakın ilçe kullanılır.
 * İl rasteri ilçe rasterinden türetilir (ilçe kayıtlarıyla tutarlı olsun diye);
 * ADM1 il halkaları yalnızca çizim ve çapraz kontrol için kullanılır.
 */
export function assignAdminRings(basemap, districts, provinces, rasterW, rasterH, scale) {
  const provRings = parsePath(basemap.provinceBorders);
  const distRings = parsePath(basemap.districtBorders);
  const issues = [];
  const plateIdx = new Map(provinces.map((p, i) => [p.name, i + 1]));

  const distCent = distRings.map(ringCentroid);
  const distOfRing = new Array(distRings.length).fill(-1);
  const assigned = new Array(districts.length).fill(false);

  // 1) Ağırlık merkezi eşleşmesi
  districts.forEach((d, k) => {
    let best = -1, bd = Infinity;
    distCent.forEach((c, i) => {
      if (c.area < 0.5) return;
      const q = (c.x - d.x) ** 2 + (c.y - d.y) ** 2;
      if (q < bd) { bd = q; best = i; }
    });
    if (best >= 0 && bd < 0.6 * 0.6 && distOfRing[best] < 0) {
      distOfRing[best] = k;
      assigned[k] = true;
    }
  });
  // 2) Kalanlar: noktayı içeren en küçük boş halka
  districts.forEach((d, k) => {
    if (assigned[k]) return;
    let best = -1;
    distRings.forEach((ring, i) => {
      if (distOfRing[i] >= 0) return;
      if ((best < 0 || distCent[i].area < distCent[best].area) && pointInRings(d.x, d.y, [ring])) best = i;
    });
    if (best >= 0) {
      distOfRing[best] = k;
      assigned[k] = true;
    } else issues.push(`İlçe için halka bulunamadı: ${d.p}/${d.n}`);
  });

  // 3) Sahipsiz halkalar (adalar, parçalar): ADM1 ilinin içindeki en yakın ilçe
  const provOfPoint = (x, y) => {
    let best = null, ba = Infinity;
    for (const ring of provRings) {
      const a = Math.abs(signedArea(ring));
      if (a < ba && pointInRings(x, y, [ring])) { ba = a; best = ring; }
    }
    return best;
  };
  distRings.forEach((ring, i) => {
    if (distOfRing[i] >= 0) return;
    const c = distCent[i];
    const pr = provOfPoint(c.x, c.y) || provOfPoint(ring[0][0], ring[0][1]);
    const provNames = pr ? new Set(districts.filter((d) => pointInRings(d.x, d.y, [pr])).map((d) => d.p)) : null;
    let best = -1, bd = Infinity;
    districts.forEach((d, k) => {
      if (provNames && provNames.size && !provNames.has(d.p)) return;
      const q = (d.x - c.x) ** 2 + (d.y - c.y) ** 2;
      if (q < bd) { bd = q; best = k; }
    });
    distOfRing[i] = best;
  });

  // 4) İlçe kimlik rasteri (1..973). Büyükten küçüğe doldurulur ki iç içe halkalar doğru çıksın.
  const distRaster = new Uint16Array(rasterW * rasterH);
  const order = distRings.map((_, i) => i).sort((a, b) => distCent[b].area - distCent[a].area);
  for (const i of order) fillRings(distRaster, rasterW, rasterH, [distRings[i]], distOfRing[i] + 1, scale);

  const present = new Uint8Array(districts.length + 1);
  for (let i = 0; i < distRaster.length; i++) present[distRaster[i]] = 1;
  const missing = districts.filter((_, k) => !present[k + 1]).map((d) => `${d.p}/${d.n}`);
  if (missing.length) issues.push(`Rasterde görünmeyen ilçeler: ${missing.join(', ')}`);

  // 5) İl rasteri ilçe rasterinden türetilir
  const distProv = new Uint8Array(districts.length + 1);
  districts.forEach((d, k) => { distProv[k + 1] = plateIdx.get(d.p); });
  const provRaster = new Uint8Array(rasterW * rasterH);
  for (let i = 0; i < distRaster.length; i++) provRaster[i] = distProv[distRaster[i]];

  // 6) ADM1 il halkalarını etiketle ve ADM2 ile çapraz kontrol et
  const provOfRing = provRings.map((ring) => {
    const tmp = new Uint8Array(rasterW * rasterH);
    fillRings(tmp, rasterW, rasterH, [ring], 1, scale);
    const votes = new Map();
    let total = 0;
    for (let i = 0; i < tmp.length; i++) {
      if (!tmp[i] || !provRaster[i]) continue;
      votes.set(provRaster[i], (votes.get(provRaster[i]) || 0) + 1);
      total++;
    }
    const sorted = [...votes.entries()].sort((a, b) => b[1] - a[1]);
    if (!sorted.length) return null;
    const [id, n] = sorted[0];
    if (total > 200 && n / total < 0.97) {
      issues.push(`ADM1 ${provinces[id - 1].name} halkası ile ADM2 ilçeleri %${((1 - n / total) * 100).toFixed(1)} uyuşmuyor: ` +
        sorted.slice(1, 3).map(([j, m]) => `${provinces[j - 1].name}=${m}px`).join(', '));
    }
    return provinces[id - 1].name;
  });
  provRings.forEach((ring, i) => {
    if (provOfRing[i]) return;
    const c = ringCentroid(ring);
    let best = null, bd = Infinity;
    for (const d of districts) {
      const q = (d.x - c.x) ** 2 + (d.y - c.y) ** 2;
      if (q < bd) { bd = q; best = d; }
    }
    provOfRing[i] = best.p;
  });

  const provinceRings = provinces.map((p) => provRings.filter((_, i) => provOfRing[i] === p.name));
  const districtRings = districts.map((_, k) => distRings.filter((_, i) => distOfRing[i] === k));
  return { provRaster, distRaster, provinceRings, districtRings, issues };
}
