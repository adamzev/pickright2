// Can you still win from every save point?
//
// A save point in the wrong place can trap you: you come back right next to
// danger and die again and again (Fortress had one by a blaze spawner, found
// by a player in December 2026). So for each save point the robot's winning
// run touches, it dies there on purpose, comes back at that save point, and
// has to beat the rest of the level from there.
const { boot } = require("./game");
const { searchFrom } = require("./search");

function apply(player, what) {
  if (what === "jump") player.jumpDown();
  else if (what === "let go") player.jumpUp();
  else if (what === "left") player.setMove(-1);
  else if (what === "right") player.setMove(1);
  else if (what === "stand") player.setMove(0);
  else if (what === "boost") player.boost();
}

/**
 * trace: a winning run from solve(). opts: as for solve (seconds is per save point).
 * Returns [{ x, y, ok, reason, tries }], one per save point, in the order they're reached.
 */
function savePoints(level, trace, opts = {}) {
  const g = boot({ seed: opts.seed || 12345, profile: opts.profile });
  const player = g.start(level, opts.mode);
  const { S } = player;
  const endTick = trace[trace.length - 1][0];

  // Play the win once, saving the game each time a new save point lights up.
  const found = [];
  const seen = new Set();
  let i = 0;
  for (let t = 0; t <= endTick; t++) {
    while (i < trace.length && trace[i][0] === t) apply(player, trace[i++][1]);
    if (t === endTick) break;
    player.step();
    if (S.state !== "run" || (opts.stopAtBoss && S.inBoss)) break;
    const c = S.checkpoint;
    if (c && !seen.has(c.x + "," + c.y)) {
      seen.add(c.x + "," + c.y);
      found.push({ x: c.x, y: c.y, snap: player.snapshot() });
    }
  }

  const out = [];
  for (const f of found) {
    // come back at it, as after a death, with nothing held down
    player.restore(f.snap);
    player.jumpUp();
    player.setMove(0);
    player.respawn();
    const start = player.snapshot();
    const base = { maxTries: 200000, maxTicks: (opts.maxGameSeconds || 600) * 120, q: 8, stopAtBoss: opts.stopAtBoss, human: opts.human, seconds: opts.seconds || 30 };
    let r = searchFrom(player, g.window, start, Object.assign({}, base, { every: opts.every || 6 }));
    let tries = r.tries;
    // like solve's second pass: finer timing before saying no
    if (!r.end) {
      r = searchFrom(player, g.window, start, Object.assign({}, base, { every: Math.max(1, Math.round((opts.every || 6) / 3)), exactTime: true }));
      tries += r.tries;
    }
    out.push({ x: f.x, y: f.y, ok: !!r.end, reason: r.end ? "beat it from here" : r.reason, tries });
  }
  player.stop();
  return out;
}

module.exports = { savePoints };
