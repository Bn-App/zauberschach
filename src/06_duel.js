// ───────────────────────── 14. Kamera ─────────────────────────
const cam = {
  pend: 1, tilt: .52, az: 0, zoom: 1, R: 18, tz: 0, k: 0, sh: 0, fov: 30, spin: 0,
  g: { c: V(), az: 0, el: .3, d: 4, fov: 36 }, s: { c: V(), az: 0, el: .3, d: 4, fov: 36 }, phi: 0, roll: 0,
  shake(a) { this.sh = Math.min(1, this.sh + a * (cfg.calm ? .35 : 1)); },
  aim(o, snap) { Object.assign(this.g, o); if (snap) { this.s = { ...this.g, c: this.g.c.clone() }; } },
  homePose(p, q) { // Tischmodus: Pendel über den Zenit, das Brett bleibt am Bildschirm liegen
    const pe = vw() === 'fix' ? 1 : this.pend; let th = this.tilt, az = this.az; if (vw() === 'table') th *= pe; else az += PI * (1 - pe) / 2;
    const R = this.R / this.zoom, tz = this.tz * (vw() === 'table' ? pe : 1); const Q = _q2.setFromAxisAngle(_Y, az); p.set(0, Math.cos(th) * R, Math.sin(th) * R + tz).applyQuaternion(Q); q.setFromAxisAngle(_a.set(1, 0, 0), -PI / 2 + th).premultiply(Q);
  },
  fit() { // Abstand so wählen, dass das ganze Brett zwischen die Spielerleisten passt
    const w = innerWidth, h = innerHeight, side = w / h > 1.12 && !run.on, bar = side ? 6 : ($('bw').offsetHeight || 64) + 6, bot = run.on ? $('rh').offsetHeight + 4 : bar, top = run.on ? $('rt').offsetHeight + 4 : bar, mx = side ? .97 : .985, y1 = 1 - (bot + top) / h, mid = (bot - top) / h, c = new THREE.PerspectiveCamera(30, w / h, .1, 100), P = []; for (const x of [-1, 1]) for (const z of [-1, 1]) { P.push(V(x * 4.8, 0, z * 4.8), V(x * 3.8, 1.35, z * 3.6)); }
    let lo = 8, hi = 60, tz = 0; const th = this.tilt; const ext = (R, z0) => { c.position.set(0, Math.cos(th) * R, Math.sin(th) * R + z0); c.rotation.set(-PI / 2 + th, 0, 0); c.updateMatrixWorld(); let a = 9, b = -9, x = 0; for (const p of P) { const v = _a.copy(p).project(c); a = Math.min(a, v.y); b = Math.max(b, v.y); x = Math.max(x, Math.abs(v.x)); } return [a, b, x]; };
    for (let i = 0; i < 26; i++) { const R = (lo + hi) / 2; for (let k = 0; k < 5; k++) { const [a, b] = ext(R, tz); tz -= ((a + b) / 2 - mid) * R * .27; } const [a, b, x] = ext(R, tz); if (x <= mx && b - a <= 2 * y1) hi = R; else lo = R; } this.R = hi; this.tz = tz;
  },
  update(dt) {
    if (this.pair) { const [A, B] = this.pair, c = this.g.c; c.x = (A.pos.x + B.pos.x) / 2; c.z = (A.pos.z + B.pos.z) / 2; this.sep = Math.hypot(A.pos.x - B.pos.x, A.pos.z - B.pos.z); }
    const S = this.s, G = this.g, f = 1 - Math.exp(-dt * 4.2); S.c.lerp(G.c, f); S.az = lerp(S.az, G.az, f); S.el = lerp(S.el, G.el, f); S.d = lerp(S.d, G.d, f); S.fov = lerp(S.fov, G.fov, f);
    const p = V(), q = new THREE.Quaternion(); this.homePose(p, q); let fov = 30; if (run.map) fov = mapCam(p, q, dt);
    if (menuOn) { this.spin += dt * .07; const a = this.spin; p.set(Math.sin(a) * 11, 5.2 + Math.sin(a * .7) * .8, Math.cos(a) * 11); q.setFromRotationMatrix(_m.lookAt(p, _a.set(0, innerHeight / innerWidth > .9 ? -1.9 : -1.2, 0), _Y)); fov = innerWidth < innerHeight ? 46 : 36; }
    if (this.k > 0) { const a = this.phi + S.az, asp = innerWidth / innerHeight, th = Math.tan(S.fov * PI / 360) * Math.min(asp, 1.3), need = (this.sepS = lerp(this.sepS ?? 1, this.pair ? this.sep || 0 : 0, f)) * Math.abs(Math.sin(S.az)) / 2 + .72, d = Math.max(S.d * .84, need / th + .25), P2 = V(S.c.x + Math.sin(a) * Math.cos(S.el) * d, S.c.y + Math.sin(S.el) * d, S.c.z + Math.cos(a) * Math.cos(S.el) * d); P2.y = Math.max(P2.y, .22); const Q2 = new THREE.Quaternion().setFromRotationMatrix(_m.lookAt(P2, S.c, _Y)); if (this.roll) Q2.multiply(_q.setFromAxisAngle(V(0, 0, 1), PI)); const k = this.k, F = V(0, 0, -1).applyQuaternion(q), T1 = p.clone().addScaledVector(F, -p.y / Math.min(F.y, -.05)).lerp(S.c, k), u1 = V(0, 1, 0).applyQuaternion(q).lerp(V(0, 1, 0).applyQuaternion(Q2), k); p.lerp(P2, k); q.setFromRotationMatrix(_m.lookAt(p, T1, u1.normalize())); /* Blick bleibt beim Schwenk am Brett */ fov = lerp(fov, S.fov, this.k); }
    if (this.sh > 0) { const a = this.sh ** 2 * .14 * (this.k > .5 ? 1 : 1.6), t = U.time.value * 38; p.x += Math.sin(t * 1.3) * a; p.y += Math.sin(t * 1.7 + 1) * a; p.z += Math.cos(t * 1.1 + 2) * a; q.multiply(_q.setFromAxisAngle(V(0, 0, 1), Math.sin(t) * a * .16)); this.sh = Math.max(0, this.sh - dt * 1.9); }
    camera.position.copy(p); camera.quaternion.copy(q); if (Math.abs(camera.fov - fov) > .001) { camera.fov = fov; camera.updateProjectionMatrix(); }
    camera.updateMatrixWorld();
    if (menuOn) sightCut.constant = 1e6; else { const n = sightCut.normal.set(0, 0, -1).applyQuaternion(q), k = this.k, at = _a.set(S.c.x * k, 0, S.c.z * k); sightCut.constant = -n.dot(at) + lerp(6.3, 1.7, k); }
  },
};
let menuOn = true;
function slowmo(s, real) { if (cfg.calm) return; clk.slowTo = s; clk.slowT = real; }

