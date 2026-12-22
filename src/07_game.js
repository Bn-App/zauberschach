// ───────────────────────── 17. Partie ─────────────────────────
const chess = new Chess();
let sel = null, legal = [], locked = true, over = null, clocks = { w: 0, b: 0 }, lastMove = null, tick0 = 0;
const at = sq => figures.find(f => f.sq === sq);
const sqPos = sq => V(sq.charCodeAt(0) - 97 - 3.5, 0, 3.5 - (sq.charCodeAt(1) - 49));
const LET = { p: '', n: 'S', b: 'L', r: 'T', q: 'D', k: 'K' }, NAME = { p: 'Bauer', n: 'Springer', b: 'Läufer', r: 'Turm', q: 'Dame', k: 'König' };
const de = san => san.replace(/[NBRQK]/g, c => LET[c.toLowerCase()]);
function spawn(t, c, sq) { const f = new Figure(t, c); setHi(f, 0); f.sq = sq; f.pos.copy(sqPos(sq)); f.lastPos.copy(f.pos); if (glyphMat && !run.on) addGlyph(f); figures.push(f); return f; }
function syncBoard(magic) { // Figuren an die Stellung angleichen
  const want = {}; for (const r of chess.board()) for (const s of r) if (s) want[s.square] = s; const pool = [];
  for (const f of [...figures]) { const w = want[f.sq]; if (w && w.type === f.type && w.color === f.color && !f.u.uCrack.value) { delete want[f.sq]; f.busy = false; f.lift = 0; f.jit = 0; f.pos.copy(sqPos(f.sq)); f.ped = 1; f.glowT = .16; f.g.rotation.y = f.face; f.to('idle', .4); } else pool.push(f); }
  for (const s of Object.values(want)) { const i = pool.findIndex(f => f.type === s.type && f.color === s.color && !f.u.uCrack.value); if (i >= 0) { const f = pool.splice(i, 1)[0]; f.sq = s.square; const a = f.pos.clone(), b = sqPos(s.square); f.busy = true; f.g.rotation.y = f.face; f.to('idle', .3); f.ped = 1; f.glowT = .16; tween(magic ? .55 : .001, k => { f.pos.lerpVectors(a, b, k); f.lift = Math.sin(k * PI) * .6; }).then(() => { f.lift = 0; f.busy = false; }); } else { const f = spawn(s.type, s.color, s.square); if (magic) { f.u.uDissolve.value = 1; tween(.8, k => f.u.uDissolve.value = 1 - k, 'lin'); fx.motes(f.pos, TEAM[s.color].glow, 14, .3, 1); } } }
  for (const f of pool) drop(f);
}

