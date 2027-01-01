// The robot: tries moves on the real game until it reaches the End.
//
// Every few ticks it picks one "move": jump held or not, and (when the level
// lets you walk) left, right or stand. Each try that doesn't die is saved, and
// the most promising saved try (furthest along) is grown next. Tries that land
// in a spot it has already been to, with the level in the same shape, are
// dropped; that's what lets it finish instead of trying forever.
const { boot } = require("./game");

const ENTITY_LISTS = ["bullets", "arrows", "fireballs", "blazes", "mobs", "movers", "plats", "fallers", "risers", "critters", "slides", "spawners", "watchers"];

// What counts as "the same spot". Rounded, so near-identical tries merge.
function stateKey(S, held, q, blinky, exact) {
  const p = S.player;
  const parts = [
    S.state, S.inBoss ? 1 : 0, S.crash ? 1 : 0, S.bossesBeaten || 0,
    Math.round(p.x * q), Math.round(p.y * q), Math.round(p.vy || 0), p.onGround ? 1 : 0,
    held ? 1 : 0, S.keys, S.armor, S.rods, S.pearls, S.eyes, S.framesLeft, S.megas, S.effect || "", S.free ? 1 : 0, S.flying ? 1 : 0,
  ];
  // Timed things (blink blocks, shooters) make *when* you get somewhere
  // matter. Running levels: the exact moment (cheap, since where you are
  // mostly sets it anyway). Walking: only where blink blocks are in their
  // 2-second cycle, so standing still doesn't count as new forever.
  if (exact || !S.free) parts.push(Math.round((S.time || 0) * 20));
  else if (blinky) parts.push(Math.floor(((S.runT || 0) % 2) * 10));
  // Bosses run on their own timers (attack stages, rain), so all of a boss's
  // numbers count, rounded to a quarter, plus anything it has thrown.
  if (S.boss) {
    for (const [k, v] of Object.entries(S.boss)) {
      if (typeof v === "number") parts.push(k + Math.round(v * 4));
      else if (typeof v === "boolean") parts.push(k + (v ? 1 : 0));
      else if (Array.isArray(v)) for (const e of v) if (e && typeof e.x === "number") parts.push(Math.round(e.x), Math.round(e.y || 0));
    }
  }
  if (S.knock) parts.push("k" + Math.round(S.knock));
  parts.push(S.grid.map((r) => r.join("")).join(""));
  for (const k of ENTITY_LISTS) {
    const list = S[k];
    if (!Array.isArray(list)) continue;
    for (const e of list) if (e && typeof e.x === "number") parts.push(Math.round(e.x), Math.round(e.y || 0));
  }
  return parts.join("|");
}

// How far along a try is. Reaching the boss arena or hurting the boss counts as more than any distance.
function progress(S, bossMax) {
  // each boss already beaten (a level can have several) beats anything before it
  let v = S.player.x + 100000 * (S.bossesBeaten || 0);
  if (S.inBoss) {
    v += 10000;
    if (S.boss && typeof S.boss.hp === "number") v += (bossMax.hp = Math.max(bossMax.hp || 0, S.boss.hp), bossMax.hp - S.boss.hp) * 1000;
  }
  // things you carry are usually needed later (keys for doors, eyes for the boss portal)
  return v + 50 * S.keys + 20 * ((S.rods || 0) + (S.pearls || 0) + 2 * (S.eyes || 0)) - 100 * (S.framesLeft || 0); // a placed eye beats one in your pocket
}

class Heap {
  constructor() { this.a = []; }
  get size() { return this.a.length; }
  push(n) {
    const a = this.a; a.push(n);
    let i = a.length - 1;
    while (i > 0) { const j = (i - 1) >> 1; if (a[j].pri >= n.pri) break; a[i] = a[j]; i = j; }
    a[i] = n;
  }
  pop() {
    const a = this.a, top = a[0], last = a.pop();
    if (a.length) {
      let i = 0;
      for (;;) {
        const l = 2 * i + 1, r = l + 1;
        let m = i;
        if (l < a.length && a[l].pri > (m === i ? last.pri : a[m].pri)) m = l;
        if (r < a.length && a[r].pri > (m === i ? last.pri : a[m].pri)) m = r;
        if (m === i) break;
        a[i] = a[m]; i = m;
      }
      a[i] = last;
    }
    return top;
  }
}

