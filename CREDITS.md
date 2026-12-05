# Kaynaklar ve lisanslar

## Kod
- **three.js r187** — MIT lisansı (`public/lib/THREE-LICENSE.txt`). https://github.com/mrdoob/three.js
  - Kullanılan ek modüller: GLTFLoader, SkeletonUtils, BufferGeometryUtils, Sky (aynı depo, MIT).
- **ws** (Node.js WebSocket) — MIT, `npm install` ile kurulur.
- **supabase-js** — MIT, jsDelivr CDN üzerinden yüklenir.
- Oyunun kendi kodu (`src/`, `server.js`) bu depoya aittir.

## 3D modeller
- `public/assets/models/human.glb` — karakter modeli: three.js örneklerindeki Ready Player Me avatarı
  (`readyplayer.me.glb`). Ready Player Me avatarları **Creative Commons 4.0 (ticari olmayan kullanım)** lisanslıdır.
  Arkadaşlarla oynamak için uygundur; oyun ticari olarak açılmadan önce CC0 bir karakterle değiştirilmelidir.
  Kıyafet dokuları ve renkleri oyun içinde değiştirilir, şapka gizlenir, saç eklenir.
- Karakter animasyonları (bekleme, yürüme, koşma): three.js örneklerindeki "Soldier" modelinden aktarıldı;
  bu animasyonlar Mixamo (Adobe) kaynaklıdır ve Adobe/Mixamo kullanım koşullarına tabidir.
- Silahlar, eşyalar, evler, araçlar, ağaçlar, kayalar, aksesuarlar: oyun kodu içinde prosedürel olarak üretilir (bu depoya ait).
- Eşya görselleri (ikonlar) oyun açılırken bu modellerden çizilir.

## Dokular
- `public/assets/textures/grass.jpg` — three.js örneklerindeki `grasslight-big.jpg`.
  Kaynak: OpenGameArt "Dark grass" (yazar: qubodup) ve "Backgrounds for topdown games".
  Lisans: **CC-BY 3.0** (isim vermek zorunlu). https://creativecommons.org/licenses/by/3.0/
  1024 piksele küçültüldü.
- Diğer dokular (sıva, tuğla, metal, beton, ahşap, yaprak, çimen yaprağı, su, namlu alevi, duman) çalışma anında
  kodla üretilir (bu depoya ait).

## Sesler
- Tüm sesler (silahlar, patlama, adım, şarjör, mermi vızıltısı, rüzgâr, kuşlar, uçak, araç) Web Audio ile
  kodla sentezlenir; harici ses dosyası kullanılmaz.

## Not
PUBG'ye ait hiçbir model, doku, ses, logo veya arayüz öğesi kullanılmamıştır. Oyun türü ve oynanış fikri
battle royale türünün genel kurallarına dayanır.
