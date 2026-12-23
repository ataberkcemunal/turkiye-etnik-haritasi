# AGENTS.md — ortak proje kuralları

Bu dosya tüm kodlama asistanları ve katkıcılar için geçerlidir. Araçlara özel dosyalar (CLAUDE.md vb.) buraya yönlendirir.

## Proje

Statik, bağımlılıksız bir sayfa (`index.html`, `css/`, `js/`). Etnik veri tek bir kaynak görselden
(Chepny, Wikimedia Commons, CC BY-SA 4.0, “kütüğe göre”) `tools/build-data.mjs` ile türetilir. Ayrıntılar: README.md.

## Kurallar

- `js/generated/` elle düzenlenmez; `node tools/build-data.mjs` ile yeniden üretilir ve üretilen dosyalar
  aynı commit'e girer. Çıktı deterministiktir.
- Kaynak görsel `source/` içinde depodadır (CC BY-SA 4.0, bkz. `source/KAYNAK.md`); ara dosyalar (`build/`) depoya girmez.
- Etnik veri (`js/generated/`, `data/` içindeki türetilmiş dosyalar) CC BY-SA 4.0'dır; atıf (Chepny / Wikimedia Commons) arayüzde, PNG çıktısında ve README'de korunmalıdır.
- Coğrafi iddialar (hangi il/ilçede, ne kadar alan) `js/data.js` içine elle yazılmaz; veriden hesaplanır.
  `data.js` yalnızca ad, dil ailesi ve kaynaklı genel açıklama içerir.
- Metinler temkinli olmalı: “alan ≠ nüfus”, “kütüğe göre” kaynak haritanın iddiasıdır, doğrulanamaz.
- Elle doğrulama kararları `data/manuel-inceleme.json` içindedir; değiştirirken nedenini `not` alanına yazın.
- Dış kaynaklı yazı tipi/CDN eklemeyin; sayfa `file://` ile de çalışmalıdır.
- Her değişiklikten sonra: `node --test`. Arayüz değişikliklerini tarayıcıda (masaüstü + 375 px mobil) deneyin.
- Kullanıcıya görünen metinler Türkçedir.
- Oturum başında `docs/HANDOFF.md` dosyasını okuyun. Anlamlı bir işten sonra veya iş yarım kaldığında güncelleyin:
  durum, kararlar, açık sorunlar, doğrulama ve sıradaki adımlar. Kısa tutun (en çok ~1.000 token); eskiyen bilgiyi
  silin, günlük biriktirmeyin.
- `docs/progress-archive.md` eski günlüktür: yeni kayıt eklemeyin, baştan sona okumayın, gerektiğinde arayın.

## Git

- Ana dal `main`; değişiklikler ayrı dalda yapılır. Gönderim (push) ve yayınlama sahibinin onayıyla yapılır.
