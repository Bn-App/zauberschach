// ───────────────────────── 5. Bildhauer-Werkzeuge ─────────────────────────
// loft: spannt eine geschlossene Haut über Querschnitts-Ringe [x,y,z,rx,rz]
let LQ = 1; // Detailstufe: 1 = Nahaufnahme, .5 = Brettansicht
const sg0 = (n, k = LQ) => n <= 6 ? n : Math.max(6, Math.round(n * k));
function loft(rings, seg = 20, o = {}) {
  seg = sg0(seg, o.fold ? Math.min(1, LQ * 1.3) : LQ);
  const sub = Math.max(1, Math.ceil((o.sub ?? 3) * LQ - .3)), R = [];
  const cr = (a, b, c, d, t) => .5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t * t * t);
  for (let i = 0; i < rings.length - 1; i++) for (let k = 0; k < sub; k++) {
    const A = rings[Math.max(0, i - 1)], B = rings[i], C = rings[i + 1], D = rings[Math.min(rings.length - 1, i + 2)], t = k / sub;
    R.push([0, 1, 2, 3, 4].map(q => sub === 1 ? lerp(B[q], C[q], t) : (q > 2 ? Math.max(.0008, cr(A[q], B[q], C[q], D[q], t)) : cr(A[q], B[q], C[q], D[q], t))));
  }
  R.push(rings[rings.length - 1].slice(0, 5));
  const pos = [], idx = [], n = R.length, X = V(1, 0, 0), T = V(), S = V(), B = V();
  const pw = o.pow ?? 1, sg = (v) => Math.sign(v) * Math.abs(v) ** pw;
  for (let i = 0; i < n; i++) {
    const a = R[Math.max(0, i - 1)], b = R[Math.min(n - 1, i + 1)], c = R[i];
    T.set(b[0] - a[0], b[1] - a[1], b[2] - a[2]).normalize();
    S.copy(X).addScaledVector(T, -X.dot(T)).normalize(); B.crossVectors(S, T);
    for (let j = 0; j < seg; j++) {
      const an = j / seg * TAU + (o.rot || 0), f = o.fold ? o.fold(an, i / (n - 1)) : 1, ca = sg(Math.cos(an)) * c[3] * f, sa = sg(Math.sin(an)) * c[4] * f;
      pos.push(c[0] + S.x * ca + B.x * sa, c[1] + S.y * ca + B.y * sa, c[2] + S.z * ca + B.z * sa);
    }
  }
  for (let i = 0; i < n - 1; i++) for (let j = 0; j < seg; j++) { const p = i * seg + j, q = i * seg + (j + 1) % seg; idx.push(p, p + seg, q, q, p + seg, q + seg); }
  const a = pos.length / 3; pos.push(...R[0].slice(0, 3)); const z = a + 1; pos.push(...R[n - 1].slice(0, 3));
  for (let j = 0; j < seg; j++) { idx.push(a, j, (j + 1) % seg); idx.push(z, (n - 1) * seg + (j + 1) % seg, (n - 1) * seg + j); }
  return geo(pos, idx, o.crease ?? .75);
}
function geo(pos, idx, crease) {
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx);
  return finGeo(g, crease);
}
function finGeo(g, crease = .75) {
  g.deleteAttribute('uv'); g.deleteAttribute('normal');
  g = mergeVertices(g, 1e-5); g.computeVertexNormals();
  if (crease < 3) g = mergeVertices(toCreasedNormals(g, crease), 1e-4);
  return g;
}
const lat = (pts, seg = 24, o = {}) => loft(pts.map(p => [0, p[1], 0, Math.max(p[0], .0008), Math.max(p[0], .0008)]), seg, { sub: 1, ...o });
const latS = (pts, seg = 24, o = {}) => lat(pts, seg, { sub: 3, ...o });
const limb = (r1, r2, len, bulge = 1.1, seg = 14) => latS([[r1 * .6, r1 * .55], [r1, 0], [Math.max(r1, r2) * bulge, -len * .3], [r2 * 1.02, -len * .8], [r2, -len], [r2 * .5, -len - r2 * .5]], seg, { crease: 3 });
const box = (w, h, d, r = .012) => finGeo(new RoundedBoxGeometry(w, h, d, LQ < 1 ? 1 : 2, Math.min(r, w / 2.01, h / 2.01, d / 2.01)), .5);
const ball = (r, a = 16, b = 12) => finGeo(new THREE.SphereGeometry(r, sg0(a), sg0(b)), 3);
const ring = (R, r, a = 8, b = 32, arc = TAU) => finGeo(new THREE.TorusGeometry(R, r, LQ < 1 ? 4 : a, sg0(b), arc), 3);
const cone = (r, h, s = 10) => finGeo(new THREE.ConeGeometry(r, h, s), .6);
const cyl = (r1, r2, h, s = 16) => finGeo(new THREE.CylinderGeometry(r1, r2, h, sg0(s)), .6);
const rock = (r, seed = 1, sq = 1) => { const g = new THREE.IcosahedronGeometry(r, LQ < 1 ? 1 : 2), p = g.attributes.position, R = rng(seed), a = [R() * 9, R() * 9, R() * 9]; for (let i = 0; i < p.count; i++) { const x = p.getX(i) / r, y = p.getY(i) / r, z = p.getZ(i) / r, k = 1 + .11 * Math.sin(x * 4 + a[0]) * Math.cos(y * 3.4 + a[1]) + .07 * Math.sin(z * 6 + a[2]), m = Math.max(Math.abs(x), Math.abs(y), Math.abs(z)), q = lerp(1, .82 / m, .45 * sq); p.setXYZ(i, x * r * k * q, y * r * k * q, z * r * k * q); } return finGeo(g, .5); };
const plate = (pts, th, bev = .006) => { const s = new THREE.Shape(pts.map(p => new THREE.Vector2(p[0], p[1]))); const g = new THREE.ExtrudeGeometry(s, { depth: th, bevelEnabled: true, bevelSize: bev, bevelThickness: bev, bevelSegments: 1, steps: 1 }); g.translate(0, 0, -th / 2); return finGeo(g, .5); };
// sheet: Stoffbahn mit Dicke, fn(u,v) → [x,y,z]
function sheet(fn, nu, nv, th = .014) {
  nu = sg0(nu, Math.min(1, LQ * 1.3)); nv = sg0(nv);
  const P = [], N = [], pos = [], idx = [], W = nu + 1;
  for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) P.push(V(...fn(i / nu, j / nv)));
  for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) { const a = P[j * W + Math.max(0, i - 1)], b = P[j * W + Math.min(nu, i + 1)], c = P[Math.max(0, j - 1) * W + i], d = P[Math.min(nv, j + 1) * W + i]; N.push(b.clone().sub(a).cross(d.clone().sub(c)).normalize()); }
  for (const s of [.5, -.5]) for (let k = 0; k < P.length; k++) { const q = P[k].clone().addScaledVector(N[k], th * s); pos.push(q.x, q.y, q.z); }
  const M = P.length;
  for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) { const a = j * W + i, b = a + 1, c = a + W, d = c + 1; idx.push(a, b, c, b, d, c, M + a, M + c, M + b, M + b, M + c, M + d); }
  const edge = (a, b) => idx.push(a, M + a, b, b, M + a, M + b);
  for (let i = 0; i < nu; i++) { edge(i, i + 1); edge(nv * W + i + 1, nv * W + i); }
  for (let j = 0; j < nv; j++) { edge((j + 1) * W, j * W); edge(j * W + nu, (j + 1) * W + nu); }
  return geo(pos, idx, 1);
}
// Gesicht: verformte Kugel mit Nase, Augenhöhlen, Brauen, Lippen und Kinn
function face(o = {}) {
  const g = new THREE.SphereGeometry(1, sg0(52), sg0(42)), p = g.attributes.position, G = (x, y, cx, cy, sx, sy) => Math.exp(-(((x - cx) / sx) ** 2) - ((y - cy) / sy) ** 2);
  const no = o.nose ?? 1, br = o.brow ?? 1, ch = o.chin ?? 1, lp = o.lip ?? 1;
  for (let i = 0; i < p.count; i++) {
    let x = p.getX(i), y = p.getY(i), z = p.getZ(i), d = 0; const ax = Math.abs(x), f = smooth(0, .45, z);
    if (f > 0) {
      d += no * (.17 * G(x, y, 0, .06, .09, .2) + .27 * G(x, y, 0, -.12, .13, .11));
      d -= .16 * G(ax, y, .34, .13, .19, .12); d += .07 * G(ax, y, .34, .1, .12, .05);
      d += .1 * br * G(ax, y, .3, .3, .28, .07); d += .06 * G(ax, y, .5, -.12, .2, .16);
      d += lp * (.08 * G(x, y, 0, -.38, .2, .045) + .085 * G(x, y, 0, -.5, .16, .05) - .05 * G(x, y, 0, -.44, .24, .022)); d -= .04 * G(x, y, 0, -.29, .06, .06);
      d += .12 * ch * G(x, y, 0, -.76, .24, .16);
    }
    const jaw = y < -.2 ? 1 - .3 * smooth(-.2, -1, y) : 1; x *= jaw;
    p.setXYZ(i, x * (1 + d * .25) * .094, (y * (y < 0 ? 1.08 : 1)) * .118, (z + d * f) * .108);
  }
  return finGeo(g, 3);
}

