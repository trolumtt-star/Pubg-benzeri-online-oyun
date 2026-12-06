// ================== GİRİŞ (klavye/fare/dokunmatik) ==================
const IN = { mx: 0, mz: 0, ldx: 0, ldy: 0, fire: false, fireE: false, aim: false, sprint: false, keys: new Set(), E: new Set(), touch: false, joy: null, look: null, fireIds: new Set() };
const edge = k => { if (IN.E.has(k)) { IN.E.delete(k); return true; } return false; };
const isTouch = () => matchMedia('(pointer:coarse)').matches || 'ontouchstart' in window;
function bindInput() {
  const KM = { Enter: 'chat', KeyC: 'crouch', KeyZ: 'prone', Space: 'jump', KeyR: 'reload', KeyF: 'use', KeyH: 'heal', KeyG: 'nade', KeyV: 'view', Tab: 'inv', KeyM: 'map', KeyB: 'mode', Digit1: 's0', Digit2: 's1', Digit3: 's2', KeyX: 'holster', Escape: 'pause', KeyQ: 'leanL', KeyE: 'leanR', KeyT: 'smoke' };
  addEventListener('keydown', e => {
    if (!M.on || e.target.tagName === 'INPUT') return;
    if (!IN.keys.has(e.code) && KM[e.code]) IN.E.add(KM[e.code]);
    IN.keys.add(e.code); if (e.code === 'Tab' || e.code === 'Space') e.preventDefault();
  });
  addEventListener('keyup', e => IN.keys.delete(e.code));
  const cv = $('cv');
  cv.addEventListener('mousedown', e => {
    if (!M.on || IN.touch) return; SFX.init();
    if (document.pointerLockElement !== cv) { try { const p = cv.requestPointerLock(); if (p && p.catch) p.catch(() => { }); } catch (er) { } }
    if (e.button === 0) { IN.fire = true; IN.fireE = true; } if (e.button === 2) IN.aim = true;
  });
  addEventListener('mouseup', e => { if (e.button === 0) IN.fire = false; if (e.button === 2) IN.aim = false; });
  cv.addEventListener('contextmenu', e => e.preventDefault());
  addEventListener('mousemove', e => { if (!M.on || IN.touch) return; if (document.pointerLockElement === cv || e.buttons) { IN.ldx += e.movementX || 0; IN.ldy += e.movementY || 0; } });
  // dokunmatik
  const joy = $('joy'), jb = $('joyB'), jk = $('joyK');
  joy.addEventListener('pointerdown', e => { IN.touch = true; SFX.init(); IN.joy = { id: e.pointerId, x: e.clientX, y: e.clientY }; joy.setPointerCapture(e.pointerId); jb.style.display = 'block'; const jr = joy.getBoundingClientRect(); jb.style.left = (e.clientX - jr.left) + 'px'; jb.style.top = (e.clientY - jr.top) + 'px'; });
  joy.addEventListener('pointermove', e => {
    if (!IN.joy || e.pointerId !== IN.joy.id) return; let dx = e.clientX - IN.joy.x, dy = e.clientY - IN.joy.y; const d = Math.hypot(dx, dy), R = 55;
    IN.sprint = S.autoSprint && d > R * 1.25 && dy < -R * 0.8; if (d > R) { dx *= R / d; dy *= R / d; }
    IN.mx = dx / R; IN.mz = -dy / R; jk.style.transform = `translate(${dx}px,${dy}px)`; jb.classList.toggle('sprint', IN.sprint);
  });
  const jEnd = e => { if (!IN.joy || e.pointerId !== IN.joy.id) return; IN.joy = null; IN.mx = IN.mz = 0; IN.sprint = false; jk.style.transform = ''; jb.style.display = 'none'; };
  joy.addEventListener('pointerup', jEnd); joy.addEventListener('pointercancel', jEnd);
  const look = $('look'); let lp = new Map();
  const lookDown = e => { IN.touch = true; lp.set(e.pointerId, { x: e.clientX, y: e.clientY }); try { e.currentTarget.setPointerCapture(e.pointerId); } catch (er) { } };
  const lookMove = e => { const p = lp.get(e.pointerId); if (!p) return; IN.ldx += (e.clientX - p.x) * 1.5; IN.ldy += (e.clientY - p.y) * 1.5; p.x = e.clientX; p.y = e.clientY; };
  const lookUp = e => lp.delete(e.pointerId);
  look.addEventListener('pointerdown', lookDown); look.addEventListener('pointermove', lookMove); look.addEventListener('pointerup', lookUp); look.addEventListener('pointercancel', lookUp);
  for (const id of ['tFire', 'tFire2']) {
    const b = $(id);
    b.addEventListener('pointerdown', e => { e.preventDefault(); lookDown(e); IN.fireIds.add(e.pointerId); IN.fire = true; IN.fireE = true; b.classList.add('on'); });
    b.addEventListener('pointermove', lookMove);
    const up = e => { lookUp(e); IN.fireIds.delete(e.pointerId); if (!IN.fireIds.size) IN.fire = false; b.classList.remove('on'); };
    b.addEventListener('pointerup', up); b.addEventListener('pointercancel', up);
  }
  const tap = (id, f) => $(id).addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); SFX.init(); f(); });
  { // nişan: dokun (aç/kapa), basılı tut, ya da karma (kısa dokunuş aç/kapa, uzun basış basılı)
    const ab = $('tAim'); let downT = 0, was = false;
    ab.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); SFX.init(); downT = performance.now(); was = IN.aim; if (S.aimMode === 'tap') IN.aim = !IN.aim; else IN.aim = true; ab.setPointerCapture(e.pointerId); });
    const aUp = () => { if (!downT) return; const held = performance.now() - downT > 280; downT = 0; if (S.aimMode === 'hold') IN.aim = false; else if (S.aimMode === 'mixed') IN.aim = held ? false : !was; };
    ab.addEventListener('pointerup', aUp); ab.addEventListener('pointercancel', aUp);
  } tap('tJump', () => IN.E.add('jump')); tap('tCrouch', () => IN.E.add('crouch')); tap('tProne', () => IN.E.add('prone'));
  tap('tReload', () => IN.E.add('reload')); tap('tBag', () => IN.E.add('inv'));
  tap('tView', () => IN.E.add('view')); tap('tAct', () => IN.E.add('use')); tap('tMode', () => IN.E.add('mode')); tap('tLeanL', () => IN.E.add('leanL')); tap('tLeanR', () => IN.E.add('leanR'));
  $('hMic').onclick = () => VOICE.toggle(); $('hSpk').onclick = () => VOICE.toggleSpk(); $('hChat').onclick = () => CHAT.open(); VOICE.ui();
  $('cbForm').onsubmit = e => { e.preventDefault(); CHAT.send($('cbIn').value); $('cbIn').value = ''; };
  $('cbClose').onclick = () => $('chatBox').classList.add('hide');
  $('cbQuick').addEventListener('click', e => { const b = e.target.closest('[data-qm]'); if (b) { CHAT.send(b.dataset.qm); $('chatBox').classList.add('hide'); } });
  tap('btnJump', () => IN.E.add('jump')); tap('btnPause', () => IN.E.add('pause'));
  $('mm').addEventListener('pointerdown', e => { e.preventDefault(); IN.E.add('map'); });
  $('ws').addEventListener('pointerdown', e => { const q = e.target.closest('[data-q]'); if (q) { e.preventDefault(); quickMenu(q.dataset.q === 'healmenu' ? 'heal' : 'nade'); return; } const d = e.target.closest('[data-s]'); if (!d) return; e.preventDefault(); const s = +d.dataset.s; if (M.me && M.me.inv.cur === s) IN.E.add('mode'); else IN.E.add('s' + s); });
}
const ICONS = {
  tFire: '<path d="M10 2h4l1.6 4.5V20H8.4V6.5z" fill="#fff"/><path d="M8.4 9h7.2M8.4 20h7.2v2H8.4z" stroke="#333" stroke-width="1"/>',
  tFire2: '<path d="M10 2h4l1.6 4.5V20H8.4V6.5z" fill="#fff"/><path d="M8.4 9h7.2" stroke="#333" stroke-width="1"/>',
  tAim: '<circle cx="12" cy="12" r="8.5"/><circle cx="12" cy="12" r="2" fill="#fff"/><path d="M12 0.5v6M12 17.5v6M0.5 12h6M17.5 12h6"/>',
  tJump: '<circle cx="14" cy="4" r="2.2" fill="#fff"/><path d="M8 11l4-3 3 3 3-1M12 8l-1 6 3 2-1 5M11 14l-4 2" stroke-width="2.4"/><path d="M4 22h16" stroke-width="1.4"/>',
  tCrouch: '<circle cx="12" cy="5" r="2.4" fill="#fff"/><path d="M12 8l-1.5 5.5 4 1.5-1 6M10.5 13.5l-4.5 2M12 9.5l4 2.5" stroke-width="2.6"/>',
  tProne: '<circle cx="4.5" cy="13.5" r="2.2" fill="#fff"/><path d="M7 14.5h11l3.5 1.8M10 14.5l2.5-3h4" stroke-width="2.6"/><path d="M2 19h20" stroke-width="1.4"/>',
  tReload: '<rect x="8" y="9" width="8" height="12" rx="1" fill="#fff"/><path d="M9.5 13h5M9.5 16h5" stroke="#333" stroke-width="1"/><path d="M5 7a8 8 0 0 1 14 0" /><path d="M19 3v4h-4"/>',
  tBag: '<path d="M6 8.5a3 3 0 0 1 3-3h6a3 3 0 0 1 3 3V21H6z" fill="#fff"/><path d="M9 5.5V4a3 3 0 0 1 6 0v1.5" /><path d="M8.5 13h7v4h-7z" stroke="#333" stroke-width="1.2"/>',
  tView: '<path d="M2 12s4-7 10-7 10 7 10 7-4 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3.2" fill="#fff"/>',
  tAct: '<path d="M4 15l2-6h12l2 6v4H4z" fill="#fff"/><circle cx="8" cy="17" r="1.5" fill="#333" stroke="none"/><circle cx="16" cy="17" r="1.5" fill="#333" stroke="none"/>',
  tLeanL: '<circle cx="10" cy="5" r="2.2" fill="#fff"/><path d="M11 8l2 8-1 6M11.5 11L7 9.5" stroke-width="2.4"/><path d="M6 15l-3 3 3 3" />',
  tLeanR: '<circle cx="14" cy="5" r="2.2" fill="#fff"/><path d="M13 8l-2 8 1 6M12.5 11L17 9.5" stroke-width="2.4"/><path d="M18 15l3 3-3 3" />'
};
function applyTouchLayout() {
  for (const id in ICONS) { const b = $(id); if (b && !b.dataset.ic) { b.dataset.ic = 1; const label = b.textContent.trim(); b.innerHTML = `<svg viewBox="0 0 24 24">${ICONS[id]}</svg><small>${esc(label)}</small>`; } }
  const on = M.on && isTouch(); $('touch').classList.toggle('hide', !on);
  $('tFire2').classList.toggle('hide', !S.leftFire);
  layoutHUD();
}

