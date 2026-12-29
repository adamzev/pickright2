// Pistons and Red energy blocks (Adam's son's design). Each has a direction,
// picked in the Level Maker and stored in the level's notes (U, D, L or R).
//
// Red energy block: flips power. With no power coming in behind it, it powers
// the wire in front of it; power coming in behind turns its front off.
// Piston: while power touches it, it pushes the row of blocks in front of it
// one square (up to PUSH_MAX of them, if there's an empty square at the end;
// its head fills the gap). When the power stops it pulls back, and brings the
// row back with it.
window.BDPistons = (() => {
  const DIRS = [["R", "➡ Right"], ["L", "⬅ Left"], ["U", "⬆ Up"], ["D", "⬇ Down"]];
  const STEP = { R: [1, 0], L: [-1, 0], U: [0, -1], D: [0, 1] };
  const PUSH_MAX = 12; // the most blocks one piston can push in a row
  const dirOf = (notes, x, y) => (STEP[notes[x + "," + y]] ? notes[x + "," + y] : "R");
  const valid = (v) => typeof v === "string" && v in STEP;

  // Works out which squares are powered, with flippers in the loop. `emit`
  // spreads power from a set of starting squares (the game's own wire rules)
  // and returns the lit set. A flipper's output depends on its input, so this
  // repeats until nothing changes (a few rounds; a flipper feeding itself
  // just settles wherever it got to).
  const solve = (flippers, emit) => {
    for (const f of flippers) f.on = true;
    let lit = emit(flippers.filter((f) => f.on));
    for (let round = 0; round < 8; round++) {
      let changed = false;
      for (const f of flippers) {
        const on = !lit.has(f.bx + "," + f.by);
        if (on !== f.on) { f.on = on; changed = true; }
      }
      if (!changed) break;
      lit = emit(flippers.filter((f) => f.on));
    }
    return lit;
  };

  // Pistons react to the new power. g: the level grid; at(x, y): what's there
  // (null off the level); free(x, y): can a pushed block go there (empty, and
  // not where the player is); state: remembers each piston's push.
  // fixed(ch, x, y): can't be pushed. moved(moves, clear): these blocks went
  // from x, y to a new x, y, and these squares have a piston's head in them now.
  const movePistons = (g, notes, lit, PISTON, HEAD, fixed, at, free, state, moved) => {
    for (let y = 0; y < g.length; y++) {
      for (let x = 0; x < g[y].length; x++) {
        if (g[y][x] !== PISTON) continue;
        const d = dirOf(notes, x, y), [dx, dy] = STEP[d];
        const fx = x + dx, fy = y + dy, k = x + "," + y;
        // powered: power touching any side except its head's
        const powered = Object.values(STEP).some(([sx, sy]) => (sx !== dx || sy !== dy) && lit.has((x + sx) + "," + (y + sy)));
        const st = state[k] || (state[k] = { out: at(fx, fy) === HEAD, moved: null });
        if (powered && !st.out) {
          const there = at(fx, fy);
          if (there === null) continue;
          if (there === "." ) { g[fy][fx] = HEAD; moved([], [[fx, fy]]); st.out = true; st.moved = null; continue; }
          // the row of blocks in front, up to the first empty square
          let n = 0;
          while (n < PUSH_MAX && at(fx + dx * n, fy + dy * n) !== "." && at(fx + dx * n, fy + dy * n) !== null
            && !fixed(at(fx + dx * n, fy + dy * n), fx + dx * n, fy + dy * n)) n++;
          const ex = fx + dx * n, ey = fy + dy * n;
          if (n === 0 || at(ex, ey) !== "." || !free(ex, ey)) continue; // too long, something unmovable, or nowhere to go
          for (let i = n; i > 0; i--) g[fy + dy * i][fx + dx * i] = g[fy + dy * (i - 1)][fx + dx * (i - 1)];
          g[fy][fx] = HEAD;
          moved(Array.from({ length: n }, (_, i) => [fx + dx * i, fy + dy * i, fx + dx * (i + 1), fy + dy * (i + 1)]), []);
          st.out = true;
          // where each pushed block ended up, nearest first
          st.moved = Array.from({ length: n }, (_, i) => ({ x: fx + dx * (i + 1), y: fy + dy * (i + 1), ch: g[fy + dy * (i + 1)][fx + dx * (i + 1)] }));
        } else if (!powered && st.out) {
          if (at(fx, fy) === HEAD) g[fy][fx] = ".";
          // pulls its row back, if the blocks are all still where they were pushed
          const m = st.moved;
          if (m && at(fx, fy) === "." && m.every((b) => at(b.x, b.y) === b.ch)) {
            for (const b of m) { g[b.y - dy][b.x - dx] = b.ch; g[b.y][b.x] = "."; }
            moved(m.map((b) => [b.x, b.y, b.x - dx, b.y - dy]), []);
          }
          st.out = false;
          st.moved = null;
        }
      }
    }
  };

  // a small arrow on each piston and flipper, showing which way it faces;
  // a flipper that's giving power glows. isOn(x, y) is optional (play only).
  const drawArrows = (ctx, grid, notes, TS, kinds, x0, x1, offX, isOn) => {
    for (let y = 0; y < grid.length; y++) {
      for (let x = Math.max(0, x0); x <= Math.min(x1, grid[y].length - 1); x++) {
        if (!kinds.includes(grid[y][x])) continue;
        const [dx, dy] = STEP[dirOf(notes, x, y)];
        const cx = x * TS + offX + TS / 2, cy = y * TS + TS / 2, r = TS * 0.22;
        if (isOn && isOn(x, y)) {
          ctx.fillStyle = "rgba(255, 70, 50, 0.35)";
          ctx.fillRect(x * TS + offX, y * TS, TS, TS);
        }
        ctx.save();
        ctx.translate(cx + dx * TS * 0.25, cy + dy * TS * 0.25);
        ctx.rotate(Math.atan2(dy, dx));
        ctx.fillStyle = "#ffffff";
        ctx.strokeStyle = "#000000";
        ctx.lineWidth = Math.max(1, TS / 24);
        ctx.beginPath();
        ctx.moveTo(r, 0);
        ctx.lineTo(-r * 0.7, -r * 0.8);
        ctx.lineTo(-r * 0.7, r * 0.8);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
        ctx.restore();
      }
    }
  };

  // The piston pictures are drawn facing up; these turn them to face their way.
  const ANGLE = { U: 0, R: Math.PI / 2, D: Math.PI, L: -Math.PI / 2 };
  // a head faces the way of the piston it came out of (the one behind it)
  const headDir = (grid, notes, x, y, PISTON) => {
    for (const [d, [dx, dy]] of Object.entries(STEP)) {
      if (grid[y - dy] && grid[y - dy][x - dx] === PISTON && dirOf(notes, x - dx, y - dy) === d) return d;
    }
    return "U";
  };
  // draws a piston or piston head at (px, py), turned; draw(px, py) draws it facing up
  const drawTurned = (ctx, dir, px, py, ts, draw) => {
    ctx.save();
    ctx.translate(px + ts / 2, py + ts / 2);
    ctx.rotate(ANGLE[dir] || 0);
    draw(-ts / 2, -ts / 2);
    ctx.restore();
  };

  return { DIRS, STEP, dirOf, valid, solve, movePistons, drawArrows, headDir, drawTurned };
})();
