// A translucent glass brain with a living network of neurons inside.
// The shell is ray-marched from a signed-distance model of real anatomy: two cerebral
// hemispheres split by the longitudinal fissure, temporal lobes under the Sylvian
// fissure, a ribbed cerebellum, the pons and the brainstem, all covered in folds.
// Inside, ~170 branching neurons glow in colours around the band's colour.
//
// It illustrates the rhythm a tone is named after, not a measurement of the listener:
//   delta: slow waves of light rolling front to back    (indigo)
//   theta: soft clusters drifting through the web       (violet)
//   alpha: one even, calm pulse across the whole brain  (blue)
//   beta:  quicker, busier sparks in many places        (amber)
//   gamma: a fine shimmer everywhere at once            (pale gold)
// Binaural beats pick the band from the beat; other tones blend bands by pitch and
// take the pitch colour. Pulses stay slow (under ~1.2 Hz) and are never full-field
// flashes: neurons fire at their own times, so overall brightness holds steady.

/* ------------------------------------------------------------ anatomy (shared JS / GLSL) */
// +x = front, +y = up, z = left/right. Keep these numbers in sync with SDF_GLSL below.
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const smin = (a, b, k) => { const h = clamp(0.5 + 0.5 * (b - a) / k, 0, 1); return b * (1 - h) + a * h - k * h * (1 - h); };
function ell(x, y, z, cx, cy, cz, rx, ry, rz) {
  const u = (x - cx) / rx, v = (y - cy) / ry, w = (z - cz) / rz;
  return (Math.hypot(u, v, w) - 1) * Math.min(rx, ry, rz);
}
function capsule(x, y, z, ax, ay, bx, by, r) {
  const bax = bx - ax, bay = by - ay, pax = x - ax, pay = y - ay;
  const h = clamp((pax * bax + pay * bay) / (bax * bax + bay * bay), 0, 1);
  return Math.hypot(pax - bax * h, pay - bay * h, z) - r;
}
function brainSDF(x, y, z) {
  const ry = y < 0.15 ? 0.5 : 0.72;
  let d = smin(ell(x, y, z, 0, 0.15, 0.33, 1.0, ry, 0.46), ell(x, y, z, 0, 0.15, -0.33, 1.0, ry, 0.46), 0.03);
  d = smin(d, ell(x, y, z, -0.02, -0.32, 0.4, 0.55, 0.22, 0.26), 0.03);
  d = smin(d, ell(x, y, z, -0.02, -0.32, -0.4, 0.55, 0.22, 0.26), 0.03);
  const cb = smin(ell(x, y, z, -0.6, -0.44, 0.2, 0.32, 0.21, 0.3), ell(x, y, z, -0.6, -0.44, -0.2, 0.32, 0.21, 0.3), 0.04);
  d = smin(d, cb, 0.025);
  const stem = smin(capsule(x, y, z, -0.18, -0.32, -0.36, -0.9, 0.095), ell(x, y, z, -0.17, -0.5, 0, 0.15, 0.15, 0.14), 0.06);
  return smin(d, stem, 0.05);
}