// ───────────────────────── 15. Bewegung ─────────────────────────
const figures = [];
const WALK = {
  p: { sb: 1, spine: [.12, 0, 0], wR: [-.3, -.2, .22, -.12, -.1, 1], wL: [.3, -.2, .22, .12, -.1, 1] }, k: { spine: [.06, 0, 0], wR: [-.16, -.12, .32, .12, .85, -.35] }, b: { wR: [-.3, -.18, .26, 0, 1, .12], wL: [.2, -.12, .3, 0, 1, .3], hem: [-.1, 0, 0] },
  q: { wR: [-.34, -.24, .06, -.45, -.4, .3], wL: [.34, -.24, .06, .45, -.4, .3], hem: [-.12, 0, 0] }, r: 'guard', n: 'guard',
};
WALK.h = WALK.k;
const SCRAPE = (d, v = .16) => snd.scrape(d, v);
async function glide(f, to, o = {}) { // geht oder gleitet geradlinig zum Ziel
  const from = f.pos.clone(), D = from.distanceTo(to); if (D < .01) return; const T = o.dur ?? (.42 + D * (f.type === 'r' ? .4 : .34)); let last = 0, st = 0; const cyc = f.def.horse ? 1.5 : f.type === 'k' ? .95 : .8;
  if (f.type === 'r') { SCRAPE(T, .2); f.jit = .5; }
  await tween(T, (k, r) => { f.pos.x = lerp(from.x, to.x, k); f.pos.z = lerp(from.z, to.z, k); const d = D * k; f.wp += (d - last) / cyc * TAU; last = d; const w = Math.min(1, r * 6, (1 - r) * 6) * (o.amp ?? 1); f.walk = w * 1.15; if (f.def.horse) f.gallop = w; const n = Math.floor(f.wp / PI); if (n !== st) { st = n; if (f.def.horse) snd.hoof(); else if (f.type === 'k' || f.type === 'h' || f.type === 'p') { snd.step(f.type === 'k' ? 1.5 : .9); fx.dust(V(f.pos.x, .02, f.pos.z), DUST.f, 2, .13, .3, .15); } else if (f.type === 'r') fx.dust(V(f.pos.x, .02, f.pos.z), DUST.f, 4, .26, .7, .2); } }, o.ease || 'sine');
  f.walk = f.gallop = 0; f.jit = 0;
}
async function leap(f, to, h = 1.25, o = {}) {
  const from = f.pos.clone(), D = from.distanceTo(to), T = o.dur ?? .62 + D * .1; f.to(f.def.horse ? 'leap' : o.pose || 'guard', .22, 'out'); snd.whoosh(.8); fx.dust(V(from.x, .03, from.z), DUST.f, 8, .25, .8, .3);
  await tween(T, k => { f.pos.x = lerp(from.x, to.x, k); f.pos.z = lerp(from.z, to.z, k); f.lift = 4 * h * k * (1 - k); }, 'lin'); f.lift = 0;
}
const setHi = (f, hi) => { const g = hi ? f.def.geo : f.def.lo; if (f.mesh.geometry !== g) f.mesh.geometry = g; };
async function rise(f) { f.busy = true; f.glowT = 1; if (f.def.ph && f.ped > 0) { SCRAPE(.3, .08); f.pedestal(0, .32); fx.dust(V(f.pos.x, .02, f.pos.z), DUST.f, 5, .2, .6, .1); } await f.to(WALK[f.type], .32); }
async function settle(f) { f.glowT = .16; f.turn(f.face, .35); const a = f.to('idle', .5); if (f.def.ph) { SCRAPE(.35, .08); fx.dust(V(f.pos.x, .02, f.pos.z), DUST.f, 6, .2, .6, .1); f.pedestal(1, .42); } await a; f.busy = false; }
async function travel(f, to) {
  await Promise.all([rise(f), f.turn(to, .3)]);
  if (f.def.horse) { await leap(f, to, 1.45); f.to('stomp', .1); snd.thud(.6); snd.hoof(); fx.dust(V(to.x, .03, to.z), DUST.f, 12, .3, 1.2, .3); cam.shake(.12); await wait(.12); } else await glide(f, to);
  await settle(f);
}

