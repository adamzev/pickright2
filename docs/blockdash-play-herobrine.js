// Block Dash play screen: Herobrine, a boss in four parts (his idea, and his order).
//
//   1 arrive: it goes dark, and you see his eyes. He can't be hurt yet
//   2 dragon: he brings back the Ender Dragon. It drops fire (a mark shows where), then
//             lands with a shockwave each way (jump it) and rests: hit it
//   3 code:   he summons the code monster. It throws 0s low (jump) and 1s high (stay down),
//             then it crashes: hit it. It's a stick figure with 2 swords and code flying around it
//   4 hero:   Herobrine himself. He teleports (his eyes show where first) and calls lightning
//             (the spot glows first), then he's out of power: hit him
// At 0 health he doesn't die, he gets away (his idea): he flies up, lightning strikes him,
// and he teleports away in a purple swirl. Nothing can hurt you while you watch.
//
// Each part is a save point. It's one creature all through: c.x, c.y, c.w and c.h are
// whichever of them you're fighting, and c.boss.part says which. He watches from the air
// until it's his turn. A wall shuts the way on until he's beaten.
//
// The sword, the "PRESS S!" sign and the health bar are the Giant robot's
// (blockdash-play-giantbot.js). Part of showPlay in blockdash.js, called once per level played.
window.BDPlayHerobrine = (S, P, BD) => {
  "use strict";
  const { Art, clamp, HEALTH_MAX, JUMP_V, noteKey, PLAYER_H, PLAYER_W, toast } = BD;
  const { canvas, ctx, explode, sparkle, TS } = P;
  const calm = window.BDEffects.calm;

  const HEALTH = 100, NEARLY = 35, WAKE = 9, ARENA_R = 9; // how close you come before he wakes; how far past him the wall is
  const MARK = 0.95, BOLT = 0.28, FALL_FROM = 9; // seconds of warning, seconds a bolt lasts, blocks up
  const WAVE_SPEED = 8, WAVE_LIFE = 1.6, NUM_SPEED = 7.5, EYES = 0.6; // EYES: seconds his eyes show before he's there
  const PARTS = {
    arrive: { w: 1, h: 2, name: "???", color: "#ffffff", first: "eyes", next: "dragon" },
    dragon: { w: 8, h: 4.5, name: "🐉 ENDER DRAGON", color: "#d99bff", first: "fly", next: "code", hi: "🐉 He brought back the ENDER DRAGON!", sfx: "dragon",
      bye: "🏆 You beat the Ender Dragon! Saved" },
    code: { w: 4, h: 4, name: "👾 CODE MONSTER", color: "#6dff7a", first: "throw", next: "hero", hi: "👾 He summoned the CODE MONSTER!", sfx: "glitch",
      bye: "🏆 You beat the code monster! Saved" },
    hero: { w: 1, h: 2, name: "⚡ HEROBRINE", color: "#ffffff", first: "hunt", next: "done", hi: "⚡ Now it's HEROBRINE!", sfx: "boom" },
  };
  const STAGES = { // seconds, what comes after, and what it says under the health bar
    eyes: [3.4, null, "👀 Something is watching you…"],
    comes: [1.6, null, "👀 Get ready!"],
    fly: [5, "drop", "🔥 Fire! Get off the purple marks!"],
    drop: [1.3, "rest", "⬇️ It's landing! Get ready to jump!"],
    rest: [4.2, "fly", "⚔️ It's resting! Hit it!"],
    throw: [5.2, "crash", "0 is low: jump! 1 is high: stay down!"],
    crash: [4, "throw", "⚔️ It crashed! Hit it!"],
    hunt: [6, "tired", "⚡ Lightning! Get off the glowing spots!"],
    tired: [3.8, "hunt", "⚔️ He's out of power! Hit him!"],
  };
  const AWAY = { up: 1.2, bolts: 1, swirl: 2.1, goes: 3, shut: 4.2, end: 4.8 }; // the ending, in seconds: when each bit starts (up: when he's all the way up)
  const OPEN = ["rest", "crash", "tired"];

  // the first ground at or under this spot, or null
  const groundAt = (x, y) => {
    for (let r = Math.max(0, Math.floor(y)); r < Math.min(S.grid.length, Math.floor(y) + 9); r++) if (P.solidAt(Math.floor(x), r)) return r;
    return null;
  };
  // room for him to stand here? The ground under him, or null
  const standAt = (x, floor) => {
    const g = groundAt(x, floor - 3);
    return g === null || P.solidAt(Math.floor(x), g - 1) || P.solidAt(Math.floor(x), g - 2) ? null : g;
  };
  const place = (c, mid, floor) => { c.x = mid - c.w / 2; c.y = floor - c.h; };

  const start = (c, stage) => {
    const b = c.boss;
    b.stage = stage;
    b.t = STAGES[stage][0];
    b.next = stage === "hunt" ? 0.7 : 0.9;
    b.open = OPEN.includes(stage); // open: your sword can hurt it
    b.says = STAGES[stage][2];
    b.shots = 0;
    if (b.open) b.drops = []; // nothing falls on you while it's your turn
    if (stage === "throw") b.soft = 0.8; // time to get clear as it wakes up again
    if (stage === "drop") { // it lands on the side you're not on
      const me = S.player.x + PLAYER_W / 2;
      b.to = b.home + (me < b.home ? 1 : -1) * 4;
    }
    if (stage === "tired") jumpTo(c, 3);
    if (stage === "crash") window.BDMusic.sfx("glitch");
  };
  // he teleports to about this far from you, on ground he can stand on
  const jumpTo = (c, far) => {
    const b = c.boss, me = S.player.x + PLAYER_W / 2, way = me < b.home ? 1 : -1;
    for (const x of [me + way * far, me - way * far, me + way * (far + 1.5), b.home]) {
      const at = clamp(x, b.home - ARENA_R, b.wall - 1), g = standAt(at, b.floor);
      if (g === null || Math.abs(at - me) < 1.6) continue;
      sparkle(c.x + c.w / 2, c.y + 1, ["#ffffff", "#8ff4ff", "#1a1a22"]);
      place(c, at, g);
      b.soft = EYES;
      window.BDMusic.sfx("pop");
      return;
    }
  };
  const startPart = (c, part) => {
    const b = c.boss, k = PARTS[part];
    Object.assign(b, { part, name: k.name, color: k.color, hp: HEALTH, shown: HEALTH, hurtT: 0, quiet: part === "arrive", drops: [], waves: [], nums: [], soft: 0 });
    c.w = k.w; c.h = k.h;
    place(c, b.home, b.floor - (part === "dragon" ? 5 : 0));
    start(c, part === "arrive" ? "eyes" : "comes");
    if (k.hi) { toast(k.hi); window.BDMusic.sfx(k.sfx); }
  };
  const save = (c, part) => {
    S.heroPart = { ...S.heroPart, [c.homeKey]: part };
    S.hp = HEALTH_MAX;
    P.saveHere(c.boss.spot.x, c.boss.spot.y);
  };
  const beaten = (c) => {
    const b = c.boss, k = PARTS[b.part];
    if (k.next === "done") { getAway(c); return; }
    for (let i = 0; i < 5; i++) explode(c.x + (i + 0.5) * c.w / 5, c.y + c.h * (i % 2 ? 0.25 : 0.7), [k.color, "#ffffff", "#8ff4ff", "#1a1a22"]);
    window.BDMusic.sfx("boom");
    toast(k.bye);
    save(c, k.next);
    startPart(c, k.next);
  };
  // The ending. (Saved first: you've won, whatever happens while you watch.)
  // over: no sword and no health bar any more (blockdash-play-giantbot.js)
  const getAway = (c) => {
    const b = c.boss, mid = Math.floor(c.x + c.w / 2);
    save(c, "done");
    Object.assign(b, { over: true, open: false, age: 0, drops: [], waves: [], nums: [], strike: 0, from: c.y, to: c.y });
    for (let i = 0; i < 5 && b.to > 1.5 && !P.solidAt(mid, Math.floor(b.to - 1)); i++) b.to--; // up, but not into a roof
    window.BDMusic.sfx("thud");
  };
  const ease = (k) => k * k * (3 - 2 * k);
  const during = (b, from, to) => clamp((b.age - from) / (to - from), 0, 1);
  const awayStep = (c, dt) => {
    const b = c.boss, was = b.age, now = (at) => was < at && b.age >= at;
    b.age += dt;
    c.y = b.from + (b.to - b.from) * ease(during(b, 0, AWAY.up));
    b.strike -= dt;
    if (b.age > AWAY.bolts && b.age < AWAY.goes && b.strike <= 0) { // (two a second at most: no fast flashing)
      b.strike = calm() ? 0.9 : 0.5;
      b.boltT = BOLT;
      window.BDMusic.sfx("crackle");
      sparkle(c.x + c.w / 2, c.y + 0.4, ["#ffffff", "#8ff4ff", "#fff4b4"]);
    }
    if (b.boltT > 0) b.boltT -= dt;
    if (now(AWAY.swirl)) window.BDMusic.sfx("galaxy");
    if (now(AWAY.shut)) { window.BDMusic.sfx("pop"); sparkle(c.x + c.w / 2, c.y + 1, ["#b46bff", "#7a2fd0", "#f4e8ff"]); }
    if (b.age < AWAY.end) return;
    c.gone = true;
    P.setFree(b.free);
    toast("👀 You won! But Herobrine got away…");
  };
  const wake = (c) => {
    const p = S.player, home = c.x + c.w / 2, floor = groundAt(home, c.y + c.h - 0.5) ?? c.y + c.h;
    c.awake = true;
    c.boss = { home, floor, wall: home + ARENA_R, free: S.free, beaten, dark: 0,
      spot: { x: Math.floor(p.x + PLAYER_W / 2), y: Math.floor(p.y + PLAYER_H - 0.1) } }; // where you come back to
    P.setFree(true);
    startPart(c, (S.heroPart && S.heroPart[c.homeKey]) || "arrive");
  };

  // Something that falls on you: the dragon's fire, or lightning. One where you are, then
  // one to the side, so there's always somewhere to go
  const dropOne = (c, kind) => {
    const b = c.boss, me = S.player.x + PLAYER_W / 2;
    const x = b.shots++ % 2 ? me + (Math.random() < 0.5 ? -1 : 1) * (2 + Math.random() * 2) : me, land = groundAt(x, b.floor - 4);
    if (land === null || x > b.wall) return;
    let top = land - 1; // under a low roof it starts just below that
    while (top > land - FALL_FROM && top > 0 && !P.solidAt(Math.floor(x), top - 1)) top--;
    b.drops.push({ kind, x, y: top, top, land, wait: MARK, vy: 0, t: 0 });
  };

  // Returns true if you died. hurt and touches: from blockdash-play-hazards.js
  const heroStep = (c, dt, { hurt, touches }) => {
    const p = S.player, me = p.x + PLAYER_W / 2;
    c.homeKey = c.homeKey || noteKey(Math.floor(c.x + c.w / 2), Math.floor(c.y + c.h - 0.5));
    if (!c.boss && S.heroPart && S.heroPart[c.homeKey] === "done") { c.gone = true; return false; } // beaten before your last save point
    if (!c.boss) { // (he waits until you're on the ground: that's where you'll come back to)
      if (Math.abs(me - c.x - c.w / 2) < WAKE && Math.abs(p.y + PLAYER_H - c.y - c.h) < 6 && p.onGround) wake(c);
      return false;
    }
    const b = c.boss, mid = c.x + c.w / 2, dir = me < mid ? -1 : 1, quick = b.hp <= NEARLY ? 0.75 : 1; // nearly beaten: it hurries
    b.dark = Math.min(1, b.dark + dt * 0.7);
    for (const k of ["hurtT", "soft", "shake"]) if (b[k] > 0) b[k] -= dt;
    if (S.swingT > 0) S.swingT -= dt;
    if (S.swingWait > 0) S.swingWait -= dt;
    if (b.shown > b.hp) b.shown = Math.max(b.hp, b.shown - 25 * dt);
    if (p.x + PLAYER_W > b.wall) p.x = b.wall - PLAYER_W;
    if (b.over) { awayStep(c, dt); return false; }
    b.t -= dt;
    b.next -= dt;
    c.face = b.part === "dragon" && b.stage === "fly" ? c.face : dir;

    if (b.stage === "fly" || (b.stage === "comes" && b.part === "dragon")) {
      b.sway = (b.sway || 0) + dt;
      const x = b.home - 1 + Math.sin(b.sway * 1.3) * 5 - c.w / 2;
      c.face = x < c.x ? -1 : 1;
      c.x += (x - c.x) * (1 - Math.exp(-dt * 4));
      c.y += (b.floor - 7.7 + Math.sin(b.sway * 2.6) * 0.4 - c.y) * (1 - Math.exp(-dt * 3));
      if (b.stage === "fly" && b.next <= 0 && b.t > 0.3) { b.next = 0.85 * quick; dropOne(c, "fire"); }
    } else if (b.stage === "drop") {
      c.x += (b.to - c.w / 2 - c.x) * (1 - Math.exp(-dt * 5));
      if (b.t < 0.45) c.y = Math.min(b.floor - c.h, c.y + 22 * dt); // down it comes
    } else if (b.stage === "throw") {
      if (b.next <= 0 && b.t > 0.3) {
        b.next = 1.15 * quick;
        const high = b.shots++ % 2 === 1;
        b.nums.push({ x: mid + dir * 1.7, y: b.floor - (high ? 1.7 : 0.45), dir, ch: high ? "1" : "0", life: 3 });
        window.BDMusic.sfx("bot");
      }
    } else if (b.stage === "hunt") {
      if (b.next <= 0 && b.t > 0.5) {
        b.next = 0.95 * quick;
        if (b.shots % 3 === 2) jumpTo(c, 5);
        dropOne(c, "bolt");
      }
    }

    for (const d of b.drops) {
      if (d.wait > 0) {
        d.wait -= dt;
        if (d.wait <= 0 && d.kind === "bolt") { window.BDMusic.sfx("crackle"); sparkle(d.x, d.land - 0.2, ["#ffffff", "#8ff4ff", "#fff4b4"]); }
        continue;
      }
      if (d.kind === "bolt") {
        d.t += dt;
        if (d.t > BOLT) d.done = true;
        else if (touches(d.x - 0.35, d.top, d.x + 0.35, d.land) && hurt(1, d.x + (me < d.x ? 0.5 : -0.5))) return true;
        continue;
      }
      d.vy += 40 * dt;
      d.y += d.vy * dt;
      if (d.y >= d.land - 0.3) { d.done = true; sparkle(d.x, d.land - 0.2, ["#d05bff", "#ffffff"]); }
      if (touches(d.x - 0.3, d.y - 0.3, d.x + 0.3, d.y + 0.3)) { d.done = true; if (hurt(1, d.x + (me < d.x ? 0.5 : -0.5))) return true; }
    }
    b.drops = b.drops.filter((d) => !d.done);
    for (const n of b.nums) {
      n.x += n.dir * NUM_SPEED * dt;
      n.life -= dt;
      if (P.solidAt(Math.floor(n.x), Math.floor(n.y)) || n.x > b.wall) n.life = 0;
      if (n.life > 0 && touches(n.x - 0.28, n.y - 0.25, n.x + 0.28, n.y + 0.25)) { n.life = 0; if (hurt(1, n.x - n.dir)) return true; }
    }
    b.nums = b.nums.filter((n) => n.life > 0);
    for (const w of b.waves) {
      w.x += w.way * WAVE_SPEED * dt;
      w.life -= dt;
      if (P.solidAt(Math.floor(w.x), Math.floor(w.y - 0.1)) || !P.solidAt(Math.floor(w.x), Math.floor(w.y + 0.1))) w.life = 0;
      if (w.life > 0 && touches(w.x - 0.25, w.y - 0.55, w.x + 0.25, w.y)) { w.life = 0; if (hurt(1, w.x - w.way)) return true; }
    }
    b.waves = b.waves.filter((w) => w.life > 0);

    // the big ones are in the way: you're moved out to the side, and bounce off their heads
    const big = b.part === "code" || (b.part === "dragon" && ["drop", "rest"].includes(b.stage));
    if (big && touches(c.x + 0.25, c.y + (b.part === "dragon" ? 1.6 : 0.2), c.x + c.w - 0.25, c.y + c.h)) {
      if (b.stage === "throw" && b.soft <= 0) { if (hurt(1, mid)) return true; }
      else if (p.vy > 0 && p.y + PLAYER_H < c.y + 2.2) p.vy = -JUMP_V * 0.7;
      else {
        const to = p.x + dir * 12 * dt, edge = Math.floor(dir < 0 ? to : to + PLAYER_W);
        if (!P.solidAt(edge, Math.floor(p.y + 0.1)) && !P.solidAt(edge, Math.floor(p.y + PLAYER_H - 0.1))) p.x = to;
      }
    } else if (b.stage === "hunt" && b.soft <= 0 && touches(c.x + 0.2, c.y + 0.2, c.x + c.w - 0.2, c.y + c.h) && hurt(1, mid)) return true;

    if (b.t <= 0) {
      const was = b.stage;
      if (was === "eyes") { save(c, "dragon"); startPart(c, "dragon"); }
      else start(c, was === "comes" ? PARTS[b.part].first : STAGES[was][1]);
      if (was === "drop") { // it lands: a shockwave each way
        place(c, b.to, b.floor);
        b.shake = 0.35;
        window.BDMusic.sfx("boom");
        for (const way of [-1, 1]) b.waves.push({ x: way < 0 ? c.x : c.x + c.w, y: b.floor, way, life: WAVE_LIFE });
      }
    }
    return false;
  };

  // ----- drawing -----
  const X = (x) => (x - S.camX) * TS;
  // his eyes, glowing (squares round them, no blur: it all stays blocky)
  const drawEyes = (x, y, w, h, k = 1) => {
    const px = w / 16, py = h / 32;
    for (const ex of [5, 9]) for (const [out, a] of [[2, 0.18], [1, 0.35], [0, 1]]) {
      ctx.globalAlpha = a * k;
      ctx.fillStyle = "#ffffff";
      ctx.fillRect(x + (ex - out) * px, y + (4 - out) * py, (2 + out * 2) * px, (1 + out * 2) * py);
    }
    ctx.globalAlpha = 1;
  };
  const drawHim = (x, y, w, h, body = 1) => {
    if (body > 0) { ctx.globalAlpha = body; Art.drawSprite(ctx, BD.HEROBRINE, x, y, w, h); ctx.globalAlpha = 1; }
    drawEyes(x, y, w, h);
  };
  const drawBolt = (d) => { // blocky zigzag
    let y = d.top * TS, i = 0;
    const x = X(d.x), step = TS * 0.6;
    for (; y < d.land * TS; y += step, i++) {
      const side = (i % 2 ? 1 : -1) * TS * 0.14, h = Math.min(step, d.land * TS - y);
      ctx.fillStyle = "rgba(143, 244, 255, 0.45)"; ctx.fillRect(x + side - TS * 0.24, y, TS * 0.48, h);
      ctx.fillStyle = "#ffffff"; ctx.fillRect(x + side - TS * 0.1, y, TS * 0.2, h);
    }
  };
  // a purple swirl of squares: three arms, turning. k: how open it is, 0 to 1
  const PURPLES = ["#f4c8ff", "#d05bff", "#b46bff", "#7a2fd0", "#4a1a90"];
  const drawSwirl = (mx, my, k) => {
    const R = TS * 2.3 * k, bit = TS / 8, snap = (v) => Math.round(v / bit) * bit, spin = S.time * (calm() ? 1.2 : 4);
    if (k <= 0) return;
    for (const [out, col] of [[1, "rgba(122, 47, 208, 0.3)"], [0.62, "rgba(74, 26, 144, 0.6)"], [0.3, "#12041f"]]) {
      const r = snap(R * out); // a blocky round: two boxes across each other
      ctx.fillStyle = col;
      ctx.fillRect(mx - r, my - r * 0.6, r * 2, r * 1.2); ctx.fillRect(mx - r * 0.6, my - r, r * 1.2, r * 2);
    }
    for (let arm = 0; arm < 3; arm++) for (let i = 1; i <= 12; i++) {
      const r = R * i / 12, a = arm * Math.PI * 2 / 3 + i * 0.42 - spin, size = snap(TS * (0.14 + 0.02 * i) * Math.max(k, 0.4));
      ctx.fillStyle = PURPLES[Math.floor(i / 2.6)];
      ctx.fillRect(mx + snap(Math.cos(a) * r) - size / 2, my + snap(Math.sin(a) * r) - size / 2, size, size);
    }
  };
  const drawAway = (c) => {
    const b = c.boss, mx = X(c.x + c.w / 2), my = (c.y + c.h / 2) * TS, k = ease(during(b, AWAY.goes, AWAY.shut)); // k: how far into the swirl he is
    drawSwirl(mx, my, ease(during(b, AWAY.swirl, AWAY.goes)) * (1 - during(b, AWAY.shut, AWAY.end)));
    if (b.boltT > 0) drawBolt({ x: c.x + c.w / 2, top: S.camY, land: c.y + 0.3 });
    if (k >= 1) return;
    ctx.save();
    ctx.translate(mx, my);
    ctx.rotate(-k * Math.PI * (calm() ? 1 : 4));
    ctx.scale(1 - k, 1 - k);
    drawHim(-c.w * TS / 2, -c.h * TS / 2, c.w * TS, c.h * TS);
    ctx.restore();
  };
  const drawHero = (c) => {
    const b = c.boss, x = X(c.x), y = c.y * TS, w = c.w * TS, h = c.h * TS;
    if (!b) { Art.drawSprite(ctx, c.ch, x, y, w, h); drawEyes(x, y, w, h); return; }
    // the dark, over the level but not over you or them (darker as he goes, then the light comes back)
    const dark = b.over ? (0.45 + 0.25 * during(b, 0, AWAY.up)) * (1 - during(b, AWAY.shut, AWAY.end)) : b.part === "arrive" ? 0.9 : 0.45;
    ctx.fillStyle = `rgba(4, 4, 14, ${(dark * b.dark).toFixed(3)})`;
    ctx.fillRect(-TS, (S.camY - 1) * TS, canvas.width / S.zoom + TS * 2, canvas.height / S.zoom + TS * 2);
    const wx = X(b.wall), top = (b.floor - 12) * TS;
    ctx.fillStyle = "rgba(255, 255, 255, 0.2)"; ctx.fillRect(wx, top, TS * 0.3, 12 * TS);
    ctx.fillStyle = "#e8fbff"; ctx.fillRect(wx + TS * 0.11, top, TS * 0.08, 12 * TS);
    if (b.over) { drawAway(c); return; }
    if (b.part === "arrive") { // eyes first, then a little of him
      const k = clamp(b.dark * 1.4, 0, 1);
      ctx.globalAlpha = 0.14 * clamp((3.4 - b.t - 1.6) / 1.4, 0, 1);
      Art.drawSprite(ctx, c.ch, x, y, w, h);
      ctx.globalAlpha = 1;
      drawEyes(x, y, w, h, k);
      return;
    }
    for (const d of b.drops) {
      const dx = X(d.x), bolt = d.kind === "bolt";
      if (d.wait > 0) { // the mark: look out!
        const k = 1 - d.wait / MARK;
        ctx.fillStyle = bolt ? "#fff36b" : "#d05bff"; ctx.fillRect(dx - TS * 0.5 * k, d.land * TS - 6, TS * k, 6);
        ctx.fillStyle = bolt ? "rgba(255, 243, 107, 0.25)" : "rgba(208, 91, 255, 0.25)"; ctx.fillRect(dx - TS * 0.35, d.top * TS, TS * 0.7, (d.land - d.top) * TS);
      } else if (bolt) drawBolt(d);
      else {
        ctx.fillStyle = "#7a2fd0"; ctx.fillRect(dx - TS * 0.32, d.y * TS - TS * 0.32, TS * 0.64, TS * 0.64);
        ctx.fillStyle = "#f4c8ff"; ctx.fillRect(dx - TS * 0.15, d.y * TS - TS * 0.15, TS * 0.3, TS * 0.3);
      }
    }
    for (const v of b.waves) {
      ctx.fillStyle = "#b46bff"; ctx.fillRect(X(v.x) - TS * 0.3, v.y * TS - TS * 0.3, TS * 0.6, TS * 0.3);
      ctx.fillStyle = "#f4e8ff"; ctx.fillRect(X(v.x) - TS * 0.12, v.y * TS - TS * 0.55, TS * 0.24, TS * 0.55);
    }
    const drawNums = () => {
      ctx.textAlign = "center"; ctx.textBaseline = "middle";
      ctx.font = `bold ${Math.round(TS * 0.85)}px ui-monospace, monospace`;
      ctx.lineWidth = 5; ctx.strokeStyle = "#06210c"; ctx.fillStyle = "#6dff7a";
      for (const n of b.nums) { ctx.strokeText(n.ch, X(n.x), n.y * TS); ctx.fillText(n.ch, X(n.x), n.y * TS); }
    };
    if (b.part !== "code") drawNums(); // (the code monster's go on top of its big swords, so you see them coming)
    if (b.part !== "hero") { // he watches from the air
      const wy = (b.floor - 6 + (calm() ? 0 : Math.sin(S.time * 2) * 0.15)) * TS;
      drawHim(X(b.wall - 2), wy, TS, TS * 2, 0.8);
    }
    if (b.open && S.state === "run") P.drawHitMe(c);
    if (b.hurtT > 0 && !calm() && Math.floor(b.hurtT * 14) % 2) { if (b.part === "code") drawNums(); return; } // flashes when hit
    const coming = b.stage === "comes" ? clamp(1 - b.t / 1.6, 0.1, 1) : 1;
    if (b.part === "hero") {
      if (b.soft > 0 && !b.open) drawEyes(x, y, w, h); // just his eyes, before he's there
      else drawHim(x, y, w, h, coming);
      return;
    }
    ctx.save();
    ctx.globalAlpha = coming;
    ctx.translate(x + w / 2, y + h + (b.part === "dragon" && ["drop", "rest"].includes(b.stage) ? h * 2 / 18 : 0)); // (the dragon's picture has a gap under its feet)
    if (c.face > 0) ctx.scale(-1, 1); // the art faces left
    if (b.shake > 0 && !calm()) ctx.translate(0, Math.sin(S.time * 70) * 2);
    if (b.part === "dragon") {
      const flap = b.stage === "rest" ? 0.94 : 1 + Math.sin(S.time * (calm() ? 4 : 11)) * 0.1;
      Art.drawSprite(ctx, "dragon", -w / 2, -h * flap, w, h * flap); // his own drawing
    } else drawCodeMonster(b, w, h);
    ctx.restore();
    if (b.part === "code") drawNums();
    if (b.stage === "crash") {
      ctx.textAlign = "center"; ctx.textBaseline = "middle"; ctx.fillStyle = "#ff5a5a";
      ctx.font = `bold ${Math.round(TS * 0.7)}px ui-monospace, monospace`;
      ctx.lineWidth = 5; ctx.strokeStyle = "#06210c"; ctx.strokeText("ERROR!", x + w / 2, y + h * 0.6);
      ctx.fillText("ERROR!", x + w / 2, y + h * 0.6);
    }
  };

  // The code monster, standing at 0, 0: the stick figure, a sword in each hand, and code
  // flying around it (behind it, then in front). The code is just for looks: smaller and
  // dimmer than the numbers it throws. When it crashes, the swords droop and the code falls
  const CODE_BITS = 14, SWORD = 28; // SWORD: how big its swords are (the monster is 32)
  // his sword drawing with a green blade: the handle keeps its browns and golds
  let greenSword = null;
  const codeSword = () => {
    if (greenSword) return greenSword;
    greenSword = document.createElement("canvas");
    greenSword.width = greenSword.height = 16;
    const g = greenSword.getContext("2d");
    Art.drawSprite(g, "swordDiamond", 0, 0, 16, 16);
    const img = g.getImageData(0, 0, 16, 16), d = img.data;
    for (let i = 0; i < d.length; i += 4) {
      if (!d[i + 3] || d[i + 2] < d[i]) continue; // not blue: the handle
      const light = d[i] > 140;
      d[i] = light ? 224 : 57; d[i + 1] = 255; d[i + 2] = light ? 208 : 20;
    }
    g.putImageData(img, 0, 0);
    return greenSword;
  };
  const drawCodeMonster = (b, w, h) => {
    const crashed = b.stage === "crash", fell = crashed ? clamp((STAGES.crash[0] - b.t) / 0.6, 0, 1) : 0;
    const px = w / 32, spin = S.time * (calm() ? 0.5 : 1.6);
    const code = (front) => {
      ctx.save();
      if (ctx.getTransform().a < 0) ctx.scale(-1, 1); // so the numbers aren't backwards
      ctx.textAlign = "center"; ctx.textBaseline = "middle";
      ctx.font = `bold ${Math.round(TS * 0.5)}px ui-monospace, monospace`;
      const alpha = ctx.globalAlpha;
      for (let i = 0; i < CODE_BITS; i++) {
        const a = i / CODE_BITS * Math.PI * 2 + (crashed ? 0 : spin), near = Math.sin(a);
        if (near >= 0 !== front) continue;
        const y = -h * (0.25 + (i * 5 % CODE_BITS) / CODE_BITS * 0.6) + near * h * 0.08;
        ctx.globalAlpha = alpha * (front ? 1 : 0.6);
        ctx.fillStyle = "#3fdc5e"; ctx.strokeStyle = "#06210c"; ctx.lineWidth = 3;
        const ch = i % 2 ? "1" : "0", bx = Math.cos(a) * w * 0.7, by = y + (-TS * 0.2 - y) * fell * fell;
        ctx.strokeText(ch, bx, by); ctx.fillText(ch, bx, by);
      }
      ctx.restore();
    };
    code(false);
    for (const side of [-1, 1]) { // his sword drawing points up and to the right, and its handle is at 4, 11
      ctx.save();
      ctx.translate(side * (crashed ? 8 : 10) * px, (crashed ? -8 : -17) * px);
      ctx.scale(side, 1);
      ctx.rotate(crashed ? 1.1 * fell : calm() ? -0.3 : -0.3 + Math.sin(S.time * 5 + side) * 0.15);
      ctx.imageSmoothingEnabled = false;
      ctx.shadowColor = "#39ff14"; // the glow goes out when it crashes
      ctx.shadowBlur = TS * (calm() ? 0.6 : 0.6 + Math.sin(S.time * 4) * 0.3) * (1 - fell);
      const at = [-SWORD / 4 * px, -SWORD * 11 / 16 * px, SWORD * px, SWORD * px];
      if (fell < 1) ctx.drawImage(codeSword(), ...at); // (twice, for a stronger glow)
      ctx.drawImage(codeSword(), ...at);
      ctx.restore();
    }
    Art.drawSprite(ctx, crashed ? "codeMonster2" : "codeMonster", -w / 2, -h, w, h);
    code(true);
  };

  return { drawHero, heroStep };
};
