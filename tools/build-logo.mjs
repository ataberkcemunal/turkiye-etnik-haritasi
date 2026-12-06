// Logo, favicon ve paylaşım görselini üretir. Siluet, haritanın kara sınırından
// (js/generated/harita.js → turkeyLand: Anadolu + Trakya) sadeleştirilip yumuşatılır.
// Çıktılar: assets/logo.svg, assets/favicon.svg, assets/apple-touch-icon.svg, assets/og-image.svg ve index.html içindeki
// başlık amblemi (<!-- logo:başla --> … <!-- logo:bitir --> arası). Çıktı deterministiktir.
// PNG'ler (favicon-32, apple-touch-icon, og-image) bu SVG'lerin tarayıcıda çizilmiş kopyalarıdır (README).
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

// Tek işaret: kırmızı karoda beyaz Türkiye silueti. Başlık amblemi, favicon, logo ve paylaşım görseli aynıdır.
// Kırmızı, haritadaki Türkler grup renginden (#E30A17) bilerek ayrı ve koyudur; siluet beyaz kalır,
// böylece işaret hiçbir grubun rengiyle Türkiye'yi özdeşleştirmez. Ay-yıldız gibi resmî semboller kullanılmaz.
const RED = '#C8102E';
const WHITE = '#FFFFFF';

/** size birimlik kare karo; siluet yatayda margin payıyla ortalanır. rx: köşe yarıçapı (0 → düz kare). */
function tile(sil, size, margin, rx) {
  const k = (size - margin * 2) / sil.w;
  const ty = (size - sil.h * k) / 2;
  return `<rect width="${size}" height="${size}"${rx ? ` rx="${rx}"` : ''} fill="${RED}"/>`
    + `<path transform="translate(${margin} ${ty.toFixed(2)}) scale(${k.toFixed(4)})" d="${sil.d}" fill="${WHITE}"/>`;
}

// Büyük logo (240 kare)
const big = silhouette(240, 1.2);
const logoSvg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 240 240" role="img" aria-label="Türkiye Etnik Haritası">`
  + tile(big, 240, 22, 52) + '</svg>\n';

// Favicon (32)
const fav = silhouette(64, 1.1);
const favSvg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 32 32">${tile(fav, 32, 2, 7)}</svg>\n`;

// Apple simgesi (180, köşesiz; iOS kendisi yuvarlar)
const apple = silhouette(180, 1.2);
const appleSvg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 180 180" width="180" height="180">${tile(apple, 180, 16, 0)}</svg>\n`;

// Paylaşım görseli (1200×630)
const og = silhouette(400, 1.2);
const ogSvg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1200 630" width="1200" height="630">
<rect width="1200" height="630" fill="#F4EFE6"/>
<g transform="translate(110 115)">${tile(og, 400, 34, 88)}</g>
<text x="600" y="282" font-family="Georgia, 'Times New Roman', serif" font-size="60" font-weight="700" fill="#1B1815">Türkiye</text>
<text x="600" y="352" font-family="Georgia, 'Times New Roman', serif" font-size="60" font-weight="700" fill="#1B1815">Etnik Haritası</text>
<text x="602" y="404" font-family="-apple-system, 'Helvetica Neue', Arial, sans-serif" font-size="25" fill="#534D46">Etkileşimli atlas · 81 il · 973 ilçe</text>
<rect x="602" y="436" width="64" height="4" rx="2" fill="${RED}"/>
</svg>\n`;

// Başlık amblemi (index.html içine gömülür)
const emb = silhouette(96, 1.2);
const emblem = `<svg width="38" height="38" viewBox="0 0 96 96">${tile(emb, 96, 9, 21)}</svg>`;

fs.mkdirSync(path.join(root, 'assets'), { recursive: true });
fs.writeFileSync(path.join(root, 'assets/logo.svg'), logoSvg);
fs.writeFileSync(path.join(root, 'assets/favicon.svg'), favSvg);
fs.writeFileSync(path.join(root, 'assets/apple-touch-icon.svg'), appleSvg);
fs.writeFileSync(path.join(root, 'assets/og-image.svg'), ogSvg);

const indexPath = path.join(root, 'index.html');
const html = fs.readFileSync(indexPath, 'utf8');
const re = /(<!-- logo:başla -->)[\s\S]*?(<!-- logo:bitir -->)/;
if (!re.test(html)) throw new Error('index.html içinde logo işaretleri bulunamadı');
fs.writeFileSync(indexPath, html.replace(re, `$1\n        ${emblem}\n        $2`));

console.log(`siluet oranı ${aspect.toFixed(3)} · logo.svg ${logoSvg.length} B · favicon.svg ${favSvg.length} B · og-image.svg ${ogSvg.length} B · amblem ${emblem.length} B`);
