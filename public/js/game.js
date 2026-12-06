// ================== AYARLAR / SABİTLER ==================
const CONFIG = {
  SUPA_URL: 'https://uqkvbezrhlqqdkpfwmmm.supabase.co',
  SUPA_KEY: 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InVxa3ZiZXpyaGxxcWRrcGZ3bW1tIiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTY0NTIzMDgsImV4cCI6MjExMjAyODMwOH0.-6Kc_rUB2QJEAhKT43YYe6zJG-G_dXVI1U0AjZeqEMo',
  GOOGLE_ENABLED: false // Supabase panelinde Google girişini açınca true yap
};
const MAP = 1400, HALF = MAP / 2, GRID_N = 140, GRID_S = MAP / GRID_N, PLANE_H = 340;

// ================== YARDIMCILAR ==================
const $ = id => document.getElementById(id);
const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
const lerp = (a, b, t) => a + (b - a) * t;
const rnd = (a = 0, b = 1) => a + Math.random() * (b - a);
const rndi = (a, b) => Math.floor(rnd(a, b + 1));
const pick = arr => arr[Math.floor(Math.random() * arr.length)];
const dist2 = (ax, az, bx, bz) => { const dx = ax - bx, dz = az - bz; return Math.sqrt(dx * dx + dz * dz); };
const angLerp = (a, b, t) => a + angWrap(b - a) * t;
const angWrap = a => { while (a > Math.PI) a -= Math.PI * 2; while (a < -Math.PI) a += Math.PI * 2; return a; };
const smooth = (e0, e1, x) => { const t = clamp((x - e0) / (e1 - e0), 0, 1); return t * t * (3 - 2 * t); };
const gauss = () => { let u = 0, v = 0; while (!u) u = Math.random(); while (!v) v = Math.random(); return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v); };
const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const fmtT = s => { s = Math.max(0, Math.ceil(s)); return Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0'); };
function seeded(seed) { let s = seed >>> 0; return () => { s = (s + 0x6D2B79F5) >>> 0; let t = s; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
const store = {
  get(k, d) { try { const v = localStorage.getItem(k); return v ? JSON.parse(v) : d; } catch (e) { return d; } },
  set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) { } }
};
function toast(t, cls = '') {
  const d = document.createElement('div'); d.textContent = t; if (cls) d.className = cls;
  $('toast').appendChild(d); setTimeout(() => d.remove(), 3200);
}
const levelFromXp = xp => Math.min(100, 1 + Math.floor(Math.sqrt(xp / 200)));
const xpForLevel = l => 200 * (l - 1) * (l - 1);
const matchXp = (pl, k, dmg) => 100 + Math.min(k, 30) * 50 + Math.floor(Math.min(dmg, 5000) / 10) + Math.max(0, 11 - pl) * 30 + (pl === 1 ? 300 : 0);

// ================== OYUNCU AYARLARI ==================
const DEF_SET = { quality: 'mid', fpsCap: 60, viewDist: 450, fov: 75, sens: 1, adsSens: 0.8, scopeSens: 0.6, view: 'tpp', xh: '#ffffff', vol: 0.8, showFps: false, autoPick: true, leftFire: true, invertY: false, btnSize: 1, mode: 'classic', botDiff: 'mixed', botCount: 99, gyro: 'off', gyroSens: 1, gyroAds: 1, gyroPred: 0, gyroSmooth: 0.1, gyroDead: 0.6, gyroInvX: false, gyroInvY: false,
  gstyle: 'real', bright: 1, res: 1, shadows: true, intro: true, aimMode: 'mixed', aimAssist: true, fireSens: 1, sensRd: 0.9, sens2: 0.9, sens4: 0.8, sens8: 0.7, btnAlpha: 0.9, dmgNum: false, sndViz: true, killFeed: true, mmSize: 1, autoSprint: true, peekFire: false, voiceVol: 1, footVol: 1,
  pickBandage: 10, pickFirstaid: 3, pickMedkit: 1, pickEnergy: 5, pickFrag: 3, pickSmoke: 2, pickAmmo: 180, pickScope: true, lay: {} };
const S = Object.assign({}, DEF_SET, store.get('sb_settings', {}));
const saveSettings = () => store.set('sb_settings', S);
if (!store.get('sb_settings', null) && (matchMedia('(pointer:coarse)').matches || 'ontouchstart' in window)) { S.quality = 'low'; S.viewDist = 350; }

// ================== SES (katmanlı sentez + yankı) ==================
const SFX = {
  ac: null, master: null, noiseBuf: null, verb: null, loops: {}, birdT: null,
  init() {
    if (this.ac) { if (this.ac.state === 'suspended') this.ac.resume().catch(() => { }); return; }
    try {
      const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return;
      const ac = this.ac = new AC(); const comp = ac.createDynamicsCompressor(); comp.threshold.value = -14; comp.ratio.value = 4; comp.connect(ac.destination);
      this.master = ac.createGain(); this.master.gain.value = S.vol; this.master.connect(comp);
      const n = ac.sampleRate * 1.5, b = ac.createBuffer(1, n, ac.sampleRate), d = b.getChannelData(0);
      for (let i = 0; i < n; i++) d[i] = Math.random() * 2 - 1; this.noiseBuf = b;
      // yankı (açık alan)
      const L = Math.floor(ac.sampleRate * 2.4), ir = ac.createBuffer(2, L, ac.sampleRate);
      for (let ch = 0; ch < 2; ch++) { const x = ir.getChannelData(ch); for (let i = 0; i < L; i++) { const t = i / ac.sampleRate; x[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / L, 3.2) * (t < 0.02 ? t / 0.02 : 1) * (Math.random() < 0.004 ? 2.5 : 1); } }
      this.verb = ac.createConvolver(); this.verb.buffer = ir; const vg = ac.createGain(); vg.gain.value = 0.55; this.verb.connect(vg); vg.connect(this.master);
    } catch (e) { this.ac = null; }
  },
  setVol() { if (this.master) this.master.gain.value = S.vol; },
  _out(vol, pan, wet, lp) {
    const ac = this.ac, g = ac.createGain(); g.gain.value = vol; let node = g;
    if (lp && lp < 18000) { const f = ac.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = lp; node.connect(f); node = f; }
    let out = node;
    if (ac.createStereoPanner) { const p = ac.createStereoPanner(); p.pan.value = clamp(pan || 0, -1, 1); node.connect(p); out = p; }
    out.connect(this.master);
    if (wet && this.verb) { const w = ac.createGain(); w.gain.value = wet; out.connect(w); w.connect(this.verb); }
    return g;
  },
  noise(vol, pan, f, q, dur, type = 'lowpass', o = {}) {
    if (!this.ac || vol < 0.005) return; const t = this.ac.currentTime + (o.delay || 0);
    const s = this.ac.createBufferSource(); s.buffer = this.noiseBuf; s.playbackRate.value = o.rate || rnd(0.9, 1.1);
    const fl = this.ac.createBiquadFilter(); fl.type = type; fl.frequency.setValueAtTime(f, t); if (o.f2) fl.frequency.exponentialRampToValueAtTime(o.f2, t + dur); fl.Q.value = q;
    const g = this._out(0, pan, o.wet, o.lp); g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + (o.atk || 0.002)); g.gain.exponentialRampToValueAtTime(0.0005, t + dur);
    s.connect(fl); fl.connect(g); s.start(t, rnd(0, 1)); s.stop(t + dur + 0.05);
  },
  tone(vol, f1, f2, dur, type = 'sine', pan = 0, o = {}) {
    if (!this.ac) return; const t = this.ac.currentTime + (o.delay || 0), osc = this.ac.createOscillator(); osc.type = type;
    osc.frequency.setValueAtTime(f1, t); osc.frequency.exponentialRampToValueAtTime(Math.max(20, f2), t + dur);
    const g = this._out(0, pan, o.wet, o.lp); g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.0005, t + dur);
    osc.connect(g); osc.start(t); osc.stop(t + dur + 0.02);
  },
  gun(t, vol, pan, sup, dist) {
    if (!this.ac) return; dist = dist || 0;
    const far = clamp(dist / 280, 0, 1), lp = lerp(16000, 1400, far), wet = 0.15 + far * 0.9;
    const P = { ar: [1100, 0.16, 1], smg: [1700, 0.11, 0.8], sg: [650, 0.32, 1.4], dmr: [950, 0.22, 1.15], sn: [720, 0.42, 1.5], pis: [1900, 0.1, 0.7] }[t] || [1100, 0.16, 1];
    if (sup) { this.noise(vol * 0.55, pan, 1600, 1.2, 0.07, 'bandpass', { lp, wet: wet * 0.3 }); this.noise(vol * 0.2, pan, 4000, 2, 0.02, 'highpass', { lp }); return; }
    this.noise(vol * (1 - far * 0.85) * 0.9, pan, 3200, 0.7, 0.03, 'highpass', { lp, wet });
    this.noise(vol * P[2], pan, P[0], 0.85, P[1], 'bandpass', { lp, wet });
    this.tone(vol * 0.75 * P[2] * (1 - far * 0.5), 150, 42, 0.14 + P[1] * 0.3, 'sine', pan, { lp, wet: wet * 0.5 });
    this.noise(vol * 0.22 * P[2], pan, 500, 0.6, 0.5 + P[1] * 2, 'lowpass', { lp: lp * 0.6, wet: wet * 1.2, atk: 0.01 });
  },
  boom(vol, pan) { this.noise(vol, pan, 350, 0.6, 1.8, 'lowpass', { wet: 0.8 }); this.tone(vol * 0.9, 90, 26, 1.0, 'sine', pan, { wet: 0.5 }); this.noise(vol * 0.5, pan, 2500, 0.8, 0.06, 'highpass'); },
  hit(head) {
    if (!this.ac) return;
    if (head) { // kafadan vuruş: kask çınlaması + keskin çatlama
      this.noise(0.35, 0, 6500, 0.8, 0.025, 'highpass');
      this.tone(0.32, 3350, 3150, 0.32, 'sine', 0, { wet: 0.25 }); this.tone(0.16, 5230, 5050, 0.22, 'sine'); this.tone(0.12, 2210, 2160, 0.38, 'triangle', 0, { wet: 0.3 });
      this.noise(0.25, 0, 420, 0.9, 0.09, 'lowpass', { delay: 0.01 });
    } else { // gövde: tok darbe
      this.noise(0.38, 0, 380, 0.9, 0.09, 'lowpass'); this.tone(0.3, 190, 80, 0.07, 'sine'); this.noise(0.14, 0, 2600, 1.2, 0.03, 'bandpass');
    }
  },
  knock() { this.tone(0.3, 520, 260, 0.22, 'triangle'); this.noise(0.3, 0, 300, 0.8, 0.25, 'lowpass'); },
  kill() { this.noise(0.3, 0, 300, 0.8, 0.2, 'lowpass'); this.tone(0.22, 660, 660, 0.09, 'triangle', 0, { delay: 0.05 }); this.tone(0.24, 990, 990, 0.16, 'triangle', 0, { delay: 0.14, wet: 0.3 }); },
  whiz() { this.noise(0.35, rnd(-0.8, 0.8), 3500, 6, 0.16, 'bandpass', { f2: 900 }); },
  step(vol, pan, hard) { vol *= S.footVol ?? 1; if (hard) this.noise(vol * 1.2, pan, 1800, 1.5, 0.05, 'bandpass'); else { this.noise(vol, pan, 500, 0.8, 0.09); this.noise(vol * 0.5, pan, 3000, 1, 0.05, 'highpass'); } },
  click() { this.noise(0.25, 0, 3500, 3, 0.025, 'bandpass'); this.tone(0.1, 1200, 800, 0.03, 'square'); },
  reload(rel) { if (!this.ac) return; const at = d => ({ delay: d }); this.noise(0.3, 0.2, 2500, 3, 0.04, 'bandpass', at(0.05)); this.noise(0.25, 0.2, 1200, 2, 0.06, 'bandpass', at(rel * 0.45)); this.noise(0.35, 0.2, 2800, 3, 0.05, 'bandpass', at(rel * 0.55)); this.noise(0.4, 0.2, 1800, 2.5, 0.07, 'bandpass', at(rel * 0.85)); this.noise(0.3, 0.2, 3200, 3, 0.04, 'bandpass', at(rel * 0.92)); },
  beep() { this.tone(0.25, 880, 880, 0.15, 'square'); },
  bird() { if (!this.ac) return; const f = rnd(2500, 4200), p = rnd(-0.9, 0.9); for (let i = 0; i < rndi(2, 5); i++) this.tone(0.035, f * rnd(0.9, 1.15), f * rnd(1.1, 1.4), 0.07, 'sine', p, { delay: i * 0.11, wet: 0.4 }); },
  loop(name, on, kind) {
    if (!this.ac) return; const L = this.loops[name];
    if (on && !L) {
      const g = this._out(0, 0); g.gain.setTargetAtTime(kind === 'plane' ? 0.2 : kind === 'amb' ? 0.06 : 0.12, this.ac.currentTime, 0.4);
      let src;
      if (kind === 'plane') { src = this.ac.createOscillator(); src.type = 'sawtooth'; src.frequency.value = 62; const f = this.ac.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 300; src.connect(f); f.connect(g); }
      else { src = this.ac.createBufferSource(); src.buffer = this.noiseBuf; src.loop = true; const f = this.ac.createBiquadFilter(); f.type = kind === 'amb' ? 'lowpass' : 'bandpass'; f.frequency.value = kind === 'car' ? 180 : kind === 'amb' ? 380 : 700; src.connect(f); f.connect(g); }
      src.start(); this.loops[name] = { src, g };
      if (kind === 'amb' && !this.birdT) this.birdT = setInterval(() => { if (M.on && !M.paused && Math.random() < 0.5) this.bird(); }, 2600);
    } else if (!on && L) { L.g.gain.setTargetAtTime(0, this.ac.currentTime, 0.2); const s = L.src; setTimeout(() => { try { s.stop(); } catch (e) { } }, 600); delete this.loops[name]; if (name === 'amb') { clearInterval(this.birdT); this.birdT = null; } }
  },
  stopAll() { for (const k in this.loops) this.loop(k, false); }
};

// ================== OYUN VERİLERİ ==================
const WEAPONS = {
  ar4: { n: 'AR-4', t: 'ar', ammo: '556', dmg: 41, iv: 0.086, mag: 30, ext: 40, rel: 2.3, spd: 880, rec: 1.0, spr: 2.2, modes: ['auto', 'single'], range: 320, slot: 'main' },
  ak: { n: 'AK-7', t: 'ar', ammo: '762', dmg: 47, iv: 0.1, mag: 30, ext: 40, rel: 2.6, spd: 715, rec: 1.45, spr: 2.6, modes: ['auto', 'single'], range: 300, slot: 'main' },
  smg: { n: 'SMG-9', t: 'smg', ammo: '9', dmg: 34, iv: 0.07, mag: 30, ext: 40, rel: 2.1, spd: 400, rec: 0.6, spr: 2.0, modes: ['auto', 'single'], range: 130, slot: 'main' },
  sg: { n: 'Pompalı-12', t: 'sg', ammo: '12', dmg: 24, pel: 9, iv: 0.9, mag: 5, ext: 5, rel: 4.2, spd: 360, rec: 2.5, spr: 5.5, modes: ['single'], range: 40, slot: 'main' },
  dmr: { n: 'DMR-14', t: 'dmr', ammo: '762', dmg: 58, iv: 0.22, mag: 10, ext: 20, rel: 3.0, spd: 850, rec: 1.8, spr: 1.0, modes: ['single'], range: 520, slot: 'main' },
  sn: { n: 'Keskin-98', t: 'sn', ammo: '762', dmg: 96, iv: 1.7, mag: 5, ext: 5, rel: 3.8, spd: 760, rec: 3, spr: 0.4, modes: ['single'], range: 700, slot: 'main', bolt: true },
  aw: { n: 'Keskin-AW', t: 'sn', ammo: '762', dmg: 125, iv: 1.8, mag: 5, ext: 7, rel: 4.0, spd: 910, rec: 3, spr: 0.3, modes: ['single'], range: 800, slot: 'main', bolt: true, drop: true },
  mg: { n: 'Ağır Makineli', t: 'ar', ammo: '762', dmg: 44, iv: 0.075, mag: 60, ext: 75, rel: 5, spd: 800, rec: 1.25, spr: 2.6, modes: ['auto'], range: 350, slot: 'main', drop: true },
  pis: { n: 'Tabanca', t: 'pis', ammo: '9', dmg: 31, iv: 0.17, mag: 15, ext: 20, rel: 1.8, spd: 375, rec: 0.9, spr: 2.0, modes: ['single'], range: 70, slot: 'pistol' }
};
const AMMO_N = { '556': '5.56 mm', '762': '7.62 mm', '9': '9 mm', '12': '12 kalibre' };
const ITEMS = {
  a556: { n: '5.56 mm mermi', cat: 'ammo', ammo: '556', qty: 30, w: 0.4, col: '#d8c35a' },
  a762: { n: '7.62 mm mermi', cat: 'ammo', ammo: '762', qty: 30, w: 0.5, col: '#e09a3a' },
  a9: { n: '9 mm mermi', cat: 'ammo', ammo: '9', qty: 30, w: 0.375, col: '#c9c9c9' },
  a12: { n: '12 kalibre fişek', cat: 'ammo', ammo: '12', qty: 10, w: 1.25, col: '#d24a3a' },
  reddot: { n: 'Kırmızı nokta', cat: 'scope', zoom: 1.2, col: '#ff4040' },
  x2: { n: '2x dürbün', cat: 'scope', zoom: 2, col: '#7fd3ff' },
  x4: { n: '4x dürbün', cat: 'scope', zoom: 4, col: '#4aa3ff' },
  x8: { n: '8x dürbün', cat: 'scope', zoom: 8, col: '#b277ff' },
  ext: { n: 'Uzatılmış şarjör', cat: 'att', col: '#9aa58a' },
  sup: { n: 'Susturucu', cat: 'att', col: '#666' },
  grip: { n: 'Kabza', cat: 'att', col: '#a07a4a' },
  vest1: { n: 'Yelek (Sv.1)', cat: 'vest', lv: 1, col: '#8a9a6a' }, vest2: { n: 'Yelek (Sv.2)', cat: 'vest', lv: 2, col: '#4a6aa0' }, vest3: { n: 'Yelek (Sv.3)', cat: 'vest', lv: 3, col: '#8a4ac0' },
  helm1: { n: 'Kask (Sv.1)', cat: 'helm', lv: 1, col: '#8a9a6a' }, helm2: { n: 'Kask (Sv.2)', cat: 'helm', lv: 2, col: '#4a6aa0' }, helm3: { n: 'Kask (Sv.3)', cat: 'helm', lv: 3, col: '#8a4ac0' },
  bag1: { n: 'Çanta (Sv.1)', cat: 'bag', lv: 1, col: '#8a9a6a' }, bag2: { n: 'Çanta (Sv.2)', cat: 'bag', lv: 2, col: '#4a6aa0' }, bag3: { n: 'Çanta (Sv.3)', cat: 'bag', lv: 3, col: '#8a4ac0' },
  bandage: { n: 'Bandaj', cat: 'heal', qty: 5, w: 2, col: '#f2f2f2', t: 3, to: 75, amt: 10 },
  firstaid: { n: 'İlk yardım kiti', cat: 'heal', qty: 1, w: 10, col: '#ff6060', t: 6, to: 75, amt: 75 },
  medkit: { n: 'Sağlık çantası', cat: 'heal', qty: 1, w: 20, col: '#ff3030', t: 8, to: 100, amt: 100 },
  energy: { n: 'Enerji içeceği', cat: 'heal', qty: 2, w: 4, col: '#4ad0ff', t: 3, boost: 40 },
  frag: { n: 'El bombası', cat: 'throw', qty: 1, w: 6, col: '#4a6a3a' },
  smoke: { n: 'Sis bombası', cat: 'throw', qty: 1, w: 5, col: '#cfd6c8' }
};
const ARMOR = [0, 0.3, 0.4, 0.55];
const BAGCAP = [60, 150, 200, 250];
const LOOT = {
  cats: [['weapon', 30], ['ammo', 28], ['gear', 17], ['heal', 18], ['att', 10], ['throw', 7]],
  weapon: [['ar4', 10], ['ak', 8], ['smg', 9], ['sg', 7], ['dmr', 4], ['sn', 3], ['pis', 9]],
  weaponMil: [['ar4', 10], ['ak', 9], ['smg', 4], ['sg', 3], ['dmr', 8], ['sn', 6], ['pis', 3]],
  gear: [['vest1', 10], ['vest2', 6], ['vest3', 1], ['helm1', 10], ['helm2', 6], ['helm3', 1], ['bag1', 8], ['bag2', 5], ['bag3', 1]],
  gearMil: [['vest1', 4], ['vest2', 8], ['vest3', 3], ['helm1', 4], ['helm2', 8], ['helm3', 3], ['bag1', 3], ['bag2', 6], ['bag3', 3]],
  heal: [['bandage', 10], ['firstaid', 6], ['medkit', 1], ['energy', 6]],
  att: [['reddot', 7], ['x2', 5], ['x4', 3], ['x8', 1], ['ext', 6], ['sup', 4], ['grip', 6]],
  throw: [['frag', 6], ['smoke', 4]]
};
const wpick = (list, rng) => { let s = 0; for (const e of list) s += e[1]; let r = (rng || Math.random)() * s; for (const e of list) { r -= e[1]; if (r <= 0) return e[0]; } return list[0][0]; };

