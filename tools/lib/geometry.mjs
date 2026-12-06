// Veri hattı için bağımlılıksız geometri yardımcıları.
// Tüm halkalar [[x, y], ...] biçimindedir; SVG yolları yalnızca M/L/Z komutları içerir.

/** "M1,2L3,4Z M..." yolunu halka listesine çevirir. */
export function parsePath(d) {
  const rings = [];
  for (const part of d.split(/(?=M)/)) {
    const nums = part.match(/-?\d+(?:\.\d+)?/g);
    if (!nums || nums.length < 6) continue;
    const ring = [];
    for (let i = 0; i + 1 < nums.length; i += 2) ring.push([Number(nums[i]), Number(nums[i + 1])]);
    rings.push(ring);
  }
  return rings;
}

/** Halka listesini kompakt bir SVG yoluna çevirir. */
export function ringsToPath(rings, decimals = 2) {
  const f = (v) => {
    const s = v.toFixed(decimals);
    return s.includes('.') ? s.replace(/0+$/, '').replace(/\.$/, '') : s;
  };
  return rings
    .filter((r) => r.length >= 3)
    .map((r) => 'M' + r.map((p) => `${f(p[0])},${f(p[1])}`).join('L') + 'Z')
    .join('');
}

export function signedArea(ring) {
  let a = 0;
  for (let i = 0, n = ring.length; i < n; i++) {
    const p = ring[i];
    const q = ring[(i + 1) % n];
    a += p[0] * q[1] - q[0] * p[1];
  }
  return a / 2;
}

export function bbox(rings) {
  let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
  for (const r of rings) for (const [x, y] of r) {
    if (x < x0) x0 = x;
    if (y < y0) y0 = y;
    if (x > x1) x1 = x;
    if (y > y1) y1 = y;
  }
  return { x0, y0, x1, y1 };
}

/** Çift-tek kuralıyla nokta-poligon testi (halka kümesi). */
export function pointInRings(x, y, rings) {
  let inside = false;
  for (const ring of rings) {
    for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
      const [xi, yi] = ring[i];
      const [xj, yj] = ring[j];
      if (yi > y !== yj > y && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) inside = !inside;
    }
  }
  return inside;
}

/**
 * Halka kümesini (çift-tek kuralı) bir rastere boyar. Piksel merkezi örneklenir.
 * @param {Uint8Array|Uint16Array|Int32Array} raster
 * @param {number} scale harita biriminden raster pikseline çarpan
 */
export function fillRings(raster, w, h, rings, value, scale = 1) {
  const edges = [];
  for (const ring of rings) {
    for (let i = 0, n = ring.length; i < n; i++) {
      const a = ring[i];
      const b = ring[(i + 1) % n];
      const ay = a[1] * scale, by = b[1] * scale;
      if (ay === by) continue;
      const ax = a[0] * scale, bx = b[0] * scale;
      edges.push(ay < by ? [ay, by, ax, (bx - ax) / (by - ay)] : [by, ay, bx, (ax - bx) / (ay - by)]);
    }
  }
  if (!edges.length) return;
  let yMin = Infinity, yMax = -Infinity;
  for (const e of edges) {
    if (e[0] < yMin) yMin = e[0];
    if (e[1] > yMax) yMax = e[1];
  }
  const rowStart = Math.max(0, Math.floor(yMin - 0.5));
  const rowEnd = Math.min(h - 1, Math.ceil(yMax));
  edges.sort((p, q) => p[0] - q[0]);
  let active = [];
  let k = 0;
  const xs = [];
  for (let row = rowStart; row <= rowEnd; row++) {
    const yc = row + 0.5;
    while (k < edges.length && edges[k][0] <= yc) active.push(edges[k++]);
    active = active.filter((e) => e[1] > yc);
    xs.length = 0;
    for (const e of active) if (e[0] <= yc) xs.push(e[2] + (yc - e[0]) * e[3]);
    xs.sort((p, q) => p - q);
    const off = row * w;
    for (let i = 0; i + 1 < xs.length; i += 2) {
      const xa = Math.max(0, Math.ceil(xs[i] - 0.5));
      const xb = Math.min(w - 1, Math.floor(xs[i + 1] - 0.5));
      for (let x = xa; x <= xb; x++) raster[off + x] = value;
    }
  }
}

