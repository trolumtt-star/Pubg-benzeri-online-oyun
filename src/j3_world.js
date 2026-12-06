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
