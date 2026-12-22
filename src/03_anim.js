// ───────────────────────── 7. Posen ─────────────────────────
// Winkel je Gelenk [x,y,z]; Waffen im Brustraum: [px,py,pz, Richtung x,y,z, Drehung]
const LUNGE = { legL: [-.8, 0, .06], shinL: [.75, 0, 0], legR: [.6, 0, -.08], shinR: [.25, 0, 0] };
const WIDE = { legL: [-.35, 0, .16], shinL: [.42, 0, 0], legR: [.22, 0, -.2], shinR: [.35, 0, 0] };
const DEEP = { legL: [-1.15, 0, .1], shinL: [1.2, 0, 0], legR: [.75, 0, -.12], shinR: [.35, 0, 0] };
const POSE = {
  p: { // kauert mit beiden Händen an den Schwertgriffen, richtet sich zum Angriff auf
    idle: { sb: 1, legL: [-1.75, 0, .2], shinL: [1.85, 0, 0], legR: [-.45, 0, -.16], shinR: [2.2, 0, 0], spine: [.42, 0, 0], chest: [.28, 0, 0], head: [-.42, 0, 0], pos: [0, 0, -.12], wR: [-.25, -.2, .3, .08, -.72, -.62], wL: [.25, -.2, .3, -.08, -.72, -.62] },
    guard: { sb: 1, ...WIDE, spine: [.14, -.2, 0], wR: [-.3, .1, .16, -.2, .85, -.2], wL: [.14, -.04, .42, -.25, .75, .6], head: [0, .2, 0] },
    wind: { sb: 1, ...WIDE, spine: [-.1, -.65, 0], chest: [0, -.3, 0], wR: [-.28, .42, -.04, -.3, .55, -.75], wL: [.04, .08, .4, -.7, .5, .3], head: [0, .7, 0] },
    hit: { sb: 1, ...LUNGE, spine: [.28, .5, 0], chest: [.1, .4, 0], wR: [.1, -.16, .46, .82, -.4, .4], wL: [.4, .06, .02, .8, .4, -.4], head: [-.1, -.5, 0] },
    hit2: { sb: 1, ...LUNGE, spine: [.26, -.55, 0], chest: [.1, -.35, 0], wL: [-.1, -.12, .46, -.82, -.35, .4], wR: [-.4, .04, .05, -.8, .4, -.3], head: [-.1, .5, 0] },
    stabW: { sb: 1, ...WIDE, spine: [.08, 0, 0], wR: [-.33, -.05, .02, .12, .1, 1], wL: [.33, -.05, .02, -.12, .1, 1] },
    stab: { sb: 1, ...DEEP, spine: [.38, 0, 0], chest: [.12, 0, 0], wR: [-.07, .1, .52, .06, .1, 1], wL: [.07, .1, .52, -.06, .1, 1], head: [-.35, 0, 0] },
    light: { sb: 1, ...LUNGE, spine: [.2, .45, 0], wR: [0, 0, .5, .45, .3, .75], wL: [.34, -.02, .1, .3, .8, 0], head: [0, -.35, 0] },
    parry: { sb: 1, ...WIDE, spine: [-.12, 0, 0], wR: [-.05, .12, .42, .65, .75, .1], wL: [.05, .1, .45, -.65, .75, .1] },
    hurt: { sb: 1, spine: [-.42, -.35, .12], chest: [-.2, -.2, 0], head: [-.4, .1, .1], legL: [-.5, 0, .1], shinL: [.35, 0, 0], legR: [.35, 0, -.15], shinR: [.7, 0, 0], wR: [-.45, -.05, -.05, -.7, .3, .3], wL: [.45, .05, .05, .7, .5, .2] },
    win: { sb: 1, spine: [-.1, 0, 0], wR: [-.2, .56, .12, .25, 1, .08], wL: [.2, .56, .12, -.25, 1, .08], head: [-.2, 0, 0], legL: [0, 0, .1], legR: [0, 0, -.1] },
  },
  r: {
    idle: { wR: [-.27, .02, .26, .1, .95, .3], wL: [.27, -.06, .2, 0, 1, 0, .7] },
    guard: { spine: [.08, -.2, 0], wR: [-.3, .18, .1, -.15, .8, -.3], wL: [.16, .0, .34, 0, 1, 0, .2] },
    lean: { base: [-.34, 0, 0], spine: [.2, 0, 0], wR: [-.26, .5, .05, 0, .8, -.6], wL: [.2, .05, .32, 0, 1, 0, .2], head: [.15, 0, 0] },
    ram: { base: [.42, 0, 0], spine: [.35, .3, 0], chest: [.1, 0, 0], wR: [-.05, .1, .5, .1, .1, 1], wL: [.3, .05, .22, 0, 1, 0, .7], head: [-.45, 0, 0] },
    high: { spine: [-.15, 0, 0], wR: [-.2, .58, .1, 0, 1, 0], wL: [.24, .1, .28, 0, 1, 0, .3], head: [.25, 0, 0] },
    slam: { base: [0, 0, 0], spine: [.5, 0, 0], chest: [.2, 0, 0], wR: [-.05, -.02, .48, 0, -.5, .85], wL: [.3, .0, .25, 0, 1, 0, .6], head: [-.2, 0, 0] },
    light: { base: [.1, 0, 0], spine: [.35, .5, 0], wR: [0, -.05, .5, .3, -.35, .85], wL: [.32, .05, .1, 0, 1, 0, .9], head: [0, -.4, 0] },
    parry: { base: [-.1, 0, 0], spine: [.1, .2, 0], wL: [.02, .0, .42, 0, 1, .1, 0], wR: [-.32, .1, .05, -.2, .8, -.4] },
    hurt: { base: [-.26, 0, .1], spine: [-.35, .25, -.1], head: [-.35, 0, .15], wR: [-.42, .1, .05, -.7, .6, .2], wL: [.42, .1, .1, .3, 1, 0, 1] },
    win: { spine: [-.12, 0, 0], wR: [-.24, .56, .12, 0, 1, 0], wL: [.26, 0, .25, 0, 1, 0, .4], head: [-.25, 0, 0] },
  },
  b: {
    idle: { wR: [-.3, -.26, .2, 0, 1, .02], wL: [.12, -.08, .25, 0, 1, .3], head: [.05, 0, 0] },
    guard: { spine: [-.05, -.2, 0], wR: [-.3, -.12, .3, -.05, 1, .15], wL: [.24, .06, .34, .2, 1, 0], head: [0, .15, 0] },
    raise: { spine: [-.2, 0, 0], chest: [-.1, 0, 0], wR: [-.32, .28, .18, -.12, 1, .06], wL: [.34, .36, .16, .3, 1, 0], head: [-.25, 0, 0] },
    cast: { spine: [.25, .4, 0], chest: [.05, .2, 0], wR: [-.16, .06, .44, .06, .45, .9], wL: [.38, -.08, -.02, .5, .5, -.4], head: [-.15, -.45, 0], hem: [-.12, 0, 0] },
    grasp: { spine: [.02, -.15, 0], wR: [-.32, .1, .22, -.1, 1, .1], wL: [.12, .22, .48, 0, 1, .15], head: [-.12, .1, 0] },
    crush: { spine: [.2, -.1, 0], wR: [-.32, -.12, .26, -.1, 1, .25], wL: [.06, -.12, .4, 0, .6, .8], head: [.12, .1, 0] },
    light: { spine: [.2, .4, 0], wR: [-.05, .02, .45, .4, .5, .75], wL: [.35, 0, .1, .3, 1, 0], head: [0, -.3, 0] },
    parry: { spine: [-.15, 0, 0], wR: [-.06, .02, .42, .35, .9, .1], wL: [.18, .18, .42, 0, 1, 0], head: [0, 0, 0] },
    hurt: { spine: [-.4, .2, .1], head: [-.4, 0, .12], wR: [-.45, .05, .1, -.6, .8, .1], wL: [.42, .1, .1, .5, .8, 0], hem: [.2, 0, 0] },
    win: { spine: [-.12, 0, 0], wR: [-.3, .35, .15, 0, 1, 0], wL: [.32, .3, .15, .2, 1, 0], head: [-.25, 0, 0] },
  },
  q: {
    idle: { wR: [-.1, -.02, .3, .5, -.75, .34], wL: [.1, .02, .32, -.5, -.75, .34], head: [.04, 0, 0] },
    guard: { spine: [.05, -.35, 0], wR: [-.3, .22, -.05, -.25, .6, -.7], wL: [.06, .0, .42, .1, .5, .85], head: [0, .3, 0] },
    wind: { spine: [-.1, -.8, 0], chest: [0, -.4, 0], wR: [-.4, .2, -.1, -.8, .3, -.4], wL: [-.02, .08, .38, -.75, .4, .3], head: [0, .9, 0] },
    hit: { spine: [.18, .7, 0], chest: [.05, .4, 0], wR: [.08, .06, .44, .85, .1, .5], wL: [.42, .1, -.02, .9, .2, -.35], head: [0, -.8, 0], hem: [-.15, 0, 0] },
    spin: { spine: [.05, .15, 0], wR: [-.5, .12, .06, -1, .08, .15], wL: [.5, .12, .06, 1, .08, .15], hem: [0, 0, 0], head: [0, 0, 0] },
    crossW: { spine: [-.3, 0, 0], chest: [-.15, 0, 0], wR: [-.18, .52, .06, .35, .75, -.55], wL: [.18, .52, .06, -.35, .75, -.55], head: [.15, 0, 0], hem: [.2, 0, 0] },
    cross: { spine: [.38, 0, 0], chest: [.12, 0, 0], wR: [.16, -.2, .4, .6, -.6, .5], wL: [-.16, -.16, .42, -.6, -.6, .5], head: [-.3, 0, 0], hem: [-.25, 0, 0] },
    light: { spine: [.15, .55, 0], wR: [-.02, .05, .46, .4, .3, .85], wL: [.36, .0, -.02, .5, .5, -.5], head: [0, -.4, 0] },
    parry: { spine: [-.15, 0, 0], wR: [-.1, .16, .4, .6, .8, .1], wL: [.1, .16, .42, -.6, .8, .1], head: [-.05, 0, 0] },
    hurt: { spine: [-.45, -.2, -.1], head: [-.45, 0, -.15], wR: [-.42, .02, -.05, -.8, .1, .2], wL: [.42, .1, 0, .8, .4, 0], hem: [.22, 0, 0] },
    win: { spine: [-.08, .1, 0], wR: [-.22, .46, .1, .1, 1, .1], wL: [.33, -.2, .08, .55, -.4, .5], head: [-.2, 0, 0] },
  },
  k: {
    idle: { wR: [0, -.12, .36, 0, -1, .04], legL: [0, 0, .07], legR: [0, 0, -.07], head: [.02, 0, 0] },
    guard: { ...WIDE, spine: [.08, -.3, 0], wR: [-.14, -.1, .34, .05, .85, .45], head: [0, .25, 0] },
    wind: { ...WIDE, spine: [-.22, -.2, 0], chest: [-.12, 0, 0], wR: [-.04, .55, .06, .05, .35, -.9], head: [.15, .1, 0] },
    hit: { ...DEEP, spine: [.5, .1, 0], chest: [.2, 0, 0], wR: [0, -.2, .44, 0, -.18, 1], head: [-.4, 0, 0] },
    sweepW: { ...WIDE, spine: [.05, -.9, 0], chest: [0, -.45, 0], wR: [-.26, .06, .24, -.8, .35, -.45], head: [0, 1, 0] },
    sweepM: { ...LUNGE, spine: [.15, .1, 0], wR: [-.04, .02, .46, -.1, .05, 1], head: [0, 0, 0] },
    sweep: { ...LUNGE, spine: [.12, .85, 0], chest: [0, .5, 0], wR: [.14, .06, .4, .92, .25, .2], head: [0, -.9, 0] },
    light: { ...LUNGE, spine: [.2, .4, 0], wR: [0, 0, .44, .35, .4, .8], head: [0, -.3, 0] },
    parry: { ...WIDE, spine: [-.1, 0, 0], wR: [.14, .1, .38, -.75, .6, .1], head: [0, 0, 0] },
    hurt: { ...WIDE, spine: [-.35, .2, 0], head: [-.3, 0, .1], wR: [-.1, -.2, .34, -.4, -.3, .8] },
    kneel: { legL: [-1.45, 0, .1], shinL: [1.5, 0, 0], legR: [.12, 0, -.08], shinR: [1.75, 0, 0], spine: [.3, 0, 0], chest: [.15, 0, 0], head: [.5, 0, 0], wR: [0, -.1, .4, 0, -1, .3] },
    win: { spine: [-.1, 0, 0], wR: [-.06, .5, .2, 0, 1, .05], head: [-.22, 0, 0] },
  },
  n: {
    idle: { body: [-.62, 0, 0], pos: [0, 0, .2], hneck: [-.1, 0, 0], hhead: [.5, 0, 0], jaw: [.12, 0, 0], spine: [.42, 0, 0], fL: [-.95, 0, 0], fkL: [1.55, 0, 0], fR: [-.6, 0, 0], fkR: [1.35, 0, 0], wR: [-.29, -.14, .2, .05, .62, .8], wL: [.25, -.08, .2, .05, 1, .05, .55] },
    guard: { hneck: [-.15, 0, 0], hhead: [.45, 0, 0], spine: [.1, 0, 0], wR: [-.31, -.12, .14, .06, .2, 1], wL: [.16, .02, .3, 0, 1, 0, .2], fL: [-.5, 0, 0], fkL: [.9, 0, 0] },
    charge: { hneck: [.3, 0, 0], hhead: [-.1, 0, 0], spine: [.35, .1, 0], chest: [.1, 0, 0], wR: [-.28, -.02, .16, .1, -.08, 1], wL: [.14, .06, .32, 0, 1, 0, .1], head: [-.25, 0, 0] },
    rear: { body: [-.85, 0, 0], hneck: [-.2, 0, 0], hhead: [.55, 0, 0], jaw: [.3, 0, 0], spine: [.5, 0, 0], fL: [-1.1, 0, 0], fkL: [1.7, 0, 0], fR: [-.8, 0, 0], fkR: [1.5, 0, 0], wR: [-.32, .2, .12, 0, .8, .6], wL: [.18, .05, .28, 0, 1, 0, .2] },
    stomp: { body: [.12, 0, 0], hneck: [.45, 0, 0], hhead: [.1, 0, 0], spine: [.3, 0, 0], fL: [-.55, 0, 0], fkL: [.1, 0, 0], fR: [-.45, 0, 0], fkR: [.1, 0, 0], wR: [-.32, .1, .1, 0, .6, .8], wL: [.18, .05, .28, 0, 1, 0, .2] },
    leap: { body: [-.28, 0, 0], hneck: [.15, 0, 0], hhead: [.05, 0, 0], spine: [.4, 0, 0], fL: [-1.2, 0, 0], fkL: [1.5, 0, 0], fR: [-1.0, 0, 0], fkR: [1.3, 0, 0], bL: [.75, 0, 0], bkL: [-.1, 0, 0], bR: [.6, 0, 0], bkR: [.05, 0, 0], wR: [-.31, -.05, .15, 0, .55, .85], wL: [.18, .02, .3, 0, 1, 0, .2] },
    light: { hneck: [.25, 0, 0], hhead: [0, 0, 0], spine: [.35, .35, 0], wR: [-.2, .04, .36, .15, -.12, 1], wL: [.25, 0, .15, 0, 1, 0, .5] },
    parry: { body: [-.3, 0, 0], hneck: [-.1, 0, 0], hhead: [.5, 0, 0], wL: [-.02, .15, .36, 0, 1, 0, 0], wR: [-.33, -.05, .05, -.2, 1, 0], fL: [-.7, 0, 0], fkL: [1.2, 0, 0] },
    hurt: { body: [-.62, 0, .12], hneck: [-.3, .3, 0], hhead: [-.3, 0, 0], jaw: [.4, 0, 0], spine: [-.3, 0, .2], head: [-.4, 0, 0], fL: [-.9, 0, 0], fkL: [.8, 0, 0], fR: [-.5, 0, 0], fkR: [1.2, 0, 0], wR: [-.42, .02, 0, -.8, .5, 0], wL: [.42, .05, .05, .3, 1, 0, 1] },
    win: { body: [-.5, 0, 0], hneck: [-.1, 0, 0], hhead: [.4, 0, 0], jaw: [.25, 0, 0], fL: [-1, 0, 0], fkL: [1.5, 0, 0], fR: [-.7, 0, 0], fkR: [1.3, 0, 0], wR: [-.3, .35, .12, 0, 1, .2], wL: [.25, 0, .25, 0, 1, 0, .4] },
  },
};
POSE.h = { ...POSE.k, idle: { ...POSE.k.idle, head: [.08, 0, 0] } };
const _Y = V(0, 1, 0), _q = new THREE.Quaternion(), _q2 = new THREE.Quaternion(), _e = new THREE.Euler(), _m = new THREE.Matrix4();
const _a = V(), _b = V(), _c = V(), _d = V();
function weaponQ(a) { const d = V(a[3], a[4], a[5]).normalize(); if (d.y < -.98) d.z += .06, d.normalize(); const q = new THREE.Quaternion().setFromUnitVectors(_Y, d); if (d.y < -.6 && Math.abs(d.x) < .2) q.setFromAxisAngle(V(1, 0, 0), Math.atan2(d.z, d.y)); if (a[6]) q.multiply(new THREE.Quaternion().setFromAxisAngle(_Y, a[6])); return q; }
function compilePose(def, spec) {
  const base = POSE[def.name].idle, o = { rot: new Float32Array(def.bones.length * 3), pos: V(), w: {}, sb: spec.sb || 0 };
  for (const [k, v] of [...Object.entries({ wR: base.wR, wL: base.wL }), ...Object.entries(spec)]) {
    if (k === 'pos') o.pos.set(...v); else if (k === 'wR' || k === 'wL') { if (v) o.w[k] = { p: V(v[0], v[1], v[2]), q: weaponQ(v) }; }
    else if (def.bi[k] !== undefined) o.rot.set(v, def.bi[k] * 3);
  }
  return o;
}