// ================== OYUNCU ==================
const dirYP = (y, p) => [Math.sin(y) * Math.cos(p), Math.sin(p), Math.cos(y) * Math.cos(p)];
let VM = null, vmKey = null, stepT = 0, nearT = 0, nearList = [], nearCar = null;
function playerUpd(dt) {
  const c = M.me; if (!c.alive) return;
  const w = curWeapon(c), aiming = IN.aim && w && c.state === 'ground' && !c.swim && !c.inCar && c.healT <= 0;
  const scope = aiming ? w.att.scope : null, zoom = scope ? ITEMS[scope].zoom : 1;
  const sk = aiming ? ({ reddot: S.sensRd, x2: S.sens2 / 2, x4: S.sens4 / 4, x8: S.sens8 / 8 }[scope] || S.adsSens) : S.sens;
  // nişan yardımı: düşman nişangaha yakınken bakış biraz yavaşlar (dokunmatik)
  const assist = S.aimAssist && IN.touch && w && !CHEAT.active('aim') ? CHEAT.pick(c, WEAPONS[w.key], aiming ? 5 / zoom : 7, true) : null;
  const sens = sk * (IN.fire ? S.fireSens : 1) * (assist ? 0.62 : 1) * 0.0032;
  c.yaw -= IN.ldx * sens; c.pitch = clamp(c.pitch - IN.ldy * sens * (S.invertY ? -1 : 1), -1.35, 1.35); IN.ldx = IN.ldy = 0;
  GYRO.apply(c, dt, aiming, zoom);
  c.aiming = aiming;
  if (edge('chat')) { CHAT.open(); try { document.exitPointerLock(); } catch (e) { } }
  if (edge('pause')) { pauseGame(true); return; }
  if (edge('map')) { if ($('mapOv').classList.contains('hide')) openMap(); else $('mapOv').classList.add('hide'); }
  if (edge('inv')) { if ($('invOv').classList.contains('hide')) openInv(); else $('invOv').classList.add('hide'); }
  if (edge('view')) { S.view = S.view === 'tpp' ? 'fpp' : 'tpp'; saveSettings(); const vs = $('tView').querySelector('small'); if (vs) vs.textContent = S.view.toUpperCase(); }
  // klavye hareketi
  if (!IN.joy) { const k = IN.keys; IN.mz = (k.has('KeyW') || k.has('ArrowUp') ? 1 : 0) - (k.has('KeyS') || k.has('ArrowDown') ? 1 : 0); IN.mx = (k.has('KeyD') || k.has('ArrowRight') ? 1 : 0) - (k.has('KeyA') || k.has('ArrowLeft') ? 1 : 0); IN.sprint = k.has('ShiftLeft') || k.has('ShiftRight'); }
  const fx = Math.sin(c.yaw), fz = Math.cos(c.yaw), rx = -Math.cos(c.yaw), rz = Math.sin(c.yaw);
  let wx = fx * IN.mz + rx * IN.mx, wz = fz * IN.mz + rz * IN.mx; const wl = Math.hypot(wx, wz); if (wl > 1) { wx /= wl; wz /= wl; }
  if (INTRO.active() && (IN.E.size || IN.fire || IN.ldx || IN.ldy)) { INTRO.skip(); IN.E.clear(); }
  if (c.state === 'plane') { if (edge('jump')) jump(c); IN.E.clear(); return; }
  if (c.state === 'fall' || c.state === 'chute') { if (edge('jump') && c.state === 'fall') openChute(c); updAir(c, dt, wx, wz, IN.mz > 0.3 ? 1 : 0); IN.E.clear(); return; }
  if (c.inCar) { carDrive(c.inCar, dt); if (edge('use')) exitCar(c); IN.E.clear(); return; }
  // duruş
  if (edge('crouch') && !c.knocked) c.stance = c.stance === 1 ? 0 : 1;
  if (edge('prone') && !c.knocked) c.stance = c.stance === 2 ? 0 : 2;
  if (edge('leanL')) c.lean = c.lean === -1 ? 0 : -1; if (edge('leanR')) c.lean = c.lean === 1 ? 0 : 1;
  const grounded = Math.abs(c.y - floorAt(c.x, c.z, c.y + 0.5)) < 0.08;
  if (edge('jump') && !c.knocked) { if (c.stance) c.stance = 0; else if (grounded && !c.swim) c.vy = CHEAT.active('jump') ? 11 : 5.2; }
  if (CHEAT.active('fly') && (IN.keys.has('Space') || edge('jump') || $('tJump').classList.contains('on'))) { c.vy = Math.max(c.vy, 7); }
  // silah
  for (let s = 0; s < 3; s++) if (edge('s' + s) && c.inv.w[s] && c.inv.cur !== s) { c.inv.cur = s; c.reloadT = 0; setGear(c); SFX.click(); }
  if (edge('holster')) { c.holster = !c.holster; }
  if (edge('mode') && w && WEAPONS[w.key].modes.length > 1) { w.mode = w.mode === 'auto' ? 'single' : 'auto'; HUD.msg(w.mode === 'auto' ? 'OTOMATİK' : 'TEKLİ', ''); }
  if (edge('reload')) startReload(c);
  if (edge('heal') && !startHeal(c)) toast('Kullanılacak iyileştirme yok');
  if (edge('nade')) { if (!throwNade(c, c.inv.it.frag ? 'frag' : 'smoke', c.yaw, c.pitch)) toast('Bomban yok'); }
  if (edge('smoke')) throwNade(c, 'smoke', c.yaw, c.pitch);
  if (edge('use')) { const kt = nearKnocked(); if (kt) { c.revT = 6; c.revTgt = kt; c.stance = 1; } else if (nearCar && !c.knocked) enterCar(c, nearCar); }
  if (c.knocked) { c.stance = 2; c.reloadT = 0; c.healT = 0; IN.fire = false; c.aiming = false; }
  // hız
  let spd = c.knocked ? 0.7 : c.stance === 2 ? 1.1 : c.stance === 1 ? 2.5 : 4.3;
  const sprint = IN.sprint && IN.mz > 0.5 && !aiming && !IN.fire && c.stance === 0 && c.healT <= 0;
  if (sprint) spd = 6.4; if (aiming) spd *= 0.65; if (c.swim) spd = 2.4; if (c.healT > 0) spd = Math.min(spd, 1.4); if (c.boost > 60) spd *= 1.06; spd *= CHEAT.speedMul();
  if (c.reloadT > 0 && sprint) c.reloadT = 0;
  const ox = c.x, oz = c.z; c.x += wx * spd * dt; c.z += wz * spd * dt; c.hitWall = false; collide(c, 0.35);
  if (c.swim === false && groundH(c.x, c.z) < -1.2 && c.stance === 2) c.stance = 0;
  if (c.vy > 0 || c.y > Math.max(floorAt(c.x, c.z, c.y + 0.5), -1.2) + 0.05) { c.vy -= 18 * dt; c.y += c.vy * dt; const fl = Math.max(floorAt(c.x, c.z, c.y + 0.5), -1.2); if (c.y <= fl) { if (c.vy < -12) damage(c, (-c.vy - 12) * 6, false, null, 'fall'); c.y = fl; c.vy = 0; } }
  else groundY(c, dt);
  c.moveSpeed = Math.hypot(c.x - ox, c.z - oz) / dt;
  stepT -= dt; if (c.moveSpeed > 1.5 && stepT <= 0) { stepT = sprint ? 0.3 : 0.45; SFX.step(0.07, 0, !!buildingAt(c.x, c.z) || roadDist(c.x, c.z) < 4); if (c.stance === 0) noise(c.x, c.z, sprint ? 32 : 16, c); }
  // ateş
  CHEAT.aimbot(c, dt, w ? WEAPONS[w.key] : null, IN.fire, aiming);
  if (IN.fire && w && !c.swim && !c.holster && !c.knocked && !(c.revT > 0)) playerFire(c, w);
  IN.fireE = false;
  if (!IN.fire && c.recoil > 0) { const r = Math.min(c.recoil, dt * 0.9); c.pitch -= r; c.recoil -= r; }
  updReload(c, dt); updHeal(c, dt);
  // yakındaki eşyalar
  nearT -= dt; if (nearT <= 0) { nearT = 0.25; scanNear(c); }
}
function playerFire(c, w) {
  const W = WEAPONS[w.key];
  if (c.healT > 0) { c.healT = 0; c.healK = null; }
  if (c.reloadT > 0) { if (w.mag > 0 && IN.fireE) c.reloadT = 0; else return; }
  if (w.mag <= 0) { if (IN.fireE && !startReload(c)) { SFX.click(); toast('Mermi yok'); } return; }
  if (M.t - c.lastShot < W.iv * (CHEAT.active('rapid') ? 0.5 : 1)) return; if (w.mode === 'single' && !IN.fireE) return;
  c.lastShot = M.t; w.mag--; if (CHEAT.active('infAmmo')) w.mag++; c.holster = false;
  const ay = c.yaw + (c.gyY || 0), ap = c.pitch + (c.gyP || 0), cp = camera.position, [dx, dy, dz] = dirYP(ay, ap);
  const chx = c.x - cp.x, chy = c.y + eyeH(c) - cp.y, chz = c.z - cp.z, tt = Math.max(0, chx * dx + chy * dy + chz * dz);
  const ox = cp.x + dx * tt, oy = cp.y + dy * tt, oz = cp.z + dz * tt;
  let spr = W.spr * (c.aiming ? 0.3 : 1) * (c.moveSpeed > 1 ? 1.7 : 1) * (c.stance === 2 ? 0.6 : c.stance === 1 ? 0.8 : 1) * (Math.abs(c.vy) > 0.5 ? 3 : 1) * (w.att.grip ? 0.85 : 1);
  if (W.t === 'sn' && !c.aiming) spr = 4;
  if (CHEAT.active('noSpread')) spr = 0;
  const mg = CHEAT.magicDir(c, W);
  const sr = spr * Math.PI / 180;
  for (let p = 0; p < (W.pel || 1); p++) { let [ax, ay2, az] = dirYP(ay + gauss() * sr * 0.5, ap + gauss() * sr * 0.5); if (mg) { [ax, ay2, az] = mg.d; } fireBullet(c, ox, oy, oz, ax, ay2, az, W, w.key, w.att.sup); if (mg) { const bl = M.bullets[M.bullets.length - 1]; bl.magic = mg.t; bl.x = camera.position.x; bl.y = camera.position.y; bl.z = camera.position.z; } if (p === 0) NET.shot(c, ox, oy, oz, ax, ay2, az, w.key, w.att.sup); }
  const kick = W.rec * 0.0075 * (w.att.grip ? 0.78 : 1) * (c.aiming ? 0.75 : 1) * (c.stance === 2 ? 0.55 : c.stance === 1 ? 0.8 : 1);
  if (!CHEAT.active('noRecoil')) { c.pitch += kick; c.recoil += kick * 0.7; c.yaw += gauss() * 0.0025 * W.rec; }
  const mx = c.x + Math.sin(c.yaw) * 0.9 - Math.cos(c.yaw) * 0.15, mz = c.z + Math.cos(c.yaw) * 0.9 + Math.sin(c.yaw) * 0.15;
  if (!w.att.sup) FX.muzzle(mx, c.y + eyeH(c) - 0.15, mz, true);
  SFX.gun(W.t, 0.9, 0, w.att.sup, 0); noise(c.x, c.z, w.att.sup ? 60 : 170, c, null);
  HUD.kick = Math.min(1, HUD.kick + 0.35); if (VM) VM.position.z += 0.04;
  if (w.mag === 0 && c.inv.ammo[W.ammo] > 0) setTimeout(() => startReload(c), 150);
}
function scanNear(c) {
  nearList = lootNear(c.x, c.z, 2.4).filter(L => Math.abs(L.y - c.y) < 1.6);
  nearCar = null; for (const car of M.cars) if (!car.driver && dist2(c.x, c.z, car.x, car.z) < 4) { nearCar = car; break; }
  if (S.autoPick) for (const L of nearList) {
    if (L.box || dist2(c.x, c.z, L.x, L.z) > 1.8) continue; const I = ITEMS[L.k];
    let want = false;
    if (WEAPONS[L.k]) want = WEAPONS[L.k].slot === 'pistol' ? !c.inv.w[2] : (!c.inv.w[0] || !c.inv.w[1]);
    else if (I.cat === 'ammo') want = (c.inv.ammo[I.ammo] || 0) < S.pickAmmo && c.inv.w.some(w => w && WEAPONS[w.key].ammo === I.ammo);
    else if (I.cat === 'heal' || I.cat === 'throw') want = (c.inv.it[L.k] || 0) < ({ bandage: S.pickBandage, firstaid: S.pickFirstaid, medkit: S.pickMedkit, energy: S.pickEnergy, frag: S.pickFrag, smoke: S.pickSmoke }[L.k] ?? 99);
    else if (I.cat === 'vest') want = I.lv > c.inv.vest; else if (I.cat === 'helm') want = I.lv > c.inv.helmet; else if (I.cat === 'bag') want = I.lv > c.inv.bag;
    else if (I.cat === 'scope') want = S.pickScope && c.inv.w.some(w => w && !w.att.scope && WEAPONS[w.key].t !== 'sg' && WEAPONS[w.key].t !== 'pis');
    else want = c.inv.w.some(w => w && !w.att[L.k]);
    if (want) { const r = takeItem(c, L); if (r === true) { removeLoot(L); SFX.click(); } else if (r === 'part') lootTaken(L); }
  }
  nearList = nearList.filter(L => M.loot.has(L.id));
  HUD.loot();
}
// ================== ARAÇLAR ==================
function spawnCars() {
  for (const p of CARS_AT) { const mesh = makeCar(pick(['#4a5a3a', '#8a7a5a', '#a83228', '#3a4a6a', '#d8d0b8'])); M.group.add(mesh); M.cars.push({ x: p.x, z: p.z, y: groundH(p.x, p.z), yaw: p.yaw, spd: 0, mesh, driver: null }); }
}
function enterCar(c, car) { car.driver = c; c.inCar = car; c.model.G.visible = false; c.stance = 0; c.reloadT = 0; c.healT = 0; SFX.loop('car', true, 'car'); HUD.msg('ARAÇ', 'Çıkmak için İN / F'); }
function exitCar(c) {
  const car = c.inCar; car.driver = null; c.inCar = null; c.model.G.visible = true; SFX.loop('car', false);
  c.x = car.x - Math.cos(car.yaw) * 2.2; c.z = car.z + Math.sin(car.yaw) * 2.2; collide(c, 0.35); c.y = floorAt(c.x, c.z, car.y + 1); c.yaw = car.yaw;
  if (Math.abs(car.spd) > 8) damage(c, Math.abs(car.spd) * 2, false, null, 'fall');
}
function carDrive(car, dt) {
  const acc = IN.mz, st = IN.mx;
  if (acc > 0.1) car.spd += acc * 11 * dt * (car.spd < 0 ? 2 : 1); else if (acc < -0.1) car.spd += acc * (car.spd > 0 ? 18 : 6) * dt; else car.spd *= 1 - 0.7 * dt;
  car.spd = clamp(car.spd, -8, IN.sprint ? 27 : 23);
  car.yaw -= st * 1.6 * dt * clamp(car.spd / 7, -1, 1);
  const ox = car.x, oz = car.z, o = { x: car.x + Math.sin(car.yaw) * car.spd * dt, z: car.z + Math.cos(car.yaw) * car.spd * dt, y: car.y + 0.3 };
  o.hitWall = false; collide(o, 1.4);
  if (groundH(o.x, o.z) < -0.4) { o.x = ox; o.z = oz; car.spd = 0; }
  if (o.hitWall) { if (Math.abs(car.spd) > 10) HUD.shake = 0.4; car.spd *= -0.25; }
  car.x = o.x; car.z = o.z;
  const c = car.driver; c.x = car.x; c.z = car.z; c.y = car.y + 0.6; c.yaw = car.yaw; c.moveSpeed = Math.abs(car.spd);
  if (Math.abs(car.spd) > 6) for (const o2 of charsNear(car.x, car.z, 6)) { if (o2 === c || !o2.alive) continue; if (dist2(o2.x, o2.z, car.x, car.z) < 2.3) { damage(o2, Math.abs(car.spd) * 4, false, c, 'car', car.x, car.z); o2.x += Math.sin(car.yaw) * 2; o2.z += Math.cos(car.yaw) * 2; } }
  if (SFX.loops.car) SFX.loops.car.src.playbackRate && (SFX.loops.car.src.playbackRate.value = 0.6 + Math.abs(car.spd) / 20);
}
function updCars(dt) {
  for (const car of M.cars) {
    if (!car.driver) car.spd *= 1 - 2 * dt;
    const f = 1.6, h0 = groundH(car.x, car.z), hf = groundH(car.x + Math.sin(car.yaw) * f, car.z + Math.cos(car.yaw) * f), hb = groundH(car.x - Math.sin(car.yaw) * f, car.z - Math.cos(car.yaw) * f);
    const hr = groundH(car.x - Math.cos(car.yaw) * 0.9, car.z + Math.sin(car.yaw) * 0.9), hl = groundH(car.x + Math.cos(car.yaw) * 0.9, car.z - Math.sin(car.yaw) * 0.9);
    car.y = Math.max(h0, (hf + hb) / 2, -0.4);
    car.mesh.position.set(car.x, car.y, car.z); car.mesh.rotation.set(Math.atan2(hb - hf, 2 * f), car.yaw, Math.atan2(hl - hr, 1.8), 'YXZ');
  }
}

