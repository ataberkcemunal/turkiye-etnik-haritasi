import test from 'node:test';
import assert from 'node:assert/strict';
import {
  parsePath, ringsToPath, signedArea, bbox, pointInRings, fillRings,
  simplifyRing, chaikin, components, encodeRle, encodeRleWide, traceMask, unionOutline
} from '../tools/lib/geometry.mjs';

test('SVG yolu birden çok halkayla gidiş dönüş yapar', () => {
  const yol = 'M-2,0L3,0L0,4ZM0,1L1,1L0,2Z';
  const halkalar = [[[-2, 0], [3, 0], [0, 4]], [[0, 1], [1, 1], [0, 2]]];
  assert.deepEqual(parsePath(yol), halkalar);
  assert.equal(ringsToPath(halkalar), yol);
});

test('SVG yolu koordinatları verilen basamak sayısına yuvarlar', () => {
  const halkalar = [[[1.234, -2.126], [3.6, 0], [0, 2.456]], [[0, 0], [1, 1]]];
  assert.equal(ringsToPath(halkalar), 'M1.23,-2.13L3.6,0L0,2.46Z');
  const yol = ringsToPath(halkalar, 1);
  assert.equal(yol, 'M1.2,-2.1L3.6,0L0,2.5Z');
  assert.deepEqual(parsePath(yol), [[[1.2, -2.1], [3.6, 0], [0, 2.5]]]);
});

test('işaretli alan kare ve üçgenin alanını ve yönünü verir', () => {
  // Matematiksel koordinatlarda saat yönünün tersi pozitif alan verir.
  const kare = [[0, 0], [2, 0], [2, 2], [0, 2]];
  const ucgen = [[1, 1], [5, 1], [1, 4]];
  assert.equal(signedArea(kare), 4);
  assert.equal(signedArea(kare.slice().reverse()), -4);
  assert.equal(signedArea(ucgen), 6);
  assert.equal(signedArea(ucgen.slice().reverse()), -6);
});

test('sınırlayıcı kutu tüm halkaların uç koordinatlarını kapsar', () => {
  const halkalar = [[[-3, 0], [-1, -2], [0, 1]], [[2, -1], [4, 2], [3, 5]]];
  assert.deepEqual(bbox(halkalar), { x0: -3, y0: -2, x1: 4, y1: 5 });
});

test('nokta testi çift-tek kuralıyla deliği dışarıda bırakır', () => {
  const dis = [[0, 0], [4, 0], [4, 4], [0, 4]];
  const delik = [[1, 1], [3, 1], [3, 3], [1, 3]];
  assert.equal(pointInRings(2, 2, [dis]), true);
  assert.equal(pointInRings(2, 2, [dis, delik]), false);
  assert.equal(pointInRings(0.5, 2, [dis, delik]), true);
  assert.equal(pointInRings(5, 2, [dis, delik]), false);
});

test('nokta testi üst ve sol kenarı içeride, alt ve sağ kenarı dışarıda sayar', () => {
  const halkalar = [[[0, 0], [2, 0], [2, 2], [0, 2]]];
  assert.equal(pointInRings(1, 0, halkalar), true);
  assert.equal(pointInRings(0, 1, halkalar), true);
  assert.equal(pointInRings(1, 2, halkalar), false);
  assert.equal(pointInRings(2, 1, halkalar), false);
  assert.equal(pointInRings(0, 0, halkalar), true);
  assert.equal(pointInRings(2, 2, halkalar), false);
});

test('raster dolgusu deliği ve şeklin dışındaki pikselleri korur', () => {
  const dis = [[0, 0], [3, 0], [3, 3], [0, 3]];
  const delik = [[1, 1], [2, 1], [2, 2], [1, 2]];
  const raster = new Uint8Array(12).fill(9);
  fillRings(raster, 4, 3, [dis, delik], 7);
  assert.deepEqual([...raster], [
    7, 7, 7, 9,
    7, 9, 7, 9,
    7, 7, 7, 9
  ]);
});

test('raster dolgusu ölçeği her iki eksende uygular', () => {
  const halkalar = [[[0.5, 0.5], [1.5, 0.5], [1.5, 1.5], [0.5, 1.5]]];
  const raster = new Uint16Array(16);
  fillRings(raster, 4, 4, halkalar, 300, 2);
  assert.deepEqual([...raster], [
    0, 0, 0, 0,
    0, 300, 300, 0,
    0, 300, 300, 0,
    0, 0, 0, 0
  ]);
});

test('piksel merkezi sağ kenara denk gelince dolgu ve nokta testi farklı sonuç verir', () => {
  const halkalar = [[[0.5, 0.5], [1.5, 0.5], [1.5, 1.5], [0.5, 1.5]]];
  const raster = new Uint8Array(4);
  fillRings(raster, 2, 2, halkalar, 1);
  assert.deepEqual([...raster], [1, 1, 0, 0]);
  assert.equal(pointInRings(1.5, 0.5, halkalar), false);
});

test('Douglas–Peucker sıfır toleransta bile doğrusal ara noktaları atar', () => {
  const halka = [[0, 0], [1, 0], [2, 0], [2, 1], [2, 2], [1, 2], [0, 2], [0, 1]];
  const koseler = [[0, 0], [2, 0], [2, 2], [0, 2]];
  assert.deepEqual(simplifyRing(halka, 0), koseler);
  assert.deepEqual(simplifyRing(halka, 0.25), koseler);
});