// ───────────────────────── 6. Figuren-Bauplan ─────────────────────────
class Def {
  constructor(name, scale, h) { this.name = name; this.scale = scale; this.h = h; this.bones = []; this.bi = {}; this.parts = []; }
  bone(n, par, x, y, z) { const P = par ? this.bones[this.bi[par]] : null; this.bi[n] = this.bones.length; this.bones.push({ n, par: par ? this.bi[par] : -1, l: V(x, y, z), w: P ? P.w.clone().add(V(x, y, z)) : V(x, y, z) }); return this; }
  add(b, g, pal, p, r, s, wf) {
    g = g.clone(); const m = new THREE.Matrix4().compose(V(...(p || [0, 0, 0])), new THREE.Quaternion().setFromEuler(new THREE.Euler(...(r || [0, 0, 0]))), Array.isArray(s) ? V(...s) : V(s || 1, s || 1, s || 1));
    g.applyMatrix4(m); if (m.determinant() < 0) { const ix = g.index.array; for (let i = 0; i < ix.length; i += 3) { const t = ix[i]; ix[i] = ix[i + 1]; ix[i + 1] = t; } }
    const o = this.bones[this.bi[b]].w; g.translate(o.x, o.y, o.z);
    this.parts.push({ g, pal, b: this.bi[b], wf }); return this;
  }
  build() {
    let nv = 0, ni = 0; for (const p of this.parts) { nv += p.g.attributes.position.count; ni += p.g.index.count; }
    const pos = new Float32Array(nv * 3), nor = new Float32Array(nv * 3), surf = new Float32Array(nv * 2), si = new Uint8Array(nv * 4), sw = new Float32Array(nv * 4), idx = new (nv > 65535 ? Uint32Array : Uint16Array)(ni);
    let v = 0, k = 0; this.ranges = [];
    for (const p of this.parts) {
      const a = p.g.attributes.position.array, n = p.g.attributes.normal.array, ix = p.g.index.array, c = a.length / 3;
      for (let i = 0; i < n.length; i += 3) if (!(n[i] * n[i] + n[i + 1] * n[i + 1] + n[i + 2] * n[i + 2] > .1)) { n[i] = 0; n[i + 1] = 1; n[i + 2] = 0; }
      pos.set(a, v * 3); nor.set(n, v * 3); this.ranges.push([k, ix.length]);
      for (let i = 0; i < ix.length; i++) idx[k + i] = ix[i] + v;
      for (let i = 0; i < c; i++) {
        surf[(v + i) * 2] = p.pal; const w = p.wf ? p.wf(a[i * 3], a[i * 3 + 1], a[i * 3 + 2]) : null;
        if (w) w.forEach(([b, q], e) => { si[(v + i) * 4 + e] = this.bi[b]; sw[(v + i) * 4 + e] = q; }); else { si[(v + i) * 4] = p.b; sw[(v + i) * 4] = 1; }
      }
      v += c; k += ix.length;
    }
    this.bakeAO(pos, nor, idx, surf);
    const g = this.geo = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.BufferAttribute(nor, 3));
    g.setAttribute('aRest', new THREE.BufferAttribute(pos, 3)); g.setAttribute('aRestN', new THREE.BufferAttribute(nor, 3));
    g.setAttribute('aSurf', new THREE.BufferAttribute(surf, 2)); g.setAttribute('skinIndex', new THREE.Uint8BufferAttribute(si, 4)); g.setAttribute('skinWeight', new THREE.BufferAttribute(sw, 4));
    g.setIndex(new THREE.BufferAttribute(idx, 1)); g.boundingSphere = new THREE.Sphere(V(0, 1, 0), 3);
    this.inv = this.bones.map(b => new THREE.Matrix4().makeTranslation(-b.w.x, -b.w.y, -b.w.z));
    this.parts = null; this.tris = ni / 3;
  }
  // Umgebungsverdeckung je Eckpunkt über ein grobes Voxelgitter
  bakeAO(pos, nor, idx, surf) {
    const c = .045, D = 64, H = 74, grid = new Uint8Array(D * D * H), at = (x, y, z) => { const i = Math.floor(x / c) + 32, j = Math.floor(y / c) + 9, k = Math.floor(z / c) + 32; return i < 0 || k < 0 || i >= D || k >= D || j >= H ? -1 : j < 0 ? -2 : (j * D + k) * D + i; };
    for (let t = 0; t < idx.length; t += 3) { const a = idx[t] * 3, b = idx[t + 1] * 3, d = idx[t + 2] * 3; for (const [u, w] of [[.33, .33], [.8, .1], [.1, .8], [.1, .1], [.5, .5], [0, .5], [.5, 0]]) { const q = 1 - u - w, k = at(pos[a] * u + pos[b] * w + pos[d] * q, pos[a + 1] * u + pos[b + 1] * w + pos[d + 1] * q, pos[a + 2] * u + pos[b + 2] * w + pos[d + 2] * q); if (k >= 0) grid[k] = 1; } }
    const dirs = []; for (let i = 0; i < 18; i++) { const y = 1 - (i + .5) / 9, r = Math.sqrt(1 - y * y), a = i * 2.39996; dirs.push([Math.cos(a) * r, y, Math.sin(a) * r]); }
    const st = [.08, .13, .2, .3, .42], wt = [.95, .85, .65, .45, .3];
    for (let i = 0; i < pos.length / 3; i++) {
      const x = pos[i * 3], y = pos[i * 3 + 1], z = pos[i * 3 + 2], nx = nor[i * 3], ny = nor[i * 3 + 1], nz = nor[i * 3 + 2]; let o = 0, tot = 0;
      for (const d of dirs) { const nd = d[0] * nx + d[1] * ny + d[2] * nz; if (nd < .15) continue; tot += nd; for (let s = 0; s < 5; s++) { const q = st[s], k = at(x + nx * .05 + d[0] * q, y + ny * .05 + d[1] * q, z + nz * .05 + d[2] * q); if (k === -2) { o += nd * .4 * wt[s]; break; } if (k >= 0 && grid[k]) { o += nd * wt[s]; break; } } }
      surf[i * 2 + 1] = clamp(1 - 1.05 * (tot ? o / tot : 0), .05, 1);
    }
  }
}

