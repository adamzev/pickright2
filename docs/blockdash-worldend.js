// The end of a world (his idea, 2026-12-29): beat every official level of a land on
// the World map and this movie plays. A player looks into the sunrise, and it
// zooms out to the world, again to the Milky Way, and again to the universe. Then
// WORLD COMPLETE!!!!! and the prizes: three capes (blockdash-capes.js).
//
// He wants it to follow the science:
//   - the sun comes up in the east. From space, the sun lights the side of the
//     world that faces it (the right), and the other side has night
//   - but it's a block game: the sun is square and the world is a cube
//   - the sky goes from blue to black, and only then are there stars
//   - the Milky Way is a barred spiral, and we're about halfway out from its
//     middle. It turns with its arms trailing behind
//   - the universe is bigger still: galaxies, in long threads with gaps between
window.BDWorldEnd = (() => {
  "use strict";
  const W = 240, H = 120, UP = 4; // drawn small and shown big, so space is blocky too
  const T = { world: 5.5, galaxy: 11, universe: 16.5, title: 21.5 };
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const part = (t, a, b) => clamp((t - a) / (b - a), 0, 1);
  const smooth = (k) => k * k * (3 - 2 * k);
  const rnd = (n) => { const v = Math.sin(n * 127.1 + 311.7) * 43758.5453; return v - Math.floor(v); };
  const canvas = (w, h) => Object.assign(document.createElement("canvas"), { width: w, height: h });
  const mix = (a, b, k) => `rgb(${[1, 3, 5].map((i) => Math.round(parseInt(a.slice(i, i + 2), 16) * (1 - k) + parseInt(b.slice(i, i + 2), 16) * k)).join()})`;

  const WORDS = [
    [0.6, 5, "The sun comes up in the east. (In real life, never look right at the sun!)"],
    [T.world + 0.8, T.galaxy - 0.4, "The sun is on your side now. On the other side of the world, it's night."],
    [T.galaxy + 0.8, T.universe - 0.4, "Your sun is one of more than 100 billion stars in the Milky Way."],
    [T.universe + 0.8, T.title - 0.4, "And there are billions and billions of galaxies in the universe."],
  ];

  const stars = (g, n, k, t, still) => {
    for (let i = 0; i < n; i++) {
      const on = still || Math.floor(t * 1.5 + rnd(i + 5) * 9) % 7;
      g.globalAlpha = k * (on ? 0.4 + 0.6 * rnd(i + 900) : 0.25);
      g.fillStyle = ["#ffffff", "#cfe0ff", "#ffe9c4"][i % 3];
      g.fillRect(Math.floor(rnd(i) * W), Math.floor(rnd(i + 300) * H), 1, 1);
    }
    g.globalAlpha = 1;
  };

  // ---- 1: the sunrise. Everything is around your feet, at 0, 0 ----
  const sunrise = (g, t, o) => {
    const up = smooth(part(t, 0.3, 5)), SKY = [["#0b1030", "#3f86dc"], ["#1c1d4d", "#7fb4ea"], ["#4a2a63", "#ffd9a0"], ["#8a3a5c", "#ffb45a"], ["#d8603f", "#ff9a3c"]];
    SKY.forEach(([a, b], i) => {
      g.fillStyle = mix(a, b, up * 0.8);
      g.fillRect(-900, i ? -100 + i * 18 : -900, 1800, i ? 20 : 820);
    });
    const sy = 2 - up * 34; // the sun, coming up out of the sea
    for (const [r, c] of [[44, "rgba(255,190,90,0.16)"], [36, "rgba(255,205,110,0.26)"], [28, "#ffd25a"], [23, "#ffe98a"], [17, "#fff8d8"]]) {
      g.fillStyle = c; // a square sun: it's a block game (his fix)
      g.fillRect(-r, Math.round(sy) - r, 2 * r, 2 * r);
    }
    g.fillStyle = mix("#16264f", "#2c62bd", up); // the sea, with the sun's path on it
    g.fillRect(-900, -9, 1800, 40);
    for (let i = 0; i < 8; i++) {
      const w = 26 - i * 2 + Math.round(Math.sin(t * 2 + i * 1.7) * 5);
      g.fillStyle = i % 2 ? "#ffd25a" : "#ffb45a";
      g.fillRect(-w, -9 + i, 2 * w, 1);
    }
    for (let x = -52; x < 52; x++) { // the hill you're standing on
      const y = Math.round(Math.pow(Math.abs(x) / 9, 2) * 1.4) * 4;
      for (let k = 0; k < (Math.abs(x) < 12 ? 5 : 2); k++) o.Art.drawTile(g, k ? "dirt" : "g", x * 16 - 8, y + k * 16, 16, t, false);
      g.fillStyle = "#5a3a22"; // and earth all the way down
      g.fillRect(x * 16 - 8, y + (Math.abs(x) < 12 ? 80 : 32), 16, 900);
      g.fillStyle = `rgba(10, 10, 34, ${0.72 - up * 0.3})`; // still in shadow: the light comes from behind it
      g.fillRect(x * 16 - 8, y, 16, 1000);
    }
    const you = o.you || (o.you = fromBehind(o));
    for (const [x, y] of [[-1, 0], [1, 0], [0, -1]]) g.drawImage(you.edge, x - 16, y - 42); // the sun, all round your edge
    g.drawImage(you.back, -16, -42);
    if (o.cape) window.BDCapes.hang(g, o.cape, 0, -26, 13, t); // (smaller than you, so you can see who's wearing it)
  };
  // The player's back, from the picture of their front: the back of the head has no
  // face, and it's all in shadow, as the sun's on the other side
  const fromBehind = (o) => {
    const w = 32, h = 42, back = canvas(w, h), g = back.getContext("2d");
    const sp = o.Art.SPRITES[o.look] || o.Art.SPRITES.player, sw = sp.width, sh = sp.height, own = canvas(sw, sh), c = own.getContext("2d");
    c.drawImage(sp, 0, 0);
    try {
      const pic = c.getImageData(0, 0, sw, sh), d = pic.data, solid = (x, y) => x >= 0 && y >= 0 && x < sw && y < sh && d[(y * sw + x) * 4 + 3] > 40;
      const dark = (x, y) => { const i = (y * sw + x) * 4; return d[i] + d[i + 1] + d[i + 2] < 110; };
      let top = 0;
      while (top < sh && !Array.from({ length: sw }, (_, x) => x).some((x) => solid(x, top))) top++;
      if (top < sh * 0.35) { // (not a cat, or anyone else low down on four legs)
        const neck = top + Math.round((sh - top) * 0.36), count = {};
        for (let y = top; y < top + Math.ceil((neck - top) * 0.45); y++) for (let x = 0; x < sw; x++) {
          if (solid(x, y) && !dark(x, y)) { const i = (y * sw + x) * 4, k = [d[i], d[i + 1], d[i + 2]].join(); count[k] = (count[k] || 0) + 1; }
        }
        const hair = Object.keys(count).sort((a, b) => count[b] - count[a])[0]; // the top of the head goes all the way down the back of it
        if (hair) for (let y = top; y < neck; y++) {
          const row = Array.from({ length: sw }, (_, x) => x).filter((x) => solid(x, y));
          for (const x of row) if (x > row[0] && x < row[row.length - 1] && !(dark(x, y) && (y === top || y === neck - 1))) {
            const i = (y * sw + x) * 4;
            hair.split(",").forEach((v, k) => { d[i + k] = +v; });
            d[i + 3] = 255;
          }
        }
        c.putImageData(pic, 0, 0);
      }
    } catch (e) { /* can't read the picture: just in shadow */ }
    g.imageSmoothingEnabled = false;
    g.drawImage(own, 0, 0, w, h);
    const edge = canvas(w, h), e = edge.getContext("2d");
    e.drawImage(back, 0, 0);
    e.globalCompositeOperation = "source-in";
    e.fillStyle = "#ffe98a";
    e.fillRect(0, 0, w, h);
    g.globalCompositeOperation = "source-atop";
    g.fillStyle = "rgba(14, 12, 34, 0.58)";
    g.fillRect(0, 0, w, h);
    return { back, edge };
  };

  // ---- 2: the world: a cube, as everything's made of blocks (his fix), with his World map on each side ----
  const COLOR = { "": "#2c62bd", main: "#5da83a", cat: "#ff9800", techno: "#97a3b8", glitch: "#b06ad0" };
  const HALF = 27, SEA_ICE = 0.07;
  const turnAt = (t) => -Math.PI / 4 - 0.1 + (t - T.world) * 0.05; // a corner toward us: a day side and a night side. It turns west to east
  // the middle of the land you finished, on the day side
  const spotOf = (o) => {
    if (!o.spot) {
      let n = 0, sx = 0, sy = 0;
      o.ground.forEach((row, y) => row.forEach((c, x) => { if (c === o.land) { n++; sx += (x + 0.5) / row.length; sy += (y + 0.5) / o.ground.length; } }));
      o.spot = n ? [sx / n, SEA_ICE + (sy / n) * (1 - 2 * SEA_ICE)] : [0.5, 0.5];
    }
    return window.BDCapes.spotOn(HALF, turnAt(T.world), 1, ...o.spot);
  };
  const world = (g, t, o) => {
    const cell = (u, v) => {
      const row = o.ground[Math.floor(((v - SEA_ICE) / (1 - 2 * SEA_ICE)) * o.ground.length)];
      return row ? row[Math.floor(u * row.length)] : "ice";
    };
    const color = (side, u, v, night) => {
      const c = side > 3 ? "ice" : cell(u, v);
      if (c === "ice") return side > 3 && (Math.floor(u * 9) + Math.floor(v * 9)) % 2 ? "#dcebff" : "#f4f8ff";
      if (night && c === "techno" && (Math.floor(u * 40) + Math.floor(v * 40)) % 2) return { lamp: "#ffd86a" }; // Techno City at night
      return COLOR[c] || "#6d7a58";
    };
    // (drawn on its own first, so there are no thin lines between its squares when it's close)
    const n = HALF * 2, box = o.box || (o.box = canvas(2 * n, 2 * n)), b = box.getContext("2d");
    b.clearRect(0, 0, 2 * n, 2 * n);
    window.BDCapes.cube((x, y, c) => { b.fillStyle = c; b.fillRect(x + n, y + n, 1, 1); }, 0, 0, HALF, turnAt(t), [0.9, -0.3, 0.32], color);
    g.drawImage(box, -n, -n);
  };
  const sunFar = (g, x, y) => { // the sun from space: white, very bright, and square
    for (const [r, a] of [[15, 0.12], [11, 0.22], [8, 0.6], [6, 1]]) {
      g.fillStyle = `rgba(255, 250, 225, ${a})`;
      g.fillRect(x - r, y - r, 2 * r, 2 * r);
    }
  };

  // ---- 3: the Milky Way: a bar in the middle and arms winding out of its ends ----
  const G = 360, HERE = [0, 0]; // its picture's size; where we are in it, from its middle
  let galaxy = null;
  const milkyWay = () => {
    if (galaxy) return galaxy;
    galaxy = canvas(G, G);
    const g = galaxy.getContext("2d"), R = G / 2 - 8, dot = (x, y, c, a, s = 1) => { g.globalAlpha = a; g.fillStyle = c; g.fillRect(Math.round(G / 2 + x), Math.round(G / 2 + y), s, s); };
    const haze = g.createRadialGradient(G / 2, G / 2, 0, G / 2, G / 2, R);
    for (const [k, c] of [[0, "rgba(255,232,180,0.95)"], [0.12, "rgba(255,214,150,0.5)"], [0.35, "rgba(120,110,190,0.25)"], [0.8, "rgba(60,80,170,0.1)"], [1, "rgba(40,50,120,0)"]]) haze.addColorStop(k, c);
    g.fillStyle = haze;
    g.fillRect(0, 0, G, G);
    const bell = (n) => (rnd(n) + rnd(n + 0.37) + rnd(n + 0.71) - 1.5) / 1.5;
    const armAt = (arm, k) => [Math.PI * arm + Math.log(1 + k * 5.2) * 2.6, 34 + k * (R - 40)]; // its angle, and how far out
    for (let i = 0; i < 9000; i++) {
      const minor = i % 5 === 0, k = Math.pow(rnd(i), 0.8), [a, d] = armAt((i % 2) + (minor ? 0.5 : 0), k);
      const x = Math.cos(a) * d + bell(i + 0.13) * (7 + 16 * k), y = Math.sin(a) * d + bell(i + 0.29) * (7 + 16 * k), c = rnd(i + 0.5);
      dot(x, y, c < 0.5 ? "#b9d0ff" : c < 0.75 ? "#ffffff" : c < 0.9 ? "#7f9cf0" : "#ffe2b0", (minor ? 0.35 : 0.75) * (1 - 0.45 * k), c > 0.985 ? 2 : 1);
      if (i % 90 === 0 && !minor) for (let j = 0; j < 7; j++) dot(x + bell(j + i) * 3, y + bell(j + i + 9) * 3, "#ff7ab0", 0.55); // pink clouds, where stars are born
    }
    for (let i = 0; i < 2600; i++) dot(bell(i + 0.2) * 44, bell(i + 0.6) * 13, rnd(i) < 0.5 ? "#ffe9b8" : "#ffd08a", 0.7); // the bar
    for (let i = 0; i < 1500; i++) dot(bell(i + 0.8) * 19, bell(i + 0.9) * 17, "#fff4d6", 0.8);
    g.globalAlpha = 1;
    const [a, d] = armAt(0.5, 0.42); // we're in a small arm, about halfway out
    HERE[0] = Math.cos(a) * d; HERE[1] = Math.sin(a) * d;
    return galaxy;
  };
  const TILT = 0.62;
  // around where we are (k = 0) or around its middle (k = 1)
  const drawGalaxy = (g, t, z, k) => {
    const pic = milkyWay(), turn = -(t - T.galaxy) * 0.035;
    const hx = (HERE[0] * Math.cos(turn) - HERE[1] * Math.sin(turn)) * (1 - k), hy = (HERE[0] * Math.sin(turn) + HERE[1] * Math.cos(turn)) * TILT * (1 - k);
    g.save();
    g.scale(z, z);
    g.translate(-hx, -hy);
    g.scale(1, TILT);
    g.rotate(turn);
    g.drawImage(pic, -G / 2, -G / 2);
    g.restore();
  };

  // ---- 4: the universe: every smudge is a galaxy ----
  let web = null;
  const universe = (g, z) => {
    if (!web) {
      let seed = 20261229;
      const any = () => (seed = (seed * 16807) % 2147483647) / 2147483647, bell = () => (any() + any() + any() - 1.5) / 1.5;
      const knots = [[0, 0]];
      for (let y = -4; y <= 4; y++) for (let x = -6; x <= 6; x++) if (x || y) knots.push([(x + bell() * 0.8) * 27, (y + bell() * 0.8) * 25]);
      web = [];
      knots.forEach(([x, y], i) => {
        const near = knots.map((k, j) => [Math.hypot(k[0] - x, k[1] - y), j]).filter(([, j]) => j !== i).sort((a, b) => a[0] - b[0]).slice(0, 3);
        for (const [d, j] of near) for (let n = 0; n < d * 0.8; n++) { // a thread to each of the nearest
          const k = any();
          web.push([x + (knots[j][0] - x) * k + bell() * 3, y + (knots[j][1] - y) * k + bell() * 3, web.length]);
        }
        for (let n = 0; n < 5 + any() * 14; n++) web.push([x + bell() * 7, y + bell() * 6, web.length]); // and a crowd at each knot
      });
      for (let n = 0; n < 260; n++) web.push([(any() - 0.5) * 330, (any() - 0.5) * 230, web.length]);
      web = web.filter(([x, y]) => Math.hypot(x, y) > 5);
    }
    for (const [x, y, s] of web) {
      const big = rnd(s + 0.9), px = Math.round(x * z), py = Math.round(y * z);
      if (Math.abs(px) > W || Math.abs(py) > H) continue;
      g.globalAlpha = 0.35 + 0.6 * rnd(s + 0.8);
      g.fillStyle = ["#cfdcff", "#ffe2b8", "#b9a4ff", "#ffc7a0", "#ffffff"][Math.floor(rnd(s + 0.4) * 5)];
      if (big > 0.93) { g.fillRect(px - 2, py, 5, 1); g.fillRect(px - 1, py - 1, 3, 3); } else if (big > 0.6) g.fillRect(px, py, 2, 1); else g.fillRect(px, py, 1, 1);
    }
    g.globalAlpha = 1;
  };

  // One frame of it. Each zoom: the old place shrinks away around you as the new one comes in from very close.
  const draw = (g, t, o) => {
    const calm = window.BDEffects.calm(), Z = 1.9; // seconds a zoom takes
    const layer = (k, z, y, fn) => {
      if (k <= 0) return;
      g.save();
      g.globalAlpha = k;
      const cv = o.over || (o.over = canvas(W, H)), c = cv.getContext("2d");
      c.setTransform(1, 0, 0, 1, 0, 0);
      c.clearRect(0, 0, W, H);
      c.imageSmoothingEnabled = false;
      c.translate(W / 2, y);
      if (z) c.scale(z, z);
      fn(c);
      g.drawImage(cv, 0, 0);
      g.restore();
    };
    const out = (at, from) => (calm ? 1 : Math.pow(from, 1 - smooth(part(t, at - Z * 0.6, at + Z)))); // from very close, to its own size
    const away = (at, to) => (calm ? 1 : Math.pow(to, smooth(part(t, at - Z, at + Z * 0.6))));
    const inK = (at) => part(t, at - 0.5, at + 0.5), gone = (at) => 1 - part(t, at + 0.1, at + 1.1);
    g.fillStyle = "#05060f";
    g.fillRect(0, 0, W, H);
    if (t > T.world - 0.5 && t < T.universe + 1.2) stars(g, 150, inK(T.world) * gone(T.universe), t, calm);
    if (t < T.world + 1.2) layer(1 - part(t, T.world - 0.4, T.world + 0.4), away(T.world, 0.06), 84 - 24 * smooth(part(t, T.world - Z, T.world + 0.6)), (c) => sunrise(c, t, o));
    if (t > T.world - 0.5 && t < T.galaxy + 1.2) {
      const z = out(T.world, 14) * away(T.galaxy, 0.02);
      layer(inK(T.world) * gone(T.galaxy), 0, H / 2, (c) => {
        sunFar(c, Math.round(100 * Math.min(z, 3)), Math.round(-9 * z));
        c.scale(z, z);
        const near = 1 - smooth(part(t, T.world, T.world + 2.2)), [sx, sy] = spotOf(o);
        c.translate(-sx * near, -sy * near);
        world(c, t, o);
      });
    }
    if (t > T.galaxy - 0.5 && t < T.universe + 1.2) {
      layer(inK(T.galaxy) * gone(T.universe), 0, H / 2, (c) => drawGalaxy(c, t, 0.36 * out(T.galaxy, 16) * away(T.universe, 0.03), smooth(part(t, T.galaxy, T.galaxy + 2.6))));
    }
    if (t > T.universe - 0.5) {
      layer(inK(T.universe), 0, H / 2, (c) => {
        universe(c, 1.05 * out(T.universe, 9) - (calm ? 0 : 0.012 * clamp(t - T.universe - 2, 0, 12)));
        c.fillStyle = "#ffffff"; c.fillRect(-1, 0, 3, 1); c.fillStyle = "#9fc0ff"; c.fillRect(0, -1, 1, 3); // the Milky Way: just one of them
      });
    }
    if (t > T.title) { g.fillStyle = `rgba(5, 6, 15, ${0.74 * part(t, T.title, T.title + 0.6)})`; g.fillRect(0, 0, W, H); }
  };

  // The words and the prizes, drawn big on top
  const title = (ctx, t, o) => {
    const k = part(t, T.title, T.title + 0.35), w = W * UP;
    if (!k) return;
    const grow = window.BDEffects.calm() ? 1 : 0.4 + 0.6 * k + 0.12 * Math.sin(k * Math.PI);
    const say = (text, y, size, color, z = 1) => {
      ctx.save();
      ctx.translate(w / 2, y);
      ctx.scale(z, z);
      ctx.font = `${size}px "Press Start 2P", ui-monospace, monospace`;
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillStyle = "#14141a";
      ctx.fillText(text, 5, 5);
      ctx.fillStyle = color;
      ctx.fillText(text, 0, 0);
      ctx.restore();
    };
    ctx.globalAlpha = k;
    say(o.name, 60, 20, "#9fe8ff", grow);
    say("WORLD COMPLETE!!!!!", 112, 42, "#ffd54a", grow);
    if (t > T.title + 0.9) {
      ctx.globalAlpha = part(t, T.title + 0.9, T.title + 1.3);
      say(o.first ? "You won 3 capes!" : "Your 3 capes", 176, 20, "#ffffff");
    }
    window.BDCapes.KINDS.forEach((c, i) => {
      const p = part(t, T.title + 1.2 + i * 0.35, T.title + 1.6 + i * 0.35);
      if (!p) return;
      const x = w / 2 + (i - 1) * 270;
      ctx.globalAlpha = p;
      window.BDCapes.hang(ctx, c.key, x, 212 + (1 - p) * 30, 140, t);
      ctx.save();
      ctx.translate(x - w / 2, 0);
      say(c.name, 432, 13, c.clasp);
      ctx.restore();
    });
    ctx.globalAlpha = 1;
  };

  // o: { Art, look, ground: the World map's squares, name: the land's, first: are the capes new, cape: the one you wear }
  const play = (o, done) => {
    const make = (tag, cls, text) => { const n = document.createElement(tag); if (cls) n.className = cls; if (text) n.textContent = text; return n; };
    const page = make("div", "story world-end"), c = canvas(W * UP, H * UP), words = make("p"), button = make("button", "small", "Skip"), sound = make("button", "small sound");
    page.setAttribute("role", "dialog");
    page.setAttribute("aria-label", "World complete");
    window.BDMusic.level("off");
    const showSound = () => { sound.textContent = window.BDMusic.muted ? "🔇 Turn sound on" : "🔊 Sound is on"; };
    sound.onclick = () => { window.BDMusic.mute(!window.BDMusic.muted); showSound(); sound.blur(); };
    showSound();
    page.append(c, words, sound, button);
    document.body.append(page);
    const ctx = c.getContext("2d"), small = canvas(W, H), g = small.getContext("2d");
    const SOUNDS = [[T.world - 0.7, "galaxy"], [T.galaxy - 0.7, "galaxy"], [T.universe - 0.7, "galaxy"], [T.title, "boom"], ...[0, 1, 2].map((i) => [T.title + 1.2 + i * 0.35, "pop"])];
    let t = 0, last = 0, over = false, next = 0, atEnd = false;
    const finish = () => {
      if (over) return;
      over = true;
      window.removeEventListener("keydown", key, true);
      page.remove();
      window.BDMusic.level(null);
      done();
    };
    // Skip goes to the prizes, not past them
    const skip = () => { if (atEnd) { finish(); return; } t = T.title; while (next < SOUNDS.length && SOUNDS[next][0] < t) next++; };
    const key = (e) => {
      if (e.key === "Tab" || ([button, sound].includes(document.activeElement) && (e.key === "Enter" || e.key === " "))) return;
      e.stopPropagation();
      if ([" ", "ArrowUp", "ArrowDown", "Escape"].includes(e.key)) e.preventDefault();
      if (e.key === "Escape" && !e.repeat) skip();
    };
    window.addEventListener("keydown", key, true);
    button.onclick = skip;
    const frame = (now) => {
      if (over) return;
      t += last ? Math.min(0.1, (now - last) / 1000) : 0;
      last = now;
      while (next < SOUNDS.length && t >= SOUNDS[next][0]) window.BDMusic.sfx(SOUNDS[next++][1]);
      if (!atEnd && t > T.title + 2.2) {
        atEnd = true;
        button.textContent = "▶ Continue";
        button.className = "green go-on";
      }
      g.imageSmoothingEnabled = ctx.imageSmoothingEnabled = false;
      draw(g, t, o);
      ctx.drawImage(small, 0, 0, c.width, c.height);
      title(ctx, t, o);
      const dark = 1 - part(t, 0, 0.8);
      if (dark) { ctx.fillStyle = `rgba(0, 0, 0, ${dark})`; ctx.fillRect(0, 0, c.width, c.height); }
      const say = t > T.title + 1.2 ? (o.first ? "Pick one to wear on the Me page." : "") : (WORDS.find(([a, b]) => t >= a && t < b) || [])[2] || "";
      if (words.textContent !== say) words.textContent = say;
      requestAnimationFrame(frame);
    };
    requestAnimationFrame(frame);
    return { at: (s) => { t = s; } }; // (for tests)
  };

  return { play, T };
})();
