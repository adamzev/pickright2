// Fighting a boss: the TNT Mech and The Glitch.
//
// The search (search.js) goes for "further right", which means nothing in an
// arena: you have to climb before you can stomp the Mech, and mend the broken
// squares before you can stomp The Glitch. So a fight is played live instead,
// like a person would: look at where everything is, imagine a few things you
// could do for the next 0.8 seconds, do the best one for a moment, look again.
//
// It never rewinds after a mistake, and it can't see the future: each thing it
// imagines gets its own random numbers, so where the next TNT falls is a guess.
// Its timing is perfect, though, so a win means "can be beaten", not "easy".
const { boot } = require("./game");
const { solve, replay, searchFrom, clickReload } = require("./search");

const LOOK_AHEAD = 100; // ticks it imagines
const COMMIT = 12; // ticks before it looks again
const REACH = 2.2; // blocks up it trusts one jump with (a jump goes 2.4)
const PLAYER_H = 0.9, PLAYER_W = 0.8; // near enough, for judging distances

// The things to try: a way to go, when to jump (-1: don't), and whether to
// keep going or stop halfway.
const PLANS = [];
for (const d of [-1, 0, 1]) for (const j of [-1, 0, 14, 30]) for (const d2 of d ? [d, 0] : [0]) PLANS.push({ d, j, d2 });

// The arena's platforms: the middle and top of each run of blocks side by side.
function platforms(S) {
  const cells = (S.plats || []).filter(Array.isArray).slice().sort((a, b) => a[1] - b[1] || a[0] - b[0]);
  const runs = [];
  for (const [x, y] of cells) {
    const r = runs[runs.length - 1];
    if (r && r.y === y && r.to === x) r.to = x + 1;
    else runs.push({ from: x, to: x + 1, y });
  }
  return runs.map((r) => [(r.from + r.to) / 2, r.y]);
}

// How good is where you are, for getting on top of (tx, ty)? 0 is there. Too
// high for one jump: head for the platform below it first, and so on down.
function toward(S, plats, tx, ty) {
  const feet = S.player.y + PLAYER_H, x = S.player.x + PLAYER_W / 2;
  let gx = tx, gy = ty, climbs = 0;
  while (feet - gy > REACH && climbs < 6) {
    const next = plats.filter((p) => p[1] > gy + 0.3).sort((a, b) => a[1] - b[1] || Math.abs(a[0] - gx) - Math.abs(b[0] - gx))[0];
    if (!next) break;
    [gx, gy] = next;
    climbs++;
  }
  return -25 * climbs - Math.abs(x - gx) - 2 * Math.max(0, feet - gy);
}

// How well the fight is going. This is what the search doesn't know.
function score(S, plats, hp) {
  const b = S.boss;
  if (S.state === "bossdown" || S.state === "win" || !S.inBoss || !b) return 1e5;
  let v = (hp - b.hp) * 1000;
  if (b.glitch) {
    const broken = b.broken.filter((c) => !c.fixed);
    if (b.mode !== "phase") v += 400 + toward(S, plats, b.x + 1, b.top); // solid: stomp it
    else v += (b.broken.length - broken.length) * 60 + (broken.length ? Math.max(...broken.map((c) => toward(S, plats, c.x + 0.5, c.y))) : 0);
  } else if (b.stage === 1 && b.open) v += 300 + toward(S, plats, HEAD.x, HEAD.y); // climb and stomp
  else v -= Math.abs(S.player.x - 6) * 1.2; // dodging: wait near the first platform
  return v;
}
const HEAD = { x: 17.4, y: 4.6 }; // the Mech's head (BOSS_BODY and BOSS_TOP in blockdash.js)

/**
 * Fight the boss you've just met, live. Writes what it presses into out, as
 * [tick, "jump" | "let go" | "left" | "right" | "stand"], from tick on.
 * Returns { tick, won, reason }.
 */
