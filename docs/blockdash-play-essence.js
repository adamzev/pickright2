// Block Dash play screen: the Dark essence (his design). Floating black goo that
// ends the level: touch it and a creepy end animation plays, then you go
// straight on to the next level, or win if there isn't one.
//
// Cracks run out from it, goo pours down until everything is black, a light
// comes back on over a lonely chair... and the next time, the chair is gone.
// Everything fades softly: no flashing and no jump scares.
window.BDPlayEssence = (S, P, BD) => {
  "use strict";
  const { Art, baseOf, BIG, clamp, CUTSCENE, ESSENCE, H, PLAYER_H, PLAYER_W } = BD;
  const ESSENCE_SIZE = BIG[ESSENCE];
  const INSET = 0.25; // you have to be this far into the goo before it gets you
  const { canvas, ctx, level, TS } = P;
  const STEPS = 90; // how long the cracks are
  const COLS = 48; // the goo is drawn in squares this many to a screen
  const POUR = 1.1, BLACK = 3; // seconds: the goo starts to pour; all black
  const CHAIR = [3.3, 4.5], GONE = [4.9, 6]; // the light is on: with the chair, then without
  const END = 6.3;
  const CHAIR_KEY = "\u0219", LIGHT_KEY = "\u0216", EXIT_KEY = "\u0217";
  const hash = (n) => { const v = Math.sin(n * 127.1 + 11.7) * 43758.5453; return v - Math.floor(v); };
  // 0 to 1 and back to 0 between two times, softly
  const glow = (t, [a, b]) => clamp(Math.min((t - a) / 0.4, (b - t) / 0.35), 0, 1);

  // the cracks: jagged walks outwards, as steps from the essence
  const cracks = Array.from({ length: 9 }, (_, i) => {
    let x = 0, y = 0;
    const way = (i / 9) * Math.PI * 2 + hash(i) * 0.5, out = [];
    for (let k = 0; k < STEPS; k++) {
      const a = way + (hash(i * 50 + k) - 0.5) * 2.4;
      if (Math.abs(Math.cos(a)) > Math.abs(Math.sin(a))) x += Math.sign(Math.cos(a)); else y += Math.sign(Math.sin(a));
      out.push([x, y]);
    }
    return out;
  });

  // The goo is much bigger than its square: have you touched any part of it?
  const touchEssence = () => {
    const { x: px, y: py } = S.player, side = (ESSENCE_SIZE - 1) / 2;
    for (let y = Math.max(0, Math.floor(py)); y <= Math.min(S.grid.length - 1, Math.floor(py + PLAYER_H) + ESSENCE_SIZE - 1); y++) {
      for (let x = Math.max(0, Math.floor(px - side)); x <= Math.min(S.width - 1, Math.floor(px + PLAYER_W + side)); x++) {
        if (S.grid[y][x] !== ESSENCE) continue;
        if (px + PLAYER_W <= x - side + INSET || px >= x + 1 + side - INSET || py + PLAYER_H <= y + 1 - ESSENCE_SIZE || py >= y + 1) continue;
        if (S.crash && S.bossBack) { P.backFromBoss(); return true; } // another boss still ahead: like the End portal
        startEssence(x, y - side);
        return true;
      }
    }
    return false;
  };
  const startEssence = (x, y) => {
    S.state = "essence";
    S.holding = false;
    S.essence = { t: 0, x: x + 0.5, y: y + 0.5 };
  };
  const updateEssence = (dt) => {
    S.essence.t += dt;
    if (S.essence.t < END) return;
    S.essence = null;
    goStraightOn(true);
  };
  // after: what stays behind the win screen if there's no next level: true for
  // black, "code" for the green 1s and 0s
  const goStraightOn = (after) => {
    S.stayBlack = after;
    S.state = "run"; // (win only counts while running)
    S.straightOn = true; // like a cutscene (his idea): no win screen, on to the next level if there is one
    P.win();
    S.straightOn = false;
  };

  // z: how much the level is zoomed
  const drawEssence = (z) => {
    if (S.state === "win" && S.stayBlack === true) {
      ctx.fillStyle = "#0c0a10";
      ctx.fillRect(0, 0, canvas.width, canvas.height);
    }
    if (S.state !== "essence") return;
    const { t, x, y } = S.essence, W = canvas.width, Hh = canvas.height;
    const q = W / COLS, rows = Math.ceil(Hh / q);
    ctx.save();
    if (t < BLACK) {
      // the lights sink, twice, and don't quite come back
      ctx.fillStyle = `rgba(8, 6, 12, ${0.5 * clamp(t / 2, 0, 1) + 0.25 * Math.sin(clamp(t / 1.2, 0, 1) * Math.PI * 2) ** 2})`;
      ctx.fillRect(0, 0, W, Hh);
      const cx = Math.round(((x - S.camX) * TS * z) / q), cy = Math.round(((y - S.camY) * TS * z) / q);
      ctx.fillStyle = "#0c0a10";
      const far = clamp(t / 1.6, 0, 1) * STEPS, c2 = q / 2; // (cracks are half as thick as the goo)
      for (const c of cracks) for (let k = 0; k < far && k < c.length; k++) ctx.fillRect(cx * q + c[k][0] * c2, cy * q + c[k][1] * c2, c2 + 1, c2 + 1);
      // the goo swells from the essence and pours down from the top
      const p = clamp((t - POUR) / (BLACK - POUR - 0.15), 0, 1), swell = 1.5 + 26 * p * p;
      for (let i = 0; i < COLS; i++) {
        const drip = p <= 0 ? 0 : Math.ceil(rows * Math.min(1, p * (0.75 + 0.7 * hash(i >> 1)) + (p > 0.85 ? (p - 0.85) * 4 : 0)));
        for (let j = 0; j < rows; j++) {
          const near = Math.max(Math.abs(i - cx), Math.abs(j - cy)) + hash(i * 7 + j * 13) * 2 < swell;
          if (j >= drip && !near) continue;
          ctx.fillStyle = j === drip - 1 && !near ? "#2b2140" : hash(i * 31 + j * 17) > 0.96 ? "#1c1528" : "#0c0a10"; // shiny drips
          ctx.fillRect(i * q, j * q, q + 1, q + 1);
        }
      }
    } else {
      ctx.fillStyle = "#0c0a10";
      ctx.fillRect(0, 0, W, Hh);
      const chair = glow(t, CHAIR), gone = glow(t, GONE), on = Math.max(chair, gone);
      if (on > 0) {
        const s = Hh * 0.16, mid = W / 2, floor = Hh * 0.74;
        ctx.globalAlpha = on;
        // blocky steps of light under the lamp
        ctx.fillStyle = "rgba(255, 243, 184, 0.06)";
        for (let i = 0; i < 4; i++) ctx.fillRect(mid - s * (0.6 + i * 0.35), Hh * 0.2, s * (1.2 + i * 0.7), floor - Hh * 0.2);
        ctx.fillStyle = "#3a3222";
        ctx.fillRect(mid - s * 1.65, floor, s * 3.3, s * 0.12);
        Art.drawSprite(ctx, LIGHT_KEY, mid - s / 2, Hh * 0.12, s, s);
        Art.drawSprite(ctx, EXIT_KEY, mid + s * 1.9, Hh * 0.3, s, s);
        if (chair > 0) Art.drawSprite(ctx, CHAIR_KEY, mid - s / 2, floor - s, s, s);
      }
    }
    ctx.restore();
  };

  // The level after a Dark essence starts in its darkness, which seeps away down
  // into the ground (his idea). The level waits until it's gone; jump skips it.
  const SEEP = 3.6, SEEP_WAIT = 0.7; // seconds: all of it; still all black
  let seepT = window.BD_FROM_DARK ? 0 : SEEP;
  window.BD_FROM_DARK = false;
  const seeping = () => seepT < SEEP;
  const seep = (dt) => { seepT += dt; };
  const endSeep = () => { seepT = SEEP; };
  const drawSeep = () => {
    if (!seeping()) return;
    const W = canvas.width, Hh = canvas.height, q = W / COLS, rows = Math.ceil(Hh / q);
    const p = clamp((seepT - SEEP_WAIT) / (SEEP - SEEP_WAIT), 0, 1);
    for (let i = 0; i < COLS; i++) {
      // each strip sinks at its own speed; neighbours in twos, so it looks thick
      const top = Math.floor(rows * p * p * (1 + 0.9 * hash((i >> 1) + 40)) + p * 5 * hash(i + 90));
      for (let j = top; j < rows; j++) {
        // it comes apart a little just under its top edge
        if (p > 0 && j < top + 4 && hash(i * 19 + j * 7) > 0.55 + (j - top) * 0.12) continue;
        ctx.fillStyle = p > 0 && j === top ? "#2b2140" : hash(i * 31 + j * 17) > 0.96 ? "#1c1528" : "#0c0a10";
        ctx.fillRect(i * q, j * q, q + 1, q + 1);
      }
    }
  };

  // Cutscenes (his design): from the level's first Cutscene block on, it's like a
  // movie: black bars slide in, you can't jump, and the top bar goes away (but
  // not Pause, so you can always stop). Going by where you are, not by touching
  // the block, means a save point after it still starts you in the cutscene.
  const from = level.rows.reduce((least, row) => {
    const x = [...row].findIndex((ch) => baseOf(ch) === CUTSCENE);
    return x >= 0 && x < least ? x : least;
  }, Infinity);
  // The camera moves in closer in a cutscene, so the level fills the space
  // between the bars. TO GO BACK to the bars just covering the top and bottom
  // rows, make this line  const CLOSE_UP = false;  (adding ?oldbars to the
  // address shows it that way too, to compare).
  const CLOSE_UP = !new URLSearchParams(location.search).has("oldbars");
  const CLOSE_ROWS = 7; // how many rows of blocks fit between the bars
  // It's only how things are drawn: the real camera, and so the game, stays the same.
  const inCloseUp = (draw) => {
    if (!CLOSE_UP || !S.movieK || S.state === "win" || S.zoom !== 1) { draw(); return; }
    const was = [S.zoom, S.camX, S.camY], k = S.movieK * S.movieK * (3 - 2 * S.movieK);
    const most = Math.round(TS * (H - 2) / CLOSE_ROWS) / TS; // (whole pixels to a block: no gaps between them)
    const z = Math.round(TS * (1 + (most - 1) * k)) / TS;
    // the ground you're on is the lowest row you see, just over the bottom bar
    const low = clamp(S.movieFeet + 1, Math.min(CLOSE_ROWS, S.grid.length), S.grid.length);
    S.zoom = z;
    // both on whole pixels, and nudged so blocks land on whole pixels once
    // they're scaled up: otherwise thin lines show between them
    const cx = Math.round((S.player.x - (S.player.x - S.camX) / z) * TS);
    const cy = Math.round((S.camY + (low - (H - 1) / most - S.camY) * k) * TS);
    S.camX = cx / TS;
    S.camY = cy / TS;
    S.nudge = [cx * z - Math.round(cx * z), cy * z - Math.round(cy * z)];
    try { draw(); } finally { [S.zoom, S.camX, S.camY] = was; S.nudge = null; }
  };
  const updateMovie = (dt) => {
    S.stayBlack = false;
    // (arenas and other dimensions have their own maps; creative players can always jump)
    S.movie = S.player.x + PLAYER_W >= from && !S.creative && !S.inBoss && !S.sift && !S.tiny && !S.box && !S.mini && !S.zombie;
    const feet = S.player.y + PLAYER_H;
    S.movieFeet = S.movieK ? S.movieFeet + (feet - S.movieFeet) * Math.min(1, dt * 5) : feet; // (follows you up and down softly)
    S.movieK = clamp((S.movieK || 0) + (S.movie ? dt : -dt) / 0.6, 0, 1);
  };
  const drawMovie = () => {
    if (from === Infinity) return;
    P.playWrap.classList.toggle("movie", !!S.movie && S.state !== "win");
    if (!S.movieK || S.state === "win") return;
    const h = TS * S.movieK;
    ctx.fillStyle = "#000000";
    ctx.fillRect(0, 0, canvas.width, h);
    ctx.fillRect(0, canvas.height - h, canvas.width, h);
  };

  return { goStraightOn, touchEssence, updateEssence, drawEssence, updateMovie, drawMovie, inCloseUp, seeping, seep, endSeep, drawSeep };
};
