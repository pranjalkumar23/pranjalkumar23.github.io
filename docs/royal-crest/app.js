/* Royal Crest by Shobha: an endless dive through one ring of 33 photographs.
   One WebGL 2 pass; position T = k + f counted in pictures. */
(() => {
'use strict';

// ------------------------------------------------------------------ data
const BASE = 'https://images.higgs.ai/?default=1&output=webp&url=https%3A%2F%2Fd8j0ntlcm91z4.cloudfront.net%2Fuser_38xzZboKViGWJOttwIXH07lWA1P%2F';
const Q = { 512: 72, 1024: 80, 2048: 78, 4096: 74 };
const FILES = [
  'hf_20261127_103446_39e5a1bc-2fa3-48d5-aca2-a97e1a815f3c.c4e94cc146d2bd7587499732b90e3a48c6e6bf4eda81f4b94c1fbc11d1091133.png',
  'hf_20261127_103440_b28d0ac0-0910-4f65-b668-d4bead225635.ae3366e27f4bd0f5691e803b2db940b2de607c9ef66debcc00a132d3439c68eb.png',
  'hf_20261127_103431_99a9afa1-01cb-4840-aad7-826a42cbdca4.8d2575e36404ef67ab4c740df8fab43a4ab592e17fa60c5f0c61754a92151584.png',
  'hf_20261127_103423_26f27d31-ec6d-43d8-9693-74718fc3dc21.c0e8028a5e1a7932c7d5716afd6e325b214bf37e613ee9d7f902fdcbb1804e27.png',
  'hf_20261127_103415_609887b7-dde0-4583-a14b-ba58b7be63c7.449711641320bf42bdb79b0f42f47568b22911a3dcf154028de8af86e34eb3ae.png',
  'hf_20261127_103409_1673393f-ca7b-43a8-9cc5-d94b67b36524.f72ce73207e157336b216f5620f437129ee5502d0bc4f8f82c28ac20f49ba471.png',
  'hf_20261127_102504_9eb4d1f7-b5ce-4c86-b953-9b9d9f4c1b26.0bdd8a1a3b8a34791211c38c9187ba9813ba6709dd31009cb92053db315871e8.png',
  'hf_20261127_103401_c60a4fd1-b56c-4e70-b4ec-8f8d10eb5e78.6ba8af55c6b59d1142294bddb1b26efc7ab3b08b08db4339f8a65038553bf88e.png',
  'hf_20261127_103353_3d928954-7c51-4e5b-b69c-53a088732844.9291bd559803c3f14e9454d749180306ef620f1a8ecdb260d2c3c201a1647d3f.png',
  'hf_20261127_103346_2f9425fe-8f9f-4fcc-92c8-ff52e32a0fc5.b2d601c7813d50e33abe2983722ed2d3db7855a5495cd29c62c7b30975826580.png',
  'hf_20261127_103341_d3c9bbae-afb7-4858-9d45-0d2966f5a494.77e889da7fa02ef020ce490799f7c168d77b41a7539742dfbf83355dbeee3329.png',
  'hf_20261127_103334_00750ec4-99ed-4b5e-a538-550060a67502.041b258acf4a373dfbe53c5ac44a654dcd80383d29c7939abf345519b40901ad.png',
  'hf_20261127_103328_5a5f7ff9-f244-4e6d-9875-728ec5388c05.0cb20612a8c336cb197200088b1c3589f7fb6b522fa6355201a35a5516983d1f.png',
  'hf_20261127_103321_c14b5a5c-82b6-48a0-89d6-7f84708e7e04.aa8d0acc27b9dae373c13c542bed30a5aaaa5b69332244d10208d0fc60c47c49.png',
  'hf_20261127_103315_e3640c3e-4a2e-4e6f-8254-16efdc1ff463.8716d8af271b7f31ae7de1345b2a7df5c90defc08410746e44b3bab85ce1bab1.png',
  'hf_20261127_103307_a41621af-980c-4180-9232-e2fd9e3119e0.ed3c1bda28948abd99586c0602520bb8ad8cb91ae00aa2bba1f0ee631ba086dd.png',
  'hf_20261127_103302_3256e3b1-c800-4a6c-95ad-eacaedc5b44b.6156a6d7066f14ce859f11559ab80dda1ee8d3b7ddbda19f96d7a60076e9e765.png',
  'hf_20261127_103255_4a21f703-5572-4505-aaba-5ab6333c00d9.27ef53e9b4199e349b17d9325b049ee646599e1fd6fa536185a6e09107a7c32a.png',
  'hf_20261127_103249_5386266d-8f7e-4c97-94fc-b062cefcfa59.8faffc69f496e4debdd710671edc619532e9d0ffcf0af30af5cb6d4527b1ad4f.png',
  'hf_20261127_103243_ad090375-a654-4851-83b4-b26b90eb27a9.c20bc1fa80f64f1ad336ecccdf5310128a82e4bb437c0e94f17d511bcc4e274f.png',
  'hf_20261127_103236_99475e3a-d4ab-47ca-9945-f4b21aafe62e.065f0039bffc1ab74730bf462418842af5a34e2fbae61f527a125293107a4569.png',
  'hf_20261127_103223_6002d5b4-d51c-450c-87c1-44d5090bc5d4.9bc66429a612d621eb0c41221100b8027d8db0231bfbf6056d632f6ca8e9207c.png',
  'hf_20261127_103216_3b404b5b-581b-417d-a05a-26545aa2f8bb.563cae22dc1bdb146848414e5136f84b815a9878b2091c7c6bc916b8740cb5e0.png',
  'hf_20261127_103209_4170fd84-8e5c-47c9-b789-1f2d154d103a.f2e0f08b4230f4dbc7b8fc250295c9d88495baaddfd53a725369554cf5bc02b4.png',
  'hf_20261127_103203_50a076f1-d8f7-40e4-ab36-0eb82f5fdbc9.116cbbde90a17ede5704100456896343237b0cda7696310feb04d9e04f9975c5.png',
  'hf_20261127_103155_bc51a92b-9f5f-4af0-9fc6-84abfc30e1ca.24a7e1cea248c88bd56419b7619ce1db324349720799128b47a9a1898e0b1fa9.png',
  'hf_20261127_103149_9c415bc5-709e-42e1-9ad3-5266a1a14cc6.cec9755c9e7b73f9212092dbbc0716c591380b7ea6d1a1d7aed4cff9d0ad6225.png',
  'hf_20261127_103140_fce451c0-31d1-43c6-899f-b186b84224e3.b6b486a4dd3f5e09b0985d77506799e516b8871ada3a991c752678b0677158b7.png',
  'hf_20261127_103134_58cdac9d-4ee1-404d-9d77-da1eec44a0b5.cfa4454e6b5afeddc7d0ca0f7b2fd783ac703d8846c7531c5803181ab0788e46.png',
  'hf_20261127_103127_bb602cee-b9e9-4d89-9923-d93125f25a0b.75fd6e7123b61ba4f43dd4548837cf87a5461c4262b8e910d0c0fc5a32b55060.png',
  'hf_20261127_103116_5b7a60c4-e3a1-4f13-82fc-37c5a6da17fd.afd28714cdcf654ce94fcc08e1f121975f0492bdcc64ee5e22f49a1d8c8ed594.png',
  'hf_20261127_103107_57e9046f-b610-4bb7-9c04-b3913e47664c.b7fd69581b6795aa6e08d328111a4aa018e06a529704855abd447603fa5b6a41.png',
  'hf_20261127_103100_88dafdaa-1c9d-4ecd-a103-c126598e53c1.64513799efced4d90c8377d5a497ba892f84b488a6851ee64127e6a07b6501ae.png',
];
const CARDS = [
  ['Open Water', 'The city on the horizon', 3],
  ['The Bay', 'Skyline at golden hour', 14],
  ['The Waterfront', 'Riverside promenade', 46],
  ['Royal Crest Tower', '52 floors of residences', 150],
  ['The Crown', 'Rooftop terrace, level 52', 234],
  ['Infinity Pool', 'Heated, 25 m, level 52', 212],
  ['Pool Pavilion', 'Sliding glass front', 212],
  ['Sky Lounge', 'Double-aspect living', 212],
  ['Travertine Portal', 'Lounge to dining', 212],
  ['Dining Room', 'A table for twelve', 212],
  ['Bronze Doors', 'Dining to gallery', 212],
  ['The Gallery', 'Art corridor', 212],
  ['Library Door', 'Bronze-edged stone', 212],
  ['The Library', 'Walnut shelving', 212],
  ['Suite Door', 'Library to suite', 212],
  ['Primary Suite', 'West-facing bedroom', 212],
  ['The Balcony', 'Open to the valley', 212],
  ['The Valley', 'Hills beyond the river', 204],
  ['The Hills', 'Vineyards and cypress', 168],
  ['Hilltop Estate', 'Cypress-lined drive', 96],
  ['Villa Royal Crest', 'Stone, oak and olive', 44],
  ['Front Door', 'Oak, three metres tall', 42],
  ['Entrance Hall', 'Limestone and iron', 42],
  ['Courtyard Door', 'Hall to courtyard', 42],
  ['The Courtyard', 'Reflecting pool', 42],
  ['The Loggia', 'Jasmine and lantern light', 42],
  ['Garden Salon', 'Vaulted plaster ceiling', 42],
  ['Garden Doors', 'Steel and glass', 42],
  ['Terraced Garden', 'Steps down to the water', 30],
  ['The Jetty', 'Lantern-lit timber', 4],
  ['Water Pavilion', 'Glass on the water', 3],
  ['Pavilion Lounge', 'Timber and linen', 3],
  ['Sea Window', 'Open to the horizon', 3],
];
const CHAPTERS = [
  { label: '01 · The Tower', l1: 'Fall Into', l2: 'the Sky', from: 0, to: 16 },
  { label: '02 · The Hills', l1: 'Follow', l2: 'the Light', from: 17, to: 20 },
  { label: '03 · The Villa', l1: 'Every Door', l2: 'Stands Open', from: 21, to: 27 },
  { label: '04 · The Shore', l1: 'Arrive at', l2: 'the Water', from: 28, to: 32 },
];
// water region per picture: [top, half-width, widening]
const WATER = { 0: [0.59, 1.0, 0.0], 1: [0.675, 1.0, 0.0], 2: [0.835, 1.0, 0.0], 5: [0.735, 0.24, 1.05] };

const N = FILES.length;
const url = (i, w) => `${BASE}${FILES[i]}&w=${w}&q=${Q[w]}`;
const wrap = i => ((i % N) + N) % N;
const ringOff = (i, k) => { let o = wrap(i - k); if (o > N / 2) o -= N; return o; };
const chapterOf = i => CHAPTERS.findIndex(c => i >= c.from && i <= c.to);

// ------------------------------------------------------------------ environment
const reduceMQ = matchMedia('(prefers-reduced-motion: reduce)');
let reduced = reduceMQ.matches;
reduceMQ.addEventListener?.('change', e => { reduced = e.matches; });
const isPhone = /Mobi|Android|iPhone|iPod/i.test(navigator.userAgent) ||
  (matchMedia('(pointer: coarse)').matches && Math.max(screen.width, screen.height) < 1000);

const canvas = document.getElementById('gl');
const gl = canvas.getContext('webgl2', { antialias: false, alpha: false, depth: false, stencil: false, premultipliedAlpha: false, powerPreference: 'high-performance', desynchronized: true });
if (!gl) {
  document.getElementById('loader').innerHTML = '<div class="loader-word">ROYAL CREST</div><p style="font-size:13px;opacity:.7">This experience needs WebGL 2.</p>';
  return;
}

let W = 1, H = 1, dpr = 1;
function resize() {
  dpr = Math.min(window.devicePixelRatio || 1, 2);
  const cw = innerWidth, ch = innerHeight;
  while (dpr > 0.5 && cw * dpr * ch * dpr > 9.5e6) dpr -= 0.25;
  W = Math.max(1, Math.round(cw * dpr));
  H = Math.max(1, Math.round(ch * dpr));
  canvas.width = W; canvas.height = H;
}
resize();
addEventListener('resize', () => { resize(); sharpSize = pickSharp(); });

function pickSharp() {
  if (W > 1100 && !isPhone) return 4096;
  if (W > 560) return 2048;
  return 1024;
}
let sharpSize = pickSharp();

// ------------------------------------------------------------------ shader
const VS = `#version 300 es
in vec2 aPos; void main(){ gl_Position = vec4(aPos,0.,1.); }`;

const FS = `#version 300 es
precision highp float;
uniform vec2 uRes; uniform float uS0; uniform float uF; uniform float uTime; uniform float uWaterOn;
uniform sampler2D uA0, uB0, uA1, uB1, uA2, uB2;
uniform vec4 uI0, uI1, uI2;       // sizeA, sizeB, fade, unused
uniform vec4 uW0, uW1, uW2;       // water: top, halfW, widen, on
out vec4 outColor;

vec3 tsample(sampler2D t, vec2 uv, float size, float sidePx){
  float ppt = sidePx / size;                       // screen px per texel
  float lod = max(log2(size / sidePx) - 0.5, 0.0);
  vec3 c = textureLod(t, uv, lod).rgb;
  float s = 1.4 * clamp((ppt - 0.7) / 1.3, 0.0, 1.0);
  if (s > 0.0) {
    float d = 1.0 / size;
    vec3 n1 = textureLod(t, uv + vec2(d, 0.), 0.).rgb;
    vec3 n2 = textureLod(t, uv - vec2(d, 0.), 0.).rgb;
    vec3 n3 = textureLod(t, uv + vec2(0., d), 0.).rgb;
    vec3 n4 = textureLod(t, uv - vec2(0., d), 0.).rgb;
    vec3 avg = (n1 + n2 + n3 + n4) * 0.25;
    vec3 mn = min(min(min(n1, n2), min(n3, n4)), c);
    vec3 mx = max(max(max(n1, n2), max(n3, n4)), c);
    c = clamp(c + s * (c - avg), mn, mx);
  }
  return c;
}

vec3 pic(sampler2D A, sampler2D B, vec4 info, vec4 water, vec2 p, float sidePx){
  vec2 uv = p + 0.5;                                  // y runs downward, row 0 = top
  float glint = 0.0;
  if (water.w > 0.5 && uWaterOn > 0.5) {
    float top = water.x;
    float hw = water.y + water.z * max(uv.y - top, 0.0);
    float inY = smoothstep(top, top + 0.012, uv.y);
    float inX = 1.0 - smoothstep(hw - 0.02, hw, abs(uv.x - 0.5));
    float m = max(abs(p.x), abs(p.y));
    float ring = smoothstep(0.25, 0.30, m) * (1.0 - smoothstep(0.45, 0.5, m));
    float w = inY * inX * ring;
    if (w > 0.0) {
      float depth = max(uv.y - top, 0.0) / max(1.0 - top, 0.05); // 0 at horizon, 1 near
      float fy = mix(1600.0, 520.0, depth);
      float r1 = sin(uv.y * fy + uTime * 1.3 + sin(uv.x * 23.0 + uTime * 0.35) * 2.2);
      float r2 = sin(uv.y * fy * 1.73 - uTime * 0.9 + uv.x * 57.0);
      float amp = 0.65 / sidePx;                      // fraction of a screen pixel
      uv.y += (r1 * 0.6 + r2 * 0.4) * amp * w;
      uv.x += r2 * 0.35 * amp * w;
      glint = pow(max(r1 * r2, 0.0), 10.0) * 0.035 * w;
    }
  }
  vec3 c = tsample(A, uv, info.x, sidePx);
  if (info.z < 1.0) c = mix(tsample(B, uv, info.y, sidePx), c, info.z);
  return c + glint * vec3(1.0, 0.86, 0.62);
}

float soft(float m, float e){            // 1 inside, eased fade over the outer e of the square
  if (m >= 0.5) return 0.0;
  if (m <= 0.5 - e) return 1.0;
  return 1.0 - smoothstep(0.5 - e, 0.5, m);
}

void main(){
  vec2 px = gl_FragCoord.xy - uRes * 0.5; px.y = -px.y;
  float side0 = uS0 * exp2(uF);
  vec2 p0 = px / side0, p1 = p0 * 2.0, p2 = p0 * 4.0;
  float m1 = max(abs(p1.x), abs(p1.y)), m2 = max(abs(p2.x), abs(p2.y));
  float e1 = 0.03 * (1.0 - smoothstep(0.72, 1.0, uF));
  float a1 = soft(m1, e1);
  float a2 = soft(m2, 0.03);
  vec3 col;
  if (a2 >= 1.0) col = pic(uA2, uB2, uI2, uW2, p2, side0 * 0.25);
  else {
    vec3 base;
    if (a1 >= 1.0) base = pic(uA1, uB1, uI1, uW1, p1, side0 * 0.5);
    else {
      base = pic(uA0, uB0, uI0, uW0, p0, side0);
      if (a1 > 0.0) base = mix(base, pic(uA1, uB1, uI1, uW1, p1, side0 * 0.5), a1);
    }
    col = a2 > 0.0 ? mix(base, pic(uA2, uB2, uI2, uW2, p2, side0 * 0.25), a2) : base;
  }
  outColor = vec4(col, 1.0);
}`;

function compile(type, src) {
  const s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s);
  if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s));
  return s;
}
const prog = gl.createProgram();
gl.attachShader(prog, compile(gl.VERTEX_SHADER, VS));
gl.attachShader(prog, compile(gl.FRAGMENT_SHADER, FS));
gl.bindAttribLocation(prog, 0, 'aPos');
gl.linkProgram(prog);
if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(prog));
gl.useProgram(prog);
const U = {};
['uRes', 'uS0', 'uF', 'uTime', 'uWaterOn', 'uA0', 'uB0', 'uA1', 'uB1', 'uA2', 'uB2', 'uI0', 'uI1', 'uI2', 'uW0', 'uW1', 'uW2']
  .forEach(n => U[n] = gl.getUniformLocation(prog, n));