function fight(player, out, tick, { seconds = 60, seed = 1 } = {}) {
  const { S } = player, t0 = Date.now();
  let held = !!S.holding, dir = 0, dreams = seed * 7919;
  const press = (j) => { if (j === held) return; held = j; out.push([tick, j ? "jump" : "let go"]); if (j) player.jumpDown(); else player.jumpUp(); };
  const go = (d) => { if (d === dir) return; dir = d; out.push([tick, d > 0 ? "right" : d < 0 ? "left" : "stand"]); player.setMove(d); };
  const step = () => { player.step(); tick++; };
  press(false);
  out.push([tick, "stand"]);
  player.setMove(0);
  const over = () => S.state === "dead" || S.state === "win" || !S.inBoss;

  while (!over()) {
    if (Date.now() - t0 > seconds * 1000) return { tick, won: false, reason: `gave up after ${seconds} s of fighting` };
    if (S.state !== "run") { press(false); go(0); step(); continue; } // it walks on, or falls apart: watch
    const now = player.snapshot(), hp = S.boss ? S.boss.hp : 0, plats = platforms(S);
    let best = null;
    for (const plan of PLANS) {
      player.restore({ ...now, seed: (now.seed ^ Math.imul(++dreams, 0x9e3779b1)) | 0 });
      player.jumpUp();
      let top = -Infinity, died = 0;
      for (let t = 0; t < LOOK_AHEAD; t++) {
        player.setMove(t < LOOK_AHEAD / 2 ? plan.d : plan.d2);
        if (t === plan.j) player.jumpDown();
        player.step();
        if (S.state === "dead") { died = t + 1; break; }
        if (S.state !== "run") break;
        if (t > 20 && S.player.onGround) top = Math.max(top, score(S, plats, hp));
      }
      const v = died ? -5000 + died * 20 : Math.max(top, score(S, plats, hp));
      if (!best || v > best.v) best = { v, plan };
    }
    player.restore(now);
    player.setMove(dir);
    const { plan } = best;
    press(false);
    go(plan.d);
    if (plan.j === 0) press(true);
    for (let t = 0; t < COMMIT && S.state === "run" && !over(); t++) step();
    // hold a jump until the top of it
    for (let t = 0; t < COMMIT && plan.j === 0 && S.state === "run" && !over() && !S.player.onGround && S.player.vy < 0; t++) step();
  }
  press(false);
  go(0);
  return { tick, won: S.state !== "dead", reason: S.state === "dead" ? "the boss won" : "beat the boss" };
}

// Play a trace from the start until the boss arena. Returns the tick it got there.
function playToBoss(player, w, trace) {
  const { S } = player;
  const end = trace[trace.length - 1][0];
  let i = 0;
  for (let tick = 0; tick <= end; tick++) {
    while (i < trace.length && trace[i][0] === tick) {
      const what = trace[i++][1];
      if (what === "jump") player.jumpDown();
      else if (what === "let go") player.jumpUp();
      else if (what === "boost") player.boost();
      else if (what !== "end") player.setMove(what === "right" ? 1 : what === "left" ? -1 : 0);
    }
    if (S.inBoss || tick === end) return tick;
    if (S.state === "link") player.jumpDown();
    player.step();
    if (S.state === "crash") clickReload(w);
  }
  return end;
}

/**
 * Beat a level with its bosses. The search does the level, and the Galactic
 * Monstrosity (you just have to get past it, which is what it's good at); the
 * other bosses are fought live, up to 3 goes each. Same answer as solve().
 */
function solveWithBosses(level, opts = {}) {
  const r = solve(level, { ...opts, stopAtBoss: true });
  if (!r.beaten || !r.boss) return r;
  const t0 = Date.now(), every = opts.every || 6, seconds = opts.seconds || 60;
  const g = boot({ seed: opts.seed || 12345, profile: opts.profile }), player = g.start(level, opts.mode), { S } = player;
  let trace = r.trace.filter((m) => m[1] !== "end"), tick = playToBoss(player, g.window, r.trace), reason = "", tries = r.tries;
  // every part starts with nothing pressed
  const letGo = () => { player.jumpUp(); player.setMove(0); trace.push([tick, "let go"], [tick, "stand"]); };
  letGo();
  const search = (more) => {
    letGo();
    const f = searchFrom(player, g.window, player.snapshot(), { ...opts, every, seconds, q: 8, maxTries: 200000, maxTicks: 600 * 120, startTick: tick, ...more });
    tries += f.tries;
    reason = f.reason;
    if (!f.end) return false;
    trace.push(...f.trace(every).filter((m) => m[1] !== "end"));
    tick = f.end.tick;
    player.restore(f.end.snapAtEnd);
    return true;
  };
  let ok = true;
  while (ok && S.state !== "win") {
    if (!S.inBoss) { ok = search({ stopAtBoss: true }); continue; } // on to the next boss, or the End
    while (S.inBoss && !S.boss && S.state !== "run" && S.state !== "dead") { player.step(); tick++; } // it's still arriving
    if (S.boss && S.boss.galaxy) { ok = search({ stopAtBoss: false }); continue; }
    const start = player.snapshot(), at = tick;
    ok = false;
    for (let go = 1; go <= 3 && !ok; go++) {
      player.restore(start);
      const moves = [], f = fight(player, moves, at, { seconds, seed: go });
      tries++;
      reason = f.reason;
      if (f.won) { ok = true; tick = f.tick; trace.push(...moves); } else if (go === 3) { tick = f.tick; trace.push(...moves); }
    }
  }
  trace.push([tick, "end"]);
  const inBoss = !!S.inBoss, x = +S.player.x.toFixed(1), y = +S.player.y.toFixed(1);
  player.stop();
  return { ...r, beaten: ok, boss: false, trace, ticks: tick, tries, seconds: r.seconds + (Date.now() - t0) / 1000,
    furthest: { x, y, inBoss }, path: replay(level, trace, { ...opts, stopAtBoss: false, path: true }).path, reason: ok ? "reached the End" : reason };
}

module.exports = { solveWithBosses, fight };