// ───────────────────────── 8. Figur ─────────────────────────
const BACK = { p: V(0, .06, -.13), q: new THREE.Quaternion().setFromEuler(new THREE.Euler(.12, PI, 0)) };
const sceneRoot = new THREE.Group();
class Figure {
  constructor(type, color) {
    const def = this.def = DEFS[type]; this.type = type; this.color = color; this.sq = null;
    this.g = new THREE.Group(); this.mat = figureMaterial(color); this.u = this.mat.userData.u;
    const bones = def.bones.map(b => { const o = new THREE.Bone(); o.position.copy(b.l); return o; }); def.bones.forEach((b, i) => { if (b.par >= 0) bones[b.par].add(bones[i]); });
    this.bones = bones; this.b = {}; def.bones.forEach((b, i) => this.b[b.n] = bones[i]);
    this.mesh = new THREE.SkinnedMesh(def.geo, this.mat); this.mesh.castShadow = this.mesh.receiveShadow = true; this.mesh.frustumCulled = false; this.mesh.add(bones[0]);
    this.mesh.bind(new THREE.Skeleton(bones, def.inv), new THREE.Matrix4()); this.g.add(this.mesh); this.g.scale.setScalar(def.scale); sceneRoot.add(this.g);
    this.cur = compilePose(def, POSE[type].idle); this.tr = null; this.phase = rnd(TAU); this.walk = 0; this.wp = 0; this.gallop = 0;
    this.face = color === 'w' ? PI : 0; this.g.rotation.y = this.face; this.look = null; this.lookA = 0; this.lookY = 0; this.idleT = rnd(4, 26); this.jit = 0; this.fade = 1; this.fadeT = 1; this.rimT = 0; this.sway = 0; this.lift = 0; this.ped = 1; this.glowT = .16; this.lastPos = this.g.position.clone(); this.lastR = this.face; this.vel = 0; this.vr = 0; this.busy = false;
  }
  get pos() { return this.g.position; }
  get h() { return this.def.h * this.def.scale * (this.big || 1); }
  dispose() { sceneRoot.remove(this.g); this.mesh.skeleton.dispose(); this.mat.dispose(); this.dead = true; }
  to(spec, dur = .4, ease = 'io') {
    if (typeof spec === 'string') spec = POSE[this.type][spec] || POSE[this.type].guard;
    this.tr?.res(); const c = this.cur, from = { rot: c.rot.slice(), pos: c.pos.clone(), w: {}, sb: c.sb }; for (const k in c.w) from.w[k] = { p: c.w[k].p.clone(), q: c.w[k].q.clone() };
    return new Promise(res => { this.tr = { from, to: compilePose(this.def, spec), t: 0, dur: Math.max(dur, .001), e: EASE[ease], res }; });
  }
  turn(target, dur = .35) { const a = target.isVector3 ? Math.atan2(target.x - this.pos.x, target.z - this.pos.z) : target, s = this.g.rotation.y, d = angDiff(s, a); return tween(dur, k => { this.g.rotation.y = s + d * k; }, 'sine'); }
  world(bone, v, out = V()) { return out.copy(v).applyMatrix4(this.b[bone].matrixWorld); }
  chest() { return this.world(this.def.horse ? 'spine' : 'chest', V(0, .05, 0)); }
  update(dt) {
    const c = this.cur, d = this.def, B = this.b, bi = d.bi;
    if (this.tr) {
      const T = this.tr; T.t += dt; const k = Math.min(1, T.t / T.dur), e = T.e(k);
      for (let i = 0; i < c.rot.length; i++) c.rot[i] = lerp(T.from.rot[i], T.to.rot[i], e);
      c.pos.lerpVectors(T.from.pos, T.to.pos, e); c.sb = lerp(T.from.sb, T.to.sb, e); for (const w in c.w) { const f = T.from.w[w], t = T.to.w[w] || f; c.w[w].p.lerpVectors(f.p, t.p, e); c.w[w].q.slerpQuaternions(f.q, t.q, e); }
      if (k >= 1) { this.tr = null; T.res(); }
    }
    const R = c.rot, bs = this.bones, t = clk.t + this.phase;
    for (let i = 0; i < bs.length; i++) bs[i].rotation.set(R[i * 3], R[i * 3 + 1], R[i * 3 + 2]);
    // Geschwindigkeit für Stoffschwung
    if (dt > 0) { const v = this.pos.distanceTo(this.lastPos) / dt, r = angDiff(this.lastR, this.g.rotation.y) / dt; this.vel = lerp(this.vel, Math.min(v, 4), 1 - Math.exp(-dt * 7)); this.vr = lerp(this.vr, clamp(r, -14, 14), 1 - Math.exp(-dt * 7)); this.lastPos.copy(this.pos); this.lastR = this.g.rotation.y; }
    const br = Math.sin(t * 1.5), W = this.walk, ph = this.wp;
    // Atmen und Blick
    B.chest.rotation.x += br * .012; B.head.rotation.x += -br * .01; if (B.armL) { B.wR.position.y = 0; }
    if (this.look) { const a = angDiff(this.g.rotation.y, Math.atan2(this.look.x - this.pos.x, this.look.z - this.pos.z)); this.lookY = lerp(this.lookY, clamp(a, -1.1, 1.1), 1 - Math.exp(-dt * 4)); } else this.lookY = lerp(this.lookY, .1 * Math.sin(t * .33) + .06 * Math.sin(t * .71), 1 - Math.exp(-dt * 2));
    B.head.rotation.y += this.lookY * .75; B.neck.rotation.y += this.lookY * .2;
    let hy = 0;
    if (d.horse) {
      B.hneck.rotation.x += .03 * Math.sin(t * .9); B.hhead.rotation.x += .035 * Math.sin(t * .9 + .8); B.hneck.rotation.y += this.lookY * .35; B.hhead.rotation.y += this.lookY * .25;
      B.tail.rotation.z += .16 * Math.sin(t * 1.3); B.tail2.rotation.z += .22 * Math.sin(t * 1.3 - .8); B.tail.rotation.x += clamp(this.vel * .3, 0, 1.1); B.tail2.rotation.x += .1 * Math.sin(t * 2) + this.vel * .1;
      const G = this.gallop; if (G > .001) {
        const s = p => Math.sin(ph + p), cs = p => Math.max(0, Math.cos(ph + p));
        for (const [n, p, f] of [['L', 0, 1], ['R', .55, 1]]) { B['f' + n].rotation.x += -G * .75 * s(p); B['fk' + n].rotation.x += G * 1.25 * cs(p); B['b' + n].rotation.x += -G * .7 * s(p + 2.6); B['bk' + n].rotation.x += G * .8 * cs(p + 2.6); }
        B.body.rotation.x += G * .1 * s(1.2); hy += G * .07 * Math.abs(s(.6)); B.hneck.rotation.x += G * .16 * s(2); B.spine.rotation.x += G * .08 * s(2.4);
      }
      const rx = Math.min(0, B.body.rotation.x), L = -.38; // Aufbäumen um die Hinterhufe
      B.body.position.set(c.pos.x, d.bones[bi.body].l.y + c.pos.y + hy + Math.sin(-rx) * .38 * 1, c.pos.z + L * (1 - Math.cos(rx)) * 1);
      for (const n of ['L', 'R']) B['b' + n].rotation.x -= rx * .92;
    } else {
      if (d.lg && B.legL) {
        if (W > .001) for (const [n, p] of [['L', 0], ['R', PI]]) { B['leg' + n].rotation.x += -W * .55 * Math.sin(ph + p); B['shin' + n].rotation.x += W * (.12 + .95 * Math.max(0, Math.cos(ph + p))); }
        // Füße am Boden halten
        const len = n => { const a = B['leg' + n].rotation, k = B['shin' + n].rotation.x; return d.lg * Math.cos(a.x) * Math.cos(a.z) + d.lg * Math.cos(a.x + k) * Math.cos(a.z); };
        const kneel = B.shinR.rotation.x > 1.6; hy = (kneel ? Math.max(len('L'), d.lg * Math.cos(B.legR.rotation.x) - .02) : Math.max(len('L'), len('R'))) - 2 * d.lg;
        for (const n of ['L', 'R']) { const a = B['leg' + n].rotation.x + B['shin' + n].rotation.x; B['foot' + n].rotation.x = clamp(-a, -1, .9) + (a > .5 && !kneel ? .35 : 0); }
        if (W > .001) { B.spine.rotation.y += W * .14 * Math.sin(ph); B.spine.rotation.z += W * .04 * Math.cos(ph); B.spine.rotation.x += W * .06; }
      } else {
        this.sway += dt; const f = d.name === 'b' ? .035 + .02 * Math.sin(t * 1.2) : 0; hy = f + W * .012 * Math.sin(ph * 2);
        B.hem.rotation.x += clamp(this.vel * .16, 0, .4) + .02 * Math.sin(t * 1.1); B.hem.rotation.z += .025 * Math.sin(t * .8) + W * .07 * Math.sin(ph); B.hem.rotation.y += clamp(-this.vr * .05, -.5, .5); B.spine.rotation.x += this.vel * .05;
        B.hips.rotation.y += W * .05 * Math.sin(ph);
      }
      B.hips.position.set(c.pos.x, d.bones[bi.hips].l.y + c.pos.y + hy, c.pos.z);
      if (B.cape1) { B.cape1.rotation.x += clamp(this.vel * .28, 0, .8) - B.spine.rotation.x * .75 + .03 * Math.sin(t * 1.05); B.cape2.rotation.x += clamp(this.vel * .18, 0, .5) + .045 * Math.sin(t * 1.05 - .9); B.cape1.rotation.y += clamp(-this.vr * .04, -.4, .4); B.cape2.rotation.y += clamp(-this.vr * .05, -.5, .5); }
    }
    if (this.jit > 0) { const j = this.jit; B[d.horse ? 'body' : 'hips'].position.x += rnd(-j, j) * .02; B[d.horse ? 'body' : 'hips'].position.z += rnd(-j, j) * .02; }
    this.g.position.y = this.lift + (d.ph || 0) * d.scale * (this.big || 1) * this.ped; this.u.uPulse.value += (this.glowT - this.u.uPulse.value) * (1 - Math.exp(-dt * 6));
    // Waffen setzen, dann die Arme per inverser Kinematik nachführen
    const bobW = br * .006 + (d.legs ? 0 : 0);
    for (const k of ['wR', 'wL']) if (c.w[k]) { B[k].position.copy(c.w[k].p); B[k].position.y += bobW + W * .012 * Math.sin(ph * 2); B[k].quaternion.copy(c.w[k].q); }
    if (d.two) { B.wL.position.set(0, d.gripL, 0).applyQuaternion(B.wR.quaternion).add(B.wR.position); B.wL.quaternion.copy(B.wR.quaternion); }
    if (B.shield) { const k = c.sb; B.shield.position.copy(B.wL.position).lerp(BACK.p, k); B.shield.quaternion.copy(B.wL.quaternion).slerp(BACK.q, k); if (k > 0 && k < 1) B.shield.position.x += Math.sin(k * PI) * .3; }
    this.ik('R', -1); this.ik('L', 1); if (B.ped) B.ped.scale.setScalar(this.ped < .03 ? 1e-4 : 1);
    // Einblendung, Leuchten
    this.fade += (this.fadeT - this.fade) * (1 - Math.exp(-dt * 8)); this.u.uFade.value = this.fade; this.u.uRim.value += (this.rimT - this.u.uRim.value) * (1 - Math.exp(-dt * 9));
    this.g.updateMatrixWorld(true);
  }
  ik(n, s) {
    const d = this.def, A = this.b['arm' + n], F = this.b['fore' + n], S = A.position, T = _a.copy(this.b['w' + n].position).sub(S); let L = T.length(); const a = d.ua, b = d.fa, mx = a + b - .004, st = L > mx ? Math.min(1.3, L / mx) : 1; L = Math.min(L, mx);
    const ce = clamp((a * a + b * b - L * L) / (2 * a * b), -1, 1), g = PI - Math.acos(ce);
    F.rotation.set(-g, 0, 0); F.position.y = -a * st; F.scale.y = st;
    const h = _b.set(0, -a - b * Math.cos(g), b * Math.sin(g)).normalize(), t = T.normalize(); _q.setFromUnitVectors(h, t);
    const e = _c.set(0, -a, 0).applyQuaternion(_q); e.addScaledVector(t, -e.dot(t)); const p = _d.set(s * .75, -.8, -.35); p.addScaledVector(t, -p.dot(t));
    if (e.lengthSq() > 1e-6 && p.lengthSq() > 1e-6) { e.normalize(); p.normalize(); const an = Math.atan2(_b.crossVectors(e, p).dot(t), e.dot(p)); _q2.setFromAxisAngle(t, an); _q.premultiply(_q2); }
    A.quaternion.copy(_q);
  }
  // Kleine Eigenheiten zwischen den Zügen
  // Sockel versinkt im Feld bzw. steigt wieder auf
  pedestal(k, dur = .35) { const a = this.ped; return tween(dur, e => { this.ped = lerp(a, k, e); }, 'sine'); }
  async quirk() {
    if (this.busy || this.tr) return; this.busy = true; const I = POSE[this.type].idle, go = (o, t, e) => this.to({ ...I, ...o }, t, e);
    const near = () => !this.dead;
    switch (this.type) {
      case 'p': await go({ head: [-.55, .5, 0], spine: [.36, .1, 0] }, .7); await wait(.5); await go({ head: [-.5, -.45, 0], spine: [.36, -.1, 0] }, .9); await wait(.3); break;
      case 'r': await go({ spine: [.05, .4, 0], head: [0, .5, 0], wR: [-.27, .2, .2, .1, 1, .1] }, .9); await go({ spine: [.05, -.35, 0], head: [0, -.5, 0] }, 1.4); break;
      case 'n': await go({ body: [-.8, 0, 0], hneck: [-.2, .15, 0], jaw: [.35, 0, 0], fL: [-.6, 0, 0], fkL: [1.2, 0, 0], fR: [-1.1, 0, 0], fkR: [1.7, 0, 0] }, .45); await go({ body: [-.7, 0, 0], fL: [-1.15, 0, 0], fkL: [1.7, 0, 0], fR: [-.5, 0, 0], fkR: [1.1, 0, 0], hneck: [0, -.15, 0] }, .35); await go({ body: [-.8, 0, 0], fL: [-.6, 0, 0], fkL: [1.2, 0, 0], fR: [-1.1, 0, 0], fkR: [1.7, 0, 0] }, .35); break;
      case 'b': await go({ wL: [.05, .1, .4, 0, 1, .1], head: [.15, .1, 0], wR: [-.3, -.2, .24, .05, 1, .15] }, .9); await wait(.7); break;
      case 'q': await go({ wR: [-.34, -.1, .3, -.5, .7, .5], spine: [0, .15, 0] }, .5); await go({ wR: [-.36, -.1, .3, -.9, -.2, .4], spine: [0, .1, 0] }, .22, 'lin'); await go({ wR: [-.33, -.14, .26, -.2, -.9, .4] }, .22, 'lin'); break;
      case 'k': await go({ head: [-.05, .6, 0], spine: [-.04, .1, 0] }, 1); await wait(.5); await go({ head: [-.05, -.6, 0], spine: [-.04, -.1, 0] }, 1.4); break;
    }
    if (near() && this.quirking !== false) await this.to('idle', .7); this.busy = false;
  }
}
