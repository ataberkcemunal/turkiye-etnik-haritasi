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
const primaryCensus = json('research/sayim-1965-asli.json');
const survey = json('research/anket-kapsami.json');
const districtClaimInput = json('research/iddia-denetimi.json');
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
  Afyonkarahisar: { text: '1965 sayımının asıl tablosu Türkçe anadil beyanını 499.461, il toplamını 502.248 olarak veriyor. Dündar’ın yeniden basımında Türkçe için 494.461 yazıyor. Yüzde asıl tablodaki değerlerden hesaplandı.', page: 220 },
  Artvin: { text: '1965 sayımının asıl tablosu Türkçe anadil beyanını 190.183, il toplamını 210.065 olarak veriyor. Dündar’ın yeniden basımında Türkçe için 191.183 yazıyor. Yüzde asıl tablodaki değerlerden hesaplandı.', page: 220 },
  Tokat: { text: '1965 sayımının asıl tablosu Türkçe için 483.948, Kürtçe için 3.974 beyanı doğruluyor. Bu değerler tarihsel il sınırlarına aittir.', page: 222 },
  Tunceli: { text: '1965 sayımının asıl tablosunda Zazaca sütununda 7, Kırdaşça sütununda 12, Kürtçe sütununda 33.431 yer alıyor. Sayım sınıfları tarihsel dil kullanımını eksiksiz ölçmez.', page: 222 },
};

const provinceHistory = {};
const group2026 = Object.fromEntries(ETHNIC_GROUPS.map((group) => [group.id, group.name]));
const percent = new Intl.NumberFormat('tr-TR', { maximumFractionDigits: 2 });
const isLocalFinding = (finding) => !finding.legacyClaimReview;
const hasLocalFindings = (record) => record.bulgular.some(isLocalFinding);
const lowConfidence = (finding) => ['düşük', 'belirsiz'].includes(finding.confidence);
const onlyLowConfidence = (record) => hasLocalFindings(record) && record.bulgular.filter(isLocalFinding).every(lowConfidence);
const majorityTerms = /çoğun|tamam(?:ı|en)|hakim|hâkim|baskın|ağırlık|homojen|egemen|başat/iu;

function reviewDistrictClaim(input, comp, findings) {
  if (!input) return null;
  if (input.nitel) {
    const review = findings.find((finding) => finding.legacyClaimReview);
    assert(review, input.iddia);
    return { ...input, durum: 'Eski çoğunluk ifadesi doğrulanamadı', metin: review.text, refs: review.refs };
  }
  if (input.tarihselIl) {
    const table = historical[norm(input.tarihselIl)];
    const share = table.shares.find(([label]) => label === 'Türkçe')[1];
    assert(share > 99, input.tarihselIl);
    return { ...input, durum: 'Tarihsel il ölçeğinde destekleniyor',
      metin: `1965 aktarımındaki %${percent.format(share)} dönemin Gümüşhane il tablosuna aittir. Modern merkez ilçenin demografik yapısını ölçmez.`,
      refs: [{ id: 'livny-census', locator: `Sheet1, satır ${table.row}; yıl 1965` }, { id: 'dundar', locator: 's. 218, anadil tablosu', page: 220 }] };
  }
  const area = comp.find(([id]) => id === input.haritaGrubu)?.[1] ?? 0;
  return { ...input, durum: 'Eski oran doğrulanamadı', haritaAlani: area,
    metin: [`Kaynak görselde “${group2026[input.haritaGrubu]}” renginin boyalı alan payı %${percent.format(area)}.`,
      input.kategoriNotu, 'İncelenen kaynaklar eski nottaki oranı aynı dönem, coğrafya ve ölçüm birimiyle doğrulamıyor.'].filter(Boolean).join(' '),
    refs: [{ id: 'commons', locator: 'Kaynak görsel ve atlasın ürettiği ilçe alan tablosu' }] };
}

