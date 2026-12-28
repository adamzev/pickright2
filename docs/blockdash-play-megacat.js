// Block Dash play screen: the Mega cat block, a block and a boss (his idea, for the
// top of his tower of levels).
//
// It looks like a giant Cat face block, 3 wide and 3 tall. Come close and it wakes up,
// and a laser wall shuts the way on. Like any block it never moves, so it can't trap
// you in a corner. It does three things in turn:
//   1 yarn:  yarn balls come at you: one rolls (jump it), the next one bounces
//   2 fish:  it rains fish. A mark on the ground shows where each one will land
//   3 nap:   it falls asleep. Now hit it with your sword (S, like the Giant robot)
// Beaten, it's your friend: it stays there as a block, and its head bounces you super high.
//
// The sword, the "PRESS S!" sign and the health bar are the Giant robot's
// (blockdash-play-giantbot.js). Part of showPlay in blockdash.js, called once per level played.
window.BDPlayMegaCat = (S, P, BD) => {
  "use strict";
  const { Art, FISH, JUMP_V, PLAYER_H, PLAYER_W, toast, YARN } = BD;
  const { ctx, explode, sparkle, TS } = P;
  const calm = window.BDEffects.calm;

  const HEALTH = 100, NEARLY = 35, WAKE = 8, ARENA_R = 8; // how close you come before it wakes; how far past it the laser wall is
  const TIME = { yarn: 5, fish: 4.8, nap: 4 }, NEXT = { yarn: "fish", fish: "nap", nap: "yarn" }; // seconds
  const YARN_EVERY = 1.3, YARN_SPEED = 5.5, FISH_EVERY = 0.75, MARK = 0.9, FISH_FROM = 8; // MARK: seconds of warning; FISH_FROM: blocks up
  const BOUNCE = 0.8, SUPER = 1.6; // off its head: while you fight, and once it's your friend

  const start = (c, stage) => {
    const b = c.boss;
    b.stage = stage;
    b.t = TIME[stage];
    b.next = 1;
    b.open = stage === "nap"; // open: your sword can hurt it
    if (stage === "nap") window.BDMusic.sfx("cat");
  };
  const wake = (c) => {
    c.awake = true;
    c.boss = { hp: HEALTH, shown: HEALTH, hurtT: 0, shots: 0, yarn: [], fish: [], waves: [], wall: c.x + c.w + ARENA_R, free: S.free, beaten: beat };
    start(c, "yarn");
    P.setFree(true);
    toast("🐱 BOSS: THE MEGA CAT!");
    window.BDMusic.sfx("cat");
  };
  const beat = (c) => {
    P.setFree(c.boss.free);
    c.boss = null;
    c.friend = true;
    for (let i = 0; i < 4; i++) explode(c.x + (i + 0.5) * c.w / 4, c.y + (i % 2 ? 0.2 : 1.6), ["#ff9800", "#ffe9c9", "#f08bff", "#ffffff"]);
    window.BDMusic.sfx("cat");
    toast("🏆 You beat the Mega cat! Now it's your friend: bounce on its head");
  };
  // the first ground at or under this spot, or null
  const groundAt = (x, y) => {
    for (let r = Math.floor(y); r < Math.min(S.grid.length, Math.floor(y) + 8); r++) if (P.solidAt(Math.floor(x), r)) return r;
    return null;
  };

  // Returns true if you died. hurt and touches: from blockdash-play-hazards.js
  const megaCatStep = (c, dt, { hurt, touches }) => {
    const p = S.player, mid = c.x + c.w / 2, me = p.x + PLAYER_W / 2, floor = c.y + c.h, feet = p.y + PLAYER_H;
    // its head bounces you; its sides are a wall while you fight
    if (touches(c.x + 0.1, c.y, c.x + c.w - 0.1, floor)) {
      if (p.vy > 0 && feet < c.y + 0.8) {
        p.vy = -JUMP_V * (c.friend ? SUPER : BOUNCE);
        if (c.friend) { window.BDMusic.sfx("cat"); sparkle(me, c.y, ["#ff9800", "#f08bff", "#ffffff"]); }
      } else if (!c.friend && feet > c.y + 0.8) p.x = me < mid ? c.x + 0.1 - PLAYER_W : c.x + c.w - 0.1;
    }
    if (c.friend) return false;
    if (!c.boss) {
      if (Math.abs(me - mid) < WAKE && feet > c.y - 4 && feet < floor + 0.6) wake(c); // (not from the floor below, in a tower)
      return false;
    }
    const b = c.boss, dir = me < mid ? -1 : 1, quick = b.hp <= NEARLY ? 0.75 : 1; // nearly beaten: it hurries
    if (b.hurtT > 0) b.hurtT -= dt;
    if (S.swingT > 0) S.swingT -= dt;
    if (S.swingWait > 0) S.swingWait -= dt;
    if (b.shown > b.hp) b.shown = Math.max(b.hp, b.shown - 25 * dt);
    if (p.x + PLAYER_W > b.wall) p.x = b.wall - PLAYER_W; // the laser wall
    b.t -= dt;
    b.next -= dt;
    if (b.next <= 0 && b.stage === "yarn" && b.t > 0.4) {
      b.next = YARN_EVERY * quick;
      const hops = b.shots++ % 2 === 1;
      b.yarn.push({ x: mid + dir * (c.w / 2 + 0.3), y: floor - (hops ? 1.6 : 0.4), vy: 0, dir, hops, life: 4 });
      window.BDMusic.sfx("pop");
    }
    if (b.next <= 0 && b.stage === "fish" && b.t > 0.4) {
      b.next = FISH_EVERY * quick;
      // one where you are, then one to the side: there's always somewhere to go
      const x = b.shots++ % 2 ? me + (Math.random() < 0.5 ? -1 : 1) * (2 + Math.random() * 2) : me, land = groundAt(x, floor - 0.5);
      if (land !== null && Math.abs(x - mid) > c.w / 2) {
        let top = land - 1; // under a low roof it starts just below that
        while (top > land - FISH_FROM && top > 0 && !P.solidAt(Math.floor(x), top - 1)) top--;
        b.fish.push({ x, y: top, land, wait: MARK, vy: 0 });
      }
    }
    for (const y of b.yarn) {
      y.life -= dt;
      y.x += y.dir * YARN_SPEED * dt;
      y.vy += 30 * dt;
      y.y += y.vy * dt;
      if (P.solidAt(Math.floor(y.x), Math.floor(y.y + 0.4)) && y.vy > 0) { y.y = Math.floor(y.y + 0.4) - 0.4; y.vy = y.hops ? -10.5 : 0; }
      if (P.solidAt(Math.floor(y.x + y.dir * 0.4), Math.floor(y.y)) || y.y > S.grid.length + 1 || y.x > b.wall) y.life = 0;
      if (y.life > 0 && touches(y.x - 0.3, y.y - 0.3, y.x + 0.3, y.y + 0.3)) { y.life = 0; sparkle(y.x, y.y, ["#f08bff", "#ffffff"]); if (hurt(1, y.x - y.dir)) return true; }
    }
    b.yarn = b.yarn.filter((y) => y.life > 0);
    for (const f of b.fish) {
      if (f.wait > 0) { f.wait -= dt; continue; }
      f.vy += 40 * dt;
      f.y += f.vy * dt;
      if (f.y >= f.land - 0.3) { f.done = true; sparkle(f.x, f.land - 0.2, ["#9cc4ff", "#ffffff"]); }
      if (touches(f.x - 0.3, f.y - 0.3, f.x + 0.3, f.y + 0.3)) { f.done = true; if (hurt(1, f.x + (me < f.x ? 0.5 : -0.5))) return true; }
    }
    b.fish = b.fish.filter((f) => !f.done);
    if (b.t <= 0) start(c, NEXT[b.stage]);
    return false;
  };

  const drawMegaCat = (c) => {
    const b = c.boss, x = (c.x - S.camX) * TS, y = c.y * TS, w = c.w * TS, h = c.h * TS, asleep = !c.friend && (!b || b.stage === "nap");
    if (b) {
      const wx = (b.wall - S.camX) * TS, top = (c.y + c.h - 12) * TS;
      ctx.fillStyle = "rgba(240, 139, 255, 0.3)"; ctx.fillRect(wx, top, TS * 0.3, 12 * TS);
      ctx.fillStyle = "#f8c8ff"; ctx.fillRect(wx + TS * 0.11, top, TS * 0.08, 12 * TS);
      for (const f of b.fish) {
        const fx = (f.x - S.camX) * TS;
        if (f.wait > 0) { // the mark: look out!
          const k = 1 - f.wait / MARK;
          ctx.fillStyle = "#ff3b3b"; ctx.fillRect(fx - TS * 0.45 * k, f.land * TS - 5, TS * 0.9 * k, 5);
          ctx.fillStyle = "rgba(255, 59, 59, 0.22)"; ctx.fillRect(fx - TS * 0.3, f.y * TS, TS * 0.6, (f.land - f.y) * TS);
        } else {
          ctx.save(); ctx.translate(fx, f.y * TS); ctx.rotate(Math.PI / 2); Art.drawSprite(ctx, FISH, -TS * 0.4, -TS * 0.4, TS * 0.8, TS * 0.8); ctx.restore();
        }
      }
      for (const v of b.yarn) { ctx.save(); ctx.translate((v.x - S.camX) * TS, v.y * TS); ctx.rotate(v.x * 2.4); Art.drawSprite(ctx, YARN, -TS * 0.42, -TS * 0.42, TS * 0.84, TS * 0.84); ctx.restore(); }
      if (b.open && S.state === "run") P.drawHitMe(c);
      if (b.hurtT > 0 && !calm() && Math.floor(b.hurtT * 14) % 2) return; // flashes when hit
    }
    const puff = calm() ? 0 : asleep ? Math.sin(S.time * 2) * TS * 0.05 : b && b.next < 0.25 ? TS * 0.12 : 0; // breathing, or about to throw
    Art.drawSprite(ctx, asleep ? "megaCatNap" : c.ch, x - puff / 2, y - puff, w + puff, h + puff);
    if (asleep && !(b && b.open)) {
      ctx.fillStyle = "#ffffff"; ctx.textAlign = "center"; ctx.textBaseline = "middle";
      for (let i = 0; i < 3; i++) { ctx.font = `bold ${Math.round(TS * (0.4 + i * 0.14))}px ui-monospace, monospace`; ctx.fillText("Z", x + w * 0.8 + i * TS * 0.4, y - TS * (0.2 + i * 0.4) + (calm() ? 0 : Math.sin(S.time * 2 + i) * 3)); }
    }
  };

  return { drawMegaCat, megaCatStep };
};