const COSMETIC = {
  outfit_desert_camo: { top: '#e0c890', bot: '#d0b080', camo: true }, outfit_urban_ops: { top: '#50555e', bot: '#2c3036', camo: false },
  outfit_night_hunter: { top: '#1f2433', bot: '#151926', acc: '#c0302a' }, outfit_golden_ghost: { top: '#d4a637', bot: '#7d5e1a', acc: '#fff2c0' },
  helmet_tactical_red: { cap: '#a83228' }, skin_ar_tiger: { gun: '#c86a1e' }, skin_sniper_frost: { gun: '#9fd4ff' },
  para_flame: { chute: '#ff5a1f' }, bag_jungle: { bag: '#3f6b2e' }, frame_season1: { frame: '#ffb347' }, emote_salute: {}
};
const BOT_LOOKS = [['#5b6b45', '#3c4430'], ['#6e5f45', '#4a3f2e'], ['#3e4a5a', '#2a313b'], ['#7a3b2e', '#3a2a22'], ['#2f2f2f', '#4a4a3a'], ['#9a8a6a', '#5a5040'], ['#465a3a', '#6a5a3a'], ['#d8d8d0', '#5a5a5a'], ['#1f2433', '#151926'], ['#8a6a3a', '#3a3a2a']];
const SKINS = ['#e0b896', '#c99a74', '#a8764f', '#7a5236', '#f0cfb0'];
const N1 = ['Kurt', 'Şahin', 'Ayaz', 'Bozkurt', 'Kartal', 'Pars', 'Gölge', 'Yıldırım', 'Fırtına', 'Demir', 'Kaplan', 'Atmaca', 'Keskin', 'Sessiz', 'Kara', 'Deli', 'Usta', 'Tilki', 'Ejder', 'Poyraz', 'Volkan', 'Rüzgar', 'Kızıl', 'Ghost', 'Reaper', 'Viper', 'Nova', 'Blaze', 'Shadow', 'Wolf', 'Hawk', 'Rex', 'Toxic', 'Joker', 'Ninja', 'Titan', 'Atlas', 'Mert', 'Emre', 'Can', 'Baran', 'Efe', 'Arda', 'Kaan', 'Yusuf', 'Alp', 'Oğuz', 'Berk', 'Selin', 'Elif', 'Zeynep', 'Ece'];
const N2 = ['', '', '_TR', '35', '06', '34', 'x', 'YT', 'pro', '07', '61', '_', 'TTV', '1903', '1905', '1907', '42', '_01', 'Gaming', '01', '99', 'Bey', '_x'];
const botName = () => { const a = pick(N1), b = pick(N2); return Math.random() < 0.2 ? 'xX' + a + 'Xx' : Math.random() < 0.15 ? a.toLowerCase() + rndi(10, 999) : a + b; };

const LOCAL_SEASON = {
  name: 'Sezon 1', max_tier: 50, xp_per_tier: 1000, premium_price: 600,
  items: { outfit_desert_camo: ['Çöl Kamuflajı', 'outfit', 'common'], outfit_urban_ops: ['Şehir Operatörü', 'outfit', 'rare'], outfit_night_hunter: ['Gece Avcısı', 'outfit', 'epic'], outfit_golden_ghost: ['Altın Hayalet', 'outfit', 'legendary'], helmet_tactical_red: ['Kırmızı Taktik Kask', 'headgear', 'rare'], skin_ar_tiger: ['Kaplan Tüfek Kaplaması', 'weapon_skin', 'epic'], skin_sniper_frost: ['Buz Keskin Nişancı', 'weapon_skin', 'legendary'], para_flame: ['Alevli Paraşüt', 'parachute', 'epic'], bag_jungle: ['Orman Çantası', 'backpack_skin', 'common'], emote_salute: ['Selam Ver', 'emote', 'common'], frame_season1: ['Sezon 1 Çerçevesi', 'avatar_frame', 'rare'] },
  rewards: [[1, 'free', 'emote_salute'], [5, 'free', 'bag_jungle'], [10, 'free', 'outfit_desert_camo'], [20, 'free', 'frame_season1'], [1, 'premium', 'outfit_urban_ops'], [10, 'premium', 'helmet_tactical_red'], [20, 'premium', 'skin_ar_tiger'], [30, 'premium', 'para_flame'], [40, 'premium', 'outfit_night_hunter'], [45, 'premium', 'skin_sniper_frost'], [50, 'premium', 'outfit_golden_ghost']]
};
const TYPE_N = { outfit: 'Kıyafet', headgear: 'Başlık', weapon_skin: 'Silah kaplaması', parachute: 'Paraşüt', backpack_skin: 'Çanta görünümü', emote: 'Hareket', avatar_frame: 'Profil çerçevesi' };
const RAR_N = { common: 'Sıradan', rare: 'Nadir', epic: 'Destansı', legendary: 'Efsanevi', mythic: 'Mitik' };
const itemColor = code => { const c = COSMETIC[code] || {}; return c.top || c.cap || c.gun || c.chute || c.bag || c.frame || '#d9c08a'; };

// ================== SUNUCU (Supabase) / YEREL MOD ==================
const API = {
  mode: 'local', sb: null, uid: null, me: null, guest: false,
  async init() {
    if (!window.supabase || !window.supabase.createClient) return false;
    try {
      const ctl = new AbortController(); const tm = setTimeout(() => ctl.abort(), 5000);
      const r = await fetch(CONFIG.SUPA_URL + '/auth/v1/health', { headers: { apikey: CONFIG.SUPA_KEY }, signal: ctl.signal });
      clearTimeout(tm); if (!r.ok) return false;
      this.sb = window.supabase.createClient(CONFIG.SUPA_URL, CONFIG.SUPA_KEY);
      this.mode = 'online'; return true;
    } catch (e) { return false; }
  },
  _e(r) { if (r.error) throw new Error(trErr(r.error.message)); return r.data; },
  async session() { if (this.mode !== 'online') return null; const { data } = await this.sb.auth.getSession(); const s = data && data.session; this.uid = s ? s.user.id : null; return s; },
  async signIn(email, pass) { this._e(await this.sb.auth.signInWithPassword({ email, password: pass })); await this.session(); },
  async signUp(email, pass, username) {
    const d = this._e(await this.sb.auth.signUp({ email, password: pass, options: { data: { username } } }));
    await this.session(); return !!(d && d.session);
  },
  async google() { this._e(await this.sb.auth.signInWithOAuth({ provider: 'google', options: { redirectTo: location.href.split('#')[0] } })); },
  async signOut() { if (this.mode === 'online' && !this.guest) await this.sb.auth.signOut(); this.uid = null; this.me = null; this.guest = false; },
  useGuest() { this.guest = true; },
  get online() { return this.mode === 'online' && !this.guest && !!this.uid; },

  // ---------- yerel kayıt ----------
  L() {
    let d = store.get('sb_local_v1', null);
    if (!d) { d = { p: { player_id: 10000000 + Math.floor(Math.random() * 89999999), username: 'Misafir' + rndi(100, 999), xp: 0 }, s: { xp: 0, claims: [] }, inv: [], m: [] }; store.set('sb_local_v1', d); }
    return d;
  },
  Ls(d) { store.set('sb_local_v1', d); },

  async loadMe() {
    if (!this.online) { const d = this.L(); this.me = { player_id: d.p.player_id, username: d.p.username, xp: d.p.xp, level: levelFromXp(d.p.xp), coins: 0, admin: false, local: true }; return this.me; }
    const p = this._e(await this.sb.from('profiles').select('*').eq('id', this.uid).single());
    const w = this._e(await this.sb.from('wallets').select('coins').eq('user_id', this.uid).single());
    let admin = false; try { admin = !!this._e(await this.sb.rpc('is_admin')); } catch (e) { }
    this.me = { player_id: p.player_id, username: p.username, xp: Number(p.xp), level: p.level, coins: Number(w.coins), admin, banned: p.is_banned };
    this.sb.from('profiles').update({ last_seen_at: new Date().toISOString() }).eq('id', this.uid).then(() => { });
    return this.me;
  },
  async rename(n) {
    if (!/^[A-Za-z0-9_.ğüşıöçĞÜŞİÖÇ]{3,16}$/.test(n)) throw new Error('3-16 karakter; harf, rakam, _ ve . kullanılabilir');
    if (!this.online) { const d = this.L(); d.p.username = n; this.Ls(d); return; }
    this._e(await this.sb.from('profiles').update({ username: n }).eq('id', this.uid));
  },
  async season() {
    if (!this.online) {
      const d = this.L(), L = LOCAL_SEASON;
      const tier = Math.min(L.max_tier, 1 + Math.floor(d.s.xp / L.xp_per_tier));
      return { season: { name: L.name + ' (yerel)', max_tier: L.max_tier, xp_per_tier: L.xp_per_tier, premium_price: L.premium_price, ends_at: null }, xp: d.s.xp, tier, has_premium: false, local: true,
        rewards: L.rewards.map((r, i) => ({ id: i, tier: r[0], track: r[1], coins: 0, item: { code: r[2], name: L.items[r[2]][0], type: L.items[r[2]][1], rarity: L.items[r[2]][2] }, claimed: d.s.claims.includes(i) })) };
    }
    return this._e(await this.sb.rpc('get_my_season'));
  },
  async buyPremium() { if (!this.online) throw new Error('Premium kart için çevrimiçi hesap gerekli'); return this._e(await this.sb.rpc('buy_premium_pass')); },
  async claim(id) {
    if (!this.online) {
      const d = this.L(), r = LOCAL_SEASON.rewards[id]; if (!r) throw new Error('Ödül bulunamadı');
      const tier = Math.min(50, 1 + Math.floor(d.s.xp / 1000));
      if (r[1] === 'premium') throw new Error('Premium kart gerekli'); if (tier < r[0]) throw new Error('Bu seviyeye henüz ulaşmadın'); if (d.s.claims.includes(id)) throw new Error('Ödül zaten alındı');
      d.s.claims.push(id); if (!d.inv.find(x => x.code === r[2])) d.inv.push({ code: r[2], equipped: false }); this.Ls(d); return;
    }
    this._e(await this.sb.rpc('claim_season_reward', { p_reward_id: id }));
  },
  async inventory() {
    if (!this.online) { const d = this.L(); return d.inv.map((x, i) => { const m = LOCAL_SEASON.items[x.code]; return { item_id: i, code: x.code, name: m[0], type: m[1], rarity: m[2], equipped: x.equipped }; }); }
    const rows = this._e(await this.sb.from('player_inventory').select('item_id,equipped,items(code,name,type,rarity)').eq('user_id', this.uid));
    return rows.map(r => ({ item_id: r.item_id, equipped: r.equipped, code: r.items.code, name: r.items.name, type: r.items.type, rarity: r.items.rarity }));
  },
  async equip(id, on) {
    if (!this.online) { const d = this.L(), it = d.inv[id]; if (!it) return; const t = LOCAL_SEASON.items[it.code][1]; if (on) d.inv.forEach(x => { if (LOCAL_SEASON.items[x.code][1] === t) x.equipped = false; }); it.equipped = on; this.Ls(d); return; }
    this._e(await this.sb.rpc(on ? 'equip_item' : 'unequip_item', { p_item_id: id }));
  },
  needOnline() { if (!this.online) throw new Error('Bu özellik çevrimiçi hesapla çalışır'); },
  async friends() { this.needOnline(); return this._e(await this.sb.rpc('get_friends')); },
  async addFriend(pid) { this.needOnline(); return this._e(await this.sb.rpc('send_friend_request', { p_player_id: pid })); },
  async respond(id, ok) { this.needOnline(); this._e(await this.sb.rpc('respond_friend_request', { p_request_id: id, p_accept: ok })); },
  async removeFriend(pid) { this.needOnline(); this._e(await this.sb.rpc('remove_friend', { p_player_id: pid })); },
  async block(pid) { this.needOnline(); this._e(await this.sb.rpc('block_player', { p_player_id: pid })); },
  async matches() {
    if (!this.online) return this.L().m.slice(0, 30);
    return this._e(await this.sb.from('match_results').select('placement,kills,damage,survived_seconds,xp_earned,created_at').eq('user_id', this.uid).order('created_at', { ascending: false }).limit(30));
  },
  async submit(r) {
    if (!this.online) {
      const d = this.L(), xp = matchXp(r.placement, r.kills, r.damage);
      d.p.xp += xp; d.s.xp += xp; d.m.unshift({ placement: r.placement, kills: r.kills, damage: r.damage, survived_seconds: r.survived, xp_earned: xp, created_at: new Date().toISOString() }); d.m = d.m.slice(0, 50); this.Ls(d); return xp;
    }
    return this._e(await this.sb.rpc('submit_match_result', { p_placement: r.placement, p_kills: r.kills, p_damage: r.damage, p_survived_seconds: r.survived, p_mode: r.mode, p_player_count: r.players, p_bot_count: r.bots }));
  },
  async adminCoins(pid, amt, reason) { return this._e(await this.sb.rpc('admin_grant_coins', { p_player_id: pid, p_amount: amt, p_reason: reason || 'Admin' })); },
  async adminItem(pid, code) { this._e(await this.sb.rpc('admin_grant_item', { p_player_id: pid, p_item_code: code })); },
  async adminBan(pid, b) { this._e(await this.sb.rpc('admin_set_ban', { p_player_id: pid, p_banned: b })); },
  async adminItems() { return this._e(await this.sb.from('items').select('code,name,type,rarity').order('type')); },
  async adminSearch(q) {
    let qb = this.sb.from('profiles').select('id,player_id,username,level,is_banned').limit(25);
    qb = /^\d{8}$/.test(q) ? qb.eq('player_id', Number(q)) : qb.ilike('username', '%' + q.replace(/[%_]/g, '') + '%');
    const ps = this._e(await qb); if (!ps.length) return [];
    const ws = this._e(await this.sb.from('wallets').select('user_id,coins').in('user_id', ps.map(p => p.id)));
    return ps.map(p => ({ ...p, coins: (ws.find(w => w.user_id === p.id) || {}).coins || 0 }));
  }
};
function trErr(m) {
  const map = { 'Invalid login credentials': 'E-posta veya şifre yanlış', 'User already registered': 'Bu e-posta zaten kayıtlı', 'Email not confirmed': 'E-postanı onaylaman gerekiyor (gelen kutuna bak)', 'Password should be at least 6 characters': 'Şifre en az 6 karakter olmalı', 'duplicate key value violates unique constraint "profiles_username_lower_uidx"': 'Bu kullanıcı adı alınmış' };
  for (const k in map) if (m && m.indexOf(k) >= 0) return map[k];
  if (/rate limit/i.test(m)) return 'Çok fazla deneme, biraz bekle';
  return m || 'Bir hata oluştu';
}