// ================== KAMERA ==================
const CAMV = { x: 0, y: 0, z: 0 };
function makeVM(key) {
  if (VM) camera.remove(VM); VM = null; vmKey = key; if (!key) return;
  const w = curWeapon(M.me), tint = M.cosm.gun && WEAPONS[key].t === 'ar' ? M.cosm.gun : M.cosm.sniper && WEAPONS[key].t === 'sn' ? M.cosm.sniper : null;
  VM = makeGun(key, tint); VM.rotation.y = Math.PI; VM.scale.setScalar(0.8); VM.position.set(0.21, -0.23, -0.6); camera.add(VM); if (w) setGunAtt(VM, w);
  const pis = WEAPONS[key].t === 'pis', sleeve = mat((M.me && M.me.look.top) || '#5b6b45'), glove = mat('#2b2a26');
  const limb = (ax, ay, az, bx, by, bz, r, m) => { const a = new THREE.Vector3(ax, ay, az), b = new THREE.Vector3(bx, by, bz), mesh = new THREE.Mesh(GEO.cyl, m); mesh.position.copy(a).add(b).multiplyScalar(0.5); mesh.scale.set(r, a.distanceTo(b), r); mesh.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), b.clone().sub(a).normalize()); VM.add(mesh); };
  const hand = (x, y, z) => { const h = new THREE.Mesh(GEO.sph, glove); h.scale.set(0.07, 0.08, 0.1); h.position.set(x, y, z); VM.add(h); };
  limb(0.0, -0.08, -0.02, -0.12, -0.32, -0.5, 0.09, sleeve); hand(0, -0.07, 0.0);
  if (pis) { limb(0.02, -0.08, -0.01, 0.16, -0.3, -0.4, 0.09, sleeve); hand(0.025, -0.075, -0.01); }
  else { limb(0.0, -0.05, 0.38, 0.22, -0.34, -0.1, 0.09, sleeve); hand(0, -0.05, 0.38); }
  VM.traverse(o => { if (o.isMesh) { o.castShadow = false; o.renderOrder = 2; } });
}
function updCamera(dt) {
  if (INTRO.cam(dt)) return;
  const c = M.spec || M.me; if (!c) return;
  let zoom = 1, fpp = false, scopeOn = false;
  const look = c.isPlayer ? [c.yaw + (c.gyY || 0), clamp(c.pitch + (c.gyP || 0), -1.4, 1.4)] : [c.yaw, clamp(c.pitch || 0, -0.4, 0.4) - 0.12];
  const [dx, dy, dz] = dirYP(look[0], look[1]);
  if (c.state === 'plane' && M.plane) {
    camera.position.set(M.plane.x - dx * 45, PLANE_H + 14 - dy * 30, M.plane.z - dz * 45); camera.lookAt(M.plane.x, PLANE_H, M.plane.z);
  } else if (c.inCar) {
    const car = c.inCar, px = car.x, py = car.y + 2, pz = car.z;
    camera.position.set(px - dx * 8, Math.max(py - dy * 8 + 1, groundH(px - dx * 8, pz - dz * 8) + 0.6), pz - dz * 8); camera.lookAt(px + dx * 10, py + dy * 10, pz + dz * 10);
  } else {
    const w = curWeapon(c), aim = c.isPlayer && c.aiming;
    if (aim) { const s = w.att.scope; zoom = s ? ITEMS[s].zoom : 1.15; scopeOn = zoom >= 2; }
    fpp = c.isPlayer && c.state === 'ground' && (S.view === 'fpp' || aim);
    const rx = -Math.cos(c.yaw), rz = Math.sin(c.yaw), ln = (c.lean || 0) * 0.38;
    const ey = c.y + eyeH(c) + (c.stance === 2 ? 0 : 0.1);
    if (fpp) {
      const ex = c.x + rx * ln + dx * 0.15, ez = c.z + rz * ln + dz * 0.15;
      camera.position.set(ex, ey, ez); camera.lookAt(ex + dx * 10, ey + dy * 10, ez + dz * 10);
    } else {
      const air = c.state !== 'ground', dd = air ? 7 : c.stance === 2 ? 2.6 : 3.1;
      const px = c.x + rx * (air ? 0 : 0.55 + ln), py = ey + 0.25 + (air ? 1 : 0), pz = c.z + rz * (air ? 0 : 0.55 + ln);
      let cx = px - dx * dd, cy = py - dy * dd, cz = pz - dz * dd;
      const t = air ? -1 : segWorld(px, py, pz, cx, cy, cz, false); if (t >= 0) { const k = Math.max(0.12, t * 0.88); cx = px + (cx - px) * k; cy = py + (cy - py) * k; cz = pz + (cz - pz) * k; }
      cy = Math.max(cy, groundH(cx, cz) + 0.3);
      camera.position.set(cx, cy, cz); camera.lookAt(px + dx * 20, py + dy * 20, pz + dz * 20);
    }
  }
  if (HUD.shake > 0) { HUD.shake -= dt; camera.position.x += rnd(-0.08, 0.08); camera.position.y += rnd(-0.08, 0.08); }
  const fov = 2 * Math.atan(Math.tan((S.fov + CHEAT.fovAdd()) * Math.PI / 360) / zoom) * 180 / Math.PI;
  if (Math.abs(camera.fov - fov) > 0.05) { camera.fov = lerp(camera.fov, fov, Math.min(1, dt * 14)); camera.updateProjectionMatrix(); }
  M.fppSelf = fpp && M.me === c;
  if (M.me) {
    const w = curWeapon(M.me), key = w ? w.key : null; if (key !== vmKey) makeVM(key);
    if (VM) { VM.visible = fpp && M.me === c && !scopeOn && !M.me.holster && M.me.alive; if (w) setGunAtt(VM, w); const a = M.me.aiming; const bob = M.me.moveSpeed > 1 ? Math.sin(M.t * 9) * 0.012 : 0; VM.position.x = lerp(VM.position.x, a ? 0 : 0.21 + bob, Math.min(1, dt * 14)); VM.position.y = lerp(VM.position.y, a ? -0.088 : -0.23 + Math.abs(bob), Math.min(1, dt * 14)); VM.position.z = lerp(VM.position.z, a ? -0.34 : -0.6, Math.min(1, dt * 10)); }
  }
  $('scope').style.display = scopeOn ? 'block' : 'none';
  $('xh').style.display = scopeOn || (c.isPlayer && c.state !== 'ground') ? 'none' : 'block';
}

