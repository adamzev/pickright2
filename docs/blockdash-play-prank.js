// Block Dash play screen: Daddy mode's fake glitches (his ideas), to make his dad
// say "wait, is the game broken?!"
//
// - You leave the screen behind: it stops following you, you run out of the
//   picture, and then it notices and rushes after you.
// - The block you land on changes into another one.
// - Your body turns into something random.
// - The % at the top goes backwards, even below zero.
//
// They come by surprise, one at a time (the blocks are extra). They're only looks:
// a changed block is always another plain solid block, so nothing gets impossible.
//
// Part of showPlay in blockdash.js, which calls this once per level played.
window.BDPlayPrank = (S, P, BD) => {
  "use strict";
  const { Art, CARDBOARD, CASTLE_WALL, clamp, CONCRETES, drawTile, FISH, SLEEPY_CAT } = BD;
  const REST = [4, 8]; // seconds of normal play between two glitches: from, to
  const LONG = { screen: 7, body: 4, percent: 5 }; // seconds (screen: at most)
  const GONE = 0.9, RUSH = 0.6; // out of the picture for this long, then this long to catch up
  const LAND_CHANCE = 0.5;
  const PLAIN = ["g", "s", "p", "n", "k", "e", CARDBOARD, CASTLE_WALL, ...CONCRETES];
  const BODIES = ["d", "t", "w", FISH, SLEEPY_CAT, "zombie", "boss"];
  const pick = (list, not) => { const l = list.filter((x) => x !== not); return l[Math.floor(Math.random() * l.length)]; };

  const inLevel = () => !(S.inBoss || S.sift || S.box || S.mini || S.zombie || S.tiny || S.warp || S.inside);
  // is there enough level left to run out of the picture?
  const roomToRun = () => S.player.x + (P.VIEW_COLS / S.zoom) * 1.6 < S.width;

  const start = () => {
    const kinds = ["body", "percent"].concat(inLevel() && roomToRun() ? ["screen"] : []);
    const kind = pick(kinds, S.prankLast);
    S.prankLast = kind;
    S.prankGlitch = { kind, t: 0, camX: S.camX, gone: 0, rush: null, from: Math.round(S.player.x / S.width * 100) };
    if (kind === "body") S.prankGlitch.body = S.prankBodyLast = pick(BODIES, S.prankBodyLast);
    window.BDMusic.sfx("glitch");
  };
  const prankTick = (dt) => {
    if (!S.prank || S.state !== "run") return;
    if (!S.player.onGround) S.prankAir = true; // so the next step on the ground is a landing
    const g = S.prankGlitch;
    if (!g) {
      if (S.prankRest == null) S.prankRest = REST[0] + Math.random() * (REST[1] - REST[0]);
      S.prankRest -= dt;
      if (S.prankRest <= 0) { S.prankRest = null; start(); }
      return;
    }
    g.t += dt;
    if (g.kind === "screen") {
      if (!inLevel()) { S.prankGlitch = null; return; }
      if (g.rush !== null) { g.rush += dt; if (g.rush >= RUSH) S.prankGlitch = null; return; }
      if (S.player.x > g.camX + P.VIEW_COLS / S.zoom) g.gone += dt;
      if (g.gone >= GONE || g.t >= LONG.screen) g.rush = 0;
    } else if (g.t >= LONG[g.kind]) S.prankGlitch = null;
  };

  // where the screen looks, and what the top says; update() has just set both
  const prankView = (setPct) => {
    const g = S.prankGlitch;
    if (!g) return;
    if (g.kind === "screen") {
      const k = g.rush === null ? 0 : clamp(g.rush / RUSH, 0, 1);
      S.camX = g.camX + (S.camX - g.camX) * k * k * (3 - 2 * k);
    } else if (g.kind === "percent") setPct(Math.round(g.from - g.t * 8));
  };

  // you're standing on this block: did you just land on it?
  const prankLand = (x, y) => {
    if (!S.prankAir) return;
    S.prankAir = false;
    const ch = S.grid[y][x];
    if (!PLAIN.includes(ch)) return; // only plain ground: never one that does something
    if (S.looks && S.looks[x + "," + y]) return; // or one he drew
    if (Math.random() >= LAND_CHANCE) return;
    S.grid[y][x] = pick(PLAIN, ch);
    P.sparkle(x + 0.5, y + 0.2, ["#b46bff", "#4fe0d8", "#ffffff"]);
  };

  const prankBody = () => (S.prank && S.prankGlitch && S.prankGlitch.body) || null;
  // cx, cy: the middle of you
  const drawPrankBody = (ctx, cx, cy, ts, rot) => {
    const key = prankBody(), s = ts * 1.15;
    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(rot);
    if (key === "boss" || key === "zombie") Art.drawSprite(ctx, key, -s * 0.4, -s * 0.6, s * 0.8, s * 1.1);
    else drawTile(ctx, key, -s / 2, -s / 2, s, S.time, false);
    ctx.restore();
  };

  return { prankTick, prankView, prankLand, prankBody, drawPrankBody };
};
