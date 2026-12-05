import assert from 'node:assert/strict';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import vm from 'node:vm';

const root = new URL('../', import.meta.url);
const read = (path) => readFileSync(new URL(path, root), 'utf8');
const json = (path) => JSON.parse(read(path));
const write = (path, value) => writeFileSync(new URL(path, root), value);
const writeJson = (path, value) => write(path, JSON.stringify(value, null, 2) + '\n');
const norm = (name) => name.toLocaleLowerCase('tr').normalize('NFD').replace(/\p{M}/gu, '').replaceAll('ı', 'i');
const key = (province, district) => district ? `${province}/${district}` : province;

const ctx = vm.createContext({ window: {} });
for (const file of ['generated/harita', 'generated/istatistik', 'data', 'etnografya']) {
  vm.runInContext(read(`js/${file}.js`), ctx);
}
const { TURKEY_PROVINCES, VECTOR_MAP_DATA, ETHNIC_GROUPS, ETNOGRAFYA, ATLAS_STATS } = ctx.window;
const { date, sources, places, groups } = json('research/kanit.json');
const historical = json('research/sayim-1965.json');
const survey = json('research/anket-kapsami.json');
const officialPlaceNames = new Map(TURKEY_PROVINCES.map((p) => [norm(p.name), p.name]));
for (const d of VECTOR_MAP_DATA.districts) {
  officialPlaceNames.set(norm(key(d.p, d.n)), key(d.p, d.n));
  if (d.m) officialPlaceNames.set(norm(key(d.p, 'Merkez')), key(d.p, d.n));
}

const sourceById = Object.fromEntries(sources.map((source) => [source.id, source]));
assert.equal(Object.keys(sourceById).length, sources.length, 'Yinelenen kaynak kimliği');
for (const source of sources) {
  assert.equal(new URL(source.url).protocol, 'https:', source.id);
  assert(source.author && source.title && source.kind && source.accessed, source.id);
}
for (const record of [...places, ...groups]) {
  for (const finding of record.findings) {
    assert(finding.text && ['historical', 'current', 'method'].includes(finding.period), JSON.stringify(finding));
    assert(['yüksek', 'orta', 'düşük', 'belirsiz'].includes(finding.confidence), JSON.stringify(finding));
    assert(finding.refs.length > 0 && finding.refs.every((ref) => sourceById[ref.id] && ref.locator), JSON.stringify(finding));
  }
}

const findingsByPlace = {};
for (const place of places) {
  const name = officialPlaceNames.get(norm(key(place.province, place.district)));
  assert(name, `Bilinmeyen yer: ${key(place.province, place.district)}`);
  (findingsByPlace[name] ??= []).push(...place.findings);
}

const sourceUrl = ({ id, page }) => {
  const url = sourceById[id].url;
  return page ? `${url.split('#')[0]}#page=${page}` : url;
};
const link = (ref) => `[${sourceById[ref.id].author}, ${ref.locator}](${sourceUrl(ref)})`;
const phases = { historical: 'Tarihsel bulgu', current: 'Kaynağın dönemindeki gözlem', method: 'Yöntem ve sınırlama' };
const line = (f) => `- **${phases[f.period]} · ${f.confidence}:** ${f.text} ${f.refs.map(link).join(' · ')}`;
const censusDifference = {
  Afyonkarahisar: { text: 'Dündar’ın yeniden bastığı tabloda Türkçe anadil sayısı 494.461, eski atlas tablosunda 499.461. Livny’nin yüzdesi ikinci değerle uyumlu. İlk değer tablo toplamıyla açıklanamıyor. Asıl cilt kontrol edilene kadar Türkçe yüzdesi gösterilmez.', page: 220, hide: 'Türkçe' },
  Artvin: { text: 'Dündar’ın tablosunda Türkçe anadil sayısı 191.183. Bu sayı ile diğer dil sayıları il toplamını aşıyor. Livny aktarımındaki yüzde daha düşük. Asıl cilt kontrol edilene kadar Türkçe yüzdesi gösterilmez.', page: 220, hide: 'Türkçe' },
  Tokat: { text: 'Önceki atlasın dil sayıları toplamı il nüfusunu aşıyordu. Dündar’ın tablosundaki Türkçe 483.948 ve Kürtçe 3.974 sayıları Livny aktarımındaki yüzdelerle uyumlu. Tablo güncellendi.', page: 222 },
  Tunceli: { text: 'Eski notta Zazaca için 2.370 yazılmış ve dil sayıları il nüfusunu aşmıştı. Dündar’ın tablosunda bu sütunda 7 yer alıyor ve Livny aktarımı bu değerle uyumlu. Sayım sınıfları tarihsel dil kullanımını eksiksiz ölçmez.', page: 222 },
};

