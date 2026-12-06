// ================== MAÇ DURUMU ==================
const M = { on: false, paused: false, t: 0, chars: [], me: null, alive: 0, bullets: [], nades: [], smokes: [], fx: [], loot: new Map(), lgrid: new Map(), lid: 1, cars: [], drops: [], cgrid: new Map(), cgT: 0, zone: null, plane: null, group: null, spec: null, ended: false, marker: null, cosm: {}, stats: null };
const ZPH = [[120, 90, 0.52, 1], [75, 70, 0.58, 2], [60, 60, 0.58, 4], [50, 50, 0.55, 6], [40, 40, 0.5, 9], [30, 30, 0.45, 12], [25, 30, 0, 15]];
const DIFF = {
  easy: { react: [0.8, 1.4], spr: 7, hs: 0.05, range: 110, turn: 2.6, strafe: 0, burst: [8, 14], pause: [0.5, 1.1], heal: 0.4, late: 0.25 },
  normal: { react: [0.45, 0.8], spr: 3.2, hs: 0.12, range: 180, turn: 4.2, strafe: 0.5, burst: [4, 8], pause: [0.25, 0.6], heal: 0.85, late: 0.05 },
  pro: { react: [0.18, 0.32], spr: 1.35, hs: 0.26, range: 260, turn: 7.5, strafe: 1, burst: [3, 6], pause: [0.15, 0.35], heal: 1, late: 0 }
};
const curWeapon = c => c.inv.cur >= 0 ? c.inv.w[c.inv.cur] : null;
const eyeH = c => c.stance === 2 ? 0.35 : c.stance === 1 ? 1.15 : 1.62;
function newInv() { return { w: [null, null, null], cur: -1, ammo: { '556': 0, '762': 0, '9': 0, '12': 0 }, it: { bandage: 0, firstaid: 0, medkit: 0, energy: 0, frag: 0, smoke: 0 }, vest: 0, helmet: 0, bag: 0 }; }
function invWeight(c) { let s = 0; for (const a in c.inv.ammo) s += c.inv.ammo[a] * ITEMS['a' + a].w; for (const k in c.inv.it) s += c.inv.it[k] * ITEMS[k].w; return s; }
const invCap = c => BAGCAP[c.inv.bag];
const newW = (key, full) => ({ key, mag: full ? WEAPONS[key].mag : 0, att: { scope: null, ext: false, sup: false, grip: false }, mode: WEAPONS[key].modes[0] });
const magCap = w => w.att.ext ? WEAPONS[w.key].ext : WEAPONS[w.key].mag;