const SDF_GLSL = `
float sdE(vec3 p, vec3 c, vec3 r) { vec3 q = (p - c) / r; return (length(q) - 1.0) * min(r.x, min(r.y, r.z)); }
float smin(float a, float b, float k) { float h = clamp(0.5 + 0.5 * (b - a) / k, 0.0, 1.0); return mix(b, a, h) - k * h * (1.0 - h); }
float capsule(vec3 p, vec2 a, vec2 b, float r) {
  vec2 pa = p.xy - a, ba = b - a;
  float h = clamp(dot(pa, ba) / dot(ba, ba), 0.0, 1.0);
  return length(vec3(pa - ba * h, p.z)) - r;
}
float CB;   // distance to the cerebellum, for its own striped folds
float baseSDF(vec3 p) {
  float ry = p.y < 0.15 ? 0.5 : 0.72;
  float d = smin(sdE(p, vec3(0.0, 0.15, 0.33), vec3(1.0, ry, 0.46)), sdE(p, vec3(0.0, 0.15, -0.33), vec3(1.0, ry, 0.46)), 0.03);
  d = smin(d, sdE(p, vec3(-0.02, -0.32, 0.4), vec3(0.55, 0.22, 0.26)), 0.03);
  d = smin(d, sdE(p, vec3(-0.02, -0.32, -0.4), vec3(0.55, 0.22, 0.26)), 0.03);
  CB = smin(sdE(p, vec3(-0.6, -0.44, 0.2), vec3(0.32, 0.21, 0.3)), sdE(p, vec3(-0.6, -0.44, -0.2), vec3(0.32, 0.21, 0.3)), 0.04);
  d = smin(d, CB, 0.025);
  float stem = smin(capsule(p, vec2(-0.18, -0.32), vec2(-0.36, -0.9), 0.095), sdE(p, vec3(-0.17, -0.5, 0.0), vec3(0.15, 0.15, 0.14)), 0.06);
  return smin(d, stem, 0.05);
}
float h3(vec3 p) { return fract(sin(dot(p, vec3(127.1, 311.7, 74.7))) * 43758.5453); }
float n3(vec3 p) {
  vec3 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
  return mix(mix(mix(h3(i), h3(i + vec3(1, 0, 0)), f.x), mix(h3(i + vec3(0, 1, 0)), h3(i + vec3(1, 1, 0)), f.x), f.y),
             mix(mix(h3(i + vec3(0, 0, 1)), h3(i + vec3(1, 0, 1)), f.x), mix(h3(i + vec3(0, 1, 1)), h3(i + vec3(1, 1, 1)), f.x), f.y), f.z);
}
// folds: 0 along the bottom of a sulcus, rising over each gyrus
float gyri(vec3 p) {
  vec3 w = p * 6.8 + 1.1 * vec3(n3(p * 3.1), n3(p * 3.1 + 7.1), n3(p * 3.1 + 13.7));
  return abs(n3(w) - 0.5) * 2.0;
}
float brain(vec3 p) {
  float d = baseSDF(p);
  if (d > 0.06) return d;                     // far away: skip the costly folds
  float cbw = smoothstep(0.03, -0.02, CB);
  float folds = mix(smoothstep(0.0, 0.5, gyri(p)) - 0.5, abs(fract(p.y * 16.0 + n3(p * 6.0) * 0.6) - 0.5) * 2.0 - 0.5, cbw);
  return d - 0.022 * folds;
}`;