const SIDES = [['L', 1], ['R', -1]];
// Achteckiger Sockel mit Säulchen; versinkt im Feld, sobald die Figur losgeht
const PH = .3;
function plinth(d, r = .36, k = 1) {
  d.bone('ped', 'root', 0, 0, 0); d.ph = PH; const o8 = (pts) => lat(pts, 8, { crease: .3, rot: PI / 8 });
  d.add('ped', o8([[r * 1.12, -PH], [r * 1.12, -PH + .07], [r * 1.02, -PH + .1], [r * .8, -PH + .11]]), ST); d.add('ped', o8([[r * .62, -PH + .1], [r * .6, -.07]]), S2);
  d.add('ped', o8([[r * .84, -.085], [r * .98, -.065], [r * 1.02, -.02], [r * .97, -.001]]), ST); for (let i = 0; i < 8; i++) { const a = i / 8 * TAU, x = Math.sin(a) * r * .84, z = Math.cos(a) * r * .84; d.add('ped', latS([[.05, -.2], [.036, -.175], [.034, -.12], [.05, -.085]], 12), ST, [x, 0, z]); d.add('ped', ring(.043, .009, 6, 16), TR, [x, -.185, z], [PI / 2, 0, 0]); }
}
// Gewölbter Wappenschild mit Kreuz; Griff im Ursprung, Schauseite +Z
function kite(d, b, k = 1, h = .64) {
  const w = v => .205 * (v < .4 ? 1 - .06 * (1 - v / .4) : Math.cos(((v - .4) / .6) ** 1.25 * PI / 2)) + .002, z = x => .115 - 1.15 * x * x, pt = (u, v, o = 0) => { const x = (u - .5) * 2 * w(v); return [x * k, (.27 - v * h) * k, (z(x) + o) * k]; };
  d.add(b, sheet((u, v) => pt(u, v), 14, 18, .022), EN); for (const s of [0, 1]) d.add(b, loft(Array.from({ length: 19 }, (_, i) => [...pt(s, i / 18, .006), .013 * k, .014 * k]), 8, { sub: 1, crease: 3 }), TR); d.add(b, loft(Array.from({ length: 9 }, (_, i) => { const p = pt(i / 8, 0, .004); return [p[0], p[1], p[2], .012 * k, .014 * k]; }).map(p => p), 8, { sub: 1, crease: 3 }), TR);
  d.add(b, sheet((u, v) => { const y = .235 - v * .5, x = (u - .5) * .062; return [x * k, y * k, (.125 + .006) * k]; }, 2, 10, .012), ST); d.add(b, sheet((u, v) => { const x = (u - .5) * .37; return [x * k, (.1 + (v - .5) * .062) * k, (z(x) + .016) * k]; }, 10, 2, .012), ST);
  for (const s of [-1, 1]) { d.add(b, loft([[s * .036 * k, .235 * k, .135 * k, .005, .006], [s * .036 * k, -.26 * k, .132 * k, .005, .006]], 6, { sub: 1 }), TR); d.add(b, loft(Array.from({ length: 9 }, (_, i) => { const x = (i / 8 - .5) * .37; return [x * k, (.1 + s * .036) * k, (z(x) + .02) * k, .005, .006]; }), 6, { sub: 1, crease: 3 }), TR); }
  d.add(b, ball(.02 * k, 12, 8), TR, [0, .1 * k, .14 * k]);
}
function capeBones(d) { d.bone('cape1', 'chest', 0, .16, -.12).bone('cape2', 'cape1', 0, -.62, -.1); }
function cape(d, W = 1, len = 1.3, pal = EN) {
  const cw = (x, y) => { const Y = d.bones[d.bi.chest].w.y, a = smooth(Y + .15, Y - .12, y), b = smooth(Y - .22, Y - .72, y); return [['chest', 1 - a], ['cape1', a * (1 - b)], ['cape2', a * b]]; };
  const cf = (u, v) => { const a = PI + (u - .5) * (2.9 - v * .3), r = .165 + v * .15 + .022 * v * Math.cos(u * 34); return [Math.sin(a) * r * 1.28 * W, .19 - v * len, Math.cos(a) * r * (1 + v * .25) - .02 * v]; };
  d.add('chest', sheet(cf, 44, 22, .018), pal, null, null, 1, cw); const V0 = Array.from({ length: 45 }, (_, i) => cf(i / 44, 1)); d.add('chest', loft(V0.map(p => [...p, .012, .014]), 8, { sub: 1, crease: 3 }), TR, null, null, 1, cw);
  for (const u of [0, 1]) for (const o of [0, .05]) d.add('chest', loft(Array.from({ length: 14 }, (_, i) => [...cf(Math.abs(u - o), i / 13), o ? .006 : .011, o ? .014 : .013]), 7, { sub: 1, crease: 3 }), TR, null, null, 1, cw);
  if (d.name === 'k') for (const [u0, u1, v0, v1] of [[.465, .535, .3, .72], [.36, .64, .42, .49]]) d.add('chest', sheet((u, v) => { const p = cf(lerp(u0, u1, u), lerp(v0, v1, v)), l = Math.hypot(p[0], p[2]); return [p[0] * (1 + .017 / l), p[1], p[2] * (1 + .017 / l)]; }, 12, 12, .012), TR, null, null, 1, cw);
}
function humanoid(d, o = {}) {
  const w = o.w ?? 1, sh = (o.sh ?? .205), lg = o.leg ?? .42;
  d.bone('root', null, 0, 0, 0); if (o.base) d.bone('base', 'root', 0, 0, 0); d.bone('hips', o.base ? 'base' : 'root', 0, o.hy ?? lg * 2 + .11, 0).bone('spine', 'hips', 0, .1, 0).bone('chest', 'spine', 0, .22, 0).bone('neck', 'chest', 0, .25, 0).bone('head', 'neck', 0, .07, .012);
  for (const [n, s] of SIDES) { d.bone('arm' + n, 'chest', s * sh, .17, 0).bone('fore' + n, 'arm' + n, 0, -(o.ua ?? .28), 0); }
  if (!o.gown) for (const [n, s] of SIDES) d.bone('leg' + n, 'hips', s * .1 * w, -.03, 0).bone('shin' + n, 'leg' + n, 0, -lg, 0).bone('foot' + n, 'shin' + n, 0, -lg, 0);
  else d.bone('hem', 'hips', 0, -.45, 0);
  d.bone('wR', 'chest', -.25, -.3, .2).bone('wL', 'chest', .25, -.3, .2);
  d.ua = o.ua ?? .28; d.fa = o.fa ?? .27; d.lg = lg; d.two = !!o.two;
}
const FIST = () => box(.082, .095, .09, .03);
function fist(d, b, pal, k = 1) { d.add(b, FIST(), pal, [0, 0, 0], null, k); for (let i = 0; i < 4; i++) d.add(b, limb(.0135, .012, .036, 1, 7), pal, [b === 'wR' ? .012 * k : -.012 * k, (.033 - i * .022) * k, .052 * k], [0, 0, b === 'wR' ? 1.57 : -1.57], k); d.add(b, limb(.016, .013, .05, 1, 8), pal, [b === 'wR' ? .04 * k : -.04 * k, .035 * k, .02 * k], [-1.1, 0, 0], k); }
function greave(d, n, pal, trim, k = 1) {
  d.add('foot' + n, loft([[0, .012, -.075, .03, .03], [0, .02, -.06, .047, .055], [0, .012, 0, .048, .06], [0, -.012, .08, .052, .045], [0, -.03, .15, .045, .028], [0, -.035, .185, .02, .015]], 16, { pow: .8 }), pal, [0, -.015, 0], null, k);
  d.add('foot' + n, box(.108, .022, .27, .01), S2, [0, -.066, .05], null, k);
  d.add('shin' + n, latS([[.062, -.42], [.058, -.34], [.07, -.2], [.066, -.05], [.058, 0]].reverse(), 16), pal, null, null, [k, 1, k]);
  if (trim) { d.add('shin' + n, loft([[0, .035, .012, .02, .012], [0, 0, .03, .066, .048], [0, -.12, .03, .066, .05], [0, -.3, .022, .05, .045], [0, -.36, .02, .055, .05]], 16), trim, null, null, [k, 1, k]); d.add('shin' + n, ball(.055, 14, 10), trim, [0, .01, .03], null, [k, k, k * .8]); d.add('shin' + n, ring(.04, .006, 6, 18), TR, [0, .01, .068]); }
}
function pauldron(d, n, s, pal, k = 1, layers = 3) {
  for (let i = 0; i < layers; i++) { const q = 1 - i * .1; d.add('arm' + n, lat([[.004, .078], [.045, .07], [.078, .045], [.095, .005], [.099, -.03], [.092, -.035]], 20), pal, [s * (.012 + i * .012) * k, (.02 - i * .045) * k, 0], [0, 0, -s * (.28 + i * .22)], q * k); d.add('arm' + n, ring(.098, .006, 6, 26), TR, [s * (.012 + i * .012 - .006) * k, (.02 - i * .045 - .03 * q) * k, 0], [PI / 2, s * (.28 + i * .22), 0], q * k); }
}
const cross = (d, b, p, s, pal = TR, r) => { d.add(b, box(.03, .13, .022, .006), pal, p, r, s); d.add(b, box(.1, .03, .02, .006), pal, [p[0], p[1] + .018 * s, p[2]], r, s); };
const pleats = (n, a, p = 0) => (an, t) => 1 + a * t * (Math.cos(an * n + p + Math.sin(an * 3) * .8) * .7 + Math.cos(an * n * 2.03) * .3);