// Feldmarkierungen
let marks, glyphMat = null;
function buildMarks() {
  const g = new THREE.PlaneGeometry(1, 1); g.rotateX(-PI / 2); const mk = (n, frag) => { const m = new THREE.InstancedMesh(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { c: { value: c3(1, 1, 1) }, k: { value: 1 }, uTime: U.time }, polygonOffset: true, polygonOffsetFactor: -5, vertexShader: 'varying vec2 u; void main(){u=uv*2.-1.; gl_Position=projectionMatrix*modelViewMatrix*instanceMatrix*vec4(position,1.);}', fragmentShader: 'varying vec2 u; uniform vec3 c; uniform float k,uTime; void main(){ float d=length(u),a=0.; vec2 q=abs(u); float b=max(q.x,q.y); ' + frag + ' gl_FragColor=vec4(c*a*k,1.);}' }), n); m.count = 0; m.frustumCulled = false; m.renderOrder = 4; scene.add(m); return m; };
  marks = { sel: mk(1, 'a=(smoothstep(.1,.0,abs(b-.93))*1.1+smoothstep(.45,1.,b)*.28)*step(b,1.)*(.85+.15*sin(uTime*4.));'), mv: mk(28, 'a=smoothstep(.3,.16,d)*(.75+.2*sin(uTime*3.))+smoothstep(.06,.0,abs(d-.4))*.55+smoothstep(.8,.0,d)*.12;'), cap: mk(8, 'a=smoothstep(.09,.0,abs(b-.92))*1.3+smoothstep(.35,1.,b)*step(b,1.)*(.5+.2*sin(uTime*5.));'), last: mk(2, 'a=smoothstep(.2,1.,b)*step(b,.98)*.2;'), chk: mk(1, 'a=smoothstep(1.,.2,d)*(.8+.5*sin(uTime*6.));'), crk: mk(8, 'float n=abs(sin(u.x*7.+sin(u.y*9.)*1.6)*cos(u.y*6.+u.x*3.)); a=(smoothstep(.16,.0,n)*1.4+.12)*step(b,.98)*(.75+.25*sin(uTime*7.));'), thr: mk(64, 'a=smoothstep(.1,.0,abs(b-.9))*.55*step(.35,fract((u.x+u.y)*2.+uTime*.25))+smoothstep(.5,1.,b)*step(b,1.)*.22;') }; marks.crk.material.uniforms.c.value = c3(1.6, .75, .1); marks.thr.material.uniforms.c.value = c3(1.1, .1, .04);
  marks.last.material.uniforms.c.value = c3(.85, .75, .45); marks.chk.material.uniforms.c.value = c3(1.3, .06, .03); marks.cap.material.uniforms.c.value = c3(1.4, .12, .05);
}
const setMark = (k, list) => { const m = marks[k]; list.forEach((s, i) => { const p = sqPos(s); m.setMatrixAt(i, _mm.makeScale(.98, 1, .98).setPosition(p.x, .012, p.z)); }); m.count = list.length; m.instanceMatrix.needsUpdate = true; };
function showMarks() {
  const G = TEAM[chess.turn()].glow.clone().multiplyScalar(1.15); marks.sel.material.uniforms.c.value = marks.mv.material.uniforms.c.value = chess.turn() === 'w' ? c3(.4, .85, 1.1) : c3(1.2, .6, .2);
  setMark('sel', sel ? [sel] : []); setMark('mv', sel && cfg.hints ? [...new Set(legal.filter(m => !m.captured).map(m => m.to))] : []); setMark('cap', sel && cfg.hints ? [...new Set(legal.filter(m => m.captured).map(m => m.to))] : []); setMark('last', lastMove ? [lastMove.from, lastMove.to] : []);
  const k = chess.inCheck() && figures.find(f => f.type === 'k' && f.color === chess.turn()); setMark('chk', k ? [k.sq] : []);
}
function select(sq) {
  const o = sel && at(sel); if (o) { o.rimT = 0; o.glowT = .16; if (!o.moving) { o.busy = false; o.to('idle', .35); } } sel = sq; legal = sq ? chess.moves({ square: sq, verbose: true }) : [];
  if (sq) { const f = at(sq); f.rimT = .8; f.glowT = 1; f.busy = true; f.to(f.def.horse ? { ...POSE.n.idle, hneck: [-.25, 0, 0], jaw: [.3, 0, 0], body: [-.75, 0, 0] } : f.type === 'p' ? { ...POSE.p.idle, head: [-.7, 0, 0], spine: [.25, 0, 0] } : { ...WALK[f.type === 'r' ? 'x' : f.type] || POSE.r.guard }, .3); snd.tap(); buzz(8); } showMarks();
}
function tapSquare(cand) { // cand: mögliche Felder unter dem Finger, wichtigstes zuerst
  if (run.on) return runTap(cand); if (locked || over) return; if (sel) { const t = cand.find(s => legal.some(m => m.to === s)); if (t) { const ms = legal.filter(m => m.to === t); return ms.length > 1 ? askPromotion(ms) : play(ms[0]); } }
  const own = cand.find(s => { const p = chess.get(s); return p && p.color === chess.turn(); }); if (own && own !== sel) select(own); else if (sel) select(null);
}
let playing = false;
async function play(mv) { playing = true; try { await playMove(mv); } finally { playing = false; } if (!over && !menuOn) unlock(); }
async function playMove(mv) {
  const from = at(mv.from); locked = true; thinkId++; thinking = false; from.moving = true; select(null); const m = chess.move({ from: mv.from, to: mv.to, promotion: mv.promotion }); lastMove = m; const me = m.color; if (cfg.clock) clocks[me] += (CLOCK[cfg.clock].inc || 0); setMark('chk', []); setMark('last', [m.from, m.to]); save(); hud(); turnAt = 0;
  const to = sqPos(m.to);
  if (m.captured) { const v = at(m.flags.includes('e') ? m.to[0] + m.from[1] : m.to); from.sq = m.to; v.sq = null; await duel(from, v, to); } else {
    from.sq = m.to; const jobs = [travel(from, to)]; if (m.flags.includes('k') || m.flags.includes('q')) { const r = at((m.flags.includes('k') ? 'h' : 'a') + m.from[1]), t = (m.flags.includes('k') ? 'f' : 'd') + m.from[1]; r.sq = t; jobs.push((async () => { await wait(.5); const a = r.pos.clone(), b = sqPos(t); r.busy = true; SCRAPE(.9, .25); r.to('high', .3); await tween(1, k => { r.pos.lerpVectors(a, b, k); r.lift = Math.sin(k * PI) * 2; }, 'io'); r.lift = 0; snd.thud(.7); cam.shake(.25); fx.dust(b, DUST.f, 14, .35, 1.2); shock(b, TEAM[r.color].glow, 1.1); await settle(r); })()); } await Promise.all(jobs);
  }
  from.moving = false; if (m.promotion) await promote(from, m.promotion);
  await finishTurn(true);
}
async function finishTurn(swing) {
  const t = chess.turn(); if (chess.isCheckmate()) { showMarks(); await wait(.3); await kingFalls(figures.find(f => f.type === 'k' && f.color === t), t === 'w' ? 'b' : 'w'); return finish(t === 'w' ? 'b' : 'w', 'Schachmatt'); }
  if (chess.isStalemate()) return finish(null, 'Patt'); if (chess.isInsufficientMaterial()) return finish(null, 'Zu wenig Material'); if (chess.isThreefoldRepetition()) return finish(null, 'Dreifache Wiederholung'); if (chess.isDrawByFiftyMoves?.() ?? chess.isDraw()) return finish(null, '50-Züge-Regel');
  if (chess.inCheck()) { snd.check(); buzz([40, 60, 40]); } showMarks(); hud(); if (swing) await swingTo(t);
}
let turnAt = 0;
// ── Computergegner
const solo = () => cfg.opp === 'cpu', vw = () => run.on || solo() ? 'solo' : cfg.view, cpuTurn = () => solo() && chess.turn() !== cfg.me;
let engine = null, thinkId = 0, thinking = false;
function unlock() { turnAt = performance.now(); if (cpuTurn()) askEngine(); else { locked = false; hud(); } }
function askEngine() {
  locked = true; thinking = true; const id = ++thinkId, t0 = performance.now(); hud(); engine ||= runWorker(makeEngine, 'const E=F();self.onmessage=e=>{const q=e.data;let r=null;try{r=E.think(q)}catch(x){r={err:String(x)}}postMessage({id:q.id,r})}', null, d => engine.got?.(d));
  engine.got = async d => { if (d.id !== thinkId) return; await new Promise(f => setTimeout(f, Math.max(0, 650 - performance.now() + t0))); if (d.id !== thinkId || over || menuOn || !cpuTurn()) return; const L = chess.moves({ verbose: true }), m = L.find(x => x.from + x.to + (x.promotion || '') === d.r?.move) || pick(L); if (d.r?.err) console.warn('Engine', d.r.err); thinking = false; play(m); };
  engine.post({ id, level: +cfg.lvl, ms: cfg.clock ? Math.max(120, clocks[chess.turn()] * 28) : undefined, moves: chess.history({ verbose: true }).map(m => m.from + m.to + (m.promotion || '')) });
}
async function swingTo(c) { const a = cam.pend, b = (solo() ? cfg.me : c) === 'w' ? 1 : -1; if (a === b) return; if (cfg.view === 'fix' && !solo()) { cam.pend = b; return; } await tween(vw() === 'table' ? .8 : 1.5, k => cam.pend = lerp(a, b, k), 'io'); }
function finish(w, why) { over = { w, why }; locked = true; thinkId++; thinking = false; turnAt = 0; save(); hud(); setMark('chk', []); for (const n of ['e1', 'e2']) { $(n).querySelector('b').textContent = !w ? 'Remis' : !solo() ? `${TEAM[w].name} gewinnt` : w === cfg.me ? 'Du gewinnst' : 'Computer gewinnt'; $(n).querySelector('span').textContent = why; } document.body.classList.add('over'); }
function resetFigures() { clearDebris(); clk.scale = 1; document.body.classList.remove('over', 'duel'); syncBoard(true); }
function newGame() { thinkId++; thinking = false; chess.reset(); over = null; sel = null; legal = []; lastMove = null; clocks = { w: CLOCK[cfg.clock]?.t || 0, b: CLOCK[cfg.clock]?.t || 0 }; for (const f of [...figures]) drop(f); resetFigures(); save(); hud(); showMarks(); enter(); }
async function enter() { closeMenu(); cam.fit(); const busy = playing; if (!busy) cam.pend = (solo() ? cfg.me : chess.turn()) === 'w' ? 1 : -1; locked = true; await wait(.7); if (!over && !playing && !menuOn && !thinking) unlock(); hud(); showMarks(); }
function undo() { // gegen den Computer geht es zurück bis zum eigenen Zug
  const n = chess.history().length; if (playing || (locked && !over && !thinking) || !n || (solo() && n < 2 && cfg.me === 'b')) return; thinkId++; thinking = false; over = null; document.body.classList.remove('over'); select(null); chess.undo(); if (cpuTurn() && chess.history().length) chess.undo();
  const h = chess.history({ verbose: true }); lastMove = h[h.length - 1] || null; resetFigures(); locked = true; const id = thinkId; swingTo(chess.turn()).then(() => { if (id === thinkId && !menuOn && !over) unlock(); }); save(); hud(); showMarks(); snd.magic(.6);
}