['uA0', 'uB0', 'uA1', 'uB1', 'uA2', 'uB2'].forEach((n, i) => gl.uniform1i(U[n], i));

const vao = gl.createVertexArray(); gl.bindVertexArray(vao);
const vbo = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, vbo);
gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);

gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false);
gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false);
gl.pixelStorei(gl.UNPACK_ALIGNMENT, 4);

const levelsFor = s => Math.log2(s) + 1;
function makeTex(size) {
  const t = gl.createTexture();
  gl.bindTexture(gl.TEXTURE_2D, t);
  gl.texStorage2D(gl.TEXTURE_2D, levelsFor(size), gl.RGBA8, size, size);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
  return t;
}
const dummy = makeTex(1);
gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array([13, 20, 32, 255]));

// 4096 textures are never deleted: they are handed on to the next picture.
const pool4096 = [];
const take4096 = () => pool4096.pop() || makeTex(4096);
function freeTex(t, size) { if (size === 4096) pool4096.push(t); else gl.deleteTexture(t); }

const fbRead = gl.createFramebuffer(), fbDraw = gl.createFramebuffer();

// ------------------------------------------------------------------ per-picture state
// tex: { 512, 1024, sharp } each { t, size } ; show/prev: entries ; fade start time
const P = Array.from({ length: N }, () => ({ t512: null, t1024: null, sharp: null, show: null, prev: null, fade0: 0 }));
const FADE = 0.45;
let now = 0;

