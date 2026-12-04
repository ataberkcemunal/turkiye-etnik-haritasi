// Türkiye Etnik Haritası — %100 Saf Vektörel Canvas Kartografi Motoru
// Hiçbir hazır harita görseli kullanmaz; tüm kıyı şeritleri, komşu ülkeler, göller,
// nehirler, rölyef, 16 etnik katman, koordinat ağı, ölçek çubuğu ve Türkçe yer adları
// doğrudan yüksek çözünürlüklü Path2D vektör geometrisi ile canlı çizilir.

(function () {
  'use strict';

  function decodeRleMask(rle, expectedLen) {
    const out = new Uint8Array(expectedLen);
    let pos = 0;
    let i = 0;
    const len = rle.length;
    while (i < len) {
      const code = rle.charCodeAt(i) - 97;
      i++;
      const start = i;
      while (i < len) {
        const ch = rle.charCodeAt(i);
        if (ch >= 97 && ch <= 113) break;
        i++;
      }
      const count = i === start ? 1 : parseInt(rle.slice(start, i), 36);
      out.fill(code, pos, pos + count);
      pos += count;
    }
    return out;
  }

  function mercY(lat) {
    const rad = (lat * Math.PI) / 180;
    return (Math.log(Math.tan(Math.PI / 4 + rad / 2)) * 180) / Math.PI;
  }

  function invMercY(my) {
    const rad = (my * Math.PI) / 180;
    return ((2 * Math.atan(Math.exp(rad)) - Math.PI / 2) * 180) / Math.PI;
  }

  // Harita kartografi renk temaları (Açık Arşiv Atlası ve Koyu Gece Atlası)
  const MAP_THEMES = {
    light: {
      seaTop: '#C4DAE1',
      seaBottom: '#A6C4CF',
      coastHalo: 'rgba(235, 245, 248, 0.52)',
      graticule: 'rgba(28, 52, 66, 0.11)',
      graticuleText: 'rgba(34, 58, 72, 0.65)',
      neighborFill: '#EAE4D7',
      neighborStroke: 'rgba(92, 84, 72, 0.42)',
      neighborBorder: 'rgba(110, 98, 82, 0.52)',
      turkeyDimFill: '#D6CFC1',
      turkeyBorder: 'rgba(30, 25, 21, 0.78)',
      lakeFill: '#B3CFD8',
      lakeStroke: 'rgba(54, 96, 114, 0.55)',
      riverStroke: 'rgba(58, 114, 146, 0.48)',
      provinceCasing: 'rgba(255, 252, 244, 0.42)',
      provinceBorder: 'rgba(24, 18, 15, 0.68)',
      districtBorderLow: 'rgba(26, 20, 16, 0.25)',
      districtBorderHigh: 'rgba(24, 18, 15, 0.44)',
      seaLabel: 'rgba(38, 76, 94, 0.54)',
      countryLabel: 'rgba(84, 76, 65, 0.68)',
      neighborCity: 'rgba(72, 66, 58, 0.78)',
      lakeLabel: 'rgba(34, 72, 92, 0.78)',
      cityText: '#1A1613',
      cityHalo: 'rgba(252, 249, 242, 0.88)',
      townText: '#231E1A',
      townHalo: 'rgba(252, 249, 242, 0.84)',
      frameBorder: 'rgba(27, 24, 21, 0.28)',
      scaleBg: 'rgba(251, 248, 242, 0.86)',
      scaleInk: '#1B1815'
    },
    dark: {
      seaTop: '#132433',
      seaBottom: '#0C1824',
      coastHalo: 'rgba(84, 152, 184, 0.16)',
      graticule: 'rgba(180, 212, 232, 0.08)',
      graticuleText: 'rgba(176, 200, 218, 0.55)',
      neighborFill: '#1B222C',
      neighborStroke: 'rgba(145, 160, 178, 0.24)',
      neighborBorder: 'rgba(155, 170, 188, 0.34)',
      turkeyDimFill: '#252E3A',
      turkeyBorder: 'rgba(242, 236, 224, 0.64)',
      lakeFill: '#112230',
      lakeStroke: 'rgba(98, 154, 184, 0.48)',
      riverStroke: 'rgba(122, 184, 218, 0.38)',
      provinceCasing: 'rgba(10, 14, 20, 0.55)',
      provinceBorder: 'rgba(248, 242, 232, 0.62)',
      districtBorderLow: 'rgba(248, 242, 232, 0.22)',
      districtBorderHigh: 'rgba(248, 242, 232, 0.38)',
      seaLabel: 'rgba(138, 182, 206, 0.38)',
      countryLabel: 'rgba(186, 196, 210, 0.44)',
      neighborCity: 'rgba(180, 190, 204, 0.62)',
      lakeLabel: 'rgba(146, 194, 218, 0.72)',
      cityText: '#F6F2EA',
      cityHalo: 'rgba(12, 16, 22, 0.86)',
      townText: '#EAE3D6',
      townHalo: 'rgba(12, 16, 22, 0.82)',
      frameBorder: 'rgba(242, 237, 228, 0.18)',
      scaleBg: 'rgba(18, 24, 32, 0.82)',
      scaleInk: '#F2EDE4'
    }
  };

  class AtlasMapEngine {
    constructor(options) {
      this.canvas = options.canvas;
      this.ctx = this.canvas.getContext('2d');
      this.stage = options.stage;
      this.loupeCanvas = options.loupeCanvas;
      this.loupeCtx = this.loupeCanvas.getContext('2d');
      this.loupeEl = options.loupeEl;
      this.loupeTag = options.loupeTag;

      this.meta = window.MAP_META;
      this.vdata = window.VECTOR_MAP_DATA;
      this.mapW = this.meta.width;
      this.mapH = this.meta.height;
      this.groups = window.ETHNIC_GROUPS;
      this.groupById = new Map(this.groups.map((g) => [g.id, g]));

      // Decode lightweight lookup mask for instant hover/click/province sampling
      this.mask = decodeRleMask(window.MAP_MASK_RLE, this.mapW * this.mapH);

      // Build cached Path2D objects for blazing-fast 60fps pure vector rendering
      this._buildVectorPaths();

      // Project all 81 provinces into exact map coordinates
      this.provinces = window.TURKEY_PROVINCES.map((p) => {
        const pt = this.latLonToMap(p.lat, p.lon);
        return { ...p, x: pt.x, y: pt.y };
      });

      this.majorProvinces = new Set([
        'Ankara', 'İstanbul', 'İzmir', 'Bursa', 'Antalya', 'Adana', 'Konya', 'Gaziantep',
        'Şanlıurfa', 'Diyarbakır', 'Van', 'Erzurum', 'Trabzon', 'Samsun', 'Kayseri',
        'Sivas', 'Edirne', 'Mardin', 'Tunceli', 'Artvin', 'Hatay', 'Hakkâri', 'Muğla',
        'Rize', 'Malatya', 'Kars', 'Eskişehir', 'Mersin', 'Zonguldak', 'Çanakkale'
      ]);

      // View transform: screenX = offsetX + mapX * scale
      this.scale = 1;
      this.fitScale = 1;
      this.minScale = 0.5;
      this.maxScale = 12;
      this.offsetX = 0;
      this.offsetY = 0;

      // Visualization & layer state
      this.theme = document.documentElement.getAttribute('data-theme') === 'dark' ? 'dark' : 'light';
      this.selectedGroups = new Set();
      this.hoverGroupId = null;
      this.mode = 'highlight'; // 'highlight' | 'beacon' | 'original'
      this.showPins = false;
      this.loupeActive = false;
      this.layers = {
        provinces: true,
        districts: true,
        rivers: true,
        graticule: true,
        labels: true
      };
      this.activeProvince = null;
      this.hoverProvince = null;

      // Interaction state
      this.isDragging = false;
      this.dragMoved = false;
      this.dragStartX = 0;
      this.dragStartY = 0;
      this.dragOriginOffsetX = 0;
      this.dragOriginOffsetY = 0;
      this.lastMouse = null;
      this.pinchDist = 0;
      this.flight = null;
      this.isReady = true;

      // Callbacks
      this.onTelemetry = options.onTelemetry || (() => {});
      this.onMapClick = options.onMapClick || (() => {});
      this.onProvinceClick = options.onProvinceClick || (() => {});
      this.onReady = options.onReady || (() => {});

      this._bindEvents();
      this.resize(true);
      this.onReady();
      this._startLoop();
    }

    _buildVectorPaths() {
      const vd = this.vdata;
      this.paths = {
        turkeyLand: new Path2D(vd.turkeyLand),
        provinceBorders: new Path2D(vd.provinceBorders),
        districtBorders: new Path2D(vd.districtBorders),
        inlandLakes: new Path2D(vd.inlandLakes),
        extraLakes: vd.extraLakes.map((d) => new Path2D(d)),
        foreignLakes: vd.foreignLakes.map((d) => new Path2D(d)),
        neighbors: vd.neighbors.map((n) => ({ id: n.id, path: new Path2D(n.d) })),
        neighborBorders: vd.neighborBorders.map((d) => new Path2D(d)),
        rivers: vd.rivers.map((r) => ({ name: r.name, path: new Path2D(r.d) })),
        groups: new Map()
      };

      for (let cid = 1; cid <= 16; cid++) {
        const d = vd.groups[String(cid)];
        if (d) {
          this.paths.groups.set(cid, new Path2D(d));
        }
      }
    }

    latLonToMap(lat, lon) {
      const { ax, bx, cy, dy } = this.meta.proj;
      return {
        x: ax * lon + bx,
        y: cy * mercY(lat) + dy
      };
    }

    mapToLatLon(x, y) {
      const { ax, bx, cy, dy } = this.meta.proj;
      const lon = (x - bx) / ax;
      const my = (y - dy) / cy;
      return { lat: invMercY(my), lon };
    }

    setTheme(theme) {
      this.theme = theme === 'dark' ? 'dark' : 'light';
    }

    setLayer(name, visible) {
      if (Object.prototype.hasOwnProperty.call(this.layers, name)) {
        this.layers[name] = !!visible;
      }
    }

    setSelectedGroups(groupSet) {
      this.selectedGroups = new Set(groupSet);
    }

    setHoverGroup(groupId) {
      this.hoverGroupId = groupId;
    }

    setMode(mode) {
      this.mode = mode;
    }

    setShowPins(show) {
      this.showPins = !!show;
    }

    setActiveProvince(prov) {
      this.activeProvince = prov || null;
    }

    setLoupeActive(active) {
      this.loupeActive = !!active;
      this.canvas.classList.toggle('loupe-active', this.loupeActive);
      if (!this.loupeActive) {
        this.loupeEl.classList.add('hidden');
      } else if (this.lastMouse) {
        this._updateLoupe(this.lastMouse.sx, this.lastMouse.sy);
      }
    }

    _getActiveFilterSet() {
      if (this.mode === 'original') return null;
      if (this.selectedGroups.size > 0) {
        if (this.hoverGroupId && !this.selectedGroups.has(this.hoverGroupId)) {
          const union = new Set(this.selectedGroups);
          union.add(this.hoverGroupId);
          return union;
        }
        return this.selectedGroups;
      }
      if (this.hoverGroupId) {
        return new Set([this.hoverGroupId]);
      }
      return null;
    }

    resize(resetFit = false) {
      const rect = this.stage.getBoundingClientRect();
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const cw = Math.max(1, Math.round(rect.width));
      const ch = Math.max(1, Math.round(rect.height));

      const wasAtFit =
        this._initializedView &&
        this.fitScale > 0 &&
        Math.abs(this.scale - this.fitScale) / this.fitScale < 0.08 &&
        !this.flight;

      this.viewW = cw;
      this.viewH = ch;
      this.dpr = dpr;
      this.canvas.width = Math.round(cw * dpr);
      this.canvas.height = Math.round(ch * dpr);

      const padX = Math.min(34, cw * 0.028);
      const padY = Math.min(74, ch * 0.105);
      const fitScale = Math.min((cw - padX * 2) / this.mapW, (ch - padY * 2) / this.mapH);
      this.fitScale = Math.max(0.25, fitScale);
      this.minScale = this.fitScale * 0.85;
      this.maxScale = Math.max(10, this.fitScale * 12);

      if (resetFit || !this._initializedView || wasAtFit) {
        this._initializedView = true;
        this.scale = this.fitScale;
        this.offsetX = (cw - this.mapW * this.scale) / 2;
        this.offsetY = (ch - this.mapH * this.scale) / 2 - 10;
        this._emitTelemetry(null);
      } else {
        this._clampView();
      }
    }

    resetView(animate = true) {
      const targetScale = this.fitScale;
      const targetX = (this.viewW - this.mapW * targetScale) / 2;
      const targetY = (this.viewH - this.mapH * targetScale) / 2 - 10;
      if (animate) {
        this._animateTo(targetX, targetY, targetScale, 420);
      } else {
        this.flight = null;
        this.scale = targetScale;
        this.offsetX = targetX;
        this.offsetY = targetY;
      }
    }

    flyTo(mapX, mapY, relativeZoom = 3.0) {
      const targetScale = Math.min(this.maxScale, Math.max(this.fitScale, this.fitScale * relativeZoom));
      const targetX = this.viewW / 2 - mapX * targetScale;
      const targetY = this.viewH / 2 - mapY * targetScale - 10;
      this._animateTo(targetX, targetY, targetScale, 560);
    }

    zoomBy(factor, anchorScreenX = this.viewW / 2, anchorScreenY = this.viewH / 2) {
      this.flight = null;
      const nextScale = Math.min(this.maxScale, Math.max(this.minScale, this.scale * factor));
      const ratio = nextScale / this.scale;
      this.offsetX = anchorScreenX - (anchorScreenX - this.offsetX) * ratio;
      this.offsetY = anchorScreenY - (anchorScreenY - this.offsetY) * ratio;
      this.scale = nextScale;
      this._clampView();
      this._emitTelemetry(this.lastMouse);
    }

    _animateTo(targetX, targetY, targetScale, duration = 500) {
      this.flight = {
        startTime: performance.now(),
        duration,
        sx0: this.offsetX,
        sy0: this.offsetY,
        sc0: this.scale,
        sx1: targetX,
        sy1: targetY,
        sc1: targetScale
      };
    }

    _clampView() {
      const mapScreenW = this.mapW * this.scale;
      const mapScreenH = this.mapH * this.scale;
      const marginX = Math.min(this.viewW * 0.65, mapScreenW * 0.45);
      const marginY = Math.min(this.viewH * 0.65, mapScreenH * 0.45);

      if (mapScreenW < this.viewW) {
        const minX = -mapScreenW * 0.25;
        const maxX = this.viewW - mapScreenW * 0.75;
        this.offsetX = Math.max(minX, Math.min(maxX, this.offsetX));
      } else {
        this.offsetX = Math.max(this.viewW - mapScreenW - marginX * 0.3, Math.min(marginX * 0.3, this.offsetX));
      }

      if (mapScreenH < this.viewH) {
        const minY = -mapScreenH * 0.25;
        const maxY = this.viewH - mapScreenH * 0.75;
        this.offsetY = Math.max(minY, Math.min(maxY, this.offsetY));
      } else {
        this.offsetY = Math.max(this.viewH - mapScreenH - marginY * 0.3, Math.min(marginY * 0.3, this.offsetY));
      }
    }

    screenToMap(sx, sy) {
      return {
        x: (sx - this.offsetX) / this.scale,
        y: (sy - this.offsetY) / this.scale
      };
    }

    mapToScreen(mx, my) {
      return {
        x: this.offsetX + mx * this.scale,
        y: this.offsetY + my * this.scale
      };
    }

    getClassAt(mx, my) {
      const ix = Math.floor(mx);
      const iy = Math.floor(my);
      if (ix < 0 || ix >= this.mapW || iy < 0 || iy >= this.mapH) return 0;
      return this.mask[iy * this.mapW + ix];
    }

    getNearestProvince(mx, my) {
      let best = null;
      let bestD2 = Infinity;
      for (const p of this.provinces) {
        const dx = p.x - mx;
        const dy = p.y - my;
        const d2 = dx * dx + dy * dy;
        if (d2 < bestD2) {
          bestD2 = d2;
          best = p;
        }
      }
      return { province: best, distPx: Math.sqrt(bestD2) };
    }

    sampleRegionComposition(cx, cy, radiusPx = 34) {
      const counts = new Uint32Array(17);
      let total = 0;
      const r2 = radiusPx * radiusPx;
      const x0 = Math.max(0, Math.floor(cx - radiusPx));
      const x1 = Math.min(this.mapW - 1, Math.ceil(cx + radiusPx));
      const y0 = Math.max(0, Math.floor(cy - radiusPx));
      const y1 = Math.min(this.mapH - 1, Math.ceil(cy + radiusPx));

      for (let y = y0; y <= y1; y++) {
        const dy = y - cy;
        const rowOffset = y * this.mapW;
        for (let x = x0; x <= x1; x++) {
          const dx = x - cx;
          if (dx * dx + dy * dy <= r2) {
            const c = this.mask[rowOffset + x];
            if (c > 0) {
              counts[c]++;
              total++;
            }
          }
        }
      }

      const items = [];
      if (total > 0) {
        for (let id = 1; id <= 16; id++) {
          if (counts[id] > 0) {
            const pct = (counts[id] / total) * 100;
            if (pct >= 0.35 || counts[id] >= 4) {
              items.push({ id, group: this.groupById.get(id), px: counts[id], pct });
            }
          }
        }
        items.sort((a, b) => b.px - a.px);
      }
      return { total, items };
    }

    _hitTestProvincePin(sx, sy) {
      const candidates = this.showPins || this.layers.labels ? this.provinces : this.activeProvince ? [this.activeProvince] : [];
      let best = null;
      let bestD = 13;
      for (const p of candidates) {
        if (!p) continue;
        const pt = this.mapToScreen(p.x, p.y);
        const d = Math.hypot(pt.x - sx, pt.y - sy);
        if (d < bestD) {
          bestD = d;
          best = p;
        }
      }
      return best;
    }

    getNearestDistrict(mx, my) {
      const list = this.vdata.districts || [];
      let best = null;
      let bestD2 = Infinity;
      for (const d of list) {
        const dx = d.x - mx;
        const dy = d.y - my;
        const d2 = dx * dx + dy * dy;
        if (d2 < bestD2) {
          bestD2 = d2;
          best = d;
        }
      }
      return { district: best, distPx: Math.sqrt(bestD2) };
    }

    _emitTelemetry(mouseObj) {
      const zoomPct = Math.round((this.scale / this.fitScale) * 100);
      if (!mouseObj) {
        this.onTelemetry({
          insideMap: false,
          group: null,
          nearestProvince: null,
          nearestDistrict: null,
          lat: 39.0,
          lon: 35.2,
          zoomPct
        });
        return;
      }

      const mp = this.screenToMap(mouseObj.sx, mouseObj.sy);
      const inBounds = mp.x >= 0 && mp.x < this.mapW && mp.y >= 0 && mp.y < this.mapH;
      const cls = inBounds ? this.getClassAt(mp.x, mp.y) : 0;
      const group = cls > 0 ? this.groupById.get(cls) : null;
      const ll = this.mapToLatLon(mp.x, mp.y);
      const near = this.getNearestProvince(mp.x, mp.y);
      const nearDist = cls > 0 ? this.getNearestDistrict(mp.x, mp.y) : { district: null, distPx: 999 };

      this.onTelemetry({
        insideMap: inBounds,
        group,
        nearestProvince: near.distPx < 70 ? near.province : null,
        nearestDistrict: nearDist.distPx < 32 ? nearDist.district : null,
        lat: ll.lat,
        lon: ll.lon,
        zoomPct
      });
    }

    // ========================================================================
    // Saf Vektörel Harita Çizim Motoru (Hem Ana Tuval, Hem Büyüteç, Hem PNG!)
    // ========================================================================
    _renderVectorMap(ctx, offsetX, offsetY, scale, viewW, viewH, now, opts = {}) {
      const pal = MAP_THEMES[opts.theme || this.theme];
      const activeSet = opts.activeSet !== undefined ? opts.activeSet : this._getActiveFilterSet();
      const relZoom = scale / this.fitScale;
      const isLoupe = !!opts.isLoupe;
      const isExport = !!opts.isExport;

      const mx0 = offsetX;
      const my0 = offsetY;
      const mw = this.mapW * scale;
      const mh = this.mapH * scale;

      // 1. Tam ekran (full-bleed) deniz batimetri gradyanı
      ctx.save();
      if (isExport) {
        ctx.beginPath();
        ctx.rect(mx0, my0, mw, mh);
        ctx.clip();
      }
      const gradTop = isExport ? my0 : 0;
      const gradBot = isExport ? my0 + mh : viewH;
      const seaGrad = ctx.createLinearGradient(0, gradTop, 0, gradBot);
      seaGrad.addColorStop(0, pal.seaTop);
      seaGrad.addColorStop(1, pal.seaBottom);
      ctx.fillStyle = seaGrad;
      ctx.fillRect(0, 0, viewW, viewH);

      // Harita koordinat uzayına geç (0..1024, 0..430)
      ctx.save();
      ctx.translate(offsetX, offsetY);
      ctx.scale(scale, scale);

      // 4. Enlem / Boylam Koordinat Ağı (Graticule — tüm görünümü kesintisiz kaplar)
      if (this.layers.graticule) {
        ctx.save();
        ctx.strokeStyle = pal.graticule;
        ctx.lineWidth = 0.75 / scale;
        ctx.beginPath();
        for (let lon = 20; lon <= 50; lon += 2) {
          const x = this.latLonToMap(39, lon).x;
          ctx.moveTo(x, -400);
          ctx.lineTo(x, this.mapH + 400);
        }
        for (let lat = 32; lat <= 46; lat += 2) {
          const y = this.latLonToMap(lat, 35).y;
          ctx.moveTo(-400, y);
          ctx.lineTo(this.mapW + 400, y);
        }
        ctx.stroke();
        ctx.restore();
      }

      // 5. Komşu Ülkeler, Kıbrıs ve Ege Adaları + Kıyı Batimetri Halesi
      ctx.save();
      ctx.lineJoin = 'round';
      ctx.lineCap = 'round';
      for (const n of this.paths.neighbors) {
        ctx.strokeStyle = pal.coastHalo;
        ctx.lineWidth = 5 / Math.sqrt(scale);
        ctx.stroke(n.path);
      }
      ctx.fillStyle = pal.neighborFill;
      ctx.strokeStyle = pal.neighborStroke;
      ctx.lineWidth = 0.85 / scale;
      for (const n of this.paths.neighbors) {
        ctx.fill(n.path);
        ctx.stroke(n.path);
      }

      // Yabancı göller (Urmiye, Sevan)
      ctx.fillStyle = pal.lakeFill;
      ctx.strokeStyle = pal.lakeStroke;
      ctx.lineWidth = 0.65 / scale;
      for (const fl of this.paths.foreignLakes) {
        ctx.fill(fl);
        ctx.stroke(fl);
      }

      // Komşu ülkeler arası kesikli uluslararası sınırlar
      ctx.strokeStyle = pal.neighborBorder;
      ctx.lineWidth = 1.0 / scale;
      ctx.setLineDash([4 / scale, 3 / scale]);
      for (const b of this.paths.neighborBorders) {
        ctx.stroke(b);
      }
      ctx.setLineDash([]);
      ctx.restore();

      // 6. Türkiye Kıyı Batimetri Halesi ve İnce Yükselti Gölgesi
      ctx.save();
      ctx.strokeStyle = pal.coastHalo;
      ctx.lineWidth = 7.5 / Math.sqrt(scale);
      ctx.lineJoin = 'round';
      ctx.stroke(this.paths.turkeyLand);
      ctx.restore();

      // 7. TÜRKİYE 16 ETNİK GRUP VEKTÖR POLİGONLARI (Türkiye sınırına kesin kırpılmış)
      ctx.save();
      ctx.clip(this.paths.turkeyLand, 'evenodd');

      if (!activeSet) {
        // Tam görünüm: Tabanı Türk halkları rengiyle sıfır boşluklu doldur, 2..16'yı üstüne çiz
        const turk = this.groupById.get(1);
        ctx.fillStyle = turk ? turk.color : '#DC1A22';
        ctx.fill(this.paths.turkeyLand, 'evenodd');

        for (let cid = 2; cid <= 16; cid++) {
          const p = this.paths.groups.get(cid);
          const g = this.groupById.get(cid);
          if (!p || !g) continue;
          ctx.fillStyle = g.color;
          ctx.fill(p, 'evenodd');
          // Küçük yerleşim adacıkları her yakınlaştırmada net seçilsin diye çok ince eşleşen kontur
          if (cid >= 5) {
            ctx.strokeStyle = g.color;
            ctx.lineWidth = 0.35 / Math.sqrt(scale);
            ctx.stroke(p);
          }
        }
      } else {
        // Filtrelenmiş görünüm: Türkiye tabanı arşiv taşı/arduvaz tonunda, seçili gruplar canlı!
        ctx.fillStyle = pal.turkeyDimFill;
        ctx.fill(this.paths.turkeyLand, 'evenodd');

        // Seçili olmayan grupların çok silik sınır dokusu (bağlam koruması)
        ctx.strokeStyle = this.theme === 'dark' ? 'rgba(255,255,255,0.05)' : 'rgba(28,24,20,0.06)';
        ctx.lineWidth = 0.5 / scale;
        for (let cid = 2; cid <= 8; cid++) {
          if (activeSet.has(cid)) continue;
          const p = this.paths.groups.get(cid);
          if (p) ctx.stroke(p);
        }

        // Seçili grupları canlı ve keskin kenarlı çiz
        const sortedIds = Array.from(activeSet).sort((a, b) => a - b);
        for (const cid of sortedIds) {
          const p = this.paths.groups.get(cid);
          const g = this.groupById.get(cid);
          if (!p || !g) continue;
          ctx.fillStyle = g.color;
          ctx.fill(p, 'evenodd');
          ctx.strokeStyle = this.theme === 'dark' ? 'rgba(255,252,244,0.42)' : 'rgba(24,20,16,0.38)';
          ctx.lineWidth = (cid >= 9 ? 0.85 : 0.55) / scale;
          ctx.stroke(p);
        }
      }

      // 8. 973 İlçe Sınırları (İnce, yaklaştıkça netleşen idari ağ)
      if (this.layers.districts) {
        ctx.save();
        ctx.lineJoin = 'round';
        ctx.strokeStyle = relZoom >= 1.65 || isLoupe || isExport ? pal.districtBorderHigh : pal.districtBorderLow;
        ctx.lineWidth = (relZoom >= 2.0 ? 0.78 : 0.56) / scale;
        ctx.stroke(this.paths.districtBorders);
        ctx.restore();
      }

      // 9. 81 İl Sınırları (Çift konturlu, tüm renkler üzerinde net ayrışan il sınırları)
      if (this.layers.provinces) {
        ctx.save();
        ctx.lineJoin = 'round';
        ctx.strokeStyle = pal.provinceCasing;
        ctx.lineWidth = 2.0 / scale;
        ctx.stroke(this.paths.provinceBorders);

        ctx.strokeStyle = pal.provinceBorder;
        ctx.lineWidth = 1.15 / scale;
        ctx.stroke(this.paths.provinceBorders);
        ctx.restore();
      }

      // 10. Türkiye Ana Akarsuları (Nehirler Katmanı)
      if (this.layers.rivers) {
        ctx.save();
        ctx.strokeStyle = pal.riverStroke;
        ctx.lineCap = 'round';
        ctx.lineJoin = 'round';
        ctx.lineWidth = Math.max(0.75, 1.35 / Math.sqrt(scale));
        for (const r of this.paths.rivers) {
          ctx.stroke(r.path);
        }
        ctx.restore();
      }

      // 11. İç Göller ve Barajlar (İdari sınırların üzerinde, temiz su yüzeyi)
      ctx.save();
      ctx.fillStyle = pal.lakeFill;
      ctx.strokeStyle = pal.lakeStroke;
      ctx.lineWidth = 0.7 / scale;
      ctx.fill(this.paths.inlandLakes, 'evenodd');
      ctx.stroke(this.paths.inlandLakes);
      for (const el of this.paths.extraLakes) {
        ctx.fill(el);
        ctx.stroke(el);
      }
      ctx.restore();

      ctx.restore(); // Türkiye clip sonu

      // 11. Türkiye Ana Kıyı ve Sınır Konturu
      ctx.save();
      ctx.strokeStyle = pal.turkeyBorder;
      ctx.lineWidth = 1.15 / scale;
      ctx.lineJoin = 'round';
      ctx.stroke(this.paths.turkeyLand);
      ctx.restore();

      ctx.restore(); // Map-space transform sonu

      // ======================================================================
      // 12. EKRAN UZAYI KATMANLARI (Keskin Türkçe Tipografi, Halka İşaretleri, Ölçek)
      // ======================================================================
      const toScreen = (mx, my) => ({ x: offsetX + mx * scale, y: offsetY + my * scale });

      // Koordinat kenar dereceleri (tam ekran görünüm kenarlarında temiz etiketler)
      if (this.layers.graticule && !isLoupe) {
        ctx.save();
        ctx.font = '500 9.5px "JetBrains Mono", monospace';
        const topY = isExport ? my0 + 5 : 6;
        const leftX = isExport ? mx0 + 6 : 6;
        const maxX = isExport ? mx0 + mw - 24 : viewW - 68;
        const maxY = isExport ? my0 + mh - 24 : viewH - 122;

        ctx.textAlign = 'center';
        ctx.textBaseline = 'top';
        for (let lon = 22; lon <= 48; lon += 2) {
          const sx = offsetX + this.latLonToMap(39, lon).x * scale;
          if (sx > leftX + 36 && sx < maxX) {
            ctx.fillStyle = pal.graticuleText;
            ctx.fillText(`${lon}°D`, sx, topY);
          }
        }
        ctx.textAlign = 'left';
        ctx.textBaseline = 'middle';
        for (let lat = 34; lat <= 44; lat += 2) {
          const sy = offsetY + this.latLonToMap(lat, 35).y * scale;
          if (sy > topY + 26 && sy < maxY) {
            ctx.fillStyle = pal.graticuleText;
            ctx.fillText(`${lat}°K`, leftX, sy);
          }
        }
        ctx.restore();
      }

      // Küme Odak / Nadir Topluluk Parlak Halka İşaretçileri
      if (activeSet && this.mode !== 'original' && !isLoupe) {
        const pulse = isExport ? 0.5 : 0.5 + 0.5 * Math.sin(now * 0.0042);
        activeSet.forEach((cid) => {
          const stats = this.meta.groupStats[String(cid)];
          if (!stats || !stats.clusters) return;
          const shouldBeacon = this.mode === 'beacon' ? stats.pct < 20 : stats.pct < 1.2;
          if (!shouldBeacon) return;
          const group = this.groupById.get(cid);
          const color = group ? group.color : '#FFFFFF';
          const clusters = stats.clusters.slice(0, this.mode === 'beacon' ? 8 : 5);

          for (const cl of clusters) {
            const pt = toScreen(cl.x, cl.y);
            const baseR = Math.max(7, Math.min(26, (Math.max(cl.w, cl.h) * scale) / 2 + 5));
            const r = baseR + pulse * 5;

            ctx.beginPath();
            ctx.arc(pt.x, pt.y, r, 0, Math.PI * 2);
            ctx.strokeStyle = this.theme === 'dark' ? 'rgba(255, 250, 235, 0.85)' : 'rgba(24, 20, 16, 0.72)';
            ctx.lineWidth = 1.6;
            ctx.stroke();

            ctx.beginPath();
            ctx.arc(pt.x, pt.y, baseR * 0.72, 0, Math.PI * 2);
            ctx.strokeStyle = color;
            ctx.lineWidth = 2;
            ctx.stroke();
          }
        });
      }

      // 13. Yakınlaştırmaya Uyarlı %100 Türkçe Kartografi Tipografisi
      if (this.layers.labels || this.showPins) {
        this._drawLabels(ctx, toScreen, scale, relZoom, pal, isLoupe, isExport);
      }

      // 14. Seçili İl Hedef Halkası
      if (this.activeProvince && !isLoupe) {
        const pt = toScreen(this.activeProvince.x, this.activeProvince.y);
        const pulse = isExport ? 0.5 : 0.5 + 0.5 * Math.sin(now * 0.006);

        ctx.save();
        ctx.beginPath();
        ctx.arc(pt.x, pt.y, 13 + pulse * 6, 0, Math.PI * 2);
        ctx.strokeStyle = '#FFFFFF';
        ctx.lineWidth = 2;
        ctx.setLineDash([4, 3]);
        ctx.stroke();
        ctx.setLineDash([]);

        ctx.beginPath();
        ctx.arc(pt.x, pt.y, 5.5, 0, Math.PI * 2);
        ctx.fillStyle = '#9E2A2B';
        ctx.fill();
        ctx.lineWidth = 2;
        ctx.strokeStyle = '#FFFFFF';
        ctx.stroke();

        ctx.font = '700 11.5px "Plus Jakarta Sans", sans-serif';
        const label = `${this.activeProvince.plate} · ${this.activeProvince.name}`;
        const tw = ctx.measureText(label).width;
        ctx.fillStyle = 'rgba(15, 20, 28, 0.92)';
        ctx.beginPath();
        ctx.roundRect(pt.x - tw / 2 - 8, pt.y - 31, tw + 16, 20, 6);
        ctx.fill();
        ctx.strokeStyle = 'rgba(255, 255, 255, 0.28)';
        ctx.lineWidth = 1;
        ctx.stroke();
        ctx.fillStyle = '#FBF8F2';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(label, pt.x, pt.y - 21);
        ctx.restore();
      }

      // 15. Harita İçi Kartografik Ölçek Çubuğu
      if (!isLoupe) {
        this._drawScaleAndCompass(ctx, mx0, my0, mw, mh, scale, pal, isExport);
      }

      ctx.restore();
    }

    _drawLabels(ctx, toScreen, scale, relZoom, pal, isLoupe, isExport) {
      const vd = this.vdata;
      const placed = [];
      const tryPlace = (x, y, w, h, force = false) => {
        const bx = x - w / 2;
        const by = y - h / 2;
        if (
          !force &&
          placed.some((r) => !(bx + w + 4 < r.x || bx > r.x + r.w + 4 || by + h + 2 < r.y || by > r.y + r.h + 2))
        ) {
          return false;
        }
        placed.push({ x: bx, y: by, w, h });
        return true;
      };

      // A. Deniz Adları (İtalik Serif)
      if (!isLoupe && this.layers.labels) {
        ctx.save();
        ctx.fillStyle = pal.seaLabel;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        for (const s of vd.seaLabels) {
          if (s.minZoom && relZoom < s.minZoom) continue;
          const pt = toScreen(s.x, s.y);
          const fsz = Math.min(18, Math.max(9.5, s.size * Math.pow(relZoom, 0.22)));
          ctx.font = `italic 600 ${fsz.toFixed(1)}px "Playfair Display", Georgia, serif`;
          const spaced = s.name.split('').join(' ');
          ctx.fillText(spaced, pt.x, pt.y);
        }
        ctx.restore();
      }

      // B. Komşu Ülke Adları
      if (!isLoupe && this.layers.labels) {
        ctx.save();
        ctx.fillStyle = pal.countryLabel;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        const cSize = Math.min(13, Math.max(8.5, 9.5 * Math.pow(relZoom, 0.18)));
        ctx.font = `700 ${cSize.toFixed(1)}px "Plus Jakarta Sans", sans-serif`;
        for (const c of vd.countryLabels) {
          const pt = toScreen(c.x, c.y);
          ctx.fillText(c.name, pt.x, pt.y);
        }
        ctx.restore();
      }

      // C. Göl Adları
      if (this.layers.labels && (relZoom >= 1.15 || isLoupe || isExport)) {
        ctx.save();
        ctx.font = 'italic 500 9.5px "Playfair Display", Georgia, serif';
        ctx.fillStyle = pal.lakeLabel;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        for (const l of vd.lakeLabels) {
          const pt = toScreen(l.x, l.y);
          const tw = ctx.measureText(l.name).width;
          if (tryPlace(pt.x, pt.y, tw + 4, 12)) {
            ctx.fillText(l.name, pt.x, pt.y);
          }
        }
        ctx.restore();
      }

      // D. 81 İl Merkezleri (Pin modu açıksa etkileşimli hap etiketler; normalde zarif hareli harita yazısı)
      const showAllProvinces = this.showPins || relZoom >= 1.55 || isLoupe || isExport;
      const candidates = [];
      for (const p of this.provinces) {
        const pt = toScreen(p.x, p.y);
        const isCapital = p.name === 'Ankara';
        const isSelected = this.activeProvince && this.activeProvince.plate === p.plate;
        const isHover = this.hoverProvince && this.hoverProvince.plate === p.plate;
        const isMajor = this.majorProvinces.has(p.name);
        if (!this.showPins && !this.layers.labels && !isSelected) continue;
        if (!showAllProvinces && !isMajor && !isSelected && !isHover) continue;
        const prio = isSelected ? 5 : isHover ? 4 : isCapital ? 3 : isMajor ? 2 : 1;
        candidates.push({ p, pt, isCapital, isSelected, isHover, isMajor, prio });
      }
      candidates.sort((a, b) => b.prio - a.prio);

      // Noktaları çiz
      for (const item of candidates) {
        const { pt, isCapital, isSelected, isHover, isMajor } = item;
        ctx.save();
        if (isCapital) {
          // Başkent Ankara yıldızı
          ctx.fillStyle = '#1A1613';
          ctx.strokeStyle = '#FBF8F2';
          ctx.lineWidth = 1.4;
          ctx.beginPath();
          for (let k = 0; k < 10; k++) {
            const ang = (Math.PI / 5) * k - Math.PI / 2;
            const r = k % 2 === 0 ? 5.2 : 2.3;
            const px = pt.x + Math.cos(ang) * r;
            const py = pt.y + Math.sin(ang) * r;
            if (k === 0) ctx.moveTo(px, py);
            else ctx.lineTo(px, py);
          }
          ctx.closePath();
          ctx.fill();
          ctx.stroke();
        } else {
          ctx.beginPath();
          const r = this.showPins ? (isSelected || isHover ? 4.6 : isMajor ? 3.2 : 2.4) : isMajor ? 2.4 : 1.9;
          ctx.arc(pt.x, pt.y, r, 0, Math.PI * 2);
          ctx.fillStyle = isSelected ? '#9E2A2B' : isHover ? '#FFD166' : this.showPins ? '#FBF8F2' : pal.cityText;
          ctx.fill();
          ctx.lineWidth = 1.2;
          ctx.strokeStyle = this.showPins ? '#151C24' : pal.cityHalo;
          ctx.stroke();
        }
        ctx.restore();
      }

      // Etiketleri çakışmasız çiz
      ctx.save();
      ctx.textAlign = 'center';
      ctx.textBaseline = 'bottom';
      ctx.lineJoin = 'round';
      for (const item of candidates) {
        const { p, pt, isCapital, isSelected, isHover, isMajor, prio } = item;
        const label = isCapital ? 'ANKARA' : p.name;
        const fsz = isCapital ? 11.5 : isMajor ? 10.5 : 9.5;
        ctx.font = `${isCapital || isMajor || isHover ? 700 : 600} ${fsz}px "Plus Jakarta Sans", sans-serif`;
        const tw = ctx.measureText(label).width;
        const ly = pt.y - (isCapital ? 8 : 6);

        if (!tryPlace(pt.x, ly - fsz / 2, tw + 8, fsz + 4, prio >= 4)) continue;

        if (this.showPins || isHover) {
          ctx.fillStyle = isSelected ? 'rgba(158, 42, 43, 0.94)' : 'rgba(15, 20, 28, 0.84)';
          ctx.beginPath();
          ctx.roundRect(pt.x - tw / 2 - 5, ly - fsz - 3, tw + 10, fsz + 5, 4);
          ctx.fill();
          ctx.fillStyle = '#FBF8F2';
          ctx.fillText(label, pt.x, ly);
        } else {
          ctx.strokeStyle = pal.cityHalo;
          ctx.lineWidth = 3.2;
          ctx.strokeText(label, pt.x, ly);
          ctx.fillStyle = pal.cityText;
          ctx.fillText(label, pt.x, ly);
        }
      }
      ctx.restore();

      // E. 973 İlçe Adları (Yakınlaştırma > %215 veya Büyüteç — kendi ilçe poligonlarının merkezinde!)
      if (this.layers.labels && (relZoom >= 2.15 || isLoupe)) {
        ctx.save();
        ctx.font = '500 9.0px "Plus Jakarta Sans", sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.lineJoin = 'round';

        const distList = vd.districts || [];
        // Önce yüzölçümü daha geniş ilçeleri yerleştir ki kalabalık metropollerde çakışma olmasın
        if (!this._sortedDistricts) {
          this._sortedDistricts = [...distList].sort((a, b) => (b.a || 0) - (a.a || 0));
        }

        for (const d of this._sortedDistricts) {
          if (d.n === 'Merkez' || d.n === d.p) continue;
          if (this.activeProvince && this.activeProvince.name === d.n) continue;
          const pt = toScreen(d.x, d.y);
          if (pt.x < -30 || pt.x > this.viewW + 30 || pt.y < -20 || pt.y > this.viewH + 20) continue;
          const tw = ctx.measureText(d.n).width;
          if (!tryPlace(pt.x, pt.y, tw + 7, 12)) continue;

          ctx.strokeStyle = pal.townHalo;
          ctx.lineWidth = 2.6;
          ctx.strokeText(d.n, pt.x, pt.y);
          ctx.fillStyle = pal.townText;
          ctx.fillText(d.n, pt.x, pt.y);
        }

        // Komşu kentler (Batum, Tiflis, Erivan, Halep, Kamışlı, Musul, Lefkoşa, Selanik)
        ctx.font = 'italic 500 9.2px "Plus Jakarta Sans", sans-serif';
        ctx.textBaseline = 'bottom';
        for (const nc of vd.neighborCities) {
          const pt = toScreen(nc.x, nc.y);
          const tw = ctx.measureText(nc.name).width;
          if (!tryPlace(pt.x, pt.y - 7, tw + 6, 12)) continue;
          ctx.beginPath();
          ctx.arc(pt.x, pt.y, 1.6, 0, Math.PI * 2);
          ctx.fillStyle = pal.neighborCity;
          ctx.fill();
          ctx.fillStyle = pal.neighborCity;
          ctx.fillText(nc.name, pt.x, pt.y - 4);
        }
        ctx.restore();
      }
    }

    _drawScaleAndCompass(ctx, mx0, my0, mw, mh, scale, pal, isExport) {
      // Dinamik kilometre ölçek çubuğu (39°K enleminde 1° boylam ≈ 86.4 km; 1° ≈ 51.59 map px)
      const kmPerScreenPx = 86.4 / (this.meta.proj.ax * scale);
      const niceKmList = [10, 20, 25, 50, 100, 200, 250, 300];
      let chosenKm = 200;
      for (const km of niceKmList) {
        const w = km / kmPerScreenPx;
        if (w >= 58 && w <= 135) {
          chosenKm = km;
          break;
        }
      }
      const barW = chosenKm / kmPerScreenPx;

      const bx = isExport ? mx0 + 24 : 22;
      const by = isExport ? my0 + mh - 32 : this.viewH - 96;
      if (by < 40) return;

      ctx.save();
      ctx.fillStyle = pal.scaleBg;
      ctx.beginPath();
      ctx.roundRect(bx - 8, by - 14, barW + 46, 26, 6);
      ctx.fill();

      // Alternatif siyah/beyaz klasik kartografi ölçek çubuğu
      const half = barW / 2;
      ctx.fillStyle = pal.scaleInk;
      ctx.fillRect(bx, by, half, 4);
      ctx.strokeStyle = pal.scaleInk;
      ctx.lineWidth = 1;
      ctx.strokeRect(bx, by, barW, 4);

      ctx.font = '500 9px "JetBrains Mono", monospace';
      ctx.fillStyle = pal.scaleInk;
      ctx.textAlign = 'left';
      ctx.textBaseline = 'bottom';
      ctx.fillText('0', bx, by - 2);
      ctx.textAlign = 'center';
      ctx.fillText(`${chosenKm / 2}`, bx + half, by - 2);
      ctx.textAlign = 'left';
      ctx.fillText(`${chosenKm} km`, bx + barW + 4, by + 5);
      ctx.restore();
    }

    _updateLoupe(sx, sy) {
      if (!this.loupeActive) return;
      const mp = this.screenToMap(sx, sy);
      const inBounds = mp.x >= 0 && mp.x < this.mapW && mp.y >= 0 && mp.y < this.mapH;
      if (!inBounds) {
        this.loupeEl.classList.add('hidden');
        return;
      }

      this.loupeEl.classList.remove('hidden');
      this.loupeEl.style.left = `${sx}px`;
      this.loupeEl.style.top = `${sy}px`;

      const size = this.loupeCanvas.width;
      const loupeScale = Math.max(4.4, this.scale * 2.5);
      const lctx = this.loupeCtx;
      lctx.clearRect(0, 0, size, size);

      // Saf vektörel büyüteç çizimi — 4.4x+ yakınlaştırmada sıfır bulanıklık!
      this._renderVectorMap(
        lctx,
        size / 2 - mp.x * loupeScale,
        size / 2 - mp.y * loupeScale,
        loupeScale,
        size,
        size,
        performance.now(),
        { isLoupe: true }
      );

      const cls = this.getClassAt(mp.x, mp.y);
      const g = cls > 0 ? this.groupById.get(cls) : null;
      this.loupeTag.textContent = g ? g.name : 'Deniz / Sınır Dışı';
    }

    _bindEvents() {
      const c = this.canvas;

      c.addEventListener('mousedown', (e) => {
        if (e.button !== 0) return;
        this.flight = null;
        this.isDragging = true;
        this.dragMoved = false;
        this.dragStartX = e.clientX;
        this.dragStartY = e.clientY;
        this.dragOriginOffsetX = this.offsetX;
        this.dragOriginOffsetY = this.offsetY;
        c.classList.add('dragging');
      });

      window.addEventListener('mousemove', (e) => {
        const rect = c.getBoundingClientRect();
        const sx = e.clientX - rect.left;
        const sy = e.clientY - rect.top;

        if (this.isDragging) {
          const dx = e.clientX - this.dragStartX;
          const dy = e.clientY - this.dragStartY;
          if (Math.hypot(dx, dy) > 4) this.dragMoved = true;
          this.offsetX = this.dragOriginOffsetX + dx;
          this.offsetY = this.dragOriginOffsetY + dy;
          this._clampView();
        }

        if (sx >= 0 && sx <= rect.width && sy >= 0 && sy <= rect.height) {
          this.lastMouse = { sx, sy };
          this.hoverProvince = this._hitTestProvincePin(sx, sy);
          c.style.cursor = this.isDragging
            ? 'grabbing'
            : this.hoverProvince
            ? 'pointer'
            : this.loupeActive
            ? 'crosshair'
            : 'grab';
          this._emitTelemetry(this.lastMouse);
          if (this.loupeActive) this._updateLoupe(sx, sy);
        } else {
          this.hoverProvince = null;
          if (this.loupeActive) this.loupeEl.classList.add('hidden');
        }
      });

      window.addEventListener('mouseup', (e) => {
        if (!this.isDragging) return;
        this.isDragging = false;
        c.classList.remove('dragging');
        if (!this.dragMoved) {
          const rect = c.getBoundingClientRect();
          const sx = e.clientX - rect.left;
          const sy = e.clientY - rect.top;
          if (sx >= 0 && sx <= rect.width && sy >= 0 && sy <= rect.height) {
            const hitProv = this._hitTestProvincePin(sx, sy);
            if (hitProv && this.showPins) {
              this.onProvinceClick(hitProv);
            } else {
              const mp = this.screenToMap(sx, sy);
              const cls = this.getClassAt(mp.x, mp.y);
              const near = this.getNearestProvince(mp.x, mp.y);
              this.onMapClick({ mapX: mp.x, mapY: mp.y, classId: cls, nearestProvince: near.province });
            }
          }
        }
      });

      c.addEventListener('mouseleave', () => {
        if (this.loupeActive) this.loupeEl.classList.add('hidden');
      });

      c.addEventListener('dblclick', (e) => {
        const rect = c.getBoundingClientRect();
        this.zoomBy(1.75, e.clientX - rect.left, e.clientY - rect.top);
      });

      c.addEventListener(
        'wheel',
        (e) => {
          e.preventDefault();
          const rect = c.getBoundingClientRect();
          const sx = e.clientX - rect.left;
          const sy = e.clientY - rect.top;
          const factor = e.deltaY < 0 ? 1.18 : 1 / 1.18;
          this.zoomBy(factor, sx, sy);
          if (this.loupeActive) this._updateLoupe(sx, sy);
        },
        { passive: false }
      );

      c.addEventListener(
        'touchstart',
        (e) => {
          this.flight = null;
          if (e.touches.length === 1) {
            this.isDragging = true;
            this.dragMoved = false;
            this.dragStartX = e.touches[0].clientX;
            this.dragStartY = e.touches[0].clientY;
            this.dragOriginOffsetX = this.offsetX;
            this.dragOriginOffsetY = this.offsetY;
          } else if (e.touches.length === 2) {
            this.isDragging = false;
            this.pinchDist = Math.hypot(
              e.touches[0].clientX - e.touches[1].clientX,
              e.touches[0].clientY - e.touches[1].clientY
            );
          }
        },
        { passive: true }
      );

      c.addEventListener(
        'touchmove',
        (e) => {
          if (e.touches.length === 1 && this.isDragging) {
            e.preventDefault();
            const dx = e.touches[0].clientX - this.dragStartX;
            const dy = e.touches[0].clientY - this.dragStartY;
            if (Math.hypot(dx, dy) > 4) this.dragMoved = true;
            this.offsetX = this.dragOriginOffsetX + dx;
            this.offsetY = this.dragOriginOffsetY + dy;
            this._clampView();
          } else if (e.touches.length === 2) {
            e.preventDefault();
            const d = Math.hypot(
              e.touches[0].clientX - e.touches[1].clientX,
              e.touches[0].clientY - e.touches[1].clientY
            );
            if (this.pinchDist > 0) {
              const rect = c.getBoundingClientRect();
              const midX = (e.touches[0].clientX + e.touches[1].clientX) / 2 - rect.left;
              const midY = (e.touches[0].clientY + e.touches[1].clientY) / 2 - rect.top;
              this.zoomBy(d / this.pinchDist, midX, midY);
            }
            this.pinchDist = d;
          }
        },
        { passive: false }
      );

      c.addEventListener('touchend', () => {
        this.isDragging = false;
        this.pinchDist = 0;
      });
    }

    _startLoop() {
      const render = (now) => {
        this._stepFlight(now);
        this._draw(now);
        this.rafId = requestAnimationFrame(render);
      };
      this.rafId = requestAnimationFrame(render);
    }

    _stepFlight(now) {
      if (!this.flight) return;
      const f = this.flight;
      const t = Math.min(1, (now - f.startTime) / f.duration);
      const ease = 1 - Math.pow(1 - t, 3);
      this.offsetX = f.sx0 + (f.sx1 - f.sx0) * ease;
      this.offsetY = f.sy0 + (f.sy1 - f.sy0) * ease;
      this.scale = f.sc0 + (f.sc1 - f.sc0) * ease;
      if (t >= 1) {
        this.flight = null;
        this._clampView();
      }
      this._emitTelemetry(this.lastMouse);
    }

    _draw(now) {
      const ctx = this.ctx;
      const dpr = this.dpr;
      ctx.save();
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, this.viewW, this.viewH);
      this._renderVectorMap(ctx, this.offsetX, this.offsetY, this.scale, this.viewW, this.viewH, now);
      ctx.restore();
    }

    exportSnapshotPng() {
      // 2x yüksek çözünürlüklü baskı kalitesinde vektör PNG dışa aktarım (2048px genişlik)
      const mult = 2;
      const headerH = 92;
      const footerH = 68;
      const exportW = this.mapW * mult;
      const exportH = this.mapH * mult + headerH + footerH;
      const exportCanvas = document.createElement('canvas');
      exportCanvas.width = exportW;
      exportCanvas.height = exportH;
      const ectx = exportCanvas.getContext('2d');

      const isDark = this.theme === 'dark';
      ectx.fillStyle = isDark ? '#141921' : '#FBF8F2';
      ectx.fillRect(0, 0, exportW, headerH);
      ectx.fillStyle = isDark ? '#F2EDE4' : '#1B1815';
      ectx.font = '700 34px "Playfair Display", Georgia, serif';
      ectx.fillText('Türkiye Etnik Haritası (Kütüğe Göre)', 36, 48);

      const activeNames = Array.from(this.selectedGroups)
        .map((id) => this.groupById.get(id)?.name)
        .filter(Boolean);
      ectx.fillStyle = isDark ? '#B7AFA3' : '#534D46';
      ectx.font = '600 18px "Plus Jakarta Sans", sans-serif';
      ectx.fillText(
        activeNames.length > 0
          ? `Vektör Atlas · Filtreli Görünüm: ${activeNames.join(', ')}`
          : 'Vektör Kartografi Atlası · 16 Topluluk · 81 İl',
        36,
        76
      );

      // Vektör haritayı doğrudan 2x ölçekle çiz
      this._renderVectorMap(ectx, 0, headerH, mult, exportW, this.mapH * mult, performance.now(), {
        isExport: true
      });

      // Alt bilgi & Kaynakça
      ectx.fillStyle = isDark ? '#0E1217' : '#1B1815';
      ectx.fillRect(0, headerH + this.mapH * mult, exportW, footerH);
      ectx.fillStyle = 'rgba(251, 248, 242, 0.90)';
      ectx.font = '500 15px "Plus Jakarta Sans", sans-serif';
      ectx.fillText(
        'Not: Harita kütüğe dayalı tarihsel coğrafi dağılımı gösterir (görsel alan nüfus oranı değildir).  ·  Etnik harita kaynağı: reddit.com/r/MapPorn/comments/zdetyl  ·  Sınırlar: geoBoundaries',
        36,
        headerH + this.mapH * mult + 40
      );

      const link = document.createElement('a');
      link.download =
        activeNames.length > 0
          ? `turkiye-etnik-haritasi-vektor-${activeNames[0].toLowerCase().replace(/[^a-z0-9]+/g, '-')}.png`
          : 'turkiye-etnik-haritasi-vektor.png';
      link.href = exportCanvas.toDataURL('image/png');
      link.click();
    }
  }

  window.AtlasMapEngine = AtlasMapEngine;
})();
