// Küçük grupların aday bileşenlerini gözle doğrulamak için iletişim sayfası verisi üretir.
// Kullanım: node tools/review-sheet.mjs 9,10,11 build/aday.json
import fs from 'node:fs';
import { components } from './lib/geometry.mjs';
import { readPpm } from './lib/ppm.mjs';
const [clsArg, outFile] = process.argv.slice(2);
const want = new Set(clsArg.split(',').map(Number));
const { width: W, height: H } = fs.existsSync('build/kaynak.ppm') ? readPpm('build/kaynak.ppm') : { width: 3580, height: 1504 };
const finalC = new Uint8Array(fs.readFileSync('build/classes.bin'));
const raw = new Uint8Array(fs.readFileSync('build/raw.bin'));
const dist = new Uint16Array(fs.readFileSync('build/dist.bin').buffer.slice(0));
const meta = JSON.parse(fs.readFileSync('build/districts.json'));
const { comps } = components(raw, W, H, (v) => want.has(v));
const plusCore = (c) => c.pixels.filter((p) => raw[p - 1] === c.value && raw[p + 1] === c.value && raw[p - W] === c.value && raw[p + W] === c.value).length;
const list = comps.filter((c) => c.n >= 6 && plusCore(c) >= 1 && c.n / Math.max(c.x1 - c.x0 + 1, c.y1 - c.y0 + 1) >= 1.6).map((c) => {
  const kept = c.pixels.filter((p) => finalC[p] === c.value).length;
  const d = meta[dist[Math.round(c.cy - 0.5) * W + Math.round(c.cx - 0.5)] - 1];
  return { cls: c.value, n: c.n, kept, x: Math.round(c.cx), y: Math.round(c.cy), yer: d ? `${d.p}/${d.n}` : '?' };
}).sort((a, b) => a.cls - b.cls || b.n - a.n);
fs.writeFileSync(outFile, JSON.stringify(list));
console.log(list.length, 'aday');
