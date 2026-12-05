// ================== MODELLER ==================
const GUNGEO = {};
function gunGeo(key, tint) {
  const id = key + (tint || ''); if (GUNGEO[id]) return GUNGEO[id];
  const W = WEAPONS[key], m = tint || '#1f2022', dk = '#18191b', wood = '#7a4a28', tan = '#6b5a3e', p = [], hp = Math.PI / 2;
  const box = (x, y, z, sx, sy, sz, c, rx = 0) => p.push(P(GEO.box, x, y, z, sx, sy, sz, c, rx));
  const bar = (z, len, r, c = dk, y = 0.02) => p.push(P(GEO.cyl, 0, y, z, r * 2, len, r * 2, c, hp));
  const rail = (z0, z1, y) => { box(0, y, (z0 + z1) / 2, 0.026, 0.014, z1 - z0, dk); };
  switch (W.t) {
    case 'ar': {
      const ak = key === 'ak', mg = key === 'mg', fur = ak ? wood : m;
      box(0, 0.02, 0.08, 0.062, 0.1, 0.42, m); box(0, 0.06, 0.08, 0.05, 0.03, 0.4, dk);
      box(0, 0.02, 0.4, 0.07, 0.075, 0.24, fur); for (let z = 0.32; z < 0.5; z += 0.04) box(0.036, 0.025, z, 0.005, 0.02, 0.02, dk);
      bar(0.66, 0.36, 0.013); bar(0.86, 0.06, 0.02, dk); box(0, 0.08, 0.5, 0.01, 0.05, 0.015, dk);
      if (!ak) { rail(-0.08, 0.5, 0.085); box(0, 0.115, 0.02, 0.012, 0.03, 0.04, dk); }
      box(0, -0.035, -0.26, 0.05, 0.08, 0.3, ak ? wood : dk); box(0, 0.01, -0.39, 0.055, 0.12, 0.04, dk);
      box(0, -0.1, 0.0, 0.045, 0.12, 0.05, dk, 0.3); box(0, -0.045, 0.06, 0.02, 0.04, 0.06, dk);
      if (ak) { p.push(P(GEO.box, 0, -0.12, 0.16, 0.045, 0.2, 0.065, '#3a2a1a', 0.42)); box(0.04, 0.04, 0.1, 0.012, 0.012, 0.08, '#888'); }
      else box(0, -0.13, 0.15, 0.045, mg ? 0.12 : 0.17, 0.065, dk, 0.12);
      if (mg) { box(0, 0.05, 0.12, 0.1, 0.14, 0.5, m); bar(0.78, 0.55, 0.022); box(0, -0.12, 0.2, 0.18, 0.12, 0.14, tan); p.push(P(GEO.cyl, 0, -0.08, 0.62, 0.012, 0.25, 0.012, dk, 0.4)); }
      break;
    }
    case 'smg':
      box(0, 0.02, 0.06, 0.07, 0.12, 0.34, m); box(0, 0.085, 0.06, 0.026, 0.012, 0.3, dk); bar(0.3, 0.14, 0.016); box(0, -0.02, -0.17, 0.03, 0.05, 0.2, dk); box(0, -0.02, -0.28, 0.04, 0.09, 0.03, dk);
      box(0, -0.1, -0.01, 0.045, 0.12, 0.05, dk, 0.3); box(0, -0.15, 0.13, 0.04, 0.22, 0.05, dk, 0.05); box(0, -0.05, 0.2, 0.05, 0.06, 0.05, dk);
      break;
    case 'sg':
      box(0, 0.02, 0.06, 0.068, 0.1, 0.3, m); bar(0.5, 0.6, 0.019); bar(0.46, 0.5, 0.014, dk, -0.03); box(0, -0.035, 0.38, 0.07, 0.06, 0.22, wood);
      box(0, -0.05, -0.25, 0.058, 0.11, 0.34, wood); box(0, -0.1, -0.02, 0.045, 0.12, 0.05, wood, 0.35); box(0, 0.075, 0.76, 0.01, 0.02, 0.01, '#ddd');
      break;
    case 'dmr':
      box(0, 0.02, 0.1, 0.064, 0.11, 0.5, m); rail(-0.1, 0.5, 0.08); bar(0.76, 0.5, 0.015); bar(1.02, 0.06, 0.021); box(0, -0.035, -0.27, 0.055, 0.11, 0.32, dk);
      box(0, -0.12, 0.16, 0.05, 0.14, 0.07, dk, 0.1); box(0, -0.1, -0.01, 0.045, 0.12, 0.05, dk, 0.3); box(0, -0.06, 0.6, 0.012, 0.1, 0.012, dk, 0.5); box(0, -0.06, 0.6, 0.012, 0.1, 0.012, dk, -0.5);
      break;
    case 'sn': {
      const stock = key === 'aw' ? (tint || '#4a5a32') : (tint || wood);
      box(0, 0.02, 0.15, 0.065, 0.1, 0.5, stock); bar(0.86, 0.7, 0.015); bar(1.22, 0.08, 0.022); box(0, -0.05, -0.25, 0.06, 0.15, 0.34, stock); box(0, 0.035, -0.32, 0.05, 0.04, 0.16, stock);
      box(0, 0.075, 0.12, 0.04, 0.04, 0.24, dk); p.push(P(GEO.cyl, 0.05, 0.075, 0.04, 0.012, 0.08, 0.012, '#555', 0, 0, hp)); p.push(P(GEO.sph, 0.09, 0.075, 0.04, 0.03, 0.03, 0.03, '#555'));
      box(0, -0.1, 0.02, 0.045, 0.1, 0.05, dk, 0.3); box(0, -0.06, 0.08, 0.03, 0.05, 0.06, dk);
      break;
    }
    default:
      box(0, 0.035, 0.06, 0.04, 0.05, 0.2, m); box(0, 0.005, 0.06, 0.038, 0.03, 0.18, dk); box(0, -0.06, -0.01, 0.04, 0.13, 0.06, dk, 0.25); box(0, 0.07, 0.15, 0.008, 0.012, 0.008, '#ddd'); bar(0.17, 0.03, 0.008, '#111', 0.04); break;
  }
  return GUNGEO[id] = merge(p, 6);
}
function makeGun(key, tint) {
  const g = new THREE.Group(), body = new THREE.Mesh(gunGeo(key, tint), MATS.gun); body.castShadow = true; g.add(body);
  const lens = mat('#203040');
  const sc = new THREE.Group(); const tube = new THREE.Mesh(GEO.cyl, mat('#141414')); tube.rotation.x = Math.PI / 2; tube.scale.set(0.045, 0.2, 0.045); sc.add(tube);
  for (const z of [-0.1, 0.1]) { const r = new THREE.Mesh(GEO.cyl, mat('#141414')); r.rotation.x = Math.PI / 2; r.scale.set(0.058, 0.05, 0.058); r.position.z = z; sc.add(r); const l = new THREE.Mesh(GEO.cyl, lens); l.rotation.x = Math.PI / 2; l.scale.set(0.05, 0.005, 0.05); l.position.z = z + Math.sign(z) * 0.026; sc.add(l); }
  sc.position.set(0, 0.125, 0.1); sc.visible = false; g.add(sc);
  const rd = new THREE.Group(); const rb = new THREE.Mesh(GEO.box, mat('#141414')); rb.scale.set(0.04, 0.045, 0.06); rd.add(rb); const rg = new THREE.Mesh(GEO.box, lens); rg.scale.set(0.03, 0.03, 0.005); rg.position.z = 0.02; rd.add(rg); rd.position.set(0, 0.115, 0.12); rd.visible = false; g.add(rd);
  const sup = new THREE.Mesh(GEO.cyl, mat('#111')); sup.rotation.x = Math.PI / 2; sup.scale.set(0.042, 0.2, 0.042); const T = WEAPONS[key].t; sup.position.set(0, 0.02, T === 'pis' ? 0.26 : T === 'sn' ? 1.34 : T === 'smg' ? 0.46 : T === 'sg' ? 0.9 : T === 'dmr' ? 1.1 : 0.92); sup.visible = false; g.add(sup);
  const grip = new THREE.Mesh(GEO.box, mat('#141414')); grip.scale.set(0.03, 0.09, 0.035); grip.position.set(0, -0.06, 0.38); grip.visible = false; g.add(grip);
  g.userData = { sc, rd, sup, grip }; return g;
}
function setGunAtt(g, w) { const u = g.userData; const s = w.att.scope; u.sc.visible = !!s && s !== 'reddot'; u.rd.visible = s === 'reddot'; u.sup.visible = !!w.att.sup; u.grip.visible = !!w.att.grip; }
const gunTint = (look, key) => { const t = WEAPONS[key].t; return look.gunTint && t === 'ar' ? look.gunTint : look.sniperTint && t === 'sn' ? look.sniperTint : null; };

