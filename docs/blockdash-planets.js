// Block Dash: picking a world (his idea and his drawing, 2026-12-29). A world is a cube
// planet with its name on top and a big arrow on each side, to go to the next world.
// Tap the planet to land on it: Dashlandia opens the World map (blockdash-world.js).
//
// The cube and its lands are traced from his pencil drawing, then filled in with blocks.
// A world that isn't open yet is a stone cube called "???", like the stone lands on the map.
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
    { key: "", name: "???" }, // the next one: he hasn't said what it is yet
  ];
  const N = 20, D = 6, B = 16; // blocks across the front, blocks deep, a block in pixels
  let now = 0;
  // How chunky the slanted edges are: the size of each step, in pixels. A whole block is the
  // chunkiest; tiny steps look like a Minecraft block. He's choosing with a slider, which only
  // shows on this computer, or with ?chunky in the address.
  const STEPS = [16, 8, 4, 2, 1], CHUNKY = "blockdash_planet_chunky";
  const choosing = /^(localhost|127\.0\.0\.1)$/.test(location.hostname) || new URLSearchParams(location.search).has("chunky");
  let chunky = 0;
  if (choosing) try { chunky = Math.max(0, Math.min(STEPS.length - 1, Math.round(+localStorage.getItem(CHUNKY)) || 0)); } catch (e) { /* the usual */ }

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
    const land = (side, u, v) => !!w.lands && w.lands[side].some((s) => inside(s, u, v));
    // the top and the side are drawn flat first, then slanted
    const flat = (w, h) => { const f = el("canvas"); f.width = w * B; f.height = h * B; const p = f.getContext("2d"); p.imageSmoothingEnabled = false; return p; };
    const top = flat(N, D), right = flat(D, N);
    const block = (g, side, u, v, x, y, shade, n) => {
      const px = x * B, py = y * B;
      if (!w.lands) g.drawImage(Art.SPRITES.s, px, py, B, B);
      else if (land(side, u, v)) { // from above, so only the green top of his grass block
        const grass = Art.SPRITES.g;
        for (let k = 0; k < B; k += 2) g.drawImage(grass, 0, 0, grass.width, grass.height / 8, px, py + k, B, 2);
        if (chance(n, y, 2) < 0.4) { g.fillStyle = "rgba(20, 60, 10, 0.14)"; g.fillRect(px, py, B, B); }
      }
      else {
        g.fillStyle = chance(n, y) < 0.5 ? "#2c62bd" : "#2a5db3"; g.fillRect(px, py, B, B);
        if (chance(n, y, 1) < 0.13) { g.fillStyle = "#6aa9ee"; g.fillRect(px + 2, py + 6, 6, 2); g.fillRect(px + 8, py + 8, 6, 2); }
      }
      if (!w.lands) { g.fillStyle = "rgba(16, 18, 34, 0.5)"; g.fillRect(px, py, B, B); }
      if (shade) { g.fillStyle = shade; g.fillRect(px, py, B, B); }
    };
    const mid = (i, n) => (i + 0.5) / n;
    for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) block(g, "front", mid(x, N), mid(y, N), x, y + D, "", x);
    for (let d = 0; d < D; d++) for (let i = 0; i < N; i++) {
      block(top, "top", mid(i, N), mid(d, D), i, D - 1 - d, "rgba(255, 255, 255, 0.2)", i + 50);
      block(right, "side", mid(d, D), mid(i, N), d, i, "rgba(8, 10, 40, 0.42)", d + 90);
    }
    // slant them: each strip of the top moves along a step more than the one in front, and each strip of the side up a step more
    const step = STEPS[chunky], deep = D * B, wide = N * B;
    for (let k = 0; k * step < deep; k++) {
      const y = deep - (k + 1) * step;
      g.drawImage(top.canvas, 0, y, wide, step, (k + 1) * step, y, wide, step);
      g.drawImage(right.canvas, k * step, 0, step, wide, wide + k * step, deep - k * step, step, wide);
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
      planet.replaceChildren(drawCube(w));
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
      if (e.target.tagName === "INPUT") return; // the slider
      const b = { ArrowLeft: before, ArrowRight: after }[e.key];
      if (b) { e.preventDefault(); b.click(); }
    });
    row.append(before, planet, after);
    page.append(name, row, hint);
    if (choosing) {
      const pick = el("label", "chunky-pick"), slider = el("input");
      Object.assign(slider, { type: "range", min: 0, max: STEPS.length - 1, step: 1, value: chunky });
      slider.setAttribute("aria-label", "How chunky the planet's edges are");
      slider.oninput = () => {
        chunky = +slider.value;
        try { localStorage.setItem(CHUNKY, chunky); } catch (e) { /* just for now, then */ }
        planet.replaceChildren(drawCube(WORLDS[now]));
      };
      pick.append(el("span", null, "Chunky"), slider, el("span", null, "Smooth"));
      page.append(pick);
    }
    fill();
    root.append(page);
  };
  return { show };
};
