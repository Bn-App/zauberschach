// ───────────────────────── 16c. Karte der Jagd ─────────────────────────
// Die ganze Jagd liegt als großes Schachbrett im Leeren: 18 Schritte über drei Ebenen, dazwischen verzweigte Wege.
const MC = 3, mapPos = n => V((n.c - MC) * 1.15, 0, -n.s * 2);
function makeMap() {
  const N = [{ id: 0, s: 0, c: MC, k: 'start', next: [], foes: [] }], get = (s, c) => { let n = N.find(q => q.s === s && q.c === c); if (!n) N.push(n = { id: N.length, s, c, k: null, next: [], foes: [] }); return n; };
  for (let a = 0; a < 3; a++) {
    const s0 = a * STEPS, from = N.find(n => n.s === s0), edges = []; for (let p = 0; p < 4; p++) {
      let c = [1, 5, 3, pick([0, 2, 4, 6])][p], prev = from; for (let i = 1; i < STEPS; i++) {
        if (i > 1) { const opt = shuffle([-1, 0, 1]).map(d => c + d).filter(x => x >= 0 && x <= 6 && !edges.some(e => e[0] === i && (e[1] - c) * (e[2] - x) < 0)); c = opt[0] ?? c; edges.push([i, prev.c, c]); } const n = get(s0 + i, c); if (!prev.next.includes(n.id)) prev.next.push(n.id); prev = n;
      } const b = get(s0 + STEPS, MC); if (!prev.next.includes(b.id)) prev.next.push(b.id);
    }
  }
  for (const n of [...N].sort((x, y) => x.s - y.s)) {
    if (!n.s) continue; const i = (n.s - 1) % STEPS + 1, A = Math.floor((n.s - 1) / STEPS), par = N.filter(q => q.next.includes(n.id)), sib = par.flatMap(q => q.next.map(x => N[x].k)).filter(Boolean), last = par.map(q => q.k);
    const w = i === STEPS ? { boss: 1 } : i === 1 ? { fight: 5, kill: n.s > 1 ? 2 : 0 } : i === STEPS - 1 ? { spring: 3, forge: 3 } : { fight: 5, kill: 3, gate: 2, elite: n.s > 2 ? 2.5 : 0, forge: 1.5, chest: i === 3 ? 2 : .7, spring: i > 2 ? .8 : 0 };
    for (const k in w) { if (sib.includes(k)) w[k] *= i === 1 ? 1 : .25; if (last.includes(k) && !['fight'].includes(k)) w[k] *= .15; } let t = Math.random() * Object.values(w).reduce((a, b) => a + b, 0); for (const k in w) { n.k = k; if ((t -= w[k]) < 0) break; }
    if (!FIGHTS.includes(n.k)) continue; const D = n.s, L0 = []; let bud = 3 + D * .85 + { fight: 0, kill: -1, gate: 1, elite: -2, boss: 0 }[n.k]; if (n.k === 'boss') { L0.push(ACTS[A].boss); bud = 3 + A * 2; } if (n.k === 'kill') L0.push('k'); if (n.k === 'elite') { const e = pick(D < 6 ? ['n', 'b', 'r'] : ['r', 'n', 'q']); L0.push(e); bud -= FOE[e].c - 3; }
    const pool = D < 2 ? ['p', 'n', 'b'] : D < 8 ? ['p', 'n', 'b', 'r'] : ['p', 'n', 'b', 'r', 'q']; while (bud >= 1 && L0.length < 7) { const c = pool.filter(t => FOE[t].c <= bud && (t !== 'q' || !L0.includes('q'))); const t = L0.length > 3 ? c[c.length - 1] : pick(c); L0.push(t); bud -= FOE[t].c; } while (L0.length < 3) L0.push('p'); n.foes = L0; const tp = D < 3 ? 0 : [.22, .38, .5][A]; n.tr = L0.map((t, i) => n.k === 'boss' && !i ? false : n.k === 'elite' && !i || Math.random() < tp);
  }
  return N;
}
const MICON = { // Zeichen der Felder, 24er-Raster
  spring: 'M12 2C9 7 5.5 10.5 5.5 14.7a6.5 6.5 0 0 0 13 0C18.500 10.500 15 7 12 2zM9 14.500c.2 2 1.300 3.200 3 3.500v1.600c-2.700-.2-4.500-2-4.600-5.100z', forge: 'M3 6h13c0 2 2 3 5 3v2c-4 0-6 1.500-7 4v2h3v3H6v-3h3v-2C8 11 6 10 3 9z', chest: 'M5 5h14a2 2 0 0 1 2 2v4h-7V9.500h-4V11H3V7a2 2 0 0 1 2-2zM3 12.500h7V14h4v-1.500h7V19H3z', gate: 'M4 21V10a8 8 0 0 1 16 0v11h-4V10.500a4 4 0 0 0-8 0V21zM10 12h4v9h-4z', start: 'M12 3 15 9l6 .8-4.500 4.200L17.700 20 12 17l-5.700 3 1.200-6L3 9.800 9 9z',
};
const COLR = { fight: '#8f2a22', kill: '#a87a1c', gate: '#b98a2a', elite: '#6a3aa8', boss: '#b3161a', spring: '#1f7fa8', forge: '#b8561c', chest: '#2f8a5c', start: '#4a5a52' };
let mapG = null, mapDyn = null; const medal = {};
function medalTex(k, t) { return medal[k + t] ||= canvasTex(192, 192, x => { x.beginPath(); x.arc(96, 96, 88, 0, TAU); x.fillStyle = '#14161a'; x.fill(); x.lineWidth = 9; x.strokeStyle = '#d9b566'; x.stroke(); x.beginPath(); x.arc(96, 96, 76, 0, TAU); x.fillStyle = COLR[k]; x.fill(); x.translate(39, 37); x.scale(4.75, 4.75); x.fillStyle = '#fbf5e4'; x.fill(new Path2D(MICON[k] || GLYPH[t]), 'evenodd'); }); }
function buildMap() {
  if (mapG) return; mapG = new THREE.Group(); mapG.visible = false; scene.add(mapG); const T = [[], []], rows = STEPS * 6 + 4; for (let x = -4; x <= 4; x++) for (let r = -3; r <= rows - 2; r++) { const lt = (x + r) & 1, k = .9 + .2 * ((x * 37 + r * 91 & 15) / 15); if (Math.abs(x) === 4 && (r * 7 + x * 3 & 7) < 2) continue; T[lt].push({ p: [x * 1.15, -.13, -r], s: [1.15, 1, 1], c: lt ? c3(.4 * k, .4 * k, .4 * k) : c3(.022 * k, .024 * k, .028 * k) }); }
  for (const lt of [0, 1]) { const m = inst(new RoundedBoxGeometry(.975, .24, .975, 2, .02), stoneMaterial({ color: 0xffffff, rough: lt ? .3 : .22, scale: .34, vein: lt ? c3(.2, .2, .215) : c3(.36, .37, .39), veinA: lt ? .55 : .6, bump: .003 }), T[lt]); mapG.add(m); }
  const under = new THREE.Mesh(ether.geometry.clone().scale(8, 1, 12), ether.material); under.position.set(0, -2.6, -STEPS * 3); mapG.add(under);
}
const canGo = n => cur().next.includes(n.id);
function hideMap() { if (!run.map) return; run.map = false; run.pick = null; mapG.visible = false; if (mapDyn) { mapG.remove(mapDyn); mapDyn.traverse(o => { o.geometry?.dispose(); o.material?.dispose(); }); mapDyn = null; } L.hide.forEach(o => o.visible = true); ether.visible = pillars.visible = true; scene.fog.density = .017; L.key.position.set(-9.5, 12.5, 4); L.key.target.position.set(0, 0, 0); shadowBox(6.6); L.fires.forEach((f, i) => f.position.z = L.fz[i]); document.body.classList.remove('map'); }
function shadowBox(r) { Object.assign(L.key.shadow.camera, { left: -r, right: r, top: r, bottom: -r }); L.key.shadow.camera.updateProjectionMatrix(); renderer.shadowMap.needsUpdate = true; }
const veil = on => $('veil').classList.toggle('on', !!on);
function showMap() {
  const S = run.st; run.foes.forEach(e => e.tag.remove()); run.foes = []; labels([]); clearDebris(); for (const f of [...figures]) drop(f); for (const k in marks) setMark(k, []); buildMap(); if (!run.map) { L.fz ||= L.fires.map(f => f.position.z); L.hide.forEach(o => o.visible = false); shadowBox(10); } ether.visible = pillars.visible = false; run.map = true; run.card = -1; S.node = null; const at = cur(), A = Math.min(2, Math.floor(at.s / STEPS)); theme(ACTS[A]);
  if (mapDyn) mapG.remove(mapDyn); mapDyn = new THREE.Group(); mapG.add(mapDyn); mapG.visible = true;
  const seen = new Set(), dfs = n => { if (seen.has(n.id)) return; seen.add(n.id); n.next.forEach(i => dfs(nodeAt(i))); }; dfs(at);
  const segs = []; for (const n of S.map) for (const i of n.next) { const m = nodeAt(i), a = mapPos(n), b = mapPos(m), d = b.clone().sub(a), i0 = S.path.indexOf(n.id), done = i0 >= 0 && S.path[i0 + 1] === m.id, go = n === at, len = d.length() - .9; segs.push({ p: [(a.x + b.x) / 2, .016, (a.z + b.z) / 2], r: [0, Math.atan2(d.x, d.z), 0], s: [done || go ? .11 : .06, 1, len], c: done ? c3(1.2, .8, .25) : go ? c3(.3, 1.5, .8) : seen.has(n.id) ? c3(.55, .5, .36) : c3(.1, .1, .1) }); }
  mapDyn.add(inst(new THREE.BoxGeometry(1, .02, 1), new THREE.MeshBasicMaterial({ color: 0xffffff }), segs)); const g = new THREE.PlaneGeometry(1, 1); g.rotateX(-PI / 2);
  for (const n of S.map) {
    const go = canGo(n), k = n === at || go ? 1 : seen.has(n.id) ? .62 : .16, m = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ map: medalTex(n.k, FIGHTS.includes(n.k) && n.k !== 'gate' ? n.foes[0] : ''), transparent: true, color: c3(k, k, k), depthWrite: false })), p = mapPos(n); m.position.set(p.x, .022, p.z); m.scale.setScalar(n.k === 'boss' ? 1.5 : .98); m.renderOrder = 2; mapDyn.add(m);
    if (go) { const q = new THREE.Mesh(g, marks.sel.material.clone()); q.material.uniforms = { c: { value: c3(.35, 1.3, .7) }, k: { value: 1 }, uTime: U.time }; q.material.vertexShader = q.material.vertexShader.replace('*instanceMatrix', ''); q.position.set(p.x, .02, p.z); q.scale.setScalar(n.k === 'boss' ? 1.7 : 1.14); q.renderOrder = 3; mapDyn.add(q); }
    if (n.k === 'boss' && seen.has(n.id) && n !== at || go && FIGHTS.includes(n.k) && n.k !== 'gate') { const f = spawn(n.foes[0], 'b', 'a1'); f.sq = null; f.pos.copy(p); f.lastPos.copy(p); if (n.k === 'boss' || n.k === 'elite') { f.big = n.k === 'boss' ? 1.45 : 1.15; f.g.scale.multiplyScalar(f.big); const P = f.u.uPal.value.slice(); P[GL] = n.k === 'boss' ? c3(1, .5, .03) : c3(.75, .15, 1); f.u.uPal.value = P; } }
  }
  const h = heroFig('h', 'a1'); h.sq = null; h.pos.copy(mapPos(at)); h.lastPos.copy(h.pos); run.mz = run.mzT = at.s * 2; run.pick = null; const nx = at.next.map(nodeAt); run.pick = nx.length === 1 ? nx[0] : null; run.busy = false; runHud(); mapInfo(); veil(0);
}
function mapCam(p, q, dt) {
  run.mz += (run.mzT - run.mz) * (1 - Math.exp(-dt * 6)); const asp = innerWidth / innerHeight, R = Math.min(40, Math.max(15, 4.7 / (Math.tan(15 * PI / 180) * Math.min(asp, 1)))), th = .8, tz = -run.mz - R * .115; p.set(0, Math.cos(th) * R, tz + Math.sin(th) * R); q.setFromAxisAngle(_a.set(1, 0, 0), -PI / 2 + th); scene.fog.density = .3 / R; const fz = -run.mz - 4; L.key.position.set(-9.5, 12.5, 4 + fz); L.key.target.position.set(0, 0, fz); L.fires.forEach((f, i) => f.position.z = L.fz[i] + fz); return 30;
}
function mapDrag(dy) { run.mzT = clamp(run.mzT + dy * 16 / innerHeight, 0, STEPS * 6); }
function mapTap(x, y) {
  if (run.busy || sheetOpen()) return; let best = null, bd = 46; for (const n of run.st.map) for (const h of [0, .5, .9]) { const v = mapPos(n); v.y = h; v.project(camera); const d = Math.hypot((v.x + 1) / 2 * innerWidth - x, (1 - v.y) / 2 * innerHeight - y); if (d < bd && (h === 0 || canGo(n) || n.k === 'boss')) { bd = d; best = n; } } if (!best) { run.card = -1; run.pick = null; runHud(); return mapInfo(); } snd.tap(); buzz(8); if (best === run.pick && canGo(best)) return mapGo(); run.pick = best; run.card = -1; runHud(); mapInfo();
}
function mapInfo() {
  const n = run.pick, S = run.st, cnt = {}; $('go').hidden = !n || !canGo(n); if (!n) { $('mt').textContent = 'Wohin ziehst du?'; $('md').innerHTML = 'Tippe ein grünes Feld an. Ziehen zeigt den Rest des Weges.'; return; } n.foes.forEach((t, i) => { const k = t + (n.tr?.[i] ? '+' : ''); cnt[k] = (cnt[k] || 0) + 1; });
  $('mt').textContent = n.k === 'boss' ? ACTS[n.s / STEPS - 1].bn : n.k === 'start' ? 'Aufbruch' : NODE[n.k][0]; $('md').innerHTML = (n.foes.length ? `<span class="fo">${Object.entries(cnt).map(([t, c]) => `<i>${icon(t[0], 'w')}${c > 1 ? c + '×' : ''} ${t[1] ? TRAIT[t[0]][0] : SOUL[t[0]].n}</i>`).join('')}</span>` : '') + (NODE[n.k]?.[1] || '') + (n.id === S.at ? ' Hier stehst du.' : S.path.includes(n.id) ? ' Schon besucht.' : '');
}
async function mapGo() { const n = run.pick; if (run.busy || !n || !canGo(n)) return; run.busy = true; run.pick = null; runHud(); $('go').hidden = true; for (const f of figures) if (f !== run.hero && f.pos.distanceTo(mapPos(n)) < .1) { const g = f; tween(.5, k => g.u.uDissolve.value = k, 'lin'); } await travel(run.hero, mapPos(n)); if (!FIGHTS.includes(n.k)) return visit(n); veil(1); await wait(.35); runBoard(n); }