const DEFS = {};
// ── Bauer: kauernder Fußsoldat mit Eisenhut, Kettenhemd, Schild und Kurzschwert
function mkPawn() {
  const d = DEFS.p = new Def('p', .6, 1.9); humanoid(d); d.bone('shield', 'chest', 0, 0, -.75); plinth(d, .37);
  for (const [n, s] of SIDES) {
    d.add('leg' + n, limb(.085, .062, .4, 1.05), MA); greave(d, n, ST, ST);
    d.add('arm' + n, limb(.064, .052, .27), MA); pauldron(d, n, s, ST, .92, 2);
    d.add('fore' + n, limb(.05, .038, .24), ST); d.add('fore' + n, latS([[.046, -.24], [.056, -.12], [.054, -.03]].reverse(), 14), TR); d.add('fore' + n, ball(.052), ST);
    fist(d, 'w' + n, ST);
  }
  d.add('hips', loft([[0, .12, 0, .135, .105], [0, .02, 0, .165, .135], [0, -.14, 0, .2, .175], [0, -.3, 0, .245, .215], [0, -.315, 0, .235, .205]], 48, { fold: pleats(14, .07) }), MA);
  d.add('hips', loft([[0, -.29, 0, .243, .213], [0, -.325, 0, .252, .222]], 48, { fold: (a) => pleats(14, .07)(a, 1), sub: 1 }), TR);
  for (let i = 0; i < 9; i++) { const a = i / 9 * TAU + .17; d.add('hips', box(.062, .2, .018, .008), ST, [Math.sin(a) * .185, -.09, Math.cos(a) * .158], [-.22 * Math.cos(a), a, 0]); d.add('hips', ball(.012, 8, 6), TR, [Math.sin(a) * .2, -.15, Math.cos(a) * .178]); }
  d.add('spine', loft([[0, -.06, 0, .138, .105], [0, .05, 0, .13, .1], [0, .2, 0, .155, .115]], 24), MA);
  d.add('hips', ring(.142, .02, 8, 32), TR, [0, .09, 0], [PI / 2, 0, 0], [1, .78, 1]); d.add('hips', box(.07, .06, .03, .01), TR, [0, .09, .115]);
  d.add('chest', loft([[0, -.06, 0, .14, .105], [0, .04, .012, .172, .13], [0, .13, .012, .18, .128], [0, .2, 0, .14, .095], [0, .24, 0, .07, .06]], 28), MA);
  d.add('chest', loft([[0, -.05, .02, .02, .105], [0, .05, .03, .018, .125], [0, .17, .015, .014, .118]], 8), TR);
  d.add('chest', ring(.075, .018, 8, 24), TR, [0, .225, 0], [PI / 2, 0, 0]);
  d.add('neck', cyl(.05, .058, .12), S2, [0, .0, 0]);
  d.add('head', face({ brow: 1.3, nose: .9 }), ST, [0, .1, .008]);
  d.add('head', loft([[0, -.1, -.0, .13, .12], [0, -.04, -.012, .112, .11], [0, .05, -.024, .11, .106], [0, .14, -.022, .11, .108]], 28, { sub: 2 }), MA, [0, 0, -.022], null, [1, 1, .88]);
  d.add('head', latS([[.1, .125], [.165, .118], [.186, .108], [.19, .116], [.16, .142], [.122, .16], [.121, .2], [.1, .255], [.055, .292], [.001, .3]], 32, { crease: .6 }), ST); d.add('head', ring(.186, .009, 8, 40), TR, [0, .113, 0], [PI / 2, 0, 0]); d.add('head', ring(.123, .008, 8, 36), TR, [0, .165, 0], [PI / 2, 0, 0]);
  for (let i = 0; i < 10; i++) { const a = i / 10 * TAU; d.add('head', ball(.008, 6, 5), TR, [Math.sin(a) * .155, .146, Math.cos(a) * .155]); }
  d.add('chest', loft([[-.12, .2, .09, .03, .012], [0, .05, .15, .032, .012], [.14, -.05, .11, .03, .012]], 8), S2); d.add('chest', box(.05, .05, .014, .006), TR, [0, .05, .162], [0, 0, .7]);
  kite(d, 'shield', 1);
  // Zwei Kurzschwerter
  for (const [n] of SIDES) {
  d.add('w' + n, loft([[0, .075, 0, .03, .008], [0, .2, 0, .029, .008], [0, .4, 0, .034, .008], [0, .52, 0, .026, .007], [0, .6, 0, .002, .002]], 4, { sub: 1, crease: .2 }), BL);
  d.add('w' + n, box(.15, .028, .035, .01), TR, [0, .062, 0]); d.add('w' + n, cyl(.014, .014, .13), S2, [0, -.01, 0]); d.add('w' + n, ball(.026), TR, [0, -.085, 0]);
  }
  d.tip = [.12, .6];
}
// ── Turm: gemauerter Wehrturm, aus dessen Zinnen ein Ritter kämpft
function mkRook() {
  const d = DEFS.r = new Def('r', .64, 2.35); humanoid(d, { base: 1, gown: 1, hy: 1.13 }); d.bone('shield', 'chest', 0, 0, -.75); d.tower = true;
  const o8 = (pts) => lat(pts, 8, { crease: .3, rot: PI / 8 });
  d.add('base', o8([[.5, 0], [.5, .1], [.46, .14], [.46, .2], [.42, .25], [.4, .26]]), ST); d.add('base', ring(.452, .01, 6, 48), TR, [0, .2, 0], [PI / 2, 0, 0]);
  d.add('base', lat([[.385, .2], [.33, 1.12], [.31, 1.12]], 32), S2);
  for (let l = 0; l < 9; l++) { const y = .305 + l * .092, r = .388 - l * .0058, n = 13; for (let i = 0; i < n; i++) { const a = (i + (l % 2) * .5) / n * TAU; d.add('base', box(TAU * r / n - .011, .082, .04, .012), (i * 5 + l * 3) % 7 === 0 ? S2 : ST, [Math.sin(a) * r, y, Math.cos(a) * r], [-.06, a, 0]); } }
  // Schießscharten und Tor
  for (const a of [0, PI / 2, -PI / 2, PI]) { d.add('base', plate([[-.05, -.12], [.05, -.12], [.05, .07], [0, .14], [-.05, .07]], .03), TR, [Math.sin(a) * .392, .74, Math.cos(a) * .392], [0, a, 0]); d.add('base', box(.026, .16, .03, .006), GL, [Math.sin(a) * .402, .73, Math.cos(a) * .402], [0, a, 0]); }
  // Kragsteine, Wehrgang, Zinnen
  for (let i = 0; i < 16; i++) { const a = i / 16 * TAU; d.add('base', box(.05, .09, .08, .012), ST, [Math.sin(a) * .37, 1.135, Math.cos(a) * .37], [.35, a, 0]); }
  d.add('base', lat([[.33, 1.14], [.4, 1.17], [.435, 1.2], [.435, 1.32], [.36, 1.32], [.355, 1.24], [.001, 1.24]], 40), ST); d.add('base', ring(.437, .011, 6, 48), TR, [0, 1.215, 0], [PI / 2, 0, 0]);
  for (let i = 0; i < 8; i++) { const a = (i + .5) / 8 * TAU; d.add('base', box(.185, .15, .078, .014), ST, [Math.sin(a) * .398, 1.38, Math.cos(a) * .398], [0, a, 0]); d.add('base', box(.2, .026, .092, .008), S2, [Math.sin(a) * .398, 1.462, Math.cos(a) * .398], [0, a, 0]); }
  // Ritter im Turm
  d.add('hips', loft([[0, .14, 0, .14, .11], [0, 0, 0, .19, .16], [0, -.06, 0, .2, .17]], 32), MA); d.add('spine', loft([[0, -.06, 0, .142, .108], [0, .05, 0, .135, .102], [0, .2, 0, .16, .118]], 24), MA); d.add('hips', ring(.15, .02, 8, 32), TR, [0, .09, 0], [PI / 2, 0, 0], [1, .78, 1]);
  d.add('chest', loft([[0, -.06, 0, .15, .112], [0, .04, .012, .182, .138], [0, .13, .012, .19, .132], [0, .2, 0, .145, .098], [0, .24, 0, .07, .06]], 28), ST); d.add('chest', loft([[0, -.05, .02, .02, .112], [0, .05, .03, .018, .132], [0, .17, .015, .014, .122]], 8), TR);
  for (const [n, s] of SIDES) { d.add('arm' + n, limb(.066, .054, .27), MA); pauldron(d, n, s, ST, 1.08, 4); d.add('fore' + n, ball(.055), TR); d.add('fore' + n, limb(.05, .038, .24), S2); for (let i = 0; i < 4; i++) d.add('fore' + n, lat([[.052 - i * .003, 0], [.058 - i * .003, .035], [.05 - i * .003, .055]], 16), ST, [0, -.09 - i * .045, 0]); fist(d, 'w' + n, ST, 1.02); }
  // Helm mit offenem Visier und Kamm
  d.add('neck', cyl(.06, .075, .12), MA); d.add('head', face({ brow: 1.4, chin: 1.1 }), ST, [0, .1, .008]);
  d.add('head', loft([[0, -.07, -.01, .118, .112], [0, .02, -.024, .12, .12], [0, .11, -.026, .124, .126]], 28), S2, [0, 0, -.022], null, [1, 1, .84]); d.add('head', latS([[.13, .125], [.137, .15], [.134, .21], [.108, .27], [.055, .305], [.001, .315]], 30, { crease: .8 }), ST, null, null, [1, 1, 1.08]);
  d.add('head', loft([[0, .165, .1, .115, .05], [0, .21, .13, .108, .05], [0, .25, .13, .08, .04], [0, .27, .11, .04, .02]], 22), ST); d.add('head', ring(.138, .009, 8, 36), TR, [0, .14, 0], [PI / 2, 0, 0], [1, 1.08, 1]);
  d.add('head', loft(Array.from({ length: 11 }, (_, i) => { const a = -1 + i / 10 * 2.6; return [0, .16 + Math.cos(a) * .165, -Math.sin(a) * .165, .012, .022 + .02 * Math.sin(i / 10 * PI)]; }), 8, { crease: .6 }), TR); for (const s of [-1, 1]) d.add('head', ball(.022, 12, 8), TR, [s * .136, .15, .04], null, [.5, 1, 1]);
  kite(d, 'shield', 1.12);
  d.add('wR', loft([[0, .08, 0, .034, .009], [0, .4, 0, .03, .009], [0, .62, 0, .025, .008], [0, .74, 0, .001, .002]], 4, { sub: 1, crease: .2 }), BL); d.add('wR', loft([[0, .08, 0, .008, .011], [0, .5, 0, .005, .0095]], 6, { sub: 1 }), TR); d.add('wR', box(.19, .028, .036, .01), TR, [0, .066, 0]); d.add('wR', cyl(.015, .015, .14), S2, [0, -.01, 0]); d.add('wR', ball(.028), TR, [0, -.09, 0]);
  d.tip = [.15, .74];
}
// ── Läufer: Erzmagier mit Mitra und Krummstab
function mkBishop() {
  const d = DEFS.b = new Def('b', .64, 2.12); humanoid(d, { gown: 1, sh: .19 }); capeBones(d); plinth(d, .4); cape(d, .98, 1.22);
  const gw = (x, y) => { const t = smooth(.95, .25, y); return [['hips', 1 - t], ['hem', t]]; };
  d.add('hips', loft([[0, .16, 0, .13, .1], [0, 0, 0, .165, .135], [0, -.3, 0, .21, .19], [0, -.65, 0, .27, .26], [0, -.9, 0, .33, .325], [0, -.925, 0, .32, .315]], 64, { fold: pleats(12, .085) }), ST, null, null, 1, gw);
  d.add('hips', loft([[0, -.86, 0, .322, .316], [0, -.915, 0, .338, .332]], 64, { sub: 1, fold: a => pleats(12, .085)(a, .97) }), TR, null, null, 1, gw);
  d.add('spine', loft([[0, -.04, 0, .135, .105], [0, .1, 0, .13, .1], [0, .24, 0, .15, .11]], 24), ST);
  d.add('hips', ring(.142, .015, 8, 32), TR, [0, .1, 0], [PI / 2, 0, 0], [1, .8, 1]); d.add('hips', latS([[.012, .1], [.012, -.2], [.022, -.23], [.026, -.3], [.018, -.31]].reverse(), 8), TR, [.12, 0, .13], [-.13, 0, 0]);
  d.add('hips', loft([[0, .2, .118, .062, .012], [0, 0, .152, .066, .012], [0, -.4, .218, .074, .012], [0, -.8, .312, .084, .012]], 8, { crease: .4 }), EN, null, null, 1, gw); for (const s of [-1, 1]) d.add('hips', loft([[s * .06, .2, .124, .007, .014], [s * .064, 0, .158, .007, .014], [s * .072, -.4, .224, .007, .014], [s * .082, -.8, .318, .007, .014]], 6), TR, null, null, 1, gw); for (let i = 0; i < 8; i++) { const t = i / 7, y = .1 - t * .84, z = .148 + t * .165; for (const r of [.78, -.78]) d.add('hips', box(.1 + t * .03, .009, .012, .003), TR, [0, y, z], [-.17, 0, r], 1, gw); }
  // Kasel mit Stola
  d.add('chest', loft([[0, .25, 0, .075, .07], [0, .19, 0, .19, .115], [0, .08, .01, .235, .155], [0, -.12, .01, .25, .185], [0, -.34, .01, .245, .2], [0, -.36, .01, .232, .188]], 56, { fold: pleats(9, .05, 1) }), S2);
  d.add('chest', loft([[0, -.32, .01, .25, .205], [0, -.365, .01, .252, .207]], 56, { sub: 1, fold: a => pleats(9, .05, 1)(a, 1) }), TR);
  cross(d, 'chest', [0, .02, .175], .85, TR, [-.18, 0, 0]);
  d.add('chest', loft([[0, .27, 0, .068, .066], [0, .24, 0, .092, .085], [0, .2, 0, .13, .1]], 24), S2);
  for (const [n, s] of SIDES) {
    d.add('arm' + n, limb(.072, .065, .27, 1.15), ST); d.add('fore' + n, ball(.066), ST);
    d.add('fore' + n, loft([[0, .02, 0, .062, .062], [0, -.1, -.012, .078, .09], [0, -.2, -.03, .095, .13], [0, -.235, -.04, .1, .145], [0, -.225, -.04, .085, .125], [0, -.12, -.01, .05, .06]], 24, { fold: pleats(7, .06) }), ST);
    d.add('fore' + n, ring(.1, .01, 6, 28), TR, [0, -.232, -.04], [PI / 2, 0, 0], [1, 1.42, 1]); d.add('fore' + n, limb(.036, .03, .23, 1), S2, [0, -.02, 0]); fist(d, 'w' + n, S2);
  }
  d.add('neck', cyl(.045, .05, .12), S2); d.add('head', face({ nose: 1.25, brow: 1.5 }), S2, [0, .1, .008]);
  for (const s of [-1, 1]) d.add('head', ball(.011, 8, 6), GL, [s * .032, .113, .097]);
  // Bart
  d.add('head', loft([[0, .05, .075, .072, .035], [0, .0, .09, .078, .045], [0, -.09, .098, .062, .042], [0, -.18, .096, .036, .028], [0, -.25, .09, .008, .008]], 24, { fold: (a, t) => 1 + .12 * Math.cos(a * 9 + t * 5) }), ST); for (const s of [-1, 1]) d.add('head', loft([[0, .062, .125, .012, .01], [s * .04, .045, .118, .014, .012], [s * .07, .0, .1, .006, .006]], 8), ST);
  // Mitra: zwei Spitzbögen, dazwischen Kehle
  d.add('head', loft([[0, .12, -.005, .108, .112], [0, .16, -.005, .114, .116], [0, .24, -.005, .125, .1], [0, .3, -.005, .118, .07]], 28), EN);
  for (const s of [1, -1]) { d.add('head', plate([[-.118, 0], [.118, 0], [.135, .1], [.1, .21], [0, .34], [-.1, .21], [-.135, .1]], .022), ST, [0, .19, s * .07 - .005], [-s * .16, 0, 0]); d.add('head', box(.028, .3, .012, .004), TR, [0, .335, s * .066 - .005], [-s * .16, 0, 0]); d.add('head', box(.15, .026, .012, .004), TR, [0, .35, s * .064 - .005], [-s * .16, 0, 0]); d.add('head', ball(.022), TR, [0, .55, s * .015]); for (const q of [-1, 1]) d.add('head', box(.014, .17, .02, .004), TR, [q * .055, .47, s * .03 - .004], [-s * .16, 0, q * .66]); }
  d.add('head', ring(.114, .018, 8, 32), TR, [0, .152, -.005], [PI / 2, 0, 0]); for (let i = 0; i < 6; i++) { const a = i / 6 * TAU; d.add('head', ball(.014, 10, 8), GL, [Math.sin(a) * .13, .152, Math.cos(a) * .13 - .005]); }
  for (const s of [-1, 1]) d.add('head', sheet((u, v) => [s * .045 + (u - .5) * .05, .16 - v * .36, -.115 - v * .045 - Math.sin(v * 3) * .02], 2, 8, .01), TR);
  // Krummstab
  d.add('wR', cyl(.016, .018, 1.62, 12), S2, [0, -.05, 0]); d.add('wR', cone(.022, .07, 8), TR, [0, -.89, 0], [PI, 0, 0]); for (const y of [-.4, .1, .62]) d.add('wR', latS([[.018, -.03], [.032, 0], [.018, .03]], 14), TR, [0, y, 0]);
  { const R = []; for (let i = 0; i <= 26; i++) { const t = i / 26, a = -PI * .5 + t * TAU * 1.22, r = .135 * (1 - t * .52); R.push([0, .9 + Math.sin(a) * r + .02, .0 - Math.cos(a) * r * 1 + 0, .02 - t * .008, .02 - t * .008]); } R.unshift([0, .73, 0, .018, .018]); d.add('wR', loft(R, 10, { sub: 1, crease: 3 }), TR); }
  for (let i = 0; i < 6; i++) { const a = -1.2 + i * .75; d.add('wR', cone(.014, .045, 6), TR, [0, .92 + Math.sin(a) * .16, -Math.cos(a) * .16], [-a - PI / 2 + PI, 0, 0]); }
  d.add('wR', ball(.05, 18, 14), GL, [0, .925, .005]);
  d.tip = [.8, 1.05]; d.orb = V(0, .925, .005);
}
// ── Dame: Kriegerkönigin mit zwei Krummsäbeln
function mkQueen() {
  const d = DEFS.q = new Def('q', .69, 2.0); humanoid(d, { gown: 1, sh: .175 }); plinth(d, .42);
  const gw = (x, y) => { const t = smooth(.95, .2, y); return [['hips', 1 - t], ['hem', t]]; };
  d.add('hips', loft([[0, .12, 0, .1, .082], [0, .03, 0, .15, .13], [0, -.12, 0, .195, .18], [0, -.4, -.01, .235, .225], [0, -.7, -.03, .3, .31], [0, -.9, -.05, .375, .4], [0, -.925, -.05, .365, .39]], 80, { fold: pleats(15, .1) }), MA, null, null, 1, gw);
  d.add('hips', loft([[0, -.85, -.045, .358, .378], [0, -.92, -.05, .386, .41]], 80, { sub: 1, fold: a => pleats(15, .1)(a, .96) }), TR, null, null, 1, gw);
  // Überrock, vorn offen
  d.add('hips', sheet((u, v) => { const a = .5 + u * (TAU - 1), r = lerp(.118, .36, v ** 1.15) + .02 + .02 * v * Math.cos(a * 13), q = .06 * Math.sin(v * PI); return [Math.sin(a) * (r + q), .1 - v * .86, Math.cos(a) * (r + q) * .98 - .03 * v]; }, 60, 14, .016), EN, null, null, 1, gw);
  for (const s of [-1, 1]) d.add('hips', loft(Array.from({ length: 9 }, (_, i) => { const v = i / 8, a = s * .5, r = lerp(.118, .36, v ** 1.15) + .026, q = .06 * Math.sin(v * PI); return [Math.sin(a) * (r + q), .1 - v * .86, Math.cos(a) * (r + q) * .98 - .03 * v, .016, .012]; }), 8), TR, null, null, 1, gw);
  d.add('spine', loft([[0, -.04, 0, .112, .09], [0, .06, 0, .093, .078], [0, .16, 0, .112, .088], [0, .24, 0, .132, .098]], 28), ST); d.add('hips', loft([[0, .14, .0, .108, .088], [0, .08, 0, .128, .108], [0, .03, .01, .145, .128]], 32), TR);
  d.add('hips', plate([[0, -.12], [.05, -.02], [.035, .04], [-.035, .04], [-.05, -.02]], .012), TR, [0, .05, .137], [-.14, 0, 0]); d.add('hips', ball(.017), GL, [0, .06, .148]);
  d.add('chest', loft([[0, -.04, 0, .125, .095], [0, .05, .012, .146, .115], [0, .13, .006, .14, .1], [0, .19, 0, .12, .08], [0, .235, 0, .055, .05]], 28), ST);
  for (const s of [-1, 1]) { d.add('chest', ball(.064, 18, 14), ST, [s * .058, .065, .078], null, [1, .95, .85]); d.add('chest', ring(.066, .006, 6, 28), TR, [s * .058, .065, .085], [.1, s * .15, 0], [1, .95, 1]); }
  for (let i = 0; i < 5; i++) d.add('spine', box(.045 - i * .002, .008, .01, .003), TR, [0, .05 + i * .04, .088 + i * .003]); d.add('chest', ball(.02), GL, [0, .135, .102]);
  d.add('chest', ring(.066, .012, 8, 28), TR, [0, .222, .004], [PI / 2 + .1, 0, 0]);
  // Stehkragen
  d.add('chest', sheet((u, v) => { const a = PI + (u - .5) * 3.5, r = .09 + v * .13, k = Math.sin(u * PI); return [Math.sin(a) * r, .17 + v * .27 * (.45 + .55 * k) + .012 * Math.cos(u * 40) * v, Math.cos(a) * r * .8 - .01]; }, 40, 6, .012), EN);
  d.add('chest', loft(Array.from({ length: 21 }, (_, i) => { const u = i / 20, a = PI + (u - .5) * 3.5, k = Math.sin(u * PI); return [Math.sin(a) * .22, .17 + .27 * (.45 + .55 * k), Math.cos(a) * .176 - .01, .01, .01]; }), 8, { sub: 1, crease: 3 }), TR);
  for (const [n, s] of SIDES) {
    pauldron(d, n, s, ST, .72, 3); d.add('arm' + n, limb(.045, .037, .27, 1.05), S2); d.add('fore' + n, ball(.038), TR); d.add('fore' + n, limb(.037, .028, .23, 1.05), S2);
    d.add('fore' + n, latS([[.034, -.23], [.045, -.12], [.05, -.04]].reverse(), 14), TR); d.add('fore' + n, plate([[-.02, -.1], [.02, -.1], [.012, .02], [0, .07], [-.012, .02]], .01), TR, [s * .045, -.03, 0], [0, PI / 2, 0]); fist(d, 'w' + n, S2, .82);
    // Säbel
    d.add('w' + n, loft([[0, .07, 0, .006, .024], [0, .2, .004, .006, .026], [0, .36, .025, .006, .03], [0, .52, .075, .006, .034], [0, .64, .14, .005, .028], [0, .73, .215, .001, .002]], 4, { sub: 3, crease: .25 }), BL);
    d.add('w' + n, latS([[.045, -.008], [.055, .0], [.045, .012]], 18), TR, [0, .062, 0]); d.add('w' + n, cyl(.013, .013, .13, 10), EN, [0, -.005, 0]); d.add('w' + n, loft([[0, .06, .05, .006, .006], [0, 0, .075, .006, .006], [0, -.075, .02, .007, .007]], 8), TR); d.add('w' + n, ball(.02), GL, [0, -.085, 0]);
  }
  d.add('neck', cyl(.036, .042, .13), S2, [0, .01, 0]); d.add('head', face({ nose: .62, brow: .5, lip: 1.35, chin: .8 }), S2, [0, .1, .01], null, [.92, .96, .95]);
  for (const s of [-1, 1]) d.add('head', ball(.0095, 8, 6), GL, [s * .03, .114, .093], null, [1.3, .7, .7]);
  // Offenes Haar bis zur Hüfte
  d.add('head', loft([[0, .222, -.01, .06, .06], [0, .19, -.018, .102, .104], [0, .11, -.035, .112, .098], [0, .02, -.06, .118, .076], [0, -.1, -.1, .128, .06], [0, -.26, -.14, .135, .052], [0, -.44, -.165, .128, .046], [0, -.6, -.175, .095, .036], [0, -.72, -.17, .05, .022], [0, -.78, -.16, .008, .008]], 64, { fold: (a, t) => 1 + (.05 + .09 * t) * Math.cos(a * 15 + t * 9) }), TR);
  for (const s of [-1, 1]) d.add('head', loft([[s * .05, .19, .07, .03, .016], [s * .09, .13, .055, .026, .018], [s * .1, .03, .035, .024, .018], [s * .1, -.1, .045, .02, .016], [s * .085, -.2, .07, .006, .006]], 14, { fold: (a, t) => 1 + .14 * Math.cos(a * 4 + t * 9) }), TR);
  // Perlendiadem: niedrig und rund, damit nur der König hoch gekrönt ist
  d.add('head', lat([[.092, .185], [.108, .19], [.114, .225], [.106, .23], [.094, .225]], 36), TR);
  for (let i = 0; i < 12; i++) { const a = i / 12 * TAU, f = Math.max(0, Math.cos(a)), h = .035 + .06 * f * f; d.add('head', cone(.013, h + .02, 6), TR, [Math.sin(a) * .11, .225 + h / 2, Math.cos(a) * .11]); d.add('head', ball(i ? .0165 : .026, 12, 10), i ? BL : GL, [Math.sin(a) * .112, .235 + h, Math.cos(a) * .112]); }
  d.tip = [.2, .72];
}
// ── König: gerüsteter Herrscher mit Umhang und Zweihänder
function mkKing() {
  const d = DEFS.k = new Def('k', .8, 2.3); humanoid(d, { sh: .235, w: 1.12, two: 1 });
  capeBones(d); plinth(d, .4); cape(d, 1.12, 1.3, RO);
  for (const [n, s] of SIDES) {
    d.add('leg' + n, limb(.092, .066, .4, 1.06), S2); d.add('leg' + n, loft([[0, -.04, .02, .092, .085], [0, -.2, .02, .086, .078], [0, -.35, .015, .07, .064]], 18), ST); greave(d, n, ST, ST, 1.08);
    d.add('arm' + n, limb(.066, .054, .27), S2); d.add('arm' + n, latS([[.066, -.1], [.066, -.2], [.058, -.26]], 16), ST); pauldron(d, n, s, ST, 1.18, 4); d.add('arm' + n, cone(.03, .1, 8), TR, [s * .07, .115, 0], [0, 0, -s * .5]);
    d.add('fore' + n, ball(.056), TR); d.add('fore' + n, limb(.05, .036, .24), S2); d.add('fore' + n, latS([[.046, -.25], [.052, -.18], [.064, -.05], [.06, -.03]].reverse(), 16), ST); d.add('fore' + n, ring(.052, .008, 6, 20), TR, [0, -.235, 0], [PI / 2, 0, 0]); fist(d, 'w' + n, ST, 1.02);
  }
  d.add('hips', loft([[0, .12, 0, .148, .115], [0, .0, 0, .182, .15], [0, -.16, 0, .215, .185], [0, -.18, 0, .205, .175]], 40), ST); for (let i = 0; i < 3; i++) d.add('hips', ring(.17 + i * .017, .008, 6, 40), TR, [0, .02 - i * .075, 0], [PI / 2, 0, 0], [1, .84, 1]);
  for (const [a, l] of [[0, .42], [PI, .4]]) { const s = Math.cos(a); d.add('hips', sheet((u, v) => [(u - .5) * (.2 + v * .04), -.05 - v * l, s * (.165 + v * .05 + .01 * Math.cos(u * 12) * v)], 10, 8, .016), RO); d.add('hips', box(.25, .03, .024, .008), TR, [0, -.05 - l, s * .216]); }
  cross(d, 'hips', [0, -.27, .204], 1.05, TR, [-.12, 0, 0]);
  d.add('hips', ring(.155, .024, 8, 36), TR, [0, .1, 0], [PI / 2, 0, 0], [1, .8, 1]); d.add('hips', latS([[.05, 0], [.046, .018], [.02, .03], [.001, .032]], 16), TR, [0, .1, .125], [PI / 2, 0, 0]); d.add('hips', ball(.02), GL, [0, .1, .152]);
  d.add('spine', loft([[0, -.04, 0, .145, .11], [0, .08, 0, .14, .106], [0, .22, 0, .165, .122]], 28), ST);
  d.add('chest', loft([[0, -.05, 0, .15, .115], [0, .05, .016, .192, .145], [0, .14, .014, .2, .142], [0, .21, 0, .15, .1], [0, .25, 0, .075, .065]], 32), ST);
  d.add('chest', plate([[0, -.1], [.06, -.03], [.1, .1], [.04, .07], [0, .12], [-.04, .07], [-.1, .1], [-.06, -.03]], .014), TR, [0, .06, .152], [-.06, 0, 0]); d.add('chest', ball(.024), GL, [0, .075, .165]);
  // Pelzkragen und Umhang
  { const R = rng(5); for (let i = 0; i < 30; i++) { const a = i / 30 * TAU, q = Math.cos(a) > 0 ? 1 : 1.12; d.add('chest', rock(.06 + R() * .016, i + 9, 0), i % 5 === 2 ? S2 : ST, [Math.sin(a) * .185 * q, .215 - Math.max(0, Math.cos(a)) * .05, Math.cos(a) * .125 * q - .01], [R() * 3, R() * 3, 0]); } }
  d.add('neck', cyl(.06, .072, .12), MA);
  d.add('head', loft([[0, -.06, .012, .098, .1], [0, -.02, .012, .118, .124], [0, .08, .008, .124, .134], [0, .17, 0, .126, .13], [0, .24, -.004, .108, .112], [0, .29, -.006, .06, .066], [0, .305, -.006, .01, .01]], 36), ST);
  d.add('head', loft([[0, -.075, .085, .03, .03], [0, -.02, .128, .034, .026], [0, .06, .15, .016, .02], [0, .14, .142, .012, .016]], 12), ST); // Kinnplatte
  for (const s of [-1, 1]) { d.add('head', loft([[s * .012, .108, .146, .008, .012], [s * .05, .118, .13, .012, .014], [s * .088, .124, .092, .006, .01]], 8), GL); d.add('head', loft([[s * .004, .132, .152, .01, .012], [s * .055, .146, .134, .012, .013], [s * .104, .15, .086, .009, .012]], 8), TR); d.add('head', loft([[s * .012, .086, .152, .007, .01], [s * .05, .094, .136, .009, .01], [s * .1, .1, .088, .007, .01]], 8), TR); for (let i = 0; i < 4; i++) d.add('head', box(.007, .05, .012, .002), S2, [s * (.036 + i * .017), .03, .134 - i * .009], [0, s * .4, 0]); }
  d.add('head', ring(.12, .01, 8, 36), TR, [0, -.02, .012], [PI / 2, 0, 0], [1, 1.05, 1]);
  d.add('head', lat([[.126, .185], [.14, .19], [.145, .235], [.136, .24], [.126, .235]], 36), TR);
  // Bügelkrone: Zackenkranz, Samtkappe, vier Bügel, Reichsapfel und hohes Kreuz
  for (let i = 0; i < 8; i++) { const a = i / 8 * TAU, h = i % 2 ? .08 : .13; d.add('head', loft([[0, .225, .138, .04, .01], [0, .225 + h * .5, .154, .026, .01], [0, .225 + h, .164, .003, .004]], 4, { sub: 1, crease: .2 }), TR, null, [0, a, 0]); d.add('head', ball(i % 2 ? .012 : .019, 10, 8), GL, [Math.sin(a) * .145, .214, Math.cos(a) * .145]); }
  d.add('head', latS([[.128, .23], [.134, .3], [.105, .375], [.05, .41], [.001, .415]], 28, { fold: a => 1 + .035 * Math.cos(a * 12) }), RO);
  for (let i = 0; i < 4; i++) d.add('head', loft([[0, .235, .142, .02, .01], [0, .31, .158, .02, .01], [0, .385, .125, .018, .01], [0, .43, .06, .016, .01], [0, .435, 0, .016, .01]], 8), TR, null, [0, i / 4 * TAU + PI / 4, 0]);
  d.add('head', ball(.042, 18, 14), TR, [0, .465, 0]); d.add('head', box(.04, .2, .032, .008), TR, [0, .59, 0]); d.add('head', box(.15, .04, .03, .008), TR, [0, .61, 0]); d.add('head', ball(.021, 12, 10), GL, [0, .61, .014], null, [1, 1, .7]);
  // Zweihänder
  d.add('wR', loft([[0, .1, 0, .042, .011], [0, .5, 0, .038, .01], [0, .92, 0, .032, .009], [0, 1.08, 0, .001, .002]], 4, { sub: 1, crease: .2 }), BL); d.add('wR', loft([[0, .1, 0, .012, .013], [0, .6, 0, .008, .0115]], 6, { sub: 1 }), TR); 
  d.add('wR', loft([[-.19, .115, 0, .012, .014], [-.17, .1, 0, .016, .018], [-.07, .075, 0, .014, .018], [0, .075, 0, .02, .026], [.07, .075, 0, .014, .018], [.17, .1, 0, .016, .018], [.19, .115, 0, .012, .014]], 10), TR); d.add('wR', cyl(.016, .018, .36, 12), S2, [0, -.1, 0]); for (let i = 0; i < 6; i++) d.add('wR', ring(.018, .004, 5, 12), TR, [0, .02 - i * .045, 0], [PI / 2 + .25, 0, 0]);
  d.add('wR', latS([[.018, -.32], [.04, -.3], [.034, -.265], [.018, -.25]], 14), TR); d.add('wR', ball(.022), GL, [0, .085, 0], null, [1, 1, 1.35]);
  d.tip = [.3, 1.06]; d.gripL = -.17;
}
// ── Springer: gepanzertes Streitross mit Lanzenreiter
function mkKnight() {
  const d = DEFS.n = new Def('n', .56, 2.35);
  d.bone('root', null, 0, 0, 0).bone('body', 'root', 0, 1.02, 0).bone('hneck', 'body', 0, .12, .4).bone('hhead', 'hneck', 0, .5, .27).bone('jaw', 'hhead', 0, -.08, .06).bone('tail', 'body', 0, .14, -.52).bone('tail2', 'tail', 0, -.25, -.14);
  for (const [n, s] of SIDES) { d.bone('f' + n, 'body', s * .15, -.08, .36).bone('fk' + n, 'f' + n, 0, -.42, 0).bone('ff' + n, 'fk' + n, 0, -.36, 0); d.bone('b' + n, 'body', s * .16, -.02, -.38).bone('bk' + n, 'b' + n, 0, -.44, -.1).bone('bf' + n, 'bk' + n, 0, -.4, .06); }
  d.bone('spine', 'body', 0, .3, -.06).bone('chest', 'spine', 0, .2, 0).bone('neck', 'chest', 0, .24, 0).bone('head', 'neck', 0, .06, .01);
  for (const [n, s] of SIDES) d.bone('arm' + n, 'chest', s * .19, .15, 0).bone('fore' + n, 'arm' + n, 0, -.25, 0);
  d.bone('wR', 'chest', -.25, -.25, .15).bone('wL', 'chest', .25, -.2, .2); d.bone('shield', 'chest', 0, 0, -.75); d.ua = .25; d.fa = .24; d.horse = true; plinth(d, .44);
  // Pferdekörper
  d.add('body', loft([[0, .06, -.6, .05, .06], [0, .06, -.54, .15, .17], [0, .05, -.4, .215, .235], [0, 0, -.12, .215, .235], [0, 0, .15, .21, .24], [0, .02, .36, .2, .25], [0, .05, .5, .13, .17], [0, .06, .56, .04, .06]], 30), ST);
  d.add('hneck', loft([[0, -.16, -.12, .15, .22], [0, .0, -.02, .125, .185], [0, .18, .08, .1, .145], [0, .36, .165, .082, .112], [0, .5, .22, .072, .09], [0, .56, .25, .03, .04]], 26), ST);
  d.add('hhead', loft([[0, .06, -.07, .05, .05], [0, .05, -.03, .082, .1], [0, .0, .06, .084, .108], [0, -.09, .16, .064, .078], [0, -.17, .25, .05, .056], [0, -.215, .3, .052, .054], [0, -.24, .33, .03, .032]], 24), ST);
  d.add('jaw', loft([[0, .0, -.03, .058, .05], [0, -.055, .05, .048, .038], [0, -.115, .13, .036, .024], [0, -.14, .175, .03, .02], [0, -.15, .19, .01, .01]], 18), ST);
  for (const s of [-1, 1]) {
    d.add('hhead', loft([[s * .045, .09, -.05, .026, .018], [s * .058, .15, -.05, .024, .015], [s * .055, .215, -.035, .002, .002]], 10), ST); d.add('hhead', ball(.021, 12, 10), GL, [s * .074, .02, .07]); d.add('hhead', loft([[s * .068, .05, .035, .008, .01], [s * .078, .052, .07, .012, .012], [s * .07, .035, .11, .006, .008]], 8), ST); d.add('hhead', ball(.015, 10, 8), S2, [s * .033, -.2, .315]);
    d.add('hhead', loft([[s * .09, .03, -.02, .007, .009], [s * .075, -.08, .13, .007, .009], [s * .062, -.17, .22, .007, .009]], 6), TR); d.add('hhead', ring(.024, .006, 6, 16), TR, [s * .06, -.185, .235], [0, PI / 2, 0]);
    d.add('chest', loft([[s * .1, -.3, .3, .006, .008], [s * .1, -.16, .5, .006, .008], [s * .065, -.02, .76, .006, .008]], 6), S2);
  }
  // Rossstirn und Halspanzer
  d.add('hhead', loft([[0, .11, -.045, .05, .02], [0, .09, .05, .062, .03], [0, .0, .165, .044, .026], [0, -.1, .255, .026, .018], [0, -.13, .285, .008, .008]], 14), TR); d.add('hhead', loft([[0, .09, .09, .022, .022], [0, .17, .19, .012, .012], [0, .26, .3, .001, .001]], 10, { fold: (a, t) => 1 + .16 * Math.cos(a * 3 + t * 22) }), BL);
  for (let i = 0; i < 5; i++) { const t = i / 4, y = -.02 + t * .46, z = -.03 + t * .235, r = 1.12 - t * .06; d.add('hneck', loft([[0, y - .055, z - .03, (.132 - t * .055) * r, (.195 - t * .1) * r], [0, y, z, (.13 - t * .055) * r + .008, (.19 - t * .1) * r + .008], [0, y + .05, z + .025, (.12 - t * .05) * r, (.175 - t * .09) * r]], 24, { fold: a => 1 }), i % 2 ? ST : TR, [0, 0, 0]); }
  // Mähne
  for (let i = 0; i < 13; i++) { const t = i / 12, y = .02 + t * .56, z = -.21 + t * .335, s = i % 2 ? 1 : -1; d.add('hneck', loft([[s * .01, y + .05, z, .026, .04], [s * .06, y + .06, z - .06, .03, .034], [s * .1, y - .02, z - .1, .026, .028], [s * .115, y - .13, z - .1, .004, .004]], 9), S2); }
  d.add('hhead', loft([[0, .13, -.04, .03, .03], [0, .15, .03, .03, .026], [0, .09, .11, .02, .018], [0, .04, .14, .003, .003]], 9), S2);
  // Rossdecke (Schabracke)
  d.add('body', sheet((u, v) => { const z = -.6 + u * 1.1, a = (v - .5) * 2, A = Math.abs(a), end = 1 - .5 * smooth(.38, .6, Math.abs(z + .04)) * .5, x = Math.sin(Math.min(A * 2.1, 1) * PI / 2) * .262 * end, dr = Math.max(0, A - .42) * 1.0; return [Math.sign(a) * (x + dr * .11 + .014 * Math.cos(u * 46) * dr * 2.4), .285 * (A < .476 ? Math.cos(A * 2.1 * PI / 2) : 0) - dr * (1 + .06 * Math.cos(u * PI * 14)) - .02, z]; }, 56, 30, .016), MA);
  for (const s of [-1, 1]) for (let i = 0; i < 4; i++) d.add('body', plate([[0, -.045], [.034, 0], [0, .045], [-.034, 0]], .012), TR, [s * .3, -.24, -.44 + i * .24], [0, PI / 2, 0]);
  d.add('body', loft([[0, .17, .37, .12, .02], [0, .06, .53, .185, .02], [0, -.08, .56, .17, .02], [0, -.2, .5, .09, .02]], 16), TR); d.add('body', ball(.034), GL, [0, 0, .57]);
  // Beine
  for (const [n, s] of SIDES) {
    d.add('f' + n, loft([[0, .12, 0, .07, .11], [0, 0, .005, .085, .12], [0, -.18, .005, .065, .085], [0, -.38, 0, .048, .055], [0, -.44, 0, .04, .046]], 16), ST);
    d.add('fk' + n, ball(.052), ST, null, null, [1, 1.1, 1.1]); d.add('fk' + n, loft([[0, 0, 0, .044, .05], [0, -.14, 0, .034, .038], [0, -.3, 0, .034, .04], [0, -.36, 0, .044, .05]], 14), ST); d.add('fk' + n, loft([[0, .04, .02, .03, .02], [0, 0, .035, .05, .036], [0, -.26, .02, .038, .034]], 12), TR);
    d.add('b' + n, loft([[0, .12, -.0, .08, .14], [0, 0, .01, .1, .17], [0, -.2, -.01, .082, .125], [0, -.36, -.07, .055, .07], [0, -.46, -.105, .042, .05]], 18), ST);
    d.add('bk' + n, ball(.052), ST, null, null, [.95, 1.15, 1.2]); d.add('bk' + n, loft([[0, .02, -.02, .042, .055], [0, -.14, .015, .034, .042], [0, -.32, .045, .034, .04], [0, -.4, .06, .043, .05]], 14), ST);
    for (const b of ['ff', 'bf']) { const y0 = -(d.bones[d.bi[b + n]].w.y); d.add(b + n, loft([[0, .02, 0, .045, .05], [0, -.05, .025, .04, .044], [0, y0 + .075, .045, .055, .062], [0, y0 + .0, .06, .072, .085]], 16, { sub: 2 }), S2); d.add(b + n, loft([[0, y0 + .022, .057, .072, .083], [0, y0 + .001, .061, .077, .09]], 16, { sub: 1 }), TR); for (let i = 0; i < 7; i++) { const a = i / 7 * TAU; d.add(b + n, loft([[Math.sin(a) * .036, -.0, Math.cos(a) * .04, .018, .018], [Math.sin(a) * .062, -.05, Math.cos(a) * .066 + .012, .018, .018], [Math.sin(a) * .074, -.1, Math.cos(a) * .08 + .025, .002, .002]], 6), S2); } }
  }
  for (let i = 0; i < 7; i++) { const a = i / 7 * TAU, x = Math.sin(a) * .03, z = Math.cos(a) * .03; d.add('tail', loft([[x * .6, .04, .04, .02, .02], [x, .03, -.07 + z, .032, .032], [x * 1.4, -.1, -.13 + z, .034, .034], [x * 1.5, -.27, -.15 + z, .03, .03]], 8), S2); d.add('tail2', loft([[x * 1.5, .02, 0 + z, .03, .03], [x * 1.9, -.16, -.01 + z * 1.3, .032, .032], [x * 1.2, -.34 - (i % 3) * .05, .02 + z, .003, .003]], 8), S2); }
  // Sattel
  d.add('body', loft([[0, .26, -.3, .13, .025], [0, .3, -.26, .15, .05], [0, .275, -.12, .15, .045], [0, .275, .04, .14, .045], [0, .32, .12, .08, .055]], 18), S2); d.add('body', loft([[0, .3, -.28, .14, .03], [0, .42, -.31, .12, .026], [0, .46, -.32, .06, .015]], 14), TR);
  // Reiter
  for (const [n, s] of SIDES) {
    d.add('body', loft([[s * .08, .34, -.08, .08, .08], [s * .18, .33, .04, .085, .085], [s * .255, .2, .13, .068, .068], [s * .275, .1, .15, .056, .056]], 14), S2); d.add('body', ball(.066), ST, [s * .272, .12, .16]); d.add('body', loft([[s * .275, .12, .15, .058, .06], [s * .285, -.02, .12, .06, .062], [s * .29, -.2, .1, .044, .046]], 14), ST); d.add('body', loft([[s * .29, -.19, .05, .035, .035], [s * .29, -.215, .11, .044, .04], [s * .29, -.225, .2, .036, .026], [s * .29, -.23, .26, .008, .008]], 12), ST); d.add('body', ring(.062, .009, 6, 22), TR, [s * .29, -.2, .13]);
    pauldron(d, n, s, ST, 1.0, 3); d.add('arm' + n, limb(.058, .048, .24), S2); d.add('fore' + n, ball(.052), TR); d.add('fore' + n, limb(.047, .035, .2), S2); d.add('fore' + n, latS([[.045, -.21], [.056, -.05]].reverse(), 14), ST); fist(d, 'w' + n, ST);
  }
  d.add('spine', loft([[0, -.06, 0, .15, .12], [0, .06, 0, .132, .102], [0, .22, 0, .155, .115]], 26), MA); d.add('spine', ring(.14, .018, 8, 30), TR, [0, .02, 0], [PI / 2, 0, 0], [1, .8, 1]);
  d.add('chest', loft([[0, -.05, 0, .145, .11], [0, .05, .014, .178, .135], [0, .13, .012, .182, .13], [0, .2, 0, .13, .09], [0, .24, 0, .068, .06]], 28), ST); cross(d, 'chest', [0, .06, .148], 1.05, TR, [-.05, 0, 0]);
  // Topfhelm mit Helmbusch
  d.add('neck', cyl(.055, .07, .1), S2); d.add('head', lat([[.09, -.03], [.112, -.01], [.12, .07], [.118, .16], [.1, .215], [.055, .25], [.001, .26]], 28, { crease: .6 }), ST, null, null, [1, 1, 1.08]);
  d.add('head', box(.2, .016, .04, .005), GL, [0, .118, .108]); d.add('head', plate([[-.115, .012], [.115, .012], [.115, .03], [-.115, .03]], .02), TR, [0, .118, .118]); d.add('head', plate([[-.012, -.13], [.012, -.13], [.012, .1], [-.012, .1]], .014), TR, [0, .1, .132]); d.add('head', ring(.12, .01, 6, 32), TR, [0, .165, 0], [PI / 2, 0, 0], [1, 1.08, 1]);
  for (const s of [-1, 1]) for (let i = 0; i < 6; i++) d.add('head', ball(.0065, 6, 5), S2, [s * (.03 + (i % 3) * .022), .05 - Math.floor(i / 3) * .026, .125 - (i % 3) * .009]);
  for (let i = 0; i < 9; i++) { const t = i / 8, a = -.75 + t * 1.9; d.add('head', loft([[0, .13 + Math.cos(a) * .115, -Math.sin(a) * .125, .012, .03], [0, .13 + Math.cos(a) * .2, -Math.sin(a) * .21, .024, .036], [0, .13 + Math.cos(a) * .27 - t * .02, -Math.sin(a) * .29 - .03, .003, .006]], 9), EN); }
  // Lanze (Ursprung am Griff) und Wappenschild
  d.add('wR', loft([[0, -.5, 0, .02, .02], [0, -.2, 0, .024, .024], [0, -.06, 0, .017, .017], [0, .08, 0, .018, .018], [0, .12, 0, .085, .085], [0, .16, 0, .055, .055], [0, .3, 0, .034, .034], [0, .95, 0, .022, .022], [0, 1.3, 0, .015, .015]], 16, { sub: 1, crease: .5 }), S2);
  for (let i = 0; i < 26; i++) { const y = .3 + i * .038, a = i * .5; d.add('wR', ball(.0095, 6, 5), TR, [Math.sin(a) * (.036 - i * .0007), y, Math.cos(a) * (.036 - i * .0007)]); }
  d.add('wR', loft([[0, 1.28, 0, .018, .018], [0, 1.33, 0, .036, .01], [0, 1.52, 0, .001, .001]], 4, { sub: 1, crease: .2 }), BL); d.add('wR', ring(.084, .007, 6, 26), TR, [0, .12, 0], [PI / 2, 0, 0]);
  kite(d, 'shield', .92);
  d.tip = [.5, 1.5]; 
}