// ───────────────────────── 18. Oberfläche ─────────────────────────
const CLOCK = { 5: { t: 300 }, 10: { t: 600 }, 15: { t: 900, inc: 10 }, 30: { t: 1800 } };
const fmt = s => { s = Math.max(0, Math.ceil(s)); return Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0'); };
const icon = (t, c) => `<svg viewBox="0 0 24 24" class="${c}" aria-hidden="true"><path fill-rule="evenodd" d="${GLYPH[t]}"/></svg>`;
function hud() {
  const v = { p: 1, n: 3, b: 3, r: 5, q: 9 }, cap = { w: [], b: [] }; let d = 0; for (const m of chess.history({ verbose: true })) if (m.captured) cap[m.color].push(m.captured); for (const r of chess.board()) for (const s of r) if (s && v[s.type]) d += s.color === 'w' ? v[s.type] : -v[s.type];
  for (const c of ['w', 'b']) { const e = $('b' + c), on = !over && chess.turn() === c; e.classList.toggle('on', on); e.querySelector('.st').textContent = over ? (over.w ? (over.w === c ? 'Sieg' : 'Niederlage') : 'Remis') : on ? (chess.inCheck() ? 'Schach!' : thinking ? 'denkt nach' : 'am Zug') : 'wartet'; e.querySelector('.nm b').textContent = !solo() ? TEAM[c].name : c === cfg.me ? 'Du' : 'Computer'; const a = c === 'w' ? d : -d; e.querySelector('.cap').innerHTML = cap[c].sort((x, y) => v[y] - v[x]).map(t => icon(t, c === 'w' ? 'b' : 'w')).join('') + (a > 0 ? `<i>+${a}</i>` : ''); e.querySelector('.ck').textContent = cfg.clock ? fmt(clocks[c]) : ''; }
}
function askPromotion(ms) { const p = $('promo'); p.className = chess.turn() === 'b' && vw() === 'table' ? 'flip open' : 'open'; p.querySelector('div').innerHTML = ['q', 'r', 'b', 'n'].map(t => `<button data-t="${t}" aria-label="${NAME[t]}">${icon(t, chess.turn())}<span>${NAME[t]}</span></button>`).join(''); p.onclick = e => { const b = e.target.closest('button'); p.className = ''; if (b) play(ms.find(m => m.promotion === b.dataset.t)); }; }
const OPT = { opp: 'human', lvl: '2', me: 'w', view: 'table', duel: 'full', clock: '', sound: true, haptic: true, hints: true, sym: false, eco: false, calm: matchMedia('(prefers-reduced-motion: reduce)').matches };
const cfg = { ...OPT };
const KEY = 'zauberschach.v1';
const state = () => ({ m: chess.history({ verbose: true }).map(m => m.from + m.to + (m.promotion || '')), cfg, clocks, over, tilt: cam.tilt });
function save() { try { localStorage.setItem(KEY, JSON.stringify(state())); } catch (e) { } }
function load(o) { if (!o) return; for (const k in OPT) if (typeof o.cfg?.[k] === typeof OPT[k]) cfg[k] = o.cfg[k]; if (o.tilt > .05 && o.tilt < 1.2) cam.tilt = o.tilt; try { for (const m of o.m || []) lastMove = chess.move({ from: m.slice(0, 2), to: m.slice(2, 4), promotion: m[4] }); } catch (e) { } if (o.clocks) clocks = { w: +o.clocks.w || 0, b: +o.clocks.b || 0 }; over = o.over || null; }
let draft = {}; // Auswahl für die nächste Partie, gilt erst beim Start
function page(n) { if (n === 'setup') draft = { opp: cfg.opp, lvl: cfg.lvl, me: cfg.me, view: cfg.view, clock: cfg.clock }; $('panel').dataset.pg = n; $('panel').scrollTop = 0; menuState(); }
function openMenu() { if (run.on) return runPause(); $('panel').dataset.pg = 'home'; menuOn = true; turnAt = 0; thinkId++; thinking = false; if (!playing) locked = true; if (sel) select(null); document.body.classList.add('menu'); menuState(); }
function closeMenu() { menuOn = false; document.body.classList.remove('menu'); }
function menuState() {
  const h = chess.history(), run = h.length && !over; $('cont').hidden = !run; $('resign').hidden = !run; $('draw').hidden = !run || solo(); $('mvd').hidden = !h.length; $('acts').hidden = !run; $('lose').hidden = !run; const from = b => b.closest('.pg').dataset.pg === 'setup' ? draft : cfg; document.querySelectorAll('[data-if]').forEach(e => { const [a, b] = e.dataset.if.split('-'); e.hidden = b ? !run || b !== cfg.opp : a !== draft.opp; }); $('newg').classList.toggle('pri', !run); document.querySelectorAll('[data-o]').forEach(b => b.setAttribute('aria-pressed', String(from(b)[b.dataset.o]) === b.dataset.v)); let t = ''; h.forEach((s, i) => { t += (i % 2 ? ' ' : (i ? '   ' : '') + (i / 2 + 1) + '. ') + de(s); }); $('moves').textContent = t || 'Noch kein Zug gespielt.'; $('mvc').textContent = h.length ? `Zugliste (${Math.ceil(h.length / 2)})` : 'Zugliste';
}
function applyCfg() { ecoMode(cfg.eco); document.body.dataset.view = vw(); document.body.classList.toggle('mineb', solo() && cfg.me === 'b'); snd.set(cfg.sound); glyphs(cfg.sym); }
let glyphTex; const glyphSprites = new Set();
function addGlyph(f) { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: glyphTex[f.color + f.type], depthTest: false, depthWrite: false, transparent: true })); s.scale.setScalar(.36); s.renderOrder = 12; s.f = f; scene.add(s); glyphSprites.add(s); }
function glyphs(on) { for (const s of glyphSprites) { scene.remove(s); s.material.dispose(); } glyphSprites.clear(); glyphMat = on; if (!on) return; glyphTex ||= Object.fromEntries(['w', 'b'].flatMap(c => Object.keys(GLYPH).map(t => [c + t, canvasTex(128, 128, x => { x.beginPath(); x.arc(64, 64, 58, 0, TAU); x.fillStyle = c === 'w' ? '#ece9e0' : '#15161a'; x.fill(); x.lineWidth = 5; x.strokeStyle = c === 'w' ? '#8d7a4c' : '#c9a45a'; x.stroke(); x.translate(19, 17); x.scale(3.75, 3.75); x.fillStyle = c === 'w' ? '#15161a' : '#ece9e0'; x.fill(new Path2D(GLYPH[t]), 'evenodd'); })]))); figures.forEach(addGlyph); }
function tickGlyphs() { for (const s of glyphSprites) { if (s.f.dead) { scene.remove(s); s.material.dispose(); glyphSprites.delete(s); continue; } s.position.set(s.f.pos.x, s.f.h + s.f.lift + .42, s.f.pos.z); s.visible = cam.k < .3 && !menuOn; s.material.rotation = vw() === 'table' && chess.turn() === 'b' && cam.pend < 0 ? PI : 0; } }

