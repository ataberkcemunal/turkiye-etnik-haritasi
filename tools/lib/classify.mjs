// Kaynak harita piksellerini etnik sınıflara ayırır.
//
// Adımlar:
//  1. Lab uzayında en yakın prototip (her sınıfın birden çok tonu var). Çok uzak → 0 (veri yok).
//  2. Sınır karışımı testi: küçük bir grubun pikseli, penceredeki iki baskın komşu sınıfın
//     doğrusal karışımıyla daha iyi açıklanıyorsa (ör. kırmızı+sarı sınırındaki turuncu),
//     bu bir sıkıştırma/kenar artefaktıdır → 0.
//  3. Çekirdek testi: küçük grup bileşenleri en az bir "çekirdek" piksel (4 dik komşusu
//     aynı sınıf) içermeli. İnce yazı çizgileri ve sınır şeritleri bu testi geçemez.
//  4. Küçük gruplar için elle doğrulanmış kararlar uygulanır (lib/curate.mjs).
//  5. Veri yok (0) pikseller en yakın sınıflanmış komşudan doldurulur.
import { rgbToLab } from './image.mjs';
import { components } from './geometry.mjs';
import { applyCuration } from './curate.mjs';

export function classifyImage(img, valid, palette, curation = null) {
  const { w, h, data } = img;
  const N = w * h;
  const classes = Object.keys(palette.siniflar).map(Number);
  const protos = [];
  for (const c of classes) for (const t of palette.siniflar[c].tonlar) protos.push({ c, rgb: t, lab: rgbToLab(...t) });
  const th = palette.esikler;

  // 1) 5 bit/kanal arama tablosu
  const lut = new Uint8Array(32768);
  const lutDist = new Float32Array(32768);
  for (let r = 0; r < 32; r++) for (let g = 0; g < 32; g++) for (let b = 0; b < 32; b++) {
    const lab = rgbToLab(r * 8 + 4, g * 8 + 4, b * 8 + 4);
    let best = 0, bd = Infinity;
    for (const p of protos) {
      const d = (lab[0] - p.lab[0]) ** 2 + (lab[1] - p.lab[1]) ** 2 + (lab[2] - p.lab[2]) ** 2;
      if (d < bd) { bd = d; best = p.c; }
    }
    const k = (r << 10) | (g << 5) | b;
    lutDist[k] = Math.sqrt(bd);
    lut[k] = Math.sqrt(bd) > th.maksimumDeltaE ? 0 : best;
  }
  const raw = new Uint8Array(N);
  for (let i = 0; i < N; i++) {
    if (!valid[i]) continue;
    const r = data[i * 3], g = data[i * 3 + 1], b = data[i * 3 + 2];
    raw[i] = lut[((r >> 3) << 10) | ((g >> 3) << 5) | (b >> 3)];
    // Kural tabanlı ayrımlar (palette.kurallar): renk uzaklığının tek başına ayıramadığı tonlar.
    for (const k of palette.kurallar || []) {
      if (
        r >= k.r[0] && r <= k.r[1] &&
        g >= k.g[0] && g <= k.g[1] &&
        b >= k.b[0] && b <= k.b[1] &&
        (k.maxAbsRG === undefined || Math.abs(r - g) <= k.maxAbsRG) &&
        (k.minRB === undefined || (r - b) >= k.minRB) &&
        (k.minBR === undefined || (b - r) >= k.minBR) &&
        (k.minBG === undefined || (b - g) >= k.minBG) &&
        (k.minRG === undefined || (r - g) >= k.minRG) &&
        (k.minGR === undefined || (g - r) >= k.minGR)
      ) {
        raw[i] = k.sinif;
        break;
      }
    }
  }
  const stats = { blendRemoved: 0, coreRemoved: 0, unknownFilled: 0 };

  // 2) Sınır karışımı testi (Türk ve Kürt dışındaki sınıflar için)
  const ana = {};
  for (const c of classes) if (palette.siniflar[c].ana) ana[c] = palette.siniflar[c].ana;
  const tonesOf = (c) => palette.siniflar[c].tonlar;
  const R = th.karisimPencere;
  const out = raw.slice();
  const counts = new Int32Array(17);
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const i = y * w + x;
      const c = raw[i];
      if (c === 0 || c === 1 || c === 2) continue;
      counts.fill(0);
      for (let yy = Math.max(0, y - R); yy <= Math.min(h - 1, y + R); yy++) {
        for (let xx = Math.max(0, x - R); xx <= Math.min(w - 1, x + R); xx++) counts[raw[yy * w + xx]]++;
      }
      let A = 0, B = 0;
      for (let k = 1; k <= 16; k++) {
        if (k === c || counts[k] === 0) continue;
        if (A === 0 || counts[k] > counts[A]) { B = A; A = k; }
        else if (B === 0 || counts[k] > counts[B]) B = k;
      }
      if (A === 0) continue;
      const px = [data[i * 3], data[i * 3 + 1], data[i * 3 + 2]];
      const own = Math.min(...tonesOf(c).map((t) => dist(px, t)));
      // Karışım adayları: A+B, A+beyaz, (koyu karışım bilinçli olarak yok: Arnavut koyu bordosu kırmızı+koyu ile açıklanabilir)
      const partners = [B ? ana[B] : null, [245, 245, 245]].filter(Boolean);
      let mix = Infinity;
      for (const P of partners) mix = Math.min(mix, mixError(px, ana[A], P));
      if (mix < own * th.karisimOrani) {
        out[i] = 0;
        stats.blendRemoved++;
      }
    }
  }

  // 3) Çekirdek testi (Türk dışındaki tüm sınıflar)
  const { comps } = components(out, w, h, (v) => v > 1);
  for (const comp of comps) {
    let core = 0;
    for (const p of comp.pixels) {
      const x = p % w, y = (p / w) | 0;
      if (x === 0 || y === 0 || x === w - 1 || y === h - 1) continue;
      const v = out[p];
      // Artı biçimli çekirdek: 4 dik komşu aynı sınıf. 1-2 piksellik yazı ve sınır şeritleri geçemez,
      // 3-4 piksellik gerçek yerleşim noktaları geçer.
      if (out[p - 1] === v && out[p + 1] === v && out[p - w] === v && out[p + w] === v) core++;
    }
    // Ortalama kalınlık: piksel sayısı / en uzun kenar. Sınır ve yazı çizgileri ince kalır.
    const span = Math.max(comp.x1 - comp.x0 + 1, comp.y1 - comp.y0 + 1);
    const thickness = comp.n / span;
    let reject = core < th.cekirdekMinimum || comp.n < th.bilesenMinimumPiksel || thickness < th.minimumKalinlik;
    // Siyah işaret testi (yalnızca belirtilen sınıflar): şehir noktası ve siyah yazının
    // kenar pikselleri koyu bordoya benzer. Bileşenin 2 piksel çevresinde siyah varsa elenir.
    if (!reject && (th.siyahKomsuSiniflari || []).includes(comp.value)) {
      let dark = 0;
      for (const p of comp.pixels) {
        const x = p % w, y = (p / w) | 0;
        for (let dy = -2; dy <= 2; dy++) for (let dx = -2; dx <= 2; dx++) {
          const xx = x + dx, yy = y + dy;
          if (xx < 0 || yy < 0 || xx >= w || yy >= h) continue;
          const q = (yy * w + xx) * 3;
          if (data[q] + data[q + 1] + data[q + 2] < 100) dark++; // siyah (Arnavut çekirdeği ~140 olduğundan hariç)
        }
      }
      if (dark >= 3) reject = true;
    }
    const dotRule = (palette.noktaKurallari || {})[comp.value];
    if (!reject && dotRule) reject = !validDot(comp, dotRule, out, data, w, h, valid);
    if (reject) {
      for (const p of comp.pixels) out[p] = 0;
      stats.coreRemoved += comp.n;
    }
  }

  // 4) Elle doğrulanmış kararlar (data/manuel-inceleme.json)
  stats.curation = curation ? applyCuration(out, raw, w, h, valid, curation) : [];

  // 5) Veri yok piksellerini en yakın sınıflanmış komşudan doldur (çok kaynaklı BFS)
  const queue = new Int32Array(N);
  let qh = 0, qt = 0;
  for (let i = 0; i < N; i++) if (valid[i] && out[i] > 0) queue[qt++] = i;
  while (qh < qt) {
    const p = queue[qh++];
    const x = p % w;
    const nb = [x > 0 ? p - 1 : -1, x < w - 1 ? p + 1 : -1, p - w, p + w];
    for (const q of nb) {
      if (q < 0 || q >= N || !valid[q] || out[q] > 0) continue;
      out[q] = out[p];
      stats.unknownFilled++;
      queue[qt++] = q;
    }
  }
  return { classes: out, raw, stats };
}

