// Türkiye Etnik Haritası — uygulama kontrolcüsü.
// Tüm coğrafi bilgi (iller, ilçeler, alanlar, kümeler) js/generated/* verisinden okunur.

(function () {
  'use strict';

  const groups = window.ETHNIC_GROUPS;
  const meta = window.MAP_META;
  const stats = window.ATLAS_STATS;
  const SOURCES = window.SOURCES;
  const research = window.ATLAS_RESEARCH;
  const profileByName = new Map(research.groups.map((p) => [p.name, p]));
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
    legendRail: $('legendRail'),
    legendList: $('legendList'),
    legendStack: $('legendStack'),
    activeCountBadge: $('activeCountBadge'),
    btnResetSelection: $('btnResetSelection'),
    toggleRings: $('toggleRings'),
    activeFiltersBar: $('activeFiltersBar'),
    filterChips: $('filterChips'),
    btnClearFiltersStage: $('btnClearFiltersStage'),
    telemetrySwatch: $('telemetrySwatch'),
    telemetryName: $('telemetryName'),
    telemetryCity: $('telemetryCity'),
    telemetryCoords: $('telemetryCoords'),
    telemetryZoom: $('telemetryZoom'),
    telemetryBar: $('telemetryBar'),
    inspectorDrawer: $('inspectorDrawer'),
    drawerKicker: $('drawerKicker'),
    drawerBody: $('drawerBody'),
    btnCloseDrawer: $('btnCloseDrawer'),
    globalSearch: $('globalSearch'),
    btnClearSearch: $('btnClearSearch'),
    searchDropdown: $('searchDropdown'),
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
    btnToggleLegend: $('btnToggleLegend'),
    mobileScrim: $('mobileScrim'),
    mapKey: $('mapKey'),
    mapKeyList: $('mapKeyList'),
    mapKeyDots: $('mapKeyDots'),
    btnMapKeyToggle: $('btnMapKeyToggle'),
    btnMapKeyMore: $('btnMapKeyMore'),
    toast: $('toast')
  };

  const state = {
    selectedGroups: new Set(),
    activeProvince: null,
    activeDistrict: -1,
    mode: 'highlight',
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
  let scaleSyncReady = false; // motor kurulurken gelen ilk telemetri çağrıları için
  const engine = new window.AtlasMapEngine({
    canvas: els.mapCanvas,
    stage: els.mapStage,
    onTelemetry: updateTelemetry,
    onProvinceClick: (prov) => selectProvince(prov, { fly: true }),
    onMapClick: (hit) => {
      if (hit.districtIndex >= 0) {
        // Önce il, sonra ilçe: ilçe sınırları görünmüyorken tıklama ili seçip ona yakınlaşır; seçili ilin içinde
        // ya da "İlçe sınırları" katmanı açıkken tıklama ilçeyi seçer.
        if (engine.isDistrictSelectable(hit.province)) selectDistrict(hit.districtIndex, { fly: false });
        else selectProvince(hit.province, { fly: true });
      }
      // Türkiye dışına (deniz, komşu ülke) tıklama il/ilçe seçimini bırakır, paneli kapatır ve Türkiye görünümüne
      // döner; lejanttan seçilen grup filtreleri korunur.
      else returnToCountry();
    }
  });
  const provinces = engine.provinces;
  const districts = engine.districts;

  function resizeMap() {
    // Açık kompakt lejanta ilk Türkiye görünümünde yer bırak.
    const keyVisible = els.mapKey.offsetParent !== null && !els.mapKey.classList.contains('collapsed');
    engine.fitLift = keyVisible ? Math.round(els.mapKey.offsetHeight / 3) : 0;
    syncScalePlacement(false);
    engine.resize(false);
  }

  // Ölçek alt kenarda, durum kutusuyla aynı hizada durur. Kutu içeriğe göre sola genişleyip ölçeğe
  // değerse ölçek kutunun üstüne alınır; açık kompakt lejant ölçeği örterse ölçek gizlenir.
  function syncScalePlacement(redraw = true) {
    if (!scaleSyncReady) return;
    const stage = els.mapStage.getBoundingClientRect();
    const h = stage.height;
    const scaleR = engine.scaleRight + 8;
    const tel = els.telemetryBar.offsetParent !== null ? els.telemetryBar.getBoundingClientRect() : null;
    const raise = !!tel && tel.left - stage.left < scaleR;
    const top = h - (raise ? 76 : 39), bottom = h - (raise ? 50 : 13);
    let hidden = false;
    if (els.mapKey.offsetParent !== null && !els.mapKey.classList.contains('collapsed')) {
      const k = els.mapKey.getBoundingClientRect();
      hidden = k.left - stage.left < scaleR && k.top - stage.top < bottom && k.bottom - stage.top > top;
    }
    if (raise === engine.scaleRaise && hidden === engine.scaleHidden) return;
    engine.scaleRaise = raise;
    engine.scaleHidden = hidden;
    if (redraw) engine.invalidate();
  }

  scaleSyncReady = true;
  const mapResizeObserver = new ResizeObserver(resizeMap);
  mapResizeObserver.observe(els.mapStage);
  mapResizeObserver.observe(els.mapKey);

  // ------------------------------------------------------------------ lejant
  const groupsByArea = [...groups].sort((a, b) => gstat(b.id).km2 - gstat(a.id).km2 || a.id - b.id);

  // Vurgu satıra girince değişir, ancak listenin tamamından çıkınca kalkar: satırdan satıra geçerken
  // (aradaki boşluk dahil) vurgu doğrudan yeni gruba geçer, arada tüm harita görünmez.
  const hoverLegendGroup = (id) => engine.setHoverGroup(id);
  els.legendList.addEventListener('mouseleave', () => engine.setHoverGroup(null));
  els.legendList.addEventListener('focusout', (e) => {
    if (!els.legendList.contains(e.relatedTarget)) engine.setHoverGroup(null);
  });

  function renderLegend() {
    els.legendList.innerHTML = '';
    els.legendStack.innerHTML = '';
    const hasSel = state.selectedGroups.size > 0;
    els.legendStack.setAttribute('aria-label', 'Boyalı kara alanında grup payları: ' +
      groupsByArea.filter((g) => gstat(g.id).pct > 0).map((g) => `${g.name} ${formatPct(gstat(g.id).pct)}`).join(', '));
    for (const g of groupsByArea) {
      const st = gstat(g.id);
      const sel = state.selectedGroups.has(g.id);
      if (st.pct > 0) {
        const seg = document.createElement('span');
        seg.className = 'legend-stack-seg' + (hasSel && !sel ? ' dimmed' : '');
        seg.dataset.gidBg = g.id;
        seg.style.flexGrow = st.pct;
        seg.style.background = groupColor(g);
        seg.title = `${g.name} · ${formatPct(st.pct)}`;
        seg.addEventListener('click', () => toggleGroupSelection(g.id));
        els.legendStack.appendChild(seg);
      }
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
          </span>
        </button>
        <button type="button" class="legend-info-btn" aria-label="${esc(g.name)} profilini aç" title="Profil">
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><circle cx="12" cy="12" r="10"/><line x1="12" y1="16" x2="12" y2="12"/><line x1="12" y1="8" x2="12.01" y2="8"/></svg>
        </button>`;
      const main = row.querySelector('.legend-main');
      row.addEventListener('mouseenter', () => hoverLegendGroup(g.id));
      main.addEventListener('focus', () => hoverLegendGroup(g.id));
      main.addEventListener('click', () => toggleGroupSelection(g.id));
      row.querySelector('.legend-info-btn').addEventListener('click', () => openGroupDrawer(g.id));
      els.legendList.appendChild(row);
    }
    const n = state.selectedGroups.size;
    els.activeCountBadge.textContent = n > 0 ? `${n} seçili` : `${groups.length} grup`;
    els.btnResetSelection.classList.toggle('hidden', n === 0);
    renderActiveChips();
    renderMapKey();
  }

  /** Dar ekrandaki kompakt lejant: aynı sıra ve renkler; dokununca grup seçimi değişir. */
  function renderMapKey() {
    const hasSel = state.selectedGroups.size > 0;
    els.mapKeyList.innerHTML = '';
    els.mapKeyDots.innerHTML = '';
    for (const g of groupsByArea) {
      const sel = state.selectedGroups.has(g.id);
      const b = document.createElement('button');
      b.type = 'button';
      b.className = 'map-key-item' + (sel ? ' selected' : hasSel ? ' dimmed' : '');
      b.setAttribute('aria-pressed', String(sel));
      b.title = `${g.name} · ${formatPct(gstat(g.id).pct)}`;
      b.innerHTML = `<span class="sw" style="background:${groupColor(g)}" aria-hidden="true"></span><span>${esc(g.name)}</span>`;
      b.addEventListener('click', () => toggleGroupSelection(g.id));
      els.mapKeyList.appendChild(b);
      const dot = document.createElement('span');
      dot.style.background = groupColor(g);
      els.mapKeyDots.appendChild(dot);
    }
  }

  function toggleGroupSelection(id) {
    if (state.selectedGroups.has(id)) state.selectedGroups.delete(id);
    else {
      state.selectedGroups.add(id);
      openGroupDrawer(id);
    }
    engine.setSelectedGroups(state.selectedGroups);
    renderLegend();
  }

  function setExactGroups(ids, modeOverride = null) {
    state.selectedGroups = new Set(ids);
    if (modeOverride) setMode(modeOverride);
    engine.setSelectedGroups(state.selectedGroups);
    renderLegend();
  }

  function clearSelection() {
    state.activeProvince = null;
    state.activeDistrict = -1;
    engine.setActiveProvince(null);
  }

  function returnToCountry() {
    clearSelection();
    renderActiveChips();
    closeDrawer();
    resizeMap();
    engine.resetView(true);
  }

  function clearAllFilters(resetCamera = false) {
    state.selectedGroups.clear();
    clearSelection();
    engine.setHoverGroup(null);
    engine.setSelectedGroups(state.selectedGroups);
    renderLegend();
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
    els.toggleRings.checked = mode === 'beacon';
  }
  els.toggleRings.addEventListener('change', () => {
    setMode(els.toggleRings.checked ? 'beacon' : 'highlight');
    if (els.toggleRings.checked && state.selectedGroups.size === 0) {
      showToast('Küme halkalarını görmek için lejanttan bir grup seçin');
    }
  });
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

  // ------------------------------------------------------------------ telemetri
  function updateTelemetry(info) {
    els.telemetryZoom.textContent = `%${info.zoomPct}`;
    if (!info.insideMap) {
      els.telemetrySwatch.style.background = 'transparent';
      els.telemetryName.textContent = info.lat === undefined ? 'Harita üzerinde gezinin' : 'Türkiye dışı / su';
      els.telemetryCity.textContent = '—';
      if (info.lat !== undefined) els.telemetryCoords.textContent = formatCoord(info.lat, info.lon);
      syncScalePlacement();
      return;
    }
    els.telemetrySwatch.style.background = info.group ? groupColor(info.group) : 'transparent';
    if (info.group) els.telemetrySwatch.dataset.gidBg = String(info.group.id);
    else delete els.telemetrySwatch.dataset.gidBg;
    els.telemetryName.textContent = info.group ? info.group.name : 'Göl / veri yok';
    els.telemetryCity.textContent = districtLabel(info.district);
    els.telemetryCoords.textContent = formatCoord(info.lat, info.lon);
    syncScalePlacement();
  }

  // ------------------------------------------------------------------ çekmece
  let drawerReturnFocus = null;
  function openDrawer(kicker, html, { place = false } = {}) {
    if (els.inspectorDrawer.classList.contains('hidden')) drawerReturnFocus = document.activeElement;
    els.drawerKicker.textContent = kicker;
    els.drawerBody.innerHTML = html;
    els.drawerBody.scrollTop = 0;
    els.inspectorDrawer.classList.toggle('place-drawer', place);
    els.inspectorDrawer.classList.remove('hidden');
  }
  function closeDrawer() {
    if (els.inspectorDrawer.classList.contains('hidden')) return;
    els.inspectorDrawer.classList.add('hidden');
    if (drawerReturnFocus && document.contains(drawerReturnFocus)) drawerReturnFocus.focus();
    drawerReturnFocus = null;
  }
  // Paneli kapatmak seçili il/ilçeyi de bırakır ve Türkiye görünümüne döner (harita dışına tıklamayla aynı);
  // grup paneli gibi yer seçimi olmayan durumlarda yalnızca panel kapanır.
  function dismissDrawer() {
    if (state.activeProvince) returnToCountry();
    else closeDrawer();
  }
  els.btnCloseDrawer.addEventListener('click', dismissDrawer);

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
          <p class="profile-family">Kaynak harita kategorisi</p>
        </div>
      </div>
      <div class="stat-strip">
        <div class="stat-box"><span class="stat-label">Haritadaki alan</span><span class="stat-value">${formatKm2(st.km2)}</span></div>
        <div class="stat-box"><span class="stat-label">Kara alanına oranı</span><span class="stat-value">${formatPct(st.pct)}</span></div>
        <div class="stat-box"><span class="stat-label">Rengin görüldüğü il / ilçe</span><span class="stat-value">${st.ilSayisi || 0} / ${st.ilceSayisi || 0}</span></div>
      </div>
      ${st.km2 ? `<div class="drawer-cta-row">
        <button type="button" class="primary-btn" id="btnDrawerIsolate">${solo ? 'Tüm haritayı göster' : 'Haritada yalnızca bunu göster'}</button>
        ${clusters.length ? '<button type="button" class="secondary-btn" id="btnDrawerBeacon">En büyük kümeye git</button>' : ''}
      </div>` : ''}
      <div class="drawer-section">
        <h4>Kaynak harita kategorisi</h4>
        <p>Alanlar kaynak görselde bu renkle gösterilen yüzeyden ölçülür. Topluluk profilleri ayrı araştırma kaynaklarına dayanır.</p>
        ${findingsHtml(profileByName.get(g.name)?.findings)}
      </div>
      ${provRows ? `<div class="drawer-section"><h4>En geniş alan kapladığı iller</h4>
        <table class="data-table"><thead><tr><th scope="col">İl</th><th scope="col">Alan</th><th scope="col">İlin payı</th></tr></thead><tbody>${provRows}</tbody></table></div>` : ''}
      ${distRows ? `<div class="drawer-section"><h4>En geniş alan kapladığı ilçeler</h4>
        <table class="data-table"><thead><tr><th scope="col">İlçe</th><th scope="col">Alan</th><th scope="col">İlçenin payı</th></tr></thead><tbody>${distRows}</tbody></table></div>` : ''}
      ${focus ? `<div class="drawer-section"><h4>En büyük kümeler (${st.kumeSayisi} küme)</h4><div class="focus-btn-list">${focus}</div></div>` : ''}
      ${compare ? `<div class="drawer-section"><h4>Birlikte karşılaştır</h4><div class="chip-wrap">${compare}</div></div>` : ''}
      <p class="muted small">Renk filtresi ve alan istatistikleri kaynak görseldeki sınıflandırmayı izler.</p>`);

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

  function citationUrl({ id, page }) {
    const { url } = research.sources[id];
    return page ? `${url.split('#')[0]}#page=${page}` : url;
  }

  function citationHtml(ref) {
    const { author } = research.sources[ref.id];
    return `<a class="source-link" href="${esc(citationUrl(ref))}" target="_blank" rel="noopener noreferrer">${esc(author)}, ${esc(ref.locator)}</a>`;
  }

  const findingPeriods = { historical: 'Tarihsel', current: 'Kaynağın dönemindeki gözlem', method: 'Yöntem' };
  const findingLabel = (finding) => `${findingPeriods[finding.period]} · ${finding.confidence} güven`;

  function findingsHtml(findings = []) {
    if (!findings.length) return '<p class="muted">Bu kayıt için kaynaklı yerel bulgu henüz eklenmedi.</p>';
    return `<ul class="research-findings">${findings.map((finding) => `<li>
      <strong>${esc(findingLabel(finding))}</strong>
      <p>${esc(finding.text)}</p>
      <p class="small">${finding.refs.map(citationHtml).join(' · ')}</p>
    </li>`).join('')}</ul>`;
  }

  const districtFindings = (key) => research.findingsByPlace[key]?.filter((finding) => !finding.legacyClaimReview) ?? [];

  function census1965Html(name) {
    const historical = research.provinceHistory[name];
    if (!historical) return '<p class="muted small">Bu il adı için ayrı bir 1965 il anadil tablosu gösterilmiyor.</p>';
    const rows = historical.shares.slice(0, 8).map(([lang, pct]) =>
      `<tr><th scope="row">${esc(lang)}</th><td>${formatCensusPct(pct)}</td></tr>`).join('');
    return `<details class="etno-card census-box">
      <summary>1965 anadil tablosu</summary>
      <p class="muted small">Yüzdeler 1965’teki ilin sınırları ve sayım sınıfları için geçerlidir. Kaynak ${citationHtml(historical.ref)}.</p>
      ${historical.difference ? `<p class="census-note">${esc(historical.difference)} ${citationHtml(historical.comparison)}</p>` : ''}
      <table class="data-table census-table">
        <thead><tr><th scope="col">Sayımda kullanılan ad</th><th scope="col">1965 anadil payı</th></tr></thead>
        <tbody>${rows}</tbody>
      </table>
    </details>`;
  }

  function selectProvince(prov, { fly = true } = {}) {
    if (!prov) return;
    state.activeProvince = prov;
    state.activeDistrict = -1;
    engine.setActiveProvince(prov);
    renderActiveChips();

    const st = stats.provinces[prov.index];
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
        <div><h3 class="profile-title">${esc(prov.name)}</h3><p class="profile-family">${esc(prov.region)} Bölgesi · ${provDistricts.length} ilçe · ${formatKm2(prov.km2)} idari alan</p></div>
      </div>
      <div class="drawer-section">
        <h4>Haritadaki alan dağılımı</h4>
        <p class="muted small">İl sınırları içindeki boyalı alanın eşit alanlı (km²) dağılımı. Satıra tıklayarak grubu haritada vurgulayın.</p>
        ${compositionHtml(st.comp)}
      </div>
      <div class="drawer-section"><h4>İle ilişkin araştırma kayıtları</h4>${findingsHtml(research.findingsByPlace[prov.name])}</div>
      <div class="drawer-section">${census1965Html(prov.name)}</div>
      <div class="drawer-section">
        <h4>İlçeler ve en geniş alan rengi</h4>
        <table class="data-table"><thead><tr><th scope="col">İlçe</th><th scope="col">En geniş kaynak harita rengi</th></tr></thead><tbody>${distRows}</tbody></table>
      </div>
      <div class="drawer-cta-row"><button type="button" class="secondary-btn" id="btnProvReset">Tüm Türkiye</button></div>`, { place: true });
    if (fly) {
      resizeMap();
      engine.flyToBounds(...prov.bb);
    }
    bindCompositionRows();
    bindProvinceChips();
    $('btnProvReset').addEventListener('click', returnToCountry);
  }

  function selectDistrict(k, { fly = true } = {}) {
    if (k < 0) return;
    const d = districts[k];
    const prov = engine.provinceByName.get(d.p);
    state.activeProvince = prov;
    state.activeDistrict = k;
    engine.setActiveDistrict(k);
    renderActiveChips();

    const comp = stats.districts[k];
    const findings = districtFindings(`${d.p}/${d.n}`);
    const claimReview = research.districtClaimReviews[`${d.p}/${d.n}`];

    openDrawer('İlçe', `
      <div class="profile-hero">
        <div class="profile-swatch-lg plate-badge">${esc(d.pl)}</div>
        <div><h3 class="profile-title">${esc(d.m ? `${d.n} (merkez)` : d.n)}</h3><p class="profile-family">${esc(d.p)} · ${formatKm2(d.a)} idari alan</p></div>
      </div>
      <div class="drawer-section"><h4>Haritadaki alan dağılımı</h4>${compositionHtml(comp)}</div>
      <div class="drawer-section"><h4>İlçeye ilişkin araştırma kayıtları</h4>${findingsHtml(findings)}</div>
      ${claimReview ? `<div class="drawer-section">
        <h4>Önceki notun denetimi</h4>
        <p><strong>${esc(claimReview.durum)}.</strong> ${esc(claimReview.metin)}</p>
        <p class="small">${claimReview.refs.map(citationHtml).join(' · ')}</p>
      </div>` : ''}
      <div class="drawer-cta-row">
        <button type="button" class="primary-btn" data-prov-name="${esc(d.p)}">${esc(d.p)} ilini incele</button>
        <button type="button" class="secondary-btn" id="btnDistReset">Tüm Türkiye</button>
      </div>`, { place: true });
    if (fly) {
      resizeMap();
      engine.flyTo(d.x, d.y, Math.max(3.5, Math.min(8, 60 / Math.sqrt(Math.max(d.a, 30)) * 2.2)));
    }
    bindCompositionRows();
    bindProvinceChips();
    $('btnDistReset').addEventListener('click', returnToCountry);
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
    groups: groups.map((g) => ({ g, n: normalizeTr(g.name), aliases: normalizeTr((profileByName.get(g.name)?.aliases ?? []).join(' ')) })),
    communityProfiles: research.groups.map((p) => ({ p, n: normalizeTr(p.name), aliases: normalizeTr((p.aliases ?? []).join(' ')) })),
    provinces: provinces.map((p) => ({ p, n: normalizeTr(p.name), r: normalizeTr(p.region) })),
    districts: districts.map((d, k) => ({ d, k, n: normalizeTr(d.n), full: normalizeTr(`${d.p} ${d.n}`) }))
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

    const mGroups = take(searchIndex.groups.map(({ g, n, aliases }) => {
      const r = rankName(n, q);
      return { type: 'group', item: g, label: g.name, rank: r >= 0 ? r : aliases.includes(q) ? 4 : -1 };
    }), 5);
    const mProfiles = plate ? [] : take(searchIndex.communityProfiles.map(({ p, n, aliases }) => {
      const rank = rankName(n, q);
      return { type: 'community', item: p, label: p.name, rank: rank >= 0 ? rank : aliases.includes(q) ? 4 : -1 };
    }), 7);
    const mProv = take(searchIndex.provinces.map(({ p, n, r }) => ({
      type: 'province', item: p, label: p.name,
      rank: plate && p.plate === plate ? 0 : plate ? -1 : (rankName(n, q) >= 0 ? rankName(n, q) : r.startsWith(q) ? 4 : -1)
    })), 6);
    const mDist = plate ? [] : take(searchIndex.districts.filter(({ d }) => !d.m).map(({ d, k, n, full }) => ({
      type: 'district', item: d, k, label: d.n,
      rank: rankName(n, q) >= 0 ? rankName(n, q) : full.includes(q) ? 4 : -1
    })), 7);

    // Tam eşleşen il ve ilçeler (ör. "Merkez" olmayan aynı adlı ilçeler) üstte
    state.searchResults = [...mProv, ...mGroups, ...mProfiles, ...mDist];
    state.searchIndex = state.searchResults.length ? 0 : -1;
    renderSearchDropdown({ mGroups, mProv, mDist, mProfiles });
  }

  function hideSearch() {
    els.searchDropdown.classList.add('hidden');
    els.globalSearch.setAttribute('aria-expanded', 'false');
    els.globalSearch.removeAttribute('aria-activedescendant');
    state.searchResults = [];
    state.searchIndex = -1;
  }

  function renderSearchDropdown({ mGroups, mProv, mDist, mProfiles }) {
    els.searchDropdown.innerHTML = '';
    els.globalSearch.setAttribute('aria-expanded', 'true');
    els.searchDropdown.classList.remove('hidden');
    if (!state.searchResults.length) {
      els.searchDropdown.innerHTML = '<div class="search-empty" role="status">Eşleşen il, ilçe veya grup bulunamadı.</div>';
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
    section('Kaynak harita renkleri', mGroups, (e) => `<span class="search-item-left"><span class="swatch-dot" data-gid-bg="${e.item.id}" style="background:${groupColor(e.item)}"></span><span>${esc(e.item.name)}</span></span><span class="search-item-meta">${formatPct(gstat(e.item.id).pct)}</span>`);
    section('Topluluk profilleri', mProfiles, (e) => `<span class="search-item-left">${esc(e.item.name)}</span>`);
    section('İlçeler', mDist, (e) => `<span class="search-item-left"><span class="search-plate">${e.item.pl}</span><span>${esc(e.item.n)}</span></span><span class="search-item-meta">${esc(e.item.p)}</span>`);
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
    } else if (entry.type === 'community') {
      openDrawer('Topluluk profili', `<div class="profile-hero"><h3 class="profile-title">${esc(entry.item.name)}</h3></div>${findingsHtml(entry.item.findings)}`);
    } else if (entry.type === 'province') {
      selectProvince(entry.item, { fly: true });
    } else if (entry.type === 'district') {
      selectDistrict(entry.k, { fly: true });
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

  function exportResearch(province, district) {
    const key = district ? `${district.p}/${district.n}` : province.name;
    const findings = district ? districtFindings(key) : research.findingsByPlace[key] ?? [];
    const records = findings.map((finding) => ({
      label: findingLabel(finding),
      paragraphs: [finding.text],
      refs: finding.refs
    }));
    if (!records.length) records.push({ paragraphs: ['Bu yer için kaynaklı yerel bulgu henüz eklenmedi.'], refs: [] });
    const review = district && research.districtClaimReviews[key];
    if (review) records.push({
      label: 'Önceki notun denetimi',
      paragraphs: [`${review.durum}. ${review.metin}`],
      refs: review.refs
    });
    const historical = !district && research.provinceHistory[key];
    if (historical) records.push({
      label: '1965 anadil tablosu',
      paragraphs: [
        'Yüzdeler 1965’teki ilin sınırları ve sayım sınıfları için geçerlidir.',
        historical.shares.map(([lang, pct]) => `${lang} ${formatCensusPct(pct)}`).join(' · '),
        historical.difference
      ].filter(Boolean),
      refs: [historical.ref, historical.comparison].filter(Boolean)
    });
    return records.map(({ label, paragraphs, refs }) => ({
      label, paragraphs,
      sources: refs.map((ref) => {
        const { author, title, year } = research.sources[ref.id];
        return `${author} · ${title}${year ? ` (${year})` : ''} · ${ref.locator} · ${citationUrl(ref)}`;
      })
    }));
  }

  els.btnExportPng.addEventListener('click', async () => {
    const province = state.activeProvince;
    const district = districts[state.activeDistrict];
    const where = district ? districtLabel(district) : province?.name || '';
    const hasFilter = state.selectedGroups.size > 0;
    const names = hasFilter ? [...state.selectedGroups].map((id) => groupById.get(id).name) : [];
    const subtitle = names.length ? `Vurgulanan gruplar · ${names.join(', ')}` : 'Kaynak haritadaki alan dağılımı';
    const footer = `Etnik harita: ${SOURCES.map.short} · 3580×1504 kaynaktan uyarlanmıştır\nSınırlar: geoBoundaries · © OpenStreetMap katkıcıları (ODbL 1.0) · GitHub: github.com/ataberkcemunal/turkiye-etnik-haritasi`;
    const comp = district ? stats.districts[state.activeDistrict] : province ? stats.provinces[province.index].comp : null;
    const shares = new Map(comp?.map(([id, pct, km2]) => [id, { pct, km2 }]));
    const legendItems = groupsByArea.map((g) => {
      const st = comp ? shares.get(g.id) ?? { pct: 0, km2: 0 } : gstat(g.id);
      return {
        id: g.id,
        name: g.name,
        color: groupColor(g),
        pct: st.pct,
        pctText: formatPct(st.pct),
        km2Text: formatKm2(st.km2),
        selected: state.selectedGroups.has(g.id)
      };
    }).filter((item) => item.pct > 0 || item.selected) // seçili yerde bulunmayan gruplar lejanta girmez
      .sort((a, b) => b.pct - a.pct);
    const blob = await engine.exportViewPng({
      title: where || 'Türkiye Etnik Haritası',
      badge: province ? (district ? 'İlçe' : 'İl') : '',
      subtitle,
      legendItems,
      hasFilter,
      legendNote: 'Paylar göller hariç boyalı kara alanına (km²) göredir. Alan ≠ nüfus.',
      researchRecords: province ? exportResearch(province, district) : [],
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

  // Tema: açık başlar veya <head> içindeki betik kayıtlı koyu temayı uygular
  const themeColor = $('themeColor');
  function applyTheme(theme, persist) {
    els.html.setAttribute('data-theme', theme);
    themeColor.content = themeColor.dataset[theme];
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

  const mobileLegend = window.matchMedia('(max-width: 860px)');

  function legendIsOpen() {
    return mobileLegend.matches
      ? els.legendRail.classList.contains('open')
      : !els.legendRail.classList.contains('desktop-collapsed');
  }

  function syncLegendPanel() {
    const open = legendIsOpen();
    if (!open && els.legendRail.contains(document.activeElement)) els.btnToggleLegend.focus();
    els.legendRail.inert = !open;
    els.mobileScrim.classList.toggle('hidden', !mobileLegend.matches || !open);
    els.btnToggleLegend.setAttribute('aria-expanded', String(open));
    els.btnToggleLegend.title = open ? 'Lejantı kapat' : 'Lejantı aç';
  }

  function setLegendOpen(open) {
    if (mobileLegend.matches) els.legendRail.classList.toggle('open', open);
    else els.legendRail.classList.toggle('desktop-collapsed', !open);
    syncLegendPanel();
  }

  mobileLegend.addEventListener('change', () => {
    els.legendRail.classList.remove('open');
    syncLegendPanel();
  });
  syncLegendPanel();
  els.btnToggleLegend.addEventListener('click', () => setLegendOpen(!legendIsOpen()));
  els.btnMapKeyMore.addEventListener('click', () => setLegendOpen(true));
  function setMapKeyCollapsed(collapsed, persist = true) {
    els.mapKey.classList.toggle('collapsed', collapsed);
    els.btnMapKeyToggle.setAttribute('aria-expanded', String(!collapsed));
    if (persist) try { localStorage.setItem('atlas_mapkey', collapsed ? 'kapali' : 'acik'); } catch (_) {}
    syncScalePlacement();
  }
  els.btnMapKeyToggle.addEventListener('click', () => setMapKeyCollapsed(!els.mapKey.classList.contains('collapsed')));
  // Kompakt lejant kapalı başlar (açıkken Türkiye'nin altını örtüyordu); kullanıcı açtıysa açık hatırlanır.
  let mapKeySaved = null;
  try { mapKeySaved = localStorage.getItem('atlas_mapkey'); } catch (_) {}
  if (mapKeySaved !== 'acik') setMapKeyCollapsed(true, false);
  els.mobileScrim.addEventListener('click', () => setLegendOpen(false));

  // ------------------------------------------------------------------ analiz ve araştırma modalı
  const localSearchText = (findings = []) => findings.map((f) => `${f.text} ${(f.communities ?? []).join(' ')}`).join(' ');
  const researchIndex = provinces.map((p) => {
    const findings = research.findingsByPlace[p.name];
    const normProv = normalizeTr(`${p.plate} ${p.name} ${p.region} ${localSearchText(findings)}`);
    const dists = districts.map((d, k) => ({ d, k, findings: research.findingsByPlace[`${d.p}/${d.n}`] }))
      .filter(({ d }) => d.p === p.name)
      .sort((a, b) => Number(b.d.m) - Number(a.d.m) || a.d.n.localeCompare(b.d.n, 'tr'))
      .map((o) => ({ ...o, norm: normalizeTr(`${o.d.n} ${localSearchText(o.findings)}`) }));
    return { p, findings, dists, normProv };
  });

  function renderResearchDirectory(rawQuery = '') {
    const query = normalizeTr(rawQuery);
    const matched = researchIndex.flatMap((entry) => {
      const districtMatches = query ? entry.dists.filter((o) => o.norm.includes(query)) : [];
      const shown = !query || entry.normProv.includes(query) ? entry.dists : districtMatches;
      return shown.length ? [{ ...entry, shown, open: districtMatches.length > 0 }] : [];
    });
    const count = matched.reduce((sum, entry) => sum + entry.shown.length, 0);
    els.researchFilterCount.textContent = `${matched.length} il · ${count} ilçe`;
    // İlçe listeleri yalnızca açıkken üretilir (kapalıyken ~12.000 öğe sayfada boşuna bekliyordu ve kaydırmayı
    // ağırlaştırıyordu); kapalı listeler ilk açıldıklarında doldurulur.
    shownDistricts = matched.map((entry) => entry.shown);
    els.researchDirectoryList.innerHTML = matched.map(({ p, findings, shown, open }, i) => `
      <article class="research-prov-card">
        <div class="research-prov-head">
          <button type="button" class="research-prov-title" data-res-prov="${esc(p.name)}">
            <span class="search-plate">${esc(p.plate)}</span><span>${esc(p.name)}</span>
          </button>
          <a class="source-link small" href="research/iller/${esc(p.plate)}.md">Ayrıntılı kayıt</a>
        </div>
        ${findingsHtml(findings)}
        <details class="research-dist-details" data-dist-i="${i}"${open ? ' open' : ''}>
          <summary>İlçe kayıtları (${shown.length})</summary>
          <ul class="research-dist-list">${open ? districtItemsHtml(shown) : ''}</ul>
        </details>
      </article>`).join('') || '<p class="search-empty">Eşleşen il veya ilçe kaydı bulunamadı.</p>';
  }

  let shownDistricts = [];
  const districtItemsHtml = (shown) => shown.map(({ d, k, findings: local }) => `
    <li>
      <button type="button" class="link-btn research-dist-link" data-res-district="${k}">${esc(d.m ? `${d.n} (merkez)` : d.n)}</button>
      ${local ? findingsHtml(local) : '<span class="muted small"> · Yerel kanıt bekleniyor</span>'}
    </li>`).join('');
  // toggle olayı kabarcıklanmaz; yakalama aşamasında liste düzeyinde dinlenir.
  els.researchDirectoryList.addEventListener('toggle', (event) => {
    const det = event.target;
    if (!det.open || !det.matches?.('details[data-dist-i]')) return;
    const list = det.querySelector('.research-dist-list');
    if (!list.childElementCount) list.innerHTML = districtItemsHtml(shownDistricts[Number(det.dataset.distI)] ?? []);
  }, true);

  function renderResearchSources() {
    const researchDate = new Intl.DateTimeFormat('tr-TR', { dateStyle: 'long', timeZone: 'UTC' }).format(new Date(research.date));
    $('researchScope').textContent = `${research.totals.provincesWithFindings} il ve ${research.totals.districtsWithFindings} ilçede doğrudan kaynaklı yerel bulgu var. ${research.totals.historicalProvinceTables} tarihsel il tablosu ayrı gösteriliyor. Son güncelleme: ${researchDate}.`;
    $('districtClaimReport').textContent = `${research.totals.districtClaimsReviewed} eski ilçe iddiasının denetimi`;
    $('researchSourceList').innerHTML = Object.values(research.sources).map((source) => `<li>
      <a class="source-link" href="${esc(source.url)}" target="_blank" rel="noopener noreferrer">${esc(source.author)}, ${esc(source.title)}</a>
      <span class="small">${esc(source.year ?? '')} · ${esc(source.kind)} · Erişim ${esc(source.accessed)}</span>
    </li>`).join('');
    $('communityProfileList').innerHTML = research.groups.map((profile) => `<details class="research-prov-card">
      <summary>${esc(profile.name)}</summary>${findingsHtml(profile.findings)}
    </details>`).join('');
  }
  renderResearchSources();

  els.researchDirectoryList.addEventListener('click', (event) => {
    const button = event.target.closest('button[data-res-prov], button[data-res-district]');
    if (!button) return;
    closeModal();
    if (button.dataset.resProv) selectProvince(engine.provinceByName.get(button.dataset.resProv));
    else selectDistrict(Number(button.dataset.resDistrict));
  });

  function renderAnalytics() {
    const sorted = [...groups].sort((a, b) => gstat(b.id).km2 - gstat(a.id).km2);
    const maxPct = gstat(sorted[0].id).pct || 1;
    els.analyticsBars.innerHTML = '';
    for (const g of sorted) {
      const st = gstat(g.id);
      const row = document.createElement('button');
      row.type = 'button';
      row.className = 'an-row';
      row.disabled = !st.km2;
      row.title = st.km2 ? `${g.name} grubunu haritada göster` : 'Haritada alan bulunamadı';
      row.innerHTML = `
        <span class="an-label"><span class="swatch-dot" data-gid-bg="${g.id}" style="background:${groupColor(g)}"></span><span>${esc(g.name)}</span></span>
        <span class="an-track" aria-hidden="true"><span class="an-fill" data-gid-bg="${g.id}" style="width:${st.pct ? Math.max(0.5, (st.pct / maxPct) * 100).toFixed(2) : 0}%; background:${groupColor(g)}"></span></span>
        <span class="an-val">${formatPct(st.pct)}</span>`;
      row.addEventListener('click', () => {
        closeModal();
        setExactGroups([g.id], st.pct < 1.2 ? 'beacon' : 'highlight');
        openGroupDrawer(g.id);
      });
      els.analyticsBars.appendChild(row);
    }
    els.analyticsTable.innerHTML = `
      <caption>Grupların kaynak haritadaki alanı (eşit alanlı hesap; toplam kara alanı ${formatKm2(meta.landKm2)}, göller hariç)</caption>
      <thead><tr><th scope="col">Grup</th><th scope="col">Alan</th><th scope="col">Oran</th><th scope="col">İl</th><th scope="col">İlçe</th><th scope="col">Alanın yarısından fazlasını kapladığı ilçe</th><th scope="col">Küme</th></tr></thead>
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
      if (mobileLegend.matches) setLegendOpen(false);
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
      if (mobileLegend.matches && legendIsOpen()) setLegendOpen(false);
      else if (!els.layersPopover.classList.contains('hidden')) setLayersOpen(false);
      else if (!els.inspectorDrawer.classList.contains('hidden')) dismissDrawer();
      else if (state.selectedGroups.size || state.activeProvince) clearAllFilters(false);
      else return;
      e.preventDefault();
      return;
    }
    if (isTyping(document.activeElement)) return;
    const k = e.key;
    if (k === '/') { e.preventDefault(); els.globalSearch.focus(); }
    else if (k === 'p' || k === 'P') engine.setShowPins(!engine.showPins);
    else if (k === '+' || k === '=') engine.zoomBy(1.35);
    else if (k === '-' || k === '_') engine.zoomBy(1 / 1.35);
    else if (k === '0') engine.resetView(true);
    else return;
  });

  renderLegend();
  setMode('highlight');
})();