function bestOf(p) { return p.sharp || p.t1024 || p.t512; }
function onTexReady(i) {
  const p = P[i], best = bestOf(p);
  if (!p.show) { p.show = best; return; }
  if (best && best.size > p.show.size) { p.prev = p.show; p.show = best; p.fade0 = now; }
}
function onTexDropped(i) {
  const p = P[i], best = bestOf(p);
  if (p.prev && !isLive(p, p.prev)) p.prev = null;
  if (!p.show || !isLive(p, p.show)) { p.show = best; p.prev = null; }
}
const isLive = (p, e) => e === p.t512 || e === p.t1024 || e === p.sharp;

// ------------------------------------------------------------------ decode worker
// Fetch + decode + rasterise off the main thread; returns raw RGBA rows for strip uploads.
const WORKER_SRC = `
const ctl = new Map();
self.onmessage = async (e) => {
  const d = e.data;
  if (d.cancel) { const c = ctl.get(d.id); if (c) c.abort(); ctl.delete(d.id); return; }
  const ac = new AbortController(); ctl.set(d.id, ac);
  try {
    const res = await fetch(d.url, { signal: ac.signal, mode: 'cors' });
    if (!res.ok) throw new Error('HTTP ' + res.status);
    const blob = await res.blob();
    if (ac.signal.aborted) return;
    const bmp = await createImageBitmap(blob, { premultiplyAlpha: 'none', colorSpaceConversion: 'none' });
    if (ac.signal.aborted) { bmp.close(); return; }
    const oc = new OffscreenCanvas(d.size, d.size);
    const cx = oc.getContext('2d', { willReadFrequently: true });
    cx.imageSmoothingQuality = 'high';
    cx.drawImage(bmp, 0, 0, d.size, d.size); bmp.close();
    const px = cx.getImageData(0, 0, d.size, d.size).data;
    ctl.delete(d.id);
    self.postMessage({ id: d.id, buf: px.buffer }, [px.buffer]);
  } catch (err) { ctl.delete(d.id); self.postMessage({ id: d.id, error: String(err && err.message || err) }); }
};`;
const workerURL = URL.createObjectURL(new Blob([WORKER_SRC], { type: 'text/javascript' }));
const workers = [new Worker(workerURL), new Worker(workerURL)];
let jobSeq = 1, rr = 0;
const pending = new Map(); // id -> job
workers.forEach(w => w.onmessage = e => {
  const job = pending.get(e.data.id); if (!job) return;
  pending.delete(e.data.id);
  if (e.data.error) { job.failed = true; job.state = 'dead'; job.failAt = now; downloads.delete(job); failures.set(job.key, now); return; }
  job.pixels = new Uint8Array(e.data.buf);
  job.state = 'decoded';
  downloads.delete(job);
  uploads.push(job);
});
const failures = new Map(); // key -> time of failure (retry after 6 s)

