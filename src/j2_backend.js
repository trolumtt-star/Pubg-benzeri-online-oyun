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