// The moves to try from here.
function movesFor(S) {
  const dirs = S.free ? [1, 0, -1] : [0];
  const out = [];
  for (const d of dirs) for (const j of [false, true]) out.push({ d, j });
  if (S.boostOn && S.boostCD <= 0) out.push({ d: S.free ? 1 : 0, j: false, boost: true });
  return out;
}

// Human mode (opts.human = a window in ticks): a person can't press at the
// exact tick, so the robot only makes a jump that would still work pressed
// a bit later. From where it would press, it tries waiting half the window
// and the whole window first; each version holds jump until it lands (or
// for 3/4 s), and must not die. So every jump on its route has a window at
// least that wide. Only for running (not walking) levels: there you choose
// when, not where.
function humanOk(player, node, m, window) {
  const { S } = player;
  for (const wait of [Math.round(window / 2), window]) {
    player.restore(node.snap);
    if (node.held) player.jumpUp();
    player.setMove(m.d);
    for (let i = 0; i < wait; i++) {
      player.step();
      if (S.state === "win") return true;
      if (S.state === "dead") return false; // waiting that long already loses
    }
    player.jumpDown();
    let flew = false;
    for (let i = 0; i < 90; i++) {
      player.step();
      if (S.state === "win") break;
      if (S.state === "dead") return false;
      if (!S.player.onGround) flew = true;
      else if (flew) break; // landed
    }
  }
  return true;
}

/**
 * Try to beat a level.
 * opts.every   ticks between choices (6 = 1/20 s). Smaller finds tighter jumps but is slower.
 * opts.maxTries  give up after this many saved tries.
 * opts.seconds   give up after this long.
 * opts.maxGameSeconds  a single run longer than this is dropped.
 * opts.human     a window in ticks (18 = 150 ms): only jumps a person could time (see humanOk).
 * Returns { beaten, trace, ticks, tries, furthest, reason }.
 */
function solve(level, opts = {}) {
  const every = opts.every || 6;
  const maxTries = opts.maxTries || 200000;
  const seconds = opts.seconds || 60;
  const maxTicks = (opts.maxGameSeconds || 600) * 120;
  const q = opts.grain || 8; // 8 = spots an eighth of a block apart
  const g = boot({ seed: opts.seed || 12345, profile: opts.profile });
  const player = g.start(level, opts.mode);
  const { S } = player;
  const start = player.snapshot();
  const record = { lines: [], deaths: [] };
  const { end, best, tries, reason, t0 } = searchFrom(player, g.window, start, Object.assign({}, opts, { every, maxTries, seconds, maxTicks, q, record }));
  const reachedBoss = !!end && !!opts.stopAtBoss && (player.restore(end.snapAtEnd), !!S.inBoss && S.state !== "win");
  const last = end || best;
  player.restore(start);
  const result = {
    beaten: !!end,
    boss: reachedBoss,
    trace: traceOf(last, every),
    ticks: last.tick,
    tries,
    seconds: (Date.now() - t0) / 1000,
    furthest: furthestOf(level, traceOf(best, every), opts),
    record,
    path: replay(level, traceOf(last, every), Object.assign({}, opts, { path: true })).path,
    reason: end ? "reached the End" : reason,
  };
  player.stop();
  return result;
}

/**
 * The search itself, from a saved game. Used for whole levels (solve) and for
 * short "can you still recover from here?" checks (difficulty.js).
 * opts.goal(S): extra finish line, besides the End.
 */