function makePlace(p, d, comp) {
  const name = key(p.name, d?.n);
  const previousKey = name === 'Kırıkkale/Karakeçili' ? 'Kırıkkale/Karakeçeli' : name;
  const before = d ? ETNOGRAFYA.ilceler[previousKey] ?? null : ETNOGRAFYA.iller[p.name] ?? null;
  const census = d ? null : historical[norm(p.name)];
  const surveyKey = d ? norm(key(p.name, d.m ? 'Merkez' : d.n)) : norm(p.name);
  const surveyRow = d ? survey.districts[surveyKey] : survey.provinces[surveyKey];
  const findings = findingsByPlace[name] ?? [];
  const inspected = [{ id: 'commons', locator: 'Kaynak görsel ve atlasın türetilmiş alanı' }, ...findings.flatMap((f) => f.refs)];
  const claim = reviewDistrictClaim(districtClaimInput[name], comp, findings);
  if (claim) inspected.push(...claim.refs);
  const corrections = [];
  if (name !== previousKey) {
    corrections.push('İlçe adı Karakeçeli yerine Karakeçili olarak düzeltildi.');
    inspected.push({ id: 'karakecili', locator: 'İlçe sayfası ve kaymakamlık bağlantısı' });
  }
  if (census) {
    const transcript = { id: 'livny-census', locator: `Sheet1, satır ${census.row}; yıl 1965` };
    const original = primaryCensus[p.name];
    const ref = original ? { id: 'die-1965', locator: `Tablo 19, basılı s. ${original.pdfPage - 16}–${original.pdfPage - 15}, il satırının iki yarısı`, page: original.pdfPage } : transcript;
    inspected.push(ref);
    if (original) inspected.push(transcript, { ...ref, locator: 'Tablo 19, il satırının devamı', page: original.pdfPage + 1 });
    const issue = censusDifference[p.name];
    const comparison = issue ? { id: 'dundar', locator: `s. ${issue.page - 2}, anadil tablosu`, page: issue.page } : null;
    if (comparison) inspected.push(comparison);
    let shares = census.shares;
    if (original) {
      const counts = Object.entries(original.counts);
      assert(counts.every(([, count]) => Number.isInteger(count) && count > 0), p.name);
      assert.equal(counts.reduce((sum, [, count]) => sum + count, 0), original.total, p.name);
      shares = counts.sort((a, b) => b[1] - a[1]).map(([language, count]) => [language, Number((100 * count / original.total).toFixed(4))]);
    }
    provinceHistory[p.name] = { ref, difference: issue?.text ?? null, comparison,
      shares, ...(original ? { total: original.total, counts: original.counts } : {}) };
  }
  if (surveyRow) inspected.push({ id: d ? 'livny-district' : 'livny-province', locator: `Sheet1, satırlar ${surveyRow.rows.join(', ')}` });
  return {
    il: p.name, ilce: d?.n ?? null, merkez: !!d?.m, durum: findings.some(isLocalFinding)
      ? findings.filter(isLocalFinding).every(lowConfidence) ? 'Düşük güvenli yerel bulgu var, teyit bekliyor' : 'Yerel kaynak kaydı var'
      : 'Yerel kanıt kaydı yok, inceleme açık',
    oncekiNot: before, arastirilanTopluluklar: [...new Set(findings.flatMap((f) => f.communities ?? []))],
    iddiaDenetimi: claim,
    bulgular: findings, sayim1965: d ? null : provinceHistory[p.name] ?? null, anketIncelemesi: surveyRow ?? null,
    kaynaklar: [...new Map(inspected.map((ref) => [JSON.stringify(ref), ref])).values()],
    kaynakHaritaAlanPayi: comp.map(([id, pct]) => ({ id, grup: group2026[id], yuzde: pct })),
    tespitler: [...corrections, !d ? censusDifference[p.name]?.text : null, ...(before ? ['Eski kayıtta iddia düzeyinde denetlenebilir kaynak atfı yok.'] : [])].filter(Boolean),
    degisiklikler: [...corrections, findings.some(isLocalFinding) ? 'Kaynaklı bulgular eklendi.' : 'Yerel kanıt durumu görünür kılındı.', ...(before ? ['Önceki not karşılaştırma arşivine alındı.'] : []), ...(census ? ['1965 il anadil yüzdeleri tarihsel kapsamıyla ve kaynağıyla gösterildi.'] : []), ...(d && ETNOGRAFYA.iller[p.name]?.c1965 ? ['İl sayımı ilçe panelinden kaldırıldı.'] : [])],
    gerekce: 'Harita alanı kaynak görselin türevidir. Yerel literatür nüfus oranı veya kesin sınır çizmek için yeterli kanıt sağlamaz.',
    belirsiz: ['Güncel ilçe veya il etnik nüfus oranları', 'Yerel bulguların kapsamadığı dönemler ve yerleşimler'],
  };
}