function makeCharacter(isPlayer, look, name) {
  const c = { id: M.chars.length, isPlayer, name, x: 0, y: PLANE_H, z: 0, vy: 0, yaw: 0, pitch: 0, hp: 100, boost: 0, alive: true, state: 'plane', stance: 0, lean: 0, inv: newInv(), kills: 0, dmg: 0, look, model: makeChar(look), moveSpeed: 0, lastShot: -9, reloadT: 0, healT: 0, healK: null, inCar: null, far: false, bot: null, chute: null, survived: 0, emote: 0, recoil: 0, swim: false };
  M.group.add(c.model.G); M.chars.push(c); return c;
}
// ---------- loot ----------
function addLoot(k, qty, x, z, y, w, id) {
  id = id || ('L' + M.lid++); const mesh = lootMesh(k); const L = { id, k, qty, x, y: y != null ? y : floorAt(x, z, 999), z, w: w || null, mesh };
  mesh.position.set(x, L.y + 0.02, z); mesh.rotation.y = Math.random() * 6.28; mesh.visible = false; M.group.add(mesh);
  M.loot.set(id, L); gridAdd(M.lgrid, 20, x, x, z, z, id); return L;
}
function removeLoot(L, silent) { if (!silent && NET.match) NET.send({ t: 'lootrm', id: L.id }); M.loot.delete(L.id); M.group.remove(L.mesh); const l = cellList(M.lgrid, L.x, L.z, 20); const i = l.indexOf(L.id); if (i >= 0) l.splice(i, 1); }
function lootNear(x, z, r) { const out = []; for (let ox = -1; ox <= 1; ox++) for (let oz = -1; oz <= 1; oz++) for (const id of cellList(M.lgrid, x + ox * 20, z + oz * 20, 20)) { const L = M.loot.get(id); if (L && dist2(x, z, L.x, L.z) < r) out.push(L); } return out; }
function spawnLoot() {
  const R = M.rng, rr = (a, b) => a + R() * (b - a);
  for (const b of BUILD) for (const s of b.spots) {
    if (R() > 0.95) continue;
    const n = 1 + (R() < 0.5 ? 1 : 0) + (R() < 0.15 ? 1 : 0);
    for (let i = 0; i < n; i++) {
      const cat = wpick(LOOT.cats, R), x = s.x + rr(-0.6, 0.6), z = s.z + rr(-0.6, 0.6), by = s.y != null ? s.y : b.y;
      if (cat === 'weapon') { const k = wpick(b.mil ? LOOT.weaponMil : LOOT.weapon, R); addLoot(k, 1, x, z, by, newW(k, false)); addLoot('a' + WEAPONS[k].ammo, ITEMS['a' + WEAPONS[k].ammo].qty, x + 0.5, z + 0.3, by); }
      else if (cat === 'ammo') { const a = ['a556', 'a556', 'a762', 'a762', 'a9', 'a12'][Math.floor(R() * 6)]; addLoot(a, ITEMS[a].qty, x, z, by); }
      else if (cat === 'gear') addLoot(wpick(b.mil ? LOOT.gearMil : LOOT.gear, R), 1, x, z, by);
      else { const k = wpick(LOOT[cat], R); addLoot(k, ITEMS[k].qty || 1, x, z, by); }
    }
  }
}
function dropLoot(c, k, qty, w) {
  const id = 'D' + (NET.id || 0) + '_' + (NET.did++), x = c.x + rnd(-0.8, 0.8), z = c.z + rnd(-0.8, 0.8), L = addLoot(k, qty, x, z, null, w, id);
  if (NET.match && (c === M.me || (c.bot && NET.isHost))) NET.send({ t: 'drop', id, k, q: qty, x, z, y: L.y, w: w || null });
}
function lootTaken(L) { if (L.qty <= 0 || M.loot.get(L.id) !== L) return; if (NET.match) NET.send({ t: 'lootq', id: L.id, q: L.qty }); }
// eşya alma. ret: true alındı / string sebep
function takeItem(c, L, force) {
  const k = L.k;
  if (WEAPONS[k]) {
    const W = WEAPONS[k], w = L.w || newW(k, true);
    if (W.slot === 'pistol') { if (c.inv.w[2] && !force) return 'Tabancan var'; if (c.inv.w[2]) dropLoot(c, c.inv.w[2].key, 1, c.inv.w[2]); c.inv.w[2] = w; if (c.inv.cur < 0) c.inv.cur = 2; }
    else {
      let s = !c.inv.w[0] ? 0 : !c.inv.w[1] ? 1 : -1;
      if (s < 0) { if (!force) return 'Silah yuvaları dolu'; s = c.inv.cur === 1 ? 1 : 0; dropLoot(c, c.inv.w[s].key, 1, c.inv.w[s]); }
      c.inv.w[s] = w; if (c.inv.cur < 0 || c.inv.cur === 2 || force) c.inv.cur = s;
    }
    setGear(c); return true;
  }
  const I = ITEMS[k];
  if (I.cat === 'ammo' || I.cat === 'heal' || I.cat === 'throw') {
    const free = invCap(c) - invWeight(c), can = Math.min(L.qty, Math.floor(free / I.w + 1e-6));
    if (can <= 0) return 'Çanta dolu';
    if (I.cat === 'ammo') c.inv.ammo[I.ammo] += can; else c.inv.it[k] += can;
    L.qty -= can; return L.qty <= 0 ? true : 'part';
  }
  if (I.cat === 'vest' || I.cat === 'helm' || I.cat === 'bag') {
    const slot = I.cat === 'vest' ? 'vest' : I.cat === 'helm' ? 'helmet' : 'bag', cur = c.inv[slot];
    if (I.lv <= cur && !force) return 'Daha iyisi var';
    if (cur) dropLoot(c, (I.cat === 'helm' ? 'helm' : I.cat) + cur, 1);
    c.inv[slot] = I.lv; setGear(c); return true;
  }
  // eklenti
  const ok = w => w && (I.cat === 'scope' ? (WEAPONS[w.key].t !== 'sg' || k === 'reddot') && (WEAPONS[w.key].t !== 'pis' || k === 'reddot') : k === 'grip' ? WEAPONS[w.key].t !== 'pis' : true);
  const prefer = [curWeapon(c), c.inv.w[0], c.inv.w[1], c.inv.w[2]];
  for (const w of prefer) {
    if (!ok(w)) continue;
    if (I.cat === 'scope') { if (w.att.scope && !force) continue; if (w.att.scope) dropLoot(c, w.att.scope, 1); w.att.scope = k; }
    else { if (w.att[k]) continue; w.att[k] = true; }
    setGear(c); return true;
  }
  return 'Uygun silah yok';
}
function boxItems(c) {
  const items = [];
  c.inv.w.forEach(w => w && items.push({ k: w.key, qty: 1, w }));
  for (const a in c.inv.ammo) if (c.inv.ammo[a] > 0) items.push({ k: 'a' + a, qty: c.inv.ammo[a] });
  for (const k in c.inv.it) if (c.inv.it[k] > 0) items.push({ k, qty: c.inv.it[k] });
  if (c.inv.vest) items.push({ k: 'vest' + c.inv.vest, qty: 1 }); if (c.inv.helmet) items.push({ k: 'helm' + c.inv.helmet, qty: 1 }); if (c.inv.bag) items.push({ k: 'bag' + c.inv.bag, qty: 1 });
  return items;
}
function deathBox(c, items) {
  items = items || boxItems(c);
  if (!items.length) return;
  const b = { box: true, id: 'B' + c.id, k: 'box', name: c.name, items, x: c.x, z: c.z, y: floorAt(c.x, c.z, c.y + 0.5), mesh: makeCrate('#6a5030', 0.55) };
  b.mesh.position.set(b.x, b.y, b.z); M.group.add(b.mesh); M.loot.set(b.id, b); gridAdd(M.lgrid, 20, b.x, b.x, b.z, b.z, b.id);
}
function takeFromBox(c, box, idx, force) {
  const it = box.items[idx]; if (!it) return 'Yok';
  const r = takeItem(c, it, force);
  if (r === true) { box.items.splice(idx, 1); if (NET.match) NET.send({ t: 'boxtake', id: box.id, i: idx }); }
  if (!box.items.length) removeLoot(box, true);
  return r;
}

