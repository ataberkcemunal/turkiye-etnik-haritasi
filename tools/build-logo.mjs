// Logo, favicon ve paylaşım görselini üretir. Siluet, haritanın kara sınırından
// (js/generated/harita.js → turkeyLand: Anadolu + Trakya) sadeleştirilip yumuşatılır.
// Çıktılar: assets/logo.svg, assets/favicon.svg, assets/og-image.svg ve index.html içindeki
// başlık amblemi (<!-- logo:başla --> … <!-- logo:bitir --> arası). Çıktı deterministiktir.
// PNG'ler (apple-touch-icon, og-image) README'deki komutla bu SVG'lerden çevrilir.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { parsePath, signedArea, bbox, simplifyRing, chaikin } from './lib/geometry.mjs';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const window = {};
new Function('window', fs.readFileSync(path.join(root, 'js/generated/harita.js'), 'utf8'))(window);

const land = parsePath(window.VECTOR_MAP_DATA.turkeyLand)
  .map((r) => ({ r, a: Math.abs(signedArea(r)) }))
  .sort((a, b) => b.a - a.a)
  .slice(0, 2)
  .map((o) => o.r);
const box = bbox(land);
const aspect = (box.y1 - box.y0) / (box.x1 - box.x0);

/** Silueti genişliği w birim olacak biçimde, sadeleştirilmiş ve yumuşatılmış yol olarak verir. */
function silhouette(w, tolPx) {
  const s = w / (box.x1 - box.x0);
  const rings = land.map((r) => chaikin(simplifyRing(r, tolPx / s), 2).map(([x, y]) => [(x - box.x0) * s, (y - box.y0) * s]));
  return { w, h: (box.y1 - box.y0) * s, d: rings.map((r) => 'M' + r.map(([x, y]) => `${x.toFixed(1)},${y.toFixed(1)}`).join('L') + 'Z').join('') };
}

// Sitenin sıcak tonları; grup renklerinden (kırmızı/yeşil/sarı) bilerek uzak.
const T = { slate: '#3E5A6E', sage: '#8A9A8B', sand: '#E3C9A0', clay: '#C97B5A', accent: '#9E2A2B', page: '#F4EFE6' };

/**
 * Mozaik: siluet düzensiz yamalara bölünür. Yamalar 0–1 aralığında [x, y] köşeleriyle verilir
 * (siluet kutusuna ölçeklenir); kenardaki yamalar kutunun dışına taşar, kırpma siluetle yapılır.
 * seam: yamalar arası çizgi kalınlığı (siluet birimi), seamColor: çizgi rengi.
 */
function mosaic(sil, id, patches, seam, seamColor) {
  const { w, h } = sil;
  const pt = ([x, y]) => `${(x * w).toFixed(1)},${(y * h).toFixed(1)}`;
  const polys = patches.map(([tone, pts]) => `<path d="M${pts.map(pt).join('L')}Z" fill="${tone}"/>`).join('');
  const seams = seam > 0
    ? `<g fill="none" stroke="${seamColor}" stroke-width="${seam.toFixed(2)}" stroke-linejoin="round">${patches.map(([, pts]) => `<path d="M${pts.map(pt).join('L')}Z"/>`).join('')}</g>`
    : '';
  return `<clipPath id="${id}"><path d="${sil.d}"/></clipPath><g clip-path="url(#${id})">${polys}${seams}</g>`;
}