const provinces = TURKEY_PROVINCES.map((p, index) => ({
  plate: p.plate,
  province: makePlace(p, null, ATLAS_STATS.provinces[index].comp),
  districts: VECTOR_MAP_DATA.districts.flatMap((d, di) => d.p === p.name ? [makePlace(p, d, ATLAS_STATS.districts[di])] : []),
}));
const allDistricts = provinces.flatMap((p) => p.districts);
const priorityDistricts = allDistricts.filter((d) => d.iddiaDenetimi);
assert.equal(priorityDistricts.length, Object.keys(districtClaimInput).length, 'İlçe denetim anahtarları eşleşmeli');
assert(priorityDistricts.every((d) => d.oncekiNot), 'Denetim kaydı eski bir ilçe notuna dayanmalı');
const majorityQueue = provinces.flatMap((p) => p.districts
  .filter((d) => !d.iddiaDenetimi && d.oncekiNot && majorityTerms.test(d.oncekiNot))
  .map((d) => ({ il: d.il, ilce: d.ilce, plaka: p.plate, yerelBulguSayisi: d.bulgular.filter(isLocalFinding).length })));
const districtClaimReviews = Object.fromEntries(priorityDistricts.map((d) => [key(d.il, d.ilce), {
  durum: d.iddiaDenetimi.durum,
  metin: d.iddiaDenetimi.tarihselIl
    ? '1965 anadil bulgusu dönemin Gümüşhane il sınırları için geçerlidir. Merkez ilçenin oranı olarak kullanılamaz.'
    : d.iddiaDenetimi.metin,
  refs: d.iddiaDenetimi.refs,
}]));
const totals = {
  provinces: provinces.length,
  districts: VECTOR_MAP_DATA.districts.length,
  provincesWithFindings: provinces.filter((p) => hasLocalFindings(p.province)).length,
  districtsWithFindings: allDistricts.filter(hasLocalFindings).length,
  historicalProvinceTables: Object.keys(provinceHistory).length,
  districtsMatchedToSurvey: provinces.flatMap((p) => p.districts).filter((d) => d.anketIncelemesi).length,
  provincesMatchedToSurvey: provinces.filter((p) => p.province.anketIncelemesi).length,
  legacyDistrictNotes: provinces.flatMap((p) => p.districts).filter((d) => d.oncekiNot).length,
  groups: groups.length,
  sources: sources.length,
  districtClaimsReviewed: priorityDistricts.length,
  numericalClaimsReviewed: priorityDistricts.filter((d) => !d.iddiaDenetimi.nitel).length,
  districtClaimsQueued: majorityQueue.length,
};

const currentRound = 7;
const roundFindings = (place) => place.bulgular.filter((f) => f.tur === currentRound && isLocalFinding(f));
const touched = (place) => roundFindings(place).length > 0;
const first = (place) => touched(place) && place.bulgular.every((f) => f.tur === currentRound || f.legacyClaimReview);
const added = allDistricts.filter(first);
const expanded = allDistricts.filter((d) => touched(d) && !first(d));
const stronger = expanded.filter((d) => d.bulgular.filter((f) => f.tur !== currentRound && !f.legacyClaimReview).every((f) => ['düşük', 'belirsiz'].includes(f.confidence)) &&
  roundFindings(d).some((f) => ['yüksek', 'orta'].includes(f.confidence)));