// ================== EKRAN (HUD) ==================
const HUD = {
  shake: 0, kick: 0, arcs: [], t: 0, feedEl: null,
  msg(t, s) { const m = $('msg'); m.innerHTML = esc(t) + (s ? '<small>' + esc(s) + '</small>' : ''); clearTimeout(this.mt); this.mt = setTimeout(() => m.innerHTML = '', 2600); },
  feed(k, w, v, me, kn) { const d = document.createElement('div'); if (me) d.className = 'me'; d.textContent = kn ? (k ? `${k} → ${v} yere serdi` : `${v} yere düştü`) : k ? `${k}  ›${w}›  ${v}` : `${v} ${w === 'mavi alan' ? 'mavi alanda öldü' : w === 'düşme' ? 'düşerek öldü' : 'öldü'}`; const f = $('feed'); f.prepend(d); while (f.children.length > 5) f.lastChild.remove(); setTimeout(() => d.remove(), 6000); },
  hitmark(k, hd) { const h = $('hm'); h.className = 'on' + (k ? ' k' : '') + (hd ? ' hd' : ''); clearTimeout(this.ht); this.ht = setTimeout(() => h.className = k ? 'k' : '', 90); },
  hurt(x, z) { this.arcs.push({ x, z, t: 1.2, col: '255,60,50' }); },
  sound(x, z, kind, dn) { if (S.sndViz && this.arcs.length < 12) this.arcs.push({ x, z, t: 0.9, col: kind === 'gun' ? '255,170,60' : '255,255,255', a: 0.5 * (1 - dn) + 0.3 }); },
  planeUI(on) { $('planeUI').classList.toggle('hide', !on); },
  loot() {
    const el = $('loot'), c = M.me; if (!c || !c.alive || c.state !== 'ground' || c.inCar) { el.innerHTML = ''; el._h = ''; $('tAct').classList.add('hide'); $('prompt').classList.add('hide'); return; }
    let h = '';
    const rc = k => WEAPONS[k] ? (WEAPONS[k].drop ? '#ffb020' : '#8ab0ff') : (ITEMS[k].lv === 3 || k === 'x8' ? '#b277ff' : ITEMS[k].lv === 2 || k === 'x4' ? '#4aa3ff' : '#8a8a7a');
    const row = (attr, k, q) => `<button ${attr} style="--rc:${rc(k)}">${icon(k)}<span>${esc(itemName(k))}</span>${q > 1 ? '<em>×' + q + '</em>' : '<em></em>'}</button>`;
    for (const L of nearList) {
      if (L.box) { h += `<div class="lh">${esc(L.name)}</div>`; L.items.forEach((it, i) => { h += row(`data-b="${L.id}" data-i="${i}"`, it.k, it.qty); }); }
      else h += row(`data-l="${L.id}"`, L.k, L.qty);
    }
    if (h) h = (nearList.some(L => !L.box) ? '<div class="lh">Yerdeki eşyalar</div>' : '') + h;
    if (el._h !== h) { el.innerHTML = h; el._h = h; }
    const ta = $('tAct'), pr = $('prompt'), kt = nearKnocked();
    if (kt) { ta.classList.remove('hide'); pr.textContent = (isTouch() ? 'Dokun: ' : 'F — ') + kt.name + ' kaldır'; pr.classList.remove('hide'); }
    else if (nearCar) { ta.classList.remove('hide'); pr.textContent = isTouch() ? 'Araca bin' : 'F — Araca bin'; pr.classList.remove('hide'); }
    else { ta.classList.add('hide'); pr.classList.add('hide'); }
  },
  update() {
    const c = M.me; if (!c) return; const z = M.zone;
    $('hAlive').textContent = M.alive; $('hKills').textContent = c.kills;
    if (z) { const out = dist2(c.x, c.z, z.cx, z.cz) > z.r; $('zoneMsg').textContent = (z.ph >= ZPH.length ? 'Son alan' : z.shrink ? 'Alan daralıyor ' + fmtT(z.t) : 'Daralmaya ' + fmtT(z.t)) + (out ? ' · ALAN DIŞINDASIN' : ''); $('zoneMsg').style.color = out ? '#ff8a7a' : ''; }
    const hi = $('hpi'); hi.style.width = Math.max(0, c.hp) + '%'; hi.className = c.hp < 30 ? 'low' : '';
    const bs = $('bst').children; for (let i = 0; i < 4; i++) bs[i].className = c.boost > i * 25 ? 'on' : '';
    let ws = '';
    c.inv.w.forEach((w, i) => {
      if (!w) { if (i < 2) ws += `<div class="wsl empty"><b>${i + 1}</b><span>+</span></div>`; return; }
      const W = WEAPONS[w.key]; ws += `<div data-s="${i}" class="wsl ${c.inv.cur === i ? 'on' : ''} ${i === 2 ? 'mini' : ''}"><b>${i < 2 ? (i + 1) + ' ' : ''}${esc(W.n)}</b>${W.modes.length > 1 && i < 2 ? `<i>${w.mode === 'auto' ? 'OTO' : 'TEK'}</i>` : ''}${icon(w.key)}<span>${w.mag}<em>/${c.inv.ammo[W.ammo]}</em></span></div>`;
    });
    const gi = (id, k, lv) => { const e = $(id); const h = lv ? icon(k + lv) : '<span style="opacity:.5">-</span>'; if (e._h !== h) { e.innerHTML = h; e._h = h; } e.classList.toggle('off', !lv); };
    gi('gHelm', 'helm', c.inv.helmet); gi('gVest', 'vest', c.inv.vest);
    const cw = curWeapon(c), tm = $('tMode'); if (tm) { const ok = cw && WEAPONS[cw.key].modes.length > 1; tm.classList.toggle('hide', !ok || !isTouch()); const sm = tm.querySelector('small'); if (sm && ok) sm.textContent = cw.mode === 'auto' ? 'OTO' : 'TEK'; }
    updTeamUI();
    const hc = c.inv.it.bandage + c.inv.it.firstaid + c.inv.it.medkit + c.inv.it.energy, nc = c.inv.it.frag + c.inv.it.smoke;
    ws = `<div class="q" data-q="healmenu">${icon(c.inv.it.firstaid ? 'firstaid' : c.inv.it.medkit ? 'medkit' : c.inv.it.energy && !c.inv.it.bandage ? 'energy' : 'bandage')}<span>${hc}</span></div>` + ws + `<div class="q" data-q="nademenu">${icon(c.inv.it.frag || !c.inv.it.smoke ? 'frag' : 'smoke')}<span>${nc}</span></div>`;
    if ($('ws')._h !== ws) { $('ws').innerHTML = ws; $('ws')._h = ws; }
    $('gear').textContent = `Yelek ${c.inv.vest || '-'} · Kask ${c.inv.helmet || '-'} · Çanta ${c.inv.bag || '-'} · Bandaj ${c.inv.it.bandage} · Kit ${c.inv.it.firstaid + c.inv.it.medkit} · Enerji ${c.inv.it.energy} · Bomba ${c.inv.it.frag}/${c.inv.it.smoke}`;
    const a = $('act'); if (c.revT > 0) { a.classList.remove('hide'); $('actT').textContent = 'Kaldırılıyor…'; $('actB').style.width = (1 - c.revT / 6) * 100 + '%'; }
    else if (c.knocked) { a.classList.remove('hide'); $('actT').textContent = 'YERDESİN — takım arkadaşını bekle'; $('actB').style.width = Math.max(0, c.hp) + '%'; }
    else if (c.reloadT > 0 || c.healT > 0) { a.classList.remove('hide'); const W = curWeapon(c); $('actT').textContent = c.healT > 0 ? ITEMS[c.healK].n + ' kullanılıyor' : 'Şarjör değiştiriliyor'; $('actB').style.width = (c.healT > 0 ? (1 - c.healT / c.healTot) : (1 - c.reloadT / (W ? WEAPONS[W.key].rel : 1))) * 100 + '%'; } else a.classList.add('hide');
    if (c.state === 'plane' || c.state === 'fall' || c.state === 'chute') { $('alt').textContent = 'Yükseklik ' + Math.round(c.y - Math.max(0, groundH(c.x, c.z))) + ' m'; $('btnJump').textContent = c.state === 'plane' ? 'ATLA' : 'PARAŞÜT'; $('planeUI').classList.toggle('hide', c.state === 'chute'); }
    else $('planeUI').classList.add('hide');
    { const air = c.state === 'plane' || c.state === 'fall' || c.state === 'chute', tc = $('touch'); if (tc.classList.contains('air') !== air) tc.classList.toggle('air', air); }
    { const th = $('team').offsetHeight + '/' + $('bot').offsetWidth + '/' + $('tr').offsetWidth; if (th !== LAY.sig) { LAY.sig = th; layoutHUD(); } }
    $('vehUI').classList.toggle('hide', !c.inCar); if (c.inCar) $('vehUI').textContent = Math.round(Math.abs(c.inCar.spd) * 3.6) + ' km/s';
    $('xh').style.setProperty('--xc', S.xh);
    this.minimap();
  },
  minimap() {
    const cv = $('mm'), g = cv.getContext('2d'), W = cv.width, c = M.spec || M.me, sc = 512 / MAP, view = 320;
    const k = W / view; g.fillStyle = '#2f7fa8'; g.fillRect(0, 0, W, W);
    g.save(); g.translate(W / 2, W / 2); g.scale(k / sc, k / sc); g.translate(-(c.x + HALF) * sc, -(c.z + HALF) * sc); g.drawImage(mapCanvas, 0, 0); g.restore();
    const tp = (x, z) => [W / 2 + (x - c.x) * k, W / 2 + (z - c.z) * k];
    this.zoneDraw(g, tp, k);
    if (M.marker) { const [x, y] = tp(M.marker.x, M.marker.z); g.fillStyle = '#ffd400'; g.beginPath(); g.arc(x, y, 4, 0, 7); g.fill(); }
    if (M.squad && M.me) M.chars.filter(o => sameTeam(o, M.me)).forEach((o, i) => { if (o === c || !o.alive) return; const [x, y] = tp(o.x, o.z); g.fillStyle = TEAMC[i % 4]; g.beginPath(); g.arc(x, y, 4, 0, 7); g.fill(); g.strokeStyle = '#000'; g.lineWidth = 1; g.stroke(); if (o.mark) { const [mx, my] = tp(o.mark.x, o.mark.z); g.beginPath(); g.arc(mx, my, 3.5, 0, 7); g.fill(); } });
    for (const d of M.drops) { const [x, y] = tp(d.x, d.z); g.fillStyle = '#ff3030'; g.fillRect(x - 3, y - 3, 6, 6); }
    if (M.plane) { const p = M.plane, [ax, ay] = tp(p.sx, p.sz), [bx, by] = tp(p.sx + p.dx * p.len, p.sz + p.dz * p.len); g.strokeStyle = 'rgba(255,255,255,.6)'; g.setLineDash([4, 4]); g.beginPath(); g.moveTo(ax, ay); g.lineTo(bx, by); g.stroke(); g.setLineDash([]); }
    g.save(); g.translate(W / 2, W / 2); g.rotate(-(c.yaw) + Math.PI); g.fillStyle = '#ffb347'; g.beginPath(); g.moveTo(0, -7); g.lineTo(5, 5); g.lineTo(0, 2); g.lineTo(-5, 5); g.closePath(); g.fill(); g.restore();
  },
  zoneDraw(g, tp, k) {
    const z = M.zone; if (!z) return;
    const [cx, cy] = tp(z.cx, z.cz); g.strokeStyle = '#4a8bff'; g.lineWidth = 2; g.beginPath(); g.arc(cx, cy, z.r * k, 0, 7); g.stroke();
    if (z.ph < ZPH.length) { const [nx, ny] = tp(z.nx, z.nz); g.strokeStyle = '#fff'; g.lineWidth = 1.5; g.beginPath(); g.arc(nx, ny, z.nr * k, 0, 7); g.stroke(); }
  },
  compass() {
    const c = M.spec || M.me; if (!c) return; const head = (Math.atan2(Math.sin(c.yaw), -Math.cos(c.yaw)) * 180 / Math.PI + 360) % 360;
    const el = $('cstrip'), W = el.parentNode.clientWidth, ppd = W / 120; let h = '';
    const names = { 0: 'K', 45: 'KD', 90: 'D', 135: 'GD', 180: 'G', 225: 'GB', 270: 'B', 315: 'KB' };
    for (let d = Math.floor((head - 60) / 15) * 15; d <= head + 60; d += 15) { const dd = (d + 360) % 360, x = W / 2 + (d - head) * ppd; h += `<span class="${names[dd] != null ? 'c' : ''}" style="left:${x.toFixed(1)}px">${names[dd] != null ? names[dd] : dd}</span>`; }
    el.innerHTML = h; el.style.width = W + 'px';
  },
  ind(dt) {
    const cv = $('ind'), g = cv.getContext('2d'); g.clearRect(0, 0, cv.width, cv.height);
    const c = M.me; if (!c) return; const cx = cv.width / 2, cy = cv.height / 2, R = Math.min(cx, cy) * 0.42;
    for (let i = this.arcs.length - 1; i >= 0; i--) {
      const a = this.arcs[i]; a.t -= dt; if (a.t <= 0) { this.arcs.splice(i, 1); continue; }
      const rel = angWrap(Math.atan2(a.x - c.x, a.z - c.z) - c.yaw), th = -rel - Math.PI / 2;
      g.strokeStyle = `rgba(${a.col},${Math.min(1, a.t) * (a.a || 0.85)})`; g.lineWidth = a.col === '255,60,50' ? 8 : 5; g.beginPath(); g.arc(cx, cy, R, th - 0.22, th + 0.22); g.stroke();
    }
    if (c.hp < 30 && c.alive) { g.fillStyle = `rgba(160,0,0,${0.12 + 0.08 * Math.sin(M.t * 6)})`; g.fillRect(0, 0, cv.width, cv.height); }
    this.kick = Math.max(0, this.kick - dt * 4); const sp = 6 + this.kick * 10 + (c.moveSpeed > 1 ? 4 : 0);
    const x = $('xh').children; x[1].style.left = -(sp + 10) + 'px'; x[2].style.left = sp + 'px'; x[3].style.top = -(sp + 10) + 'px'; x[4].style.top = sp + 'px';
  }
};
// ================== HARİTA / ÇANTA ==================
function openMap() {
  $('mapOv').classList.remove('hide'); drawBigMap();
}
function drawBigMap() {
  const cv = $('bigMap'), g = cv.getContext('2d'), W = cv.width, k = W / MAP; g.drawImage(mapCanvas, 0, 0, W, W);
  const tp = (x, z) => [(x + HALF) * k, (z + HALF) * k];
  HUD.zoneDraw(g, tp, k);
  g.font = '600 18px Teko, sans-serif'; g.textAlign = 'center'; g.fillStyle = '#fff'; g.strokeStyle = '#000'; g.lineWidth = 3;
  for (const T of TOWNS) { const [x, y] = tp(T.x, T.z); g.strokeText(T.name, x, y); g.fillText(T.name, x, y); }
  if (M.plane) { const p = M.plane, [ax, ay] = tp(p.sx, p.sz), [bx, by] = tp(p.sx + p.dx * p.len, p.sz + p.dz * p.len); g.strokeStyle = '#fff'; g.lineWidth = 2; g.setLineDash([8, 6]); g.beginPath(); g.moveTo(ax, ay); g.lineTo(bx, by); g.stroke(); g.setLineDash([]); }
  for (const d of M.drops) { const [x, y] = tp(d.x, d.z); g.fillStyle = '#ff3030'; g.fillRect(x - 6, y - 6, 12, 12); }
  if (M.marker) { const [x, y] = tp(M.marker.x, M.marker.z); g.fillStyle = '#ffd400'; g.beginPath(); g.arc(x, y, 7, 0, 7); g.fill(); }
  if (M.squad && M.me) M.chars.filter(o => sameTeam(o, M.me)).forEach((o, i) => { if (o === M.me || !o.alive) return; const [x, y] = tp(o.x, o.z); g.fillStyle = TEAMC[i % 4]; g.beginPath(); g.arc(x, y, 6, 0, 7); g.fill(); if (o.mark) { const [mx, my] = tp(o.mark.x, o.mark.z); g.beginPath(); g.arc(mx, my, 6, 0, 7); g.fill(); g.strokeStyle = '#000'; g.stroke(); } });
  const c = M.me; if (c) { const [x, y] = tp(c.x, c.z); g.fillStyle = '#ffb347'; g.beginPath(); g.arc(x, y, 7, 0, 7); g.fill(); g.strokeStyle = '#000'; g.lineWidth = 2; g.stroke(); }
}
let invSel = null;
function openInv() {
  const c = M.me; if (!c) return; $('invOv').classList.remove('hide');
  const rc = k => WEAPONS[k] ? (WEAPONS[k].drop ? '#ffb020' : '#8ab0ff') : (ITEMS[k].lv === 3 ? '#b277ff' : ITEMS[k].lv === 2 ? '#4aa3ff' : '#8a8a7a');
  // yakındakiler
  let near = '';
  for (const L of lootNear(c.x, c.z, 2.6)) {
    if (L.box) { near += `<div class="lh" style="margin:6px 0 4px;color:var(--sand)">${esc(L.name)}</div>`; L.items.forEach((it, i) => near += `<button class="irow" style="--rc:${rc(it.k)}" data-b="${L.id}" data-i="${i}">${icon(it.k)}<span>${esc(itemName(it.k))}</span><small>${it.qty > 1 ? '×' + it.qty : ''}</small></button>`); }
    else near += `<button class="irow" style="--rc:${rc(L.k)}" data-l="${L.id}">${icon(L.k)}<span>${esc(itemName(L.k))}</span><small>${L.qty > 1 ? '×' + L.qty : ''}</small></button>`;
  }
  if (!near) near = '<div class="empty">Yakında eşya yok</div>';
  // teçhizat + çanta
  const gs = (k, lv, label) => `<div class="gslot ${lv ? 'on' : ''}">${lv ? icon(k + lv) : '<div style="height:58px;display:grid;place-items:center;opacity:.5">—</div>'}<span>${label}${lv ? ' Sv.' + lv : ''}</span>${lv ? `<small style="color:var(--mute)">${k === 'bag' ? '+' + (BAGCAP[lv] - BAGCAP[0]) + ' kapasite' : '%' + Math.round(ARMOR[lv] * 100) + ' koruma'}</small>` : ''}</div>`;
  const items = [];
  for (const a in c.inv.ammo) if (c.inv.ammo[a]) items.push(['a' + a, c.inv.ammo[a]]);
  for (const k in c.inv.it) if (c.inv.it[k]) items.push([k, c.inv.it[k]]);
  if (invSel && !items.some(i => i[0] === invSel)) invSel = null;
  const tiles = items.map(([k, n]) => `<div class="tile ${invSel === k ? 'sel' : ''}" data-t="${k}">${icon(k)}<b>${n}</b>${esc(ITEMS[k].n)}</div>`).join('') || '<div class="empty" style="grid-column:1/-1">Çanta boş</div>';
  const act = invSel ? `<div class="tact">${ITEMS[invSel].cat === 'heal' ? `<button class="primary" data-use="${invSel}">Kullan</button>` : ITEMS[invSel].cat === 'throw' ? `<button class="primary" data-thr="${invSel}">Fırlat</button>` : ''}<button data-dr="${invSel}">Yere bırak</button></div>` : '';
  const wgt = invWeight(c), cap = invCap(c);
  // silahlar
  const ATT = [['scope', 'Dürbün'], ['ext', 'Şarjör'], ['sup', 'Namlu'], ['grip', 'Kabza']];
  const wc = c.inv.w.map((w, i) => {
    if (!w) return `<div class="wcard"><div class="wt"><div style="width:130px;height:54px;display:grid;place-items:center;opacity:.4">—</div><div><b>${i === 2 ? 'Tabanca' : 'Silah ' + (i + 1)}</b><small>Boş yuva</small></div></div></div>`;
    const W = WEAPONS[w.key];
    const atts = ATT.map(([a, n]) => { const has = a === 'scope' ? w.att.scope : w.att[a] ? a : null; return `<button class="att ${has ? 'on' : ''}" ${has ? `data-det="${i}:${a}"` : ''} title="${n}">${has ? icon(has) : n}</button>`; }).join('');
    return `<div class="wcard ${c.inv.cur === i ? 'on' : ''}"><div class="wt">${icon(w.key)}<div><b>${esc(W.n)}</b><small>${AMMO_N[W.ammo]} · ${w.mag}/${magCap(w)} · yedek ${c.inv.ammo[W.ammo]}</small></div></div><div class="atts">${atts}</div><div class="wbtn"><button data-eq="${i}">${c.inv.cur === i ? 'Elinde' : 'Eline al'}</button><button data-dw="${i}">Yere bırak</button></div></div>`;
  }).join('');
  $('invBody').innerHTML = `<section><h4>Yakındakiler</h4>${near}</section>
    <section><h4>Teçhizat</h4><div class="gear3">${gs('helm', c.inv.helmet, 'Kask')}${gs('vest', c.inv.vest, 'Yelek')}${gs('bag', c.inv.bag, 'Çanta')}</div>
      <div class="capb"><span>Çanta</span><div class="cap"><i style="width:${Math.min(100, wgt / cap * 100)}%"></i></div><span>${Math.round(wgt)}/${cap}</span></div>
      <div class="bagg">${tiles}</div>${act}</section>
    <section><h4>Silahlar</h4>${wc}</section>`;
}
$('invBody').addEventListener('click', e => {
  const c = M.me; if (!c) return; const t = e.target.closest('[data-t]'); if (t) { invSel = invSel === t.dataset.t ? null : t.dataset.t; openInv(); return; }
  const b = e.target.closest('button'); if (!b) return; const d = b.dataset;
  if (d.l) { const L = M.loot.get(d.l); if (L) { const r = takeItem(c, L, true); if (r === true) removeLoot(L); else if (r === 'part') lootTaken(L); if (r !== true && r !== 'part') toast(r, 'bad'); else SFX.click(); } }
  if (d.b) { const B = M.loot.get(d.b); if (B) { const r = takeFromBox(c, B, +d.i, true); if (r !== true && r !== 'part') toast(r, 'bad'); else SFX.click(); } }
  if (d.eq) { c.inv.cur = +d.eq; setGear(c); }
  if (d.dw) { const w = c.inv.w[+d.dw]; dropLoot(c, w.key, 1, w); c.inv.w[+d.dw] = null; if (c.inv.cur === +d.dw) c.inv.cur = c.inv.w.findIndex(x => x); setGear(c); }
  if (d.det) { const [i, a] = d.det.split(':'), w = c.inv.w[+i]; if (w) { if (a === 'scope') { dropLoot(c, w.att.scope, 1); w.att.scope = null; } else { if (a === 'ext' && w.mag > WEAPONS[w.key].mag) { const ex = w.mag - WEAPONS[w.key].mag; w.mag -= ex; c.inv.ammo[WEAPONS[w.key].ammo] += ex; } w.att[a] = false; dropLoot(c, a, 1); } setGear(c); } }
  if (d.use) { $('invOv').classList.add('hide'); if (!startHeal(c, d.use)) toast('Şu an kullanılamaz'); return; }
  if (d.thr) { $('invOv').classList.add('hide'); throwNade(c, d.thr, c.yaw, c.pitch); return; }
  if (d.dr) { const k = d.dr; if (ITEMS[k].ammo) { dropLoot(c, k, c.inv.ammo[ITEMS[k].ammo]); c.inv.ammo[ITEMS[k].ammo] = 0; } else { dropLoot(c, k, c.inv.it[k]); c.inv.it[k] = 0; } invSel = null; }
  nearT = 0; openInv();
});
function quickMenu(kind) {
  const q = $('quick'), c = M.me; if (!c) return;
  if (!q.classList.contains('hide') && q.dataset.k === kind) { q.classList.add('hide'); return; }
  const keys = kind === 'heal' ? ['bandage', 'firstaid', 'medkit', 'energy'] : ['frag', 'smoke'];
  const have = keys.filter(k => c.inv.it[k] > 0);
  if (!have.length) { toast(kind === 'heal' ? 'İyileştirme eşyan yok' : 'Bomban yok'); q.classList.add('hide'); return; }
  q.dataset.k = kind; q.innerHTML = have.map(k => `<button data-qk="${k}">${icon(k)}<span>${esc(ITEMS[k].n)} ×${c.inv.it[k]}</span></button>`).join(''); q.classList.remove('hide');
}
$('quick').addEventListener('pointerdown', e => {
  const b = e.target.closest('[data-qk]'), c = M.me; if (!b || !c) return; e.preventDefault(); e.stopPropagation(); const k = b.dataset.qk; $('quick').classList.add('hide');
  if (ITEMS[k].cat === 'heal') { if (!startHeal(c, k)) toast(c.hp >= (ITEMS[k].to || 101) ? 'Canın zaten yeterli' : 'Şu an kullanılamaz'); }
  else throwNade(c, k, c.yaw, c.pitch);
});
$('loot').addEventListener('pointerdown', e => {
  const b = e.target.closest('button'), c = M.me; if (!b || !c) return; e.preventDefault(); e.stopPropagation();
  let r;
  if (b.dataset.l) { const L = M.loot.get(b.dataset.l); if (!L) return; r = takeItem(c, L, true); if (r === true) removeLoot(L); else if (r === 'part') lootTaken(L); }
  else { const B = M.loot.get(b.dataset.b); if (!B) return; r = takeFromBox(c, B, +b.dataset.i, true); }
  if (r === true || r === 'part') SFX.click(); else toast(r, 'bad');
  nearT = 0;
});
$('mapClose').onclick = () => $('mapOv').classList.add('hide');
$('invClose').onclick = () => $('invOv').classList.add('hide');
$('bigMap').addEventListener('pointerdown', e => { const r = e.target.getBoundingClientRect(), s = Math.min(r.width, r.height), ox = r.left + (r.width - s) / 2, oy = r.top + (r.height - s) / 2; const x = (e.clientX - ox) / s * MAP - HALF, z = (e.clientY - oy) / s * MAP - HALF; M.marker = Math.abs(x) < HALF && Math.abs(z) < HALF ? { x, z } : null; if (M.marker && CHEAT.active('tp')) { CHEAT.teleport(x, z); $('mapOv').classList.add('hide'); } if (NET.match) NET.send({ t: 'mark', id: M.me ? M.me.id : -1, m: M.marker }); drawBigMap(); });