// ---------- hasar / ölüm ----------
function damage(t, raw, head, a, wname, fromX, fromZ, fromNet) {
  if (!t.alive || raw <= 0) return;
  if (t === M.me && (CHEAT.active('god') || wname === 'zone' && CHEAT.active('noZone') || wname === 'fall' && (CHEAT.active('noFall') || CHEAT.active('fly')))) return;
  if (a && a !== t && sameTeam(a, t) && wname !== 'zone' && wname !== 'fall') return;
  if (NET.match && !fromNet && (t.remote || t.puppet)) { if (a && a !== t && (a === M.me || (a.bot && NET.isHost))) { NET.hit(t, raw, head, a, wname); if (a === M.me) { HUD.hitmark(false, head); SFX.hit(head); } } return; }
  let d = raw;
  if (head && t.inv.helmet) d *= 1 - ARMOR[t.inv.helmet]; else if (!head && t.inv.vest && wname !== 'zone') d *= 1 - ARMOR[t.inv.vest];
  const before = t.hp; t.hp -= d; if (t.healT > 0) { t.healT = 0; t.healK = null; }
  if (a && a !== t) a.dmg += Math.min(d, before);
  if (t.isPlayer && fromX != null) HUD.hurt(fromX, fromZ);
  if (a && a.isPlayer && t !== a) { HUD.hitmark(t.hp <= 0, head); SFX.hit(head); if (S.dmgNum) dmgNum(t, d, head); }
  if (t.bot && a && a !== t && t.bot.tgt !== a && a.alive) { t.bot.alert = 3; t.bot.lookX = a.x; t.bot.lookZ = a.z; if (!t.bot.tgt || Math.random() < 0.6) botSetTarget(t, a); }
  if (t.hp <= 0) { if (canKnock(t)) knock(t, a, wname); else die(t, a, wname); }
}
function die(c, a, wname, fromNet, netItems) {
  if (!c.alive) return;
  if (NET.match && !fromNet) NET.send({ t: 'die', id: c.id, k: a ? a.id : -1, w: wname, items: boxItems(c) });
  c.alive = false; c.hp = 0; M.alive = M.chars.filter(q => q.alive).length; c.survived = M.t; M.causes[wname] = (M.causes[wname] || 0) + 1; if (c.bot) c.dbg = { w: wname, late: c.bot.late, tgt: !!c.bot.tgt, swim: c.swim, heal: c.healT > 0, goal: c.bot.goal ? Object.keys(c.bot.goal)[0] : null, path: c.bot.path.length, far: c.far, dz: Math.round(dist2(c.x, c.z, M.zone.cx, M.zone.cz) - M.zone.r), ph: M.zone.ph, camp: c.bot.campT > 0, gh: Math.round(groundH(c.x, c.z)) };
  if (c.inCar) { c.inCar.driver = null; c.inCar = null; c.model.G.visible = true; }
  if (c.chute) { M.group.remove(c.chute); c.chute = null; }
  if (a && a !== c) a.kills++;
  const wn = wname === 'bleed' ? 'kan kaybı' : wname === 'left' ? 'oyundan ayrıldı' : wname === 'zone' ? 'mavi alan' : wname === 'fall' ? 'düşme' : wname === 'frag' ? 'el bombası' : wname === 'car' ? 'araç' : WEAPONS[wname] ? WEAPONS[wname].n : '';
  HUD.feed(a && a !== c ? a.name : null, wn, c.name, (a && a.isPlayer) || c.isPlayer);
  if (a && a.isPlayer) { SFX.kill(); HUD.msg(a.kills + ' KILL', c.name + ' elendi'); }
  if (wname !== 'left') deathBox(c, netItems); c.deathT = M.t;
  c.knocked = false;
  if (c.isPlayer) setTimeout(() => endMatch(false, a), 1600);
  else if (M.me && M.me.alive && !M.chars.some(o => o.alive && !sameTeam(o, M.me) && o !== M.me)) setTimeout(() => endMatch(true), 1200);
}

