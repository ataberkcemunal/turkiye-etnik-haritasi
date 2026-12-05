// Türkiye Etnik Haritası — uygulama kontrolcüsü.
// Tüm coğrafi bilgi (iller, ilçeler, alanlar, kümeler) js/generated/* verisinden okunur.

(function () {
  'use strict';

  const groups = window.ETHNIC_GROUPS;
  const tours = window.REGIONAL_TOURS;
  const meta = window.MAP_META;
  const stats = window.ATLAS_STATS;
  const SOURCES = window.SOURCES;
  const ETNO = window.ETNOGRAFYA || { kaynakNotu: '', iller: {}, ilceler: {} };
  const groupById = new Map(groups.map((g) => [g.id, g]));
  const gstat = (id) => meta.groupStats[String(id)] || { km2: 0, pct: 0, clusters: [], topProvinces: [], topDistricts: [] };

  // ------------------------------------------------------------------ yardımcılar
  const ESC = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };
  const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ESC[c]);

  function normalizeTr(str) {
    return (str || '')
      .toLocaleLowerCase('tr-TR')
      .replace(/ı/g, 'i').replace(/ğ/g, 'g').replace(/ü/g, 'u').replace(/ş/g, 's')
      .replace(/ö/g, 'o').replace(/ç/g, 'c').replace(/â/g, 'a').replace(/î/g, 'i').replace(/û/g, 'u')
      .replace(/\s+/g, ' ')
      .trim();
  }

  /** Dosya adları için ASCII'ye çevirme (Türkçe harfler korunarak okunur kalır). */
  function slugTr(str) {
    return normalizeTr(str).replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
  }

  const nf2 = new Intl.NumberFormat('tr-TR', { maximumFractionDigits: 2, minimumFractionDigits: 2 });
  const nf1 = new Intl.NumberFormat('tr-TR', { maximumFractionDigits: 1, minimumFractionDigits: 1 });
  const nf0 = new Intl.NumberFormat('tr-TR', { maximumFractionDigits: 0 });

  /** Yüzde: en fazla 1 ondalık; 0,1'in altı "<%0,1". */
  // Çubuk ölçeği: Türkler (%75) tüm alana göre gerçek oranında çizilir; kalan gruplar kendi
  // aralarında en büyükleri olan Kürtlere göre doğrusal ölçeklenir. Böylece hem her çubuk doğrusal
  // kalır hem de küçük gruplar Türk çubuğunun gölgesinde kaybolmaz.
  function restMaxPct() {
    return Math.max(...groups.filter((g) => g.id !== 1).map((g) => gstat(g.id).pct), 0.1);
  }
  function barWidth(g, pct, restMax) {
    if (!(pct > 0)) return 0;
    if (g.id === 1) return Math.min(100, pct);
    return Math.max(0.8, (pct / restMax) * 100);
  }

  function formatPct(val) {
    if (!val) return '%0';
    if (val < 0.1) return '<%0,1';
    return `%${nf1.format(val)}`;
  }

  /** Resmi 1965 sayımı yüzdesi: 2 ondalığa kadar kesin değer. */
  function formatCensusPct(val) {
    if (!val) return '%0';
    if (val < 0.01) return '<%0,01';
    return `%${nf2.format(val)}`;
  }

  function isDarkTheme() {
    return document.documentElement.getAttribute('data-theme') === 'dark';
  }

  function groupColor(g) {
    if (!g) return 'transparent';
    return isDarkTheme() && g.darkColor ? g.darkColor : g.color;
  }

  function syncThemeColors() {
    document.querySelectorAll('[data-gid-bg]').forEach((el) => {
      const g = groupById.get(Number(el.dataset.gidBg));
      if (g) el.style.background = groupColor(g);
    });
  }

  function formatKm2(v) {
    if (!v) return '0 km²';
    if (v < 1) return '<1 km²';
    return `${nf0.format(v)} km²`;
  }

  function formatCoord(lat, lon) {
    return `${Math.abs(lat).toFixed(2)}°${lat >= 0 ? 'K' : 'G'}, ${Math.abs(lon).toFixed(2)}°${lon >= 0 ? 'D' : 'B'}`;
  }

  const districtLabel = (d) => (d.m ? `${d.p} (merkez)` : `${d.p} / ${d.n}`);

  // ------------------------------------------------------------------ DOM
  const $ = (id) => document.getElementById(id);
  const els = {
    html: document.documentElement,
    workspace: document.querySelector('.workspace'),
    mapStage: $('mapStage'),
    mapCanvas: $('mapCanvas'),
    loupeLens: $('loupeLens'),
    loupeCanvas: $('loupeCanvas'),
    loupeTag: $('loupeTag'),
    legendRail: $('legendRail'),
    legendList: $('legendList'),
    activeCountBadge: $('activeCountBadge'),
    btnResetSelection: $('btnResetSelection'),
    modeBtns: Array.from(document.querySelectorAll('.mode-btn')),
    activeFiltersBar: $('activeFiltersBar'),
    filterChips: $('filterChips'),
    btnClearFiltersStage: $('btnClearFiltersStage'),
    toursScroll: $('toursScroll'),
    telemetrySwatch: $('telemetrySwatch'),
    telemetryName: $('telemetryName'),
    telemetryCity: $('telemetryCity'),
    telemetryCoords: $('telemetryCoords'),
    telemetryZoom: $('telemetryZoom'),
    inspectorDrawer: $('inspectorDrawer'),
    drawerKicker: $('drawerKicker'),
    drawerBody: $('drawerBody'),
    btnCloseDrawer: $('btnCloseDrawer'),
    globalSearch: $('globalSearch'),
    btnClearSearch: $('btnClearSearch'),
    searchDropdown: $('searchDropdown'),
    btnLoupeTop: $('btnLoupeTop'),
    btnLoupeMap: $('btnLoupeMap'),
    btnTogglePins: $('btnTogglePins'),
    btnLayers: $('btnLayers'),
    layersPopover: $('layersPopover'),
    btnZoomIn: $('btnZoomIn'),
    btnZoomOut: $('btnZoomOut'),
    btnResetView: $('btnResetView'),
    btnFullscreen: $('btnFullscreen'),
    btnAnalytics: $('btnAnalytics'),
    btnOpenSourcesModal: $('btnOpenSourcesModal'),
    analyticsModal: $('analyticsModal'),
    modalContent: $('modalContent'),
    btnCloseModal: $('btnCloseModal'),
    analyticsBars: $('analyticsBars'),
    analyticsTable: $('analyticsTable'),
    researchFilterInput: $('researchFilterInput'),
    researchFilterCount: $('researchFilterCount'),
    researchDirectoryList: $('researchDirectoryList'),
    btnExportPng: $('btnExportPng'),
    btnTheme: $('btnTheme'),
    btnToggleLegendMobile: $('btnToggleLegendMobile'),
    mobileScrim: $('mobileScrim'),
    toast: $('toast')
  };

  const state = {
    selectedGroups: new Set(),
    activeTourId: null,
    activeProvince: null,
    activeDistrict: -1,
    mode: 'highlight',
    loupe: false,
    showPins: false,
    searchIndex: -1,
    searchResults: [],
    modalReturnFocus: null
  };

  let toastTimer = null;
  function showToast(msg) {
    els.toast.textContent = msg;
    els.toast.classList.remove('hidden');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => els.toast.classList.add('hidden'), 2600);
  }

  // ------------------------------------------------------------------ motor
  const engine = new window.AtlasMapEngine({
    canvas: els.mapCanvas,
    stage: els.mapStage,
    loupeCanvas: els.loupeCanvas,
    loupeEl: els.loupeLens,
    loupeTag: els.loupeTag,
    onTelemetry: updateTelemetry,
    onProvinceClick: (prov) => selectProvince(prov, { fly: true }),
    onMapClick: (hit) => {
      if (hit.districtIndex >= 0) selectDistrict(hit.districtIndex, { fly: false });
    }
  });
  const provinces = engine.provinces;
  const districts = engine.districts;

  new ResizeObserver(() => engine.resize(false)).observe(els.mapStage);

  // ------------------------------------------------------------------ lejant
  const groupsByArea = [...groups].sort((a, b) => gstat(b.id).km2 - gstat(a.id).km2 || a.id - b.id);

  function renderLegend() {
    els.legendList.innerHTML = '';
    const hasSel = state.selectedGroups.size > 0;
    const restMax = restMaxPct();
    for (const g of groupsByArea) {
      const st = gstat(g.id);
      const sel = state.selectedGroups.has(g.id);
      // Türkler tüm alana göre, diğerleri Kürtlere göre (bkz. barWidth)
      const barW = barWidth(g, st.pct, restMax);
      const row = document.createElement('div');
      row.className = 'legend-row' + (sel ? ' selected' : hasSel ? ' dimmed' : '') + (st.km2 ? '' : ' empty');
      row.setAttribute('role', 'listitem');
      row.innerHTML = `
        <button type="button" class="legend-main" aria-pressed="${sel}" title="${esc(g.name)} grubunu haritada ${sel ? 'gizle' : 'göster'}">
          <span class="legend-swatch" data-gid-bg="${g.id}" style="background:${groupColor(g)}" aria-hidden="true"></span>
          <span class="legend-body">
            <span class="legend-top">
              <span class="legend-name">${esc(g.name)}</span>
              <span class="legend-pct">${formatPct(st.pct)}</span>
            </span>
            <span class="legend-bar-track" aria-hidden="true">
              <span class="legend-bar-fill" data-gid-bg="${g.id}" style="width:${barW.toFixed(2)}%; background:${groupColor(g)}"></span>
            </span>
          </span>
        </button>
        <button type="button" class="legend-info-btn" aria-label="${esc(g.name)} profilini aç" title="Profil">
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><circle cx="12" cy="12" r="10"/><line x1="12" y1="16" x2="12" y2="12"/><line x1="12" y1="8" x2="12.01" y2="8"/></svg>
        </button>`;
      const main = row.querySelector('.legend-main');
      main.addEventListener('mouseenter', () => state.mode !== 'original' && engine.setHoverGroup(g.id));
      main.addEventListener('mouseleave', () => engine.setHoverGroup(null));
      main.addEventListener('focus', () => state.mode !== 'original' && engine.setHoverGroup(g.id));
      main.addEventListener('blur', () => engine.setHoverGroup(null));
      main.addEventListener('click', () => toggleGroupSelection(g.id));
      row.querySelector('.legend-info-btn').addEventListener('click', () => openGroupDrawer(g.id));
      els.legendList.appendChild(row);
    }
    const n = state.selectedGroups.size;
    els.activeCountBadge.textContent = n > 0 ? `${n} seçili` : `${groups.length} grup`;
    els.btnResetSelection.classList.toggle('hidden', n === 0);
    renderActiveChips();
  }

  function toggleGroupSelection(id) {
    state.activeTourId = null;
    updateTourPills();
    if (state.selectedGroups.has(id)) state.selectedGroups.delete(id);
    else {
      state.selectedGroups.add(id);
      if (state.mode === 'original') setMode('highlight');
      openGroupDrawer(id);
    }
    engine.setSelectedGroups(state.selectedGroups);
    renderLegend();
  }

  function setExactGroups(ids, modeOverride = null) {
    state.selectedGroups = new Set(ids);
    if (modeOverride) setMode(modeOverride);
    else if (state.mode === 'original' && state.selectedGroups.size) setMode('highlight');
    engine.setSelectedGroups(state.selectedGroups);
    renderLegend();
  }

  function clearSelection() {
    state.activeProvince = null;
    state.activeDistrict = -1;
    engine.setActiveProvince(null);
  }

  function clearAllFilters(resetCamera = false) {
    state.selectedGroups.clear();
    state.activeTourId = null;
    clearSelection();
    engine.setHoverGroup(null);
    engine.setSelectedGroups(state.selectedGroups);
    renderLegend();
    updateTourPills();
    if (resetCamera) engine.resetView(true);
  }

  function renderActiveChips() {
    const ids = [...state.selectedGroups];
    const any = ids.length > 0 || !!state.activeProvince;
    els.activeFiltersBar.classList.toggle('hidden', !any);
    if (!any) return;
    els.filterChips.innerHTML = '';
    if (state.activeProvince) {
      const label = state.activeDistrict >= 0 ? districtLabel(districts[state.activeDistrict]) : state.activeProvince.name;
      const chip = document.createElement('span');
      chip.className = 'filter-chip';
      chip.innerHTML = `<span>${esc(label)}</span><button type="button" aria-label="${esc(label)} seçimini kaldır">×</button>`;
      chip.querySelector('button').addEventListener('click', () => {
        clearSelection();
        renderActiveChips();
      });
      els.filterChips.appendChild(chip);
    }
    for (const id of ids) {
      const g = groupById.get(id);
      const chip = document.createElement('span');
      chip.className = 'filter-chip';
      chip.innerHTML = `<span class="swatch-dot" data-gid-bg="${g.id}" style="background:${groupColor(g)}"></span><span>${esc(g.name)}</span><button type="button" aria-label="${esc(g.name)} filtresini kaldır">×</button>`;
      chip.querySelector('button').addEventListener('click', () => toggleGroupSelection(id));
      els.filterChips.appendChild(chip);
    }
  }

  function setMode(mode) {
    state.mode = mode;
    engine.setMode(mode);
    els.modeBtns.forEach((b) => {
      b.classList.toggle('active', b.dataset.mode === mode);
      b.setAttribute('aria-pressed', String(b.dataset.mode === mode));
    });
  }
  els.modeBtns.forEach((b) =>
    b.addEventListener('click', () => {
      setMode(b.dataset.mode);
      if (b.dataset.mode === 'beacon' && state.selectedGroups.size === 0) {
        showToast('Küme halkalarını görmek için lejanttan bir grup seçin');
      }
    })
  );
  els.btnResetSelection.addEventListener('click', () => clearAllFilters(false));
  els.btnClearFiltersStage.addEventListener('click', () => clearAllFilters(true));

  // ------------------------------------------------------------------ bileşim yardımcıları
  /** comp: [[grupId, yüzde, km²], ...] */
  function compositionHtml(comp, { limit = 8 } = {}) {
    if (!comp || !comp.length) return '<p class="muted">Bu birim için harita verisi yok.</p>';
    const shown = comp.slice(0, limit);
    const rest = comp.slice(limit);
    const rows = shown
      .map(([id, pct, km2]) => {
        const g = groupById.get(id);
        return `
        <button type="button" class="comp-item" data-comp-gid="${id}" title="${esc(g.name)} grubunu haritada vurgula">
          <span class="comp-head">
            <span class="comp-head-left"><span class="swatch-dot" data-gid-bg="${g.id}" style="background:${groupColor(g)}"></span><span>${esc(g.name)}</span></span>
            <span class="comp-pct">${formatPct(pct)} · ${formatKm2(km2)}</span>
          </span>
          <span class="comp-track"><span class="comp-fill" data-gid-bg="${g.id}" style="width:${Math.max(0.8, pct).toFixed(2)}%; background:${groupColor(g)}"></span></span>
        </button>`;
      })
      .join('');
    const restPct = rest.reduce((s, r) => s + r[1], 0);
    return `<div class="comp-list">${rows}</div>${rest.length ? `<p class="muted">Diğer ${rest.length} grup: ${formatPct(restPct)}</p>` : ''}`;
  }

  function bindCompositionRows() {
    els.drawerBody.querySelectorAll('[data-comp-gid]').forEach((row) =>
      row.addEventListener('click', () => {
        const gid = Number(row.dataset.compGid);
        setExactGroups([gid], gstat(gid).pct < 1.2 ? 'beacon' : 'highlight');
      })
    );
  }

  function sumComposition(list) {
    const km = new Map();
    let total = 0;
    for (const comp of list) for (const [id, , k] of comp) { km.set(id, (km.get(id) || 0) + k); total += k; }
    return [...km.entries()].map(([id, k]) => [id, (k / total) * 100, k]).sort((a, b) => b[2] - a[2]);
  }

  // ------------------------------------------------------------------ keşif rotaları
  function tourBounds(t) {
    let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
    for (const name of t.provinces) {
      const p = engine.provinceByName.get(name);
      if (!p) continue;
      x0 = Math.min(x0, p.bb[0]); y0 = Math.min(y0, p.bb[1]); x1 = Math.max(x1, p.bb[2]); y1 = Math.max(y1, p.bb[3]);
    }
    return [x0, y0, x1, y1];
  }

  function renderTours() {
    els.toursScroll.innerHTML = '';
    for (const t of tours) {
      const b = document.createElement('button');
      b.type = 'button';
      b.className = 'tour-pill';
      b.dataset.tourId = t.id;
      b.setAttribute('aria-pressed', 'false');
      b.innerHTML = `<span class="tour-dots" aria-hidden="true">${t.groups.slice(0, 4).map((id) => `<span data-gid-bg="${id}" style="background:${groupColor(groupById.get(id))}"></span>`).join('')}</span><span>${esc(t.title)}</span>`;
      b.addEventListener('click', () => activateTour(t));
      els.toursScroll.appendChild(b);
    }
  }

  function updateTourPills() {
    els.toursScroll.querySelectorAll('.tour-pill').forEach((p) => {
      const on = p.dataset.tourId === state.activeTourId;
      p.classList.toggle('active', on);
      p.setAttribute('aria-pressed', String(on));
    });
  }

  function activateTour(t) {
    if (state.activeTourId === t.id) {
      clearAllFilters(true);
      closeDrawer();
      return;
    }
    state.activeTourId = t.id;
    clearSelection();
    setExactGroups(t.groups, 'beacon');
    updateTourPills();
    engine.flyToBounds(...tourBounds(t));
    openTourDrawer(t);
  }

  function openTourDrawer(t) {
    const comp = sumComposition(t.provinces.map((n) => stats.provinces[engine.provinceByName.get(n).index].comp));
    const totalKm2 = t.provinces.reduce((s, n) => s + engine.provinceByName.get(n).km2, 0);
    const provChips = t.provinces.map((n) => `<button type="button" class="action-chip" data-prov-name="${esc(n)}">${esc(n)}</button>`).join('');
    openDrawer('Keşif Rotası', `
      <div>
        <h3 class="profile-title">${esc(t.title)}</h3>
        <p class="profile-family">${esc(t.subtitle)}</p>
      </div>
      <div class="drawer-section">
        <h4>Bölgedeki alan dağılımı (${formatKm2(totalKm2)})</h4>
        ${compositionHtml(comp)}
      </div>
      <div class="drawer-section"><h4>İller</h4><div class="chip-wrap">${provChips}</div></div>
      <div class="drawer-cta-row">
        <button type="button" class="primary-btn" id="btnTourOriginal">${state.mode === 'original' ? 'Grupları vurgula' : 'Orijinal renklerle gör'}</button>
        <button type="button" class="secondary-btn" id="btnTourReset">Tüm harita</button>
      </div>`);
    bindCompositionRows();
    bindProvinceChips();
    $('btnTourOriginal').addEventListener('click', (e) => {
      setMode(state.mode === 'original' ? 'beacon' : 'original');
      e.currentTarget.textContent = state.mode === 'original' ? 'Grupları vurgula' : 'Orijinal renklerle gör';
    });
    $('btnTourReset').addEventListener('click', () => {
      clearAllFilters(true);
      closeDrawer();
    });
  }

  // ------------------------------------------------------------------ telemetri
  function updateTelemetry(info) {
    els.telemetryZoom.textContent = `%${info.zoomPct}`;
    if (!info.insideMap) {
      els.telemetrySwatch.style.background = 'transparent';
      els.telemetryName.textContent = info.lat === undefined ? 'Harita üzerinde gezinin' : 'Türkiye dışı / su';
      els.telemetryCity.textContent = '—';
      if (info.lat !== undefined) els.telemetryCoords.textContent = formatCoord(info.lat, info.lon);
      return;
    }
    els.telemetrySwatch.style.background = info.group ? groupColor(info.group) : 'transparent';
    if (info.group) els.telemetrySwatch.dataset.gidBg = String(info.group.id);
    else delete els.telemetrySwatch.dataset.gidBg;
    els.telemetryName.textContent = info.group ? info.group.name : 'Göl / veri yok';
    els.telemetryCity.textContent = districtLabel(info.district);
    els.telemetryCoords.textContent = formatCoord(info.lat, info.lon);
  }

  // ------------------------------------------------------------------ çekmece
  let drawerReturnFocus = null;
  function openDrawer(kicker, html) {
    if (els.inspectorDrawer.classList.contains('hidden')) drawerReturnFocus = document.activeElement;
    els.drawerKicker.textContent = kicker;
    els.drawerBody.innerHTML = html;
    els.drawerBody.scrollTop = 0;
    els.inspectorDrawer.classList.remove('hidden');
  }
  function closeDrawer() {
    if (els.inspectorDrawer.classList.contains('hidden')) return;
    els.inspectorDrawer.classList.add('hidden');
    if (drawerReturnFocus && document.contains(drawerReturnFocus)) drawerReturnFocus.focus();
    drawerReturnFocus = null;
  }
  els.btnCloseDrawer.addEventListener('click', closeDrawer);

  function bindProvinceChips() {
    els.drawerBody.querySelectorAll('[data-prov-name]').forEach((b) =>
      b.addEventListener('click', () => selectProvince(engine.provinceByName.get(b.dataset.provName), { fly: true }))
    );
    els.drawerBody.querySelectorAll('[data-district-idx]').forEach((b) =>
      b.addEventListener('click', () => selectDistrict(Number(b.dataset.districtIdx), { fly: true }))
    );
  }

  function districtIndexByName(il, ilce) {
    return districts.findIndex((d) => d.p === il && d.n === ilce);
  }

  function openGroupDrawer(id) {
    const g = groupById.get(id);
    const st = gstat(id);
    const solo = state.selectedGroups.has(id) && state.selectedGroups.size === 1;

    const clusters = (st.clusters || []).filter((c) => c.il).slice(0, 6);
    const focus = clusters
      .map((c, i) => `
        <button type="button" class="focus-btn" data-cluster="${i}">
          <span>${esc(c.ilce && c.ilce !== c.il ? `${c.il} / ${c.ilce}` : c.il)} <span class="muted">· ${formatKm2(c.km2)}</span></span>
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><polyline points="9 18 15 12 9 6"/></svg>
        </button>`)
      .join('');
    const provRows = (st.topProvinces || []).slice(0, 8)
      .map(([il, km2, pay]) => `<tr><th scope="row"><button type="button" class="link-btn" data-prov-name="${esc(il)}">${esc(il)}</button></th><td>${formatKm2(km2)}</td><td>${formatPct(pay)}</td></tr>`)
      .join('');
    const distRows = (st.topDistricts || []).slice(0, 8)
      .map(([il, ilce, km2, pay]) => `<tr><th scope="row"><button type="button" class="link-btn" data-district-idx="${districtIndexByName(il, ilce)}">${esc(ilce === il ? `${il} (merkez)` : `${il} / ${ilce}`)}</button></th><td>${formatKm2(km2)}</td><td>${formatPct(pay)}</td></tr>`)
      .join('');
    const compare = (g.compareWith || [])
      .map((cid) => {
        const o = groupById.get(cid);
        return `<button type="button" class="action-chip" data-compare-id="${cid}"><span class="swatch-dot" data-gid-bg="${o.id}" style="background:${groupColor(o)}"></span><span>+ ${esc(o.name)}</span></button>`;
      })
      .join('');

    openDrawer('Grup Profili', `
      <div class="profile-hero">
        <div class="profile-swatch-lg" data-gid-bg="${g.id}" style="background:${groupColor(g)}"></div>
        <div>
          <h3 class="profile-title">${esc(g.name)}</h3>
          <p class="profile-family">${esc(g.family)}</p>
        </div>
      </div>
      <div class="stat-strip">
        <div class="stat-box"><span class="stat-label">Haritadaki alan</span><span class="stat-value">${formatKm2(st.km2)}</span></div>
        <div class="stat-box"><span class="stat-label">Kara alanına oranı</span><span class="stat-value">${formatPct(st.pct)}</span></div>
        <div class="stat-box"><span class="stat-label">İl / ilçe</span><span class="stat-value">${st.ilSayisi || 0} / ${st.ilceSayisi || 0}</span></div>
      </div>
      ${st.km2 ? `<div class="drawer-cta-row">
        <button type="button" class="primary-btn" id="btnDrawerIsolate">${solo ? 'Tüm haritayı göster' : 'Haritada yalnızca bunu göster'}</button>
        ${clusters.length ? '<button type="button" class="secondary-btn" id="btnDrawerBeacon">En büyük kümeye git</button>' : ''}
      </div>` : ''}
      <div class="drawer-section">
        <h4>Genel bakış</h4>
        <p>${esc(g.summary)}</p>
        ${g.note ? `<p class="muted">${esc(g.note)}</p>` : ''}
      </div>
      ${g.subgroups ? `<div class="drawer-section"><h4>Alt gruplar ve kollar</h4><p>${esc(g.subgroups)}</p></div>` : ''}
      ${g.census1965 ? `<div class="drawer-section">
        <div class="etno-card">
          <div class="etno-card-head"><h4>1965 Resmi Anadil Sayımı</h4><span class="etno-badge">DİE 1965</span></div>
          <p>${esc(g.census1965)}</p>
        </div>
      </div>` : ''}
      ${g.history ? `<div class="drawer-section"><h4>Tarihsel yerleşme ve göç</h4><p>${esc(g.history)}</p></div>` : ''}
      ${g.mapNote ? `<div class="drawer-section">
        <div class="etno-note-callout">
          <h4>Harita doğrulama notu</h4>
          <p>${esc(g.mapNote)}</p>
        </div>
      </div>` : ''}
      ${provRows ? `<div class="drawer-section"><h4>En geniş alan kapladığı iller</h4>
        <table class="data-table"><thead><tr><th scope="col">İl</th><th scope="col">Alan</th><th scope="col">İlin payı</th></tr></thead><tbody>${provRows}</tbody></table></div>` : ''}
      ${distRows ? `<div class="drawer-section"><h4>En geniş alan kapladığı ilçeler</h4>
        <table class="data-table"><thead><tr><th scope="col">İlçe</th><th scope="col">Alan</th><th scope="col">İlçenin payı</th></tr></thead><tbody>${distRows}</tbody></table></div>` : ''}
      ${focus ? `<div class="drawer-section"><h4>En büyük kümeler (${st.kumeSayisi} küme)</h4><div class="focus-btn-list">${focus}</div></div>` : ''}
      ${compare ? `<div class="drawer-section"><h4>Birlikte karşılaştır</h4><div class="chip-wrap">${compare}</div></div>` : ''}
      <p class="muted small">Alanlar 3580×1504 kayıpsız kaynak haritadan ölçülmüştür; nüfus değil, boyanan yüzeydir. Akademik kaynaklar: DİE 1965, Andrews (1989/2002), Nişanyan Yeradları, KONDA (2006).</p>`);

    const iso = $('btnDrawerIsolate');
    if (iso) iso.addEventListener('click', () => {
      if (solo) clearAllFilters(false);
      else setExactGroups([id], st.pct < 1.2 ? 'beacon' : 'highlight');
      openGroupDrawer(id);
    });
    const beacon = $('btnDrawerBeacon');
    if (beacon) beacon.addEventListener('click', () => {
      setExactGroups([id], 'beacon');
      const c = clusters[0];
      engine.flyToBounds(c.x - c.w / 2, c.y - c.h / 2, c.x + c.w / 2, c.y + c.h / 2, 7);
    });
    els.drawerBody.querySelectorAll('[data-cluster]').forEach((b) =>
      b.addEventListener('click', () => {
        if (!state.selectedGroups.has(id)) setExactGroups([id], st.pct < 1.2 ? 'beacon' : 'highlight');
        const c = clusters[Number(b.dataset.cluster)];
        engine.flyToBounds(c.x - c.w / 2, c.y - c.h / 2, c.x + c.w / 2, c.y + c.h / 2, 7);
      })
    );
    bindProvinceChips();
    els.drawerBody.querySelectorAll('[data-compare-id]').forEach((b) =>
      b.addEventListener('click', () => {
        const next = new Set(state.selectedGroups);
        next.add(id);
        next.add(Number(b.dataset.compareId));
        setExactGroups(next, 'highlight');
      })
    );
  }

  function census1965Html(c1965, { compact = false, provName = '' } = {}) {
    if (!c1965 || !c1965.diller || !c1965.diller.length) return '';
    const rows = c1965.diller.slice(0, compact ? 5 : 12)
      .map(([lang, count, pct]) => `<tr><th scope="row">${esc(lang)}</th><td>${nf0.format(count)}</td><td>${formatCensusPct(pct)}</td></tr>`)
      .join('');
    const title = compact ? `1965 İl Anadil Referansı (${provName})` : '1965 Resmi Nüfus Sayımı — Anadil';
    const sub = compact
      ? `Resmi anadil sayımı il düzeyindedir (1965 toplam: ${nf0.format(c1965.nufus)} kişi).`
      : `Toplam 1965 nüfusu: ${nf0.format(c1965.nufus)} kişi (anadil verilerinin yayımlandığı son resmi sayım).`;
    return `
      <div class="drawer-section">
        <div class="etno-card census-box">
          <div class="etno-card-head"><h4>${esc(title)}</h4><span class="etno-badge">DİE 1965</span></div>
          <p class="muted small">${esc(sub)}</p>
          ${c1965.not ? `<p class="census-note">${esc(c1965.not)}</p>` : ''}
          <table class="data-table census-table">
            <thead><tr><th scope="col">Anadil</th><th scope="col">Kişi</th><th scope="col">Oran</th></tr></thead>
            <tbody>${rows}</tbody>
          </table>
        </div>
      </div>`;
  }

  function selectProvince(prov, { fly = true } = {}) {
    if (!prov) return;
    state.activeProvince = prov;
    state.activeDistrict = -1;
    state.activeTourId = null;
    engine.setActiveProvince(prov);
    updateTourPills();
    renderActiveChips();
    if (fly) engine.flyToBounds(...prov.bb);

    const st = stats.provinces[prov.index];
    const pe = ETNO.iller[prov.name];
    const provDistricts = districts.map((d, k) => ({ d, k })).filter((o) => o.d.p === prov.name)
      .sort((a, b) => (b.d.m ? 1 : 0) - (a.d.m ? 1 : 0) || a.d.n.localeCompare(b.d.n, 'tr'));
    const distRows = provDistricts.map(({ d, k }) => {
      const comp = stats.districts[k];
      const top = comp[0] ? groupById.get(comp[0][0]) : null;
      return `<tr><th scope="row"><button type="button" class="link-btn" data-district-idx="${k}">${esc(d.m ? `${d.n} (merkez)` : d.n)}</button></th>
        <td>${top ? `<span class="swatch-dot" data-gid-bg="${top.id}" style="background:${groupColor(top)}"></span> ${esc(top.name)} ${formatPct(comp[0][1])}` : '—'}</td></tr>`;
    }).join('');

    openDrawer('İl', `
      <div class="profile-hero">
        <div class="profile-swatch-lg plate-badge">${esc(prov.plate)}</div>
        <div><h3 class="profile-title">${esc(prov.name)}</h3><p class="profile-family">${esc(prov.region)} Bölgesi · ${provDistricts.length} ilçe · ${formatKm2(prov.km2)}</p></div>
      </div>
      <div class="drawer-section">
        <h4>Haritadaki alan dağılımı</h4>
        <p class="muted small">İl sınırları içindeki boyalı alanın eşit alanlı (km²) dağılımı. Satıra tıklayarak grubu haritada vurgulayın.</p>
        ${compositionHtml(st.comp)}
      </div>
      ${pe && pe.ozet ? `<div class="drawer-section"><h4>Etnografik ve tarihsel profil</h4><p>${esc(pe.ozet)}</p></div>` : ''}
      ${pe && pe.c1965 ? census1965Html(pe.c1965) : ''}
      ${pe && pe.haritaNotu ? `<div class="drawer-section">
        <div class="etno-note-callout">
          <h4>Kaynak harita doğrulama notu</h4>
          <p>${esc(pe.haritaNotu)}</p>
        </div>
      </div>` : ''}
      <div class="drawer-section">
        <h4>İlçeler ve baskın renk</h4>
        <table class="data-table"><thead><tr><th scope="col">İlçe</th><th scope="col">En geniş grup</th></tr></thead><tbody>${distRows}</tbody></table>
      </div>
      <p class="muted small">Etnografik notlar: DİE 1965 Genel Nüfus Sayımı, P. A. Andrews (1989/2002), Nişanyan Yeradları, KONDA (2006).</p>
      <div class="drawer-cta-row"><button type="button" class="secondary-btn" id="btnProvReset">Tüm Türkiye</button></div>`);
    bindCompositionRows();
    bindProvinceChips();
    $('btnProvReset').addEventListener('click', () => {
      clearSelection();
      renderActiveChips();
      engine.resetView(true);
    });
  }

  function selectDistrict(k, { fly = true } = {}) {
    if (k < 0) return;
    const d = districts[k];
    const prov = engine.provinceByName.get(d.p);
    state.activeProvince = prov;
    state.activeDistrict = k;
    state.activeTourId = null;
    engine.setActiveDistrict(k);
    updateTourPills();
    renderActiveChips();
    if (fly) engine.flyTo(d.x, d.y, Math.max(3.5, Math.min(8, 60 / Math.sqrt(Math.max(d.a, 30)) * 2.2)));

    const dKey = `${d.p}/${d.n}`;
    const distNote = ETNO.ilceler[dKey];
    const pe = ETNO.iller[d.p];
    const comp = stats.districts[k];
    const isHomogeneousTurkish = comp.length === 1 && comp[0][0] === 1;
    const districtEtnoHtml = distNote
      ? `<div class="drawer-section">
          <div class="etno-card">
            <div class="etno-card-head"><h4>İlçe etnografik notu</h4><span class="etno-badge">Araştırma</span></div>
            <p>${esc(distNote)}</p>
          </div>
        </div>`
      : pe && pe.ozet
        ? `<div class="drawer-section">
            <div class="etno-card">
              <div class="etno-card-head"><h4>İlçe ve il etnografik bağlamı</h4><span class="etno-badge">${esc(d.p)}</span></div>
              <p>${esc(isHomogeneousTurkish
                ? 'Kaynak harita bu ilçeyi kırsal yüzey olarak bütünüyle Türkler renginde gösterir; il genelindeki tarihsel ve etnografik çerçeve aşağıdadır.'
                : 'Bu ilçenin kaynak haritadaki alan dağılımı yukarıda verilmiştir; il genelindeki tarihsel ve etnografik çerçeve aşağıdadır.')}</p>
              <p class="muted">${esc(pe.ozet)}</p>
            </div>
          </div>`
        : '';

    openDrawer('İlçe', `
      <div class="profile-hero">
        <div class="profile-swatch-lg plate-badge">${esc(d.pl)}</div>
        <div><h3 class="profile-title">${esc(d.m ? `${d.n} (merkez)` : d.n)}</h3><p class="profile-family">${esc(d.p)} · ${formatKm2(d.a)}</p></div>
      </div>
      <div class="drawer-section"><h4>Haritadaki alan dağılımı</h4>${compositionHtml(comp)}</div>
      ${districtEtnoHtml}
      ${pe && pe.c1965 ? census1965Html(pe.c1965, { compact: true, provName: d.p }) : ''}
      ${pe && pe.haritaNotu ? `<div class="drawer-section">
        <div class="etno-note-callout">
          <h4>${esc(d.p)} — harita doğrulama notu</h4>
          <p>${esc(pe.haritaNotu)}</p>
        </div>
      </div>` : ''}
      <div class="drawer-cta-row">
        <button type="button" class="primary-btn" data-prov-name="${esc(d.p)}">${esc(d.p)} ilini incele</button>
        <button type="button" class="secondary-btn" id="btnDistReset">Tüm Türkiye</button>
      </div>`);
    bindCompositionRows();
    bindProvinceChips();
    $('btnDistReset').addEventListener('click', () => {
      clearSelection();
      renderActiveChips();
      engine.resetView(true);
    });
  }

  // ------------------------------------------------------------------ arama
  function rankName(nq, q) {
    if (nq === q) return 0;
    if (nq.startsWith(q)) return 1;
    if (nq.split(/[\s/()-]+/).some((w) => w.startsWith(q))) return 2;
    if (nq.includes(q)) return 3;
    return -1;
  }

  const searchIndex = {
    groups: groups.map((g) => ({ g, n: normalizeTr(g.name), f: normalizeTr(g.family), s: normalizeTr(g.subgroups || '') })),
    provinces: provinces.map((p) => ({ p, n: normalizeTr(p.name), r: normalizeTr(p.region) })),
    districts: districts.map((d, k) => ({ d, k, n: normalizeTr(d.n), full: normalizeTr(`${d.p} ${d.n}`) })),
    tours: tours.map((t) => ({ t, n: normalizeTr(`${t.title} ${t.subtitle}`) }))
  };

  function runSearch(raw) {
    const q = normalizeTr(raw);
    els.btnClearSearch.classList.toggle('hidden', raw.length === 0);
    if (!q) {
      hideSearch();
      return;
    }
    const plate = /^\d{1,2}$/.test(q) ? q.padStart(2, '0') : null;
    const take = (list, n) => list.filter((o) => o.rank >= 0).sort((a, b) => a.rank - b.rank || a.label.localeCompare(b.label, 'tr')).slice(0, n);

    const mGroups = take(searchIndex.groups.map(({ g, n, f, s }) => {
      const r = rankName(n, q);
      return { type: 'group', item: g, label: g.name, rank: r >= 0 ? r : f.includes(q) ? 4 : s.includes(q) ? 5 : -1 };
    }), 5);
    const mProv = take(searchIndex.provinces.map(({ p, n, r }) => ({
      type: 'province', item: p, label: p.name,
      rank: plate && p.plate === plate ? 0 : plate ? -1 : (rankName(n, q) >= 0 ? rankName(n, q) : r.startsWith(q) ? 4 : -1)
    })), 6);
    const mDist = plate ? [] : take(searchIndex.districts.filter(({ d }) => !d.m).map(({ d, k, n, full }) => ({
      type: 'district', item: d, k, label: d.n,
      rank: rankName(n, q) >= 0 ? rankName(n, q) : full.includes(q) ? 4 : -1
    })), 7);
    const mTours = plate ? [] : take(searchIndex.tours.map(({ t, n }) => ({ type: 'tour', item: t, label: t.title, rank: rankName(n, q) })), 3);

    // Tam eşleşen il ve ilçeler (ör. "Merkez" olmayan aynı adlı ilçeler) üstte
    state.searchResults = [...mProv, ...mGroups, ...mDist, ...mTours];
    state.searchIndex = state.searchResults.length ? 0 : -1;
    renderSearchDropdown({ mGroups, mProv, mDist, mTours });
  }

  function hideSearch() {
    els.searchDropdown.classList.add('hidden');
    els.globalSearch.setAttribute('aria-expanded', 'false');
    els.globalSearch.removeAttribute('aria-activedescendant');
    state.searchResults = [];
    state.searchIndex = -1;
  }

  function renderSearchDropdown({ mGroups, mProv, mDist, mTours }) {
    els.searchDropdown.innerHTML = '';
    els.globalSearch.setAttribute('aria-expanded', 'true');
    els.searchDropdown.classList.remove('hidden');
    if (!state.searchResults.length) {
      els.searchDropdown.innerHTML = '<div class="search-empty" role="status">Eşleşen il, ilçe, grup veya rota bulunamadı.</div>';
      return;
    }
    let idx = 0;
    const section = (title, list, inner) => {
      if (!list.length) return;
      const h = document.createElement('div');
      h.className = 'search-group-heading';
      h.textContent = title;
      h.setAttribute('role', 'presentation');
      els.searchDropdown.appendChild(h);
      for (const entry of list) {
        const my = state.searchResults.indexOf(entry);
        const el = document.createElement('div');
        el.className = 'search-item' + (my === state.searchIndex ? ' active' : '');
        el.id = `search-opt-${idx++}`;
        el.setAttribute('role', 'option');
        el.setAttribute('aria-selected', String(my === state.searchIndex));
        el.dataset.idx = String(my);
        el.innerHTML = inner(entry);
        el.addEventListener('mousedown', (e) => e.preventDefault());
        el.addEventListener('click', () => executeSearchResult(entry));
        els.searchDropdown.appendChild(el);
      }
    };
    section('İller', mProv, (e) => `<span class="search-item-left"><span class="search-plate">${e.item.plate}</span><span>${esc(e.item.name)}</span></span><span class="search-item-meta">${esc(e.item.region)}</span>`);
    section('Gruplar', mGroups, (e) => `<span class="search-item-left"><span class="swatch-dot" data-gid-bg="${e.item.id}" style="background:${groupColor(e.item)}"></span><span>${esc(e.item.name)}</span></span><span class="search-item-meta">${formatPct(gstat(e.item.id).pct)}</span>`);
    section('İlçeler', mDist, (e) => `<span class="search-item-left"><span class="search-plate">${e.item.pl}</span><span>${esc(e.item.n)}</span></span><span class="search-item-meta">${esc(e.item.p)}</span>`);
    section('Keşif rotaları', mTours, (e) => `<span class="search-item-left"><span>${esc(e.item.title)}</span></span><span class="search-item-meta">Rota</span>`);
    updateSearchHighlight();
  }

  function updateSearchHighlight() {
    els.searchDropdown.querySelectorAll('.search-item').forEach((el) => {
      const on = Number(el.dataset.idx) === state.searchIndex;
      el.classList.toggle('active', on);
      el.setAttribute('aria-selected', String(on));
      if (on) {
        els.globalSearch.setAttribute('aria-activedescendant', el.id);
        el.scrollIntoView({ block: 'nearest' });
      }
    });
  }

  function executeSearchResult(entry) {
    hideSearch();
    els.globalSearch.blur();
    if (entry.type === 'group') {
      const g = entry.item;
      const st = gstat(g.id);
      setExactGroups([g.id], st.pct < 1.2 ? 'beacon' : 'highlight');
      openGroupDrawer(g.id);
      const c = (st.clusters || [])[0];
      if (c && st.pct < 5) engine.flyToBounds(c.x - c.w / 2, c.y - c.h / 2, c.x + c.w / 2, c.y + c.h / 2, 5);
    } else if (entry.type === 'province') {
      selectProvince(entry.item, { fly: true });
    } else if (entry.type === 'district') {
      selectDistrict(entry.k, { fly: true });
    } else if (entry.type === 'tour') {
      activateTour(entry.item);
    }
  }

  els.globalSearch.setAttribute('role', 'combobox');
  els.globalSearch.setAttribute('aria-controls', 'searchDropdown');
  els.globalSearch.setAttribute('aria-autocomplete', 'list');
  els.globalSearch.setAttribute('aria-expanded', 'false');
  els.globalSearch.addEventListener('input', (e) => runSearch(e.target.value));
  els.globalSearch.addEventListener('focus', () => els.globalSearch.value.trim() && runSearch(els.globalSearch.value));
  els.btnClearSearch.addEventListener('click', () => {
    els.globalSearch.value = '';
    runSearch('');
    els.globalSearch.focus();
  });
  els.globalSearch.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') {
      e.stopPropagation();
      if (!els.searchDropdown.classList.contains('hidden')) hideSearch();
      else els.globalSearch.blur();
      return;
    }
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
    }
  });

  document.addEventListener('click', (e) => {
    if (!e.target.closest('.search-wrap')) els.searchDropdown.classList.add('hidden');
    if (!e.target.closest('#layersPopover') && !e.target.closest('#btnLayers')) setLayersOpen(false);
  });

  function setLayersOpen(open) {
    els.layersPopover.classList.toggle('hidden', !open);
    els.btnLayers.setAttribute('aria-expanded', String(open));
  }
  els.btnLayers.addEventListener('click', () => setLayersOpen(els.layersPopover.classList.contains('hidden')));
  els.layersPopover.querySelectorAll('input[data-layer]').forEach((chk) =>
    chk.addEventListener('change', () => engine.setLayer(chk.dataset.layer, chk.checked))
  );

  // ------------------------------------------------------------------ araçlar
  function toggleLoupe(force) {
    state.loupe = typeof force === 'boolean' ? force : !state.loupe;
    engine.setLoupeActive(state.loupe);
    els.btnLoupeTop.setAttribute('aria-pressed', String(state.loupe));
    els.btnLoupeMap.setAttribute('aria-pressed', String(state.loupe));
  }

  function togglePins(force) {
    state.showPins = typeof force === 'boolean' ? force : !state.showPins;
    engine.setShowPins(state.showPins);
    els.btnTogglePins.setAttribute('aria-pressed', String(state.showPins));
  }

  els.btnLoupeTop.addEventListener('click', () => toggleLoupe());
  els.btnLoupeMap.addEventListener('click', () => toggleLoupe());
  els.btnTogglePins.addEventListener('click', () => togglePins());
  els.btnZoomIn.addEventListener('click', () => engine.zoomBy(1.4));
  els.btnZoomOut.addEventListener('click', () => engine.zoomBy(1 / 1.4));
  els.btnResetView.addEventListener('click', () => engine.resetView(true));

  els.btnFullscreen.addEventListener('click', () => {
    if (!document.fullscreenElement) els.workspace.requestFullscreen?.().catch(() => showToast('Tam ekran bu tarayıcıda kullanılamıyor'));
    else document.exitFullscreen?.().catch(() => {});
  });
  document.addEventListener('fullscreenchange', () => {
    els.btnFullscreen.setAttribute('aria-pressed', String(!!document.fullscreenElement));
  });

  els.btnExportPng.addEventListener('click', async () => {
    const names = [...state.selectedGroups].map((id) => groupById.get(id).name);
    const where = state.activeDistrict >= 0 ? districtLabel(districts[state.activeDistrict]) : state.activeProvince ? state.activeProvince.name : '';
    const subtitle = [names.length ? `Seçili: ${names.join(', ')}` : 'Tüm gruplar (15 grup)', where].filter(Boolean).join(' · ');
    const footer = `Etnik harita: ${SOURCES.map.short} (3580×1504, uyarlanmıştır) · Önceki sürümler: Metin Can Babahan (2019), Martin J. Brabham / Haritaları Seviyorum (2020)\nSınırlar: geoBoundaries (CC BY 4.0) · Araştırma: DİE 1965, Andrews (1989/2002), Nişanyan, KONDA (2006) · GitHub: github.com/ataberkcemunal/turkiye-etnik-haritasi`;
    const legendItems = groupsByArea.map((g) => {
      const st = gstat(g.id);
      return {
        id: g.id,
        name: g.name,
        color: groupColor(g),
        pct: st.pct,
        pctText: formatPct(st.pct),
        km2Text: formatKm2(st.km2),
        selected: state.selectedGroups.has(g.id)
      };
    });
    const blob = await engine.exportViewPng({
      title: 'Türkiye Etnik Haritası',
      subtitle,
      legendItems,
      hasFilter: state.selectedGroups.size > 0 && state.mode !== 'original',
      legendNote: 'Yüzdeler haritada boyanan eşit alanlı yüzeyin (km²) payıdır; nüfus oranı değildir.',
      footer
    });
    if (!blob) {
      showToast('PNG oluşturulamadı');
      return;
    }
    const parts = ['turkiye-etnik-haritasi', ...names.slice(0, 3).map(slugTr), where && slugTr(where)].filter(Boolean);
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = `${parts.join('-')}.png`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(a.href), 4000);
    showToast('Lejantlı görünüm PNG olarak indirildi');
  });

  // Tema: ilk değer <head> içindeki betikle (kayıtlı tercih veya sistem teması) atanır
  function applyTheme(theme, persist) {
    els.html.setAttribute('data-theme', theme);
    engine.setTheme(theme);
    syncThemeColors();
    const dark = theme === 'dark';
    els.btnTheme.querySelector('.icon-moon').classList.toggle('hidden', dark);
    els.btnTheme.querySelector('.icon-sun').classList.toggle('hidden', !dark);
    els.btnTheme.setAttribute('aria-pressed', String(dark));
    if (persist) try { localStorage.setItem('atlas_theme', theme); } catch (_) {}
  }
  els.btnTheme.addEventListener('click', () => applyTheme(els.html.getAttribute('data-theme') === 'dark' ? 'light' : 'dark', true));
  applyTheme(els.html.getAttribute('data-theme') === 'dark' ? 'dark' : 'light', false);
  const mq = window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)');
  if (mq && mq.addEventListener) {
    mq.addEventListener('change', (e) => {
      let saved = null;
      try { saved = localStorage.getItem('atlas_theme'); } catch (_) {}
      if (!saved) applyTheme(e.matches ? 'dark' : 'light', false);
    });
  }

  function toggleMobileLegend(open) {
    const next = typeof open === 'boolean' ? open : !els.legendRail.classList.contains('open');
    els.legendRail.classList.toggle('open', next);
    els.mobileScrim.classList.toggle('hidden', !next);
    els.btnToggleLegendMobile.setAttribute('aria-expanded', String(next));
  }
  els.btnToggleLegendMobile.addEventListener('click', () => toggleMobileLegend());
  els.mobileScrim.addEventListener('click', () => toggleMobileLegend(false));

  // ------------------------------------------------------------------ analiz ve araştırma modalı
  const researchIndex = provinces.map((p) => {
    const pe = ETNO.iller[p.name] || { ozet: '', haritaNotu: '', c1965: null };
    const provDists = districts
      .map((d, k) => ({ d, k, note: ETNO.ilceler[`${d.p}/${d.n}`] || '' }))
      .filter((o) => o.d.p === p.name && o.note)
      .sort((a, b) => (b.d.m ? 1 : 0) - (a.d.m ? 1 : 0) || a.d.n.localeCompare(b.d.n, 'tr'))
      .map((o) => ({ ...o, norm: normalizeTr(`${o.d.n} ${o.note}`) }));
    const c1965Text = pe.c1965 ? pe.c1965.diller.map((x) => x[0]).join(' ') + ' ' + (pe.c1965.not || '') : '';
    return {
      p,
      pe,
      dists: provDists,
      normProv: normalizeTr(`${p.plate} ${p.name} ${p.region} ${pe.ozet} ${pe.haritaNotu} ${c1965Text}`),
      normAll: normalizeTr(`${p.plate} ${p.name} ${p.region} ${pe.ozet} ${pe.haritaNotu} ${c1965Text} ${provDists.map((o) => `${o.d.n} ${o.note}`).join(' ')}`)
    };
  });

  function renderResearchDirectory(rawQuery = '') {
    if (!els.researchDirectoryList) return;
    const q = normalizeTr(rawQuery);
    const matched = q ? researchIndex.filter((item) => item.normAll.includes(q)) : researchIndex;
    let distCount = 0;

    if (!matched.length) {
      els.researchDirectoryList.innerHTML = '<div class="search-empty">Aramanızla eşleşen il veya ilçe araştırması bulunamadı.</div>';
      if (els.researchFilterCount) els.researchFilterCount.textContent = '0 il · 0 ilçe';
      return;
    }

    const html = matched.map(({ p, pe, dists, normProv }) => {
      const shownDists = q && !normProv.includes(q) ? dists.filter((o) => o.norm.includes(q)) : dists;
      const openDetails = !!q && shownDists.length > 0 && shownDists.length < dists.length || (!!q && dists.some((o) => o.norm.includes(q)));
      distCount += shownDists.length;

      const comp = (stats.provinces[p.index]?.comp || []).slice(0, 4)
        .map(([gid, pct]) => {
          const g = groupById.get(gid);
          return `<span class="res-pill"><span class="swatch-dot" data-gid-bg="${g.id}" style="background:${groupColor(g)}"></span>${esc(g.name)} ${formatPct(pct)}</span>`;
        }).join('');

      const c1965Summary = pe.c1965
        ? pe.c1965.diller.slice(0, 4).map(([lang, cnt, pct]) => `${esc(lang)} ${formatCensusPct(pct)} (${nf0.format(cnt)})`).join(' · ')
        : '';

      const distItems = shownDists.map(({ d, k, note }) => `
        <li>
          <button type="button" class="link-btn research-dist-link" data-res-district="${k}">${esc(d.m ? `${d.n} (merkez)` : d.n)}</button>:
          <span>${esc(note)}</span>
        </li>`).join('');

      return `
        <article class="research-prov-card">
          <div class="research-prov-head">
            <button type="button" class="research-prov-title" data-res-prov="${esc(p.name)}">
              <span class="search-plate">${esc(p.plate)}</span>
              <span>${esc(p.name)}</span>
            </button>
            <span class="research-prov-meta">${esc(p.region)} · ${formatKm2(p.km2)}</span>
          </div>
          <div class="research-pills">${comp}</div>
          ${pe.ozet ? `<p class="research-text">${esc(pe.ozet)}</p>` : ''}
          ${c1965Summary ? `<p class="research-census"><strong>1965 Resmi Sayımı (${nf0.format(pe.c1965.nufus)}):</strong> ${c1965Summary}${pe.c1965.not ? ` <span class="muted">(${esc(pe.c1965.not)})</span>` : ''}</p>` : ''}
          ${pe.haritaNotu ? `<p class="research-note"><strong>Harita doğrulama:</strong> ${esc(pe.haritaNotu)}</p>` : ''}
          ${shownDists.length ? `
            <details class="research-dist-details"${openDetails ? ' open' : ''}>
              <summary>${shownDists.length === dists.length ? `İlçe araştırmaları (${dists.length} ilçe)` : `Eşleşen ilçe araştırmaları (${shownDists.length} / ${dists.length})`}</summary>
              <ul class="research-dist-list">${distItems}</ul>
            </details>` : ''}
        </article>`;
    }).join('');

    els.researchDirectoryList.innerHTML = html;
    if (els.researchFilterCount) els.researchFilterCount.textContent = `${matched.length} il · ${distCount} ilçe`;

    els.researchDirectoryList.querySelectorAll('[data-res-prov]').forEach((b) =>
      b.addEventListener('click', () => {
        closeModal();
        selectProvince(engine.provinceByName.get(b.dataset.resProv), { fly: true });
      })
    );
    els.researchDirectoryList.querySelectorAll('[data-res-district]').forEach((b) =>
      b.addEventListener('click', () => {
        closeModal();
        selectDistrict(Number(b.dataset.resDistrict), { fly: true });
      })
    );
  }

  function renderAnalytics() {
    const sorted = [...groups].sort((a, b) => gstat(b.id).km2 - gstat(a.id).km2);
    els.analyticsBars.innerHTML = '';
    const restMax = restMaxPct();
    const restLeader = sorted.find((g) => g.id !== 1);
    for (const g of sorted) {
      const st = gstat(g.id);
      const row = document.createElement('button');
      row.type = 'button';
      row.className = 'an-row';
      row.disabled = !st.km2;
      row.title = st.km2 ? `${g.name} grubunu haritada göster` : 'Haritada alan bulunamadı';
      row.innerHTML = `
        <span class="an-label"><span class="swatch-dot" data-gid-bg="${g.id}" style="background:${groupColor(g)}"></span><span>${esc(g.name)}</span></span>
        <span class="an-track" aria-hidden="true"><span class="an-fill" data-gid-bg="${g.id}" style="width:${barWidth(g, st.pct, restMax).toFixed(2)}%; background:${groupColor(g)}"></span></span>
        <span class="an-val">${formatPct(st.pct)}</span>`;
      row.addEventListener('click', () => {
        closeModal();
        setExactGroups([g.id], st.pct < 1.2 ? 'beacon' : 'highlight');
        openGroupDrawer(g.id);
      });
      els.analyticsBars.appendChild(row);
      if (g.id === 1 && restLeader) {
        const note = document.createElement('div');
        note.className = 'an-scale-note';
        note.textContent = `Aşağıdaki çubuklar ${restLeader.name} (${formatPct(gstat(restLeader.id).pct)}) = tam çubuk ölçeğindedir`;
        els.analyticsBars.appendChild(note);
      }
    }
    els.analyticsTable.innerHTML = `
      <caption>Grupların kaynak haritadaki alanı (eşit alanlı hesap; toplam kara alanı ${formatKm2(meta.landKm2)}, göller hariç)</caption>
      <thead><tr><th scope="col">Grup</th><th scope="col">Alan</th><th scope="col">Oran</th><th scope="col">İl</th><th scope="col">İlçe</th><th scope="col">Çoğunluk olduğu ilçe</th><th scope="col">Küme</th></tr></thead>
      <tbody>${sorted.map((g) => {
        const st = gstat(g.id);
        return `<tr><th scope="row">${esc(g.name)}</th><td>${formatKm2(st.km2)}</td><td>${formatPct(st.pct)}</td><td>${st.ilSayisi}</td><td>${st.ilceSayisi}</td><td>${st.ilceCogunluk}</td><td>${g.id === 1 ? '—' : st.kumeSayisi}</td></tr>`;
      }).join('')}</tbody>`;
    renderResearchDirectory(els.researchFilterInput ? els.researchFilterInput.value : '');
  }

  const focusables = (root) => [...root.querySelectorAll('button:not([disabled]), a[href], input, summary, [tabindex]:not([tabindex="-1"])')].filter((el) => el.offsetParent !== null);

  function scrollModalTo(sectionId) {
    if (!sectionId || !els.modalContent) return;
    const target = $(sectionId);
    if (!target) return;
    const top = target.getBoundingClientRect().top - els.modalContent.getBoundingClientRect().top + els.modalContent.scrollTop - 10;
    els.modalContent.scrollTo({ top: Math.max(0, top), behavior: engine.reducedMotion ? 'auto' : 'smooth' });
  }

  function openModal(jumpToId = null) {
    renderAnalytics();
    state.modalReturnFocus = document.activeElement;
    els.analyticsModal.classList.remove('hidden');
    if (els.modalContent) els.modalContent.scrollTop = 0;
    els.btnCloseModal.focus();
    if (jumpToId) requestAnimationFrame(() => scrollModalTo(jumpToId));
  }
  function closeModal() {
    if (els.analyticsModal.classList.contains('hidden')) return;
    els.analyticsModal.classList.add('hidden');
    if (state.modalReturnFocus && document.contains(state.modalReturnFocus)) state.modalReturnFocus.focus();
  }
  els.btnAnalytics.addEventListener('click', () => openModal());
  if (els.btnOpenSourcesModal) {
    els.btnOpenSourcesModal.addEventListener('click', () => {
      toggleMobileLegend(false);
      openModal('secSources');
    });
  }
  els.analyticsModal.querySelectorAll('[data-modal-jump]').forEach((b) =>
    b.addEventListener('click', () => scrollModalTo(b.dataset.modalJump))
  );
  if (els.researchFilterInput) {
    els.researchFilterInput.addEventListener('input', (e) => renderResearchDirectory(e.target.value));
  }
  els.btnCloseModal.addEventListener('click', closeModal);
  els.analyticsModal.addEventListener('click', (e) => e.target === els.analyticsModal && closeModal());
  els.analyticsModal.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') {
      e.stopPropagation();
      closeModal();
      return;
    }
    if (e.key !== 'Tab') return;
    const list = focusables(els.analyticsModal);
    if (!list.length) return;
    const first = list[0], last = list[list.length - 1];
    if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
    else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
  });

  // ------------------------------------------------------------------ kısayollar
  const isTyping = (el) => el && (el.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(el.tagName));
  document.addEventListener('keydown', (e) => {
    if (e.defaultPrevented || e.ctrlKey || e.metaKey || e.altKey) return;
    if (!els.analyticsModal.classList.contains('hidden')) return;
    if (e.key === 'Escape') {
      if (els.legendRail.classList.contains('open')) toggleMobileLegend(false);
      else if (!els.layersPopover.classList.contains('hidden')) setLayersOpen(false);
      else if (state.loupe) toggleLoupe(false);
      else if (!els.inspectorDrawer.classList.contains('hidden')) closeDrawer();
      else if (state.selectedGroups.size || state.activeProvince) clearAllFilters(false);
      else return;
      e.preventDefault();
      return;
    }
    if (isTyping(document.activeElement)) return;
    const k = e.key;
    if (k === '/') { e.preventDefault(); els.globalSearch.focus(); }
    else if (k === 'l' || k === 'L') toggleLoupe();
    else if (k === 'p' || k === 'P') togglePins();
    else if (k === '+' || k === '=') engine.zoomBy(1.35);
    else if (k === '-' || k === '_') engine.zoomBy(1 / 1.35);
    else if (k === '0') engine.resetView(true);
    else return;
  });

  els.toursScroll.addEventListener('wheel', (e) => {
    if (Math.abs(e.deltaY) > Math.abs(e.deltaX)) {
      e.preventDefault();
      els.toursScroll.scrollLeft += e.deltaY;
    }
  }, { passive: false });

  renderLegend();
  renderTours();
  setMode('highlight');
})();
