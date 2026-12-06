// ================== EKRAN DÜZENİ ==================
// Maç arayüzünü ekran boyutuna göre yerleştirir: hiçbir buton birbirinin üstüne binmez.
// Sağ küme ölçüsü (merkez: sağ kenardan x, alt kenardan y; çap) — 400 px yükseklik için.
const RC = {
  tFire: [80, 112, 92], tMode: [36, 30, 40], tProne: [120, 32, 46], tCrouch: [178, 62, 56],
  tAim: [186, 140, 56], tJump: [62, 210, 56], tReload: [262, 176, 50], tAct: [150, 222, 56]
};
const SAFE = { t: 0, r: 0, b: 0, l: 0 };
function readSafe() {
  let p = $('safeProbe');
  if (!p) { p = document.createElement('div'); p.id = 'safeProbe'; p.style.cssText = 'position:fixed;visibility:hidden;pointer-events:none;padding:env(safe-area-inset-top,0px) env(safe-area-inset-right,0px) env(safe-area-inset-bottom,0px) env(safe-area-inset-left,0px)'; document.body.appendChild(p); }
  const cs = getComputedStyle(p); SAFE.t = parseFloat(cs.paddingTop) || 0; SAFE.r = parseFloat(cs.paddingRight) || 0; SAFE.b = parseFloat(cs.paddingBottom) || 0; SAFE.l = parseFloat(cs.paddingLeft) || 0;
}
const px = v => Math.round(v) + 'px';
function place(el, o) { if (!el) return; for (const k in o) el.style.setProperty(k, typeof o[k] === 'number' ? px(o[k]) : o[k], 'important'); }
const LAY = { botTop: 0, rect: {} };
function layoutHUD() {
  const hud = $('hud'); if (!hud || hud.classList.contains('hide')) return;
  readSafe();
  const W = innerWidth, H = innerHeight, L = SAFE.l, R = SAFE.r, T = SAFE.t, B = SAFE.b;
  const u = clamp(Math.min(H / 400, W / 860), 0.62, 1.15);
  const rect = LAY.rect = {};
  // --- sağ üst: sayaçlar, sonra simge satırı
  const tr = $('tr'); place(tr, { right: 10 + R, top: 8 + T });
  const trH = Math.max(36, tr.offsetHeight), trW = tr.offsetWidth;
  const d2 = Math.round(clamp(44 * u, 36, 48)), row2 = 8 + T + trH + 6;
  let x = W - R - 10;
  for (const id of ['tBag', 'tView']) { x -= d2; place($(id), { left: x, top: row2, width: d2, height: d2, right: 'auto', bottom: 'auto', transform: 'none' }); rect[id] = [x, row2, d2, d2]; x -= 8; }
  const tr2 = $('tr2'), n2 = tr2.children.length;
  const w2 = n2 * d2 + (n2 - 1) * 6; x -= w2;
  place(tr2, { left: x, top: row2, right: 'auto', gap: '6px' });
  for (const b of tr2.children) place(b, { width: d2, height: d2 });
  const topBottom = row2 + d2;
  // --- sağ alt küme (Ateş, Nişan, Eğil...)
  const bs = clamp(S.btnSize || 1, 0.7, 1.4);
  const span = 254; // kümenin alt kenardan yüksekliği (u=1)
  const k = Math.min(u * bs, (H - B - topBottom - 10) / span, (W * 0.42) / 290);
  let rcLeft = W, rcLow = W;
  for (const id in RC) {
    const [cx, cy, d] = RC[id], dd = d * k, l = W - R - cx * k - dd / 2, t = H - B - cy * k - dd / 2;
    place($(id), { left: l, top: t, width: dd, height: dd, right: 'auto', bottom: 'auto', transform: 'none' });
    rect[id] = [l, t, dd, dd]; rcLeft = Math.min(rcLeft, l);
  }
  // --- sol üst: harita, daralma, akış
  const m = Math.round(clamp(H * 0.3 * (S.mmSize || 1), 70, 190));
  place($('mm'), { left: 10 + L, top: 10 + T, width: m, height: m });
  const zTop = 10 + T + m + 6;
  place($('zoneMsg'), { left: 10 + L, top: zTop, 'max-width': Math.max(150, W * 0.3) });
  const fTop = zTop + 26;
  // sol ateş + eğilme butonları
  const lf = !$('tFire2').classList.contains('hide');
  const dF = Math.round(clamp(58 * u * bs, 42, 76)), dL = Math.round(clamp(44 * u * bs, 34, 56));
  const rowTop = clamp(Math.max(H * 0.42, fTop + 40), fTop + 4, H - B - dF - 60);
  let lx = 16 + L;
  if (lf) { place($('tFire2'), { left: lx, top: rowTop, width: dF, height: dF, transform: 'none' }); rect.tFire2 = [lx, rowTop, dF, dF]; lx += dF + 10; }
  const ly = rowTop + (dF - dL) / 2;
  for (const id of ['tLeanL', 'tLeanR']) { place($(id), { left: lx, top: ly, width: dL, height: dL, transform: 'none' }); rect[id] = [lx, ly, dL, dL]; lx += dL + 8; }
  const leftRowRight = lx, leftRowBottom = rowTop + dF;
  place($('feed'), { left: 10 + L, top: fTop, 'max-height': Math.max(0, rowTop - fTop - 6), overflow: 'hidden', 'max-width': Math.max(160, W * 0.32) });
  // takım listesi ve sohbet: haritanın sağında, pusulanın altında
  const tx = 10 + L + m + 10, tw = Math.round(clamp(150 * u, 120, 160));
  place($('team'), { left: tx, top: 44 + T, width: tw });
  const teamH = $('team').offsetHeight || 0;
  const cTop = 44 + T + teamH + (teamH ? 6 : 0);
  place($('chatLog'), { left: tx, top: cTop, width: tw, 'max-height': Math.max(0, (lf || true ? rowTop : H * 0.6) - cTop - 6), overflow: 'hidden' });
  // pusula: harita ile sağ üst sayaçların arasına sığsın
  const side = Math.max(10 + L + m + 10, trW + 10 + R + 10);
  const cw = Math.min(420, W - 2 * side);
  place($('compass'), { width: Math.max(0, cw), display: cw < 110 ? 'none' : 'block' });
  // --- alt orta: silahlar + can barı
  const bot = $('bot');
  place(bot, { width: 'max-content', transform: 'none', left: '50%' });
  const w0 = bot.offsetWidth || 470, h0 = bot.offsetHeight || 100;
  const s0 = Math.min(1.08 * u, (H * 0.34) / h0);
  let s = s0, rightLim = W - R, leftLim = L + W * 0.2;
  for (let it = 0; it < 3; it++) {
    rightLim = W - R; leftLim = L + W * 0.2;
    const bandTop = H - B - 8 - h0 * s;
    for (const id in rect) {
      const [l, t, w, h] = rect[id]; if (t + h <= bandTop + 1) continue;
      if (l > W / 2) rightLim = Math.min(rightLim, l); else leftLim = Math.max(leftLim, l + w);
    }
    s = clamp(Math.min(s0, (rightLim - leftLim - 16) / w0), 0.5, 1.1);
  }
  const cx = clamp(W / 2, leftLim + 8 + w0 * s / 2, rightLim - 8 - w0 * s / 2);
  place(bot, { left: cx, bottom: 8 + B, transform: `translateX(-50%) scale(${s.toFixed(3)})`, 'transform-origin': '50% 100%' });
  const botTop = LAY.botTop = H - B - 8 - h0 * s;
  rect.bot = [cx - w0 * s / 2, botTop, w0 * s, h0 * s];
  // hızlı menü (can/bomba seçimi): silah barının hemen üstünde
  place($('quick'), { left: cx, bottom: H - botTop + 8, transform: `translateX(-50%) scale(${Math.max(0.7, s).toFixed(3)})`, 'transform-origin': '50% 100%' });
  // yerdeki eşyalar: nişangahın sağında, sağ kümenin solunda
  const lootR = W - rcLeft + 8;
  const lootTop = topBottom + 8;
  const lw = Math.round(clamp(rcLeft - 8 - (W / 2 + 34), 150, 220));
  place($('loot'), { right: lootR, top: lootTop, width: lw, 'max-height': Math.max(60, Math.min(botTop, H - B - 10) - lootTop - 8) });
  // ortadaki yazılar silah barına binmesin
  const pTop = Math.min(H * 0.62, botTop - 56);
  place($('prompt'), { top: pTop });
  place($('act'), { top: Math.min(H * 0.58, pTop - 44) });
  place($('planeUI'), { right: 18 + R, bottom: Math.max(H * 0.3, 90 * k + B) });
  applyCustomLay(W, H); applyHudPrefs();
}
let layT = 0;
function queueLayout() { clearTimeout(layT); layT = setTimeout(layoutHUD, 60); }
addEventListener('resize', queueLayout);
addEventListener('orientationchange', () => setTimeout(layoutHUD, 300));

