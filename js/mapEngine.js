// Türkiye Etnik Haritası — Canvas vektör harita motoru.
//
// Veri: js/generated/harita.js (geometri), js/generated/raster.js (sınıf + ilçe rasterleri).
// Çizim yalnızca görünüm ya da durum değiştiğinde yapılır (invalidate → requestAnimationFrame).

(function () {
  'use strict';

  const FONT_SANS = 'system-ui, -apple-system, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif';
  const FONT_SERIF = 'Georgia, "Times New Roman", serif';
  const FONT_MONO = 'ui-monospace, "SFMono-Regular", Consolas, "Liberation Mono", monospace';
  const KM_PER_DEG = (Math.PI / 180) * 6371.0088;
  const BASEMAP_EDGE_INSET = 8;
  const districtMapLabel = (district) => district.m ? `${district.n} Merkez` : district.n;

  // Üretilen poligon yolları yalnızca mutlak M/L koordinat çiftlerinden oluşur.
  /**
   * Komşu şekillerin ortak kenarını bir kez içeren sınır yollarını ızgara parçaları hâlinde üretir.
   * Şekiller tek tek birleştirilince her iç sınır iki kez çiziliyordu; tek parça yol da yakınlaşınca
   * ekran dışındaki sınırları boşuna çizdiriyordu. Büyük ekranda tam yeniden çizimi bu ikisi uzatıyordu.
   * Yalnızca M/L/Z komutlu yollar içindir (üretilen il/ilçe şekilleri böyledir).
   */
  function sharedEdgeTiles(list, w, h, nx = 8, ny = 4) {
    const seen = new Set();
    const tiles = new Map();
    const tileOf = (x, y) => Math.min(nx - 1, Math.max(0, Math.floor((x / w) * nx)))
      + nx * Math.min(ny - 1, Math.max(0, Math.floor((y / h) * ny)));
    const grow = (r, x, y) => {
      if (x < r.x0) r.x0 = x; if (x > r.x1) r.x1 = x;
      if (y < r.y0) r.y0 = y; if (y > r.y1) r.y1 = y;
    };
    for (const d of list) {
      if (!d) continue;
      for (const ring of d.split(/(?=M)/)) {
        const pts = ring.replace(/[MZ]/g, '').split('L').map((s) => s.trim()).filter(Boolean);
        if (/Z\s*$/.test(ring) && pts.length > 1 && pts[0] !== pts[pts.length - 1]) pts.push(pts[0]);
        let cur = null;
        let lastEnd = null;
        for (let i = 1; i < pts.length; i++) {
          const a = pts[i - 1], b = pts[i];
          if (a === b) continue;
          const key = a < b ? `${a}|${b}` : `${b}|${a}`;
          if (seen.has(key)) { cur = null; continue; }
          seen.add(key);
          const [ax, ay] = a.split(',').map(Number);
          const [bx, by] = b.split(',').map(Number);
          const t = tileOf(ax, ay);
          let rec = tiles.get(t);
          if (!rec) tiles.set(t, rec = { parts: [], x0: Infinity, y0: Infinity, x1: -Infinity, y1: -Infinity });
          if (cur !== rec || lastEnd !== a) { rec.parts.push(`M${a}`); grow(rec, ax, ay); }
          rec.parts.push(`L${b}`);
          grow(rec, bx, by);
          cur = rec;
          lastEnd = b;
        }
      }
    }
    return [...tiles.values()].map((r) => ({ d: r.parts.join(''), x0: r.x0, y0: r.y0, x1: r.x1, y1: r.y1 }));
  }

  function polygonBounds(paths) {
    let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
    for (const path of paths) {
      const nums = path.match(/-?\d+(?:\.\d+)?/g);
      for (let i = 0; i + 1 < nums.length; i += 2) {
        const x = +nums[i], y = +nums[i + 1];
        x0 = Math.min(x0, x); y0 = Math.min(y0, y);
        x1 = Math.max(x1, x); y1 = Math.max(y1, y);
      }
    }
    return { x0, y0, x1, y1 };
  }

  function wrapCanvasText(ctx, text, width) {
    const lines = [];
    let line = '';
    for (const word of text.split(/\s+/)) {
      const combined = line ? `${line} ${word}` : word;
      if (ctx.measureText(combined).width <= width) {
        line = combined;
        continue;
      }
      if (line) lines.push(line);
      if (ctx.measureText(word).width <= width) {
        line = word;
        continue;
      }
      line = '';
      // Uzun kaynak bağlantılarını gerekirse sözcük içinde de böl.
      for (const char of word) {
        if (ctx.measureText(line + char).width > width) {
          lines.push(line);
          line = '';
        }
        line += char;
      }
    }
    if (line) lines.push(line);
    return lines;
  }

  function decodeRle(rle, len) {
    const out = new Uint8Array(len);
    let pos = 0;
    let i = 0;
    const n = rle.length;
    while (i < n) {
      const code = rle.charCodeAt(i) - 65; // A=0 … Q=16
      i++;
      const start = i;
      while (i < n) {
        const ch = rle.charCodeAt(i);
        if (ch >= 65 && ch <= 90) break;
        i++;
      }
      const count = i === start ? 1 : parseInt(rle.slice(start, i), 36);
      out.fill(code, pos, pos + count);
      pos += count;
    }
    return out;
  }

  function decodeRleWide(rle, len) {
    const out = new Uint16Array(len);
    let pos = 0;
    for (const part of rle.split(';')) {
      const c = part.indexOf(':');
      const v = parseInt(c < 0 ? part : part.slice(0, c), 36);
      const count = c < 0 ? 1 : parseInt(part.slice(c + 1), 36);
      if (v) out.fill(v, pos, pos + count);
      pos += count;
    }
    return out;
  }

  const mercY = (lat) => (Math.log(Math.tan(Math.PI / 4 + (lat * Math.PI) / 360)) * 180) / Math.PI;
  const invMercY = (my) => ((2 * Math.atan(Math.exp((my * Math.PI) / 180)) - Math.PI / 2) * 180) / Math.PI;

  const MAP_THEMES = {
    light: {
      seaTop: '#C4DAE1', seaBottom: '#A6C4CF', outside: '#E3DED3', coastHalo: 'rgba(235, 245, 248, 0.52)',
      graticule: 'rgba(28, 52, 66, 0.11)', graticuleText: 'rgba(34, 58, 72, 0.7)',
      neighborFill: '#EAE4D7', neighborStroke: 'rgba(92, 84, 72, 0.42)', neighborBorder: 'rgba(110, 98, 82, 0.52)',
      turkeyDimFill: '#D6CFC1', turkeyBorder: 'rgba(30, 25, 21, 0.78)',
      lakeFill: '#B3CFD8', lakeStroke: 'rgba(34, 59, 70, 0.86)', riverStroke: 'rgba(58, 114, 146, 0.48)',
      foreignLakeFill: '#D1DCDC', foreignLakeStroke: 'rgba(76, 103, 112, 0.38)',
      provinceCasing: 'rgba(255, 252, 244, 0.42)', provinceBorder: 'rgba(24, 18, 15, 0.68)',
      districtBorderLow: 'rgba(26, 20, 16, 0.25)', districtBorderHigh: 'rgba(24, 18, 15, 0.44)',
      countryLabel: 'rgba(84, 76, 65, 0.72)', neighborCity: 'rgba(72, 66, 58, 0.8)',
      cityText: '#1A1613', cityHalo: 'rgba(252, 249, 242, 0.88)', townText: '#231E1A', townHalo: 'rgba(252, 249, 242, 0.84)',
      scaleBg: 'rgba(251, 248, 242, 0.88)', scaleInk: '#1B1815',
      hover: 'rgba(17,17,17,0.55)'
    },
    dark: {
      seaTop: '#132433', seaBottom: '#0C1824', outside: '#0E141B', coastHalo: 'rgba(84, 152, 184, 0.16)',
      graticule: 'rgba(180, 212, 232, 0.08)', graticuleText: 'rgba(176, 200, 218, 0.62)',
      neighborFill: '#1B222C', neighborStroke: 'rgba(145, 160, 178, 0.24)', neighborBorder: 'rgba(155, 170, 188, 0.34)',
      turkeyDimFill: '#252E3A', turkeyBorder: 'rgba(242, 236, 224, 0.64)',
      lakeFill: '#112230', lakeStroke: 'rgba(127, 174, 193, 0.68)', riverStroke: 'rgba(122, 184, 218, 0.38)',
      foreignLakeFill: '#222D35', foreignLakeStroke: 'rgba(153, 178, 190, 0.32)',
      provinceCasing: 'rgba(10, 14, 20, 0.55)', provinceBorder: 'rgba(248, 242, 232, 0.62)',
      districtBorderLow: 'rgba(248, 242, 232, 0.22)', districtBorderHigh: 'rgba(248, 242, 232, 0.38)',
      countryLabel: 'rgba(186, 196, 210, 0.55)', neighborCity: 'rgba(180, 190, 204, 0.7)',
      cityText: '#F6F2EA', cityHalo: 'rgba(12, 16, 22, 0.86)', townText: '#EAE3D6', townHalo: 'rgba(12, 16, 22, 0.82)',
      scaleBg: 'rgba(18, 24, 32, 0.86)', scaleInk: '#F2EDE4',
      hover: 'rgba(255,255,255,0.6)'
    }
  };

  const MAJOR = new Set([
    'Ankara', 'İstanbul', 'İzmir', 'Bursa', 'Antalya', 'Adana', 'Konya', 'Gaziantep', 'Şanlıurfa', 'Diyarbakır',
    'Van', 'Erzurum', 'Trabzon', 'Samsun', 'Kayseri', 'Sivas', 'Edirne', 'Mardin', 'Tunceli', 'Artvin', 'Hatay',
    'Hakkâri', 'Muğla', 'Rize', 'Malatya', 'Kars', 'Eskişehir', 'Mersin', 'Zonguldak', 'Çanakkale'
  ]);

  class AtlasMapEngine {
    constructor(options) {
      this.canvas = options.canvas;
      this.ctx = this.canvas.getContext('2d');
      this.stage = options.stage;

      this.meta = window.MAP_META;
      this.vdata = window.VECTOR_MAP_DATA;
      this.mapW = this.meta.width;
      this.mapH = this.meta.height;
      this.maskW = this.meta.maskW;
      this.maskH = this.meta.maskH;
      this.maskPerMap = 1 / this.meta.maskScale;
      this.groups = window.ETHNIC_GROUPS;
      this.groupById = new Map(this.groups.map((g) => [g.id, g]));

      this.mask = decodeRle(window.MAP_MASK_RLE, this.maskW * this.maskH);
      this.distRaster = decodeRleWide(window.MAP_DISTRICT_RLE, this.maskW * this.maskH);
      this.districts = this.vdata.districts;
      this.provinces = window.TURKEY_PROVINCES.map((p, i) => {
        const pt = this.latLonToMap(p.lat, p.lon);
        return { ...p, index: i, x: pt.x, y: pt.y };
      });
      this.provinceByName = new Map(this.provinces.map((p) => [p.name, p]));

      this._buildVectorPaths();

      this.scale = 1;
      this.manualZoom = false;
      this.fitScale = 1;
      this.minScale = 0.5;
      this.maxScale = 12;
      this.offsetX = 0;
      this.offsetY = 0;
      /** İlk sığdırmada haritanın yukarı kaydırılacağı piksel (alttaki katmanlar haritayı örtmesin). */
      this.fitLift = 0;
      this.scaleRaise = false;
      this.scaleHidden = false;
      this.scaleRight = 220; // son çizilen ölçek kutusunun sağ kenarı (css px)

      this.theme = document.documentElement.getAttribute('data-theme') === 'dark' ? 'dark' : 'light';
      this.reducedMotion = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
      this.selectedGroups = new Set();
      this.hoverGroupId = null;
      this.mode = 'highlight'; // 'highlight' | 'beacon' (küme halkaları açık)
      this.showPins = false;
      // districts: true → bütün ilçe sınırları her zaman; false → yalnızca seçili ilde.
      this.layers = { provinces: true, districts: false, graticule: true, labels: true };
      this.activeProvince = null;
      this.activeDistrict = null;
      this.hoverDistrictIdx = -1;
      this.hoverProvince = null;

      this.pointers = new Map();
      this.drag = null;
      this.pinch = null;
      this.lastMouse = null;
      this.flight = null;
      this._clickTimer = null;
      this._raf = 0;

      this.onTelemetry = options.onTelemetry || (() => {});
      this.onMapClick = options.onMapClick || (() => {});
      this.onProvinceClick = options.onProvinceClick || (() => {});

      this._bindEvents();
      this.resize(true);
    }

    _buildVectorPaths() {
      const vd = this.vdata;
      this.paths = {
        turkeyLand: new Path2D(vd.turkeyLand),
        provinceShapes: vd.provinceShapes.map((d) => new Path2D(d)),
        districtShapes: vd.districtShapes.map((d) => new Path2D(d)),
        provinceBorders: sharedEdgeTiles(vd.provinceShapes, this.mapW, this.mapH).map((t) => ({ ...t, path: new Path2D(t.d) })),
        districtBorders: sharedEdgeTiles(vd.districtShapes, this.mapW, this.mapH).map((t) => ({ ...t, path: new Path2D(t.d) })),
        inlandLakes: new Path2D(vd.inlandLakes),
        extraLakes: vd.extraLakes.map((d) => new Path2D(d)),
        foreignLakes: vd.foreignLakes.map((d) => new Path2D(d)),
        neighbors: vd.neighbors.map((n) => new Path2D(n.d)),
        neighborBorders: vd.neighborBorders.map((d) => new Path2D(d)),
        groups: new Map()
      };
      for (const g of this.groups) {
        const d = vd.groups[String(g.id)];
        if (d) this.paths.groups.set(g.id, new Path2D(d));
      }
      // Altlığın kapsadığı kutu: görünüm bunun dışına kaydırılmaz (dışarısı veri yok, deniz değil)
      this.extent = polygonBounds(vd.neighbors.map((n) => n.d));
      const { x0, y0, x1, y1 } = this.extent;
      // Eski altlıkta veri kutusunun kenarı bir kıyı gibi çizilmesin.
      const inset = BASEMAP_EDGE_INSET;
      this.paths.detailedBasemap = new Path2D();
      this.paths.detailedBasemap.rect(x0 + inset, y0 + inset, x1 - x0 - inset * 2, y1 - y0 - inset * 2);
      const [west, north, east, south] = vd.surroundingBounds;
      // Birkaç harita birimi bindirme, iki kırpma kenarı arasında ince bir çizgi kalmasını önler.
      this.paths.surroundingArea = new Path2D();
      this.paths.surroundingArea.rect(x0 + inset * 2, y0 + inset * 2, x1 - x0 - inset * 4, y1 - y0 - inset * 4);
      this.paths.surroundingArea.rect(west, north, east - west, south - north);
      this.paths.outsideLakes = new Path2D();
      this.paths.outsideLakes.rect(x0 - 2, y0 - 2, x1 - x0 + 4, y1 - y0 + 4);
      this.paths.outsideLakes.addPath(this.paths.inlandLakes);
      for (const lake of this.paths.extraLakes) this.paths.outsideLakes.addPath(lake);
    }

    // ---------------------------------------------------------------- dönüşümler
    latLonToMap(lat, lon) {
      const { ax, bx, cy, dy } = this.meta.proj;
      return { x: ax * lon + bx, y: cy * mercY(lat) + dy };
    }

    mapToLatLon(x, y) {
      const { ax, bx, cy, dy } = this.meta.proj;
      return { lat: invMercY((y - dy) / cy), lon: (x - bx) / ax };
    }

    screenToMap(sx, sy) {
      return { x: (sx - this.offsetX) / this.scale, y: (sy - this.offsetY) / this.scale };
    }

    mapToScreen(mx, my) {
      return { x: this.offsetX + mx * this.scale, y: this.offsetY + my * this.scale };
    }

    _maskIndex(mx, my) {
      const ix = Math.floor(mx * this.maskPerMap);
      const iy = Math.floor(my * this.maskPerMap);
      if (ix < 0 || iy < 0 || ix >= this.maskW || iy >= this.maskH) return -1;
      return iy * this.maskW + ix;
    }

    getClassAt(mx, my) {
      const i = this._maskIndex(mx, my);
      return i < 0 || !this.distRaster[i] ? 0 : this.mask[i];
    }

    /** Noktadaki ilçenin dizini (yoksa -1). Poligon tabanlıdır (ilçe kimlik rasteri). */
    getDistrictIndexAt(mx, my) {
      const i = this._maskIndex(mx, my);
      return i < 0 ? -1 : this.distRaster[i] - 1;
    }

    getProvinceAt(mx, my) {
      const k = this.getDistrictIndexAt(mx, my);
      return k < 0 ? null : this.provinceByName.get(this.districts[k].p);
    }

    // ---------------------------------------------------------------- durum
    invalidate() {
      if (this._raf) return;
      this._raf = requestAnimationFrame((now) => {
        this._raf = 0;
        this._frame(now);
      });
    }

    setTheme(theme) { this.theme = theme === 'dark' ? 'dark' : 'light'; this.invalidate(); }
    /** Bütün ilçe sınırları yalnızca "İlçe sınırları" katmanı açıkken; aksi halde yakınlık ne olursa olsun
     *  yalnızca seçili ilin ilçeleri çizilir. */
    _allDistrictsVisible() { return this.layers.districts; }
    /** Bir ilin ilçe sınırlarını tek yol olarak verir (önbellekli). */
    _provinceDistrictPath(prov) {
      if (!this._provDistrictPaths) this._provDistrictPaths = new Map();
      let p = this._provDistrictPaths.get(prov.name);
      if (!p) {
        p = new Path2D();
        this.districts.forEach((d, k) => { if (d.p === prov.name) p.addPath(this.paths.districtShapes[k]); });
        this._provDistrictPaths.set(prov.name, p);
      }
      return p;
    }
    isDistrictSelectable(province, relZoom = this.scale / this.fitScale) {
      return province === this.activeProvince || this._allDistrictsVisible(relZoom);
    }

    setLayer(name, visible) {
      if (Object.prototype.hasOwnProperty.call(this.layers, name)) this.layers[name] = !!visible;
      this.invalidate();
    }
    setSelectedGroups(set) { this.selectedGroups = new Set(set); this.invalidate(); }
    setHoverGroup(id) { if (this.hoverGroupId !== id) { this.hoverGroupId = id; this.invalidate(); } }
    setMode(mode) { this.mode = mode; this.invalidate(); }
    setShowPins(show) { this.showPins = !!show; this.invalidate(); }
    setActiveProvince(prov) {
      this.activeProvince = prov ? this.provinceByName.get(prov.name) || null : null;
      this.activeDistrict = null;
      this.invalidate();
    }
    setActiveDistrict(index) {
      this.activeDistrict = index >= 0 ? index : null;
      if (index >= 0) this.activeProvince = this.provinceByName.get(this.districts[index].p) || null;
      this.invalidate();
    }

    _selectedPath() {
      if (this.activeDistrict !== null) return this.paths.districtShapes[this.activeDistrict];
      return this.activeProvince ? this.paths.provinceShapes[this.activeProvince.index] : null;
    }

    _getActiveFilterSet() {
      if (this.selectedGroups.size > 0) {
        if (this.hoverGroupId && !this.selectedGroups.has(this.hoverGroupId)) {
          return new Set([...this.selectedGroups, this.hoverGroupId]);
        }
        return this.selectedGroups;
      }
      return this.hoverGroupId ? new Set([this.hoverGroupId]) : null;
    }

    _groupColor(g) {
      return this.theme === 'dark' && g && g.darkColor ? g.darkColor : g.color;
    }

    // ---------------------------------------------------------------- görünüm
    resize(resetFit = false) {
      const rect = this.stage.getBoundingClientRect();
      if (rect.width < 10 || rect.height < 10) return;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const cw = Math.max(1, Math.round(rect.width));
      const ch = Math.max(1, Math.round(rect.height));
      const oldW = this.viewW || cw;
      const oldH = this.viewH || ch;
      const prevFit = this.fitScale;
      const wasAtFit = this._initialized && this.scale <= prevFit * 1.08 && !this.flight && !this.pointers.size;
      const prevCenter = this._initialized ? this.screenToMap(oldW / 2, oldH / 2) : null;

      this.viewW = cw;
      this.viewH = ch;
      this.dpr = dpr;
      this.canvas.width = Math.round(cw * dpr);
      this.canvas.height = Math.round(ch * dpr);

      const padX = Math.min(34, cw * 0.028);
      const padY = Math.min(74, ch * 0.105);
      this.fitScale = Math.max(0.2, Math.min((cw - padX * 2) / this.mapW, (ch - padY * 2) / this.mapH));
      const ext = this.extent;
      const fillScale = Math.max(cw / (ext.x1 - ext.x0), ch / (ext.y1 - ext.y0));
      this.minScale = Math.min(this.fitScale, Math.max(this.fitScale * 0.85, fillScale));
      this.maxScale = Math.max(10, this.fitScale * 14);

      if (resetFit || !this._initialized || wasAtFit) {
        this._initialized = true;
        this.scale = this.fitScale;
        this.offsetX = (cw - this.mapW * this.scale) / 2;
        this.offsetY = (ch - this.mapH * this.scale) / 2 - 10 - this.fitLift;
        this._clampView();
      } else if (this.flight) {
        this.flight.x1 += (cw - oldW) / 2;
        this.flight.y1 += (ch - oldH) / 2;
        this.flight.s1 = Math.max(this.minScale, Math.min(this.maxScale, this.flight.s1));
        this.scale = Math.max(this.minScale, Math.min(this.maxScale, this.scale));
        this._clampView();
      } else {
        this.scale = Math.max(this.minScale, Math.min(this.maxScale, this.scale));
        if (prevCenter) {
          this.offsetX = cw / 2 - prevCenter.x * this.scale;
          this.offsetY = ch / 2 - prevCenter.y * this.scale;
        }
        this._clampView();
      }
      this._emitTelemetry(this.lastMouse);
      if (this._raf) {
        cancelAnimationFrame(this._raf);
        this._raf = 0;
      }
      this._frame(performance.now());
    }

    resetView(animate = true) {
      const s = this.fitScale;
      this._goTo((this.viewW - this.mapW * s) / 2, (this.viewH - this.mapH * s) / 2 - 10 - this.fitLift, s, animate ? 420 : 0);
    }

    flyTo(mapX, mapY, relativeZoom = 3.0) {
      const s = Math.min(this.maxScale, Math.max(this.fitScale, this.fitScale * relativeZoom));
      this._goTo(this.viewW / 2 - mapX * s, this.viewH / 2 - mapY * s - 10, s, 560);
    }

    /** Harita birimlerindeki bir kutuyu görünüme sığdırır. */
    flyToBounds(x0, y0, x1, y1, maxRel = 9) {
      const pad = 0.14;
      const w = Math.max(4, x1 - x0) * (1 + pad * 2);
      const h = Math.max(4, y1 - y0) * (1 + pad * 2);
      const s = Math.min(this.fitScale * maxRel, Math.max(this.fitScale, Math.min(this.viewW / w, (this.viewH - 120) / h)));
      this._goTo(this.viewW / 2 - ((x0 + x1) / 2) * s, this.viewH / 2 - ((y0 + y1) / 2) * s - 10, s, 560);
    }

    zoomBy(factor, ax = this.viewW / 2, ay = this.viewH / 2, fromX = ax, fromY = ay) {
      this.flight = null;
      this.manualZoom = true;
      this._lastZoomT = performance.now();
      const next = Math.min(this.maxScale, Math.max(this.minScale, this.scale * factor));
      const r = next / this.scale;
      this.offsetX = ax - (fromX - this.offsetX) * r;
      this.offsetY = ay - (fromY - this.offsetY) * r;
      this.scale = next;
      this._clampView();
      this._emitTelemetry(this.lastMouse);
      this.invalidate();
    }

    panBy(dx, dy) {
      this.flight = null;
      this.offsetX += dx;
      this.offsetY += dy;
      this._clampView();
      this._emitTelemetry(this.lastMouse);
      this.invalidate();
    }

    _goTo(x, y, s, duration) {
      this.manualZoom = false;
      if (!duration || this.reducedMotion) {
        this.flight = null;
        this.offsetX = x; this.offsetY = y; this.scale = s;
        this._clampView();
        this._emitTelemetry(this.lastMouse);
        this.invalidate();
        return;
      }
      this.flight = { t0: performance.now(), duration, x0: this.offsetX, y0: this.offsetY, s0: this.scale, x1: x, y1: y, s1: s };
      this.invalidate();
    }

    _clampView() {
      // Görünüm altlık kutusunun içinde kalır. Uzun telefon ekranında kutu en uzak görünümde bile
      // ekrandan kısa kalır; eskiden görünüm ortaya kilitlendiği için iki parmakla yakınlaştırırken
      // parmakların altındaki nokta kayıyor, harita sekiyordu. Kutu, en uzak görünümde ilk Türkiye
      // görünümünü (fitLift dahil) tam kaplayacak kadar genişletilir: ilk görünüm aynı kalır,
      // yakınlaştırma her zaman parmakların altındaki noktada kalabilir.
      let { x0, y0, x1, y1 } = this.extent;
      const s = this.scale;
      const cover = (a, b, center, view) => {
        const half = view / this.minScale / 2;
        return [Math.min(a, center - half), Math.max(b, center + half)];
      };
      [x0, x1] = cover(x0, x1, this.mapW / 2, this.viewW);
      [y0, y1] = cover(y0, y1, this.mapH / 2 + (10 + this.fitLift) / this.fitScale, this.viewH);
      const clampAxis = (off, view, a, b) => {
        const lo = view - b * s; // b kenarı ekranın sağ/alt kenarına değer
        const hi = -a * s;       // a kenarı ekranın sol/üst kenarına değer
        return Math.min(Math.max(lo, hi), Math.max(Math.min(lo, hi), off));
      };
      this.offsetX = clampAxis(this.offsetX, this.viewW, x0, x1);
      this.offsetY = clampAxis(this.offsetY, this.viewH, y0, y1);
    }

    // ---------------------------------------------------------------- telemetri
    _emitTelemetry(mouse) {
      const zoomPct = Math.round((this.scale / this.fitScale) * 100);
      if (!mouse) {
        this.onTelemetry({ insideMap: false, zoomPct });
        return;
      }
      const mp = this.screenToMap(mouse.sx, mouse.sy);
      const k = this.getDistrictIndexAt(mp.x, mp.y);
      const cls = k >= 0 ? this.getClassAt(mp.x, mp.y) : 0;
      const ll = this.mapToLatLon(mp.x, mp.y);
      this.onTelemetry({
        insideMap: k >= 0,
        group: cls > 0 ? this.groupById.get(cls) : null,
        province: k >= 0 ? this.provinceByName.get(this.districts[k].p) : null,
        district: k >= 0 ? this.districts[k] : null,
        lat: ll.lat,
        lon: ll.lon,
        zoomPct
      });
    }

    _hitTestProvincePin(sx, sy) {
      if (!this.showPins) return null;
      let best = null;
      let bestD = 13;
      for (const p of this.provinces) {
        const pt = this.mapToScreen(p.x, p.y);
        const d = Math.hypot(pt.x - sx, pt.y - sy);
        if (d < bestD) { bestD = d; best = p; }
      }
      return best;
    }

    _beaconsVisible(activeSet) {
      if (!activeSet) return false;
      for (const cid of activeSet) {
        const st = this.meta.groupStats[String(cid)];
        if (st && st.clusters && st.clusters.length && (this.mode === 'beacon' ? st.pct < 20 : st.pct < 1.2)) return true;
      }
      return false;
    }

    // ---------------------------------------------------------------- çizim
    _frame(now) {
      let animating = false;
      if (this.flight) {
        const f = this.flight;
        const t = Math.min(1, (now - f.t0) / f.duration);
        const e = 1 - Math.pow(1 - t, 3);
        this.offsetX = f.x0 + (f.x1 - f.x0) * e;
        this.offsetY = f.y0 + (f.y1 - f.y0) * e;
        this.scale = f.s0 + (f.s1 - f.s0) * e;
        if (t >= 1) { this.flight = null; this._clampView(); }
        else animating = true;
        this._emitTelemetry(this.lastMouse);
      }
      const ctx = this.ctx;
      ctx.save();
      ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
      ctx.clearRect(0, 0, this.viewW, this.viewH);
      const zooming = animating || this.pointers.size > 1 || now - (this._lastZoomT || 0) < 180;
      this._drawBaseCached(ctx, zooming, now);
      this._render(ctx, this.offsetX, this.offsetY, this.scale, this.viewW, this.viewH, now, { skipBase: true });
      ctx.restore();
      // Nabız animasyonu yalnızca küme halkaları görünürken ve hareket azaltma kapalıyken sürer
      const pulsing = !this.reducedMotion && this._beaconsVisible(this._getActiveFilterSet());
      if (animating || pulsing) this.invalidate();
    }

    _render(ctx, offsetX, offsetY, scale, viewW, viewH, now, opts = {}) {
      const pal = MAP_THEMES[this.theme];
      const activeSet = opts.activeSet !== undefined ? opts.activeSet : this._getActiveFilterSet();
      const relZoom = scale / (opts.fitScale || this.fitScale);
      const isExport = !!opts.isExport;
      const focusPath = opts.focusPath;
      const hasHover = !isExport && this.hoverDistrictIdx >= 0;
      const pulse = this.reducedMotion || isExport ? 0.5 : 0.5 + 0.5 * Math.sin(now * 0.0042);

      if (!opts.skipBase) this._renderBase(ctx, offsetX, offsetY, scale, viewW, viewH, pal, activeSet, relZoom, isExport, focusPath);

      // Üzerine gelme çizgisi önbelleğe alınmaz.
      if (hasHover) {
        const hd = this.districts[this.hoverDistrictIdx];
        const hp = this.provinceByName.get(hd.p);
        ctx.save();
        ctx.translate(offsetX, offsetY);
        ctx.scale(scale, scale);
        ctx.lineJoin = 'round';
        ctx.lineCap = 'round';
        ctx.clip(this.paths.outsideLakes, 'evenodd');
        ctx.clip(this.paths.turkeyLand, 'nonzero');
        ctx.strokeStyle = pal.hover;
        if (this.isDistrictSelectable(hp, relZoom)) {
          ctx.lineWidth = 1.4 / scale;
          ctx.stroke(this.paths.districtShapes[this.hoverDistrictIdx]);
        } else if (hp) {
          ctx.lineWidth = 1.8 / scale;
          ctx.stroke(this.paths.provinceShapes[hp.index]);
        }
        ctx.restore();
      }
      const toScreen = (mx, my) => ({ x: offsetX + mx * scale, y: offsetY + my * scale });

      if (this.layers.graticule) {
        ctx.save();
        ctx.font = `500 10px ${FONT_MONO}`;
        ctx.fillStyle = pal.graticuleText;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'top';
        for (let lon = 22; lon <= 48; lon += 2) {
          const sx = offsetX + this.latLonToMap(39, lon).x * scale;
          if (sx > 44 && sx < viewW - 70) ctx.fillText(`${lon}°D`, sx, 6);
        }
        ctx.textAlign = 'left';
        ctx.textBaseline = 'middle';
        for (let lat = 34; lat <= 44; lat += 2) {
          const sy = offsetY + this.latLonToMap(lat, 35).y * scale;
          if (sy > 32 && sy < viewH - 120) ctx.fillText(`${lat}°K`, 6, sy);
        }
        ctx.restore();
      }

      // Küçük grupların kümelerini halka ile işaretle
      if (activeSet && !focusPath) {
        ctx.save();
        for (const cid of activeSet) {
          const st = this.meta.groupStats[String(cid)];
          if (!st || !st.clusters || !st.clusters.length) continue;
          if (!(this.mode === 'beacon' ? st.pct < 20 : st.pct < 1.2)) continue;
          const g = this.groupById.get(cid);
          for (const cl of st.clusters.slice(0, this.mode === 'beacon' ? 12 : 6)) {
            const pt = toScreen(cl.x, cl.y);
            const baseR = Math.max(7, Math.min(26, (Math.max(cl.w, cl.h) * scale) / 2 + 5));
            ctx.beginPath();
            ctx.arc(pt.x, pt.y, baseR + pulse * 5, 0, Math.PI * 2);
            ctx.strokeStyle = this.theme === 'dark' ? 'rgba(255, 250, 235, 0.85)' : 'rgba(24, 20, 16, 0.72)';
            ctx.lineWidth = 1.6;
            ctx.stroke();
            ctx.beginPath();
            ctx.arc(pt.x, pt.y, baseR * 0.72, 0, Math.PI * 2);
            ctx.strokeStyle = this._groupColor(g);
            ctx.lineWidth = 2;
            ctx.stroke();
          }
        }
        ctx.restore();
      }

      let selectedLabel;
      const selectedFont = `700 12px ${FONT_SANS}`;
      if (this.activeProvince) {
        const district = this.districts[this.activeDistrict];
        const place = district || this.activeProvince;
        const pt = toScreen(place.x, place.y);
        const label = district
          ? districtMapLabel(district)
          : this.activeProvince.name.toLocaleUpperCase('tr-TR');
        ctx.save();
        ctx.font = selectedFont;
        const w = ctx.measureText(label).width + 16;
        ctx.restore();
        selectedLabel = { label, x: pt.x - w / 2, y: pt.y - 33, w, h: 21 };
      }

      if (this.layers.labels || this.showPins) {
        this._drawLabels(ctx, toScreen, scale, relZoom, pal, isExport, viewW, viewH, selectedLabel);
      }
      if (selectedLabel) {
        const { label, x, y, w, h } = selectedLabel;
        ctx.save();
        ctx.font = selectedFont;
        ctx.fillStyle = 'rgba(15, 20, 28, 0.92)';
        ctx.beginPath();
        ctx.roundRect(x, y, w, h, 6);
        ctx.fill();
        ctx.fillStyle = '#FBF8F2';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(label, x + w / 2, y + h / 2);
        ctx.restore();
      }

      this._drawScale(ctx, scale, offsetY, pal, viewW, viewH, isExport);
    }

    /**
     * Ağır taban katmanını (gruplar, sınırlar) görünümden kenar payıyla büyük bir ara tuvale bir kez çizer;
     * kaydırmada bu tuval yalnızca kaydırılarak kopyalanır, yakınlaştırma sürerken ölçeklenir.
     * Hareket durunca (ya da kenar payı aşılınca) tam kalitede yeniden çizilir.
     */
    _drawBaseCached(ctx, zooming, now) {
      const pal = MAP_THEMES[this.theme];
      const activeSet = this._getActiveFilterSet();
      const relZoom = this.scale / this.fitScale;
      const districtScope = this._allDistrictsVisible(relZoom) ? '*' : this.activeProvince?.name;
      const key = [this.theme, this.mode, activeSet ? [...activeSet].sort((a, b) => a - b).join(',') : '*',
        JSON.stringify(this.layers), districtScope, this.activeProvince?.index, this.activeDistrict,
        this.viewW, this.viewH, this.dpr].join('|');
      const c = this._baseCache;
      const s = this.scale;
      const dpr = this.dpr;
      let usable = false;
      if (c && c.key === key) {
        const k = s / c.s;
        // Önbellekteki tuvalin ekranda kapladığı alan (CSS pikseli)
        const x0 = this.offsetX - c.ox * k, y0 = this.offsetY - c.oy * k;
        const covers = x0 <= 0.5 && y0 <= 0.5 && x0 + (c.w * k) >= this.viewW - 0.5 && y0 + (c.h * k) >= this.viewH - 0.5;
        const scaled = Math.abs(k - 1) >= 1e-6;
        // Hareket sırasında düşük çözünürlükte çizilmiş önbellek yalnızca hareket sürerken kullanılır.
        const sharpEnough = c.q === dpr || zooming;
        if (!scaled) usable = covers && sharpEnough;
        else usable = covers && zooming && k > 0.4 && k < 2.5;
        if (usable) {
          // Önbellek tuvalinin (q ölçeğinde) yalnızca ekranda görünen bölümünü kopyala: büyük ekranda
          // tuvalin tamamını her karede ölçeklemek yakınlaştırmayı kasıyordu.
          const kq = (k * dpr) / c.q; // önbellek pikseli → ekran pikseli
          const dx0 = x0 * dpr, dy0 = y0 * dpr;
          const sx = Math.max(0, Math.floor(-dx0 / kq));
          const sy = Math.max(0, Math.floor(-dy0 / kq));
          const sw = Math.min(c.canvas.width - sx, Math.ceil(this.canvas.width / kq) + 2);
          const sh = Math.min(c.canvas.height - sy, Math.ceil(this.canvas.height / kq) + 2);
          ctx.save();
          ctx.setTransform(1, 0, 0, 1, 0, 0);
          ctx.imageSmoothingEnabled = scaled || c.q !== dpr;
          if (!scaled && c.q === dpr) {
            ctx.drawImage(c.canvas, sx, sy, sw, sh, Math.round(dx0) + sx, Math.round(dy0) + sy, sw, sh);
          } else {
            ctx.drawImage(c.canvas, sx, sy, sw, sh, dx0 + sx * kq, dy0 + sy * kq, sw * kq, sh * kq);
          }
          ctx.restore();
          if (scaled || c.q !== dpr) {
            // Hareket durunca keskin çizim
            clearTimeout(this._settleTimer);
            this._settleTimer = setTimeout(() => this.invalidate(), 320);
          }
          return;
        }
      }
      // Yeniden çiz: görünümün her yanında ekranın %40ı kadar kenar payı
      const padX = Math.round(this.viewW * 0.4), padY = Math.round(this.viewH * 0.4);
      const w = this.viewW + padX * 2, h = this.viewH + padY * 2;
      // Hareket sürerken yeniden çizim yarı çözünürlükte yapılır (çizim süresi ~yarıya iner);
      // hareket durunca tam çözünürlükte yeniden çizilir.
      const q = zooming && dpr > 1 ? 1 : dpr;
      let cv = c && c.canvas;
      if (!cv) cv = document.createElement('canvas');
      if (cv.width !== Math.round(w * q) || cv.height !== Math.round(h * q)) {
        cv.width = Math.round(w * q);
        cv.height = Math.round(h * q);
      }
      const cctx = cv.getContext('2d');
      cctx.setTransform(q, 0, 0, q, 0, 0);
      cctx.clearRect(0, 0, w, h);
      const ox = this.offsetX + padX, oy = this.offsetY + padY;
      this._renderBase(cctx, ox, oy, s, w, h, pal, activeSet, relZoom, false);
      this._baseCache = { canvas: cv, key, s, ox, oy, w, h, q };
      ctx.save();
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      if (q === dpr) {
        ctx.drawImage(cv, -Math.round(padX * dpr), -Math.round(padY * dpr));
      } else {
        ctx.imageSmoothingEnabled = true;
        ctx.drawImage(cv, Math.round(padX * q), Math.round(padY * q), Math.round(this.viewW * q), Math.round(this.viewH * q),
          0, 0, this.canvas.width, this.canvas.height);
        clearTimeout(this._settleTimer);
        this._settleTimer = setTimeout(() => this.invalidate(), 320);
      }
      ctx.restore();
    }

    /** Görünümden bağımsız, önbelleğe alınabilen katmanlar: deniz, komşular, gruplar, sınırlar, göller. */
    _renderBase(ctx, offsetX, offsetY, scale, viewW, viewH, pal, activeSet, relZoom, isExport, focusPath) {
      const sea = ctx.createLinearGradient(0, 0, 0, viewH);
      sea.addColorStop(0, pal.seaTop);
      sea.addColorStop(1, pal.seaBottom);
      ctx.fillStyle = sea;
      ctx.fillRect(0, 0, viewW, viewH);

      ctx.save();
      ctx.translate(offsetX, offsetY);
      ctx.scale(scale, scale);

      if (this.layers.graticule) {
        ctx.strokeStyle = pal.graticule;
        ctx.lineWidth = 0.75 / scale;
        ctx.beginPath();
        for (let lon = 20; lon <= 50; lon += 2) {
          const x = this.latLonToMap(39, lon).x;
          ctx.moveTo(x, -400); ctx.lineTo(x, this.mapH + 400);
        }
        for (let lat = 32; lat <= 46; lat += 2) {
          const y = this.latLonToMap(lat, 35).y;
          ctx.moveTo(-400, y); ctx.lineTo(this.mapW + 400, y);
        }
        ctx.stroke();
      }

      const left = -offsetX / scale, top = -offsetY / scale;
      const right = left + viewW / scale, bottom = top + viewH / scale;
      const { x0, y0, x1, y1 } = this.extent;
      const inset = BASEMAP_EDGE_INSET;
      const showSurrounding = left < x0 + inset || top < y0 + inset || right > x1 - inset || bottom > y1 - inset;
      ctx.lineJoin = 'round';
      ctx.lineCap = 'round';
      if (showSurrounding) {
        if (!this.paths.surroundingLand) this.paths.surroundingLand = new Path2D(this.vdata.surroundingLand);
        ctx.save();
        ctx.clip(this.paths.surroundingArea, 'evenodd');
        ctx.fillStyle = pal.neighborFill;
        ctx.fill(this.paths.surroundingLand, 'evenodd');
        ctx.strokeStyle = pal.neighborStroke;
        ctx.lineWidth = 0.85 / scale;
        ctx.stroke(this.paths.surroundingLand);
        ctx.restore();
        ctx.save();
        ctx.clip(this.paths.detailedBasemap);
      }

      // Ayrıntılı komşu altlığı
      ctx.strokeStyle = pal.coastHalo;
      ctx.lineWidth = 5 / Math.sqrt(scale);
      for (const n of this.paths.neighbors) ctx.stroke(n);
      ctx.fillStyle = pal.neighborFill;
      ctx.strokeStyle = pal.neighborStroke;
      ctx.lineWidth = 0.85 / scale;
      for (const n of this.paths.neighbors) { ctx.fill(n); ctx.stroke(n); }
      ctx.fillStyle = pal.foreignLakeFill;
      ctx.strokeStyle = pal.foreignLakeStroke;
      ctx.lineWidth = 0.65 / scale;
      for (const fl of this.paths.foreignLakes) { ctx.fill(fl); ctx.stroke(fl); }
      ctx.strokeStyle = pal.neighborBorder;
      ctx.lineWidth = 1 / scale;
      ctx.setLineDash([4 / scale, 3 / scale]);
      for (const b of this.paths.neighborBorders) ctx.stroke(b);
      ctx.setLineDash([]);
      if (showSurrounding) ctx.restore();

      // Coğrafi kapsamanın dışına çıkılırsa deniz rengi ile karışmasın.
      const [west, north, east, south] = this.vdata.surroundingBounds;
      if (left < west || top < north || right > east || bottom > south) {
        const outside = new Path2D();
        outside.rect(left, top, right - left, bottom - top);
        outside.rect(west, north, east - west, south - north);
        ctx.fillStyle = pal.outside;
        ctx.fill(outside, 'evenodd');
      }

      ctx.strokeStyle = pal.coastHalo;
      ctx.lineWidth = 7.5 / Math.sqrt(scale);
      ctx.stroke(this.paths.turkeyLand);

      // Etnik gruplar (Türkiye sınırına kırpılır)
      ctx.save();
      ctx.clip(this.paths.turkeyLand, 'nonzero');
      if (!activeSet) {
        ctx.fillStyle = this._groupColor(this.groupById.get(1));
        ctx.fill(this.paths.turkeyLand, 'nonzero');
        for (const g of this.groups) {
          if (g.id === 1) continue;
          const p = this.paths.groups.get(g.id);
          if (!p) continue;
          ctx.fillStyle = this._groupColor(g);
          ctx.fill(p, 'evenodd');
        }
      } else {
        ctx.fillStyle = pal.turkeyDimFill;
        ctx.fill(this.paths.turkeyLand, 'nonzero');
        for (const cid of [...activeSet].sort((a, b) => a - b)) {
          const g = this.groupById.get(cid);
          if (!g) continue;
          ctx.fillStyle = this._groupColor(g);
          if (cid === 1) {
            // Türkler = kara alanı eksi diğer tüm gruplar
            ctx.save();
            ctx.fill(this.paths.turkeyLand, 'nonzero');
            ctx.globalCompositeOperation = 'destination-out';
            for (const [id, p] of this.paths.groups) if (id !== 1) ctx.fill(p, 'evenodd');
            ctx.restore();
            continue;
          }
          const p = this.paths.groups.get(cid);
          if (!p) continue;
          ctx.fill(p, 'evenodd');
          ctx.strokeStyle = this.theme === 'dark' ? 'rgba(255,252,244,0.42)' : 'rgba(24,20,16,0.38)';
          ctx.lineWidth = (cid >= 9 ? 0.85 : 0.55) / scale;
          ctx.stroke(p);
        }
        if (activeSet.has(1)) {
          // 'destination-out' yalnızca Türk katmanını değil altını da siler; taban rengini geri koy
          ctx.save();
          ctx.globalCompositeOperation = 'destination-over';
          ctx.fillStyle = pal.turkeyDimFill;
          ctx.fill(this.paths.turkeyLand, 'nonzero');
          ctx.restore();
        }
      }
      // Ekranda ve PNG'de seçili yerin dışındaki karayı aynı oranda soldur.
      // Su, aşağıda kendi katmanında çizilir.
      const selectedPath = focusPath || this._selectedPath();
      if (selectedPath) {
        const surround = new Path2D();
        surround.rect(-offsetX / scale, -offsetY / scale, viewW / scale, viewH / scale);
        surround.addPath(selectedPath);
        ctx.save();
        ctx.globalAlpha = 0.54;
        ctx.fillStyle = pal.turkeyDimFill;
        ctx.fill(surround, 'evenodd');
        ctx.restore();
      }

      // Yalnızca çizilen alana değen sınır parçalarını çiz
      const vx0 = -offsetX / scale - 4, vy0 = -offsetY / scale - 4;
      const vx1 = vx0 + viewW / scale + 8, vy1 = vy0 + viewH / scale + 8;
      // 1–2 piksellik sınırlarda yuvarlak köşe birleşimi görünmez ama çizimi belirgin yavaşlatır.
      const strokeTiles = (tiles) => {
        ctx.save();
        ctx.lineJoin = 'bevel';
        ctx.lineCap = 'butt';
        for (const t of tiles) {
          if (t.x1 < vx0 || t.x0 > vx1 || t.y1 < vy0 || t.y0 > vy1) continue;
          ctx.stroke(t.path);
        }
        ctx.restore();
      };
      if (!focusPath && this._allDistrictsVisible(relZoom)) {
        ctx.strokeStyle = relZoom >= 1.65 || isExport ? pal.districtBorderHigh : pal.districtBorderLow;
        ctx.lineWidth = (relZoom >= 2 ? 0.78 : 0.56) / scale;
        strokeTiles(this.paths.districtBorders);
      } else if (this.activeProvince) {
        ctx.strokeStyle = pal.districtBorderHigh;
        ctx.lineWidth = 0.78 / scale;
        ctx.stroke(this._provinceDistrictPath(this.activeProvince));
      }
      if (this.layers.provinces) {
        ctx.strokeStyle = pal.provinceCasing;
        ctx.lineWidth = 2 / scale;
        strokeTiles(this.paths.provinceBorders);
        ctx.strokeStyle = pal.provinceBorder;
        ctx.lineWidth = 1.15 / scale;
        strokeTiles(this.paths.provinceBorders);
      }
      ctx.fillStyle = pal.lakeFill;
      ctx.strokeStyle = pal.lakeStroke;
      ctx.lineWidth = 1 / scale;
      ctx.fill(this.paths.inlandLakes, 'evenodd');
      ctx.stroke(this.paths.inlandLakes);
      for (const el of this.paths.extraLakes) { ctx.fill(el); ctx.stroke(el); }

      ctx.restore(); // kırpma sonu

      ctx.strokeStyle = pal.turkeyBorder;
      ctx.lineWidth = 1.15 / scale;
      ctx.stroke(this.paths.turkeyLand);
      ctx.restore(); // harita uzayı sonu
    }

    _drawLabels(ctx, toScreen, scale, relZoom, pal, isExport, viewW, viewH, selectedLabel) {
      const vd = this.vdata;
      const placed = selectedLabel ? [selectedLabel] : [];
      const tryPlace = (x, y, w, h, force = false) => {
        const bx = x - w / 2, by = y - h / 2;
        if (!force && placed.some((r) => !(bx + w + 4 < r.x || bx > r.x + r.w + 4 || by + h + 2 < r.y || by > r.y + r.h + 2))) return false;
        placed.push({ x: bx, y: by, w, h });
        return true;
      };
      const onScreen = (pt, m = 30) => pt.x > -m && pt.x < viewW + m && pt.y > -m && pt.y < viewH + m;

      ctx.save();
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      if (this.layers.labels) {
        ctx.fillStyle = pal.countryLabel;
        ctx.font = `700 ${Math.min(13, Math.max(8.5, 9.5 * Math.pow(relZoom, 0.18))).toFixed(1)}px ${FONT_SANS}`;
        for (const c of vd.countryLabels) {
          const pt = toScreen(c.x, c.y);
          ctx.fillText(c.name, pt.x, pt.y);
        }
      }
      ctx.restore();

      const cand = [];
      for (const p of this.provinces) {
        const pt = toScreen(p.x, p.y);
        if (!onScreen(pt)) continue;
        const isSel = this.activeProvince === p;
        const isHover = !isExport && this.hoverProvince === p;
        const isMajor = MAJOR.has(p.name);
        if (!this.showPins && !this.layers.labels) continue;
        if (isSel) continue; // seçili il kendi etiketini taşır
        cand.push({ p, pt, isCapital: p.name === 'Ankara', isHover, isMajor, prio: isHover ? 4 : p.name === 'Ankara' ? 3 : isMajor ? 2 : 1 });
      }
      cand.sort((a, b) => b.prio - a.prio);

      ctx.save();
      const labelled = [];
      const provinceFontSize = viewW < 500 ? 9.5 : 11;
      for (const city of cand) {
        const { p, pt, isCapital, isHover, isMajor } = city;
        const label = p.name.toLocaleUpperCase('tr-TR');
        const fsz = provinceFontSize + (isCapital ? 2 : isMajor ? 1 : 0);
        const font = `${isMajor || isHover ? 800 : 700} ${fsz}px ${FONT_SANS}`;
        ctx.font = font;
        const tw = ctx.measureText(label).width;
        const ly = pt.y - (isCapital ? 8 : 6);
        // Öncelik sırasıyla il adı ve noktasına birlikte yer ayır.
        const top = ly - fsz - 3;
        const bottom = pt.y + (isCapital ? 6 : 4);
        if (tryPlace(pt.x, (top + bottom) / 2, tw + 10, bottom - top, isHover)) {
          labelled.push({ ...city, label, fsz, font, tw, ly });
        }
      }
      for (const { pt, isCapital, isHover, isMajor } of this.showPins ? cand : labelled) {
        if (isCapital) {
          ctx.fillStyle = '#1A1613';
          ctx.strokeStyle = '#FBF8F2';
          ctx.lineWidth = 1.4;
          ctx.beginPath();
          for (let k = 0; k < 10; k++) {
            const a = (Math.PI / 5) * k - Math.PI / 2;
            const r = k % 2 === 0 ? 5.2 : 2.3;
            ctx[k ? 'lineTo' : 'moveTo'](pt.x + Math.cos(a) * r, pt.y + Math.sin(a) * r);
          }
          ctx.closePath();
          ctx.fill();
          ctx.stroke();
        } else {
          ctx.beginPath();
          ctx.arc(pt.x, pt.y, this.showPins ? (isHover ? 4.6 : isMajor ? 3.2 : 2.4) : isMajor ? 2.4 : 1.9, 0, Math.PI * 2);
          ctx.fillStyle = isHover ? '#FFD166' : this.showPins ? '#FBF8F2' : pal.cityText;
          ctx.fill();
          ctx.lineWidth = 1.2;
          ctx.strokeStyle = this.showPins ? '#151C24' : pal.cityHalo;
          ctx.stroke();
        }
      }
      ctx.textAlign = 'center';
      ctx.textBaseline = 'bottom';
      ctx.lineJoin = 'round';
      for (const { label, pt, isHover, fsz, font, tw, ly } of labelled) {
        ctx.font = font;
        if (this.showPins || isHover) {
          ctx.fillStyle = 'rgba(15, 20, 28, 0.86)';
          ctx.beginPath();
          ctx.roundRect(pt.x - tw / 2 - 5, ly - fsz - 3, tw + 10, fsz + 5, 4);
          ctx.fill();
          ctx.fillStyle = '#FBF8F2';
        } else {
          ctx.strokeStyle = pal.cityHalo;
          ctx.lineWidth = 3.2;
          ctx.strokeText(label, pt.x, ly);
          ctx.fillStyle = pal.cityText;
        }
        ctx.fillText(label, pt.x, ly);
      }
      ctx.restore();

      const showAllDistrictNames = !(isExport && this.activeProvince) && this._allDistrictsVisible(relZoom) && relZoom >= 2.15;
      if (this.layers.labels && (showAllDistrictNames || this.activeProvince)) {
        ctx.save();
        ctx.font = `500 9.5px ${FONT_SANS}`;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.lineJoin = 'round';
        if (!this._sortedDistricts) this._sortedDistricts = [...this.districts].sort((a, b) => (b.a || 0) - (a.a || 0));
        const selectedDistrict = this.districts[this.activeDistrict];
        for (const d of this._sortedDistricts) {
          if (d === selectedDistrict) continue; // Seçili ilçe kendi etiketini taşır.
          if (!showAllDistrictNames && d.p !== this.activeProvince.name) continue;
          const pt = toScreen(d.x, d.y);
          if (!onScreen(pt)) continue;
          const label = districtMapLabel(d);
          const width = ctx.measureText(label).width + 7;
          let y = pt.y;
          if (!tryPlace(pt.x, y, width, 12)) {
            if (!d.m) continue;
            y += 16; // Aynı konumdaki il etiketiyle çakışan merkez ilçe adını aşağı al.
            if (!tryPlace(pt.x, y, width, 12)) continue;
          }
          ctx.strokeStyle = pal.townHalo;
          ctx.lineWidth = 2.2;
          ctx.strokeText(label, pt.x, y);
          ctx.fillStyle = pal.townText;
          ctx.fillText(label, pt.x, y);
        }
        ctx.font = `italic 500 9.5px ${FONT_SANS}`;
        ctx.textBaseline = 'bottom';
        for (const nc of vd.neighborCities) {
          const pt = toScreen(nc.x, nc.y);
          if (!tryPlace(pt.x, pt.y - 7, ctx.measureText(nc.name).width + 6, 12)) continue;
          ctx.beginPath();
          ctx.arc(pt.x, pt.y, 1.6, 0, Math.PI * 2);
          ctx.fillStyle = pal.neighborCity;
          ctx.fill();
          ctx.fillText(nc.name, pt.x, pt.y - 4);
        }
        ctx.restore();
      }
    }

    /** Ölçek çubuğu: görünümün orta enlemindeki gerçek km/piksel değerine göre (Mercator). */
    _drawScale(ctx, scale, offsetY, pal, viewW, viewH, isExport = false) {
      const midMapY = (viewH / 2 - offsetY) / scale;
      const lat = Math.max(34, Math.min(43, this.mapToLatLon(0, midMapY).lat));
      const kmPerPx = (KM_PER_DEG * Math.cos((lat * Math.PI) / 180)) / (this.meta.proj.ax * scale);
      const nice = [1, 2, 5, 10, 20, 25, 50, 100, 200, 250, 300, 500];
      let km = nice[nice.length - 1];
      for (const k of nice) if (k / kmPerPx >= 58) { km = k; break; }
      const barW = km / kmPerPx;
      const bx = 22;
      // Sol alt köşe, sağ alttaki durum kutusuyla aynı hizada. Kutu sola doğru genişleyip ölçeğe
      // değdiğinde ölçek onun üstüne alınır; açık kompakt lejant örttüğünde gizlenir (bkz. app.js).
      if (!isExport && this.scaleHidden) return;
      const by = isExport ? viewH - 22 : this.scaleRaise ? viewH - 62 : viewH - 25;
      if (by < 40) return;
      if (!isExport) this.scaleRight = bx - 8 + barW + 52;
      ctx.save();
      ctx.fillStyle = pal.scaleBg;
      ctx.beginPath();
      ctx.roundRect(bx - 8, by - 14, barW + 52, 26, 6);
      ctx.fill();
      ctx.fillStyle = pal.scaleInk;
      ctx.fillRect(bx, by, barW / 2, 4);
      ctx.strokeStyle = pal.scaleInk;
      ctx.lineWidth = 1;
      ctx.strokeRect(bx, by, barW, 4);
      ctx.font = `500 10px ${FONT_MONO}`;
      ctx.textBaseline = 'bottom';
      ctx.textAlign = 'left';
      ctx.fillText('0', bx, by - 2);
      ctx.textAlign = 'center';
      ctx.fillText(`${km / 2}`, bx + barW / 2, by - 2);
      ctx.textAlign = 'left';
      ctx.fillText(`${km} km`, bx + barW + 4, by + 6);
      ctx.restore();
    }

    // ---------------------------------------------------------------- olaylar
    _localPoint(e) {
      const rect = this.canvas.getBoundingClientRect();
      return { sx: e.clientX - rect.left, sy: e.clientY - rect.top };
    }

    _hover(sx, sy) {
      this.lastMouse = { sx, sy };
      const mp = this.screenToMap(sx, sy);
      const prevD = this.hoverDistrictIdx;
      const prevP = this.hoverProvince;
      this.hoverDistrictIdx = this.getDistrictIndexAt(mp.x, mp.y);
      this.hoverProvince = this._hitTestProvincePin(sx, sy);
      this.canvas.style.cursor = this.drag ? 'grabbing' : this.hoverProvince ? 'pointer' : 'grab';
      this._emitTelemetry(this.lastMouse);
      if (prevD !== this.hoverDistrictIdx || prevP !== this.hoverProvince) this.invalidate();
    }

    _click(sx, sy) {
      const hit = this._hitTestProvincePin(sx, sy);
      if (hit) {
        this.onProvinceClick(hit);
        return;
      }
      const mp = this.screenToMap(sx, sy);
      const k = this.getDistrictIndexAt(mp.x, mp.y);
      this.onMapClick({
        mapX: mp.x,
        mapY: mp.y,
        classId: k >= 0 ? this.getClassAt(mp.x, mp.y) : 0,
        districtIndex: k,
        province: k >= 0 ? this.provinceByName.get(this.districts[k].p) : null
      });
    }

    _bindEvents() {
      const c = this.canvas;
      c.style.touchAction = 'none';
      const pinchGeometry = () => {
        const [a, b] = this.pointers.values();
        return {
          sx: (a.sx + b.sx) / 2,
          sy: (a.sy + b.sy) / 2,
          distance: Math.max(1, Math.hypot(a.sx - b.sx, a.sy - b.sy))
        };
      };

      c.addEventListener('pointerdown', (e) => {
        if (e.pointerType === 'mouse' && e.button !== 0) return;
        c.setPointerCapture(e.pointerId);
        this.flight = null;
        const pt = this._localPoint(e);
        this.pointers.set(e.pointerId, pt);
        if (e.pointerType === 'touch' && this.lastMouse) {
          this.lastMouse = null;
          this.hoverDistrictIdx = -1;
          this.hoverProvince = null;
          this.invalidate();
        }
        if (this.pointers.size === 1) {
          this.drag = { ...pt, moved: false };
        } else if (this.pointers.size === 2) {
          clearTimeout(this._clickTimer);
          this.drag = null;
          this.pinch = pinchGeometry();
        }
      });

      c.addEventListener('pointermove', (e) => {
        const pt = this._localPoint(e);
        if (!this.pointers.has(e.pointerId)) {
          if (!this.pointers.size && e.pointerType !== 'touch') this._hover(pt.sx, pt.sy);
          return;
        }
        this.pointers.set(e.pointerId, pt);
        if (this.pointers.size === 2) {
          const previous = this.pinch;
          const next = pinchGeometry();
          this.pinch = next;
          // Önceki orta noktanın altındaki harita konumunu yeni orta noktaya taşı.
          this.zoomBy(next.distance / previous.distance, next.sx, next.sy, previous.sx, previous.sy);
          return;
        }
        if (this.drag && this.pointers.size === 1) {
          const dx = pt.sx - this.drag.sx;
          const dy = pt.sy - this.drag.sy;
          if (Math.hypot(dx, dy) > 5) this.drag.moved = true;
          if (this.drag.moved) {
            this.drag.sx = pt.sx;
            this.drag.sy = pt.sy;
            this.offsetX += dx;
            this.offsetY += dy;
            this._clampView();
            this.invalidate();
          }
        }
        if (this.pointers.size !== 1) return;
        if (e.pointerType === 'touch') this._emitTelemetry(pt);
        else this._hover(pt.sx, pt.sy);
      });

      const end = (e) => {
        if (!this.pointers.has(e.pointerId)) return;
        this.pointers.delete(e.pointerId);
        if (this.pointers.size === 2) {
          this.pinch = pinchGeometry();
        } else if (this.pointers.size === 1) {
          this.pinch = null;
          // Kalan parmağı mevcut konumdan sürükle. Hareket dokunarak seçim sayılmaz.
          const [remaining] = this.pointers.values();
          this.drag = { ...remaining, moved: true };
        } else if (this.pointers.size === 0) {
          const d = this.drag;
          this.drag = null;
          this.pinch = null;
          if (d && !d.moved && e.type === 'pointerup') {
            const pt = this._localPoint(e);
            // Çift tıklama yakınlaştırmayla çakışmasın diye tek tıklama kısa süre ertelenir
            clearTimeout(this._clickTimer);
            this._clickTimer = setTimeout(() => this._click(pt.sx, pt.sy), e.pointerType === 'mouse' ? 230 : 0);
          }
        }
      };
      c.addEventListener('pointerup', end);
      c.addEventListener('pointercancel', end);
      c.addEventListener('lostpointercapture', end);

      c.addEventListener('pointerleave', (e) => {
        if (e.pointerType !== 'mouse') return;
        this.lastMouse = null;
        this.hoverDistrictIdx = -1;
        this.hoverProvince = null;
        this._emitTelemetry(null);
        this.invalidate();
      });

      c.addEventListener('dblclick', (e) => {
        clearTimeout(this._clickTimer);
        const pt = this._localPoint(e);
        this.zoomBy(e.shiftKey ? 1 / 1.75 : 1.75, pt.sx, pt.sy);
      });

      c.addEventListener('wheel', (e) => {
        e.preventDefault();
        const pt = this._localPoint(e);
        const factor = Math.pow(1.0018, -e.deltaY * (e.deltaMode === 1 ? 16 : 1));
        this.zoomBy(Math.max(0.5, Math.min(2, factor)), pt.sx, pt.sy);
      }, { passive: false });

      // Klavye: harita odaktayken ok tuşlarıyla kaydırma, Enter ile merkezdeki yeri seçme
      c.addEventListener('keydown', (e) => {
        if (e.ctrlKey || e.metaKey || e.altKey) return;
        const step = e.shiftKey ? 160 : 60;
        const moves = { ArrowLeft: [step, 0], ArrowRight: [-step, 0], ArrowUp: [0, step], ArrowDown: [0, -step] };
        if (moves[e.key]) {
          e.preventDefault();
          this.panBy(...moves[e.key]);
        } else if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          this._click(this.viewW / 2, this.viewH / 2);
        }
      });
    }

    // ---------------------------------------------------------------- dışa aktarma
    /** Seçili yeri veya genel görünümü lejantıyla PNG olarak döndürür. */
    exportViewPng(optsOrTitle, subtitleArg = '', footerArg = '') {
      const opts = typeof optsOrTitle === 'string'
        ? { title: optsOrTitle, subtitle: subtitleArg, footer: footerArg }
        : (optsOrTitle || {});
      const title = opts.title || 'Türkiye Etnik Haritası';
      const badge = opts.badge || '';
      const subtitle = opts.subtitle || '';
      const footer = opts.footer || '';
      const legendNote = opts.legendNote || '';
      const researchRecords = opts.researchRecords ?? [];
      const hasFilter = !!opts.hasFilter;
      const legendItems = Array.isArray(opts.legendItems) && opts.legendItems.length
        ? opts.legendItems
        : [...this.groups]
            .sort((a, b) => (this.meta.groupStats[String(b.id)]?.km2 || 0) - (this.meta.groupStats[String(a.id)]?.km2 || 0))
            .map((g) => {
              const st = this.meta.groupStats[String(g.id)] || { pct: 0, km2: 0 };
              return {
                id: g.id,
                name: g.name,
                color: this._groupColor(g),
                pct: st.pct,
                pctText: st.pct < 0.1 ? '<%0,1' : `%${st.pct.toFixed(1).replace('.', ',')}`,
                km2Text: `${Math.round(st.km2).toLocaleString('tr-TR')} km²`,
                selected: this.selectedGroups.has(g.id)
              };
            });

      const mult = 2;
      const dark = this.theme === 'dark';
      const padX = 24;

      // Dar mobil ekranlarda da okunaklı ve dengeli bir poster boyutu üret
      const wideEnough = !this.activeProvince && this.viewW >= 960;
      const mw = wideEnough ? this.viewW : 1120;
      const mh = wideEnough ? this.viewH : 620;
      let ex = this.offsetX;
      let ey = this.offsetY;
      let es = this.scale;
      let eFit = this.fitScale;
      const focusPath = this._selectedPath();
      if (this.activeProvince) {
        const k = this.activeDistrict;
        let [x0, y0, x1, y1] = this.activeProvince.bb;
        if (k !== null) {
          ({ x0, y0, x1, y1 } = polygonBounds([this.vdata.districtShapes[k]]));
        }
        es = Math.min((mw - 128) / (x1 - x0), (mh - 112) / (y1 - y0));
        ex = (mw - (x0 + x1) * es) / 2;
        ey = (mh - (y0 + y1) * es) / 2;
        eFit = Math.min((mw - 48) / this.mapW, (mh - 56) / this.mapH);
      } else if (!wideEnough) {
        const cx = (this.viewW / 2 - this.offsetX) / this.scale;
        const cy = (this.viewH / 2 - this.offsetY) / this.scale;
        const rel = this.fitScale > 0 ? this.scale / this.fitScale : 1;
        eFit = Math.max(0.2, Math.min((mw - 48) / this.mapW, (mh - 56) / this.mapH));
        es = eFit * Math.max(1, rel);
        ex = mw / 2 - cx * es;
        ey = mh / 2 - cy * es;
        const { x0, y0, x1, y1 } = this.extent;
        const clamp = (off, view, a, b) => {
          const lo = view - b * es;
          const hi = -a * es;
          return lo > hi ? (lo + hi) / 2 : Math.min(hi, Math.max(lo, off));
        };
        ex = clamp(ex, mw, x0, x1);
        ey = clamp(ey, mh, y0, y1);
      }

      const cols = 3;
      const rows = Math.ceil(legendItems.length / cols);
      const headerH = 74;
      const legendTopPad = 36;
      const rowH = 30;
      const legendH = legendTopPad + rows * rowH + 16;
      const footerLines = footer ? footer.split('\n') : [];
      const footerH = Math.max(46, 18 + footerLines.length * 16);

      const bgSurface = dark ? '#141921' : '#FBF8F2';
      const bgSubtle = dark ? '#1D2430' : '#EAE3D5';
      const inkPrimary = dark ? '#F2EDE4' : '#1B1815';
      const inkSecondary = dark ? '#B7AFA3' : '#534D46';
      const inkMuted = dark ? '#A39A8F' : '#7C746B';
      const accent = dark ? '#E06062' : '#9E2A2B';
      const accentSoft = dark ? 'rgba(224, 96, 98, 0.16)' : 'rgba(158, 42, 43, 0.10)';
      const accentBorder = dark ? 'rgba(224, 96, 98, 0.42)' : 'rgba(158, 42, 43, 0.34)';
      const hairline = dark ? 'rgba(242, 237, 228, 0.12)' : 'rgba(27, 24, 21, 0.12)';

      const canvas = document.createElement('canvas');
      const ctx = canvas.getContext('2d');
      const researchLines = [];
      let researchY = 24;
      const addResearchText = (text, font, color, lineHeight) => {
        ctx.font = font;
        for (const line of wrapCanvasText(ctx, text, mw - padX * 2)) {
          researchLines.push({ line, font, color, y: researchY });
          researchY += lineHeight;
        }
      };
      if (researchRecords.length) {
        addResearchText('ARAŞTIRMA KAYITLARI', `700 11px ${FONT_SANS}`, accent, 24);
        for (const record of researchRecords) {
          if (record.label) addResearchText(record.label, `700 13px ${FONT_SANS}`, inkPrimary, 20);
          for (const paragraph of record.paragraphs) addResearchText(paragraph, `500 13px ${FONT_SANS}`, inkPrimary, 19);
          for (const [index, source] of record.sources.entries()) {
            addResearchText(`Kaynak ${index + 1} · ${source}`, `500 11.5px ${FONT_SANS}`, inkSecondary, 17);
          }
          researchY += 13;
        }
      }
      const researchH = researchLines.length ? researchY : 0;
      const totalH = headerH + mh + legendH + researchH + footerH;
      canvas.width = mw * mult;
      canvas.height = totalH * mult;
      ctx.scale(mult, mult);

      // 1. Üst Başlık
      ctx.fillStyle = bgSurface;
      ctx.fillRect(0, 0, mw, headerH);
      ctx.fillStyle = inkPrimary;
      ctx.font = `700 22px ${FONT_SERIF}`;
      ctx.textBaseline = 'alphabetic';
      ctx.textAlign = 'left';
      ctx.fillText(title, padX, 34);
      const titleW = ctx.measureText(title).width;

      if (badge) {
        ctx.font = `700 9.5px ${FONT_SANS}`;
        const bw = ctx.measureText(badge).width + 14;
        const bx = padX + titleW + 10;
        ctx.fillStyle = accentSoft;
        ctx.strokeStyle = accentBorder;
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.roundRect(bx, 18, bw, 19, 9.5);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = accent;
        ctx.textBaseline = 'middle';
        ctx.fillText(badge, bx + 7, 27.5);
        ctx.textBaseline = 'alphabetic';
      }

      ctx.fillStyle = inkSecondary;
      ctx.font = `600 12.5px ${FONT_SANS}`;
      ctx.fillText(subtitle, padX, 57, mw - padX * 2 - 320);

      ctx.textAlign = 'right';
      ctx.fillStyle = inkMuted;
      ctx.font = `600 11px ${FONT_SANS}`;
      ctx.fillText('Etkileşimli atlas · 15 grup · 81 il · 973 ilçe', mw - padX, 31);
      ctx.font = `500 10.5px ${FONT_MONO}`;
      ctx.fillText('github.com/ataberkcemunal/turkiye-etnik-haritasi', mw - padX, 53);
      ctx.textAlign = 'left';

      ctx.fillStyle = hairline;
      ctx.fillRect(0, headerH - 1, mw, 1);

      // 2. Harita Sahnesi
      ctx.save();
      ctx.translate(0, headerH);
      ctx.beginPath();
      ctx.rect(0, 0, mw, mh);
      ctx.clip();
      const activeSet = this.selectedGroups.size ? this.selectedGroups : null;
      this._render(ctx, ex, ey, es, mw, mh, performance.now(), { isExport: true, fitScale: eFit, focusPath, activeSet });
      ctx.restore();

      // 3. Sıralı 15 Gruplu Harita Lejantı
      const ly = headerH + mh;
      ctx.fillStyle = bgSurface;
      ctx.fillRect(0, ly, mw, legendH);
      ctx.fillStyle = hairline;
      ctx.fillRect(0, ly, mw, 1);

      ctx.font = `700 10.5px ${FONT_SANS}`;
      ctx.fillStyle = accent;
      ctx.fillText('HARİTA LEJANTI', padX, ly + 22);
      const lhW = ctx.measureText('HARİTA LEJANTI').width;
      ctx.font = `600 10.5px ${FONT_SANS}`;
      ctx.fillStyle = inkMuted;
      ctx.fillText(` · ${legendItems.length} grup (büyükten küçüğe alan payı)`, padX + lhW, ly + 22);

      if (legendNote) {
        ctx.textAlign = 'right';
        ctx.font = `500 10.5px ${FONT_SANS}`;
        ctx.fillStyle = inkMuted;
        ctx.fillText(legendNote, mw - padX, ly + 22);
        ctx.textAlign = 'left';
      }

      const colGap = 22;
      const colW = (mw - padX * 2 - colGap * (cols - 1)) / cols;
      const maxPct = Math.max(...legendItems.map((it) => it.pct || 0), 1);

      legendItems.forEach((it, idx) => {
        const col = Math.floor(idx / rows);
        const row = idx % rows;
        const x = padX + col * (colW + colGap);
        const y = ly + legendTopPad + row * rowH;

        ctx.save();
        if (hasFilter && it.selected) {
          ctx.fillStyle = accentSoft;
          ctx.strokeStyle = accentBorder;
          ctx.lineWidth = 1;
          ctx.beginPath();
          ctx.roundRect(x - 6, y - 2, colW + 12, rowH - 3, 6);
          ctx.fill();
          ctx.stroke();
        } else if (hasFilter) {
          ctx.globalAlpha = 0.4;
        }

        // Renk karesi
        const sw = 13;
        ctx.fillStyle = it.color;
        ctx.beginPath();
        ctx.roundRect(x, y + 4, sw, sw, 3.5);
        ctx.fill();
        ctx.strokeStyle = dark ? 'rgba(255,255,255,0.3)' : 'rgba(0,0,0,0.24)';
        ctx.lineWidth = 0.9;
        ctx.stroke();

        // Grup adı ve sağda yüzde + km²
        const textX = x + sw + 8;
        const statText = `${it.pctText} · ${it.km2Text}`;
        ctx.font = `500 10px ${FONT_MONO}`;
        const statW = ctx.measureText(statText).width;
        ctx.fillStyle = inkMuted;
        ctx.textAlign = 'right';
        ctx.fillText(statText, x + colW, y + 13);

        ctx.textAlign = 'left';
        ctx.font = `${it.selected || !hasFilter ? 600 : 500} 11.5px ${FONT_SANS}`;
        ctx.fillStyle = inkPrimary;
        const maxNameW = Math.max(40, colW - sw - 14 - statW);
        let label = it.name;
        while (label.length > 3 && ctx.measureText(label).width > maxNameW) {
          label = label.slice(0, -2) + '…';
        }
        ctx.fillText(label, textX, y + 13.5);

        // Orantılı alan çubuğu
        const trackW = colW - sw - 8;
        const barY = y + 19;
        ctx.fillStyle = bgSubtle;
        ctx.beginPath();
        ctx.roundRect(textX, barY, trackW, 3, 1.5);
        ctx.fill();
        const fillW = it.pct > 0 ? Math.max(3, (it.pct / maxPct) * trackW) : 0;
        if (fillW > 0) {
          ctx.fillStyle = it.color;
          ctx.beginPath();
          ctx.roundRect(textX, barY, fillW, 3, 1.5);
          ctx.fill();
        }
        ctx.restore();
      });

      // 4. Seçili yerin araştırma kayıtları
      const ry = ly + legendH;
      if (researchH) {
        ctx.fillStyle = bgSurface;
        ctx.fillRect(0, ry, mw, researchH);
        ctx.fillStyle = hairline;
        ctx.fillRect(0, ry, mw, 1);
        for (const { line, font, color, y } of researchLines) {
          ctx.font = font;
          ctx.fillStyle = color;
          ctx.fillText(line, padX, ry + y);
        }
      }

      // 5. Alt Kaynak & Lisans Şeridi
      const fy = ry + researchH;
      ctx.fillStyle = dark ? '#0E1217' : '#1B1815';
      ctx.fillRect(0, fy, mw, footerH);
      ctx.fillStyle = 'rgba(251, 248, 242, 0.9)';
      ctx.font = `500 10.5px ${FONT_SANS}`;
      ctx.textAlign = 'left';
      footerLines.forEach((line, i) => {
        let fsz = 10.5;
        ctx.font = `500 ${fsz}px ${FONT_SANS}`;
        while (fsz > 8 && ctx.measureText(line).width > mw - padX * 2) {
          fsz -= 0.5;
          ctx.font = `500 ${fsz}px ${FONT_SANS}`;
        }
        ctx.fillText(line, padX, fy + 19 + i * 16);
      });

      return new Promise((resolve) => canvas.toBlob(resolve, 'image/png'));
    }
  }

  window.AtlasMapEngine = AtlasMapEngine;
})();
