// Wind-rippled sand under a low sun. Ripples are asymmetric (gentle windward face,
// steeper lee face), fork where the phase drifts, and sit on slow dune undulations.
// Pitch sets ripple spacing: low tones = broad ridges, high tones = fine tight ripples.
// While a tone plays the ripples creep forward and the grains shimmer.
import { shaderVisual } from './gl.js';

const FRAG = `
float K;
vec2 SRC;

float ripple(vec2 p, out float r) {
  float t = uT;
  float dune = (fbm(p * 0.055 + vec2(0.0, t * 0.004)) - 0.5) * 1.4;
  vec2 w = vec2(fbm(p * 0.16 + 3.1 + t * 0.006), fbm(p * 0.16 - 7.4 - t * 0.005));
  float u = dot(p, normalize(vec2(0.42, 1.0))) + (w.x - 0.5) * 3.6 + (w.y - 0.5) * 1.4;
  float ph = u * K + uS * (0.08 + 0.35 * uE);            // ripples migrate downwind
  ph += (noise(p * 0.45) - 0.5) * 2.2;                 // forks and splits
  r = sin(ph + 0.7 * sin(ph));                         // asymmetric profile
  float amp = (0.85 / K) * (0.75 + 0.5 * noise(p * 0.21));
  amp *= 1.0 + uA * (0.15 + 0.3 * PULSE);               // ripples swell with the tone
  // vibration rings: the sound shakes the bed from the centre of view outward
  float d = length(p - SRC);
  float kr = K * 0.55;
  float ring = sin(d * kr - uS * 5.0) * exp(-d * 0.16) * smoothstep(0.0, 0.8, d);
  float stand = cos(d * kr * 1.7) * sin(uPh);          // standing wave: the bed breathes in place
  float vib = uA * (0.65 / K) * (ring * 0.8 + stand * 0.35 * exp(-d * 0.22));
  return dune + r * amp + vib;
}

void main() {
  vec2 uv = (gl_FragCoord.xy - 0.5 * uRes) / uRes.y;
  K = mix(3.6, 19.0, uC);
  vec3 ro = vec3(uT * 0.05, 6.5, uT * 0.035);
  vec3 rd = camRay(uv, -0.92, 1.5);
  SRC = ro.xz + vec2(0.0, 5.0);
  float t = ro.y / -rd.y;
  vec2 p = ro.xz + rd.xz * t;

  float r, r1, r2;
  float e = 0.012 + t * 0.0012;
  float h = ripple(p, r);
  float hx = ripple(p + vec2(e, 0.0), r1);
  float hz = ripple(p + vec2(0.0, e), r2);
  vec3 n = normalize(vec3(-(hx - h) / e, 1.0, -(hz - h) / e));

  // grain: fine, slightly animated speckle (grains jump a little while a tone plays)
  vec2 gp = p * 210.0;
  vec2 gn = vec2(noise(gp), noise(gp + 17.3)) - 0.5;
  // grains hop while a tone plays, hardest on the pulse
  vec2 jig = (vec2(noise(gp * 0.5 + uT * 11.0), noise(gp * 0.5 - uT * 11.0)) - 0.5) * (0.15 + uA * (0.9 + 0.9 * PULSE));
  n = normalize(n + vec3(gn.x + jig.x, 0.0, gn.y + jig.y) * 0.22 * smoothstep(14.0, 6.0, t));

  vec3 L = normalize(vec3(-0.62, 0.42, 0.66));
  float diff = clamp((dot(n, L) + 0.12) / 1.12, 0.0, 1.0);
  // self-shadowing: is the sand toward the sun higher than the sun ray?
  float sd = 0.16;
  float ra;
  float ahead = ripple(p + normalize(L.xz) * sd, ra);
  float rise = sd * L.y / length(L.xz);
  float shadow = 1.0 - 0.72 * smoothstep(0.0, 0.06, ahead - h - rise);

  vec3 albedo = vec3(0.93, 0.87, 0.77) * (0.93 + 0.1 * noise(p * 2.7) + 0.05 * (hash(floor(gp)) - 0.5));
  float ao = 0.8 + 0.2 * smoothstep(-1.0, 1.0, r);
  vec3 sunC = vec3(1.0, 0.94, 0.84);
  vec3 skyC = vec3(0.74, 0.72, 0.72);   // sky + light bounced off nearby sand
  vec3 col = albedo * (sunC * diff * shadow * 1.02 + skyC * 0.5 * ao);
  // sparkle of quartz grains
  // quartz sparkle, flickering as grains turn over
  float tw = hash(floor(gp * 0.7) + floor(uT * (2.0 + 10.0 * uA)));
  col += sunC * pow(tw, 60.0) * diff * shadow * (0.6 + 0.8 * uA);
  // gentle distance haze
  col = mix(col, vec3(0.86, 0.82, 0.76), smoothstep(8.0, 30.0, t) * 0.4);
  gl_FragColor = vec4(clamp(col, 0.0, 1.0), 1.0);
}`;

export function createSand(canvas) {
  return shaderVisual(canvas, FRAG, { maxScale: 0.85, minScale: 0.4 });
}
