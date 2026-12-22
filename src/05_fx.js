// ───────────────────────── 11. Partikel ─────────────────────────
class Particles {
  constructor(n, additive) {
    this.n = n; this.i = 0; this.p = new Float32Array(n * 3); this.c = new Float32Array(n * 4); this.s = new Float32Array(n * 2); this.d = Array.from({ length: n }, () => ({ l: 0 }));
    const g = this.g = new THREE.BufferGeometry(); for (const [k, a, q] of [['position', this.p, 3], ['aC', this.c, 4], ['aS', this.s, 2]]) { const b = new THREE.BufferAttribute(a, q); b.setUsage(THREE.DynamicDrawUsage); g.setAttribute(k, b); }
    this.mesh = new THREE.Points(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: additive ? THREE.AdditiveBlending : THREE.NormalBlending, uniforms: { uH: { value: 900 }, uNoise: U.noise },
      vertexShader: 'attribute vec4 aC; attribute vec2 aS; varying vec4 c; varying float r; uniform float uH; void main(){ c=aC; r=aS.y; vec4 m=modelViewMatrix*vec4(position,1.); gl_Position=projectionMatrix*m; gl_PointSize=aS.x*uH*projectionMatrix[1][1]/max(.1,-m.z)*.5; if(aC.a<.002) gl_Position=vec4(2.,2.,2.,1.);}',
      fragmentShader: additive ? 'varying vec4 c; varying float r; void main(){ vec2 p=gl_PointCoord*2.-1.; float d=dot(p,p); float a=exp(-d*5.)*(1.-d); if(a<.004) discard; gl_FragColor=vec4(c.rgb*c.a*a*2.2,1.);}'
        : 'varying vec4 c; varying float r; uniform sampler2D uNoise; void main(){ vec2 p=gl_PointCoord*2.-1.; float s=sin(r),k=cos(r); p=mat2(k,-s,s,k)*p; float d=length(p); float n=texture2D(uNoise,p*.17+r).r; float a=smoothstep(1.,.15,d+(n-.5)*1.3)*c.a; if(a<.004) discard; gl_FragColor=vec4(c.rgb*(.7+.6*n),a*.75);}' }));
    this.mesh.frustumCulled = false; this.mesh.renderOrder = additive ? 9 : 8; scene.add(this.mesh); this.live = 0;
  }
  emit(o) { const k = this.i; this.i = (k + 1) % this.n; Object.assign(this.d[k], { x: o.p.x, y: o.p.y, z: o.p.z, vx: o.v?.x || 0, vy: o.v?.y || 0, vz: o.v?.z || 0, l: o.l, L: o.l, s0: o.s0, s1: o.s1 ?? o.s0, c: o.c, a: o.a ?? 1, g: o.g || 0, dr: o.dr || 0, r: rnd(TAU), w: rnd(-1, 1), at: o.at || null, fl: o.floor }); this.live = Math.max(this.live, o.l); }
  update(dt) {
    if (this.live <= 0 && !this.dirty) return; this.live -= dt; this.dirty = this.live > 0;
    for (let i = 0; i < this.n; i++) {
      const d = this.d[i]; if (d.l <= 0) { this.c[i * 4 + 3] = 0; continue; } d.l -= dt; const k = 1 - d.l / d.L, f = Math.exp(-d.dr * dt); d.vy += d.g * dt; d.vx *= f; d.vy *= f; d.vz *= f;
      if (d.at) { d.vx += (d.at.x - d.x) * dt * 9; d.vy += (d.at.y - d.y) * dt * 9; d.vz += (d.at.z - d.z) * dt * 9; }
      d.x += d.vx * dt; d.y += d.vy * dt; d.z += d.vz * dt; if (d.fl && d.y < .02) { d.y = .02; d.vy *= -.4; d.vx *= .6; d.vz *= .6; } d.r += d.w * dt;
      this.p[i * 3] = d.x; this.p[i * 3 + 1] = d.y; this.p[i * 3 + 2] = d.z; this.s[i * 2] = lerp(d.s0, d.s1, 1 - (1 - k) ** 2); this.s[i * 2 + 1] = d.r; this.c[i * 4] = d.c.r; this.c[i * 4 + 1] = d.c.g; this.c[i * 4 + 2] = d.c.b; this.c[i * 4 + 3] = d.a * Math.min(1, k * 12) * (1 - k) * (d.l > 0 ? 1 : 0);
    }
    for (const k in this.g.attributes) this.g.attributes[k].needsUpdate = true;
  }
}
let dustP, sparkP;
const DUST = { w: c3(.62, .57, .49), b: c3(.17, .155, .16), f: c3(.34, .33, .31) };
const fx = {
  dust(p, col, n = 12, sz = .35, sp = 1, up = .5) { for (let i = 0; i < n; i++) { const a = rnd(TAU), r = rnd(.2, 1) * sp; dustP.emit({ p: V(p.x + rnd(-.08, .08), p.y + rnd(-.05, .08), p.z + rnd(-.08, .08)), v: V(Math.sin(a) * r, rnd(.1, 1) * up, Math.cos(a) * r), l: rnd(.7, 1.8), s0: sz * .4, s1: sz * rnd(1.2, 2.4), c: col, a: rnd(.35, .75), dr: 2.4, g: .05 }); } },
  sparks(p, dir, n = 26, col = c3(1, .62, .22), sp = 3) { for (let i = 0; i < n; i++) { const v = V(rnd(-1, 1), rnd(-.4, 1.2), rnd(-1, 1)).normalize().multiplyScalar(rnd(.3, 1) * sp); if (dir) v.addScaledVector(dir, sp * .5); sparkP.emit({ p, v, l: rnd(.25, .8), s0: rnd(.025, .06), s1: .008, c: col, a: 1.6, g: -6, dr: .8, floor: 1 }); } if (n > 10) sparkP.emit({ p, l: .14, s0: .4, s1: .7, c: col, a: .8 }); },
  motes(p, col, n = 24, r = .5, up = .7, at) { for (let i = 0; i < n; i++) { const a = rnd(TAU), q = Math.sqrt(rnd(1)) * r; sparkP.emit({ p: V(p.x + Math.sin(a) * q, p.y + rnd(-.1, .5), p.z + Math.cos(a) * q), v: V(Math.cos(a) * .4, rnd(.2, 1) * up, -Math.sin(a) * .4), l: rnd(.6, 1.7), s0: rnd(.03, .08), s1: .01, c: col, a: 1.1, dr: .6, at }); } },
};
// ───────────────────────── 12. Klingenspuren, Blitze, Runen ─────────────────────────
class Trail {
  constructor(col, base = .25) { const N = this.N = 34; this.base = base; this.h = []; this.pos = new Float32Array(N * 6); this.al = new Float32Array(N * 2); const g = this.g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(this.pos, 3)); g.setAttribute('a', new THREE.BufferAttribute(this.al, 1)); const ix = []; for (let i = 0; i < N - 1; i++) ix.push(i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 1, i * 2 + 3, i * 2 + 2); g.setIndex(ix);
    this.mesh = new THREE.Mesh(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, uniforms: { c: { value: col } }, vertexShader: 'attribute float a; varying float v; void main(){v=a; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: 'varying float v; uniform vec3 c; void main(){ gl_FragColor=vec4((c+vec3(.35)*v)*v*v*1.3,1.);}' })); this.mesh.frustumCulled = false; this.mesh.renderOrder = 7; scene.add(this.mesh); this.on = false; }
  track(fig, bone, tip) { this.f = fig; this.bone = bone; this.a = V(0, tip[0], 0); this.b = V(0, tip[1], 0); return this; }
  update(dt) {
    if (!this.f || this.f.dead) { this.mesh.visible = false; return; } for (const h of this.h) h.t += dt; if (this.on) this.h.unshift({ a: this.f.world(this.bone, this.a), b: this.f.world(this.bone, this.b), t: 0 }); while (this.h.length && (this.h.length > this.N || this.h[this.h.length - 1].t > .2)) this.h.pop();
    this.mesh.visible = this.h.length > 1; if (!this.mesh.visible) return; for (let i = 0; i < this.N; i++) { const h = this.h[Math.min(i, this.h.length - 1)]; h.a.toArray(this.pos, i * 6); h.b.toArray(this.pos, i * 6 + 3); const k = clamp(1 - h.t / .2) * (i < this.h.length ? 1 : 0); this.al[i * 2] = k * this.base; this.al[i * 2 + 1] = k; } this.g.attributes.position.needsUpdate = this.g.attributes.a.needsUpdate = true;
  }
  clear() { this.h.length = 0; this.f = null; this.on = false; }
}
class Bolt { // gezackter Energiestrahl, zur Kamera gedreht
  constructor(col, n = 5, w = .035) { this.n = n; this.S = 18; this.w = w; const V0 = n * (this.S + 1) * 2; this.pos = new Float32Array(V0 * 3); this.u = new Float32Array(V0); const ix = []; for (let b = 0; b < n; b++) for (let i = 0; i <= this.S; i++) { const k = (b * (this.S + 1) + i) * 2; this.u[k] = -1; this.u[k + 1] = 1; if (i < this.S) ix.push(k, k + 1, k + 2, k + 1, k + 3, k + 2); } const g = this.g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(this.pos, 3)); g.setAttribute('a', new THREE.BufferAttribute(this.u, 1)); g.setIndex(ix);
    this.m = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, uniforms: { c: { value: col }, k: { value: 1 } }, vertexShader: 'attribute float a; varying float v; void main(){v=a; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: 'varying float v; uniform vec3 c; uniform float k; void main(){ float e=max(0.,1.-abs(v)); /* Kantenglättung liefert auch |v|>1 */ gl_FragColor=vec4((c*pow(e,1.4)*2.2+vec3(1.)*pow(e,6.)*1.6)*k,1.);}' }); this.mesh = new THREE.Mesh(g, this.m); this.mesh.frustumCulled = false; this.mesh.renderOrder = 7; scene.add(this.mesh); }
  set(A, B, amp = .16) { const d = _a.subVectors(B, A), len = d.length(), S = this.S, cd = _b.subVectors(camera.position, A).normalize(), side = V().crossVectors(d, cd).normalize(), up = V().crossVectors(d, side).normalize(); let k = 0;
    for (let b = 0; b < this.n; b++) { let jx = 0, jy = 0; const w = this.w * (b ? .45 : 1), am = amp * (b ? 1.5 : .7), p1 = rnd(9), p2 = rnd(9); for (let i = 0; i <= S; i++) { const t = i / S, e = Math.sin(t * PI) ** .6; jx = (Math.sin(t * 9 + p1) * .5 + rnd(-.6, .6)) * am * e; jy = (Math.cos(t * 7 + p2) * .5 + rnd(-.6, .6)) * am * e; const x = A.x + d.x * t + side.x * jx + up.x * jy, y = A.y + d.y * t + side.y * jx + up.y * jy, z = A.z + d.z * t + side.z * jx + up.z * jy; for (const s of [-1, 1]) { this.pos[k++] = x + side.x * w * s; this.pos[k++] = y + side.y * w * s; this.pos[k++] = z + side.z * w * s; } } } this.g.attributes.position.needsUpdate = true; }
  dispose() { scene.remove(this.mesh); this.g.dispose(); this.m.dispose(); }
}
let runeTex, crackTex, ringMat;
function buildFX() {
  grit.build();
  dustP = new Particles(520, false); sparkP = new Particles(1100, true);
  runeTex = canvasTex(512, 512, (c) => { c.translate(256, 256); c.strokeStyle = c.fillStyle = '#fff'; c.lineCap = 'round'; for (const [r, w] of [[246, 5], [204, 3], [130, 4], [60, 3]]) { c.lineWidth = w; c.beginPath(); c.arc(0, 0, r, 0, TAU); c.stroke(); } c.lineWidth = 3; for (const o of [0, PI / 4]) { c.beginPath(); for (let i = 0; i <= 4; i++) { const a = o + i * PI / 2; c[i ? 'lineTo' : 'moveTo'](Math.cos(a) * 204, Math.sin(a) * 204); } c.stroke(); } c.beginPath(); for (let i = 0; i <= 7; i++) { const a = i * 3 / 7 * TAU; c[i ? 'lineTo' : 'moveTo'](Math.cos(a) * 130, Math.sin(a) * 130); } c.stroke(); const R = rng(4); c.lineWidth = 4; for (let i = 0; i < 24; i++) { c.save(); c.rotate(i / 24 * TAU); c.translate(0, -225); c.beginPath(); c.moveTo(0, -13); c.lineTo(0, 13); for (let k = 0; k < 3; k++) { const y = -13 + R() * 20, s = R() > .5 ? 1 : -1; c.moveTo(0, y); c.lineTo(s * 9, y + (R() - .3) * 14); } c.stroke(); c.restore(); } });
  crackTex = canvasTex(512, 512, (c) => { c.translate(256, 256); c.strokeStyle = '#fff'; c.lineCap = 'round'; const R = rng(9), br = (x, y, a, l, w) => { if (w < .8 || l < 8) return; c.lineWidth = w; c.beginPath(); c.moveTo(x, y); for (let i = 0; i < 4; i++) { a += (R() - .5) * .8; x += Math.cos(a) * l / 4; y += Math.sin(a) * l / 4; c.lineTo(x, y); } c.stroke(); br(x, y, a + (R() - .5) * .5, l * .75, w * .68); if (R() > .35) br(x, y, a + (R() > .5 ? 1 : -1) * (.6 + R() * .6), l * .55, w * .55); }; for (let i = 0; i < 9; i++) br(0, 0, i / 9 * TAU + R() * .4, 95, 10); });
}
function decal(tex, p, size, col, o = {}) { // leuchtendes Bodenzeichen
  const g = new THREE.PlaneGeometry(1, 1); g.rotateX(-PI / 2); const m = new THREE.MeshBasicMaterial({ map: tex, transparent: true, depthWrite: false, blending: o.dark ? THREE.NormalBlending : THREE.AdditiveBlending, color: col, opacity: 0, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -4 }); const q = new THREE.Mesh(g, m); q.position.set(p.x, o.y ?? .012, p.z); q.scale.setScalar(size); q.rotation.y = rnd(TAU); q.renderOrder = 3; scene.add(q); q.kill = async (d = .5) => { const a = m.opacity; await tween(d, k => m.opacity = a * (1 - k)); scene.remove(q); g.dispose(); m.dispose(); }; return q;
}
async function shock(p, col, R = 1.6, dur = .55) { const g = new THREE.PlaneGeometry(2, 2); g.rotateX(-PI / 2); const m = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, uniforms: { k: { value: 0 }, c: { value: col } }, vertexShader: 'varying vec2 u; void main(){u=uv*2.-1.; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: 'varying vec2 u; uniform float k; uniform vec3 c; void main(){ float d=length(u); float w=smoothstep(k-.28,k,d)*smoothstep(k+.03,k,d); gl_FragColor=vec4(c*w*(1.-k)*1.8,1.);}' }); const q = new THREE.Mesh(g, m); q.position.set(p.x, .03, p.z); q.scale.setScalar(R); q.renderOrder = 6; scene.add(q); await tween(dur, k => m.uniforms.k.value = k, 'out'); scene.remove(q); g.dispose(); m.dispose(); }
function crackGround(p, col, size = 1.5) { const d = decal(crackTex, p, size, col.clone().multiplyScalar(2)); const e = decal(crackTex, p, size * 1.015, c3(0, 0, 0), { dark: 1, y: .01 }); e.rotation.y = d.rotation.y; tween(.12, k => { d.material.opacity = k; e.material.opacity = k * .85; }).then(async () => { d.kill(1.6); await wait(2.6); e.kill(1.4); }); }
function bubble(col) { const m = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, uniforms: { c: { value: col }, k: { value: 0 }, hit: { value: 0 }, uTime: U.time, uNoise: U.noise }, vertexShader: 'varying vec3 n,v,o; void main(){ o=position; vec4 m=modelViewMatrix*vec4(position,1.); v=normalize(-m.xyz); n=normalize(normalMatrix*normal); gl_Position=projectionMatrix*m;}', fragmentShader: 'varying vec3 n,v,o; uniform vec3 c; uniform float k,hit,uTime; uniform sampler2D uNoise; void main(){ float f=pow(clamp(1.-abs(dot(n,v)),0.,1.),2.2); float h=texture2D(uNoise,o.xy*.7+uTime*.05).g; gl_FragColor=vec4(c*(f*1.1+h*.35+hit*(.5+h))*k,1.);}' }); const q = new THREE.Mesh(new THREE.SphereGeometry(.62, 40, 28), m); q.renderOrder = 6; scene.add(q); q.kill = () => { scene.remove(q); q.geometry.dispose(); m.dispose(); }; return q; }

