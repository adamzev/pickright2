#!/usr/bin/env node
// Robot player: can this level be beaten?
//
//   node robot/cli.js                       every built-in level
//   node robot/cli.js "Fortress"            one built-in level, by name
//   node robot/cli.js my-level.json         a level file (Level Maker download)
//   node robot/cli.js --code <share code>   a level's share code
//   node robot/cli.js --endless 7           Endless, from seed 7 (first --width blocks)
//
// Options:
//   --seconds 60       how long to search each level
//   --every 6          ticks between choices (6 = 1/20 s; 3 finds tighter jumps, slower)
//   --bag rods=2,pearls=2   start with items in the bag (some levels need them)
//   --boss             also fight the level's bosses (slow; off = stop at the portal). See robot/boss.js
//   --details          list each level's 3 hardest jumps
//   --no-difficulty    skip measuring how hard it is (faster)
//   --save dir         save each level's winning moves (a replay) as JSON in dir
//   --human 150        play like a person: every jump must still work pressed up to 150 ms late
//   --mode easy        play in a mode (noob, easy, normal, hard, pro): its speed, hits and save points
//   --save-seconds 30  how long to search from each save point (see below)
//   --no-save-points   skip the save point check
//
// After a win, the robot also dies at each save point it reached and must
// beat the rest of the level from there, so a save point can't trap you in a
// loop of dying (robot/savepoints.js).
//
// Each win is checked by playing its moves again on a fresh game, from the
// start, with no rewinding. "✅" only shows when that replay wins too.
const fs = require("fs");
const path = require("path");
const { solve, replay } = require("./search");
const { solveWithBosses } = require("./boss");
const { boot } = require("./game");
const { difficulty } = require("./difficulty");
const { savePoints } = require("./savepoints");

const args = process.argv.slice(2);
const opt = (name, dflt) => {
  const i = args.indexOf("--" + name);
  if (i < 0) return dflt;
  const v = args[i + 1];
  args.splice(i, 2);
  return v;
};
const flag = (name) => { const i = args.indexOf("--" + name); if (i < 0) return false; args.splice(i, 1); return true; };

const seconds = +opt("seconds", 60);
const every = +opt("every", 6);
const bagText = opt("bag", "");
const code = opt("code", null);
const endless = opt("endless", null);
const width = +opt("width", 300);
const saveDir = opt("save", null);
const humanMs = +opt("human", 0);
const human = humanMs ? Math.max(1, Math.round(humanMs * 0.12)) : undefined; // ms -> ticks
const boss = flag("boss");
const skipDifficulty = flag("no-difficulty");
const details = flag("details");
const mode = opt("mode", "normal");
const saveSeconds = +opt("save-seconds", 30);
const skipSavePoints = flag("no-save-points");

const bag = {};
for (const part of bagText.split(",").filter(Boolean)) { const [k, v] = part.split("="); bag[k] = +v; }
const profile = bagText ? { blockdash_bag_v1: Object.assign({ coins: 0 }, bag) } : {};

const g = boot();
let levels;
if (code) levels = [g.T.decodeLevel(code)];
else if (endless !== null) levels = [endlessLevel(+endless, width)];
else if (args.length) {
  levels = args.map((a) => {
    if (fs.existsSync(a)) return readLevels(a);
    const l = g.levels.find((x) => x.name.toLowerCase() === a.toLowerCase());
    if (!l) { console.error(`No level or file called "${a}". Built-in levels: ${g.levels.map((x) => x.name).join(", ")}`); process.exit(2); }
    return [l];
  }).flat();
} else levels = g.levels;

// Any file the game's Level Maker can load, plus an "everything" backup (its saved levels).
function readLevels(file) {
  const text = fs.readFileSync(file, "utf8");
  try {
    const o = JSON.parse(text);
    if (o && o.blockdash_levels_v1) {
      const saved = o.blockdash_levels_v1;
      const list = Array.isArray(saved) ? saved : Object.values(saved);
      return list.map((l, i) => g.T.normalizeLevel(l, `${path.basename(file)} ${i + 1}`));
    }
  } catch (e) { /* not plain JSON: a blockdash-levels.js file, say */ }
  return g.T.parseLevelFile(text, path.basename(file));
}

// Endless is 4000 blocks; the robot checks the start of it, from a fixed seed.
function endlessLevel(seed, w) {
  const real = g.window.Math.random;
  let s = seed || 1;
  g.window.Math.random = () => { s = (s * 16807) % 2147483647; return s / 2147483647; };
  const lvl = g.T.makeEndless();
  g.window.Math.random = real;
  const rows = lvl.rows.map((r) => r.slice(0, w - 1) + (r === lvl.rows[lvl.rows.length - 2] ? "E" : r[w - 1]));
  // endless: it speeds up every lap like the real thing; notes: the Up elevators' heights
  return { name: `Endless seed ${seed} (first ${w} blocks)`, rows, notes: lvl.notes, bg: "overworld", endless: true };
}

let fails = 0;
// The boss portal's frames each need an eye of ender, crafted from a blaze rod
// and an ender pearl. If the level and the bag together can't supply enough,
// no amount of jumping helps, so say so instead of searching.
function missingEyes(lvl) {
  const all = lvl.rows.join("");
  const count = (ch) => all.split(ch).length - 1;
  const frames = count("R");
  if (!frames || !all.includes("G")) return 0;
  const rods = count("r") + (bag.rods || 0), pearls = (bag.pearls || 0) + 99 * count("N"); // endermen drop pearls
  const eyes = count("o") + (bag.eyes || 0) + (count("H") ? Math.min(rods, pearls) : 0);
  return Math.max(0, frames - eyes);
}