/* ------------------------------------------------------------ neurons */
function rng(seed) {
  return () => {
    seed |= 0; seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
function poisson(cands, minD, max) {
  const out = [];
  for (const p of cands) {
    if (out.length >= max) break;
    if (out.every((q) => Math.hypot(p[0] - q[0], p[1] - q[1], p[2] - q[2]) >= minD)) out.push(p);
  }
  return out;
}
function buildNetwork() {
  const r = rng(11);
  const cands = [];
  for (let n = 0; n < 60000 && cands.length < 4000; n++) {
    const x = r() * 2.1 - 1.05, y = r() * 1.9 - 1.0, z = r() * 1.7 - 0.85;
    if (brainSDF(x, y, z) < -0.07) cands.push([x, y, z]);
  }
  const somas = poisson(cands, 0.15, 120);

  // per vertex: x,y,z, along (0..1 out from the cell body; -1 for points), seed, kind
  // kind: 0 dendrite, 3 axon; points: 0 bead, 2 cell body
  const L = [], P = [];
  const seg = (a, b, alA, alB, seed, kind) => L.push(a[0], a[1], a[2], alA, seed, kind, b[0], b[1], b[2], alB, seed, kind);
  const rv = () => { let x, y, z, l; do { x = r() * 2 - 1; y = r() * 2 - 1; z = r() * 2 - 1; l = x * x + y * y + z * z; } while (l > 1 || l < 1e-4); l = Math.sqrt(l); return [x / l, y / l, z / l]; };
  const norm = (v) => { const l = Math.hypot(v[0], v[1], v[2]); return [v[0] / l, v[1] / l, v[2] / l]; };
  const REACH = 0.5;

  for (const s of somas) {
    const seed = r();
    P.push(s[0], s[1], s[2], -1, seed, 2);
    const grow = (pos, dir, depth, dist) => {
      const steps = 3 + Math.floor(r() * 7) - depth;
      for (let i = 0; i < steps; i++) {
        const j = rv();
        dir = norm([dir[0] + j[0] * 0.55, dir[1] + j[1] * 0.55, dir[2] + j[2] * 0.55]);
        const len = (0.03 + r() * 0.02) * (1 - depth * 0.15);
        const next = [pos[0] + dir[0] * len, pos[1] + dir[1] * len, pos[2] + dir[2] * len];
        if (brainSDF(next[0], next[1], next[2]) > -0.015) break;
        seg(pos, next, Math.min(1, dist / REACH), Math.min(1, (dist + len) / REACH), seed, 0);
        dist += len;
        pos = next;
        if (r() < 0.16) P.push(pos[0], pos[1], pos[2], -1, seed, 0);
        if (depth < 2 && r() < 0.26) {
          const b = rv();
          grow(pos, norm([dir[0] + b[0] * 0.9, dir[1] + b[1] * 0.9, dir[2] + b[2] * 0.9]), depth + 1, dist);
        }
      }
      if (r() < 0.6) P.push(pos[0], pos[1], pos[2], -1, seed, 0);
    };
    const prim = 3 + Math.floor(r() * 3);
    for (let k = 0; k < prim; k++) grow(s, rv(), 0, 0);
  }

  // axons: gentle arcs joining nearby cells
  for (let n = 0, made = 0; n < 3000 && made < 80; n++) {
    const a = somas[(r() * somas.length) | 0], b = somas[(r() * somas.length) | 0];
    const d = Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);
    if (d < 0.25 || d > 0.7) continue;
    const j = rv();
    const m = [(a[0] + b[0]) / 2 + j[0] * 0.12, (a[1] + b[1]) / 2 + j[1] * 0.12, (a[2] + b[2]) / 2 + j[2] * 0.12];
    const pts = [];
    let ok = true;
    for (let i = 0; i <= 14; i++) {
      const t = i / 14, u = 1 - t;
      const p = [0, 1, 2].map((c) => u * u * a[c] + 2 * u * t * m[c] + t * t * b[c]);
      if (brainSDF(p[0], p[1], p[2]) > -0.02) { ok = false; break; }
      pts.push(p);
    }
    if (!ok) continue;
    const seed = r();
    for (let i = 1; i < pts.length; i++) seg(pts[i - 1], pts[i], (i - 1) / 14, i / 14, seed, 3);
    made++;
  }
  return { lines: new Float32Array(L), points: new Float32Array(P) };
}
let NET = null;

/* ------------------------------------------------------------ shaders */
const HUE_GLSL = `
vec3 hueRot(vec3 c, float a) {
  const vec3 k = vec3(0.57735);
  float ca = cos(a);
  return c * ca + cross(k, c) * sin(a) + k * dot(k, c) * (1.0 - ca);
}`;

const SCENE_VS = `
precision highp float;
attribute vec3 aPos; attribute float aAlong, aSeed, aKind;
uniform mat4 uM, uVP;
uniform float uT, uS, uPh, uA, uE, uBand, uPx, uGain, uSpread;
uniform vec3 uCol;
varying float vAlong, vSeed, vB, vKind;
varying vec3 vCol;
${HUE_GLSL}
float band(float i) { return max(0.0, 1.0 - abs(uBand - i)); }
float pattern(vec3 p, float seed) {
  float delta = pow(0.5 + 0.5 * sin(p.x * 2.4 + uPh), 2.2);                 // rolls front to back
  float th = sin(p.x * 3.1 + uS * 0.4) * sin(p.y * 3.7 - uS * 0.3) * sin(p.z * 3.3 + uS * 0.5);
  float theta = smoothstep(0.05, 0.75, th) * (0.75 + 0.25 * sin(uPh)) + 0.12;  // drifting clusters
  float alpha = 0.3 + 0.7 * (0.5 + 0.5 * sin(uPh - length(p) * 1.1));       // one even pulse
  float beta = 0.3 + 0.7 * pow(0.5 + 0.5 * sin(uT * (2.2 + 3.0 * seed) + seed * 40.0), 6.0);
  float gamma = 0.5 + 0.5 * pow(0.5 + 0.5 * sin(uT * (5.0 + 5.0 * seed) + seed * 70.0), 3.0);
  return band(0.0) * delta + band(1.0) * theta + band(2.0) * alpha + band(3.0) * beta + band(4.0) * gamma;
}
void main() {
  vec4 wp = uM * vec4(aPos, 1.0);
  gl_Position = uVP * wp;
  float b = mix(0.34, pattern(aPos, aSeed), 0.4 + 0.6 * uA) * (0.8 + 0.2 * uA) * (0.8 + 0.3 * uE) * uGain;
  float fade = 0.45 + 0.55 * smoothstep(-0.9, 0.7, wp.z);      // far side dimmer
  float w = aKind > 2.5 ? 0.5 : 1.0;
  vB = b * fade * w;
  vAlong = aAlong; vSeed = aSeed; vKind = aKind;
  // each neuron takes its own shade around the band colour
  vCol = max(hueRot(uCol, (fract(aSeed * 7.31) - 0.5) * uSpread), 0.0);
  float sz = aKind > 1.5 ? 2.4 : 1.0;
  gl_PointSize = aAlong < 0.0 ? uPx * (1.4 + 2.2 * b) * sz * (3.6 / gl_Position.w) : 1.0;
}`;

const SCENE_FS = `
precision highp float;
uniform float uS, uDens, uSpeed, uA;
varying float vAlong, vSeed, vB, vKind;
varying vec3 vCol;
void main() {
  vec3 hot = mix(vCol, vec3(1.0), 0.3);
  if (vAlong < 0.0) {
    vec2 q = gl_PointCoord - 0.5;
    float r2 = dot(q, q) * 4.0;
    float a = exp(-r2 * 4.0) * step(r2, 1.0);
    gl_FragColor = vec4(hot * vB * a * 0.6, 1.0);
    return;
  }
  // a neuron "fires": a pulse runs out from the cell body along every branch at once;
  // axons carry theirs from one cell to the next
  float axon = step(2.5, vKind);
  float on = step(1.0 - mix(uDens, 0.6, axon), fract(vSeed * 31.7));
  float spd = uSpeed * (0.6 + 0.8 * fract(vSeed * 13.1)) * mix(1.0, 0.5, axon);
  float ph = fract(uS * spd + vSeed * 7.0) * 1.3 - 0.15;
  float spark = exp(-pow((vAlong - ph) * 9.0, 2.0)) * on * (0.3 + 0.7 * uA);
  vec3 c = vCol * vB * 0.28 + hot * spark * 0.75;
  gl_FragColor = vec4(c, 1.0);
}`;

const QUAD_VS = 'attribute vec2 p; varying vec2 vUv; void main(){ vUv = p * 0.5 + 0.5; gl_Position = vec4(p, 0.0, 1.0); }';

// glass shell: ray-march the anatomy, light it with a fresnel rim and its folds,
// and show the far wall faintly through the glass
const SHELL_FS = `
precision highp float;
uniform mat3 uMt;
uniform float uDist, uAsp, uFoc;
uniform vec2 uShift;
uniform vec3 uCol;
varying vec2 vUv;
${SDF_GLSL}
${HUE_GLSL}
vec3 nrm(vec3 p) {
  const vec2 k = vec2(1.0, -1.0);
  const float e = 0.004;
  return normalize(k.xyy * brain(p + k.xyy * e) + k.yyx * brain(p + k.yyx * e) + k.yxy * brain(p + k.yxy * e) + k.xxx * brain(p + k.xxx * e));
}
vec3 skin(vec3 p, vec3 n, vec3 rd, vec3 tint, float w) {
  float fres = pow(1.0 - abs(dot(n, rd)), 2.6);
  baseSDF(p);
  float cbw = smoothstep(0.03, -0.02, CB);
  float g = mix(gyri(p), abs(fract(p.y * 16.0 + n3(p * 6.0) * 0.6) - 0.5) * 2.0, cbw);
  float sulcus = 1.0 - smoothstep(0.02, 0.15, g);           // thin lines along the folds
  float crown = smoothstep(0.55, 1.0, g);                  // soft highlight on each gyrus
  vec3 iri = hueRot(tint, fres * 1.4 - 0.5);               // a little iridescence at the rim
  return w * (tint * (0.018 + 0.1 * crown) + iri * fres * 0.55 + mix(tint, vec3(1.0), 0.3) * sulcus * (0.22 + 0.45 * fres));
}
void main() {
  vec2 ndc = vUv * 2.0 - 1.0;
  vec3 rd = normalize(vec3((ndc.x - uShift.x) * uAsp / uFoc, (ndc.y - uShift.y) / uFoc, -1.0));
  vec3 ro = uMt * vec3(0.0, 0.0, uDist);
  rd = uMt * rd;
  // bounding sphere
  float b = dot(ro, rd), c = dot(ro, ro) - 1.45;
  float disc = b * b - c;
  if (disc < 0.0) { gl_FragColor = vec4(0.0, 0.0, 0.0, 1.0); return; }
  float s = sqrt(disc);
  float t = -b - s, tEnd = -b + s;
  float hit = -1.0, minD = 1.0;
  for (int i = 0; i < 90; i++) {
    float d = brain(ro + rd * t);
    minD = min(minD, d);
    if (d < 0.0015) { hit = t; break; }
    t += d * 0.85;
    if (t > tEnd) break;
  }
  vec3 col = vec3(0.0);
  vec3 tint0 = mix(uCol, vec3(0.42, 0.55, 1.0), 0.72);
  if (hit < 0.0) col = tint0 * exp(-minD * 90.0) * 0.35;   // soft rim just outside the edge
  if (hit > 0.0) {
    vec3 tint = tint0;
    vec3 p = ro + rd * hit;
    col = skin(p, nrm(p), rd, tint, 1.0);
    // through the glass: find where the ray leaves the brain and light that wall too
    float t2 = hit + 0.03;
    float exitT = -1.0;
    for (int i = 0; i < 48; i++) {
      float d = brain(ro + rd * t2);
      if (d > 0.0) { exitT = t2; break; }
      t2 += max(-d, 0.025);
      if (t2 > tEnd) break;
    }
    if (exitT > 0.0) {
      vec3 q = ro + rd * exitT;
      col += skin(q, -nrm(q), rd, tint, 0.45);
      col += tint * (1.0 - exp(-(exitT - hit) * 1.4)) * 0.035;   // glassy body
    }
  }
  gl_FragColor = vec4(col, 1.0);
}`;

const BLUR_FS = `
precision mediump float;
uniform sampler2D uTex, uTex2; uniform vec2 uDir; uniform float uW2; varying vec2 vUv;
vec3 at(vec2 o) { return texture2D(uTex, vUv + o).rgb + texture2D(uTex2, vUv + o).rgb * uW2; }
void main() {
  vec3 c = at(vec2(0.0)) * 0.227;
  c += (at(uDir) + at(-uDir)) * 0.1945;
  c += (at(uDir * 2.0) + at(-uDir * 2.0)) * 0.1216;
  c += (at(uDir * 3.0) + at(-uDir * 3.0)) * 0.054;
  c += (at(uDir * 4.0) + at(-uDir * 4.0)) * 0.016;
  gl_FragColor = vec4(c, 1.0);
}`;
const COMP_FS = `
precision mediump float;
uniform sampler2D uScene, uBloom, uShell; uniform vec3 uCol; uniform vec2 uAspect; uniform float uA;
varying vec2 vUv;
void main() {
  vec2 q = (vUv - 0.5) * uAspect;
  vec3 bg = vec3(0.006, 0.011, 0.03) + uCol * 0.04 * exp(-dot(q, q) * 3.0) * (0.7 + 0.3 * uA);
  vec3 c = bg + texture2D(uShell, vUv).rgb + texture2D(uScene, vUv).rgb * 1.15 + texture2D(uBloom, vUv).rgb * 2.0;
  c = 1.0 - exp(-c * 1.35);
  c *= 1.0 - 0.35 * smoothstep(0.35, 1.0, length(q));
  gl_FragColor = vec4(c, 1.0);
}`;

/* ------------------------------------------------------------ helpers */
function program(gl, vs, fs) {
  const p = gl.createProgram();
  for (const [t, src] of [[gl.VERTEX_SHADER, vs], [gl.FRAGMENT_SHADER, fs]]) {
    const s = gl.createShader(t);
    gl.shaderSource(s, src);
    gl.compileShader(s);
    if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) { console.error(gl.getShaderInfoLog(s)); return null; }
    gl.attachShader(p, s);
  }
  gl.linkProgram(p);
  if (!gl.getProgramParameter(p, gl.LINK_STATUS)) { console.error(gl.getProgramInfoLog(p)); return null; }
  const u = {};
  const n = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS);
  for (let i = 0; i < n; i++) { const name = gl.getActiveUniform(p, i).name; u[name] = gl.getUniformLocation(p, name); }
  return { p, u };
}
function target(gl, w, h) {
  const tex = gl.createTexture();
  gl.bindTexture(gl.TEXTURE_2D, tex);
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, w, h, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
  for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, v);
  const fb = gl.createFramebuffer();
  gl.bindFramebuffer(gl.FRAMEBUFFER, fb);
  gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, tex, 0);
  return { tex, fb, w, h };
}
function mul(a, b) {
  const o = new Float32Array(16);
  for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) {
    let s = 0;
    for (let k = 0; k < 4; k++) s += a[k * 4 + j] * b[i * 4 + k];
    o[i * 4 + j] = s;
  }
  return o;
}
const rotY = (a) => { const c = Math.cos(a), s = Math.sin(a); return new Float32Array([c, 0, -s, 0, 0, 1, 0, 0, s, 0, c, 0, 0, 0, 0, 1]); };
const rotX = (a) => { const c = Math.cos(a), s = Math.sin(a); return new Float32Array([1, 0, 0, 0, 0, c, s, 0, 0, -s, c, 0, 0, 0, 0, 1]); };
// projection with the camera pulled back by dist and the image shifted by (ox, oy) in NDC
function persp(foc, asp, n, f, dist, ox, oy) {
  const P = new Float32Array([foc / asp, 0, 0, 0, 0, foc, 0, 0, -ox, -oy, (f + n) / (n - f), -1, 0, 0, (2 * f * n) / (n - f), 0]);
  const V = new Float32Array([1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, -dist, 1]);
  return mul(P, V);
}

