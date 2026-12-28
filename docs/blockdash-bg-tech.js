// The three technology backgrounds, from the Technology world preview
// (ideas/technology-world-preview.html), with that page's Muted colours, so the
// level's own blocks stand out in front of them:
//   factory:     iron blocks come out of a factory block, a press stamps lids onto them as
//                they go by on a conveyor belt, and they go into another factory block
//   powercube:   two robot arms hold a giant glowing cube that powers the whole factory
//   catcomputer: a computer with a cat's face and ears, that blinks
//
// Each is one picture, 189 x 144, that repeats sideways: whatever sticks out of one
// side comes back in at the other, so it joins up as you run past.
// (Not the power cube: there's only one, as wide as the screen, and it stays put.)
window.BDTechBG = (() => {
  "use strict";
  const TILE = 189, H = 144, LOOP = 8, FPS = 25;
  const { sin, abs, round, floor, max, min, PI } = Math;

  // The muted colours, worked out once: 57% less colour, a bit of haze, and darker
  const GRAY = 0.57, HAZE = 0.17, DARK = 0.26;
  const muted = (hex) => {
    const c = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));
    const light = 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2];
    return "#" + c.map((v, j) => {
      const soft = (light + (v - light) * (1 - GRAY)) * (1 - HAZE) + HAZE * (54 + 3 * j);
      return round(soft * (1 - DARK) + [20, 24, 34][j] * DARK).toString(16).padStart(2, "0");
    }).join("") + hex.slice(7); // (and how see-through it is, if it says)
  };
  // from dark to light; 7 to 9 are the ones that glow
  const PALS = {
    factory: ["#120f20", "#1c182e", "#292441", "#383257", "#4f476d", "#74678e", "#ae93a8", "#d7794b", "#ffb65f", "#ffefae", "#7c4050"].map(muted),
    powercube: ["#0d1019", "#141a26", "#222a37", "#313947", "#475161", "#697381", "#b5a47e", "#d69a38", "#ffca54", "#fff4b4", "#664628"].map(muted),
    catcomputer: ["#09131d", "#0c1e28", "#12303b", "#1e414b", "#2e5960", "#4e7977", "#84a9a1", "#46b5af", "#71e3d6", "#defbe7", "#20575c"].map(muted),
  };
  const IRON = [
    "dddddddddddddddd",
    "dIIIIIIIIIIIIIId",
    "dIoIIIIIIIIIIoId",
    "dIIIIIIIIIIIIIId",
    "dIIiiiiiiiiiiIId",
    "dIIiIIIIIIIIiIId",
    "dIIiIIIIIIIIiIId",
    "dIIiIIIIIIIIiIId",
    "dIIiIIIIIIIIiIId",
    "dIIiIIIIIIIIiIId",
    "dIIiiiiiiiiiiIId",
    "dIIIIIIIIIIIIIId",
    "dIIIIIIIIIIIIIId",
    "dIoIIIIIIIIIIoId",
    "dIIIIIIIIIIIIIId",
    "dddddddddddddddd",
  ];
  const METAL = { d: muted("#454054"), I: muted("#a69aa9"), i: muted("#756d83"), o: muted("#363142") };
  const COOL = muted("#27234040"), WARM = muted("#30253975"); // shade over a finished block, and one with no lid yet

  const tiles = {}; // each one's picture, and which moment of it is drawn
  let W = TILE, still = false; // how wide the picture is; still: it does not repeat
  let ctx = null, PAL = PALS.factory; // the ones being drawn now
  const calm = () => !!window.BDEffects && window.BDEffects.calm(); // low effects: it all still moves, but nothing flashes

  // a rectangle; k: a number from PAL, or a colour. What's past an edge is drawn at the other side too.
  const box = (x, y, w, h, k) => {
    ctx.fillStyle = typeof k === "number" ? PAL[k] : k;
    x = round(x); y = round(y); w = round(w); h = round(h);
    ctx.fillRect(x, y, w, h);
    if (still) return;
    if (x < 0) ctx.fillRect(x + W, y, w, h);
    if (x + w > W) ctx.fillRect(x - W, y, w, h);
  };
  const glow = (x, y, r, k, a) => {
    const g = ctx.createRadialGradient(x, y, 0, x, y, r);
    g.addColorStop(0, PAL[k] + round(255 * a).toString(16).padStart(2, "0"));
    g.addColorStop(1, PAL[k] + "00");
    ctx.fillStyle = g;
    ctx.fillRect(x - r, y - r, r * 2, r * 2);
  };
  const bevel = (x, y, w, h, s, k) => {
    box(x + s, y, w - s * 2, h, k);
    box(x, y + s, w, h - 2 * s, k);
    if (s > 1) box(x + 1, y + s - 1, w - 2, h - 2 * s + 2, k);
  };
  // a rack of machines, with a light on every third one
  const rack = (x, y, w, n) => {
    box(x, y, w, H - y, 0); box(x + 1, y + 1, w - 2, H - 2 - y, 2); box(x + 1, y + 1, w - 2, 1, 4); box(x + w - 4, y + 2, 3, H - 3 - y, 1);
    for (let a = 0; a < n; a++) {
      const j = y + 5 + a * 7;
      box(x + 3, j, w - 9, 5, 1); box(x + 4, j + 1, w - 12, 1, 3);
      if (a % 3 === 0) box(x + w - 9, j + 2, 2, 1, 7);
    }
  };
  // a cable hanging from the ceiling. hot: a spark runs along it (from this far round)
  const cable = (x, y, w, d, hot, t) => {
    const path = [];
    for (let j = 0; j < y - 4; j++) path.push([x, j]);
    for (let j = 0; j < 4; j++) path.push([x + 1 + j, y - 4 + j]);
    for (let j = 5; j < w - 4; j++) path.push([x + j, y - 1]);
    for (let j = 0; j < 4; j++) path.push([x + w - 4 + j, y - 1 - j]);
    for (let j = y - 5; j >= 0; j--) path.push([x + w, j]);
    for (const [a, b] of path) box(a, b, d, d, 0);
    if (hot) {
      const at = (t / (d > 2 ? 4 : 8) + hot) % 1 * path.length;
      path.forEach(([a, b], j) => {
        const far = abs(j - at);
        if (far < 5) box(a + 1, b + 1, 1, 1, far < 1.6 ? 8 : far < 3 ? 7 : 10);
      });
    }
    for (const a of [x, x + w]) { box(a - 1, 6, d + 2, 5, 2); box(a - 1, 9, d + 2, 1, 4); }
  };
  // a computer screen, with a heartbeat on it or lines of words
  const screen = (x, y, w, beat, t) => {
    box(x - 2, y + 14, w + 4, 2, 1); box(x + floor(w / 2) - 2, y + 10, 5, 5, 0);
    box(x, y, w, 12, 0); box(x + 1, y + 1, w - 2, 10, 3); box(x + 2, y + 2, w - 4, 8, 1);
    box(x + w - 5, y + 10, 2, 1, 7);
    if (!beat) { for (let j = 0; j < 3; j++) box(x + 3, y + 3 + j * 2, [6, 10, 4][j], 1, 4); return; }
    const h = round((1 + sin(PI * t / 4)) * 1.25) + 1;
    for (let j = 3; j < w - 3; j++) {
      box(x + j, y + 7 - (j > 6 && j < 11 ? h : 0), 1, 1, 5);
      if (j === 7 || j === 10) box(x + j, y + 7 - h, 1, h, 5);
    }
  };
  const arm = (x, y, flip) => {
    const part = (a, b, w, h, k) => box(flip ? x - a - w : x + a, y + b, w, h, k);
    part(-10, 0, 20, 13, 0); part(-7, -4, 14, 5, 3); part(-4, -14, 8, 10, 1); part(-3, -14, 5, 10, 4);
    for (let j = 0; j < 6; j++) {
      part(j * 3, -16 - j * 2, 7, 8, 1); part(j * 3, -16 - j * 2, 6, 5, 4); part(j * 3, -16 - j * 2, 6, 1, 5);
    }
    part(18, -26, 12, 6, 1); part(18, -25, 12, 3, 4); part(24, -25, 2, 3, 6);
    for (const [a, b] of [[0, -13], [18, -23]]) {
      const at = flip ? x - a : x + a;
      bevel(at - 5, y + b - 5, 11, 11, 2, 0); bevel(at - 4, y + b - 4, 9, 9, 2, 4);
      box(at - 2, y + b - 2, 5, 5, 2); box(at - 1, y + b - 1, 3, 3, 5);
    }
    part(28, -31, 4, 16, 1); part(29, -30, 2, 14, 5);
    for (const b of [-31, -18]) { part(31, b, 5, 3, 3); part(35, b, 2, 3, 8); }
  };
  // rows from..to of an iron block, and a shade over it
  const iron = (x, y, from, to, shade) => {
    for (let j = from; j < to; j++) {
      let left = 0;
      for (let k = 1; k <= 16; k++) {
        if (IRON[j][k] === IRON[j][left]) continue;
        box(x + left, y + j - from, k - left, 1, METAL[IRON[j][left]]);
        left = k;
      }
    }
    box(x, y, 16, to - from, shade);
  };
  const inside = (x, y, w, h, draw) => {
    ctx.save();
    ctx.beginPath();
    ctx.rect(x, y, w, h);
    ctx.clip();
    draw();
    ctx.restore();
  };

  // A factory block (his idea): what the blocks on the belt come out of, and go into.
  // out: it's the one they come out of. busy: 0 to 1, while the belt moves.
  const factoryBlock = (x, out, busy, t) => {
    const y = 55, w = 28, h = 36;
    box(x + 2, y + h, 6, 23, 0); box(x + 3, y + h, 3, 23, 3); box(x + w - 8, y + h, 6, 23, 0); box(x + w - 7, y + h, 3, 23, 3); // legs
    bevel(x, y, w, h, 1, 0); box(x + 1, y + 1, w - 2, h - 2, 4);
    box(x + 1, y + 1, w - 2, 2, 5); box(x + 1, y + 1, 2, h - 2, 5); box(x + w - 3, y + 3, 2, h - 4, 3); box(x + 1, y + h - 3, w - 2, 2, 3);
    for (const a of [4, w - 6]) for (const b of [5, h - 7]) box(x + a, y + b, 2, 2, 1); // bolts
    // its window: glowing hot where they're made, a finished block where they end up
    box(x + 7, y + 6, 14, 14, 0);
    if (out) {
      box(x + 8, y + 7, 12, 12, 10); box(x + 8, y + 13, 12, 6, 7);
      for (let k = 0; k < 4; k++) { const up = 2 + round(1.5 + 1.5 * sin(PI * t / 2 + k * 2)); box(x + 8 + k * 3, y + 13 - up, 3, up, k % 2 ? 8 : 7); }
      box(x + 10, y + 16, 8, 3, 8);
      glow(x + 14, y + 13, 15, 7, 0.25);
    } else {
      box(x + 8, y + 7, 12, 12, 1);
      box(x + 9, y + 8, 10, 10, METAL.d); box(x + 10, y + 9, 8, 8, METAL.I); box(x + 12, y + 11, 4, 4, METAL.i);
    }
    for (let k = 0; k < 3; k++) { // arrows, lighting up one after the other: this way
      const lit = busy > 0 && floor(busy * 2.99) === k;
      const a = x + 7 + k * 5;
      box(a, y + 23, 1, 5, lit ? 8 : 2); box(a + 1, y + 24, 1, 3, lit ? 8 : 2); box(a + 2, y + 25, 1, 1, lit ? 8 : 2);
    }
    const lip = out ? x + w - 1 : x - 2; // the doorway the belt goes through
    box(lip, y + 4, 3, 21, 0); box(lip + (out ? 0 : 1), y + 5, 1, 19, 5);
  };

  // One stamp takes 4 seconds: the press comes down with a lid, welds it on, goes
  // back up for the next one, and the belt moves along by one block.
  const press = (t) => {
    const time = t % 4;
    const ease = (a, b) => { const q = min(1, max(0, (time - a) / (b - a))); return q * q * (3 - 2 * q); };
    const push = ease(0.25, 1.42) - ease(1.87, 2.64), weld = ease(1.25, 1.54) - ease(1.56, 2.06);
    const along = round(28 * ease(2.7, 3.96));
    arm(4, 46, false);
    arm(164, 46, true);
    box(13, 79, 146, 12, 0); box(13, 79, 146, 1, 5); box(13, 81, 146, 1, 3);
    for (let j = 0; j < 11; j++) { const x = 13 + j * 14; box(x, 83, 9, 5, 3); box(x + 1, 84, 7, 2, 1); }
    inside(14, 0, 143, 92, () => {
      for (let j = -3; j <= 2; j++) {
        const x = 75 + 28 * j + along;
        if (j > 0 || (j === 0 && time >= 1.42)) { iron(x, 63, 0, 16, COOL); continue; }
        iron(x, 69, 6, 16, WARM);
        box(x, 69, 16, 1, 10); box(x + 2, 69, 12, 1, 7); box(x + 4, 68, 8, 1, 8);
        glow(x + 8, 69, 10, 7, 0.22);
      }
      for (let j = 0; j < 11; j++) box(14 + 14 * j + along % 14, 79, 2, 2, 1);
    });
    const busy = !calm() && time > 2.7 && time < 3.96 ? (time - 2.7) / 1.26 : 0;
    factoryBlock(-11, true, busy, t);
    factoryBlock(149, false, busy, t);

    const y = round(48 + 15 * push);
    box(80, 0, 6, y - 6, 1); box(81, 0, 2, y - 6, 4);
    box(75, y - 12, 16, 9, 4); box(76, y - 11, 14, 2, 5);
    box(80, y - 7, 6, 1, 8);
    box(69, y - 5, 28, 5, 1); box(70, y - 5, 26, 2, 4);
    const gap = round(3 * (ease(1.53, 1.94) - ease(3.41, 3.89)));
    for (const x of [72 - gap, 91 + gap]) { box(x, y - 3, 3, 9, 5); box(x, y + 4, 3, 2, 8); }
    if (time < 1.42 || time > 3.14) { // the lid it's holding
      const slide = time < 1.42 ? 0 : round(6 * (ease(3.14, 3.72) - 1));
      inside(74, y, 18, 8, () => iron(75, y + slide, 0, 6, COOL));
      if (slide >= -5) box(77, y + 5 + slide, 12, 1, 8);
    }
    if (weld > 0 && !calm()) {
      ctx.globalAlpha = weld;
      box(75, 68, 16, 2, 7); box(75, 69, 16, 1, 9);
      const a = ease(1.36, 2.05);
      for (const side of [-1, 1]) {
        const x = side < 0 ? 75 : 90;
        glow(x, 69, 11, 8, 0.46);
        box(x - 1, 68, 3, 2, 9);
        for (let k = 0; k < 3; k++) box(x + side * (2 + a * (5 + k * 3)), 68 + (k - 1) * 7 * a + 3 * a * a, 2, 1, k === 1 ? 9 : 8);
      }
      ctx.globalAlpha = 1;
    }
    glow(83, 60, 26, 7, 0.11 + (calm() ? 0 : 0.16 * weld));
  };

  // specks floating up
  const dust = (x, y, n, t) => {
    for (let k = 0; k < n; k++) {
      const up = (k * 0.37 + t / 8) % 1;
      ctx.globalAlpha = max(0, sin(up * PI) * 0.77);
      box(x + round(sin(k * 12.2) * 28 + sin(PI * t / 4 + k) * 2), y - floor(36 * up), k % 4 === 0 ? 2 : 1, 1, k % 3 === 0 ? 8 : 6);
    }
    ctx.globalAlpha = 1;
  };

  // The giant cube, in the middle, and the power it sends out to the whole factory
  const cube = (t) => {
    const mid = floor(W / 2), p = PI * t / 4, y = 54 + round(2 * sin(p));
    // twice the size, from the middle of the picture
    const big = (draw) => { ctx.save(); ctx.translate(mid, 0); ctx.scale(2, 2); draw(); ctx.restore(); };
    for (let x = mid % 62 - 62; x < W; x += 62) if (abs(x + 12 - mid) > 80) rack(x, 40, 24, 10);
    // power lines, from the cube to both ends of the factory, with power running out along them
    for (const [j, up] of [[0, 20], [1, 54], [2, 88]]) {
      box(0, up - 2, W, 5, 0); box(0, up - 2, W, 1, 4); box(0, up, W, 1, 10);
      for (let far = (t / LOOP * 4 + j / 3) % 1 * 40; far < mid; far += 40) {
        for (const x of [mid + far, mid - far - 6]) { box(x, up, 6, 1, 7); box(x + 2, up, 2, 1, 8); }
      }
    }
    glow(mid, y, 92, 7, 0.4);
    big(() => { arm(-51, 50, false); arm(51, 50, true); });
    // what it floats over
    box(mid - 38, 94, 77, 20, 0); box(mid - 34, 92, 69, 3, 4); box(mid - 27, 90, 55, 2, 8);
    for (let j = 0; j < 7; j++) box(mid - 33 + j * 10, 99, 7, 10, j % 2 ? 2 : 3);
    // the cube: a frame, bright rings, and a white-hot middle
    for (const [d, k] of [[31, 0], [30, 10], [28, 8], [26, 9], [24, 7], [20, 10], [15, 7], [13, 8], [10, 9], [6, 8], [4, 9]]) box(mid - d, y - d, 2 * d + 1, 2 * d + 1, k);
    for (const a of [-1, 1]) for (const b of [-1, 1]) { // metal corners
      box(mid + a * 27 - 5, y + b * 27 - 5, 11, 11, 0); box(mid + a * 27 - 4, y + b * 27 - 4, 9, 9, 5); box(mid + a * 27 - 1, y + b * 27 - 1, 3, 3, 8);
    }
    glow(mid, y, 46, 8, 0.32);
    if (!calm()) {
      for (const side of [-1, 1]) for (const from of [-16, 14]) {
        for (let k = 0; k < 14; k++) {
          const jump = round(sin(p * 4 + k * 0.85) * 3);
          box(mid + side * (32 + k), y + from + jump, 1, 3, 7); box(mid + side * (32 + k), y + from + jump, 1, 1, 9);
        }
      }
    }
    dust(mid, 88, 24, t);
  };

  const cat = (t) => {
    rack(-1, 45, 18, 7); rack(151, 46, 22, 7);
    arm(9, 91, false); arm(164, 91, true);
    for (const flip of [false, true]) { // its headphones, wires and ears, on both sides of 83
      const part = (x, y, w, h, k) => box(flip ? 83 - x - w : 83 + x, y, w, h, k);
      part(16, 58, 13, 13, 1); part(20, 59, 7, 11, 4); part(23, 59, 2, 11, 7);
      part(28, 62, 14, 5, 0); part(31, 63, 11, 1, 5); part(40, 63, 3, 17, 0);
      part(33, 78, 16, 2, 1); part(31, 79, 3, 10, 1);
      for (let j = 0; j < 6; j++) { part(7 + j * 2, 51 - j * 2, 14 - j * 2, 9 + j * 2, 0); part(8 + j * 2, 52 - j * 2, 12 - j * 2, 8 + j * 2, 4); }
      part(13, 50, 5, 4, 7); part(16, 47, 2, 5, 8);
    }
    box(69, 78, 29, 8, 0); box(63, 81, 41, 4, 3); box(57, 85, 53, 4, 1);
    bevel(60, 51, 47, 29, 4, 0); bevel(61, 52, 45, 27, 4, 4);
    box(66, 52, 35, 2, 5);
    bevel(64, 55, 39, 21, 3, 1); bevel(66, 56, 35, 18, 2, 0);
    const shut = round(4 * max(0, 1 - abs(t - 4) / 0.36)); // a blink
    for (const x of [73, 90]) {
      glow(x + 2, 64, 10, 7, 0.37);
      box(x, 60 + shut, 5, 9 - 2 * shut, 8); box(x + 1, 61 + shut, 3, max(0, 7 - 2 * min(3, shut)), 9);
    }
    for (const [x, y, w, k] of [[82, 66, 3, 7], [83, 67, 1, 8], [83, 68, 1, 8], [80, 69, 3, 8], [84, 69, 3, 8], [79, 68, 1, 8], [87, 68, 1, 8]]) box(x, y, w, 1, k); // nose and mouth
    for (const x of [67, 95]) { box(x, 68, 5, 1, 4); box(x + 1, 70, 3, 1, 4); } // whiskers
    screen(37, 77, 17, true, t); screen(118, 77, 17, true, t);
    glow(83, 64, 37, 7, 0.1);
    dust(82, 78, 7, t);
  };

  const SCENES = {
    powercube: { wave: 0, draw: cube },
    catcomputer: { wave: 1, draw: cat },
    factory: { wave: 2, draw: (t) => { rack(-5, 39, 25, 7); rack(151, 41, 24, 7); press(t); screen(111, 98, 19, true, t); } },
  };
  const paint = (kind, t) => {
    const wall = ctx.createLinearGradient(0, 0, 0, H);
    for (const [at, k] of [[0, 0], [0.22, 1], [0.55, 3], [0.84, 2], [1, 0]]) wall.addColorStop(at, PAL[k]);
    box(0, 0, W, H, wall);
    for (let k = 0; k * TILE < W; k++) for (const at of [2, 41, 139, 178]) {
      const x = at + k * TILE;
      box(x, 6, 9, 96, 1); box(x + 7, 11, 2, 79, 2); }
    for (let j = 0; j * 17 - 5 < (still ? W : 180); j++) {
      const x = j * 17 - 5, y = 76 - round(12 * sin(j * 7.17 + SCENES[kind].wave));
      box(x, y, 15, 66, 2); box(x + 2, y + 3, 9, 2, 3);
    }
    box(0, 0, W, 6, 0); box(0, 5, W, 1, 2);
    if (!still) { cable(-7, 30, 34, 3, 0.82, t); cable(24, 19, 44, 2, 0, t); cable(134, 27, 35, 3, 0.19, t); cable(159, 15, 22, 2, 0, t); }
    if (!still) glow(90, 64, 56, 7, 0.19);
    SCENES[kind].draw(t);
    box(0, 114, W, 30, 1); box(0, 114, W, 2, 3);
    if (still) return;
    screen(13, 98, 21, true, t); screen(37, 100, 18, false, t);
    rack(134, 96, 18, 3); rack(162, 89, 31, 4);
  };

  // w, h: the size of the picture to fill. scroll: how far the level has moved along.
  const draw = (kind, to, w, h, scroll, t) => {
    still = kind === "powercube";
    W = still ? max(1, Math.ceil(w * H / h)) : TILE;
    let one = tiles[kind];
    if (!one) {
      const c = document.createElement("canvas");
      c.height = H;
      one = tiles[kind] = { c, ctx: c.getContext("2d"), at: -1 };
    }
    if (one.c.width !== W) { one.c.width = W; one.at = -1; }
    const frame = floor(((t % LOOP) + LOOP) % LOOP * FPS);
    if (frame !== one.at) {
      ctx = one.ctx;
      PAL = PALS[kind];
      paint(kind, frame / FPS);
      one.at = frame;
    }
    const wide = max(1, round(W * h / H)), was = to.imageSmoothingEnabled;
    to.imageSmoothingEnabled = false;
    if (still) to.drawImage(one.c, 0, 0, wide, h);
    else for (let x = -round(((scroll * 0.2) % wide + wide) % wide); x < w; x += wide) to.drawImage(one.c, x, 0, wide, h);
    to.imageSmoothingEnabled = was;
  };

  return { draw };
})();