// ───────────────────────── 16. Zweikampf-Choreografien ─────────────────────────
const trails = {};
const WHITE = c3(.75, .85, 1), HOT = c3(1, .6, .25);
const trailOn = (f, on, both) => { for (const n of both ? ['R', 'L'] : ['R']) { const t = trails[n]; if (on) { t.h.length = 0; t.track(f, 'w' + n, f.def.tip); t.mesh.material.uniforms.c.value = TEAM[f.color].glow.clone().lerp(WHITE, .5); } t.on = on; } };
const slashPlane = (V0, dir, sx, sy) => { const right = V().crossVectors(dir, _Y).normalize(), s = right.multiplyScalar(sx).addScaledVector(_Y, sy).normalize(); return { n: V().crossVectors(dir, s).normalize(), p: V0.clone() }; };
const clash = (A, B, v = 1) => { const p = A.chest().lerp(B.chest(), .5); p.y += .12; snd.clang(v); fx.sparks(p, null, 30 * v, HOT, 2.6); flash(p, HOT, 16); cam.shake(.22); buzz(18); };
const boom = (p, o = {}) => { snd.shatter(o.v ?? 1); cam.shake(o.s ?? .6); fx.dust(p, o.col, o.n ?? 26, o.sz ?? .42, 1.5, .8); flash(p, o.glow || HOT, o.f ?? 34); finalPass.uniforms.uAb.value = 1; buzz([30, 30, 60]); };
async function exchange(A, B) { // Schlagabtausch, bevor es ernst wird
  const seq = Math.random() < .5 ? [[A, B], [B, A]] : [[B, A]];
  for (const [x, y] of seq) { cam.g.az += rnd(-.18, .18); trailOn(x, 1, x.type === 'q' || x.type === 'p'); snd.whoosh(.6); const a = x.to('light', .24, 'in'); y.to('parry', .2, 'out'); await a; clash(x, y); y.jit = .8; await wait(.09); y.jit = 0; trailOn(x, 0, 1); await Promise.all([x.to('guard', .26), y.to('guard', .3)]); }
}
const push = (f, dir, d, t = .18, e = 'out') => { const a = f.pos.clone(); return tween(t, k => { f.pos.x = a.x + dir.x * d * k; f.pos.z = a.z + dir.z * d * k; }, e); };
const ATT = {
  // Bauer: Kreuzhieb mit beiden Schwertern · doppelter Durchstoß
  p: [async (A, B, D) => {
    cam.aim({ az: D.s * 1.15, d: 2.7, el: .2 }); await A.to('wind', .32, 'out'); trailOn(A, 1, 1); snd.whoosh(); push(A, D.dir, .32, .16); await A.to('hit', .13, 'in'); const p = B.chest(); B.to('hurt', .18, 'out'); fx.sparks(p, D.dir, 18); snd.chop(.8); cam.shake(.25); slowmo(.25, .3);
    snd.whoosh(); push(A, D.dir, .1, .14); await A.to('hit2', .16, 'in'); fracture(B, { cuts: [slashPlane(p, D.dir, 1, -.75), slashPlane(p, D.dir, 1, .7)], levels: 2, hold: .75, sep: .42, dir: D.dir }); boom(p, { ...D.b, v: .7, s: .4, n: 14 }); await wait(.25); trailOn(A, 0, 1); await wait(.65);
  }, async (A, B, D) => {
    cam.aim({ az: D.s * 1.45, d: 2.5, el: .12 }); await A.to('stabW', .34, 'out'); trailOn(A, 1, 1); snd.whoosh(); push(A, D.dir, .42, .15); await A.to('stab', .14, 'in'); const p = B.chest(); snd.chop(1.1); snd.thud(.4); fx.sparks(p, D.dir, 34); cam.shake(.4); slowmo(.3, .35); B.to('hurt', .3, 'out'); B.jit = 1; trailOn(A, 0, 1);
    tween(.6, k => B.u.uCrack.value = k); cam.aim({ d: 2.1 }); await wait(.6); push(A, D.dir, -.4, .2); A.to('guard', .22, 'out'); await wait(.12); fracture(B, { levels: 5, force: 1.5, dir: D.dir }); boom(p, D.b); await wait(.6);
  }],
  // Turm: Rammstoß · Sturz aus der Höhe
  r: [async (A, B, D) => {
    cam.aim({ az: D.s * 1.0, d: 3.6, el: .16 }); push(A, D.dir, -.32, .5, 'sine'); SCRAPE(.5, .25); await A.to('lean', .5, 'out'); A.jit = .6; await wait(.12); snd.whoosh(1.4); SCRAPE(.3, .4); push(A, D.dir, 1.0, .24, 'in'); await A.to('ram', .22, 'in'); A.jit = 0; const p = B.chest(); fracture(B, { levels: 5, force: 3.1, dir: D.dir.clone().multiplyScalar(1.3), origin: p.clone().addScaledVector(D.dir, -.4) }); boom(p, { ...D.b, s: 1, n: 36, f: 50 }); snd.thud(1); shock(B.pos, D.b.glow, 1.7); crackGround(B.pos, D.b.glow); slowmo(.22, .5); await wait(.5); await A.to('guard', .4, 'back'); await wait(.25);
  }, async (A, B, D) => {
    cam.aim({ az: D.s * 1.2, d: 4.7, el: .1, c: D.mid.clone().setY(1.25) }); const a = A.pos.clone(), rune = decal(runeTex, B.pos, 1.7, D.b.glowA); tween(.4, k => rune.material.opacity = k * .8); A.to('high', .5); SCRAPE(1, .2); A.jit = .8; fx.dust(a, DUST.f, 14, .35, 1); B.look = null; tween(.9, () => rune.rotation.y += .03, 'lin');
    await tween(.85, k => { A.lift = 1.75 * k; A.pos.x = lerp(a.x, B.pos.x, k * k); A.pos.z = lerp(a.z, B.pos.z, k * k); fx.motes(V(A.pos.x, A.lift, A.pos.z), D.b.glowA, 1, .4, -.8); }, 'io'); B.to('parry', .25); A.jit = 0; await wait(.22); cam.aim({ c: D.mid.clone().setY(.6), d: 3.9 }); A.to('slam', .2); snd.whoosh(1.5); let hit = 0;
    await tween(.2, k => { A.lift = 1.75 * (1 - k); if (!hit && A.lift < B.h * .55) { hit = 1; fracture(B, { levels: 5, force: 2.7, origin: V(B.pos.x, .7, B.pos.z) }); } }, 'in'); A.lift = 0; boom(V(B.pos.x, .3, B.pos.z), { ...D.b, s: 1, n: 40, f: 50 }); snd.thud(1.2); shock(B.pos, D.b.glowA, 2.3); crackGround(B.pos, D.b.glowA, 2); rune.kill(.3); for (const f of figures) if (f !== A && f !== B && f.pos.distanceTo(B.pos) < 2.4) tween(.3, (k) => f.lift = .1 * Math.sin(k * PI), 'lin'); slowmo(.25, .45); await wait(.75);
  }],
  // Springer: Lanzenritt · Hufschlag
  n: [async (A, B, D) => {
    cam.aim({ az: D.s * 1.3, d: 3.8, el: .1 }); A.to('rear', .4, 'out'); snd.neigh(); await wait(.55); A.to('charge', .3); trailOn(A, 1); const S = A.pos.distanceTo(B.pos), a = A.pos.clone(); cam.aim({ az: D.s * .75, d: 2.9 }); let hit = 0; const p = B.chest();
    await tween(.42 + S * .14, (k, r) => { const d = S * k; A.pos.x = a.x + D.dir.x * d; A.pos.z = a.z + D.dir.z * d; A.gallop = Math.min(1, r * 5); A.wp += .32; if (Math.random() < .35) { snd.hoof(); fx.dust(V(A.pos.x, .03, A.pos.z), DUST.f, 2, .25, .5, .2); } if (!hit && S - d < .82) { hit = 1; fracture(B, { levels: 5, force: 2.7, dir: D.dir.clone().multiplyScalar(1.5).setY(.35), origin: p.clone().addScaledVector(D.dir, -.3) }); boom(p, { ...D.b, s: .8 }); fx.sparks(p, D.dir, 40); snd.chop(1); slowmo(.2, .55); } }, 'in'); A.gallop = 0; trailOn(A, 0); await A.to('rear', .35, 'out'); snd.neigh(); await wait(.35);
  }, async (A, B, D) => {
    cam.aim({ az: D.s * 1.35, d: 3.2, el: .06 }); const S = A.pos.distanceTo(B.pos); if (S > 1.05) await leap(A, B.pos.clone().addScaledVector(D.dir, -.92), .7, { dur: .5 }); snd.hoof(); snd.neigh(); await A.to('rear', .3, 'out'); B.to('parry', .3); await A.to({ ...POSE.n.rear, fL: [-.5, 0, 0], fR: [-1.3, 0, 0], body: [-1, 0, 0] }, .22); await A.to({ ...POSE.n.rear, body: [-1.02, 0, 0] }, .2); snd.whoosh(1.2); push(A, D.dir, .35, .13, 'in'); await A.to('stomp', .13, 'in'); const p = B.chest(); fracture(B, { levels: 5, force: 2.1, dir: V(D.dir.x * .7, -.6, D.dir.z * .7), origin: V(B.pos.x, B.h, B.pos.z).addScaledVector(D.dir, -.2) }); boom(p, { ...D.b, s: .9 }); snd.thud(1); crackGround(B.pos, D.b.glow, 1.4); shock(B.pos, D.b.glow, 1.4); slowmo(.25, .45); await wait(.7);
  }],
  // Läufer: Schwebezauber · Blitzstrahl
  b: [async (A, B, D) => {
    cam.aim({ az: D.s * 1.0, d: 3.9, el: .14 }); const G = D.b.glowA, r1 = decal(runeTex, B.pos, 1.6, G), r2 = decal(runeTex, A.pos, 1.1, G); for (const r of [r1, r2]) tween(.4, k => r.material.opacity = k); snd.magic(1.4); await A.to('raise', .5); A.to('grasp', .4); B.to('hurt', .7); B.jit = .35; cam.aim({ c: D.mid.clone().setY(1.05), el: .05, d: 3.6 }); const y = V(B.pos.x, .2, B.pos.z);
    await tween(1.05, (k, r) => { B.lift = 1.0 * k; B.g.rotation.y += .022; B.u.uCrack.value = r * .9; r1.rotation.y += .04; r2.rotation.y -= .03; y.y = B.lift + .5; if (Math.random() < .8) fx.motes(y, G, 2, .5, .9, B.chest()); }, 'sine'); snd.magic(.8); B.jit = 1.6; cam.aim({ d: 3 }); await wait(.25); await A.to('crush', .16, 'in'); const p = B.chest(); fracture(B, { levels: 5, force: 2.6, origin: p }); boom(p, { ...D.b, glow: G, f: 90, s: .7 }); fx.motes(p, G, 60, .5, 1.6); snd.zap(); shock(B.pos, G, 1.8); slowmo(.2, .5); r1.kill(.5); r2.kill(.6); await wait(.8);
  }, async (A, B, D) => {
    cam.aim({ az: D.s * 1.2, d: 3.8, el: .15 }); const G = D.b.glowA, r2 = decal(runeTex, A.pos, 1.1, G); tween(.3, k => r2.material.opacity = k); await A.to('raise', .4); for (let i = 0; i < 14; i++) fx.motes(A.world('wR', A.def.orb).add(V(rnd(-.5, .5), rnd(-.5, .5), rnd(-.5, .5))), G, 2, .1, 0, A.world('wR', A.def.orb)); snd.magic(); const bub = bubble(D.b.glow); bub.position.copy(B.chest()); bub.scale.set(1, 1.45, 1); B.to('parry', .3); tween(.3, k => bub.material.uniforms.k.value = k * .8); await wait(.4); A.to('cast', .16, 'in'); await wait(.12);
    const bolt = new Bolt(G); snd.zap(); let n = 0; cam.shake(.3); await tween(.85, (k, r) => { const o = A.world('wR', A.def.orb), p = B.chest(), e = p.clone().addScaledVector(o.clone().sub(p).normalize(), r < .6 ? .55 : .1); bolt.set(o, e, .13); bub.material.uniforms.hit.value = .5 + r + rnd(.4); flash(e, G, 13); if (++n % 3 === 0) { fx.sparks(e, D.dir.clone().negate(), 4, G, 2); cam.shake(.07); } if (n % 14 === 0) snd.zap(); if (r >= .6 && bub.parent) { bub.kill(); snd.clang(1); fx.motes(p, D.b.glow, 40, .6, 1); B.to('hurt', .2); B.jit = 1.4; } if (r > .6) B.u.uCrack.value = (r - .6) * 2.8; }, 'lin');
    const p = B.chest(); fracture(B, { levels: 5, force: 3, dir: D.dir, origin: p.clone().addScaledVector(D.dir, -.2) }); boom(p, { ...D.b, glow: G, f: 90, s: .9 }); slowmo(.22, .45); await tween(.12, k => bolt.m.uniforms.k.value = 1 - k); bolt.dispose(); r2.kill(.5); await wait(.7);
  }],
  // Dame: Klingenwirbel · Kreuzsprung
  q: [async (A, B, D) => {
    cam.aim({ az: D.s * 1.25, d: 3.1, el: .2 }); await A.to('spin', .3); trailOn(A, 1, 1); const a = A.pos.clone(), r0 = A.g.rotation.y, S = a.distanceTo(B.pos), p = B.chest(), end = S + .62; let w = 0, c = 0; cam.aim({ az: D.s * 1.7 });
    await tween(.95, (k, r) => { A.g.rotation.y = r0 + TAU * 3 * k; const q = smooth(.05, 1, r) * end, side = Math.sin(r * PI) * .34; A.pos.x = a.x + D.dir.x * q + D.right.x * side * D.s; A.pos.z = a.z + D.dir.z * q + D.right.z * side * D.s; const n = Math.floor(r * 6); if (n !== w) { w = n; snd.whoosh(.8); } if (r > .35 && r < .8 && Math.random() < .3 && c < 5) { c++; fx.sparks(p.clone().setY(rnd(.4, B.h)), D.dir, 14); snd.chop(.6); B.jit = 1; } }, 'sine'); trailOn(A, 0, 1); B.jit = 0; A.g.rotation.y = r0;
    A.to({ ...POSE.q.idle, wR: [-.42, -.2, .1, -.7, -.5, .1], wL: [.42, -.2, .1, .7, -.5, .1] }, .25, 'out'); cam.aim({ d: 2.7, az: D.s * 1.35 }); slowmo(.55, .4); await wait(.5); const h = B.h, cut = (y, t) => ({ n: V(D.right.x * t, 1, D.right.z * t).normalize(), p: V(B.pos.x, y, B.pos.z) }); snd.chop(1); fracture(B, { cuts: [cut(h * .74, .3), cut(h * .5, -.25), cut(h * .28, .2)], levels: 1, hold: .8, sep: .16, dir: D.dir.clone().multiplyScalar(-.5), spin: 3 }); boom(p, { ...D.b, v: .4, s: .3, n: 12, f: 12 }); await wait(1.0); A.turn(B.pos, .3);
  }, async (A, B, D) => {
    cam.aim({ az: D.s * 1.0, d: 3.5, el: .08 }); A.to('crossW', .3, 'out'); await wait(.22); const S = A.pos.distanceTo(B.pos); trailOn(A, 1, 1); snd.whoosh(1.2); const a = A.pos.clone(); await tween(.46, k => { A.pos.x = a.x + D.dir.x * (S - .62) * k; A.pos.z = a.z + D.dir.z * (S - .62) * k; A.lift = 3.2 * k * (1 - k); if (k > .62 && !A.x) { A.x = 1; A.to('cross', .13, 'in'); snd.whoosh(1.4); } }, 'lin'); A.x = 0; A.lift = 0; const p = B.chest(); fracture(B, { cuts: [slashPlane(p, D.dir, 1, -1.1), slashPlane(p, D.dir, 1, 1.1)], levels: 2, hold: .8, sep: .62, dir: D.dir, spin: 2.5 }); boom(p, { ...D.b, v: .7, s: .55 }); fx.sparks(p, D.dir, 40); snd.chop(1.2); slowmo(.18, .55); await wait(.3); trailOn(A, 0, 1); await wait(.6);
  }],
  // König: Rundhieb · Scheitelhau
  k: [async (A, B, D) => {
    cam.aim({ az: D.s * .95, d: 3.2, el: .16 }); await A.to('sweepW', .5, 'out'); await wait(.12); trailOn(A, 1); snd.whoosh(1.5); push(A, D.dir, .28, .2); await A.to('sweepM', .13, 'in'); const p = V(B.pos.x, B.h * .6, B.pos.z); fracture(B, { cuts: [{ n: V(D.right.x * .14, 1, D.right.z * .14).normalize(), p }], levels: 3, hold: .95, sep: .5, dir: D.dir.clone().addScaledVector(D.right, -.5), spin: 5 }); boom(p, { ...D.b, v: .8, s: .6 }); fx.sparks(p, D.right.clone().negate(), 46); snd.chop(1.2); slowmo(.2, .55); await A.to('sweep', .22, 'out'); trailOn(A, 0); await wait(.75);
  }, async (A, B, D) => {
    cam.aim({ az: D.s * 1.1, d: 3.3, el: .06 }); await A.to('wind', .5, 'out'); B.to('parry', .3); await wait(.15); trailOn(A, 1); snd.whoosh(1.6); push(A, D.dir, .3, .16); await A.to('hit', .16, 'in'); const p = B.chest(); fracture(B, { cuts: [{ n: D.right.clone().addScaledVector(_Y, .08).normalize(), p }], levels: 3, hold: .9, sep: .85, spin: 2.2, dir: D.dir.clone().multiplyScalar(.4) }); boom(p, { ...D.b, v: .9, s: .9, f: 50 }); snd.chop(1.2); snd.thud(1); fx.sparks(p, V(0, 1, 0), 50); crackGround(B.pos, D.b.glowA, 1.4); slowmo(.18, .6); await wait(.2); trailOn(A, 0); await wait(.8);
  }],
};
const REACH = { p: .82, r: 1.1, n: 2.2, b: 1.75, q: 1.0, k: 1.05, h: 1.0 };
let duelOn = false, skipping = false;
function spectators(p) { for (const f of figures) f.look = p; }
function stage(A, B, dur = .95) { // Kamera und Licht auf zwei Figuren richten
  duelOn = true; document.body.classList.add('duel'); setHi(A, 1); setHi(B, 1);
  const dir = V().subVectors(B.pos, A.pos).setY(0), S = dir.length(); dir.normalize(); const right = V().crossVectors(dir, _Y).normalize(); const reach = A.type === 'n' ? Math.min(S, 2.2) : Math.min(S, REACH[A.type]), mid = B.pos.clone().addScaledVector(dir, -reach * .5).setY(.72);
  // Kameraseite mit der freieren Sicht wählen
  cam.phi = Math.atan2(dir.x, dir.z); const block = s => { const a = cam.phi + s * 1.2, e = V(mid.x + Math.sin(a) * 3.4, 0, mid.z + Math.cos(a) * 3.4); let n = 0; for (const f of figures) if (f !== A && f !== B) { const t = clamp(((f.pos.x - mid.x) * (e.x - mid.x) + (f.pos.z - mid.z) * (e.z - mid.z)) / 11.56), d = Math.hypot(f.pos.x - lerp(mid.x, e.x, t), f.pos.z - lerp(mid.z, e.z, t)); if (d < .8) n += t > .15 ? 1 : .3; } return n + rnd(.4); };
  const s = block(1) < block(-1) ? 1 : -1; cam.roll = vw() === 'table' && A.color === 'b' ? 1 : 0; document.body.classList.toggle('roll', !!cam.roll);
  const D = { dir, right, s, mid, b: { col: DUST[B.color], glow: TEAM[B.color].glow, glowA: TEAM[A.color].glow } };
  cam.aim({ c: mid.clone(), az: s * .8, el: .34, d: 4.4, fov: 38 }, true); cam.pair = [A, B]; cam.sepS = S; spectators(mid); snd.whoosh(.5);
  L.duel.position.set(mid.x + right.x * s * 2.5, 5.2, mid.z + right.z * s * 2.5); L.duel.target.position.copy(mid); tween(.7, k => { L.duel.intensity = 30 * k; scene.environmentIntensity = lerp(.62, .55, k); });
  if (A.type === 'k' || A.type === 'h' || A.type === 'q' || A.type === 'p') wait(.45).then(() => snd.draw()); const zoom = tween(dur, k => cam.k = k, 'io'); cam.aim({ az: s * 1.3, el: .18, d: 3.5 });
  return { D, zoom, reach, S };
}
function unstage(dur = .95) {
  cam.pair = null; duelOn = false; document.body.classList.remove('duel'); spectators(null); tween(dur * .85, k => { L.duel.intensity = 30 * (1 - k); scene.environmentIntensity = lerp(.55, .62, k); });
  return tween(dur, k => cam.k = 1 - k, 'io');
}
async function duel(A, B, dest, variant) {
  const mode = cfg.duel; A.busy = B.busy = true;
  if (mode === 'off') { await Promise.all([rise(A), A.turn(B.pos, .3)]); const D = V().subVectors(B.pos, A.pos), n = D.clone().normalize(); await glide(A, B.pos.clone().addScaledVector(n, -.75)); const p = B.chest(); A.to(A.def.horse ? 'light' : 'light', .16, 'in'); await wait(.14); fracture(B, { levels: 4, force: 2, dir: n }); boom(p, { col: DUST[B.color], s: .4, f: 20 }); await wait(.35); await glide(A, dest); drop(B); await settle(A); return; }
  const { D, zoom, reach, S } = stage(A, B), { dir } = D; if (mode === 'fast') clk.scale = 1.55;
  await Promise.all([rise(A), rise(B), A.turn(B.pos, .35), B.turn(A.pos, .45)]);
  const stand = B.pos.clone().addScaledVector(dir, -reach); if (S - reach > .05) await glide(A, stand); await Promise.all([zoom, A.to('guard', .28), B.to('guard', .28)]);
  await wait(.12); if (mode === 'full' && A.type !== 'n' && A.type !== 'b' && A.type !== 'r') await exchange(A, B);
  B.turn(A.pos, .1); const list = ATT[A.type]; await list[variant ?? (A.last = Math.floor(rnd(list.length)))](A, B, D);
  drop(B); trailOn(A, 0, 1); trails.R.clear(); trails.L.clear(); cam.aim({ el: .4, d: 4.6 });
  const back = (async () => { await wait(.15); A.to(WALK[A.type], .3); if (A.pos.distanceTo(dest) > .05) { await A.turn(dest, .22); await glide(A, dest); } await settle(A); setHi(A, 0); })();
  await wait(.25); await Promise.all([back, unstage()]); clk.scale = 1;
}
function drop(f) { const i = figures.indexOf(f); if (i >= 0) figures.splice(i, 1); f.dispose(); }
async function promote(f, t) { // Verwandlung in einer Lichtsäule
  const p = f.pos.clone(), G = TEAM[f.color].glow, r = decal(runeTex, p, 1.5, G); tween(.3, k => r.material.opacity = k); snd.magic(1.6); f.busy = true; f.rimT = 1; for (let i = 0; i < 6; i++) wait(i * .1).then(() => fx.motes(p, G, 16, .4, 1.5)); await tween(.7, k => { f.u.uDissolve.value = k; r.rotation.y += .05; }, 'lin'); drop(f); flash(V(p.x, 1, p.z), G, 60); shock(p, G, 1.6); const n = spawn(t, f.color, f.sq); n.u.uDissolve.value = 1; n.to('win', .01); await tween(.7, k => n.u.uDissolve.value = 1 - k, 'lin'); r.kill(.6); await wait(.3); await n.to('idle', .5); return n;
}
async function kingFalls(K, winner) { // Matt: Der König kniet nieder und zerfällt
  duelOn = true; document.body.classList.add('duel'); setHi(K, 1); const c = K.pos.clone().setY(.75); cam.phi = K.g.rotation.y; cam.roll = vw() === 'table' && winner === 'b' ? 1 : 0; cam.aim({ c, az: -.9, el: .3, d: 4.6, fov: 36 }, true); spectators(c); cam.aim({ az: .55, el: .12, d: 2.9 }); L.duel.position.set(c.x + 1.5, 5.4, c.z + 1.5); L.duel.target.position.copy(c); tween(.8, k => L.duel.intensity = 30 * k); K.busy = true; snd.check();
  await Promise.all([tween(1.2, k => cam.k = k), rise(K)]); await K.to('hurt', .5); await wait(.2); await K.to('kneel', .9, 'in'); snd.thud(.6); cam.shake(.25); fx.dust(K.pos, DUST[K.color], 12, .3, .8); snd.clang(.5); await wait(.5); snd.fanfare(); for (const f of figures) if (f.color === winner) { f.busy = true; wait(rnd(.5)).then(() => f.to('win', .7)); }
  K.jit = .3; await tween(1.3, k => K.u.uCrack.value = k * 1.1); const p = K.chest(); fracture(K, { levels: 5, force: 1.5, life: 3 }); boom(p, { col: DUST[K.color], glow: TEAM[K.color].glow, f: 70 }); drop(K); slowmo(.25, .7); cam.aim({ el: .5, d: 5.4, az: 1.2 }); await wait(1.7); duelOn = false; document.body.classList.remove('duel'); spectators(null); tween(1, k => L.duel.intensity = 30 * (1 - k)); await tween(1.4, k => cam.k = 1 - k);
}
