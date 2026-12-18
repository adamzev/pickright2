// Block Dash play screen: the Flying cat (a fish plus a flying
// cat gives you a diamond).
//
// A flying cat flies about at random, anywhere in the level it can fly: to a
// random spot, then another, changing its mind now and then. It goes round
// blocks, not through them. Fish you pick up still give coins, and now you also carry them
// (🐟 in the HUD, only in levels with a flying cat). Press E or Enter (or tap
// the 🐟 button, which shows only when a cat is in reach) to throw a fish: it
// arcs over to the nearest hungry cat, which catches it, says meow ❤ and
// sends you a diamond. Each cat takes one fish, then it's full and happy.
// Touch a hungry cat with no fish and a thought bubble shows what it wants.
// Cats never hurt you.
//
// Part of showPlay in blockdash.js, which calls this once per level played.
// S holds the play screen's changing values, P the helpers shared between
// the play files, BD blockdash.js's own constants.
window.BDPlayFlyCat = (S, P, BD) => {
  "use strict";
  const { Art, baseOf, drawTile, el, FISH, FLY_CAT, PLAYER_H, PLAYER_W } = BD;
  const { ctx, level, scoreEl, sparkle, tellOnce, TS } = P;

  // it flies about at random, anywhere in the level it can fly
  const HOP = 5; // the next spot it flies to is at most this far away, in blocks
  const FLY_SPEED = 2.6; // blocks a second
  const CAT_W = 1, CAT_H = 0.75;
  const REACH = 9; // how far you can throw a fish, in blocks
  const TOSS_T = 0.6, GIFT_T = 0.5; // seconds a fish flies to the cat, and a diamond to you
  const DIAMOND = 10; // coins, like a diamond you pick up

  S.flyCats = [];
  S.tossed = []; // fish on their way to a cat
  S.gifts = []; // diamonds on their way to you

  // would the cat, at x, y, be in a block or off the level?
  const blocked = (x, y) => {
    if (x < 0 || y < 0 || x + CAT_W > S.width || y + CAT_H > S.grid.length) return true;
    for (const [cx, cy] of [[x, y], [x + CAT_W - 0.01, y], [x, y + CAT_H - 0.01], [x + CAT_W - 0.01, y + CAT_H - 0.01]]) {
      if (P.solidAt(Math.floor(cx), Math.floor(cy))) return true;
    }
    return false;
  };
  // a random spot a little way off, from wherever it is now: so bit by bit
  // it can end up anywhere
  const pickSpot = (c) => {
    for (let i = 0; i < 8; i++) {
      const x = c.x + (Math.random() * 2 - 1) * HOP, y = c.y + (Math.random() * 2 - 1) * HOP;
      if (blocked(x, y)) continue;
      c.tx = x;
      c.ty = y;
      break;
    }
    c.wait = 0.6 + Math.random() * 1.4; // then changes its mind and picks another
  };
  // flies straight at its spot, and picks a new one when it gets there, or
  // when a block's in the way
  const place = (c, dt) => {
    const dx = c.tx - c.x, dy = c.ty - c.y, d = Math.hypot(dx, dy);
    const step = FLY_SPEED * dt;
    c.wait -= dt;
    if (d <= step || c.wait <= 0) {
      if (d <= step) { c.x = c.tx; c.y = c.ty; }
      pickSpot(c);
      return;
    }
    const nx = c.x + (dx / d) * step, ny = c.y + (dy / d) * step;
    if (blocked(nx, ny)) { pickSpot(c); return; }
    c.x = nx;
    c.y = ny;
    if (Math.abs(dx) > 0.05) c.face = dx > 0 ? 1 : -1;
  };
  const addFlyCat = (ch, x, y) => {
    const c = { ch, x0: x, y0: y, x: x + (1 - CAT_W) / 2, y: y + (1 - CAT_H) / 2, face: 1,
      fed: false, askT: 0, meowT: 0, heartT: 0 };
    c.tx = c.x; c.ty = c.y;
    pickSpot(c);
    S.flyCats.push(c);
  };
  const resetFlyCats = () => {
    S.flyCats = [];
    S.tossed = [];
    S.gifts = [];
  };

  // ---- the fish you carry ----
  const hasCats = level.rows.concat(level.arena || []).some((r) => [...r].some((ch) => baseOf(ch) === FLY_CAT));
  const fishEl = hasCats ? el("span", "score", "🐟 0") : null;
  const fishBtn = hasCats ? el("button", "small", "🐟 Throw") : null;
  const showFish = () => { if (fishEl) fishEl.textContent = "🐟 " + (S.fish || 0); };

  const mid = (c) => [c.x + CAT_W / 2, c.y + CAT_H / 2];
  const me = () => [S.player.x + PLAYER_W / 2, S.player.y + PLAYER_H / 2];
  // the nearest cat that hasn't had a fish (and isn't about to), in reach
  const target = () => {
    if (!S.player || S.state !== "run") return null;
    const [px, py] = me();
    let best = null, bestD = REACH;
    for (const c of S.flyCats) {
      if (c.fed || S.tossed.some((f) => f.cat === c)) continue;
      const [cx, cy] = mid(c);
      const d = Math.hypot(cx - px, cy - py);
      if (d < bestD) { best = c; bestD = d; }
    }
    return best;
  };
  const throwFish = () => {
    if (!(S.fish > 0)) return false;
    const cat = target();
    if (!cat) return false;
    S.fish--;
    showFish();
    const [x, y] = me();
    S.tossed.push({ cat, x0: x, y0: y, t: 0, x, y });
    return true;
  };
  if (fishBtn) {
    fishBtn.style.display = "none";
    fishBtn.addEventListener("pointerdown", (e) => { e.preventDefault(); throwFish(); });
  }

  const touching = (c) => {
    const p = S.player;
    return p.x < c.x + CAT_W && p.x + PLAYER_W > c.x && p.y < c.y + CAT_H && p.y + PLAYER_H > c.y;
  };

  const flyCatStep = (dt) => {
    for (const c of S.flyCats) {
      place(c, dt);
      if (c.askT > 0) c.askT -= dt;
      if (c.meowT > 0) c.meowT -= dt;
      if (c.heartT > 0) c.heartT -= dt;
      if (S.state === "run" && touching(c) && c.meowT <= 0) {
        c.meowT = 1.6;
        window.BDMusic.sfx("cat");
        if (!c.fed) {
          c.askT = 1.8; // a thought bubble with a fish in it
          if (S.fish > 0) tellOnce("flyCat", "It wants a fish! Press E (or 🐟) to throw one");
        }
      }
    }
    // fish arc over to their cat, which catches them wherever it's got to
    for (const f of S.tossed) {
      f.t += dt;
      const k = Math.min(1, f.t / TOSS_T);
      const [cx, cy] = mid(f.cat);
      f.x = f.x0 + (cx - f.x0) * k;
      f.y = f.y0 + (cy - f.y0) * k - Math.sin(Math.PI * k) * 1.8;
      if (k < 1) continue;
      f.done = true;
      const c = f.cat;
      c.fed = true;
      c.askT = 0;
      c.heartT = 2.5;
      c.meowT = 1.6;
      window.BDMusic.sfx("cat");
      sparkle(cx, cy, ["#ff6a8a", "#ffffff", "#ffd54a"]);
      S.gifts.push({ x0: cx, y0: cy + 0.3, t: 0, x: cx, y: cy });
    }
    S.tossed = S.tossed.filter((f) => !f.done);
    // and the diamond comes to you
    for (const g of S.gifts) {
      g.t += dt;
      const k = Math.min(1, g.t / GIFT_T);
      const [px, py] = me();
      g.x = g.x0 + (px - g.x0) * k;
      g.y = g.y0 + (py - g.y0) * k;
      if (k < 1) continue;
      g.done = true;
      S.score += DIAMOND;
      scoreEl.textContent = "💎 " + S.score;
      if (!S.creative) { window.BDBadges.add("diamonds", 1); BD.dailyNote?.("diamond", 1); }
      sparkle(px, py, ["#6ff2ff", "#ffffff", "#2fb8d6"]);
    }
    S.gifts = S.gifts.filter((g) => !g.done);
    if (fishBtn) {
      const show = S.fish > 0 && !!target();
      if ((fishBtn.style.display !== "none") !== show) fishBtn.style.display = show ? "" : "none";
    }
  };

  // ---- drawing ----
  const say = (text, color, size, x, y) => {
    ctx.font = `bold ${size}px ui-monospace, monospace`;
    ctx.textAlign = "center";
    ctx.textBaseline = "bottom";
    ctx.lineWidth = 3;
    ctx.strokeStyle = "rgba(0, 0, 0, 0.6)";
    ctx.strokeText(text, x, y);
    ctx.fillStyle = color;
    ctx.fillText(text, x, y);
  };
  // A thought bubble with a fish in it, over the cat. Rule: no
  // circles. So it's a blocky box with its corners cut off in steps, and two
  // little squares leading down to the cat.
  const bubble = (x, y) => {
    const u = Math.max(2, Math.round(TS / 16)); // one "pixel" of the bubble
    const w = u * 14, h = u * 12;
    const bx = Math.round(x - w / 2), by = Math.round(y - h - u * 4);
    const box = (px, py, pw, ph) => ctx.fillRect(bx + px * u, by + py * u, pw * u, ph * u);
    const shape = (grow) => {
      box(2 - grow, 0 - grow, 10 + 2 * grow, 12 + 2 * grow); // tall middle
      box(0 - grow, 2 - grow, 14 + 2 * grow, 8 + 2 * grow); // wide middle
      box(1 - grow, 1 - grow, 12 + 2 * grow, 10 + 2 * grow); // the steps at the corners
      box(4 - grow, 13 - grow, 2 + 2 * grow, 2 + 2 * grow); // the little squares
      box(2 - grow, 16 - grow, 1 + 2 * grow, 1 + 2 * grow);
    };
    ctx.fillStyle = "#333344";
    shape(1); // the outline
    ctx.fillStyle = "#ffffff";
    shape(0);
    drawTile(ctx, FISH, bx + u * 2, by + u, u * 10, S.time, false);
  };
  const drawFlyCats = () => {
    for (const c of S.flyCats) {
      const x = (c.x - S.camX) * TS, y = c.y * TS, w = CAT_W * TS, h = CAT_H * TS;
      if (x < -2 * TS || x > ctx.canvas.width + TS) continue;
      // a bit taller than a cat, to fit its wings; they flap
      const look = Math.floor(S.time * 6) % 2 ? "flyCat2" : FLY_CAT;
      ctx.save();
      if (c.face < 0) { ctx.translate(x + w, 0); ctx.scale(-1, 1); ctx.translate(-x, 0); }
      Art.drawSprite(ctx, c.ch === FLY_CAT ? look : c.ch, x, y - h / 3, w, h * 4 / 3);
      ctx.restore();
      if (c.askT > 0) bubble(x + w / 2, y - h / 3 - 2);
      else if (c.meowT > 0.8) say(c.fed ? "meow ❤" : "meow?", "#ffffff", 13, x + w / 2, y - h / 3 - 2);
      else if (c.heartT > 0) say("❤", "#ff6a8a", 16, x + w / 2, y - h / 3 - 2 - (2.5 - c.heartT) * 6);
    }
    for (const f of S.tossed) {
      const s = TS * 0.7;
      ctx.save();
      ctx.translate((f.x - S.camX) * TS, f.y * TS);
      ctx.rotate(f.t * 12);
      drawTile(ctx, FISH, -s / 2, -s / 2, s, S.time, false);
      ctx.restore();
    }
    for (const g of S.gifts) {
      const s = TS * 0.7;
      drawTile(ctx, "d", (g.x - S.camX) * TS - s / 2, g.y * TS - s / 2, s, S.time, false);
    }
  };

  return { addFlyCat, drawFlyCats, fishBtn, fishEl, flyCatStep, resetFlyCats, showFish, throwFish };
};