const downloads = new Set();   // jobs fetching/decoding
const uploads = [];            // jobs decoded, waiting for / in GPU upload
const jobsByKey = new Map();   // `${i}:${size}` -> job

function startJob(i, size, kind) {
  const job = { id: jobSeq++, i, size, kind, key: `${i}:${size}`, state: 'loading', row: 0, band: 0, tex: null, pixels: null };
  pending.set(job.id, job); downloads.add(job); jobsByKey.set(job.key, job);
  workers[rr++ % workers.length].postMessage({ id: job.id, url: url(i, size), size });
  return job;
}
function cancelJob(job) {
  if (job.state === 'loading') {
    workers.forEach(w => w.postMessage({ cancel: true, id: job.id }));
    pending.delete(job.id); downloads.delete(job);
  }
  const ui = uploads.indexOf(job); if (ui >= 0) uploads.splice(ui, 1);
  if (job.tex) { freeTex(job.tex, job.size); job.tex = null; }
  if (job === active) active = null;
  job.pixels = null; job.state = 'dead';
  jobsByKey.delete(job.key);
}

// ------------------------------------------------------------------ GPU upload, budgeted per frame
let active = null;
let is60 = false;
function stripRows(size) { return size === 4096 ? 128 : size === 2048 ? 256 : 512; }