function searchFrom(player, w, start, opts) {
  const { every, maxTries, seconds, maxTicks, q } = opts;
  const { S } = player;
  const bossMax = {}; // the boss's full health, learned when the fight starts
  const blinky = S.template.some((r) => r.some((c) => String(c).startsWith("I")));

  const seen = new Set();
  const heap = new Heap();
  // A try: its saved game, how it got there (parent + move), and when.
  const startTick = opts.startTick || 0;
  player.restore(start);
  const root = { snap: start, parent: null, move: null, tick: startTick, held: !!S.holding, dir: 0, pri: 0, x: S.player.x, y: S.player.y, boss: !!S.inBoss };
  // opts.record: collects every try for the map (lines between choices, and where tries died)
  const rec = opts.record;
  const r2 = (v) => Math.round(v * 100) / 100;
  const line = (a, x, y, boss) => { if (rec && !a.boss && !boss && rec.lines.length < 60000) rec.lines.push([r2(a.x), r2(a.y), r2(x), r2(y)]); };
  heap.push(root);
  seen.add(stateKey(S, false, q, blinky, opts.exactTime));
  let best = root, bestProg = progress(S, bossMax), tries = 0, end = null, reason = "ran out of things to try";
  const t0 = Date.now();
  let told = t0;

  while (heap.size) {
    // opts.progress: told how it's going, twice a second (the Level Maker draws it)
    if (opts.progress && Date.now() - told > 500) { told = Date.now(); opts.progress({ deaths: rec ? rec.deaths : [], path: spotsOf(best) }); }
    if (tries >= maxTries) { reason = `gave up after ${tries} tries`; break; }
    if (Date.now() - t0 > seconds * 1000) { reason = `gave up after ${seconds} s`; break; }
    const node = heap.pop();
    if (process.env.RDEBUG) { player.restore(node.snap); console.log("pop", node.tick, S.player.x.toFixed(2), S.player.y.toFixed(2), node.held, node.pri.toFixed(2)); }
    player.restore(node.snap);
    const moves = movesFor(S);
    const walking = !!S.free; // (S changes as each move is tried)
    for (const m of moves) {
      if (opts.human && m.j && !node.held && !walking && !humanOk(player, node, m, opts.human)) continue;
      player.restore(node.snap);
      if (m.j && !node.held) player.jumpDown();
      if (!m.j && node.held) player.jumpUp();
      player.setMove(m.d);
      if (m.boost) player.boost();
      let tick = node.tick, outcome = null;
      for (let i = 0; i < every; i++) {
        player.step();
        tick++;
        if (S.state === "win" || (opts.stopAtBoss && S.inBoss) || (opts.goal && opts.goal(S))) { outcome = "win"; break; }
        if (S.state === "dead") { outcome = "dead"; break; }
        if (S.state === "crash") clickReload(w);
        // the Glitchy link: click it, and watch the 1s and 0s to the end
        while (S.state === "link" || S.state === "code" || S.state === "untech") { if (S.state === "link") player.jumpDown(); player.step(); tick++; }
        if (S.state === "win") { outcome = "win"; break; }
        if (S.state === "mini") { outcome = "mini"; break; }
      }
      // After a Blink the game holds still while the camera glides over, and
      // nothing you press matters: play the glide through. (Stopping during
      // it, every try would look like one already made, and the robot would
      // give up.)
      while (!outcome && S.warp && S.state === "run") { player.step(); tick++; }
      if (process.env.RDEBUG && outcome) console.log("  ", outcome, tick, S.player.x.toFixed(2), S.player.y.toFixed(2));
      if (outcome === "dead" && rec && !S.inBoss) { line(node, S.player.x, S.player.y, false); if (rec.deaths.length < 20000) rec.deaths.push([r2(S.player.x), r2(S.player.y)]); }
      if (outcome === "dead" || outcome === "mini") { if (outcome === "mini") reason = "reached a minigame (the robot can't play those yet)"; continue; }
      if (tick > maxTicks) continue;
      const child = { parent: node, move: m, tick, held: m.j, dir: m.d, x: S.player.x, y: S.player.y, boss: !!S.inBoss };
      if (outcome === "win") { child.snapAtEnd = player.snapshot(); end = child; break; }
      const key = stateKey(S, m.j, q, blinky, opts.exactTime);
      if (seen.has(key)) { if (process.env.RDEBUG) console.log("  seen", tick, S.player.x.toFixed(2), S.player.y.toFixed(2), key.slice(0, 60)); continue; }
      seen.add(key);
      tries++;
      line(node, S.player.x, S.player.y, child.boss);
      const prog = progress(S, bossMax);
      child.snap = player.snapshot();
      child.pri = prog - tick / 2400; // furthest first; earlier wins ties
      if (prog > bestProg) { bestProg = prog; best = child; }
      heap.push(child);
    }
    if (end) break;
    // Saved games of tries already grown aren't needed again.
    node.snap = null;
  }
  if (!end && !heap.size && tries < maxTries) reason = "ran out of things to try";
  return { end, best, tries, reason, t0, trace: (n) => traceOf(end || best, n) };
}

