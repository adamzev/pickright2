// How hard is a level? Measured from the robot's winning run.
//
// For each jump the robot made, try pressing it earlier and later (up to a
// quarter second either way) and see which still work: after the off-time
// press, the robot gets to re-plan (like a player would) and must still be
// alive and as far along as the real run was a second later. The range that works is the
// jump's "window". A wide window means you can jump any time around there; a
// narrow one means you have to hit it exactly. The level's difficulty comes
// from its tightest windows, since one hard jump is what makes you retry.
//
// It's a lower bound on how forgiving a jump is: the robot found one way
// through, and another route might be easier.
const { boot } = require("./game");
const { searchFrom } = require("./search");

const SHIFT = 30; // ticks either way (1/4 s)
const STRIDE = 2; // try every 2nd tick: plenty for windows measured in tens of ms

// Rough bands, in milliseconds of window.
const BANDS = [
  [250, "easy"],
  [150, "medium"],
  [80, "hard"],
  [40, "very hard"],
  [0, "expert"],
];
const band = (ms) => BANDS.find(([min]) => ms >= min)[1];

function apply(player, what) {
  if (what === "jump") player.jumpDown();
  else if (what === "let go") player.jumpUp();
  else if (what === "left") player.setMove(-1);
  else if (what === "right") player.setMove(1);
  else if (what === "stand") player.setMove(0);
  else if (what === "boost") player.boost();
}

/** trace: from solve(). Returns { jumps: [{tick, x, y, ms}], score, rating, hardest }. */
function difficulty(level, trace, opts = {}) {
  const g = boot({ seed: opts.seed || 12345, profile: opts.profile });
  const player = g.start(level, opts.mode);
  const { S } = player;
  const endTick = trace[trace.length - 1][0];
  const isGoal = () => S.state === "win" || (opts.stopAtBoss && S.inBoss);

  // Each press, with its matching let go (which moves with it, so the jump keeps its height).
  const presses = [];
  for (let i = 0; i < trace.length; i++) {
    if (trace[i][1] !== "jump") continue;
    const up = trace.findIndex((e, j) => j > i && e[1] === "let go");
    presses.push({ i, up, tick: trace[i][0] });
  }
  if (!presses.length) return { jumps: [], score: 0, rating: "easy", hardest: [] };

  // One pass of the real run, saving the game a quarter second before each press.
  const snaps = new Map();
  const want = new Set(presses.map((p) => Math.max(0, p.tick - SHIFT)));
  const xAt = new Map();
  let k = 0;
  for (let t = 0; t <= endTick; t++) {
    xAt.set(t, S.player.x);
    if (want.has(t)) snaps.set(t, player.snapshot());
    while (k < trace.length && trace[k][0] === t) apply(player, trace[k++][1]);
    if (t < endTick) player.step();
  }

  const jumps = presses.map((p, n) => {
    const from = Math.max(0, p.tick - SHIFT);
    const next = n + 1 < presses.length ? presses[n + 1].tick : endTick;
    const until = Math.min(endTick, next + 120);
    // How far the real run got a second after this press: the finish line for a recovery.
    const goalTick = Math.min(endTick, p.tick + 120);
    const goalX = xAt.get(goalTick);
    const works = (d) => {
      if (d === 0) return true;
      if (p.tick + d < from) return false;
      player.restore(snaps.get(from));
      // the real run's buttons up to the moment of the (moved) press, then the press
      const pressAt = p.tick + d;
      let j = trace.findIndex((e) => e[0] >= from);
      for (let t = from; t < pressAt; t++) {
        while (j >= 0 && j < trace.length && trace[j][0] === t) {
          if (j !== p.i && j !== p.up) apply(player, trace[j][1]);
          j++;
        }
        player.step();
        if (S.state === "dead") return false;
        if (isGoal()) return true;
      }
      apply(player, "jump");
      const after = player.snapshot();
      // Quick check first: the real run's later buttons, unchanged (its let go moved along with the press).
      let k2 = trace.findIndex((e) => e[0] >= pressAt);
      const later = trace.map((e, n) => (n === p.up ? [e[0] + d, e[1]] : e));
      let ok = true;
      for (let t = pressAt; t < goalTick + 120 && ok; t++) {
        for (let n = 0; n < later.length; n++) if (later[n][0] === t && n !== p.i && (n === p.up || n > p.i || later[n][0] >= pressAt)) apply(player, later[n][1]);
        player.step();
        if (S.state === "dead") ok = false;
        else if (isGoal() || S.player.x >= goalX - 0.05) break;
      }
      if (ok && S.state !== "dead") return true;
      void k2;
      const r = searchFrom(player, g.window, after, {
        every: 6, maxTries: 120, seconds: 1, maxTicks: goalTick + 240, q: 8, startTick: pressAt,
        stopAtBoss: opts.stopAtBoss, exactTime: true,
        goal: (s2) => s2.player.x >= goalX - 0.05,
      });
      return !!r.end;
    };
    // Big steps outward, then one half step at the edge: same answer, fewer tries.
    const edge = (dir) => {
      let at = 0;
      while (Math.abs(at + dir * 2 * STRIDE) <= SHIFT && works(at + dir * 2 * STRIDE)) at += dir * 2 * STRIDE;
      if (Math.abs(at + dir * STRIDE) <= SHIFT && works(at + dir * STRIDE)) at += dir * STRIDE;
      return at;
    };
    const lo = edge(-1), hi = edge(1);
    // where the jump was
    player.restore(snaps.get(from));
    let j = trace.findIndex((e) => e[0] >= from);
    for (let t = from; t < p.tick; t++) {
      while (j >= 0 && j < trace.length && trace[j][0] === t) apply(player, trace[j++][1]);
      player.step();
    }
    const ms = Math.round(((hi - lo + STRIDE) / 120) * 1000);
    return { tick: p.tick, x: +S.player.x.toFixed(1), y: +S.player.y.toFixed(1), ms, capped: lo === -SHIFT && hi === SHIFT };
  });
  player.stop();

  // Score 0-10: mostly the tightest jump, a bit from how many tight ones there are.
  const sorted = jumps.map((j) => j.ms).sort((a, b) => a - b);
  const toScore = (ms) => Math.max(0, Math.min(10, 10 * (1 - Math.log(ms / 25) / Math.log(500 / 25))));
  const tight = jumps.filter((j) => j.ms < 150).length;
  const score = +Math.min(10, toScore(sorted[0]) * 0.8 + toScore(sorted[Math.floor(sorted.length / 4)]) * 0.2 + Math.min(1.5, tight * 0.15)).toFixed(1);
  return {
    jumps,
    score,
    rating: band(sorted[0]),
    hardest: [...jumps].sort((a, b) => a.ms - b.ms).slice(0, 3),
  };
}

module.exports = { difficulty, band };
