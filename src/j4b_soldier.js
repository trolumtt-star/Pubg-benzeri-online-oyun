// ================== GERÇEKÇİ ASKER (iskeletli model + animasyon + IK) ==================
const SOLD = { yawOff: 0, pool: [], clips: {} };
const _q1 = new THREE.Quaternion(), _q2 = new THREE.Quaternion(), _q3 = new THREE.Quaternion();
const _a = new THREE.Vector3(), _b = new THREE.Vector3(), _c = new THREE.Vector3(), _t = new THREE.Vector3(), _p = new THREE.Vector3(), _d = new THREE.Vector3(), _e = new THREE.Vector3();
const BN = n => 'mixamorig' + n;
function initSoldierAsset() {
  const g = ASSETS.soldier; if (!g) return;
  for (const a of g.animations) SOLD.clips[a.name] = a;
  // modelin baktığı yönü bul (sol bacak - sağ bacak = sol yön)
  const s = g.scene; s.updateMatrixWorld(true);
  const L = s.getObjectByName(BN('LeftUpLeg')).getWorldPosition(new THREE.Vector3()), R = s.getObjectByName(BN('RightUpLeg')).getWorldPosition(new THREE.Vector3());
  const left = L.sub(R).setY(0).normalize(), fwd = new THREE.Vector3().crossVectors(left, new THREE.Vector3(0, 1, 0));
  SOLD.yawOff = Math.atan2(fwd.x, fwd.z);
}
function makeSoldier() {
  if (!ASSETS.soldier) return null;
  const model = THREE.SkeletonUtils.clone(ASSETS.soldier.scene);
  const root = new THREE.Group(), inner = new THREE.Group(); inner.rotation.y = -SOLD.yawOff; inner.add(model); root.add(inner);
  const mats = [];
  model.traverse(o => { if (o.isMesh) { o.frustumCulled = false; o.castShadow = true; o.receiveShadow = false; o.material = o.material.clone(); o.material.envMapIntensity = 0.6; mats.push(o.material); } });
  const mixer = new THREE.AnimationMixer(model), act = {};
  for (const n of ['Idle', 'Walk', 'Run']) { const a = mixer.clipAction(SOLD.clips[n]); a.play(); a.setEffectiveWeight(n === 'Idle' ? 1 : 0); act[n] = a; }
  const b = {}; for (const n of ['Hips', 'Spine', 'Spine1', 'Spine2', 'Neck', 'Head', 'LeftArm', 'LeftForeArm', 'LeftHand', 'RightArm', 'RightForeArm', 'RightHand', 'LeftUpLeg', 'LeftLeg', 'LeftFoot', 'RightUpLeg', 'RightLeg', 'RightFoot']) b[n] = model.getObjectByName(BN(n));
  root.updateMatrixWorld(true);
  // teçhizatı kemiklere bağla (dinlenme pozunda dünya konumu ile)
  const attach = (bone, obj, wx, wy, wz) => { bone.add(obj); const inv = new THREE.Matrix4().copy(bone.matrixWorld).invert(); const m = new THREE.Matrix4().compose(new THREE.Vector3(wx, wy, wz), new THREE.Quaternion(), new THREE.Vector3(1, 1, 1)); inv.multiply(m).decompose(obj.position, obj.quaternion, obj.scale); };
  const hp = b.Head.getWorldPosition(new THREE.Vector3()), sp = b.Spine2.getWorldPosition(new THREE.Vector3()), s1 = b.Spine1.getWorldPosition(new THREE.Vector3());
  const helm = new THREE.Mesh(GEO.hemi, mat('#5a6648')); helm.castShadow = true; const hg = new THREE.Group(); hg.add(helm); helm.scale.set(0.3, 0.26, 0.32); helm.position.set(0, 0.0, -0.005);
  const rim = new THREE.Mesh(GEO.cyl, mat('#4a5438')); rim.scale.set(0.31, 0.03, 0.33); rim.position.y = 0.0; hg.add(rim);
  attach(b.Head, hg, hp.x, hp.y + 0.13, hp.z - 0.01);
  const vest = new THREE.Group(); const vb = new THREE.Mesh(GEO.box, mat('#556')); vb.scale.set(0.42, 0.4, 0.3); vest.add(vb); for (const x of [-0.12, 0, 0.12]) { const pch = new THREE.Mesh(GEO.box, mat('#3a3a32')); pch.scale.set(0.1, 0.12, 0.06); pch.position.set(x, -0.08, 0.17); vest.add(pch); }
  attach(b.Spine2, vest, sp.x, sp.y - 0.08, sp.z + 0.02);
  const bag = new THREE.Group(); const bb = new THREE.Mesh(GEO.sph, mat('#4f5640')); bb.scale.set(0.36, 0.5, 0.24); bag.add(bb); const bt = new THREE.Mesh(GEO.sph, mat('#3d4332')); bt.scale.set(0.28, 0.16, 0.14); bt.position.set(0, -0.12, -0.1); bag.add(bt); const roll = new THREE.Mesh(GEO.cyl, mat('#5a5040')); roll.scale.set(0.12, 0.34, 0.12); roll.rotation.z = Math.PI / 2; roll.position.set(0, 0.28, -0.02); bag.add(roll);
  attach(b.Spine1, bag, s1.x, s1.y + 0.1, s1.z - 0.22);
  vest.traverse(o => o.castShadow = true); bag.traverse(o => o.castShadow = true);
  const gunH = new THREE.Group(); root.add(gunH);
  return { root, model, mixer, act, b, mats, helm: hg, vest, vb, bag, bb, gunH, gun: null, gunKey: null, owner: null, w: { Idle: 1, Walk: 0, Run: 0 }, tint: null, gearV: -1 };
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
  R.position.set(c.x, c.y, c.z); R.rotation.set(0, c.yaw, 0);
  // görünüm rengi ve teçhizat
  const tint = c.look ? c.look.top : '#ffffff';
  if (s.tint !== tint) { s.tint = tint; const col = new THREE.Color('#ffffff').lerp(new THREE.Color(tint), 0.55); for (const m of s.mats) m.color.copy(col); }
  const inv = c.inv || { helmet: 0, vest: 0, bag: 0 };
  s.helm.visible = inv.helmet > 0 || !!(c.look && c.look.cap); s.helm.children[0].material = mat(inv.helmet ? HELM_COL[inv.helmet] : (c.look && c.look.cap) || '#5a6648');
  s.vest.visible = inv.vest > 0; if (inv.vest) s.vb.material = mat(VEST_COL[inv.vest]);
  s.bag.visible = inv.bag > 0 || !!(c.look && c.look.bagAlways); if (c.look && c.look.bag) s.bb.material = mat(c.look.bag);
  // silah modeli
  const w = c.inv ? curWeapon(c) : null, key = w ? w.key : null;
  if (s.gunKey !== key) { if (s.gun) s.gunH.remove(s.gun); s.gun = key ? makeGun(key, gunTint(c.look || {}, key)) : null; if (s.gun) s.gunH.add(s.gun); s.gunKey = key; }
  if (s.gun && w) setGunAtt(s.gun, w);
  // animasyon karışımı
  const sp = alive && st === 'ground' && !c.inCar ? (c.moveSpeed || 0) : 0, crouch = c.stance === 1, prone = c.stance === 2;
  const want = sp < 0.4 ? 'Idle' : sp < 4.8 || crouch || prone ? 'Walk' : 'Run';
  for (const n in s.act) { s.w[n] = lerp(s.w[n], n === want ? 1 : 0, Math.min(1, dt * 8)); s.act[n].setEffectiveWeight(s.w[n]); }
  s.act.Walk.timeScale = clamp(sp / 1.7, 0.5, 2.2) * (crouch ? 0.8 : 1) * (prone ? 0.5 : 1); s.act.Run.timeScale = clamp(sp / 6, 0.8, 1.3);
  if (alive) s.mixer.update(dt);
  R.updateMatrixWorld(true);
  const yaw = c.yaw; _fwd.set(Math.sin(yaw), 0, Math.cos(yaw)); _right.set(-Math.cos(yaw), 0, Math.sin(yaw));
  if (s.gun) s.gun.visible = alive && st === 'ground' && !c.inCar && !c.holster && !(c.emote > 0);
  if (!alive) { R.rotation.x = -Math.PI / 2; R.position.addScaledVector(_fwd, 0.9); R.position.y += 0.15; R.updateMatrixWorld(true); return; }
  if (st === 'fall' || st === 'chute') {
    if (st === 'fall') { R.rotation.x = 1.25; R.updateMatrixWorld(true); }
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
  if (prone) { G.position.set(-0.1, 1.55, -0.32); G.rotation.set(-Math.PI / 2, 0, 0); }
  else { G.position.set(sh.x * 0.6, sh.y - (pis ? 0.12 : 0.06), sh.z + (pis ? 0.42 : 0.12)); G.rotation.set(-pitch * (c.aiming ? 1 : 0.85), 0, c.lean ? -c.lean * 0.25 : 0); }
  s.gun.position.set(0, 0, pis ? 0 : 0.22); G.updateMatrixWorld(true);
  const gripR = s.gun.localToWorld(_tmp.set(0, -0.07, pis ? -0.01 : 0.01));
  ik2(b.RightArm, b.RightForeArm, b.RightHand, gripR, _p.copy(b.RightArm.getWorldPosition(_tmp2)).addScaledVector(_right, 0.9).addScaledVector(_fwd, -0.3).add(_d.set(0, -0.8, 0)));
  const gripL = s.gun.localToWorld(_tmp.set(pis ? 0.03 : 0, pis ? -0.06 : -0.03, pis ? 0.0 : (W.t === 'smg' ? 0.2 : 0.38)));
  ik2(b.LeftArm, b.LeftForeArm, b.LeftHand, gripL, _p.copy(b.LeftArm.getWorldPosition(_tmp2)).addScaledVector(_right, -0.6).add(_d.set(0, -0.9, 0)));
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