// ───────────────────────── 13. Echte Bruchstücke ─────────────────────────
// Die Figur wird in ihrer aktuellen Pose durch Ebenen zerteilt; jede Schnittfläche wird geschlossen.
const STR = 14; // pos3 nrm3 rest3 restN3 surf2
function bakeSoup(f) {
  f.g.updateMatrixWorld(true); f.mesh.skeleton.update(); const g = f.def.lo, P = g.attributes.position.array, N = g.attributes.normal.array, S = g.attributes.aSurf.array, SI = g.attributes.skinIndex.array, SW = g.attributes.skinWeight.array, IX = g.index.array, n = P.length / 3, w = new Float32Array(n * 6);
  const bm = f.bones.map((b, i) => new THREE.Matrix4().multiplyMatrices(b.matrixWorld, f.def.inv[i]).elements);
  for (let i = 0; i < n; i++) { const x = P[i * 3], y = P[i * 3 + 1], z = P[i * 3 + 2], a = N[i * 3], b = N[i * 3 + 1], c = N[i * 3 + 2], o = i * 6; for (let k = 0; k < 2; k++) { const q = SW[i * 4 + k]; if (!q) continue; const e = bm[SI[i * 4 + k]]; for (let r = 0; r < 3; r++) { w[o + r] += q * (e[r] * x + e[4 + r] * y + e[8 + r] * z + e[12 + r]); w[o + 3 + r] += q * (e[r] * a + e[4 + r] * b + e[8 + r] * c); } } const l = Math.hypot(w[o + 3], w[o + 4], w[o + 5]) || 1; w[o + 3] /= l; w[o + 4] /= l; w[o + 5] /= l; }
  return f.def.loRanges.map(([s, c]) => { const v = new Float32Array(c * STR); for (let i = 0; i < c; i++) { const q = IX[s + i], o = i * STR; for (let r = 0; r < 6; r++) v[o + r] = w[q * 6 + r]; for (let r = 0; r < 3; r++) { v[o + 6 + r] = P[q * 3 + r]; v[o + 9 + r] = N[q * 3 + r]; } v[o + 12] = S[q * 2]; v[o + 13] = S[q * 2 + 1]; } const q = mkPart(v), bn = f.def.bones[SI[IX[s] * 4]].n; q.arm = bn === 'wR' ? 1 : bn === 'wL' ? 2 : bn === 'shield' ? 3 : 0; return q; }).filter(p => p.r > 1e-3);
}
function mkPart(v) { let x = 0, y = 0, z = 0; const n = v.length / STR; for (let i = 0; i < v.length; i += STR) { x += v[i]; y += v[i + 1]; z += v[i + 2]; } x /= n; y /= n; z /= n; let r = 0; for (let i = 0; i < v.length; i += STR) r = Math.max(r, (v[i] - x) ** 2 + (v[i + 1] - y) ** 2 + (v[i + 2] - z) ** 2); return { v, c: [x, y, z], r: Math.sqrt(r) }; }
// wachsender Zahlenpuffer, viel schneller als ein gewöhnliches Array
class Grow { constructor(n) { this.a = new Float32Array(n); this.length = 0; } need(k) { if (this.length + k > this.a.length) { const b = new Float32Array((this.length + k) * 2); b.set(this.a); this.a = b; } } put(x, i = 0) { this.need(STR); const a = this.a, n = this.length; for (let k = 0; k < STR; k++) a[n + k] = x[i + k]; this.length = n + STR; } done() { return this.a.slice(0, this.length); } }
// rough: Bruchflächen werden zu unregelmäßigen Kratern verformt (gleich auf beiden Seiten, damit die Stücke ineinander passen)
function cutPart(p, n, d, rough = 0) {
  const h = p.c[0] * n.x + p.c[1] * n.y + p.c[2] * n.z - d; if (h > p.r) return [p, null]; if (h < -p.r) return [null, p];
  const v = p.v, A = new Grow(v.length), B = new Grow(v.length), seg = [], D = [0, 0, 0]; const cp = (T, i) => T.put(v, i);
  const mid = (i, j, di, dj) => { const t = di / (di - dj), o = new Array(STR); for (let k = 0; k < STR; k++) o[k] = v[i + k] + (v[j + k] - v[i + k]) * t; o[12] = v[i + 12]; return o; };
  for (let i = 0; i < v.length; i += STR * 3) {
    for (let k = 0; k < 3; k++) { const q = i + k * STR; D[k] = v[q] * n.x + v[q + 1] * n.y + v[q + 2] * n.z - d; } const s = (D[0] > 0) + (D[1] > 0) + (D[2] > 0);
    if (s === 3 || s === 0) { const T = s ? A : B; cp(T, i); cp(T, i + STR); cp(T, i + 2 * STR); continue; }
    const solo = s === 1 ? D.findIndex(q => q > 0) : D.findIndex(q => q <= 0), a = i + solo * STR, b = i + ((solo + 1) % 3) * STR, c = i + ((solo + 2) % 3) * STR, da = D[solo], ab = mid(a, b, da, D[(solo + 1) % 3]), ac = mid(a, c, da, D[(solo + 2) % 3]), T1 = s === 1 ? A : B, T2 = s === 1 ? B : A;
    cp(T1, a); T1.put(ab); T1.put(ac); T2.put(ab); cp(T2, b); cp(T2, c); T2.put(ab); cp(T2, c); T2.put(ac); seg.push(s === 1 ? [ab, ac] : [ac, ab]);
  }
  if (seg.length > 2) { // Schnittfläche als Fächer um den Schwerpunkt
    const c = new Array(STR).fill(0); for (const [a, b] of seg) for (let k = 0; k < STR; k++) c[k] += (a[k] + b[k]) / (2 * seg.length); const f = (T, o, s) => { const q = o.slice(); q[3] = n.x * s; q[4] = n.y * s; q[5] = n.z * s; q[9] = n.x * s; q[10] = n.y * s; q[11] = n.z * s; q[12] = IN; q[13] = Math.max(.65, o[13]); T.put(q); };
    if (!rough) for (const [a, b] of seg) { f(A, c, -1); f(A, b, -1); f(A, a, -1); f(B, c, 1); f(B, a, 1); f(B, b, 1); }
    else {
      const ph = rnd(9), hs = v => (Math.sin(v[0] * 17 + ph) * Math.cos(v[1] * 14 + v[2] * 12 + ph) + .45 * Math.sin(v[2] * 25 - v[0] * 21 + v[1] * 23 + ph)) * .5, mv = (o, h) => { const q = o.slice(); q[0] += n.x * h; q[1] += n.y * h; q[2] += n.z * h; return q; }, C = mv(c, rnd(-.5, .5) * rough), ring = v => { const q = new Array(STR), k = .5 + hs(v) * .16; for (let i = 0; i < STR; i++) q[i] = v[i] + (c[i] - v[i]) * k; return mv(q, hs(v) * rough); };
      const tri = (x, y, z) => { const ax = y[0] - x[0], ay = y[1] - x[1], az = y[2] - x[2], bx = z[0] - x[0], by = z[1] - x[1], bz = z[2] - x[2]; let nx = ay * bz - az * by, ny = az * bx - ax * bz, nz = ax * by - ay * bx; const l = Math.hypot(nx, ny, nz); if (l < 1e-9) return; nx = nx / l * .4 + n.x * .65; ny = ny / l * .4 + n.y * .65; nz = nz / l * .4 + n.z * .65; const l2 = Math.hypot(nx, ny, nz) || 1; nx /= l2; ny /= l2; nz /= l2; const w = (T, o, s) => { const q = o.slice(); q[3] = q[9] = nx * s; q[4] = q[10] = ny * s; q[5] = q[11] = nz * s; q[12] = IN; q[13] = Math.max(.65, o[13]); T.put(q); }; w(B, x, 1); w(B, y, 1); w(B, z, 1); w(A, x, -1); w(A, z, -1); w(A, y, -1); };
      for (const [a, b] of seg) { const ra = ring(a), rb = ring(b); tri(a, b, rb); tri(a, rb, ra); tri(ra, rb, C); }
    }
  }
  const mk = T => { if (!T.length) return null; const q = mkPart(T.done()); q.arm = p.arm; return q; }; return [mk(A), mk(B)];
}
function cutSet(S, n, d, rough) { const A = [], B = []; for (const p of S) { const [a, b] = cutPart(p, n, d, rough); if (a) A.push(a); if (b) B.push(b); } return [A, B]; }
const center = S => { let x = 0, y = 0, z = 0, w = 0; for (const p of S) { const m = p.r ** 2 + 1e-6; x += p.c[0] * m; y += p.c[1] * m; z += p.c[2] * m; w += m; } return V(x / w, y / w, z / w); };
const debris = [];
function chunkMaterial(f) { const m = figureMaterial(f.color); m.side = THREE.DoubleSide; m.userData.u.uPal.value = f.u.uPal.value; m.userData.u.uGlow.value = f.u.uGlow.value; return m; }

