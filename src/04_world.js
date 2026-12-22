// ───────────────────────── 9. Bühne: Renderer, Licht, Halle ─────────────────────────
const canvas = $('c');
const renderer = new THREE.WebGLRenderer({ canvas, antialias: false, powerPreference: 'high-performance', alpha: false });
renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFShadowMap; renderer.toneMapping = THREE.NoToneMapping;
const scene = new THREE.Scene(); scene.add(sceneRoot);
scene.fog = new THREE.FogExp2(0x0b1420, .017);
const camera = new THREE.PerspectiveCamera(30, 1, .1, 120);
const L = {};
const HALL = { r: 13.5, n: 12 };

function canvasTex(w, h, draw, srgb = true) { const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h); const t = new THREE.CanvasTexture(c); if (srgb) t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t; }
const inst = (g, m, list, shadow) => { const o = new THREE.InstancedMesh(g, m, list.length), M = new THREE.Matrix4(), q = new THREE.Quaternion(); list.forEach((e, i) => { q.setFromEuler(new THREE.Euler(...(e.r || [0, 0, 0]))); const s = e.s ?? 1; M.compose(V(...e.p), q, Array.isArray(s) ? V(...s) : V(s, s, s)); o.setMatrixAt(i, M); if (e.c) o.setColorAt(i, e.c); }); o.receiveShadow = true; o.castShadow = !!shadow; o.frustumCulled = false; return o; };

function buildEnvironment() {
  const e = new THREE.Scene(); e.background = c3(.05, .07, .11);
  const add = (x, y, z, sx, sy, sz, c) => { const m = new THREE.Mesh(new THREE.BoxGeometry(sx, sy, sz), new THREE.MeshBasicMaterial({ color: c })); m.position.set(x, y, z); m.lookAt(0, 0, 0); e.add(m); };
  for (let i = 0; i < 10; i++) { const a = i / 10 * TAU; add(Math.sin(a) * 9, 4.5, Math.cos(a) * 9, 1.5, 5, .2, i % 2 ? c3(.9, 1.5, 2.8) : c3(.35, .6, 1.2)); }
  for (let i = 0; i < 4; i++) { const a = (i + .5) / 4 * TAU; add(Math.sin(a) * 6, 1.2, Math.cos(a) * 6, 1.1, 1.3, 1.1, c3(16, 6.5, 1.8)); }
  for (let i = 0; i < 26; i++) { const a = i * 2.4; add(Math.sin(a) * (4 + i % 4), 5 + (i % 5) * .6, Math.cos(a) * (4 + i % 4), .35, .5, .35, c3(14, 8, 3)); }
  add(0, 10, 0, 7, 7, .2, c3(.5, .7, 1.1)); add(0, -4, 0, 20, 20, .2, c3(.05, .06, .06));
  const p = new THREE.PMREMGenerator(renderer), t = p.fromScene(e, .03).texture; p.dispose(); return t;
}

function buildLights() {
  scene.environment = L.env = buildEnvironment(); scene.environmentIntensity = .62;
  const k = L.key = new THREE.DirectionalLight(0xffe9d0, 3.0); k.position.set(-9.5, 12.5, 4); k.castShadow = true; k.shadow.mapSize.set(2048, 2048);
  Object.assign(k.shadow.camera, { left: -6.6, right: 6.6, top: 6.6, bottom: -6.6, near: 3, far: 28 }); k.shadow.bias = -.0004; k.shadow.normalBias = .022; k.shadow.radius = 2.5; scene.add(k, k.target);
  const m = L.moon = new THREE.DirectionalLight(0x8fb2ff, 2.1); m.position.set(7, 9, -8); scene.add(m);
  L.fires = []; for (let i = 0; i < 4; i++) { const a = (i + .5) / 4 * TAU, p = new THREE.PointLight(0xff7a2a, 19, 13, 1.9); p.position.set(Math.sin(a) * 7.6, 1.7, Math.cos(a) * 7.6); p.userData.b = 19; scene.add(p); L.fires.push(p); }
  L.duel = new THREE.SpotLight(0xffe2ba, 0, 12, .5, .8, 1.4); L.duel.position.set(0, 6, 0); scene.add(L.duel, L.duel.target);
  L.flash = new THREE.PointLight(0xffffff, 0, 7, 1.7); scene.add(L.flash);
}

