// Block Dash play screen: the Mysterious potion and the Tiny arena.
//
// The potion's bottle keeps changing colour. Run near it and the game stops
// for a moment: you reach out your hand, grab it, drink it and shrink. Then
// you're in the level's Tiny arena (drawn in the Level Maker's 🧪 Tiny arena
// tab), where every block is giant: each pixel of a block's picture is one
// square, so you're about 1 pixel tall. You get through the giant blocks by
// the tunnels and cracks carved into them, and tiny diamonds can hide in
// there, along with mini blocks (ordinary blocks your size). A Grow potion stands across the far end: touch it and you grow back,
// in the level, as far along as you got in the Tiny arena (each 16 squares
// in there is one block out here), like a shortcut. Dying in there puts the
// level back, like the Sift.
//
// Part of showPlay in blockdash.js, which calls this once per level played.
// S holds the play screen's changing values, P the helpers shared between
// the play files, BD blockdash.js's own constants.
window.BDPlayTiny = (S, P, BD) => {
  "use strict";
  const {
    AIR, Art, baseOf, drawTile, GROW_POTION, isSolid, JUMP_V, PLAYER_H, PLAYER_W, POTION, TILES,
    tinyArenaGrid, TINY_BG, TINY_PX
  } = BD;
  const { canvas, ctx, level, setFree, TS, VIEW_COLS } = P;

  const PX = 16; // a block's picture is 16 by 16 pixels; in the Tiny arena each is one square
  const REACH = 1.6; // how near you run to the potion to drink it, in blocks
  const DRINK_T = 1.6; // seconds: reach, grab, drink
  // Then the giant world, first at the size of ordinary blocks (as in the Level
  // Maker) with you your usual size in it. You shrink, and the camera follows
  // you down, so you can tell how small you've got.
  const SHRINK_T = 1.1, ZOOM_T = 1.5; // seconds: you shrink, then the camera zooms in
  // How big a square is drawn while you're tiny (1 = a block's usual size).
  // Far enough back that a whole giant block (16 squares) fits on the screen.
  const TINY_ZOOM = 0.6;
  const GROW_FROM_END = 6; // the Grow potion stands this many squares before the far end

  // the level is put aside while you're tiny (as for the Sift)
  const WORLD = ["grid", "template", "looks", "width", "movers", "shooters", "bullets", "spawners", "blazes", "critters", "arrows",
    "fireballs", "watchers", "mobs", "plats", "fallers", "slides", "doorsLanded", "powered", "camX", "camY", "free", "risers",
    "souls", "flyCats", "tossed", "gifts", "potions"];
  const FRESH = ["movers", "shooters", "bullets", "spawners", "blazes", "fireballs", "watchers", "mobs", "plats", "fallers",
    "slides", "doorsLanded", "critters", "arrows", "risers", "souls", "flyCats", "tossed", "gifts", "potions"];

  S.potions = [];
  S.drink = null; // the drinking animation, while it plays
  S.tiny = null; // while you're in the Tiny arena: what to put back
  S.shrink = 1; // how big the player is drawn (the shrinking after a drink)
  S.zoom = 1; // how big the world is drawn
  let pic = null; // the whole giant world, one dot a square, for while the camera is far away

  const addPotion = (ch, x, y) => S.potions.push({ ch, x, y });
  const resetPotions = () => {
    S.potions = [];
    S.drink = null;
    S.shrink = 1;
    S.zoom = 1;
  };

  // ---- the giant pixels ----
  // A block's picture as 16x16 colours (null: see-through). Read once per
  // look. If it can't be read, the block is one flat colour.
  const pixelCache = new Map();
  const pixelsOf = (look) => {
    if (pixelCache.has(look)) return pixelCache.get(look);
    let px = null;
    try {
      const got = Art.getPixels(look);
      if (got && got.w === PX && got.h === PX && got.px.some((c) => c)) px = got.px;
    } catch (e) { /* not readable */ }
    pixelCache.set(look, px);
    return px;
  };
  const darker = (hex) => {
    const n = parseInt(hex.slice(1), 16);
    const f = (v) => Math.round(v * 0.35).toString(16).padStart(2, "0");
    return "#" + f(n >> 16) + f((n >> 8) & 255) + f(n & 255);
  };
  // a crack mask: 16 rows of 4 hex digits, one bit per pixel (set = carved out)
  const carved = (mask, px, py) => !!mask && (parseInt(mask.substr(py * 4, 4), 16) >> (15 - px)) & 1;

  // Build the giant world from the Tiny arena's blocks: solid blocks become
  // solid pixels, others see-through ones you pass in front of; carved
  // pixels are cracks; tiny diamonds sit in them.
  const buildTiny = () => {
    const blocks = tinyArenaGrid(level.tiny);
    const bh = blocks.length, bw = blocks[0].length;
    const W = bw * PX, Hh = bh * PX;
    const grid = Array.from({ length: Hh }, () => Array(W).fill(AIR));
    const colors = new Array(W * Hh).fill(null);
    const cracks = level.tinyCracks || {};
    let start = null;
    for (let by = 0; by < bh; by++) {
      for (let bx = 0; bx < bw; bx++) {
        const ch = blocks[by][bx];
        if (baseOf(ch) === "P") { start = { x: bx * PX + PX / 2, y: (by + 1) * PX - 1 }; continue; }
        if (ch === AIR || !TILES[baseOf(ch)]) continue;
        const solid = isSolid(ch);
        const px = pixelsOf(ch);
        const mask = cracks[bx + "," + by];
        for (let py = 0; py < PX; py++) {
          for (let qx = 0; qx < PX; qx++) {
            const c = px ? px[py * PX + qx] : (solid ? "#7a7a86" : null);
            const x = bx * PX + qx, y = by * PX + py;
            if (carved(mask, qx, py)) {
              // a crack: you can go in, and it's dark inside
              if (c) { grid[y][x] = TINY_BG; colors[y * W + x] = darker(c); }
              continue;
            }
            if (!c) continue;
            grid[y][x] = solid ? TINY_PX : TINY_BG;
            colors[y * W + x] = c;
          }
        }
      }
    }
    // mini blocks: ordinary blocks, one pixel square each, so they're
    // your size in here: a mini spike hurts, a mini slime bounces
    for (const [k, ch] of Object.entries(level.tinyMinis || {})) {
      const [x, y] = String(k).split(",").map(Number);
      if (grid[y] && x >= 0 && x < W) { grid[y][x] = ch; colors[y * W + x] = null; }
    }
    for (const k of level.tinyGems || []) {
      const [x, y] = String(k).split(",").map(Number);
      if (grid[y] && x >= 0 && x < W && grid[y][x] !== TINY_PX) grid[y][x] = "d";
    }
    // the Grow potion: a curtain across the far end, so whichever way you
    // came, you can't miss it
    const gx = W - GROW_FROM_END;
    for (let y = 0; y < Hh; y++) if (grid[y][gx] !== TINY_PX) grid[y][gx] = GROW_POTION;
    // no start placed: on the first floor near the left edge
    if (!start) {
      for (let y = 0; y < Hh - 1 && !start; y++) if (grid[y][2] !== TINY_PX && grid[y + 1][2] === TINY_PX) start = { x: 2, y };
      if (!start) start = { x: 2, y: 0 };
    }
    return { grid, colors, start, W, bw };
  };

  // ---- going tiny, and growing back ----
  const startTiny = (pot) => {
    const back = { player: { ...S.player }, flying: S.flying, x: pot.x, y: pot.y };
    for (const k of WORLD) back[k] = S[k];
    const t = buildTiny();
    S.template = t.grid;
    S.grid = t.grid.map((r) => r.slice());
    S.looks = {};
    S.width = t.W;
    for (const k of FRESH) S[k] = [];
    S.powered = new Set();
    S.player.x = t.start.x + (1 - PLAYER_W) / 2;
    S.player.y = t.start.y + (1 - PLAYER_H);
    S.player.vy = 0;
    S.camX = 0;
    S.camY = Math.max(0, S.player.y - 6);
    S.flying = false;
    S.climb = null;
    S.warp = null;
    S.shrink = PX;
    S.zoom = 1 / PX;
    pic = null;
    S.tiny = { back, colors: t.colors, W: t.W, intro: 0 };
    lookAtYou();
    P.sparkle(S.player.x, S.player.y, ["#c48bff", "#7af0ff", "#ffffff"]);
  };
  // point the camera at you, whatever the zoom
  const lookAtYou = () => {
    const cols = VIEW_COLS / S.zoom, rows = canvas.height / TS / S.zoom;
    S.camX = Math.max(0, Math.min(S.player.x - cols * 0.32, S.width - cols));
    S.camY = Math.max(0, Math.min(S.player.y + PLAYER_H - (rows - 4), S.grid.length - rows));
  };
  // the shrinking: you, then the camera
  const introStep = (dt) => {
    const t = S.tiny;
    t.intro += dt;
    S.stopT = Math.max(S.stopT, 0.05); // stand still for it
    S.holding = false;
    const ease = (k) => k * k * (3 - 2 * k);
    const a = ease(Math.min(1, t.intro / SHRINK_T)), b = ease(Math.min(1, Math.max(0, (t.intro - SHRINK_T) / ZOOM_T)));
    S.shrink = Math.pow(PX, 1 - a);
    S.zoom = Math.pow(PX, b - 1) * Math.pow(TINY_ZOOM, b);
    if (t.intro >= SHRINK_T + ZOOM_T) {
      t.intro = null;
      S.shrink = 1;
      S.zoom = TINY_ZOOM;
      S.stopT = 0;
      BD.toast("🧪 You're TINY! Find the way through to the Grow potion");
    }
    lookAtYou();
  };

  // Where to put you back in the level, in column x: the free spot (with
  // something to stand on) nearest the row you drank at.
  const landing = (grid, x, nearY) => {
    let best = null;
    for (let y = 0; y < grid.length - 1; y++) {
      if (isSolid(grid[y][x]) || !isSolid(grid[y + 1][x])) continue;
      if (y > 0 && isSolid(grid[y - 1][x])) continue;
      if (best === null || Math.abs(y - nearY) < Math.abs(best - nearY)) best = y;
    }
    return best;
  };

  // home: you touched the Grow potion. Without it (you died in there), the
  // level is just put back for the respawn.
  const leaveTiny = (home) => {
    const t = S.tiny;
    if (!t) return;
    const tinyX = S.player.x;
    for (const k of WORLD) S[k] = t.back[k];
    setFree(t.back.free);
    S.flying = t.back.flying;
    S.tiny = null;
    S.climb = null;
    S.shrink = 1;
    S.zoom = 1;
    if (!home) return;
    // as far along as you got: 16 squares in there is one block out here
    let x = Math.min(S.width - 2, t.back.x + 1 + Math.floor(tinyX / PX));
    let y = landing(S.grid, x, t.back.y);
    // nowhere to stand there: try a little nearer, back to just past the potion
    while (y === null && x > t.back.x + 1) y = landing(S.grid, --x, t.back.y);
    if (y === null) { x = t.back.x + 1; y = t.back.y; }
    S.player = { ...t.back.player, x: x + (1 - PLAYER_W) / 2, y: y + 1 - PLAYER_H, vy: -JUMP_V * 0.4, onGround: false };
    P.sparkle(S.player.x, S.player.y + 0.5, ["#7af07a", "#ffffff", "#ffd54a"]);
    BD.toast("🧪 Big again!");
  };

  // ---- each step ----
  const near = (pot) => {
    const p = S.player;
    return Math.abs(p.x + PLAYER_W / 2 - (pot.x + 0.5)) < REACH && Math.abs(p.y + PLAYER_H / 2 - (pot.y + 0.5)) < REACH;
  };
  const tinyStep = (dt) => {
    if (S.state !== "run") return;
    if (S.drink) {
      const d = S.drink;
      d.t += dt;
      S.stopT = Math.max(S.stopT, 0.05); // stand still while you drink
      S.player.vy = Math.min(S.player.vy, 0);
      if (d.t >= DRINK_T) {
        S.drink = null;
        S.stopT = 0;
        startTiny(d.pot);
      }
      return;
    }
    if (!S.tiny) {
      const pot = S.potions.find((q) => !q.gone && near(q));
      if (pot) {
        pot.gone = true;
        S.drink = { t: 0, pot, face: pot.x + 0.5 >= S.player.x + PLAYER_W / 2 ? 1 : -1 };
      }
      return;
    }
    if (S.tiny.intro != null) { introStep(dt); return; }
    // touching the Grow potion?
    const p = S.player;
    for (let y = Math.floor(p.y); y <= Math.floor(p.y + PLAYER_H - 0.01); y++) {
      for (let x = Math.floor(p.x); x <= Math.floor(p.x + PLAYER_W - 0.01); x++) {
        if (S.grid[y] && S.grid[y][x] === GROW_POTION) { leaveTiny(true); return; }
      }
    }
  };

  // ---- drawing ----
  // the bottle's liquid keeps changing colour
  const liquid = (t, a = 1) => `hsla(${Math.floor((t * 90) % 360)}, 85%, 58%, ${a})`;
  // a bottle at (x, y), s across, with its liquid tinted; blocky, no circles
  const drawBottle = (x, y, s, tint) => {
    drawTile(ctx, POTION, x, y, s, S.time, false);
    const u = s / 16;
    ctx.fillStyle = tint;
    ctx.fillRect(x + u * 5, y + u * 8, u * 6, u * 6);
    ctx.fillRect(x + u * 4, y + u * 9, u * 8, u * 4);
  };
  // a pixel of the giant world (called by the level drawing for TINY_PX and TINY_BG)
  const drawPixel = (x, y, px, py) => {
    const c = S.tiny && S.tiny.colors[y * S.tiny.W + x];
    if (!c) return;
    ctx.fillStyle = c;
    const s = TS + 0.5 / S.zoom; // (a bit over: no hairline gaps between pixels)
    ctx.fillRect(px, py, s, s);
  };
  // From far away there are too many squares to draw one by one, so it's all
  // one picture. Returns false up close.
  const drawFar = () => {
    if (!S.tiny || S.zoom > 0.3) return false;
    if (!pic) {
      const { W, colors } = S.tiny;
      pic = document.createElement("canvas");
      pic.width = W;
      pic.height = colors.length / W;
      const c = pic.getContext("2d");
      colors.forEach((col, i) => { if (col) { c.fillStyle = col; c.fillRect(i % W, Math.floor(i / W), 1, 1); } });
    }
    Art.drawCrisp(ctx, pic, -S.camX * TS, 0, pic.width * TS, pic.height * TS);
    return true;
  };
  const drawPotions = () => {
    for (const pot of S.potions) {
      if (pot.gone) continue;
      const bob = Math.round(Math.sin(S.time * 3 + pot.x) * 2);
      drawBottle((pot.x - S.camX) * TS, pot.y * TS + bob, TS, liquid(S.time + pot.x, 0.85));
    }
    if (S.tiny) {
      // the Grow potion, big, where its curtain meets the floor you're on
      const gx = S.tiny.W - GROW_FROM_END;
      ctx.fillStyle = `rgba(122, 240, 122, ${0.18 + 0.1 * Math.sin(S.time * 5)})`;
      ctx.fillRect((gx - S.camX) * TS, 0, TS, S.grid.length * TS);
      let gy = Math.floor(S.player.y);
      while (gy < S.grid.length - 1 && S.grid[gy + 1][gx] !== BD.TINY_PX) gy++;
      drawTile(ctx, GROW_POTION, (gx - S.camX - 1) * TS, (gy - 2) * TS, TS * 3, S.time, false);
    }
    const d = S.drink;
    if (!d) return;
    // the drink: reach out, grab, bring it back, tip it up
    const p = S.player, k = d.t / DRINK_T;
    const hx = p.x + PLAYER_W / 2, hy = p.y + PLAYER_H * 0.45;
    const bx = d.pot.x + 0.5, by = d.pot.y + 0.5;
    const reach = k < 0.3 ? k / 0.3 : k < 0.5 ? 1 : Math.max(0, 1 - (k - 0.5) / 0.2);
    const ax = hx + (bx - hx) * reach, ay = hy + (by - hy) * reach;
    // the arm: little squares from you to your hand
    const steps = Math.max(1, Math.ceil(Math.hypot(ax - hx, ay - hy) * 5));
    ctx.fillStyle = "#f2c49b";
    for (let i = 0; i <= steps; i++) {
      const x = hx + ((ax - hx) * i) / steps, y = hy + ((ay - hy) * i) / steps;
      ctx.fillRect((x - S.camX) * TS - TS * 0.07, y * TS - TS * 0.07, TS * 0.14, TS * 0.14);
    }
    ctx.fillStyle = "#d9a27a";
    ctx.fillRect((ax - S.camX) * TS - TS * 0.12, ay * TS - TS * 0.12, TS * 0.24, TS * 0.24); // the hand
    // the bottle: where it stood, then in your hand, then over your head, tipped
    const s = TS * 0.7;
    let ox = (bx - S.camX) * TS - s / 2, oy = by * TS - s / 2, tilt = 0;
    if (k >= 0.3) { ox = (ax - S.camX) * TS - s / 2; oy = ay * TS - s * 0.8; }
    if (k >= 0.7) { ox = (hx - S.camX) * TS - s / 2 + d.face * TS * 0.15; oy = (p.y - 0.55) * TS; tilt = d.face * 2.3; }
    if (k < 0.95) {
      ctx.save();
      ctx.translate(ox + s / 2, oy + s / 2);
      ctx.rotate(tilt);
      drawBottle(-s / 2, -s / 2, s, liquid(S.time, 0.85));
      ctx.restore();
      if (k >= 0.72 && k < 0.9) { // gulp: drops falling in
        ctx.fillStyle = liquid(S.time);
        for (let i = 0; i < 3; i++) {
          const dy = ((S.time * 6 + i / 3) % 1) * TS * 0.35;
          ctx.fillRect((hx - S.camX) * TS - TS * 0.04, (p.y - 0.15) * TS + dy, TS * 0.08, TS * 0.08);
        }
      }
    }
  };

  return { addPotion, drawFar, drawPixel, drawPotions, leaveTiny, resetPotions, startTiny, tinyStep };
};