// Finger: tippen wählt, ziehen neigt und dreht, zwei Finger zoomen
const ptr = new Map(); let moved = 0, downT = 0, pinch = 0, lastTap = 0; const ray = new THREE.Raycaster();
function pickAt(x, y) {
  ray.setFromCamera(new THREE.Vector2(x / innerWidth * 2 - 1, 1 - y / innerHeight * 2), camera); const o = ray.ray, cand = []; const t = -o.origin.y / o.direction.y, X = o.origin.x + o.direction.x * t, Z = o.origin.z + o.direction.z * t; let sq = null; if (t > 0 && Math.abs(X) < 4 && Math.abs(Z) < 4) sq = String.fromCharCode(97 + Math.floor(X + 4)) + (8 - Math.floor(Z + 4));
  let best = null, bd = 1e9; for (const f of figures) { if (!f.sq) continue; const h = f.h * (f.type === 'p' ? .75 : .95); for (let i = 0; i <= 5; i++) { const p = _a.set(f.pos.x, .1 + h * i / 5, f.pos.z), d = o.distanceSqToPoint(p), D = p.distanceTo(o.origin); if (d < (f.type === 'p' ? .075 : .095) && D < bd) { bd = D; best = f.sq; } } } if (best) cand.push(best); if (sq && sq !== best) cand.push(sq); return cand;
}
canvas.addEventListener('pointerdown', e => { ptr.set(e.pointerId, { x: e.clientX, y: e.clientY }); if (ptr.size === 1) { moved = 0; downT = performance.now(); } if (ptr.size === 2) { const [a, b] = [...ptr.values()]; pinch = Math.hypot(a.x - b.x, a.y - b.y); moved = 99; } });
addEventListener('pointermove', e => { const p = ptr.get(e.pointerId); if (!p) return; const dx = e.clientX - p.x, dy = e.clientY - p.y; if (ptr.size === 1) { moved += Math.hypot(dx, dy); if (run.map) { if (moved > 14) mapDrag(dy); } else if (moved > 14 && !menuOn && cam.k < .01) { const f = vw() === 'table' && cam.pend < 0 ? -1 : 1; cam.tilt = clamp(cam.tilt - dy * f * .0035, .08, 1.12); if (vw() !== 'table') cam.az = run.on ? clamp(cam.az - dx * .003, -.6, .6) : cam.az - dx * .004; else cam.az = clamp(cam.az - dx * .003, -.7, .7); } } p.x = e.clientX; p.y = e.clientY; if (ptr.size === 2) { const [a, b] = [...ptr.values()], d = Math.hypot(a.x - b.x, a.y - b.y); if (pinch && !menuOn) cam.zoom = clamp(cam.zoom * d / pinch, .75, 2.4); pinch = d; } });
const up = e => { if (!ptr.delete(e.pointerId)) return; if (ptr.size === 0) { if (e.type === 'pointerup' && moved <= 14 && performance.now() - downT < 600) { if (run.map) return mapTap(e.clientX, e.clientY); if (duelOn) { if (!run.on) { skipping = true; clk.scale = 5; } return; } const c = pickAt(e.clientX, e.clientY); if (!c.length) { const n = performance.now(); if (n - lastTap < 400) { const z = cam.zoom, a = cam.az; tween(.4, k => { cam.zoom = lerp(z, 1, k); cam.az = lerp(a, 0, k); }); } lastTap = n; } if (!menuOn) tapSquare(c); } else if (moved > 14) { save(); cam.fit(); } } };
addEventListener('pointerup', up); addEventListener('pointercancel', up);
canvas.addEventListener('wheel', e => { e.preventDefault(); if (!menuOn) cam.zoom = clamp(cam.zoom * Math.exp(-e.deltaY * .001), .75, 2.4); }, { passive: false });

