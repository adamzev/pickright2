// Block Dash: picking a world (his idea and his drawing, 2026-12-29). A world is a cube
// planet with its name on top and a big arrow on each side, to go to the next world.
// Tap the planet to land on it: Dashlandia opens the World map (blockdash-world.js).
//
// The cube and its lands are traced from his pencil drawing, then filled in with blocks.
// A world without a "go" isn't open yet.
//
// World 2 is his too: half of it is an ice cap, frozen by a "nus" (a sun backwards), which
// sends out cold the way a sun sends out heat. The people there made a magic barrier right
// through the planet, but it only protects one side.
window.BDPlanets = (BD) => {
  "use strict";
  const { Art, el, openMap } = BD;
  // lands on each side of the cube, as corners from 0 to 1. front: across, down.
  // top: across, away from you. side: away from you, down
  const WORLDS = [
    { key: "dash", name: "Dashlandia", go: openMap, lands: {
      front: [[[0,0],[0.56,0],[0.6,0.12],[0.5,0.26],[0.36,0.24],[0.34,0.47],[0,0.49]], [[0.08,0.76],[0.26,0.76],[0.26,1],[0.08,1]], [[0.39,0.4],[0.55,0.38],[0.6,0.5],[0.52,0.62],[0.4,0.58]],
        [[0.45,1],[0.45,0.8],[0.61,0.78],[0.64,0.62],[0.7,0.42],[1,0.42],[1,1]], [[0.73,0],[0.75,0.1],[0.9,0.2],[1,0.18],[1,0]]],
      top: [[[0,0],[0.56,0],[0.45,0.5],[0.3,0.55],[0.23,1],[0,1]], [[0.73,0],[0.7,0.4],[1,0.5],[1,0]]],
      side: [[[0,0],[0,0.18],[0.35,0.2],[0.5,0]], [[0,0.42],[0.3,0.5],[0.45,0.7],[1,0.9],[1,1],[0,1]], [[1,0.25],[0.6,0.28],[0.5,0.5],[1,0.58]]],
    } },
    { key: "nus", name: "World 2", nus: true, barrier: 0.31, // (he hasn't said its name yet)
      ice: {
        front: [[[0,0],[0.315,0],[0.3,0.14],[0.3,0.27],[0.26,0.4],[0.28,0.52],[0.24,0.58],[0.15,0.67],[0.11,0.82],[0.13,0.93],[0.2,1],[0,1]]],
        top: [[[0,0],[0.315,0],[0.26,0.3],[0.21,0.56],[0.14,0.83],[0.1,1],[0,1]]],
        side: [],
      },
      lands: {
        front: [[[0.2,0],[0.73,0],[0.66,0.07],[0.56,0.08],[0.5,0.2],[0.5,0.31],[0.2,0.31]], [[0.71,0.22],[0.8,0.2],[0.9,0.24],[0.9,0.44],[0.86,0.47],[0.71,0.46]],
          [[0.88,0.5],[1,0.48],[1,1],[0.65,1],[0.67,0.78],[0.88,0.75]]],
        top: [[[0.2,0],[0.73,0],[0.6,0.5],[0.45,0.7],[0.3,0.66],[0.24,0.8],[0.1,0.84]]],
        side: [[[0.66,0],[1,0],[1,1],[0,1],[0,0.6],[0.2,0.51],[0.35,0.41],[0.47,0.29],[0.6,0.15]]],
      } },
  ];
  const N = 20, D = 6, B = 16; // blocks across the front, blocks deep, a block in pixels
  const EDGE = 5, UNDER = 2; // blocks of space around the planet: at the sides and on top, and below
  let now = 0;
  const STEP = 1; // how big the steps on the slanted edges are, in pixels: he picked the smoothest, like a Minecraft block

  const inside = (pts, x, y) => {
    let yes = false;
    for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) {
      const [ax, ay] = pts[i], [bx, by] = pts[j];
      if ((ay > y) !== (by > y) && x < ((bx - ax) * (y - ay)) / (by - ay) + ax) yes = !yes;
    }
    return yes;
  };
  const chance = (x, y, n = 0) => { const v = Math.sin(x * 127.1 + y * 311.7 + n * 74.7) * 43758.5453; return v - Math.floor(v); };

  const drawCube = (w) => {
    const c = el("canvas");
    c.width = c.height = (N + D) * B;
    const g = c.getContext("2d");
    g.imageSmoothingEnabled = false;
    const on = (what, side, u, v) => !!w[what] && w[what][side].some((s) => inside(s, u, v));
    // the top and the side are drawn flat first, then slanted
    const flat = (w, h) => { const f = el("canvas"); f.width = w * B; f.height = h * B; const p = f.getContext("2d"); p.imageSmoothingEnabled = false; return p; };
    const top = flat(N, D), right = flat(D, N);
    const block = (g, side, u, v, x, y, shade, n) => {
      const px = x * B, py = y * B;
      if (on("ice", side, u, v)) { // white, with a bit of blue in it
        g.fillStyle = ["#ffffff", "#f3f9ff", "#e6f2fc"][Math.floor(chance(n, y, 3) * 3)]; g.fillRect(px, py, B, B);
        if (chance(n, y, 4) < 0.3) { g.fillStyle = "#c6e0f5"; g.fillRect(px + 4, py + 8, 6, 2); g.fillRect(px + 8, py + 6, 4, 2); }
      } else if (on("lands", side, u, v)) { // from above, so only the green top of his grass block
        const grass = Art.SPRITES.g;
        for (let k = 0; k < B; k += 2) g.drawImage(grass, 0, 0, grass.width, grass.height / 8, px, py + k, B, 2);
        if (chance(n, y, 2) < 0.4) { g.fillStyle = "rgba(20, 60, 10, 0.14)"; g.fillRect(px, py, B, B); }
      }
      else if (side !== "side" && u < (w.barrier || 0)) { // water the barrier doesn't protect: frozen, but still blue, with cracks (his idea)
        g.fillStyle = ["#86bfe8", "#7ab5e2", "#92c8ed"][Math.floor(chance(n, y, 5) * 3)]; g.fillRect(px, py, B, B);
        const k = chance(n, y, 6);
        if (k < 0.45) { g.fillStyle = "#d9f0ff"; g.fillRect(px + 2, py + 4, 4, 2); g.fillRect(px + 6, py + 6, 2, 4); g.fillRect(px + 8, py + 10, 6, 2); }
        else if (k > 0.8) { g.fillStyle = "#5f9fd2"; g.fillRect(px + 8, py + 2, 2, 6); g.fillRect(px + 4, py + 8, 4, 2); }
      }
      else {
        g.fillStyle = chance(n, y) < 0.5 ? "#2c62bd" : "#2a5db3"; g.fillRect(px, py, B, B);
        if (chance(n, y, 1) < 0.13) { g.fillStyle = "#6aa9ee"; g.fillRect(px + 2, py + 6, 6, 2); g.fillRect(px + 8, py + 8, 6, 2); }
      }
      if (shade) { g.fillStyle = shade; g.fillRect(px, py, B, B); }
    };
    const mid = (i, n) => (i + 0.5) / n;
    for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) block(g, "front", mid(x, N), mid(y, N), x, y + D, "", x);
    for (let d = 0; d < D; d++) for (let i = 0; i < N; i++) {
      block(top, "top", mid(i, N), mid(d, D), i, D - 1 - d, "rgba(255, 255, 255, 0.2)", i + 50);
      block(right, "side", mid(d, D), mid(i, N), d, i, "rgba(8, 10, 40, 0.42)", d + 90);
    }
    // slant them: each strip of the top moves along a step more than the one in front, and each strip of the side up a step more
    const step = STEP, deep = D * B, wide = N * B;
    for (let k = 0; k * step < deep; k++) {
      const y = deep - (k + 1) * step;
      g.drawImage(top.canvas, 0, y, wide, step, (k + 1) * step, y, wide, step);
      g.drawImage(right.canvas, k * step, 0, step, wide, wide + k * step, deep - k * step, step, wide);
    }
    return c;
  };

  // the planet in space, with what's around it
  const drawWorld = (w) => {
    const c = el("canvas"), X = EDGE * B, Y = EDGE * B, wide = N * B, deep = D * B, top = Y + deep, under = top + wide;
    c.width = (N + D + 2 * EDGE) * B; c.height = (N + D + EDGE + UNDER) * B;
    const g = c.getContext("2d");
    g.imageSmoothingEnabled = false;
    const shape = (color, ...pts) => { g.fillStyle = color; g.beginPath(); pts.forEach((p, i) => g[i ? "lineTo" : "moveTo"](...p)); g.fill(); };
    const at = X + Math.round((w.barrier || 0) * N) * B, up = 2.5 * B, down = 1.5 * B; // the barrier, and how far it sticks out
    if (w.nus) {
      const s = 5 * B, m = B; // his nus is square. Its cold spreads out from two corners, to the ends of the icy side
      shape("rgba(150, 215, 255, 0.16)", [m, m + s], [m + s, m], [at + deep, Y], [at, under], [X, under]);
      shape("rgba(190, 235, 255, 0.16)", [m + B, m + s], [m + s, m + B], [at + deep / 2, Y + deep / 2], [X, top + wide * 0.6]);
      for (let i = 0; i < 26; i++) { // bits of frost in it
        const k = 0.15 + 0.8 * chance(i, 1), a = chance(i, 2), x = m + s * (0.4 + a * 0.6) + k * (X + a * 5 * B - m - s * 0.5), y = m + s * (1 - a * 0.8) + k * (1 - a) * wide * 0.9;
        g.fillStyle = i % 2 ? "#ffffff" : "#bfe8ff"; g.fillRect(Math.round(x / 4) * 4, Math.round(y / 4) * 4, 4, 4);
      }
      for (const [r, color] of [[0, "#1d3f8f"], [B / 2, "#2f6fd0"], [B, "#5fb4ee"], [B * 1.5, "#a9e2ff"], [B * 2, "#eafaff"]]) { g.fillStyle = color; g.fillRect(m + r, m + r, s - 2 * r, s - 2 * r); }
    }
    const MAGIC = "rgba(190, 90, 255, 0.4)";
    if (w.barrier) shape(MAGIC, [at, under + down], [at + deep, under + down - deep], [at + deep, Y - up], [at, top - up]); // all of it: the planet covers most
    g.drawImage(drawCube(w), X, Y);
    if (w.barrier) {
      shape(MAGIC, [at, top], [at + deep, Y], [at + deep, Y - up], [at, top - up]); // the part standing on top is in front of the planet's top
      for (const [color, thick] of [["rgba(190, 90, 255, 0.45)", 12], ["#d58bff", 6], ["#ffffff", 2]]) { // where it cuts through the ground, glowing
        g.fillStyle = color; g.fillRect(at - thick / 2, top - up, thick, wide + up + down);
        for (let k = 0; k < deep; k += 1) g.fillRect(at + k - thick / 2, top - k - 1, thick, 1);
      }
      for (let i = 0; i < 16; i++) { // sparkles
        const y = top - up + chance(i, 7) * (wide + up + down), x = at + (chance(i, 8) - 0.5) * 40;
        g.fillStyle = i % 3 ? "#e9c2ff" : "#ffffff"; g.fillRect(Math.round(x / 4) * 4, Math.round(y / 4) * 4, 4, 4);
      }
    }
    return c;
  };

  // his arrow: a wide head and a long tail, with an outline. Made of squares
  const drawArrow = (left) => {
    const c = el("canvas"), W = 26, H = 20, S = 4;
    c.width = W * S; c.height = H * S;
    const g = c.getContext("2d");
    const on = (x, y) => { const m = Math.abs(y + 0.5 - H / 2); return x >= 1 && x < W - 1 && (x < 11 ? m < x - 0.5 : m < 4); };
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
      if (!on(x, y)) continue;
      const edge = !(on(x - 1, y) && on(x + 1, y) && on(x, y - 1) && on(x, y + 1));
      g.fillStyle = edge ? "#14141a" : y < H / 2 ? "#ffffff" : "#c9d3ea";
      g.fillRect((left ? x : W - 1 - x) * S, y * S, S, S);
    }
    return c;
  };

  const show = (root) => {
    const page = el("div", "panel planets");
    const name = el("h2"), row = el("div", "planet-row"), planet = el("button", "planet"), hint = el("p", "hint");
    name.setAttribute("aria-live", "polite");
    const fill = () => {
      const w = WORLDS[now];
      name.textContent = w.name;
      planet.replaceChildren(drawWorld(w));
      planet.disabled = !w.go;
      planet.setAttribute("aria-label", w.go ? "Go to " + w.name : "Not open yet");
      planet.onclick = w.go || null;
      hint.textContent = w.go ? "Tap the planet to go there" : "Not open yet";
    };
    const arrow = (step, label) => {
      const b = el("button", "planet-arrow");
      b.setAttribute("aria-label", label);
      b.append(drawArrow(step < 0));
      b.onclick = () => { now = (now + step + WORLDS.length) % WORLDS.length; fill(); };
      return b;
    };
    const before = arrow(-1, "World before"), after = arrow(1, "Next world");
    page.addEventListener("keydown", (e) => {
      const b = { ArrowLeft: before, ArrowRight: after }[e.key];
      if (b) { e.preventDefault(); b.click(); }
    });
    row.append(before, planet, after);
    page.append(name, row, hint);
    fill();
    root.append(page);
  };
  return { show };
};
