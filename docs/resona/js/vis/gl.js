// Shared full-screen fragment-shader runner. Each realistic visual is one shader.
// Renders below native resolution and adapts the scale to keep the frame rate smooth.

const VERT = 'attribute vec2 p; void main(){ gl_Position = vec4(p, 0.0, 1.0); }';

export const HEADER = `
#ifdef GL_FRAGMENT_PRECISION_HIGH
precision highp float;
#else
precision mediump float;
#endif
uniform vec2 uRes;
uniform float uT, uC, uE, uHue;
uniform float uA, uPh, uS;   // sound activity 0..1, pulse phase (rad), sound-driven clock
#define PULSE (0.5 + 0.5 * sin(uPh))
const float PI = 3.14159265;
float hash(vec2 p) { p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
float noise(vec2 p) {
  vec2 i = floor(p), f = fract(p);
  vec2 u = f * f * (3.0 - 2.0 * f);
  return mix(mix(hash(i), hash(i + vec2(1.0, 0.0)), u.x), mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), u.x), u.y);
}
float fbm(vec2 p) {
  float s = 0.0, a = 0.5;
  for (int i = 0; i < 5; i++) { s += a * noise(p); p = mat2(1.6, 1.2, -1.2, 1.6) * p; a *= 0.5; }
  return s;
}
vec3 hsv(float h, float s, float v) {
  vec3 k = clamp(abs(mod(h * 6.0 + vec3(0.0, 4.0, 2.0), 6.0) - 3.0) - 1.0, 0.0, 1.0);
  return v * mix(vec3(1.0), k, s);
}
// camera ray: uv in [-aspect/2..aspect/2] x [-.5..5], pitch < 0 looks down
vec3 camRay(vec2 uv, float pitch, float focal) {
  vec3 rd = normalize(vec3(uv, focal));
  float c = cos(pitch), s = sin(pitch);
  return vec3(rd.x, rd.y * c + rd.z * s, -rd.y * s + rd.z * c);
}
`;

export function shaderVisual(canvas, body, { maxScale = 0.75, minScale = 0.35 } = {}) {
  const gl = canvas.getContext('webgl', { antialias: false, alpha: false, depth: false, stencil: false, powerPreference: 'high-performance' });
  if (!gl) return null;
  const prog = gl.createProgram();
  for (const [type, src] of [[gl.VERTEX_SHADER, VERT], [gl.FRAGMENT_SHADER, HEADER + body]]) {
    const s = gl.createShader(type);
    gl.shaderSource(s, src);
    gl.compileShader(s);
    if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) { console.error(gl.getShaderInfoLog(s)); return null; }
    gl.attachShader(prog, s);
  }
  gl.linkProgram(prog);
  if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) { console.error(gl.getProgramInfoLog(prog)); return null; }
  gl.useProgram(prog);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  const loc = gl.getAttribLocation(prog, 'p');
  gl.enableVertexAttribArray(loc);
  gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
  const u = {};
  for (const n of ['uRes', 'uT', 'uC', 'uE', 'uHue', 'uA', 'uPh', 'uS']) u[n] = gl.getUniformLocation(prog, n);

  let W = 1, H = 1, D = 1, scale = maxScale, acc = 0, n = 0;
  const size = () => {
    canvas.width = Math.max(1, Math.round(W * D * scale));
    canvas.height = Math.max(1, Math.round(H * D * scale));
    gl.viewport(0, 0, canvas.width, canvas.height);
  };

  return {
    resize(w, h, dpr) { W = w; H = h; D = Math.min(dpr, 2); size(); },
    frame(st) {
      // adaptive resolution: shrink when frames run long, grow back when there is headroom
      acc += st.dt; n++;
      if (n >= 40) {
        const avg = acc / n; acc = 0; n = 0;
        if (avg > 0.024 && scale > minScale) { scale = Math.max(minScale, scale * 0.8); size(); }
        else if (avg < 0.0175 && scale < maxScale) { scale = Math.min(maxScale, scale * 1.1); size(); }
      }
      gl.uniform2f(u.uRes, canvas.width, canvas.height);
      gl.uniform1f(u.uT, st.t);
      gl.uniform1f(u.uC, st.c);
      gl.uniform1f(u.uE, st.energy);
      gl.uniform1f(u.uHue, st.hue / 360);
      gl.uniform1f(u.uA, st.act ?? 0);
      gl.uniform1f(u.uPh, st.phase ?? 0);
      gl.uniform1f(u.uS, st.st ?? st.t);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    },
    destroy() { gl.getExtension('WEBGL_lose_context')?.loseContext(); },
  };
}