const leads = allDistricts.filter(onlyLowConfidence);
const provinceLeads = provinces.map(({ province }) => province).filter(onlyLowConfidence);
const reviewedThisRound = priorityDistricts.filter((d) => d.iddiaDenetimi.tur === currentRound);
const linkAudit = json('research/baglanti-denetimi.json');
const seventhRound = [
  '# Kaynak taramasının sonuç raporu', '',
  `İlk yerel kayıt ${provinces.filter((p) => first(p.province)).length} il profili ve ${added.length} ilçe için eklendi. Önceden bulgusu bulunan ${expanded.length} ilçenin kaydı genişletildi. Toplamda ${totals.provincesWithFindings} il profili ve ${totals.districtsWithFindings} ilçede yerel kayıt var.`, '',
  ...(stronger.length ? [`Önceden yalnız düşük güvenli bulgusu bulunan ${stronger.length} ilçeye daha güçlü kaynak eklendi. ${stronger.map((d) => `${d.il} / ${d.ilce}`).join(', ')}.`, ''] : []),
  ...(provinceLeads.length ? [`Yalnız düşük güvenli veya belirsiz bulgu bulunan il profilleri ${provinceLeads.map((p) => p.il).join(', ')}.`, ''] : []),
  ...(leads.length ? [`Yalnız düşük güvenli veya belirsiz bulgu bulunan ${leads.length} ilçe var. ${leads.map((d) => `${d.il} / ${d.ilce}`).join(', ')}.`, ''] : []),
  'Ağız örnekleri sahada kaydedilen dili, yapı envanterleri mimari mirası, Osmanlı cetvelleri ise tarihsel idari birimleri ve dönem kategorilerini belgeler. Bu turda güncel etnik nüfus payı hesaplanmadı.', '',
  `Kuyruktaki son ${reviewedThisRound.length} eski not ilçe bazında incelendi. Toplam ${totals.districtClaimsReviewed} iddia denetimi var. Bazı tarihsel iskân ve dil ayrıntıları kaynaklarla destekleniyor. İncelenen güncel çoğunluk ifadeleri, iddiayla aynı dönem, coğrafya ve ölçüde teyit edilemedi. [İlçe iddialarının sonuçları](ILCE-IDDIALARI.md)`, '',
  `Kaynakçaya ${sources.filter((s) => s.tur === currentRound).length} kaynak eklendi. Biriken bağlantı denetiminde ${linkAudit.length} ana adresin ${linkAudit.filter((s) => String(s.status).startsWith('2')).length} tanesi 2xx yanıtı verdi. [Bağlantı sonuçları](baglanti-denetimi.json) · [Kaynakça](KAYNAKLAR.md)`, '',
  'İstanbul için 2019 IOM saha raporunun ilçe bölümleri, mübadele kaynakları ve yayımlanmış görüşmeler kullanıldı. Göç raporundaki uyruk kategorileri güncel etnik kimlik oranına dönüştürülmedi.', '',
  'HGM ile çizgi karşılaştırması, incelenen kuruluş belgeleri ve hukuki teyit için eksik kalan kayıtlar ayrı raporda yer alıyor. [İdari sınır karşılaştırması](SINIR-KARSILASTIRMA.md)', '',
  '## Bu turda değişen yerel kayıtlar', '',
  '| İl | İl profili | İlk bulgusu eklenen ilçeler | Mevcut kaydı genişletilen ilçeler |',
  '| --- | --- | --- | --- |',
  ...provinces.filter((p) => touched(p.province) || p.districts.some(touched)).map(({ plate, province, districts }) => {
    const label = (d) => d.merkez ? `${d.ilce} (merkez)` : d.ilce;
    const newNames = districts.filter(first).map(label);
    const updatedNames = districts.filter((d) => touched(d) && !first(d)).map(label);
    return `| [${province.il}](iller/${plate}.md) | ${first(province) ? 'İlk kayıt' : touched(province) ? 'Genişletildi' : '—'} | ${newNames.join(', ') || '—'} | ${updatedNames.join(', ') || '—'} |`;
  }), '',
];
write('research/YEDINCI-TUR.md', seventhRound.join('\n'));



