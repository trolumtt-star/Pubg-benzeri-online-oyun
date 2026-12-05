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
    <p class="note">Gecikme telafisi nişangahı elinin gideceği yere önden götürür. Nişangah hedefi geçip geri dönüyorsa düşür, hâlâ geride kalıyorsa artır.</p>
    <div class="set"><label>FPS göster</label><input type="checkbox" data-chk="showFps" ${S.showFps ? 'checked' : ''}></div>`;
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