// ---------- mermiler ----------
const SPH = { 0: [[0.3, 0.3], [0.75, 0.3], [1.15, 0.32], [1.45, 0.3]], 1: [[0.25, 0.3], [0.6, 0.32], [0.95, 0.3]] };
function hitChar(c, ax, ay, az, bx, by, bz) {
  let best = 2, head = false;
  const test = (cx, cy, cz, r, h) => { const t = segSphere(ax, ay, az, bx, by, bz, cx, cy, cz, r); if (t >= 0 && t < best) { best = t; head = h; } };
  if (c.stance === 2 && c.state === 'ground') {
    const fx = Math.sin(c.yaw), fz = Math.cos(c.yaw);
    for (const o of [-0.7, -0.25, 0.2]) test(c.x + fx * o, c.y + 0.22, c.z + fz * o, 0.27, false);
    test(c.x + fx * 0.72, c.y + 0.3, c.z + fz * 0.72, 0.17, true);
  } else {
    const k = c.stance === 1 ? 1 : 0, hy = c.stance === 1 ? 1.25 : 1.74;
    for (const s of SPH[k]) test(c.x, c.y + s[0], c.z, s[1], false);
    test(c.x, c.y + hy, c.z, 0.17, true);
  }
  return best <= 1 ? { t: best, head } : null;
}
function segSphere(ax, ay, az, bx, by, bz, cx, cy, cz, r) {
  const dx = bx - ax, dy = by - ay, dz = bz - az, fx = ax - cx, fy = ay - cy, fz = az - cz;
  const a = dx * dx + dy * dy + dz * dz, b = 2 * (fx * dx + fy * dy + fz * dz), c = fx * fx + fy * fy + fz * fz - r * r, D = b * b - 4 * a * c;
  if (D < 0 || a < 1e-9) return -1; const t = (-b - Math.sqrt(D)) / (2 * a); return t >= 0 && t <= 1 ? t : (c < 0 ? 0 : -1);
}
function fireBullet(c, ox, oy, oz, dx, dy, dz, W, wkey, sup) {
  M.bullets.push({ x: ox, y: oy, z: oz, vx: dx * W.spd, vy: dy * W.spd, vz: dz * W.spd, o: c, k: wkey, dmg: W.dmg, life: 1.6, sx: ox, sz: oz, tr: !sup });
}
function updBullets(dt) {
  for (let i = M.bullets.length - 1; i >= 0; i--) {
    const b = M.bullets[i]; b.vy -= 9.8 * dt;
    const nx = b.x + b.vx * dt, ny = b.y + b.vy * dt, nz = b.z + b.vz * dt;
    const tw = b.magic ? -1 : segWorld(b.x, b.y, b.z, nx, ny, nz); let bt = tw >= 0 ? tw : 2, hc = null, hh = false;
    const mx = (b.x + nx) / 2, mz = (b.z + nz) / 2, half = Math.hypot(nx - b.x, nz - b.z) / 2 + 2.5;
    for (const c of M.chars) {
      if (!c.alive || c === b.o || (b.magic ? c !== b.magic : c.state !== 'ground') || Math.abs(c.x - mx) > half || Math.abs(c.z - mz) > half) continue;
      const h = hitChar(c, b.x, b.y, b.z, nx, ny, nz); if (h && h.t < bt) { bt = h.t; hc = c; hh = h.head; }
    }
    if (b.tr && b.o.isPlayer) FX.tracer(b.x, b.y, b.z, nx, ny, nz);
    if (hc) {
      if (b.o === M.me && CHEAT.active('headshot')) hh = true;
      const W = WEAPONS[b.k]; let d = b.dmg * (hh ? (W.t === 'sn' ? 2.5 : 2.1) : 1);
      if (W.t === 'sg') d *= Math.max(0.15, 1 - Math.max(0, dist2(b.sx, b.sz, hc.x, hc.z) - 12) / 35);
      damage(hc, d, hh, b.o, b.k, b.o.x, b.o.z); FX.puff(lerp(b.x, nx, bt), lerp(b.y, ny, bt), lerp(b.z, nz, bt), '#b02020');
      M.bullets.splice(i, 1); continue;
    }
    if (tw >= 0) { FX.puff(lerp(b.x, nx, tw), lerp(b.y, ny, tw), lerp(b.z, nz, tw), '#b8a888'); M.bullets.splice(i, 1); continue; }
    b.x = nx; b.y = ny; b.z = nz; b.life -= dt; if (b.life <= 0 || b.y < -20) M.bullets.splice(i, 1);
  }
}
// ses: botları uyandır, oyuncuya yön göster
function noise(x, z, r, src, kind) {
  for (const c of M.chars) {
    if (!c.alive || c === src) continue;
    const d = dist2(x, z, c.x, c.z); if (d > r) continue;
    if (c.bot && !c.bot.tgt) { c.bot.alert = 2.5; c.bot.lookX = x; c.bot.lookZ = z; if (c.bot.P.react[0] < 0.5 && Math.random() < 0.5 && d < 120 && src) c.bot.inv = { x, z, t: 15 }; }
    if (c.isPlayer && src && !src.isPlayer && kind) HUD.sound(x, z, kind, d / r);
  }
}
// ---------- bombalar ----------
function throwNade(c, kind, yaw, pitch) {
  if (c.inv.it[kind] <= 0) return false; c.inv.it[kind]--;
  const sp = 17, cp = Math.cos(pitch + 0.25), vx = Math.sin(yaw) * cp * sp, vz = Math.cos(yaw) * cp * sp, vy = Math.sin(pitch + 0.25) * sp;
  spawnNade(c, kind, c.x, c.y + eyeH(c), c.z, vx, vy, vz, false);
  if (NET.match) NET.send({ t: 'nade', o: c.id, kind, x: +c.x.toFixed(2), y: +(c.y + eyeH(c)).toFixed(2), z: +c.z.toFixed(2), vx: +vx.toFixed(2), vy: +vy.toFixed(2), vz: +vz.toFixed(2) });
  return true;
}
function spawnNade(c, kind, x, y, z, vx, vy, vz, remote) {
  const mesh = new THREE.Mesh(GEO.sph, mat(ITEMS[kind].col)); mesh.scale.setScalar(0.14); M.group.add(mesh);
  M.nades.push({ kind, o: c, x, y, z, vx, vy, vz, t: kind === 'frag' ? 3.4 : 2, mesh, remote });
}
function updNades(dt) {
  for (let i = M.nades.length - 1; i >= 0; i--) {
    const n = M.nades[i]; n.vy -= 14 * dt;
    const nx = n.x + n.vx * dt, ny = n.y + n.vy * dt, nz = n.z + n.vz * dt;
    const t = segWorld(n.x, n.y, n.z, nx, ny, nz, false), g = floorAt(nx, nz, ny + 0.3);
    if (t >= 0) { n.vx *= -0.35; n.vz *= -0.35; n.vy *= 0.5; }
    else if (ny < g + 0.07) { n.y = g + 0.07; n.vy = Math.abs(n.vy) * 0.3; n.vx *= 0.6; n.vz *= 0.6; n.x = nx; n.z = nz; }
    else { n.x = nx; n.y = ny; n.z = nz; }
    n.mesh.position.set(n.x, n.y, n.z); n.t -= dt;
    if (n.t <= 0) {
      M.group.remove(n.mesh); M.nades.splice(i, 1);
      if (n.kind === 'frag') {
        FX.boom(n.x, n.y, n.z); const dd = M.me ? dist2(n.x, n.z, camera.position.x, camera.position.z) : 999; SFX.boom(clamp(1 - dd / 200, 0, 1), 0); if (dd < 25) HUD.shake = 0.5;
        noise(n.x, n.z, 160, n.o, 'gun');
        if (!n.remote) for (const c of M.chars) { if (!c.alive || c.state !== 'ground') continue; const d = Math.hypot(c.x - n.x, c.y + 0.8 - n.y, c.z - n.z); if (d < 8 && segWorld(n.x, n.y + 0.4, n.z, c.x, c.y + 1, c.z, false) < 0) damage(c, 170 * Math.pow(1 - d / 8, 1.2), false, n.o, 'frag', n.x, n.z); }
      } else { M.smokes.push({ x: n.x, y: n.y, z: n.z, t: 26 }); FX.smoke(n.x, n.y, n.z); }
    }
  }
  for (let i = M.smokes.length - 1; i >= 0; i--) { M.smokes[i].t -= dt; if (M.smokes[i].t <= 0) M.smokes.splice(i, 1); }
}
function smokeBlocks(ax, az, bx, bz) {
  for (const s of M.smokes) { if (s.t > 25) continue; const t = segCyl(ax, az, bx, bz, s.x, s.z, 5); if (t >= 0) return true; } return false;
}