function uploadStep() {
  if (!active) {
    if (!uploads.length) return;
    // nearest picture first
    let bi = 0, bd = 1e9;
    for (let j = 0; j < uploads.length; j++) {
      const d = Math.abs(ringOff(uploads[j].i, curK));
      if (d < bd) { bd = d; bi = j; }
    }
    active = uploads.splice(bi, 1)[0];
    active.tex = active.size === 4096 ? take4096() : makeTex(active.size);
    active.state = 'strips';
  }
  const j = active, s = j.size;
  gl.bindTexture(gl.TEXTURE_2D, j.tex);
  if (j.state === 'strips') {
    const per = is60 ? 2 : 1;
    for (let n = 0; n < per && j.row < s; n++) {
      const rows = Math.min(stripRows(s), s - j.row);
      gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, j.row, s, rows, gl.RGBA, gl.UNSIGNED_BYTE, j.pixels, j.row * s * 4);
      j.row += rows;
    }
    if (j.row >= s) { j.pixels = null; j.state = s >= 2048 ? 'bands' : 'rest'; }
    return;
  }
  if (j.state === 'bands') {            // half-size level built in four bands
    const b = j.band, y0 = (s / 4) * b, y1 = (s / 4) * (b + 1);
    gl.bindFramebuffer(gl.READ_FRAMEBUFFER, fbRead);
    gl.framebufferTexture2D(gl.READ_FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, j.tex, 0);
    gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER, fbDraw);
    gl.framebufferTexture2D(gl.DRAW_FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, j.tex, 1);
    gl.blitFramebuffer(0, y0, s, y1, 0, y0 / 2, s / 2, y1 / 2, gl.COLOR_BUFFER_BIT, gl.LINEAR);
    gl.bindFramebuffer(gl.READ_FRAMEBUFFER, null);
    gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER, null);
    j.band++;
    if (j.band >= 4) j.state = 'rest2';
    return;
  }
  if (j.state === 'rest2') {            // remaining levels from level 1
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_BASE_LEVEL, 1);
    gl.generateMipmap(gl.TEXTURE_2D);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_BASE_LEVEL, 0);
  } else {                              // 'rest' (1024): all levels in one frame
    gl.generateMipmap(gl.TEXTURE_2D);
  }
  finishJob(j);
}
function finishJob(j) {
  active = null;
  jobsByKey.delete(j.key);
  j.state = 'done';
  const p = P[j.i], entry = { t: j.tex, size: j.size };
  if (j.kind === 'mid') { if (p.t1024) freeTex(p.t1024.t, 1024); p.t1024 = entry; }
  else { if (p.sharp) freeTex(p.sharp.t, p.sharp.size); p.sharp = entry; }
  onTexReady(j.i);
}

