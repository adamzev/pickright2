// The Weird Update's special blocks (his idea: "special blocks that make it really
// complex appear"). While you play, they pop up ahead of you. Touch one and
// something goes weird for a few seconds; touch more and it all happens at once.
//
// They only change what you SEE. You go straight through them, and nothing about the
// level itself changes, so it can always still be beaten. You can dodge them too: jump
// over the low ones and run under the high ones.
//
// To add one: a line in KINDS, and what it does in drawWeirdBlocks (in the level) or
// weirdView (the whole picture).
//
// Part of showPlay in blockdash.js, which calls this once per level played.
window.BDWeirdBlocks = (S, P, BD) => {
  "use strict";
  const { Art, baseOf, clamp, drawPlayer, PLAYER_H, PLAYER_W, SOUL } = BD;
  const { canvas, ctx, hero, sparkle, TS, VIEW_COLS } = P;
  const calm = window.BDEffects.calm;

  const REST = [2.5, 4.5], FIRST = 1.5; // seconds between two; before the first
  const LONG = 6, MOST = 3, TURN = 0.35; // how long one lasts; most at once; seconds to turn the picture
  const AHEAD = 10; // blocks in front of you
  const KINDS = {
    flip: { color: "#ff4fa3", says: "🙃 UPSIDE DOWN!", view: true },
    mirror: { color: "#4fa8ff", says: "🪞 BACKWARDS!", view: true },
    tilt: { color: "#ff9a3c", says: "🌀 WOBBLY!", view: true },
    copies: { color: "#5fe07a", says: "👯 WHICH ONE IS YOU?" },
    dark: { color: "#8a7bff", says: "🔦 LIGHTS OUT!" },
    fakes: { color: "#ffe14f", says: "👻 FAKE BLOCKS!" },
  };
  const AIR = ".";

  let blocks = [], on = {}, rest = FIRST, last = null, attempt = null, past = [], seed = 0, high = false;
  const clear = () => { blocks = []; on = {}; rest = FIRST; past = []; };
  // not in boss fights and mini games: those are hard enough
  const allowed = () => !(S.inBoss || S.sift || S.box || S.mini || S.zombie || S.tiny || S.warp || S.inside || S.movie) &&
    !S.critters.some((c) => c.boss && !c.gone);
  const isAir = (x, y) => !!S.grid[y] && baseOf(S.grid[y][x] || "") === AIR;

  const place = () => {
    const p = S.player, dir = S.free ? S.face || 1 : S.runDir || 1, x = Math.floor(p.x + dir * AHEAD);
    if (x < 2 || x > S.width - 5) return false;
    for (let y = Math.max(1, Math.floor(p.y) - 2); y < Math.min(S.grid.length, Math.floor(p.y) + 6); y++) {
      if (!P.solidAt(x, y) || !isAir(x, y - 1)) continue;
      high = !high && Math.random() < 0.6 && isAir(x, y - 2) && isAir(x, y - 3); // never two high ones in a row
      const row = high ? y - 3 : y - 1;
      // in Creative the picture never turns, so your clicks still land where you point
      const kinds = Object.keys(KINDS).filter((k) => k !== last && !on[k] && !(S.creative && KINDS[k].view));
      last = kinds[Math.floor(Math.random() * kinds.length)];
      blocks.push({ kind: last, x, y: row, t: 0 });
      sparkle(x + 0.5, row + 0.5, [KINDS[last].color, "#ffffff"]);
      return true;
    }
    return false;
  };

  const weirdStep = (dt) => {
    if (!P.weird) return;
    if (attempt !== S.attempts) { attempt = S.attempts; clear(); }
    if (!allowed()) { clear(); return; }
    const p = S.player;
    past.unshift(p.y);
    past.length = Math.min(past.length, 120);
    for (const k of Object.keys(on)) { on[k].t += dt; if (on[k].t >= LONG) delete on[k]; }
    rest -= dt;
    if (rest <= 0) rest = Object.keys(on).length < MOST && place() ? REST[0] + Math.random() * (REST[1] - REST[0]) : 0.3;
    blocks = blocks.filter((b) => {
      b.t += dt;
      if (p.x < b.x + 0.95 && p.x + PLAYER_W > b.x + 0.05 && p.y < b.y + 0.95 && p.y + PLAYER_H > b.y + 0.05) {
        on[b.kind] = { t: 0 };
        seed = Math.floor(Math.random() * 1000);
        window.BDMusic.sfx("glitch");
        sparkle(b.x + 0.5, b.y + 0.5, [KINDS[b.kind].color, "#ffffff"]);
        return false;
      }
      return b.t < 12 && Math.abs(b.x - p.x) < AHEAD + 4;
    });
  };

  // One special block: a soul in a coloured box, doing what the block does
  const drawBlock = (kind, x, y, s) => {
    const u = s / 12, soul = (dx, dy, size, alpha) => { ctx.globalAlpha = alpha; Art.drawSprite(ctx, SOUL, dx - size / 2, dy - size / 2, size, size); ctx.globalAlpha = 1; };
    ctx.save();
    ctx.translate(x, y); // its middle
    ctx.fillStyle = "#0b0b14"; ctx.fillRect(-6 * u, -6 * u, 12 * u, 12 * u);
    ctx.fillStyle = KINDS[kind].color; ctx.fillRect(-5.4 * u, -5.4 * u, 10.8 * u, 10.8 * u);
    ctx.fillStyle = "#1b1b2c"; ctx.fillRect(-4 * u, -4 * u, 8 * u, 8 * u);
    if (kind === "flip") { ctx.scale(1, -1); soul(0, 0, 7.4 * u, 1); }
    else if (kind === "mirror") { soul(-2 * u, 0, 6 * u, 1); soul(2 * u, 0, 6 * u, 0.4); ctx.fillStyle = "#ffffff"; ctx.fillRect(-0.3 * u, -4 * u, 0.6 * u, 8 * u); }
    else if (kind === "tilt") { ctx.rotate(calm() ? 0.5 : Math.sin(S.time * 5) * 0.6); soul(0, 0, 7.4 * u, 1); }
    else if (kind === "copies") { soul(-2 * u, -1.6 * u, 4.6 * u, 1); soul(2 * u, -1.6 * u, 4.6 * u, 1); soul(0, 1.8 * u, 4.6 * u, 1); }
    else if (kind === "dark") { ctx.fillStyle = "#000000"; ctx.fillRect(-4 * u, -4 * u, 8 * u, 8 * u); soul(0, 0, 7.4 * u, 0.3); }
    else soul(0, 0, 7.4 * u, 0.5);
    ctx.restore();
  };
  // the level's fake blocks, the same ones until you touch another
  const isFake = (x, y) => { const v = Math.sin(x * 127.1 + y * 311.7 + seed * 7.7) * 43758.5453; return v - Math.floor(v) < 0.09; };

  const drawWeirdBlocks = () => {
    if (!P.weird || S.state === "dead") return;
    if (on.fakes) {
      const from = Math.max(0, Math.floor(S.camX)), to = Math.min(S.width - 1, Math.ceil(S.camX + VIEW_COLS / S.zoom)), p = S.player;
      ctx.save();
      ctx.globalAlpha = 0.6; // the tell: you can see through them, and they keep still
      for (let y = Math.max(0, Math.floor(S.camY)); y < Math.min(S.grid.length, Math.floor(S.camY) + 13); y++) for (let x = from; x <= to; x++) {
        if (!isFake(x, y) || !isAir(x, y)) continue;
        if (Math.abs(x + 0.5 - p.x - PLAYER_W / 2) < 1 && Math.abs(y + 0.5 - p.y - PLAYER_H / 2) < 1) continue; // gone when you get to it
        Art.drawSprite(ctx, SOUL, (x - S.camX) * TS, y * TS, TS, TS);
      }
      ctx.restore();
    }
    if (on.copies) {
      // they do what you did a moment ago, in front of you and behind you
      [[-1.7, 14], [1.7, 26], [3.4, 40]].forEach(([dx, ago]) => {
        const y = past[Math.min(ago, past.length - 1)] ?? S.player.y;
        drawPlayer(ctx, (S.player.x + dx - S.camX) * TS, y * TS, PLAYER_W * TS, PLAYER_H * TS, S.player.onGround ? 0 : S.rot, hero);
      });
    }
    for (const b of blocks) {
      const pop = calm() ? 1 : Math.min(1, b.t / 0.25), bob = calm() ? 0 : Math.sin(S.time * 4 + b.x) * 0.06;
      drawBlock(b.kind, (b.x + 0.5 - S.camX) * TS, (b.y + 0.5 + bob) * TS, TS * 1.15 * pop);
    }
  };

  const copy = document.createElement("canvas");
  // 0 to 1: how far into it we are (it turns there and back)
  const amount = (e) => (!e ? 0 : calm() ? 1 : clamp(Math.min(e.t, LONG - e.t) / TURN, 0, 1));
  // Once the whole picture is drawn: lights out, then turn it, then say what's going on (never turned)
  const weirdView = () => {
    if (S.state !== "run" || !Object.keys(on).length) return;
    const W = canvas.width, H = canvas.height;
    ctx.save();
    if (on.dark) {
      const s = TS * S.zoom, x = (S.player.x + 2 - S.camX) * s, y = (S.player.y + PLAYER_H / 2 - S.camY) * s, r = 5.2 * s, bit = s / 3;
      ctx.fillStyle = `rgba(2, 2, 8, ${0.95 * amount(on.dark)})`;
      for (let top = 0; top < H; top += bit) { // a blocky ring of light round you
        const d = top + bit / 2 - y, half = Math.abs(d) < r ? Math.round(Math.sqrt(r * r - d * d) / bit) * bit : 0;
        if (!half) { ctx.fillRect(0, top, W, bit); continue; }
        ctx.fillRect(0, top, Math.max(0, x - half), bit);
        ctx.fillRect(x + half, top, Math.max(0, W - x - half), bit);
      }
    }
    if (on.flip || on.mirror || on.tilt) {
      if (copy.width !== W || copy.height !== H) { copy.width = W; copy.height = H; }
      const g = copy.getContext("2d");
      g.clearRect(0, 0, W, H);
      g.drawImage(canvas, 0, 0);
      ctx.fillStyle = "#03040a";
      ctx.fillRect(0, 0, W, H);
      ctx.translate(W / 2, H / 2);
      const lean = amount(on.tilt);
      if (lean) { ctx.rotate(lean * (calm() ? 0.08 : Math.sin(on.tilt.t * 2.6) * 0.12)); ctx.scale(1 - lean * 0.14, 1 - lean * 0.14); } // (a bit smaller, so the floor never tips off the screen)
      ctx.scale(1 - 2 * amount(on.mirror), 1 - 2 * amount(on.flip));
      ctx.drawImage(copy, -W / 2, -H / 2);
    }
    ctx.restore();
    ctx.save();
    ctx.font = "bold 20px ui-monospace, monospace";
    ctx.textAlign = "left";
    ctx.textBaseline = "middle";
    Object.keys(on).forEach((k, i) => {
      const { says, color } = KINDS[k], y = 14 + i * 36, w = ctx.measureText(says).width + 20;
      ctx.fillStyle = "#0b0b14"; ctx.fillRect(12, y, w, 30);
      ctx.fillStyle = color; ctx.fillRect(12, y + 26, w * (1 - on[k].t / LONG), 4); // how long is left
      ctx.fillText(says, 22, y + 14);
    });
    ctx.restore();
  };

  return { drawWeirdBlocks, weirdStep, weirdView, weirdBlocks: { KINDS, blocks: () => blocks, on: () => on, touch: (k) => { on[k] = { t: 0 }; } } };
};