// ---------- efektler ----------
const FX = {
  tr: [],
  init() {
    this.trMat = new THREE.LineBasicMaterial({ color: '#ffe7a0', transparent: true, opacity: 0.9 });
    this.tr = [];
    for (let i = 0; i < 40; i++) { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute([0, 0, 0, 0, 0, 1], 3)); const l = new THREE.Line(g, this.trMat); l.visible = false; l.frustumCulled = false; M.group.add(l); this.tr.push({ l, t: 0 }); }
    this.flash = new THREE.Sprite(new THREE.SpriteMaterial({ map: TEX.flash, blending: THREE.AdditiveBlending, depthWrite: false, transparent: true })); this.flash.visible = false; M.group.add(this.flash);
  },
  tracer(ax, ay, az, bx, by, bz) {
    const s = this.tr.find(q => q.t <= 0) || this.tr[0]; const a = s.l.geometry.attributes.position;
    a.setXYZ(0, ax, ay, az); a.setXYZ(1, bx, by, bz); a.needsUpdate = true; s.l.visible = true; s.t = 0.05;
  },
  muzzle(x, y, z, light) {
    this.flash.position.set(x, y, z); this.flash.scale.setScalar(rnd(0.45, 0.75)); this.flash.material.rotation = rnd(0, 6.28); this.flash.visible = true; this.ft = 0.045;
    if (light && flashLight && !LOWQ()) { flashLight.position.set(x, y + 0.1, z); flashLight.intensity = 40; }
  },
  puff(x, y, z, col, s = 0.35, life = 0.5) {
    const m = new THREE.Sprite(new THREE.SpriteMaterial({ map: TEX.soft, color: col, transparent: true, depthWrite: false, opacity: 0.85 })); m.position.set(x, y, z); m.scale.setScalar(s); M.group.add(m);
    M.fx.push({ m, t: life, life, grow: s * 1.8, rise: life > 2 ? 0.25 : 0.4 });
  },
  boom(x, y, z) { for (let i = 0; i < 4; i++) this.puff(x + rnd(-0.8, 0.8), y + rnd(0.2, 1.2), z + rnd(-0.8, 0.8), '#ffb04a', rnd(2, 3.2), rnd(0.25, 0.45)); for (let i = 0; i < 8; i++) this.puff(x + rnd(-1.5, 1.5), y + rnd(0, 2), z + rnd(-1.5, 1.5), '#5a5048', rnd(2.5, 4), rnd(1.2, 2.2)); if (flashLight) { flashLight.position.set(x, y + 1, z); flashLight.intensity = 400; } },
  smoke(x, y, z) { for (let i = 0; i < 14; i++) this.puff(x + rnd(-3.5, 3.5), y + rnd(0.5, 3.5), z + rnd(-3.5, 3.5), '#e2e6de', rnd(4, 6), 26); },
  upd(dt) {
    for (const s of this.tr) if (s.t > 0) { s.t -= dt; if (s.t <= 0) s.l.visible = false; }
    if (this.ft > 0) { this.ft -= dt; if (this.ft <= 0) this.flash.visible = false; }
    if (flashLight && flashLight.intensity > 0) flashLight.intensity = Math.max(0, flashLight.intensity - dt * 1200);
    for (let i = M.fx.length - 1; i >= 0; i--) {
      const f = M.fx[i]; f.t -= dt; const k = 1 - f.t / f.life; f.m.material.opacity = 0.85 * (1 - k * k); f.m.scale.setScalar(f.grow * (0.55 + Math.min(k * 3, 1) * 0.6)); f.m.position.y += f.rise * dt;
      if (f.t <= 0) { M.group.remove(f.m); f.m.material.dispose(); M.fx.splice(i, 1); }
    }
  }
};

