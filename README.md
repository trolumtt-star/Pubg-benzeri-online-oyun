# Son Bölge

Tarayıcıda oynanan 3D battle royale: 100 kişilik ada, botlar, mavi alan, sezon kartı, arkadaşlık sistemi ve admin paneli.

## Klasörler

- `public/` — yayınlanan oyun (`index.html` ve ileride `assets/`)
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

## Kontroller (bilgisayar)

WASD hareket · fare nişan · sol tık ateş · sağ tık nişan al · Shift koş · C eğil · Z yat ·
Boşluk zıpla/paraşüt · R şarjör · F araca bin/in · 1-3 silah · G bomba · H can · Q/E yana eğil ·
V kamera · Tab çanta · M harita · B atış modu · Esc menü
