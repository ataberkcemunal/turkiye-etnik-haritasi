import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { runInNewContext } from 'node:vm';

function loadHelpers() {
  const window = {};
  runInNewContext(readFileSync(new URL('../js/yardimcilar.js', import.meta.url), 'utf8'), { window });
  return window.AtlasYardimci;
}

const helpers = loadHelpers();

test('window.AtlasYardimci beklenen saf fonksiyonları yayınlar', () => {
  const expected = [
    'esc',
    'normalizeTr',
    'slugTr',
    'formatPct',
    'formatCensusPct',
    'formatKm2',
    'formatCoord',
    'rankName'
  ];
  assert.ok(helpers && typeof helpers === 'object');
  for (const name of expected) {
    assert.equal(typeof helpers[name], 'function', `${name} fonksiyon olmalı`);
  }
});

test('esc HTML özel karakterlerini kaçırır ve boş/sayı değerleri güvenle işler', () => {
  const { esc } = helpers;
  assert.equal(esc('& < > " \''), '&amp; &lt; &gt; &quot; &#39;');
  assert.equal(
    esc('<a href="x?a=1&b=2">\'Türkler\'</a>'),
    '&lt;a href=&quot;x?a=1&amp;b=2&quot;&gt;&#39;Türkler&#39;&lt;/a&gt;'
  );
  assert.equal(esc('Düz Türkçe metin: ğüşıöçİ'), 'Düz Türkçe metin: ğüşıöçİ');
  assert.equal(esc(''), '');
  assert.equal(esc(null), '');
  assert.equal(esc(undefined), '');
  assert.equal(esc(0), '0');
  assert.equal(esc(false), 'false');
});

test('normalizeTr Türkçe harfleri, şapkalı ünlüleri ve boşlukları normalleştirir', () => {
  const { normalizeTr } = helpers;
  assert.equal(normalizeTr('İSTANBUL'), 'istanbul');
  assert.equal(normalizeTr('IĞDIR'), 'igdir');
  assert.equal(normalizeTr('ŞANLIURFA'), 'sanliurfa');
  assert.equal(normalizeTr('ÇANAKKALE'), 'canakkale');
  assert.equal(normalizeTr('GÜMÜŞHANE'), 'gumushane');
  assert.equal(normalizeTr('ÖDEMİŞ'), 'odemis');
  assert.equal(normalizeTr('İskenderun'), 'iskenderun');
  assert.equal(normalizeTr('Hakkâri'), 'hakkari');
  assert.equal(normalizeTr('ÂÎÛ âîû'), 'aiu aiu');
  assert.equal(normalizeTr('  Kuzey   Kafkas\t\nhalkları  '), 'kuzey kafkas halklari');
  assert.equal(normalizeTr(''), '');
  assert.equal(normalizeTr(null), '');
  assert.equal(normalizeTr(undefined), '');
});

test('slugTr Türkçe adları ASCII dosya adı biçimine dönüştürür', () => {
  const { slugTr } = helpers;
  assert.equal(slugTr('Türkler'), 'turkler');
  assert.equal(slugTr('Ermeniler/Hemşinliler'), 'ermeniler-hemsinliler');
  assert.equal(slugTr('Bilecik (merkez)'), 'bilecik-merkez');
  assert.equal(slugTr('İstanbul / Şişli'), 'istanbul-sisli');
  assert.equal(slugTr('  --- İğdır! ---  '), 'igdir');
  assert.equal(slugTr('33 Mersin'), '33-mersin');
  assert.equal(slugTr(''), '');
  assert.equal(slugTr('///'), '');
  assert.equal(slugTr(null), '');
  assert.equal(slugTr(undefined), '');
});

