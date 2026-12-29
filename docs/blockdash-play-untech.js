// Block Dash play screen: the Secret code screen (his design), for the end of
// the levels where technology takes over. Get to it and it tells you the whole
// code. The code un-technofies the world: 1s and 0s fly out of every block, and
// the technology turns into what it was before (his list: UNTECH in
// blockdash.js). Wires crumble to dust. Where a computer was, its 1s and 0s stay
// floating there: the survivors. Then you've won.
//
// Nothing flashes: the digits only fly up and fade.
window.BDPlayUntech = (S, P, BD) => {
  "use strict";
  const { AIR, baseOf, clamp, CODE_SCREEN, drawScreen, isSolid, PLAYER_H, PLAYER_W, SCREEN, SCREEN_W, UNTECH } = BD;
  const { canvas, ctx, TS } = P;
  const START = "5523", CODE = "55237983"; // the start is on the Computer screens; this is all of it (his)
  const NEAR = 3; // blocks before the screen's middle that it notices you (once you're on the ground)
  const GROW = 0.6, TYPE = 1, EACH = 0.35; // seconds: the screen comes up to you; the first new number; between numbers
  const FLY = 3.2, SPREAD = 0.09; // the first 1s and 0s fly; how much later for each block further away
  const UP = 1.5, OFF = 5.4, END = 8; // how long they fly for; the screen shuts down; done
  const DUST = { "\u0197": ["#b8281c", "#7a1410"], "\u019d": ["#3aa040", "#1a5a1e"], "\u019e": ["#3a68d0", "#183478"], "\u019f": ["#8a3ac8", "#4e1478"] }; // each wire's
  const SPECKS = 16, DROP = 22; // bits of dust in a wire; how fast they fall
  const hash = (n) => { const v = Math.sin(n * 91.7 + 3.3) * 43758.5453; return v - Math.floor(v); };

  const screens = [];
  P.level.rows.forEach((row, y) => [...row].forEach((ch, x) => { if (baseOf(ch) === CODE_SCREEN) screens.push([x, y]); }));

  const nearCode = () => {
    if (!screens.length || S.creative || S.inBoss || S.sift || S.tiny || S.box || S.mini || S.zombie) return false;
    const mid = S.player.x + PLAYER_W / 2;
    // (in the air it waits for you to land, but never lets you past it)
    const hit = screens.find(([x]) => mid >= x + 0.5 - (S.player.onGround ? NEAR : 0) && mid < x + 2);
    if (!hit) return false;
    S.state = "untech";
    S.holding = false;
    S.untech = { t: 0, x: hit[0], y: hit[1], done: 0, typed: 0, dust: [], left: [], vy: 0 };
    S.grid[hit[1]][hit[0]] = AIR; // (it's drawn here now, on its way up to you)
    return true;
  };

  // what a block is without technology
  const natural = (ch, x, y) => {
    const b = baseOf(ch), u = S.untech;
    if (UNTECH[b] === undefined) return ch;
    if (DUST[b]) u.dust.push([x, y, b, u.t]);
    if (b === SCREEN) u.left.push([x, y, u.t]);
    return UNTECH[b] || AIR;
  };
  // the block under this square that something falling would land on, or -1
  const landing = (x, y) => {
    for (let r = Math.max(0, y); r < S.grid.length; r++) if (S.grid[r][x] && isSolid(S.grid[r][x])) return r;
    return -1;
  };
  // if you were standing on a wire, you drop to what's under it
  const fall = (dt) => {
    const p = S.player, u = S.untech, feet = p.y + PLAYER_H;
    const tops = [Math.floor(p.x), Math.floor(p.x + PLAYER_W - 0.001)].map((x) => landing(x, Math.floor(feet + 0.001))).filter((r) => r >= 0);
    if (!tops.length) return;
    const top = Math.min(...tops);
    if (top - feet < 0.01) { u.vy = 0; return; }
    u.vy += DROP * dt;
    p.y = Math.min(top, feet + u.vy * dt) - PLAYER_H;
  };
  // The background and foreground are the same ones every time you play, so
  // those are changed in a copy, and put back when you start again
  let kept = null;
  const putBack = () => {
    if (!kept || S.state === "untech" || S.state === "win") return;
    [P.backGrid, P.frontGrid] = kept;
    kept = null;
    S.untech = null;
  };
  const from = (x, y) => Math.max(Math.abs(x - S.untech.x), Math.abs(y - S.untech.y)); // blocks away
  const updateUntech = (dt) => {
    const u = S.untech;
    u.t += dt;
    const typed = clamp(Math.floor((u.t - TYPE) / EACH) + 1, 0, CODE.length - START.length);
    if (typed > u.typed) { u.typed = typed; window.BDMusic?.sfx("drop"); }
    if (u.t >= FLY) {
      if (!u.done) {
        window.BDMusic?.sfx("crackle");
        kept = [P.backGrid, P.frontGrid];
        P.backGrid = P.backGrid && P.backGrid.map((r) => r.slice());
        P.frontGrid = P.frontGrid && P.frontGrid.map((r) => r.slice());
      }
      const far = u.t >= END ? Infinity : Math.floor((u.t - FLY) / SPREAD) + 1; // it's got this far (in the end, everywhere)
      for (const g of [S.grid, P.backGrid, P.frontGrid]) {
        if (g) g.forEach((r, y) => r.forEach((ch, x) => { const d = from(x, y); if (d >= u.done && d < far) r[x] = natural(ch, x, y); }));
      }
      u.done = far;
      fall(dt);
    }
    if (u.t < END) return;
    S.state = "run"; // (win only counts while running)
    P.win();
  };

  // ---- drawing ----
  const pic = (one) => { // a green digit with a dark edge, so it shows on any sky
    const c = document.createElement("canvas"), q = c.getContext("2d");
    c.width = 5; c.height = 7;
    const dots = (one ? [".#.", "##.", ".#.", ".#.", "###"] : ["###", "#.#", "#.#", "#.#", "###"]).flatMap((r, y) => [...r].map((d, x) => d === "#" && [x + 1, y + 1])).filter(Boolean);
    q.fillStyle = "#06301a";
    for (const [x, y] of dots) q.fillRect(x - 1, y - 1, 3, 3);
    q.fillStyle = "#3dff6e";
    for (const [x, y] of dots) q.fillRect(x, y, 1, 1);
    return c;
  };
  let pics = null;
  // 1s and 0s that stay where a computer was, w wide with its top at y, slowly
  // bobbing and changing. k: how much they've appeared
  const drawSurvivors = (x, y, w, k) => {
    const now = performance.now() / 1000, cell = w / 10;
    ctx.globalAlpha = clamp(k, 0, 1);
    for (let r = 0; r < 4; r++) {
      for (let c = 0; c < 10; c++) {
        const id = r * 10 + c, tick = window.BDEffects.calm() ? 0 : Math.floor(now * 0.5 + hash(id) * 9);
        const dx = Math.sin(now * 0.9 + id * 1.7) * cell * 0.12, dy = Math.sin(now * 1.3 + id * 2.3) * cell * 0.2;
        ctx.drawImage(pics[hash(id * 3.1 + tick) > 0.5 ? 1 : 0], Math.round(x + (c + 0.14) * cell + dx), Math.round(y + r * cell * 1.25 + dy), Math.round(cell * 0.72), Math.round(cell));
      }
    }
    ctx.globalAlpha = 1;
  };
  // a wire's dust, falling into a low heap on whatever is under it
  const drawDust = (b, t) => {
    for (const [x, y, kind, at] of S.untech.dust) {
      if (x < S.camX - 1 || x > S.camX + canvas.width / b + 1) continue;
      const land = landing(x, y), q = Math.max(2, Math.round(b / 10));
      for (let i = 0; i < SPECKS; i++) {
        const id = x * 31 + y * 13 + i * 5, side = hash(id), age = Math.max(0, t - at - 0.3 * hash(id + 0.4));
        const heap = 0.28 * (1 - Math.abs(side - 0.5) * 1.6) * hash(id + 0.7); // higher in the middle
        const start = y + hash(id + 0.2), end = land < 0 ? S.grid.length + 1 : land - heap - q / b;
        const at2 = Math.min(end, start + DROP / 2 * age * age);
        ctx.fillStyle = DUST[kind][i % 2];
        ctx.fillRect(Math.round((x + side * 0.92 - S.camX) * b), Math.round((Math.max(at2, Math.min(start, end)) - S.camY) * b), q, q);
      }
    }
  };
  const drawUntech = (z) => {
    putBack();
    if (!S.untech || (S.state !== "untech" && S.state !== "win")) return;
    const { t, x, y, typed } = S.untech, W = canvas.width, Hh = canvas.height, b = TS * z;
    pics = pics || [pic(false), pic(true)];
    ctx.save();
    ctx.imageSmoothingEnabled = false;
    if (t >= FLY) {
      drawDust(b, t);
      for (const [sx, sy, at] of S.untech.left) drawSurvivors((sx - 2 - S.camX) * b, (sy - 2 - S.camY) * b, SCREEN_W * b, (t - at) / 0.6);
      const x0 = Math.max(0, Math.floor(S.camX)), x1 = Math.min(S.width - 1, Math.ceil(S.camX + W / b));
      for (let gy = 0; gy < S.grid.length; gy++) {
        for (let gx = x0; gx <= x1; gx++) {
          // a square that was empty all along has nothing in it to fly out
          const was = S.template[gy] && S.template[gy][gx], back = kept && kept[0] && kept[0][gy] && kept[0][gy][gx];
          if ((!was || was === AIR) && (!back || back === AIR)) continue;
          for (let i = 0; i < 3; i++) {
            const id = gx * 53 + gy * 17 + i * 7, k = (t - FLY - from(gx, gy) * SPREAD - i * 0.12) / UP;
            if (k <= 0 || k >= 1) continue;
            const size = b * (0.4 + 0.2 * hash(id));
            const px = (gx + 0.5 - S.camX + (hash(id + 0.3) - 0.5) * (1 + k * 3)) * b, py = (gy + 0.5 - S.camY - k * (2 + 5 * hash(id + 0.6))) * b;
            ctx.globalAlpha = k < 0.6 ? 1 : (1 - k) / 0.4;
            ctx.drawImage(pics[hash(id + 0.9) > 0.5 ? 1 : 0], Math.round(px - size * 0.36), Math.round(py - size / 2), Math.round(size * 0.72), Math.round(size));
          }
        }
      }
      ctx.globalAlpha = 1;
    }
    // the screen, from where it stood up to the middle of yours, big enough to read
    const k = clamp(t / GROW, 0, 1), e = 1 - (1 - k) * (1 - k);
    const gone = t - OFF - 1.25; // the last computer: only its 1s and 0s are left
    const big = Math.min(W * 0.55, Hh * 0.8), w = SCREEN_W * b + (big - SCREEN_W * b) * e;
    const fx = (x + 0.5 - S.camX) * b, fy = (y - 2 - S.camY) * b;
    const words = START + CODE.slice(START.length, START.length + typed) + "?".repeat(CODE.length - START.length - typed);
    const sx = fx + (W / 2 - fx) * e - w / 2, sy = fy + (Hh * 0.07 - fy) * e;
    if (gone < 0) drawScreen(ctx, sx, sy, w / 80, t, t - OFF, 0, words);
    else drawSurvivors(sx, sy, w, gone / 0.4 + 0.2);
    ctx.restore();
  };

  return { nearCode, updateUntech, drawUntech };
};