function buildBoard() {
  const G = new THREE.Group(); scene.add(G);
  const tiles = []; for (let x = 0; x < 8; x++) for (let z = 0; z < 8; z++) { const lt = (x + z) % 2 === 0, k = .92 + .16 * ((x * 37 + z * 91) % 10) / 10; tiles.push({ p: [x - 3.5, -.1, z - 3.5], c: lt ? c3(.62 * k, .62 * k, .61 * k) : c3(.02 * k, .021 * k, .024 * k) }); }
  for (const lt of [0, 1]) G.add(inst(new RoundedBoxGeometry(.978, .2, .978, 3, .018), stoneMaterial({ color: 0xffffff, rough: lt ? .22 : .17, scale: .34, vein: lt ? c3(.2, .2, .215) : c3(.36, .37, .39), veinA: lt ? .62 : .75, bump: .003, mirror: true }), tiles.filter(t => (t.c.r > .2) === !!lt)));
  L.tiles = []; [0, 1].forEach(lt => tiles.filter(t => (t.c.r > .2) === !!lt).forEach((t, i) => L.tiles.push({ o: G.children[G.children.length - 2 + lt], i, x: t.p[0], z: t.p[2], h: 1 })));
  const dark = stoneMaterial({ color: 0x101114, rough: .42, scale: .35, vein: c3(.1, .1, .11), veinA: .3, bump: .012 }), gold = new THREE.MeshStandardMaterial({ color: 0xb9bcc2, metalness: 1, roughness: .3 });
  const base = new THREE.Mesh(new THREE.BoxGeometry(8.1, .1, 8.1), gold); base.position.y = -.11; G.add(base); L.base = base;
  // Rahmen mit Profil
  const prof = [[4.03, -.2], [4.03, .012], [4.06, .03], [4.1, .03], [4.13, .01], [4.56, .01], [4.6, .045], [4.67, .045], [4.72, .0], [4.72, -.14], [4.86, -.2], [4.86, -.3], [5.05, -.36], [5.05, -.52]], pos = [], idx = [];
  const crn = [[1, 1], [-1, 1], [-1, -1], [1, -1]]; for (let s = 0; s < 4; s++) for (const [r, y] of prof) for (const c of [crn[s], crn[(s + 1) % 4]]) pos.push(c[0] * r, y, c[1] * r);
  const n = prof.length * 2; for (let s = 0; s < 4; s++) for (let i = 0; i < prof.length - 1; i++) { const a = s * n + i * 2; idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); }
  let fg = new THREE.BufferGeometry(); fg.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); fg.setIndex(idx); fg = fg.toNonIndexed(); fg.computeVertexNormals(); dark.side = THREE.DoubleSide; const fr = new THREE.Mesh(fg, dark); fr.receiveShadow = true; G.add(fr);
  for (const r of [4.08, 4.39, 4.61]) for (let s = 0; s < 4; s++) { const b = new THREE.Mesh(new THREE.BoxGeometry(r * 2 + .03, .02, .03), gold); const a = s * PI / 2; b.position.set(Math.sin(a) * r, r > 4.5 ? .03 : r > 4.2 ? .01 : .03, Math.cos(a) * r); b.rotation.y = a; G.add(b); }
  // Silberband, rote Steine, Schuppenfries, Ecktürme mit Kuppeln
  const bars = [], scl = [], stones = []; for (let s = 0; s < 4; s++) { const a = s * PI / 2, at = (x, y, r) => [Math.cos(a) * x + Math.sin(a) * r, y, -Math.sin(a) * x + Math.cos(a) * r]; for (let i = -13; i <= 13; i++) if (Math.abs(i) < 13) bars.push({ p: at(i * .34, .012, 4.5), r: [0, a, 0] }); for (let l = 0; l < 2; l++) for (let i = -21; i <= 21; i++) scl.push({ p: at((i + l * .5) * .2, -.27 - l * .075, 4.865 + l * .03), r: [0, a, 0] }); for (const x of [-3, -1, 1, 3]) stones.push({ p: at(x, .02, 4.2), s: [1, .5, 1] }); }
  G.add(inst(new THREE.BoxGeometry(.17, .02, .13), gold, bars)); const sg = []; for (const r of [.1, .068, .036]) sg.push(ring(r, .011, 6, 16, PI)); for (const g of sg) G.add(inst(g, gold, scl));
  G.add(inst(new THREE.SphereGeometry(.052, 20, 12), new THREE.MeshStandardMaterial({ color: 0x8a0808, roughness: .08, metalness: .1, emissive: 0xc01208, emissiveIntensity: .75 }), stones)); G.add(inst(ring(.056, .012, 8, 24), gold, stones.map(q => ({ p: q.p, r: [PI / 2, 0, 0] }))));
  for (const [x, z] of crn) { const T = new THREE.Group(); T.position.set(x * 4.74, 0, z * 4.74); const mk = (g, m) => { const o = new THREE.Mesh(g, m); o.castShadow = o.receiveShadow = true; T.add(o); return o; }; mk(lat([[.5, -.52], [.5, -.42], [.4, -.38], [.36, -.14], [.44, -.08], [.46, .03], [.42, .06], [.36, .065]], 48), dark); for (let i = 0; i < 8; i++) { const a = i / 8 * TAU; mk(latS([[.05, -.4], [.032, -.36], [.032, -.16], [.05, -.11]], 12), dark).position.set(Math.sin(a) * .42, 0, Math.cos(a) * .42); } const r1 = mk(ring(.37, .02, 8, 48), gold); r1.rotation.x = PI / 2; r1.position.y = .065; const o = mk(new THREE.SphereGeometry(.345, 40, 20, 0, TAU, 0, PI / 2), new THREE.MeshStandardMaterial({ color: 0xd4d7dc, metalness: 1, roughness: .13 })); o.position.y = .06; o.scale.y = .42; G.add(T); }
  // Koordinaten, für beide Seiten lesbar
  const tex = canvasTex(1024, 128, (c) => { c.fillStyle = '#fff'; c.font = '600 88px "Grenze Gotisch", Georgia, serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; [...'abcdefgh12345678'].forEach((t, i) => c.fillText(t, i * 64 + 32, 66)); });
  const pg = [], put = (i, x, z, r) => { const g = new THREE.PlaneGeometry(.12, .24); const uv = g.attributes.uv; for (let k = 0; k < 4; k++) uv.setX(k, (i + uv.getX(k)) / 16); g.rotateX(-PI / 2); g.rotateY(r); g.translate(x, .0135, z); pg.push(g); };
  for (let i = 0; i < 8; i++) { put(i, i - 3.5, 4.24, 0); put(i, i - 3.5, -4.24, PI); put(8 + i, -4.24, 3.5 - i, 0); put(8 + i, 4.24, 3.5 - i, PI); }
  const lm = new THREE.MeshStandardMaterial({ map: tex, transparent: true, color: 0xe8eaf0, metalness: .3, roughness: .35, emissive: 0xaab0bc, emissiveMap: tex, emissiveIntensity: .3, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 }); for (const g of pg) { const m = new THREE.Mesh(g, lm); m.receiveShadow = true; G.add(m); }
  // Kontaktschatten unter jeder Figur
  const st = canvasTex(128, 128, c => { const g = c.createRadialGradient(64, 64, 4, 64, 64, 62); g.addColorStop(0, 'rgba(0,0,0,.85)'); g.addColorStop(.45, 'rgba(0,0,0,.5)'); g.addColorStop(1, 'rgba(0,0,0,0)'); c.fillStyle = g; c.fillRect(0, 0, 128, 128); });
  const pl = new THREE.PlaneGeometry(1, 1); pl.rotateX(-PI / 2); L.blob = new THREE.InstancedMesh(pl, new THREE.MeshBasicMaterial({ map: st, transparent: true, depthWrite: false, opacity: .75, polygonOffset: true, polygonOffsetFactor: -1 }), 40); L.blob.frustumCulled = false; L.blob.renderOrder = 1; scene.add(L.blob);
}

function windowTex() {
  return canvasTex(256, 640, (c, w, h) => {
    c.fillStyle = '#000'; c.fillRect(0, 0, w, h); const arch = () => { c.beginPath(); c.moveTo(14, h - 8); c.lineTo(14, 215); c.quadraticCurveTo(20, 80, w / 2, 10); c.quadraticCurveTo(w - 20, 80, w - 14, 215); c.lineTo(w - 14, h - 8); c.closePath(); };
    c.save(); arch(); c.clip(); const g = c.createLinearGradient(0, 0, 0, h); g.addColorStop(0, '#dcecff'); g.addColorStop(.5, '#6c9be0'); g.addColorStop(1, '#243d78'); c.fillStyle = g; c.fillRect(0, 0, w, h);
    const cols = ['#2f66c8', '#7fb2ff', '#b23a4a', '#e6b35a', '#3f8f8a', '#c9e2ff', '#5a4fae', '#8fd0e8'], R = rng(12); c.globalAlpha = .5; for (let y = 0; y < 16; y++) for (let x = 0; x < 5; x++) { c.fillStyle = cols[Math.floor(R() * cols.length)]; const X = x * 52 + (y % 2) * 26 - 26, Y = y * 42; c.beginPath(); c.moveTo(X + 26, Y); c.lineTo(X + 52, Y + 42); c.lineTo(X + 26, Y + 84); c.lineTo(X, Y + 42); c.fill(); } c.globalAlpha = 1;
    c.strokeStyle = '#05070c'; c.lineWidth = 4; for (let i = -16; i < 22; i++) { c.beginPath(); c.moveTo(i * 52 - 200, 0); c.lineTo(i * 52 - 200 + h * 26 / 42, h); c.moveTo(i * 52 + 200, 0); c.lineTo(i * 52 + 200 - h * 26 / 42, h); c.stroke(); }
    c.lineWidth = 15; c.beginPath(); c.moveTo(w / 2, 150); c.lineTo(w / 2, h); c.moveTo(14, 390); c.lineTo(w - 14, 390); c.stroke(); c.lineWidth = 11; c.beginPath(); c.arc(w / 2, 130, 50, 0, TAU); c.stroke(); for (let i = 0; i < 6; i++) { const a = i / 6 * TAU; c.beginPath(); c.arc(w / 2 + Math.cos(a) * 27, 130 + Math.sin(a) * 27, 17, 0, TAU); c.lineWidth = 5; c.stroke(); }
    c.restore(); arch(); c.lineWidth = 20; c.strokeStyle = '#000'; c.stroke();
  });
}
function buildHall() {
  const G = new THREE.Group(); scene.add(G), G.position.y = -.52;
  const fl = new THREE.Mesh(new THREE.CircleGeometry(30, 64), stoneMaterial({ color: 0x4b5058, rough: .42, scale: .16, vein: c3(.14, .15, .17), veinA: .5, bump: .02, flag: 1 })); L.floorMat = fl.material; fl.rotation.x = -PI / 2; fl.receiveShadow = true; G.add(fl);
  const st = stoneMaterial({ color: 0x5a5c62, rough: .85, scale: .22, vein: c3(.12, .12, .13), veinA: .4, bump: .03 }); st.side = THREE.DoubleSide; const brick = stoneMaterial({ color: 0x666870, rough: .85, scale: .22, vein: c3(.12, .12, .13), veinA: .4, bump: .035, flag: 2 }); brick.side = THREE.DoubleSide;
  // Bündelpfeiler
  const cols = [], arch = [], walls = [], R = HALL.r, N = HALL.n;
  const pillar = loft([[0, 0, 0, .95, .95], [0, .35, 0, .95, .95], [0, .4, 0, .8, .8], [0, .7, 0, .72, .72], [0, .85, 0, .5, .5], [0, 7, 0, .47, .47], [0, 7.2, 0, .6, .6], [0, 7.55, 0, .82, .82], [0, 7.7, 0, .84, .84], [0, 8.2, 0, .5, .5], [0, 13, 0, .42, .42]], 48, { sub: 1, crease: .5, fold: (a, t) => t > .2 && t < .56 || t > .85 ? 1 + .17 * Math.abs(Math.cos(a * 4)) : 1 });
  for (let i = 0; i < N; i++) { const a = (i + .5) / N * TAU; cols.push({ p: [Math.sin(a) * R, 0, Math.cos(a) * R], r: [0, a, 0] }); }
  G.add(inst(pillar, st, cols));
  // Spitzbögen und Rippen
  const half = R * Math.sin(PI / N), ribs = []; for (const s of [-1, 1]) ribs.push(loft(Array.from({ length: 12 }, (_, i) => { const t = i / 11, an = t * 1.05; return [s * (half - 2 * half * (1 - Math.cos(an))), 7.6 + 2 * half * Math.sin(an) * .95, 0, .24, .3]; }), 8, { sub: 1, crease: .5 }));
  for (let i = 0; i < N; i++) { const a = i / N * TAU, r = R * Math.cos(PI / N); arch.push({ p: [Math.sin(a) * r, 0, Math.cos(a) * r], r: [0, a, 0] }); } for (const r of ribs) G.add(inst(r, st, arch));
  const wr = R + 3.4, ww = 2 * wr * Math.tan(PI / N) + .1; const sh = new THREE.Shape(); sh.moveTo(-ww / 2, 0); sh.lineTo(ww / 2, 0); sh.lineTo(ww / 2, 16); sh.lineTo(-ww / 2, 16); const ho = new THREE.Path(); ho.moveTo(-1.35, 2.2); ho.lineTo(-1.35, 7.2); ho.quadraticCurveTo(-1.25, 9.1, 0, 10.2); ho.quadraticCurveTo(1.25, 9.1, 1.35, 7.2); ho.lineTo(1.35, 2.2); sh.holes.push(ho); const wg = new THREE.ExtrudeGeometry(sh, { depth: .7, bevelEnabled: true, bevelSize: .12, bevelThickness: .12, bevelSegments: 2 }); 
  for (let i = 0; i < N; i++) { const a = i / N * TAU; walls.push({ p: [Math.sin(a) * wr, 0, Math.cos(a) * wr], r: [0, a, 0] }); } G.add(inst(wg, brick, walls));
  const wt = windowTex(), wm = new THREE.MeshBasicMaterial({ map: wt, color: c3(1.25, 1.35, 1.7), side: THREE.DoubleSide, fog: false }); G.add(inst(new THREE.PlaneGeometry(2.8, 8.2), wm, walls.map((w, i) => ({ p: [w.p[0] * 1.012, 6.2, w.p[2] * 1.012], r: [0, w.r[1] + PI, 0] }))));
  // Mondstrahlen
  const sm = L.shafts = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, uniforms: { uTime: U.time, uK: { value: 1 } }, vertexShader: 'varying vec2 u; void main(){u=uv; vec4 p=instanceMatrix*vec4(position,1.); gl_Position=projectionMatrix*modelViewMatrix*p;}', fragmentShader: 'varying vec2 u; uniform float uTime,uK; void main(){ float e=smoothstep(0.,.3,u.x)*smoothstep(1.,.7,u.x); float f=smoothstep(0.,.35,u.y)*smoothstep(1.,.75,u.y); float s=.7+.3*sin(u.x*19.+uTime*.15); gl_FragColor=vec4(vec3(.32,.5,.95)*e*f*s*.09*uK,1.);}' });
  const sg = new THREE.PlaneGeometry(2.6, 13); G.add(inst(sg, sm, [1, 2, 3, 4, 5, 7, 8, 10, 11].map(i => { const a = i / N * TAU, e = new THREE.Euler(-.93, a, 0, 'YXZ'); const q = new THREE.Euler().setFromQuaternion(new THREE.Quaternion().setFromEuler(e)); return { p: [Math.sin(a) * (wr - 5), 5.2, Math.cos(a) * (wr - 5)], r: [q.x, q.y, q.z] }; })));
  // Banner an den Pfeilern
  const mk = (bg, fg, sym) => canvasTex(256, 640, (c, w, h) => { c.fillStyle = bg; c.beginPath(); c.moveTo(8, 0); c.lineTo(w - 8, 0); c.lineTo(w - 8, h - 90); c.lineTo(w / 2, h - 8); c.lineTo(8, h - 90); c.fill(); c.strokeStyle = fg; c.lineWidth = 9; c.beginPath(); c.moveTo(22, 0); c.lineTo(22, h - 98); c.lineTo(w / 2, h - 26); c.lineTo(w - 22, h - 98); c.lineTo(w - 22, 0); c.stroke(); c.fillStyle = fg; c.save(); c.translate(w / 2 - 84, 180); c.scale(7, 7); c.fill(new Path2D(GLYPH[sym]), 'evenodd'); c.restore(); c.globalAlpha = .13; c.fillStyle = '#000'; for (let i = 0; i < 5; i++) c.fillRect(i * 52 + 14, 0, 20, h); });
  const bg = new THREE.PlaneGeometry(1.15, 3, 6, 12); { const p = bg.attributes.position; for (let i = 0; i < p.count; i++) p.setZ(i, .1 * Math.cos(p.getX(i) * 4.5) + .03 * Math.sin(p.getY(i) * 3)); bg.computeVertexNormals(); }
  [['#a9a498', '#5d4a22', 'k'], ['#1a1b1f', '#a8884a', 'q']].forEach(([b, f, s], q) => { const list = cols.filter((c, i) => (c.p[2] > 0) === (q === 0)).map(c => ({ p: [c.p[0] * .952, 5.2, c.p[2] * .952], r: [0, c.r[1] + PI, 0] })); G.add(inst(bg, new THREE.MeshStandardMaterial({ map: mk(b, f, s), alphaTest: .5, side: THREE.DoubleSide, roughness: .85 }), list)); });
  // Feuerschalen
  const iron = new THREE.MeshStandardMaterial({ color: 0x2a2320, metalness: .85, roughness: .42 }), bowl = lat([[.5, 0], [.42, .08], [.12, .16], [.09, .5], [.13, .8], [.1, .9], [.32, 1.05], [.55, 1.3], [.6, 1.34], [.54, 1.34], [.3, 1.12], [.001, 1.08]], 28, { crease: .6 });
  const bp = L.fires.map(f => ({ p: [f.position.x, 0, f.position.z] })); L.bowls = [inst(bowl, iron, bp)]; G.add(L.bowls[0]); G.add(L.bowls[1] = inst(rock(.2, 3), new THREE.MeshStandardMaterial({ color: 0x100804, emissive: 0xff4a0a, emissiveIntensity: 1.6 }), bp.flatMap(b => [0, 1, 2, 3, 4].map(i => ({ p: [b.p[0] + Math.sin(i * 1.3) * .22, 1.22, b.p[2] + Math.cos(i * 1.3) * .22], r: [i, i, 0], s: .8 }))))); L.bowls.forEach(o => { o.userData.free = true; o.userData.m0 = o.instanceMatrix.array.slice(); });
  // Schwebende Kerzen
  const cs = L.candles = [], rr = rng(21); for (let i = 0; i < 84; i++) { const a = rr() * TAU, r = 7.4 + rr() * 4.8; cs.push({ x: Math.sin(a) * r, y: 2.9 + rr() * 3.8, z: Math.cos(a) * r, s: .75 + rr() * .7, p: rr() * TAU }); }
  L.candleMesh = inst(lat([[.03, -.3], [.034, -.29], [.034, .2], [.038, .21], [.03, .225], [.001, .212]], 10, { crease: .6 }), new THREE.MeshStandardMaterial({ color: 0xf1e2bf, roughness: .55, emissive: 0xd97a28, emissiveIntensity: .32 }), cs.map(c => ({ p: [c.x, c.y, c.z], s: c.s }))); scene.add(L.candleMesh);
  const fq = new THREE.PlaneGeometry(1, 1); fq.translate(0, .32, 0);
  const flame = (list, big) => { const g = new THREE.InstancedBufferGeometry(); g.index = fq.index; g.attributes.position = fq.attributes.position; g.attributes.uv = fq.attributes.uv; const a = new Float32Array(list.length * 4); list.forEach((e, i) => a.set([e.x, e.y, e.z, e.s], i * 4)); g.setAttribute('aP', new THREE.InstancedBufferAttribute(a, 4)); g.instanceCount = list.length;
    const m = new THREE.Mesh(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { uTime: U.time, uBig: { value: big ? 1 : 0 }, uNoise: U.noise }, vertexShader: `attribute vec4 aP; varying vec2 uv0; varying float s; uniform float uTime,uBig; void main(){ uv0=uv; s=aP.x*3.1+aP.z*1.7; vec3 c=aP.xyz; if(uBig<.5) c.y+=.09*sin(uTime*.7+s*3.)+.2*aP.w; vec3 r=vec3(viewMatrix[0][0],viewMatrix[1][0],viewMatrix[2][0]); vec3 up=normalize(mix(vec3(0.,1.,0.),vec3(viewMatrix[0][1],viewMatrix[1][1],viewMatrix[2][1]),.35)); vec3 p=c+(r*position.x*(uBig>.5?.95:.62)+up*position.y)*aP.w; gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);}`,
      fragmentShader: `varying vec2 uv0; varying float s; uniform float uTime,uBig; uniform sampler2D uNoise; void main(){ vec2 u=clamp(uv0,0.,1.); vec2 p=u*2.-1.; float t=uTime*(uBig>.5?.55:.3)+s; float n=texture2D(uNoise,vec2(u.x*.45+s,u.y*.4-t)).r-.5; float n2=texture2D(uNoise,vec2(u.x*1.1-s,u.y*.8-t*1.7)).r-.5; p.x+=(n*1.1+n2*.7)*(u.y)*(uBig>.5?1.15:.45); float w=mix(.62,.02,pow(u.y,.85))*smoothstep(0.,.16,u.y); float d=1.-smoothstep(w*.25,w+.02,abs(p.x)); d*=1.-smoothstep(.6,1.,u.y+n*.5); float core=1.-smoothstep(0.,w*.75+.01,abs(p.x)); vec3 c=mix(vec3(1.,.2,.02),vec3(1.,.72,.25),core*(1.-u.y*.7)); float halo=exp(-dot(p*vec2(1.,.9)+vec2(0.,.45),p*vec2(1.,.9)+vec2(0.,.45))*5.)*.22; gl_FragColor=vec4(c*d*(uBig>.5?1.7:2.4)+vec3(1.,.42,.1)*halo,1.);}` })); m.frustumCulled = false; return m; };
  const mirF = o => { o.layers.enable(1); return o; };
  scene.add(flame(cs.map(c => ({ x: c.x, y: c.y + .02, z: c.z, s: .42 * c.s })), 0)); scene.add(L.fireM = mirF(flame(L.fires.flatMap(f => [0, 1, 2, 3].map(i => ({ x: f.position.x + Math.sin(i * 1.7) * .17, y: .85, z: f.position.z + Math.cos(i * 1.7) * .17, s: 1.35 - i * .16 }))), 1))); L.fireM.userData.free = true; L.fireS = L.fires.map(() => 1);
  // Verzauberte Decke: Nachthimmel
  const sky = L.sky = new THREE.Mesh(new THREE.SphereGeometry(60, 40, 24), new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, fog: false, uniforms: { uTime: U.time, uNoise: U.noise }, vertexShader: 'varying vec3 d; void main(){d=normalize(position); gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: `varying vec3 d; uniform float uTime; uniform sampler2D uNoise; float h(vec2 p){return fract(sin(dot(p,vec2(12.9,78.2)))*43758.5);} void main(){ vec3 n=normalize(d); vec2 p=n.xz/(abs(n.y)+.35); float c=texture2D(uNoise,p*.22+uTime*.002).r; float c2=texture2D(uNoise,p*.5-uTime*.003).r; vec3 col=mix(vec3(.006,.012,.03),vec3(.03,.05,.12),smoothstep(.0,.8,n.y)); col+=vec3(.10,.07,.22)*pow(c*c2*2.2,2.)*1.3+vec3(.02,.09,.14)*smoothstep(.5,.8,c); vec2 g=p*46.; vec2 id=floor(g),f=fract(g)-.5; float r=h(id); vec2 o=vec2(h(id+3.),h(id+7.))-.5; float s=smoothstep(.09*r,0.,length(f-o*.6))*step(.9,r)*(.6+.4*sin(uTime*(1.+r*2.)+r*40.)); col+=vec3(.9,.95,1.)*s*1.5; gl_FragColor=vec4(col,1.);}` })); scene.add(sky);
}
// Freie Sicht: Alles aus der Halle, was zwischen Kamera und Brett (oder Zweikampf) liegt, wird weggeschnitten. Boden und Brett bleiben.
const sightCut = new THREE.Plane(new THREE.Vector3(0, 0, -1), 1e6);
function clearSight() {
  renderer.localClippingEnabled = true; const seen = new Set(); for (const o of L.hide) if (o !== L.base.parent) o.traverse(m => { if (m.material && m.material !== L.floorMat && !m.userData.free) seen.add(m.material); });
  for (const m of seen) { m.clippingPlanes = [sightCut]; if (m.isShaderMaterial) { m.clipping = true; m.vertexShader = '#include <clipping_planes_pars_vertex>\n' + m.vertexShader.replace(/\}\s*$/, '\nvec4 mvPosition=inverse(projectionMatrix)*gl_Position;\n#include <clipping_planes_vertex>\n}'); m.fragmentShader = '#include <clipping_planes_pars_fragment>\n' + m.fragmentShader.replace('void main(){', 'void main(){\n#include <clipping_planes_fragment>\n'); } m.needsUpdate = true; }
}
const _mm = new THREE.Matrix4(), _sq = new THREE.Quaternion();
function tickWorld(dt) {
  const t = U.time.value; L.fires.forEach((f, i) => { f.intensity = f.userData.b * (.86 + .1 * Math.sin(t * 9 + i * 2) + .09 * Math.sin(t * 23 + i * 5) + .06 * Math.sin(t * 5.3 + i)); });
  L.candles.forEach((c, i) => { _mm.makeScale(c.s, c.s, c.s).setPosition(c.x, c.y + .09 * Math.sin(t * .7 + (c.x * 3.1 + c.z * 1.7) * 3), c.z); L.candleMesh.setMatrixAt(i, _mm); }); L.candleMesh.instanceMatrix.needsUpdate = true;
  let n = 0; for (const f of figures) { const s = (f.def.horse ? 1.0 : f.type === 'r' ? .95 : f.def.b ? .8 : .78) * (f.def.horse ? 1.05 : 1) * f.fade * (1 - .5 * clamp(f.lift)); _sq.setFromAxisAngle(_Y, f.g.rotation.y); _mm.compose(_a.set(f.pos.x, .006, f.pos.z), _sq, _b.set(s * (f.def.horse ? .75 : 1), 1, s * (f.def.horse ? 1.15 : 1))); if (n < 40) L.blob.setMatrixAt(n++, _mm); } L.blob.count = n; L.blob.instanceMatrix.needsUpdate = true;
  // Feuerschalen vor dem Brett versinken als Ganzes, statt angeschnitten zu werden
  L.fires.forEach((f, i) => { const want = sightCut.normal.x * f.position.x + sightCut.normal.z * f.position.z + sightCut.normal.y * .8 + sightCut.constant < .4 ? 0 : 1, a = L.fireS[i]; if (a === want) return; const k = L.fireS[i] = Math.abs(want - a) < .02 ? want : lerp(a, want, 1 - Math.exp(-dt * 9)), F = L.fireM.geometry.attributes.aP; for (let j = 0; j < 4; j++) F.setW(i * 4 + j, (1.35 - j * .16) * k); F.needsUpdate = true;
    L.bowls.forEach((o, b) => { const c = b ? 5 : 1; for (let j = i * c; j < (i + 1) * c; j++) { const A = o.instanceMatrix.array, B = o.userData.m0; for (let q = 0; q < 12; q++) A[j * 16 + q] = B[j * 16 + q] * k; A[j * 16 + 13] = B[j * 16 + 13] * k; } o.instanceMatrix.needsUpdate = true; }); });
  if (L.flash.intensity > 0) L.flash.intensity *= Math.exp(-dt * 7);
}
const flash = (p, color, i = 60) => { L.flash.position.copy(p); L.flash.color.copy(color); L.flash.intensity = i * .24; };

