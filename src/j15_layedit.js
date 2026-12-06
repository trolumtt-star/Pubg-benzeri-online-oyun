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
