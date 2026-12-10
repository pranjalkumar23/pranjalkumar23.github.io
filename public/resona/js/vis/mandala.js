// Particle mandala: petal count, ring count and rotation follow the frequency.

export function createMandala(canvas) {
  const ctx = canvas.getContext('2d');
  let W = 0, H = 0, d = 1;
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
      ctx.fillStyle = `hsla(${st.hue},50%,3%,0.22)`;
      ctx.fillRect(0, 0, W, H);
      ctx.globalCompositeOperation = 'lighter';

      const cx = W / 2, cy = H / 2;
      const R = Math.max(W, H) * 0.56;   // fills the whole screen
      const petals = 3 + Math.round(st.c * 21);
      const rings = 3 + Math.round(st.c * 5);
      const breath = 0.5 + 0.5 * Math.sin(st.t * (Math.PI * 2 / 8)); // 8 s breath
      const t = st.t;

      for (let j = 0; j < rings; j++) {
        const f = (j + 1) / rings;
        const rj = R * (0.12 + 0.88 * f) * (0.94 + 0.06 * breath);
        const p = j % 2 ? petals : petals * 2;
        const pts = Math.min(1600, p * 22);
        const dir = j % 2 ? 1 : -1;
        const rot = t * 0.05 * dir * (1 + j * 0.25);
        const depth = (0.1 + 0.08 * st.energy) * (1 - f * 0.4);
        const hue = (st.hue + j * 14) % 360;
        const size = (1 + 1.6 * (1 - f)) * d;
        ctx.fillStyle = `hsla(${hue},85%,${55 + 15 * breath}%,0.55)`;
        for (let i = 0; i < pts; i++) {
          const th = (i / pts) * Math.PI * 2 + rot;
          const wave = Math.sin(p * th + t * 0.6 * dir);
          const r = rj * (1 + depth * wave);
          const s = size * (0.6 + 0.6 * (wave * 0.5 + 0.5));
          ctx.fillRect(cx + Math.cos(th) * r - s / 2, cy + Math.sin(th) * r - s / 2, s, s);
        }
      }

      // central rose curve r = cos(kθ)
      const k = Math.max(2, Math.round(petals / 3));
      ctx.strokeStyle = `hsla(${(st.hue + 30) % 360},90%,70%,0.35)`;
      ctx.lineWidth = 1.2 * d;
      ctx.beginPath();
      const rr = R * 0.16 * (0.9 + 0.2 * breath);
      for (let i = 0; i <= 720; i++) {
        const th = (i / 720) * Math.PI * 2;
        const r = rr * Math.cos(k * th + t * 0.1);
        const x = cx + Math.cos(th + t * 0.03) * r, y = cy + Math.sin(th + t * 0.03) * r;
        i ? ctx.lineTo(x, y) : ctx.moveTo(x, y);
      }
      ctx.stroke();
      const g = ctx.createRadialGradient(cx, cy, 0, cx, cy, R * 0.1);
      g.addColorStop(0, `hsla(${st.hue},90%,85%,${0.35 + 0.25 * breath})`);
      g.addColorStop(1, 'transparent');
      ctx.fillStyle = g;
      ctx.fillRect(cx - R * 0.1, cy - R * 0.1, R * 0.2, R * 0.2);
    },
  };
}
