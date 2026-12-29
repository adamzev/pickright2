// Capes: the prizes for finishing a world (his idea and his three designs,
// 2026-12-29), and the red one from Code 0's epic level. Only looks. You win all
// three with your first world, and pick one on the Me page.
//
//   Light Year cape:  a shooting star
//   Dash World cape:  the world in 3D, turning: a cube, as this is a block game (his fix)
//   Explorer cape:    a fancy compass and map pattern, all in squares
//
// (Drawn by code until he draws them in the Art Studio.)
window.BDCapes = (() => {
  "use strict";
  const KEY = "blockdash_capes_v1"; // { got: [keys], worn: a key, or null for none }
  const RED = "blockdash_cape_v1", RED_ON = "blockdash_cape_on"; // the red cape's, from before there were more
  const W = 28, H = 36; // a cape, hanging flat, in its own pixels
  const KINDS = [
    { key: "lightyear", name: "Light Year cape", main: "#23307a", dark: "#121a4a", clasp: "#ffe98a" },
    { key: "dashworld", name: "Dash World cape", main: "#2c62bd", dark: "#0d1330", clasp: "#7fe08a" },
    { key: "explorer", name: "Explorer cape", main: "#1f6a5c", dark: "#123f3a", clasp: "#ffd54a" },
  ];
  const RED_KIND = { key: "red", name: "Red cape", main: "#d1402f", dark: "#a8291f", clasp: "#ffd54a" };
  const get = (k) => { try { return localStorage.getItem(k); } catch (e) { return null; } };
  const load = () => {
    let s = null;
    try { s = JSON.parse(get(KEY)); } catch (e) { /* start over */ }
    return { got: KINDS.map((k) => k.key).filter((k) => s && Array.isArray(s.got) && s.got.includes(k)), worn: s ? s.worn : null };
  };
  const save = (s) => { try { localStorage.setItem(KEY, JSON.stringify(s)); } catch (e) { /* not saved */ } };
  const mine = () => [...(get(RED) === "1" ? [RED_KIND] : []), ...KINDS.filter((k) => load().got.includes(k.key))];
  // the one you're wearing: { key, name, main, dark, clasp }, or null
  const worn = () => {
    const s = load(), k = KINDS.find((c) => c.key === s.worn && s.got.includes(c.key));
    return k || (get(RED) === "1" && get(RED_ON) !== "0" ? RED_KIND : null);
  };
  const wear = (key) => {
    const s = load();
    save({ ...s, worn: KINDS.some((k) => k.key === key) ? key : null });
    try { localStorage.setItem(RED_ON, key === "red" ? "1" : "0"); } catch (e) { /* not saved */ }
  };
  // Win all three. True the first time; you put the first one on if you had none
  const win = () => {
    const s = load();
    if (s.got.length === KINDS.length) return false;
    const none = !worn();
    save({ got: KINDS.map((k) => k.key), worn: none ? KINDS[0].key : s.worn });
    return true;
  };

  // ---- the pictures ----
  const rnd = (n) => { const v = Math.sin(n * 127.1 + 311.7) * 43758.5453; return v - Math.floor(v); };
  const edge = (px, a, b) => { // a border all the way round
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
      const d = Math.min(x, W - 1 - x, y, H - 1 - y);
      if (d === 0) px(x, y, a); else if (d === 1 && b) px(x, y, b);
    }
  };
  const PAINT = {
    red(px) {
      for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) px(x, y, x % 9 > 6 ? "#a8291f" : "#d1402f");
    },
    lightyear(px, t) {
      for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) px(x, y, ["#121a4a", "#1a2460", "#23307a", "#38308a"][Math.min(3, Math.floor((y + (x % 2)) / 9.3))]);
      for (let i = 0; i < 26; i++) { // little stars
        const on = rnd(i + 70) > 0.25 || Math.floor(t * 2 + i) % 3;
        if (on) px(2 + Math.floor(rnd(i) * (W - 4)), 2 + Math.floor(rnd(i + 40) * (H - 4)), i % 4 ? "#8d9bea" : "#ffffff");
      }
      // the shooting star comes down across it, with its tail behind
      const at = (t * 0.45) % 1.5, k = Math.min(1, at), hx = 24 - k * 16, hy = 5 + k * 22;
      const TAIL = ["#fff6c2", "#ffe98a", "#ffc04d", "#ff8a5c", "#d65ca8", "#8a5ce0", "#4a50c0"];
      if (at < 1.15) for (let i = 26; i >= 0; i--) {
        const c = TAIL[Math.min(6, Math.floor(i / 3.8))], x = Math.round(hx + i * 0.59), y = Math.round(hy - i * 0.81);
        for (let w = 0; w < (i < 9 ? 3 : i < 17 ? 2 : 1); w++) px(x + w - 1, y, c);
      }
      if (at < 1.15) for (let j = -3; j <= 3; j++) for (let i = -3; i <= 3; i++) if (Math.abs(i) * Math.abs(j) < 2 && Math.abs(i) + Math.abs(j) < 4) px(Math.round(hx) + i, Math.round(hy) + j, "#ffffff");
      edge(px, "#ffe98a", "#5a4aa8");
    },
    dashworld(px, t) {
      for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) px(x, y, "#0d1330");
      for (let i = 0; i < 20; i++) px(2 + Math.floor(rnd(i + 9) * (W - 4)), 2 + Math.floor(rnd(i + 90) * (H - 4)), "#7f8cc8");
      cube(px, W / 2 - 0.5, H / 2 - 0.5, 7.5, t * 0.5, [-0.62, -0.62, 0.48], (side, u, v) => LAND(side, Math.floor(u * 7), Math.floor(v * 7)));
      edge(px, "#7fe08a", "#2c62bd");
    },
    explorer(px) {
      const GOLD = "#ffd54a", PALE = "#fff0b0", DEEP = "#123f3a", cx = 13.5, cy = 17.5;
      for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
        // a woven ground of little diamonds
        const v = (Math.abs((x % 6) - 2.5) + Math.abs((y % 6) - 2.5));
        px(x, y, v < 1.5 ? "#2f8a75" : v < 3 ? "#1f6a5c" : "#1a5a4f");
      }
      for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { // square map frames, one of them dashed
        const d = Math.max(Math.abs(x - cx), Math.abs(y - cy)), a = x + y;
        if (d === 9.5 || (d === 10.5 && Math.abs(Math.abs(x - cx) - Math.abs(y - cy)) < 2)) px(x, y, GOLD); // (with a stud on each corner)
        else if (d < 9.5) px(x, y, d === 7.5 && a % 4 < 2 ? "#c79a2e" : DEEP);
      }
      for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { // the compass: four long points and four short, each half light and half dark
        const dx = x - cx, dy = y - cy, ax = Math.abs(dx), ay = Math.abs(dy);
        const long = ax * 4.2 + ay < 8.6 || ay * 4.2 + ax < 8.6;
        const u = Math.abs(dx + dy) / 1.414, v = Math.abs(dx - dy) / 1.414, short = u * 3.4 + v < 6 || v * 3.4 + u < 6;
        if (long) px(x, y, (ax < ay ? dx < 0 : dy < 0) ? PALE : "#e0a92e");
        else if (short) px(x, y, "#e4573d");
      }
      for (let i = 0; i < 2; i++) for (let j = 0; j < 2; j++) px(13 + i, 17 + j, "#ffffff");
      for (const y of [4, 31]) for (let x = 3; x < W - 3; x++) { // a zigzag of mountains, top and bottom
        const up = Math.abs((x % 4) - 2);
        px(x, y + (up > 1 ? 1 : up ? 0 : -1), GOLD);
      }
      for (const [x, y] of [[3, 7], [W - 4, 7], [3, H - 8], [W - 4, H - 8]]) { // a jewel in each corner
        for (const [i, j] of [[0, -1], [-1, 0], [1, 0], [0, 1]]) px(x + i, y + j, GOLD);
        px(x, y, "#e4573d");
      }
      edge(px, GOLD, DEEP);
      for (let x = 1; x < W - 1; x += 3) { px(x, 1, GOLD); px(x, H - 2, GOLD); }
      for (let y = 1; y < H - 1; y += 3) { px(1, y, GOLD); px(W - 2, y, GOLD); }
    },
  };
  // a little made-up world, a square at a time: sea, land and sand on its sides, ice on top
  const LAND = (side, i, j) => {
    if (side > 3) return (i + j) % 3 ? "#f4f8ff" : "#cfe2ff";
    const n = Math.sin((side * 7 + i) * 0.9 + 1) + Math.sin(j * 1.1 + side * 2) * 0.8 + rnd(side * 90 + i * 9 + j) * 0.5;
    return n > 1.35 ? "#e0c878" : n > 0.35 ? "#4fae4a" : "#2f6fd0";
  };
  const shade = (hex, k) => `rgb(${[1, 3, 5].map((i) => Math.min(255, Math.round(parseInt(hex.slice(i, i + 2), 16) * k))).join()})`;
  // A cube, seen a little from above. half: half its side. light: which way the sun is, [x, y, toward you].
  // ground(side, u, v, night): the colour there. side: 0 to 3 round it, 4 the top, 5 underneath
  const TIP = -0.42;
  const cube = (px, cx, cy, half, turn, light, ground) => {
    const ca = Math.cos(turn), sa = Math.sin(turn), cb = Math.cos(TIP), sb = Math.sin(TIP), far = Math.ceil(half * 1.8);
    // from the screen's directions to the cube's own
    const into = ([x, y, z]) => { const y1 = y * cb + z * sb, z1 = z * cb - y * sb; return [x * ca - z1 * sa, y1, x * sa + z1 * ca]; };
    const ray = into([0, 0, -1]), sun = into(light);
    for (let y = -far; y <= far; y++) for (let x = -far; x <= far; x++) {
      const from = into([x / half, y / half, 9]);
      let near = -Infinity, off = Infinity, axis = 0;
      for (let k = 0; k < 3; k++) {
        if (Math.abs(ray[k]) < 1e-6) { if (Math.abs(from[k]) > 1) off = -Infinity; continue; }
        const a = (-1 - from[k]) / ray[k], b = (1 - from[k]) / ray[k];
        if (Math.min(a, b) > near) { near = Math.min(a, b); axis = k; }
        off = Math.min(off, Math.max(a, b));
      }
      if (near > off) continue;
      const at = from.map((f, k) => f + ray[k] * near), way = -Math.sign(ray[axis]), bright = way * sun[axis];
      const side = axis === 1 ? (way < 0 ? 4 : 5) : axis === 2 ? (way > 0 ? 0 : 2) : way > 0 ? 1 : 3;
      const across = side === 0 ? at[0] : side === 2 ? -at[0] : side === 1 ? -at[2] : side === 3 ? at[2] : at[0];
      const u = Math.min(0.999, Math.max(0, (across + 1) / 2)), v = Math.min(0.999, Math.max(0, ((axis === 1 ? at[2] : at[1]) + 1) / 2));
      const c = ground(side, u, v, bright < 0);
      px(Math.round(cx + x), Math.round(cy + y), c.lamp || shade(c, bright < 0 ? 0.28 : 0.55 + 0.6 * bright));
    }
  };
  // where a spot on one of its four sides is on the screen, for a cube at 0, 0
  const spotOn = (half, turn, side, u, v) => {
    const a = 2 * u - 1, [x, z] = [[a, 1], [1, -a], [-a, -1], [-1, a]][side], y = 2 * v - 1;
    const x1 = x * Math.cos(turn) + z * Math.sin(turn), z1 = z * Math.cos(turn) - x * Math.sin(turn);
    return [x1 * half, (y * Math.cos(TIP) - z1 * Math.sin(TIP)) * half];
  };

  // a cape hanging flat, redrawn a few times a second
  const flats = {};
  const flat = (key, t = 0) => {
    const beat = window.BDEffects?.calm() ? 8 : Math.floor(t * 10);
    const f = flats[key] || (flats[key] = { cv: Object.assign(document.createElement("canvas"), { width: W, height: H }), beat: null });
    if (f.beat === beat || (f.beat !== null && (key === "red" || key === "explorer"))) return f.cv;
    f.beat = beat;
    const c = f.cv.getContext("2d");
    c.clearRect(0, 0, W, H);
    PAINT[key]((x, y, col) => { if (x >= 0 && y >= 0 && x < W && y < H) { c.fillStyle = col; c.fillRect(x, y, 1, 1); } }, beat / 10);
    return f.cv;
  };
  // Hanging down from (x, y), its top middle, and w wide: from behind, in a bit of wind
  const hang = (ctx, key, x, y, w, t) => {
    const cv = flat(key, t), u = w / W, still = window.BDEffects?.calm();
    for (let r = 0; r < H; r += 2) {
      const k = r / H, sway = still ? 0 : Math.sin(t * 3 - k * 4) * k * w * 0.1, wide = w * (0.72 + 0.28 * k);
      ctx.drawImage(cv, 0, r, W, 2, x - wide / 2 + sway, y + r * u, wide, 2 * u + 0.5);
    }
  };
  // Worn on someone facing us, in the box x, y, w, h: from the shoulders, blown out behind. dir: 1 running right
  const blown = (ctx, key, x, y, w, h, dir, t) => {
    const cv = flat(key, t), top = y + h * 0.3, tall = h * 0.5, wide = w * 0.68, n = 18, still = window.BDEffects?.calm();
    for (let r = 0; r < n; r++) {
      const k = r / n, wave = still ? 0 : Math.sin(t * 9 - k * 5) * k * w * 0.1;
      ctx.drawImage(cv, 0, r * 2, W, 2, x + w / 2 - wide / 2 - dir * (w * (0.38 + 0.42 * Math.sqrt(k)) + wave), top + (r * tall) / n, wide, tall / n + 0.6);
    }
  };

  // The Me page: pick your cape. Null if you haven't won any
  const picker = (el, again) => {
    const all = mine();
    if (!load().got.length) return null; // (only the red one: it has its own on and off button)
    const box = el("div"), row = el("div", "row"), now = worn();
    box.append(el("h2", null, "Pick your cape"));
    box.style.marginTop = "14px";
    for (const k of [null, ...all]) {
      const b = el("button", "small cape-pick" + ((k && k.key) === (now && now.key) || (!k && !now) ? " green" : ""));
      b.setAttribute("aria-pressed", k ? !!now && k.key === now.key : !now);
      if (k) {
        const c = Object.assign(document.createElement("canvas"), { width: W * 2, height: H * 2 }), g = c.getContext("2d");
        g.imageSmoothingEnabled = false;
        const paint = () => { g.clearRect(0, 0, c.width, c.height); g.drawImage(flat(k.key, performance.now() / 1000), 0, 0, c.width, c.height); };
        paint();
        const tick = setInterval(() => { if (c.isConnected) paint(); else clearInterval(tick); }, 120);
        b.append(c);
      }
      b.append(el("span", null, k ? k.name : "No cape"));
      b.onclick = () => { wear(k && k.key); again(); };
      row.append(b);
    }
    box.append(row);
    return box;
  };

  return { KINDS, worn, win, hang, blown, flat, cube, spotOn, picker };
})();
