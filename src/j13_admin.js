// ================== ADMİN MENÜSÜ ==================
// Sadece admin hesabında görünür (sunucudaki admins tablosu). Ekranda sürüklenebilir yuvarlak buton → menü.
const CHEAT = {
  s: Object.assign({
    on: true,
    aim: false, aimTrig: 'fire', aimPart: 'head', aimFov: 60, aimSmooth: 0.35, aimVis: true, aimKnock: false, aimDrop: true,
    headshot: false, magic: false,
    esp: false, espBox: true, espLine: true, espName: true, espHp: true, espDist: true, espSkel: false, espBots: true, espRange: 500, espLoot: false, espCar: false, espAlert: true,
    noRecoil: false, noSpread: false, rapid: false, infAmmo: false, fastReload: false,
    speed: 1, jump: false, god: false, noZone: false, noFall: false, instaHeal: false, fov: 0, tp: false, fly: false
  }, store.get('sb_cheat', {})),
  tgt: null, prev: new Map(),
  save() { store.set('sb_cheat', this.s); },
  isAdmin() { return !!(API.me && API.me.admin); },
  active(k) { return this.s.on && this.s[k] && this.isAdmin(); },
  speedMul() { return this.s.on && this.isAdmin() ? this.s.speed : 1; },
  fovAdd() { return this.s.on && this.isAdmin() ? this.s.fov : 0; },
  // hedef noktası (kafa/gövde) + mermi düşüşü ve hareket payı
  aimPoint(t, cp, W) {
    const prone = t.stance === 2 && t.state === 'ground', head = this.s.aimPart === 'head';
    let x = t.x, y, z = t.z;
    if (prone) { const fx = Math.sin(t.yaw), fz = Math.cos(t.yaw); if (head) { x += fx * 0.72; z += fz * 0.72; y = t.y + 0.3; } else y = t.y + 0.22; }
    else y = t.y + (head ? (t.stance === 1 ? 1.25 : 1.74) : (t.stance === 1 ? 0.7 : 1.1));
    if (W && this.s.aimDrop) {
      const d = Math.hypot(x - cp.x, y - cp.y, z - cp.z), tt = d / W.spd;
      const pv = this.prev.get(t) || { vx: 0, vz: 0 };
      x += pv.vx * tt; z += pv.vz * tt; y += 0.5 * 9.8 * tt * tt;
    }
    return [x, y, z];
  },
  trackVel(dt) {
    if (!M.chars) return;
    for (const t of M.chars) { const p = this.prev.get(t); if (p) { p.vx = lerp(p.vx, (t.x - p.x) / Math.max(dt, 1e-3), 0.3); p.vz = lerp(p.vz, (t.z - p.z) / Math.max(dt, 1e-3), 0.3); p.x = t.x; p.z = t.z; } else this.prev.set(t, { x: t.x, z: t.z, vx: 0, vz: 0 }); }
  },
  enemy(t, me) { return t && t !== me && t.alive && !sameTeam(t, me) && t.state !== 'plane' && (this.s.aimKnock || !t.knocked); },
  // nişan alanı içindeki en iyi hedef
  pick(me, W, fovDeg, needVis) {
    const cp = camera.position, ay = me.yaw + (me.gyY || 0), ap = me.pitch + (me.gyP || 0), [fx, fy, fz] = dirYP(ay, ap);
    let best = null, bestA = fovDeg * Math.PI / 360;
    for (const t of M.chars) {
      if (!this.enemy(t, me)) continue;
      const p = this.aimPoint(t, cp, null), dx = p[0] - cp.x, dy = p[1] - cp.y, dz = p[2] - cp.z, d = Math.hypot(dx, dy, dz);
      if (d < 1 || d > (W ? Math.max(250, W.spd * 1.2) : 600)) continue;
      const a = Math.acos(clamp((dx * fx + dy * fy + dz * fz) / d, -1, 1)) * (t === this.tgt ? 0.7 : 1);
      if (a >= bestA) continue;
      if (needVis && segWorld(cp.x, cp.y, cp.z, p[0], p[1], p[2], false) >= 0) continue;
      best = t; bestA = a;
    }
    return best;
  },
  aimbot(c, dt, W, firing, aiming) {
    this.trackVel(dt);
    if (!this.active('aim') || !W) { this.tgt = null; return; }
    const trig = this.s.aimTrig === 'always' || this.s.aimTrig === 'fire' && (firing || aiming) || this.s.aimTrig === 'aim' && aiming;
    if (!trig) { this.tgt = null; return; }
    const t = this.pick(c, W, this.s.aimFov, this.s.aimVis); this.tgt = t; if (!t) return;
    const cp = camera.position, p = this.aimPoint(t, cp, W), dx = p[0] - cp.x, dy = p[1] - cp.y, dz = p[2] - cp.z;
    const wy = Math.atan2(dx, dz), wp = Math.atan2(dy, Math.hypot(dx, dz));
    const k = this.s.aimSmooth <= 0.01 ? 1 : 1 - Math.pow(this.s.aimSmooth, dt * 25);
    c.yaw = angLerp(c.yaw, wy - (c.gyY || 0), k); c.pitch = lerp(c.pitch, clamp(wp - (c.gyP || 0), -1.45, 1.45), k); c.recoil = 0;
  },
  // sihirli mermi: atış yönünü hedefe çevirir, duvardan geçer
  magicDir(c, W) {
    if (!this.active('magic')) return null;
    const t = this.pick(c, W, Math.max(this.s.aimFov, 40), false); if (!t) return null;
    const cp = camera.position, p = this.aimPoint(t, cp, W), dx = p[0] - cp.x, dy = p[1] - cp.y, dz = p[2] - cp.z, d = Math.hypot(dx, dy, dz);
    return { t, d: [dx / d, dy / d, dz / d] };
  },
  teleport(x, z) {
    const me = M.me; if (!me || !me.alive || me.inCar) return;
    if (me.state !== 'ground') { me.state = 'ground'; if (me.chute) { M.group.remove(me.chute); me.chute = null; } }
    me.x = clamp(x, -HALF + 5, HALF - 5); me.z = clamp(z, -HALF + 5, HALF - 5); me.y = Math.max(floorAt(me.x, me.z, 999), -1.2); me.vy = 0;
    toast('Işınlandın', 'good');
  },
  kit() {
    const me = M.me; if (!me || !me.alive) return toast('Önce maça gir', 'bad');
    const a = newW('ar4', true); a.att = { scope: 'x4', ext: true, sup: false, grip: true }; a.mag = WEAPONS.ar4.mag + 10;
    const b = newW('aw', true); b.att = { scope: 'x8', ext: false, sup: true, grip: false };
    me.inv.w[0] = a; me.inv.w[1] = b; if (!me.inv.w[2]) me.inv.w[2] = newW('pis', true); me.inv.cur = 0;
    me.inv.helmet = 3; me.inv.vest = 3; me.inv.bag = 3;
    me.inv.ammo['556'] = (me.inv.ammo['556'] || 0) + 240; me.inv.ammo[WEAPONS.aw.ammo] = (me.inv.ammo[WEAPONS.aw.ammo] || 0) + 40; me.inv.ammo['9'] = (me.inv.ammo['9'] || 0) + 60;
    for (const [k, n] of [['medkit', 2], ['firstaid', 4], ['bandage', 10], ['energy', 4], ['frag', 4], ['smoke', 3]]) me.inv.it[k] = (me.inv.it[k] || 0) + n;
    me.hp = 100; me.boost = 100; setGear(me); toast('Tam teçhizat verildi', 'good');
  },
  drop() { const me = M.me; if (!me || !M.on) return toast('Önce maça gir', 'bad'); airdropAt(me.x + Math.sin(me.yaw) * 12, me.z + Math.cos(me.yaw) * 12, pick(['aw', 'mg']), pick(['vest3', 'helm3'])); },
  heal() { const me = M.me; if (!me || !M.on) return; me.hp = 100; me.boost = 100; if (me.knocked) { me.knocked = false; me.stance = 0; } toast('Can doldu', 'good'); },
  // ---------- ESP çizimi ----------
  cv: null, g: null, _v: null,
  drawESP() {
    const on = this.active('esp') && M.on && M.me;
    if (!this.cv) { if (!on) return; this.cv = document.createElement('canvas'); this.cv.id = 'espCv'; $('hud').prepend(this.cv); this.g = this.cv.getContext('2d'); this._v = new THREE.Vector3(); }
    const cv = this.cv, g = this.g, dpr = Math.min(1.5, devicePixelRatio || 1), W = innerWidth, H = innerHeight;
    if (cv.width !== Math.round(W * dpr) || cv.height !== Math.round(H * dpr)) { cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr); }
    g.setTransform(dpr, 0, 0, dpr, 0, 0); g.clearRect(0, 0, W, H);
    if (!on) { cv.style.display = 'none'; return; } cv.style.display = 'block';
    const me = M.me, s = this.s, v = this._v;
    const proj = (x, y, z) => { v.set(x, y, z).project(camera); return v.z < 1 && v.z > -1 ? [(v.x + 1) / 2 * W, (1 - v.y) / 2 * H] : null; };
    g.font = '600 11px Inter, sans-serif'; g.textAlign = 'center'; g.lineWidth = 1.4;
    let alertN = 0;
    for (const t of M.chars) {
      if (t === me || !t.alive || t.state === 'plane') continue;
      if (!s.espBots && t.bot) continue;
      const d = dist2(me.x, me.z, t.x, t.z); if (d > s.espRange) continue;
      if (!sameTeam(t, me) && d < 120) alertN++;
      const prone = t.stance === 2 && t.state === 'ground', hy = t.state !== 'ground' ? 1.9 : prone ? 0.6 : t.stance === 1 ? 1.4 : 1.9;
      const top = proj(t.x, t.y + hy, t.z), bot = proj(t.x, t.y, t.z); if (!top || !bot) continue;
      const team = sameTeam(t, me), col = team ? '#4cd964' : t.knocked ? '#ffb020' : t.bot ? '#ff5a4a' : '#ff2a6a';
      const h = Math.max(6, bot[1] - top[1]), w = prone ? h * 2.2 : h * 0.48, x0 = bot[0] - w / 2;
      g.strokeStyle = col; g.fillStyle = col;
      if (s.espLine && !team) { g.globalAlpha = 0.55; g.beginPath(); g.moveTo(W / 2, 0); g.lineTo(top[0], top[1]); g.stroke(); g.globalAlpha = 1; }
      if (s.espBox) { g.strokeRect(x0, top[1], w, h); }
      if (s.espSkel && !prone) {
        const P = (dx, y) => proj(t.x + Math.cos(t.yaw) * dx, t.y + y * (hy / 1.9), t.z - Math.sin(t.yaw) * dx);
        const pts = [[P(0, 1.7), P(0, 1.45)], [P(0, 1.45), P(0, 0.95)], [P(-0.2, 1.42), P(0.2, 1.42)], [P(0, 0.95), P(-0.12, 0.05)], [P(0, 0.95), P(0.12, 0.05)], [P(-0.2, 1.42), P(-0.25, 0.95)], [P(0.2, 1.42), P(0.25, 0.95)]];
        g.beginPath(); for (const [a, b] of pts) if (a && b) { g.moveTo(a[0], a[1]); g.lineTo(b[0], b[1]); } g.stroke();
      }
      if (s.espHp) { const f = clamp(t.hp / 100, 0, 1); g.fillStyle = 'rgba(0,0,0,.6)'; g.fillRect(x0 - 5, top[1], 3, h); g.fillStyle = f > 0.6 ? '#4cd964' : f > 0.3 ? '#ffcc00' : '#ff3b30'; g.fillRect(x0 - 5, top[1] + h * (1 - f), 3, h * f); }
      const label = [s.espName ? t.name : '', s.espDist ? Math.round(d) + 'm' : ''].filter(Boolean).join(' · ');
      if (label) { g.fillStyle = 'rgba(0,0,0,.55)'; const tw = g.measureText(label).width + 8; g.fillRect(bot[0] - tw / 2, top[1] - 16, tw, 14); g.fillStyle = col; g.fillText(label, bot[0], top[1] - 5); }
      const wq = t.inv && curWeapon(t); if (wq && s.espName && h > 40) { g.fillStyle = '#fff'; g.fillText(WEAPONS[wq.key].n, bot[0], bot[1] + 12); }
    }
    if (s.espLoot) {
      for (const L of lootNear(me.x, me.z, 90)) {
        const I = ITEMS[L.k], Wk = WEAPONS[L.k]; const good = Wk || (I && (I.lv >= 2 || I.cat === 'scope' || L.k === 'medkit' || L.k === 'firstaid')); if (!good) continue;
        const p = proj(L.x, L.y + 0.3, L.z); if (!p) continue;
        g.fillStyle = I && I.lv === 3 || Wk && (Wk.t === 'sn' || L.k === 'mg') ? '#c77dff' : '#ffe08a'; g.fillText((Wk ? Wk.n : I.n) + ' ' + Math.round(dist2(me.x, me.z, L.x, L.z)) + 'm', p[0], p[1]);
      }
      for (const dr of M.drops || []) { const p = proj(dr.x, dr.y + 1, dr.z); if (p) { g.fillStyle = '#ff5050'; g.fillText('HAVA İKMALİ ' + Math.round(dist2(me.x, me.z, dr.x, dr.z)) + 'm', p[0], p[1]); } }
    }
    if (s.espCar) for (const car of M.cars || []) { const d = dist2(me.x, me.z, car.x, car.z); if (d > 400) continue; const p = proj(car.x, (car.y || groundH(car.x, car.z)) + 1.6, car.z); if (p) { g.fillStyle = '#5ac8fa'; g.fillText('ARAÇ ' + Math.round(d) + 'm', p[0], p[1]); } }
    if (s.espAlert && alertN) { g.font = '700 15px Inter, sans-serif'; g.fillStyle = 'rgba(255,40,40,.9)'; g.fillText(alertN + ' DÜŞMAN YAKINDA', W / 2, 64); }
    if (this.active('aim') && s.aimTrig !== 'off') { g.strokeStyle = 'rgba(255,255,255,.25)'; const r = Math.tan(s.aimFov * Math.PI / 360) / Math.tan(camera.fov * Math.PI / 360) * H / 2; if (r < W) { g.beginPath(); g.arc(W / 2, H / 2, r, 0, 7); g.stroke(); } }
  }
};