// ------------------------------------------------------------------ residency manager
let curK = 4, travel = 1;
function manage() {
  const k = curK, dir = travel;
  const sharpIsMid = sharpSize === 1024;
  const releaseSharp = sharpSize === 2048 ? 6 : 3;

  // release far textures
  for (let i = 0; i < N; i++) {
    const p = P[i], d = Math.abs(ringOff(i, k));
    if (p.sharp && d > releaseSharp) { freeTex(p.sharp.t, p.sharp.size); p.sharp = null; onTexDropped(i); }
    if (p.t1024 && d > 13) { gl.deleteTexture(p.t1024.t); p.t1024 = null; onTexDropped(i); }
  }
  // drop jobs that are no longer wanted
  for (const job of [...jobsByKey.values()]) {
    const o = ringOff(job.i, k) * dir, d = Math.abs(o);
    if (job.kind === 'sharp') {
      if ((job.state === 'loading' && o < -4) || d > releaseSharp || job.size !== sharpSize) cancelJob(job);
    } else if (d > 13) cancelJob(job);
  }

  // 1024 window: nine ahead, five behind, one download at a time, nearest first
  let midLoading = false;
  for (const job of downloads) if (job.kind === 'mid') { midLoading = true; break; }
  if (!midLoading) {
    const order = [0];
    for (let n = 1; n <= 9; n++) { order.push(n); if (n <= 5) order.push(-n); }
    for (const o of order) {
      const i = wrap(k + o * dir), p = P[i];
      if (p.t1024 || jobsByKey.has(`${i}:1024`) || recentFail(`${i}:1024`)) continue;
      if (p.sharp && p.sharp.size >= 1024) continue;
      startJob(i, 1024, 'mid'); break;
    }
  }

  // sharp set: on screen, three ahead, one behind; max three at once; not while racing
  if (!sharpIsMid && Math.abs(vel) <= 1.4) {
    let n = 0;
    for (const job of downloads) if (job.kind === 'sharp') n++;
    for (const o of [0, 1, 2, 3, -1]) {
      if (n >= 3) break;
      const i = wrap(k + o * dir), p = P[i], key = `${i}:${sharpSize}`;
      if ((p.sharp && p.sharp.size === sharpSize) || jobsByKey.has(key) || recentFail(key)) continue;
      startJob(i, sharpSize, 'sharp'); n++;
    }
  }
}
const recentFail = key => { const t = failures.get(key); return t !== undefined && now - t < 6; };

// ------------------------------------------------------------------ motion
const DRIFT = 0.085, VMAX = 3.2;
let T = 4.1, vel = reduced ? 0 : DRIFT, paused = false;
function push(dv) {
  vel = Math.max(-VMAX, Math.min(VMAX, vel + dv));
  if (dv !== 0) travel = Math.sign(dv);
  dismissHint();
}

addEventListener('wheel', e => {
  e.preventDefault();
  let dy = e.deltaY;
  if (e.deltaMode === 1) dy *= 16; else if (e.deltaMode === 2) dy *= innerHeight;
  push(Math.max(-240, Math.min(240, dy)) * 0.0022);
}, { passive: false });

let dragId = null, lastY = 0;
const interactive = el => el.closest('a, button, .card');
addEventListener('pointerdown', e => {
  if (interactive(e.target) || dragId !== null) return;
  dragId = e.pointerId; lastY = e.clientY;
  document.body.classList.add('dragging');
});
addEventListener('pointermove', e => {
  if (e.pointerId !== dragId) return;
  const dy = lastY - e.clientY; lastY = e.clientY;
  if (dy) push(dy * 0.008);
});
const endDrag = e => { if (e.pointerId !== dragId) return; dragId = null; document.body.classList.remove('dragging'); };
addEventListener('pointerup', endDrag);
addEventListener('pointercancel', endDrag);

