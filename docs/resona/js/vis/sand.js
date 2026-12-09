// Chladni plate: grains jump where the plate vibrates and settle on its still (nodal) lines.

// (n, m) mode shapes ordered by how "high" they ring (n² + m²).
const MODES = [];
for (let n = 1; n <= 12; n++) for (let m = n + 1; m <= 13; m++) if ((n + m) % 2 === 1 || m - n > 1) MODES.push([n, m]);
MODES.sort((a, b) => a[0] ** 2 + a[1] ** 2 - (b[0] ** 2 + b[1] ** 2));
const USABLE = MODES.slice(0, 34);

export function createSand(canvas) {
  const ctx = canvas.getContext('2d');
  const N = matchMedia('(max-width: 820px)').matches ? 11000 : 22000;
  const px = new Float32Array(N);
  const py = new Float32Array(N);
  const tone = new Uint8Array(N);
  for (let i = 0; i < N; i++) {
    px[i] = Math.random();
    py[i] = Math.random();
    tone[i] = Math.random() * 3;
  }
  let W = 0, H = 0, S = 0, ox = 0, oy = 0, img, buf, bg, dot = 1;
  let mode = USABLE[0];

  // Plate background computed in JS (no canvas readback, so it is cheap to redo as the hue drifts).
  function hsl(h, sat, l) {
    const a = sat * Math.min(l, 1 - l);
    const f = (n) => { const k = (n + h / 30) % 12; return l - a * Math.max(-1, Math.min(k - 3, 9 - k, 1)); };
    return [f(0) * 255, f(8) * 255, f(4) * 255];
  }
  function plateBg(hue) {
    if (!bg || bg.length !== S * S) bg = new Uint32Array(S * S);
    const c0 = hsl(hue, 0.1, 0.15), c1 = hsl(hue, 0.08, 0.09), c2 = hsl(hue, 0.1, 0.13);
    const steps = 256, lut = new Uint32Array(steps);
    for (let i = 0; i < steps; i++) {
      const t = i / (steps - 1);
      const [A, B, u] = t < 0.5 ? [c0, c1, t * 2] : [c1, c2, (t - 0.5) * 2];
      const r = A[0] + (B[0] - A[0]) * u, g = A[1] + (B[1] - A[1]) * u, bl = A[2] + (B[2] - A[2]) * u;
      lut[i] = (255 << 24) | (bl << 16) | (g << 8) | r;
    }
    const inv = (steps - 1) / (2 * (S - 1));
    for (let y = 0; y < S; y++) {
      const row = y * S;
      for (let x = 0; x < S; x++) bg[row + x] = lut[((x + y) * inv) | 0];
    }
    // hairline frame + centre bolt, blended toward white at 12%
    const edge = Math.max(1, Math.round(S * 0.004));
    const lift = (o) => {
      const v = bg[o];
      const r = v & 255, g = (v >> 8) & 255, bl = (v >> 16) & 255;
      bg[o] = (255 << 24) | ((bl + (255 - bl) * 0.12) << 16) | ((g + (255 - g) * 0.12) << 8) | (r + (255 - r) * 0.12);
    };
    for (let i = 0; i < S; i++) for (let e = 1; e <= edge; e++) { lift(e * S + i); lift((S - 1 - e) * S + i); lift(i * S + e); lift(i * S + S - 1 - e); }
    const R = S * 0.012, cx = S / 2;
    for (let y = Math.floor(cx - R); y <= cx + R; y++) for (let x = Math.floor(cx - R); x <= cx + R; x++) if ((x - cx) ** 2 + (y - cx) ** 2 <= R * R) lift(y * S + x);
  }
  let bgHue = -1;

  const colors = [0xff9fd8f0, 0xff7fc0e0, 0xffb8ecff]; // ABGR: warm sand tones

  return {
    resize(w, h, dpr) {
      const d = Math.min(dpr, 2);
      W = canvas.width = Math.round(w * d);
      H = canvas.height = Math.round(h * d);
      S = Math.max(4, Math.round(Math.min(W, H) * 0.76));
      ox = Math.round((W - S) / 2);
      oy = Math.round((H - S) / 2);
      img = ctx.createImageData(S, S);
      buf = new Uint32Array(img.data.buffer);
      dot = d >= 1.5 ? 2 : 1;
      bgHue = -1;
    },
    frame(st) {
      const hueQ = Math.round(st.hue / 10) * 10;
      if (hueQ !== bgHue) { plateBg(hueQ); bgHue = hueQ; }
      mode = USABLE[Math.min(USABLE.length - 1, Math.round(st.c * (USABLE.length - 1)))];
      const [n, m] = mode;
      const PI = Math.PI;
      const nP = n * PI, mP = m * PI;
      const shake = 0.034 * (0.5 + st.energy);
      const pull = 0.008 / ((n * n + m * m) * 0.5);
      const fizz = 0.0012 * st.energy; // grains keep shimmering on the lines

      for (let i = 0; i < N; i++) {
        let x = px[i], y = py[i];
        const cnx = Math.cos(nP * x), cmx = Math.cos(mP * x);
        const cny = Math.cos(nP * y), cmy = Math.cos(mP * y);
        const v = cnx * cmy - cmx * cny;
        const a = Math.abs(v);
        // gradient of v² to drift toward the nodes
        const gx = -nP * Math.sin(nP * x) * cmy + mP * Math.sin(mP * x) * cny;
        const gy = -mP * cnx * Math.sin(mP * y) + nP * cmx * Math.sin(nP * y);
        x += (Math.random() - 0.5) * (shake * a + fizz) - pull * v * gx;
        y += (Math.random() - 0.5) * (shake * a + fizz) - pull * v * gy;
        if (x < 0) x = -x; else if (x > 1) x = 2 - x;
        if (y < 0) y = -y; else if (y > 1) y = 2 - y;
        px[i] = x; py[i] = y;
      }

      buf.set(bg);
      const lim = S - dot;
      for (let i = 0; i < N; i++) {
        const X = (px[i] * lim) | 0, Y = (py[i] * lim) | 0;
        const c = colors[tone[i]];
        let o = Y * S + X;
        buf[o] = c;
        if (dot === 2) { buf[o + 1] = c; buf[o + S] = c; buf[o + S + 1] = c; }
      }
      ctx.fillStyle = `hsl(${st.hue},40%,3%)`;
      ctx.fillRect(0, 0, W, H);
      // soft shadow under the plate
      ctx.fillStyle = 'rgba(0,0,0,.5)';
      ctx.fillRect(ox + S * 0.02, oy + S * 0.03, S, S);
      ctx.putImageData(img, ox, oy);
    },
  };
}