/** Douglas–Peucker çizgi sadeleştirme (kapalı halka için). */
export function simplifyRing(ring, tol) {
  if (ring.length <= 4) return ring;
  // Kapalı halkayı en uzak iki noktadan böl.
  let far = 0, best = -1;
  for (let i = 1; i < ring.length; i++) {
    const d = (ring[i][0] - ring[0][0]) ** 2 + (ring[i][1] - ring[0][1]) ** 2;
    if (d > best) { best = d; far = i; }
  }
  const a = dp(ring.slice(0, far + 1), tol);
  const b = dp(ring.slice(far).concat([ring[0]]), tol);
  return a.slice(0, -1).concat(b.slice(0, -1));
}

function dp(pts, tol) {
  if (pts.length <= 2) return pts;
  const keep = new Uint8Array(pts.length);
  keep[0] = keep[pts.length - 1] = 1;
  const stack = [[0, pts.length - 1]];
  const t2 = tol * tol;
  while (stack.length) {
    const [s, e] = stack.pop();
    const [x1, y1] = pts[s];
    const [x2, y2] = pts[e];
    const dx = x2 - x1, dy = y2 - y1;
    const len2 = dx * dx + dy * dy || 1e-12;
    let maxD = -1, idx = -1;
    for (let i = s + 1; i < e; i++) {
      const t = Math.max(0, Math.min(1, ((pts[i][0] - x1) * dx + (pts[i][1] - y1) * dy) / len2));
      const px = x1 + t * dx - pts[i][0];
      const py = y1 + t * dy - pts[i][1];
      const d = px * px + py * py;
      if (d > maxD) { maxD = d; idx = i; }
    }
    if (maxD > t2) {
      keep[idx] = 1;
      stack.push([s, idx], [idx, e]);
    }
  }
  return pts.filter((_, i) => keep[i]);
}

/** Chaikin köşe yumuşatma (kapalı halka). Merdiven görünümünü azaltır. */
export function chaikin(ring, iterations = 1) {
  let r = ring;
  for (let it = 0; it < iterations; it++) {
    const out = [];
    for (let i = 0, n = r.length; i < n; i++) {
      const p = r[i];
      const q = r[(i + 1) % n];
      out.push([0.75 * p[0] + 0.25 * q[0], 0.75 * p[1] + 0.25 * q[1]]);
      out.push([0.25 * p[0] + 0.75 * q[0], 0.25 * p[1] + 0.75 * q[1]]);
    }
    r = out;
  }
  return r;
}

/**
 * Etiket rasterinde (mask[i] === 1 olan pikseller) bölge sınırlarını piksel kenarları
 * boyunca izler ve kapalı halkalar döndürür. Delikler de ayrı halka olarak çıkar;
 * çift-tek dolgu kuralıyla doğru çizilir.
 */
