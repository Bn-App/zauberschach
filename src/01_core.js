// ───────────────────────── 1. Grundlagen ─────────────────────────
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { toCreasedNormals, mergeVertices } from 'three/addons/utils/BufferGeometryUtils.js';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { ShaderPass } from 'three/addons/postprocessing/ShaderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { Chess } from 'chess.js';

const PI = Math.PI, TAU = PI * 2;
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const lerp = (a, b, t) => a + (b - a) * t;
const smooth = (a, b, x) => { x = clamp((x - a) / (b - a)); return x * x * (3 - 2 * x); };
const rnd = (a = 1, b) => b === undefined ? Math.random() * a : a + Math.random() * (b - a);
const pick = a => a[Math.floor(Math.random() * a.length)];
const $ = id => document.getElementById(id);
// Figurensymbole für Leiste, Banner und Umwandlung
const GLYPH = {
  p: 'M12 4a4 4 0 0 1 2.6 7c1 .5 1.4 1 1.4 1.800h-1.800c.2 2.600 1 4.400 2.800 5.700V21H7v-2.500c1.800-1.300 2.600-3.100 2.800-5.700H8c0-.8.4-1.300 1.400-1.800A4 4 0 0 1 12 4Z',
  r: 'M6 3h3v2.200h1.600V3h2.800v2.200H15V3h3v5.500l-2 1.600.7 7.900 1.800 1V21h-13v-2l1.800-1 .7-7.900-2-1.600Z',
  b: 'M12 2.200a1.600 1.600 0 0 1 1.100 2.800c2.300 1.500 4 3.800 4 6.200 0 1.900-.9 3.100-2.300 3.900l.9 3 1.800.9v2h-11v-2l1.800-.9.9-3c-1.400-.8-2.300-2-2.300-3.900 0-2.400 1.700-4.700 4-6.200A1.600 1.600 0 0 1 12 2.200ZM11.300 8v1.700H9.600v1.400h1.700v2.400h1.400v-2.400h1.700V9.700h-1.700V8Z',
  n: 'M8 21v-2.200c0-3 3.600-4.300 4-7.300-1.200 1-2.600 1.200-3.800 1.200l-1.700 1.800-2.500-1.600c.5-3.200 2-5.600 4-7.300L7.800 3l2.800 1.300C15.900 4.500 19 8.600 19 14.500c0 1.700-.2 3-.5 4.300l1 .8V21Z',
  q: 'M3 6.500a1.400 1.400 0 1 1 1.900 1.300l2.600 4 1-6.200a1.400 1.400 0 1 1 1.500 0l2 5.800 2-5.800a1.400 1.400 0 1 1 1.500 0l1 6.200 2.600-4A1.400 1.400 0 1 1 21 6.500l-2.700 10.300v1.200l1 1V21H4.700v-2l1-1v-1.200Z',
  k: 'M11 2h2v2h2v2h-2v2c1-.7 2.200-1 3.300-1 2.600 0 4.700 1.900 4.700 4.500 0 2.300-1.500 3.900-3 5.300v1.200l1 1V21H5v-2l1-1v-1.200c-1.500-1.400-3-3-3-5.300C3 8.900 5.100 7 7.700 7c1.100 0 2.300.3 3.300 1V6H9V4h2Z',
};
const EASE = {
  lin: t => t,
  in: t => t * t * t,
  out: t => 1 - (1 - t) ** 3,
  io: t => t < .5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2,
  sine: t => .5 - .5 * Math.cos(t * PI),
  back: t => 1 + 2.7 * (t - 1) ** 3 + 1.7 * (t - 1) ** 2,
};
const angDiff = (a, b) => { let d = (b - a) % TAU; if (d > PI) d -= TAU; if (d < -PI) d += TAU; return d; };
const nextFrame = () => new Promise(r => setTimeout(r, 0));