// beat (Hz) -> continuous band index 0..4 (delta, theta, alpha, beta, gamma)
const ANCH = [[2, 0], [6, 1], [10, 2], [16, 3], [40, 4]];
function bandOf(beat) {
  if (beat <= ANCH[0][0]) return 0;
  for (let i = 1; i < ANCH.length; i++) if (beat <= ANCH[i][0]) {
    const [b0, i0] = ANCH[i - 1], [b1] = ANCH[i];
    return i0 + Math.log(beat / b0) / Math.log(b1 / b0);
  }
  return 4;
}
const BAND_COL = [[0.38, 0.33, 1.0], [0.64, 0.38, 1.0], [0.3, 0.56, 1.0], [1.0, 0.6, 0.24], [1.0, 0.86, 0.55]];
const BAND_DENS = [0.08, 0.14, 0.16, 0.34, 0.5];
const BAND_SPEED = [0.22, 0.35, 0.5, 1.0, 1.6];
const lerpArr = (A, x) => { const i = Math.min(A.length - 2, Math.floor(x)), f = x - i; return A[i] + (A[i + 1] - A[i]) * f; };
function hsv(h, s, v) {
  const k = (n) => (n + h * 6) % 6;
  const f = (n) => v - v * s * Math.max(0, Math.min(k(n), 4 - k(n), 1));
  return [f(5), f(3), f(1)];
}