const o = -0.1, e = 1.1; // kutu dışı
// Yedi yamalı ayrıntılı mozaik (logo, amblem, paylaşım görseli)
const FULL = [
  [T.slate, [[o, o], [0.24, o], [0.21, 0.55], [o, 0.6]]],
  [T.sand, [[o, 0.6], [0.21, 0.55], [0.31, e], [o, e]]],
  [T.accent, [[0.24, o], [0.53, o], [0.47, 0.47], [0.21, 0.55]]],
  [T.clay, [[0.21, 0.55], [0.47, 0.47], [0.58, e], [0.31, e]]],
  [T.sage, [[0.53, o], [0.79, o], [0.73, 0.57], [0.47, 0.47]]],
  [T.sand, [[0.47, 0.47], [0.73, 0.57], [0.81, e], [0.58, e]]],
  [T.slate, [[0.79, o], [e, o], [e, e], [0.81, e], [0.73, 0.57]]],
];
// Dört yamalı kalın mozaik (favicon): küçük boyutta okunur, bayrak gibi dikey üçlü bant oluşturmaz.
// Vurgu kırmızısı orta-kuzeyde (Ankara çevresi); yamalar herhangi bir bölgeyi ya da grubu temsil etmez.
const BOLD = [
  [T.slate, [[o, o], [0.33, o], [0.27, e], [o, e]]],
  [T.accent, [[0.33, o], [0.7, o], [0.65, 0.5], [0.3, 0.5]]],
  [T.sand, [[0.3, 0.5], [0.65, 0.5], [0.72, e], [0.27, e]]],
  [T.clay, [[0.7, o], [e, o], [e, e], [0.72, e], [0.65, 0.5]]],
];

const place = (sil, size, margin) => {
  const k = (size - margin * 2) / sil.w;
  return `translate(${margin} ${((size - sil.h * k) / 2).toFixed(2)}) scale(${k.toFixed(4)})`;
};

// Büyük logo (240)
const big = silhouette(240, 1.2);
const logoSvg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 240 ${Math.ceil(big.h)}" role="img" aria-label="Türkiye Etnik Haritası">`
  + mosaic(big, 'tl', FULL, 2, '#FBF8F2') + '</svg>\n';

// Favicon (32): kalın, az hücreli; açık zeminli karo her iki sekme temasında okunur.
const fav = silhouette(64, 1.1);
const favSvg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 32 32"><rect width="32" height="32" rx="7" fill="${T.page}"/>`
  + `<g transform="${place(fav, 32, 1.5)}">${mosaic(fav, 'tf', BOLD, 0, '')}</g></svg>\n`;

// Paylaşım görseli (1200×630)
const og = silhouette(560, 1.2);
const ogY = (630 - og.h) / 2 - 30;
const ogSvg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1200 630" width="1200" height="630">
<rect width="1200" height="630" fill="${T.page}"/>
<g transform="translate(70 ${ogY.toFixed(1)})">${mosaic(og, 'to', FULL, 4, T.page)}</g>
<text x="690" y="270" font-family="Georgia, 'Times New Roman', serif" font-size="56" font-weight="700" fill="#1B1815">Türkiye</text>
<text x="690" y="336" font-family="Georgia, 'Times New Roman', serif" font-size="56" font-weight="700" fill="#1B1815">Etnik Haritası</text>
<text x="692" y="388" font-family="-apple-system, 'Helvetica Neue', Arial, sans-serif" font-size="24" fill="#534D46">Etkileşimli atlas · 81 il · 973 ilçe</text>
<rect x="692" y="420" width="64" height="4" rx="2" fill="${T.accent}"/>
</svg>\n`;

// Başlık amblemi (index.html içine gömülür; yama çizgileri başlık zemininin rengini alır)
const emb = silhouette(96, 1.2);
const embH = Math.ceil(emb.h);
const emblem = `<svg width="46" height="${(46 * embH / 96).toFixed(1)}" viewBox="0 0 96 ${embH}" fill="none">`
  + mosaic(emb, 'te', FULL, 1.8, 'var(--bg-surface)') + '</svg>';

fs.mkdirSync(path.join(root, 'assets'), { recursive: true });
fs.writeFileSync(path.join(root, 'assets/logo.svg'), logoSvg);
fs.writeFileSync(path.join(root, 'assets/favicon.svg'), favSvg);
fs.writeFileSync(path.join(root, 'assets/og-image.svg'), ogSvg);

const indexPath = path.join(root, 'index.html');
const html = fs.readFileSync(indexPath, 'utf8');
const re = /(<!-- logo:başla -->)[\s\S]*?(<!-- logo:bitir -->)/;
if (!re.test(html)) throw new Error('index.html içinde logo işaretleri bulunamadı');
fs.writeFileSync(indexPath, html.replace(re, `$1\n        ${emblem}\n        $2`));

console.log(`siluet oranı ${aspect.toFixed(3)} · logo.svg ${logoSvg.length} B · favicon.svg ${favSvg.length} B · og-image.svg ${ogSvg.length} B · amblem ${emblem.length} B`);
