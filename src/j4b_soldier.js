// ================== GERÇEKÇİ ASKER (iskeletli model + animasyon + IK) ==================
const SOLD = { yawOff: 0, pool: [], clips: {}, pre: '' };
const _q1 = new THREE.Quaternion(), _q2 = new THREE.Quaternion(), _q3 = new THREE.Quaternion();
const _a = new THREE.Vector3(), _b = new THREE.Vector3(), _c = new THREE.Vector3(), _t = new THREE.Vector3(), _p = new THREE.Vector3(), _d = new THREE.Vector3(), _e = new THREE.Vector3();
const BN = n => SOLD.pre + n;
function initSoldierAsset() {
  const g = ASSETS.soldier; if (!g) return;
  for (const a of g.animations) SOLD.clips[a.name] = a;
  const s = g.scene; s.updateMatrixWorld(true);
  SOLD.pre = s.getObjectByName('mixamorigHips') ? 'mixamorig' : '';
  if (SOLD.clips.Idle) { const mx = new THREE.AnimationMixer(s); mx.clipAction(SOLD.clips.Idle).play(); mx.update(0); s.updateMatrixWorld(true); }
  // modelin baktığı yönü bul (sol bacak - sağ bacak = sol yön)
  const L = s.getObjectByName(BN('LeftUpLeg')).getWorldPosition(new THREE.Vector3()), R = s.getObjectByName(BN('RightUpLeg')).getWorldPosition(new THREE.Vector3());
  const left = L.sub(R).setY(0).normalize(), fwd = new THREE.Vector3().crossVectors(left, new THREE.Vector3(0, 1, 0));
  SOLD.yawOff = Math.atan2(fwd.x, fwd.z);
}
function makeSoldier() {
  if (!ASSETS.soldier) return null;
  const model = THREE.SkeletonUtils.clone(ASSETS.soldier.scene);
  const root = new THREE.Group(), inner = new THREE.Group(); inner.rotation.y = -SOLD.yawOff; inner.add(model); root.add(inner);
  const mats = [], parts = {};
  model.traverse(o => { if (o.isMesh) { o.frustumCulled = false; o.castShadow = true; o.receiveShadow = false; o.material = o.material.clone(); o.material.envMapIntensity = 0.5; mats.push(o.material); const n = o.name.replace('Wolf3D_', ''); parts[n] = o; } });
  if (parts.Headwear) parts.Headwear.visible = false;
  const mixer = new THREE.AnimationMixer(model), act = {};
  for (const n of ['Idle', 'Walk', 'Run']) { const a = mixer.clipAction(SOLD.clips[n]); a.play(); a.setEffectiveWeight(n === 'Idle' ? 1 : 0); act[n] = a; }
  mixer.update(0);
  const b = {}; for (const n of ['Hips', 'Spine', 'Spine1', 'Spine2', 'Neck', 'Head', 'LeftArm', 'LeftForeArm', 'LeftHand', 'RightArm', 'RightForeArm', 'RightHand', 'LeftUpLeg', 'LeftLeg', 'LeftFoot', 'RightUpLeg', 'RightLeg', 'RightFoot']) b[n] = model.getObjectByName(BN(n));
  root.updateMatrixWorld(true);
  // teçhizatı kemiklere bağla (dinlenme pozunda dünya konumu ile)
  const attach = (bone, obj, wx, wy, wz) => { bone.add(obj); const inv = new THREE.Matrix4().copy(bone.matrixWorld).invert(); const m = new THREE.Matrix4().compose(new THREE.Vector3(wx, wy, wz), new THREE.Quaternion(), new THREE.Vector3(1, 1, 1)); inv.multiply(m).decompose(obj.position, obj.quaternion, obj.scale); };
  const hp = b.Head.getWorldPosition(new THREE.Vector3()), sp = b.Spine2.getWorldPosition(new THREE.Vector3()), s1 = b.Spine1.getWorldPosition(new THREE.Vector3());
  const helm = new THREE.Mesh(GEO.hemi, mat('#5a6648')); helm.castShadow = true; const hg = new THREE.Group(); hg.add(helm); helm.scale.set(0.3, 0.26, 0.32); helm.position.set(0, 0.0, -0.005);
  const rim = new THREE.Mesh(GEO.cyl, mat('#4a5438')); rim.scale.set(0.31, 0.03, 0.33); rim.position.y = 0.0; hg.add(rim);
  attach(b.Head, hg, hp.x, hp.y + 0.13, hp.z - 0.01);
  const hair = new THREE.Mesh(GEO.hemi, mat('#2a1f16')); hair.scale.set(0.2, 0.15, 0.225); hair.castShadow = true; const hgr = new THREE.Group(); hgr.add(hair);
  attach(b.Head, hgr, hp.x, hp.y + 0.105, hp.z - 0.025);
  const vest = new THREE.Group(); const vb = new THREE.Mesh(GEO.box, mat('#556')); vb.scale.set(0.42, 0.4, 0.3); vest.add(vb); for (const x of [-0.12, 0, 0.12]) { const pch = new THREE.Mesh(GEO.box, mat('#3a3a32')); pch.scale.set(0.1, 0.12, 0.06); pch.position.set(x, -0.08, 0.17); vest.add(pch); }
  attach(b.Spine2, vest, sp.x, sp.y - 0.08, sp.z + 0.02);
  const bag = new THREE.Group(); const bb = new THREE.Mesh(GEO.sph, mat('#4f5640')); bb.scale.set(0.36, 0.5, 0.24); bag.add(bb); const bt = new THREE.Mesh(GEO.sph, mat('#3d4332')); bt.scale.set(0.28, 0.16, 0.14); bt.position.set(0, -0.12, -0.1); bag.add(bt); const roll = new THREE.Mesh(GEO.cyl, mat('#5a5040')); roll.scale.set(0.12, 0.34, 0.12); roll.rotation.z = Math.PI / 2; roll.position.set(0, 0.28, -0.02); bag.add(roll);
  attach(b.Spine1, bag, s1.x, s1.y + 0.1, s1.z - 0.22);
  vest.traverse(o => o.castShadow = true); bag.traverse(o => o.castShadow = true);
  const gunH = new THREE.Group(); root.add(gunH);
  return { root, model, mixer, act, b, mats, parts, gp: { x: 0, y: 0, z: 0, rx: 0, ry: 0, rz: 0 }, px: 0, pz: 0, hair, helm: hg, vest, vb, bag, bb, gunH, gun: null, gunKey: null, owner: null, w: { Idle: 1, Walk: 0, Run: 0 }, tint: null, gearV: -1 };
}
// bir kemiği, alt kemiği hedef noktaya bakacak şekilde döndür (dünya uzayı)
function aimBone(bone, childPos, target) {
  bone.getWorldPosition(_a); _b.copy(childPos).sub(_a).normalize(); _c.copy(target).sub(_a).normalize();
  if (_b.lengthSq() < 1e-8 || _c.lengthSq() < 1e-8) return;
  _q1.setFromUnitVectors(_b, _c); bone.getWorldQuaternion(_q2); _q2.premultiply(_q1);
  bone.parent.getWorldQuaternion(_q3).invert(); bone.quaternion.copy(_q3.multiply(_q2)); bone.updateMatrixWorld(true);
}
function rotBoneWorld(bone, axis, ang) {
  _q1.setFromAxisAngle(axis, ang); bone.getWorldQuaternion(_q2); _q2.premultiply(_q1);
  bone.parent.getWorldQuaternion(_q3).invert(); bone.quaternion.copy(_q3.multiply(_q2)); bone.updateMatrixWorld(true);
}
// iki kemikli ters kinematik (kol / bacak)
function ik2(A, B, C, target, pole) {
  A.getWorldPosition(_a); B.getWorldPosition(_b); C.getWorldPosition(_c);
  const la = _a.distanceTo(_b), lb = _b.distanceTo(_c);
  _d.copy(target).sub(_a); let d = _d.length(); if (d < 1e-4) return; _d.divideScalar(d); d = clamp(d, Math.abs(la - lb) + 0.01, la + lb - 0.002);
  const cosA = clamp((la * la + d * d - lb * lb) / (2 * la * d), -1, 1), sinA = Math.sqrt(1 - cosA * cosA);
  _p.copy(pole).sub(_a); _p.addScaledVector(_d, -_p.dot(_d)); if (_p.lengthSq() < 1e-8) _p.set(0, -1, 0); _p.normalize();
  _e.copy(_a).addScaledVector(_d, cosA * la).addScaledVector(_p, sinA * la);
  aimBone(A, _b, _e); C.getWorldPosition(_c); B.getWorldPosition(_b);
  const tt = _t.copy(_a).addScaledVector(_d, d); aimBone(B, _c, tt);
}
const _right = new THREE.Vector3(), _fwd = new THREE.Vector3(), _up = new THREE.Vector3(0, 1, 0), _tmp = new THREE.Vector3(), _tmp2 = new THREE.Vector3(), _foot = [new THREE.Vector3(), new THREE.Vector3()];
const HELM_COL = ['#000', '#7a8060', '#3e4a32', '#232527'], VEST_COL = ['#000', '#6f6a55', '#4a5236', '#2a2c2e'];
function poseSoldier(s, c, dt) {
  const R = s.root, b = s.b, alive = c.alive !== false, st = c.state || 'ground';
  const air = st === 'fall' || st === 'chute';
  if (air) {
    // gövde gidiş yönüne bakar (yerel oyuncuda fizikten, uzaktakilerde hareketten)
    if (c.airYaw != null) s.airY = c.airYaw;
    else { const mx = c.x - s.px, mz = c.z - s.pz; if (mx * mx + mz * mz > 0.002) s.airY = angLerp(s.airY != null ? s.airY : c.yaw, Math.atan2(mx, mz), Math.min(1, dt * 3)); }
  } else s.airY = null;
  const fyaw = air && s.airY != null ? s.airY : c.yaw;
  R.position.set(c.x, c.y, c.z); R.rotation.set(0, fyaw, air ? -(c.bank || 0) : 0, 'YXZ');
  // görünüm rengi ve teçhizat
  const lk = c.look || {}, tint = (lk.top || '') + (lk.bot || '') + (lk.camo || '') + (c.id || 0);
  if (s.tint !== tint) { s.tint = tint; dressSoldier(s, lk, c.id || 0); }
  const inv = c.inv || { helmet: 0, vest: 0, bag: 0 };
  s.helm.visible = inv.helmet > 0 || !!(c.look && c.look.cap); s.hair.visible = !s.helm.visible; s.helm.children[0].material = mat(inv.helmet ? HELM_COL[inv.helmet] : (c.look && c.look.cap) || '#5a6648');
  s.vest.visible = inv.vest > 0; if (inv.vest) s.vb.material = mat(VEST_COL[inv.vest]);
  s.bag.visible = inv.bag > 0 || !!(c.look && c.look.bagAlways); if (c.look && c.look.bag) s.bb.material = mat(c.look.bag);
  // silah modeli
  const w = c.inv ? curWeapon(c) : null, key = w ? w.key : null;
  if (s.gunKey !== key) { if (s.gun) s.gunH.remove(s.gun); s.gun = key ? makeGun(key, gunTint(c.look || {}, key)) : null; if (s.gun) s.gunH.add(s.gun); s.gunKey = key; }
  if (s.gun && w) setGunAtt(s.gun, w);
  // animasyon karışımı (hareket yönüne göre)
  const sp = alive && st === 'ground' && !c.inCar ? (c.moveSpeed || 0) : 0, crouch = c.stance === 1, prone = c.stance === 2;
  const vx = c.x - s.px, vz = c.z - s.pz; s.px = c.x; s.pz = c.z;
  let rel = 0; if (sp > 0.4 && vx * vx + vz * vz > 1e-6) rel = angWrap(Math.atan2(vx, vz) - c.yaw);
  const back = Math.abs(rel) > 2.1, twistT = back ? 0 : clamp(rel, -1.2, 1.2) * 0.75;
  s.twist = lerp(s.twist || 0, sp > 0.4 ? twistT : 0, Math.min(1, dt * 8));
  const want = sp < 0.4 || prone ? 'Idle' : sp < 4.8 || crouch || back ? 'Walk' : 'Run';
  for (const n in s.act) { s.w[n] = lerp(s.w[n], n === want ? 1 : 0, Math.min(1, dt * 8)); s.act[n].setEffectiveWeight(s.w[n]); }
  s.act.Walk.timeScale = clamp(sp / 1.6, 0.55, 2.1) * (crouch ? 0.85 : 1) * (back ? -1 : 1); s.act.Run.timeScale = clamp(sp / 6, 0.85, 1.3);
  if (alive) s.mixer.update(dt);
  R.updateMatrixWorld(true);
  const yaw = fyaw; _fwd.set(Math.sin(yaw), 0, Math.cos(yaw)); _right.set(-Math.cos(yaw), 0, Math.sin(yaw));
  if (s.gun) s.gun.visible = alive && st === 'ground' && !c.inCar && !c.holster && !(c.emote > 0);
  if (!alive) { R.rotation.x = -Math.PI / 2; R.position.addScaledVector(_fwd, 0.9); R.position.y += 0.15; R.updateMatrixWorld(true); return; }
  if (st === 'fall' || st === 'chute') {
    if (st === 'fall') { R.rotation.x = 1.25; R.updateMatrixWorld(true); } else { R.rotation.x = -0.08; R.updateMatrixWorld(true); }
    const sh = b.Spine2.getWorldPosition(_tmp2);
    if (st === 'fall') { ik2(b.RightArm, b.RightForeArm, b.RightHand, _tmp.copy(sh).addScaledVector(_right, 0.75).addScaledVector(_fwd, 0.2), _tmp2.copy(sh).addScaledVector(_fwd, -1)); ik2(b.LeftArm, b.LeftForeArm, b.LeftHand, _tmp.copy(b.Spine2.getWorldPosition(_tmp2)).addScaledVector(_right, -0.75).addScaledVector(_fwd, 0.2), _tmp2.addScaledVector(_fwd, -1)); }
    else { ik2(b.RightArm, b.RightForeArm, b.RightHand, _tmp.copy(sh).addScaledVector(_right, 0.32).setY(sh.y + 0.75), _tmp2.copy(sh).addScaledVector(_right, 1)); ik2(b.LeftArm, b.LeftForeArm, b.LeftHand, _tmp.copy(b.Spine2.getWorldPosition(_tmp2)).addScaledVector(_right, -0.32).setY(_tmp2.y + 0.75), _tmp2.addScaledVector(_right, -1)); }
    return;
  }
  if (c.inCar) return;
  // eğilme: kalçayı indir, ayakları yerde tut
  if (crouch || prone) {
    b.LeftFoot.getWorldPosition(_foot[0]); b.RightFoot.getWorldPosition(_foot[1]);
    if (crouch) {
      const hp = b.Hips.getWorldPosition(_tmp); hp.y -= 0.42; hp.addScaledVector(_fwd, -0.08); b.Hips.parent.worldToLocal(hp); b.Hips.position.copy(hp); b.Hips.updateMatrixWorld(true);
      ik2(b.LeftUpLeg, b.LeftLeg, b.LeftFoot, _foot[0].addScaledVector(_fwd, 0.05), _tmp.copy(b.LeftUpLeg.getWorldPosition(_tmp2)).addScaledVector(_fwd, 1.2).addScaledVector(_right, -0.2));
      ik2(b.RightUpLeg, b.RightLeg, b.RightFoot, _foot[1].addScaledVector(_fwd, -0.15), _tmp.copy(b.RightUpLeg.getWorldPosition(_tmp2)).addScaledVector(_fwd, 1.2).addScaledVector(_right, 0.2));
      rotBoneWorld(b.Spine, _right, 0.22);
    }
  }
  if (prone) { R.rotation.x = Math.PI / 2; R.position.addScaledVector(_fwd, -0.95); R.position.y += 0.16; R.updateMatrixWorld(true); }
  // yana yürürken bacaklar harekete, gövde nişana bakar
  if (!prone && Math.abs(s.twist) > 0.02) { rotBoneWorld(b.Hips, _up, s.twist); rotBoneWorld(b.Spine, _up, -s.twist * 0.45); rotBoneWorld(b.Spine1, _up, -s.twist * 0.3); rotBoneWorld(b.Spine2, _up, -s.twist * 0.25); }
  // nişan: gövdeyi yukarı/aşağı eğ
  const pitch = prone ? 0 : clamp(c.pitch || 0, -0.9, 0.9);
  if (!prone && Math.abs(pitch) > 0.01) { rotBoneWorld(b.Spine1, _right, pitch * 0.35); rotBoneWorld(b.Spine2, _right, pitch * 0.35); }
  if (c.lean) rotBoneWorld(b.Spine2, _fwd, -c.lean * 0.3);
  // selam (lobi)
  if (c.emote > 0) { const hd = b.Head.getWorldPosition(_tmp2); ik2(b.RightArm, b.RightForeArm, b.RightHand, _tmp.copy(hd).addScaledVector(_fwd, 0.12).addScaledVector(_right, 0.12).setY(hd.y + 0.06), _tmp2.copy(hd).addScaledVector(_right, 1).setY(hd.y)); return; }
  if (!s.gun || !s.gun.visible || !s.gunKey) return;
  // silah tutuşu
  const W = WEAPONS[s.gunKey], pis = W.t === 'pis', G = s.gunH, sh = b.RightArm.getWorldPosition(_tmp2);
  R.worldToLocal(sh);
  const combat = c.aiming || (M.t - (c.lastShot || -9) < 1.4) || (c.bot && c.bot.tgt && c.bot.los) || c.isPlayer && IN.fire;
  // silah gerçek boyutta (model büyük çizildi) — dipçik omuza, kabza ele
  const gs = pis ? 0.55 : 0.68, butt = pis ? 0 : 0.41 * gs;
  const gp = s.gp, k = Math.min(1, dt * 12); let tx, ty, tz, rx, ry, rz;
  const sprint = sp > 4.8 && !crouch;
  if (prone) { tx = -0.1; ty = 1.5; tz = -0.45; rx = -Math.PI / 2; ry = 0; rz = 0; }
  else if (pis) {
    if (combat) { tx = sh.x * 0.35; ty = sh.y - 0.1; tz = sh.z + 0.4; rx = -pitch; ry = 0.04; rz = 0; }
    else { tx = sh.x * 0.6; ty = sh.y - 0.42; tz = sh.z + 0.26; rx = 0.95; ry = 0.1; rz = 0; }
  }
  else if (combat) { tx = sh.x + 0.07; ty = sh.y - 0.07; tz = sh.z + 0.06; rx = -pitch; ry = 0.02; rz = c.lean ? -c.lean * 0.25 : 0; }
  else if (sprint) { tx = sh.x + 0.06; ty = sh.y - 0.2; tz = sh.z + 0.06; rx = 0.6; ry = 0.75; rz = 0.35; }
  else { tx = sh.x + 0.05; ty = sh.y - 0.14; tz = sh.z + 0.05; rx = 0.5 - pitch * 0.3; ry = 0.34; rz = 0.22; }
  gp.x = lerp(gp.x, tx, k); gp.y = lerp(gp.y, ty, k); gp.z = lerp(gp.z, tz, k); gp.rx = lerp(gp.rx, rx, k); gp.ry = lerp(gp.ry, ry, k); gp.rz = lerp(gp.rz, rz, k);
  G.position.set(gp.x, gp.y, gp.z); G.rotation.set(gp.rx, gp.ry, gp.rz, 'YXZ');
  s.gun.scale.setScalar(gs); s.gun.position.set(0, 0, butt); G.updateMatrixWorld(true);
  const gripR = s.gun.localToWorld(_tmp.set(0, -0.07, pis ? -0.01 : 0.01));
  ik2(b.RightArm, b.RightForeArm, b.RightHand, gripR, _p.copy(b.RightArm.getWorldPosition(_tmp2)).addScaledVector(_right, 0.9).addScaledVector(_fwd, -0.3).add(_d.set(0, -0.8, 0)));
  const gripL = s.gun.localToWorld(_tmp.set(pis ? 0.03 : 0, pis ? -0.06 : -0.03, pis ? 0.0 : (W.t === 'smg' ? 0.2 : 0.38)));
  ik2(b.LeftArm, b.LeftForeArm, b.LeftHand, gripL, _p.copy(b.LeftArm.getWorldPosition(_tmp2)).addScaledVector(_right, -0.6).add(_d.set(0, -0.9, 0)));
}
// kıyafetler: kamuflaj ya da düz kumaş, kişiye göre renk
function dressSoldier(s, lk, id) {
  const P = s.parts, R = seeded(id * 7919 + 3);
  const camo = lk.camo != null ? lk.camo : R() < 0.5;
  const top = P.Outfit_Top, bot = P.Outfit_Bottom, foot = P.Outfit_Footwear, beard = P.Beard;
  if (top) { top.material.map = camo ? TEX.camo : TEX.fabric; if (camo) top.material.color.set('#ffffff').lerp(new THREE.Color(lk.top || '#ffffff'), 0.25); else top.material.color.set(lk.top || '#6b7350').multiplyScalar(1.2); top.material.roughness = 0.9; top.material.needsUpdate = true; }
  if (bot) { const jeans = !camo && R() < 0.5; bot.material.map = camo ? TEX.camo : TEX.fabric; if (camo) bot.material.color.set('#ffffff').lerp(new THREE.Color(lk.bot || '#ffffff'), 0.25); else bot.material.color.set(jeans ? '#4a5a78' : (lk.bot || '#4a4a3a')).multiplyScalar(1.25); bot.material.roughness = 0.95; bot.material.needsUpdate = true; }
  if (foot) foot.material.color.set('#3a3430');
  if (beard) beard.visible = R() < 0.4;
  s.hair.material = mat(['#1c1612', '#2a1f16', '#4a3220', '#6a5030', '#151515'][Math.floor(R() * 5)]);
  const skin = lk.skin ? new THREE.Color('#ffffff').lerp(new THREE.Color(lk.skin), 0.35) : new THREE.Color('#ffffff');
  for (const n of ['Head', 'Body']) if (P[n]) P[n].material.color.copy(skin);
}
// en yakın karakterlere asker modeli dağıt
function soldierCount() { return S.quality === 'low' ? 6 : S.quality === 'mid' ? 12 : 20; }
function ensurePool(group) {
  const n = soldierCount();
  while (SOLD.pool.length < n) { const s = makeSoldier(); if (!s) break; s.root.visible = false; SOLD.pool.push(s); }
  for (const s of SOLD.pool) { if (s.root.parent !== group) group.add(s.root); s.owner = null; s.root.visible = false; }
}
function assignSoldiers(list, dt) {
  const n = Math.min(soldierCount(), SOLD.pool.length), keep = new Set(list.slice(0, n));
  for (const s of SOLD.pool) if (s.owner && !keep.has(s.owner)) { s.owner.model.slot = null; s.owner = null; s.root.visible = false; }
  for (const c of keep) {
    if (!c.model.slot) { const s = SOLD.pool.find(q => !q.owner); if (!s) break; s.owner = c; c.model.slot = s; s.root.visible = true; }
  }
  for (const s of SOLD.pool) if (s.owner) { s.root.visible = true; poseSoldier(s, s.owner, dt); }
}