// ───────────────────────── 10. Nachbearbeitung ─────────────────────────
let composer, bloom, finalPass, mirRT;
let mirN = 0; const _mk = new THREE.Matrix4(), mirCam = new THREE.PerspectiveCamera(), _mv = V(), _mt = V(), _clr = new THREE.Color();
function drawMirror() { // Figuren und Feuer noch einmal von unten, klein und weich. Beim Akkusparen und auf der Wegkarte aus.
  const on = !cfg.eco && !(run.on && run.map) && camera.position.y > .3; MIR.on.value = on ? 1 : 0; if (!on) return; if (mirRT && _mk.equals(camera.matrixWorld) && !lively(performance.now()) && mirN++ % 2) return; _mk.copy(camera.matrixWorld); const w = Math.max(64, canvas.width >> 1), h = Math.max(64, canvas.height >> 1);
  if (!mirRT) { mirRT = new THREE.WebGLRenderTarget(w, h, { type: THREE.HalfFloatType, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter }); MIR.tex.value = mirRT.texture; } if (mirRT.width !== w || mirRT.height !== h) mirRT.setSize(w, h);
  camera.updateMatrixWorld(); camera.getWorldDirection(_mt); _mv.copy(camera.position); _mt.add(_mv); mirCam.position.set(_mv.x, -_mv.y, _mv.z); mirCam.up.set(0, 1, 0).applyQuaternion(camera.quaternion); mirCam.up.y *= -1; mirCam.lookAt(_mt.x, -_mt.y, _mt.z); mirCam.projectionMatrix.copy(camera.projectionMatrix); mirCam.projectionMatrixInverse.copy(camera.projectionMatrixInverse); mirCam.layers.set(1); mirCam.updateMatrixWorld();
  MIR.mat.value.set(.5, 0, 0, .5, 0, .5, 0, .5, 0, 0, .5, .5, 0, 0, 0, 1).multiply(mirCam.projectionMatrix).multiply(mirCam.matrixWorldInverse);
  for (const f of figures) f.mesh.layers[f.fade > .5 && f.lift > -.05 ? 'enable' : 'disable'](1);
  const S = renderer.shadowMap, nu = S.needsUpdate, a0 = renderer.getClearAlpha(); renderer.getClearColor(_clr); S.needsUpdate = false; const env = scene.background; scene.background = null; renderer.setClearColor(0, 0); MIR.on.value = 0; renderer.setRenderTarget(mirRT); renderer.clear(); renderer.render(scene, mirCam); renderer.setRenderTarget(null); renderer.setClearColor(_clr, a0); scene.background = env; S.needsUpdate = nu; MIR.on.value = 1;
}
function drawFrame(dt) { // ein Bild: Spiegelung, Szene, im Zweikampf mit Tiefenschärfe
  drawMirror(); const u = finalPass.uniforms, dof = cfg.eco || run.on && run.map ? 0 : smooth(.35, .95, cam.k); u.uDof.value = dof; if (dof > 0) { u.uFocus.value = camera.position.distanceTo(cam.s.c); u.uNF.value.set(camera.near, camera.far); u.uAsp.value = camera.aspect; }
  for (const r of [composer.renderTarget1, composer.renderTarget2]) r.resolveDepthBuffer = dof > 0; u.tDepth.value = composer.readBuffer.depthTexture; composer.render(dt);
}
const GLSL_SAFE = 'vec3 safe(vec3 x){ float s=dot(x,vec3(1.)); return isnan(s)||isinf(s)||!(s>-1e4&&s<1e5)?vec3(0.):x; }\n';
function buildPost() {
  composer = new EffectComposer(renderer, new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, samples: 4, depthTexture: new THREE.DepthTexture(4, 4, THREE.UnsignedIntType) }));
  scene.traverse(o => o.isLight && o.layers.enable(1));
  composer.addPass(new RenderPass(scene, camera)); bloom = new UnrealBloomPass(new THREE.Vector2(4, 4), .34, .55, 1.5);
  // Sicherung: Ein einziges ungültiges Pixel würde sonst vom Leuchteffekt über das ganze Bild verteilt (schwarzer Schirm).
  const hp = bloom.materialHighPassFilter, src = 'vec4 texel = texture2D( tDiffuse, vUv );'; if (!hp.fragmentShader.includes(src)) console.warn('Leuchteffekt ohne Pixelprüfung'); hp.fragmentShader = GLSL_SAFE + hp.fragmentShader.replace(src, src + ' texel = vec4( safe( texel.rgb ), 1. );'); composer.addPass(bloom);
  finalPass = new ShaderPass({ uniforms: { tDiffuse: { value: null }, uVig: { value: .5 }, uExp: { value: 1.12 }, uAb: { value: 0 }, uT: U.time, uFl: { value: 0 }, uAsp: { value: 1 }, uDof: { value: 0 }, uFocus: { value: 4 }, uNF: { value: new THREE.Vector2(.1, 120) }, tDepth: { value: null } }, vertexShader: 'varying vec2 u; void main(){u=uv; gl_Position=vec4(position.xy,0.,1.);}',
    fragmentShader: GLSL_SAFE + `varying vec2 u; uniform sampler2D tDiffuse; uniform float uVig,uExp,uAb,uT,uFl,uAsp,uDof,uFocus; uniform vec2 uNF; uniform highp sampler2D tDepth;
    float coc(vec2 p){ float d=texture2D(tDepth,p).r; float z=uNF.x*uNF.y/(uNF.y-d*(uNF.y-uNF.x)); float a=z-uFocus; return clamp((a>0.?(a-1.1)/6.:(-a-1.2)/2.),0.,1.); }
    vec3 blurred(vec2 p,vec3 c0){ float c=coc(p); vec3 s=c0; float w=1.; float rot=fract(52.98*fract(dot(floor(gl_FragCoord.xy),vec2(.0671,.00584))))*6.283; for(int i=0;i<26;i++){ float k=float(i)+.5, r=sqrt(k/26.), a=k*2.39996+rot; vec2 q=p+vec2(cos(a)/uAsp,sin(a))*r*.0085*uDof; float cq=coc(q); float m=min(cq>c?max(c,cq*.25):cq,1.); m=smoothstep(r*.75-.12,r*.75+.12,m); s+=min(safe(texture2D(tDiffuse,q).rgb),vec3(4.))*m; w+=m; } return s/w; }
    vec3 aces(vec3 x){ const mat3 a=mat3(.59719,.076,.0284,.35458,.90834,.13383,.04823,.01566,.83777), b=mat3(1.60475,-.10208,-.00327,-.53108,1.10813,-.07276,-.07367,-.00605,1.07602); x=a*x; x=(x*(x+.0245786)-.000090537)/(x*(.983729*x+.432951)+.238081); return clamp(b*x,0.,1.); }
    void main(){ vec2 c=u-.5; vec3 x; if(uAb>.001){ vec2 o=c*uAb*.03; x=vec3(texture2D(tDiffuse,u+o).r,texture2D(tDiffuse,u).g,texture2D(tDiffuse,u-o).b);} else x=texture2D(tDiffuse,u).rgb; x=safe(x); if(uDof>.01) x=blurred(u,x);
      x*=uExp*(1.+uFl); float v=dot(c,c); x*=mix(1.,smoothstep(.85,.12,v),uVig); x=aces(x); float lu=dot(x,vec3(.2126,.7152,.0722)); x=mix(vec3(lu),x,1.1); x+=vec3(-.006,.0,.014)*(1.-smoothstep(0.,.4,lu)); x*=mix(vec3(1.),vec3(1.025,1.,.96),smoothstep(.3,.9,lu)); x=clamp(x,0.,1.); x=mix(x*12.92,1.055*pow(max(x,0.),vec3(1./2.4))-.055,step(.0031308,x));
      x+=(fract(sin(dot(gl_FragCoord.xy+fract(uT)*61.,vec2(12.9898,78.233)))*43758.5453)-.5)*.014; gl_FragColor=vec4(x,1.);}` });
  composer.addPass(finalPass);
}
