# Son Bölge

Tarayıcıda oynanan 3D battle royale: 100 kişilik ada, botlar, mavi alan, sezon kartı, arkadaşlık sistemi ve admin paneli.

## Klasörler

- `public/` — yayınlanan oyun (`index.html` ve ileride `assets/`)
- `render.yaml` — Render ayarları

## Render'da yayınlama

1. render.com → **New → Static Site** → bu depoyu seç.
2. **Branch:** `main`
3. **Build Command:** `echo "derleme gerekmiyor"`
4. **Publish Directory:** `public`
5. **Create Static Site**. Her `git push` sonrası site kendini günceller.

## Supabase

Hesap, coin, arkadaşlık, sezon kartı ve admin paneli Supabase'e bağlıdır.
Render adresin belli olunca Supabase panelinde **Authentication → URL Configuration**
kısmına **Site URL** olarak `https://SENIN-SITEN.onrender.com` yaz ve aynı adresi
**Redirect URLs** listesine ekle.

## Kontroller (bilgisayar)

WASD hareket · fare nişan · sol tık ateş · sağ tık nişan al · Shift koş · C eğil · Z yat ·
Boşluk zıpla/paraşüt · R şarjör · F araca bin/in · 1-3 silah · G bomba · H can · Q/E yana eğil ·
V kamera · Tab çanta · M harita · B atış modu · Esc menü