addEventListener('keydown', e => {
  if (e.key === 'ArrowDown' || e.key === 'PageDown') { e.preventDefault(); push(0.9); }
  else if (e.key === 'ArrowUp' || e.key === 'PageUp') { e.preventDefault(); push(-0.9); }
  else if (e.key === ' ' || e.code === 'Space') { e.preventDefault(); paused = !paused; dismissHint(); }
});

// ------------------------------------------------------------------ interface
const $ = id => document.getElementById(id);
const el = {
  label: $('label'), chap: $('chapLabel'), ln1: $('ln1'), ln2: $('ln2'),
  thumb: $('nextThumb'), swap: $('nextSwap'), title: $('nextTitle'), line: $('nextLine'),
  alt: $('altNum'), dot: $('rulerDot'), hint: $('hint'), card: $('nextCard'),
};
el.card.addEventListener('click', () => push(1.5));
['click'].forEach(() => document.querySelectorAll('a[href="#"]').forEach(a => a.addEventListener('click', e => e.preventDefault())));

// ruler ticks
(() => {
  const box = $('rulerTicks'); let html = '';
  for (let m = 0; m <= 240; m += 10) {
    const pct = (m / 240) * 100, long = m % 60 === 0;
    html += `<span class="tick${long ? ' long' : ''}" style="bottom:${pct}%"></span>`;
    if (long) html += `<span class="tick-label" style="bottom:${pct}%;transform:translateY(50%)">${m} m</span>`;
  }
  box.innerHTML = html;
})();

// keep the hint off the cards on mid-width screens
function hintFit() {
  el.hint.style.visibility = '';
  const h = el.hint.getBoundingClientRect(), c = document.querySelector('.cards').getBoundingClientRect();
  if (h.width && h.right > c.left - 16) el.hint.style.visibility = 'hidden';
}
addEventListener('resize', hintFit);
document.fonts?.ready.then(hintFit); hintFit();

let hintGone = false;
function dismissHint() { if (hintGone) return; hintGone = true; el.hint.classList.add('gone'); }

// chapter headline: changes only with the chapter
let shownChapter = -1, chapterBusy = false, wantChapter = -1;
function setChapterInstant(c) {
  const ch = CHAPTERS[c]; shownChapter = c;
  el.chap.textContent = ch.label; el.ln1.textContent = ch.l1; el.ln2.textContent = ch.l2;
}
function changeChapter(c) {
  wantChapter = c;
  if (chapterBusy || c === shownChapter) return;
  chapterBusy = true;
  const lines = [el.ln1, el.ln2];
  lines.forEach(l => { l.classList.add('anim'); l.classList.add('up'); });
  el.label.classList.add('hide');
  setTimeout(() => {
    const target = wantChapter, ch = CHAPTERS[target];
    shownChapter = target;
    lines.forEach(l => { l.classList.remove('anim', 'up'); l.classList.add('down'); });
    el.chap.textContent = ch.label; el.ln1.textContent = ch.l1; el.ln2.textContent = ch.l2;
    void el.ln1.offsetWidth;
    lines.forEach(l => { l.classList.add('anim'); l.classList.remove('down'); });
    el.label.classList.remove('hide');
    setTimeout(() => {
      lines.forEach(l => l.classList.remove('anim'));
      chapterBusy = false;
      if (wantChapter !== shownChapter) changeChapter(wantChapter);
    }, 900);
  }, 820);
}

// next card
let shownNext = -1, swapTimer = 0;
function setNext(i, instant) {
  if (i === shownNext) return;
  shownNext = i;
  const apply = () => {
    el.title.textContent = CARDS[i][0]; el.line.textContent = CARDS[i][1];
    el.thumb.src = url(i, 512); el.thumb.alt = CARDS[i][0];
  };
  if (instant) { apply(); return; }
  clearTimeout(swapTimer);
  el.swap.classList.add('fade'); el.thumb.style.opacity = '0.35';
  swapTimer = setTimeout(() => { apply(); el.swap.classList.remove('fade'); el.thumb.style.opacity = ''; }, 200);
}

let altShown = null, altText = '';
const ease = x => x * x * (3 - 2 * x);
function heightAt(Tv) {
  const k = Math.floor(Tv), f = Tv - k;
  const a = CARDS[wrap(k)][2], b = CARDS[wrap(k + 1)][2];
  return a + (b - a) * ease(f);
}
// which picture fills most of the screen
function dominant(k, f) {
  const side = Math.max(W, H) * Math.pow(2, f - 1);
  const area = Math.min(side, W) * Math.min(side, H);
  return area > 0.5 * W * H ? k + 1 : k;
}