test('Douglas–Peucker pozitif toleransta küçük sapmayı atar, sıfırda korur', () => {
  const halka = [[0, 0], [1, 0.125], [2, 0], [2, 2], [0, 2]];
  assert.deepEqual(simplifyRing(halka, 0), halka);
  assert.deepEqual(simplifyRing(halka, 0.25), [[0, 0], [2, 0], [2, 2], [0, 2]]);
});

test('Chaikin kapatma kenarı dahil her yinelemede nokta sayısını ikiye katlar', () => {
  const halka = [[0, 0], [4, 0], [4, 4], [0, 4]];
  assert.deepEqual(chaikin(halka, 0), halka);
  assert.deepEqual(chaikin(halka), [
    [1, 0], [3, 0], [4, 1], [4, 3], [3, 4], [1, 4], [0, 3], [0, 1]
  ]);
  assert.equal(chaikin(halka, 2).length, 16);
});

test('bileşenler yalnız aynı değerdeki dört komşuyu birleştirir', () => {
  const maske = Uint8Array.of(
    1, 1, 2, 0,
    1, 0, 2, 0,
    0, 1, 0, 1
  );
  const { labels, comps } = components(maske, 4, 3, (deger) => deger !== 0);
  assert.deepEqual([...labels], [
    0, 0, 1, -1,
    0, -1, 1, -1,
    -1, 2, -1, 3
  ]);
  assert.equal(comps.length, 4);
  assert.deepEqual(comps.map(({ value, n }) => [value, n]), [[1, 3], [2, 2], [1, 1], [1, 1]]);
});

// mapEngine.js çözücüleri IIFE içinde kalır. Biçimi bağımsız çözücülerle doğruluyoruz.
function darRleCoz(yazi) {
  return [...yazi.matchAll(/([A-Z])([0-9a-z]*)/g)].flatMap(([, harf, uzunluk]) =>
    Array(uzunluk ? Number.parseInt(uzunluk, 36) : 1).fill(harf.charCodeAt(0) - 65));
}

function genisRleCoz(yazi) {
  if (yazi === '') return [];
  return yazi.split(';').flatMap((parca) => {
    const [deger, uzunluk = '1'] = parca.split(':');
    return Array(Number.parseInt(uzunluk, 36)).fill(Number.parseInt(deger, 36));
  });
}

test('dar RLE tekil ve ardışık değerleri harf ve 36 tabanında uzunlukla kodlar', () => {
  assert.equal(encodeRle(Uint8Array.of(0, 0, 25, 1, 1, 1, 0)), 'A2ZB3A');
  const degerler = [...Array(36).fill(25), 0, ...Array(10).fill(1)];
  const kod = encodeRle(Uint8Array.from(degerler));
  assert.equal(kod, 'Z10ABa');
  assert.deepEqual(darRleCoz(kod), degerler);
  assert.equal(encodeRle([]), '');
});

test('geniş RLE değerleri ve uzunlukları 36 tabanında kodlar', () => {
  assert.equal(encodeRleWide(Uint16Array.of(0, 0, 35, 36, 36, 0)), '0:2;z;10:2;0');
  const degerler = [0, ...Array(36).fill(1295), 36, 0];
  const kod = encodeRleWide(Uint16Array.from(degerler));
  assert.equal(kod, '0;zz:10;10;0');
  assert.deepEqual(genisRleCoz(kod), degerler);
  assert.equal(encodeRleWide([]), '');
});

test('tek maskeli pikselin sınırı bir birim kare oluşturur', () => {
  const halkalar = traceMask(Uint8Array.of(0, 1, 0, 0), 2, 2);
  assert.equal(halkalar.length, 1);
  assert.equal(halkalar[0].length, 4);
  assert.equal(Math.abs(signedArea(halkalar[0])), 1);
  assert.deepEqual(bbox(halkalar), { x0: 1, y0: 0, x1: 2, y1: 1 });
  assert.match(ringsToPath(halkalar), /^M[^M]+Z$/);
});

test('maskenin deliği ayrı halka oluşturur ve toplam dolu alan korunur', () => {
  const maske = Uint8Array.of(1, 1, 1, 1, 0, 1, 1, 1, 1);
  const halkalar = traceMask(maske, 3, 3);
  assert.equal(halkalar.length, 2);
  assert.deepEqual(halkalar.map(signedArea).sort((a, b) => a - b), [-9, 1]);
  assert.equal(pointInRings(1.5, 1.5, halkalar), false);
  const raster = new Uint8Array(9);
  fillRings(raster, 3, 3, halkalar, 1);
  assert.deepEqual(raster, maske);
});

test('bitişik karelerin birleşimi ortak kenarı kaldırır ve alanı korur', () => {
  const sol = [[0, 0], [1, 0], [1, 1], [0, 1]];
  const sag = [[1, 1], [2, 1], [2, 0], [1, 0]];
  const halkalar = unionOutline([sol, sag]);
  assert.equal(halkalar.length, 1);
  const [halka] = halkalar;
  assert.equal(signedArea(halka), 2);
  assert.deepEqual(bbox(halkalar), { x0: 0, y0: 0, x1: 2, y1: 1 });
  assert.ok(halka.every(([x], i) => x !== 1 || halka[(i + 1) % halka.length][0] !== 1));
});