const report = (p, record) => [
  `### ${record.ilce ? record.ilce + (record.merkez ? ' (merkez)' : '') : p}`,
  '', `**Durum:** ${record.durum}.`,
  `**Topluluklar:** ${record.arastirilanTopluluklar.join(', ') || 'Yerel kanıt dosyasına kaydedilmiş topluluk yok.'}`,
  '', ...record.bulgular.filter((f) => !f.legacyClaimReview).map(line),
  ...(record.iddiaDenetimi ? ['', `**Eski iddia denetimi · ${record.iddiaDenetimi.durum}.** ${record.iddiaDenetimi.metin} ${record.iddiaDenetimi.refs.map(link).join(' · ')}`] : []),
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
writeJson('research/kayitlar.json', { date, totals, provinces, groups, sources, majorityQueue });
write('research/KAYNAKLAR.md', '# Kaynakça\n\n' + sources.map((s) => `- ${s.author}. [${s.title}](${s.url}). ${s.year ?? 'Yayın yılı belirtilmemiş'}. ${s.kind}. Erişim ${s.accessed}.${s.alternateUrl ? ` [Diğer erişim adresi](${s.alternateUrl})` : ''}`).join('\n') + '\n');
write('research/TOPLULUKLAR.md', '# Topluluk profilleri\n\n' + groups.map((g) => `## ${g.name}\n\n${g.aliases?.length ? `Arama adları: ${g.aliases.join(', ')}.\n\n` : ''}${g.findings.map(line).join('\n')}`).join('\n\n') + '\n');
write('research/README.md', `# Araştırma dizini\n\nSon kayıt tarihi ${date}.\n\n[Genel rapor](RAPOR.md) · [Kaynak taramasının sonuçları](YEDINCI-TUR.md) · [Altıncı araştırma turu](ALTINCI-TUR.md) · [Beşinci araştırma turu](BESINCI-TUR.md) · [Sınır karşılaştırması](SINIR-KARSILASTIRMA.md) · [Dördüncü araştırma turu](DORDUNCU-TUR.md) · [Üçüncü araştırma turu](UCUNCU-TUR.md) · [İlçe iddiaları denetimi](ILCE-IDDIALARI.md) · [Yöntem ve sınırlamalar](YONTEM.md) · [Kaynakça](KAYNAKLAR.md) · [Topluluklar](TOPLULUKLAR.md) · [Tam JSON](kayitlar.json)\n\n| İl | İlçe kaydı | Kayıtlı ilçe bulgusu |\n| --- | ---: | ---: |\n${provinces.map(({plate, province, districts}) => `| [${province.il}](iller/${plate}.md) | ${districts.length} | ${districts.filter(hasLocalFindings).length} |`).join('\n')}\n`);
write('research/ILCE-IDDIALARI.md', `# Eski ilçe notlarındaki oran ve çoğunluk iddiaları\n\n${totals.numericalClaimsReviewed} sayısal not ve ${totals.districtClaimsReviewed - totals.numericalClaimsReviewed} çoğunluk iddiası elle değerlendirildi. ${priorityDistricts.filter((d) => d.iddiaDenetimi.haritaGrubu).length} sayısal ilçe veya kırsal pay iddiası doğrulanamadı. Gümüşhane’deki anadil değeri yalnızca 1965 il tablosu için destekleniyor. Araştırma dizininde ${totals.districtsWithFindings} ilçenin yerel kaydı ve kaynakçada ${totals.sources} kayıt var.\n\nBoyalı alan, köy sayısı, kırsal nüfus ve anadil beyanı farklı paydalara sahiptir. Sayıların birbirine yakın olması eski iddianın kaynağını veya doğruluğunu göstermez. Örneğin Murgul’daki %74,27 kaynak görseldeki Gürcüler renginin alan payı, Kozluk’taki %25,16 ise Araplar renginin alan payıdır. Her iki oran da kaynak görselden okunur.\n\n${priorityDistricts.map((d) => {
  const audit = d.iddiaDenetimi;
  const plate = provinces.find(({ province }) => province.il === d.il).plate;
  return `## ${d.il} / ${d.ilce}\n\n- **Arşiv iddiası:** ${audit.iddia}.\n- **Ölçek:** ${audit.olcek}.\n- **Sonuç:** ${audit.durum}. ${audit.metin} ${audit.refs.map(link).join(' · ')}\n\n[Yerel bulgular ve kaynakları](iller/${plate}.md)\n`;
}).join('\n')}\n## Ön inceleme kuyruğu\n\n${majorityQueue.length ? `Kuyruktaki ${majorityQueue.length} kayıt, çoğunluk veya benzeri ifadeler içerebilecek sözcüklere göre otomatik taramada işaretlendi. Liste ön elemedir ve tek tek doğrulama veya tamamlanma sayısı değildir.\n\n| İl | İlçe | Mevcut yerel bulgu |\n| --- | --- | ---: |\n${majorityQueue.map((d) => `| [${d.il}](iller/${d.plaka}.md) | ${d.ilce} | ${d.yerelBulguSayisi} |`).join('\n')}` : 'Ön incelemede işaretlenen kayıtların tamamı değerlendirildi. İddiaların kanıt durumu yukarıda yer alıyor.'}\n`);
write('js/generated/arastirma.js', '// Üretim: node tools/build-research.mjs\nwindow.ATLAS_RESEARCH = ' + JSON.stringify({ date, groups, findingsByPlace, provinceHistory, districtClaimReviews, totals, sources: sourceById }) + ';\n');
console.log(totals);
