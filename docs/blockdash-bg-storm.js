// The Storm background (Adam's picture for "Storm coming", 2026-12-31, made simpler
// to match the game): dark clouds, rain, and old ruins far away in the mist.
// The lightning is small, slow and far off, so it isn't a flash, and with Special
// effects on low there isn't any.
window.BDStorm = (() => {
  "use strict";
  const { round, floor, max, sin, PI } = Math;
  // far ruins, in squares: [what, wide, tall]
  const RUINS = [["arch", 7, 8], ["rubble", 6, 2], ["pillar", 2, 9], ["pillar", 2, 6], ["bridge", 16, 7], ["rubble", 5, 3], ["window", 8, 11], ["pillar", 2, 4], ["arch", 6, 6], ["rubble", 8, 3]];
  const ruin = (ctx, what, x, y, w, h, u) => {
    const r = (a, b, c, d) => ctx.fillRect(round(x + a * u), round(y - (b + d) * u), round(c * u), round(d * u));
    if (what === "pillar") { r(0, 0, w, h); r(-0.5, h - 1, w + 1, 1); r(-0.5, 0, w + 1, 1); }
    else if (what === "rubble") { r(0, 0, w, 1); r(1, 1, w - 3, 1); if (h > 2) r(2, 2, w - 5, 1); }
    else if (what === "bridge") { for (let a = 0; a < w; a += 5) r(a, 0, 1.5, h); r(-0.5, h - 2, w + 1, 2); r(2, h, 3, 1); r(9, h, 2, 1); for (let a = 1.5; a < w - 1; a += 5) { r(a, h - 3, 0.8, 1); r(a + 2.7, h - 3, 0.8, 1); } }
    else { // arch and window: two legs, a round top, and broken off on one side
      r(0, 0, 1.6, h - 1); r(w - 1.6, 0, 1.6, h); r(1, h - 2, w - 2, 1.4); r(1.6, h - 3, 0.9, 1); r(w - 2.5, h - 3, 0.9, 1);
      if (what === "window") { r(w / 2 - 0.3, 0, 0.6, h - 2); r(0, 0, w, 2); r(w - 3, h, 2, 1); }
    }
  };
  // one of the clouds: flat slabs, like the game's other clouds
  const cloud = (ctx, x, y, s, top, low) => {
    const r = (a, b, c, d) => ctx.fillRect(round(x + a * s), round(y + b * s), round(c * s), round(d * s));
    ctx.fillStyle = low;
    r(0, 2, 13, 1.4); r(2, 3.4, 7, 0.7);
    ctx.fillStyle = top;
    r(1, 1, 10, 1.2); r(3, 0, 5, 1.1); r(6.5, 0.5, 3, 0.8);
  };
  const BOLT = [[0, 0], [-1, 2], [1, 3], [-0.5, 5], [0.8, 6], [-0.4, 9]];

  const draw = (ctx, W, H, scroll, ts, t, rise = 0) => {
    const ground = H - ts * 3, down = rise * 0.6;
    const g = ctx.createLinearGradient(0, 0, 0, H);
    g.addColorStop(0, "#16233f");
    g.addColorStop(0.55, "#2b4a78");
    g.addColorStop(1, "#47699a");
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, W, H);
    const loop = (base, rate, span, pad) => (((base - scroll * rate) % span) + span) % span - pad;

    // far lightning: fades up and away over a second and a half
    if (!window.BDEffects?.calm()) {
      const EVERY = 9, n = floor(t / EVERY), into = t - n * EVERY - 4;
      if (into > 0 && into < 1.5) {
        const x = W * (0.2 + ((n * 37) % 60) / 100), u = ts * 0.5;
        ctx.globalAlpha = 0.5 * sin(into / 1.5 * PI);
        ctx.fillStyle = "#a9c8f0";
        for (let i = 1; i < BOLT.length; i++) {
          const [ax, ay] = BOLT[i - 1], [bx, by] = BOLT[i], steps = 8;
          for (let k = 0; k < steps; k++) ctx.fillRect(round(x + (ax + (bx - ax) * k / steps) * u), round(H * 0.3 + down + (ay + (by - ay) * k / steps) * u), max(3, round(ts / 10)), max(4, round(ts / 4.5)));
        }
        ctx.globalAlpha = 1;
      }
    }

    // ruins: two rows of them, the far one paler
    for (const [rate, u, color, seed, lift] of [[0.12, ts / 3.4, "#34527c", 3, 0.5], [0.25, ts / 2.5, "#24406a", 0, 0]]) {
      ctx.fillStyle = color;
      const gap = u * 24, span = Math.ceil((W + gap * 2) / gap) * gap, many = round(span / gap);
      for (let i = 0; i < many; i++) {
        const [what, w, h] = RUINS[(i * 3 + seed) % RUINS.length];
        ruin(ctx, what, loop(i * gap, rate, span, gap), ground + down + ts * (1 - lift), w, h, u);
      }
      ctx.fillRect(0, round(ground + down + ts * (1 - lift)), W, H);
    }

    // clouds: a dark roof of them, and some lower
    const span = W + ts * 10;
    for (let i = 0; i < 9; i++) cloud(ctx, loop(i * span / 9 + t * 5, 0.06, span, ts * 8), (i % 3) * ts * 0.35 - ts * 0.9 + down * 0.5, ts * 0.52, i % 2 ? "#1d2b49" : "#223253", "#141f38");
    for (let i = 0; i < 4; i++) cloud(ctx, loop(i * span / 4 + 170 + t * 8, 0.16, span, ts * 8), ts * (1.9 + (i * 7 % 4) * 0.5) + down * 0.7, ts * 0.3, "#456089", "#324b73");

    // rain, blown along by the wind
    ctx.fillStyle = "rgba(190, 215, 245, 0.34)";
    const many = round(W / ts * 3.2), rw = W + ts * 2, drop = max(2, round(ts / 18));
    for (let i = 0; i < many; i++) {
      const fast = 7 + (i % 4), y = ((i * 149.7 + t * ts * fast) % (H + ts)) - ts * 0.5;
      const x = loop(i * 97.3 - y * 0.35, 0.3 + (i % 3) * 0.1, rw, ts);
      for (let k = 0; k < 3; k++) ctx.fillRect(round(x - k * drop), round(y + k * drop * 2.4), drop, round(drop * 2.4));
    }
  };
  return { draw };
})();