// ------------------------------------------------------------------ loader: 512 px of every picture
async function load512(i) {
  for (let attempt = 0; attempt < 4; attempt++) {
    try {
      const res = await fetch(url(i, 512), { mode: 'cors' });
      if (!res.ok) throw new Error(res.status);
      const bmp = await createImageBitmap(await res.blob(), { premultiplyAlpha: 'none', colorSpaceConversion: 'none' });
      const t = makeTex(512);
      gl.bindTexture(gl.TEXTURE_2D, t);
      if (bmp.width === 512 && bmp.height === 512) gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, gl.RGBA, gl.UNSIGNED_BYTE, bmp);
      else {
        const oc = new OffscreenCanvas(512, 512); oc.getContext('2d').drawImage(bmp, 0, 0, 512, 512);
        gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, gl.RGBA, gl.UNSIGNED_BYTE, oc);
      }
      bmp.close();
      gl.generateMipmap(gl.TEXTURE_2D);
      P[i].t512 = { t, size: 512 }; onTexReady(i);
      return;
    } catch (err) { await new Promise(r => setTimeout(r, 600 * (attempt + 1))); }
  }
}

let started = false;
async function boot() {
  const fill = $('loaderFill');
  let done = 0;
  const order = [...Array(N).keys()].sort((a, b) => Math.abs(ringOff(a, 4)) - Math.abs(ringOff(b, 4)));
  // a few at a time so the nearest arrive first
  const queue = order.slice();
  const runners = Array.from({ length: 6 }, async () => {
    while (queue.length) {
      const i = queue.shift();
      await load512(i);
      done++; fill.style.transform = `scaleX(${done / N})`;
    }
  });
  if (sharpSize === 4096) for (let n = 0; n < 5; n++) pool4096.push(makeTex(4096));
  await Promise.all(runners);
  try { await document.fonts.ready; } catch (e) {}
  const k = Math.floor(T);
  setChapterInstant(chapterOf(wrap(dominant(k, T - k))));
  setNext(wrap(dominant(k, T - k) + 1), true);
  started = true;
  $('loader').classList.add('out');
  setTimeout(() => document.body.classList.add('ready'), 650);
}

// ------------------------------------------------------------------ frame
let last = performance.now(), dtAvg = 1 / 60, frames = 0;
function bindSlot(slot, i) {
  const p = P[i];
  const show = p.show || { t: dummy, size: 1 };
  let fade = 1, prev = show;
  if (p.prev) {
    fade = Math.min(1, (now - p.fade0) / FADE);
    if (fade >= 1) p.prev = null; else prev = p.prev;
  }
  gl.activeTexture(gl.TEXTURE0 + slot * 2); gl.bindTexture(gl.TEXTURE_2D, show.t);
  gl.activeTexture(gl.TEXTURE0 + slot * 2 + 1); gl.bindTexture(gl.TEXTURE_2D, prev.t);
  gl.uniform4f(U['uI' + slot], show.size, prev.size, fade * fade * (3 - 2 * fade), 0);
  const w = WATER[i];
  if (w) gl.uniform4f(U['uW' + slot], w[0], w[1], w[2], 1); else gl.uniform4f(U['uW' + slot], 0, 0, 0, 0);
}

function frame(t) {
  requestAnimationFrame(frame);
  let dt = (t - last) / 1000; last = t;
  if (!(dt > 0)) dt = 0; if (dt > 0.1) dt = 0.1;
  now = t / 1000;
  if (dt > 0) { dtAvg += (dt - dtAvg) * 0.05; frames++; }
  is60 = frames > 30 && dtAvg > 0.0125;

  if (started) {
    // ease back to the drift (in the direction of the last real push)
    const target = (reduced || paused) ? 0 : DRIFT * travel;
    const rate = Math.abs(vel) > Math.abs(target) ? 1.6 : 0.8;
    vel = target + (vel - target) * Math.exp(-rate * dt);
    T += vel * dt;
  }
  const k = Math.floor(T), f = T - k;
  curK = wrap(k);
  if (Math.abs(vel) > 0.002) travel = travel; // travel direction only changes on real pushes

  manage();
  uploadStep();

  gl.bindFramebuffer(gl.FRAMEBUFFER, null);
  gl.viewport(0, 0, W, H);
  gl.useProgram(prog);
  gl.uniform2f(U.uRes, W, H);
  gl.uniform1f(U.uS0, Math.max(W, H));
  gl.uniform1f(U.uF, f);
  gl.uniform1f(U.uTime, now % 3600);
  gl.uniform1f(U.uWaterOn, reduced ? 0 : 1);
  bindSlot(0, wrap(k)); bindSlot(1, wrap(k + 1)); bindSlot(2, wrap(k + 2));
  gl.bindVertexArray(vao);
  gl.drawArrays(gl.TRIANGLES, 0, 3);

  if (started) {
    const d = wrap(dominant(k, f));
    changeChapter(chapterOf(d));
    setNext(wrap(d + 1));
    const h = heightAt(T);
    altShown = altShown === null ? h : altShown + (h - altShown) * (1 - Math.exp(-7 * dt));
    const txt = String(Math.round(altShown));
    if (txt !== altText) { altText = txt; el.alt.textContent = txt; }
    el.dot.style.bottom = `${Math.max(0, Math.min(1, altShown / 240)) * 100}%`;
  }
}
requestAnimationFrame(frame);
boot();

// small debug hook
window.__aeris = { get T() { return T; }, set T(v) { T = v; }, get vel() { return vel; }, P, pool4096, get sharpSize() { return sharpSize; }, uploads, downloads };
})();