/**
 * Noktasal sınıflar (ör. Arnavut koyu bordosu) için şekil ve bağlam doğrulaması:
 *  - piksel sayısı ve doluluk (yuvarlak/kompakt leke),
 *  - halka parlaklık farkı (leke çevresinden belirgin biçimde koyu olmalı; orman gölgesi değil),
 *  - yazı oranı (çevre halkada koyu kırmızı yazı pikselleri baskınsa bu bir harf kenarıdır).
 */
function validDot(comp, rule, cls, data, w, h, valid) {
  const bw = comp.x1 - comp.x0 + 1, bh = comp.y1 - comp.y0 + 1;
  if (comp.n > rule.maksimumPiksel) return false;
  // Kara sınırına değen lekeler (ülke sınırı çizgisi artefaktları) noktasal yerleşim sayılmaz.
  if (rule.kenaraDegmez) {
    for (const p of comp.pixels) {
      const x = p % w, y = (p / w) | 0;
      for (const q of [p - 1, p + 1, p - w, p + w, p - 2, p + 2, p - 2 * w, p + 2 * w]) {
        if (q < 0 || q >= w * h || !valid[q]) return false;
      }
      if (x < 2 || y < 2 || x > w - 3 || y > h - 3) return false;
    }
  }
  if (comp.n / (bw * bh) < rule.minimumDolgu) return false;
  const inComp = new Set(comp.pixels);
  let compR = 0;
  for (const p of comp.pixels) compR += data[p * 3];
  compR /= comp.n;
  let ringN = 0, ringR = 0, texty = 0;
  for (let y = comp.y0 - 3; y <= comp.y1 + 3; y++) {
    for (let x = comp.x0 - 3; x <= comp.x1 + 3; x++) {
      if (x < 0 || y < 0 || x >= w || y >= h) continue;
      const p = y * w + x;
      if (inComp.has(p)) continue;
      // Bileşene 2-3 piksel uzaklıktaki halka
      let near = false;
      for (let dy = -1; dy <= 1 && !near; dy++) for (let dx = -1; dx <= 1 && !near; dx++) {
        if (inComp.has((y + dy) * w + (x + dx))) near = true;
      }
      if (near) continue;
      const r = data[p * 3], g = data[p * 3 + 1], b = data[p * 3 + 2];
      ringN++;
      ringR += r;
      if (r >= 100 && r <= 175 && g < 12 && b < 10) texty++;
    }
  }
  if (!ringN) return false;
  if (ringR / ringN - compR < rule.halkaFarki) return false;
  if (texty / ringN > rule.yaziOrani) return false;
  return true;
}

function dist(a, b) {
  return Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);
}

function mixError(px, A, B) {
  // min_t || px - (t A + (1-t) B) ||, t ∈ [0, 1]
  const d = [A[0] - B[0], A[1] - B[1], A[2] - B[2]];
  const v = [px[0] - B[0], px[1] - B[1], px[2] - B[2]];
  const dd = d[0] * d[0] + d[1] * d[1] + d[2] * d[2] || 1;
  const t = Math.max(0, Math.min(1, (v[0] * d[0] + v[1] * d[1] + v[2] * d[2]) / dd));
  return Math.hypot(v[0] - t * d[0], v[1] - t * d[1], v[2] - t * d[2]);
}