// Physik: Rapier rechnet die Brocken als starre Körper mit konvexen Hüllen. Sie kippen über Kanten, stapeln sich,
// prallen an stehenden Figuren ab und zerspringen bei hartem Aufschlag weiter.
const GRAV = 7.2, G_ENV = 1, G_FIG = 2, G_DEB = 4, G_ARM = 8, grp = (m, f) => (m << 16) | f; // Schwerkraft auf Statuengröße abgestimmt
let world = null; const stand = new Map(), bodies = new Set();
async function loadPhysics() { try { const R = await Promise.race([import('@dimforge/rapier3d-compat'), new Promise((_, n) => setTimeout(() => n(Error('Zeit')), 12000))]); await R.init(); PHY = R; world = new R.World({ x: 0, y: -GRAV, z: 0 }); const fixed = (x, y, z, hx, hy, hz) => world.createCollider(R.ColliderDesc.cuboid(hx, hy, hz).setTranslation(x, y, z).setFriction(.75).setRestitution(.12).setCollisionGroups(grp(G_ENV, 0xffff))); fixed(0, -.5, 0, 4.72, .5, 4.72); fixed(0, -1.02, 0, 40, .5, 40); for (const s of [-1, 1]) { fixed(s * 4.65, 0, 0, .06, .045, 4.7); fixed(0, 0, s * 4.65, 4.7, .045, .06); } for (const x of [-1, 1]) for (const z of [-1, 1]) world.createCollider(R.ColliderDesc.cylinder(.3, .42).setTranslation(x * 4.74, .1, z * 4.74).setCollisionGroups(grp(G_ENV, 0xffff))); } catch (e) { console.warn('Physik-Engine nicht verfügbar, einfache Trümmer', e); PHY = null; } }
const DIRS = (() => { const L = []; for (let i = 0; i < 20; i++) { const y = 1 - (i + .5) / 10, r = Math.sqrt(1 - y * y), a = i * 2.39996; L.push([Math.cos(a) * r, y, Math.sin(a) * r]); } for (const s of [-1, 1]) L.push([s, 0, 0], [0, s, 0], [0, 0, s]); return L; })();
function hullPts(p, o, low = -9) { const v = p.v, best = new Float32Array(DIRS.length).fill(-1e9), at = new Int32Array(DIRS.length), st = STR * Math.max(1, Math.round(v.length / STR / 420)); for (let i = 0; i < v.length; i += st) for (let k = 0; k < DIRS.length; k++) { const D = DIRS[k], h = v[i] * D[0] + v[i + 1] * D[1] + v[i + 2] * D[2]; if (h > best[k]) { best[k] = h; at[k] = i; } } const u = [...new Set(at)], out = new Float32Array(u.length * 3); u.forEach((i, k) => { out[k * 3] = v[i] - o.x; out[k * 3 + 1] = Math.max(v[i + 1], low) - o.y; out[k * 3 + 2] = v[i + 2] - o.z; }); return out; }
const aabb = p => { if (p.b) return p.b; const b = [9e9, 9e9, 9e9, -9e9, -9e9, -9e9], v = p.v; for (let i = 0; i < v.length; i += STR) for (let k = 0; k < 3; k++) { b[k] = Math.min(b[k], v[i + k]); b[k + 3] = Math.max(b[k + 3], v[i + k]); } return p.b = b; };
function islands(S) { // zusammenhängende Teile finden: was sich nicht berührt, fällt auch getrennt
  const n = S.length, id = S.map((_, i) => i), root = i => { while (id[i] !== i) i = id[i] = id[id[i]]; return i; }; for (let i = 0; i < n; i++) { const a = aabb(S[i]); for (let j = i + 1; j < n; j++) { const b = aabb(S[j]), e = .004; if (a[0] < b[3] + e && b[0] < a[3] + e && a[1] < b[4] + e && b[1] < a[4] + e && a[2] < b[5] + e && b[2] < a[5] + e) id[root(i)] = root(j); } } const M = new Map(); S.forEach((p, i) => { const k = root(i); M.has(k) ? M.get(k).push(p) : M.set(k, [p]); }); return [...M.values()];
}
const extent = (S, c) => { let e = 0; for (const p of S) { const b = aabb(p); for (const [x, y, z] of [[b[0], b[1], b[2]], [b[3], b[4], b[5]]]) e = Math.max(e, Math.hypot(x - c.x, y - c.y, z - c.z)); } return e; };
// Zerbrechen: nah am Treffer feiner Splitt, weiter weg grobe Blöcke
function smash(S, O, lv, out = []) {
  const c = center(S), e = extent(S, c), near = O ? c.distanceTo(O) : .3; if (lv <= 0 || e < .075 + near * .13) { for (const q of islands(S)) out.push(q); return out; }
  let ax = [0, 0, 0]; for (const p of S) { const b = aabb(p); for (let k = 0; k < 3; k++) ax[k] = Math.max(ax[k], Math.abs(b[k] - c.getComponent(k)), Math.abs(b[k + 3] - c.getComponent(k))); } const n = V(ax[0] * rnd(-1, 1), ax[1] * rnd(-1, 1), ax[2] * rnd(-1, 1)); n.setComponent(ax.indexOf(Math.max(...ax)), Math.max(...ax) * pick([-1, 1]) * .9); n.normalize(); // quer zur längsten Achse, damit gedrungene Brocken entstehen
  const P = O && near < e ? c.clone().lerp(O, .35) : c, d = n.dot(P) + rnd(-.18, .18) * e; let cut = 0; const hv = cutSet(S, n, d, Math.min(.07, e * .13)); for (const q of hv) if (q.length) { cut++; smash(q, O, lv - 1, out); } return out;
}
function mkBody(E, S, o = {}) {
  const c = center(S), mat = E.mat; let n = 0; for (const p of S) n += p.v.length / STR; const pos = new Float32Array(n * 3), nor = new Float32Array(n * 3), re = new Float32Array(n * 3), rn = new Float32Array(n * 3), su = new Float32Array(n * 2); let i = 0, r = 0;
  for (const p of S) for (let k = 0; k < p.v.length; k += STR, i++) { const v = p.v; pos[i * 3] = v[k] - c.x; pos[i * 3 + 1] = v[k + 1] - c.y; pos[i * 3 + 2] = v[k + 2] - c.z; r += Math.hypot(pos[i * 3], pos[i * 3 + 1], pos[i * 3 + 2]); for (let q = 0; q < 3; q++) { nor[i * 3 + q] = v[k + 3 + q]; re[i * 3 + q] = v[k + 6 + q]; rn[i * 3 + q] = v[k + 9 + q]; } su[i * 2] = v[k + 12]; su[i * 2 + 1] = v[k + 13]; }
  const g = new THREE.BufferGeometry(); for (const [k, a, q] of [['position', pos, 3], ['normal', nor, 3], ['aRest', re, 3], ['aRestN', rn, 3], ['aSurf', su, 2]]) g.setAttribute(k, new THREE.BufferAttribute(a, q)); const m = new THREE.Mesh(g, mat); m.castShadow = m.receiveShadow = true; m.frustumCulled = false; m.position.copy(o.pos || c); if (o.q) m.quaternion.copy(o.q); scene.add(m);
  const b = { E, m, o: c, S, r: clamp(r / n * .7, .012, .3), v: (o.v || V()).clone(), w: (o.w || V()).clone(), brk: o.brk || 0, fuse: o.fuse || 0, metal: S.some(p => p.arm === 1 || p.arm === 2), arm: S.some(p => p.arm), cd: 0, rest: 0, age: 0 };
  if (PHY) {
    const D = PHY.RigidBodyDesc.dynamic().setTranslation(m.position.x, m.position.y, m.position.z).setRotation(m.quaternion).setLinvel(b.v.x, b.v.y, b.v.z).setAngvel(b.w).setLinearDamping(.05).setAngularDamping(.35).setCcdEnabled(b.r < .05); b.body = world.createRigidBody(D); let ok = 0; const L = [...S].sort((x, y) => y.r - x.r).slice(0, 6);
    for (const p of L) { if (p.r < .02 && ok) break; try { const q = PHY.ColliderDesc.convexHull(hullPts(p, c, o.q ? -9 : .003));  /* Saum unter dem Boden zählt nicht */ if (!q) continue; world.createCollider(q.setDensity(b.metal ? 5 : 2.6).setFriction(b.metal ? .35 : o.fr ?? .72).setRestitution(b.metal ? .3 : .13).setCollisionGroups(b.arm ? grp(G_ARM, G_ENV | G_FIG) : grp(G_DEB, G_ENV | G_FIG | G_DEB)), b.body); ok++; } catch (e) { /* völlig flaches Stück ohne Volumen: hat keine Hülle */ } }
    if (!ok) world.createCollider(PHY.ColliderDesc.ball(Math.max(.012, b.r * .7)).setDensity(2.6).setFriction(.7).setCollisionGroups(grp(G_DEB, G_ENV | G_FIG | G_DEB)), b.body);
  }
  E.b.push(b); bodies.add(b); return b;
}
function freeBody(b) { scene.remove(b.m); b.m.geometry.dispose(); if (b.body) world.removeRigidBody(b.body); b.body = null; bodies.delete(b); }
/* fracture(Figur, {cuts:[{n,p}], levels, force, dir, origin, hold, sep, spin})
   Ohne cuts: Aufprall an origin, die Wucht nimmt mit der Entfernung ab, der Rest sackt in sich zusammen.
   Mit cuts: saubere Schwertschnitte, die großen Teile rutschen ab und zerbrechen beim Aufschlag oder nach hold Sekunden. */