// kullanıcı düzeni (Ayarlar → Düzeni özelleştir): her buton için kaydırma ve boyut
function applyCustomLay(W, H) {
  const L = S.lay || {};
  for (const id in L) {
    const o = L[id], el = $(id); if (!el || !o) continue;
    if (id === 'bot') { const cx = parseFloat(el.style.left) || W / 2, bt = parseFloat(el.style.bottom) || 8; const sc = parseFloat((el.style.transform.match(/scale\(([\d.]+)/) || [0, 1])[1]); place(el, { left: cx + o.dx * W, bottom: bt - o.dy * H, transform: `translateX(-50%) scale(${(sc * (o.s || 1)).toFixed(3)})` }); continue; }
    const l = parseFloat(el.style.left), t = parseFloat(el.style.top); if (isNaN(l) || isNaN(t)) continue;
    const w = parseFloat(el.style.width) || el.offsetWidth, h = parseFloat(el.style.height) || el.offsetHeight, s = o.s || 1;
    const nw = w * s, nh = h * s, nl = clamp(l + o.dx * W - (nw - w) / 2, 0, W - nw), nt = clamp(t + o.dy * H - (nh - h) / 2, 0, H - nh);
    place(el, { left: nl, top: nt, width: nw, height: nh });
    if (LAY.rect[id]) LAY.rect[id] = [nl, nt, nw, nh];
  }
}
function applyHudPrefs() {
  const t = $('touch'); if (t) t.style.setProperty('--ba', S.btnAlpha ?? 0.9);
  const f = $('feed'); if (f) f.style.visibility = S.killFeed === false ? 'hidden' : '';
}
// hasar sayıları
const _dn = new THREE.Vector3();
function dmgNum(t, d, head) {
  _dn.set(t.x, t.y + (t.stance === 2 ? 0.6 : 1.9), t.z).project(camera); if (_dn.z > 1) return;
  const e = document.createElement('div'); e.className = 'dmgn' + (head ? ' hd' : ''); e.textContent = Math.round(d);
  e.style.left = ((_dn.x + 1) / 2 * innerWidth + rnd(-14, 14)) + 'px'; e.style.top = ((1 - _dn.y) / 2 * innerHeight) + 'px';
  $('hud').appendChild(e); setTimeout(() => e.remove(), 900);
}
