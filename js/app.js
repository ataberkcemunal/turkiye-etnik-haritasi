// Türkiye Etnik Haritası — Uygulama Kontrolcüsü ve Etkileşim Katmanı

(function () {
  'use strict';

  const groups = window.ETHNIC_GROUPS;
  const tours = window.REGIONAL_TOURS;
  const meta = window.MAP_META;
  const groupById = new Map(groups.map((g) => [g.id, g]));

  // Türkçe duyarlı arama normalleştirme
  function normalizeTr(str) {
    return (str || '')
      .toLocaleLowerCase('tr-TR')
      .replace(/ı/g, 'i')
      .replace(/İ/g, 'i')
      .replace(/ğ/g, 'g')
      .replace(/ü/g, 'u')
      .replace(/ş/g, 's')
      .replace(/ö/g, 'o')
      .replace(/ç/g, 'c')
      .replace(/â/g, 'a')
      .replace(/î/g, 'i')
      .replace(/û/g, 'u')
      .trim();
  }

  function formatPct(val) {
    if (val >= 10) return `%${val.toFixed(1)}`;
    if (val >= 0.1) return `%${val.toFixed(2)}`;
    if (val > 0) return `%${val.toFixed(3)}`;
    return '<%0.01';
  }

  function formatCoord(lat, lon) {
    const ns = lat >= 0 ? 'K' : 'G';
    const ew = lon >= 0 ? 'D' : 'B';
    return `${Math.abs(lat).toFixed(2)}°${ns}, ${Math.abs(lon).toFixed(2)}°${ew}`;
  }

  // DOM referansları
  const els = {
    html: document.documentElement,
    mapStage: document.getElementById('mapStage'),
    mapCanvas: document.getElementById('mapCanvas'),
    loupeLens: document.getElementById('loupeLens'),
    loupeCanvas: document.getElementById('loupeCanvas'),
    loupeTag: document.getElementById('loupeTag'),

    legendRail: document.getElementById('legendRail'),
    legendList: document.getElementById('legendList'),
    activeCountBadge: document.getElementById('activeCountBadge'),
    btnResetSelection: document.getElementById('btnResetSelection'),
    modeBtns: Array.from(document.querySelectorAll('.mode-btn')),

    activeFiltersBar: document.getElementById('activeFiltersBar'),
    filterChips: document.getElementById('filterChips'),
    btnClearFiltersStage: document.getElementById('btnClearFiltersStage'),

    toursScroll: document.getElementById('toursScroll'),
    telemetrySwatch: document.getElementById('telemetrySwatch'),
    telemetryName: document.getElementById('telemetryName'),
    telemetryCity: document.getElementById('telemetryCity'),
    telemetryCoords: document.getElementById('telemetryCoords'),
    telemetryZoom: document.getElementById('telemetryZoom'),

    inspectorDrawer: document.getElementById('inspectorDrawer'),
    drawerKicker: document.getElementById('drawerKicker'),
    drawerBody: document.getElementById('drawerBody'),
    btnCloseDrawer: document.getElementById('btnCloseDrawer'),

    globalSearch: document.getElementById('globalSearch'),
    btnClearSearch: document.getElementById('btnClearSearch'),
    searchDropdown: document.getElementById('searchDropdown'),

    btnLoupeTop: document.getElementById('btnLoupeTop'),
    btnLoupeMap: document.getElementById('btnLoupeMap'),
    btnTogglePins: document.getElementById('btnTogglePins'),
    btnLayers: document.getElementById('btnLayers'),
    layersPopover: document.getElementById('layersPopover'),
    btnZoomIn: document.getElementById('btnZoomIn'),
    btnZoomOut: document.getElementById('btnZoomOut'),
    btnResetView: document.getElementById('btnResetView'),
    btnFullscreen: document.getElementById('btnFullscreen'),

    btnAnalytics: document.getElementById('btnAnalytics'),
    analyticsModal: document.getElementById('analyticsModal'),
    btnCloseModal: document.getElementById('btnCloseModal'),
    analyticsBars: document.getElementById('analyticsBars'),

    btnExportPng: document.getElementById('btnExportPng'),
    btnTheme: document.getElementById('btnTheme'),
    btnToggleLegendMobile: document.getElementById('btnToggleLegendMobile'),
    mobileScrim: document.getElementById('mobileScrim'),
    toast: document.getElementById('toast')
  };

  // Uygulama durumu
  const state = {
    selectedGroups: new Set(),
    activeTourId: null,
    activeProvince: null,
    mode: 'highlight',
    loupe: false,
    showPins: false,
    searchIndex: -1,
    searchResults: []
  };

  let toastTimer = null;
  function showToast(msg) {
    els.toast.textContent = msg;
    els.toast.classList.remove('hidden');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => {
      els.toast.classList.add('hidden');
    }, 2400);
  }

  // Harita motorunu başlat
  const engine = new window.AtlasMapEngine({
    canvas: els.mapCanvas,
    stage: els.mapStage,
    loupeCanvas: els.loupeCanvas,
    loupeEl: els.loupeLens,
    loupeTag: els.loupeTag,
    onTelemetry: updateTelemetry,
    onProvinceClick: (prov) => selectProvince(prov, true),
    onMapClick: (hit) => {
      if (hit.classId > 0) {
        const g = groupById.get(hit.classId);
        if (g) {
          openGroupDrawer(g.id);
          if (state.selectedGroups.size === 0) {
            showToast(`${g.name} seçildi — izole etmek için sol lejanttan veya panelden filtreleyin`);
          }
        }
      }
    }
  });

  // ResizeObserver: sağ çekmece açılıp kapandığında harita tuvalini anında uyarla
  const resizeObserver = new ResizeObserver(() => {
    engine.resize(false);
  });
  resizeObserver.observe(els.mapStage);

  // ========================================================================
  // 1. Sol Lejant Oluşturma ve Filtreleme
  // ========================================================================
  function renderLegend() {
    els.legendList.innerHTML = '';
    const maxPct = Math.max(...groups.map((g) => meta.groupStats[String(g.id)]?.pct || 0), 1);

    for (const g of groups) {
      const st = meta.groupStats[String(g.id)] || { px: 0, pct: 0 };
      const isSelected = state.selectedGroups.has(g.id);
      const hasSelection = state.selectedGroups.size > 0;
      // Görsel çubuk genişliği (küçük azınlıklar da okunabilir olsun diye kök ölçekleme)
      const barWidth = st.pct > 0 ? Math.max(3, Math.pow(st.pct / maxPct, 0.38) * 100) : 1.5;

      const row = document.createElement('div');
      row.className = 'legend-row' + (isSelected ? ' selected' : hasSelection ? ' dimmed' : '');
      row.setAttribute('role', 'listitem');
      row.dataset.id = String(g.id);

      row.innerHTML = `
        <span class="legend-swatch" style="background:${g.color}" aria-hidden="true"></span>
        <div class="legend-body">
          <div class="legend-top">
            <span class="legend-name">${g.name}</span>
            <span class="legend-pct">${formatPct(st.pct)}</span>
          </div>
          <div class="legend-bar-track">
            <div class="legend-bar-fill" style="width:${barWidth.toFixed(1)}%; background:${g.color}"></div>
          </div>
        </div>
        <button class="legend-info-btn" title="${g.name} profilini aç" aria-label="${g.name} bilgisi">
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="10"/><line x1="12" y1="16" x2="12" y2="12"/><line x1="12" y1="8" x2="12.01" y2="8"/></svg>
        </button>
      `;

      row.addEventListener('mouseenter', () => {
        if (state.mode !== 'original') {
          engine.setHoverGroup(g.id);
        }
      });

      row.addEventListener('mouseleave', () => {
        engine.setHoverGroup(null);
      });

      row.addEventListener('click', (e) => {
        if (e.target.closest('.legend-info-btn')) {
          e.stopPropagation();
          openGroupDrawer(g.id);
          return;
        }
        toggleGroupSelection(g.id);
      });

      els.legendList.appendChild(row);
    }

    // Sayaç & Sıfırla butonu güncelle
    const selCount = state.selectedGroups.size;
    els.activeCountBadge.textContent = selCount > 0 ? `${selCount} seçili` : '16 / 16';
    els.btnResetSelection.classList.toggle('hidden', selCount === 0);

    renderActiveChips();
  }

  function toggleGroupSelection(groupId) {
    state.activeTourId = null;
    updateTourPills();

    if (state.selectedGroups.has(groupId)) {
      state.selectedGroups.delete(groupId);
    } else {
      state.selectedGroups.add(groupId);
      // Eğer orijinal moddaysa otomatik vurgulama moduna geç
      if (state.mode === 'original') {
        setMode('highlight');
      }
      openGroupDrawer(groupId);
    }

    syncFilterToEngine();
    renderLegend();
  }

  function setExactGroups(groupIds, modeOverride = null) {
    state.selectedGroups = new Set(groupIds);
    if (modeOverride) {
      setMode(modeOverride);
    } else if (state.mode === 'original' && state.selectedGroups.size > 0) {
      setMode('highlight');
    }
    syncFilterToEngine();
    renderLegend();
  }

  function clearAllFilters(resetCamera = false) {
    state.selectedGroups.clear();
    state.activeTourId = null;
    state.activeProvince = null;
    engine.setActiveProvince(null);
    engine.setHoverGroup(null);
    syncFilterToEngine();
    renderLegend();
    updateTourPills();
    if (resetCamera) {
      engine.resetView(true);
    }
  }

  function syncFilterToEngine() {
    engine.setSelectedGroups(state.selectedGroups);
  }

  function renderActiveChips() {
    const ids = Array.from(state.selectedGroups);
    const hasAnything = ids.length > 0 || !!state.activeProvince;
    els.activeFiltersBar.classList.toggle('hidden', !hasAnything);
    if (!hasAnything) return;

    els.filterChips.innerHTML = '';

    if (state.activeProvince) {
      const chip = document.createElement('span');
      chip.className = 'filter-chip';
      chip.innerHTML = `
        <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2"><path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z"/><circle cx="12" cy="10" r="3"/></svg>
        <span>${state.activeProvince.name}</span>
        <button aria-label="${state.activeProvince.name} seçimini kaldır">×</button>
      `;
      chip.querySelector('button').addEventListener('click', () => {
        state.activeProvince = null;
        engine.setActiveProvince(null);
        renderActiveChips();
      });
      els.filterChips.appendChild(chip);
    }

    for (const id of ids) {
      const g = groupById.get(id);
      if (!g) continue;
      const chip = document.createElement('span');
      chip.className = 'filter-chip';
      chip.innerHTML = `
        <span class="swatch-dot" style="background:${g.color}"></span>
        <span>${g.shortName}</span>
        <button aria-label="${g.name} filtresini kaldır">×</button>
      `;
      chip.querySelector('button').addEventListener('click', () => toggleGroupSelection(id));
      els.filterChips.appendChild(chip);
    }
  }

  function setMode(mode) {
    state.mode = mode;
    engine.setMode(mode);
    els.modeBtns.forEach((btn) => {
      btn.classList.toggle('active', btn.dataset.mode === mode);
    });
  }

  els.modeBtns.forEach((btn) => {
    btn.addEventListener('click', () => {
      setMode(btn.dataset.mode);
      if (btn.dataset.mode === 'beacon' && state.selectedGroups.size === 0) {
        showToast('Küme Odak modu aktif — küçük yerleşimleri parlak halka ile görmek için bir grup seçin');
      }
    });
  });

  els.btnResetSelection.addEventListener('click', () => clearAllFilters(false));
  els.btnClearFiltersStage.addEventListener('click', () => clearAllFilters(true));

  // ========================================================================
  // 2. Bölgesel Keşif Rotaları (Alt Şerit)
  // ========================================================================
  function renderTours() {
    els.toursScroll.innerHTML = '';
    for (const t of tours) {
      const btn = document.createElement('button');
      btn.className = 'tour-pill' + (state.activeTourId === t.id ? ' active' : '');
      btn.dataset.tourId = t.id;
      const dots = t.groups
        .slice(0, 4)
        .map((gid) => `<span style="background:${groupById.get(gid)?.color || '#ccc'}"></span>`)
        .join('');
      btn.innerHTML = `<span class="tour-dots">${dots}</span><span>${t.title}</span>`;
      btn.addEventListener('click', () => activateTour(t));
      els.toursScroll.appendChild(btn);
    }
  }

  function updateTourPills() {
    els.toursScroll.querySelectorAll('.tour-pill').forEach((pill) => {
      pill.classList.toggle('active', pill.dataset.tourId === state.activeTourId);
    });
  }

  function activateTour(tour) {
    if (state.activeTourId === tour.id) {
      clearAllFilters(true);
      closeDrawer();
      return;
    }
    els.globalSearch.value = '';
    els.btnClearSearch.classList.add('hidden');
    state.activeTourId = tour.id;
    state.activeProvince = null;
    engine.setActiveProvince(null);
    state.selectedGroups = new Set(tour.groups);
    if (state.mode === 'original') setMode('highlight');
    syncFilterToEngine();
    renderLegend();
    updateTourPills();
    engine.flyTo(tour.x, tour.y, tour.zoom);
    openTourDrawer(tour);
  }

  // ========================================================================
  // 3. Canlı Telemetri Çubuğu
  // ========================================================================
  function updateTelemetry(info) {
    els.telemetryZoom.textContent = `${info.zoomPct}%`;
    if (!info.insideMap) {
      return;
    }
    if (info.group) {
      els.telemetrySwatch.style.background = info.group.color;
      els.telemetryName.textContent = info.group.name;
    } else {
      els.telemetrySwatch.style.background = '#6D8C96';
      els.telemetryName.textContent = 'Deniz / Türkiye Dışı';
    }
    if (info.nearestDistrict) {
      const d = info.nearestDistrict;
      els.telemetryCity.textContent = d.n === 'Merkez' || d.n === d.p ? d.p : `${d.p} / ${d.n}`;
    } else {
      els.telemetryCity.textContent = info.nearestProvince
        ? `${info.nearestProvince.name} civarı`
        : 'Sınır / Deniz';
    }
    els.telemetryCoords.textContent = formatCoord(info.lat, info.lon);
  }

  // ========================================================================
  // 4. Sağ Bağlamsal Bilgi Çekmecesi (Topluluk / İl / Bölge)
  // ========================================================================
  function openDrawer(kicker, htmlContent) {
    els.drawerKicker.textContent = kicker;
    els.drawerBody.innerHTML = htmlContent;
    els.inspectorDrawer.classList.remove('hidden');
  }

  function closeDrawer() {
    els.inspectorDrawer.classList.add('hidden');
  }

  els.btnCloseDrawer.addEventListener('click', closeDrawer);

  function openGroupDrawer(groupId) {
    const g = groupById.get(groupId);
    if (!g) return;
    const st = meta.groupStats[String(g.id)] || { px: 0, pct: 0, clusters: [] };
    const isSelected = state.selectedGroups.has(g.id);

    const focusBtns = (g.focusPoints || [])
      .map(
        (fp, idx) => `
        <button class="focus-btn" data-focus-idx="${idx}">
          <span>${fp.label}</span>
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polyline points="9 18 15 12 9 6"/></svg>
        </button>`
      )
      .join('');

    const provChips = (g.provinces || [])
      .map((name) => `<button class="action-chip" data-prov-name="${name}">${name}</button>`)
      .join('');

    const compareChips = (g.compareWith || [])
      .map((cid) => {
        const other = groupById.get(cid);
        if (!other) return '';
        return `
          <button class="action-chip" data-compare-id="${cid}">
            <span class="swatch-dot" style="background:${other.color}"></span>
            <span>+ ${other.shortName}</span>
          </button>`;
      })
      .join('');

    const html = `
      <div class="profile-hero">
        <div class="profile-swatch-lg" style="background:${g.color}"></div>
        <div>
          <h3 class="profile-title">${g.name}</h3>
          <p class="profile-family">${g.family}</p>
        </div>
      </div>

      <div class="stat-strip">
        <div class="stat-box">
          <span class="stat-label">Harita Alan Oranı</span>
          <span class="stat-value">${formatPct(st.pct)}</span>
        </div>
        <div class="stat-box">
          <span class="stat-label">Ayrıştırılan Piksel</span>
          <span class="stat-value">${st.px.toLocaleString('tr-TR')}</span>
        </div>
      </div>

      <div class="drawer-cta-row">
        <button class="primary-btn" id="btnDrawerIsolate">
          ${isSelected && state.selectedGroups.size === 1 ? 'Tüm Haritayı Göster' : 'Haritada Yalnızca Bunu Göster'}
        </button>
        <button class="secondary-btn" id="btnDrawerBeacon" title="Küçük kümeleri halka ile işaretle">Odakla</button>
      </div>

      <div class="drawer-section">
        <h4>Genel Bakış</h4>
        <p>${g.summary}</p>
      </div>

      <div class="drawer-section">
        <h4>Haritadaki Coğrafi Yayılım</h4>
        <p>${g.geography}</p>
      </div>

      ${focusBtns ? `<div class="drawer-section"><h4>Haritada Odak Noktaları</h4><div class="focus-btn-list">${focusBtns}</div></div>` : ''}

      ${provChips ? `<div class="drawer-section"><h4>Başlıca İller</h4><div class="chip-wrap">${provChips}</div></div>` : ''}

      ${compareChips ? `<div class="drawer-section"><h4>Birlikte Karşılaştır</h4><div class="chip-wrap">${compareChips}</div></div>` : ''}
    `;

    openDrawer('Topluluk Profili', html);

    // Event bindings inside drawer
    document.getElementById('btnDrawerIsolate').addEventListener('click', () => {
      if (state.selectedGroups.has(g.id) && state.selectedGroups.size === 1) {
        clearAllFilters(false);
      } else {
        setExactGroups([g.id], st.pct < 1.0 ? 'beacon' : 'highlight');
      }
      openGroupDrawer(g.id);
    });

    document.getElementById('btnDrawerBeacon').addEventListener('click', () => {
      setExactGroups([g.id], 'beacon');
      if (g.focusPoints && g.focusPoints.length > 0) {
        const fp = g.focusPoints[0];
        engine.flyTo(fp.x, fp.y, fp.zoom);
      } else if (st.clusters && st.clusters.length > 0) {
        engine.flyTo(st.clusters[0].x, st.clusters[0].y, 4.2);
      }
    });

    els.drawerBody.querySelectorAll('[data-focus-idx]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const fp = g.focusPoints[Number(btn.dataset.focusIdx)];
        if (!state.selectedGroups.has(g.id)) {
          setExactGroups([g.id], st.pct < 1.0 ? 'beacon' : 'highlight');
        }
        engine.flyTo(fp.x, fp.y, fp.zoom);
      });
    });

    els.drawerBody.querySelectorAll('[data-prov-name]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const prov = engine.provinces.find((p) => p.name === btn.dataset.provName);
        if (prov) selectProvince(prov, true);
      });
    });

    els.drawerBody.querySelectorAll('[data-compare-id]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const cid = Number(btn.dataset.compareId);
        const next = new Set(state.selectedGroups);
        next.add(g.id);
        next.add(cid);
        setExactGroups(next, 'highlight');
        showToast(`${g.shortName} ve ${groupById.get(cid).shortName} birlikte karşılaştırılıyor`);
      });
    });
  }

  function selectProvince(prov, fly = true, clearPriorFilters = true) {
    state.activeProvince = prov;
    if (clearPriorFilters && state.selectedGroups.size > 0) {
      state.selectedGroups.clear();
      syncFilterToEngine();
      renderLegend();
    }
    state.activeTourId = null;
    engine.setActiveProvince(prov);
    updateTourPills();
    renderActiveChips();

    // Update telemetry immediately to show the selected province
    els.telemetryCity.textContent = `${prov.name} (${prov.region})`;
    els.telemetryCoords.textContent = formatCoord(prov.lat, prov.lon);

    if (fly) {
      engine.flyTo(prov.x, prov.y, 3.8);
    }

    const comp = engine.sampleRegionComposition(prov.x, prov.y, 34);
    const barsHtml = comp.items.length
      ? comp.items
          .map(
            (item) => `
            <div class="comp-item" data-comp-gid="${item.id}" title="${item.group.name} grubunu haritada vurgula">
              <div class="comp-head">
                <span class="comp-head-left">
                  <span class="swatch-dot" style="background:${item.group.color}"></span>
                  <span>${item.group.name}</span>
                </span>
                <span class="comp-pct">${formatPct(item.pct)}</span>
              </div>
              <div class="comp-track">
                <div class="comp-fill" style="width:${Math.max(3, item.pct).toFixed(1)}%; background:${item.group.color}"></div>
              </div>
            </div>`
          )
          .join('')
      : '<p>Bu nokta çevresinde yeterli harita verisi bulunamadı.</p>';

    const html = `
      <div class="profile-hero">
        <div class="profile-swatch-lg" style="background:var(--accent); color:#FFF; display:grid; place-items:center; font-family:var(--font-mono); font-weight:700; font-size:1rem;">${prov.plate}</div>
        <div>
          <h3 class="profile-title">${prov.name}</h3>
          <p class="profile-family">${prov.isDistrict ? prov.region : prov.region + ' Bölgesi'}</p>
        </div>
      </div>

      <div class="stat-strip">
        <div class="stat-box">
          <span class="stat-label">Koordinat</span>
          <span class="stat-value" style="font-size:0.84rem">${formatCoord(prov.lat, prov.lon)}</span>
        </div>
        <div class="stat-box">
          <span class="stat-label">Tespit Edilen Grup</span>
          <span class="stat-value">${comp.items.length}</span>
        </div>
      </div>

      <div class="drawer-section">
        <h4>Haritada İl Çevresi Renk Dağılımı</h4>
        <p style="margin-bottom:10px; font-size:0.78rem; color:var(--ink-muted)">
          İl merkezi etrafındaki harita piksellerinden dinamik olarak örneklenmiştir. Herhangi bir satıra tıklayarak o topluluğu tüm haritada izole edebilirsiniz.
        </p>
        <div class="comp-list">${barsHtml}</div>
      </div>

      <div class="drawer-cta-row">
        <button class="primary-btn" id="btnProvZoomClose">Daha Yakına İn</button>
        <button class="secondary-btn" id="btnProvReset">Tüm Türkiye</button>
      </div>
    `;

    openDrawer('İl İnceleyici', html);

    els.drawerBody.querySelectorAll('[data-comp-gid]').forEach((row) => {
      row.addEventListener('click', () => {
        const gid = Number(row.dataset.compGid);
        setExactGroups([gid], 'highlight');
        openGroupDrawer(gid);
      });
    });

    document.getElementById('btnProvZoomClose').addEventListener('click', () => {
      engine.flyTo(prov.x, prov.y, 5.6);
    });
    document.getElementById('btnProvReset').addEventListener('click', () => {
      state.activeProvince = null;
      engine.setActiveProvince(null);
      renderActiveChips();
      engine.resetView(true);
    });
  }

  function openTourDrawer(tour) {
    const chips = tour.groups
      .map((gid) => {
        const g = groupById.get(gid);
        if (!g) return '';
        return `
          <button class="action-chip" data-tour-gid="${gid}">
            <span class="swatch-dot" style="background:${g.color}"></span>
            <span>${g.name}</span>
          </button>`;
      })
      .join('');

    const html = `
      <div>
        <h3 class="profile-title">${tour.title}</h3>
        <p class="profile-family">${tour.subtitle}</p>
      </div>

      <div class="drawer-section">
        <h4>Kartografik Bölge Notu</h4>
        <p>${tour.note}</p>
      </div>

      <div class="drawer-section">
        <h4>Bu Bölgede Öne Çıkan Gruplar</h4>
        <div class="chip-wrap">${chips}</div>
      </div>

      <div class="drawer-cta-row">
        <button class="primary-btn" id="btnTourOriginal">Orijinal Renklerle Gör</button>
        <button class="secondary-btn" id="btnTourReset">Tüm Harita</button>
      </div>
    `;

    openDrawer('Bölgesel Keşif Rotası', html);

    els.drawerBody.querySelectorAll('[data-tour-gid]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const gid = Number(btn.dataset.tourGid);
        setExactGroups([gid], 'highlight');
        openGroupDrawer(gid);
      });
    });

    document.getElementById('btnTourOriginal').addEventListener('click', () => {
      setMode(state.mode === 'original' ? 'highlight' : 'original');
      document.getElementById('btnTourOriginal').textContent =
        state.mode === 'original' ? 'Bölge Gruplarını Vurgula' : 'Orijinal Renklerle Gör';
    });

    document.getElementById('btnTourReset').addEventListener('click', () => {
      clearAllFilters(true);
      closeDrawer();
    });
  }

  // ========================================================================
  // 5. Birleşik Anlık Arama (81 İl + 16 Topluluk + 8 Keşif Rotası)
  // ========================================================================
  function runSearch(rawQuery) {
    const q = normalizeTr(rawQuery);
    els.btnClearSearch.classList.toggle('hidden', rawQuery.length === 0);

    if (!q) {
      els.searchDropdown.classList.add('hidden');
      state.searchResults = [];
      state.searchIndex = -1;
      return;
    }

    const matchedGroups = groups
      .filter((g) => normalizeTr(g.name).includes(q) || normalizeTr(g.family).includes(q))
      .slice(0, 5)
      .map((g) => ({ type: 'group', item: g }));

    const matchedProvinces = engine.provinces
      .filter((p) => normalizeTr(p.name).includes(q) || p.plate === q || normalizeTr(p.region).includes(q))
      .slice(0, 6)
      .map((p) => ({ type: 'province', item: p }));

    const matchedTowns = (window.VECTOR_MAP_DATA?.districts || [])
      .filter((d) => d.n !== 'Merkez' && (normalizeTr(d.n).includes(q) || normalizeTr(`${d.p} ${d.n}`).includes(q)))
      .slice(0, 6)
      .map((d) => ({ type: 'district', item: d }));

    const matchedTours = tours
      .filter((t) => normalizeTr(t.title).includes(q) || normalizeTr(t.subtitle).includes(q))
      .slice(0, 3)
      .map((t) => ({ type: 'tour', item: t }));

    state.searchResults = [...matchedGroups, ...matchedProvinces, ...matchedTowns, ...matchedTours];
    state.searchIndex = state.searchResults.length > 0 ? 0 : -1;

    renderSearchDropdown(matchedGroups, matchedProvinces, matchedTowns, matchedTours);
  }

  function renderSearchDropdown(matchedGroups, matchedProvinces, matchedTowns, matchedTours) {
    els.searchDropdown.innerHTML = '';
    if (state.searchResults.length === 0) {
      els.searchDropdown.innerHTML = '<div class="search-empty">Eşleşen il, topluluk veya bölge bulunamadı.</div>';
      els.searchDropdown.classList.remove('hidden');
      return;
    }

    let flatIdx = 0;

    const addSection = (title, list, renderInner) => {
      if (!list.length) return;
      const heading = document.createElement('div');
      heading.className = 'search-group-heading';
      heading.textContent = title;
      els.searchDropdown.appendChild(heading);

      for (const entry of list) {
        const myIdx = flatIdx++;
        const btn = document.createElement('button');
        btn.className = 'search-item' + (myIdx === state.searchIndex ? ' active' : '');
        btn.setAttribute('role', 'option');
        btn.dataset.idx = String(myIdx);
        btn.innerHTML = renderInner(entry.item);
        btn.addEventListener('click', () => executeSearchResult(entry));
        els.searchDropdown.appendChild(btn);
      }
    };

    addSection(
      'Etnik Gruplar',
      matchedGroups,
      (g) => `
        <span class="search-item-left">
          <span class="swatch-dot" style="background:${g.color}"></span>
          <span>${g.name}</span>
        </span>
        <span class="search-item-meta">${formatPct(meta.groupStats[String(g.id)]?.pct || 0)}</span>`
    );

    addSection(
      'İller (81)',
      matchedProvinces,
      (p) => `
        <span class="search-item-left">
          <span class="search-plate">${p.plate}</span>
          <span>${p.name}</span>
        </span>
        <span class="search-item-meta">${p.region}</span>`
    );

    addSection(
      'İlçeler (973)',
      matchedTowns,
      (d) => `
        <span class="search-item-left">
          <span class="search-plate">${d.pl || 'TR'}</span>
          <span>${d.n}</span>
        </span>
        <span class="search-item-meta">${d.p}</span>`
    );

    addSection(
      'Keşif Rotaları',
      matchedTours,
      (t) => `
        <span class="search-item-left">
          <span>${t.title}</span>
        </span>
        <span class="search-item-meta">Rota</span>`
    );

    els.searchDropdown.classList.remove('hidden');
  }

  function executeSearchResult(entry) {
    els.searchDropdown.classList.add('hidden');
    els.globalSearch.blur();

    if (entry.type === 'group') {
      const g = entry.item;
      const st = meta.groupStats[String(g.id)];
      setExactGroups([g.id], st && st.pct < 1.0 ? 'beacon' : 'highlight');
      openGroupDrawer(g.id);
      if (g.focusPoints && g.focusPoints.length > 0) {
        engine.flyTo(g.focusPoints[0].x, g.focusPoints[0].y, g.focusPoints[0].zoom);
      }
    } else if (entry.type === 'province') {
      selectProvince(entry.item, true);
    } else if (entry.type === 'district') {
      const d = entry.item;
      if (state.selectedGroups.size > 0) {
        state.selectedGroups.clear();
        syncFilterToEngine();
        renderLegend();
      }
      const syntheticProv = {
        plate: d.pl || 'TR',
        name: d.n,
        region: `${d.p} İlçesi`,
        isDistrict: true,
        lat: d.lat,
        lon: d.lon,
        x: d.x,
        y: d.y
      };
      selectProvince(syntheticProv, false, false);
      engine.flyTo(d.x, d.y, 4.8);
    } else if (entry.type === 'tour') {
      activateTour(entry.item);
    }
  }

  els.globalSearch.addEventListener('input', (e) => runSearch(e.target.value));
  els.globalSearch.addEventListener('focus', () => {
    if (els.globalSearch.value.trim()) runSearch(els.globalSearch.value);
  });
  els.btnClearSearch.addEventListener('click', () => {
    els.globalSearch.value = '';
    runSearch('');
    els.globalSearch.focus();
  });

  els.globalSearch.addEventListener('keydown', (e) => {
    if (!state.searchResults.length) return;
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      state.searchIndex = (state.searchIndex + 1) % state.searchResults.length;
      updateSearchHighlight();
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      state.searchIndex = (state.searchIndex - 1 + state.searchResults.length) % state.searchResults.length;
      updateSearchHighlight();
    } else if (e.key === 'Enter' && state.searchIndex >= 0) {
      e.preventDefault();
      executeSearchResult(state.searchResults[state.searchIndex]);
    } else if (e.key === 'Escape') {
      els.searchDropdown.classList.add('hidden');
      els.globalSearch.blur();
    }
  });

  function updateSearchHighlight() {
    els.searchDropdown.querySelectorAll('.search-item').forEach((el) => {
      el.classList.toggle('active', Number(el.dataset.idx) === state.searchIndex);
    });
  }

  document.addEventListener('click', (e) => {
    if (!e.target.closest('.search-wrap')) {
      els.searchDropdown.classList.add('hidden');
    }
    if (!e.target.closest('#layersPopover') && !e.target.closest('#btnLayers')) {
      els.layersPopover.classList.add('hidden');
      els.btnLayers.setAttribute('aria-pressed', 'false');
    }
  });

  // Vektör Katmanları açılır menüsü
  els.btnLayers.addEventListener('click', () => {
    const willOpen = els.layersPopover.classList.contains('hidden');
    els.layersPopover.classList.toggle('hidden', !willOpen);
    els.btnLayers.setAttribute('aria-pressed', String(willOpen));
  });

  els.layersPopover.querySelectorAll('input[data-layer]').forEach((chk) => {
    chk.addEventListener('change', () => {
      engine.setLayer(chk.dataset.layer, chk.checked);
    });
  });

  // ========================================================================
  // 6. Harita Kontrolleri, Büyüteç, İl İşaretçileri, Tema & PNG İndirme
  // ========================================================================
  function toggleLoupe(force) {
    state.loupe = typeof force === 'boolean' ? force : !state.loupe;
    engine.setLoupeActive(state.loupe);
    els.btnLoupeTop.setAttribute('aria-pressed', String(state.loupe));
    els.btnLoupeMap.setAttribute('aria-pressed', String(state.loupe));
    if (state.loupe) showToast('Optik büyüteç açık — imleci harita üzerinde gezdirin');
  }

  function togglePins(force) {
    state.showPins = typeof force === 'boolean' ? force : !state.showPins;
    engine.setShowPins(state.showPins);
    els.btnTogglePins.setAttribute('aria-pressed', String(state.showPins));
    showToast(state.showPins ? '81 İl işaretçileri açıldı — incelemek için bir ile tıklayın' : 'İl işaretçileri gizlendi');
  }

  els.btnLoupeTop.addEventListener('click', () => toggleLoupe());
  els.btnLoupeMap.addEventListener('click', () => toggleLoupe());
  els.btnTogglePins.addEventListener('click', () => togglePins());
  els.btnZoomIn.addEventListener('click', () => engine.zoomBy(1.4));
  els.btnZoomOut.addEventListener('click', () => engine.zoomBy(1 / 1.4));
  els.btnResetView.addEventListener('click', () => engine.resetView(true));

  els.btnFullscreen.addEventListener('click', () => {
    if (!document.fullscreenElement) {
      els.mapStage.requestFullscreen?.().catch(() => {});
    } else {
      document.exitFullscreen?.().catch(() => {});
    }
  });

  els.btnExportPng.addEventListener('click', () => {
    engine.exportSnapshotPng();
    showToast('Harita görünümü PNG olarak indiriliyor...');
  });

  // Tema yönetimi (Hem arayüzü hem vektörel haritayı eşzamanlı değiştirir)
  function applyTheme(theme) {
    els.html.setAttribute('data-theme', theme);
    engine.setTheme(theme);
    const isDark = theme === 'dark';
    els.btnTheme.querySelector('.icon-moon').classList.toggle('hidden', isDark);
    els.btnTheme.querySelector('.icon-sun').classList.toggle('hidden', !isDark);
    try {
      localStorage.setItem('atlas_theme', theme);
    } catch (_) {}
  }

  els.btnTheme.addEventListener('click', () => {
    const next = els.html.getAttribute('data-theme') === 'dark' ? 'light' : 'dark';
    applyTheme(next);
  });

  try {
    const saved = localStorage.getItem('atlas_theme');
    if (saved === 'dark' || saved === 'light') applyTheme(saved);
  } catch (_) {}

  // Mobil lejant çekmecesi
  function toggleMobileLegend(open) {
    const next = typeof open === 'boolean' ? open : !els.legendRail.classList.contains('open');
    els.legendRail.classList.toggle('open', next);
    els.mobileScrim.classList.toggle('hidden', !next);
  }

  els.btnToggleLegendMobile.addEventListener('click', () => toggleMobileLegend());
  els.mobileScrim.addEventListener('click', () => toggleMobileLegend(false));

  // ========================================================================
  // 7. Analiz ve Metodoloji Modalı
  // ========================================================================
  function renderAnalyticsBars() {
    els.analyticsBars.innerHTML = '';
    const sorted = [...groups].sort(
      (a, b) => (meta.groupStats[String(b.id)]?.pct || 0) - (meta.groupStats[String(a.id)]?.pct || 0)
    );
    const maxPct = meta.groupStats[String(sorted[0].id)]?.pct || 1;

    for (const g of sorted) {
      const st = meta.groupStats[String(g.id)] || { px: 0, pct: 0 };
      const visualW = st.pct > 0 ? Math.max(2.5, Math.pow(st.pct / maxPct, 0.36) * 100) : 1;
      const row = document.createElement('button');
      row.className = 'an-row';
      row.title = `${g.name} grubunu haritada izole et`;
      row.innerHTML = `
        <span class="an-label">
          <span class="swatch-dot" style="background:${g.color}"></span>
          <span>${g.name}</span>
        </span>
        <span class="an-track">
          <span class="an-fill" style="width:${visualW.toFixed(1)}%; background:${g.color}"></span>
        </span>
        <span class="an-val">${formatPct(st.pct)}</span>
      `;
      row.addEventListener('click', () => {
        closeModal();
        setExactGroups([g.id], st.pct < 1.0 ? 'beacon' : 'highlight');
        openGroupDrawer(g.id);
        if (g.focusPoints && g.focusPoints.length > 0) {
          engine.flyTo(g.focusPoints[0].x, g.focusPoints[0].y, g.focusPoints[0].zoom);
        }
      });
      els.analyticsBars.appendChild(row);
    }
  }

  function openModal() {
    renderAnalyticsBars();
    els.analyticsModal.classList.remove('hidden');
  }

  function closeModal() {
    els.analyticsModal.classList.add('hidden');
  }

  els.btnAnalytics.addEventListener('click', openModal);
  els.btnCloseModal.addEventListener('click', closeModal);
  els.analyticsModal.addEventListener('click', (e) => {
    if (e.target === els.analyticsModal) closeModal();
  });

  // ========================================================================
  // 8. Klavye Kısayolları
  // ========================================================================
  document.addEventListener('keydown', (e) => {
    const inInput = document.activeElement === els.globalSearch;
    if (e.key === '/' && !inInput) {
      e.preventDefault();
      els.globalSearch.focus();
      return;
    }
    if (e.key === 'Escape') {
      if (!els.analyticsModal.classList.contains('hidden')) {
        closeModal();
      } else if (state.loupe) {
        toggleLoupe(false);
      } else if (state.selectedGroups.size > 0 || state.activeProvince) {
        clearAllFilters(false);
        closeDrawer();
      } else {
        closeDrawer();
      }
      return;
    }
    if (inInput) return;

    if (e.key === 'l' || e.key === 'L') {
      toggleLoupe();
    } else if (e.key === 'p' || e.key === 'P') {
      togglePins();
    } else if (e.key === '+' || e.key === '=') {
      engine.zoomBy(1.35);
    } else if (e.key === '-' || e.key === '_') {
      engine.zoomBy(1 / 1.35);
    } else if (e.key === '0') {
      engine.resetView(true);
    }
  });

  // Mouse wheel horizontal scroll on tours strip
  els.toursScroll.addEventListener(
    'wheel',
    (e) => {
      if (Math.abs(e.deltaY) > Math.abs(e.deltaX)) {
        e.preventDefault();
        els.toursScroll.scrollLeft += e.deltaY;
      }
    },
    { passive: false }
  );

  // İlk kurulum
  renderLegend();
  renderTours();
})();
