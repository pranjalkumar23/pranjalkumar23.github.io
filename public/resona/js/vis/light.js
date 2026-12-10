// Sunlight through rippling shallow water onto a sandy floor. The bright web of light
// (caustics) is computed from how the rippled surface focuses rays: where neighbouring
// rays converge the floor brightens. Pitch sets the ripple size, so the light web
// tightens as the tone rises; loudness makes the surface livelier.
import { shaderVisual } from './gl.js';

const FRAG = `
float LAM;
vec2 SRC;

vec2 surfGrad(vec2 p) {
  vec2 g = vec2(0.0);
  float lam = LAM, amp = 0.05;
  for (int i = 0; i < 5; i++) {
    float fi = float(i);
    float ang = fi * 2.1 + 0.4;
    vec2 d = vec2(cos(ang), sin(ang));
    float k = 6.2831853 / lam;
    float w = sqrt(9.81 * k) * 0.35;
    float ph = dot(p, d) * k - w * uS * (0.7 + 0.4 * uE) + fi * 1.3;
    g += amp * k * cos(ph) * d;
    lam *= 0.72; amp *= 0.62;
  }
  g *= 0.82 + 0.12 * uE + uA * (0.1 + 0.18 * PULSE);   // calm when silent, lively with sound
  // rings radiating from the centre of view, as if the tone were sounding under the water
  vec2 dv = p - SRC;
  float r = length(dv) + 1e-3;
  float kr = 6.2831853 / (LAM * 0.8);
  float ra = uA * 0.07 * (0.6 + 0.4 * PULSE) * exp(-r * 0.12) * smoothstep(0.0, 0.6, r);
  g += ra * kr * cos(r * kr - uS * sqrt(9.81 * kr) * 0.5) * dv / r;
  return g;
}

float caustic(vec2 p, float depth) {
  float e = 0.02;
  vec2 o  = p + surfGrad(p) * depth;
  vec2 ox = p + vec2(e, 0.0) + surfGrad(p + vec2(e, 0.0)) * depth;
  vec2 oz = p + vec2(0.0, e) + surfGrad(p + vec2(0.0, e)) * depth;
  vec2 a = (ox - o) / e, b = (oz - o) / e;
  float area = abs(a.x * b.y - a.y * b.x);
  return 1.0 / max(area, 0.08);
}

void main() {
  vec2 uv = (gl_FragCoord.xy - 0.5 * uRes) / uRes.y;
  LAM = mix(3.2, 0.55, uC);
  vec3 ro = vec3(uT * 0.06, 5.0, uT * 0.04);
  vec3 rd = camRay(uv, -1.18, 1.35);
  SRC = ro.xz + vec2(0.0, 2.1);
  float t = ro.y / -rd.y;
  vec2 p = ro.xz + rd.xz * t;

  // light web, with a touch of colour split like real caustics
  // longer ripples focus light further down; scale depth so the web stays crisp at low pitch
  float depth = 0.9 * pow(max(LAM / 1.3, 1.0), 2.0);
  float cr = caustic(p + vec2(0.004, 0.0), depth);
  float cg = caustic(p, depth);
  float cb = caustic(p - vec2(0.004, 0.0), depth);
  vec3 caus = pow(vec3(cr, cg, cb), vec3(2.4)) * 0.1;   // thin bright lines

  // sandy floor with soft ripples
  float floorH = sin(dot(p, vec2(0.3, 1.0)) * 4.0 + (fbm(p * 0.4) - 0.5) * 6.0);
  vec3 sandC = vec3(0.86, 0.82, 0.7) * (0.9 + 0.08 * floorH + 0.08 * (noise(p * 3.0) - 0.5));
  vec3 waterTint = vec3(0.62, 0.9, 0.9);
  vec3 col = sandC * waterTint * (0.66 + caus);
  // depth falloff to deeper blue at the edges of view
  col = mix(col, vec3(0.12, 0.5, 0.58), smoothstep(5.5, 16.0, t) * 0.6);
  // glints on the surface
  vec2 g = surfGrad(p * 1.0);
  vec3 n = normalize(vec3(-g.x, 1.0, -g.y));
  vec3 sun = normalize(vec3(-0.3, 0.9, 0.35));
  col += vec3(1.0, 0.97, 0.9) * pow(max(dot(reflect(rd, n), sun), 0.0), 900.0) * 1.5;
  gl_FragColor = vec4(clamp(col, 0.0, 1.0), 1.0);
}`;

export function createLight(canvas) {
  return shaderVisual(canvas, FRAG, { maxScale: 0.8, minScale: 0.4 });
}