// ── Held der Seelenjagd: Wanderer mit Kapuze, Umhang und Zweihänder
function mkHero() {
  const d = DEFS.h = new Def('h', .75, 2.0); humanoid(d, { sh: .205, w: 1.02, two: 1 }); capeBones(d); cape(d, .96, 1.12, RO);
  for (const [n, s] of SIDES) {
    d.add('leg' + n, limb(.08, .058, .4, 1.06), MA); d.add('leg' + n, loft([[0, -.05, .02, .084, .078], [0, -.2, .02, .078, .07], [0, -.34, .015, .063, .058]], 18), S2); greave(d, n, ST, S2, .98);
    d.add('arm' + n, limb(.056, .045, .27), MA); d.add('fore' + n, ball(.046), TR); d.add('fore' + n, limb(.043, .032, .24), S2); d.add('fore' + n, latS([[.04, -.25], [.045, -.18], [.056, -.05], [.052, -.03]].reverse(), 16), ST); for (const y of [-.08, -.2]) d.add('fore' + n, ring(.05, .006, 6, 20), TR, [0, y, 0], [PI / 2, 0, 0]); fist(d, 'w' + n, S2, .94);
  }
  pauldron(d, 'R', -1, ST, 1.02, 4); pauldron(d, 'L', 1, ST, .72, 2);
  // Kettenhemd, Waffenrock und Gurt
  d.add('hips', loft([[0, .12, 0, .128, .1], [0, .0, 0, .16, .132], [0, -.18, 0, .2, .17], [0, -.27, 0, .222, .19]], 48, { fold: pleats(11, .06) }), MA);
  for (const [a, l] of [[0, .44], [PI, .4]]) { const s = Math.cos(a); d.add('hips', sheet((u, v) => [(u - .5) * (.17 + v * .06), -.03 - v * l, s * (.15 + v * .07 + .012 * Math.cos(u * 11) * v)], 10, 8, .014), RO); d.add('hips', box(.225, .024, .02, .006), TR, [0, -.03 - l, s * .222]); }
  d.add('hips', ring(.134, .02, 8, 36), S2, [0, .1, 0], [PI / 2, 0, 0], [1, .8, 1]); d.add('hips', box(.06, .05, .02, .008), TR, [0, .1, .112]);
  d.add('spine', loft([[0, -.04, 0, .124, .096], [0, .08, 0, .12, .092], [0, .22, 0, .146, .108]], 28), MA);
  d.add('chest', loft([[0, -.05, 0, .134, .102], [0, .05, .012, .168, .126], [0, .14, .01, .174, .122], [0, .21, 0, .13, .088], [0, .25, 0, .065, .056]], 32), ST);
  d.add('chest', loft([[-.13, .2, .06, .012, .024], [-.05, .1, .135, .012, .024], [.05, 0, .13, .012, .024], [.12, -.09, .08, .012, .024]], 8), S2); d.add('chest', ball(.026), GL, [0, .055, .15], null, [1, 1, .6]); d.add('chest', ring(.033, .008, 8, 24), TR, [0, .055, .145]);
  // Kopf im Schatten der Kapuze
  d.add('neck', cyl(.045, .055, .13), S2, [0, .01, 0]); d.add('head', face({ nose: .9, brow: 1.1, chin: 1.1 }), ST, [0, .09, .012]);
  for (const s of [-1, 1]) d.add('head', ball(.012, 8, 6), GL, [s * .032, .106, .1], null, [1.4, .7, .7]);
  const hood = (u, v, o = 0) => { const a = PI + (u - .5) * 4.5, t = v * PI / 2, r = (.15 + o) * Math.cos(t) ** .7 + .004, front = Math.cos(a - PI) < 0 ? 1 : 0; return [Math.sin(a) * r * 1.02, -.09 + .36 * Math.sin(t) + o, Math.cos(a) * r * 1.14 - .012 + front * .035 * (1 - v)]; };
  d.add('head', sheet((u, v) => hood(u, v), 40, 16, .018), RO); d.add('head', loft(Array.from({ length: 13 }, (_, i) => [...hood(0, i / 13, .006), .013, .013]), 8, { sub: 1, crease: 3 }), TR); d.add('head', loft(Array.from({ length: 13 }, (_, i) => [...hood(1, i / 13, .006), .013, .013]), 8, { sub: 1, crease: 3 }), TR);
  d.add('chest', latS([[.1, .27], [.155, .235], [.2, .17], [.215, .1]], 40, { fold: (a, t) => 1 + .05 * Math.cos(a * 9) * t }), RO, null, null, [1, 1, .78]);
  // Schwert
  d.add('wR', loft([[0, .1, 0, .034, .01], [0, .5, 0, .03, .009], [0, .84, 0, .024, .008], [0, 1.0, 0, .001, .002]], 4, { sub: 1, crease: .2 }), BL); d.add('wR', loft([[0, .1, 0, .009, .0115], [0, .5, 0, .006, .01]], 6, { sub: 1 }), GL);
  d.add('wR', loft([[-.15, .06, 0, .013, .015], [-.08, .078, 0, .013, .016], [0, .075, 0, .02, .024], [.08, .078, 0, .013, .016], [.15, .06, 0, .013, .015]], 10), TR); d.add('wR', cyl(.015, .017, .34, 12), S2, [0, -.1, 0]); d.add('wR', latS([[.016, -.31], [.036, -.29], [.03, -.26], [.016, -.245]], 14), TR);
  d.tip = [.3, .98]; d.gripL = -.17;
}
const MAKERS = { p: mkPawn, r: mkRook, n: mkKnight, b: mkBishop, q: mkQueen, k: mkKing, h: mkHero };
function sculpt(t) { LQ = .5; MAKERS[t](); DEFS[t].build(); const lo = DEFS[t].geo, lr = DEFS[t].ranges; LQ = 1; MAKERS[t](); DEFS[t].build(); DEFS[t].lo = lo; DEFS[t].loRanges = lr; }
