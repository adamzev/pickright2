// Block Dash play screen: the Stamper and the Conveyor belt (his idea: go through
// the machine that whacks the tops of blocks, from the Block factory background).
//
// A Stamper is a solid block with a heavy plate under it. Again and again it
// shakes (watch out!), slams down onto whatever is below, waits, and goes slowly
// back up. Under it when it slams: squashed. All of them move together, so a few
// side by side are one big stamper. It squashes bad guys too.
// A Conveyor belt carries whoever stands on it to the right.
//
// Part of showPlay in blockdash.js, which calls this once per level played.
// S holds the play screen's changing values, P the helpers shared between
// the play files, BD blockdash.js's own constants.
window.BDPlayStamper = (S, P, BD) => {
  "use strict";
  const { baseOf, BELT, CAT_MOBS, PLAYER_H, PLAYER_W, STAMPER } = BD;
  const { ctx, sparkle, TS, VIEW_COLS } = P;

  const SHAKE = 1.3, SLAM = 1.8, HOLD = 1.92, RISE = 2.3, CYCLE = 3.1; // when each part starts, in seconds
  const REACH = 10; // how far down one can go, in blocks
  const BELT_SPEED = 2.5; // blocks a second

  const phase = () => S.time % CYCLE;
  // how far down the plate is: 0 up, 1 all the way
  const down = () => {
    const t = phase();
    return t < SLAM ? 0 : t < HOLD ? (t - SLAM) / (HOLD - SLAM) : t < RISE ? 1 : 1 - (t - RISE) / (CYCLE - RISE);
  };
  // the ones on screen, and how far each has to go
  const near = () => {
    const from = Math.max(0, Math.floor(S.camX) - 2), to = Math.min(S.width - 1, Math.ceil(S.camX + VIEW_COLS / S.zoom) + 2), found = [];
    S.grid.forEach((row, y) => {
      for (let x = from; x <= to; x++) {
        if (baseOf(row[x]) !== STAMPER) continue;
        let gap = 0;
        while (gap < REACH && y + 1 + gap < S.grid.length && !P.solidAt(x, y + 1 + gap)) gap++;
        if (gap) found.push({ x, y, gap });
      }
    });
    return found;
  };

  const onBelt = (b, w, h) => {
    const row = S.grid[Math.floor(b.y + h + 0.1)];
    return !!row && baseOf(row[Math.floor(b.x + w / 2)] || "") === BELT;
  };
  const carry = (b, w, h, dt) => {
    const nx = b.x + BELT_SPEED * dt, col = Math.floor(nx + w);
    for (let y = Math.floor(b.y + 0.02); y <= Math.floor(b.y + h - 0.02); y++) if (P.solidAt(col, y)) return;
    b.x = nx;
  };

  let wasDown = false;
  // Returns true if you were squashed.
  const stamperStep = (dt) => {
    const p = S.player;
    if (p.onGround && onBelt(p, PLAYER_W, PLAYER_H)) carry(p, PLAYER_W, PLAYER_H, dt);
    for (const c of S.critters) if (c.awake && !c.gone && c.onGround && onBelt(c, c.w, c.h)) carry(c, c.w, c.h, dt);

    const t = phase(), part = down(), slamming = t >= SLAM && t < RISE - 0.2;
    const all = near();
    const landed = t >= HOLD && t < RISE;
    if (landed && !wasDown && all.length) {
      window.BDMusic.sfx("thud");
      for (const s of all) sparkle(s.x + 0.5, s.y + 0.9 + s.gap, ["#ffd54a", "#ffffff", "#f08a2c"]);
    }
    wasDown = landed;
    if (part * 10 < 0.2) return false;
    for (const s of all) {
      const left = s.x + 0.08, right = s.x + 0.92, top = s.y + 1, bottom = top + s.gap * part;
      const hits = (b, w, h) => b.x < right && b.x + w > left && b.y < bottom && b.y + h > top;
      if (slamming) for (const c of S.critters) {
        if (c.gone || c.boss || CAT_MOBS.includes(c.kind) || !hits(c, c.w, c.h)) continue;
        c.gone = true;
        sparkle(c.x + c.w / 2, c.y + c.h / 2, ["#ff3b3b", "#ffffff", "#ffd54a"]);
      }
      if (!hits(p, PLAYER_W, PLAYER_H)) continue;
      if (S.free && !slamming) { // on its way up it's only a wall (when you can stop and wait)
        p.x = p.x + PLAYER_W / 2 < s.x + 0.5 ? left - PLAYER_W : right;
        continue;
      }
      P.die("boom", true);
      if (S.state === "dead") { S.deathKind = "squash"; return true; }
    }
    return false;
  };

  const drawStampers = () => {
    const part = down(), t = phase();
    const shake = t >= SHAKE && t < SLAM ? Math.sin(S.time * 60) * TS * 0.04 : 0;
    for (const s of near()) {
      const x = (s.x - S.camX) * TS + shake, top = (s.y + 1) * TS, plate = TS * 0.3;
      const y = top + Math.max(0, s.gap * TS * part - plate); // the plate's top
      ctx.fillStyle = "#4a5160"; ctx.fillRect(x + TS * 0.34, top, TS * 0.32, y - top); // the rod
      ctx.fillStyle = "#a9b4c0"; ctx.fillRect(x + TS * 0.4, top, TS * 0.08, y - top);
      ctx.fillStyle = "#2b2f3a"; ctx.fillRect(x, y, TS, plate);
      ctx.fillStyle = "#8794a3"; ctx.fillRect(x, y + TS * 0.04, TS, TS * 0.08);
      for (let k = 0; k < 4; k++) { ctx.fillStyle = k % 2 ? "#2b2f3a" : "#ffc22e"; ctx.fillRect(x + (k * TS) / 4, y + TS * 0.14, TS / 4, TS * 0.12); }
      if (t >= SHAKE && t < RISE) { ctx.fillStyle = "#ff3b3b"; ctx.fillRect(x, y + plate - TS * 0.05, TS, TS * 0.05); } // red: watch out
    }
    // the belts' treads, moving along
    const from = Math.max(0, Math.floor(S.camX) - 1), to = Math.min(S.width - 1, Math.ceil(S.camX + VIEW_COLS / S.zoom) + 1);
    S.grid.forEach((row, y) => {
      for (let x = from; x <= to; x++) {
        if (row[x] !== BELT) continue;
        const bx = (x - S.camX) * TS, along = (S.time * BELT_SPEED) % 0.5;
        ctx.fillStyle = "#c3ccd6";
        for (const k of [-0.5, 0, 0.5]) {
          const a = Math.max(0, k + along), b = Math.min(1, k + along + 0.16);
          if (b > a) ctx.fillRect(bx + a * TS, y * TS, (b - a) * TS, TS * 0.12);
        }
      }
    });
  };

  return { drawStampers, stamperStep };
};
