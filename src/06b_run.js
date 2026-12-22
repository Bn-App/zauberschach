// ───────────────────────── 16b. Seelenjagd (Roguelite) ─────────────────────────
// Ein Held zieht über wechselnde Bretter. Geschlagene Figuren hinterlassen ihre Seele als Karte:
// Wer sie ausspielt, verwandelt sich für einen Zug in diese Figur. Gekämpft wird mit Tippen im richtigen Moment.
const SOUL = { // d: Schaden, n: Schläge, k: taktischer Kniff
  p: { n: 'Bauer', d: 5, hits: 2, k: 'Vorstoß', txt: 'Kostet keinen Zug. Erreicht er die hinterste Reihe, wird die Karte für dieses Brett zur Dame.' },
  n: { n: 'Springer', d: 8, hits: 2, k: 'Gabel', txt: 'Bedroht er nach dem Sprung zwei Figuren zugleich, setzen beide eine Runde aus.' },
  b: { n: 'Läufer', d: 7, hits: 3, k: 'Spieß', txt: 'Greift aus der Ferne an und trifft auch die Figur dahinter für die Hälfte.' },
  r: { n: 'Turm', d: 8, hits: 2, k: 'Rammstoß', txt: 'Stößt das Ziel ein Feld zurück. Sturz ins Leere: 12 Schaden, gegen ein Hindernis: 4.' },
  q: { n: 'Dame', d: 13, hits: 4, k: 'Übermacht', txt: 'In alle Richtungen. Kehrt erst beim zweiten Sammeln zurück.' },
  k: { n: 'König', d: 7, hits: 3, k: 'Rochade', txt: 'Halbiert allen Schaden, bis du wieder am Zug bist.' },
};
const ENGR = { // zwei Gravuren je Seele, eine davon darf drauf
  p: [['Eilmarsch', 'Zieht bis zu zwei Felder weit.'], ['Meuchelstich', '6 mehr Schaden gegen ungedeckte Figuren.']], n: [['Wucht', 'Die Landung trifft alle Nachbarn für 4.'], ['Rückkehr', 'Nach einem Sieg ist die Karte sofort wieder bereit.']],
  b: [['Bann', 'Getroffene Figuren setzen eine Runde aus.'], ['Geisterlicht', 'Zieht und trifft durch andere Figuren hindurch.']], r: [['Beben', 'Stößt das Ziel zwei Felder zurück.'], ['Bollwerk', 'Halbiert Schaden, bis du wieder am Zug bist.']],
  q: [['Zorn', '6 mehr Schaden.'], ['Ausdauer', 'Kehrt schon beim ersten Sammeln zurück.']], k: [['Krönung', 'Ein Sieg heilt 4 Leben.'], ['Befehl', 'Holt eine andere verbrauchte Karte zurück.']],
};
const TRAIT = { // Eigenschaft je Figur: Name, Beiwort, Erklärung
  p: ['Sprengbauer', 'explosiv', 'Zerspringt beim Tod und trifft alle Nachbarfelder für 4, auch Gegner.'], n: ['Flinker Springer', 'flink', 'Springt nach seinem Angriff sofort wieder weg.'], b: ['Heilender Läufer', 'heilt', 'Heilt jede Runde verletzte Figuren im Umkreis von zwei Feldern um 3.'],
  r: ['Gepanzerter Turm', 'gepanzert', 'Von vorn triffst du ihn nur zu einem Viertel. Seine Front zeigt dorthin, wohin er zuletzt gezogen ist.'], q: ['Blutdürstige Dame', 'blutdürstig', 'Heilt sich um den Schaden, den sie dir zufügt.'], k: ['König mit Leibwache', 'Leibwache', 'Nimmt fast keinen Schaden, solange er gedeckt ist.'],
};
const FOE = { p: { hp: 6, d: 5, hits: 2, c: 1 }, n: { hp: 10, d: 7, hits: 2, c: 3 }, b: { hp: 9, d: 7, hits: 3, c: 3 }, r: { hp: 14, d: 7, hits: 2, c: 5 }, q: { hp: 18, d: 9, hits: 3, c: 8 }, k: { hp: 16, d: 7, hits: 3, c: 6 } };
const RELIC = {
  herz: ['Eisenherz', '8 mehr Leben, sofort geheilt.'], stein: ['Wetzstein', 'Dein eigener Schwerthieb macht 2 mehr Schaden.'], auge: ['Falkenauge', 'Die Tipp-Fenster sind ein Drittel größer.'], spiegel: ['Spiegelschild', 'Perfekte Paraden schlagen mit 4 statt 1 zurück.'], kelch: ['Blutkelch', 'Jede besiegte Figur heilt 1 Leben.'],
  beutel: ['Seelenbeutel', 'Ein Kartenplatz mehr.'], stiefel: ['Wanderstiefel', 'Dein eigener Schritt reicht zwei Felder weit.'], siegel: ['Königssiegel', 'Perfekte Treffer machen noch mehr Schaden.'], feder: ['Phönixfeder', 'Einmal pro Jagd stehst du mit 12 Leben wieder auf.'], haut: ['Steinhaut', 'Jeder Angriff auf dich macht 2 weniger Schaden.'],
  anker: ['Brecheisen', 'Gedeckte Figuren nehmen vollen Schaden.'], sturm: ['Sturmbanner', 'Nach einem Sieg darfst du noch einen Schritt gehen.'], uhr: ['Sanduhr', 'Das erste Sammeln auf jedem Brett kostet keinen Zug.'],
};
const ACTS = [
  { n: 'Die Gruft', ether: [.2, .12, .75], key: 0xd8dcff, fire: 0x7a5cff, boss: 'r', bn: 'Der Wächterturm', bhp: 30 },
  { n: 'Die Schmiede', ether: [1.1, .3, .04], key: 0xffd2a0, fire: 0xff6a1a, boss: 'q', bn: 'Die Schattenkönigin', bhp: 42 },
  { n: 'Der Thronsaal', ether: [.75, .02, .07], key: 0xffe0d0, fire: 0xff2a1a, boss: 'k', bn: 'Der Dunkle König', bhp: 84 },
];
const NODE = {
  fight: ['Schlacht', 'Besiege alle Figuren.'], kill: ['Attentat', 'Fällt der König, ist das Brett sofort gewonnen. Seelen gibt es nur von Figuren, die du besiegt hast.'], gate: ['Ausbruch', 'Erreiche das goldene Tor. Kämpfen musst du nicht, aber ohne Sieg gibt es auch keine Seele.'],
  elite: ['Elitekampf', 'Ein stärkerer Gegner. Bringt zusätzlich ein Relikt.'], boss: ['Endgegner', 'Besiege alle Figuren.'], spring: ['Quelle', 'Heilt ein Drittel deines Lebens oder macht dich dauerhaft zäher.'], forge: ['Seelenschmiede', 'Gib einer Karte eine Gravur mit neuer Wirkung.'], chest: ['Truhe', 'Wähle ein Relikt.'],
};
const FIGHTS = ['fight', 'kill', 'gate', 'elite', 'boss'], STEPS = 6;
const META = { lp: ['Zähigkeit', '3 Leben mehr zu Beginn', [6, 10, 15, 20, 28]], eye: ['Ruhige Hand', 'Etwas größere Tipp-Fenster', [18]], slot: ['Vierter Kartenplatz', 'Du kannst eine Seele mehr tragen', [35]] };
const RKEY = 'zauberschach.jagd.v2';
const run = { on: false, busy: false, map: false, mz: 0, st: null, meta: { shards: 0, up: {}, wins: 0, best: 0 }, lv: null, foes: [], hero: null, hand: [], card: -1, focus: null, slain: [] };
const runSave = () => { try { localStorage.setItem(RKEY, JSON.stringify({ st: run.st, meta: run.meta })); } catch (e) { } };
const runLoad = () => { try {
  const o = JSON.parse(localStorage.getItem(RKEY)); if (o?.meta) { Object.assign(run.meta, o.meta); if (o.st?.map && o.st.hp > 0) run.st = o.st; return; }
  const v = JSON.parse(localStorage.getItem('zauberschach.jagd.v1')); if (v?.meta) { const u = v.meta.up || {}; run.meta = { shards: (v.meta.shards || 0) + (v.st?.shards || 0) + [0, 12, 37][u.roll || 0] + (u.soul ? 20 : 0), up: { lp: u.lp || 0, eye: u.eye || 0 }, wins: v.meta.wins || 0, best: 0 }; } // alte Käufe werden erstattet
} catch (e) { } };
const has = r => run.st?.relics.includes(r), shuffle = a => { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const nodeAt = id => run.st.map[id], cur = () => nodeAt(run.st.at), act = () => Math.min(2, Math.max(0, Math.floor((run.st.node ?? run.st.at) === 0 ? 0 : (nodeAt(run.st.node ?? run.st.at).s - 1) / STEPS)));
const slots = () => 3 + (run.meta.up.slot || 0) + (has('beutel') ? 1 : 0), cardDmg = c => SOUL[c.t].d + (c.up || 0) * 3 + (c.t === 'q' && c.g === 0 ? 6 : 0), heroDmg = () => 4 + (has('stein') ? 2 : 0);

// ── Tipp-Fenster: Ein Ring zieht sich zusammen und trifft im Moment des Schlags auf den Kreis
const qte = {
  cur: null, seen: 0,
  arm(lead, atk, target, o = {}) { let done; const p = new Promise(r => done = r), feint = o.feint || 0; this.cur = { t0: clk.t, at: clk.t + feint + lead, lead, atk, target, feint, gap: o.gap || 0, res: null, done, p }; const e = $('qte'); e.className = (atk ? 'atk' : 'def') + ' on'; this.tick(); return this.cur; },
  get win() { const k = (has('auge') ? 1.33 : 1) * (run.meta.up.eye ? 1.15 : 1) * (run.st ? 1 - .011 * nodeAt(run.st.node ?? run.st.at).s : 1); return [.075 * k, .165 * k]; },
  tap(stamp) {
    const q = this.cur; if (!q || q.res) return; const now = clk.t + clamp((stamp - lastT) / 1000, -.05, .05), d = now - q.at - .015, [P, G] = this.win; if (now - q.t0 < Math.min(.2, q.lead * .4)) return; // Tipp gehörte noch zum Schlag davor
    if (now < q.t0 + q.feint) popup(q.target, 'Finte', 'bad'); else if (d < -.4) popup(q.target, 'Zu früh', 'bad');
    q.res = Math.abs(d) <= P ? 'perfect' : Math.abs(d) <= G ? 'good' : 'miss'; q.early = d < 0; $('qte').classList.add(q.res); snd.play(q.res === 'miss' ? 'stoneS' : 'metal', { v: q.res === 'perfect' ? .5 : .25, r: q.res === 'perfect' ? 1.5 : 1.1, slow: false, wet: .2 }); buzz(q.res === 'perfect' ? 22 : 8); this.tick();
  },
  tick() {
    const q = this.cur; if (!q) return; const left = q.at - clk.t, p = _a.copy(q.target.pos); p.y += q.target.h * .62; p.project(camera); const e = $('qte'), x = clamp((p.x + 1) / 2, .16, .84) * innerWidth, y = clamp((1 - p.y) / 2, .2, .78) * innerHeight; e.style.transform = `translate(${x}px,${y}px)`; const el = clk.t - q.t0, big = 1 + q.lead * 2.7, fk = el / q.feint, w = left / q.lead; e.classList.toggle('feint', el < q.feint && fk > .7);
    if (!q.res) e.firstElementChild.style.transform = `scale(${el < q.feint ? fk < .7 ? lerp(big, 1.3, smooth(0, .7, fk)) : lerp(1.3, big, (fk - .7) / .3) : Math.max(.8, w > 0 ? 1 + (big - 1) * w : 1 + left * 2.7)})`; const e2 = e.children[1]; e2.style.display = q.gap ? 'block' : 'none'; if (q.gap) e2.style.transform = `scale(${1 + Math.max(0, left + q.gap) * 2.7})`;
    if (!q.res && left < -this.win[1] - .02) { q.res = 'miss'; e.classList.add('miss'); } if (q.res && clk.t >= q.at) { const r = q.res; this.cur = null; setTimeout(() => { if (!this.cur) e.className = ''; }, 260); q.done(r); }
  },
};
const popup = (f, txt, cls = '') => { const p = f.pos.clone(); p.y += f.h * .85; p.project(camera); const e = document.createElement('b'); e.className = 'pop ' + cls; e.textContent = txt; const mg = txt.length > 8 ? .32 : .1; e.style.left = clamp((p.x + 1) / 2, mg, 1 - mg) * 100 + '%'; e.style.top = clamp((1 - p.y) / 2, .12, .85) * 100 + '%'; document.body.append(e); setTimeout(() => e.remove(), 1000); };
let toastT; const toast = (t, ms = 2600) => { const e = $('toast'); e.textContent = t; e.classList.add('on'); clearTimeout(toastT); toastT = setTimeout(() => e.classList.remove('on'), ms); };

// ── Brett: jede Ebene hat ihre eigene Form, Löcher und Säulen
const sqOf = (x, y) => String.fromCharCode(97 + x) + (y + 1), XY = s => [s.charCodeAt(0) - 97, s.charCodeAt(1) - 49], cheb = (a, b) => { const [x, y] = XY(a), [u, v] = XY(b); return Math.max(Math.abs(x - u), Math.abs(y - v)); };
const ALL = Array.from({ length: 64 }, (_, i) => sqOf(i % 8, i >> 3)), ORTH = [[1, 0], [-1, 0], [0, 1], [0, -1]], DIAG = [[1, 1], [1, -1], [-1, 1], [-1, -1]], HOP = [[1, 2], [2, 1], [-1, 2], [-2, 1], [1, -2], [2, -1], [-1, -2], [-2, -1]];
const free = s => run.lv.cells.has(s) && !run.lv.cols.includes(s);
// Züge einer Figur: moves = leere Felder, hits = Ziele mit dem Feld, von dem aus zugeschlagen wird
function reach(t, from, foeAt, blockAt, o = {}) {
  const [x, y] = XY(from), moves = [], hits = [], go = (dirs, len, mv = true, ht = true) => { for (const [a, b] of dirs) { let prev = from; for (let i = 1; i <= len; i++) { const X = x + a * i, Y = y + b * i, s = sqOf(X, Y); if (X < 0 || Y < 0 || X > 7 || Y > 7 || !free(s)) break; if (foeAt(s)) { if (ht) hits.push({ sq: s, stand: t === 'b' ? from : prev }); if (!(o.hero && t === 'b' && o.g === 1)) break; } else if (blockAt(s)) break; if (mv && !foeAt(s)) moves.push(s); prev = s; } } };
  if (t === 'h') go([...ORTH, ...DIAG], o.boots ? 2 : 1); else if (t === 'k') go([...ORTH, ...DIAG], 1); else if (t === 'p') { if (o.hero) go([...ORTH, ...DIAG], o.g === 0 ? 2 : 1); else { go(ORTH, 1, true, false); go(DIAG, 1, false, true); } } else if (t === 'n') go(HOP, 1); else go(t === 'b' ? DIAG : t === 'r' ? ORTH : [...ORTH, ...DIAG], 7);
  return { moves, hits };
}
const foeOn = s => run.foes.find(e => e.f.sq === s), heroReach = () => { const c = run.hand[run.card], r = reach(c ? c.t : 'h', run.hero.sq, foeOn, () => false, { hero: true, g: c?.g, boots: has('stiefel') }); if (run.free) r.hits = []; return r; };
// Deckung wie im Schach: Könnte eine andere Figur auf diesem Feld zurückschlagen?
const covered = (e, sq = e.f.sq) => run.foes.some(o => o !== e && !o.stun && reach(o.t, o.f.sq, s => s === sq, s => s !== o.f.sq && s !== e.f.sq && (!!foeOn(s) || s === run.hero?.sq)).hits.length > 0);
const inFront = (e, from) => { if (!e.dir) return false; const [x, y] = XY(e.f.sq), [u, v] = XY(from); return Math.abs(angDiff(Math.atan2(e.dir[0], e.dir[1]), Math.atan2(u - x, v - y))) < .85; };
const heading = (e, from, to) => { const [x, y] = XY(from), [u, v] = XY(to); if (x === u && y === v) return; e.dir = [u - x, v - y]; e.f.face = Math.atan2(u - x, -(v - y)); };
const effDmg = (e, base, c, from) => e.tr && e.t === 'r' && from && inFront(e, from) ? Math.max(1, Math.round(base * .25)) : e.tr && e.target && covered(e) ? 1 : Math.max(1, Math.round((base + (c?.t === 'p' && c.g === 1 && !covered(e) ? 6 : 0)) * (covered(e) && !has('anker') ? .5 : 1)));
function rushVia(e, hs) { // Zwischenfeld für einen Sturmangriff: erst ziehen, dann in derselben Runde zuschlagen
  const from = e.f.sq; let best = null; const M = foeReach(e, from, hs).moves; if (e.t === 'p') for (const m of [...M]) for (const q of foeReach(e, m, hs).moves) if (q !== from && !M.includes(q)) M.push(q); // Bauern laufen im Sturm zwei Schritte
  for (const m of M) { if (m === run.lv.gate || m === hs) continue; e.f.sq = m; const hit = foeReach(e, m, hs).hits[0]; if (hit) { const v = (covered(e) ? 2 : 0) - cheb(m, hs) * .3; if (!best || v > best.v) best = { m, v }; } e.f.sq = from; } return best?.m;
}
function rushPlan() { // Wer als Nächstes stürmt, steht vor deinem Zug fest und wird angezeigt
  const D = nodeAt(run.st.node).s, last = run.rush || [], long = run.turn > 11, n = long ? 9 : run.turn < 1 && D < 3 ? 0 : D > 12 ? 3 : D > 2 ? 2 : 1, hs = run.hero.sq;
  const can = run.foes.filter(e => (!e.target || run.turn > 8) && !e.stun && (long || !last.includes(e) || e.boss || e.elite || run.foes.length < 3)); run.rush = can.map(e => ({ e, v: (foeReach(e).hits.length ? 1 : rushVia(e, hs) ? 3 : 0) - cheb(e.f.sq, hs) * .2 + rnd(.6) })).sort((a, b) => b.v - a.v).slice(0, n).map(x => x.e);
  if (run.rush.length && !run.meta.rush) { run.meta.rush = 1; toast('Eine Figur stürmt: Sie zieht und schlägt in derselben Runde zu. Die roten Zahlen rechnen das schon ein.', 6500); }
}
const attackers = (sq, but) => run.foes.filter(e => e !== but && !e.stun && (foeReach(e, e.f.sq, sq).hits.length || run.rush?.includes(e) && rushVia(e, sq))).sort((a, b) => cheb(a.f.sq, sq) - cheb(b.f.sq, sq)), chainDmg = (e, i, guard) => Math.max(1, Math.round((e.d * (1 + .2 * i) - (has('haut') ? 2 : 0)) * (guard ? .5 : 1)));
const risk = (sq, but, guard = run.guard) => attackers(sq, but).reduce((a, e, i) => a + chainDmg(e, i, guard), 0);
const foeReach = (e, from = e.f.sq, hs = run.hero.sq) => reach(e.t, from, s => s === hs, s => s !== from && !!foeOn(s));
function threat(e) { // alle Felder, die diese Figur im nächsten Zug treffen könnte
  const t = e.t, from = e.f.sq, r = reach(t, from, () => false, s => s !== from && !!foeOn(s)); if (t !== 'p') return r.moves; const [x, y] = XY(from); return DIAG.map(([a, b]) => [x + a, y + b]).filter(([a, b]) => a >= 0 && b >= 0 && a < 8 && b < 8).map(([a, b]) => sqOf(a, b)).filter(free);
}
function makeLevel(node) {
  const D = node.s, A = act(), boss = node.k === 'boss', sizes = D < 3 ? [[5, 6], [6, 6]] : D < 9 ? [[6, 6], [6, 7], [7, 7]] : [[7, 7], [7, 8], [8, 7]];
  for (let n = 0; n < 400; n++) {
    const [w, h] = boss ? [7, 8] : node.k === 'gate' ? [6, 8] : pick(sizes), x0 = Math.floor((8 - w) / 2), y0 = Math.floor((8 - h) / 2), cells = new Set(), kind = pick(['voll', 'ecken', 'loch', 'insel', 'kreuz', 'steg']); const cx = (w - 1) / 2, cy = (h - 1) / 2;
    for (let x = 0; x < w; x++) for (let y = 0; y < h; y++) { const dx = Math.abs(x - cx), dy = Math.abs(y - cy); let ok = true; if (kind === 'ecken') ok = dx + dy < cx + cy - .9; if (kind === 'loch') ok = !(dx < 1 && dy < 1); if (kind === 'insel') ok = Math.random() > .13; if (kind === 'kreuz') ok = dx < cx - .9 || dy < cy - .9; if (kind === 'steg') ok = dy > .9 || dx > .4 && dx < 1.8 || w < 6 && dx < .6; if (ok) cells.add(sqOf(x0 + x, y0 + y)); }
    const low = [...cells].filter(s => XY(s)[1] === y0).sort((a, b) => Math.abs(XY(a)[0] - 3.5) - Math.abs(XY(b)[0] - 3.5)), start = low[0]; if (!start) continue;
    const cols = shuffle([...cells].filter(s => cheb(s, start) > 1)).slice(0, Math.floor(rnd(2, 5))), seen = new Set([start]), q = [start]; run.lv = { cells, cols, kind }; while (q.length) { const [x, y] = XY(q.pop()); for (const [a, b] of [...ORTH, ...DIAG]) { const s = sqOf(x + a, y + b); if (x + a >= 0 && x + a < 8 && y + b >= 0 && y + b < 8 && free(s) && !seen.has(s)) { seen.add(s); q.push(s); } } } if (seen.size !== cells.size - cols.length) continue;
    const list = node.foes.map((t, i) => ({ t, tr: !!node.tr?.[i], boss: boss && !i, elite: node.k === 'elite' && !i, target: node.k === 'kill' && !i })), top = Math.max(...[...seen].map(s => XY(s)[1])); let gate = null; if (node.k === 'gate') { gate = pick([...seen].filter(s => XY(s)[1] === top)); if (cheb(gate, start) < 5) continue; }
    const spots = shuffle([...seen].filter(s => s !== gate && cheb(s, start) >= 3 && XY(s)[1] >= y0 + h / 2 - 1)); if (node.k === 'kill') spots.sort((a, b) => XY(b)[1] - XY(a)[1]); if (spots.length < list.length) continue; list.forEach((e, i) => e.sq = spots[i]); if (n < 300 && list.some(e => { const f = { t: e.t, f: { sq: e.sq } }; run.foes = []; return threat(f).includes(start); })) continue;
    run.foes = []; return { cells, cols, kind, start, list, gate, top, low: y0, bossT: boss ? node.foes[0] : null };
  }
}
let ether, pillars;
function buildRunWorld() {
  if (ether) return; const g = new THREE.PlaneGeometry(8.06, 8.06); g.rotateX(-PI / 2);
  ether = new THREE.Mesh(g, new THREE.ShaderMaterial({ uniforms: { c: { value: c3(.2, .1, .8) }, uTime: U.time, uNoise: U.noise }, vertexShader: 'varying vec2 p; void main(){ p=position.xz; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }', fragmentShader: 'varying vec2 p; uniform vec3 c; uniform float uTime; uniform sampler2D uNoise; void main(){ vec2 q=p*.16; float a=texture2D(uNoise,q+uTime*vec2(.011,.007)).r, b=texture2D(uNoise,q*1.9-uTime*vec2(.008,.013)+a*.25).r; float w=smoothstep(.34,.0,abs(a-b)); w*=w; vec2 e=abs(fract(p)-.5); gl_FragColor=vec4(c*(.05+.5*w*b),1.); }' })); ether.position.y = -.07; ether.visible = false; scene.add(ether);
  const col = lat([[.3, 0], [.3, .07], [.24, .1], [.2, .13], [.185, .5], [.175, .86], [.21, .9], [.19, 1.02], [.1, .97], [.001, .93]], 20, { crease: .5, fold: (a, t) => t > .2 && t < .8 ? 1 + .06 * Math.cos(a * 10) : 1 }); pillars = new THREE.InstancedMesh(col, stoneMaterial({ color: 0x777a82, rough: .8, scale: .4, vein: c3(.15, .15, .17), veinA: .5, bump: .02 }), 8); pillars.castShadow = pillars.receiveShadow = true; pillars.frustumCulled = false; pillars.count = 0; scene.add(pillars);
}
function setTile(t, k) { t.h = k; const s = Math.max(.0001, Math.min(1, k * 1.4)); _mm.makeScale(s, s, s).setPosition(t.x, -.1 - (1 - k) * .55, t.z); t.o.setMatrixAt(t.i, _mm); t.o.instanceMatrix.needsUpdate = true; }
function setPillar(c, k) { c.k = k; _mm.makeRotationY(c.r).scale(_a.set(1, c.y * Math.max(.001, k), 1)).setPosition(c.p.x, k < .02 ? -3 : 0, c.p.z); pillars.setMatrixAt(c.i, _mm); pillars.instanceMatrix.needsUpdate = true; }
function tickPillars() { // Säulen versinken, wenn sie im Zweikampf die Sicht verstellen
  if (duelOn || cam.k > .02) for (const c of run.pil || []) { let t = 1; if (duelOn) { const a = camera.position, b = cam.s.c, dx = b.x - a.x, dz = b.z - a.z, L2 = dx * dx + dz * dz, u = ((c.p.x - a.x) * dx + (c.p.z - a.z) * dz) / L2, d = Math.hypot(c.p.x - a.x - dx * u, c.p.z - a.z - dz * u); if (u < .93 && d < .95) t = 0; } if (Math.abs(c.k - t) > .01) setPillar(c, lerp(c.k, t, .16)); else if (c.k !== t) setPillar(c, t); } else for (const c of run.pil || []) if (duelWas) setPillar(c, 1); duelWas = duelOn || cam.k > .02;
}
let duelWas = false;
async function shapeBoard(cells, cols, dur = .9) {
  const M = new Map(L.tiles.map(t => [sqOf(t.x + 3.5, 3.5 - t.z), t])), jobs = []; for (const [s, t] of M) { const a = t.h, b = cells.has(s) ? 1 : 0; if (a === b) continue; const dl = (t.x + 3.5 + (3.5 - t.z)) / 14 * .6; jobs.push(tween(dur, (k, r) => setTile(t, lerp(a, b, smooth(dl, dl + .4, r))), 'lin')); }
  pillars.count = cols.length; run.pil = cols.map((s, i) => ({ i, p: sqPos(s), r: rnd(TAU), y: rnd(.75, 1.1), k: 1 })); run.pil.forEach(c => jobs.push(tween(dur, k => setPillar(c, k))));
  if (jobs.length) SCRAPE(1, .2); await Promise.all(jobs);
}
function theme(a) { const K = a ? a : { key: 0xffe9d0, fire: 0xff7a2a }; L.key.color.set(K.key); L.fires.forEach(f => f.color.set(K.fire)); if (a) ether.material.uniforms.c.value.setRGB(...a.ether); }

// ── Figuren
function heroFig(t, sq) { const f = spawn(t, 'w', sq), P = f.u.uPal.value.slice(); P[RO] = c3(.015, .27, .15); P[GL] = c3(.12, 1, .5); f.u.uPal.value = P; f.u.uGlow.value = c3(.25, 1, .55); run.hero = f; f.rimT = t === 'h' ? 0 : .5; return f; }
async function morph(t) { // Verwandlung in die Figur der Karte und zurück
  const f = run.hero; if (f.type === t) return; f.busy = true; snd.magic(.7); fx.motes(f.pos, c3(.25, 1, .55), 26, .4, 1.3); flash(V(f.pos.x, 1, f.pos.z), c3(.25, 1, .55), 30); await tween(.24, k => f.u.uDissolve.value = k, 'lin'); const sq = f.sq, r = f.g.rotation.y; drop(f); const n = heroFig(t, sq); n.g.rotation.y = r; n.u.uDissolve.value = 1; await tween(.28, k => n.u.uDissolve.value = 1 - k, 'lin');
}
function addFoe(e) {
  const D = nodeAt(run.st.node).s, A = act(), B = FOE[e.t], f = spawn(e.t, 'b', e.sq), hp = Math.round(e.boss ? ACTS[A].bhp : B.hp * (1 + D * .055) * (e.elite ? 1.6 : 1)), o = { t: e.t, f, hp, max: hp, target: !!e.target, tr: !!e.tr, phase: 1, dir: [0, -1], d: Math.round(B.d * (1 + D * .04) * (e.elite ? 1.15 : e.boss && A === 2 ? 1.35 : 1)), hits: B.hits + (e.boss ? 1 : 0), boss: !!e.boss, elite: !!e.elite, name: e.boss ? ACTS[A].bn : e.target ? 'Ziel: König' : (e.elite ? 'Elite: ' : '') + (e.tr ? TRAIT[e.t][0] : SOUL[e.t].n) };
  if (e.tr && !e.boss && !e.elite && !e.target) { const P = f.u.uPal.value.slice(); P[GL] = c3(.45, .95, 1.7); f.u.uPal.value = P; f.u.uGlow.value = P[GL].clone(); }
  if (e.boss || e.elite || e.target) { f.big = e.boss ? 1.22 : 1.1; f.g.scale.multiplyScalar(f.big); const P = f.u.uPal.value.slice(); P[GL] = e.boss || e.target ? c3(1, .5, .03) : c3(.75, .15, 1); P[ST] = P[ST].clone().lerp(e.boss ? c3(.2, .07, .05) : c3(.12, .05, .2), .5); f.u.uPal.value = P; f.u.uGlow.value = P[GL].clone(); }
  f.u.uDissolve.value = 1; tween(.8, k => f.u.uDissolve.value = 1 - k, 'lin'); fx.motes(f.pos, f.u.uGlow.value, 14, .3, 1); o.tag = document.createElement('div'); o.tag.className = 'tag'; o.tag.innerHTML = '<svg viewBox="0 0 24 24"><path d="M12 2 4 5v6c0 5 3.4 9 8 11 4.6-2 8-6 8-11V5z"/></svg>' + (cfg.sym || e.boss && e.t === 'k' ? `<em>${icon(e.t, 'w')}</em>` : '') + '<i><u></u></i><b></b>' + (e.tr ? '<s>✦</s>' : ''); $('tags').append(o.tag); run.foes.push(o); return o;
}

// ── Ablauf
async function runBoard(node) {
  const S = run.st, A = Math.floor((node.s - 1) / STEPS); S.node = node.id; runSave(); run.busy = true; run.card = -1; run.free = run.guard = run.uhr = false; run.crack = []; run.rush = []; run.foes.forEach(e => e.tag.remove()); run.foes = []; run.slain = []; run.kind = node.k; clearDebris(); hideMap(); for (const f of [...figures]) drop(f); theme(ACTS[A]); const lv = makeLevel(node); run.lv = lv; run.hand = S.deck.map(c => ({ ...c, used: 0 })); runHud(); cam.fit(); cam.pend = 1; cam.az = 0; { const v = [...lv.cells].map(XY), e = i => Math.max(...v.map(c => Math.abs(c[i] - 3.5))) + .5; cam.zoom = clamp(4.75 / (Math.max(e(0), e(1)) + .75), 1, innerWidth / innerHeight > .65 ? 1.14 : 1.27); }
  veil(0); await shapeBoard(lv.cells, lv.cols); const h = heroFig('h', lv.start); h.u.uDissolve.value = 1; await tween(.5, k => h.u.uDissolve.value = 1 - k, 'lin'); lv.list.forEach(addFoe); snd.magic(1); await wait(.7); run.turn = 0;
  toast({ boss: ACTS[A].bn + ' erwartet dich', kill: 'Attentat: Besiege den König', gate: 'Ausbruch: Erreiche das goldene Tor', elite: 'Elitekampf', fight: 'Besiege alle Figuren' }[node.k], 3200); heroTurn();
}
function heroTurn() { bossPlan(); rushPlan(); run.card = -1; run.focus = null; run.busy = false; run.free = run.guard = false; runMarks(); runHud(); }
function runMarks() {
  if (run.busy) { for (const k of ['sel', 'mv', 'cap', 'thr', 'last', 'chk']) setMark(k, []); setMark('crk', run.crack || []); run.foes.forEach(e => e.f.rimT = 0); labels([]); return; }
  const r = heroReach(), G = c3(.3, 1.1, .6), c = run.hand[run.card], shield = run.guard || c?.t === 'k' || c?.t === 'r' && c.g === 1; marks.sel.material.uniforms.c.value = marks.mv.material.uniforms.c.value = G; setMark('crk', run.crack); setMark('last', run.lv.gate ? [run.lv.gate] : []); setMark('chk', []); setMark('sel', [run.hero.sq]); setMark('mv', r.moves.slice(0, 28)); setMark('cap', r.hits.slice(0, 8).map(h => h.sq)); const src = run.focus ? [run.focus] : run.foes.filter(e => !e.stun); setMark('thr', [...new Set(src.flatMap(threat))]); run.foes.forEach(e => e.f.rimT = e === run.focus ? .8 : 0);
  const out = [], add = (sq, d, cls, txt) => out.push({ sq, d, cls, txt }); if (c?.t !== 'p') { for (const s of [...r.moves, run.hero.sq]) { const d = risk(s, null, s === run.hero.sq ? run.guard : shield); if (d) add(s, d, 'bad', '−' + d); } } for (const h of r.hits) add(h.sq, 0, 'hit', String(effDmg(foeOn(h.sq), c ? cardDmg(c) : heroDmg(), c, h.stand))); for (const s of run.crack) add(s, 0, 'crack', 'Riss'); if (run.lv.gate) add(run.lv.gate, 0, 'gate', 'Tor'); for (const e of run.foes) if (e.tr && e.t === 'r' && e.dir) { const n = Math.hypot(...e.dir); out.push({ sq: e.f.sq, cls: 'front', txt: 'Front', off: [e.dir[0] / n * .56, -e.dir[1] / n * .56] }); } labels(out);
}
function labels(L0) { run.lab?.forEach(l => l.el.remove()); run.lab = L0.map(l => { const el = document.createElement('div'); el.className = 'lab ' + l.cls; el.textContent = l.txt; $('tags').append(el); const p = sqPos(l.sq); if (l.off) { p.x += l.off[0]; p.z += l.off[1] - .3; } return { ...l, el, p }; }); }
function runTap(cand) {
  if (run.busy || sheetOpen()) return; const r = heroReach(), t = cand.find(s => r.hits.some(h => h.sq === s) || r.moves.includes(s)); if (t) return heroAct(t, r);
  const e = cand.map(foeOn).find(Boolean); if (e) { run.focus = run.focus === e ? null : e; snd.tap(); if (run.focus) toast(`${e.name}: ${e.hp} von ${e.max} Leben, ${e.d} Schaden. ${e.stun ? 'Setzt diese Runde aus.' : covered(e) ? 'Gedeckt: Du triffst nur halb so hart.' : 'Ungedeckt.'}${run.rush.includes(e) && !e.stun ? ' Stürmt: zieht und schlägt in derselben Runde.' : ''}${e.tr ? ' ' + TRAIT[e.t][2] : ''}`, e.tr || run.rush.includes(e) ? 6500 : 4000); } else { run.focus = null; if (run.card >= 0) { run.card = -1; runHud(); } } runMarks();
}
function pickCard(i) {
  if (run.busy || sheetOpen()) return; const c = run.hand[i]; if (!run.map && c.stolen) { snd.tap(); return toast('Der Dunkle König benutzt diese Karte gerade selbst.', 2400); } if (!run.map && c.used) { snd.tap(); return toast(c.used > 1 ? 'Verbraucht. Kehrt nach zweimal Sammeln zurück.' : 'Verbraucht. Sammeln holt die Karte zurück.', 2200); } if (run.free) return toast('Du hast nur noch einen Schritt.', 1800);
  run.card = run.card === i ? -1 : i; run.focus = null; snd.tap(); buzz(8); runHud(); if (run.map) return; runMarks(); if (run.card >= 0) { const r = heroReach(); if (!r.moves.length && !r.hits.length) toast('Von hier aus gibt es für diese Seele kein Ziel.', 2200); }
}
const won = () => !run.foes.length || run.kind === 'kill' && !run.foes.some(e => e.target) || run.kind === 'gate' && run.hero.sq === run.lv.gate;
async function heroAct(to, r) {
  const c = run.hand[run.card], hit = r.hits.find(h => h.sq === to), type = c ? c.t : 'h', H = () => run.hero, from0 = H().sq, slain0 = run.slain.length, wasFree = run.free; run.busy = true; run.free = false; runMarks(); if (c) { c.used = c.t === 'q' && c.g !== 1 ? 2 : 1; run.card = -1; } runHud(); if (c) await morph(type);
  if (type === 'k' || type === 'r' && c.g === 1) { run.guard = true; fx.motes(H().pos, c3(1, .75, .2), 24, .5, 1.2); }
  if (hit) {
    const e = foeOn(to), dmg = effDmg(e, c ? cardDmg(c) : heroDmg(), c, hit.stand); if (hit.stand !== H().sq) { H().sq = hit.stand; await travel(H(), sqPos(hit.stand)); }
    const [ax, ay] = XY(H().sq), [bx, by] = XY(to), dx = Math.sign(bx - ax), dy = Math.sign(by - ay); if (type === 'b' && c.g === 0) e.stun = true;
    const dead = await strike(H(), e.f, { atk: true, foe: e, d: dmg, n: c ? SOUL[c.t].hits : 3 }); if (run.st.hp <= 0 && !await fallen(V())) return defeat();
    if (type === 'b') { for (let i = 1, x = bx + dx, y = by + dy; i < 8; i++, x += dx, y += dy) { const s = sqOf(x, y); if (x < 0 || y < 0 || x > 7 || y > 7 || !free(s)) break; const o = foeOn(s); if (!o) continue; const a = V(sqPos(to).x, .8, sqPos(to).z), bolt = new Bolt(c3(.25, 1, .55)); snd.zap(); bolt.set(a, o.f.chest(), .12); popup(o.f, 'Spieß', 'perfect'); await tween(.3, k => bolt.m.uniforms.k.value = 1 - k, 'lin'); bolt.dispose(); if (c.g === 0) o.stun = true; hurtFoe(o, effDmg(o, cardDmg(c) / 2, c, H().sq)); await wait(.25); if (o.hp <= 0) killFoe(o); break; } }
    if (type === 'r' && !dead) await shove(e, dx, dy, c.g === 0 ? 2 : 1);
    if (dead && type !== 'b') { H().sq = to; await travel(H(), sqPos(to)); }
  } else { H().sq = to; await travel(H(), sqPos(to)); }
  if (type === 'n' && H().sq !== from0) {
    if (c.g === 0) { const near = run.foes.filter(e => cheb(e.f.sq, H().sq) === 1); if (near.length) { shock(H().pos, c3(.25, 1, .55), 1.7); snd.thud(.8); cam.shake(.35); near.forEach(e => hurtFoe(e, 4)); await wait(.4); near.forEach(e => e.hp <= 0 && killFoe(e)); } }
    const fork = reach('n', H().sq, foeOn, () => false).hits.map(h => foeOn(h.sq)); if (fork.length > 1) { fork.forEach(e => { e.stun = true; popup(e.f, 'Gabel', 'perfect'); fx.motes(e.f.pos, c3(.25, 1, .55), 16, .4, 1); }); snd.magic(1); runTags(); await wait(.7); }
  }
  if (run.st.hp <= 0 && !await fallen(V())) return defeat(); const kills = run.slain.length - slain0; if (c && kills) { if (type === 'n' && c.g === 1) c.used = 0; if (type === 'k' && c.g === 0) heal(4); } if (type === 'k' && c.g === 1) { const o = run.hand.find(x => x !== c && x.used); if (o) o.used = 0; }
  if (type === 'p' && XY(H().sq)[1] === run.lv.top) { c.t = 'q'; c.g = undefined; c.used = 0; popup(H(), 'Umwandlung', 'perfect'); snd.fanfare(); runHud(); await wait(.6); }
  if (c) { await wait(.15); await morph('h'); } if (won()) return victory(); const again = m => { run.busy = false; run.focus = null; runMarks(); runHud(); toast(m, 2000); };
  if (type === 'p') return again('Der Bauer kostet keinen Zug. Du bist noch einmal dran.'); if (kills && has('sturm') && !wasFree) { run.free = true; return again('Sturmbanner: Geh noch einen Schritt.'); } await foeTurn();
}
async function shove(e, dx, dy, n) { // Rammstoß: zurück, gegen ein Hindernis oder ins Leere
  if (e.boss) return popup(e.f, 'Standhaft'); for (let i = 0; i < n && !e.gone; i++) {
    const [x, y] = XY(e.f.sq), X = x + dx, Y = y + dy, s = sqOf(X, Y), out = X < 0 || Y < 0 || X > 7 || Y > 7, home = sqPos(e.f.sq), p = home.clone().add(V(dx, 0, -dy)), o = !out && foeOn(s); e.f.busy = true;
    if (!out && !run.lv.cells.has(s)) { snd.scrape(1); await tween(.25, k => e.f.pos.lerpVectors(home, p, k), 'out'); snd.whoosh(1.4); await tween(.45, k => { e.f.lift = -2.2 * k; e.f.u.uDissolve.value = k; }, 'in'); popup(e.f, 'Sturz', 'perfect'); hurtFoe(e, 12, 'perfect'); fx.motes(p, c3(.25, 1, .55), 30, .5, 1.4); e.f.pos.copy(home); e.f.lift = 0; if (e.hp <= 0) { e.f.u.uDissolve.value = 1; killFoe(e, V(), true); } else await tween(.4, k => e.f.u.uDissolve.value = 1 - k, 'lin'); await wait(.2); if (!e.gone) e.f.busy = false; return; }
    if (out || run.lv.cols.includes(s) || o || s === run.hero.sq) { await tween(.12, k => e.f.pos.lerpVectors(home, p, k * .3), 'in'); snd.thud(1); cam.shake(.4); fx.dust(p, DUST.b, 16, .3, 1); hurtFoe(e, 4); if (o) hurtFoe(o, 4); await tween(.2, k => e.f.pos.lerpVectors(home, p, .3 * (1 - k))); for (const q of [e, o]) if (q && q.hp <= 0) killFoe(q); if (!e.gone) e.f.busy = false; return; }
    snd.scrape(1); e.f.sq = s; await tween(.28, k => e.f.pos.lerpVectors(home, p, k), 'out'); e.f.busy = false;
  }
}
async function gather() {
  if (run.busy || sheetOpen() || run.map) return; if (run.free) { run.free = false; run.busy = true; runMarks(); return foeTurn(); } run.busy = true; run.card = -1; runMarks(); run.hand.forEach(c => c.used = Math.max(0, c.used - 1)); snd.magic(.6); fx.motes(run.hero.pos, c3(.25, 1, .55), 20, .4, 1); runHud(); await wait(.4); if (has('uhr') && !run.uhr) { run.uhr = true; run.busy = false; runMarks(); runHud(); return toast('Sanduhr: Dieses Sammeln war frei.', 2000); } await foeTurn();
}
const heal = n => { const S = run.st, a = Math.min(n, S.max - S.hp); if (a <= 0) return; S.hp += a; popup(run.hero, '+' + a, 'heal'); runHud(); };
function hurtFoe(e, d, cls = '') { d = Math.min(Math.round(d), e.hp); e.hp -= d; popup(e.f, String(d), cls); runTags(); runVs(); }
function mend(e, n) { n = Math.min(n, e.max - e.hp); if (n <= 0) return; e.hp += n; popup(e.f, '+' + n, 'bad'); fx.motes(e.f.pos, c3(1, .3, .25), 14, .3, 1); runTags(); }
function killFoe(e, dir, fell) { if (e.gone) return; e.gone = true; const f = e.f; if (!fell) fracture(f, { levels: 5, force: e.boss ? 2.8 : 2.2, dir: dir || V(), life: 3 }), boom(f.chest(), { col: DUST.b, glow: f.u.uGlow.value, s: .7, n: 22 }); fx.motes(f.pos, c3(.25, 1, .55), 30, .4, 1.6); drop(f); e.tag.remove(); run.foes.splice(run.foes.indexOf(e), 1); run.slain.push(e.t); const n = e.boss ? 8 : e.elite ? 3 : 1; run.st.shards += n; run.st.kills++; if (has('kelch')) heal(1); if (e.tr && e.t === 'p') blast(f.sq, f.pos); }
function blast(sq, p) { const q = p.clone(); snd.thud(1.2); snd.chop(.8); cam.shake(.7); flash(V(q.x, .6, q.z), HOT, 90); shock(q, HOT, 1.9); fx.sparks(V(q.x, .5, q.z), null, 60, HOT, 3); for (const o of [...run.foes]) if (!o.gone && cheb(o.f.sq, sq) === 1) { hurtFoe(o, 4); if (o.hp <= 0) killFoe(o); } if (run.hero && !run.hero.dead && cheb(run.hero.sq, sq) <= 1) hurtHero(4); }
function hurtHero(d) { const S = run.st; d = Math.min(d, S.hp); S.hp -= d; popup(run.hero, d ? '−' + d : 'Pariert', d ? 'bad' : 'perfect'); runHud(); runVs(); }

const SWING = { h: [['wind', 'hit'], ['sweepW', 'sweepM'], ['guard', 'light']], k: [['wind', 'hit'], ['sweepW', 'sweepM'], ['guard', 'light']], p: [['wind', 'hit'], ['wind', 'hit2'], ['stabW', 'stab']], q: [['guard', 'light'], ['wind', 'hit'], ['crossW', 'cross']], r: [['lean', 'ram'], ['high', 'slam'], ['guard', 'light']], n: [['rear', 'stomp'], ['guard', 'light'], ['rear', 'light']], b: [['raise', 'cast'], ['raise', 'crush'], ['grasp', 'cast']] };
// Schlagfolge mit Tipp-Fenstern. atk: Held greift an, sonst verteidigt er sich.
const GAP = .5;
function blows(o, foe) { // Finten und Doppelschläge, je weiter die Jagd, desto öfter
  const D = nodeAt(run.st.node).s, t = foe.t, p = clamp((D - 1) * .07, 0, .65), out = []; let seen = 0; for (let i = 0; i < o.n; i++) {
    if (o.atk || Math.random() > (foe.elite || foe.boss ? Math.max(p, .4) : p)) { out.push({ w: 1 }); continue; } const k = t === 'p' ? 'two' : t === 'b' || t === 'r' ? 'feint' : pick(['feint', 'two']); seen++;
    if (k === 'two') out.push({ w: .55 }, { w: .55, follow: true }); else out.push({ w: 1, feint: rnd(.6, .9) });
  } if (seen && !run.meta.feints) { run.meta.feints = 1; $('hint').textContent = 'Achtung, Finten: Springt der Ring zurück, warte auf den zweiten Anlauf'; } return out;
}
async function strike(A, B, o) {
  const { D, zoom, reach: R, S } = stage(A, B, .7), foe = o.foe, dir = D.dir; run.vs = foe; runVs(); await Promise.all([rise(A), rise(B), A.turn(B.pos, .3), B.turn(A.pos, .35)]); const home = A.pos.clone(), stand = B.pos.clone().addScaledVector(dir, -R); if (A.pos.distanceTo(stand) > .05) await glide(A, stand); await Promise.all([zoom, A.to('guard', .2), B.to('guard', .2)]);
  $('hint').textContent = o.atk ? 'Angriff! Tippe, wenn sich die Ringe decken' : 'Abwehr! Tippe, wenn sich die Ringe decken'; const magic = A.type === 'b', blunt = magic || A.type === 'r' || A.type === 'n', G = o.atk ? c3(.25, 1, .55) : A.u.uGlow.value; let all = true, counter = 0, sure = 0; const plan = blows(o, foe); $('pips').innerHTML = '<i></i>'.repeat(plan.length); let at0 = 0; await wait(.12);
  for (let i = 0; i < plan.length && run.st.hp > 0 && foe.hp > 0; i++) {
    cam.aim({ az: D.s * rnd(.95, 1.5), d: rnd(2.9, 3.5), el: rnd(.1, .22) }); const [w, h] = SWING[A.type][i % 3], b = plan[i], lead = b.follow ? Math.max(.3, at0 + GAP - clk.t) : i ? rnd(.68, .98) * (1 - .1 * (o.chain || 0)) : 1.1, q = qte.arm(lead, o.atk, B, { feint: b.feint, gap: plan[i + 1]?.follow ? GAP : 0 }), last = i === plan.length - 1; at0 = q.at; if (!blunt) trailOn(A, 1, A.type === 'q' || A.type === 'p'); if (!i) B.to('guard', .2); A.to(w, Math.max(.2, lead - .3), 'out'); if (magic) fx.motes(A.pos, G, 10, .4, 1); if (A.type === 'n' && !i) snd.neigh(); if (b.feint) { A.to(w, .25, 'out'); await wait(b.feint * .7); snd.whoosh(.6); A.to('guard', .16); await wait(b.feint * .3); A.to(w, Math.max(.2, lead - .3), 'out'); }
    await wait(lead - .15); if (!magic) { snd.whoosh(1 + i * .2); push(A, dir, A.type === 'r' ? .3 : .14, .13, 'in'); } await Promise.all([A.to(h, .14, 'in'), wait(Math.max(0, q.at - clk.t))]); let bolt; if (magic) { bolt = new Bolt(G); snd.zap(); bolt.set(A.world('wR', A.def.orb), B.chest(), .12); }
    const res = await q.p, p = B.chest(); all &&= res === 'perfect'; $('pips').children[i].className = res; if (magic) tween(.22, k => { bolt.set(A.world('wR', A.def.orb), B.chest(), .12); bolt.m.uniforms.k.value = 1 - k; }, 'lin').then(() => bolt.dispose()); const base = o.d / o.n * b.w;
    if (o.atk) { const d = base * (res === 'perfect' ? (has('siegel') ? 1.8 : 1.5) : res === 'good' ? 1.1 : .7) + sure, n = Math.max(1, Math.floor(d)); sure = d - n; hurtFoe(foe, last && sure > .5 ? n + 1 : n, res); B.to('hurt', .14, 'out'); B.jit = 1; snd.chop(res === 'perfect' ? 1.2 : .8); fx.sparks(p, dir, res === 'perfect' ? 44 : 20); cam.shake(res === 'perfect' ? .4 : .2); if (res === 'perfect') flash(p, G, 26); B.u.uCrack.value = clamp(1 - foe.hp / foe.max) * .8; if (foe.hp > 0) wait(.2).then(() => { B.jit = 0; if (!B.dead && foe.hp > 0) B.to('guard', .22); }); }
    else if (res === 'perfect') { B.to('parry', .07, 'out'); snd.clang(1); fx.sparks(p.lerp(A.chest(), .4), dir.clone().negate(), 46, HOT, 3); flash(p, HOT, 26); cam.shake(.25); sure += base * .35; { const d = Math.floor(sure); sure -= d; hurtHero(d); } counter += has('spiegel') ? 4 : 1; A.jit = .8; wait(.15).then(() => A.jit = 0); }
    else { const d = Math.max(1, Math.round(base * (res === 'good' ? .7 : 1))); if (res === 'good') { B.to('parry', .08, 'out'); snd.clang(.6); fx.sparks(p, null, 16); } else { B.to('hurt', .14, 'out'); snd.chop(.9); snd.thud(.4); cam.shake(.45); buzz([30, 20, 40]); } hurtHero(d); wait(.2).then(() => { if (!B.dead && run.st.hp > 0) B.to('guard', .2); }); }
    trailOn(A, 0, 1); if (last || foe.hp <= 0 || run.st.hp <= 0) { slowmo(.3, .3); await wait(.14); } else { await wait(.1); push(A, dir, A.type === 'r' ? -.3 : -.14, .16); }
  }
  let dead = false; if (all && o.n > 1) { popup(run.hero, o.atk ? 'Makellose Kombo' : 'Makellose Abwehr', 'perfect'); if (o.atk && foe.hp > 0) hurtFoe(foe, 2, 'perfect'); else if (!o.atk) counter += 2; }
  if (counter && !o.atk && run.st.hp > 0) { await wait(.12); B.to('light', .16, 'in'); snd.whoosh(1.2); await wait(.16); hurtFoe(foe, counter, 'perfect'); snd.chop(1); fx.sparks(A.chest(), dir.clone().negate(), 30); A.to('hurt', .16, 'out'); cam.shake(.3); await wait(.25); }
  if (foe.hp <= 0) { dead = true; killFoe(foe, dir.clone().multiplyScalar(o.atk ? 1 : -1)); await wait(.55); }
  if (run.st.hp <= 0) await fallen(dir);
  $('hint').textContent = ''; $('pips').innerHTML = ''; run.vs = null; runVs(); trails.R.clear(); trails.L.clear(); A.jit = B.jit = 0; const back = async f => { if (f.dead) return; const t = sqPos(f.sq); if (f.pos.distanceTo(t) > .05) { f.to(WALK[f.type], .2); await glide(f, t, { dur: .35 }); } await settle(f); setHi(f, 0); }; await Promise.all([back(A), back(B), unstage(.7)]); return dead;
}
async function fallen(dir) { // Held am Ende: Phönixfeder oder Niederlage
  const B = run.hero; if (has('feder') && !run.st.feder) { run.st.feder = true; run.st.hp = 12; runHud(); snd.magic(1.6); fx.motes(B.pos, c3(1.2, .5, .1), 60, .6, 2); flash(B.chest(), c3(1, .5, .1), 80); popup(B, 'Phönixfeder', 'heal'); await wait(.9); return true; }
  fracture(B, { levels: 5, force: 2.2, dir, life: 4 }); boom(B.chest(), { col: DUST.w, glow: B.u.uGlow.value }); drop(B); slowmo(.25, .7); await wait(1.2); return false;
}
// ── Endgegner mit drei Phasen, die Grenzen liegen bei zwei Dritteln und einem Drittel Leben
const boss = () => run.foes.find(e => e.boss);
async function bossPhase() {
  const e = boss(); if (!e) return; const want = e.hp <= e.max / 3 ? 3 : e.hp <= e.max * 2 / 3 ? 2 : 1; if (e.phase >= want) return; const from = e.phase; e.phase = want; snd.crack?.(1); snd.magic(1.4); snd.thud(1); cam.shake(.8); shock(e.f.pos, e.f.u.uGlow.value, 3); flash(e.f.chest(), e.f.u.uGlow.value, 90); fx.motes(e.f.pos, e.f.u.uGlow.value, 50, .7, 2); e.f.to('win', .3); popup(e.f, `Phase ${want}`, 'bad');
  const key = run.lv.bossT, T = { r: ['Der Turm bebt: Rissige Felder stürzen nach deinem Zug ein.', 'Der Turm wütet: Jetzt brechen noch mehr Felder weg.'], q: ['Die Königin ruft Bauern zu sich.', 'Die Königin ruft Sprengbauern.'], k: ['Der König führt deine eigenen Seelen gegen dich. Das Zeichen zeigt, welche.', 'Der König raubt dir jede Runde die Karte, die er benutzt.'] }[key]; toast(T[want - 2], 5500); await wait(.8); e.f.to('idle', .4); if (key === 'q') for (let i = from; i < want; i++) await summon(e, 2, i === 2);
}
async function summon(e, n, tr) { const s = [...run.lv.cells].filter(q => free(q) && !foeOn(q) && cheb(q, run.hero.sq) > 1 && XY(q)[1] > run.lv.low + 1).sort((a, b) => cheb(a, e.f.sq) - cheb(b, e.f.sq)); for (const q of s.slice(0, Math.min(n, 8 - run.foes.length))) { addFoe({ t: 'p', sq: q, tr }); snd.magic(.8); await wait(.3); } }
function bossPlan() { // legt vor deinem Zug offen, was der Endgegner als Nächstes tut
  run.hand.forEach(c => c.stolen = false); const e = boss(); if (!e || e.phase < 2) return; const key = run.lv.bossT;
  if (key === 'r') run.crack = pickCracks(e.phase === 3 ? 3 : 2);
  if (key === 'k') { const L0 = run.hand.filter(c => e.phase === 2 || !c.used), c = pick(L0.length ? L0 : run.hand); e.t = c.t === 'p' ? 'k' : c.t; e.tag.querySelector('em').innerHTML = icon(c.t, 'w'); fx.motes(e.f.pos, c3(1, .5, .03), 14, .4, 1.2); if (e.phase === 3) c.stolen = true; }
}
function pickCracks(n) { // nie so, dass das Brett zerfällt
  const out = [], C = run.lv.cells; for (const s of shuffle([...C]).sort((a, b) => cheb(a, run.hero.sq) - cheb(b, run.hero.sq) + rnd(-2, 2))) { if (out.length >= n || C.size - out.length <= 20) break; if (!free(s) || s === boss()?.f.sq) continue; const left = [...C].filter(q => free(q) && q !== s && !out.includes(q)), seen = new Set([left[0]]), q = [left[0]]; while (q.length) { const [x, y] = XY(q.pop()); for (const [a, b] of [...ORTH, ...DIAG]) { const t = sqOf(x + a, y + b); if (x + a >= 0 && x + a < 8 && y + b >= 0 && left.includes(t) && !seen.has(t)) { seen.add(t); q.push(t); } } } if (seen.size === left.length) out.push(s); } return out;
}
async function collapse() {
  const L0 = run.crack; run.crack = []; if (!L0.length) return; L0.forEach(s => run.lv.cells.delete(s)); setMark('crk', []); snd.thud(1.2); SCRAPE(.8, .3); cam.shake(.6); const near = s => [...run.lv.cells].filter(q => free(q) && !foeOn(q) && q !== run.hero.sq).sort((a, b) => cheb(a, s) - cheb(b, s))[0];
  await Promise.all(L0.map(async s => { const p = sqPos(s), t = L.tiles.find(t => sqOf(t.x + 3.5, 3.5 - t.z) === s), e = foeOn(s), me = run.hero.sq === s, f = me ? run.hero : e?.f; fx.dust(p, DUST.b, 18, .4, 1.2); if (f) f.busy = true; await tween(.55, k => { setTile(t, 1 - k); if (f) { f.lift = -1.8 * k; f.u.uDissolve.value = k; } }, 'in'); if (!f) return; popup(f, 'Sturz', me ? 'bad' : 'perfect'); if (me) hurtHero(8); else hurtFoe(e, 12, 'perfect'); f.lift = 0; if (e && e.hp <= 0) return killFoe(e, V(), true); if (me && run.st.hp <= 0) return; f.sq = near(s); f.pos.copy(sqPos(f.sq)); f.lastPos.copy(f.pos); await tween(.4, k => f.u.uDissolve.value = 1 - k, 'lin'); f.busy = false; }));
}
async function foeTurn() {
  runHud(); await bossPhase(); await collapse(); if (run.st.hp <= 0 && !await fallen(V())) return defeat(); if (won()) return victory(); { const e = boss(); if (e && run.lv.bossT === 'q' && e.phase === 3 && run.turn % 3 === 2) await summon(e, 1, false); }
  const hs = run.hero.sq, list = attackers(hs), struck = new Set(); let i = 0; for (const e of list) { // Wer dich erreicht, schlägt zu. Jeder weitere Angreifer trifft härter.
    if (e.gone || e.stun || run.st.hp <= 0) continue; let hit = foeReach(e).hits[0]; if (!hit && run.rush.includes(e)) { const m = rushVia(e, hs); if (m) { struck.add(e); popup(e.f, 'Sturmangriff', 'bad'); snd.whoosh(.8); heading(e, e.f.sq, m); e.f.sq = m; await travel(e.f, sqPos(m)); hit = foeReach(e).hits[0]; } } if (!hit) continue; struck.add(e); await wait(.1); heading(e, e.f.sq, hs); if (hit.stand !== e.f.sq) { e.f.sq = hit.stand; await travel(e.f, sqPos(hit.stand)); }
    const hp0 = run.st.hp; await strike(e.f, run.hero, { atk: false, foe: e, d: chainDmg(e, i, run.guard), n: e.hits, chain: i }); i++; if (!e.gone && e.tr && e.t === 'q' && run.st.hp < hp0) mend(e, hp0 - run.st.hp);
    if (!e.gone && e.tr && e.t === 'n' && run.st.hp > 0) { const T = foeReach(e).moves.filter(s => s !== run.lv.gate).sort((a, b) => cheb(b, hs) - cheb(a, hs)); if (T.length) { heading(e, e.f.sq, T[0]); e.f.sq = T[0]; await travel(e.f, sqPos(T[0])); } } if (run.st.hp <= 0) return defeat(); if (won()) return victory();
  }
  // Alle übrigen Figuren ziehen, jede in jeder Runde. Zuerst die Angreifer, dann die Deckung, der gejagte König flieht.
  const mv = run.foes.filter(e => !struck.has(e) && !e.stun), rank = e => e.target && run.turn <= 8 ? 2 : e.t === 'p' ? 1 : 0, late = run.turn > 8; mv.sort((a, b) => rank(a) - rank(b) || cheb(a.f.sq, hs) - cheb(b.f.sq, hs));
  const own = new Set(['h', ...run.hand.filter(c => !c.used).map(c => c.t)].flatMap(t => reach(t, hs, foeOn, () => false, { hero: true }).moves)); // Felder, die der Held gerade angreifen kann
  const near = new Set([hs, ...reach('h', hs, foeOn, () => false, { hero: true }).moves]);
  await Promise.all(mv.map(async (e, i) => {
    const from = e.f.sq, val = s => { e.f.sq = s; const t = foeReach(e, s, hs).hits.length > 0, z = threat(e).filter(q => near.has(q)).length, // so viele Fluchtfelder des Helden nimmt der Zug unter Beschuss
       c = covered(e), g = run.foes.filter(o => o !== e && reach(e.t, s, q => q === o.f.sq, q => q !== s && !!foeOn(q)).hits.length).length; const v = (e.target && !late ? cheb(s, hs) * 1.2 : (t ? 3 : 0) + Math.min(z, 4) * .7 - cheb(s, hs) * (late ? 1.4 : .8)) + (c ? 1.3 : own.has(s) ? (late ? -.2 : e.target ? -2.2 : -.8) : 0) + Math.min(g, 2) * .5 - (e.t === 'p' ? (XY(s)[1] - run.lv.low) * .7 : 0) + Math.random() * .5; e.f.sq = from; return v; };
    let to = foeReach(e).moves.filter(s => s !== run.lv.gate); if (!to.length) to = reach('h', from, () => false, s => s === hs || s !== from && !!foeOn(s)).moves.filter(s => s !== run.lv.gate); /* Eingeklemmt: ein Schritt wie der König */ const best = to.map(s => [val(s), s]).sort((a, b) => b[0] - a[0])[0]?.[1]; if (!best) return; heading(e, from, best); e.f.sq = best; run.moved = (run.moved || 0) + 1; await wait(i * .14); await travel(e.f, sqPos(best)); if (e.t === 'p' && XY(best)[1] === run.lv.low) await crown(e);
  })); for (const e of run.foes) if (e.tr && e.t === 'b' && !e.stun) for (const o of run.foes) if (o !== e && o.hp < o.max && cheb(o.f.sq, e.f.sq) <= 2) mend(o, 3); run.foes.forEach(e => e.stun = false); await bossPhase(); run.turn++; if (run.turn >= 10) { if (run.turn < 16) run.foes.forEach(e => e.d++); if (run.turn === 10) toast('Die Figuren geraten in Zorn und schlagen ab jetzt jede Runde härter zu. Bauern werden nach und nach zur Dame.', 5000); const w = run.foes.find(e => e.t === 'p' && !e.boss && !e.target); if (w) await crown(w); } heroTurn();
}
async function crown(e) { // Auch gegnerische Bauern werden zur Dame
  snd.magic(1.2); const o = e.f, sq = o.sq; await tween(.3, k => o.u.uDissolve.value = k, 'lin'); drop(o); const f = spawn('q', 'b', sq); e.f = f; e.t = 'q'; e.name = 'Umgewandelte Dame'; e.hp += 8; e.max += 8; e.d += 3; e.hits = 3; f.u.uDissolve.value = 1; await tween(.4, k => f.u.uDissolve.value = 1 - k, 'lin'); popup(f, 'Umwandlung', 'bad');
}

// ── Zwischen den Brettern
async function victory() {
  const S = run.st, node = nodeAt(S.node); run.busy = true; runMarks(); runHud(); await wait(.4); for (const e of [...run.foes]) { e.tag.remove(); tween(.7, k => e.f.u.uDissolve.value = k, 'lin'); } run.foes = []; snd.fanfare(); run.hero.to('win', .5); await wait(1.2); run.meta.best = Math.max(run.meta.best, node.s); if (node.k === 'gate') S.shards += 3;
  if (node.k === 'boss' && node.s === STEPS * ACTS.length) return endRun(true);
  const L0 = [...new Set(run.slain)]; if (L0.length) await soulChoice(L0, 'Wähle eine Seele', 'Nur Figuren, die du auf diesem Brett besiegt hast.'); if (node.k === 'boss') heal(Math.ceil(S.max * .5)); S.at = node.id; S.node = null; S.path.push(node.id); if (node.k === 'elite' || node.k === 'boss') await relicChoice(node.k === 'boss' ? 3 : 2); runSave(); showMap();
}
async function soulChoice(types, title, text, skip = 'Keine Seele, 4 Leben heilen') {
  const S = run.st; for (; ;) {
    const ops = types.map(t => { const h = S.deck.find(c => c.t === t); return h ? { ...h, up: (h.up || 0) + 1, note: 'Verstärkt deine Karte um 3 Schaden.' } : { t, up: 0, note: S.deck.length >= slots() ? 'Kein Platz frei: Du musst eine Karte dafür abgeben.' : '' }; }), i = await askCards(title, text, ops, 'Nehmen', skip); if (i < 0) { heal(4); return; }
    const t = ops[i].t, h = S.deck.find(c => c.t === t); if (h) { h.up = (h.up || 0) + 1; return; } if (S.deck.length < slots()) { S.deck.push({ t, up: 0 }); return; }
    const j = await askCards('Welche Karte gibst du ab?', `Dafür kommt: ${SOUL[t].n}.`, S.deck, 'Abgeben', 'Zurück'); if (j >= 0) { S.deck[j] = { t, up: 0 }; return; }
  }
}
async function relicChoice(n) { const S = run.st, L0 = shuffle(Object.keys(RELIC).filter(k => !S.relics.includes(k))).slice(0, n); if (!L0.length) return; const i = await ask('Wähle ein Relikt', 'Es wirkt für den Rest der Jagd.', L0.map(k => ({ t: RELIC[k][0], d: RELIC[k][1] }))); S.relics.push(L0[i]); if (L0[i] === 'herz') { S.max += 8; S.hp += 8; } runHud(); runSave(); }
async function visit(node) { // Felder ohne Kampf
  const S = run.st; if (node.k === 'spring') { const h = Math.ceil(S.max / 3), i = await ask('Quelle', `Du hast ${S.hp} von ${S.max} Leben.`, [{ t: 'Trinken', d: `${h} Leben heilen` }, { t: 'Baden', d: '4 mehr Leben für den Rest der Jagd' }]); if (i) { S.max += 4; S.hp += 4; } else S.hp = Math.min(S.max, S.hp + h); }
  if (node.k === 'chest') await relicChoice(2);
  if (node.k === 'forge') { const j = await askCards('Welche Karte gravieren?', 'Jede Karte trägt höchstens eine Gravur.', S.deck, 'Gravieren', 'Weitergehen'); if (j >= 0) { const c = S.deck[j], i = await ask(SOUL[c.t].n + ' gravieren', c.g === undefined ? 'Wähle eine Wirkung.' : `Ersetzt die Gravur ${ENGR[c.t][c.g][0]}.`, ENGR[c.t].map(g => ({ t: g[0], d: g[1] }))); c.g = i; snd.clang(1); } }
  S.at = node.id; S.path.push(node.id); runSave(); showMap();
}
async function defeat() { run.busy = true; runMarks(); await wait(.8); endRun(false); }
async function endRun(win) {
  const S = run.st, M = run.meta, got = S.shards + (win ? 25 : 0), n = nodeAt(S.node ?? S.at); M.shards += got; if (win) M.wins++; const i0 = act(); run.st = null; runSave(); const i = await ask(win ? 'Der Dunkle König ist gefallen' : 'Deine Jagd ist zu Ende', `${ACTS[i0].n}, Schritt ${n.s} von ${STEPS * 3}. Besiegte Figuren: ${S.kills}. Du behältst ${got} Seelensplitter für dauerhafte Verbesserungen.`, [{ t: 'Zur Ahnenhalle', d: 'Splitter ausgeben und neu aufbrechen', pri: true }, { t: 'Zum Hauptmenü' }]); if (i) return leaveRun(); hall();
}
async function hall() { // dauerhafte Verbesserungen
  const M = run.meta; for (; ;) {
    const ks = Object.keys(META), i = await ask('Seelenjagd', `Ziehe als Held über fremde Bretter, sammle die Seelen besiegter Figuren und stelle dich dem Dunklen König. ${M.shards} Seelensplitter, ${M.wins} ${M.wins === 1 ? 'Sieg' : 'Siege'}.`, [{ t: 'Aufbrechen', d: 'Eine neue Jagd beginnen', pri: true }, ...ks.map(k => { const l = M.up[k] || 0, c = META[k][2][l]; return { t: `${META[k][0]}${META[k][2].length > 1 ? ` ${l}/${META[k][2].length}` : ''}`, d: META[k][1] + (c ? `. Kostet ${c} Splitter.` : '. Vollständig.'), off: !c || c > M.shards }; }), { t: 'Zum Hauptmenü' }]);
    if (i === 0) return startRun(); if (i > ks.length) return leaveRun(); const k = ks[i - 1]; M.shards -= META[k][2][M.up[k] || 0]; M.up[k] = (M.up[k] || 0) + 1; snd.clang(.7); runSave();
  }
}
const rules = () => ask('So überlebst du', '<b>Rote Felder:</b> Steht dort dein Held am Ende des Zuges, greift jede Figur an, die ihn erreicht. Alle anderen ziehen und stellen sich neu auf. Die Zahl zeigt den Schaden. Jeder weitere Angreifer trifft härter.<br><b>Sturmangriff:</b> Figuren mit orangem Balken und Ausrufezeichen ziehen und schlagen in derselben Runde. Die Zahlen auf den Feldern rechnen das ein. Betäuben oder Besiegen hält sie auf.<br><b>Deckung:</b> Figuren mit Schild werden von einer anderen gedeckt. Du triffst sie nur halb so hart. Suche ungedeckte Figuren oder schalte erst die Deckung aus.<br><b>Karten:</b> Eine gespielte Seele ist verbraucht. Sammeln holt sie zurück, kostet aber deinen Zug.<br><b>Finten:</b> Gegner täuschen Schläge an. Tippst du zu früh, trifft dich der Schlag voll.<br><b>Besondere Figuren:</b> Ein Stern zeigt eine Eigenschaft. Tippe die Figur an, um sie zu lesen.<br><b>Bauern:</b> Lass sie nicht bis zu deiner Grundreihe laufen, sonst werden sie zur Dame. Ab Runde 10 geschieht das auch von allein.', [{ t: 'Verstanden', pri: true }]);
async function startRun() {
  const hp = 30 + 3 * (run.meta.up.lp || 0); run.st = { v: 2, map: makeMap(), at: 0, path: [0], node: null, hp, max: hp, deck: [], relics: [], shards: 0, kills: 0 }; runHud(); const T = ['n', 'b', 'r'], i = await askCards('Deine erste Seele', 'Mit ihr beginnst du. Alle weiteren musst du dir holen.', T.map(t => ({ t })), 'Aufbrechen'); run.st.deck = [{ t: T[i], up: 0 }]; runSave(); if (!run.meta.taught) { await rules(); run.meta.taught = 1; runSave(); } showMap();
}
async function runHub() { // Einstieg aus dem Hauptmenü
  while (playing) await wait(.1); buildRunWorld(); run.on = true; run.busy = true; locked = true; thinkId++; thinking = false; select(null); document.body.classList.remove('over'); document.body.classList.add('run'); applyCfg(); closeMenu(); clearDebris(); for (const f of [...figures]) drop(f); for (const k in marks) setMark(k, []); L.base.visible = false; ether.visible = true; if (!run.art) makeArt(); theme(ACTS[run.st ? act() : 0]); cam.pend = 1; cam.az = 0; runHud(); cam.fit();
  if (run.st) { const S = run.st; if (!S.deck.length) { run.st = null; return hall(); } const i = await ask('Jagd fortsetzen?', `${ACTS[act()].n}, Schritt ${nodeAt(S.node ?? S.at).s} von ${STEPS * 3}, ${S.hp} von ${S.max} Leben.`, [{ t: 'Fortsetzen', d: S.node !== null ? 'Das letzte Brett beginnt neu' : '', pri: true }, { t: 'Jagd aufgeben', d: 'Gesammelte Splitter behältst du' }, { t: 'Zum Hauptmenü' }]); if (i === 0) return S.node !== null ? runBoard(nodeAt(S.node)) : showMap(); if (i === 2) return leaveRun(); run.meta.shards += S.shards; run.st = null; runSave(); } hall();
}
async function runPause() { if (sheetOpen() || run.busy) return; const S = run.st, i = await ask('Pause', S.relics.length ? S.relics.map(r => `<b>${RELIC[r][0]}:</b> ${RELIC[r][1]}`).join('<br>') : 'Noch keine Relikte.', [{ t: 'Weiterspielen', pri: true }, { t: 'Regeln' }, { t: 'Zum Hauptmenü', d: run.map ? 'Die Jagd bleibt gespeichert' : 'Die Jagd bleibt gespeichert, dieses Brett beginnt dann neu' }]); if (i === 1) return rules(); if (i === 2) leaveRun(); }
async function leaveRun() {
  run.busy = true; hideMap(); labels([]); run.foes.forEach(e => e.tag.remove()); run.foes = []; run.hand = []; clearDebris(); for (const f of [...figures]) drop(f); for (const k in marks) setMark(k, []); theme(null); ether.visible = false; L.base.visible = true; pillars.count = 0; L.tiles.forEach(t => setTile(t, 1)); cam.zoom = 1; run.on = false; run.busy = false; run.hero = null; document.body.classList.remove('run'); if (over) document.body.classList.add('over'); applyCfg(); syncBoard(false); hud(); showMarks(); cam.fit(); openMenu();
}

// ── Oberfläche der Jagd
const sheetOpen = () => $('sheet').classList.contains('on');
const PAT = { p: [...ORTH, ...DIAG], k: [...ORTH, ...DIAG], n: HOP, b: DIAG.flatMap(([a, b]) => [[a, b], [2 * a, 2 * b]]), r: ORTH.flatMap(([a, b]) => [[a, b], [2 * a, 2 * b]]) }; PAT.q = [...PAT.b, ...PAT.r];
const pattern = t => `<svg class="pat" viewBox="0 0 25 25" aria-hidden="true">${Array.from({ length: 25 }, (_, i) => { const x = i % 5, y = i / 5 | 0, on = PAT[t].some(([a, b]) => a === x - 2 && b === y - 2), me = i === 12; return `<rect x="${x * 5 + .3}" y="${y * 5 + .3}" width="4.4" height="4.4" fill="${me ? '#f3eee0' : on ? '#5df0a4' : (x + y) % 2 ? '#0b0f0d' : '#26332d'}"/>`; }).join('')}</svg>`;
const plus = c => '+'.repeat(Math.min(3, c.up || 0)) + ((c.up || 0) > 3 ? c.up : ''), cardFace = c => `<span class="art" style="background-image:url(${run.art?.[c.t]})"></span><em>${cardDmg(c)}</em>${pattern(c.t)}<span class="nm2"><b>${SOUL[c.t].n}${plus(c)}</b><small>${c.g === undefined ? SOUL[c.t].k : ENGR[c.t][c.g][0]}</small></span>`;
const cardText = c => `<b>${SOUL[c.t].k}:</b> ${SOUL[c.t].txt}${c.g === undefined ? '' : ` <b>${ENGR[c.t][c.g][0]}:</b> ${ENGR[c.t][c.g][1]}`}`;
// Auswahl aus aufgedeckten Karten: antippen, lesen, bestätigen. Liefert -1, wenn nichts genommen wird.
function askCards(title, text, cards, yes, skip) { return new Promise(res => {
  const e = $('sheet'); let sel = 0; e.innerHTML = `<div><h2>${title}</h2><p>${text}</p><div class="deal">${cards.map((c, i) => `<button class="kc" data-c="${i}" style="animation-delay:${i * .09}s">${cardFace(c)}</button>`).join('')}</div><p class="ct"></p><button class="opt pri" data-i="1"><span><b>${yes}</b></span></button>${skip ? `<button class="opt" data-i="0"><span><b>${skip}</b></span></button>` : ''}</div>`;
  const show = () => { e.querySelectorAll('.kc').forEach((b, i) => b.setAttribute('aria-pressed', i === sel)); const c = cards[sel]; e.querySelector('.ct').innerHTML = `${cardText(c)} ${cardDmg(c)} Schaden in ${SOUL[c.t].hits} Schlägen.${c.note ? ` <b>${c.note}</b>` : ''}`; }; show(); e.classList.add('on'); e.scrollTop = 0; snd.whoosh(.5);
  e.onclick = v => { const b = v.target.closest('button'); if (!b) return; snd.tap(); buzz(8); if (b.dataset.c) { sel = +b.dataset.c; return show(); } e.classList.remove('on'); e.onclick = null; res(b.dataset.i === '1' ? sel : -1); }; }); }
function makeArt() { // Kartenbilder: jede Figur einmal vor dunklem Grund fotografieren
  const on = [...scene.children].filter(o => o !== sceneRoot && !o.isLight && o.visible && o !== L.key.target && o !== L.duel.target); on.forEach(o => o.visible = false); const W = canvas.width, H = canvas.height, c = document.createElement('canvas'); c.width = 260; c.height = 364; const x = c.getContext('2d'), keep = [camera.position.clone(), camera.quaternion.clone(), camera.fov], vig = finalPass.uniforms.uVig.value, fog = scene.fog, bg = scene.background; finalPass.uniforms.uVig.value = 0; scene.fog = null; scene.background = c3(.012, .05, .035); run.art = {}; L.key.color.set(0xffe9d0); L.duel.intensity = 26; L.duel.position.set(1.8, 3.6, 2.4); L.duel.target.position.set(0, .8, 0); L.duel.target.updateMatrixWorld();
  for (const t of Object.keys(SOUL)) {
    const f = heroFig(t, 'a1'); f.pos.set(0, 0, 0); f.lastPos.copy(f.pos); f.rimT = 0; f.g.rotation.y = f.lastR = t === 'n' ? .95 : .35; f.to(t === 'p' ? 'guard' : 'idle', .001); for (let i = 0; i < 5; i++) f.update(.03); const h = f.h, asp = W / H, k = Math.min(1, asp / (260 / 364)); camera.fov = 24; const d = (h * (t === 'n' ? .72 : .69)) / Math.tan(12 * PI / 180) / k; camera.position.set(0, h * .62 + .25, d); camera.lookAt(0, h * .53, 0); camera.updateProjectionMatrix(); camera.updateMatrixWorld(); renderer.shadowMap.needsUpdate = true; composer.render(.016);
    const sh = H * k, sw = sh * 260 / 364; x.drawImage(canvas, (W - sw) / 2, (H - sh) / 2, sw, sh, 0, 0, 260, 364); const g = x.createRadialGradient(130, 170, 90, 130, 180, 250); g.addColorStop(0, '#0000'); g.addColorStop(1, '#000c'); x.fillStyle = g; x.fillRect(0, 0, 260, 364); run.art[t] = c.toDataURL('image/jpeg', .86); drop(f);
  }
  run.hero = null; on.forEach(o => o.visible = true); L.duel.intensity = 0; scene.fog = fog; scene.background = bg; finalPass.uniforms.uVig.value = vig; camera.position.copy(keep[0]); camera.quaternion.copy(keep[1]); camera.fov = keep[2]; camera.updateProjectionMatrix(); renderer.shadowMap.needsUpdate = true;
}
function ask(title, text, ops) { return new Promise(res => { const e = $('sheet'); e.innerHTML = `<div><h2>${title}</h2><p>${text}</p>${ops.map((o, i) => `<button class="opt${o.pri ? ' pri' : ''}" data-i="${i}"${o.off ? ' disabled' : ''}><span><b>${o.t}</b>${o.d ? `<small>${o.d}</small>` : ''}</span></button>`).join('')}</div>`; e.classList.add('on'); e.scrollTop = 0; e.onclick = v => { const b = v.target.closest('button'); if (!b || b.disabled) return; e.classList.remove('on'); e.onclick = null; snd.tap(); buzz(8); res(+b.dataset.i); }; }); }
function runHud() {
  const S = run.st; $('rt').firstElementChild.textContent = S ? ACTS[act()].n : 'Seelenjagd'; $('rsh').textContent = `${S ? S.shards : run.meta.shards} Splitter`; $('lpw').hidden = !S; document.body.classList.toggle('map', run.map); if (!S) { $('hand').innerHTML = ''; $('cinfo').textContent = ''; return; }
  $('lpt').textContent = `${S.hp}/${S.max}`; $('lpb').style.width = S.hp / S.max * 100 + '%'; const G = $('gather'), H = run.map ? run.hand = S.deck : run.hand, n = H.length, used = H.filter(c => c.used).length; G.hidden = run.map; G.disabled = run.busy; G.textContent = run.free ? 'Bleiben' : used ? 'Sammeln' : 'Abwarten';
  $('hand').innerHTML = H.map((c, i) => { const a = i - (n - 1) / 2; return `<button class="kc${c.used && !run.map ? ' back' : ''}${c.stolen && !run.map ? ' stolen' : ''}" data-i="${i}" aria-pressed="${i === run.card}" aria-label="${SOUL[c.t].n}${c.used ? ', verbraucht' : ''}" style="--r:${a * 4}deg;--y:${a * a * 2.5}px">${c.used && !run.map ? `<span class="bk">${icon(c.t, 'w')}</span>` : cardFace(c)}</button>`; }).join('') + (run.map ? '<span class="slot"></span>'.repeat(Math.max(0, slots() - n)) : '');
  const c = H[run.card]; $('cinfo').innerHTML = c ? cardText(c) : run.map || run.busy ? '' : { kill: 'Ziel: Besiege den König', gate: 'Ziel: Erreiche das Tor' }[run.kind] || 'Ziel: Besiege alle Figuren'; runTags();
}
function runTags() { for (const e of run.foes) { e.tag.className = 'tag' + (e.stun ? ' stun' : covered(e) ? ' cov' : '') + (e.boss || e.target ? ' boss' : '') + (e.boss ? ' ph' : '') + (run.rush?.includes(e) && !e.stun ? ' rush' : ''); e.tag.querySelector('u').style.width = e.hp / e.max * 100 + '%'; e.tag.querySelector('b').textContent = e.hp; } }
function runVs() { const e = run.vs, v = $('vs'); v.classList.toggle('on', !!e); if (!e || !run.st) return; v.innerHTML = `<div><b>Held</b><i><u style="width:${run.st.hp / run.st.max * 100}%"></u></i><span>${run.st.hp}</span></div><div class="f"><b>${e.name}</b><i><u style="width:${e.hp / e.max * 100}%"></u></i><span>${e.hp}</span></div>`; }
function tickRun() {
  if (run.map) return; tickPillars();
  qte.tick(); const show = cam.k < .25 && !sheetOpen(); $('tags').style.opacity = show ? 1 : 0; if (show) for (const e of run.foes) { const p = _a.copy(e.f.pos); p.y += e.f.h + e.f.lift + .1; p.project(camera); e.tag.style.transform = `translate(${((p.x + 1) / 2 * innerWidth).toFixed(1)}px,${((1 - p.y) / 2 * innerHeight).toFixed(1)}px) translate(-50%,-100%)`; }
  if (show) for (const l of run.lab || []) { const e = l.cls === 'hit' && foeOn(l.sq), p = _a.copy(l.p); p.y = e ? e.f.h * .45 : .02; if (!e) p.z += .3; p.project(camera); l.el.style.transform = `translate(${((p.x + 1) / 2 * innerWidth).toFixed(1)}px,${((1 - p.y) / 2 * innerHeight).toFixed(1)}px) translate(-50%,-50%)`; }
}
function bindRun() {
  runLoad(); $('hand').addEventListener('click', e => { const b = e.target.closest('.kc'); if (b) pickCard(+b.dataset.i); }); $('gather').onclick = gather; $('go').onclick = () => mapGo(); $('rm').onclick = () => { snd.tap(); runPause(); };
  addEventListener('pointerdown', e => { if (qte.cur) qte.tap(e.timeStamp || performance.now()); }, { capture: true });
}
