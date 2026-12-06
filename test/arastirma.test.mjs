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
  const allPlaces = records.provinces.flatMap(({ province, districts }) => [province, ...districts]);
  assert(allPlaces.every((p) => p.bulgular.some((f) => !f.legacyClaimReview)));
  assert.equal(records.totals.provincesWithFindings, 81);
  assert.equal(records.totals.districtsWithFindings, 973);
  assert.equal(records.majorityQueue.length, 0);
});

test('tarihsel il tabloları ilçelere veya 1965 sonrası illere aktarılmaz', () => {
  const provinces = records.provinces.map((p) => p.province);
  assert.equal(provinces.filter((p) => p.sayim1965).length, 67);
  assert.equal(provinces.find((p) => p.il === 'Düzce').sayim1965, null);
  assert.equal(provinces.find((p) => p.il === 'Şırnak').sayim1965, null);
  assert.ok(provinces.find((p) => p.il === 'Kars').sayim1965);
  assert.ok(records.provinces.flatMap((p) => p.districts).every((d) => d.sayim1965 === null));
  for (const [name, total, language, count, share] of [
    ['Afyonkarahisar', 502248, 'Türkçe', 499461, 99.4451],
    ['Artvin', 210065, 'Türkçe', 190183, 90.5353],
    ['Tokat', 495352, 'Kürtçe', 3974, 0.8023],
    ['Tunceli', 154175, 'Zazaca', 7, 0.0045],
  ]) {
    const row = provinces.find((p) => p.il === name).sayim1965;
    assert.equal(row.ref.id, 'die-1965', name);
    assert.equal(row.counts[language], count, name);
    assert.equal(row.total, total, name);
    assert.equal(Object.values(row.counts).reduce((sum, value) => sum + value, 0), total, name);
    assert.equal(row.shares.find(([label]) => label === language)[1], share, name);
  }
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

test('denetlenen iddialarda harita alanı ve tarihsel il sayımı ayrı tutulur', () => {
  const districts = records.provinces.flatMap((p) => p.districts);
  const reviewed = districts.filter((d) => d.iddiaDenetimi);
  const historical = reviewed.filter((d) => d.iddiaDenetimi.tarihselIl);
  const explicitQuantifier = /[%‰]\s*\d|\d\s*[%‰]|yüzde|binde|(?:üçte|dörtte|beşte|altıda|yedide|sekizde|dokuzda|onda)\s|\byarı(?:sı|sına|sını|dan|mı)|\d+(?:[.,]\d+)?\s+(?:kişi|hane|köy|aile)|[¼½¾⅓⅔]|\d\s*\/\s*\d/iu;
  assert.equal(reviewed.length, 258);
  const roundSeven = reviewed.filter((d) => d.iddiaDenetimi.tur === 7);
  assert.equal(roundSeven.length, 194);
  assert(roundSeven.every((d) => d.iddiaDenetimi.durum === 'Eski çoğunluk ifadesi doğrulanamadı'));
  const roundSix = reviewed.filter((d) => d.iddiaDenetimi.tur === 6);
  assert.equal(roundSix.length, 17);
  assert(roundSix.every((d) => d.iddiaDenetimi.durum === 'Eski çoğunluk ifadesi doğrulanamadı'));
  assert.equal(reviewed.filter((d) => d.iddiaDenetimi.tur === 5).length, 6);
  const roundThree = reviewed.filter((d) => d.iddiaDenetimi.tur === 3);
  assert.equal(roundThree.length, 7);
  assert(roundThree.every((d) => d.iddiaDenetimi.durum === 'Eski çoğunluk ifadesi doğrulanamadı'));
  const roundFour = reviewed.filter((d) => d.iddiaDenetimi.tur === 4);
  assert.equal(roundFour.length, 7);
  assert(roundFour.every((d) => d.iddiaDenetimi.durum === 'Eski çoğunluk ifadesi doğrulanamadı'));
  assert.deepEqual(reviewed.filter((d) => !d.iddiaDenetimi.nitel), districts.filter((d) => d.oncekiNot && explicitQuantifier.test(d.oncekiNot)));
  assert.deepEqual(historical.map((d) => d.ilce), ['Gümüşhane']);
  assert.equal(historical[0].iddiaDenetimi.haritaAlani, undefined);
  assert.equal(historical[0].sayim1965, null);
  const pending = new Set(records.majorityQueue.map((d) => `${d.il}/${d.ilce}`));
  assert.equal(pending.size, records.totals.districtClaimsQueued);
  for (const d of reviewed) {
    const audit = d.iddiaDenetimi;
    const key = `${d.il}/${d.ilce}`;
    assert(!pending.has(key), key);
    assert(d.oncekiNot.includes(' ') && ATLAS_RESEARCH.districtClaimReviews[key], key);
    if (audit.haritaGrubu) {
      assert.equal(audit.durum, 'Eski oran doğrulanamadı');
      assert.equal(audit.haritaAlani, d.kaynakHaritaAlanPayi.find((entry) => entry.id === audit.haritaGrubu).yuzde);
    }
  }
  assert(!('iddia' in ATLAS_RESEARCH.districtClaimReviews['Artvin/Murgul']));
});

test('dördüncü tur Mardin ön kayıtlarını bağımsız yerel kaynaklarla destekler', () => {
  const mardin = records.provinces.find((p) => p.province.il === 'Mardin');
  for (const name of ['Artuklu', 'Kızıltepe', 'Ömerli', 'Savur', 'Yeşilli']) {
    const { bulgular } = mardin.districts.find((d) => d.ilce === name);
    const previous = bulgular.filter((f) => f.tur === 3);
    assert(previous.length > 0 && previous.every((f) => f.confidence === 'düşük'), name);
    assert(bulgular.some((f) => f.tur === 4 && f.refs.some((ref) => !previous.some((old) => old.refs.some((r) => r.id === ref.id)))
      && ['yüksek', 'orta'].includes(f.confidence)), name);
  }
});
