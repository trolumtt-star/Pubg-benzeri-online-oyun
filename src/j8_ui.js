// ================== LOBİ ==================
let lobbyChar = null, lobbyRot = 0.5, lobbyCam = null, lobbySold = null;
function buildLobbyScene() {
  lobbyScene = new THREE.Scene(); const bg = new THREE.Color('#2a3424'); lobbyScene.background = bg; lobbyScene.fog = new THREE.Fog(bg, 8, 24);
  if (scene && scene.environment) { lobbyScene.environment = scene.environment; lobbyScene.environmentIntensity = 0.5; }
  lobbyScene.add(new THREE.HemisphereLight('#e8efe0', '#3a3f2e', LOWQ() ? 1.6 : 0.5));
  const key = new THREE.DirectionalLight('#ffe2b8', 2.1); key.position.set(3, 6, 5); key.castShadow = !LOWQ(); key.shadow.mapSize.set(1024, 1024); const kc = key.shadow.camera; kc.left = -4; kc.right = 4; kc.top = 4; kc.bottom = -4; kc.updateProjectionMatrix(); key.shadow.bias = -0.0005; lobbyScene.add(key);
  const rim = new THREE.DirectionalLight('#ff9a5a', 1.6); rim.position.set(-4, 3, -4); lobbyScene.add(rim);
  const gm = stdMat({ map: TEX.grass || TEX.noise, roughness: 1, color: '#8a9a6a' }); if (TEX.grass) { const t = TEX.grass.clone(); t.repeat.set(10, 10); t.needsUpdate = true; gm.map = t; }
  const ground = new THREE.Mesh(new THREE.CircleGeometry(30, 48), gm); ground.rotation.x = -Math.PI / 2; ground.receiveShadow = true; lobbyScene.add(ground);
  const parts = [P(GEO.cyl, 0, 0.04, 0, 2.6, 0.08, 2.6, '#5a5a50')];
  for (const [x, z, r] of [[-2.6, -1.6, 0.3], [-3.2, -0.4, -0.2], [2.8, -2.2, 0.5]]) parts.push(P(GEO.box, x, 0.6, z, 1.2, 1.2, 1.2, '#9a7448', 0, r), P(GEO.box, x, 1.21, z, 1.24, 0.06, 1.24, '#6a4a2a', 0, r));
  for (let row = 0; row < 3; row++) for (let i = 0; i < 7; i++) parts.push(P(GEO.sph, -1.6 + i * 0.55 + (row % 2) * 0.27, 0.17 + row * 0.3, -2.8, 0.6, 0.34, 0.42, '#b5a37a'));
  parts.push(P(GEO.cyl, 3.6, 2.5, -3.5, 0.08, 5, 0.08, '#888'), P(GEO.box, 4.15, 4.4, -3.5, 1.1, 0.65, 0.02, '#e8452c'));
  const pm = new THREE.Mesh(merge(parts, 1), MATS.vc); pm.castShadow = true; pm.receiveShadow = true; lobbyScene.add(pm);
  const car = makeCar('#4a5a3a'); car.position.set(-4.4, 0, -4.6); car.rotation.y = 0.7; lobbyScene.add(car);
  lobbyCam = new THREE.PerspectiveCamera(35, innerWidth / innerHeight, 0.1, 100);
  const cv = $('cv'); let drag = null;
  cv.addEventListener('pointerdown', e => { if (M.on) return; drag = e.clientX; });
  addEventListener('pointermove', e => { if (drag == null || M.on) return; lobbyRot += (e.clientX - drag) * 0.01; drag = e.clientX; });
  addEventListener('pointerup', () => drag = null);
  cv.addEventListener('click', () => { if (!M.on && lobbyChar && M.cosmOwned && M.cosmOwned.emote_salute) lobbyChar.emote = 2.2; });
}
function refreshLobbyChar() {
  const look = myLook();
  const c = { look, inv: newInv(), yaw: 0, x: 0, y: 0, z: 0, alive: true, state: 'ground', stance: 0, pitch: -0.05, emote: 0, moveSpeed: 0 };
  c.inv.w[0] = newW('ar4', true); c.inv.cur = 0; c.inv.bag = 1; c.inv.vest = 0; c.inv.helmet = 0;
  if (!lobbySold && ASSETS.soldier) { lobbySold = makeSoldier(); lobbyScene.add(lobbySold.root); }
  if (lobbySold) lobbySold.tint = null;
  else { if (lobbyChar && lobbyChar.model) lobbyScene.remove(lobbyChar.model.G); c.model = makeChar(look); c.model.G.visible = true; lobbyScene.add(c.model.G); }
  lobbyChar = c;
}
const MATES = [];
function updLobbyMates(dt) {
  const others = NET.inRoom ? NET.players.filter(p => p.id !== NET.id).slice(0, 3) : [];
  while (MATES.length < others.length && ASSETS.soldier) { const s = makeSoldier(); lobbyScene.add(s.root); const c = { inv: newInv(), x: 0, y: 0, z: 0, yaw: 0, alive: true, state: 'ground', stance: 0, pitch: 0, moveSpeed: 0 }; c.inv.w[0] = newW('ak', true); c.inv.cur = 0; MATES.push({ s, c }); }
  const spots = [[1.25, -0.7, -0.35], [-1.3, -0.8, 0.35], [2.3, -1.7, -0.5]];
  MATES.forEach((m, i) => { const p = others[i]; m.s.root.visible = !!p; if (!p) return; const mt = NET.meta[p.id] || {}; const c = m.c; c.look = mt.look || { top: '#6b7350', bot: '#3c4430' }; c.id = p.id; [c.x, c.z, c.yaw] = spots[i]; poseSoldier(m.s, c, dt); });
}
function lobbyTick(dt) {
  if (!lobbyChar) return; const c = lobbyChar; updLobbyMates(dt);
  c.yaw = lobbyRot + Math.sin(performance.now() / 2600) * 0.15; if (c.emote > 0) c.emote -= dt;
  if (lobbySold) poseSoldier(lobbySold, c, dt); else animLite(c);
  const portrait = innerHeight > innerWidth;
  lobbyCam.aspect = innerWidth / innerHeight; lobbyCam.fov = portrait ? 48 : 34; lobbyCam.updateProjectionMatrix();
  lobbyCam.position.set(portrait ? 0 : -0.25, 1.35, portrait ? 4.8 : 4.4); lobbyCam.lookAt(portrait ? 0 : -0.25, portrait ? 0.85 : 1.0, 0);
}
async function loadCosmetics() {
  M.cosm = {}; M.cosmOwned = {};
  try {
    const inv = await API.inventory();
    for (const it of inv) { M.cosmOwned[it.code] = true; if (!it.equipped) continue; const C = COSMETIC[it.code] || {};
      if (it.type === 'outfit') M.cosm.outfit = C; if (C.cap) M.cosm.cap = C.cap; if (C.gun && it.code === 'skin_ar_tiger') M.cosm.gun = C.gun; if (it.code === 'skin_sniper_frost') M.cosm.sniper = C.gun; if (C.chute) M.cosm.chute = C.chute; if (C.bag) M.cosm.bag = C.bag; if (C.frame) M.cosm.frame = C.frame; }
  } catch (e) { }
}
async function showLobby() {
  $('auth').classList.add('hide'); $('lobby').classList.remove('hide');
  try { await API.loadMe(); } catch (e) { toast(e.message, 'bad'); }
  const me = API.me; admRefresh();
  $('pName').textContent = me.username; $('pId').textContent = me.player_id; $('pLvl').textContent = me.level; $('pCoins').textContent = me.coins.toLocaleString('tr-TR');
  $('ava').textContent = (me.username[0] || '?').toUpperCase();
  const a = xpForLevel(me.level), b = xpForLevel(me.level + 1); $('pLvlBar').style.width = clamp((me.xp - a) / (b - a) * 100, 0, 100) + '%';
  $('navAdmin').classList.toggle('hide', !me.admin);
  const ob = $('offBanner');
  if (API.mode !== 'online') { ob.textContent = 'Çevrimdışı'; ob.title = 'İlerleme bu cihazda saklanır. Hesap, arkadaş ve admin özellikleri sitede çalışır.'; ob.classList.remove('hide'); }
  else if (!API.online) { ob.textContent = 'Misafir'; ob.title = 'İlerlemeni kaydetmek için hesap aç.'; ob.classList.remove('hide'); }
  else ob.classList.add('hide');
  await loadCosmetics(); $('ava').style.boxShadow = M.cosm.frame ? '0 0 0 2px ' + M.cosm.frame : '';
  refreshLobbyChar(); modeText(); refreshRoomUI();
  try { const s = await API.season(); $('dotSeason').classList.toggle('hide', !(s && s.rewards.some(r => !r.claimed && r.tier <= s.tier && (r.track === 'free' || s.has_premium)))); } catch (e) { }
  if (API.online) try { const f = await API.friends(); $('dotFriends').classList.toggle('hide', !f.some(x => x.status === 'pending' && x.direction === 'incoming')); } catch (e) { }
}
function modeText() {
  const fast = S.mode === 'fast', n = (fast ? Math.min(S.botCount, 49) : S.botCount) + 1;
  $('modeName').textContent = fast ? 'HIZLI · ADA' : 'KLASİK · ADA';
  $('modeDesc').textContent = `${n} oyuncu · ${{ mixed: 'karışık', easy: 'kolay', normal: 'normal', pro: 'pro' }[S.botDiff]} botlar · ${S.view.toUpperCase()}`;
}
$('btnStart').onclick = () => { if (API.me && API.me.banned) { toast('Hesabın yasaklı', 'bad'); return; } SFX.init(); if (S.gyro && S.gyro !== 'off' && GYRO.supported() && !GYRO.ok) GYRO.permit(); if (NET.inRoom) { if (NET.isHost) startRoomMatch(); return; } startMatch(); };
$('btnRoom').onclick = () => openSheet('room');
$('btnInstall').onclick = () => doInstall();
$('btnMode').onclick = () => openSheet('mode');
$('btnSettings').onclick = () => openSheet('settings');
$('whoBtn').onclick = () => openSheet('profile');
document.querySelectorAll('nav.lbar button').forEach(b => b.onclick = () => openSheet(b.dataset.p));
$('sheetClose').onclick = closeSheet;
$('sheet').addEventListener('click', e => { if (e.target.id === 'sheet') closeSheet(); });
function closeSheet() { $('sheet').classList.add('hide'); if (!M.on) showLobby(); modeText(); }
const TITLES = { room: 'Arkadaş Odası', season: 'Sezon Kartı', wardrobe: 'Dolap', friends: 'Arkadaşlar', career: 'Kariyer', admin: 'Admin Paneli', settings: 'Ayarlar', mode: 'Oda Ayarları', profile: 'Profil' };
let sheetP = null;
async function openSheet(p) {
  sheetP = p; $('sheetTitle').textContent = TITLES[p]; $('sheet').classList.remove('hide'); const B = $('sheetBody'); B.innerHTML = '<div class="empty">Yükleniyor…</div>';
  try { B.innerHTML = await PANELS[p](); } catch (e) { B.innerHTML = `<div class="empty">${esc(e.message)}</div>`; }
  if (PANELS[p + 'Bind']) PANELS[p + 'Bind'](B);
}
const seg = (name, cur, opts) => `<div class="seg" data-seg="${name}">${opts.map(([v, t]) => `<button data-v="${v}" class="${String(cur) === String(v) ? 'on' : ''}">${t}</button>`).join('')}</div>`;
const rng = (name, v, a, b, st, fmt = x => x) => `<input type="range" data-rng="${name}" min="${a}" max="${b}" step="${st}" value="${v}"><output>${fmt(v)}</output>`;
function bindSettingsCommon(B, after) {
  B.querySelectorAll('[data-seg]').forEach(s => s.addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; const k = s.dataset.seg; let v = b.dataset.v; if (typeof DEF_SET[k] === 'number') v = +v; if (typeof DEF_SET[k] === 'boolean') v = v === 'true'; S[k] = v; saveSettings(); s.querySelectorAll('button').forEach(x => x.classList.toggle('on', x === b)); after && after(k); }));
  B.querySelectorAll('[data-rng]').forEach(r => r.addEventListener('input', () => { const k = r.dataset.rng; S[k] = +r.value; r.nextElementSibling.textContent = ['vol', 'bright', 'res', 'btnSize', 'btnAlpha', 'mmSize', 'footVol', 'voiceVol'].includes(k) ? Math.round(S[k] * 100) + '%' : S[k]; saveSettings(); after && after(k); }));
  B.querySelectorAll('[data-chk]').forEach(r => r.addEventListener('change', () => { S[r.dataset.chk] = r.checked; saveSettings(); after && after(r.dataset.chk); }));
  B.querySelectorAll('input[type=color]').forEach(r => r.addEventListener('input', () => { S.xh = r.value; saveSettings(); }));
}
let SET_TAB = 'basic';
const PANELS = {
  async room() { return roomPanel(); },
  roomBind() { roomBind(); },
  async mode() {
    return `<div class="sec">Mod</div>${seg('mode', S.mode, [['classic', 'Klasik (100 kişi)'], ['fast', 'Hızlı (50 kişi, hızlı alan)']])}
    <div class="sec">Bot zorluğu</div>${seg('botDiff', S.botDiff, [['mixed', 'Karışık'], ['easy', 'Kolay'], ['normal', 'Normal'], ['pro', 'Pro']])}
    <p class="note">Karışık: yaklaşık %45 kolay, %38 normal, %17 pro bot.</p>
    <div class="sec">Bot sayısı</div><div class="set"><label>Rakip bot</label><div>${rng('botCount', S.botCount, 5, 99, 1)}</div></div>
    <div class="sec">Kamera</div>${seg('view', S.view, [['tpp', 'TPP (3. şahıs)'], ['fpp', 'FPP (1. şahıs)']])}
    <p class="note">Arkadaşlarınla aynı odada oynama (oda kodu) bir sonraki güncellemede gelecek.</p>`;
  },
  modeBind(B) { bindSettingsCommon(B, modeText); },
  async settings() {
    const chk = (k, l) => `<div class="set"><label>${l}</label><input type="checkbox" data-chk="${k}" ${S[k] ? 'checked' : ''}></div>`;
    const R = (k, l, a, b, st, f) => `<div class="set"><label>${l}</label><div>${rng(k, S[k], a, b, st, f)}</div></div>`;
    const G = (k, l, o) => `<div class="set"><label>${l}</label>${seg(k, S[k], o)}</div>`;
    const pct = v => Math.round(v * 100) + '%';
    const tabs = [['basic', 'Temel'], ['gfx', 'Grafik'], ['sens', 'Hassasiyet'], ['ctrl', 'Kontroller'], ['pick', 'Toplama'], ['snd', 'Ses'], ['gyro', 'Jiroskop']];
    let h = '<div class="stabs">' + tabs.map(([k, n]) => `<button data-stab="${k}" class="${SET_TAB === k ? 'on' : ''}">${n}</button>`).join('') + '</div>';
    if (SET_TAB === 'basic') h += `<div class="sec">Oyun</div>
      ${G('view', 'Varsayılan görüş', [['tpp', '3. şahıs (TPP)'], ['fpp', '1. şahıs (FPP)']])}
      ${G('aimMode', 'Nişan butonu', [['tap', 'Dokun'], ['hold', 'Basılı tut'], ['mixed', 'Karma']])}
      ${chk('aimAssist', 'Nişan yardımı (dokunmatik)')}
      ${chk('autoSprint', 'Joystick yukarı = otomatik koşu')}
      ${chk('intro', 'Maç başı sinematik giriş')}
      <div class="sec">Ekran</div>
      ${chk('dmgNum', 'Hasar sayılarını göster')}
      ${chk('sndViz', 'Ayak/silah sesini ekranda göster')}
      ${chk('killFeed', 'Öldürme akışını göster')}
      ${chk('showFps', 'FPS göster')}
      ${R('mmSize', 'Mini harita boyutu', 0.7, 1.3, 0.05, pct)}
      <div class="set"><label>Nişangah rengi</label><input type="color" value="${esc(S.xh)}" style="width:80px;padding:2px"></div>`;
    else if (SET_TAB === 'gfx') h += `<div class="sec">Görüntü</div>
      ${G('quality', 'Grafik kalitesi', [['low', 'Akıcı'], ['mid', 'Dengeli'], ['high', 'HD']])}
      ${G('fpsCap', 'Kare hızı', [[25, 'Düşük'], [30, 'Orta'], [40, 'Yüksek'], [60, 'Ultra'], [90, '90'], [999, 'Sınırsız']])}
      ${G('gstyle', 'Stil', [['classic', 'Klasik'], ['vivid', 'Canlı'], ['real', 'Gerçekçi'], ['soft', 'Yumuşak'], ['movie', 'Sinema']])}
      <p class="note">Klasik dışındaki stiller sinematik efektleri (parlama, film tonu, vinyet) açar. Telefon ısınırsa Klasik seç.</p>
      ${R('bright', 'Parlaklık', 0.7, 1.4, 0.05, pct)}
      ${R('res', 'Çözünürlük', 0.5, 1, 0.05, pct)}
      ${chk('shadows', 'Gölgeler (Dengeli/HD)')}
      ${R('viewDist', 'Görüş mesafesi', 200, 800, 50)}
      ${R('fov', 'Görüş açısı (FOV)', 60, 100, 1)}`;
    else if (SET_TAB === 'sens') h += `<div class="sec">Kamera (dürbünsüz)</div>
      ${R('sens', '3. şahıs / 1. şahıs', 0.2, 3, 0.05)}
      ${chk('invertY', 'Y eksenini ters çevir')}
      <div class="sec">Nişan alırken (dürbüne göre)</div>
      ${R('adsSens', 'Demir nişangah', 0.2, 3, 0.05)}
      ${R('sensRd', 'Kırmızı nokta', 0.2, 3, 0.05)}
      ${R('sens2', '2x dürbün', 0.2, 3, 0.05)}
      ${R('sens4', '4x dürbün', 0.2, 3, 0.05)}
      ${R('sens8', '8x dürbün', 0.2, 3, 0.05)}
      <div class="sec">Ateş ederken</div>
      ${R('fireSens', 'Ateş hassasiyeti çarpanı', 0.3, 1.5, 0.05)}`;
    else if (SET_TAB === 'ctrl') h += `<div class="sec">Düzen</div>
      <div class="row"><button class="primary" id="layEdit">Düzeni özelleştir</button></div>
      <p class="note">Butonları sürükle, boyutunu ve saydamlığını ayarla.</p>
      ${chk('leftFire', 'Sol ateş butonu')}
      ${R('btnSize', 'Buton boyutu', 0.7, 1.4, 0.05, pct)}
      ${R('btnAlpha', 'Buton saydamlığı', 0.3, 1, 0.05, pct)}`;
    else if (SET_TAB === 'pick') h += `<div class="sec">Otomatik toplama</div>
      ${chk('autoPick', 'Otomatik eşya toplama')}
      ${chk('pickScope', 'Dürbünleri otomatik al')}
      <div class="sec">Taşınacak en fazla</div>
      ${R('pickBandage', 'Bandaj', 0, 30, 1)}${R('pickFirstaid', 'İlk yardım kiti', 0, 10, 1)}${R('pickMedkit', 'Sağlık çantası', 0, 5, 1)}
      ${R('pickEnergy', 'Enerji içeceği', 0, 15, 1)}${R('pickFrag', 'El bombası', 0, 10, 1)}${R('pickSmoke', 'Sis bombası', 0, 10, 1)}${R('pickAmmo', 'Mermi (her tür)', 30, 400, 10)}`;
    else if (SET_TAB === 'snd') h += `<div class="sec">Ses</div>
      ${R('vol', 'Ana ses', 0, 1, 0.05, pct)}
      ${R('footVol', 'Ayak sesleri', 0, 2, 0.05, pct)}
      ${R('voiceVol', 'Sesli sohbet (arkadaşlar)', 0, 2, 0.05, pct)}`;
    else h += gyroPanel();
    return h + '<div class="row" style="margin-top:16px"><button id="setReset">Varsayılana dön</button></div>';
  },
  settingsBind(B) {
    bindSettingsCommon(B, k => {
      if (['quality', 'viewDist', 'fov', 'res', 'shadows'].includes(k)) { if (k === 'quality') toast('Kenar yumuşatma bir sonraki açılışta değişir'); applyQuality(); camera.fov = S.fov; camera.updateProjectionMatrix(); }
      if (k === 'vol') SFX.setVol(); if (['btnSize', 'leftFire', 'btnAlpha', 'mmSize', 'killFeed'].includes(k)) applyTouchLayout(); if (k === 'gyro' && S.gyro !== 'off') GYRO.permit();
    });
    B.querySelectorAll('[data-stab]').forEach(b => b.onclick = () => { SET_TAB = b.dataset.stab; openSheet('settings'); });
    if (SET_TAB === 'gyro') gyroBind(B);
    const le = $('layEdit'); if (le) le.onclick = () => { $('sheet').classList.add('hide'); LAYED.open(); };
    $('setReset').onclick = () => { const lay = S.lay; Object.assign(S, DEF_SET); S.lay = lay; saveSettings(); applyQuality(); SFX.setVol(); openSheet('settings'); };
  },
  async season() {
    const s = await API.season(); if (!s) return '<div class="empty">Şu an aktif sezon yok.</div>';
    const S1 = s.season, inT = s.xp % S1.xp_per_tier, maxed = s.tier >= S1.max_tier;
    const by = {}; for (const r of s.rewards) (by[r.tier] = by[r.tier] || {})[r.track] = r;
    const card = (r, prem, t) => {
      if (!r) return `<div class="rw ${prem ? 'prem' : ''} none"><small>${prem ? 'Premium' : 'Ücretsiz'}</small></div>`;
      const it = r.item, can = !r.claimed && t <= s.tier && (!prem || s.has_premium);
      return `<div class="rw ${prem ? 'prem' : ''} r-${it ? it.rarity : 'common'}"><div class="sw" style="--sc:${itemColor(it && it.code)}"></div><b>${esc(it ? it.name : r.coins + ' coin')}</b><small>${it ? esc(RAR_N[it.rarity] || '') : ''}</small>${r.claimed ? '<small style="color:var(--good)">Alındı</small>' : can ? `<button data-claim="${r.id}" class="primary">Al</button>` : `<small>${prem && !s.has_premium ? 'Premium' : 'Seviye ' + t}</small>`}</div>`;
    };
    let tiers = ''; for (let t = 1; t <= S1.max_tier; t++) tiers += `<div class="tier ${t === s.tier ? 'cur' : ''}" ${t === s.tier ? 'id="curTier"' : ''}><div class="n">${t}</div>${card(by[t] && by[t].free, false, t)}${card(by[t] && by[t].premium, true, t)}</div>`;
    const ends = S1.ends_at ? ' · bitişe ' + Math.max(0, Math.ceil((new Date(S1.ends_at) - Date.now()) / 864e5)) + ' gün' : '';
    return `<div class="row" style="align-items:flex-end"><div><h3 style="font-size:34px">${esc(S1.name)}</h3><small class="note">Seviye ${s.tier}/${S1.max_tier}${ends}</small></div>
      ${s.has_premium ? '<div class="chip" style="flex:none">Premium açık</div>' : `<button id="buyPass" class="primary" style="flex:none;width:auto"><span class="coin" style="display:inline-block;vertical-align:-3px"></span> ${S1.premium_price} ile Premium aç</button>`}</div>
      <div style="margin:10px 0 4px" class="note">${maxed ? 'Maksimum seviye' : inT + ' / ' + S1.xp_per_tier + ' XP · maç oynayarak XP kazan'}</div><div class="xpb"><i style="width:${maxed ? 100 : inT / S1.xp_per_tier * 100}%"></i></div>
      <div class="pass" id="passRow">${tiers}</div>
      <p class="note">Üst sıra ücretsiz, alt sıra premium ödüller. Coin sadece admin tarafından verilebilir.${s.local ? ' Çevrimdışı modda premium kart açılamaz.' : ''}</p>`;
  },
  seasonBind(B) {
    const ct = $('curTier'); if (ct) { const pc = ct.closest('.pass'); if (pc) pc.scrollLeft = Math.max(0, ct.offsetLeft - pc.offsetLeft - (pc.clientWidth - ct.offsetWidth) / 2); }
    B.querySelectorAll('[data-claim]').forEach(b => b.onclick = async () => { b.disabled = true; try { await API.claim(+b.dataset.claim); toast('Ödül alındı, Dolap\'a eklendi', 'good'); openSheet('season'); } catch (e) { toast(e.message, 'bad'); b.disabled = false; } });
    const bp = $('buyPass'); if (bp) bp.onclick = async () => { bp.disabled = true; try { await API.buyPremium(); toast('Premium sezon kartı açıldı!', 'good'); await API.loadMe(); $('pCoins').textContent = API.me.coins.toLocaleString('tr-TR'); openSheet('season'); } catch (e) { toast(e.message, 'bad'); bp.disabled = false; } };
  },
  async wardrobe() {
    const inv = await API.inventory();
    if (!inv.length) return '<div class="empty">Henüz eşyan yok. Maç oynayıp Sezon Kartı\'ndan ödül al.</div>';
    const groups = {}; for (const it of inv) (groups[it.type] = groups[it.type] || []).push(it);
    return Object.keys(groups).map(t => `<div class="sec">${TYPE_N[t] || t}</div><div class="list">${groups[t].map(it => `<div class="it r-${it.rarity}"><div class="sw" style="--sc:${itemColor(it.code)}"></div><div class="g"><b>${esc(it.name)}</b><small>${esc(RAR_N[it.rarity] || '')}${it.equipped ? ' · kuşanıldı' : ''}</small></div>${t === 'emote' ? '<small class="note">Lobide karaktere dokun</small>' : `<button data-eq="${it.item_id}" data-on="${!it.equipped}">${it.equipped ? 'Çıkar' : 'Kuşan'}</button>`}</div>`).join('')}</div>`).join('');
  },
  wardrobeBind(B) { B.querySelectorAll('[data-eq]').forEach(b => b.onclick = async () => { b.disabled = true; try { await API.equip(+b.dataset.eq, b.dataset.on === 'true'); await loadCosmetics(); refreshLobbyChar(); openSheet('wardrobe'); } catch (e) { toast(e.message, 'bad'); b.disabled = false; } }); },
  async friends() {
    if (!API.online) return '<div class="empty">Arkadaşlık sistemi çevrimiçi hesapla çalışır. Oyunu kendi sitende yayınlayıp hesapla giriş yap.</div>';
    const f = await API.friends(), g = k => f.filter(k);
    const row = (x, btns) => `<div class="it"><div class="ava" style="width:34px;height:34px;font-size:18px">${esc((x.username[0] || '?').toUpperCase())}</div><div class="g"><b>${esc(x.username)}</b><small>ID ${x.player_id} · Sv ${x.level}${x.last_seen_at ? ' · son görülme ' + new Date(x.last_seen_at).toLocaleDateString('tr-TR') : ''}</small></div>${btns}</div>`;
    const inc = g(x => x.status === 'pending' && x.direction === 'incoming'), acc = g(x => x.status === 'accepted'), out = g(x => x.status === 'pending' && x.direction === 'outgoing'), bl = g(x => x.status === 'blocked');
    return `<form class="row" id="addF"><input id="fid" inputmode="numeric" maxlength="8" placeholder="Oyuncu ID (8 hane)"><button class="primary" style="flex:none;width:auto">Ekle</button></form>
      <p class="note">Senin ID: <b>${API.me.player_id}</b></p>
      ${inc.length ? `<div class="sec">Gelen istekler</div><div class="list">${inc.map(x => row(x, `<button data-acc="${x.request_id}">Kabul</button><button data-rej="${x.request_id}">Ret</button>`)).join('')}</div>` : ''}
      <div class="sec">Arkadaşlar (${acc.length})</div><div class="list">${acc.map(x => row(x, `<button data-rm="${x.player_id}">Sil</button><button data-bl="${x.player_id}">Engelle</button>`)).join('') || '<div class="empty">Henüz arkadaşın yok. ID ile ekle.</div>'}</div>
      ${out.length ? `<div class="sec">Gönderilen istekler</div><div class="list">${out.map(x => row(x, `<button data-rm="${x.player_id}">İptal</button>`)).join('')}</div>` : ''}
      ${bl.length ? `<div class="sec">Engellenenler</div><div class="list">${bl.map(x => row(x, `<button data-rm="${x.player_id}">Engeli kaldır</button>`)).join('')}</div>` : ''}`;
  },
  friendsBind(B) {
    const f = $('addF'); if (f) f.onsubmit = async e => { e.preventDefault(); const v = $('fid').value.trim(); if (!/^\d{8}$/.test(v)) { toast('ID 8 haneli olmalı', 'bad'); return; } try { const r = await API.addFriend(+v); toast(r === 'accepted' ? 'Artık arkadaşsınız!' : 'İstek gönderildi', 'good'); openSheet('friends'); } catch (er) { toast(er.message, 'bad'); } };
    const act = (sel, fn, msg) => B.querySelectorAll(sel).forEach(b => b.onclick = async () => { b.disabled = true; try { await fn(b); if (msg) toast(msg, 'good'); openSheet('friends'); } catch (e) { toast(e.message, 'bad'); b.disabled = false; } });
    act('[data-acc]', b => API.respond(+b.dataset.acc, true), 'Arkadaş eklendi'); act('[data-rej]', b => API.respond(+b.dataset.rej, false));
    act('[data-rm]', b => API.removeFriend(+b.dataset.rm)); act('[data-bl]', b => API.block(+b.dataset.bl), 'Engellendi');
  },
  async career() {
    const m = await API.matches(); if (!m.length) return '<div class="empty">Henüz maç yok. İlk maçını oyna!</div>';
    const n = m.length, w = m.filter(x => x.placement === 1).length, k = m.reduce((s, x) => s + x.kills, 0), d = m.reduce((s, x) => s + x.damage, 0), t10 = m.filter(x => x.placement <= 10).length;
    const best = Math.min(...m.map(x => x.placement)), deaths = Math.max(1, n - w);
    return `<div class="stats">${[[n, 'Maç'], [w, 'Galibiyet'], [k, 'Kill'], [(k / deaths).toFixed(2), 'K/D'], [Math.round(d / n), 'Ort. hasar'], [Math.round(t10 / n * 100) + '%', 'İlk 10'], ['#' + best, 'En iyi']].map(s => `<div class="stat"><b>${s[0]}</b><small>${s[1]}</small></div>`).join('')}</div>
      <div class="sec">Son maçlar</div><div class="list">${m.map(x => `<div class="it"><div class="g"><b>#${x.placement} · ${x.kills} kill · ${x.damage} hasar</b><small>${new Date(x.created_at).toLocaleString('tr-TR')} · ${fmtT(x.survived_seconds)} hayatta</small></div><span class="chip" style="flex:none">+${x.xp_earned} XP</span></div>`).join('')}</div>
      ${API.online ? '' : '<p class="note">Son 30 maç, bu cihazda.</p>'}`;
  },
  async admin() {
    if (!API.me.admin) return '<div class="empty">Yetkin yok.</div>';
    const items = await API.adminItems();
    return `<div class="sec">Coin gönder / al</div><form id="fCoin" class="list"><input id="cPid" inputmode="numeric" maxlength="8" placeholder="Oyuncu ID" required><input id="cAmt" type="number" placeholder="Miktar (eksi değer = geri al)" required><input id="cWhy" maxlength="60" placeholder="Sebep (isteğe bağlı)"><button class="primary">Gönder</button></form>
      <div class="sec">Eşya ver</div><form id="fItem" class="list"><input id="iPid" inputmode="numeric" maxlength="8" placeholder="Oyuncu ID" required><select id="iCode">${items.map(i => `<option value="${esc(i.code)}">${esc(i.name)} (${esc(TYPE_N[i.type] || i.type)})</option>`).join('')}</select><button class="primary">Eşyayı ver</button></form>
      <div class="sec">Oyuncu ara</div><form id="fFind" class="row"><input id="qq" placeholder="Kullanıcı adı veya 8 haneli ID"><button style="flex:none;width:auto">Ara</button></form><div class="list" id="findRes" style="margin-top:8px"></div>`;
  },
  adminBind(B) {
    const f1 = $('fCoin'); if (!f1) return;
    f1.onsubmit = async e => { e.preventDefault(); try { const nb = await API.adminCoins(+$('cPid').value, +$('cAmt').value, $('cWhy').value); toast('Tamam. Yeni bakiye: ' + nb, 'good'); } catch (er) { toast(er.message, 'bad'); } };
    $('fItem').onsubmit = async e => { e.preventDefault(); try { await API.adminItem(+$('iPid').value, $('iCode').value); toast('Eşya verildi', 'good'); } catch (er) { toast(er.message, 'bad'); } };
    const find = async () => { const q = $('qq').value.trim(); if (!q) return; try { const r = await API.adminSearch(q); $('findRes').innerHTML = r.map(p => `<div class="it"><div class="g"><b>${esc(p.username)}${p.is_banned ? ' · YASAKLI' : ''}</b><small>ID ${p.player_id} · Sv ${p.level} · ${Number(p.coins).toLocaleString('tr-TR')} coin</small></div><button data-ban="${p.player_id}" data-b="${!p.is_banned}">${p.is_banned ? 'Yasağı kaldır' : 'Yasakla'}</button></div>`).join('') || '<div class="empty">Bulunamadı</div>'; $('findRes').querySelectorAll('[data-ban]').forEach(b => b.onclick = async () => { try { await API.adminBan(+b.dataset.ban, b.dataset.b === 'true'); toast('Güncellendi', 'good'); find(); } catch (er) { toast(er.message, 'bad'); } }); } catch (er) { toast(er.message, 'bad'); } };
    $('fFind').onsubmit = e => { e.preventDefault(); find(); };
  },
  async profile() {
    const me = API.me;
    return `<div class="row"><div class="ava" style="width:64px;height:64px;font-size:36px;flex:none">${esc((me.username[0] || '?').toUpperCase())}</div><div><h3 style="font-size:34px">${esc(me.username)}</h3><small class="note">ID ${me.player_id} · Seviye ${me.level} · ${me.xp} XP</small></div></div>
      <div class="row" style="margin-top:10px"><button id="cpId">ID'yi kopyala</button></div>
      <div class="sec">Kullanıcı adını değiştir</div><form id="fName" class="row"><input id="nName" maxlength="16" value="${esc(me.username)}"><button class="primary" style="flex:none;width:auto">Kaydet</button></form>
      <div class="sec">Hesap</div><p class="note">${API.online ? 'Çevrimiçi hesapla giriş yaptın.' : API.mode === 'online' ? 'Misafir olarak oynuyorsun. Hesap açarsan ilerlemen sunucuda saklanır.' : 'Çevrimdışı mod: ilerleme bu cihazdaki tarayıcıda saklanır.'}</p>
      ${API.mode === 'online' ? `<button id="logout">${API.online ? 'Çıkış yap' : 'Giriş yap / kayıt ol'}</button>` : ''}`;
  },
  profileBind() {
    $('cpId').onclick = () => { try { navigator.clipboard.writeText(String(API.me.player_id)).then(() => toast('ID kopyalandı', 'good'), () => toast('ID: ' + API.me.player_id)); } catch (e) { toast('ID: ' + API.me.player_id); } };
    $('fName').onsubmit = async e => { e.preventDefault(); try { await API.rename($('nName').value.trim()); toast('Kullanıcı adı güncellendi', 'good'); await showLobby(); openSheet('profile'); } catch (er) { toast(er.message, 'bad'); } };
    const lo = $('logout'); if (lo) lo.onclick = async () => { await API.signOut(); $('sheet').classList.add('hide'); $('lobby').classList.add('hide'); showAuth(); };
  }
};

// ================== GİRİŞ EKRANI ==================
let authUp = false;
function showAuth() {
  if (window.admRefresh && $('admFab')) admRefresh();
  $('auth').classList.remove('hide'); const on = API.mode === 'online';
  $('authOnline').classList.toggle('hide', !on); $('aGoogle').classList.toggle('hide', !on || !CONFIG.GOOGLE_ENABLED);
  $('authNote').textContent = on ? 'Misafir ilerlemesi sadece bu cihazda kalır.' : 'Sunucuya bağlanılamadı; bu sayfa dış bağlantılara izin vermiyor olabilir. Misafir olarak tam oynayabilirsin. Hesap, arkadaş ve admin özellikleri oyunu kendi sitende yayınlayınca çalışır.';
}
$('tabIn').onclick = () => { authUp = false; $('tabIn').classList.add('on'); $('tabUp').classList.remove('on'); $('fUser').classList.add('hide'); $('aGo').textContent = 'Giriş yap'; $('aErr').textContent = ''; };
$('tabUp').onclick = () => { authUp = true; $('tabUp').classList.add('on'); $('tabIn').classList.remove('on'); $('fUser').classList.remove('hide'); $('aGo').textContent = 'Kayıt ol'; $('aErr').textContent = ''; };
$('authForm').onsubmit = async e => {
  e.preventDefault(); const em = $('aMail').value.trim(), pw = $('aPass').value, un = $('aUser').value.trim(); $('aErr').textContent = ''; $('aGo').disabled = true;
  try {
    if (authUp) {
      if (un && !/^[A-Za-z0-9_.ğüşıöçĞÜŞİÖÇ]{3,16}$/.test(un)) throw new Error('Kullanıcı adı 3-16 karakter; harf, rakam, _ ve .');
      const has = await API.signUp(em, pw, un);
      if (!has) { $('aErr').textContent = 'Kayıt tamam! E-postana gelen onay linkine tıkla, sonra giriş yap.'; $('tabIn').onclick(); $('aGo').disabled = false; return; }
    } else await API.signIn(em, pw);
    API.guest = false; await showLobby();
  } catch (er) { $('aErr').textContent = er.message; }
  $('aGo').disabled = false;
};
$('aGoogle').onclick = async () => { try { await API.google(); } catch (e) { $('aErr').textContent = e.message; } };
$('aGuest').onclick = () => { API.useGuest(); showLobby(); };
$('auth').addEventListener('focusin', e => { if (e.target.tagName === 'INPUT') setTimeout(() => { try { e.target.scrollIntoView({ block: 'center', behavior: 'smooth' }); } catch (er) { } }, 350); });
addEventListener('resize', () => { const a = document.activeElement; if (a && a.tagName === 'INPUT' && a.closest('#auth')) try { a.scrollIntoView({ block: 'center' }); } catch (er) { } });

// ================== ANA DÖNGÜ ==================
let lastT = performance.now(), fpsEl = null;
function frame(now) {
  requestAnimationFrame(frame);
  let dt = (now - lastT) / 1000; if (S.fpsCap < 200 && dt < 1 / S.fpsCap - 0.003) return; lastT = now; updFps(dt); dt = Math.min(dt, 0.05);
  try {
    if (M.on) { if (!M.paused) gameTick(dt); POST.render(scene, camera, dt); CHEAT.drawESP(); }
    else if (lobbyScene) { lobbyTick(dt); POST.render(lobbyScene, lobbyCam, dt); }
  } catch (e) { console.error(e); }
}
function loadAssets(step) {
  const gl = new THREE.GLTFLoader(), tl = new THREE.TextureLoader();
  const p1 = new Promise(r => gl.load('assets/models/human.glb', g => { ASSETS.soldier = g; r(); }, ev => { if (ev.total) step(15 + ev.loaded / ev.total * 20, 'Karakter modeli yükleniyor… ' + Math.round(ev.loaded / ev.total * 100) + '%'); }, e => { console.warn('model', e); r(); }));
  const p2 = new Promise(r => tl.load('assets/textures/grass.jpg', t => { t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8; TEX.grass = t; r(); }, undefined, () => r()));
  return Promise.all([p1, p2]).then(() => { try { initSoldierAsset(); } catch (e) { console.warn(e); ASSETS.soldier = null; } });
}
// uygulama olarak yükleme (PWA)
let installEvt = null;
addEventListener('beforeinstallprompt', e => { e.preventDefault(); installEvt = e; const b = $('btnInstall'); if (b) b.classList.remove('hide'); });
addEventListener('appinstalled', () => { installEvt = null; const b = $('btnInstall'); if (b) b.classList.add('hide'); toast('Oyun yüklendi! Ana ekrandan açabilirsin', 'good'); });
function regSW() { if ('serviceWorker' in navigator && (location.protocol === 'https:' || location.hostname === 'localhost') && NET.available()) navigator.serviceWorker.register('/sw.js').catch(e => console.warn('sw', e)); }
async function doInstall() {
  if (installEvt) { installEvt.prompt(); const r = await installEvt.userChoice; if (r.outcome === 'accepted') installEvt = null; return; }
  const ios = /iPhone|iPad|iPod/.test(navigator.userAgent);
  toast(ios ? 'Safari\'de Paylaş → Ana Ekrana Ekle\'ye bas' : 'Chrome menüsü (⋮) → Uygulamayı yükle / Ana ekrana ekle');
}
async function boot() { regSW();
  const step = (p, m) => { $('bootBar').style.width = p + '%'; $('bootMsg').textContent = m; return new Promise(r => setTimeout(r, 30)); };
  if (!window.THREE) { $('bootMsg').textContent = '3D kütüphanesi yüklenemedi. İnternet bağlantını kontrol edip sayfayı yenile.'; return; }
  await step(8, 'Motor başlatılıyor…'); initEngine();
  await step(15, 'Modeller yükleniyor…'); await loadAssets(step);
  await step(40, 'Ada oluşturuluyor…'); genLayout();
  await step(60, 'Binalar, ağaçlar ve çimenler yerleştiriliyor…'); buildWorld();
  await step(72, 'Eşya görselleri hazırlanıyor…'); try { makeIcons(); } catch (e) { console.warn(e); }
  await step(80, 'Lobi hazırlanıyor…'); buildLobbyScene(); bindInput();
  await step(90, 'Sunucuya bağlanılıyor…'); await API.init();
  await step(100, 'Hazır');
  requestAnimationFrame(frame);
  $('boot').classList.add('hide');
  if (API.mode === 'online') { const s = await API.session(); if (s) { await showLobby(); return; } }
  showAuth();
}
boot();