// uzaktaki karakterler için hafif model (tek çizim)
const LITEGEO = {};
function makeChar(look) {
  const k = look.top + look.bot + look.skin;
  if (!LITEGEO[k]) LITEGEO[k] = merge([P(GEO.cyl, 0.1, 0.45, 0, 0.17, 0.9, 0.17, look.bot), P(GEO.cyl, -0.1, 0.45, 0, 0.17, 0.9, 0.17, look.bot), P(GEO.box, 0, 1.2, 0, 0.44, 0.62, 0.26, look.top), P(GEO.cyl, 0.29, 1.15, 0, 0.11, 0.6, 0.11, look.top, 0, 0, 0.12), P(GEO.cyl, -0.29, 1.15, 0, 0.11, 0.6, 0.11, look.top, 0, 0, -0.12), P(GEO.sph, 0, 1.68, 0, 0.24, 0.28, 0.25, look.skin), P(GEO.hemi, 0, 1.72, 0, 0.28, 0.22, 0.29, '#4a5236')]);
  const G = new THREE.Group(), lod = new THREE.Mesh(LITEGEO[k], MATS.vc); lod.castShadow = true; G.add(lod); G.visible = false;
  return { G, lod, slot: null };
}
function setGear(c) { c.gearV = (c.gearV || 0) + 1; }
function animLite(c) {
  const m = c.model; m.G.position.set(c.x, c.y, c.z); m.G.rotation.set(0, c.yaw, 0);
  if (!c.alive) { m.G.rotation.x = -Math.PI / 2; m.G.position.y += 0.2; }
  else if (c.state === 'fall') m.G.rotation.x = 1.2;
  else if (c.stance === 2) { m.G.rotation.x = Math.PI / 2; m.G.position.x -= Math.sin(c.yaw) * 0.9; m.G.position.z -= Math.cos(c.yaw) * 0.9; m.G.position.y += 0.15; }
  m.lod.scale.y = c.stance === 1 && c.state === 'ground' && c.alive ? 0.72 : 1;
}