function fracture(f, o = {}) {
  const all = bakeSoup(f), mat = chunkMaterial(f); mat.userData.u.uCrack.value = f.u.uCrack.value; const E = { f, mat, b: [], t: 0, life: o.life ?? 3.6, col: DUST[f.color], glow: TEAM[f.color].glow, said: 0 }, O = (o.origin || f.chest()).clone(), dir = o.dir || V(), F = o.force ?? 1; E.c = f.pos.clone(); debris.push(E);
  const arms = [1, 2, 3].map(k => all.filter(p => p.arm === k)).filter(a => a.length), S0 = all.filter(p => !p.arm);
  for (const A of arms) { const c = center(A), k = 1 / (1 + (c.distanceTo(O) / .6) ** 2); mkBody(E, A, { v: dir.clone().multiplyScalar(F * rnd(.3, .7) * k).add(V(rnd(-.5, .5), rnd(.5, 1.5), rnd(-.5, .5))), w: V(rnd(-5, 5), rnd(-3, 3), rnd(-5, 5)) }); }
  if (o.cuts?.length) {
    let sets = [S0]; for (const c of o.cuts) sets = sets.flatMap(s => cutSet(s, c.n, c.n.dot(c.p))).filter(s => s.length); const hold = o.hold ?? .7, low = Math.min(...sets.map(s => center(s).y)), c0 = o.cuts[0], stack = o.cuts.length > 2;
    for (const s of sets.flatMap(islands)) { const c = center(s), e = extent(s, c), up = clamp((c.y - low) / .45), side = V(); for (const q of o.cuts) side.addScaledVector(q.n, Math.sign(c.clone().sub(q.p).dot(q.n)) / o.cuts.length); if (Math.abs(c0.n.y) < .3) side.copy(c0.n).multiplyScalar(Math.sign(c.clone().sub(c0.p).dot(c0.n))); const tall = Math.abs(c0.n.y) < .3; if (stack) side.set(rnd(-1, 1), .1, rnd(-1, 1)); const v = side.clone().setY(Math.max(0, side.y) * .7).multiplyScalar((o.sep ?? .5) * 1.75 * (tall ? .8 : .25 + up)).addScaledVector(dir, .55 * up), w = V().crossVectors(_Y, v).multiplyScalar((o.spin ?? 2) * (tall ? .7 : up * .35)).clampLength(0, 2.6); mkBody(E, s, { v, w, fr: .08, /* frische Schnittflächen gleiten */ brk: e > .1 ? Math.min(4, (o.levels ?? 2) + 1) : 0, fuse: e > .1 ? hold * rnd(.9, 1.5) + (1 - up) * .15 : 0 }); }
    grit.burst(O, dir, 26, .9, f.color);
  } else {
    for (const s of smash(S0, O, o.levels ?? 5)) { const c = center(s), R = c.clone().sub(O), l = R.length(), k = 1 / (1 + (l / .34) ** 2), v = R.multiplyScalar(F * .5 * k / (l + .12)).addScaledVector(dir, F * k * rnd(.7, 1.25)); v.y += F * k * rnd(.05, .42); v.clampLength(0, 4.6); v.add(V(rnd(-.12, .12), 0, rnd(-.12, .12))); const w = V().crossVectors(c.clone().sub(O), v).multiplyScalar(5).add(V(rnd(-1, 1), rnd(-1, 1), rnd(-1, 1)).multiplyScalar(F * 3 * k + .4)).clampLength(0, 14); mkBody(E, s, { v, w, brk: extent(s, c) > .2 ? 2 : 0 }); }
    grit.burst(O, dir, 60, F, f.color);
  }
  f.mesh.visible = false; return E;
}
function shatterBody(b, hard) { // ein Brocken zerspringt im Flug oder beim Aufschlag weiter
  const E = b.E, p = b.m.position.clone(), q = b.m.quaternion.clone(), v = b.body ? V().copy(b.body.linvel()) : b.v.clone(), w = b.body ? V().copy(b.body.angvel()) : b.w.clone(), iq = q.clone().invert(), low = V(p.x, Math.max(groundY(p.x, p.z), p.y - b.r), p.z).sub(p).applyQuaternion(iq).add(b.o), L = smash(b.S, hard ? low : null, b.brk); E.b.splice(E.b.indexOf(b), 1); freeBody(b);
  for (const s of L) { const c = center(s), rel = c.clone().sub(b.o).applyQuaternion(q), vv = V().crossVectors(w, rel).add(v), out = rel.clone().setY(Math.abs(rel.y) * .3).multiplyScalar(hard ? 1.6 : .5); mkBody(E, s, { pos: rel.add(p), q, v: vv.multiplyScalar(hard ? .55 : .9).add(out).add(V(rnd(-.15, .15), rnd(0, .3), rnd(-.15, .15))), w: w.clone().multiplyScalar(.5).add(V(rnd(-2, 2), rnd(-2, 2), rnd(-2, 2))), brk: 0 }); }
  if (E.t - E.said > .09) { E.said = E.t; snd.crack(b.r); cam.shake(.1 + b.r * .6); } fx.dust(p, E.col, 9, .34, .9, .4); grit.burst(p, v, 16, .7, E.f.color);
}
const _dq = new THREE.Quaternion();
function spinQ(q, w, dt) { const a = w.length() * dt; if (a > 1e-5) q.premultiply(_dq.setFromAxisAngle(_d.copy(w).normalize(), a)); }
const groundY = (x, z) => Math.max(Math.abs(x), Math.abs(z)) < 4.72 ? 0 : -.52;
const panOf = p => { _d.copy(p).project(camera); return clamp(_d.x * .8, -.8, .8); };
function standIns(dt) { // Figuren als bewegliche Hindernisse: Trümmer prallen ab und werden beiseitegeschoben
  for (const f of figures) { const near = debris.some(E => E.c.distanceToSquared(f.pos) < 14); let s = stand.get(f); if (!near) continue; if (!s) { const h = f.h * .5, body = world.createRigidBody(PHY.RigidBodyDesc.kinematicPositionBased().setTranslation(f.pos.x, h, f.pos.z)); s = { h, r: f.busy ? .02 : .27, body, col: world.createCollider(PHY.ColliderDesc.cylinder(h, f.busy ? .02 : .27).setFriction(.6).setCollisionGroups(grp(G_FIG, G_DEB | G_ARM)), body) }; stand.set(f, s); } if (s.r < .23 && f.lift < .05) { s.r = Math.min(.23, s.r + dt * .5); s.col.setRadius(s.r); } s.body.setNextKinematicTranslation({ x: f.pos.x, y: s.h + f.lift, z: f.pos.z }); }
  for (const [f, s] of stand) if (f.dead || !figures.includes(f)) { world.removeRigidBody(s.body); stand.delete(f); }
}
function hitGround(b, dv) { const p = b.m.position; if (b.cd <= 0 && dv > .4) { b.cd = .07; snd.impact(b.r, dv, panOf(p), b.metal); if (dv > 1.3 && !b.metal) { fx.dust(V(p.x, Math.max(groundY(p.x, p.z) + .03, p.y - b.r), p.z), b.E.col, 1 + Math.min(5, b.r * 22 | 0), .1 + b.r * .9, .35 + b.r * 2, .25); if (b.r > .1) { cam.shake(b.r * dv * .22); buzz(10); } } if (b.metal && dv > 1.5) fx.sparks(p, null, 5, HOT, 1.4); } }
function tickDebris(dt) {
  grit.update(dt); if (!debris.length) return;
  if (PHY) {
    standIns(dt); const n = Math.max(1, Math.ceil(dt / .0175)), h = dt / n; world.timestep = Math.max(1e-4, h); let broke = 0;
    for (let i = 0; i < n; i++) { world.step(); for (const b of [...bodies]) { /* je Bild zerspringt höchstens ein Brocken, das hält die Bewegung flüssig */ b.age += h; b.cd -= h; if (b.fuse > 0 && (b.fuse -= h) <= 0) { if (broke) b.fuse = .001; else { broke = 1; shatterBody(b, false); continue; } } if (b.body.isSleeping()) continue; const v = b.body.linvel(), dx = v.x - b.v.x, dy = v.y - b.v.y + GRAV * h, dz = v.z - b.v.z, dv = Math.hypot(dx, dy, dz), sp = Math.hypot(v.x, v.y, v.z); b.v.set(v.x, v.y, v.z); if (sp > 9) { b.v.multiplyScalar(9 / sp); b.body.setLinvel(b.v, true); } if (dv > .4) { b.m.position.copy(b.body.translation()); hitGround(b, dv); if (b.brk && dv > 1.7 && b.age > .06) { if (broke) { b.fuse = .001; continue; } broke = 1; b.m.quaternion.copy(b.body.rotation()); shatterBody(b, true); } } } }
    for (const b of bodies) if (!b.body.isSleeping()) { b.m.position.copy(b.body.translation()); b.m.quaternion.copy(b.body.rotation()); }
  } else for (const b of [...bodies]) { // Notlösung ohne Physik-Engine
    b.age += dt; b.cd -= dt; if (b.fuse > 0 && (b.fuse -= dt) <= 0) { shatterBody(b, false); continue; } if (b.rest > .4) continue; const p = b.m.position; b.v.y -= GRAV * dt; p.addScaledVector(b.v, dt); spinQ(b.m.quaternion, b.w, dt); const gy = groundY(p.x, p.z) + b.r * .7;
    if (p.y < gy) { const dv = -b.v.y * 1.26; hitGround(b, dv); p.y = gy; if (b.brk && dv > 1.7) { shatterBody(b, true); continue; } b.v.y *= -.26; const k = Math.exp(-dt * 9); b.v.x *= k * .92; b.v.z *= k * .92; b.w.multiplyScalar(.72); if (b.v.lengthSq() < .05) b.rest += dt; }
  }
  for (let e = debris.length - 1; e >= 0; e--) {
    const E = debris[e]; E.t += dt; E.mat.userData.u.uCrack.value *= Math.exp(-dt * 1.8); const k = (E.t - E.life) / 1.3; if (k > 0) { E.mat.userData.u.uDissolve.value = Math.min(1, k); if (Math.random() < .7 && E.b.length) fx.motes(pick(E.b).m.position, E.glow, 1, .1, .8); }
    if (k > 1) { E.b.forEach(freeBody); E.mat.dispose(); debris.splice(e, 1); }
  }
  if (!debris.length) dropStand();
}
function dropStand() { for (const s of stand.values()) world.removeRigidBody(s.body); stand.clear(); }
function clearDebris() { for (const E of debris) { E.b.forEach(freeBody); E.mat.dispose(); } debris.length = 0; dropStand(); if (grit.mesh) grit.clear(); }

