// Kullanım: node tools/build-surrounding-land.mjs ne_10m_land.geojson
// Kaynak: Natural Earth 5.1.2 / ne_10m_land (Public Domain).
import fs from 'node:fs';
import { bbox, ringsToPath, signedArea, simplifyRing } from './lib/geometry.mjs';

const input = process.argv[2];
if (!input) throw new Error('Natural Earth GeoJSON dosyasının yolunu belirtin.');
const { features } = JSON.parse(fs.readFileSync(input, 'utf8'));
const bounds = [5, 0, 65, 73];

function clipRing(ring, axis, edge, direction) {
  const clipped = [];
  let previous = ring.at(-1);
  for (const point of ring) {
    const inside = (point[axis] - edge) * direction >= 0;
    const previousInside = (previous[axis] - edge) * direction >= 0;
    if (inside !== previousInside) {
      const ratio = (edge - previous[axis]) / (point[axis] - previous[axis]);
      const otherAxis = 1 - axis;
      const intersection = [];
      intersection[axis] = edge;
      intersection[otherAxis] = previous[otherAxis] + ratio * (point[otherAxis] - previous[otherAxis]);
      clipped.push(intersection);
    }
    if (inside) clipped.push(point);
    previous = point;
  }
  return clipped;
}

const rings = [];
for (const { geometry } of features) {
  const polygons = geometry.type === 'Polygon' ? [geometry.coordinates] : geometry.coordinates;
  for (const polygon of polygons) {
    const { x0, y0, x1, y1 } = bbox(polygon);
    if (x1 < bounds[0] || y1 < bounds[1] || x0 > bounds[2] || y0 > bounds[3]) continue;
    for (const closed of polygon) {
      let ring = closed.slice(0, -1);
      for (const [axis, edge, direction] of [[0, bounds[0], 1], [1, bounds[1], 1], [0, bounds[2], -1], [1, bounds[3], -1]]) {
        ring = clipRing(ring, axis, edge, direction);
      }
      if (ring.length >= 3 && Math.abs(signedArea(ring)) >= 0.0015) rings.push(simplifyRing(ring, 0.015));
    }
  }
}
const source = 'https://github.com/nvkelso/natural-earth-vector/blob/v5.1.2/geojson/ne_10m_land.geojson';
fs.writeFileSync(new URL('../data/genis-altlik.json', import.meta.url),
  JSON.stringify({ source, bounds, land: ringsToPath(rings, 4) }, null, 2) + '\n');
