// Code 0, the forbidden code (his design, 2026-12-20).
//
// Touch the Code 0 block and the Galactic Monstrosity is released with its
// army. The game builds the battle itself (the same for everyone, so no one
// can make an easy one to farm): the Monstrosity flies after you and smashes
// through blocks, its army stands in the way, and an End portal at the far end
// is the escape. Get there and you win the level.
//
// Get defeated and the dice roll: 70% ARMAGEDDON (the sky goes dark and cracks
// in time and space rip the world apart; you start the level over), 30% the
// lucky ones get the epic level, where diamonds rain from the sky, and finishing
// it wins the cape.
window.BDPlayCode0 = (S, P, BD) => {
  "use strict";
  const { AIR, Art, clamp, COIN_VALUE, CRITTERS, H, PLAYER_H, PLAYER_W, REINFORCED } = BD;
  const { canvas, ctx, reset, setFree, TS, VIEW_COLS } = P;

  const ARMAGEDDON_CHANCE = 0.7;
  const INTRO_TIME = 1.8; // the CODE 0 warning before the battle
  const ARM_TIME = 4.5; // armageddon, before you start the level over
  const FIGHT_W = 70, EPIC_W = 90; // the battle's and the epic level's length, in blocks
  const CHASE = 2.6; // how fast the Monstrosity flies after you (you run at 7.5)
  const SHOOT = 2.2; // seconds between its ender bullets in this battle
  const RAIN_EVERY = 0.12, RAIN_FALL = 6; // diamond rain: a new one this often, falling this fast
  // You run about 7.5 blocks a second, so a diamond falling to your height
  // starts this far ahead of the screen it lands on, or you'd always be past it.
  const RAIN_AHEAD = 7.5 * (H / RAIN_FALL);
  const CAPE_KEY = "blockdash_cape_v1";
  const capeOwned = () => { try { return localStorage.getItem(CAPE_KEY) === "1"; } catch (e) { return false; } };
  // the Cape button on the Me page (blockdash.js) turns it off and on
  // (or another cape, picked there: blockdash-capes.js)
  const capeWorn = () => window.BDCapes.worn();
  S.cape = capeWorn();

  const [SLIME, SKELETON, SOLDIER] = CRITTERS;

  // The battle, built by the game: end stone, ledges to jump, the army along
  // the way, and the End portal (the escape) at the far end.
  const fightGrid = () => {
    const g = Array.from({ length: H }, (_, y) => Array(FIGHT_W).fill(y === H - 1 ? "e" : AIR));
    g[H - 2][2] = "P";
    for (let x = 12; x < FIGHT_W - 6; x += 9) for (let i = 0; i < 4; i++) g[H - 5 - (x % 2)][x + i] = "e";
    const army = [[10, SKELETON], [17, SLIME], [24, SOLDIER], [31, SKELETON], [38, SLIME], [44, SOLDIER],
      [50, SKELETON], [56, SOLDIER], [61, SLIME]];
    for (const [x, ch] of army) g[H - 2][x] = ch;
    g[H - 2][FIGHT_W - 3] = "E";
    g[H - 3][FIGHT_W - 3] = "E";
    return g;
  };

  // The epic level: grass, gentle steps up and down, and the End at the far end.
  const epicGrid = () => {
    const g = Array.from({ length: H }, (_, y) => Array(EPIC_W).fill(y === H - 1 ? "g" : AIR));
    g[H - 2][2] = "P";
    for (let x = 14, n = 0; x < EPIC_W - 10; x += 12, n++) for (let i = 0; i < 5; i++) g[H - 3 - (n % 2)][x + i] = "g";
    g[H - 2][EPIC_W - 3] = "E";
    return g;
  };

  // ----- touching the block: the warning first -----
  const enterCode0 = () => {
    S.code0 = { phase: "intro", t: 0 };
    S.state = "code0in";
    S.holding = false;
    S.moveL = S.moveR = false;
    window.BDStats?.tap("code 0", "pressed");
  };
  const updateCode0Intro = (dt) => {
    S.code0.t += dt;
    canvas.style.transform = window.BDEffects.calm() ? "" : `translate(${(Math.random() - 0.5) * 10}px, ${(Math.random() - 0.5) * 6}px)`;
    if (S.code0.t < INTRO_TIME) return;
    canvas.style.transform = "";
    S.code0 = { phase: "fight" };
    S.flying = false;
    P.enterArena(fightGrid());
  };

  // the battle starts (called when the arena (re)starts, like the other bosses)
  const startCode0 = () => {
    if (S.code0.phase === "epic") { setFree(false); S.boss = null; S.code0.drops = []; S.code0.dropT = 0; S.code0.gems = 0; return; }
    setFree(true);
    // it comes from behind you: run!
    S.boss = { galaxy: true, code0: true, x: -4, y: 2, t: 0, shootT: SHOOT };
    P.tellOnce("code0", "⚠️ CODE 0: the Galactic Monstrosity and its army! Run for the portal!");
  };

  // The Monstrosity in this battle: it flies after you and breaks blocks.
  // Returns true if you died this step.
  const updateMonstrosity = (dt, g, W, Hh) => {
    g.t += dt;
    const tx = S.player.x + PLAYER_W / 2, ty = S.player.y + PLAYER_H / 2;
    const dx = tx - g.x, dy = ty - (g.y + Hh / 2);
    const d = Math.hypot(dx, dy) || 1;
    g.x += (dx / d) * CHASE * dt;
    g.y = clamp(g.y + (dy / d) * CHASE * dt, 0, H - Hh);
    // everything it flies through breaks (except Reinforced deepslate and the portals)
    for (let y = Math.floor(g.y); y < Math.min(H, Math.ceil(g.y + Hh)); y++) {
      for (let x = Math.floor(g.x - W / 2); x < Math.ceil(g.x + W / 2); x++) {
        const ch = S.grid[y] && S.grid[y][x];
        if (!ch || ch === AIR || ch === REINFORCED || ch === "E") continue;
        S.grid[y][x] = AIR;
        if (Math.random() < 0.3) P.sparkle(x + 0.5, y + 0.5, ["#b46bff", "#7ee8ff", "#1a1850"]);
      }
    }
    g.shootT -= dt;
    if (g.shootT <= 0) {
      g.shootT = SHOOT;
      const right = tx > g.x;
      S.bullets.push({ x: g.x + (right ? W / 2 : -W / 2), y: clamp(ty, 0.5, H - 1.5), a: right ? 0 : Math.PI,
        life: (S.width + 2) / BD.ENDER_BULLET_SPEED, straight: true, ender: true, fromX: -1, fromY: -1 });
    }
    if (P.touches(g.x - W / 2 + 0.4, g.y + 0.5, g.x + W / 2 - 0.4, g.y + Hh - 0.3)) { P.die("delete", true); return true; }
    return false;
  };

  // Defeated in the battle: the dice roll.
  const code0Lost = () => {
    canvas.style.transform = "";
    S.boss = null;
    S.bullets = [];
    if (Math.random() < ARMAGEDDON_CHANCE) {
      window.BDStats?.tap("code 0", "armageddon");
      S.state = "armageddon";
      S.code0 = { phase: "armageddon", t: 0, cracks: makeCracks(), snap: null };
      return;
    }
    window.BDStats?.tap("code 0", "lucky");
    BD.toast("🍀 LUCKY! You found the EPIC LEVEL: diamonds are raining!");
    S.code0 = { phase: "epic" };
    P.enterArena(epicGrid());
  };

  // ----- armageddon -----
  // Cracks: jagged straight lines from the screen's edges toward the middle.
  const makeCracks = () => {
    const w = canvas.width, h = canvas.height, out = [];
    for (let i = 0; i < 9; i++) {
      const side = i % 4;
      let x = side === 0 ? 0 : side === 1 ? w : Math.random() * w;
      let y = side === 2 ? 0 : side === 3 ? h : Math.random() * h;
      const pts = [[x, y]];
      for (let s = 0; s < 8; s++) {
        x += (w / 2 - x) * 0.18 + (Math.random() - 0.5) * 90;
        y += (h / 2 - y) * 0.18 + (Math.random() - 0.5) * 90;
        pts.push([x, y]);
      }
      out.push(pts);
    }
    return out;
  };
  const updateArmageddon = (dt) => {
    const a = S.code0;
    a.t += dt;
    const k = clamp((a.t - 1) / 2, 0, 1);
    canvas.style.transform = window.BDEffects.calm() ? "" : `translate(${(Math.random() - 0.5) * 18 * k}px, ${(Math.random() - 0.5) * 12 * k}px)`;
    if (a.t < ARM_TIME) return;
    canvas.style.transform = "";
    S.code0 = null;
    BD.toast("💀 Armageddon. The world is gone: start again from the beginning");
    reset(true);
  };

  // ----- the epic level's diamond rain -----
  const updateCode0 = (dt) => {
    const c = S.code0;
    if (!c || c.phase !== "epic" || !c.drops) return false;
    c.dropT -= dt;
    while (c.dropT <= 0) {
      c.dropT += RAIN_EVERY;
      c.drops.push({ x: S.camX + RAIN_AHEAD * 0.8 + Math.random() * VIEW_COLS, y: -1 });
    }
    for (const d of c.drops) {
      d.y += RAIN_FALL * dt;
      if (!d.got && P.touches(d.x, d.y, d.x + 0.7, d.y + 0.7)) {
        d.got = true;
        S.score += COIN_VALUE.d;
        c.gems += COIN_VALUE.d;
        P.scoreEl.textContent = "💎 " + S.score;
        P.sparkle(d.x + 0.35, d.y + 0.35, ["#4fe0d8", "#b6fffa"]);
      }
    }
    c.drops = c.drops.filter((d) => !d.got && d.y < H + 1);
    return false;
  };

  // ----- drawing -----
  // in the world: the falling diamonds
  const drawCode0World = () => {
    const c = S.code0;
    if (!c || !c.drops) return;
    for (const d of c.drops) Art.drawSprite(ctx, "d", (d.x - S.camX) * TS, (d.y - (S.camY || 0)) * TS, TS * 0.7, TS * 0.7);
  };
  // over everything: the warning, and armageddon
  const drawCode0Over = () => {
    const c = S.code0;
    if (!c) return;
    const w = canvas.width, h = canvas.height;
    if (S.state === "code0in") {
      const on = !window.BDEffects.calm() && Math.floor(c.t * 6) % 2 === 0; // low effects: it just goes dark
      ctx.fillStyle = on ? "rgba(150, 0, 0, 0.55)" : "rgba(0, 0, 0, 0.55)";
      ctx.fillRect(0, 0, w, h);
      bigText("⚠ CODE 0 ⚠", h / 2 - 30, "#ff3b3b", 64);
      bigText("THE FORBIDDEN CODE", h / 2 + 40, "#ffffff", 26);
      return;
    }
    if (S.state !== "armageddon") return;
    // the sky goes dark
    ctx.fillStyle = `rgba(8, 0, 18, ${clamp(c.t / 1.5, 0, 0.85)})`;
    ctx.fillRect(0, 0, w, h);
    // the world rips apart: bands of it slide away from each other
    if (c.t > 2) {
      const k = clamp((c.t - 2) / 2, 0, 1);
      if (!c.snap) { c.snap = document.createElement("canvas"); c.snap.width = w; c.snap.height = h; }
      c.snap.getContext("2d").drawImage(canvas, 0, 0);
      ctx.fillStyle = "#05000c";
      ctx.fillRect(0, 0, w, h);
      const band = h / 6;
      for (let i = 0; i < 6; i++) {
        const shift = (i % 2 ? 1 : -1) * k * w * (0.08 + i * 0.03);
        ctx.drawImage(c.snap, 0, i * band, w, band, shift, i * band + (i - 2.5) * k * 14, w, band);
      }
    }
    // cracks in time and space
    const grow = clamp(c.t / 2.2, 0, 1);
    for (const pts of c.cracks) {
      const n = Math.max(1, Math.floor((pts.length - 1) * grow));
      for (const [width, color] of [[9, "#7b2fbe"], [3, "#f4f0ff"]]) {
        ctx.strokeStyle = color;
        ctx.lineWidth = width;
        ctx.beginPath();
        ctx.moveTo(pts[0][0], pts[0][1]);
        for (let i = 1; i <= n; i++) ctx.lineTo(pts[i][0], pts[i][1]);
        ctx.stroke();
      }
    }
    if (c.t > 1.2) bigText("ARMAGEDDON", h / 2 - 20, "#ff3b3b", 70);
    if (c.t > ARM_TIME - 0.8) {
      ctx.fillStyle = `rgba(0, 0, 0, ${clamp((c.t - (ARM_TIME - 0.8)) / 0.8, 0, 1)})`;
      ctx.fillRect(0, 0, w, h);
    }
  };
  const bigText = (text, y, color, size) => {
    ctx.font = `bold ${size}px ui-monospace, monospace`;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillStyle = "#000000";
    ctx.fillText(text, canvas.width / 2 + 4, y + 4);
    ctx.fillStyle = color;
    ctx.fillText(text, canvas.width / 2, y);
  };

  // The cape, worn behind you once won: blocky, red, flapping as you run.
  // (Drawn by code until he draws one in the Art Studio.)
  const drawCape = (x, y, w, h) => {
    if (!S.cape) return;
    const dir = S.free ? S.face || 1 : S.runDir || 1;
    if (S.cape.key !== "red") { window.BDCapes.blown(P.ctx, S.cape.key, x, y, w, h, dir, S.time); return; }
    const flap = Math.floor(S.time * 8) % 2;
    const px = w / 8;
    ctx.fillStyle = "#a8291f";
    const back = dir > 0 ? x - px * 2 : x + w - px * 2;
    ctx.fillRect(back, y + h * 0.3, px * 4, h * 0.55);
    ctx.fillStyle = "#d1402f";
    const tail = dir > 0 ? back - px * (2 + flap) : back + px * 4;
    ctx.fillRect(tail, y + h * (0.45 + flap * 0.05), px * (2 + flap), h * 0.4);
  };

  // Where the cape goes on a look drawn low down, on four legs, like the cats:
  // { back, neck } in the picture's own pixels, or null for one standing up.
  let capeFit = null; // { sprite, spot }, worked out once for each look
  const catCapeSpot = (sprite) => {
    if (!S.cape) return null; // no cape to fit
    if (capeFit && capeFit.sprite === sprite) return capeFit.spot;
    const w = sprite && (sprite.width || sprite.naturalWidth), h = sprite && (sprite.height || sprite.naturalHeight);
    if (!w || !h) return null; // not loaded yet
    let spot = null;
    try {
      const cv = document.createElement("canvas");
      cv.width = w;
      cv.height = h;
      const c = cv.getContext("2d");
      c.drawImage(sprite, 0, 0);
      const px = c.getImageData(0, 0, w, h).data;
      const solid = (x, y) => px[(y * w + x) * 4 + 3] > 40;
      let left = w, right = -1, top = h, bottom = -1;
      for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (solid(x, y)) {
        left = Math.min(left, x); right = Math.max(right, x); top = Math.min(top, y); bottom = Math.max(bottom, y);
      }
      if (right >= 0 && bottom - top + 1 < h * 0.65) {
        const mid = Math.round(left + (right - left) * 0.45);
        let back = top;
        while (back < bottom && !solid(mid, back)) back++;
        spot = { back, neck: Math.round(left + (right - left) * 0.68), w, h };
      }
    } catch (e) { /* can't read the picture: the usual cape */ }
    capeFit = { sprite, spot };
    return spot;
  };
  // The cat's cape: tied at the neck, lying along its back, the end flapping
  // out behind. It turns with the cat. True if it drew one.
  const drawCatCape = (sprite, x, y, w, h, rot) => {
    const at = catCapeSpot(sprite);
    if (!at) return false;
    const u = w / at.w, v = h / at.h, flap = Math.floor(S.time * 8) % 2;
    ctx.save();
    ctx.translate(x + w / 2, y + h / 2);
    ctx.rotate(rot);
    ctx.translate(-w / 2, -h / 2);
    const box = (bx, by, bw, bh, col) => { ctx.fillStyle = col; ctx.fillRect(bx * u, by * v, bw * u, bh * v); };
    const { neck, back } = at, { main, dark, clasp } = S.cape;
    box(neck - 9 - flap, back - 1 - flap, 4 + flap, 2, main); // the end, flapping
    box(neck - 9 - flap, back + 1 - flap, 3 + flap, 1, dark);
    box(neck - 6, back - 1, 6, 2, main); // along the back
    box(neck - 6, back + 1, 6, 1, dark);
    box(neck - 1, back - 1, 1, 3, clasp); // the clasp at the neck
    ctx.restore();
    return true;
  };

  const winCode0 = () => {
    const c = S.code0;
    if (!c || c.phase !== "epic") return null;
    const first = !capeOwned();
    try { localStorage.setItem(CAPE_KEY, "1"); } catch (e) { /* ignore */ }
    S.cape = capeWorn();
    return { gems: c.gems || 0, capeFirst: first };
  };

  return {
    code0Lost, catCapeSpot, drawCape, drawCatCape, drawCode0Over, drawCode0World, enterCode0, startCode0, updateArmageddon,
    updateCode0, updateCode0Intro, updateMonstrosity, winCode0,
  };
};