// ================== MAÇ BAŞLAT / BİTİR ==================
function myLook() {
  const c = M.cosm, outfit = c.outfit || {};
  return { top: outfit.top || '#5f6648', bot: outfit.bot || '#3d4d6a', camo: outfit.camo != null ? outfit.camo : false, acc: outfit.acc, skin: '#c99a74', cap: c.cap, bag: c.bag, bagAlways: !!c.bag, gunTint: c.gun, sniperTint: c.sniper };
}
function buildSetup() {
  const players = NET.inRoom ? NET.players.map(p => { const mt = NET.meta[p.id] || {}; return { pid: p.id, name: mt.name || p.name, look: mt.look || { top: '#5b6b45', bot: '#3c4430', skin: '#c99a74' } }; }) : [{ pid: 0, name: API.me.username, look: myLook() }];
  const fast = S.mode === 'fast', total = fast ? 50 : Math.min(100, S.botCount + 1), nb = Math.max(0, total - players.length), bots = [];
  for (let i = 0; i < nb; i++) {
    const d = S.botDiff === 'mixed' ? (Math.random() < 0.45 ? 'easy' : Math.random() < 0.69 ? 'normal' : 'pro') : S.botDiff, lk = pick(BOT_LOOKS);
    bots.push({ name: botName(), diff: d, look: { top: lk[0], bot: lk[1], skin: pick(SKINS), cap: Math.random() < 0.25 ? pick(['#333', '#5a4a3a', '#a83228', '#3a4a6a']) : null } });
  }
  return { seed: Math.floor(Math.random() * 1e9), mode: S.mode, squad: S.squad !== false, players, bots, plane: { a: rnd(0, 6.28), off: rnd(-250, 250) }, zone: { cx: rnd(-80, 80), cz: rnd(-80, 80) } };
}
function startMatch(setup) {
  setup = setup || buildSetup(); M.setup = setup;
  SFX.init(); if (M.group) scene.remove(M.group);
  Object.assign(M, { on: true, paused: false, ended: false, t: 0, chars: [], bullets: [], nades: [], smokes: [], fx: [], loot: new Map(), lgrid: new Map(), lid: 1, cars: [], drops: [], spec: null, marker: null, plane: null, causes: {}, me: null });
  M.group = new THREE.Group(); scene.add(M.group); scene.add(camera); VM = null; vmKey = null; HUD.arcs = [];
  M.zk = setup.mode === 'fast' ? 0.6 : 1; M.rng = seeded(setup.seed); NET.did = 0;
  FX.init(); ensurePool(M.group); GRASS.cx = 1e9; spawnLoot(); spawnCars(); initPlane(setup.plane);
  const myPid = NET.match ? NET.id : 0;
  M.squad = !!setup.squad && setup.players.length > 1;
  for (const p of setup.players) { const c = makeCharacter(p.pid === myPid, p.look, p.name); c.pid = p.pid; c.team = M.squad ? 'T' : 'P' + p.pid; if (p.pid === myPid) M.me = c; else c.remote = true; }
  const sim = !NET.match || NET.isHost;
  for (const b of setup.bots) { const c = makeCharacter(false, b.look, b.name); c.team = 'B' + c.id; if (sim) { initBot(c, b.diff); chooseLanding(c); } else c.puppet = true; }
  M.alive = M.chars.length; M.total = M.chars.length;
  for (const c of M.chars) { c.model.G.visible = false; setGear(c); }
  initZone(setup.zone);
  $('lobby').classList.add('hide'); $('hud').classList.remove('hide'); $('endScr').classList.add('hide'); $('feed').innerHTML = ''; applyTouchLayout(); { const vs = $('tView').querySelector('small'); if (vs) vs.textContent = S.view.toUpperCase(); }
  HUD.planeUI(true); INTRO.start(); SFX.loop('plane', true, 'plane'); SFX.loop('amb', true, 'amb'); HUD.msg('UÇAKTASIN', NET.match ? 'Arkadaşlarınla aynı uçaktasın · ATLA' : 'İstediğin yerde ATLA'); checkRot();
  camera.fov = S.fov; camera.updateProjectionMatrix();
}
async function endMatch(win, killer) {
  if (M.ended) return; M.ended = true;
  const c = M.me, placement = win ? 1 : M.alive + 1, surv = Math.round(win ? M.t : c.survived);
  try { document.exitPointerLock && document.exitPointerLock(); } catch (e) { }
  $('endT').textContent = win ? 'ZAFER!' : '#' + placement;
  $('endS').textContent = win ? 'Adadaki son kişi sensin.' : (killer && killer !== c ? killer.name + ' seni eledi.' : 'Elendin.');
  $('endStats').innerHTML = [['#' + placement + '/' + M.total, 'Sıralama'], [c.kills, 'Kill'], [Math.round(c.dmg), 'Hasar'], [fmtT(surv), 'Hayatta kalma']].map(s => `<div class="stat"><b>${esc(s[0])}</b><small>${s[1]}</small></div>`).join('');
  $('endSpec').classList.toggle('hide', win || M.alive < 2);
  $('endScr').classList.remove('hide'); $('endXp').textContent = 'XP hesaplanıyor…';
  const lv0 = API.me.level;
  try {
    const xp = await API.submit({ placement, kills: c.kills, damage: Math.round(c.dmg), survived: surv, mode: S.mode, players: M.total, bots: M.total - 1 });
    await API.loadMe(); const lv1 = API.me.level;
    $('endXp').textContent = '+' + xp + ' XP' + (lv1 > lv0 ? ' · Seviye ' + lv1 + '!' : '') + (API.online ? '' : ' (yerel kayıt)');
  } catch (e) { $('endXp').textContent = 'XP kaydedilemedi: ' + e.message; }
}
function leaveMatch() {
  M.on = false; NET.match = false; SFX.stopAll(); if (M.group) scene.remove(M.group); M.group = null; scene.remove(camera); if (VM) { camera.remove(VM); VM = null; } for (const q of SOLD.pool) q.owner = null;
  ['hud', 'touch', 'endScr', 'mapOv', 'invOv', 'pauseOv', 'rot'].forEach(id => $(id).classList.add('hide')); $('rot').style.display = '';
  try { document.exitPointerLock && document.exitPointerLock(); } catch (e) { }
  M.me = null; M.chars = []; showLobby();
}
function pauseGame(on) { M.paused = on; $('pauseOv').classList.toggle('hide', !on); if (on) { try { document.exitPointerLock && document.exitPointerLock(); } catch (e) { } IN.fire = false; } }
$('pResume').onclick = () => pauseGame(false);
$('pSettings').onclick = () => openSheet('settings');
$('pQuit').onclick = () => {
  if (NET.match && NET.isHost && M.chars.some(c => c.remote && c.alive)) { toast('Odayı sen kurdun: botlar senin cihazında. Arkadaşların bitirene kadar maçta kal.', 'bad'); return; }
  if (M.me && M.me.alive && !M.ended) { M.me.survived = M.t; M.ended = true; die(M.me, null, 'left'); } pauseGame(false); leaveMatch();
};
$('endLobby').onclick = () => {
  if (NET.match && NET.isHost && M.chars.some(c => c.remote && c.alive)) { toast('Arkadaşların hâlâ oyunda. Botlar senin cihazında çalıştığı için maç bitene kadar izle.', 'bad'); $('endScr').classList.add('hide'); specNext(); return; }
  leaveMatch();
};
$('endSpec').onclick = () => { $('endScr').classList.add('hide'); specNext(); };
function specNext() { const al = M.chars.filter(c => c.alive && !c.isPlayer).sort((a, b) => (sameTeam(b, M.me) ? 2 : b.remote ? 1 : 0) - (sameTeam(a, M.me) ? 2 : a.remote ? 1 : 0)); if (!al.length) { leaveMatch(); return; } const i = al.indexOf(M.spec); M.spec = al[(i + 1) % al.length]; $('prompt').classList.remove('hide'); $('prompt').innerHTML = 'İzleniyor: ' + esc(M.spec.name) + ' &nbsp; <u>Sonraki</u> · <u>Lobi</u>'; }
$('prompt').addEventListener('click', e => { if (!M.spec) return; if (e.target.textContent === 'Lobi') $('endLobby').onclick(); else specNext(); });
function checkRot() { const show = M.on && isTouch() && innerHeight > innerWidth; $('rot').style.display = show ? 'grid' : 'none'; }
addEventListener('resize', checkRot);
document.addEventListener('visibilitychange', () => { if (document.hidden && M.on && !M.ended && M.me && M.me.alive) pauseGame(true); });