/* ------------------------------------------------------------ visual */
export function createBrain(canvas) {
  const gl = canvas.getContext('webgl', { antialias: false, alpha: false, depth: false, stencil: false, powerPreference: 'high-performance' });
  if (!gl) return null;
  const scene = program(gl, SCENE_VS, SCENE_FS);
  const shell = program(gl, QUAD_VS, SHELL_FS);
  const blur = program(gl, QUAD_VS, BLUR_FS);
  const comp = program(gl, QUAD_VS, COMP_FS);
  if (!scene || !shell || !blur || !comp) return null;
  NET ||= buildNetwork();

  const mkBuf = (data) => { const b = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, data, gl.STATIC_DRAW); return b; };
  const lineBuf = mkBuf(NET.lines), ptBuf = mkBuf(NET.points);
  const quad = mkBuf(new Float32Array([-1, -1, 3, -1, -1, 3]));
  const nLines = NET.lines.length / 6, nPts = NET.points.length / 6;

  const attrs = ['aPos', 'aAlong', 'aSeed', 'aKind'].map((n) => gl.getAttribLocation(scene.p, n));
  const bindScene = (buf) => {
    gl.bindBuffer(gl.ARRAY_BUFFER, buf);
    const sizes = [3, 1, 1, 1], offs = [0, 12, 16, 20];
    attrs.forEach((loc, i) => { gl.enableVertexAttribArray(loc); gl.vertexAttribPointer(loc, sizes[i], gl.FLOAT, false, 24, offs[i]); });
  };
  const quadLoc = (prog) => gl.getAttribLocation(prog.p, 'p');
  const bindQuad = (prog) => {
    attrs.forEach((loc) => loc >= 0 && gl.disableVertexAttribArray(loc));
    const loc = quadLoc(prog);
    gl.bindBuffer(gl.ARRAY_BUFFER, quad);
    gl.enableVertexAttribArray(loc);
    gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
    return loc;
  };

  let W = 1, H = 1, D = 1, scale = 1, acc = 0, n = 0;
  let A = null, B = null, C = null, S = null;
  const free = (t) => { if (t) { gl.deleteTexture(t.tex); gl.deleteFramebuffer(t.fb); } };
  const size = () => {
    canvas.width = Math.max(1, Math.round(W * D * scale));
    canvas.height = Math.max(1, Math.round(H * D * scale));
    [A, B, C, S].forEach(free);
    A = target(gl, canvas.width, canvas.height);
    const bw = Math.max(1, canvas.width >> 2), bh = Math.max(1, canvas.height >> 2);
    B = target(gl, bw, bh);
    C = target(gl, bw, bh);
    // the ray-marched shell is the costly part: render it at ~0.7x and let it upscale
    S = target(gl, Math.max(1, Math.round(canvas.width * 0.7)), Math.max(1, Math.round(canvas.height * 0.7)));
  };

  let band = 2, col = [0.3, 0.56, 1.0];

  return {
    resize(w, h, dpr) { W = w; H = h; D = Math.min(dpr, 1.75); size(); },
    frame(st) {
      acc += st.dt; n++;
      if (n >= 40) {
        const avg = acc / n; acc = 0; n = 0;
        if (avg > 0.024 && scale > 0.5) { scale = Math.max(0.5, scale * 0.85); size(); }
        else if (avg < 0.0175 && scale < 1) { scale = Math.min(1, scale * 1.08); size(); }
      }
      const k = st.dt ? 1 - Math.exp(-st.dt * 1.5) : 1;
      const binaural = st.beat > 0;
      band += ((binaural ? bandOf(st.beat) : 0.4 + st.c * 3.2) - band) * k;
      const cT = binaural
        ? [0, 1, 2].map((c) => lerpArr(BAND_COL.map((v) => v[c]), Math.min(3.999, band)))
        : hsv(((st.hue % 360) + 360) % 360 / 360, 0.62, 1.0);
      col = col.map((v, i) => v + (cT[i] - v) * k);
      const act = st.act ?? 0;

      // camera: side view with the front to the left, turning slowly
      const asp = canvas.width / canvas.height;
      const dist = Math.max(4.1, 4.7 / asp);
      const ox = asp > 1.25 ? -0.1 : asp < 0.8 ? -0.04 : 0;
      const oy = asp > 1.25 ? 0.03 : asp < 0.8 ? 0.4 : 0.08;
      const foc = 1 / Math.tan(0.31);
      const yaw = Math.PI + 0.12 + 0.3 * Math.sin(st.t * 0.06);
      const M = mul(rotX(0.1 + 0.05 * Math.sin(st.t * 0.045)), rotY(yaw));
      const VP = persp(foc, asp, 0.1, 20, dist, ox, oy);
      // transpose of M's rotation, column-major, to take camera rays into brain space
      const Mt = new Float32Array([M[0], M[4], M[8], M[1], M[5], M[9], M[2], M[6], M[10]]);

      // 1. glass shell into S
      gl.bindFramebuffer(gl.FRAMEBUFFER, S.fb);
      gl.viewport(0, 0, S.w, S.h);
      gl.useProgram(shell.p);
      let loc = bindQuad(shell);
      gl.uniformMatrix3fv(shell.u.uMt, false, Mt);
      gl.uniform1f(shell.u.uDist, dist);
      gl.uniform1f(shell.u.uAsp, asp);
      gl.uniform1f(shell.u.uFoc, foc);
      gl.uniform2f(shell.u.uShift, ox, oy);
      gl.uniform3fv(shell.u.uCol, col);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
      gl.disableVertexAttribArray(loc);

      // 2. neurons into A, additively
      gl.bindFramebuffer(gl.FRAMEBUFFER, A.fb);
      gl.viewport(0, 0, A.w, A.h);
      gl.clearColor(0, 0, 0, 1);
      gl.clear(gl.COLOR_BUFFER_BIT);
      gl.enable(gl.BLEND);
      gl.blendFunc(gl.ONE, gl.ONE);
      gl.useProgram(scene.p);
      const u = scene.u;
      gl.uniformMatrix4fv(u.uM, false, M);
      gl.uniformMatrix4fv(u.uVP, false, VP);
      gl.uniform1f(u.uT, st.t);
      gl.uniform1f(u.uS, st.st ?? st.t);
      gl.uniform1f(u.uPh, st.phase ?? 0);
      gl.uniform1f(u.uA, act);
      gl.uniform1f(u.uE, st.energy);
      gl.uniform1f(u.uBand, band);
      gl.uniform1f(u.uPx, Math.max(1, A.h / 700));
      // thin lines lose weight as resolution grows; brighten them to keep the same look
      gl.uniform1f(u.uGain, Math.pow(Math.max(1, Math.min(A.w, A.h * 1.6) / 400), 0.5));
      gl.uniform1f(u.uSpread, binaural ? 1.7 : 2.2);
      gl.uniform3fv(u.uCol, col);
      gl.uniform1f(u.uDens, lerpArr(BAND_DENS, Math.min(3.999, band)) * (0.35 + 0.65 * act));
      gl.uniform1f(u.uSpeed, lerpArr(BAND_SPEED, Math.min(3.999, band)));
      bindScene(lineBuf);
      gl.drawArrays(gl.LINES, 0, nLines);
      bindScene(ptBuf);
      gl.drawArrays(gl.POINTS, 0, nPts);
      gl.disable(gl.BLEND);

      // 3. bloom from neurons + a little of the shell: A(+S) -> B -> C, then wider
      gl.useProgram(blur.p);
      loc = bindQuad(blur);
      gl.uniform1i(blur.u.uTex, 0);
      gl.uniform1i(blur.u.uTex2, 1);
      gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, S.tex);
      gl.activeTexture(gl.TEXTURE0);
      const pass = (src, dst, dx, dy, w2) => {
        gl.bindFramebuffer(gl.FRAMEBUFFER, dst.fb);
        gl.viewport(0, 0, dst.w, dst.h);
        gl.bindTexture(gl.TEXTURE_2D, src.tex);
        gl.uniform2f(blur.u.uDir, dx / dst.w, dy / dst.h);
        gl.uniform1f(blur.u.uW2, w2);
        gl.drawArrays(gl.TRIANGLES, 0, 3);
      };
      pass(A, B, 1.2, 0, 0.6); pass(B, C, 0, 1.2, 0);
      pass(C, B, 2.6, 0, 0); pass(B, C, 0, 2.6, 0);

      // 4. composite to screen
      gl.bindFramebuffer(gl.FRAMEBUFFER, null);
      gl.viewport(0, 0, canvas.width, canvas.height);
      gl.useProgram(comp.p);
      gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, A.tex);
      gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, C.tex);
      gl.activeTexture(gl.TEXTURE2); gl.bindTexture(gl.TEXTURE_2D, S.tex);
      gl.uniform1i(comp.u.uScene, 0);
      gl.uniform1i(comp.u.uBloom, 1);
      gl.uniform1i(comp.u.uShell, 2);
      gl.uniform3fv(comp.u.uCol, col);
      gl.uniform2f(comp.u.uAspect, asp, 1);
      gl.uniform1f(comp.u.uA, act);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
      gl.activeTexture(gl.TEXTURE0);
      gl.disableVertexAttribArray(loc);
    },
    destroy() { gl.getExtension('WEBGL_lose_context')?.loseContext(); },
  };
}