let lastInput = 0; for (const e of ['pointerdown', 'pointermove', 'wheel', 'keydown']) addEventListener(e, () => lastInput = performance.now(), { passive: true, capture: true });
const inApp = / ZauberschachApp/.test(navigator.userAgent); // als installierte App läuft das Spiel ohnehin im Vollbild
function goFull() { if (inApp) return; try { if (!document.fullscreenElement) document.documentElement.requestFullscreen?.({ navigationUI: 'hide' })?.catch(() => { }); } catch (e) { } }
let wl; async function keepAwake() { try { wl = await navigator.wakeLock?.request('screen'); } catch (e) { } }
document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') { if (!menuOn) keepAwake(); snd.ctx?.resume?.(); } else { save(); snd.ctx?.suspend?.(); } });
function bindUI() {
  if (inApp) $('full').hidden = true;
  const go = f => () => { snd.init(); goFull(); keepAwake(); f(); }; for (const [id, n] of [['newg', 'setup'], ['opts', 'opts']]) $(id).onclick = () => { snd.init(); snd.tap(); page(n); }; document.querySelectorAll('.back').forEach(b => b.onclick = () => { snd.tap(); page('home'); });
  $('startg').onclick = go(() => { Object.assign(cfg, draft); applyCfg(); cam.az = 0; newGame(); });
  $('cont').onclick = go(() => { figures.length ? enter() : newGame(); }); $('resign').onclick = async () => { if (playing) { enter(); return; } closeMenu(); const t = solo() ? cfg.me : chess.turn(); locked = true; await wait(.6); await kingFalls(figures.find(f => f.type === 'k' && f.color === t), t === 'w' ? 'b' : 'w'); finish(t === 'w' ? 'b' : 'w', 'Aufgabe'); }; $('draw').onclick = () => { closeMenu(); finish(null, 'Vereinbart'); }; $('full').onclick = () => { if (document.fullscreenElement) document.exitFullscreen(); else goFull(); };
  $('hunt').onclick = go(runHub); bindRun();
  document.querySelectorAll('.m').forEach(b => b.onclick = () => { snd.tap(); openMenu(); }); document.querySelectorAll('.u').forEach(b => b.onclick = undo); document.querySelectorAll('.again').forEach(b => b.onclick = newGame);
  $('panel').addEventListener('click', e => { const b = e.target.closest('[data-o]'); if (!b) return; const k = b.dataset.o, v = b.dataset.v; if (b.closest('.pg').dataset.pg === 'setup') { draft[k] = v; snd.init(); snd.tap(); return menuState(); } cfg[k] = v === 'true' ? true : v === 'false' ? false : v; snd.init(); applyCfg(); snd.tap(); menuState(); hud(); cam.az = 0; save(); });
}