// ================== OYUN DÖNGÜSÜ ==================
let farT = 0, visT = 0, hudT = 0;
function gameTick(dt) {
  M.t += dt;
  updPlane(dt); updZone(dt);
  M.cgT -= dt; if (M.cgT <= 0) { M.cgT = 0.2; rebuildCGrid(); }
  const f = M.spec || M.me;
  farT -= dt; if (farT <= 0) { farT = 0.5; for (const c of M.chars) c.far = !c.isPlayer && dist2(c.x, c.z, f.x, f.z) > 320; }
  if (M.me.alive) playerUpd(dt); else IN.E.clear();
  NET.tick(dt); updKnock(dt); updTags();
  for (const c of M.chars) {
    if (!c.alive) continue; updBoost(c, dt);
    if (!c.bot || c.state === 'plane') continue;
    if (!c.far) botUpd(c, dt); else { c.facc = (c.facc || 0) + dt; if (c.facc >= 0.25) { botUpd(c, c.facc); c.facc = 0; } }
  }
  if (M.spec && !M.spec.alive) specNext();
  updBullets(dt); updNades(dt); updDrops(dt); updCars(dt); FX.upd(dt);
  // görünürlük + gerçekçi asker modelleri
  const cam = camera.position, vd = S.viewDist, near = [];
  for (const c of M.chars) {
    const m = c.model;
    if (c.state === 'plane' || c.inCar || (!c.alive && M.t - c.deathT > 25) || (c.isPlayer && M.fppSelf)) { m.G.visible = false; continue; }
    const d = dist2(c.x, c.z, cam.x, cam.z); c._d = c.isPlayer ? -1 : d;
    if (d > vd) { m.G.visible = false; continue; }
    if (d < 90) near.push(c);
    m.G.visible = true; animLite(c);
  }
  near.sort((a, b) => a._d - b._d); assignSoldiers(near, dt);
  for (const c of near) if (c.model.slot) c.model.G.visible = false;
  UNIF.time.value = M.t; if (TEX.waterN) TEX.waterN.offset.set(M.t * 0.004, M.t * 0.003);
  updGrass(f.x, f.z);
  visT -= dt; if (visT <= 0) { visT = 0.4; for (const L of M.loot.values()) L.mesh.visible = dist2(L.x, L.z, f.x, f.z) < (L.box ? 140 : 45); }
  updCamera(dt);
  if (sun) { sun.target.position.set(f.x, f.y, f.z); sun.position.copy(sun.userData.dir).multiplyScalar(160).add(sun.target.position); }
  if (skyMesh) skyMesh.position.copy(camera.position);
  hudT -= dt; if (hudT <= 0) { hudT = 0.1; HUD.update(); }
  HUD.compass(); HUD.ind(dt);
}
