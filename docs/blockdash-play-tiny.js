// Block Dash play screen: the Mysterious potion and the Tiny arena.
//
// The potion's bottle keeps changing colour. Run near it and the game stops
// for a moment: you reach out your hand, grab it, drink it and shrink. Then
// you're still in the same spot, but every block is giant (the Level Maker's
// 🧪 Tiny arena tab has a copy of the room, to edit and carve): each pixel of a block's picture is one
// square, so you're about 1 pixel tall. You get through the giant blocks by
// the tunnels and cracks carved into them, and tiny diamonds can hide in
// there, along with mini blocks (ordinary blocks your size). Touch a Grow potion (placed in the tab, giant or mini; without one, it
// stands across the far end) and you grow back,
// right there in the level (each 16 squares in there is one block out here).
// An older Tiny arena with its own Start is a separate place: it starts there. Dying in there puts the
// level back, like the Sift.
//
// Part of showPlay in blockdash.js, which calls this once per level played.
// S holds the play screen's changing values, P the helpers shared between
// the play files, BD blockdash.js's own constants.
window.BDPlayTiny = (S, P, BD) => {
  "use strict";
  const {
    AIR, Art, baseOf, clamp, CRITTERS, drawBackLayer, drawFrontLayer, drawTile, drawTree, ELEV_DOOR, firstPotion, GROW_POTION, H, isDoor, isHidden, isMob, isSolid, makeCritter, MINI_MOBS, JUMP_V, noteKey, overOf, PLAYER_H, PLAYER_W, POTION, TILES,
    tinyArenaGrid, TINY_BG, tinyCopy, tinyDrawn, TINY_PX, tinySpot, TREE, TREE_H, TREE_W
  } = BD;
  const { canvas, ctx, level, setFree, TS, VIEW_COLS } = P;

  const PX = 16; // a block's picture is 16 by 16 pixels; in the Tiny arena each is one square
  const REACH = 1.6; // how near you run to the potion to drink it, in blocks
  const DRINK_T = 1.6; // seconds: reach, grab, drink
  // Then nothing moves but you: you shrink where you stand, and the camera
  // follows you down, so you can tell how small you've got. Growing back is
  // the same, backwards.
  const SHRINK_T = 1.1, ZOOM_T = 1.5; // seconds: you shrink, then the camera zooms in
  // How big a square is drawn while you're tiny (1 = a block's usual size).
  // Far enough back that a whole giant block (16 squares) fits on the screen.
  const TINY_ZOOM = 0.6;
  const GROW_FROM_END = 6; // the Grow potion stands this many squares before the far end

  // the level is put aside while you're tiny (as for the Sift)
  const WORLD = ["grid", "template", "looks", "startLooks", "startNotes", "notes", "pistons", "flippersOn", "bgNow", "width", "movers", "shooters", "bullets", "spawners", "blazes", "critters", "arrows",
    "fireballs", "watchers", "mobs", "plats", "fallers", "slides", "doorsLanded", "powered", "camX", "camY", "free", "risers",
    "souls", "flyCats", "tossed", "gifts", "potions"];
  const FRESH = ["movers", "shooters", "bullets", "spawners", "blazes", "fireballs", "watchers", "mobs", "plats", "fallers",
    "slides", "doorsLanded", "critters", "arrows", "risers", "souls", "flyCats", "tossed", "gifts", "potions"];

  S.potions = [];
  S.drink = null; // the drinking animation, while it plays
  S.tiny = null; // while you're in the Tiny arena: what to put back
  S.shrink = 1; // how big the player is drawn (the shrinking after a drink)
  S.zoom = 1; // how big the world is drawn
  let pic = null; // the giant world from far away (farPic)

  const addPotion = (ch, x, y) => S.potions.push({ ch, x, y });
  const resetPotions = () => {
    S.potions = [];
    S.drink = null;
    S.shrink = 1;
    S.zoom = 1;
  };

  // ---- the giant pixels ----
  // A block's picture as colours (null: see-through). Read once per
  // look. If it can't be read, the block is one flat colour.
  const pixelCache = new Map();
  const pixelsOf = (look) => {
    if (pixelCache.has(look)) return pixelCache.get(look);
    let px = null;
    try {
      const got = Art.getPixels(look);
      if (got && got.px.some((c) => c)) px = got;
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

  // how many squares a block's picture covers, and where it starts (doors, trees and most mobs stand taller)
  const spread = (ch) => {
    if (isMob(ch)) return { w: 0.9, h: 2, dx: 0.05, dy: -1 };
    if (CRITTERS.includes(baseOf(ch))) { const c = makeCritter(baseOf(ch), 0, 0); return { w: c.w, h: c.h, dx: c.x, dy: c.y }; }
    return (BD.isTall(ch) ? { w: 1, h: 2, dx: 0, dy: -1 }
    : baseOf(ch) === TREE ? { w: TREE_W, h: TREE_H, dx: -(TREE_W - 1) / 2, dy: 1 - TREE_H } : { w: 1, h: 1, dx: 0, dy: 0 });
  };
  // the level as it was built, each block with its own look
  const levelBlocks = () => S.template.map((r, y) => r.map((ch, x) => S.startLooks[noteKey(x, y)] || ch));

  // Build the giant world: solid blocks become solid pixels, others
  // see-through ones you pass in front of; carved pixels are cracks; tiny
  // diamonds sit in them. The blocks are the ones in the Tiny arena tab, or a
  // copy of the level around this potion if nobody has opened that tab (or
  // it's for another potion). at: which part of the level it is (null: a
  // place of its own, with its own Start).
  const buildTiny = (pot) => {
    const lv = levelBlocks();
    // the potions are out of the template's way in S.potions; the first one has the tab
    const first = firstPotion(lv) || pot;
    const drawn = tinyDrawn(level.tiny) ? tinyArenaGrid(level.tiny) : null;
    const ownStart = !!drawn && drawn.some((r) => r.some((ch) => baseOf(ch) === "P"));
    const mine = !!drawn && (ownStart || (first.x === pot.x && first.y === pot.y));
    const at = ownStart ? null : tinySpot(lv, pot);
    const blocks = mine ? drawn : tinyCopy(lv, pot);
    const forTab = mine || (first.x === pot.x && first.y === pot.y); // the carving goes with the tab's room
    const cracks = (forTab && level.tinyCracks) || {}, minis = (forTab && level.tinyMinis) || {}, gems = (forTab && level.tinyGems) || [];
    const bh = blocks.length, bw = blocks[0].length;
    const W = bw * PX, Hh = bh * PX;
    const grid = Array.from({ length: Hh }, () => Array(W).fill(AIR));
    const colors = new Array(W * Hh).fill(null);
    const gx = W - GROW_FROM_END;
    let start = null;
    for (let by = 0; by < bh; by++) {
      for (let bx = 0; bx < bw; bx++) {
        const ch = blocks[by][bx];
        if (baseOf(ch) === "P") { start = { x: bx * PX + PX / 2, y: (by + 1) * PX - 1 }; continue; }
        if (ch === AIR || !TILES[baseOf(ch)] || (at && isHidden(ch))) continue; // (hidden: you can't see it in the level either)
        const solid = isSolid(ch), sp = spread(ch);
        const p = pixelsOf(overOf(ch) || ch);
        const pw = Math.round(sp.w * PX), ph = Math.round(sp.h * PX);
        for (let j = 0; j < ph; j++) {
          for (let i = 0; i < pw; i++) {
            const x = Math.round((bx + sp.dx) * PX) + i, y = Math.round((by + sp.dy) * PX) + j;
            if (!grid[y] || x < 0 || x >= W) continue;
            const c = p ? p.px[Math.floor((j + 0.5) * p.h / ph) * p.w + Math.floor((i + 0.5) * p.w / pw)] : (solid ? "#7a7a86" : null);
            // a Grow potion works anywhere in its square, see-through bits too (you'd run under the bottle)
            if (ch === GROW_POTION && grid[y][x] !== TINY_PX) { grid[y][x] = GROW_POTION; colors[y * W + x] = c; continue; }
            if (!c || (!solid && grid[y][x] === TINY_PX)) continue;
            // a crack: you can go in, and it's dark inside
            const cut = carved(cracks[Math.floor(x / PX) + "," + Math.floor(y / PX)], x % PX, y % PX);
            grid[y][x] = solid && !cut ? TINY_PX : TINY_BG;
            colors[y * W + x] = cut ? darker(c) : c;
          }
        }
      }
    }
    // the same spot: you start where you're standing
    if (at) {
      const x = clamp(Math.floor((S.player.x + PLAYER_W / 2 - at.x) * PX), 1, gx - 3);
      let y = clamp(Math.floor((S.player.y + PLAYER_H - at.y) * PX - 0.01), 0, Hh - 1);
      while (y > 0 && grid[y][x] === TINY_PX) y--;
      start = { x, y };
      if (!Object.keys(cracks).length && !Object.values(minis).some((ch) => ch !== GROW_POTION)) mouseHole(grid, colors, W, start, gx);
    }
    // mini blocks: ordinary blocks, one pixel square each, so they're
    // your size in here: a mini spike hurts, a mini slime bounces
    for (const [k, ch] of Object.entries(minis)) {
      const [x, y] = String(k).split(",").map(Number);
      if (grid[y] && x >= 0 && x < W) { grid[y][x] = ch; colors[y * W + x] = null; }
    }
    for (const k of gems) {
      const [x, y] = String(k).split(",").map(Number);
      if (grid[y] && x >= 0 && x < W && grid[y][x] !== TINY_PX) grid[y][x] = "d";
    }
    // No Grow potion placed ahead of you: it's a curtain across the far end,
    // so whichever way you came, you can't miss it
    const curtain = !start || !grid.some((r) => r.indexOf(GROW_POTION, start.x + 1) >= 0);
    if (curtain) for (let y = 0; y < Hh; y++) if (grid[y][gx] !== TINY_PX) grid[y][gx] = GROW_POTION;
    // no start placed: on the first floor near the left edge
    if (!start) {
      for (let y = 0; y < Hh - 1 && !start; y++) if (grid[y][2] !== TINY_PX && grid[y + 1][2] === TINY_PX) start = { x: 2, y };
      if (!start) start = { x: 2, y: 0 };
    }
    return { grid, colors, start, W, at, curtain };
  };
  // Nobody has carved a way yet: a little mouse hole through whatever is in
  // front of you, and planks over a pit, so there's always a way.
  const mouseHole = (grid, colors, W, start, gx) => {
    let y = start.y;
    for (let x = start.x; x <= gx + 1; x++) {
      for (let r = Math.max(0, y - 3); r <= y; r++) {
        if (grid[r][x] !== TINY_PX) continue;
        grid[r][x] = TINY_BG;
        colors[r * W + x] = darker(colors[r * W + x]);
      }
      let f = y;
      while (f < grid.length - 1 && grid[f + 1][x] !== TINY_PX) f++;
      for (let r = y; r <= f; r++) if (grid[r][x] === GROW_POTION) return; // you drop right into it: no planks over it
      if (f < grid.length - 1) { y = f; continue; }
      if (y >= grid.length - 1) y = grid.length - 2;
      grid[y + 1][x] = TINY_PX;
      colors[(y + 1) * W + x] = "#a87a4a";
    }
  };

  // ---- going tiny, and growing back ----
  const startTiny = (pot) => {
    const back = { player: { ...S.player }, flying: S.flying, x: pot.x, y: pot.y };
    for (const k of WORLD) back[k] = S[k];
    const t = buildTiny(pot);
    pic = t.at ? farPic(t) : null;
    const eye = t.at && { x: (S.camX - t.at.x) * PX, y: (S.camY - t.at.y) * PX }; // the level's camera, in tiny squares
    S.template = t.grid;
    S.grid = t.grid.map((r) => r.slice());
    S.looks = S.startLooks = {};
    S.notes = S.startNotes = {};
    S.pistons = {};
    S.width = t.W;
    for (const k of FRESH) S[k] = [];
    S.powered = new Set();
    S.player.x = t.start.x + (1 - PLAYER_W) / 2;
    S.player.y = t.start.y + (1 - PLAYER_H);
    S.player.vy = 0;
    S.flying = false;
    S.climb = null;
    S.warp = null;
    S.shrink = PX;
    S.zoom = 1 / PX;
    // mini Grow potions (your size), drawn with the potions
    const smallGrow = Object.entries(level.tinyMinis || {}).filter(([, ch]) => ch === GROW_POTION)
      .map(([k]) => k.split(",").map(Number)).filter(([x, y]) => t.grid[y] && t.grid[y][x] === GROW_POTION);
    // tiny mobs come alive like the level's own
    t.grid.forEach((r, y) => r.forEach((ch, x) => {
      if (!MINI_MOBS.includes(baseOf(ch))) return;
      if (ch !== baseOf(ch)) { S.looks[noteKey(x, y)] = ch; r[x] = S.grid[y][x] = baseOf(ch); }
      P.setupCell(x, y);
    }));
    S.tiny = { back, colors: t.colors, W: t.W, at: t.at, curtain: t.curtain, smallGrow, eye, intro: 0, growing: false };
    aim(0);
    P.sparkle(S.player.x, S.player.y, ["#c48bff", "#7af0ff", "#ffffff"]);
  };
  // Point the camera while you shrink or grow. b: 0 looks at the level just as
  // the level's own camera does, 1 is how it looks while you're tiny. In
  // between, you slide across the screen from one to the other.
  const aim = (b) => {
    const t = S.tiny, p = S.player, z = t.eye ? TINY_ZOOM : S.zoom;
    const cols = VIEW_COLS / z, rows = canvas.height / TS / z;
    const x = Math.max(0, Math.min(p.x - cols * 0.32, S.width - cols));
    const y = Math.max(0, Math.min(p.y + PLAYER_H - (rows - 4), S.grid.length - rows));
    if (!t.eye) { S.camX = x; S.camY = y; return; }
    const mix = (from, to) => (from / PX) * (1 - b) + to * z * b;
    S.camX = p.x - mix(p.x - t.eye.x, p.x - x) / S.zoom;
    S.camY = p.y - mix(p.y - t.eye.y, p.y - y) / S.zoom;
  };
  // the shrinking: you, then the camera. Growing: the camera, then you.
  const introStep = (dt) => {
    const t = S.tiny;
    t.intro += dt;
    S.stopT = Math.max(S.stopT, 0.05); // stand still for it
    if (!t.hold) t.hold = { x: S.player.x, y: S.player.y };
    Object.assign(S.player, t.hold, { vy: 0 }); // and don't fall meanwhile
    S.holding = false;
    const ease = (k) => k * k * (3 - 2 * k), all = SHRINK_T + ZOOM_T;
    const now = t.growing ? Math.max(0, all - t.intro * 1.5) : t.intro; // (growing is quicker)
    const a = ease(Math.min(1, now / SHRINK_T)), b = ease(Math.min(1, Math.max(0, (now - SHRINK_T) / ZOOM_T)));
    S.shrink = Math.pow(PX, 1 - a);
    S.zoom = Math.pow(PX, b - 1) * Math.pow(TINY_ZOOM, b);
    if (t.growing && now <= 0) { S.stopT = 0; leaveTiny(true); return; }
    aim(b);
    if (!t.growing && now >= all) {
      t.intro = t.hold = null;
      S.shrink = 1;
      S.zoom = TINY_ZOOM;
      S.stopT = 0;
      BD.toast("🧪 You're TINY! Find the way through to the Grow potion");
    }
  };
  // you touched the Grow potion
  const grow = () => {
    const t = S.tiny;
    if (!t.at) { leaveTiny(true); return; }
    const spot = growSpot(t), width = t.back.width, rows = t.back.grid.length;
    t.eye = { x: (clamp(spot.x - VIEW_COLS * 0.32, 0, Math.max(0, width - VIEW_COLS)) - t.at.x) * PX,
      y: (clamp(clamp(t.back.camY, spot.y + 1 - (H - 4), spot.y - 3), 0, Math.max(0, rows - H)) - t.at.y) * PX };
    t.growing = true;
    t.hold = null;
    t.intro = 0;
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

  // where in the level you grow back: right where you are, or for a Tiny arena
  // that's its own place, as far along as you got
  const growSpot = (t) => {
    const g = t.back.grid, along = Math.floor(S.player.x / PX);
    const nearY = t.at ? t.at.y + Math.floor(S.player.y / PX) : t.back.y;
    let x = Math.min(t.back.width - 2, t.at ? t.at.x + along : t.back.x + 1 + along);
    let y = landing(g, x, nearY);
    // nowhere to stand there: try a little nearer, back to just past the potion
    while (y === null && x > t.back.x + 1) y = landing(g, --x, nearY);
    return y === null ? { x: t.back.x + 1, y: t.back.y } : { x, y };
  };

  // home: you grew back. Without it (you died in there), the level is just
  // put back for the respawn.
  const leaveTiny = (home) => {
    const t = S.tiny;
    if (!t) return;
    const spot = home && growSpot(t);
    for (const k of WORLD) S[k] = t.back[k];
    setFree(t.back.free);
    S.flying = t.back.flying;
    S.tiny = null;
    S.climb = null;
    S.shrink = 1;
    S.zoom = 1;
    if (!home) return;
    S.player = { ...t.back.player, x: spot.x + (1 - PLAYER_W) / 2, y: spot.y + 1 - PLAYER_H, vy: -JUMP_V * 0.4, onGround: false };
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
        if (S.grid[y] && S.grid[y][x] === GROW_POTION) { grow(); return; }
      }
    }
    // ran right past the one that was placed (off the end would win the level)
    if (!S.tiny.curtain && p.x > S.tiny.W - 2) {
      if (S.creative || S.prank) { grow(); return; }
      BD.toast("🧪 You missed the Grow potion!");
      P.die("poof");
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
  // The giant world as one picture, one dot a square. For the same spot it has
  // the level around it too, so the screen is full while you shrink.
  const AROUND = 24; // blocks each way
  const farPic = ({ colors, W, at }) => {
    const cv = document.createElement("canvas");
    const lv = at ? levelBlocks() : null;
    const x0 = at ? Math.max(0, at.x - AROUND) : 0, y0 = at ? Math.max(0, at.y - AROUND) : 0;
    const bw = W / PX, bh = colors.length / W / PX;
    const x1 = at ? Math.min(lv[0].length, at.x + bw + AROUND) : bw, y1 = at ? Math.min(lv.length, at.y + bh + AROUND) : bh;
    cv.width = (x1 - x0) * PX;
    cv.height = (y1 - y0) * PX;
    const c = cv.getContext("2d");
    const ox = at ? (at.x - x0) * PX : 0, oy = at ? (at.y - y0) * PX : 0;
    if (at) {
      for (let y = y0; y < y1; y++) for (let x = x0; x < x1; x++) {
        const ch = lv[y][x], px = (x - x0) * PX, py = (y - y0) * PX;
        if (ch === AIR || ch === "P" || baseOf(ch) === POTION || isHidden(ch)) continue;
        if (baseOf(ch) === TREE) drawTree(c, ch, px, py, PX);
        else if (spread(ch).h !== 1) { const sp = spread(ch); Art.drawSprite(c, ch, px + sp.dx * PX, py + sp.dy * PX, sp.w * PX, sp.h * PX); }
        else drawTile(c, overOf(ch) || ch, px, py, PX, 0, false);
      }
      c.clearRect(ox, oy, W, colors.length / W); // the room itself, with its carving:
    }
    colors.forEach((col, i) => { if (col) { c.fillStyle = col; c.fillRect(ox + i % W, oy + Math.floor(i / W), 1, 1); } });
    return { cv, ox, oy };
  };
  // Drawn while the camera is far away. True: that's all of it; false: near
  // enough to draw the squares themselves (on top, while it's still moving).
  const drawFar = () => {
    if (!S.tiny || (S.tiny.intro === null)) return false;
    if (!pic) pic = farPic(S.tiny);
    Art.drawCrisp(ctx, pic.cv, (-S.camX - pic.ox) * TS, -pic.oy * TS, pic.cv.width * TS, pic.cv.height * TS);
    return S.zoom <= 0.3;
  };
  // the level's background blocks, giant too
  const drawTinyBack = () => drawGiant(P.backGrid, drawBackLayer);
  // and its foreground blocks
  const drawTinyFront = () => drawGiant(P.frontGrid, drawFrontLayer);
  const drawGiant = (layer, draw) => {
    const at = S.tiny.at, k = TS * PX;
    if (!at || !layer) return;
    ctx.save();
    ctx.translate(0, -at.y * k);
    draw(ctx, layer, Math.floor(S.camX / PX) + at.x, Math.ceil((S.camX + VIEW_COLS / S.zoom) / PX) + at.x,
      Math.floor(S.camY / PX) + at.y, Math.ceil((S.camY + H / S.zoom) / PX) + at.y + 1, k, -(S.camX + at.x * PX) * TS, S.time);
    ctx.restore();
  };
  // how far along the level the camera is
  const levelCamX = () => (S.tiny && S.tiny.at ? S.tiny.at.x + S.camX / PX : S.camX);
  const drawPotions = () => {
    for (const pot of S.potions) {
      if (pot.gone) continue;
      const bob = Math.round(Math.sin(S.time * 3 + pot.x) * 2);
      drawBottle((pot.x - S.camX) * TS, pot.y * TS + bob, TS, liquid(S.time + pot.x, 0.85));
    }
    if (S.tiny) {
      for (const [x, y] of S.tiny.smallGrow) drawTile(ctx, GROW_POTION, (x - S.camX) * TS, y * TS, TS, S.time, false);
    }
    if (S.tiny && S.tiny.curtain) {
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

  return { addPotion, drawFar, drawPixel, drawPotions, drawTinyBack, drawTinyFront, leaveTiny, levelCamX, resetPotions, startTiny, tinyStep };
};
