// The Winter background, for the icy start of The Warm Up (Adam, 2027-01-01):
// a pale sky, snowy hills with pine trees, and slow falling snow.
window.BDWinter = (() => {
  "use strict";
  const { round, max, ceil, sin } = Math;
  const draw = (ctx, W, H, scroll, ts, t, rise = 0) => {
    const ground = H - ts * 3, down = rise * 0.6;
    const g = ctx.createLinearGradient(0, 0, 0, H);
    g.addColorStop(0, "#8fb6dc");
    g.addColorStop(0.75, "#dcecf8");
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, W, H);
    const loop = (base, rate, span, pad) => (((base - scroll * rate) % span) + span) % span - pad;
    const box = (x, y, w, h) => ctx.fillRect(round(x), round(y), ceil(w), ceil(h));

    // flat clouds
    for (let i = 0; i < 6; i++) {
      const span = W + ts * 10, x = loop(i * span / 6 + t * 4, 0.08, span, ts * 7), y = ts * (0.6 + (i * 5 % 7) * 0.5) + down * 0.4;
      ctx.fillStyle = "#c9dcee"; box(x, y + ts * 0.5, ts * 4, ts * 0.45);
      ctx.fillStyle = "#f4f9fd"; box(x + ts * 0.4, y, ts * 2.8, ts * 0.6);
    }
    // two rows of stepped hills, white on top, pines on the near ones
    for (const [rate, u, rock, snow, tall, pines] of [[0.12, ts * 0.8, "#9db9d3", "#cfe0ef", 7, false], [0.25, ts * 0.55, "#b4cce0", "#eef6fc", 5, true]]) {
      const wide = u * 14, span = ceil((W + wide * 2) / wide) * wide, floorY = ground + down + ts * 0.9;
      for (let i = 0; i < round(span / wide); i++) {
        const x = loop(i * wide, rate, span, wide), n = tall - (i * 3) % 3;
        for (let k = 0; k < n; k++) {
          ctx.fillStyle = k >= n - 2 ? snow : rock;
          box(x + k * u, floorY - (k + 1) * u, wide - k * u * 2, u);
        }
        if (!pines) continue;
        for (const at of [0.5, 12.2]) {
          const px = x + at * u, h = u * (3.4 + (i % 2));
          ctx.fillStyle = "#6f8ea6"; box(px + u * 0.8, floorY - h * 0.3, u * 0.4, h * 0.3);
          for (let k = 0; k < 3; k++) {
            ctx.fillStyle = "#5f8f95"; box(px + k * u * 0.3, floorY - h * (0.45 + k * 0.22), u * (2 - k * 0.6), h * 0.22);
            ctx.fillStyle = "#eef6fc"; box(px + k * u * 0.3, floorY - h * (0.45 + k * 0.22), u * (2 - k * 0.6), h * 0.07);
          }
        }
      }
      ctx.fillStyle = snow;
      box(0, floorY, W, H);
    }
    // snow
    ctx.fillStyle = "rgba(255, 255, 255, 0.85)";
    const dot = max(2, round(ts / 14));
    for (let i = 0; i < round(W / ts * 2.2); i++) {
      const y = ((i * 131.3 + t * ts * (0.8 + (i % 3) * 0.3)) % (H + ts)) - ts * 0.5;
      const x = loop(i * 83.7 + sin(t * 0.7 + i) * ts * 0.3, 0.25 + (i % 3) * 0.1, W + ts * 2, ts);
      ctx.fillRect(round(x), round(y), dot + (i % 2), dot + (i % 2));
    }
  };
  return { draw };
})();
