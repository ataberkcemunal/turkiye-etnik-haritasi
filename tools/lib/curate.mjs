// Elle (8x büyütmede) doğrulanmış kararları sınıf rasterine uygular.
// Bkz. data/manuel-inceleme.json.
import { components } from './geometry.mjs';

const SEARCH_RADIUS = 12;

function nearestComp(labels, comps, w, h, x, y, accept) {
  let best = null, bd = Infinity;
  for (let dy = -SEARCH_RADIUS; dy <= SEARCH_RADIUS; dy++) {
    for (let dx = -SEARCH_RADIUS; dx <= SEARCH_RADIUS; dx++) {
      const xx = x + dx, yy = y + dy;
      if (xx < 0 || yy < 0 || xx >= w || yy >= h) continue;
      const l = labels[yy * w + xx];
      if (l < 0 || !accept(comps[l])) continue;
      const d = dx * dx + dy * dy;
      if (d < bd) { bd = d; best = comps[l]; }
    }
  }
  return best;
}

function plusCore(comp, arr, w) {
  let n = 0;
  for (const p of comp.pixels) {
    const v = arr[p];
    if (arr[p - 1] === v && arr[p + 1] === v && arr[p - w] === v && arr[p + w] === v) n++;
  }
  return n;
}

/** Bileşenin 1-3 piksel çevresindeki baskın sınıf. */
function surroundingClass(comp, arr, w, h) {
  const inComp = new Set(comp.pixels);
  const counts = new Map();
  for (let y = comp.y0 - 3; y <= comp.y1 + 3; y++) {
    for (let x = comp.x0 - 3; x <= comp.x1 + 3; x++) {
      if (x < 0 || y < 0 || x >= w || y >= h) continue;
      const p = y * w + x;
      if (inComp.has(p)) continue;
      const v = arr[p];
      if (v === 0 || v === comp.value) continue;
      counts.set(v, (counts.get(v) || 0) + 1);
    }
  }
  let best = 0, bn = 0;
  for (const [v, n] of counts) if (n > bn) { bn = n; best = v; }
  return best;
}

export function applyCuration(out, raw, w, h, valid, curation) {
  const log = [];
  for (const [clsStr, rule] of Object.entries(curation.siniflar)) {
    const c = Number(clsStr);
    if (rule.mod === 'yalnizKabul') {
      // 1) Bu sınıfın otomatik bulunan tüm bileşenlerini kaldır
      for (let i = 0; i < out.length; i++) if (out[i] === c) out[i] = 0;
      // 2) Ham rasterde bu sınıfa ait elenen küçük noktaları çevreye göre yeniden sınıfla
      const rawAll = components(raw, w, h, (v) => v === c);
      const accepted = new Set();
      const kaynak = (e) => new Set([e.sinif || c, ...(e.kaynakSiniflar || [])]);
      for (const e of rule.kabul || []) {
        const allowed = kaynak(e);
        const all = components(raw, w, h, (v) => allowed.has(v));
        const comp = nearestComp(all.labels, all.comps, w, h, e.x, e.y, () => true);
        if (!comp) { log.push(`UYARI: ${rule.ad} kabul noktası bulunamadı (${e.x},${e.y} ${e.yer})`); continue; }
        for (const p of comp.pixels) if (valid[p]) out[p] = e.sinif || c;
        if (comp.value === c) accepted.add(comp.pixels[0]);
      }
      if (rule.redYerine) {
        let moved = 0;
        for (const comp of rawAll.comps) {
          if (accepted.has(comp.pixels[0]) || comp.n < 4 || comp.n > 90) continue;
          const bw = comp.x1 - comp.x0 + 1, bh = comp.y1 - comp.y0 + 1;
          if (comp.n / (bw * bh) < 0.4 || plusCore(comp, raw, w) < 1) continue;
          const around = surroundingClass(comp, raw, w, h);
          const target = rule.redYerine[around];
          if (!target) continue;
          for (const p of comp.pixels) if (valid[p] && out[p] === 0) out[p] = target;
          moved++;
        }
        log.push(`${rule.ad}: ${moved} küçük nokta çevresine göre yeniden sınıflandı`);
      }
      log.push(`${rule.ad}: ${(rule.kabul || []).length} doğrulanmış nokta`);
    } else if (rule.mod === 'duzelt') {
      for (const e of rule.red || []) {
        const all = components(out, w, h, (v) => v === c);
        const comp = nearestComp(all.labels, all.comps, w, h, e.x, e.y, () => true);
        if (comp) for (const p of comp.pixels) out[p] = 0;
        else log.push(`UYARI: ${rule.ad} red noktası bulunamadı (${e.x},${e.y})`);
      }
      for (const e of rule.sinifDegistir || []) {
        const all = components(raw, w, h, (v) => v === c);
        const comp = nearestComp(all.labels, all.comps, w, h, e.x, e.y, () => true);
        if (comp) for (const p of comp.pixels) if (valid[p]) out[p] = e.sinif;
        else log.push(`UYARI: ${rule.ad} sınıf değişikliği noktası bulunamadı (${e.x},${e.y})`);
      }
      log.push(`${rule.ad}: ${(rule.red || []).length} red, ${(rule.sinifDegistir || []).length} sınıf değişikliği`);
    }
  }
  return log;
}