test('formatPct sınır değerleri ve Türkçe ondalık biçimini uygular', () => {
  const { formatPct } = helpers;
  assert.equal(formatPct(0), '%0');
  assert.equal(formatPct(null), '%0');
  assert.equal(formatPct(undefined), '%0');
  assert.equal(formatPct(NaN), '%0');
  assert.equal(formatPct(0.001), '<%0,1');
  assert.equal(formatPct(0.099), '<%0,1');
  assert.equal(formatPct(0.1), '%0,1');
  assert.equal(formatPct(1), '%1,0');
  assert.equal(formatPct(12.34), '%12,3');
  assert.equal(formatPct(12.36), '%12,4');
  assert.equal(formatPct(100), '%100,0');
});

test('formatCensusPct 1965 sayımı için 2 ondalık ve alt sınırı uygular', () => {
  const { formatCensusPct } = helpers;
  assert.equal(formatCensusPct(0), '%0');
  assert.equal(formatCensusPct(null), '%0');
  assert.equal(formatCensusPct(undefined), '%0');
  assert.equal(formatCensusPct(NaN), '%0');
  assert.equal(formatCensusPct(0.001), '<%0,01');
  assert.equal(formatCensusPct(0.009), '<%0,01');
  assert.equal(formatCensusPct(0.01), '%0,01');
  assert.equal(formatCensusPct(0.1), '%0,10');
  assert.equal(formatCensusPct(5), '%5,00');
  assert.equal(formatCensusPct(78.456), '%78,46');
  assert.equal(formatCensusPct(100), '%100,00');
});

test('formatKm2 alan sınırlarını ve binlik ayırıcıyı biçimlendirir', () => {
  const { formatKm2 } = helpers;
  assert.equal(formatKm2(0), '0 km²');
  assert.equal(formatKm2(null), '0 km²');
  assert.equal(formatKm2(undefined), '0 km²');
  assert.equal(formatKm2(NaN), '0 km²');
  assert.equal(formatKm2(0.05), '<1 km²');
  assert.equal(formatKm2(0.99), '<1 km²');
  assert.equal(formatKm2(1), '1 km²');
  assert.equal(formatKm2(12.6), '13 km²');
  assert.equal(formatKm2(1000), '1.000 km²');
  assert.equal(formatKm2(783060), '783.060 km²');
});

test('formatCoord yarımküre harflerini ve iki ondalığı doğru üretir', () => {
  const { formatCoord } = helpers;
  assert.equal(formatCoord(39.9255, 32.8662), '39.93°K, 32.87°D');
  assert.equal(formatCoord(0, 0), '0.00°K, 0.00°D');
  assert.equal(formatCoord(-33.8688, -151.2093), '33.87°G, 151.21°B');
  assert.equal(formatCoord(40.71, -74.01), '40.71°K, 74.01°B');
  assert.equal(formatCoord(-12.05, 77.04), '12.05°G, 77.04°D');
});

test('rankName eşleşme önceliğini tam > önek > sözcük başı > içerir > eşleşmez olarak sıralar', () => {
  const { rankName } = helpers;
  assert.equal(rankName('ankara', 'ankara'), 0, 'tam eşleşme');
  assert.equal(rankName('ankara', 'ank'), 1, 'önek eşleşmesi');
  assert.equal(rankName('kuzey kafkas halklari', 'kaf'), 2, 'boşluk sonrası sözcük başı');
  assert.equal(rankName('ermeniler/hemsinliler', 'hem'), 2, 'eğik çizgi sonrası sözcük başı');
  assert.equal(rankName('bilecik (merkez)', 'mer'), 2, 'parantez sonrası sözcük başı');
  assert.equal(rankName('kuzey-dogu', 'dog'), 2, 'tire sonrası sözcük başı');
  assert.equal(rankName('iskenderun', 'kender'), 3, 'sözcük içi eşleşme');
  assert.equal(rankName('ankara', 'kara'), 3, 'sonek eşleşmesi');
  assert.equal(rankName('ankara', 'izmir'), -1, 'eşleşmeme');

  const ranks = [
    rankName('van', 'van'),
    rankName('varto', 'var'),
    rankName('dogu van', 'van'),
    rankName('sivas', 'va')
  ];
  assert.deepEqual(ranks, [0, 1, 2, 3]);
});