// ================== 3D MOTOR ==================
let renderer, scene, camera, lobbyScene, sun, hemi, skyMesh, flashLight;
const GEO = {}, MATS = {}, TEX = {}, ASSETS = {}, UNIF = { time: { value: 0 }, focus: { value: null } };
const LOWQ = () => S.quality === 'low';
function initEngine() {
  renderer = new THREE.WebGLRenderer({ canvas: $('cv'), antialias: S.quality !== 'low', powerPreference: 'high-performance' });
  renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 0.85;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  camera = new THREE.PerspectiveCamera(S.fov, innerWidth / innerHeight, 0.1, 2600);
  GEO.box = new THREE.BoxGeometry(1, 1, 1); GEO.cyl = new THREE.CylinderGeometry(0.5, 0.5, 1, 10); GEO.cyl6 = new THREE.CylinderGeometry(0.5, 0.5, 1, 6);
  GEO.sph = new THREE.SphereGeometry(0.5, 14, 10); GEO.hemi = new THREE.SphereGeometry(0.5, 14, 7, 0, Math.PI * 2, 0, Math.PI / 2);
  GEO.cone = new THREE.ConeGeometry(0.5, 1, 9); GEO.ico = new THREE.IcosahedronGeometry(0.5, 0); GEO.dod = new THREE.DodecahedronGeometry(0.5, 0);
  UNIF.focus.value = new THREE.Vector3();
  makeTextures();
  MATS.vc = stdMat({ vertexColors: true, roughness: 0.8, map: TEX.noise });
  MATS.gun = stdMat({ vertexColors: true, roughness: 0.58, metalness: 0.3, map: TEX.noise, envMapIntensity: 0.25 });
  applyQuality(); addEventListener('resize', onResize); onResize();
}
// düşük kalitede ucuz malzeme
function stdMat(o) {
  if (LOWQ()) { const p = Object.assign({}, o); delete p.roughness; delete p.metalness; delete p.envMapIntensity; delete p.normalMap; delete p.normalScale; return new THREE.MeshLambertMaterial(p); }
  return new THREE.MeshStandardMaterial(o);
}
function mat(c) { if (!MATS[c]) MATS[c] = stdMat({ color: c, roughness: 0.75 }); return MATS[c]; }
function applyQuality() {
  const dpr = window.devicePixelRatio || 1;
  renderer.setPixelRatio((S.quality === 'low' ? Math.min(dpr, 1) * 0.75 : S.quality === 'mid' ? Math.min(dpr, 1.35) : Math.min(dpr, 2)) * clamp(S.res || 1, 0.5, 1));
  renderer.shadowMap.enabled = S.quality !== 'low' && S.shadows !== false;
  if (sun) { sun.castShadow = S.quality !== 'low'; const ms = S.quality === 'high' ? 2048 : 1024; if (sun.shadow.mapSize.x !== ms) { sun.shadow.mapSize.set(ms, ms); if (sun.shadow.map) { sun.shadow.map.dispose(); sun.shadow.map = null; } } const r = S.quality === 'high' ? 70 : 42, sc = sun.shadow.camera; sc.left = -r; sc.right = r; sc.top = r; sc.bottom = -r; sc.updateProjectionMatrix(); }
  if (scene && scene.fog) { scene.fog.near = S.viewDist * 0.3; scene.fog.far = S.viewDist; }
  camera.far = S.viewDist + 500; camera.updateProjectionMatrix();
  if (skyMesh) skyMesh.scale.setScalar(camera.far * 1.05);
  if (GRASS.mesh) GRASS.mesh.visible = S.quality !== 'low';
}
function onResize() { renderer.setSize(innerWidth, innerHeight, false); camera.aspect = innerWidth / innerHeight; camera.updateProjectionMatrix(); const c = $('ind'); c.width = innerWidth; c.height = innerHeight; }