export function traceMask(mask, w, h) {
  // Yönlü kenarlar: bölge her zaman kenarın solunda kalır.
  const W1 = w + 1;
  const next = new Map(); // başlangıç köşesi -> [bitiş köşeleri]
  const add = (a, b) => {
    const list = next.get(a);
    if (list) list.push(b);
    else next.set(a, [b]);
  };
  const inside = (x, y) => x >= 0 && y >= 0 && x < w && y < h && mask[y * w + x] === 1;
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      if (mask[y * w + x] !== 1) continue;
      const tl = y * W1 + x, tr = tl + 1, bl = tl + W1, br = bl + 1;
      if (!inside(x, y - 1)) add(tr, tl); // üst kenar, sağdan sola
      if (!inside(x - 1, y)) add(tl, bl); // sol kenar, yukarıdan aşağı
      if (!inside(x, y + 1)) add(bl, br); // alt kenar
      if (!inside(x + 1, y)) add(br, tr); // sağ kenar
    }
  }
  const rings = [];
  const xy = (v) => [v % W1, Math.floor(v / W1)];
  for (const [start] of next) {
    let list = next.get(start);
    while (list && list.length) {
      const ring = [];
      let prev = start;
      let cur = list.pop();
      if (!list.length) next.delete(start);
      ring.push(xy(prev));
      let guard = 0;
      while (cur !== start && guard++ < 1e7) {
        ring.push(xy(cur));
        const outs = next.get(cur);
        if (!outs) break;
        let pick = 0;
        if (outs.length > 1) {
          // Köşegen temasında sola dönüşü seç (bölgeleri birleştirmeden ayırır).
          const [px, py] = xy(prev);
          const [cx, cy] = xy(cur);
          const dx = cx - px, dy = cy - py;
          let bestScore = -Infinity;
          outs.forEach((o, idx) => {
            const [ox, oy] = xy(o);
            const ex = ox - cx, ey = oy - cy;
            const cross = dx * ey - dy * ex;
            const score = cross < 0 ? 2 : cross === 0 ? 1 : 0; // ekran koordinatında sol = negatif çapraz çarpım
            if (score > bestScore) { bestScore = score; pick = idx; }
          });
        }
        const nxt = outs.splice(pick, 1)[0];
        if (!outs.length) next.delete(cur);
        prev = cur;
        cur = nxt;
      }
      // Doğrusal ara noktaları at.
      const clean = [];
      for (let i = 0; i < ring.length; i++) {
        const a = ring[(i - 1 + ring.length) % ring.length];
        const b = ring[i];
        const c = ring[(i + 1) % ring.length];
        if ((b[0] - a[0]) * (c[1] - b[1]) - (b[1] - a[1]) * (c[0] - b[0]) !== 0) clean.push(b);
      }
      if (clean.length >= 3) rings.push(clean);
      list = next.get(start);
    }
  }
  return rings;
}

/** Uçları sabit açık çizgi için Chaikin yumuşatma. */
function chaikinOpen(pts) {
  if (pts.length < 3) return pts;
  const out = [pts[0]];
  for (let i = 0; i + 1 < pts.length; i++) {
    const p = pts[i];
    const q = pts[i + 1];
    if (i > 0) out.push([0.75 * p[0] + 0.25 * q[0], 0.75 * p[1] + 0.25 * q[1]]);
    if (i + 2 < pts.length) out.push([0.25 * p[0] + 0.75 * q[0], 0.25 * p[1] + 0.75 * q[1]]);
  }
  out.push(pts[pts.length - 1]);
  return out;
}

/**
 * Etiket rasterindeki tüm bölgelerin sınırlarını ortak yaylar (arc) olarak izler.
 * İki etiketi ayıran her sınır bir kez sadeleştirilip yumuşatılır ve iki taraf da
 * aynı çizgiyi kullanır; komşu bölgeler arasında boşluk ya da bindirme oluşmaz.
 * Raster dışı 0 etiketi sayılır.
 * @param {(pts: number[][], closed: boolean) => number[][]} smooth yay yumuşatıcı
 *   (açık yaylarda uç noktalar korunmalıdır)
 * @param {Iterable<number>} wanted halkaları istenen etiketler
 * @returns {Map<number, number[][][]>} etiket -> halkalar (çift-tek kuralı)
 */
