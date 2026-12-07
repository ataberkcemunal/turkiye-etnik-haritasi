import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { runInNewContext } from 'node:vm';

test('iki parmakla yakınlaştırma odağı korur ve kalan parmak sıçramadan kaydırır', () => {
  const window = {};
  let scheduledClicks = 0;
  runInNewContext(readFileSync(new URL('../js/mapEngine.js', import.meta.url), 'utf8'), {
    window,
    performance,
    clearTimeout,
    setTimeout: () => { scheduledClicks += 1; }
  });

  const canvas = Object.assign(new EventTarget(), {
    style: {},
    setPointerCapture() {},
    getBoundingClientRect: () => ({ left: 0, top: 0 })
  });
  const engine = Object.assign(Object.create(window.AtlasMapEngine.prototype), {
    canvas,
    pointers: new Map(),
    viewW: 375,
    viewH: 720,
    extent: { x0: 0, x1: 1200, y0: 0, y1: 1000 },
    fitLift: 0,
    mapW: 1200,
    mapH: 1000,
    fitScale: 0.5,
    scale: 2,
    minScale: 0.5,
    maxScale: 10,
    offsetX: -300,
    offsetY: -400,
    _emitTelemetry() {},
    invalidate() {}
  });
  engine._bindEvents();
  const touch = (type, pointerId, clientX, clientY) => canvas.dispatchEvent(Object.assign(new Event(type), {
    pointerType: 'touch', pointerId, clientX, clientY
  }));
  const camera = () => [engine.offsetX, engine.offsetY, engine.scale].map(Math.round);

  touch('pointerdown', 1, 80, 200);
  touch('pointerdown', 2, 120, 200);
  touch('pointermove', 1, 70, 210);
  touch('pointermove', 2, 150, 210);
  assert.deepEqual(camera(), [-690, -990, 4]);

  touch('pointerup', 2, 150, 210);
  assert.deepEqual(camera(), [-690, -990, 4]);
  touch('pointermove', 1, 74, 218);
  assert.deepEqual(camera(), [-686, -982, 4]);
  touch('pointerup', 1, 74, 218);
  assert.equal(scheduledClicks, 0);
});

test('uzun telefon ekranında iki parmakla yakınlaştırma parmakların altındaki noktayı kaydırmaz', () => {
  const window = {};
  runInNewContext(readFileSync(new URL('../js/mapEngine.js', import.meta.url), 'utf8'), {
    window, performance, clearTimeout, setTimeout: () => {}
  });
  const canvas = Object.assign(new EventTarget(), {
    style: {},
    setPointerCapture() {},
    getBoundingClientRect: () => ({ left: 0, top: 0 })
  });
  // 375×720 dikey ekran: altlık kutusu en uzak görünümde ekran yüksekliğinin yaklaşık yarısı.
  const fit = 0.3457;
  const engine = Object.assign(Object.create(window.AtlasMapEngine.prototype), {
    canvas,
    pointers: new Map(),
    viewW: 375,
    viewH: 720,
    mapW: 1024,
    mapH: 430,
    extent: { x0: -374, x1: 1381, y0: -354, y1: 695 },
    fitLift: 62,
    fitScale: fit,
    minScale: fit,
    maxScale: fit * 14,
    scale: fit,
    offsetX: (375 - 1024 * fit) / 2,
    offsetY: (720 - 430 * fit) / 2 - 10 - 62,
    _emitTelemetry() {},
    invalidate() {}
  });
  const fitOffsetY = engine.offsetY;
  engine._clampView();
  assert.ok(Math.abs(engine.offsetY - fitOffsetY) < 1e-6, 'ilk Türkiye görünümü değişmemeli');

  engine._bindEvents();
  const touch = (type, pointerId, clientX, clientY) => canvas.dispatchEvent(Object.assign(new Event(type), {
    pointerType: 'touch', pointerId, clientX, clientY
  }));
  for (const [cx, cy] of [[190, 330], [300, 560], [60, 120]]) {
    engine.scale = fit;
    engine.offsetX = (375 - 1024 * fit) / 2;
    engine.offsetY = fitOffsetY;
    const anchor = [(cx - engine.offsetX) / engine.scale, (cy - engine.offsetY) / engine.scale];
    touch('pointerdown', 1, cx - 20, cy);
    touch('pointerdown', 2, cx + 20, cy);
    for (let i = 1; i <= 30; i++) {
      touch('pointermove', 1, cx - 20 - i * 4, cy);
      touch('pointermove', 2, cx + 20 + i * 4, cy);
      const drift = Math.hypot(
        (cx - engine.offsetX) / engine.scale - anchor[0],
        (cy - engine.offsetY) / engine.scale - anchor[1]
      ) * engine.scale;
      assert.ok(drift < 0.5, `(${cx}, ${cy}) noktasında ${drift.toFixed(1)} px kayma`);
    }
    touch('pointerup', 2, cx + 140, cy);
    touch('pointerup', 1, cx - 140, cy);
  }
});

test('ilçeler yalnızca seçili ilde ya da ilçe katmanı açıkken seçilebilir', () => {
  const window = {};
  runInNewContext(readFileSync(new URL('../js/mapEngine.js', import.meta.url), 'utf8'), {
    window, document: {}, Path2D: class {}, performance: { now: () => 0 }, console,
  });
  const sivas = { name: 'Sivas' }, malatya = { name: 'Malatya' };
  const engine = Object.assign(Object.create(window.AtlasMapEngine.prototype), {
    layers: { districts: false }, manualZoom: true, activeProvince: null,
  });
  assert.equal(engine.isDistrictSelectable(malatya, 3), false, 'seçim yokken yakın görünümde de yalnızca iller');
  engine.activeProvince = sivas;
  assert.equal(engine.isDistrictSelectable(sivas, 3), true);
  assert.equal(engine.isDistrictSelectable(malatya, 3), false, 'komşu ilin ilçeleri gizli kalır');
  engine.layers.districts = true;
  assert.equal(engine.isDistrictSelectable(malatya, 3), true, 'ilçe katmanı açıkken hepsi görünür');
});
