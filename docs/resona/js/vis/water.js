// Faraday standing waves on a lit dish of water (WebGL fragment shader).
// Frequency → wave symmetry (2-fold squares → hexagons → quasi-crystals) and wavelength.

const VERT = `attribute vec2 p; void main(){ gl_Position = vec4(p,0.,1.); }`;

const FRAG = `
precision highp float;
uniform vec2 uRes;
uniform float uT, uN, uK, uAmp, uHue;
const float PI = 3.14159265;

vec3 hsv(float h, float s, float v){
  vec3 k = clamp(abs(mod(h*6.+vec3(0.,4.,2.),6.)-3.)-1.,0.,1.);
  return v*mix(vec3(1.),k,s);
}

// x = height, yz = gradient
vec3 field(vec2 p, float n, float k, float t){
  vec3 acc = vec3(0.);
  for(int i=0;i<12;i++){
    if(float(i) >= n) break;
    float a = PI*float(i)/n;
    vec2 d = vec2(cos(a), sin(a));
    float ph = k*dot(p,d) + t*0.35*sin(float(i)*1.7+0.5);
    acc.x += cos(ph);
    acc.yz += -k*d*sin(ph);
  }
  return acc/n;
}

void main(){
  vec2 uv = (gl_FragCoord.xy - 0.5*uRes) / (0.5*min(uRes.x,uRes.y));
  float R = 0.86;
  float r = length(uv);
  vec3 bg = hsv(uHue/360., .45, .035) + vec3(.012);

  // dish rim
  float rim = smoothstep(0.035,0.0,abs(r-R-0.012));
  if(r > R){
    vec3 col = bg * (1.0 - smoothstep(R, R+0.6, r)*0.6);
    col += rim * vec3(.5,.52,.56) * (0.5 + 0.5*uv.y);
    float shade = smoothstep(R+0.09, R+0.01, r);
    col += shade*0.05;
    gl_FragColor = vec4(col,1.);
    return;
  }

  vec2 p = uv * 1.0;
  float n0 = floor(uN), f = smoothstep(0.,1.,fract(uN));
  vec3 A = field(p, n0, uK, uT);
  vec3 B = field(p, n0+1., uK, uT);
  vec3 h = mix(A, B, f);

  // ripples bouncing off the rim
  float kr = uK*1.02;
  float rw = 0.22;
  h.x += rw*cos(kr*r - uT*0.6);
  h.yz += rw*(-kr*sin(kr*r - uT*0.6))*(uv/max(r,1e-3));

  float edge = smoothstep(R, R-0.12, r);
  float breathe = 0.75 + 0.25*sin(uT*0.7);
  float amp = uAmp * breathe * edge;
  vec2 slope = h.yz * amp * (0.55/uK);
  vec3 nrm = normalize(vec3(-slope, 1.));

  vec3 V = vec3(0.,0.,1.);
  vec3 Rf = reflect(-V, nrm);

  // ring light reflection + soft key light, like a studio cymatics shot
  float ring = exp(-pow((length(Rf.xy)-0.32)/0.07, 2.));
  vec3 L = normalize(vec3(-0.45, 0.55, 1.0));
  float spec = pow(max(dot(Rf, L), 0.), 90.);
  float fres = pow(1.0 - nrm.z, 1.5);

  vec3 tint = hsv(uHue/360., .55, 1.);
  vec3 water = hsv(uHue/360., .6, .05);
  vec3 col = water;
  col += ring * mix(vec3(1.), tint, 0.35) * 0.95;
  col += spec * vec3(1.) * 0.7;
  col += fres * tint * 0.5;
  col += h.x * amp * tint * 0.05;

  // inner shadow at the wall
  col *= 0.55 + 0.45*smoothstep(R, R-0.08, r);
  col += rim * vec3(.6);
  gl_FragColor = vec4(col, 1.);
}`;

export function createWater(canvas) {
  const gl = canvas.getContext('webgl', { antialias: false, premultipliedAlpha: false });
  if (!gl) return null;
  const prog = gl.createProgram();
  for (const [type, src] of [[gl.VERTEX_SHADER, VERT], [gl.FRAGMENT_SHADER, FRAG]]) {
    const s = gl.createShader(type);
    gl.shaderSource(s, src);
    gl.compileShader(s);
    if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) console.error(gl.getShaderInfoLog(s));
    gl.attachShader(prog, s);
  }
  gl.linkProgram(prog);
  gl.useProgram(prog);
  const buf = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, buf);
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  const loc = gl.getAttribLocation(prog, 'p');
  gl.enableVertexAttribArray(loc);
  gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
  const u = {};
  for (const n of ['uRes', 'uT', 'uN', 'uK', 'uAmp', 'uHue']) u[n] = gl.getUniformLocation(prog, n);

  return {
    gl: true,
    resize(w, h, dpr) {
      const d = Math.min(dpr, 1.5);
      canvas.width = Math.round(w * d);
      canvas.height = Math.round(h * d);
      gl.viewport(0, 0, canvas.width, canvas.height);
    },
    frame(st) {
      gl.uniform2f(u.uRes, canvas.width, canvas.height);
      gl.uniform1f(u.uT, st.t);
      gl.uniform1f(u.uN, 2 + st.c * 8.5);
      gl.uniform1f(u.uK, 9 + st.c * 46);
      gl.uniform1f(u.uAmp, 0.45 + st.energy * 0.9);
      gl.uniform1f(u.uHue, st.hue);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    },
  };
}
