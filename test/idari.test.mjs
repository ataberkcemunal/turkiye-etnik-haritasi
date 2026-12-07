import test from 'node:test';
import assert from 'node:assert/strict';
import { normalizeDistricts, ringCentroid } from '../tools/lib/admin.mjs';

const iller = [{ name: 'İstanbul', plate: '34' }, { name: 'Kocaeli', plate: '41' }];
const duzeltmeler = {
  adDuzeltmeleri: { 'Prince Islands': 'Adalar' },
  ilDuzeltmeleri: { Adalar: 'İstanbul' },
  merkezAdlari: ['Merkez'],
  merkezDeseni: '^.+ \\(merkez\\)$'
};

test('ilçe adı il düzeltmesinden önce düzeltilir ve koordinatlar korunur', () => {
  const konum = { x: 12, y: 8, lat: 40.9, lon: 29.1 };
  const ham = [{ n: 'Prince Islands', p: 'Kocaeli', ...konum }];
  assert.deepEqual(normalizeDistricts(ham, iller, duzeltmeler), {
    districts: [{ n: 'Adalar', p: 'İstanbul', pl: '34', m: false, ...konum }],
    log: ['ad: Prince Islands -> Adalar', 'il: Adalar Kocaeli -> İstanbul']
  });
  assert.deepEqual(ham, [{ n: 'Prince Islands', p: 'Kocaeli', ...konum }]);
});

test('merkez ilçeler liste, desen veya il adıyla tanınır', () => {
  const { districts, log } = normalizeDistricts([
    { n: 'Merkez', p: 'İstanbul' },
    { n: 'İzmit (merkez)', p: 'Kocaeli' },
    { n: 'Kocaeli', p: 'Kocaeli' },
    { n: 'Adalar', p: 'İstanbul' }
  ], iller, duzeltmeler);
  assert.deepEqual(districts.map(({ n, p, pl, m }) => [n, p, pl, m]), [
    ['İstanbul', 'İstanbul', '34', true],
    ['Kocaeli', 'Kocaeli', '41', true],
    ['Kocaeli', 'Kocaeli', '41', true],
    ['Adalar', 'İstanbul', '34', false]
  ]);
  assert.deepEqual(log, []);
});

test('bilinmeyen il hatasında il ve özgün ilçe adı belirtilir', () => {
  assert.throws(
    () => normalizeDistricts([{ n: 'Gölcük', p: 'Bilinmeyen' }], iller, duzeltmeler),
    { message: 'Bilinmeyen il: Bilinmeyen (Gölcük)' }
  );
});

test('dikdörtgenin merkezi ve alanı halka yönünden bağımsızdır', () => {
  const halka = [[2, 0], [8, 0], [8, 4], [2, 4]];
  const beklenen = { x: 5, y: 2, area: 24 };
  assert.deepEqual(ringCentroid(halka), beklenen);
  assert.deepEqual(ringCentroid(halka.slice().reverse()), beklenen);
});

test('halka yönü merkez koordinatındaki sıfırın işaretini değiştirebilir', () => {
  const halka = [[2, -2], [8, -2], [8, 2], [2, 2]];
  assert.equal(ringCentroid(halka).y, 0);
  assert.equal(ringCentroid(halka.slice().reverse()).y, -0);
});

test('çentikli halkanın merkezi köşe ortalaması yerine alanla ağırlıklandırılır', () => {
  const halka = [[0, 0], [4, 0], [4, 2], [2, 2], [2, 4], [0, 4]];
  // 4 × 4 kareden merkezi (3, 3) olan 2 × 2 kare çıkarılır.
  assert.deepEqual(ringCentroid(halka), { x: 5 / 3, y: 5 / 3, area: 12 });
});

test('sıfır alanlı halka merkez olarak ilk köşeyi döndürür', () => {
  assert.deepEqual(ringCentroid([[2, 1], [3, 2], [4, 3]]), { x: 2, y: 1, area: 0 });
});

test('boş halka ringCentroid çağrısında TypeError verir', () => {
  assert.throws(() => ringCentroid([]), TypeError);
});