// ---------- bölge ----------
function initZone(zs) {
  const z = { cx: zs ? zs.cx : rnd(-80, 80), cz: zs ? zs.cz : rnd(-80, 80), r: 780, ph: 0, t: ZPH[0][0] * M.zk, shrink: false, dps: 0.6 };
  z.nr = z.r * ZPH[0][2]; nextCenter(z); M.zone = z;
  const m = new THREE.Mesh(new THREE.CylinderGeometry(1, 1, 1, 96, 1, true), new THREE.MeshBasicMaterial({ color: '#3a6bff', transparent: true, opacity: 0.22, side: THREE.DoubleSide, depthWrite: false }));
  m.scale.set(z.r, 600, z.r); m.position.set(z.cx, 200, z.cz); M.group.add(m); z.mesh = m;
}
function nextCenter(z) {
  for (let i = 0; i < 40; i++) { const a = rnd(0, 6.28), d = Math.sqrt(Math.random()) * (z.r - z.nr) * 0.95, x = z.cx + Math.cos(a) * d, zz = z.cz + Math.sin(a) * d; if (groundH(x, zz) > 1 || i === 39) { z.nx = x; z.nz = zz; return; } }
}
function updZone(dt) {
  const z = M.zone, P = ZPH[Math.min(z.ph, ZPH.length - 1)];
  z.t -= dt;
  if (NET.client) { z.dps = z.shrink || z.ph >= ZPH.length ? P[3] : (z.ph > 0 ? ZPH[z.ph - 1][3] : 0.6); }
  else if (z.ph >= ZPH.length) { z.dps = P[3]; }
  else if (!z.shrink) {
    if (z.t <= 10 && z.t + dt > 10) SFX.beep();
    if (z.t <= 0) { z.shrink = true; z.t = P[1] * M.zk; z.sr = z.r; z.sx = z.cx; z.sz = z.cz; z.dps = P[3]; HUD.msg('ALAN DARALIYOR', 'Güvenli bölgeye git'); }
  } else {
    const k = 1 - Math.max(0, z.t) / (P[1] * M.zk); z.r = lerp(z.sr, z.nr, k); z.cx = lerp(z.sx, z.nx, k); z.cz = lerp(z.sz, z.nz, k);
    if (z.t <= 0) {
      z.ph++; z.shrink = false; if (z.ph < ZPH.length) { z.t = ZPH[z.ph][0] * M.zk; z.nr = z.r * ZPH[z.ph][2]; nextCenter(z); if ((z.ph === 1 || z.ph === 3) && !NET.client) airdrop(); }
    }
  }
  z.mesh.scale.set(Math.max(z.r, 0.5), 600, Math.max(z.r, 0.5)); z.mesh.position.set(z.cx, 200, z.cz);
  for (const c of M.chars) if (c.alive && c.state === 'ground' && !c.remote && !c.puppet && dist2(c.x, c.z, z.cx, z.cz) > z.r) damage(c, z.dps * dt, false, null, 'zone');
}
// ---------- hava ikmali ----------
function airdrop() {
  const z = M.zone; let x = z.nx, zz = z.nz;
  for (let i = 0; i < 30; i++) { const a = rnd(0, 6.28), d = rnd(0, z.nr * 0.8); x = z.nx + Math.cos(a) * d; zz = z.nz + Math.sin(a) * d; if (groundH(x, zz) > 1.5 && !buildingAt(x, zz)) break; }
  const wk = pick(['aw', 'mg']), arm = pick(['vest3', 'helm3']);
  if (NET.match) NET.send({ t: 'air', x, z: zz, wk, arm });
  airdropAt(x, zz, wk, arm);
}
function airdropAt(x, zz, wk, arm) {
  const mesh = makeCrate('#b8322a', 1.1), ch = makeChute('#e8452c'); ch.scale.setScalar(0.55); mesh.add(ch); mesh.position.set(x, 300, zz); M.group.add(mesh);
  const d = { x, z: zz, y: 300, mesh, ch, landed: false, wk, arm, n: M.drops.length }; M.drops.push(d);
  HUD.msg('HAVA İKMALİ', 'Haritada kırmızı işaret'); SFX.beep();
  for (const c of M.chars) if (c.bot && c.alive && c.state === 'ground' && dist2(c.x, c.z, x, zz) < 260 && Math.random() < (c.bot.diff === 'pro' ? 0.5 : c.bot.diff === 'normal' ? 0.2 : 0.05)) { c.bot.goal = { x, z: zz, drop: d }; c.bot.path = [{ x, z: zz }]; }
}
function updDrops(dt) {
  for (const d of M.drops) {
    if (d.landed) { if (Math.random() < dt * 6 && d.smokeT > 0) FX.puff(d.x + rnd(-0.4, 0.4), d.y + 1.2, d.z + rnd(-0.4, 0.4), '#e04030', 0.8, 3); d.smokeT -= dt; continue; }
    d.y -= 9 * dt; const g = groundH(d.x, d.z); if (d.y <= g) {
      d.y = g; d.landed = true; d.smokeT = 60; d.mesh.remove(d.ch);
      const wk = d.wk, items = [{ k: wk, qty: 1, w: Object.assign(newW(wk, true), { att: { scope: wk === 'aw' ? 'x8' : 'x4', ext: true, sup: false, grip: false } }) }, { k: 'a762', qty: 60 }, { k: d.arm, qty: 1 }, { k: 'medkit', qty: 1 }, { k: 'energy', qty: 2 }];
      const b = { box: true, id: 'A' + d.n, k: 'box', name: 'Hava ikmali', items, x: d.x, y: d.y, z: d.z, mesh: d.mesh }; M.loot.set(b.id, b); gridAdd(M.lgrid, 20, b.x, b.x, b.z, b.z, b.id); d.box = b;
    }
    d.mesh.position.set(d.x, d.y, d.z);
  }
}
// ---------- uçak ----------
function initPlane(ps) {
  const a = ps ? ps.a : rnd(0, 6.28), off = ps ? ps.off : rnd(-250, 250), dx = Math.cos(a), dz = Math.sin(a);
  const sx = -dx * 950 - dz * off, sz = -dz * 950 + dx * off;
  const mesh = makePlane(); mesh.rotation.y = Math.atan2(dx, dz); M.group.add(mesh);
  M.plane = { sx, sz, dx, dz, d: 0, len: 1900, spd: 62, mesh, x: sx, z: sz };
}
function planeParamFor(x, z) { const p = M.plane; return clamp((x - p.sx) * p.dx + (z - p.sz) * p.dz, 120, p.len - 60); }
function updPlane(dt) {
  const p = M.plane; if (!p) return; p.d += p.spd * dt; p.x = p.sx + p.dx * p.d; p.z = p.sz + p.dz * p.d;
  p.mesh.position.set(p.x, PLANE_H + 6, p.z);
  for (const c of M.chars) {
    if (c.state !== 'plane' || c.remote || c.puppet) continue; c.x = p.x; c.z = p.z; c.y = PLANE_H;
    if (c.bot && p.d >= c.bot.jumpD) jump(c);
    if (p.d >= p.len - 40) jump(c);
  }
  if (p.d > p.len + 400) { M.group.remove(p.mesh); M.plane = null; }
}
function jump(c) {
  c.state = 'fall'; c.vy = -8; c.x += rnd(-6, 6); c.z += rnd(-6, 6); c.yaw = Math.atan2(M.plane.dx, M.plane.dz); c.airYaw = c.yaw; c.hvx = M.plane.dx * 20; c.hvz = M.plane.dz * 20; c.bank = 0; c.model.G.visible = true;
  if (c.isPlayer) { SFX.loop('plane', false); SFX.loop('wind', true, 'wind'); HUD.planeUI(false); }
}
function openChute(c) {
  if (c.state !== 'fall') return; c.state = 'chute';
  c.chute = makeChute(c.isPlayer ? (M.cosm.chute || '#e8e4d8') : pick(['#e8e4d8', '#5a7a4a', '#c9a24a', '#4a6aa0', '#b8322a'])); M.group.add(c.chute);
}
function updAir(c, dt, ix, iz, dive) {
  // ix,iz: istenen yatay yön (dünya, kameraya göre), büyüklük 0..1
  // Fizik: gövde yönü (airYaw) isteğe doğru sınırlı hızla döner, hız o yöne doğru ivmelenir; dönüşte yatış (bank) olur.
  const gh = groundH(c.x, c.z), alt = c.y - Math.max(gh, 0);
  if (c.airYaw == null) c.airYaw = c.yaw;
  c.hvx = c.hvx || 0; c.hvz = c.hvz || 0; c.bank = c.bank || 0;
  const mag = Math.min(1, Math.hypot(ix, iz)), chute = c.state === 'chute';
  let turn = 0;
  if (mag > 0.15) {
    const want = Math.atan2(ix, iz), d = angWrap(want - c.airYaw), maxT = (chute ? 1.5 : 2.6) * dt;
    turn = clamp(d, -maxT, maxT); c.airYaw = angWrap(c.airYaw + turn);
  }
  const fx = Math.sin(c.airYaw), fz = Math.cos(c.airYaw);
  // ileri bileşen: istenen yön gövde yönüne ne kadar yakınsa o kadar hızlan
  const along = mag > 0.15 ? Math.max(0, (ix * fx + iz * fz) / mag) * mag : 0;
  if (!chute) {
    dive = dive || 0;
    const hs = (10 + along * 28) * (1 - dive * 0.25);
    const k = Math.min(1, dt * 1.1); c.hvx = lerp(c.hvx, fx * hs, k); c.hvz = lerp(c.hvz, fz * hs, k);
    c.vy = lerp(c.vy, -(46 + dive * 20 - along * 6), dt * 1.4);
    if (alt < 150) openChute(c);
  } else {
    // kanopi: hep biraz ileri süzülür; ileri basınca hızlanır ve daha hızlı alçalır
    const sp = 5 + along * 11, k = Math.min(1, dt * 0.9);
    c.hvx = lerp(c.hvx, fx * sp, k); c.hvz = lerp(c.hvz, fz * sp, k);
    c.vy = lerp(c.vy, -(5.2 + along * 2.2 + Math.abs(turn / dt || 0) * 0.8), dt * 1.6);
  }
  c.x += c.hvx * dt; c.z += c.hvz * dt; c.y += c.vy * dt;
  // yatış: dönüş hızıyla orantılı, yumuşak
  c.bank = lerp(c.bank, clamp((turn / Math.max(dt, 1e-3)) * (chute ? 0.28 : 0.22), -0.55, 0.55), Math.min(1, dt * 4));
  if (c.chute) {
    const sw = Math.sin(M.t * 1.3 + (c.id || 0)) * 0.04;
    c.chute.position.set(c.x, c.y + 0.4, c.z); c.chute.rotation.set(0, c.airYaw, 0, 'YXZ'); c.chute.rotation.z = -c.bank * 0.8 + sw; c.chute.rotation.x = -along * 0.12;
  }
  c.x = clamp(c.x, -HALF * 1.2, HALF * 1.2); c.z = clamp(c.z, -HALF * 1.2, HALF * 1.2);
  const fl = floorAt(c.x, c.z, c.y);
  if (c.y <= Math.max(fl, -1.2)) {
    c.y = Math.max(fl, -1.2); c.vy = 0; c.state = 'ground'; c.hvx = c.hvz = 0; c.bank = 0; c.airYaw = null; if (c.chute) { M.group.remove(c.chute); c.chute = null; }
    if (c.isPlayer) { SFX.loop('wind', false); HUD.msg('İNİŞ', 'Silah ve zırh topla'); }
  }
}
