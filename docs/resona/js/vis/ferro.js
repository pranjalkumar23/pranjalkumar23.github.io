// Ferrofluid in a magnetic field: the liquid rises into a hexagonal grid of glossy
// spikes (the Rosensweig instability). Pitch packs the spikes tighter; loudness raises
// them; a slow field wave rolls across. Studio softboxes plus a rim light in the
// frequency's colour light the black metal.
import { shaderVisual } from './gl.js';

const FRAG = `
float S;
vec2 SRC;

// nearest hex-cell offset (xy) and cell centre (zw)
vec4 hexCell(vec2 p) {
  const vec2 s = vec2(1.0, 1.7320508);
  vec4 hc = floor(vec4(p, p - vec2(0.5, 1.0)) / s.xyxy) + 0.5;
  vec4 h = vec4(p - hc.xy * s, p - (hc.zw + 0.5) * s);
  return dot(h.xy, h.xy) < dot(h.zw, h.zw) ? vec4(h.xy, hc.xy * s) : vec4(h.zw, (hc.zw + 0.5) * s);
}

float field(vec2 p) {
  vec2 q = p / S;
  vec4 c = hexCell(q);
  float id = hash(c.zw);
  // the field rolls out from the centre of view in rings, keyed to the tone
  float rd = length(c.zw * S - SRC);
  float ringW = sin(rd * 1.3 / S - uS * 2.6);
  // spikes sway at the tip while the tone plays
  vec2 sway = uA * 0.07 * vec2(sin(uS * 3.1 + id * 6.28 + rd), cos(uS * 2.7 + id * 4.0 - rd));
  vec2 lc = c.xy - sway * clamp(1.0 - length(c.xy) * 2.0, 0.0, 1.0);
  float d = length(lc) * 2.0;                       // 0 at the tip, 1 at the cell edge
  // silence: a low, rounded pool; sound: spikes stand up and breathe with the pulse
  float rise = mix(0.3, 1.0, uA) * (1.0 + uA * (0.22 * sin(uPh - rd * 0.5) + 0.12 * ringW));
  float wave = 0.85 + 0.15 * sin(dot(c.zw, vec2(0.55, 0.3)) - uT * 1.4);
  float pulse = 0.94 + 0.06 * sin(uT * 2.1 + id * 6.28);
  float hgt = S * (0.6 + 0.35 * uE) * 1.35 * rise * wave * pulse;
  float spike = pow(max(1.0 - d, 0.0), 3.1);   // concave, needle-like flanks
  float pool = (fbm(p * 0.18 + uT * 0.03) - 0.5) * 0.25;
  return pool + hgt * spike;
}

vec3 env(vec3 r) {
  vec3 c = vec3(0.02) + vec3(0.05) * max(r.y, 0.0);
  // overhead softbox and a long strip light
  c += vec3(1.25) * smoothstep(0.5, 0.82, r.y) * smoothstep(0.8, 0.2, abs(r.x));
  c += vec3(0.9) * smoothstep(0.9, 0.985, dot(r, normalize(vec3(-0.75, 0.3, 0.6))));
  c += vec3(0.35) * smoothstep(0.6, 0.95, dot(r, normalize(vec3(0.2, 0.25, 1.0))));
  // coloured rim light keyed to the frequency
  vec3 tint = hsv(uHue, 0.75, 1.0);
  c += tint * pow(max(dot(r, normalize(vec3(0.85, 0.12, -0.5))), 0.0), 6.0) * 0.9;
  c += tint * 0.06 * (0.5 + 0.5 * r.y);
  return c;
}

void main() {
  vec2 uv = (gl_FragCoord.xy - 0.5 * uRes) / uRes.y;
  S = mix(1.5, 0.38, uC);
  vec3 ro = vec3(uT * 0.12, 2.6, uT * 0.18);
  vec3 rd = camRay(uv, -0.58, 1.4);
  SRC = ro.xz + vec2(0.0, 4.0);
  float t = 0.2, hitT = -1.0;
  for (int i = 0; i < 110; i++) {
    vec3 p = ro + rd * t;
    float d = p.y - field(p.xz);
    if (d < 0.0015 * t) { hitT = t; break; }
    t += max(0.008, d * 0.32);
    if (t > 70.0) break;
  }
  vec3 col = vec3(0.0);
  if (hitT > 0.0) {
    vec3 p = ro + rd * hitT;
    float e = 0.004 + hitT * 0.001;
    float h = field(p.xz);
    vec3 n = normalize(vec3(h - field(p.xz + vec2(e, 0.0)), e, h - field(p.xz + vec2(0.0, e))));
    vec3 r = reflect(rd, n);
    float fres = 0.32 + 0.68 * pow(1.0 - max(dot(n, -rd), 0.0), 4.0);
    col = env(r) * fres;
    col += vec3(1.0) * pow(max(dot(r, normalize(vec3(-0.3, 0.9, 0.3))), 0.0), 220.0) * 1.2;
    col *= exp(-hitT * 0.045);
  }
  gl_FragColor = vec4(clamp(col, 0.0, 1.0), 1.0);
}`;

export function createFerro(canvas) {
  return shaderVisual(canvas, FRAG, { maxScale: 0.7, minScale: 0.33 });
}
