// ================== ARKADAŞ ODASI (çok oyunculu) ==================
const WKEYS = Object.keys(WEAPONS), STC = ['plane', 'fall', 'chute', 'ground'];
const NET = {
  ws: null, id: null, code: null, host: null, players: [], meta: {}, inRoom: false, match: false, sendT: 0, snapT: 0, shotBuf: [], did: 0, lastMsg: 0,
  available() { return /^https?:$/.test(location.protocol) && !/claude\.ai|claudeusercontent|anthropic/.test(location.host); },
  get isHost() { return this.inRoom && this.id === this.host; },
  get client() { return this.match && !this.isHost; },
  connect() {
    if (this.ws && this.ws.readyState === 1) return Promise.resolve();
    return new Promise((res, rej) => {
      let done = false; const ws = new WebSocket((location.protocol === 'https:' ? 'wss://' : 'ws://') + location.host + '/ws'); this.ws = ws; ws.binaryType = 'arraybuffer';
      const tm = setTimeout(() => { if (!done) { done = true; rej(new Error('Sunucuya bağlanılamadı (sunucu uyanıyor olabilir, 1 dakika sonra tekrar dene)')); try { ws.close(); } catch (e) { } } }, 15000);
      ws.onmessage = ev => { if (typeof ev.data !== 'string') { VOICE.onBinary(ev.data); return; } let m; try { m = JSON.parse(ev.data); } catch (e) { return; } if (m.t === 'hello') { this.id = m.id; if (!done) { done = true; clearTimeout(tm); res(); } return; } this.onMsg(m); };
      ws.onclose = () => { const was = this.inRoom; this.ws = null; this.inRoom = false; if (was) { toast('Oda bağlantısı koptu', 'bad'); if (this.match) this.hostGone(); this.match = false; refreshRoomUI(); } if (!done) { done = true; clearTimeout(tm); rej(new Error('Sunucuya bağlanılamadı')); } };
      ws.onerror = () => { };
    });
  },
  send(o) { if (this.ws && this.ws.readyState === 1) this.ws.send(JSON.stringify(o)); },
  async create() { await this.connect(); this.send({ t: 'create', name: API.me.username }); },
  async join(code) { await this.connect(); this.send({ t: 'join', code, name: API.me.username }); },
  leave() { VOICE.stop(); this.send({ t: 'leave' }); this.inRoom = false; this.match = false; this.code = null; this.players = []; refreshRoomUI(); },
  sendMeta() { this.send({ t: 'meta', name: API.me.username, look: myLook(), lvl: API.me.level }); },
  onMsg(m) {
    this.lastMsg = performance.now();
    switch (m.t) {
      case 'joined': this.inRoom = true; this.code = m.code; this.host = m.host; this.players = m.players; this.sendMeta(); toast('Odaya girdin: ' + m.code, 'good'); refreshRoomUI(); break;
      case 'roster': {
        const before = this.host; this.host = m.host; this.players = m.players; this.sendMeta();
        if (m.left != null && this.match) { if (m.left === before) this.hostGone(); else { const c = M.chars.find(q => q.pid === m.left); if (c && c.alive) die(c, null, 'left', true); } }
        refreshRoomUI(); break;
      }
      case 'meta': this.meta[m.from] = m; refreshRoomUI(); break;
      case 'error': toast(m.msg, 'bad'); break;
      case 'start': if (!this.isHost) { $('sheet').classList.add('hide'); this.match = true; startMatch(m.setup); } break;
      case 'p': this.onPlayer(m); break;
      case 'w': this.onWorld(m); break;
      case 'shot': this.onShot(m); break;
      case 'hit': this.onHit(m); break;
      case 'die': { const c = M.chars[m.id]; if (c && c.alive) { const k = m.k >= 0 ? M.chars[m.k] : null; die(c, k, m.w, true, m.items); } break; }
      case 'lootrm': { const L = M.loot.get(m.id); if (L) removeLoot(L, true); break; }
      case 'lootq': { const L = M.loot.get(m.id); if (L) L.qty = m.q; break; }
      case 'boxtake': { const L = M.loot.get(m.id); if (L && L.items) { L.items.splice(m.i, 1); if (!L.items.length) removeLoot(L, true); } break; }
      case 'drop': if (M.on && !M.loot.has(m.id)) addLoot(m.k, m.q, m.x, m.z, m.y, m.w, m.id); break;
      case 'nade': if (M.on) { const o = M.chars[m.o]; if (o) spawnNade(o, m.kind, m.x, m.y, m.z, m.vx, m.vy, m.vz, true); } break;
      case 'air': if (M.on && !this.isHost) airdropAt(m.x, m.z, m.wk, m.arm); break;
      case 'chat': CHAT.add((this.meta[m.from] || {}).name || m.name || 'Oyuncu', m.text); break;
      case 'revive': { const c = M.chars[m.id]; if (c && c === M.me) revive(c); break; }
      case 'mark': { const c = M.chars[m.id]; if (c) c.mark = m.m; break; }
      case 'end': break;
    }
  },
  // ---- maç içi ----
  tick(dt) {
    if (!this.match || !M.on) return;
    this.sendT -= dt; this.snapT -= dt;
    const me = M.me;
    if (this.sendT <= 0 && me) {
      this.sendT = 0.1; const w = curWeapon(me), car = me.inCar ? M.cars.indexOf(me.inCar) : -1;
      const o = { t: 'p', id: me.id, x: +me.x.toFixed(2), y: +me.y.toFixed(2), z: +me.z.toFixed(2), yaw: +me.yaw.toFixed(3), pi: +(me.pitch || 0).toFixed(2), st: STC.indexOf(me.state), sn: me.stance, ms: +(me.moveSpeed || 0).toFixed(1), w: w ? WKEYS.indexOf(w.key) : -1, h: me.inv.helmet, v: me.inv.vest, b: me.inv.bag, al: me.alive ? 1 : 0, lean: me.lean || 0, hp: Math.round(me.hp), kn: me.knocked ? 1 : 0 };
      if (car >= 0) { const C = me.inCar; o.car = car; o.cx = +C.x.toFixed(2); o.cz = +C.z.toFixed(2); o.cyaw = +C.yaw.toFixed(3); o.cs = +C.spd.toFixed(1); }
      this.send(o);
    }
    if (this.isHost && this.snapT <= 0) {
      this.snapT = 0.12; const b = [];
      for (const c of M.chars) if (c.bot && (c.alive || M.t - c.deathT < 1)) { const w = curWeapon(c); b.push([c.id, Math.round(c.x * 10), Math.round(c.y * 10), Math.round(c.z * 10), Math.round(c.yaw * 100), Math.round((c.pitch || 0) * 100), c.stance, STC.indexOf(c.state), Math.round((c.moveSpeed || 0) * 10), w ? WKEYS.indexOf(w.key) : -1, c.inv.helmet, c.inv.vest, c.inv.bag, c.alive ? 1 : 0]); }
      const z = M.zone;
      this.send({ t: 'w', b, s: this.shotBuf, z: [Math.round(z.cx), Math.round(z.cz), +z.r.toFixed(1), Math.round(z.nx), Math.round(z.nz), +z.nr.toFixed(1), z.ph, z.shrink ? 1 : 0, +z.t.toFixed(1)], pd: M.plane ? Math.round(M.plane.d) : -1, mt: +M.t.toFixed(1) });
      this.shotBuf = [];
    }
    // uzak karakterleri yumuşat
    const k = Math.min(1, dt * 12);
    for (const c of M.chars) {
      const n = c.net; if (!n || !(c.remote || c.puppet)) continue;
      if (Math.abs(n.x - c.x) > 30 || Math.abs(n.z - c.z) > 30) { c.x = n.x; c.y = n.y; c.z = n.z; }
      else { c.x = lerp(c.x, n.x, k); c.y = lerp(c.y, n.y, k); c.z = lerp(c.z, n.z, k); }
      c.yaw += angWrap(n.yaw - c.yaw) * k; c.pitch = n.pi; c.moveSpeed = n.ms;
      if (c.state === 'chute' && c.chute) { c.chute.position.set(c.x, c.y + 0.4, c.z); c.chute.rotation.y = c.yaw; }
    }
  },
  applyState(c, st) {
    const s = STC[st] || 'ground';
    if (s === c.state) return;
    if (s === 'chute' && !c.chute) { c.state = 'fall'; openChute(c); }
    if (s !== 'chute' && c.chute) { M.group.remove(c.chute); c.chute = null; }
    c.state = s;
  },
  setW(c, wi) { const key = wi >= 0 ? WKEYS[wi] : null, cur = curWeapon(c); if ((cur ? cur.key : null) === key) return; if (key) { c.inv.w[0] = newW(key, true); c.inv.cur = 0; } else { c.inv.w[0] = null; c.inv.cur = -1; } },
  onPlayer(m) {
    const c = M.chars[m.id]; if (!c || !c.remote) return;
    c.net = { x: m.x, y: m.y, z: m.z, yaw: m.yaw, pi: m.pi, ms: m.ms }; if (!c.alive) return;
    this.applyState(c, m.st); c.stance = m.sn; c.lean = m.lean; if (m.hp != null) c.hp = m.hp; c.knocked = !!m.kn; this.setW(c, m.w); c.inv.helmet = m.h; c.inv.vest = m.v; c.inv.bag = m.b;
    if (m.car != null && M.cars[m.car]) { const C = M.cars[m.car]; C.x = m.cx; C.z = m.cz; C.yaw = m.cyaw; C.spd = m.cs; C.remote = c; c.inCar = C; C.driver = c; }
    else if (c.inCar) { c.inCar.driver = null; c.inCar.remote = null; c.inCar = null; }
  },
  onWorld(m) {
    if (this.isHost) return;
    for (const a of m.b) {
      const c = M.chars[a[0]]; if (!c || !c.puppet) continue;
      c.net = { x: a[1] / 10, y: a[2] / 10, z: a[3] / 10, yaw: a[4] / 100, pi: a[5] / 100, ms: a[8] / 10 };
      if (!c.alive) continue;
      c.stance = a[6]; this.applyState(c, a[7]); this.setW(c, a[9]); c.inv.helmet = a[10]; c.inv.vest = a[11]; c.inv.bag = a[12];
    }
    for (const s of m.s) { const c = M.chars[s[0]]; if (c) { botShotFx(c, s[1] / 10, s[2] / 10, s[3] / 10, s[4], s[5]); } }
    const z = M.zone; if (z) { [z.cx, z.cz, z.r, z.nx, z.nz, z.nr, z.ph, z.shrink, z.t] = [m.z[0], m.z[1], m.z[2], m.z[3], m.z[4], m.z[5], m.z[6], !!m.z[7], m.z[8]]; }
    if (M.plane && m.pd >= 0) M.plane.d = lerp(M.plane.d, m.pd, 0.5);
  },
  shot(c, ox, oy, oz, dx, dy, dz, key, sup) { if (this.match) this.send({ t: 'shot', id: c.id, x: +ox.toFixed(2), y: +oy.toFixed(2), z: +oz.toFixed(2), dx: +dx.toFixed(3), dy: +dy.toFixed(3), dz: +dz.toFixed(3), k: key, s: sup ? 1 : 0 }); },
  onShot(m) {
    const c = M.chars[m.id]; if (!c || !M.on) return; const W = WEAPONS[m.k]; if (!W) return;
    const L = Math.min(W.range * 1.5, 400); FX.tracer(m.x, m.y, m.z, m.x + m.dx * L, m.y + m.dy * L, m.z + m.dz * L);
    const cam = camera.position, dc = dist2(c.x, c.z, cam.x, cam.z);
    if (dc < 120 && !m.s) FX.muzzle(c.x + Math.sin(c.yaw) * 0.8, c.y + eyeH(c) - 0.1, c.z + Math.cos(c.yaw) * 0.8, dc < 50);
    if (dc < 400) { const ang = angWrap(Math.atan2(c.x - cam.x, c.z - cam.z) - (M.me ? M.me.yaw : 0)); SFX.gun(W.t, clamp(1 - dc / 400, 0, 1) * 0.85, -Math.sin(ang), m.s, dc); }
    noise(c.x, c.z, m.s ? 60 : 170, c, 'gun');
  },
  // hasar hedefin sahibine gider
  hit(t, raw, head, a, wname) {
    const to = t.remote ? t.pid : this.host;
    this.send({ t: 'hit', to, id: t.id, d: +raw.toFixed(1), h: head ? 1 : 0, a: a ? a.id : -1, w: wname, fx: a ? +a.x.toFixed(1) : null, fz: a ? +a.z.toFixed(1) : null });
  },
  onHit(m) {
    const t = M.chars[m.id]; if (!t || !t.alive) return;
    if (t.remote || t.puppet) return; // sahibi biz değiliz
    const a = m.a >= 0 ? M.chars[m.a] : null;
    damage(t, m.d, !!m.h, a, m.w, m.fx, m.fz, true);
  },
  botShot(c, tx, ty, tz, hit, key) { if (this.match && this.isHost) this.shotBuf.push([c.id, Math.round(tx * 10), Math.round(ty * 10), Math.round(tz * 10), hit ? 1 : 0, WKEYS.indexOf(key)]); },
  hostGone() { if (!M.on || M.ended) return; toast('Odayı kuran ayrıldı, maç bitti', 'bad'); if (M.me && M.me.alive) { M.me.survived = M.t; endMatch(false, null); } }
};
// maç içi botların atış görseli (istemcilerde)
function botShotFx(c, tx, ty, tz, hit, wi) {
  const W = WEAPONS[WKEYS[wi]] || WEAPONS.ar4, cam = camera.position, dc = dist2(c.x, c.z, cam.x, cam.z); if (dc > 260) return;
  const ex = c.x + Math.sin(c.yaw) * 0.6, ey = c.y + eyeH(c) - 0.1, ez = c.z + Math.cos(c.yaw) * 0.6;
  FX.tracer(ex, ey, ez, tx + (hit ? 0 : rnd(-1.5, 1.5)), ty + (hit ? 0 : rnd(-0.5, 1)), tz + (hit ? 0 : rnd(-1.5, 1.5)));
  if (dc < 120) FX.muzzle(ex, ey, ez, dc < 50);
  const ang = angWrap(Math.atan2(c.x - cam.x, c.z - cam.z) - (M.me ? M.me.yaw : 0)); SFX.gun(W.t, clamp(1 - dc / 300, 0, 1) * 0.8, -Math.sin(ang), false, dc);
  if (M.me && M.me.alive) HUD.sound(c.x, c.z, 'gun', dc / 170);
}
// ---------- lobi oda paneli ----------
function roomPanel() {
  if (!NET.available()) return '<div class="empty">Arkadaş odası sadece oyunun kendi sitesinde (son-bolge.onrender.com) çalışır.</div>';
  if (!NET.inRoom) return `<p class="note">Oda kur, kodu arkadaşlarına gönder. En fazla 4 kişi; kalan yerleri botlar doldurur.</p>
    <button class="primary" id="rCreate">Oda kur</button>
    <div class="sec">Odaya katıl</div><form id="rJoin" class="row"><input id="rCode" maxlength="5" placeholder="Oda kodu (5 harf)" autocapitalize="characters" style="text-transform:uppercase"><button class="primary" style="flex:none;width:auto">Katıl</button></form>
    <p class="note">Ücretsiz sunucu bir süre kimse girmeyince uyur; ilk bağlantı 1 dakika kadar sürebilir.</p>`;
  const pl = NET.players.map(p => { const mt = NET.meta[p.id] || {}; return `<div class="it"><div class="ava" style="width:34px;height:34px;font-size:18px">${esc(((mt.name || p.name)[0] || '?').toUpperCase())}</div><div class="g"><b>${esc(mt.name || p.name)}${p.id === NET.id ? ' (sen)' : ''}</b><small>${p.host ? 'Odayı kuran' : 'Oyuncu'}${mt.lvl ? ' · Sv ' + mt.lvl : ''}</small></div></div>`; }).join('');
  return `<div class="stat" style="text-align:center"><small>Oda kodu</small><b style="font-size:56px;letter-spacing:.12em">${esc(NET.code)}</b></div>
    <div class="row" style="margin-top:8px"><button id="rCopy">Kodu kopyala</button><button id="rLeave">Odadan çık</button></div>
    <div class="sec">Oyuncular (${NET.players.length}/4)</div><div class="list">${pl}</div>
    <div class="row" style="margin-top:8px"><button id="rMic" class="vbtn ${VOICE.on ? 'on' : ''}">${MIC_SVG(VOICE.on)}</button><button id="rSpk" class="vbtn">${SPK_SVG(VOICE.spk)}</button></div>
    <div class="sec">Sohbet</div><div id="roomChat" class="rchat"></div>
    <div class="qrow">${QUICK_MSG.slice(0, 6).map(q => `<button type="button" data-qm="${esc(q)}">${esc(q)}</button>`).join('')}</div>
    <form id="rChatF" class="row"><input id="rChatIn" maxlength="140" placeholder="Mesaj yaz…" autocomplete="off"><button class="primary" style="flex:none;width:auto">Gönder</button></form>
    ${NET.isHost ? `<div class="sec">Takım</div><div class="seg" id="rSquad"><button data-v="1" class="${S.squad !== false ? 'on' : ''}">Ekip (dost ateşi yok, yere serilip kaldırılma)</button><button data-v="0" class="${S.squad === false ? 'on' : ''}">Herkes tek</button></div>` : ''}
    ${NET.isHost ? `<p class="note">Mod ve bot ayarları Oda Ayarları'ndan. Toplam ${S.mode === 'fast' ? 50 : Math.min(100, S.botCount + 1)} kişi olacak şekilde botlar eklenir.</p><button class="primary" id="rStart" style="min-height:60px;font-size:20px">MAÇI BAŞLAT</button>` : '<p class="note">Odayı kuranın maçı başlatması bekleniyor…</p>'}`;
}
function roomBind() {
  const go = async (f, btn) => { if (btn) { btn.disabled = true; btn.textContent = 'Bağlanıyor…'; } try { await f(); } catch (e) { toast(e.message, 'bad'); } if (btn) btn.disabled = false; refreshRoomUI(); };
  const c = $('rCreate'); if (c) c.onclick = () => go(() => NET.create(), c);
  const j = $('rJoin'); if (j) j.onsubmit = e => { e.preventDefault(); const v = $('rCode').value.trim().toUpperCase(); if (v.length !== 5) { toast('Kod 5 karakter olmalı', 'bad'); return; } go(() => NET.join(v), j.querySelector('button')); };
  const cp = $('rCopy'); if (cp) cp.onclick = () => { try { navigator.clipboard.writeText(NET.code).then(() => toast('Kod kopyalandı', 'good'), () => toast('Kod: ' + NET.code)); } catch (e) { toast('Kod: ' + NET.code); } };
  const l = $('rLeave'); if (l) l.onclick = () => NET.leave();
  const s = $('rStart'); if (s) s.onclick = () => startRoomMatch();
  const rm = $('rMic'); if (rm) rm.onclick = () => VOICE.toggle(); const rs = $('rSpk'); if (rs) rs.onclick = () => VOICE.toggleSpk(); VOICE.ui();
  const cf = $('rChatF'); if (cf) cf.onsubmit = e => { e.preventDefault(); CHAT.send($('rChatIn').value); $('rChatIn').value = ''; };
  document.querySelectorAll('#sheetBody [data-qm]').forEach(b => b.onclick = () => CHAT.send(b.dataset.qm));
  const sq = $('rSquad'); if (sq) sq.onclick = e => { const b = e.target.closest('button'); if (!b) return; S.squad = b.dataset.v === '1'; saveSettings(); refreshRoomUI(); };
  CHAT.render();
}
function refreshRoomUI() {
  const rt = $('roomTxt'); if (rt) rt.textContent = NET.inRoom ? 'ODA ' + NET.code + ' · ' + NET.players.length + '/4' : 'ARKADAŞLA OYNA';
  const pb = $('party'); if (pb) { pb.classList.toggle('hide', !NET.inRoom); if (NET.inRoom) { let h = NET.players.map(p => { const mt = NET.meta[p.id] || {}; return `<div class="pm"><div class="ava" style="width:30px;height:30px;font-size:17px">${esc(((mt.name || p.name)[0] || '?').toUpperCase())}</div><div><b>${esc(mt.name || p.name)}${p.id === NET.id ? ' (sen)' : ''}</b><small>${p.host ? 'Kurucu' : 'Hazır'}${mt.lvl ? ' · Sv ' + mt.lvl : ''}</small></div></div>`; }).join(''); for (let i = NET.players.length; i < 4; i++) h += '<div class="pm empty" data-inv="1">+ Arkadaş davet et</div>'; pb.innerHTML = h; pb.querySelectorAll('[data-inv]').forEach(e => e.onclick = () => openSheet('room')); } }
  const st = $('btnStart'); if (st && !M.on) { st.disabled = NET.inRoom && !NET.isHost; st.textContent = NET.inRoom ? (NET.isHost ? 'BAŞLAT' : 'BEKLENİYOR') : 'BAŞLAT'; }
  if (!$('sheet').classList.contains('hide') && sheetP === 'room') { const inp = $('rChatIn'), val = inp ? inp.value : '', foc = document.activeElement === inp; $('sheetBody').innerHTML = roomPanel(); roomBind(); if (val && $('rChatIn')) $('rChatIn').value = val; if (foc && $('rChatIn')) $('rChatIn').focus(); }
}
function startRoomMatch() {
  if (!NET.isHost) return;
  const setup = buildSetup(); NET.match = true; NET.send({ t: 'start', setup }); $('sheet').classList.add('hide'); startMatch(setup);
}
