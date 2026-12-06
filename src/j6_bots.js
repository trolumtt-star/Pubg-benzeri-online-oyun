// ================== BOT YAPAY ZEKASI ==================
const WRANK = { sn: 5, ar: 4, dmr: 4, smg: 3, sg: 2, pis: 1 };
function rebuildCGrid() { M.cgrid.clear(); for (const c of M.chars) if (c.alive && c.state === 'ground') { const k = ck(Math.floor(c.x / 50), Math.floor(c.z / 50)); let l = M.cgrid.get(k); if (!l) M.cgrid.set(k, l = []); l.push(c); } }
function charsNear(x, z, r) {
  const out = [], n = Math.ceil(r / 50), cx = Math.floor(x / 50), cz = Math.floor(z / 50);
  for (let i = -n; i <= n; i++) for (let j = -n; j <= n; j++) { const l = M.cgrid.get(ck(cx + i, cz + j)); if (l) for (const c of l) out.push(c); }
  return out;
}
function losTo(a, o) {
  if (smokeBlocks(a.x, a.z, o.x, o.z)) return false;
  return segWorld(a.x, a.y + eyeH(a), a.z, o.x, o.y + (o.stance === 2 ? 0.3 : o.stance === 1 ? 0.9 : 1.3), o.z) < 0;
}
function initBot(c, diff) {
  const P = DIFF[diff];
  c.bot = { diff, P, path: [], goal: null, tgt: null, react: 0, seenT: 0, lx: 0, lz: 0, los: false, scanT: rnd(0, 0.4), burst: rndi(P.burst[0], P.burst[1]), pauseT: 0, strafe: 1, strafeT: 0, alert: 0, lookX: 0, lookZ: 0, inv: null, visited: new Set(), stuckT: 0, px: 0, pz: 0, thinkT: rnd(0, 1), campT: 0, late: Math.random() < P.late, lateT: 0, nadeCD: 0, acc: 0, land: null, jumpD: 0 };
}
function chooseLanding(c) {
  const r = Math.random(); let x, z;
  if (r < 0.35) { const tot = TOWNS.reduce((s, t) => s + t.n, 0); let k = Math.random() * tot, T = TOWNS[0]; for (const t of TOWNS) { k -= t.n; if (k <= 0) { T = t; break; } } const a = rnd(0, 6.28), d = Math.sqrt(Math.random()) * T.r * 0.8; x = T.x + Math.cos(a) * d; z = T.z + Math.sin(a) * d; }
  else if (r < 0.72) { const b = pick(BUILD); x = b.x + rnd(-8, 8); z = b.z + rnd(-8, 8); }
  else { for (let i = 0; i < 30; i++) { x = rnd(-HALF * 0.7, HALF * 0.7); z = rnd(-HALF * 0.7, HALF * 0.7); if (groundH(x, z) > 2) break; } }
  c.bot.land = { x, z }; c.bot.jumpD = clamp(planeParamFor(x, z) - rnd(60, 260), 60, M.plane.len - 80);
}
function botSetTarget(c, t) { const b = c.bot; b.tgt = t; b.react = rnd(b.P.react[0], b.P.react[1]) * (t.isPlayer ? 1 : 1.8); b.seenT = M.t; b.lx = t.x; b.lz = t.z; b.los = true; if (c.healT > 0) { c.healT = 0; c.healK = null; } }
function armed(c) { return c.inv.w.some(w => !!w); }
function botScan(c) {
  const b = c.bot, P = b.P; let best = null, bd = 1e9;
  if (!armed(c)) { b.tgt = null; return; }
  const R = c.far ? Math.min(P.range, 60) : P.range;
  for (const o of charsNear(c.x, c.z, R)) {
    if (o === c || !o.alive || o.state !== 'ground') continue;
    const d = dist2(c.x, c.z, o.x, o.z); if (d > R * (o.stance === 2 ? 0.55 : o.stance === 1 ? 0.85 : 1)) continue;
    if (b.alert <= 0 && d > 10) { const a = angWrap(Math.atan2(o.x - c.x, o.z - c.z) - c.yaw); if (Math.abs(a) > 1.25) continue; }
    if (d < bd && losTo(c, o)) { bd = d; best = o; }
  }
  if (best && best !== b.tgt && (!b.tgt || !b.los || bd < dist2(c.x, c.z, b.tgt.x, b.tgt.z) * 0.6)) botSetTarget(c, best);
  if (b.tgt) { if (!b.tgt.alive) { const t = b.tgt; b.tgt = null; botAfterKill(c, t); } else { b.los = losTo(c, b.tgt); if (b.los) { b.seenT = M.t; b.lx = b.tgt.x; b.lz = b.tgt.z; } } }
}
function botAfterKill(c, t) {
  for (const L of lootNear(t.x, t.z, 3)) if (L.box && dist2(c.x, c.z, L.x, L.z) < 40 && needsLoot(c, true)) { c.bot.path = [{ x: L.x, z: L.z, box: L.id }]; c.bot.goal = { box: true }; return; }
}
function needsLoot(c, any) {
  const w0 = c.inv.w[0], w1 = c.inv.w[1]; if (!w0 && !w1) return true;
  const am = (w0 ? c.inv.ammo[WEAPONS[w0.key].ammo] : 0) + (w1 ? c.inv.ammo[WEAPONS[w1.key].ammo] : 0);
  return !c.inv.vest || !c.inv.helmet || (c.inv.it.bandage + c.inv.it.firstaid * 3) < 4 || (any && (!w0 || !w1));
}
function botTake(c, L) {
  if (WEAPONS[L.k]) {
    const W = WEAPONS[L.k];
    if (W.slot === 'pistol') return c.inv.w[2] ? false : takeItem(c, L) === true;
    if (!c.inv.w[0] || !c.inv.w[1]) return takeItem(c, L) === true;
    const worst = WRANK[WEAPONS[c.inv.w[0].key].t] <= WRANK[WEAPONS[c.inv.w[1].key].t] ? 0 : 1;
    if (WRANK[W.t] > WRANK[WEAPONS[c.inv.w[worst].key].t] || WEAPONS[L.k].drop) { c.inv.cur = worst; return takeItem(c, L, true) === true; }
    return false;
  }
  const I = ITEMS[L.k];
  if (I.cat === 'ammo') { const has = c.inv.w.some(w => w && WEAPONS[w.key].ammo === I.ammo); if (!has && invWeight(c) > invCap(c) * 0.5) return false; }
  const r = takeItem(c, L); return r === true;
}
function botLootAt(c, x, z) {
  for (const L of lootNear(x, z, 2.2)) {
    if (L.box) { for (let i = L.items.length - 1; i >= 0; i--) { const it = L.items[i]; if (botTake(c, it)) { L.items.splice(i, 1); if (NET.match) NET.send({ t: 'boxtake', id: L.id, i }); } } if (!L.items.length) removeLoot(L, true); continue; }
    if (botTake(c, L)) removeLoot(L); else lootTaken(L);
  }
  botEquipBest(c);
}
function botEquipBest(c) {
  let best = -1, br = -1;
  c.inv.w.forEach((w, i) => { if (!w) return; const r = WRANK[WEAPONS[w.key].t]; if (r > br) { br = r; best = i; } });
  if (best !== c.inv.cur) { c.inv.cur = best; setGear(c); }
}
function randIn(cx, cz, r) { for (let i = 0; i < 25; i++) { const a = rnd(0, 6.28), d = Math.sqrt(Math.random()) * r, x = cx + Math.cos(a) * d, z = cz + Math.sin(a) * d; if (groundH(x, z) > 1) return { x, z }; } return { x: cx, z: cz }; }
function bPath(b) {
  const d = b.door, out = { x: d.x + d.nx * 1.8, z: d.z + d.nz * 1.8 }, inn = { x: d.x - d.nx * 1.4, z: d.z - d.nz * 1.4 };
  return [out, inn, ...b.spots.filter(s => !s.up).map(s => ({ x: s.x, z: s.z, loot: true })), inn, out];
}
function botThink(c) {
  const b = c.bot, P = b.P, z = M.zone;
  if (b.tgt) return;
  if (c.hp < 72 && c.healT <= 0 && Math.random() < P.heal && startHeal(c)) return;
  if (c.boost < 30 && c.inv.it.energy && Math.random() < 0.3 && startHeal(c, 'energy')) return;
  const dc = dist2(c.x, c.z, z.cx, z.cz), dn = dist2(c.x, c.z, z.nx, z.nz);
  const urgent = dc > z.r - 8 || (dn > z.nr * 0.92 && (z.shrink || z.t < 45 * M.zk));
  if (b.late) { if (dc > z.r) { b.lateT += 1; if (b.lateT > 15) b.late = false; } }
  if (urgent && !b.late) { if (!b.goal || !b.goal.zone || !b.path.length) { const p = randIn(z.nx, z.nz, z.nr * 0.55); b.goal = { zone: true }; b.path = [p]; b.campT = 0; } return; }
  if (b.campT > 0) return;
  if (b.path.length) return;
  b.goal = null;
  if (b.inv && b.inv.t > 0) { b.path = [{ x: b.inv.x + rnd(-8, 8), z: b.inv.z + rnd(-8, 8) }]; b.inv = null; return; }
  if (needsLoot(c) && z.ph < 3) {
    let bb = null, bd = 160;
    for (const B of BUILD) { if (b.visited.has(B.id)) continue; const d = dist2(c.x, c.z, B.x, B.z); if (d < bd && dist2(B.x, B.z, z.nx, z.nz) < z.nr + 60) { bd = d; bb = B; } }
    if (bb) { b.visited.add(bb.id); b.goal = { bld: bb.id }; b.path = bPath(bb); return; }
  }
  if (P !== DIFF.easy && Math.random() < 0.3) {
    let bb = null; for (let i = 0; i < 12; i++) { const B = pick(BUILD); if (dist2(B.x, B.z, z.nx, z.nz) < z.nr * 0.7 && dist2(B.x, B.z, c.x, c.z) < 250) { bb = B; break; } }
    if (bb) { const p = bPath(bb); b.path = [p[0], p[1], { x: bb.spots[0].x, z: bb.spots[0].z, camp: true }]; b.goal = { camp: true }; return; }
  }
  const p = randIn(lerp(c.x, z.nx, 0.5), lerp(c.z, z.nz, 0.5), Math.max(30, z.nr * 0.5)); b.path = [p]; b.goal = { roam: true };
}
function botShoot(c, t, n) {
  const b = c.bot, P = b.P, w = curWeapon(c), W = WEAPONS[w.key];
  const d = Math.max(1, Math.hypot(t.x - c.x, t.y - c.y, t.z - c.z));
  let tot = 0, head = false;
  for (let s = 0; s < n && w.mag > 0; s++) {
    w.mag--; c.lastShot = M.t;
    let spr = P.spr * (W.t === 'sn' || W.t === 'dmr' ? 0.55 : 1) * (c.moveSpeed > 1 ? 1.5 : 1) * (c.stance === 1 ? 0.85 : 1) * (w.att.grip ? 0.85 : 1);
    spr += Math.min(3, (t.moveSpeed || 0) * 0.18) + (t.inCar ? 1.5 : 0); if (d > P.range * 0.7) spr *= 1.6; if (d > W.range) spr *= 2;
    const rT = t.stance === 2 ? 0.22 : t.stance === 1 ? 0.32 : 0.38, ang = Math.atan(rT / d) * 57.3;
    const pel = W.pel || 1; let hits = 0;
    for (let p = 0; p < pel; p++) { const err = Math.abs(gauss()) * (W.pel ? spr + W.spr : spr); if (err < ang) { hits++; if (Math.random() < P.hs * (W.pel ? 0.3 : 1)) head = true; } }
    if (hits) { let dm = W.dmg * hits * (head ? (W.t === 'sn' ? 2.5 : 2.1) : 1); if (W.t === 'sg') dm *= Math.max(0.15, 1 - Math.max(0, d - 12) / 35); tot += dm; }
  }
  const cam = camera.position, dc = dist2(c.x, c.z, cam.x, cam.z);
  NET.botShot(c, t.x, t.y + 1.1, t.z, tot > 0, w.key);
  if (dc < 260) {
    const ex = c.x + Math.sin(c.yaw) * 0.6, ey = c.y + eyeH(c) - 0.1, ez = c.z + Math.cos(c.yaw) * 0.6;
    FX.tracer(ex, ey, ez, t.x + (tot ? 0 : rnd(-1.5, 1.5)), t.y + 1.1 + (tot ? 0 : rnd(-0.5, 1)), t.z + (tot ? 0 : rnd(-1.5, 1.5)));
    if (dc < 120) FX.muzzle(ex, ey, ez, dc < 50);
    const ang = angWrap(Math.atan2(c.x - cam.x, c.z - cam.z) - (M.me ? M.me.yaw : 0));
    SFX.gun(W.t, clamp(1 - dc / 300, 0, 1) * 0.8, -Math.sin(ang), w.att.sup, dc);
    if (t === M.me && !tot && dc < 120) SFX.whiz();
  }
  noise(c.x, c.z, w.att.sup ? 60 : 170, c, 'gun');
  if (tot > 0 && !(t.isPlayer || t.remote)) tot *= c.far ? 0.035 : 0.11;
  if (tot > 0) damage(t, tot, head, c, w.key, c.x, c.z);
}
function botUpd(c, dt) {
  const b = c.bot, P = b.P;
  if (c.state !== 'ground') {
    if (c.state === 'plane') return;
    let ix = 0, iz = 0, dv = 0; if (b.land) { const dx = b.land.x - c.x, dz = b.land.z - c.z, d = Math.hypot(dx, dz); if (d > 6) { ix = dx / d; iz = dz / d; c.yaw = Math.atan2(dx, dz); dv = d > 200 ? 1 : 0; } }
    updAir(c, dt, ix, iz, dv); if (c.state === 'ground') { b.thinkT = 0; b.px = c.x; b.pz = c.z; } return;
  }
  b.alert = Math.max(0, b.alert - dt); b.nadeCD -= dt; if (b.inv) b.inv.t -= dt; if (b.campT > 0) b.campT -= dt;
  updReload(c, dt); updHeal(c, dt);
  b.scanT -= dt; if (b.scanT <= 0) { b.scanT = c.far ? 1 : rnd(0.22, 0.38); botScan(c); }
  b.thinkT -= dt; if (b.thinkT <= 0) { b.thinkT = rnd(0.8, 1.5); botThink(c); }
  let mx = 0, mz = 0, spd = 4.2, faceYaw = null;
  const t = b.tgt;
  if (t && t.alive) {
    const d = dist2(c.x, c.z, t.x, t.z); faceYaw = Math.atan2(t.x - c.x, t.z - c.z);
    c.pitch = Math.atan2(t.y + 1 - (c.y + eyeH(c)), d);
    const w = curWeapon(c);
    if (!w) {
      botEquipBest(c); const w2 = curWeapon(c);
      if (!w2) { mx = -Math.sin(faceYaw); mz = -Math.cos(faceYaw); spd = 6; faceYaw = null; if (d > 60) b.tgt = null; }
    } else if (b.los) {
      if (b.react > 0) b.react -= dt;
      const W = WEAPONS[w.key];
      if (w.mag <= 0) startReload(c);
      else if (c.reloadT <= 0 && c.healT <= 0 && b.react <= 0 && Math.abs(angWrap(faceYaw - c.yaw)) < 0.12 && d < W.range * 1.4) {
        if (b.pauseT > 0) b.pauseT -= dt;
        else if (M.t - c.lastShot >= W.iv) {
          const n = c.far ? Math.min(b.burst, Math.max(1, Math.floor(dt / W.iv))) : 1;
          botShoot(c, t, n); b.burst -= n;
          if (b.burst <= 0) { b.burst = rndi(P.burst[0], P.burst[1]); b.pauseT = rnd(P.pause[0], P.pause[1]) * (d > 80 ? 2 : 1) * (W.bolt ? 0.3 : 1); }
        }
      }
      if (P.strafe > 0 && d < 120) {
        b.strafeT -= dt; if (b.strafeT <= 0) { b.strafeT = rnd(0.5, 1.4); b.strafe = Math.random() < 0.5 ? -1 : 1; if (P === DIFF.pro && Math.random() < 0.15) c.stance = 1; else if (c.stance === 1 && Math.random() < 0.5) c.stance = 0; }
        const rx = -Math.cos(faceYaw), rz = Math.sin(faceYaw); mx = rx * b.strafe * P.strafe; mz = rz * b.strafe * P.strafe; spd = 3.6;
      } else if (P === DIFF.easy && d > 25) { mx = Math.sin(faceYaw) * 0.6; mz = Math.cos(faceYaw) * 0.6; spd = 3.5; }
      if (d > W.range * 0.9) { mx = Math.sin(faceYaw); mz = Math.cos(faceYaw); spd = 5; }
      if (P === DIFF.pro && d > 70 && c.moveSpeed < 0.5 && Math.random() < dt * 0.4) c.stance = 1;
    } else {
      const since = M.t - b.seenT;
      if (since > (P === DIFF.pro ? 12 : 7)) { b.tgt = null; c.stance = 0; }
      else if (since > 1.2 && P !== DIFF.easy) {
        if (P === DIFF.pro && b.nadeCD <= 0 && c.inv.it.frag > 0 && d < 34 && d > 8 && Math.random() < 0.35) { const yy = Math.atan2(b.lx - c.x, b.lz - c.z); throwNade(c, 'frag', yy, clamp(d / 70, 0.05, 0.5)); b.nadeCD = 10; }
        else { const ang = faceYaw + (P === DIFF.pro ? b.strafe * 0.7 : 0); const tx = b.lx - Math.sin(ang) * 6, tz = b.lz - Math.cos(ang) * 6, dx = tx - c.x, dz = tz - c.z, dd = Math.hypot(dx, dz) || 1; mx = dx / dd; mz = dz / dd; spd = 4.6; faceYaw = Math.atan2(b.lx - c.x, b.lz - c.z); c.stance = 0; }
      }
    }
  } else if (c.healT > 0) { c.stance = 1; }
  else if (b.path.length) {
    const p = b.path[0], dx = p.x - c.x, dz = p.z - c.z, d = Math.hypot(dx, dz);
    if (d < (p.loot || p.box ? 0.9 : 1.4)) {
      if (p.loot) botLootAt(c, p.x, p.z);
      if (p.box) { const L = M.loot.get(p.box); if (L) botLootAt(c, L.x, L.z); }
      if (p.camp) b.campT = rnd(20, 45);
      if (b.goal && b.goal.drop && b.goal.drop.box) botLootAt(c, b.goal.drop.x, b.goal.drop.z);
      b.path.shift();
    } else { mx = dx / d; mz = dz / d; spd = (b.goal && b.goal.zone) || d > 60 ? 6 : 4.4; c.stance = 0; }
  } else if (b.alert > 0) faceYaw = Math.atan2(b.lookX - c.x, b.lookZ - c.z);
  else if (b.campT > 0 && Math.random() < dt * 0.5) faceYaw = c.yaw + rnd(-1.5, 1.5);
  // dönüş
  const want = faceYaw != null ? faceYaw : (mx || mz) ? Math.atan2(mx, mz) : c.yaw;
  const da = angWrap(want - c.yaw), tr = (t ? P.turn : 6) * dt; c.yaw += clamp(da, -tr, tr);
  // hareket
  if (c.stance === 1) spd = Math.min(spd, 2.4); if (c.reloadT > 0 || c.healT > 0) spd = Math.min(spd, 2.2);
  if (c.healT > 0) { mx = 0; mz = 0; } if (c.swim) spd = Math.min(spd, 2.6);
  const ox = c.x, oz = c.z; let nx = c.x + mx * spd * dt, nz = c.z + mz * spd * dt;
  c.x = nx; c.z = nz;
  if (!c.far) { c.hitWall = false; collide(c, 0.35); }
  groundY(c, dt);
  c.moveSpeed = Math.hypot(c.x - ox, c.z - oz) / Math.max(dt, 1e-4);
  // takılma
  b.stuckT += dt; if (b.stuckT > 1.5) { const mv = dist2(c.x, c.z, b.px, b.pz); if (mv < 0.5 && b.path.length && !t) { const p = b.path[0]; if (b.stuckN > 1) { b.path.shift(); b.stuckN = 0; } else { b.stuckN = (b.stuckN || 0) + 1; const a = Math.atan2(p.x - c.x, p.z - c.z) + (Math.random() < 0.5 ? 1.6 : -1.6); b.path.unshift({ x: c.x + Math.sin(a) * 4, z: c.z + Math.cos(a) * 4 }); } } b.stuckT = 0; b.px = c.x; b.pz = c.z; }
}
function groundY(c, dt) {
  const fl = floorAt(c.x, c.z, c.y + 0.5);
  if (fl < -1.2) { c.y = -1.2; c.vy = 0; c.swim = true; return; } c.swim = false;
  if (c.y > fl + 0.05 && fl - c.y < 0.6) { c.vy -= 18 * dt; c.y += c.vy * dt; if (c.y <= fl) { if (c.vy < -12) damage(c, (-c.vy - 12) * 6, false, null, 'fall'); c.y = fl; c.vy = 0; } }
  else { c.y = fl; c.vy = 0; }
}
// şarjör / iyileşme (botlar ve oyuncu ortak)
function startReload(c) {
  const w = curWeapon(c); if (!w || c.reloadT > 0) return false; const W = WEAPONS[w.key];
  if (w.mag >= magCap(w) || (!c.bot && c.inv.ammo[W.ammo] <= 0)) return false;
  c.reloadT = W.rel * (c.isPlayer ? 1 : 1.1); if (c.isPlayer && CHEAT.active('fastReload')) c.reloadT = 0.12; if (c.healT > 0) { c.healT = 0; c.healK = null; } if (c.isPlayer) SFX.reload(W.rel); return true;
}
function updReload(c, dt) {
  if (c.reloadT <= 0) return; c.reloadT -= dt;
  if (c.reloadT <= 0) { const w = curWeapon(c); if (!w) return; const W = WEAPONS[w.key], need = magCap(w) - w.mag; if (c.bot) { w.mag += need; return; } const take = Math.min(need, c.inv.ammo[W.ammo]); w.mag += take; c.inv.ammo[W.ammo] -= take; }
}
function startHeal(c, k) {
  if (c.healT > 0 || c.inCar) return false;
  if (!k) { if (c.hp < 45 && c.inv.it.medkit) k = 'medkit'; else if (c.hp < 70 && c.inv.it.firstaid) k = 'firstaid'; else if (c.hp < 75 && c.inv.it.bandage) k = 'bandage'; else if (c.inv.it.energy && c.boost < 70) k = 'energy'; else if (c.hp < 100 && c.inv.it.medkit) k = 'medkit'; }
  if (!k || !c.inv.it[k]) return false; const I = ITEMS[k];
  if (I.to && c.hp >= I.to) return false;
  c.healK = k; c.healT = I.t; c.healTot = I.t; if (c.isPlayer && CHEAT.active('instaHeal')) { c.healT = c.healTot = 0.15; } c.reloadT = 0; return true;
}
function updHeal(c, dt) {
  if (c.healT <= 0) { c.healK = null; return; }
  c.healT -= dt;
  if (c.healT <= 0 && c.healK) {
    const k = c.healK, I = ITEMS[k]; c.inv.it[k]--; c.healK = null;
    if (k === 'energy') c.boost = Math.min(100, c.boost + I.boost);
    else if (k === 'bandage') c.hp = Math.min(75, c.hp + 10);
    else c.hp = Math.min(100, Math.max(c.hp, I.to));
  }
}
function updBoost(c, dt) { if (c.boost > 0) { c.boost = Math.max(0, c.boost - dt * 1.1); c.hp = Math.min(100, c.hp + dt * (c.boost > 60 ? 0.8 : c.boost > 20 ? 0.5 : 0.25)); } }
