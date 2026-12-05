# AGENTS.md — ortak proje kuralları

Bu dosya tüm kodlama asistanları ve katkıcılar için geçerlidir. Araçlara özel dosyalar (CLAUDE.md vb.) buraya yönlendirir.

## Proje

Statik, bağımlılıksız bir sayfa (`index.html`, `css/`, `js/`). Etnik veri tek bir kaynak görselden
(Haritaları Seviyorum / Martin J. Brabham 2020; ilk sürüm Metin Can Babahan 2019, “kütüğe göre”) `tools/build-data.mjs` ile türetilir. Ayrıntılar: README.md.

## Kurallar

- `js/generated/` elle düzenlenmez; `node tools/build-data.mjs` ile yeniden üretilir ve üretilen dosyalar
  aynı commit'e girer. Çıktı deterministiktir.
- Kaynak görsel (`source/`) ve ara dosyalar (`build/`) depoya girmez (.gitignore).
- Coğrafi iddialar (hangi il/ilçede, ne kadar alan) `js/data.js` içine elle yazılmaz; veriden hesaplanır.
  `data.js` yalnızca ad, dil ailesi ve kaynaklı genel açıklama içerir.
- Metinler temkinli olmalı: “alan ≠ nüfus”, “kütüğe göre” kaynak haritanın iddiasıdır, doğrulanamaz.
- Elle doğrulama kararları `data/manuel-inceleme.json` içindedir; değiştirirken nedenini `not` alanına yazın.
- Dış kaynaklı yazı tipi/CDN eklemeyin; sayfa `file://` ile de çalışmalıdır.
- Her değişiklikten sonra: `node --test`. Arayüz değişikliklerini tarayıcıda (masaüstü + 375 px mobil) deneyin.
- Kullanıcıya görünen metinler Türkçedir.
- Anlamlı adımları PROGRESS.md'ye tarih, değişiklik, doğrulama, açık sorunlar ve sonraki adımla ekleyin.

## Git

- Ana dal `main`; değişiklikler ayrı dalda yapılır. Gönderim (push) ve yayınlama sahibinin onayıyla yapılır.
