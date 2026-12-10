// Open sea seen from just above the surface. Waves follow deep-water dispersion
// (speed = sqrt(g / k)), so long swells roll slowly and short chop moves quickly.
// Pitch sets the wavelength: low tones = long, heavy swell; high tones = tight, busy chop.
import { shaderVisual } from './gl.js';

const FRAG = `
float L0, A0, LR;
vec2 SRC;

float waves(vec2 p, int count, float dist, out vec2 grad) {
  float h = 0.0;
  grad = vec2(0.0);
  float lam = L0, amp = A0;
  float pix = dist * 1.6 / uRes.y;           // world size of one pixel at this distance
  for (int i = 0; i < 9; i++) {
    if (i >= count) break;
    float fi = float(i);
    float ang = 0.35 + sin(fi * 2.4) * 1.05;   // mostly one wind direction, some spread
    vec2 d = vec2(cos(ang), sin(ang));
    float k = 6.2831853 / lam;
    float w = sqrt(9.81 * k);
    float ph = dot(p, d) * k - w * uS + fi * 1.7;
    float fade = clamp(lam / (pix * 7.0) - 1.0, 0.0, 1.0);   // drop waves too small to resolve
    float s = sin(ph);
    float e = exp(1.6 * (s - 1.0));                         // sharp crests, wide troughs
    h += amp * fade * (e - 0.35);
    grad += amp * fade * 1.6 * e * cos(ph) * k * d;
    lam *= 0.63; amp *= 0.52;
  }
  // sound rings: while a tone plays, ripples spread out from a point ahead of the viewer
  vec2 dv = p - SRC;
  float r = length(dv) + 1e-3;
  float kr = 6.2831853 / LR;
  float rph = r * kr - uS * sqrt(9.81 * kr) * 1.4;
  float ra = uA * LR * 0.075 * (0.55 + 0.45 * PULSE) * exp(-r * 0.045) * smoothstep(0.0, 2.5, r);
  float rfade = clamp(LR / (pix * 6.0) - 1.0, 0.0, 1.0);
  h += ra * rfade * sin(rph);
  grad += ra * rfade * cos(rph) * kr * dv / r;
  return h;
}

vec3 sky(vec3 rd, vec3 sun) {
  float y = max(rd.y, 0.0);
  vec3 c = mix(vec3(0.63, 0.73, 0.74), vec3(0.17, 0.31, 0.36), pow(y, 0.42));
  float sd = max(dot(rd, sun), 0.0);
  c += vec3(1.0, 0.93, 0.8) * (pow(sd, 10.0) * 0.18 + pow(sd, 90.0) * 0.25);
  return c;
}

void main() {
  vec2 uv = (gl_FragCoord.xy - 0.5 * uRes) / uRes.y;
  L0 = mix(18.0, 2.4, uC);
  A0 = L0 * 0.034 * (0.7 + 0.35 * uE) * (1.0 + uA * (0.25 + 0.35 * PULSE));   // swell breathes with the tone
  LR = mix(3.2, 0.7, uC);
  vec3 ro = vec3(uT * 0.4, 2.1 + L0 * 0.07, uT * 1.1);
  vec3 rd = camRay(uv, -0.12, 1.35);
  SRC = ro.xz + vec2(0.0, 13.0 + L0 * 0.3);
  vec3 sun = normalize(vec3(-0.25, 0.2, 1.0));
  vec3 col;
  if (rd.y > -0.002) {
    col = sky(rd, sun);
  } else {
    float hmax = A0 * 1.5 + uA * LR * 0.075;
    float t = max(0.1, (ro.y - hmax) / -rd.y);
    float tEnd = min((ro.y + hmax) / -rd.y, 600.0);
    float tp = t, tHit = -1.0;
    vec2 g;
    for (int i = 0; i < 96; i++) {
      vec3 p = ro + rd * t;
      if (p.y - waves(p.xz, 5, t, g) < 0.0) {
        float a = tp, b = t;
        for (int j = 0; j < 6; j++) {
          float m = 0.5 * (a + b);
          vec3 q = ro + rd * m;
          if (q.y - waves(q.xz, 5, m, g) < 0.0) b = m; else a = m;
        }
        tHit = 0.5 * (a + b);
        break;
      }
      tp = t;
      t = t * 1.048 + 0.022;
      if (t > tEnd) break;
    }
    if (tHit < 0.0) tHit = ro.y / -rd.y;
    vec3 p = ro + rd * tHit;
    float h = waves(p.xz, 9, tHit, g);
    vec3 n = normalize(vec3(-g.x, 1.0, -g.y));
    n = normalize(mix(n, vec3(0.0, 1.0, 0.0), smoothstep(30.0, 500.0, tHit) * 0.7));
    float cosi = max(dot(n, -rd), 0.0);
    float fres = 0.02 + 0.98 * pow(1.0 - cosi, 5.0);
    vec3 refl = sky(reflect(rd, n), sun);
    vec3 deep = vec3(0.035, 0.1, 0.12);
    float crest = clamp(h / max(A0, 1e-3) + 0.3, 0.0, 2.0);
    vec3 scatter = vec3(0.07, 0.22, 0.22) * pow(crest, 1.8) * (0.5 + 0.5 * max(dot(n, sun), 0.0));
    col = mix(deep + scatter, refl, fres);
    vec3 r = reflect(rd, n);
    col += vec3(1.0, 0.95, 0.85) * pow(max(dot(r, sun), 0.0), 420.0) * (1.4 + 0.8 * uA * PULSE);
    // a little foam where crests fold over
    float foam = smoothstep(1.15, 1.6, crest) * smoothstep(0.35, 0.8, length(g)) * (0.6 + 0.4 * noise(p.xz * 3.0 + uT));
    col = mix(col, vec3(0.78, 0.84, 0.84), foam * 0.35);
    // haze toward the horizon
    col = mix(col, sky(normalize(vec3(rd.x, 0.015, rd.z)), sun), 1.0 - exp(-tHit * 0.0055));
  }
  col = col * 1.04 - 0.01;
  gl_FragColor = vec4(clamp(col, 0.0, 1.0), 1.0);
}`;

export function createWater(canvas) {
  return shaderVisual(canvas, FRAG, { maxScale: 0.7, minScale: 0.33 });
}