// Splitt: viele winzige Körner mit einfacher Flugbahn
const grit = {
  n: 420, i: 0, live: 0, d: [], mesh: null,
  build() { const g = new THREE.IcosahedronGeometry(1, 0), p = g.attributes.position, R = rng(5), jit = {}; for (let i = 0; i < p.count; i++) { const k = p.getX(i).toFixed(2) + p.getY(i).toFixed(2) + p.getZ(i).toFixed(2), s = jit[k] ||= .55 + R() * .6; p.setXYZ(i, p.getX(i) * s, p.getY(i) * s * .8, p.getZ(i) * s); } g.computeVertexNormals(); this.mesh = new THREE.InstancedMesh(g, new THREE.MeshStandardMaterial({ roughness: .75, metalness: .05, flatShading: true }), this.n); this.mesh.frustumCulled = false; this.mesh.castShadow = true; this.mesh.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(this.n * 3).fill(1), 3); for (let i = 0; i < this.n; i++) this.d.push({ l: 0, p: V(), v: V(), w: V(), q: new THREE.Quaternion(), s: 0 }); this.clear(); scene.add(this.mesh); },
  burst(p, dir, n, F, col) { for (let k = 0; k < n; k++) { const d = this.d[this.i], c = this.i; this.i = (this.i + 1) % this.n; const u = V(rnd(-1, 1), rnd(-.5, 1.2), rnd(-1, 1)).normalize(); d.p.copy(p).addScaledVector(u, rnd(.16)); d.v.copy(u).multiplyScalar(rnd(.4, 1.5) * (.5 + F * .5)).addScaledVector(dir, rnd(.2, .9) * Math.min(F, 2)); d.w.set(rnd(-14, 14), rnd(-14, 14), rnd(-14, 14)); d.s = .006 + .02 * Math.random() ** 3; d.l = rnd(2.4, 4.6); d.on = 0; const t = rnd(.55, 1); this.mesh.instanceColor.setXYZ(c, ...(col === 'w' ? [.86 * t, .82 * t, .74 * t] : [.17 * t, .16 * t, .165 * t])); } this.mesh.instanceColor.needsUpdate = true; this.live = 5; },
  update(dt) { if (this.live <= 0) return; this.live -= dt; for (let i = 0; i < this.n; i++) { const d = this.d[i]; if (d.l <= 0) { if (d.s) { d.s = 0; this.mesh.setMatrixAt(i, _mm.makeScale(0, 0, 0)); } continue; } d.l -= dt; if (!d.on) { d.v.y -= GRAV * dt; d.p.addScaledVector(d.v, dt); spinQ(d.q, d.w, dt); const g = groundY(d.p.x, d.p.z) + d.s * .6; if (d.p.y < g) { d.p.y = g; if (d.v.y > -.35) d.on = 1; d.v.y *= -.34; d.v.x *= .62; d.v.z *= .62; d.w.multiplyScalar(.6); } } const s = d.s * Math.min(1, d.l * 3); this.mesh.setMatrixAt(i, _mm.compose(d.p, d.q, _d.set(s, s, s))); } this.mesh.instanceMatrix.needsUpdate = true; },
  clear() { this.live = 0; for (let i = 0; i < this.n; i++) { this.d[i].l = this.d[i].s = 0; this.mesh.setMatrixAt(i, _mm.makeScale(0, 0, 0)); } this.mesh.instanceMatrix.needsUpdate = true; },
};
