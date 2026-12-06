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