// Spieluhr: alle Animationen laufen darüber, dadurch gehen Zeitlupe und Vorspulen.
const clk = { t: 0, scale: 1, slow: 1, jobs: new Set() };
function tween(dur, fn, ease = 'io') {
  return new Promise(res => {
    const j = { t: 0, dur: Math.max(dur, 1e-4), fn, e: EASE[ease], res };
    clk.jobs.add(j);
  });
}
const wait = s => tween(s, null, 'lin');
function tickJobs(dt) {
  for (const j of [...clk.jobs]) {
    j.t += dt;
    const k = Math.min(1, j.t / j.dur);
    if (j.fn) j.fn(j.e(k), k);
    if (k >= 1) { clk.jobs.delete(j); j.res(); }
  }
}

// Reproduzierbarer Zufall für Texturen und Kulisse
function rng(seed) { return () => { seed |= 0; seed = seed + 0x6D2B79F5 | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }

// ───────────────────────── 2. Rauschtextur ─────────────────────────
// R weiche Wolken · G Marmoradern · B feines Korn · A Risse. Nahtlos kachelbar.
function makeNoise(N = 512) {
  const R = rng(7), P = new Uint8Array(512), GX = new Float32Array(256), GY = new Float32Array(256);
  const p = [...Array(256).keys()];
  for (let i = 255; i > 0; i--) { const j = Math.floor(R() * (i + 1)); [p[i], p[j]] = [p[j], p[i]]; }
  for (let i = 0; i < 512; i++) P[i] = p[i & 255];
  for (let i = 0; i < 256; i++) { const a = R() * TAU; GX[i] = Math.cos(a); GY[i] = Math.sin(a); }
  const per = (x, y, f) => {
    const xi = Math.floor(x), yi = Math.floor(y), u = x - xi, v = y - yi;
    const x0 = ((xi % f) + f) % f, y0 = ((yi % f) + f) % f, x1 = (x0 + 1) % f, y1 = (y0 + 1) % f;
    const a = P[P[x0] + y0], b = P[P[x1] + y0], c = P[P[x0] + y1], d = P[P[x1] + y1];
    const su = u * u * u * (u * (u * 6 - 15) + 10), sv = v * v * v * (v * (v * 6 - 15) + 10);
    return lerp(lerp(GX[a] * u + GY[a] * v, GX[b] * (u - 1) + GY[b] * v, su),
      lerp(GX[c] * u + GY[c] * (v - 1), GX[d] * (u - 1) + GY[d] * (v - 1), su), sv);
  };
  const fbm = (x, y, f, o) => { let s = 0, a = 1; for (let i = 0; i < o; i++) { s += a * per(x * f, y * f, f); f *= 2; a *= .5; } return s; };
  const C = 9, cx = [], cy = []; for (let i = 0; i < C * C; i++) { cx.push(R()); cy.push(R()); }
  const data = new Uint8Array(N * N * 4);
  for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) {
    const x = i / N, y = j / N, k = (j * N + i) * 4;
    const w = fbm(x, y, 4, 4), w2 = fbm(y, x, 3, 3);
    const vein = Math.pow(1 - Math.min(1, Math.abs(fbm(x + w * .16, y + w2 * .16, 3, 4)) * 2.6), 7);
    const vx = (x + w * .035) * C, vy = (y + w2 * .035) * C, ix = Math.floor(vx), iy = Math.floor(vy);
    let f1 = 9, f2 = 9;
    for (let a = -1; a < 2; a++) for (let b = -1; b < 2; b++) {
      const q = (((iy + b) % C + C) % C) * C + ((ix + a) % C + C) % C, dx = ix + a + cx[q] - vx, dy = iy + b + cy[q] - vy, d = Math.sqrt(dx * dx + dy * dy);
      if (d < f1) { f2 = f1; f1 = d; } else if (d < f2) f2 = d;
    }
    data[k] = clamp(.5 + w * .75) * 255;
    data[k + 1] = clamp(vein) * 255;
    data[k + 2] = clamp(.5 + fbm(x, y, 48, 3) * .85) * 255;
    data[k + 3] = clamp(1 - (f2 - f1) * 11) * 255;
  }
  const t = new THREE.DataTexture(data, N, N, THREE.RGBAFormat);
  t.wrapS = t.wrapT = THREE.RepeatWrapping; t.generateMipmaps = true;
  t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter; t.anisotropy = 4;
  t.needsUpdate = true;
  // Gradiententextur: Steigung des Reliefs (Korn + Wolken − Risse) für saubere Oberflächennormalen
  const hh = new Float32Array(N * N), gd = new Uint8Array(N * N * 4);
  for (let i = 0; i < N * N; i++) hh[i] = (data[i * 4 + 2] * .5 + data[i * 4] * .8 - data[i * 4 + 3] * .16) / 255;
  for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) {
    const k = (j * N + i) * 4, gx = hh[j * N + (i + 1) % N] - hh[j * N + (i + N - 1) % N], gy = hh[((j + 1) % N) * N + i] - hh[((j + N - 1) % N) * N + i];
    gd[k] = clamp(.5 + gx * 2) * 255; gd[k + 1] = clamp(.5 + gy * 2) * 255; gd[k + 3] = 255;
  }
  const g = new THREE.DataTexture(gd, N, N, THREE.RGBAFormat); for (const q of ['wrapS', 'wrapT', 'generateMipmaps', 'minFilter', 'magFilter', 'anisotropy']) g[q] = t[q]; g.needsUpdate = true; U.grad.value = g;
  return t;
}
const U = { noise: { value: null }, grad: { value: null }, time: { value: 0 } };

