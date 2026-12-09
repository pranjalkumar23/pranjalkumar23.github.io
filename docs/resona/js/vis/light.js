// Oscilloscope Lissajous figure. Pitch picks the frequency ratio of the two axes;
// in binaural mode the figure slowly rolls with the left/right difference.

const RATIOS = [[1, 1], [1, 2], [2, 3], [3, 4], [3, 5], [4, 5], [5, 6], [5, 8], [6, 7], [7, 8], [7, 9], [8, 9], [9, 10], [11, 12], [12, 13]];

export function createLight(canvas) {
  const ctx = canvas.getContext('2d');
  let W = 0, H = 0, d = 1, phase = 0;

  return {
    resize(w, h, dpr) {
      d = Math.min(dpr, 2);
      W = canvas.width = Math.round(w * d);
      H = canvas.height = Math.round(h * d);
      ctx.fillStyle = '#000';
      ctx.fillRect(0, 0, W, H);
    },
    frame(st) {
      ctx.globalCompositeOperation = 'source-over';
      ctx.fillStyle = `hsla(${st.hue},45%,2%,0.18)`;
      ctx.fillRect(0, 0, W, H);

      const cx = W / 2, cy = H / 2;
      const A = Math.min(W, H) * 0.36;

      // graticule
      ctx.strokeStyle = `hsla(${st.hue},40%,60%,0.05)`;
      ctx.lineWidth = d;
      ctx.beginPath();
      for (let i = -4; i <= 4; i++) {
        ctx.moveTo(cx + (i * A) / 4, cy - A * 1.1);
        ctx.lineTo(cx + (i * A) / 4, cy + A * 1.1);
        ctx.moveTo(cx - A * 1.1, cy + (i * A) / 4);
        ctx.lineTo(cx + A * 1.1, cy + (i * A) / 4);
      }
      ctx.stroke();

      const [a, b] = RATIOS[Math.min(RATIOS.length - 1, Math.round(st.c * (RATIOS.length - 1)))];
      // phase roll: binaural beats roll it (slowed, never strobing); otherwise a gentle drift
      const roll = st.beat ? 0.12 + Math.min(st.beat, 40) * 0.012 : 0.1;
      phase += roll * st.dt;
      const amp = A * (0.85 + 0.15 * st.energy);

      ctx.globalCompositeOperation = 'lighter';
      const pass = (width, alpha, light) => {
        ctx.strokeStyle = `hsla(${st.hue},90%,${light}%,${alpha})`;
        ctx.lineWidth = width * d;
        ctx.beginPath();
        const steps = 1400;
        for (let i = 0; i <= steps; i++) {
          const u = (i / steps) * Math.PI * 2;
          const x = cx + Math.sin(a * u + phase) * amp;
          const y = cy + Math.sin(b * u) * amp;
          i ? ctx.lineTo(x, y) : ctx.moveTo(x, y);
        }
        ctx.stroke();
      };
      pass(9, 0.05, 55);
      pass(4, 0.12, 60);
      pass(1.4, 0.7, 80);
    },
  };
}
