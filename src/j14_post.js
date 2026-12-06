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