// Where a try has been: a spot for each choice, from the start.
function spotsOf(node) {
  const spots = [];
  for (let n = node; n; n = n.parent) spots.push([+n.x.toFixed(2), +n.y.toFixed(2), n.boss ? 1 : 0]);
  return spots.reverse();
}

function clickReload(w) {
  const b = [...w.document.querySelectorAll(".fake-crash button")].find((x) => x.textContent.includes("Respawn"));
  if (b) b.click();
}

// The moves as a list of button changes: [tick, "jump"|"let go"|"left"|"right"|"stand"|"boost"].
function traceOf(node, every) {
  const moves = [];
  // a move starts where the one before it ended (usually `every` ticks, but
  // longer through a Blink's glide)
  for (let n = node; n && n.move; n = n.parent) moves.push({ tick: n.parent ? n.parent.tick : n.tick - every, m: n.move });
  moves.reverse();
  const out = [];
  let held = false, dir = 0;
  for (const { tick, m } of moves) {
    if (m.j !== held) { out.push([tick, m.j ? "jump" : "let go"]); held = m.j; }
    if (m.d !== dir) { out.push([tick, m.d > 0 ? "right" : m.d < 0 ? "left" : "stand"]); dir = m.d; }
    if (m.boost) out.push([tick, "boost"]);
  }
  out.push([node.tick, "end"]);
  return out;
}

// Where the furthest try was: block x, and whether it was in the boss arena.
function furthestOf(level, trace, opts) {
  const r = replay(level, trace, opts);
  return { x: +r.x.toFixed(1), y: +r.y.toFixed(1), inBoss: r.inBoss };
}

/**
 * Play a trace from the very start on a fresh game (no rewinding) and say how
 * it ends. This is the check that the robot's win is real.
 */
function replay(level, trace, opts = {}) {
  const g = boot({ seed: opts.seed || 12345, profile: opts.profile });
  const player = g.start(level, opts.mode);
  const { S } = player;
  const endTick = trace[trace.length - 1][0];
  let i = 0, state = "run";
  const path = [], lands = [], presses = []; // lands: where it came down after being in the air. presses: where it pressed jump
  const pathEvery = opts.pathEvery || 6;
  let air = false, fell = 0, off = 0;
  for (let tick = 0; tick <= endTick; tick++) {
    while (i < trace.length && trace[i][0] === tick) {
      const what = trace[i][1];
      if (what === "jump") { if (opts.path && !S.inBoss) presses.push([+S.player.x.toFixed(2), +S.player.y.toFixed(2)]); player.jumpDown(); }
      else if (what === "let go") player.jumpUp();
      else if (what === "left") player.setMove(-1);
      else if (what === "right") player.setMove(1);
      else if (what === "stand") player.setMove(0);
      else if (what === "boost") player.boost();
      i++;
    }
    if (tick === endTick) break;
    if (S.state === "link") player.jumpDown(); // click the Glitchy link, as the search did
    player.step();
    if (S.state === "crash") clickReload(g.window);
    // (holding jump, it lands and is off again in the same step: falling, then going up)
    const again = air && tick - off > 13 && fell > 0 && S.player.vy < -5;
    fell = S.player.vy;
    if (!S.player.onGround && !again) { if (!air) off = tick; air = true; } // (13: just off an edge, you can still jump)
    else if (air) { air = again; off = tick; if (opts.path && !S.inBoss) lands.push([+S.player.x.toFixed(2), +S.player.y.toFixed(2)]); }
    if (opts.path && tick % pathEvery === 0) path.push([+S.player.x.toFixed(2), +S.player.y.toFixed(2), S.inBoss ? 1 : 0]);
    if (S.state === "win" || S.state === "dead") { state = S.state; break; }
    if (opts.stopAtBoss && S.inBoss) { state = "win"; break; }
  }
  const out = { state: S.state === "win" ? "win" : state, x: S.player.x, y: S.player.y, inBoss: !!S.inBoss, path, lands, presses };
  player.stop();
  return out;
}

module.exports = { solve, replay, searchFrom, clickReload };