function makePlane() {
  const p = [];
  p.push(P(GEO.cyl, 0, 0, 0, 4.6, 36, 4.6, '#c9ccc4', Math.PI / 2)); p.push(P(GEO.cone, 0, 0, 20, 4.6, 4, 4.6, '#b8bbb4', Math.PI / 2));
  p.push(P(GEO.box, 0, -0.6, 2, 42, 0.5, 6, '#a8aba4')); p.push(P(GEO.box, 0, 1, -16, 14, 0.4, 3.4, '#a8aba4')); p.push(P(GEO.box, 0, 4, -16, 0.4, 7, 3.6, '#a8aba4'));
  for (const x of [-12, -6, 6, 12]) p.push(P(GEO.cyl, x, -1.4, 4, 1.6, 4, 1.6, '#55585a', Math.PI / 2));
  p.push(P(GEO.box, 0, 0.4, 17.5, 2.6, 0.9, 0.2, '#223'));
  return new THREE.Mesh(merge(p, 0.1), MATS.gun);
}
function makeChute(col) {
  const g = new THREE.Group(), can = new THREE.Mesh(GEO.hemi, mat(col)); can.scale.set(6.5, 2.2, 4.6); can.position.y = 5.6; g.add(can);
  const ln = mat('#ddd'); for (const [x, z] of [[-2.6, 1.6], [2.6, 1.6], [-2.6, -1.6], [2.6, -1.6]]) { const l = new THREE.Mesh(GEO.cyl6, ln); l.scale.set(0.03, 4.6, 0.03); l.position.set(x / 2, 3.4, z / 2); l.rotation.z = -x * 0.11; l.rotation.x = z * 0.15; g.add(l); }
  return g;
}
function makeCar(col) {
  const p = [], d = '#1c1c1c', gl = '#5a7a8a';
  p.push(P(GEO.box, 0, 0.8, 0, 1.9, 0.55, 4.1, col)); p.push(P(GEO.box, 0, 1.32, -0.35, 1.75, 0.55, 2.1, col)); p.push(P(GEO.box, 0, 1.34, 0.76, 1.6, 0.48, 0.05, gl, -0.45)); p.push(P(GEO.box, 0, 1.34, -1.42, 1.6, 0.45, 0.05, gl, 0.3));
  for (const s of [-1, 1]) { p.push(P(GEO.box, s * 0.88, 1.34, -0.35, 0.03, 0.4, 1.8, gl)); p.push(P(GEO.box, s * 0.97, 0.62, 1.3, 0.04, 0.3, 0.8, d)); p.push(P(GEO.box, s * 0.97, 0.62, -1.3, 0.04, 0.3, 0.8, d)); p.push(P(GEO.box, s * 0.7, 0.85, 2.06, 0.3, 0.14, 0.04, '#ffe9b0')); p.push(P(GEO.box, s * 0.7, 0.85, -2.06, 0.3, 0.12, 0.04, '#c02020')); }
  p.push(P(GEO.box, 0, 0.55, 2.08, 1.95, 0.18, 0.12, d)); p.push(P(GEO.box, 0, 0.55, -2.08, 1.95, 0.18, 0.12, d)); p.push(P(GEO.box, 0, 0.72, 2.07, 1.0, 0.2, 0.04, '#333'));
  for (const x of [-0.95, 0.95]) for (const z of [-1.3, 1.3]) { p.push(P(GEO.cyl, x, 0.4, z, 0.8, 0.3, 0.8, d, 0, 0, Math.PI / 2)); p.push(P(GEO.cyl, x * 1.02, 0.4, z, 0.45, 0.31, 0.45, '#888', 0, 0, Math.PI / 2)); }
  const m = new THREE.Mesh(merge(p, 1), stdMat({ vertexColors: true, roughness: 0.35, metalness: 0.5, map: TEX.noise })); m.castShadow = true; return m;
}
function makeCrate(col, h = 0.8) { return new THREE.Mesh(merge([P(GEO.box, 0, h / 2, 0, 1.1, h, 0.8, col), P(GEO.box, 0, h, 0, 1.14, 0.06, 0.84, '#3a2a1a'), P(GEO.box, 0, h / 2, 0.41, 0.2, h * 0.9, 0.02, '#3a2a1a'), P(GEO.box, 0, h / 2, -0.41, 0.2, h * 0.9, 0.02, '#3a2a1a')], 2), MATS.vc); }
const LOOTGEO = {};
function lootMesh(k) {
  if (WEAPONS[k]) { const m = new THREE.Mesh(gunGeo(k), MATS.gun); m.rotation.set(0, 0, Math.PI / 2); return m; }
  const I = ITEMS[k];
  if (!LOOTGEO[k]) {
    const c = I.col, p = [];
    if (I.cat === 'ammo') p.push(P(GEO.box, 0, 0.08, 0, 0.26, 0.16, 0.18, c), P(GEO.box, 0, 0.165, 0, 0.27, 0.01, 0.19, '#333'));
    else if (I.cat === 'heal') p.push(P(GEO.box, 0, 0.06, 0, 0.3, 0.12, 0.2, c), P(GEO.box, 0, 0.125, 0, 0.12, 0.01, 0.04, '#e33'), P(GEO.box, 0, 0.125, 0, 0.04, 0.01, 0.12, '#e33'));
    else if (I.cat === 'vest') p.push(P(GEO.box, 0, 0.06, 0, 0.45, 0.12, 0.38, c), P(GEO.box, 0, 0.13, 0.1, 0.3, 0.04, 0.12, '#333'));
    else if (I.cat === 'helm') p.push(P(GEO.hemi, 0, 0, 0, 0.32, 0.3, 0.34, c));
    else if (I.cat === 'bag') p.push(P(GEO.box, 0, 0.15, 0, 0.38, 0.3, 0.22, c), P(GEO.box, 0, 0.1, 0.13, 0.3, 0.14, 0.05, '#333'));
    else if (I.cat === 'throw') p.push(P(GEO.sph, 0, 0.08, 0, 0.14, 0.16, 0.14, c), P(GEO.box, 0, 0.17, 0, 0.03, 0.04, 0.03, '#888'));
    else p.push(P(GEO.cyl, 0, 0.06, 0, 0.1, 0.22, 0.1, c, Math.PI / 2), P(GEO.box, 0, 0.02, 0, 0.12, 0.04, 0.1, '#222'));
    LOOTGEO[k] = merge(p, 4);
  }
  return new THREE.Mesh(LOOTGEO[k], MATS.gun);
}