export function traceLabelBoundaries(labels, w, h, wanted, smooth) {
  const W1 = w + 1;
  const lab = (x, y) => (x < 0 || y < 0 || x >= w || y >= h ? 0 : labels[y * w + x]);
  // Kenar yönü sabittir; A etiketi yönün bir yanında, B öbür yanında kalır.
  // Böylece bir etiket tüm yaylarında aynı yanda olur ve halkalar uç uca eklenebilir.
  const ea = [], eb = [], la = [], lb = [];
  const inc = new Map();
  const addEdge = (c0, c1, A, B) => {
    const id = ea.length;
    ea.push(c0); eb.push(c1); la.push(A); lb.push(B);
    for (const c of [c0, c1]) {
      const list = inc.get(c);
      if (list) list.push(id);
      else inc.set(c, [id]);
    }
  };
  for (let y = 0; y <= h; y++) {
    for (let x = 0; x < w; x++) {
      const A = lab(x, y), B = lab(x, y - 1);
      if (A !== B) addEdge(y * W1 + x, y * W1 + x + 1, A, B);
    }
  }
  for (let y = 0; y < h; y++) {
    for (let x = 0; x <= w; x++) {
      const A = lab(x - 1, y), B = lab(x, y);
      if (A !== B) addEdge(y * W1 + x, (y + 1) * W1 + x, A, B);
    }
  }

  const used = new Uint8Array(ea.length);
  const isNode = (c) => inc.get(c).length !== 2;
  const xy = (v) => [v % W1, Math.floor(v / W1)];
  const arcs = [];
  const walk = (start, e) => {
    const fwd0 = ea[e] === start;
    const left = fwd0 ? la[e] : lb[e];
    const right = fwd0 ? lb[e] : la[e];
    const corners = [start];
    let c = start;
    for (;;) {
      used[e] = 1;
      c = ea[e] === c ? eb[e] : ea[e];
      corners.push(c);
      if (c === start || isNode(c)) break;
      const list = inc.get(c);
      e = list[0] === e ? list[1] : list[0];
      if (used[e]) break;
    }
    const closed = c === start && !isNode(start);
    let pts = corners.map(xy);
    if (closed) pts.pop();
    arcs.push({ s: start, e: c, closed, left, right, pts: smooth(pts, closed) });
  };
  for (const [c, list] of inc) {
    if (list.length === 2) continue;
    for (const e of list) if (!used[e]) walk(c, e);
  }
  for (let e = 0; e < ea.length; e++) if (!used[e]) walk(ea[e], e);

  const out = new Map();
  for (const id of wanted) {
    const rings = [];
    const byStart = new Map();
    for (const a of arcs) {
      if (a.left !== id && a.right !== id) continue;
      const fwd = a.left === id;
      const pts = fwd ? a.pts : a.pts.slice().reverse();
      if (a.closed) {
        if (pts.length >= 3) rings.push(pts);
        continue;
      }
      const s = fwd ? a.s : a.e;
      const list = byStart.get(s);
      const item = { pts, end: fwd ? a.e : a.s };
      if (list) list.push(item);
      else byStart.set(s, [item]);
    }
    for (const [s, list] of byStart) {
      while (list.length) {
        let item = list.pop();
        const ring = item.pts.slice(0, -1);
        let guard = 0;
        while (item.end !== s && guard++ < 1e6) {
          const nextList = byStart.get(item.end);
          if (!nextList || !nextList.length) break;
          item = nextList.pop();
          ring.push(...item.pts.slice(0, -1));
        }
        if (ring.length >= 3) rings.push(ring);
      }
    }
    out.set(id, rings);
  }
  return out;
}

/** Ortak yay yumuşatıcı: sadeleştir, Chaikin ile yumuşat, yeniden sadeleştir. */
export function smoothArc(pts, closed, tolA, tolB) {
  if (closed) return simplifyRing(chaikin(simplifyRing(pts, tolA), 1), tolB);
  return dp(chaikinOpen(dp(pts, tolA)), tolB);
}

