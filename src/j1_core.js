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
