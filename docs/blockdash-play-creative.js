// Creative mode. Unlocked by searching "cool cat" in the
// level list, then switched on there for every level and Endless (not the Daily
// or the Level Maker's test play). In Creative you:
// - fly (hold jump) and move freely (◀ ▶ or the arrow keys),
// - can't lose: dying puts you back where you last stood,
// - place blocks: click or tap an empty square. Pick the block in the bar
//   under the level: click one, or scroll the mouse wheel; Next ▶ shows the
//   next 9 blocks,
// - ⚡ Ultra speed: everything 20 times as fast,
// - shoot lasers with E or Enter (or the 🔫 button): they break blocks,
//   defeat mobs and blow up TNT,
// - and winning gives no coins, badges or best scores (see blockdash-play-life.js).
window.BDPlayCreative = (S, P, BD) => {
  "use strict";
  const { AIR, baseOf, CREATIVE_BLOCKS, drawTile, el, isHiddenTnt, MOB_H, MOB_W, PLAYER_H, PLAYER_W, WATER } = BD;
  const { canvas, ctx, TS } = P;

  const LASER_SPEED = 28; // blocks a second
  const LASER_RANGE = 14; // blocks
  const BLAST = 1.6; // TNT hit by a laser clears blocks this far around it
  const PAGE = 9;
  const TNT = ["t", "T", "h"];

  S.lasers = [];
  S.face = 1;
  let slot = 0, page = 0;
  const pages = Math.ceil(CREATIVE_BLOCKS.length / PAGE);
  const picked = () => CREATIVE_BLOCKS[page * PAGE + slot] || CREATIVE_BLOCKS[0];

  // ---- the block bar ----
  const bar = el("div", "row creative-bar");
  bar.style.margin = "8px 0";
  bar.style.flexWrap = "nowrap";
  bar.style.gap = "4px";
  bar.style.alignItems = "center";
  const slots = [];
  for (let i = 0; i < PAGE; i++) {
    const c = document.createElement("canvas");
    c.width = c.height = 40;
    c.style.cssText = "width:40px;height:40px;border:3px solid transparent;border-radius:6px;background:#0003;cursor:pointer";
    c.onclick = () => { slot = i; showBar(); };
    slots.push(c);
    bar.appendChild(c);
  }
  const pageEl = el("span", "hint", "");
  pageEl.style.margin = "0 4px";
  const next = el("button", "small", "Next ▶");
  next.onclick = () => { page = (page + 1) % pages; slot = Math.min(slot, CREATIVE_BLOCKS.length - page * PAGE - 1); showBar(); };
  bar.append(next, pageEl);
  const showBar = () => {
    slots.forEach((c, i) => {
      const ch = CREATIVE_BLOCKS[page * PAGE + i];
      const g = c.getContext("2d");
      g.clearRect(0, 0, 40, 40);
      c.style.visibility = ch ? "" : "hidden";
      c.style.borderColor = i === slot ? "#ffd54a" : "transparent";
      c.title = ch ? (BD.TILES[ch] && BD.TILES[ch].name) || "" : "";
      if (ch) drawTile(g, ch, 2, 2, 36, 0, false);
    });
    pageEl.textContent = `${page + 1}/${pages}`;
  };
  // the mouse wheel moves along the bar
  const wheel = (e) => {
    e.preventDefault();
    const n = Math.min(PAGE, CREATIVE_BLOCKS.length - page * PAGE);
    slot = (slot + (e.deltaY > 0 ? 1 : -1) + n) % n;
    showBar();
  };
  canvas.addEventListener("wheel", wheel, { passive: false });
  bar.addEventListener("wheel", wheel, { passive: false });
  showBar();

  // the 🔫 button, for phones
  const laserBtn = el("button", "small", "🔫 Laser");
  laserBtn.addEventListener("pointerdown", (e) => { e.preventDefault(); shoot(); });

  // ultra speed: the whole game runs 20 times as fast (blockdash.js's
  // afterStep plays the extra steps). Every step is still a small one, so
  // you can't zoom through walls.
  S.ultra = false;
  const ultraBtn = el("button", "small", "");
  const showUltra = () => {
    const small = !!window.matchMedia && window.matchMedia("(pointer: coarse)").matches; // (less room on a phone)
    ultraBtn.textContent = (small ? "⚡ " : "⚡ Ultra speed: ") + (S.ultra ? "ON" : "off");
    ultraBtn.setAttribute("aria-label", "Ultra speed: " + (S.ultra ? "ON" : "off"));
    ultraBtn.className = S.ultra ? "small green" : "small";
  };
  ultraBtn.onclick = () => { S.ultra = !S.ultra; showUltra(); };
  showUltra();

  // ---- placing blocks ----
  // a click or tap on the level: put the picked block in that square, if it's
  // empty (or water) and you're not standing in it. True when it was used.
  const place = (e) => {
    if (S.state !== "run") return false;
    const at = P.tapSquare(e);
    if (!at) return false; // beside the picture: an ordinary tap (a jump)
    const { x: gx, y: gy } = at;
    if (!S.grid[gy] || gx < 0 || gx >= S.width) return true;
    const here = S.grid[gy][gx];
    if (here !== AIR && here !== WATER) return true;
    const p = S.player;
    if (gx < p.x + PLAYER_W && gx + 1 > p.x && gy < p.y + PLAYER_H && gy + 1 > p.y) return true;
    S.grid[gy][gx] = picked();
    P.sparkle(gx + 0.5, gy + 0.5, ["#ffffff", "#ffd54a"]);
    return true;
  };

  // ---- lasers ----
  const shoot = () => {
    if (S.state !== "run" || S.inBoss) return;
    S.lasers.push({ x: S.player.x + PLAYER_W / 2 + S.face * 0.4, y: S.player.y + PLAYER_H * 0.45, dir: S.face, went: 0 });
  };
  const blast = (bx, by) => {
    P.explode(bx + 0.5, by + 0.5, ["#ffd54a", "#ff8a3d", "#e04a2f", "#8c8c8c"]);
    const more = [];
    for (let y = Math.floor(by - BLAST); y <= Math.ceil(by + BLAST); y++) {
      for (let x = Math.floor(bx - BLAST); x <= Math.ceil(bx + BLAST); x++) {
        if (!S.grid[y] || x < 0 || x >= S.width || Math.hypot(x - bx, y - by) > BLAST) continue;
        const ch = S.grid[y][x];
        if (ch === AIR) continue;
        S.grid[y][x] = AIR;
        if (x !== bx || y !== by) if (TNT.includes(baseOf(ch)) || isHiddenTnt(ch)) more.push([x, y]);
      }
    }
    for (const m of S.mobs) if (Math.hypot(m.x + MOB_W / 2 - bx - 0.5, m.y + MOB_H / 2 - by - 0.5) < BLAST + 0.5) m.gone = true;
    for (const [x, y] of more) blast(x, y); // TNT next to it goes off too
  };
  // what the laser at (x, y) hits: true when it stops there
  const hit = (x, y) => {
    for (const m of S.mobs) {
      if (!m.gone && x > m.x && x < m.x + MOB_W && y > m.y && y < m.y + MOB_H) {
        m.gone = true;
        P.sparkle(m.x + MOB_W / 2, m.y + MOB_H / 2, ["#ff3b3b", "#ffffff", "#ffd54a"]);
        return true;
      }
    }
    for (const c of S.critters) {
      if (!c.gone && !c.boss && c.kind !== BD.GIANT_BOT && c.kind !== BD.MEGA_CAT && x > c.x && x < c.x + c.w && y > c.y && y < c.y + c.h) {
        c.gone = true;
        P.sparkle(c.x + c.w / 2, c.y + c.h / 2, ["#ff3b3b", "#ffffff", "#ffd54a"]);
        return true;
      }
    }
    const gx = Math.floor(x), gy = Math.floor(y);
    if (!S.grid[gy] || gx < 0 || gx >= S.width) return true;
    const ch = S.grid[gy][gx];
    if (ch === AIR || ch === WATER) return false;
    if (TNT.includes(baseOf(ch)) || isHiddenTnt(ch)) blast(gx, gy);
    else {
      S.grid[gy][gx] = AIR;
      P.sparkle(gx + 0.5, gy + 0.5, ["#ff3b3b", "#ffffff", "#8c8c8c"]);
    }
    return true;
  };

  const creativeStep = (dt) => {
    // flying and free move, always (a save point or a boss can't take them)
    if (!S.inBoss && S.state === "run") {
      S.flying = true;
      if (!S.free) P.setFree(true);
    }
    if (S.moveR && !S.moveL) S.face = 1;
    else if (S.moveL && !S.moveR) S.face = -1;
    for (const l of S.lasers) {
      for (let d = 0; d < LASER_SPEED * dt && !l.done; d += 0.2) {
        l.x += l.dir * 0.2;
        l.went += 0.2;
        if (l.went > LASER_RANGE || hit(l.x, l.y)) l.done = true;
      }
    }
    S.lasers = S.lasers.filter((l) => !l.done);
  };

  const creativeDraw = () => {
    if (!S.lasers.length) return;
    ctx.save();
    ctx.lineCap = "round";
    for (const l of S.lasers) {
      const x = (l.x - S.camX) * TS * S.zoom, y = (l.y - S.camY) * TS * S.zoom, tail = x - l.dir * TS * 1.2;
      ctx.strokeStyle = "rgba(255,40,40,0.45)";
      ctx.lineWidth = TS * 0.3;
      ctx.beginPath(); ctx.moveTo(tail, y); ctx.lineTo(x, y); ctx.stroke();
      ctx.strokeStyle = "#ffecec";
      ctx.lineWidth = TS * 0.1;
      ctx.beginPath(); ctx.moveTo(tail, y); ctx.lineTo(x, y); ctx.stroke();
    }
    ctx.restore();
  };

  // E or Enter shoots
  const creativeKey = (e) => {
    if (e.key === "e" || e.key === "E" || e.key === "Enter") {
      e.preventDefault();
      if (!e.repeat) shoot();
      return true;
    }
    return false;
  };

  return { ULTRA: 20, ultraBtn, creativeBar: bar, creativeDraw, creativeKey, creativeStep, laserBtn, placeBlock: place };
};