// ───────────────────────── 3. Stein-Material ─────────────────────────
// Paletten-Plätze: 0 Stein, 1 Zweitstein/Stoff, 2 Zierrat, 3 Klinge, 4 Glut, 5 Emaille, 6 Bruchfläche
const ST = 0, S2 = 1, TR = 2, BL = 3, GL = 4, EN = 5, IN = 6, MA = 7, RO = 8; // RO: Königsmantel
const c3 = (r, g, b) => new THREE.Color(r, g, b);
const TEAM = { // weißer Marmor mit Goldadern gegen dunkles Zinn; 7 = Kettengeflecht
  w: {
    pal: [c3(.78, .765, .72), c3(.56, .545, .505), c3(.86, .63, .3), c3(.8, .82, .85), c3(.1, .62, 1), c3(.68, .665, .62), c3(.93, .92, .9), c3(.64, .625, .58), c3(.42, .014, .02)],
    mr: [V(0, .4, 1), V(0, .55, 1), V(1, .36, .25), V(1, .22, .12), V(0, .3, 0), V(0, .46, 1), V(0, .92, .6), V(0, .5, .6), V(0, .62, .25)],
    vein: c3(.2, .2, .2), glow: c3(.35, .8, 1), name: 'Weiß',
  },
  b: {
    pal: [c3(.15, .152, .165), c3(.085, .087, .096), c3(.62, .46, .21), c3(.5, .51, .55), c3(1, .13, .015), c3(.115, .117, .128), c3(.2, .2, .21), c3(.17, .172, .185), c3(.035, .12, .5)],
    mr: [V(.55, .33, .8), V(.4, .45, .8), V(1, .38, .25), V(1, .24, .12), V(0, .3, 0), V(.5, .38, .8), V(.1, .85, .6), V(.65, .36, .5), V(0, .62, .25)],
    vein: c3(.36, .36, .38), glow: c3(1, .24, .05), name: 'Schwarz',
  },
};
const GLSL_STONE = /* glsl */`
uniform sampler2D uNoise,uGrad; uniform float uTime;
vec4 triN(vec3 p, vec3 n){ vec3 w=pow(abs(n),vec3(4.)); w/=(w.x+w.y+w.z+1e-5);
  return texture2D(uNoise,p.yz)*w.x+texture2D(uNoise,p.zx+.37)*w.y+texture2D(uNoise,p.xy+.71)*w.z; }
vec3 gradN(vec3 p, vec3 n){ vec3 w=pow(abs(n),vec3(4.)); w/=(w.x+w.y+w.z+1e-5);
  vec2 a=texture2D(uGrad,p.yz).xy-.502, b=texture2D(uGrad,p.zx+.37).xy-.502, c=texture2D(uGrad,p.xy+.71).xy-.502;
  return vec3(0.,a.x,a.y)*w.x+vec3(b.y,0.,b.x)*w.y+vec3(c.x,c.y,0.)*w.z; }
vec3 bumpG(vec3 N, vec3 g, vec3 p, float s){ vec3 sx=dFdx(-vViewPosition),sy=dFdy(-vViewPosition); vec3 r1=cross(sy,N),r2=cross(N,sx);
  float det=dot(sx,r1); vec3 q=sign(det)*(dot(g,dFdx(p))*r1+dot(g,dFdy(p))*r2)*s; return normalize(abs(det)*N-q+N*1e-9); }
`;
function figureMaterial(team) {
  const T = TEAM[team];
  const m = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: .5, metalness: 0, alphaToCoverage: true }); // weiche Übergänge über die Kantenglättung statt Punktraster
  m.userData.u = {
    uPal: { value: T.pal }, uMR: { value: T.mr }, uVein: { value: T.vein }, uGlow: { value: T.glow },
    uFade: { value: 1 }, uDissolve: { value: 0 }, uRim: { value: 0 }, uCrack: { value: 0 }, uPulse: { value: .16 },
  };
  m.onBeforeCompile = s => {
    Object.assign(s.uniforms, m.userData.u, { uNoise: U.noise, uGrad: U.grad, uTime: U.time });
    s.vertexShader = s.vertexShader.replace('#include <common>', `#include <common>
      attribute vec2 aSurf; attribute vec3 aRest; attribute vec3 aRestN; varying vec2 vSurf; varying vec3 vRest; varying vec3 vRestN;`)
      .replace('#include <begin_vertex>', `#include <begin_vertex>
      vSurf=aSurf; vRest=aRest; vRestN=aRestN;`);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
      varying vec2 vSurf; varying vec3 vRest; varying vec3 vRestN;`)
      .replace('#include <clipping_planes_pars_fragment>', `#include <clipping_planes_pars_fragment>
      uniform vec3 uPal[9]; uniform vec3 uMR[9]; uniform vec3 uVein,uGlow; uniform float uFade,uDissolve,uRim,uCrack,uPulse;` + GLSL_STONE)
      .replace('#include <map_fragment>', `
      vec3 rn=normalize(vRestN+vec3(1.3e-4,2.1e-4,.9e-4));
      vec4 nz=triN(vRest*.62,rn); vec4 nf=triN(vRest*2.3,rn);
      float disEdge=0.;
      float cov=1.; if(uFade<.995||uDissolve>.001){ float ign=fract(52.9829189*fract(dot(floor(gl_FragCoord.xy),vec2(.06711056,.00583715))))-.5; cov=uFade<.995?clamp((uFade-.06)/.9,0.,1.)*1.04+ign*.22*step(.06,uFade):1.; }
      if(uDissolve>.001){ float dv=nz.r*.6+nf.r*.4; float th=mix(.12,.92,uDissolve); float aa=max(fwidth(dv),1e-4); cov=min(cov,(dv-th)/aa+.5); disEdge=1.-smoothstep(0.,.045,dv-th); }
      if(cov<.04) discard; int si=int(vSurf.x+.5); vec3 pc=uPal[0]; vec3 mr=uMR[0];
      if(si==1){pc=uPal[1];mr=uMR[1];} else if(si==2){pc=uPal[2];mr=uMR[2];} else if(si==3){pc=uPal[3];mr=uMR[3];}
      else if(si==4){pc=uPal[4];mr=uMR[4];} else if(si==5){pc=uPal[5];mr=uMR[5];} else if(si==6){pc=uPal[6];mr=uMR[6];} else if(si==7){pc=uPal[7];mr=uMR[7];} else if(si==8){pc=uPal[8];mr=uMR[8];}
      float ao=vSurf.y; float isGlow=si==4?1.:0.;
      float vein=max(nz.g,nf.g*.45)*(si==2||si==3?0.:1.);
      pc=mix(pc,uVein,clamp(vein*.8*mr.z,0.,1.));
      pc*=mix(1.,.62+.76*nz.r,mr.z)*mix(1.,.86+.28*nf.b,mr.z);
      if(si==7){ vec2 q=vec2(atan(vRest.x,vRest.z)*9.5+(abs(vRestN.y)>.8?length(vRest.xz)*40.:0.),vRest.y*46.); float rw=floor(q.y); q.x+=.5*mod(rw,2.); vec2 f=fract(q)-.5; float d=length(f*vec2(1.,.92)); float rg=smoothstep(.17,.27,d)*smoothstep(.52,.42,d);
        float fw=clamp(fwidth(vRest.y)*46.*1.2,0.,1.); pc*=mix(.34+1.02*rg,.82,fw); }
      pc*=mix(.3,1.,ao);
      if(si==2||si==3) pc=mix(pc*vec3(.42,.34,.27),pc,smoothstep(.25,.75,ao+nf.r*.3-.1));
      diffuseColor.rgb*=pc;`)
      .replace('#include <roughnessmap_fragment>', `float roughnessFactor=clamp(mr.y+(nf.b-.5)*.34*(mr.z+.25)+(nz.r-.5)*.22+(1.-ao)*.22,.08,1.);`)
      .replace('#include <metalnessmap_fragment>', `float metalnessFactor=mr.x;`)
      .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
      normal=bumpG(normal,gradN(vRest*2.3,rn),vRest,(si==6?5.:.85)*(si==2||si==3?.28:.35+mr.z*.65)*(1.-isGlow));`)
      .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
      vec3 vdir=normalize(vViewPosition); float fres=pow(1.-clamp(dot(normal,vdir),0.,1.),2.6);
      totalEmissiveRadiance+=uPal[4]*isGlow*(1.05+.35*sin(uTime*2.3+vRest.y*3.))*uPulse;
      totalEmissiveRadiance+=uGlow*uRim*(fres*1.7+.05);
      float crk=smoothstep(.35,.95,max(nz.a,nf.a*.8)); totalEmissiveRadiance+=uGlow*crk*uCrack*(3.5+nf.r*3.);
      totalEmissiveRadiance+=uGlow*disEdge*7.;`)
      .replace('#include <aomap_fragment>', `reflectedLight.indirectDiffuse*=ao; reflectedLight.indirectSpecular*=mix(.25,1.,ao*ao);`)
      .replace('#include <opaque_fragment>', `if(!(dot(outgoingLight,outgoingLight)<1e6)) outgoingLight=vec3(0.); outgoingLight=min(outgoingLight,vec3(9.));
      #include <opaque_fragment>
      gl_FragColor.a=clamp(cov,0.,1.);`);
  };
  m.customProgramCacheKey = () => 'fig';
  return m;
}
// Stein für Kulisse und Brett (Weltkoordinaten)
const MIR = { tex: { value: null }, mat: { value: new THREE.Matrix4() }, on: { value: 0 }, res: { value: new THREE.Vector2(1, 1) } }; // Spiegelbild der Figuren im polierten Brett
function stoneMaterial(o = {}) {
  const m = new THREE.MeshStandardMaterial({ color: o.color ?? 0x888888, roughness: o.rough ?? .7, metalness: o.metal ?? 0, side: o.side ?? THREE.FrontSide });
  const u = { uScale: { value: o.scale ?? .3 }, uVeinC: { value: o.vein ?? c3(.2, .2, .2) }, uVeinA: { value: o.veinA ?? .4 }, uBump: { value: o.bump ?? .03 }, uFlag: { value: o.flag ?? 0 }, uMir: MIR.tex, uMirM: MIR.mat, uMirA: MIR.on, uRes: MIR.res };
  m.onBeforeCompile = s => {
    Object.assign(s.uniforms, u, { uNoise: U.noise, uGrad: U.grad, uTime: U.time });
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vWp; varying vec3 vWn; varying vec3 vTo;')
      .replace('#include <beginnormal_vertex>', `#include <beginnormal_vertex>
      #ifdef USE_INSTANCING
        vWn=mat3(modelMatrix)*mat3(instanceMatrix)*objectNormal; vWp=(modelMatrix*instanceMatrix*vec4(position,1.)).xyz; vTo=vec3(instanceMatrix[3].x,instanceMatrix[3].z,instanceMatrix[3].y);
      #else
        vWn=mat3(modelMatrix)*objectNormal; vWp=(modelMatrix*vec4(position,1.)).xyz; vTo=vec3(0.);
      #endif`);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vWp; varying vec3 vWn; varying vec3 vTo;')
      .replace('#include <clipping_planes_pars_fragment>', '#include <clipping_planes_pars_fragment>\nuniform float uScale,uVeinA,uBump,uFlag; uniform vec3 uVeinC;' + (o.mirror ? 'uniform sampler2D uMir; uniform mat4 uMirM; uniform float uMirA;' : '') + GLSL_STONE)
      .replace('#include <map_fragment>', `
      vec3 rn=normalize(vWn+vec3(1.3e-4,2.1e-4,.9e-4)); vec3 rp=vWp*uScale+vTo*vec3(.391,.713,.177); vec4 nz=triN(rp,rn); vec4 nf=triN(rp*4.1,rn);
      float joint=0.,tileR=.5;
      if(uFlag>1.5){ float an=atan(vWp.x,vWp.z)*12./6.2831853+.5, sg=floor(an); vec2 g=vec2((an-sg)*6.,(vWp.y+.52)/.78); float row=floor(g.y); g.x+=.5*mod(row,2.); vec2 id=vec2(floor(g.x)+sg*17.,row), f=abs(fract(g)-.5)*vec2(1.5,.78); vec2 q=vec2(.75,.39)-f; float e=min(q.x,q.y)+(nf.r-.5)*.05, wl=1.-smoothstep(.55,.8,abs(rn.y));
        joint=(1.-smoothstep(.012,.05,e))*wl; tileR=mix(.5,fract(sin(dot(id,vec2(12.9,78.2)))*43758.5),wl); diffuseColor.rgb*=mix(1.,.8+.35*smoothstep(0.,.16,e),wl); }
      else if(uFlag>.5){ vec2 g=vWp.xz/1.7; float row=floor(g.y); g.x+=.5*mod(row,2.); vec2 id=floor(g); vec2 f=abs(fract(g)-.5); float e=max(f.x,f.y)+(nf.r-.5)*.025;
        joint=smoothstep(.462,.49,e); tileR=fract(sin(dot(id,vec2(12.9,78.2)))*43758.5); }
      diffuseColor.rgb=mix(diffuseColor.rgb,uVeinC,clamp(max(nz.g,nf.g*.4)*uVeinA,0.,1.));
      diffuseColor.rgb*=(.62+.76*nz.r)*(.84+.32*nf.b)*mix(1.,.62+.76*tileR,min(uFlag,1.))*(1.-joint*.82);`)
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor=clamp(roughness+(nf.b-.5)*.2+(nz.r-.5)*.3+joint*.3+(tileR-.5)*.25*min(uFlag,1.),.06,1.);')
      .replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\nnormal=bumpG(normal,gradN(rp*4.1,rn),vWp,uBump*70.);')
      .replace('#include <opaque_fragment>', `if(!(dot(outgoingLight,outgoingLight)<1e6)) outgoingLight=vec3(0.); outgoingLight=min(outgoingLight,vec3(9.));${o.mirror ? `
      if(uMirA>.001&&vWn.y>.5){ vec4 mp=uMirM*vec4(vWp,1.); vec2 mu=mp.xy/mp.w+(gradN(rp*4.1,rn).xz)*.014; float fr=pow(1.-clamp(dot(normal,normalize(vViewPosition)),0.,1.),3.); vec4 mc=textureLod(uMir,mu,nz.r*.9); vec4 mc2=textureLod(uMir,mu,2.6); mc=mix(mc,mc2,.25); outgoingLight=mix(outgoingLight,min(mc.rgb/max(mc.a,.02)*1.35,vec3(4.)),clamp(mc.a,0.,1.)*uMirA*mix(.72,.5,step(.2,diffuseColor.g))*(.75+.4*fr)); }` : ''}
      #include <opaque_fragment>`);
  };
  m.customProgramCacheKey = () => 'stone' + !!o.mirror;
  return m;
}