const tty = process.stdout.isTTY;
for (const level of levels) {
  const lvl = level;
  const short = missingEyes(lvl);
  if (short && !boss) {
    fails++;
    console.log(`${level.name.padEnd(28)} ❌ can't open the boss portal: ${short} more eye${short > 1 ? "s" : ""} of ender needed than the level and bag have. Try --bag rods=${short},pearls=${short}`);
    continue;
  }
  if (tty) process.stdout.write(`${level.name.padEnd(28)} 🤖 trying…\r`);
  const solver = boss ? solveWithBosses : solve;
  let r = solver(lvl, { seconds, every, profile, mode, stopAtBoss: !boss, human });
  // Before saying no: once more with choices 3x as often and timers always
  // counted, which finds tight jumps and timing tricks the quick pass merges away.
  // (Not if it got to a boss and lost: the way there is fine.)
  if (!r.beaten && !(boss && r.furthest.inBoss)) {
    if (tty) process.stdout.write(`${level.name.padEnd(28)} 🤖 trying again with finer timing…\r`);
    const fine = solver(lvl, { seconds, every: Math.max(1, Math.round(every / 3)), profile, mode, stopAtBoss: !boss, exactTime: true, human });
    if (fine.beaten || fine.furthest.x > r.furthest.x) {
      // both passes' tries go on the map
      fine.record.lines.push(...r.record.lines.slice(0, 60000 - fine.record.lines.length));
      fine.record.deaths.push(...r.record.deaths.slice(0, 20000 - fine.record.deaths.length));
      r = Object.assign(fine, { tries: r.tries + fine.tries, seconds: r.seconds + fine.seconds });
    }
  }
  let verdict;
  if (r.beaten) {
    const check = replay(lvl, r.trace, { profile, mode, stopAtBoss: !boss });
    verdict = check.state === "win" ? (r.boss ? "✅ beaten (reached the boss portal)" : boss && r.path.some((p) => p[2]) ? "✅ beaten, boss and all" : "✅ beaten")
      : `⚠️  robot won, but replaying its moves ${check.state === "dead" ? "died" : "didn't finish"} at block ${check.x.toFixed(1)} (game and robot disagree; worth a look)`;
    if (check.state !== "win") fails++;
    else if (!skipSavePoints) {
      if (tty) process.stdout.write(`${level.name.padEnd(28)} 🤖 checking save points…\r`);
      r.savePoints = savePoints(lvl, r.trace, { profile, mode, stopAtBoss: true, human, every, seconds: saveSeconds });
      if (r.savePoints.some((p) => !p.ok)) fails++;
    }
    else if (!skipDifficulty) {
      if (tty) process.stdout.write(`${level.name.padEnd(28)} 🤖 measuring difficulty…\r`);
      const d = difficulty(lvl, r.trace, { profile, mode, stopAtBoss: true });
      r.difficulty = d;
      if (d.jumps.length) {
        const h = d.hardest[0];
        verdict += `   difficulty ${d.score}/10 (${d.rating}) · tightest jump ${h.ms} ms at block ${h.x}`;
      } else verdict += "   difficulty 0/10 (no jumps needed)";
    }
  } else {
    fails++;
    const f = r.furthest;
    verdict = `❌ robot couldn't find a way: ${r.reason}. Furthest: block ${f.x} of ${lvl.rows[0].length}${f.inBoss ? " (in the boss arena)" : ""}`;
  }
  if (tty) process.stdout.write("\x1b[2K");
  console.log(`${level.name.padEnd(28)} ${verdict}   [${r.tries} tries, ${r.seconds.toFixed(1)} s; robot's run ${(r.ticks / 120).toFixed(1)} s]`);
  if (r.savePoints && r.savePoints.length) {
    const bad = r.savePoints.filter((p) => !p.ok);
    if (!bad.length) console.log(`${"".padEnd(28)}   💾 all ${r.savePoints.length} save point${r.savePoints.length > 1 ? "s" : ""} OK: the robot won again from each one`);
    for (const p of bad) console.log(`${"".padEnd(28)}   💾 ❌ save point at block ${p.x} (row ${p.y}): coming back there, the robot couldn't win (${p.reason}). It may trap players in a loop of dying.`);
  }
  if (details && r.difficulty) for (const j of r.difficulty.hardest) {
    console.log(`${"".padEnd(28)}   jump at block ${String(j.x).padEnd(5)} ${(j.ms + " ms").padEnd(7)} window, at ${(j.tick / 120).toFixed(1)} s into the run`);
  }
  if (saveDir && r.trace.length) {
    fs.mkdirSync(saveDir, { recursive: true });
    const file = path.join(saveDir, level.name.replace(/[^a-z0-9]+/gi, "-").toLowerCase() + ".json");
    fs.writeFileSync(file, JSON.stringify({ name: level.name, beaten: r.beaten, reason: r.reason, difficulty: r.difficulty, tries: r.record, path: r.path, toBoss: !boss, seed: 12345, profile, level, trace: r.trace }) + "\n");
  }
}
process.exit(fails ? 1 : 0);