// ---------- prosedürel dokular (döşenebilir) ----------
function tileNoise(N, P, oct, seed) {
  const R = seeded(seed), out = new Float32Array(N * N);
  for (let o = 0; o < oct; o++) {
    const p = P << o, g = new Float32Array(p * p); for (let i = 0; i < g.length; i++) g[i] = R();
    const amp = 1 / (1 << o);
    for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
      const fx = x / N * p, fy = y / N * p, ix = Math.floor(fx), iy = Math.floor(fy), tx = fx - ix, ty = fy - iy;
      const sx = tx * tx * (3 - 2 * tx), sy = ty * ty * (3 - 2 * ty);
      const a = g[(iy % p) * p + ix % p], b = g[(iy % p) * p + (ix + 1) % p], c = g[((iy + 1) % p) * p + ix % p], d = g[((iy + 1) % p) * p + (ix + 1) % p];
      out[y * N + x] += amp * lerp(lerp(a, b, sx), lerp(c, d, sx), sy);
    }
  }
  let mn = 1e9, mx = -1e9; for (const v of out) { if (v < mn) mn = v; if (v > mx) mx = v; }
  for (let i = 0; i < out.length; i++) out[i] = (out[i] - mn) / (mx - mn); return out;
}
function canvasTex(N, draw, opts = {}) {
  const c = document.createElement('canvas'); c.width = c.height = N; const g = c.getContext('2d'); draw(g, N);
  const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 4;
  if (!opts.data) t.colorSpace = THREE.SRGBColorSpace; return t;
}
function fromField(N, f, toRGB) { return (g) => { const im = g.createImageData(N, N); for (let i = 0; i < N * N; i++) { const [r, gg, b, a] = toRGB(f[i], i); im.data[i * 4] = r; im.data[i * 4 + 1] = gg; im.data[i * 4 + 2] = b; im.data[i * 4 + 3] = a == null ? 255 : a; } g.putImageData(im, 0, 0); }; }
function makeTextures() {
  const N = 256, n1 = tileNoise(N, 8, 5, 11);
  TEX.noise = canvasTex(N, fromField(N, n1, v => { const k = 175 + v * 80; return [k, k, k]; }));
  TEX.plaster = canvasTex(N, fromField(N, tileNoise(N, 16, 4, 21), (v, i) => { const st = n1[i] > 0.78 ? (n1[i] - 0.78) * 260 : 0; const k = 222 + v * 33 - st; return [k, k - 2, k - 6]; }));
  TEX.brick = canvasTex(N, g => {
    g.fillStyle = '#d8d0c8'; g.fillRect(0, 0, N, N); const bh = N / 8, bw = N / 4;
    for (let r = 0; r < 8; r++) for (let c = -1; c < 5; c++) { const x = c * bw + (r % 2 ? bw / 2 : 0), k = 150 + Math.floor(Math.random() * 60); g.fillStyle = `rgb(${k + 40},${k - 10},${k - 30})`; g.fillRect(x + 2, r * bh + 2, bw - 4, bh - 4); }
  });
  TEX.metal = canvasTex(N, g => { for (let x = 0; x < N; x++) { const k = 170 + 50 * Math.sin(x / N * Math.PI * 24); g.fillStyle = `rgb(${k},${k},${k})`; g.fillRect(x, 0, 1, N); } g.globalAlpha = 0.25; g.drawImage(TEX.noise.image, 0, 0); });
  TEX.concrete = canvasTex(N, fromField(N, tileNoise(N, 32, 3, 31), v => { const k = 160 + v * 60; return [k, k, k]; }));
  TEX.wood = canvasTex(N, fromField(N, tileNoise(N, 4, 4, 41), (v, i) => { const y = Math.floor(i / N), k = 150 + 60 * Math.sin(v * 30 + (y % 32 < 1 ? 3 : 0)); return [k + 30, k, k - 40]; }));
  // su normal haritası
  const wn = tileNoise(N, 8, 4, 51);
  TEX.waterN = canvasTex(N, fromField(N, wn, (v, i) => { const x = i % N, y = Math.floor(i / N); const dx = wn[y * N + (x + 1) % N] - wn[y * N + (x + N - 1) % N], dy = wn[((y + 1) % N) * N + x] - wn[((y + N - 1) % N) * N + x]; return [128 + dx * 500, 128 + dy * 500, 255]; }), { data: true });
  // çimen yaprağı (alfa)
  TEX.blade = canvasTex(128, g => {
    g.clearRect(0, 0, 128, 128);
    for (let i = 0; i < 22; i++) { const x = 6 + Math.random() * 116, h = 60 + Math.random() * 66, w = 3 + Math.random() * 4, lean = (Math.random() - 0.5) * 30; const gr = g.createLinearGradient(0, 128, 0, 128 - h); gr.addColorStop(0, '#3d5a22'); gr.addColorStop(1, Math.random() < 0.3 ? '#b8b870' : '#8cb050'); g.fillStyle = gr; g.beginPath(); g.moveTo(x - w, 128); g.quadraticCurveTo(x + lean * 0.3, 128 - h * 0.6, x + lean, 128 - h); g.quadraticCurveTo(x + lean * 0.3 + w * 0.3, 128 - h * 0.6, x + w, 128); g.fill(); }
  });
  TEX.blade.wrapS = TEX.blade.wrapT = THREE.ClampToEdgeWrapping;
  TEX.leaves = canvasTex(N, g => { g.fillStyle = '#c8c8c8'; g.fillRect(0, 0, N, N); const R = seeded(7); for (let i = 0; i < 900; i++) { const x = R() * N, y = R() * N, r = 3 + R() * 6, k = 120 + R() * 135; g.fillStyle = `rgb(${k},${k},${k})`; g.save(); g.translate(x, y); g.rotate(R() * 6.28); g.beginPath(); g.ellipse(0, 0, r, r * 0.5, 0, 0, 6.28); g.fill(); g.restore(); } });
  const c1 = tileNoise(N, 4, 3, 61), c2 = tileNoise(N, 6, 3, 62), c3 = tileNoise(N, 8, 2, 63);
  TEX.camo = canvasTex(N, fromField(N, c1, (v, i) => { const a = c2[i], b = c3[i]; if (b > 0.62) return [62, 58, 46]; if (a > 0.58) return [110, 96, 64]; if (v > 0.52) return [88, 104, 64]; return [150, 152, 118]; }));
  TEX.fabric = canvasTex(N, fromField(N, tileNoise(N, 32, 2, 71), (v, i) => { const x = i % N, y = Math.floor(i / N), w = ((x + y) % 4 < 2 ? 8 : -8); const k = 200 + v * 40 + w; return [k, k, k]; }));
  TEX.soft = canvasTex(64, g => { const gr = g.createRadialGradient(32, 32, 0, 32, 32, 32); gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(0.5, 'rgba(255,255,255,.45)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = gr; g.fillRect(0, 0, 64, 64); });
  TEX.flash = canvasTex(64, g => { g.translate(32, 32); for (let i = 0; i < 6; i++) { g.rotate(Math.PI / 3); const gr = g.createLinearGradient(0, 0, 30, 0); gr.addColorStop(0, 'rgba(255,240,200,1)'); gr.addColorStop(1, 'rgba(255,150,40,0)'); g.fillStyle = gr; g.beginPath(); g.moveTo(0, -3); g.lineTo(30, 0); g.lineTo(0, 3); g.fill(); } const gr = g.createRadialGradient(0, 0, 0, 0, 0, 14); gr.addColorStop(0, 'rgba(255,255,230,1)'); gr.addColorStop(1, 'rgba(255,180,60,0)'); g.fillStyle = gr; g.fillRect(-16, -16, 32, 32); });
}
// kutu tipi UV (dünya ölçeğinde doku)
function boxUV(g, s) {
  const p = g.attributes.position, n = g.attributes.normal, uv = new Float32Array(p.count * 2);
  for (let i = 0; i < p.count; i++) {
    const ax = Math.abs(n.getX(i)), ay = Math.abs(n.getY(i)), az = Math.abs(n.getZ(i)), x = p.getX(i), y = p.getY(i), z = p.getZ(i);
    if (ay >= ax && ay >= az) { uv[i * 2] = x * s; uv[i * 2 + 1] = z * s; } else if (ax >= az) { uv[i * 2] = z * s; uv[i * 2 + 1] = y * s; } else { uv[i * 2] = x * s; uv[i * 2 + 1] = y * s; }
  }
  g.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); return g;
}
const _m4 = () => new THREE.Matrix4(), _v = (x, y, z) => new THREE.Vector3(x, y, z);
function P(geo, x, y, z, sx, sy, sz, col, rx = 0, ry = 0, rz = 0) {
  const m = _m4().compose(_v(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz)), _v(sx, sy, sz));
  return { geo, m, col };
}
function merge(parts, uvScale) {
  const pos = [], nor = [], col = [], c = new THREE.Color();
  for (const p of parts) {
    let g = p.geo.index ? p.geo.toNonIndexed() : p.geo.clone(); g.applyMatrix4(p.m);
    const a = g.attributes.position.array, n = g.attributes.normal.array; c.set(p.col);
    const jit = p.jit || 0;
    for (let i = 0; i < a.length; i++) { pos.push(a[i]); nor.push(n[i]); }
    for (let i = 0; i < a.length / 3; i++) { const k = jit ? 1 + (Math.random() - 0.5) * jit : 1; col.push(c.r * k, c.g * k, c.b * k); }
    g.dispose();
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
  g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  boxUV(g, uvScale || 0.5); g.computeBoundingSphere(); return g;
}

// ================== DÜNYA DÜZENİ ==================
const TOWNS = [
  { name: 'Liman', x: -380, z: 260, r: 95, n: 13, port: true }, { name: 'Askeri Üs', x: 330, z: -330, r: 105, n: 11, mil: true },
  { name: 'Değirmen', x: -130, z: -170, r: 80, n: 10 }, { name: 'Merkez', x: 50, z: 120, r: 115, n: 17 },
  { name: 'Çiftlik', x: 370, z: 230, r: 80, n: 8, farm: true }, { name: 'Tepe Köyü', x: -360, z: -330, r: 75, n: 9 },
  { name: 'Okul', x: 200, z: -60, r: 55, n: 5 }, { name: 'Sahil', x: -80, z: 430, r: 60, n: 6 }
];
const FLAT = [], BUILD = [], WALLS = [], OBST = [], CARS_AT = [], ROADS = [], PROPS = [];
let HGT = null; const WGRID = new Map(), OGRID = new Map();
function hBase(x, z) {
  let h = 15 * Math.sin(x * 0.0061 + 1.3) * Math.cos(z * 0.0053 - 0.7) + 8 * Math.sin(x * 0.013 + z * 0.0091 + 2) + 4 * Math.cos(x * 0.031 - z * 0.027) + 1.6 * Math.sin(x * 0.071 + z * 0.053) + 13;
  h += 34 * Math.exp(-((x - 230) ** 2 + (z + 90) ** 2) / 33800) + 24 * Math.exp(-((x + 290) ** 2 + (z - 10) ** 2) / 24200);
  h += 0.35 * Math.sin(x * 0.21 + z * 0.17) + 0.25 * Math.cos(x * 0.33 - z * 0.29);
  const a = Math.atan2(z, x), R = HALF * (0.87 + 0.06 * Math.sin(3 * a + 1) + 0.04 * Math.cos(5 * a));
  const f = smooth(0.8, 1.0, Math.hypot(x, z) / R);
  return h * (1 - f) - 14 * f;
}
function hFlat(x, z) {
  let h = hBase(x, z);
  for (const F of FLAT) { const d = dist2(x, z, F.x, F.z); if (d < F.r * 1.2) h = lerp(h, F.base, 1 - smooth(F.r * 0.75, F.r * 1.2, d)); }
  return h;
}
function groundH(x, z) {
  const gx = (x + HALF) / GRID_S, gz = (z + HALF) / GRID_S;
  if (gx < 0 || gz < 0 || gx >= GRID_N || gz >= GRID_N) return -14;
  const i = Math.floor(gx), j = Math.floor(gz), fx = gx - i, fz = gz - j, W = GRID_N + 1;
  const h00 = HGT[i * W + j], h10 = HGT[(i + 1) * W + j], h01 = HGT[i * W + j + 1], h11 = HGT[(i + 1) * W + j + 1];
  return fx + fz <= 1 ? h00 + (h10 - h00) * fx + (h01 - h00) * fz : h11 + (h01 - h11) * (1 - fx) + (h10 - h11) * (1 - fz);
}
function floorAt(x, z, y) {
  let g = groundH(x, z);
  const b = buildingAt(x, z);
  if (b) {
    if (y >= b.roof - 0.6) return Math.max(g, b.roof);
    let f = b.y;
    if (b.lvl) {
      // merdiven: rampa yüksekliği (basamak yüksekliğinden alçaksa basılır)
      const s = b.stair, sh = stairH(b, x, z);
      if (sh != null && sh <= y + 0.65) f = Math.max(f, sh);
      if (y >= b.lvl - 0.65 && !inStair(b, x, z, 0)) f = Math.max(f, b.lvl);
    }
    g = Math.max(g, f);
  }
  return g;
}
function inStair(b, x, z, m) { const s = b.stair; if (!s) return false; const u = s.ax === 'x' ? x : z, v = s.ax === 'x' ? z : x; return u > s.u0 - 0.1 - m && u < s.u1 + m && v > s.v0 - 0.05 - m && v < s.v1 + 0.1 + m; }
function stairH(b, x, z) { const s = b.stair; if (!s) return null; const u = s.ax === 'x' ? x : z, v = s.ax === 'x' ? z : x; if (v < s.v0 - 0.05 || v > s.v1 + 0.05 || u < s.u0 - 0.3 || u > s.u1 + 0.05) return null; return s.y0 + (s.y1 - s.y0) * clamp((u - s.u0) / (s.u1 - s.u0), 0, 1); }
function buildingAt(x, z) {
  for (const id of cellList(WGRID, x, z, 16)) { const w = WALLS[id]; if (w.b != null) { const b = BUILD[w.b]; if (Math.abs(x - b.x) < b.w / 2 && Math.abs(z - b.z) < b.d / 2) return b; } }
  return null;
}
const ck = (cx, cz) => cx * 10007 + cz;
function cellList(G, x, z, cs) { return G.get(ck(Math.floor(x / cs), Math.floor(z / cs))) || []; }
function gridAdd(G, cs, minX, maxX, minZ, maxZ, id) {
  for (let cx = Math.floor(minX / cs); cx <= Math.floor(maxX / cs); cx++) for (let cz = Math.floor(minZ / cs); cz <= Math.floor(maxZ / cs); cz++) {
    const k = ck(cx, cz); let l = G.get(k); if (!l) G.set(k, l = []); if (!l.includes(id)) l.push(id);
  }
}
function addWallBox(minX, maxX, minY, maxY, minZ, maxZ, extra) { const id = WALLS.length; WALLS.push(Object.assign({ minX, maxX, minY, maxY, minZ, maxZ, b: null }, extra || {})); gridAdd(WGRID, 16, minX, maxX, minZ, maxZ, id); return id; }
function roadDist(x, z) { let best = 1e9; for (const r of ROADS) { const dx = r.bx - r.ax, dz = r.bz - r.az, L = dx * dx + dz * dz, t = clamp(((x - r.ax) * dx + (z - r.az) * dz) / L, 0, 1), d = dist2(x, z, r.ax + dx * t, r.az + dz * t); if (d < best) best = d; } return best; }

function genLayout() {
  const R = seeded(1234);
  const rr = (a, b) => a + R() * (b - a);
  for (const T of TOWNS) { T.base = Math.max(3, hBase(T.x, T.z)); FLAT.push({ x: T.x, z: T.z, r: T.r, base: T.base }); }
  // yollar: her kasabayı en yakın iki kasabaya bağla
  const seen = new Set();
  for (const A of TOWNS) {
    const near = TOWNS.filter(B => B !== A).sort((p, q) => dist2(A.x, A.z, p.x, p.z) - dist2(A.x, A.z, q.x, q.z)).slice(0, 2);
    for (const B of near) { const k = [A.name, B.name].sort().join('-'); if (seen.has(k)) continue; seen.add(k); const mx = (A.x + B.x) / 2 + rr(-40, 40), mz = (A.z + B.z) / 2 + rr(-40, 40); ROADS.push({ ax: A.x, az: A.z, bx: mx, bz: mz }, { ax: mx, az: mz, bx: B.x, bz: B.z }); }
  }
  const rects = [];
  const ok = (x, z, w, d, m) => rects.every(q => Math.abs(q.x - x) > (q.w + w) / 2 + m || Math.abs(q.z - z) > (q.d + d) / 2 + m);
  for (const T of TOWNS) {
    let n = 0, tries = 0;
    while (n < T.n && tries++ < 400) {
      const big = (T.mil || T.farm) && R() < 0.45;
      let w = big ? rr(16, 22) : rr(8, 14), d = big ? rr(12, 16) : rr(7, 11);
      if (R() < 0.5) [w, d] = [d, w];
      const a = R() * Math.PI * 2, rad = Math.sqrt(R()) * T.r * 0.78, x = T.x + Math.cos(a) * rad, z = T.z + Math.sin(a) * rad;
      if (!ok(x, z, w, d, 6)) continue;
      const two = !big && !T.mil && Math.min(w, d) >= 8 && R() < 0.5;
      rects.push({ x, z, w, d, y: T.base, h: big ? 5.5 : two ? 6.4 : 3.2, two, mil: !!T.mil, barn: !!T.farm && big, town: T.name, brick: R() < 0.35 }); n++;
    }
  }
  let solo = 0, tries = 0;
  while (solo < 26 && tries++ < 2000) {
    const x = rr(-HALF * 0.8, HALF * 0.8), z = rr(-HALF * 0.8, HALF * 0.8), hb = hBase(x, z);
    if (hb < 3 || hb > 34) continue;
    if (TOWNS.some(T => dist2(x, z, T.x, T.z) < T.r + 40)) continue;
    const w = rr(8, 11), d = rr(7, 10); if (!ok(x, z, w, d, 30)) continue;
    FLAT.push({ x, z, r: 13, base: hb }); rects.push({ x, z, w, d, y: hb, h: 3.2, mil: false, town: null, brick: R() < 0.5 }); solo++;
  }
  const W = GRID_N + 1; HGT = new Float32Array(W * W);
  for (let i = 0; i < W; i++) for (let j = 0; j < W; j++) HGT[i * W + j] = hFlat(-HALF + i * GRID_S, -HALF + j * GRID_S);
  const t = 0.3;
  rects.forEach((q, bi) => {
    const side = Math.floor(R() * 4), b = Object.assign(q, { id: bi, roof: q.y + q.h + 0.25, spots: [], walls: [], door: null, wins: [], col: pick(['#e8dfc8', '#d9c9a8', '#c98b6e', '#b8bcbc', '#ece2b8', '#bcc8ae', '#dcd0b8', '#f0ece4']) });
    if (q.mil) b.col = pick(['#7a7f6a', '#6a705c', '#8a8a7a']); if (q.barn) b.col = '#8e3b2c';
    const x0 = q.x - q.w / 2, x1 = q.x + q.w / 2, z0 = q.z - q.d / 2, z1 = q.z + q.d / 2, y0 = q.y, y1 = q.y + q.h;
    const addW = (a, bb, c, d2, e, f) => { const id = addWallBox(a, bb, c, d2, e, f, { b: bi }); b.walls.push(id); };
    const sides = [[x0, x1, z1, 0, 1], [x0, x1, z0, 0, -1], [z0, z1, x1, 1, 0], [z0, z1, x0, -1, 0]];
    sides.forEach((s, si) => {
      const [a0, a1, fixed, nx, nz] = s, isZ = si < 2;
      const mk = (u0, u1, ya, yb) => isZ ? addW(u0, u1, ya, yb, fixed - t / 2, fixed + t / 2) : addW(fixed - t / 2, fixed + t / 2, ya, yb, u0, u1);
      const len = a1 - a0;
      if (si === side) {
        const dw = q.mil || q.barn ? 3 : 1.5, off = rr(-len / 2 + dw / 2 + 0.9, len / 2 - dw / 2 - 0.9), c = (a0 + a1) / 2 + off, dl = c - dw / 2, dr = c + dw / 2;
        mk(a0, dl, y0, y1); mk(dr, a1, y0, y1); mk(dl, dr, y0 + (q.mil || q.barn ? 3.4 : 2.3), y1);
        b.door = isZ ? { x: c, z: fixed, nx, nz, w: dw } : { x: fixed, z: c, nx, nz, w: dw };
      } else mk(a0, a1, y0, y1);
      // pencere konumları (dekor)
      if (!q.mil) { const nw = Math.max(1, Math.floor(len / 3.6)); for (let k = 0; k < nw; k++) { const u = a0 + (k + 0.5) * len / nw; b.wins.push({ isZ, fixed, nx, nz, u, lv: 0 }); if (q.two) b.wins.push({ isZ, fixed, nx, nz, u, lv: 1 }); } }
    });
    addWallBox(x0 - 0.2, x1 + 0.2, y1, y1 + 0.25, z0 - 0.2, z1 + 0.2, { b: bi, roof: true });
    // iki katlı ev: ara kat döşemesi + iç merdiven (kapının olmadığı duvar boyunca)
    if (q.two) {
      const lvl = y0 + 3.2, ax = q.w >= q.d ? 'x' : 'z', L = 4.4, SW = 1.15, ins = t / 2 + 0.05;
      const doorFace = side; // 0: z1, 1: z0, 2: x1, 3: x0
      let st;
      if (ax === 'x') { const atZ0 = doorFace !== 1, v0 = atZ0 ? z0 + ins : z1 - ins - SW, u0 = x0 + ins + 1.2; st = { ax, u0, u1: u0 + L, v0, v1: v0 + SW }; }
      else { const atX0 = doorFace !== 3, v0 = atX0 ? x0 + ins : x1 - ins - SW, u0 = z0 + ins + 1.2; st = { ax, u0, u1: u0 + L, v0, v1: v0 + SW }; }
      st.y0 = y0; st.y1 = lvl; b.stair = st; b.lvl = lvl; b.slabs = [];
      const [hx0, hx1, hz0, hz1] = ax === 'x' ? [st.u0 - 0.1, st.u1, st.v0 - 0.05, st.v1 + 0.1] : [st.v0 - 0.05, st.v1 + 0.1, st.u0 - 0.1, st.u1];
      const rx0 = x0 + t / 2, rx1 = x1 - t / 2, rz0 = z0 + t / 2, rz1 = z1 - t / 2;
      for (const [a0, a1, c0, c1] of [[rx0, hx0, rz0, rz1], [hx1, rx1, rz0, rz1], [hx0, hx1, rz0, hz0], [hx0, hx1, hz1, rz1]]) {
        if (a1 - a0 < 0.05 || c1 - c0 < 0.05) continue;
        addWallBox(a0, a1, lvl - 0.22, lvl, c0, c1, { b: bi, roof: true, slab: true }); b.slabs.push([a0, a1, c0, c1]);
      }
    }
    const ns = q.mil ? 5 + Math.floor(R() * 4) : 3 + Math.floor(R() * 3);
    for (let k = 0; k < ns; k++) b.spots.push({ x: q.x + rr(-q.w / 2 + 1, q.w / 2 - 1), z: q.z + rr(-q.d / 2 + 1, q.d / 2 - 1) });
    if (q.two) for (let k = 0; k < 3; k++) { const sx = q.x + rr(-q.w / 2 + 1, q.w / 2 - 1), sz = q.z + rr(-q.d / 2 + 1, q.d / 2 - 1); if (!inStair(b, sx, sz, 0.6)) b.spots.push({ x: sx, z: sz, y: b.lvl, up: true }); }
    BUILD.push(b);
  });
  // aksesuarlar: konteyner, kasa, varil, kum torbası, çit
  const free = (x, z, r) => !buildingAt(x, z) && rects.every(q => Math.abs(q.x - x) > q.w / 2 + r || Math.abs(q.z - z) > q.d / 2 + r) && PROPS.every(p => dist2(p.x, p.z, x, z) > r + p.r);
  for (const T of TOWNS) {
    const cnt = T.mil ? 26 : T.port ? 20 : T.farm ? 12 : 10;
    for (let k = 0; k < cnt; k++) {
      for (let tt = 0; tt < 20; tt++) {
        const a = R() * 6.28, d = Math.sqrt(R()) * T.r * 0.9, x = T.x + Math.cos(a) * d, z = T.z + Math.sin(a) * d;
        let kind = (T.mil || T.port) && R() < 0.4 ? 'container' : pick(['crate', 'crate', 'barrel', 'barrels', T.mil ? 'sandbag' : 'pallet', 'sandbag']);
        const r = kind === 'container' ? 4.5 : 1.6; if (!free(x, z, r)) continue;
        const rot = R() < 0.5 ? 0 : Math.PI / 2, y = T.base;
        const p = { kind, x, z, y, rot, r, col: kind === 'container' ? pick(['#9b3a2c', '#2f5f8a', '#3f6b3a', '#b88a2a', '#6a6a6a']) : null };
        if (kind === 'container') { const hw = rot ? 1.2 : 3, hd = rot ? 3 : 1.2; addWallBox(x - hw, x + hw, y, y + 2.6, z - hd, z + hd, { prop: true }); }
        else if (kind === 'crate') addWallBox(x - 0.6, x + 0.6, y, y + 1.2, z - 0.6, z + 0.6, { prop: true });
        else if (kind === 'sandbag') { const hw = rot ? 0.4 : 1.8, hd = rot ? 1.8 : 0.4; addWallBox(x - hw, x + hw, y, y + 1.0, z - hd, z + hd, { prop: true }); }
        else if (kind === 'pallet') addWallBox(x - 0.6, x + 0.6, y, y + 0.9, z - 0.5, z + 0.5, { prop: true });
        else { OBST.push({ x, z, r: kind === 'barrels' ? 0.75 : 0.35, top: y + 1, y, kind: 'barrel' }); }
        PROPS.push(p); break;
      }
    }
  }
  // ağaç, çalı ve kaya
  let nt = 0; tries = 0;
  while (nt < 1200 && tries++ < 14000) {
    const x = rr(-HALF, HALF), z = rr(-HALF, HALF), h = groundH(x, z);
    if (h < 2 || h > 40) continue;
    if (FLAT.some(F => dist2(x, z, F.x, F.z) < F.r * 0.9)) continue;
    if (roadDist(x, z) < 6) continue;
    const s = rr(0.8, 1.35); OBST.push({ x, z, r: 0.3 * s, top: h + 7 * s, y: h, kind: 'tree', pine: R() < 0.55, s, rot: R() * 6.28 }); nt++;
  }
  let nr = 0; tries = 0;
  while (nr < 280 && tries++ < 5000) {
    const x = rr(-HALF, HALF), z = rr(-HALF, HALF), h = groundH(x, z);
    if (h < 0.5) continue; if (FLAT.some(F => dist2(x, z, F.x, F.z) < F.r)) continue; if (roadDist(x, z) < 5) continue;
    const s = rr(0.7, 2.6); OBST.push({ x, z, r: s * 0.55, top: h + s * 0.75, y: h, kind: 'rock', s, rot: R() * 6.28, v: Math.floor(R() * 3) }); nr++;
  }
  OBST.forEach((o, i) => gridAdd(OGRID, 16, o.x - o.r, o.x + o.r, o.z - o.r, o.z + o.r, i));
  // araçlar yol kenarına
  for (const r of ROADS) {
    if (R() < 0.45) continue; const t2 = rr(0.25, 0.75), x = lerp(r.ax, r.bx, t2) + rr(-3, 3), z = lerp(r.az, r.bz, t2) + rr(-3, 3);
    if (groundH(x, z) > 1.5 && !buildingAt(x, z)) CARS_AT.push({ x, z, yaw: Math.atan2(r.bx - r.ax, r.bz - r.az) + (R() < 0.5 ? Math.PI : 0) });
  }
  for (const T of TOWNS) for (let tt = 0; tt < 40; tt++) { const a = R() * Math.PI * 2, x = T.x + Math.cos(a) * (T.r + 8), z = T.z + Math.sin(a) * (T.r + 8); if (groundH(x, z) > 1.5 && !buildingAt(x, z)) { CARS_AT.push({ x, z, yaw: R() * 6.28 }); break; } }
}

// ================== DÜNYAYI ÇİZ ==================
let terrainMesh, waterMesh, mapCanvas;
const GRASS = { mesh: null, n: 0, cx: 1e9, cz: 1e9 };
function buildWorld() {
  scene = new THREE.Scene();
  const fogCol = new THREE.Color('#b9cbd6'); scene.background = fogCol; scene.fog = new THREE.Fog(fogCol, S.viewDist * 0.3, S.viewDist);
  // gökyüzü + ortam ışığı
  const sunDir = new THREE.Vector3().setFromSphericalCoords(1, THREE.MathUtils.degToRad(90 - 42), THREE.MathUtils.degToRad(150));
  const mkSky = () => { const s = new THREE.Sky(); const u = s.material.uniforms; u.turbidity.value = 3.5; u.rayleigh.value = 1.1; u.mieCoefficient.value = 0.004; u.mieDirectionalG.value = 0.82; u.sunPosition.value.copy(sunDir); u.cloudCoverage.value = 0.38; u.cloudDensity.value = 0.45; return s; };
  skyMesh = mkSky(); skyMesh.scale.setScalar(camera.far * 1.05); skyMesh.frustumCulled = false; scene.add(skyMesh);
  try {
    const pm = new THREE.PMREMGenerator(renderer), es = new THREE.Scene(), s2 = mkSky(); s2.scale.setScalar(60); s2.material.uniforms.cloudCoverage.value = 0; es.add(s2);
    const rt = pm.fromScene(es, 0.02); scene.environment = rt.texture; scene.environmentIntensity = 0.55; pm.dispose();
  } catch (e) { }
  hemi = new THREE.HemisphereLight('#dfeeff', '#6a6a48', LOWQ() ? 1.6 : 0.55); scene.add(hemi);
  sun = new THREE.DirectionalLight('#fff0d8', 2.6); sun.position.copy(sunDir).multiplyScalar(200); scene.add(sun); scene.add(sun.target); sun.userData.dir = sunDir.clone();
  sun.shadow.bias = -0.0004; sun.shadow.normalBias = 0.04; sun.shadow.camera.far = 600;
  flashLight = new THREE.PointLight('#ffc070', 0, 14, 2); scene.add(flashLight);
  // arazi
  const W = GRID_N + 1, pos = new Float32Array(W * W * 3), col = new Float32Array(W * W * 3), uv = new Float32Array(W * W * 2), idx = [];
  const c = new THREE.Color(), sand = new THREE.Color('#cdb98a'), grass = new THREE.Color('#5d7a35'), grass2 = new THREE.Color('#7f8f42'), dry = new THREE.Color('#9a9250'), dirt = new THREE.Color('#8a7356'), rock = new THREE.Color('#6a665c'), road = new THREE.Color('#8f7a5c');
  const RN = seeded(77);
  for (let i = 0; i < W; i++) for (let j = 0; j < W; j++) {
    const k = i * W + j, x = -HALF + i * GRID_S, z = -HALF + j * GRID_S, h = HGT[k];
    pos[k * 3] = x; pos[k * 3 + 1] = h; pos[k * 3 + 2] = z; uv[k * 2] = i / GRID_N * 140; uv[k * 2 + 1] = j / GRID_N * 140;
    const sl = Math.abs(HGT[Math.min(W - 1, i + 1) * W + j] - h) + Math.abs(HGT[i * W + Math.min(W - 1, j + 1)] - h);
    if (h < 2.2) c.copy(sand); else { c.copy(grass).lerp(grass2, 0.5 + 0.5 * Math.sin(x * 0.03) * Math.cos(z * 0.025)); c.lerp(dry, Math.max(0, Math.sin(x * 0.011 + z * 0.007)) * 0.35); if (h > 36 || sl > 7) c.lerp(rock, 0.6); }
    for (const F of FLAT) if (dist2(x, z, F.x, F.z) < F.r * 0.85) { c.lerp(dirt, 0.5); break; }
    if (h > 1.5 && roadDist(x, z) < 5) c.lerp(road, 0.85);
    const v = 0.93 + RN() * 0.1; col[k * 3] = c.r * v; col[k * 3 + 1] = c.g * v; col[k * 3 + 2] = c.b * v;
  }
  for (let i = 0; i < GRID_N; i++) for (let j = 0; j < GRID_N; j++) { const a = i * W + j, b = a + 1, d = a + W, e = d + 1; idx.push(a, b, d, d, b, e); }
  const tg = new THREE.BufferGeometry(); tg.setAttribute('position', new THREE.BufferAttribute(pos, 3)); tg.setAttribute('color', new THREE.BufferAttribute(col, 3)); tg.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); tg.setIndex(idx); tg.computeVertexNormals();
  const tm = stdMat({ vertexColors: true, map: TEX.grass || TEX.noise, roughness: 0.95 });
  tm.onBeforeCompile = sh => {
    sh.fragmentShader = sh.fragmentShader.replace('#include <map_fragment>', `#ifdef USE_MAP
      vec3 t1 = texture2D(map, vMapUv).rgb; vec3 t2 = texture2D(map, vMapUv * 0.131 + 0.37).rgb;
      float l1 = dot(t1, vec3(0.299, 0.587, 0.114)), l2 = dot(t2, vec3(0.299, 0.587, 0.114));
      diffuseColor.rgb *= (0.3 + 1.1 * l1) * (0.7 + 0.55 * l2);
    #endif`);
  };
  terrainMesh = new THREE.Mesh(tg, tm); terrainMesh.receiveShadow = true; scene.add(terrainMesh);
  // su
  TEX.waterN.repeat.set(220, 220);
  waterMesh = new THREE.Mesh(new THREE.PlaneGeometry(MAP * 4, MAP * 4), stdMat({ color: '#1d5c78', roughness: 0.08, metalness: 0.15, transparent: true, opacity: 0.9, normalMap: TEX.waterN, normalScale: new THREE.Vector2(0.35, 0.35) }));
  waterMesh.rotation.x = -Math.PI / 2; waterMesh.position.y = 0; scene.add(waterMesh);
  buildBuildings(); buildProps(); buildNature(); initGrass();
  drawMapCanvas();
}
function buildBuildings() {
  const walls = [], brick = [], metal = [], roof = [], glass = [], trim = [], floor = [];
  for (const b of BUILD) {
    const tgt = b.mil || b.barn ? metal : b.brick ? brick : walls;
    for (const id of b.walls) { const w = WALLS[id]; if (w.roof) continue; tgt.push(P(GEO.box, (w.minX + w.maxX) / 2, (w.minY + w.maxY) / 2, (w.minZ + w.maxZ) / 2, w.maxX - w.minX, w.maxY - w.minY, w.maxZ - w.minZ, b.col)); }
    roof.push(P(GEO.box, b.x, b.roof - 0.125, b.z, b.w + 0.5, 0.25, b.d + 0.5, b.mil ? '#5a5f52' : b.barn ? '#4a4a4a' : '#7a6a60'));
    if (!b.mil && !b.barn) { for (const [dx, dz, sx, sz] of [[0, b.d / 2 + 0.2, b.w + 0.5, 0.15], [0, -b.d / 2 - 0.2, b.w + 0.5, 0.15], [b.w / 2 + 0.2, 0, 0.15, b.d + 0.5], [-b.w / 2 - 0.2, 0, 0.15, b.d + 0.5]]) trim.push(P(GEO.box, b.x + dx, b.roof + 0.25, b.z + dz, sx, 0.5, sz, '#d8d4cc')); }
    floor.push(P(GEO.box, b.x, b.y - 0.1, b.z, b.w - 0.1, 0.2, b.d - 0.1, b.mil ? '#8a8a84' : '#a07850'));
    if (b.lvl) {
      for (const [a0, a1, c0, c1] of b.slabs) { floor.push(P(GEO.box, (a0 + a1) / 2, b.lvl - 0.11, (c0 + c1) / 2, a1 - a0, 0.22, c1 - c0, '#9a7448')); }
      // basamaklar + korkuluk + kat arası şerit (dışta)
      const s = b.stair, n = 14, run = (s.u1 - s.u0) / n, rise = (s.y1 - s.y0) / n, vc = (s.v0 + s.v1) / 2, vw = s.v1 - s.v0;
      for (let i = 0; i < n; i++) { const uc = s.u0 + run * (i + 0.5), top = s.y0 + rise * (i + 1), hgt = Math.max(0.1, top - s.y0);
        floor.push(s.ax === 'x' ? P(GEO.box, uc, s.y0 + hgt / 2, vc, run + 0.01, hgt, vw, '#8a6a46') : P(GEO.box, vc, s.y0 + hgt / 2, uc, vw, hgt, run + 0.01, '#8a6a46')); }
      const rv = s.v0 < (s.ax === 'x' ? b.z : b.x) ? s.v1 + 0.05 : s.v0 - 0.05, ul = s.u1 - s.u0, ang = Math.atan2(s.y1 - s.y0, ul), len = Math.hypot(ul, s.y1 - s.y0);
      const rail = P(GEO.box, s.ax === 'x' ? (s.u0 + s.u1) / 2 : rv, (s.y0 + s.y1) / 2 + 0.95, s.ax === 'x' ? rv : (s.u0 + s.u1) / 2, s.ax === 'x' ? len : 0.06, 0.06, s.ax === 'x' ? 0.06 : len, '#4a3a2a');
      trim.push(rail);
      for (const [dx, dz, sx, sz] of [[0, b.d / 2 + 0.17, b.w + 0.1, 0.1], [0, -b.d / 2 - 0.17, b.w + 0.1, 0.1], [b.w / 2 + 0.17, 0, 0.1, b.d + 0.1], [-b.w / 2 - 0.17, 0, 0.1, b.d + 0.1]]) trim.push(P(GEO.box, b.x + dx, b.lvl - 0.1, b.z + dz, sx, 0.2, sz, '#d8d4cc'));
    }
    roof.push(P(GEO.box, b.x, b.y - 1.2, b.z, b.w + 0.3, 2, b.d + 0.3, '#8a8478'));
    // kapı kasası
    if (b.door) { const d = b.door, isZ = d.nz !== 0, hgt = b.mil || b.barn ? 3.4 : 2.3; for (const s of [-1, 1]) trim.push(P(GEO.box, isZ ? d.x + s * (d.w / 2 + 0.06) : d.x + d.nx * 0.05, b.y + hgt / 2, isZ ? d.z + d.nz * 0.05 : d.z + s * (d.w / 2 + 0.06), isZ ? 0.12 : 0.42, hgt, isZ ? 0.42 : 0.12, '#5a4636')); trim.push(P(GEO.box, isZ ? d.x : d.x + d.nx * 0.05, b.y + hgt + 0.06, isZ ? d.z + d.nz * 0.05 : d.z, isZ ? d.w + 0.24 : 0.42, 0.12, isZ ? 0.42 : d.w + 0.24, '#5a4636')); }
    // pencereler: çerçeve + cam + denizlik
    for (const w of b.wins) {
      const out = 0.16, x = w.isZ ? w.u : w.fixed + w.nx * out, z = w.isZ ? w.fixed + w.nz * out : w.u, y = b.y + 1.55 + (w.lv || 0) * 3.2;
      if (!w.lv && b.door && Math.abs(b.door.x - x) < 1.6 && Math.abs(b.door.z - z) < 1.6) continue;
      const W2 = 1.2, H2 = 1.1, ax = w.isZ ? 1 : 0, az = w.isZ ? 0 : 1, fr = '#efece4';
      glass.push(P(GEO.box, x, y, z, ax ? W2 : 0.04, H2, az ? W2 : 0.04, '#ffffff'));
      for (const s of [-1, 1]) { trim.push(P(GEO.box, x + ax * s * W2 / 2, y, z + az * s * W2 / 2, ax ? 0.08 : 0.1, H2 + 0.08, az ? 0.08 : 0.1, fr)); trim.push(P(GEO.box, x, y + s * H2 / 2, z, ax ? W2 + 0.08 : 0.1, 0.08, az ? W2 + 0.08 : 0.1, fr)); }
      trim.push(P(GEO.box, x, y, z, ax ? 0.05 : 0.11, H2, az ? 0.05 : 0.11, fr));
      trim.push(P(GEO.box, x + w.nx * 0.08, y - H2 / 2 - 0.08, z + w.nz * 0.08, ax ? W2 + 0.3 : 0.25, 0.08, az ? W2 + 0.3 : 0.25, '#b8b4aa'));
    }
  }
  const add = (parts, m, uvs, cast = true) => { if (!parts.length) return; const mesh = new THREE.Mesh(merge(parts, uvs), m); mesh.castShadow = cast; mesh.receiveShadow = true; scene.add(mesh); };
  add(walls, stdMat({ vertexColors: true, map: TEX.plaster, roughness: 0.92 }), 0.35);
  add(brick, stdMat({ vertexColors: true, map: TEX.brick, roughness: 0.9 }), 0.45);
  add(metal, stdMat({ vertexColors: true, map: TEX.metal, roughness: 0.6, metalness: 0.35 }), 0.4);
  add(roof, stdMat({ vertexColors: true, map: TEX.concrete, roughness: 0.95 }), 0.3);
  add(floor, stdMat({ vertexColors: true, map: TEX.wood, roughness: 0.8 }), 0.5, false);
  add(trim, stdMat({ vertexColors: true, roughness: 0.6 }), 0.5);
  add(glass, stdMat({ color: '#25343e', roughness: 0.05, metalness: 0.8, envMapIntensity: 1.6 }), 1, false);
}
function buildProps() {
  const metal = [], wood = [], bags = [];
  for (const p of PROPS) {
    const r = p.rot, y = p.y;
    if (p.kind === 'container') {
      const L = 6, Wd = 2.4, H = 2.6, sx = r ? Wd : L, sz = r ? L : Wd;
      metal.push(P(GEO.box, p.x, y + H / 2, p.z, sx, H, sz, p.col));
      for (let k = -2; k <= 2; k++) metal.push(P(GEO.box, p.x + (r ? 0 : k * 1.2), y + H / 2, p.z + (r ? k * 1.2 : 0), r ? sx + 0.06 : 0.08, H - 0.2, r ? 0.08 : sz + 0.06, p.col));
    } else if (p.kind === 'crate') { wood.push(P(GEO.box, p.x, y + 0.6, p.z, 1.2, 1.2, 1.2, '#9a7448', 0, r)); for (const s of [-1, 1]) wood.push(P(GEO.box, p.x, y + 0.6 + s * 0.52, p.z, 1.24, 0.14, 1.24, '#6a4a2a', 0, r)); }
    else if (p.kind === 'pallet') { for (let k = 0; k < 4; k++) wood.push(P(GEO.box, p.x, y + 0.12 + k * 0.22, p.z, 1.2, 0.12, 1.0, '#a8865a', 0, r + k * 0.05)); }
    else if (p.kind === 'sandbag') { for (let row = 0; row < 3; row++) for (let k = -2; k <= 2; k++) { const o = k * 0.75 + (row % 2) * 0.35; if (Math.abs(o) > 1.8) continue; bags.push(P(GEO.sph, p.x + (r ? 0 : o), y + 0.17 + row * 0.3, p.z + (r ? o : 0), r ? 0.55 : 0.78, 0.34, r ? 0.78 : 0.55, '#b5a37a')); } }
    else { const n = p.kind === 'barrels' ? 3 : 1; for (let k = 0; k < n; k++) { const ox = n > 1 ? Math.cos(k * 2.1) * 0.45 : 0, oz = n > 1 ? Math.sin(k * 2.1) * 0.45 : 0, cc = pick(['#2f5a8a', '#8a2f2a', '#3f6a3a', '#b08a2a']); metal.push(P(GEO.cyl, p.x + ox, y + 0.5, p.z + oz, 0.62, 1, 0.62, cc)); for (const yy of [0.3, 0.7]) metal.push(P(GEO.cyl, p.x + ox, y + yy, p.z + oz, 0.66, 0.05, 0.66, cc)); } }
  }
  const add = (parts, m, s) => { if (!parts.length) return; const mesh = new THREE.Mesh(merge(parts, s), m); mesh.castShadow = true; mesh.receiveShadow = true; scene.add(mesh); };
  add(metal, stdMat({ vertexColors: true, map: TEX.metal, roughness: 0.55, metalness: 0.4 }), 0.5);
  add(wood, stdMat({ vertexColors: true, map: TEX.wood, roughness: 0.85 }), 0.8);
  add(bags, stdMat({ vertexColors: true, map: TEX.noise, roughness: 1 }), 1.5);
}
// gürültüyle şekil bozma (doğal kaya/ağaç tepesi)
function lumpy(geo, amt, seed) { let g0 = geo.clone(); g0.deleteAttribute('normal'); g0.deleteAttribute('uv'); const g = THREE.mergeVertices ? THREE.mergeVertices(g0) : g0, p = g.attributes.position, R = seeded(seed); const k = new Map(); for (let i = 0; i < p.count; i++) { const key = p.getX(i).toFixed(3) + ',' + p.getY(i).toFixed(3) + ',' + p.getZ(i).toFixed(3); if (!k.has(key)) k.set(key, 1 + (R() - 0.5) * amt); const f = k.get(key); p.setXYZ(i, p.getX(i) * f, p.getY(i) * f, p.getZ(i) * f); } g.computeVertexNormals(); return g; }
function buildNature() {
  const RN = seeded(9);
  const pineParts = [P(GEO.cyl6, 0, 2, 0, 0.36, 4, 0.36, '#4a3626')];
  for (let k = 0; k < 5; k++) pineParts.push(Object.assign(P(lumpy(GEO.cone, 0.25, 5 + k), (RN() - 0.5) * 0.2, 2.4 + k * 1.15, (RN() - 0.5) * 0.2, 3.6 - k * 0.6, 2.4, 3.6 - k * 0.6, k % 2 ? '#2f4f2a' : '#36572c', 0, k), { jit: 0.25 }));
  const oakParts = [P(GEO.cyl6, 0, 1.6, 0, 0.5, 3.2, 0.5, '#5a4432'), P(GEO.cyl6, 0.5, 3.2, 0, 0.2, 1.6, 0.2, '#5a4432', 0, 0, -0.6), P(GEO.cyl6, -0.4, 3.3, 0.2, 0.2, 1.5, 0.2, '#5a4432', 0.3, 0, 0.6)];
  const ico1 = new THREE.IcosahedronGeometry(0.5, 1);
  for (let k = 0; k < 7; k++) { const a = k / 7 * 6.28, r = k ? 1.3 : 0; oakParts.push(Object.assign(P(lumpy(ico1, 0.35, 20 + k), Math.cos(a) * r, 4.6 + (k ? (RN() - 0.3) * 1.2 : 0.8), Math.sin(a) * r, 2.8 + RN(), 2.3 + RN() * 0.6, 2.8 + RN(), pick(['#4a6e30', '#56783a', '#3f6428'])), { jit: 0.3 })); }
  const bushParts = []; for (let k = 0; k < 4; k++) bushParts.push(Object.assign(P(lumpy(ico1, 0.4, 40 + k), (RN() - 0.5) * 1.2, 0.45, (RN() - 0.5) * 1.2, 1.3, 1.0, 1.3, pick(['#4a6a2e', '#5a7438'])), { jit: 0.3 }));
  const fol = stdMat({ vertexColors: true, map: TEX.leaves, roughness: 0.95 });
  const trees = OBST.filter(o => o.kind === 'tree'), pines = trees.filter(t => t.pine), oaks = trees.filter(t => !t.pine), rocks = OBST.filter(o => o.kind === 'rock');
  const M4 = new THREE.Matrix4(), Q = new THREE.Quaternion(), E = new THREE.Euler();
  const inst = (geo, list, f, cast) => { const m = new THREE.InstancedMesh(geo, fol, list.length); list.forEach((o, i) => m.setMatrixAt(i, f(o))); m.castShadow = cast; m.receiveShadow = true; scene.add(m); return m; };
  inst(merge(pineParts, 1.2), pines, t => M4.compose(_v(t.x, t.y - 0.1, t.z), Q.setFromEuler(E.set(0, t.rot, 0)), _v(t.s, t.s * 1.1, t.s)), true);
  inst(merge(oakParts, 1.2), oaks, t => M4.compose(_v(t.x, t.y - 0.1, t.z), Q.setFromEuler(E.set(0, t.rot, 0)), _v(t.s, t.s, t.s)), true);
  // çalılar (görsel)
  const RB = seeded(5), bushes = []; for (let i = 0; i < 1500 && bushes.length < 900; i++) { const x = (RB() - 0.5) * MAP, z = (RB() - 0.5) * MAP, h = groundH(x, z); if (h < 2.5 || h > 36 || FLAT.some(F => dist2(x, z, F.x, F.z) < F.r * 0.8) || roadDist(x, z) < 5) continue; bushes.push({ x, y: h, z, s: 0.6 + RB() * 0.7, rot: RB() * 6 }); }
  inst(merge(bushParts, 0.8), bushes, t => M4.compose(_v(t.x, t.y - 0.15, t.z), Q.setFromEuler(E.set(0, t.rot, 0)), _v(t.s, t.s, t.s)), false);
  const rockMat = stdMat({ vertexColors: true, map: TEX.concrete, roughness: 0.9 });
  for (let v = 0; v < 3; v++) {
    const g = merge([Object.assign(P(lumpy(new THREE.IcosahedronGeometry(1, 1), 0.45, 60 + v), 0, 0, 0, 1, 0.7, 1.2, '#8a857a'), { jit: 0.18 })], 0.5);
    const list = rocks.filter(r => r.v === v); if (!list.length) continue;
    const m = new THREE.InstancedMesh(g, rockMat, list.length); list.forEach((r, i) => m.setMatrixAt(i, M4.compose(_v(r.x, r.y + r.s * 0.15, r.z), Q.setFromEuler(E.set(0, r.rot, 0)), _v(r.s, r.s, r.s)))); m.castShadow = true; m.receiveShadow = true; scene.add(m);
  }
}
// ---------- çimenler (oyuncunun etrafında) ----------
function initGrass() {
  const geo = new THREE.BufferGeometry(), pos = [], uv = [], nor = [];
  for (let k = 0; k < 3; k++) { const a = k / 3 * Math.PI, c = Math.cos(a) * 0.5, s = Math.sin(a) * 0.5, h = 0.5; pos.push(-c, 0, -s, c, 0, s, c, h, s, -c, 0, -s, c, h, s, -c, h, -s); uv.push(0, 0, 1, 0, 1, 1, 0, 0, 1, 1, 0, 1); for (let i = 0; i < 6; i++) nor.push(0, 1, 0); }
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); geo.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
  const m = new THREE.MeshLambertMaterial({ map: TEX.blade, alphaTest: 0.45, side: THREE.DoubleSide, color: '#9aa27a' });
  m.onBeforeCompile = sh => { sh.uniforms.uTime = UNIF.time; sh.vertexShader = 'uniform float uTime;\n' + sh.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>
    vec4 wp = instanceMatrix * vec4(0.0, 0.0, 0.0, 1.0);
    float sway = sin(uTime * 1.8 + wp.x * 0.35 + wp.z * 0.27) * 0.12 + sin(uTime * 3.1 + wp.x) * 0.04;
    transformed.x += sway * position.y; transformed.z += sway * 0.6 * position.y;`); };
  GRASS.n = 7000; GRASS.mesh = new THREE.InstancedMesh(geo, m, GRASS.n); GRASS.mesh.frustumCulled = false; GRASS.mesh.count = 0; GRASS.mesh.receiveShadow = true;
  GRASS.mesh.visible = S.quality !== 'low'; scene.add(GRASS.mesh);
}
function updGrass(x, z) {
  if (!GRASS.mesh || !GRASS.mesh.visible) return;
  if (dist2(x, z, GRASS.cx, GRASS.cz) < 4) return; GRASS.cx = x; GRASS.cz = z;
  const R2 = S.quality === 'high' ? 42 : 30, cs = 1.15, M4 = new THREE.Matrix4(), Q = new THREE.Quaternion(), E = new THREE.Euler(), V = new THREE.Vector3(), SC = new THREE.Vector3();
  let n = 0; const ci = Math.floor(x / cs), cj = Math.floor(z / cs), rc = Math.ceil(R2 / cs);
  for (let i = -rc; i <= rc && n < GRASS.n; i++) for (let j = -rc; j <= rc && n < GRASS.n; j++) {
    const gi = ci + i, gj = cj + j; let hsh = Math.sin(gi * 127.1 + gj * 311.7) * 43758.5453; hsh -= Math.floor(hsh);
    if (hsh < 0.25) continue;
    const px = (gi + hsh) * cs, pz = (gj + ((hsh * 7.31) % 1)) * cs, d = dist2(px, pz, x, z); if (d > R2) continue;
    const h = groundH(px, pz); if (h < 2.4 || h > 36) continue; if (Math.abs(groundH(px + 3, pz) - h) + Math.abs(groundH(px, pz + 3) - h) > 2.4) continue;
    if (roadDist(px, pz) < 4.2) continue; if (buildingAt(px, pz)) continue;
    let inTown = false; for (const F of FLAT) if (dist2(px, pz, F.x, F.z) < F.r * 0.7) { inTown = hsh < 0.8; break; } if (inTown) continue;
    const s = (0.65 + hsh * 0.5) * (1 - smooth(R2 * 0.7, R2, d) * 0.85);
    M4.compose(V.set(px, h - 0.05, pz), Q.setFromEuler(E.set(0, hsh * 6.28, 0)), SC.set(s, s * (0.75 + hsh * 0.5), s)); GRASS.mesh.setMatrixAt(n++, M4);
  }
  GRASS.mesh.count = n; GRASS.mesh.instanceMatrix.needsUpdate = true;
}
function drawMapCanvas() {
  const N = 512; mapCanvas = document.createElement('canvas'); mapCanvas.width = mapCanvas.height = N;
  const g = mapCanvas.getContext('2d'), im = g.createImageData(N, N);
  for (let py = 0; py < N; py++) for (let px = 0; px < N; px++) {
    const x = -HALF + (px + 0.5) / N * MAP, z = -HALF + (py + 0.5) / N * MAP, h = groundH(x, z), k = (py * N + px) * 4;
    let r, gg, b;
    if (h < 0) { const d = clamp(-h / 14, 0, 1); r = 60 - 30 * d; gg = 130 - 50 * d; b = 170 - 30 * d; }
    else if (h < 2.2) { r = 214; gg = 196; b = 142; }
    else { const s = clamp(h / 45, 0, 1); r = 100 + 60 * s; gg = 135 + 10 * s; b = 70 + 50 * s; }
    im.data[k] = r; im.data[k + 1] = gg; im.data[k + 2] = b; im.data[k + 3] = 255;
  }
  g.putImageData(im, 0, 0);
  const sc = N / MAP; g.strokeStyle = 'rgba(150,120,80,.9)'; g.lineWidth = 2; for (const r of ROADS) { g.beginPath(); g.moveTo((r.ax + HALF) * sc, (r.az + HALF) * sc); g.lineTo((r.bx + HALF) * sc, (r.bz + HALF) * sc); g.stroke(); }
  g.fillStyle = '#5a5248';
  for (const b of BUILD) g.fillRect((b.x - b.w / 2 + HALF) * sc, (b.z - b.d / 2 + HALF) * sc, Math.max(2, b.w * sc), Math.max(2, b.d * sc));
}
// ---------- çarpışma / görüş ----------
function segAabb(ax, ay, az, bx, by, bz, w) {
  let t0 = 0, t1 = 1; const d = [bx - ax, by - ay, bz - az], o = [ax, ay, az], mn = [w.minX, w.minY, w.minZ], mx = [w.maxX, w.maxY, w.maxZ];
  for (let i = 0; i < 3; i++) {
    if (Math.abs(d[i]) < 1e-9) { if (o[i] < mn[i] || o[i] > mx[i]) return -1; continue; }
    let ta = (mn[i] - o[i]) / d[i], tb = (mx[i] - o[i]) / d[i]; if (ta > tb) { const s = ta; ta = tb; tb = s; }
    if (ta > t0) t0 = ta; if (tb < t1) t1 = tb; if (t0 > t1) return -1;
  }
  return t0;
}
function segWorld(ax, ay, az, bx, by, bz, terrain = true) {
  let best = 2; const len = Math.hypot(bx - ax, bz - az), steps = Math.max(1, Math.ceil(len / 12)), seen = new Set();
  for (let s = 0; s <= steps; s++) {
    const x = lerp(ax, bx, s / steps), z = lerp(az, bz, s / steps);
    for (let ox = -1; ox <= 1; ox++) for (let oz = -1; oz <= 1; oz++) {
      for (const id of cellList(WGRID, x + ox * 8, z + oz * 8, 16)) { if (seen.has(id)) continue; seen.add(id); const t = segAabb(ax, ay, az, bx, by, bz, WALLS[id]); if (t >= 0 && t < best) best = t; }
    }
    for (const id of cellList(OGRID, x, z, 16)) {
      const k = 'o' + id; if (seen.has(k)) continue; seen.add(k); const o = OBST[id];
      const t = segCyl(ax, az, bx, bz, o.x, o.z, o.r); if (t >= 0 && t < best) { const y = lerp(ay, by, t); if (y < o.top && y > o.y - 1) best = t; }
    }
  }
  if (terrain) {
    const n = Math.max(2, Math.ceil(Math.hypot(bx - ax, by - ay, bz - az) / 4));
    for (let i = 1; i <= n; i++) { const t = i / n; if (t >= best) break; if (lerp(ay, by, t) < groundH(lerp(ax, bx, t), lerp(az, bz, t))) { best = Math.min(best, t); break; } }
  }
  return best <= 1 ? best : -1;
}
function segCyl(ax, az, bx, bz, cx, cz, r) {
  const dx = bx - ax, dz = bz - az, fx = ax - cx, fz = az - cz, a = dx * dx + dz * dz; if (a < 1e-9) return -1;
  const b = 2 * (fx * dx + fz * dz), c = fx * fx + fz * fz - r * r, disc = b * b - 4 * a * c; if (disc < 0) return -1;
  const sq = Math.sqrt(disc), t1 = (-b - sq) / (2 * a), t2 = (-b + sq) / (2 * a);
  if (t1 >= 0 && t1 <= 1) return t1; if (c < 0) return 0; if (t2 >= 0 && t2 <= 1) return t2; return -1;
}
function collide(o, r) {
  for (let it = 0; it < 2; it++) {
    for (const id of cellList(WGRID, o.x, o.z, 16)) {
      const w = WALLS[id]; if (w.roof) continue; if (o.y + 1.2 < w.minY || o.y + 0.3 > w.maxY) continue;
      const cx = clamp(o.x, w.minX, w.maxX), cz = clamp(o.z, w.minZ, w.maxZ), dx = o.x - cx, dz = o.z - cz, d = Math.hypot(dx, dz);
      if (d < r) {
        if (d > 1e-5) { o.x = cx + dx / d * r; o.z = cz + dz / d * r; }
        else { const px = Math.min(o.x - w.minX, w.maxX - o.x), pz = Math.min(o.z - w.minZ, w.maxZ - o.z); if (px < pz) o.x = (o.x - w.minX < w.maxX - o.x) ? w.minX - r : w.maxX + r; else o.z = (o.z - w.minZ < w.maxZ - o.z) ? w.minZ - r : w.maxZ + r; }
        o.hitWall = true;
      }
    }
    for (const id of cellList(OGRID, o.x, o.z, 16)) {
      const ob = OBST[id]; if (o.y > ob.top) continue; const dx = o.x - ob.x, dz = o.z - ob.z, d = Math.hypot(dx, dz), m = r + ob.r;
      if (d < m && d > 1e-5) { o.x = ob.x + dx / d * m; o.z = ob.z + dz / d * m; o.hitWall = true; }
    }
  }
  o.x = clamp(o.x, -HALF + 2, HALF - 2); o.z = clamp(o.z, -HALF + 2, HALF - 2);
}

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
  const m = c.model; m.G.position.set(c.x, c.y, c.z); const air = c.state === 'fall' || c.state === 'chute'; m.G.rotation.set(0, air && c.airYaw != null ? c.airYaw : c.yaw, air ? -(c.bank || 0) : 0, 'YXZ');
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
const LOOTGEO = {}, ICON = {};
const LVLC = ['#000', '#8a8460', '#4a5236', '#26282a'];
function lootParts(k) {
  const I = ITEMS[k], p = [], hp = Math.PI / 2, B = (x, y, z, sx, sy, sz, c, rx = 0, ry = 0, rz = 0) => p.push(P(GEO.box, x, y, z, sx, sy, sz, c, rx, ry, rz)), C = (x, y, z, d, h, c, rx = 0, rz = 0) => p.push(P(GEO.cyl, x, y, z, d, h, d, c, rx, 0, rz)), Sp = (x, y, z, sx, sy, sz, c) => p.push(P(GEO.sph, x, y, z, sx, sy, sz, c));
  const lv = I.lv || 0;
  switch (I.cat) {
    case 'ammo': { B(0, 0.07, 0, 0.3, 0.14, 0.2, k === 'a12' ? '#7a2a22' : k === 'a9' ? '#5a5a52' : '#4a5a38'); B(0, 0.075, 0.101, 0.2, 0.06, 0.005, '#d8c890'); const n = k === 'a12' ? 3 : 5; for (let i = 0; i < n; i++) for (let j = 0; j < 2; j++) { const x = -0.11 + i * (0.22 / (n - 1)), z = -0.04 + j * 0.08; C(x, 0.17, z, k === 'a12' ? 0.05 : 0.028, 0.07, k === 'a12' ? '#c03a2a' : '#c8a040'); C(x, 0.215, z, k === 'a12' ? 0.05 : 0.02, 0.025, k === 'a12' ? '#b89040' : '#b08030'); } break; }
    case 'heal':
      if (k === 'bandage') { C(0, 0.07, 0, 0.16, 0.12, '#f2efe6', 0, hp); C(0, 0.07, 0, 0.05, 0.125, '#c8c0b0', 0, hp); B(0.03, 0.07, 0.08, 0.06, 0.1, 0.004, '#e8e0d0'); }
      else if (k === 'firstaid') { B(0, 0.08, 0, 0.34, 0.16, 0.24, '#f4f2ee'); B(0, 0.162, 0, 0.14, 0.005, 0.04, '#d02a2a'); B(0, 0.162, 0, 0.04, 0.005, 0.14, '#d02a2a'); B(0, 0.08, 0.121, 0.1, 0.03, 0.005, '#d02a2a'); B(0, 0.08, 0.121, 0.03, 0.1, 0.005, '#d02a2a'); B(0, 0.17, 0, 0.12, 0.03, 0.03, '#888'); }
      else if (k === 'medkit') { B(0, 0.11, 0, 0.42, 0.22, 0.28, '#c8401e'); B(0, 0.222, 0, 0.18, 0.005, 0.05, '#fff'); B(0, 0.222, 0, 0.05, 0.005, 0.18, '#fff'); B(0, 0.24, 0, 0.2, 0.04, 0.04, '#333'); B(0, 0.11, 0.141, 0.4, 0.03, 0.005, '#e8e0d0'); }
      else { C(0, 0.09, 0, 0.1, 0.18, '#1f6fc0'); C(0, 0.185, 0, 0.09, 0.012, '#c8c8c8'); C(0, 0.09, 0, 0.102, 0.06, '#e8e050'); }
      break;
    case 'throw':
      if (k === 'frag') { Sp(0, 0.09, 0, 0.14, 0.16, 0.14, '#3f4a30'); B(0, 0.18, 0, 0.035, 0.05, 0.035, '#777'); B(0.04, 0.15, 0, 0.015, 0.1, 0.03, '#888', 0, 0, 0.25); p.push(P(new THREE.TorusGeometry(0.025, 0.005, 6, 12), -0.03, 0.2, 0, 1, 1, 1, '#aaa', 0, hp)); }
      else { C(0, 0.09, 0, 0.1, 0.18, '#7a8070'); C(0, 0.185, 0, 0.07, 0.02, '#444'); C(0, 0.09, 0, 0.102, 0.04, '#d8d8d0'); B(0.04, 0.15, 0, 0.015, 0.08, 0.03, '#888'); }
      break;
    case 'vest': B(0, 0.05, 0, 0.42, 0.1, 0.5, LVLC[lv]); B(0, 0.11, 0.08, 0.36, 0.04, 0.16, '#2a2a26'); for (const x of [-0.12, 0, 0.12]) B(x, 0.12, 0.12, 0.1, 0.05, 0.11, LVLC[lv]); B(-0.15, 0.06, -0.24, 0.06, 0.08, 0.08, LVLC[lv]); B(0.15, 0.06, -0.24, 0.06, 0.08, 0.08, LVLC[lv]); break;
    case 'helm': p.push(P(GEO.hemi, 0, 0.02, 0, 0.34, 0.3, 0.38, LVLC[lv])); C(0, 0.025, 0, 0.36, 0.025, LVLC[lv]); if (lv === 3) B(0, 0.1, 0.17, 0.18, 0.08, 0.02, '#1a1a1a'); break;
    case 'bag': Sp(0, 0.17, 0, 0.36, 0.42, 0.24, LVLC[lv]); Sp(0, 0.12, 0.11, 0.26, 0.18, 0.1, '#2e2e28'); C(0, 0.38, -0.02, 0.1, 0.32, '#6a6048', 0, hp); B(-0.1, 0.18, -0.12, 0.04, 0.3, 0.02, '#222'); B(0.1, 0.18, -0.12, 0.04, 0.3, 0.02, '#222'); break;
    case 'scope':
      if (k === 'reddot') { B(0, 0.04, 0, 0.06, 0.05, 0.08, '#1a1a1a'); B(0, 0.065, 0.0, 0.05, 0.05, 0.005, '#3a6a8a'); B(0, 0.015, 0, 0.07, 0.02, 0.1, '#222'); }
      else { const L = k === 'x2' ? 0.16 : k === 'x4' ? 0.22 : 0.3; C(0, 0.06, 0, 0.05, L, '#141414', hp); C(0, 0.06, L / 2, 0.07, 0.05, '#141414', hp); C(0, 0.06, -L / 2, 0.065, 0.04, '#141414', hp); C(0, 0.06, L / 2 + 0.026, 0.06, 0.004, '#2a5a7a', hp); C(0, 0.1, 0, 0.025, 0.03, '#222'); B(0, 0.02, 0, 0.04, 0.03, L * 0.5, '#222'); }
      break;
    default:
      if (k === 'ext') { B(-0.025, 0.1, 0, 0.045, 0.2, 0.07, '#1c1c1c', 0.15); B(0.025, 0.1, 0, 0.045, 0.2, 0.07, '#1c1c1c', 0.15); B(0, 0.1, 0, 0.1, 0.03, 0.08, '#444', 0.15); }
      else if (k === 'sup') { C(0, 0.035, 0, 0.06, 0.32, '#151515', hp); C(0, 0.035, 0.16, 0.05, 0.02, '#333', hp); }
      else { B(0, 0.08, 0, 0.035, 0.14, 0.04, '#1c1c1c'); B(0, 0.16, 0, 0.05, 0.02, 0.08, '#2a2a2a'); }
  }
  return p;
}
function lootMesh(k) {
  if (WEAPONS[k]) { const m = new THREE.Mesh(gunGeo(k), MATS.gun); m.rotation.set(0, 0, Math.PI / 2); return m; }
  if (!LOOTGEO[k]) LOOTGEO[k] = merge(lootParts(k), 4);
  return new THREE.Mesh(LOOTGEO[k], MATS.gun);
}
// eşya ikonları: her eşyayı ayrı ışıkla çizip görsele çevir
function makeIcons() {
  const sc = new THREE.Scene(); if (scene && scene.environment) { sc.environment = scene.environment; sc.environmentIntensity = 0.8; }
  sc.add(new THREE.HemisphereLight('#ffffff', '#606070', 1.4)); const dl = new THREE.DirectionalLight('#fff4e0', 3); dl.position.set(2, 4, 3); sc.add(dl); const dl2 = new THREE.DirectionalLight('#a0c0ff', 1.2); dl2.position.set(-3, 1, -2); sc.add(dl2);
  const oc = renderer.getClearColor(new THREE.Color()), oa = renderer.getClearAlpha(); renderer.setClearColor(0x000000, 0);
  const shoot = (k, NW, NH) => {
    const rt = new THREE.WebGLRenderTarget(NW, NH, { samples: 4 }); rt.texture.colorSpace = THREE.SRGBColorSpace;
    const isW = !!WEAPONS[k], m = isW ? new THREE.Mesh(gunGeo(k), MATS.gun) : new THREE.Mesh(LOOTGEO[k] || (LOOTGEO[k] = merge(lootParts(k), 4)), MATS.gun), grp = new THREE.Group(); grp.add(m);
    if (isW) grp.rotation.set(0, Math.PI / 2, 0.05); else grp.rotation.set(0.55, -0.6, 0);
    sc.add(grp); grp.updateMatrixWorld(true);
    const box = new THREE.Box3().setFromObject(grp), c = box.getCenter(new THREE.Vector3()), sz = box.getSize(new THREE.Vector3()), asp = NW / NH, vf = 26 * Math.PI / 180, hf = 2 * Math.atan(Math.tan(vf / 2) * asp);
    const cam = new THREE.PerspectiveCamera(26, asp, 0.01, 50), half = Math.max(sz.x / 2 / Math.tan(hf / 2), sz.y / 2 / Math.tan(vf / 2), sz.z * 0.5 / Math.tan(vf / 2)) * 1.12;
    cam.position.set(c.x, c.y + (isW ? 0 : half * 0.12), c.z + half + sz.z / 2); cam.lookAt(c);
    const buf = new Uint8Array(NW * NH * 4), cv = document.createElement('canvas'); cv.width = NW; cv.height = NH; const g = cv.getContext('2d'), im = g.createImageData(NW, NH);
    renderer.setRenderTarget(rt); renderer.clear(); renderer.render(sc, cam); renderer.readRenderTargetPixels(rt, 0, 0, NW, NH, buf);
    for (let y = 0; y < NH; y++) im.data.set(buf.subarray((NH - 1 - y) * NW * 4, (NH - y) * NW * 4), y * NW * 4);
    g.putImageData(im, 0, 0); sc.remove(grp); rt.dispose(); return cv.toDataURL('image/png');
  };
  for (const k of [...Object.keys(WEAPONS), ...Object.keys(ITEMS)]) { try { ICON[k] = WEAPONS[k] ? shoot(k, 240, 90) : shoot(k, 128, 128); } catch (e) { ICON[k] = ''; } }
  renderer.setRenderTarget(null); renderer.setClearColor(oc, oa);
}
const icon = k => ICON[k] ? `<img class="ico${WEAPONS[k] ? ' w' : ''}" src="${ICON[k]}" alt="">` : '<i class="ico"></i>';
const itemName = k => WEAPONS[k] ? WEAPONS[k].n : ITEMS[k] ? ITEMS[k].n : k;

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

// ================== SOHBET, SESLİ KONUŞMA, EKİP ==================
const QUICK_MSG = ['Düşman burada!', 'Yardım lazım!', 'Bu tarafa gelin', 'Toplanalım', 'Mermi lazım', 'Can lazım', 'Araç var', 'Tamam', 'Bekleyin', 'Teşekkürler', 'Güzel atış!', 'Dikkat, bomba!'];
const CHAT = {
  log: [],
  send(text) {
    text = String(text || '').trim().slice(0, 140); if (!text) return;
    if (!NET.inRoom) { toast('Sohbet için arkadaş odasında olmalısın'); return; }
    NET.send({ t: 'chat', text, name: API.me.username }); this.add(API.me.username, text, true);
  },
  add(name, text, me) {
    this.log.push({ name, text, me, t: Date.now() }); if (this.log.length > 40) this.log.shift();
    if (!me) SFX.tone(0.08, 1200, 1500, 0.06, 'sine');
    this.render();
  },
  render() {
    const row = m => `<div class="${m.me ? 'me' : ''}"><b>${esc(m.name)}:</b> ${esc(m.text)}</div>`;
    const cl = $('chatLog'); if (cl) cl.innerHTML = this.log.filter(m => Date.now() - m.t < 9000).slice(-4).map(row).join('');
    const rl = $('roomChat'); if (rl) { rl.innerHTML = this.log.slice(-30).map(row).join('') || '<div class="note">Henüz mesaj yok</div>'; rl.scrollTop = 1e6; }
    const bl = $('cbLog'); if (bl) { bl.innerHTML = this.log.slice(-20).map(row).join(''); bl.scrollTop = 1e6; }
  },
  open() {
    const b = $('chatBox'); b.classList.toggle('hide'); if (b.classList.contains('hide')) return;
    $('cbQuick').innerHTML = QUICK_MSG.map(q => `<button type="button" data-qm="${esc(q)}">${esc(q)}</button>`).join(''); this.render();
    if (!isTouch()) setTimeout(() => $('cbIn').focus(), 30);
  }
};
setInterval(() => { if (M.on) CHAT.render(); }, 1500);
// ---------- sesli sohbet (sunucu üzerinden aktarım, 16 kHz µ-law) ----------
const VOICE = {
  on: false, spk: true, stream: null, src: null, proc: null, out: null, peers: {}, rate: 16000,
  enc(x) { const s = clamp(x, -1, 1) * 32635, sign = s < 0 ? 0x80 : 0; let v = Math.abs(s) + 132, e = 7; for (let m = 0x4000; (v & m) === 0 && e > 0; m >>= 1) e--; const man = (v >> (e + 3)) & 0x0f; return ~(sign | (e << 4) | man) & 0xff; },
  dec(u) { u = ~u & 0xff; const sign = u & 0x80, e = (u >> 4) & 7, man = u & 0x0f; let v = ((man << 3) + 132) << e; v -= 132; return (sign ? -v : v) / 32768; },
  async toggle() {
    if (!NET.inRoom) { toast('Sesli sohbet için arkadaş odasında olmalısın'); return; }
    if (this.on) { this.stop(); return; }
    try {
      SFX.init(); const ac = SFX.ac; if (!ac) throw new Error('Ses desteklenmiyor');
      this.stream = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true, autoGainControl: true } });
      this.src = ac.createMediaStreamSource(this.stream); this.proc = ac.createScriptProcessor(2048, 1, 1); const z = ac.createGain(); z.gain.value = 0;
      this.src.connect(this.proc); this.proc.connect(z); z.connect(ac.destination);
      const ratio = ac.sampleRate / this.rate;
      this.proc.onaudioprocess = e => {
        if (!this.on || !NET.ws || NET.ws.readyState !== 1) return;
        const d = e.inputBuffer.getChannelData(0); let rms = 0; for (let i = 0; i < d.length; i += 4) rms += d[i] * d[i]; rms = Math.sqrt(rms / (d.length / 4));
        if (rms < 0.012) { if (this.quiet++ > 3) return; } else this.quiet = 0;
        const n = Math.floor(d.length / ratio), o = new Uint8Array(n); for (let i = 0; i < n; i++) { const a = Math.floor(i * ratio), b2 = Math.min(d.length, Math.floor((i + 1) * ratio)); let s = 0; for (let j = a; j < b2; j++) s += d[j]; o[i] = this.enc(s / Math.max(1, b2 - a) * 1.4); }
        NET.ws.send(o.buffer); this.meSpeak = performance.now();
      };
      this.on = true; this.ui(); toast('Mikrofon açık', 'good');
    } catch (e) { toast('Mikrofon açılamadı: ' + (e.name === 'NotAllowedError' ? 'izin verilmedi' : e.message), 'bad'); this.stop(); }
  },
  stop() { this.on = false; try { this.proc && this.proc.disconnect(); this.src && this.src.disconnect(); } catch (e) { } if (this.stream) this.stream.getTracks().forEach(t => t.stop()); this.stream = this.src = this.proc = null; this.ui(); },
  toggleSpk() { this.spk = !this.spk; this.ui(); toast(this.spk ? 'Hoparlör açık' : 'Hoparlör kapalı'); },
  onBinary(buf) {
    if (!this.spk || !SFX.ac) return; const ac = SFX.ac, dv = new DataView(buf), pid = dv.getUint16(0), u = new Uint8Array(buf, 2); if (!u.length) return;
    const ab = ac.createBuffer(1, u.length, this.rate), ch = ab.getChannelData(0); for (let i = 0; i < u.length; i++) ch[i] = this.dec(u[i]);
    const p = this.peers[pid] || (this.peers[pid] = { next: 0, g: null }); if (!p.g) { p.g = ac.createGain(); p.g.gain.value = 1.6 * (S.voiceVol ?? 1); p.g.connect(ac.destination); }
    const s = ac.createBufferSource(); s.buffer = ab; s.connect(p.g); const t = Math.max(ac.currentTime + 0.07, p.next); if (t - ac.currentTime > 0.6) p.next = ac.currentTime + 0.07; s.start(Math.max(ac.currentTime + 0.07, p.next)); p.next = Math.max(ac.currentTime + 0.07, p.next) + ab.duration; p.speak = performance.now();
  },
  speaking(pid) { const p = pid === NET.id ? { speak: this.meSpeak } : this.peers[pid]; return p && performance.now() - (p.speak || 0) < 350; },
  ui() {
    for (const id of ['hMic', 'rMic']) { const b = $(id); if (b) { b.classList.toggle('on', this.on); b.innerHTML = MIC_SVG(this.on) + (id === 'rMic' ? (this.on ? ' Mikrofon açık' : ' Mikrofon kapalı') : ''); } }
    for (const id of ['hSpk', 'rSpk']) { const b = $(id); if (b) { b.classList.toggle('off', !this.spk); b.innerHTML = SPK_SVG(this.spk) + (id === 'rSpk' ? (this.spk ? ' Hoparlör açık' : ' Hoparlör kapalı') : ''); } }
  }
};
const MIC_SVG = on => `<svg viewBox="0 0 24 24"><rect x="9" y="3" width="6" height="11" rx="3" fill="${on ? '#fff' : 'none'}"/><path d="M5 11a7 7 0 0 0 14 0M12 18v3M8 21h8"/>${on ? '' : '<path d="M4 4l16 16" stroke="#ff6a5a"/>'}</svg>`;
const SPK_SVG = on => `<svg viewBox="0 0 24 24"><path d="M4 9h4l5-4v14l-5-4H4z" fill="#fff"/>${on ? '<path d="M16 9a4 4 0 0 1 0 6M18.5 6.5a8 8 0 0 1 0 11"/>' : '<path d="M16 9l5 6M21 9l-5 6" stroke="#ff6a5a"/>'}</svg>`;
// ---------- ekip ----------
const sameTeam = (a, b) => !!a && !!b && !!a.team && a.team === b.team;
function teammates() { return M.me ? M.chars.filter(c => c !== M.me && sameTeam(c, M.me)) : []; }
function canKnock(t) { return M.squad && !t.bot && !t.knocked && M.chars.some(o => o !== t && o.alive && !o.knocked && sameTeam(o, t)); }
function knock(t, a, wname) {
  t.knocked = true; t.hp = 100; t.stance = 2; t.healT = 0; t.reloadT = 0; t.knockBy = a; if (t.inCar) { t.inCar.driver = null; t.inCar = null; }
  HUD.feed(a && a !== t ? a.name : null, 'yere serdi', t.name, (a && a.isPlayer) || t.isPlayer, true);
  if (t === M.me) { HUD.msg('YERE SERİLDİN', 'Takım arkadaşın seni kaldırabilir'); SFX.tone(0.3, 300, 120, 0.6, 'sawtooth'); }
  if (a && a.isPlayer && t !== a) HUD.msg('YERE SERDİN', t.name);
}
function updKnock(dt) {
  const me = M.me; if (!me || !me.alive) return;
  if (me.knocked) {
    me.hp -= dt * 4.2;
    if (me.hp <= 0 || !M.chars.some(o => o !== me && o.alive && !o.knocked && sameTeam(o, me))) die(me, me.knockBy || null, me.hp <= 0 ? 'bleed' : 'bleed');
  }
  // kaldırma
  if (me.revT > 0) {
    const t = me.revTgt; if (!t || !t.alive || !t.knocked || dist2(me.x, me.z, t.x, t.z) > 2.6 || me.moveSpeed > 1 || me.knocked) { me.revT = 0; return; }
    me.revT -= dt; if (me.revT <= 0) { if (t.remote) NET.send({ t: 'revive', to: t.pid, id: t.id }); else revive(t); SFX.tone(0.25, 600, 900, 0.2, 'sine'); }
  }
}
function revive(t) { if (!t.knocked) return; t.knocked = false; t.hp = 15; t.stance = 1; if (t === M.me) HUD.msg('KALDIRILDIN', 'Hemen can bas'); }
function nearKnocked() { const me = M.me; if (!me || me.knocked || !M.squad) return null; for (const t of teammates()) if (t.alive && t.knocked && dist2(me.x, me.z, t.x, t.z) < 2.4) return t; return null; }
// ekip paneli + isim etiketleri
const _tv = new THREE.Vector3();
function updTeamUI() {
  const box = $('team'); if (!box) return;
  if (!M.squad || !M.me) { box.innerHTML = ''; return; }
  const mem = M.chars.filter(c => sameTeam(c, M.me));
  const h = mem.map((c, i) => { const hp = c.alive ? Math.max(0, c.hp) : 0, sp = VOICE.speaking(c.pid); return `<div class="tm ${c.alive ? '' : 'dead'} ${c.knocked ? 'kn' : ''}"><i class="n" style="background:${TEAMC[i % 4]}">${i + 1}</i><span>${esc(c.name)}${sp ? ' 🔊' : ''}</span><b><i style="width:${hp}%"></i></b></div>`; }).join('');
  if (box._h !== h) { box.innerHTML = h; box._h = h; }
}
const TEAMC = ['#ffd24a', '#4aa3ff', '#7fd36b', '#ff7a5a'];
function updTags() {
  const el = $('tags'); if (!el) return; if (!M.squad || !M.me) { el.innerHTML = ''; return; }
  let h = ''; const mem = M.chars.filter(c => sameTeam(c, M.me));
  mem.forEach((c, i) => {
    if (c === M.me || !c.alive) return; _tv.set(c.x, c.y + (c.stance === 2 ? 0.8 : 2.1), c.z).project(camera);
    if (_tv.z > 1 || Math.abs(_tv.x) > 1.1 || Math.abs(_tv.y) > 1.1) return;
    const x = (_tv.x * 0.5 + 0.5) * innerWidth, y = (-_tv.y * 0.5 + 0.5) * innerHeight, d = Math.round(dist2(c.x, c.z, M.me.x, M.me.z));
    h += `<div class="tag ${c.knocked ? 'kn' : ''}" style="left:${x.toFixed(0)}px;top:${y.toFixed(0)}px;--tc:${TEAMC[i % 4]}"><b>${i + 1}</b>${esc(c.name)} · ${d}m${c.knocked ? ' · YERDE' : ''}</div>`;
  });
  el.innerHTML = h;
}

// ================== JİROSKOP NİŞAN + KALİBRASYON ==================
const GYRO = {
  ok: false, listening: false, rate: [0, 0, 0], up: [0, 0, 1], ry: 0, rp: 0, last: 0, iv: 16, samples: null,
  supported() { return typeof DeviceMotionEvent !== 'undefined' && isTouch(); },
  async permit() {
    try { if (typeof DeviceMotionEvent.requestPermission === 'function') { const r = await DeviceMotionEvent.requestPermission(); if (r !== 'granted') throw new Error('izin verilmedi'); } this.ok = true; this.listen(); return true; }
    catch (e) { toast('Hareket sensörüne izin verilmedi', 'bad'); return false; }
  },
  listen() { if (this.listening) return; this.listening = true; addEventListener('devicemotion', e => this.onMotion(e)); },
  onMotion(e) {
    const r = e.rotationRate; if (!r || r.alpha == null) return; this.ok = true;
    const now = performance.now(); if (this.last) this.iv = lerp(this.iv, now - this.last, 0.05); this.last = now; if (e.interval) this.ivReported = e.interval > 1 ? e.interval : e.interval * 1000;
    const w = [r.beta || 0, r.gamma || 0, r.alpha || 0]; // cihaz x, y, z ekseninde derece/sn
    if (this.samples) { this.samples.push(w); return; }
    const g = e.accelerationIncludingGravity; if (g && g.x != null) { const n = Math.hypot(g.x, g.y, g.z) || 1; this.up = [lerp(this.up[0], g.x / n, 0.2), lerp(this.up[1], g.y / n, 0.2), lerp(this.up[2], g.z / n, 0.2)]; }
    const B = S.gyroBias || [0, 0, 0]; for (let i = 0; i < 3; i++) w[i] -= B[i];
    // ekranın sağ ekseni (cihaz koordinatında)
    const ang = ((screen.orientation && screen.orientation.angle) != null ? screen.orientation.angle : (window.orientation || 0)) % 360;
    const right = ang === 90 ? [0, -1, 0] : ang === 270 || ang === -90 ? [0, 1, 0] : ang === 180 ? [-1, 0, 0] : [1, 0, 0];
    const up = this.up, dz = S.gyroDead || 0.6;
    let yawR = w[0] * up[0] + w[1] * up[1] + w[2] * up[2], pitR = w[0] * right[0] + w[1] * right[1] + w[2] * right[2];
    if (Math.abs(yawR) < dz) yawR = 0; if (Math.abs(pitR) < dz) pitR = 0;
    const k = 1 - clamp(S.gyroSmooth || 0, 0, 0.85);
    this.ry = lerp(this.ry, yawR * Math.PI / 180, k); this.rp = lerp(this.rp, pitR * Math.PI / 180, k);
  },
  // her karede: döndürme + tahmin ofseti
  apply(c, dt, aiming, zoom) {
    c.gyY = 0; c.gyP = 0;
    if (!this.ok || !S.gyro || S.gyro === 'off' || (S.gyro === 'scope' && !aiming) || performance.now() - this.last > 250) return;
    const sens = (aiming ? (S.gyroAds || 1) / Math.sqrt(zoom || 1) : 1) * (S.gyroSens || 1);
    const sx = S.gyroInvX ? -1 : 1, sy = S.gyroInvY ? -1 : 1;
    c.yaw += this.ry * dt * sens * sx; c.pitch = clamp(c.pitch + this.rp * dt * sens * sy, -1.35, 1.35);
    const pr = (S.gyroPred || 0) / 1000; c.gyY = this.ry * pr * sens * sx; c.gyP = this.rp * pr * sens * sy;
  },
  // telefon düz yerde dururken ölçüm
  calibrate(onTick) {
    return new Promise(async (res, rej) => {
      if (!this.ok && !(await this.permit())) return rej(new Error('Sensör izni yok'));
      this.samples = []; const t0 = performance.now(), dur = 5000;
      const tick = () => {
        const p = (performance.now() - t0) / dur; onTick(Math.min(1, p), this.samples.length);
        if (p < 1) return setTimeout(tick, 100);
        const sm = this.samples; this.samples = null;
        if (sm.length < 20) return rej(new Error('Sensörden veri gelmedi. Telefonun jiroskopu olmayabilir.'));
        const mean = [0, 1, 2].map(i => sm.reduce((s, w) => s + w[i], 0) / sm.length);
        const std = [0, 1, 2].map(i => Math.sqrt(sm.reduce((s, w) => s + (w[i] - mean[i]) ** 2, 0) / sm.length));
        const maxStd = Math.max(...std);
        if (maxStd > 4) return rej(new Error('Telefon hareket etti. Düz ve sabit bir yere koyup tekrar dene.'));
        const hz = sm.length / (dur / 1000), iv = 1000 / hz;
        res({ bias: mean, noise: maxStd, hz, pred: Math.round(clamp(iv * 1.5 + 8, 12, 60)), dead: +clamp(maxStd * 3, 0.3, 3).toFixed(2) });
      };
      tick();
    });
  }
};
function gyroPanel() {
  const r = S.gyroCal;
  return `<div class="sec">Jiroskop</div>
    ${GYRO.supported() ? '' : '<p class="note">Bu cihazda jiroskop bulunamadı ya da dokunmatik değil. Ayarlar sadece telefonda çalışır.</p>'}
    <div class="set"><label>Jiroskop</label>${seg('gyro', S.gyro || 'off', [['off', 'Kapalı'], ['scope', 'Nişanda'], ['always', 'Her zaman']])}</div>
    <div class="set"><label>Hassasiyet</label><div>${rng('gyroSens', S.gyroSens || 1, 0.2, 3, 0.05)}</div></div>
    <div class="set"><label>Nişan/dürbün hassasiyeti</label><div>${rng('gyroAds', S.gyroAds || 1, 0.2, 3, 0.05)}</div></div>
    <div class="set"><label>Gecikme telafisi (ms)</label><div>${rng('gyroPred', S.gyroPred || 0, 0, 80, 1)}</div></div>
    <div class="set"><label>Titreme filtresi</label><div>${rng('gyroSmooth', S.gyroSmooth || 0, 0, 0.8, 0.05)}</div></div>
    <div class="set"><label>Yatay ters</label><input type="checkbox" data-chk="gyroInvX" ${S.gyroInvX ? 'checked' : ''}></div>
    <div class="set"><label>Dikey ters</label><input type="checkbox" data-chk="gyroInvY" ${S.gyroInvY ? 'checked' : ''}></div>
    <div class="note" id="gyroInfo">${r ? `Son kalibrasyon: ${r.hz} Hz veri hızı · kayma ${r.drift}°/sn · gürültü ${r.noise}°/sn` : 'Henüz kalibre edilmedi.'}</div>
    <button id="gyroCal" class="primary" style="margin-top:8px">Kalibre et (telefonu düz yere koy)</button>
    <p class="note">Gecikme telafisi nişangahı elinin gideceği yere önden götürür. Nişangah hedefi geçip geri dönüyorsa düşür, hâlâ geride kalıyorsa artır.</p>`;
}
function gyroBind(B) {
  const b = $('gyroCal'); if (!b) return;
  b.onclick = async () => {
    if (!GYRO.supported()) { toast('Bu cihazda jiroskop yok', 'bad'); return; }
    const box = document.createElement('div'); box.className = 'calov';
    box.innerHTML = `<div class="card" style="text-align:center"><svg viewBox="0 0 120 60" width="180"><rect x="20" y="34" width="80" height="10" rx="3" fill="#d9c08a"/><rect x="5" y="44" width="110" height="4" fill="#555"/></svg><h2 style="font-size:32px;color:var(--sand)">Telefonu düz bir yere koy</h2><p id="calTxt">Masaya ekranı yukarı bakacak şekilde bırak ve dokunma. Ölçüm 3 saniye sonra başlayacak.</p><div class="xpb"><i id="calBar" style="width:0"></i></div><button id="calCancel" style="margin-top:12px">Vazgeç</button></div>`;
    document.body.appendChild(box); let cancel = false; $('calCancel').onclick = () => { cancel = true; box.remove(); };
    if (!GYRO.ok) { if (!(await GYRO.permit())) { box.remove(); return; } }
    for (let i = 3; i > 0 && !cancel; i--) { $('calTxt').textContent = `Ölçüm ${i} saniye sonra başlıyor… Telefona dokunma.`; await new Promise(r => setTimeout(r, 1000)); }
    if (cancel) return;
    try {
      const r = await GYRO.calibrate((p, n) => { if (cancel) return; $('calBar').style.width = (p * 100) + '%'; $('calTxt').textContent = `Ölçülüyor… ${Math.round(p * 100)}% (${n} örnek)`; });
      if (cancel) return;
      S.gyroBias = r.bias; S.gyroDead = r.dead; S.gyroPred = r.pred; if (!S.gyro || S.gyro === 'off') S.gyro = 'always';
      S.gyroCal = { hz: Math.round(r.hz), drift: Math.max(...r.bias.map(Math.abs)).toFixed(2), noise: r.noise.toFixed(2) }; saveSettings();
      $('calTxt').innerHTML = `Tamamlandı. Telefonu alabilirsin.<br><small>Veri hızı ${Math.round(r.hz)} Hz · kayma düzeltildi · gecikme telafisi ${r.pred} ms</small>`; $('calBar').style.width = '100%';
      SFX.init(); SFX.tone(0.25, 700, 1100, 0.18, 'sine'); try { navigator.vibrate && navigator.vibrate([80, 60, 80]); } catch (e) { }
      $('calCancel').textContent = 'Tamam'; $('calCancel').onclick = () => { box.remove(); openSheet('settings'); };
    } catch (e) { $('calTxt').textContent = e.message; $('calCancel').textContent = 'Kapat'; }
  };
}
// FPS göstergesi
const FPSM = { n: 0, t: 0, v: 0 };
function updFps(dt) {
  FPSM.n++; FPSM.t += dt; if (FPSM.t >= 0.5) { FPSM.v = Math.round(FPSM.n / FPSM.t); FPSM.n = 0; FPSM.t = 0; const e = $('fpsm'); if (e) { e.classList.toggle('hide', !S.showFps); e.textContent = FPSM.v + ' FPS'; e.style.color = FPSM.v < 25 ? '#ff7a6a' : FPSM.v < 45 ? '#ffd24a' : '#9be08a'; } }
}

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

// ================== SİNEMATİK GÖRÜNTÜ (son işlem) ==================
// Sahne HDR bir hedefe çizilir; sonra parlama (bloom), film tonu, renk stili, vinyet ve gren eklenir.
const STYLES = {
  classic: null,
  vivid: { sat: 1.35, con: 1.12, exp: 0.88, warm: 0.01, teal: 0, vig: 0.2, bloom: 0.05, grain: 0, lift: 0, dehaze: 0.04 },
  real: { sat: 1.2, con: 1.18, exp: 0.82, warm: 0.015, teal: 0, vig: 0.3, bloom: 0.05, grain: 0.02, lift: 0, dehaze: 0.06 },
  soft: { sat: 1.02, con: 0.98, exp: 0.95, warm: 0.03, teal: 0, vig: 0.2, bloom: 0.1, grain: 0, lift: 0.02, dehaze: 0.02 },
  movie: { sat: 1.05, con: 1.22, exp: 0.8, warm: 0, teal: 0.08, vig: 0.45, bloom: 0.08, grain: 0.03, lift: 0, dehaze: 0.05 }
};
const POST = {
  ok: null, rt: null, rb1: null, rb2: null, quad: null, cam: null, mComp: null, mBright: null, mBlur: null, bars: 0, barsT: 0,
  supported() {
    if (this.ok != null) return this.ok;
    try { const gl = renderer.getContext(); this.ok = !!(renderer.capabilities.isWebGL2 && (gl.getExtension('EXT_color_buffer_float') || gl.getExtension('EXT_color_buffer_half_float'))); } catch (e) { this.ok = false; }
    return this.ok;
  },
  style() { return STYLES[S.gstyle] || null; },
  init() {
    const V = 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }';
    this.cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
    this.quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2)); this.quad.frustumCulled = false;
    this.qs = new THREE.Scene(); this.qs.add(this.quad);
    this.mBright = new THREE.ShaderMaterial({ vertexShader: V, depthTest: false, depthWrite: false, uniforms: { tC: { value: null }, px: { value: new THREE.Vector2() } },
      fragmentShader: `uniform sampler2D tC; uniform vec2 px; varying vec2 vUv;
        vec3 bp(vec2 o){ vec3 c = min(texture2D(tC, vUv + o * px).rgb, vec3(2.5)); float l = dot(c, vec3(.2126,.7152,.0722)); return c * smoothstep(1.3, 2.5, l); }
        void main(){ vec3 s = bp(vec2(0)) * .2; s += (bp(vec2(2,0)) + bp(vec2(-2,0)) + bp(vec2(0,2)) + bp(vec2(0,-2))) * .12; s += (bp(vec2(3,3)) + bp(vec2(-3,3)) + bp(vec2(3,-3)) + bp(vec2(-3,-3))) * .08; gl_FragColor = vec4(s, 1.); }` });
    this.mBlur = new THREE.ShaderMaterial({ vertexShader: V, depthTest: false, depthWrite: false, uniforms: { tC: { value: null }, dir: { value: new THREE.Vector2() } },
      fragmentShader: `uniform sampler2D tC; uniform vec2 dir; varying vec2 vUv;
        void main(){ vec3 s = texture2D(tC, vUv).rgb * .227; s += (texture2D(tC, vUv + dir * 1.38).rgb + texture2D(tC, vUv - dir * 1.38).rgb) * .316; s += (texture2D(tC, vUv + dir * 3.23).rgb + texture2D(tC, vUv - dir * 3.23).rgb) * .07; gl_FragColor = vec4(s, 1.); }` });
    this.mComp = new THREE.ShaderMaterial({ vertexShader: V, depthTest: false, depthWrite: false,
      uniforms: { tC: { value: null }, tB: { value: null }, exposure: { value: 0.85 }, sat: { value: 1 }, con: { value: 1 }, warm: { value: 0 }, teal: { value: 0 }, vig: { value: 0 }, bloom: { value: 0 }, grain: { value: 0 }, lift: { value: 0 }, dehaze: { value: 0 }, time: { value: 0 }, bars: { value: 0 }, hurt: { value: 0 }, aspect: { value: 1 } },
      fragmentShader: `uniform sampler2D tC, tB; uniform float exposure, sat, con, warm, teal, vig, bloom, grain, lift, dehaze, time, bars, hurt, aspect; varying vec2 vUv;
        vec3 RRTAndODTFit(vec3 v){ vec3 a = v * (v + 0.0245786) - 0.000090537; vec3 b = v * (0.983729 * v + 0.4329510) + 0.238081; return a / b; }
        vec3 aces(vec3 c){ const mat3 I = mat3(vec3(0.59719,0.07600,0.02840), vec3(0.35458,0.90834,0.13383), vec3(0.04823,0.01566,0.83777));
          const mat3 O = mat3(vec3(1.60475,-0.10208,-0.00327), vec3(-0.53108,1.10813,-0.07276), vec3(-0.07367,-0.00605,1.07602));
          c *= exposure / 0.6; c = I * c; c = RRTAndODTFit(c); c = O * c; return clamp(c, 0., 1.); }
        vec3 srgb(vec3 c){ return mix(c * 12.92, 1.055 * pow(c, vec3(1. / 2.4)) - 0.055, step(vec3(0.0031308), c)); }
        float h(vec2 p){ return fract(sin(dot(p, vec2(12.9898, 78.233)) + time) * 43758.5453); }
        void main(){
          vec3 c = texture2D(tC, vUv).rgb + texture2D(tB, vUv).rgb * bloom;
          c = srgb(aces(c));
          c = max(c - dehaze, 0.) / (1. - dehaze);
          float l = dot(c, vec3(.2126,.7152,.0722));
          c = mix(vec3(l), c, sat);
          c = (c - .5) * con + .5 + lift * (1. - c);
          c.r += warm; c.b -= warm * .8;
          c += teal * (vec3(-.35,.05,.25) * (1. - smoothstep(.0,.55,l)) + vec3(.3,.08,-.28) * smoothstep(.45,1.,l));
          vec2 q = vUv - .5; q.x *= aspect; float d = length(q);
          c *= 1. - vig * smoothstep(.35, .95, d);
          c = mix(c, c * vec3(1.2,.35,.3), hurt * smoothstep(.25, .8, d));
          c += (h(vUv * 917.) - .5) * grain;
          if (vUv.y < bars || vUv.y > 1. - bars) c = vec3(0.);
          gl_FragColor = vec4(clamp(c, 0., 1.), 1.);
        }` });
  },
  size() {
    const v = renderer.getDrawingBufferSize(new THREE.Vector2()), w = Math.max(2, v.x), h = Math.max(2, v.y);
    const ms = S.quality === 'low' ? 0 : 4;
    if (!this.rt || this.rt.width !== w || this.rt.height !== h || this.rt.samples !== ms) {
      if (this.rt) this.rt.dispose();
      this.rt = new THREE.WebGLRenderTarget(w, h, { type: THREE.HalfFloatType, samples: ms, depthBuffer: true });
      const bw = Math.max(2, w >> 2), bh = Math.max(2, h >> 2);
      if (this.rb1) { this.rb1.dispose(); this.rb2.dispose(); }
      this.rb1 = new THREE.WebGLRenderTarget(bw, bh, { type: THREE.HalfFloatType }); this.rb2 = new THREE.WebGLRenderTarget(bw, bh, { type: THREE.HalfFloatType });
    }
  },
  setBars(on) { this.barsT = on ? 0.1 : 0; },
  // havadayken sis uzaklaşır: uçaktan ada net görünür
  airFog(sc, cam) {
    if (!sc.fog || sc !== scene) return;
    const k = clamp(1 + (cam.position.y - 40) / 180, 1, 2.4), far = S.viewDist * k;
    if (Math.abs(sc.fog.far - far) > 2) { sc.fog.far = far; sc.fog.near = S.viewDist * 0.3 * k; cam.far = far + 500; cam.updateProjectionMatrix(); }
  },
  render(sc, cam, dt) {
    this.airFog(sc, cam);
    const st = this.style();
    this.bars = lerp(this.bars, this.barsT, Math.min(1, (dt || 0.016) * 3));
    const expo = 0.85 * (S.bright || 1);
    if (!st || !this.supported()) {
      renderer.toneMappingExposure = expo;
      if (this.bars > 0.003) { renderer.setScissorTest(false); }
      renderer.render(sc, cam);
      if (this.bars > 0.003) this.letterbox();
      return;
    }
    if (!this.mComp) this.init();
    this.size();
    renderer.setRenderTarget(this.rt); renderer.render(sc, cam);
    const tm = renderer.toneMapping; renderer.toneMapping = THREE.NoToneMapping;
    const useBloom = st.bloom > 0 && S.quality !== 'low';
    if (useBloom) {
      this.quad.material = this.mBright; this.mBright.uniforms.tC.value = this.rt.texture; this.mBright.uniforms.px.value.set(1 / this.rt.width, 1 / this.rt.height);
      renderer.setRenderTarget(this.rb1); renderer.render(this.qs, this.cam);
      this.quad.material = this.mBlur; this.mBlur.uniforms.tC.value = this.rb1.texture; this.mBlur.uniforms.dir.value.set(1 / this.rb1.width, 0);
      renderer.setRenderTarget(this.rb2); renderer.render(this.qs, this.cam);
      this.mBlur.uniforms.tC.value = this.rb2.texture; this.mBlur.uniforms.dir.value.set(0, 1 / this.rb1.height);
      renderer.setRenderTarget(this.rb1); renderer.render(this.qs, this.cam);
    }
    const u = this.mComp.uniforms;
    u.tC.value = this.rt.texture; u.tB.value = this.rb1.texture; u.exposure.value = expo * (st.exp || 1); u.dehaze.value = st.dehaze || 0; u.bloom.value = useBloom ? st.bloom : 0;
    u.sat.value = st.sat; u.con.value = st.con; u.warm.value = st.warm; u.teal.value = st.teal; u.vig.value = st.vig; u.grain.value = S.quality === 'low' ? 0 : st.grain; u.lift.value = st.lift;
    u.time.value = (u.time.value + 0.37) % 100; u.bars.value = this.bars; u.aspect.value = innerWidth / innerHeight;
    u.hurt.value = M.on && M.me && M.me.alive ? clamp((45 - M.me.hp) / 45, 0, 0.6) : 0;
    this.quad.material = this.mComp; renderer.setRenderTarget(null); renderer.render(this.qs, this.cam);
    renderer.toneMapping = tm;
  },
  // sinematik şeritler (son işlem kapalıyken)
  letterbox() {
    const v = renderer.getDrawingBufferSize(new THREE.Vector2()), bh = Math.round(v.y * this.bars);
    renderer.setScissorTest(true); renderer.setClearColor(0x000000, 1);
    renderer.setScissor(0, 0, v.x / renderer.getPixelRatio(), bh / renderer.getPixelRatio()); renderer.clear(true, false, false);
    renderer.setScissor(0, (v.y - bh) / renderer.getPixelRatio(), v.x / renderer.getPixelRatio(), bh / renderer.getPixelRatio()); renderer.clear(true, false, false);
    renderer.setScissorTest(false);
  }
};

// ---------- maç başı sinematik giriş ----------
const INTRO = {
  t: -1, dur: 6.5,
  start() { if (!S.intro) return; this.t = 0; POST.setBars(true); $('hud').classList.add('intro'); const e = $('introT'); if (e) { e.classList.remove('hide'); e.classList.remove('out'); } },
  skip() { if (this.t < 0) return; this.t = -1; POST.setBars(false); $('hud').classList.remove('intro'); const e = $('introT'); if (e) { e.classList.add('out'); setTimeout(() => e.classList.add('hide'), 600); } },
  active() { return this.t >= 0; },
  // uçağın etrafında dönen kamera
  cam(dt) {
    if (this.t < 0) return false;
    this.t += dt; if (this.t > this.dur || !M.plane) { this.skip(); return false; }
    const p = M.plane, k = this.t / this.dur, a = Math.atan2(p.dx, p.dz) + Math.PI * (0.35 + k * 1.1);
    const r = 30 - k * 10, y = PLANE_H + 16 + Math.sin(k * Math.PI) * 6;
    camera.position.set(p.x + Math.sin(a) * r, y, p.z + Math.cos(a) * r);
    camera.lookAt(p.x + p.dx * 4, PLANE_H - 6, p.z + p.dz * 4);
    if (Math.abs(camera.fov - 55) > 0.1) { camera.fov = 55; camera.updateProjectionMatrix(); }
    return true;
  }
};
addEventListener('pointerdown', () => { if (INTRO.active()) INTRO.skip(); }, true);
addEventListener('keydown', () => { if (INTRO.active()) INTRO.skip(); }, true);

// ================== DÜZEN DÜZENLEYİCİ (PUBG "Düzeni özelleştir") ==================
const LAYED = {
  on: false, sel: null, backup: null, ids: ['tFire', 'tFire2', 'tAim', 'tJump', 'tCrouch', 'tProne', 'tReload', 'tAct', 'tMode', 'tLeanL', 'tLeanR', 'tBag', 'tView', 'mm', 'bot'],
  open() {
    if (this.on) return; this.on = true; this.backup = JSON.parse(JSON.stringify(S.lay || {})); S.lay = S.lay || {};
    const hud = $('hud'); this.wasHidden = hud.classList.contains('hide'); hud.classList.remove('hide'); hud.classList.add('edit');
    $('lobby').classList.add('lobbyDim');
    for (const id of ['tAct', 'tMode', 'tFire2']) $(id).dataset.wasHide = $(id).classList.contains('hide') ? '1' : '', $(id).classList.remove('hide');
    $('touch').classList.remove('air', 'hide');
    if (!$('ws').children.length) { $('ws').innerHTML = '<div class="layPh">SİLAH 1</div><div class="layPh">SİLAH 2</div>'; this.ph = true; }
    let bar = $('layBar'); if (!bar) { bar = document.createElement('div'); bar.id = 'layBar'; document.body.appendChild(bar); }
    bar.innerHTML = `<span id="laySel">Bir butona dokun</span>
      <label>Boyut <input type="range" id="laySz" min="0.6" max="1.6" step="0.05" value="1"></label>
      <label>Saydamlık <input type="range" id="layAl" min="0.3" max="1" step="0.05" value="${S.btnAlpha ?? 0.9}"></label>
      <button id="layRs">Sıfırla</button><button id="layNo">İptal</button><button id="layOk" class="primary">Kaydet</button>`;
    bar.classList.remove('hide');
    $('laySz').oninput = e => { if (!this.sel) return; const o = S.lay[this.sel] || (S.lay[this.sel] = { dx: 0, dy: 0, s: 1 }); o.s = +e.target.value; layoutHUD(); this.mark(); };
    $('layAl').oninput = e => { S.btnAlpha = +e.target.value; applyHudPrefs(); };
    $('layRs').onclick = () => { S.lay = {}; this.sel = null; layoutHUD(); this.mark(); };
    $('layNo').onclick = () => { S.lay = this.backup; this.close(); };
    $('layOk').onclick = () => { saveSettings(); toast('Düzen kaydedildi', 'good'); this.close(); };
    for (const id of this.ids) { const el = $(id); if (el && !el.dataset.layBound) { el.dataset.layBound = '1'; el.addEventListener('pointerdown', e => this.down(e, id), true); } }
    layoutHUD(); this.mark();
  },
  close() {
    this.on = false; this.sel = null; $('hud').classList.remove('edit'); $('lobby').classList.remove('lobbyDim'); $('layBar').classList.add('hide');
    for (const id of ['tAct', 'tMode', 'tFire2']) if ($(id).dataset.wasHide) $(id).classList.add('hide');
    if (this.ph) { $('ws').innerHTML = ''; this.ph = false; }
    applyTouchLayout(); if (this.wasHidden) $('hud').classList.add('hide');
    document.querySelectorAll('.laySel').forEach(e => e.classList.remove('laySel'));
    openSheet('settings');
  },
  mark() {
    document.querySelectorAll('.laySel').forEach(e => e.classList.remove('laySel'));
    if (this.sel && $(this.sel)) { $(this.sel).classList.add('laySel'); const o = S.lay[this.sel]; $('laySz').value = o ? o.s || 1 : 1; $('laySel').textContent = ({ tFire: 'Ateş', tFire2: 'Sol ateş', tAim: 'Nişan', tJump: 'Zıpla', tCrouch: 'Eğil', tProne: 'Yat', tReload: 'Şarjör', tAct: 'Etkileşim', tMode: 'Atış modu', tLeanL: 'Sola yaslan', tLeanR: 'Sağa yaslan', tBag: 'Çanta', tView: 'Görüş', mm: 'Mini harita', bot: 'Silah barı' })[this.sel]; }
  },
  down(e, id) {
    if (!this.on) return; e.preventDefault(); e.stopImmediatePropagation(); this.sel = id; this.mark();
    const el = $(id), sx = e.clientX, sy = e.clientY, o = S.lay[id] || (S.lay[id] = { dx: 0, dy: 0, s: 1 }), ox = o.dx, oy = o.dy;
    el.setPointerCapture && el.setPointerCapture(e.pointerId);
    const mv = ev => { o.dx = ox + (ev.clientX - sx) / innerWidth; o.dy = oy + (ev.clientY - sy) / innerHeight; layoutHUD(); };
    const up = () => { el.removeEventListener('pointermove', mv, true); el.removeEventListener('pointerup', up, true); el.removeEventListener('pointercancel', up, true); };
    el.addEventListener('pointermove', mv, true); el.addEventListener('pointerup', up, true); el.addEventListener('pointercancel', up, true);
  }
};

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

if (location.search.indexOf('debug') >= 0) window.__dbg = { GYRO, CHAT, layoutHUD, LAY, poseSoldier, makeGun, WEAPONS, CHEAT, admRefresh, POST, INTRO, LAYED, STYLES, openSheet, VOICE, ICON, ASSETS, get lobbySold() { return lobbySold; }, M, gameTick, API, S, startMatch, leaveMatch, takeItem, newW, IN, BUILD, WALLS, OBST, groundH, floorAt, openSheet, closeSheet, endMatch, HUD, PANELS, playerUpd, segWorld, collide, curWeapon, TOWNS, damage, SOLD, NET: typeof NET !== 'undefined' ? NET : null, get camera() { return camera; }, get renderer() { return renderer; }, get scene() { return scene; } };