// ───────────────────────── 4. Klang (echte Aufnahmen, siehe 4b) ─────────────────────────
let PHY = null; // Physik-Engine, siehe 13
// Startet eine in sich geschlossene Fabrikfunktion F in einem eigenen Thread; klappt das nicht, rechnet der Haupt-Thread.
function runWorker(F, body, first, onmsg) {
  let w = null; const direct = () => { const box = { postMessage: d => onmsg(d) }; new Function('F', 'postMessage', 'self', body)(F, box.postMessage, box); return box; };
  try { const u = URL.createObjectURL(new Blob([`const F=${F};${body}`], { type: 'text/javascript' })); w = new Worker(u); let ok = false, box = null; const q = []; w.onmessage = e => { ok = true; onmsg(e.data); }; w.onerror = e => { e.preventDefault?.(); if (!ok && !box) { box = direct(); for (const m of q) box.onmessage?.({ data: m }); } }; const post = m => { if (box) setTimeout(() => box.onmessage?.({ data: m }), 30); else { if (!ok) q.push(m); w.postMessage(m); } }; if (first) post(first); return { post }; } catch (e) { const box = direct(); const post = m => setTimeout(() => box.onmessage?.({ data: m }), 30); if (first) post(first); return { post }; }
}
const snd = {
  ctx: null, on: true, out: null, B: {}, live: 0,
  init() {
    if (this.ctx) { this.ctx.resume?.(); return; }
    try {
      const A = window.AudioContext || window.webkitAudioContext; if (!A) return;
      const c = this.ctx = new A({ latencyHint: 'interactive' }); this.out = c.createGain(); this.out.gain.value = this.on ? 1 : 0;
      const comp = c.createDynamicsCompressor(); comp.threshold.value = -12; comp.knee.value = 10; comp.ratio.value = 4; comp.attack.value = .004; comp.release.value = .2; this.out.connect(comp); comp.connect(c.destination);
      // Hallraum: frühe Rückwürfe der Mauern, dann ein Nachhall, der nach oben hin schneller verklingt
      const ir = c.createBuffer(2, c.sampleRate * 2, c.sampleRate);
      for (let ch = 0; ch < 2; ch++) { const q = ir.getChannelData(ch); let lp = 0; for (let i = 0; i < q.length; i++) { const t = i / c.sampleRate, k = Math.max(.05, .7 * Math.exp(-t * 2.6)); lp += k * ((Math.random() * 2 - 1) - lp); q[i] = lp * Math.exp(-t * 3.6) * Math.min(1, t * 22) * .6; } for (const [t, a] of [[.013, .6], [.021, .5], [.034, .45], [.047, .3], [.068, .22]]) q[(t + ch * .0031 + Math.random() * .002) * c.sampleRate | 0] += a; }
      this.rev = c.createConvolver(); this.rev.buffer = ir; const rg = c.createGain(); rg.gain.value = .2; this.rev.connect(rg); rg.connect(this.out);
      for (const k in SAMPLES) SAMPLES[k].forEach(async b => {
        try { const u = await c.decodeAudioData(Uint8Array.from(atob(b), x => x.charCodeAt(0)).buffer); (this.B[k] ||= []).push(u); if (k === 'fire') this.loop(u, .1); if (k === 'wind') this.loop(u, .16); } catch (e) { console.warn('Klang nicht lesbar:', k, e); }
      });
    } catch (e) { this.ctx = null; }
  },
  set(on) { this.on = on; if (this.ctx) this.out.gain.setTargetAtTime(on ? 1 : 0, this.ctx.currentTime, .05); },
  loop(u, v) { const c = this.ctx, s = c.createBufferSource(), g = c.createGain(); s.buffer = u; s.loop = true; g.gain.value = 0; g.gain.linearRampToValueAtTime(v, c.currentTime + 2); s.connect(g); g.connect(this.out); s.start(); },
  // Aufnahme abspielen, jedes Mal eine andere Variante. In der Zeitlupe etwas langsamer und tiefer.
  play(k, o = {}) {
    const c = this.ctx, L = this.B[k]; if (!c || !this.on || !L || c.state !== 'running') return; if (this.live > 24 && !o.must) return; let i = Math.floor(Math.random() * L.length); if (L.length > 1 && L.last === i) i = (i + 1) % L.length; L.last = i;
    const s = c.createBufferSource(), g = c.createGain(), t = c.currentTime + (o.at || 0); s.buffer = L[i]; s.playbackRate.value = (o.r ?? 1) * rnd(.96, 1.04) * (o.slow === false ? 1 : lerp(.84, 1, Math.min(1, clk.slow))); g.gain.value = (o.v ?? .6) * rnd(.88, 1.08); let e = s;
    if (o.lp) { const f = c.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = o.lp; e.connect(f); e = f; } e.connect(g); e = g; if (c.createStereoPanner) { const p = c.createStereoPanner(); p.pan.value = clamp(o.pan ?? rnd(-.12, .12), -.85, .85); e.connect(p); e = p; } e.connect(this.out); if (o.wet !== 0) { const w = c.createGain(); w.gain.value = o.wet ?? .7; e.connect(w); w.connect(this.rev); }
    this.live++; s.onended = () => { this.live--; e.disconnect(); }; s.start(t);
  },
  step(w = 1) { this.play('step', { v: .42 * w, r: 1.2 - w * .2 }); this.play(w > 1.2 ? 'plate' : 'mail', { v: .13 * w, at: .02 }); },
  hoof() { this.play('hoof', { v: .7 }); },
  whoosh(v = 1) { this.play('swish', { v: .55 * v, r: 1.15 - v * .15 }); },
  clang(v = 1) { this.play('clang', { v: .35 + .6 * v, must: 1 }); },
  chop(v = 1) { this.play('chop', { v: .85 * v, must: 1 }); },
  draw() { this.play('draw', { v: .55 }); },
  scrape(d, v = .16) { this.play('scrape', { v: v * 2.4, r: d < .5 ? 1.12 : .95 }); if (d > 1.1) this.play('scrape', { v: v * 2, at: .75 }); },
  thud(v = 1) { this.play('thud', { v: .75 * v, must: 1 }); },
  // Eine Figur bricht: Einschlag, dann rieselnder Schutt. Das Poltern dazwischen kommt aus den Aufschlägen der Physik.
  shatter(v = 1) { this.play('break', { v: .5 + .45 * v, must: 1 }); this.play('crumble', { v: .4 * v, at: .22 }); if (!PHY) for (let i = 0; i < 9; i++) this.play(pick(['stoneS', 'stoneM']), { at: .15 + Math.random() ** 1.5, v: rnd(.2, .5) }); },
  // Ein Brocken zerspringt weiter
  crack(r) { this.play(r > .13 ? 'stoneL' : 'stoneM', { v: clamp(.4 + r * 2, .4, .9), must: 1 }); },
  // Aufschlag eines Trümmerstücks: r = Größe, dv = Geschwindigkeitsänderung
  // Nur prägende Aufschläge erklingen einzeln, das feine Prasseln steckt schon in der Schuttaufnahme.
  gate: {}, gt: 0, gv: 0,
  impact(r, dv, pan, metal) { const v = clamp((dv - .35) / 4.5) ** .9; if (v < .05) return; const now = this.ctx?.currentTime || 0, kind = metal ? 'metal' : r < .075 ? 'S' : r < .17 ? 'M' : 'L', w = v * (.3 + r * 4), dt = now - (this.gate[kind] ?? -9); if (dt >= 0 && dt < { metal: .07, S: .1, M: .13, L: .16 }[kind]) return; if (!metal && now - this.gt < .25 && w < this.gv * (1 - (now - this.gt) * 3.4)) return; this.gate[kind] = now; if (!metal) { this.gt = now; this.gv = w; } if (metal) return this.play('metal', { v: .12 + .75 * v, r: rnd(.88, 1.15), pan }); const k = r < .075 ? 'stoneS' : r < .17 ? 'stoneM' : 'stoneL'; this.play(k, { v: v * clamp(.45 + r * 3.2, .4, 1.1), r: clamp(1.2 - r * .9, .8, 1.2), pan, lp: 2500 + 14000 * v }); },
  zap() { this.play('bolt', { v: .85, must: 1 }); },
  magic(v = 1) { this.play('magic', { v: .5 * v }); },
  neigh() { this.play('neigh', { v: .6 }); },
  tap() { this.play('stoneS', { v: .4, slow: false, wet: .3 }); },
  check() { this.play('check', { v: .8, must: 1, slow: false }); },
  fanfare() { this.play('win', { v: .8, must: 1, slow: false }); },
};
const buzz = p => { if (cfg.haptic) try { navigator.vibrate?.(p); } catch (e) { } };