/** 4-komşuluk bağlantılı bileşen etiketleme. Dönen dizi: etiketler + bileşen listesi. */
export function components(mask, w, h, predicate) {
  const labels = new Int32Array(w * h).fill(-1);
  const comps = [];
  const stack = new Int32Array(w * h);
  for (let i = 0; i < w * h; i++) {
    if (labels[i] !== -1 || !predicate(mask[i], i)) continue;
    const id = comps.length;
    const val = mask[i];
    let sp = 0;
    stack[sp++] = i;
    labels[i] = id;
    let n = 0, sx = 0, sy = 0, x0 = w, y0 = h, x1 = 0, y1 = 0;
    const pixels = [];
    while (sp) {
      const p = stack[--sp];
      const x = p % w, y = (p / w) | 0;
      n++; sx += x; sy += y;
      if (x < x0) x0 = x;
      if (y < y0) y0 = y;
      if (x > x1) x1 = x;
      if (y > y1) y1 = y;
      pixels.push(p);
      const nb = [x > 0 ? p - 1 : -1, x < w - 1 ? p + 1 : -1, y > 0 ? p - w : -1, y < h - 1 ? p + w : -1];
      for (const q of nb) {
        if (q >= 0 && labels[q] === -1 && mask[q] === val && predicate(mask[q], q)) {
          labels[q] = id;
          stack[sp++] = q;
        }
      }
    }
    comps.push({ id, value: val, n, cx: sx / n + 0.5, cy: sy / n + 0.5, x0, y0, x1, y1, pixels });
  }
  return { labels, comps };
}

/** Dizi değerlerini harf+base36 uzunluk biçiminde RLE ile kodlar (0..25 değer). */
export function encodeRle(arr) {
  let out = '';
  let i = 0;
  while (i < arr.length) {
    const v = arr[i];
    let j = i + 1;
    while (j < arr.length && arr[j] === v) j++;
    const n = j - i;
    // Değer büyük harf (A=0 … Q=16), uzunluk küçük harfli 36 tabanı: ikisi hiç karışmaz.
    out += String.fromCharCode(65 + v) + (n > 1 ? n.toString(36) : '');
    i = j;
  }
  return out;
}

/**
 * Büyük değerli (ör. ilçe kimliği) raster için RLE: "değer36:uzunluk36;" çiftleri.
 */
export function encodeRleWide(arr) {
  const parts = [];
  let i = 0;
  while (i < arr.length) {
    const v = arr[i];
    let j = i + 1;
    while (j < arr.length && arr[j] === v) j++;
    parts.push(v.toString(36) + (j - i > 1 ? ':' + (j - i).toString(36) : ''));
    i = j;
  }
  return parts.join(';');
}

/**
 * Topolojik olarak tutarlı halkaların (ör. ilçe poligonları) birleşiminin dış sınırını
 * çıkarır: iki halkanın ortak kenarları ters yönde iki kez görünür ve birbirini götürür;
 * kalan kenarlar zincirlenerek kapalı halkalar oluşturulur.
 */
export function unionOutline(rings, decimals = 2) {
  const key = (p) => p[0].toFixed(decimals) + ',' + p[1].toFixed(decimals);
  const segs = new Map();
  const pts = new Map();
  for (const r of rings) {
    const ccw = signedArea(r) > 0;
    for (let i = 0; i < r.length; i++) {
      let a = r[i], b = r[(i + 1) % r.length];
      if (!ccw) [a, b] = [b, a];
      const ka = key(a), kb = key(b);
      if (ka === kb) continue;
      pts.set(ka, a); pts.set(kb, b);
      const k = ka + '>' + kb;
      segs.set(k, (segs.get(k) || 0) + 1);
    }
  }
  const next = new Map();
  for (const [k, n] of segs) {
    const [ka, kb] = k.split('>');
    if (segs.has(kb + '>' + ka)) continue;
    for (let i = 0; i < n; i++) {
      if (!next.has(ka)) next.set(ka, []);
      next.get(ka).push(kb);
    }
  }
  const out = [];
  for (const start of [...next.keys()]) {
    while (next.get(start)?.length) {
      const ring = [];
      let cur = start;
      for (let guard = 0; guard < 1e6; guard++) {
        const list = next.get(cur);
        if (!list || !list.length) break;
        const nx = list.pop();
        ring.push(pts.get(cur));
        cur = nx;
        if (cur === start) break;
      }
      if (ring.length >= 3) out.push(ring);
    }
  }
  return out;
}