// ---------- arayüz: sürüklenebilir buton + menü ----------
const ADM_ICON = '<svg viewBox="0 0 24 24" width="26" height="26" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="7"/><circle cx="12" cy="12" r="2" fill="currentColor"/><path d="M12 1v5M12 18v5M1 12h5M18 12h5"/></svg>';
const ADM_TABS = [
  ['aim', 'Nişan', [
    ['aim', 'Otomatik nişan (aimbot)'], ['aimTrig', 'Ne zaman', [['fire', 'Ateş/nişan'], ['aim', 'Sadece nişan'], ['always', 'Her zaman']]],
    ['aimPart', 'Hedef', [['head', 'Kafa'], ['body', 'Gövde']]], ['aimFov', 'Nişan alanı (°)', 10, 180, 5], ['aimSmooth', 'Yumuşaklık', 0, 0.9, 0.05],
    ['aimVis', 'Sadece görünenler'], ['aimKnock', 'Yerdekileri de hedefle'], ['aimDrop', 'Düşüş + hareket payı'],
    ['headshot', 'Her vuruş kafadan'], ['magic', 'Sihirli mermi (duvardan geçer)']]],
  ['esp', 'Görüş', [
    ['esp', 'Duvar arkası görüş (ESP)'], ['espBox', 'Kutu'], ['espLine', 'Çizgi'], ['espSkel', 'İskelet'], ['espName', 'İsim + silah'], ['espHp', 'Can barı'], ['espDist', 'Mesafe'],
    ['espBots', 'Botları göster'], ['espAlert', 'Yakın düşman uyarısı'], ['espRange', 'Menzil (m)', 100, 1000, 50], ['espLoot', 'Değerli eşyalar'], ['espCar', 'Araçlar'], ['fov', 'Geniş görüş (+°)', 0, 40, 2]]],
  ['gun', 'Silah', [['noRecoil', 'Geri tepme yok'], ['noSpread', 'Saçılma yok'], ['rapid', 'Hızlı atış (2x)'], ['infAmmo', 'Sınırsız mermi'], ['fastReload', 'Anında şarjör']]],
  ['move', 'Hareket', [['speed', 'Hız', 1, 3, 0.1], ['jump', 'Süper zıplama'], ['fly', 'Uçma (zıpla = yüksel)'], ['tp', 'Haritaya dokun = ışınlan'], ['noFall', 'Düşme hasarı yok']]],
  ['god', 'Diğer', [['god', 'Ölümsüzlük'], ['noZone', 'Mavi alan hasarı yok'], ['instaHeal', 'Anında iyileşme'], ['#kit', 'Tam teçhizat ver'], ['#heal', 'Canı doldur'], ['#drop', 'Yanıma hava ikmali']]]
];
let admTab = 'aim';
function admRender() {
  const box = $('admMenu'), s = CHEAT.s; if (!box) return;
  const tab = ADM_TABS.find(t => t[0] === admTab) || ADM_TABS[0];
  let h = `<div class="admHd"><b>ADMİN</b><label class="sw"><input type="checkbox" data-k="on" ${s.on ? 'checked' : ''}><i></i></label><button class="admX" id="admX">✕</button></div>`;
  h += '<div class="admTabs">' + ADM_TABS.map(t => `<button data-tab="${t[0]}" class="${t[0] === tab[0] ? 'on' : ''}">${t[1]}</button>`).join('') + '</div><div class="admBody">';
  for (const r of tab[2]) {
    const [k, label, a, b2, st] = r;
    if (k[0] === '#') { h += `<button class="admAct" data-act="${k.slice(1)}">${label}</button>`; continue; }
    if (Array.isArray(a)) { h += `<div class="admRow"><span>${label}</span><div class="seg">${a.map(([v, n]) => `<button data-k="${k}" data-v="${v}" class="${s[k] === v ? 'on' : ''}">${n}</button>`).join('')}</div></div>`; continue; }
    if (typeof a === 'number') { h += `<div class="admRow"><span>${label} <output>${s[k]}</output></span><input type="range" data-k="${k}" min="${a}" max="${b2}" step="${st}" value="${s[k]}"></div>`; continue; }
    h += `<label class="admRow"><span>${label}</span><span class="sw"><input type="checkbox" data-k="${k}" ${s[k] ? 'checked' : ''}><i></i></span></label>`;
  }
  box.innerHTML = h + '</div>';
  box.querySelectorAll('[data-tab]').forEach(b => b.onclick = () => { admTab = b.dataset.tab; admRender(); });
  box.querySelectorAll('input[type=checkbox][data-k]').forEach(i => i.onchange = () => { s[i.dataset.k] = i.checked; CHEAT.save(); });
  box.querySelectorAll('input[type=range][data-k]').forEach(i => i.oninput = () => { s[i.dataset.k] = +i.value; i.parentNode.querySelector('output').textContent = i.value; CHEAT.save(); });
  box.querySelectorAll('.seg [data-k]').forEach(b => b.onclick = () => { s[b.dataset.k] = b.dataset.v; CHEAT.save(); admRender(); });
  box.querySelectorAll('[data-act]').forEach(b => b.onclick = () => CHEAT[b.dataset.act]());
  $('admX').onclick = () => box.classList.add('hide');
}
function admInit() {
  if ($('admFab')) return;
  const fab = document.createElement('button'); fab.id = 'admFab'; fab.className = 'hide'; fab.innerHTML = ADM_ICON; fab.setAttribute('aria-label', 'Admin menüsü');
  const menu = document.createElement('div'); menu.id = 'admMenu'; menu.className = 'hide';
  document.body.append(fab, menu);
  const pos = store.get('sb_admfab', { x: 0.36, y: 0.12 });
  const put = () => { fab.style.left = clamp(pos.x * innerWidth - 26, 4, innerWidth - 56) + 'px'; fab.style.top = clamp(pos.y * innerHeight - 26, 4, innerHeight - 56) + 'px'; };
  put(); addEventListener('resize', put);
  let drag = null;
  fab.addEventListener('pointerdown', e => { e.stopPropagation(); e.preventDefault(); fab.setPointerCapture(e.pointerId); drag = { x: e.clientX, y: e.clientY, moved: false }; });
  fab.addEventListener('pointermove', e => { if (!drag) return; if (Math.hypot(e.clientX - drag.x, e.clientY - drag.y) > 6) drag.moved = true; if (drag.moved) { pos.x = clamp(e.clientX / innerWidth, 0, 1); pos.y = clamp(e.clientY / innerHeight, 0, 1); put(); } });
  fab.addEventListener('pointerup', e => { if (!drag) return; const m = drag.moved; drag = null; if (m) store.set('sb_admfab', pos); else { const open = menu.classList.contains('hide'); menu.classList.toggle('hide', !open); if (open) admRender(); } });
  for (const ev of ['pointerdown', 'touchstart', 'mousedown']) menu.addEventListener(ev, e => e.stopPropagation());
}
function admRefresh() { admInit(); const a = CHEAT.isAdmin(); $('admFab').classList.toggle('hide', !a); if (!a) $('admMenu').classList.add('hide'); }