const provinceHistory = {};
const group2026 = Object.fromEntries(ETHNIC_GROUPS.map((group) => [group.id, group.name]));
function makePlace(p, d, comp) {
  const name = key(p.name, d?.n);
  const previousKey = name === 'Kırıkkale/Karakeçili' ? 'Kırıkkale/Karakeçeli' : name;
  const before = d ? ETNOGRAFYA.ilceler[previousKey] ?? null : ETNOGRAFYA.iller[p.name] ?? null;
  const census = d ? null : historical[norm(p.name)];
  const surveyKey = d ? norm(key(p.name, d.m ? 'Merkez' : d.n)) : norm(p.name);
  const surveyRow = d ? survey.districts[surveyKey] : survey.provinces[surveyKey];
  const findings = findingsByPlace[name] ?? [];
  const inspected = [{ id: 'commons', locator: 'Kaynak görsel ve atlasın türetilmiş alanı' }, ...findings.flatMap((f) => f.refs)];
  const corrections = [];
  if (name !== previousKey) {
    corrections.push('İlçe adı Karakeçeli yerine Karakeçili olarak düzeltildi.');
    inspected.push({ id: 'karakecili', locator: 'İlçe sayfası ve kaymakamlık bağlantısı' });
  }
  if (census) {
    const ref = { id: 'livny-census', locator: `Sheet1, satır ${census.row}; yıl 1965` };
    inspected.push(ref);
    const issue = censusDifference[p.name];
    const comparison = issue ? { id: 'dundar', locator: `s. ${issue.page - 2}, anadil tablosu`, page: issue.page } : null;
    if (comparison) inspected.push(comparison);
    provinceHistory[p.name] = { ref, difference: issue?.text ?? null, comparison,
      shares: census.shares.filter(([label]) => label !== issue?.hide) };
  }
  if (surveyRow) inspected.push({ id: d ? 'livny-district' : 'livny-province', locator: `Sheet1, satırlar ${surveyRow.rows.join(', ')}` });
  return {
    il: p.name, ilce: d?.n ?? null, merkez: !!d?.m, durum: findings.length ? 'Yerel kanıt var, inceleme açık' : 'Yerel kanıt kaydı yok, inceleme açık',
    oncekiNot: before, arastirilanTopluluklar: [...new Set(findings.flatMap((f) => f.communities ?? []))],
    bulgular: findings, sayim1965: d ? null : provinceHistory[p.name] ?? null, anketIncelemesi: surveyRow ?? null,
    kaynaklar: [...new Map(inspected.map((ref) => [JSON.stringify(ref), ref])).values()],
    kaynakHaritaAlanPayi: comp.map(([id, pct]) => ({ id, grup: group2026[id], yuzde: pct })),
    tespitler: [...corrections, !d ? censusDifference[p.name]?.text : null, ...(before ? ['Eski kayıtta iddia düzeyinde denetlenebilir kaynak atfı yok.'] : [])].filter(Boolean),
    degisiklikler: [...corrections, findings.length ? 'Kaynaklı bulgular eklendi.' : 'Yerel kanıt durumu görünür kılındı.', ...(before ? ['Önceki not karşılaştırma arşivine alındı.'] : []), ...(census ? ['1965 il anadil yüzdeleri tarihsel kapsamıyla ve kaynağıyla gösterildi.'] : []), ...(d && ETNOGRAFYA.iller[p.name]?.c1965 ? ['İl sayımı ilçe panelinden kaldırıldı.'] : [])],
    gerekce: 'Harita alanı kaynak görselin türevidir. Yerel literatür nüfus oranı veya kesin sınır çizmek için yeterli kanıt sağlamaz.',
    belirsiz: ['Güncel ilçe veya il etnik nüfus oranları', 'Yerel bulguların kapsamadığı dönemler ve yerleşimler'],
  };
}