// ───────────────────────── 19. Hauptschleife ─────────────────────────
let res = 1, fAvg = 16, fN = 0, lastT = 0;
function resize() { const w = innerWidth, h = innerHeight, pr = Math.min(devicePixelRatio || 1, cfg.eco ? 1.3 : 2) * res; renderer.setPixelRatio(pr); renderer.setSize(w, h, false); composer.setPixelRatio(pr); composer.setSize(w, h); camera.aspect = w / h; camera.updateProjectionMatrix(); dustP.mesh.material.uniforms.uH.value = sparkP.mesh.material.uniforms.uH.value = h * pr; cam.fit(); }
function step(dtR) { // ein Simulationsschritt
  if (clk.slowT > 0) { clk.slowT -= dtR; clk.slow += (clk.slowTo - clk.slow) * (1 - Math.exp(-dtR * 30)); } else clk.slow += (1 - clk.slow) * (1 - Math.exp(-dtR * 7)); if (skipping) { clk.slowT = 0; clk.slow = 1; if (!duelOn) { skipping = false; clk.scale = 1; } }
  let dt = Math.min(dtR, .05) * clk.scale * clk.slow; const n = Math.max(1, Math.ceil(dt / .034)); dt /= n;
  for (let i = 0; i < n; i++) { clk.t += dt; tickJobs(dt); for (const f of [...figures]) f.update(dt); trails.R.update(dt); trails.L.update(dt); tickDebris(dt); }
  U.time.value += dtR * Math.min(1, clk.slow + .2); dustP.update(dt * n); sparkP.update(dt * n); tickWorld(dt * n); cam.update(dtR); tickGlyphs(); if (run.on) tickRun(); const ab = finalPass.uniforms.uAb; ab.value *= Math.exp(-dtR * 5); finalPass.uniforms.uVig.value += ((cam.k > .4 ? .85 : .35) - finalPass.uniforms.uVig.value) * (1 - Math.exp(-dtR * 3));
  for (const f of figures) { let k = 1; if (cam.k > .25 && f.busy !== true) { const a = camera.position, b = cam.s.c, dx = b.x - a.x, dz = b.z - a.z, L2 = dx * dx + dz * dz, t = ((f.pos.x - a.x) * dx + (f.pos.z - a.z) * dz) / L2, d = Math.hypot(f.pos.x - a.x - dx * t, f.pos.z - a.z - dz * t); if (t < .9 && d < .75 * (1 - .35 * t) + .1) k = 0; } f.fadeT = k; f.mesh.castShadow = f.fade > .4 || cam.k < .3; f.idleT -= dt * n; if (f.idleT < 0) { f.idleT = rnd(9, 40); if (!duelOn) f.quirk(); } }
  if (cfg.clock && turnAt && !over && !menuOn && (!locked || thinking)) { const c = chess.turn(); clocks[c] -= dtR; const s = fmt(clocks[c]), e = $('b' + c).querySelector('.ck'); if (e.textContent !== s) e.textContent = s; if (clocks[c] <= 0) finish(c === 'w' ? 'b' : 'w', 'Zeit abgelaufen'); }
}
// Akku: volle Bildrate nur, wenn sich wirklich etwas bewegt. Im Stand reichen wenige Bilder für Atem und Kerzenflackern.
const lively = now => duelOn || playing || run.busy && !sheetOpen() || debris.length > 0 || now - lastInput < 900 || (locked && !thinking && !over && !menuOn && !run.on);
let ecoOn = null, shadowN = 0, drawn = 0;
function ecoMode(on) { if (ecoOn === on) return; const first = ecoOn === null; ecoOn = on; const S = L.key.shadow; S.mapSize.setScalar(on ? 1024 : 2048); S.map?.dispose(); S.map = null; renderer.shadowMap.autoUpdate = false; renderer.shadowMap.needsUpdate = true; if (!first) resize(); }
function targetFps(now) { if (qte.cur) return 60; if (lively(now)) return cfg.eco ? 30 : 60; if (now - lastInput > 25000) return cfg.eco ? 6 : 12; return cfg.eco ? 12 : 24; }
function frame(t) {
  requestAnimationFrame(frame); if (window.zs?.manual) return; const fps = targetFps(t); if (t - lastT < 1000 / fps - 4) return; // Displays mit 120 Hz nicht ausreizen
  const ms = Math.min(200, t - lastT || 16), on = fps >= 30; lastT = t; step(ms / 1000); if (on ? !cfg.eco || ++shadowN % 2 : ++shadowN % 3 === 0) renderer.shadowMap.needsUpdate = true; drawFrame(ms / 1000); drawn++;
  if (fps < 60) { fN = 0; return; } fAvg += (ms - fAvg) * .06; if (++fN > 70) { if (fAvg > 23 && res > .5) { res = Math.max(.5, res * .85); resize(); fN = 0; } else if (fAvg < 17.5 && res < 1 && fN > 900) { res = Math.min(1, res * 1.1); resize(); fN = 0; } }
}
async function boot() {
  const P = (k, t) => { $('bar').style.width = k * 100 + '%'; $('lt').textContent = t; return nextFrame(); };
  try { let s = null; try { s = JSON.parse(localStorage.getItem(KEY)); } catch (e) { } load(window.claude?.hot?.data?.m ? window.claude.hot.data : s); window.claude?.hot?.snapshot?.(state); } catch (e) { }
  await P(.05, 'Marmor wird gebrochen'); await Promise.race([document.fonts.load('600 40px "Grenze Gotisch"').catch(() => { }), new Promise(r => setTimeout(r, 2500))]); U.noise.value = makeNoise();
  const T = { p: 'Bauern', r: 'Türme', n: 'Springer', b: 'Läufer', q: 'Damen', k: 'Könige', h: 'Der Held' }; let i = 0; for (const t in T) { await P(.12 + i++ * .088, T[t] + ' werden gemeißelt'); sculpt(t); }
  await P(.75, 'Die Halle wird erleuchtet'); buildLights(); buildBoard(); buildHall(); L.hide = scene.children.filter(o => o !== sceneRoot && o !== L.blob && o !== L.sky && (o.isMesh || o.isGroup)); clearSight(); await P(.88, 'Zauber werden gewirkt'); await loadPhysics(); buildFX(); buildPost(); buildMarks(); trails.R = new Trail(WHITE.clone()); trails.L = new Trail(WHITE.clone());
  resize(); addEventListener('resize', () => { fN = 0; resize(); }); bindUI(); applyCfg(); syncBoard(false); hud(); menuState(); showMarks(); await P(.96, 'Die Figuren erwachen'); for (const f of figures) f.update(.001);
  step(.016); // Probelauf: einmal unsichtbar zerbrechen, damit beim ersten Zweikampf nichts mehr stockt
  { const f = at('d1') || figures[0], c = clk.t, on = snd.on; snd.on = false; if (f) { const E = fracture(f, { levels: 4, force: .1 }), b = E.b.find(x => !x.arm); if (b) { b.brk = 2; shatterBody(b, true); } fracture(f, { cuts: [{ n: V(0, 1, 0), p: f.chest() }], levels: 2 }); for (let i = 0; i < 4; i++) tickDebris(.016); renderer.compile(scene, camera); drawFrame(.016); f.mesh.visible = true; clearDebris(); dustP.d.concat(sparkP.d).forEach(d => d.l = 0); } snd.on = on; clk.t = c; cam.sh = 0; }
  renderer.compile(scene, camera); drawFrame(.016); await P(1, 'Bereit'); document.body.classList.add('ready', 'menu'); window.zs = Object.assign(window.zs || {}, { MIR, renderer, drawMirror, sightCut, L, THREE, risk, attackers, covered, effDmg, heroReach, foeOn, canGo, mapPos, cardDmg, heroDmg, step, camera, render: () => { renderer.shadowMap.needsUpdate = true; drawFrame(.016); }, drawn: () => drawn, chess, cam, cfg, figures, tap: tapSquare, duel, at, sqPos, play, clk, start: newGame, enter, syncBoard, setLocked: v => locked = v, fracture, clearDebris, tickDebris, V, snd, run, qte, bodies, debris, info: () => ({ locked, thinking, playing, over, phy: !!PHY }) }); requestAnimationFrame(frame);
}
canvas.addEventListener('webglcontextlost', e => { e.preventDefault(); save(); location.reload(); });
boot().catch(e => { console.error(e); $('lt').textContent = 'Die 3D-Grafik konnte nicht starten: ' + (e?.message || e); });
