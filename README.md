# Son Bölge

Tarayıcıda oynanan 3D battle royale: 100 kişilik ada, botlar, mavi alan, sezon kartı, arkadaşlık sistemi ve admin paneli.

## Klasörler

- `public/` — yayınlanan oyun: `index.html`, `js/game.js` (derlenmiş), `lib/` (three.js), `assets/` (model ve dokular)
- `src/` — oyunun kaynak kodu (parçalar halinde). Değiştirdikten sonra `python3 tools/build.py` çalıştır.
- `CREDITS.md` — kullanılan dış kaynaklar ve lisansları
- `server.js` — oyunu yayınlayan ve arkadaş odalarını yöneten sunucu (WebSocket, `/ws`)
- `render.yaml` — Render ayarları

## Render'da yayınlama (Web Service)

Oyun ve arkadaş odası sunucusu tek serviste çalışır.

1. render.com → **New → Web Service** → bu depoyu seç.
2. **Runtime:** Node · **Branch:** `main`
3. **Build Command:** `npm install`
4. **Start Command:** `node server.js`
5. **Instance Type:** Free
6. (İsteğe bağlı) **Settings → Health Check Path:** `/healthz`

Ücretsiz planda servis 15 dakika kimse girmezse uyur; ilk girişte açılması yaklaşık 1 dakika sürer.

## Supabase

Hesap, coin, arkadaşlık, sezon kartı ve admin paneli Supabase'e bağlıdır.
Render adresin belli olunca Supabase panelinde **Authentication → URL Configuration**
kısmına **Site URL** olarak `https://SENIN-SITEN.onrender.com` yaz ve aynı adresi
**Redirect URLs** listesine ekle.

## Arkadaşla oynama

Lobide **ARKADAŞLA OYNA** → **Oda kur**. Çıkan 5 harfli kodu arkadaşlarına gönder; onlar aynı ekrandan
**Odaya katıl** der. En fazla 4 kişi; kalan yerleri botlar doldurur. Botları, mavi alanı ve hava ikmalini
odayı kuran oyuncunun cihazı yönetir, bu yüzden odayı kuran maç bitene kadar oyunda kalmalı.

## Ekip, sohbet ve sesli konuşma

- Oda kuran **Takım** ayarından *Ekip* (dost ateşi yok, yere serilip arkadaş tarafından kaldırılma) ya da *Herkes tek* seçer.
- Sağ üstteki butonlar: yazılı sohbet (hazır mesajlar + yazma), hoparlör, mikrofon. Ses oyun sunucusu üzerinden aktarılır.
- Haritaya konan işaret takım arkadaşlarında da görünür; arkadaşların başının üstünde isim ve mesafe yazar.

## Kontroller (bilgisayar)

WASD hareket · fare nişan · sol tık ateş · sağ tık nişan al · Shift koş · C eğil · Z yat ·
Boşluk zıpla/paraşüt · R şarjör · F araca bin/in · 1-3 silah · G bomba · H can · Q/E yana eğil ·
V kamera · Tab çanta · M harita · B atış modu · Enter sohbet · F araca bin / arkadaşı kaldır · Esc menü
