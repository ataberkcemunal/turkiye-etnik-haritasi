import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import vm from 'node:vm';

const read = (path) => readFileSync(new URL(`../${path}`, import.meta.url), 'utf8');
const records = JSON.parse(read('research/kayitlar.json'));
const ctx = vm.createContext({ window: {} });
for (const path of ['data', 'generated/harita', 'generated/arastirma']) {
  vm.runInContext(read(`js/${path}.js`), ctx);
}
const { ATLAS_RESEARCH, ETHNIC_GROUPS, VECTOR_MAP_DATA } = ctx.window;

test('81 il ve 973 ilçe tekil araştırma kaydıyla haritaya bağlı', () => {
  const districts = records.provinces.flatMap((p) => p.districts);
  assert.equal(records.provinces.length, 81);
  assert.equal(new Set(records.provinces.map((p) => p.province.il)).size, 81);
  const names = new Set(districts.map((d) => `${d.il}/${d.ilce}`));
  assert.equal(districts.length, 973);
  assert.equal(names.size, 973);
  for (const d of VECTOR_MAP_DATA.districts) assert.ok(names.has(`${d.p}/${d.n}`));
  for (const p of records.provinces) assert.ok(read(`research/iller/${p.plate}.md`).startsWith(`# ${p.province.il}\n`));
});

test('tarihsel il tabloları ilçelere veya 1965 sonrası illere aktarılmaz', () => {
  const provinces = records.provinces.map((p) => p.province);
  assert.equal(provinces.filter((p) => p.sayim1965).length, 67);
  assert.equal(provinces.find((p) => p.il === 'Düzce').sayim1965, null);
  assert.equal(provinces.find((p) => p.il === 'Şırnak').sayim1965, null);
  assert.ok(provinces.find((p) => p.il === 'Kars').sayim1965);
  assert.ok(records.provinces.flatMap((p) => p.districts).every((d) => d.sayim1965 === null));
  const artvin = provinces.find((p) => p.il === 'Artvin').sayim1965;
  assert.ok(artvin.difference && !artvin.shares.some(([language]) => language === 'Türkçe'));
});

test('bütün lejant kategorilerinin araştırma profili, bulguların kaynak atfı var', () => {
  const names = new Set(records.groups.map((g) => g.name));
  const sources = new Set(records.sources.map((s) => s.id));
  assert.equal(names.size, records.groups.length);
  assert.equal(sources.size, records.sources.length);
  for (const group of ETHNIC_GROUPS) assert.ok(names.has(group.name), group.name);
  const geographic = records.provinces.flatMap((p) => [p.province, ...p.districts]);
  for (const finding of [...records.groups.flatMap((g) => g.findings), ...geographic.flatMap((g) => g.bulgular)]) {
    assert.ok(finding.refs.length && finding.refs.every((r) => sources.has(r.id) && r.locator));
  }
  assert.equal(JSON.stringify(ATLAS_RESEARCH.totals), JSON.stringify(records.totals));
});