const provinces = TURKEY_PROVINCES.map((p, index) => ({
  plate: p.plate,
  province: makePlace(p, null, ATLAS_STATS.provinces[index].comp),
  districts: VECTOR_MAP_DATA.districts.flatMap((d, di) => d.p === p.name ? [makePlace(p, d, ATLAS_STATS.districts[di])] : []),
}));
const totals = {
  provinces: provinces.length,
  districts: VECTOR_MAP_DATA.districts.length,
  provincesWithFindings: provinces.filter((p) => p.province.bulgular.length).length,
  districtsWithFindings: provinces.flatMap((p) => p.districts).filter((d) => d.bulgular.length).length,
  historicalProvinceTables: Object.keys(provinceHistory).length,
  districtsMatchedToSurvey: provinces.flatMap((p) => p.districts).filter((d) => d.anketIncelemesi).length,
  provincesMatchedToSurvey: provinces.filter((p) => p.province.anketIncelemesi).length,
  legacyDistrictNotes: provinces.flatMap((p) => p.districts).filter((d) => d.oncekiNot).length,
  groups: groups.length,
  sources: sources.length,
};

const report = (p, record) => [
  `### ${record.ilce ? record.ilce + (record.merkez ? ' (merkez)' : '') : p}`,
  '', `**Durum:** ${record.durum}.`,
  `**Topluluklar:** ${record.arastirilanTopluluklar.join(', ') || 'Yerel kanıt dosyasına kaydedilmiş topluluk yok.'}`,
  '', ...record.bulgular.map(line),
  ...(record.sayim1965 ? ['', `**1965 anadil aktarımı:** ${link(record.sayim1965.ref)}. Dönemin il sınırları.`, record.sayim1965.shares.slice(0, 5).map(([name, pct]) => `${name} %${pct}`).join(' · '), record.sayim1965.difference ?? ''] : []),
  '', `**İncelenen kaynaklar:** ${record.kaynaklar.map(link).join(' · ')}`,
  `**Kaynak görsel alanı:** ${record.kaynakHaritaAlanPayi.slice(0, 4).map((c) => `${c.grup} %${c.yuzde}`).join(' · ')}`,
  `**Tespitler:** ${record.tespitler.join(' ') || 'Bu aşamada ayrı bir yerel hata kaydı yok.'}`,
  `**Değişiklikler:** ${record.degisiklikler.join(' ')}`,
  `**Gerekçe:** ${record.gerekce}`,
  `**Belirsiz:** ${record.belirsiz.join(' · ')}`,
  '', '<details><summary>Önceki sürümdeki not</summary>', '',
  record.oncekiNot === null ? 'Önceki ilçe notu yok.' : typeof record.oncekiNot === 'string' ? `> ${record.oncekiNot}` : [record.oncekiNot.ozet, record.oncekiNot.haritaNotu].filter(Boolean).map((n) => `> ${n}`).join('\n>\n'),
  '', '</details>', '',
].join('\n');

mkdirSync(new URL('research/iller/', root), { recursive: true });
for (const { plate, province, districts } of provinces) {
  write(`research/iller/${plate}.md`, `# ${province.il}\n\n[İl dizinine dön](../README.md)\n\n${report(province.il, province)}\n## İlçeler\n\n${districts.map((d) => report(province.il, d)).join('\n')}`);
}
writeJson('research/kayitlar.json', { date, totals, provinces, groups, sources });
write('research/KAYNAKLAR.md', '# Kaynakça\n\n' + sources.map((s) => `- ${s.author}. [${s.title}](${s.url}). ${s.year ?? 'Yayın yılı belirtilmemiş'}. ${s.kind}. Erişim ${s.accessed}.`).join('\n') + '\n');
write('research/TOPLULUKLAR.md', '# Topluluk profilleri\n\n' + groups.map((g) => `## ${g.name}\n\n${g.aliases?.length ? `Arama adları: ${g.aliases.join(', ')}.\n\n` : ''}${g.findings.map(line).join('\n')}`).join('\n\n') + '\n');
write('research/README.md', `# Araştırma dizini\n\nSon kayıt tarihi ${date}.\n\n[Genel rapor](RAPOR.md) · [Yöntem ve sınırlamalar](YONTEM.md) · [Kaynakça](KAYNAKLAR.md) · [Topluluklar](TOPLULUKLAR.md) · [Tam JSON](kayitlar.json)\n\n| İl | İlçe kaydı | Kayıtlı ilçe bulgusu |\n| --- | ---: | ---: |\n${provinces.map(({plate, province, districts}) => `| [${province.il}](iller/${plate}.md) | ${districts.length} | ${districts.filter((d) => d.bulgular.length).length} |`).join('\n')}\n`);
write('js/generated/arastirma.js', '// Üretim: node tools/build-research.mjs\nwindow.ATLAS_RESEARCH = ' + JSON.stringify({ date, groups, findingsByPlace, provinceHistory, totals, sources: sourceById }) + ';\n');
console.log(totals);
