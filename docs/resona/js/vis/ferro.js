// Ferrofluid seen from above: a glossy liquid-metal crown whose spikes multiply with pitch.

export function createFerro(canvas) {
  const ctx = canvas.getContext('2d');
  let W = 0, H = 0;

  function crown(cx, cy, R, spikes, height, sharp, rot) {
    ctx.beginPath();
    const steps = 900;
    for (let i = 0; i <= steps; i++) {
      const th = (i / steps) * Math.PI * 2;
      const s = Math.pow(0.5 + 0.5 * Math.cos(spikes * (th + rot)), sharp);
      const r = R * (1 + height * s);
      const x = cx + Math.cos(th) * r, y = cy + Math.sin(th) * r;
      i ? ctx.lineTo(x, y) : ctx.moveTo(x, y);
    }
    ctx.closePath();
  }

  return {
    resize(w, h, dpr) {
      const d = Math.min(dpr, 2);
      W = canvas.width = Math.round(w * d);
      H = canvas.height = Math.round(h * d);
    },
    frame(st) {
      const cx = W / 2, cy = H / 2;
      const M = Math.min(W, H);
      const bg = ctx.createRadialGradient(cx, cy, M * 0.1, cx, cy, M * 0.8);
      bg.addColorStop(0, `hsl(${st.hue},30%,13%)`);
      bg.addColorStop(1, `hsl(${st.hue},40%,3%)`);
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, W, H);

      const t = st.t;
      const breath = 0.5 + 0.5 * Math.sin(t * 0.8);
      const spikes = 7 + Math.round(st.c * 38);
      const height = 0.18 + 0.22 * st.energy + 0.05 * breath;
      const sharp = 5 + st.c * 10;
      const R = M * 0.2;
      const layers = [
        { R: R, s: spikes, h: height, rot: t * 0.04 },
        { R: R * 0.68, s: Math.max(5, Math.round(spikes * 0.66)), h: height * 0.8, rot: -t * 0.05 + 0.1 },
        { R: R * 0.4, s: Math.max(4, Math.round(spikes * 0.4)), h: height * 0.6, rot: t * 0.07 },
      ];

      // tinted glow pool beneath
      const pool = ctx.createRadialGradient(cx, cy, R * 0.8, cx, cy, R * 2.3);
      pool.addColorStop(0, `hsla(${st.hue},80%,55%,${0.25 + 0.15 * st.energy})`);
      pool.addColorStop(1, 'transparent');
      ctx.fillStyle = pool;
      ctx.fillRect(0, 0, W, H);

      layers.forEach((L, idx) => {
        // body
        crown(cx, cy, L.R, L.s, L.h, sharp, L.rot);
        const body = ctx.createRadialGradient(cx - L.R * 0.3, cy - L.R * 0.35, L.R * 0.05, cx, cy, L.R * (1 + L.h));
        body.addColorStop(0, idx === 2 ? '#3a3d44' : '#24262c');
        body.addColorStop(0.6, '#0b0c0f');
        body.addColorStop(1, '#020203');
        ctx.fillStyle = body;
        ctx.shadowColor = 'rgba(0,0,0,.8)';
        ctx.shadowBlur = M * 0.03;
        ctx.fill();
        ctx.shadowBlur = 0;
        // metallic rim light
        const rim = ctx.createLinearGradient(cx - L.R * 1.4, cy - L.R * 1.4, cx + L.R * 1.4, cy + L.R * 1.4);
        rim.addColorStop(0, 'rgba(255,255,255,.75)');
        rim.addColorStop(0.45, `hsla(${st.hue},70%,70%,.25)`);
        rim.addColorStop(1, `hsla(${st.hue},90%,60%,.55)`);
        ctx.strokeStyle = rim;
        ctx.lineWidth = Math.max(1, M * 0.0025);
        ctx.stroke();
      });

      // specular highlight
      const sx = cx - R * 0.18, sy = cy - R * 0.2;
      const spec = ctx.createRadialGradient(sx, sy, 0, sx, sy, R * 0.22);
      spec.addColorStop(0, 'rgba(255,255,255,.55)');
      spec.addColorStop(1, 'rgba(255,255,255,0)');
      ctx.fillStyle = spec;
      ctx.beginPath();
      ctx.ellipse(sx, sy, R * 0.22, R * 0.14, -0.6, 0, Math.PI * 2);
      ctx.fill();
    },
  };
}
