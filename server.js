// Son Bölge oyun sunucusu
// 1) public/ klasöründeki oyunu yayınlar
// 2) /ws adresinde arkadaş odaları için WebSocket aktarımı yapar
//    (odayı kuran oyuncunun cihazı botları yönetir, sunucu mesajları odadaki herkese iletir)
const http = require('http');
const fs = require('fs');
const path = require('path');
const { WebSocketServer } = require('ws');

const PORT = process.env.PORT || 10000;
const ROOT = path.join(__dirname, 'public');
const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.png': 'image/png', '.jpg': 'image/jpeg', '.webp': 'image/webp', '.glb': 'model/gltf-binary', '.gltf': 'model/gltf+json', '.bin': 'application/octet-stream', '.mp3': 'audio/mpeg', '.ogg': 'audio/ogg', '.wav': 'audio/wav', '.ktx2': 'image/ktx2', '.svg': 'image/svg+xml', '.webmanifest': 'application/manifest+json', '.txt': 'text/plain; charset=utf-8' };

const server = http.createServer((req, res) => {
  const url = decodeURIComponent((req.url || '/').split('?')[0]);
  if (url === '/healthz') { res.writeHead(200, { 'Content-Type': 'text/plain' }); res.end('ok'); return; }
  if (url === '/rooms') { res.writeHead(200, { 'Content-Type': 'application/json' }); res.end(JSON.stringify({ rooms: rooms.size })); return; }
  let file = path.normalize(path.join(ROOT, url === '/' ? 'index.html' : url));
  if (!file.startsWith(ROOT)) { res.writeHead(403); res.end(); return; }
  fs.stat(file, (err, st) => {
    if (!err && st.isDirectory()) file = path.join(file, 'index.html');
    fs.readFile(file, (e, data) => {
      if (e) { res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' }); res.end('Bulunamadı'); return; }
      const ext = path.extname(file).toLowerCase();
      res.writeHead(200, { 'Content-Type': TYPES[ext] || 'application/octet-stream', 'Cache-Control': ext === '.html' || /\/(sw\.js|js\/game\.js)$/.test(file) || ext === '.webmanifest' ? 'no-cache' : 'public, max-age=86400' });
      res.end(data);
    });
  });
});

// ---------- odalar ----------
const rooms = new Map(); // kod -> { host, members: Map<id, {ws, name}>, started }
let nextId = 1;
const CODE_CHARS = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
function newCode() { let c; do { c = ''; for (let i = 0; i < 5; i++) c += CODE_CHARS[Math.floor(Math.random() * CODE_CHARS.length)]; } while (rooms.has(c)); return c; }
function send(ws, o) { if (ws.readyState === 1) ws.send(typeof o === 'string' ? o : JSON.stringify(o)); }
function roster(room) { return [...room.members.entries()].map(([id, m]) => ({ id, name: m.name, host: id === room.host })); }
function broadcast(room, o, exceptId) { const s = JSON.stringify(o); for (const [id, m] of room.members) if (id !== exceptId) send(m.ws, s); }
function leave(ws) {
  const room = ws.room && rooms.get(ws.room); if (!room) return;
  room.members.delete(ws.pid); ws.room = null;
  if (!room.members.size) { rooms.delete(room.code); return; }
  if (room.host === ws.pid) room.host = room.members.keys().next().value;
  broadcast(room, { t: 'roster', host: room.host, players: roster(room), left: ws.pid });
}

const wss = new WebSocketServer({ server, path: '/ws', maxPayload: 256 * 1024 });
wss.on('connection', ws => {
  ws.pid = nextId++; ws.room = null; ws.alive = true;
  ws.on('pong', () => { ws.alive = true; });
  send(ws, { t: 'hello', id: ws.pid });
  ws.on('message', (raw, isBinary) => {
    if (isBinary) {
      // sesli sohbet paketi: başına gönderenin numarasını ekleyip odadakilere aktar
      const room = ws.room && rooms.get(ws.room); if (!room || raw.length > 12000) return;
      const out = Buffer.allocUnsafe(raw.length + 2); out.writeUInt16BE(ws.pid & 0xffff, 0); raw.copy(out, 2);
      for (const [id, mm] of room.members) if (id !== ws.pid && mm.ws.readyState === 1) mm.ws.send(out, { binary: true });
      return;
    }
    let m; try { m = JSON.parse(raw); } catch (e) { return; }
    if (m.t === 'create') {
      leave(ws); const code = newCode();
      const room = { code, host: ws.pid, members: new Map(), started: false };
      room.members.set(ws.pid, { ws, name: String(m.name || 'Oyuncu').slice(0, 16) }); rooms.set(code, room); ws.room = code;
      send(ws, { t: 'joined', code, id: ws.pid, host: ws.pid, players: roster(room) });
    } else if (m.t === 'join') {
      const code = String(m.code || '').toUpperCase().trim(), room = rooms.get(code);
      if (!room) return send(ws, { t: 'error', msg: 'Oda bulunamadı' });
      if (room.started) return send(ws, { t: 'error', msg: 'Maç başlamış' });
      if (room.members.size >= 4) return send(ws, { t: 'error', msg: 'Oda dolu (en fazla 4 kişi)' });
      leave(ws); room.members.set(ws.pid, { ws, name: String(m.name || 'Oyuncu').slice(0, 16) }); ws.room = code;
      send(ws, { t: 'joined', code, id: ws.pid, host: room.host, players: roster(room) });
      broadcast(room, { t: 'roster', host: room.host, players: roster(room) }, ws.pid);
    } else if (m.t === 'leave') leave(ws);
    else {
      // oyun mesajları: odadaki diğer oyunculara aktar (to: belirli oyuncu)
      const room = ws.room && rooms.get(ws.room); if (!room) return;
      if (m.t === 'start') { if (ws.pid !== room.host) return; room.started = true; }
      if (m.t === 'lobby') { if (ws.pid !== room.host) return; room.started = false; }
      if (m.t === 'chat') m.text = String(m.text || '').slice(0, 140);
      m.from = ws.pid;
      if (m.to) { const tgt = room.members.get(m.to); if (tgt) send(tgt.ws, m); }
      else broadcast(room, m, ws.pid);
    }
  });
  ws.on('close', () => leave(ws));
  ws.on('error', () => leave(ws));
});
// kopan bağlantıları temizle
setInterval(() => { for (const ws of wss.clients) { if (!ws.alive) { ws.terminate(); continue; } ws.alive = false; try { ws.ping(); } catch (e) { } } }, 25000);

server.listen(PORT, () => console.log('Son Bölge sunucusu port ' + PORT + ' üzerinde'));
