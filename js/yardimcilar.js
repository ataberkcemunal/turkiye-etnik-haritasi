// Türkiye Etnik Haritası — saf metin, sayı ve arama yardımcıları.
// DOM, harita motoru veya uygulama durumuna bağlı değildir; testlerde doğrudan yüklenebilir.

(function () {
  'use strict';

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

  function formatKm2(v) {
    if (!v) return '0 km²';
    if (v < 1) return '<1 km²';
    return `${nf0.format(v)} km²`;
  }

  function formatCoord(lat, lon) {
    return `${Math.abs(lat).toFixed(2)}°${lat >= 0 ? 'K' : 'G'}, ${Math.abs(lon).toFixed(2)}°${lon >= 0 ? 'D' : 'B'}`;
  }

  function rankName(nq, q) {
    if (nq === q) return 0;
    if (nq.startsWith(q)) return 1;
    if (nq.split(/[\s/()-]+/).some((w) => w.startsWith(q))) return 2;
    if (nq.includes(q)) return 3;
    return -1;
  }

  window.AtlasYardimci = {
    esc,
    normalizeTr,
    slugTr,
    formatPct,
    formatCensusPct,
    formatKm2,
    formatCoord,
    rankName
  };
})();
