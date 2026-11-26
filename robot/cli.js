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
//   --boss             also fight the boss after the End portal (slow; off = stop at the portal)
//   --save dir         save each level's winning moves (a replay) as JSON in dir
//
// Each win is checked by playing its moves again on a fresh game, from the
// start, with no rewinding. "✅" only shows when that replay wins too.
const fs = require("fs");
const path = require("path");
const { solve, replay } = require("./search");
const { boot } = require("./game");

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
const boss = flag("boss");

const bag = {};
for (const part of bagText.split(",").filter(Boolean)) { const [k, v] = part.split("="); bag[k] = +v; }
const profile = bagText ? { blockdash_bag_v1: Object.assign({ coins: 0 }, bag) } : {};

const g = boot();
let levels;
if (code) levels = [g.T.decodeLevel(code)];
else if (endless !== null) levels = [endlessLevel(+endless, width)];
else if (args.length) {
  levels = args.map((a) => {
    if (fs.existsSync(a)) {
      const data = JSON.parse(fs.readFileSync(a, "utf8"));
      const list = Array.isArray(data) ? data : [data];
      return list.map((o, i) => g.T.normalizeLevel(o, path.basename(a, ".json") + (list.length > 1 ? ` ${i + 1}` : "")));
    }
    const l = g.levels.find((x) => x.name.toLowerCase() === a.toLowerCase());
    if (!l) { console.error(`No level or file called "${a}". Built-in levels: ${g.levels.map((x) => x.name).join(", ")}`); process.exit(2); }
    return [l];
  }).flat();
} else levels = g.levels;

// Endless is 4000 blocks; the robot checks the start of it, from a fixed seed.
function endlessLevel(seed, w) {
  const real = g.window.Math.random;
  let s = seed || 1;
  g.window.Math.random = () => { s = (s * 16807) % 2147483647; return s / 2147483647; };
  const lvl = g.T.makeEndless();
  g.window.Math.random = real;
  const rows = lvl.rows.map((r) => r.slice(0, w - 1) + (r === lvl.rows[lvl.rows.length - 2] ? "E" : r[w - 1]));
  return { name: `Endless seed ${seed} (first ${w} blocks)`, rows, bg: "overworld" };
}

let fails = 0;
for (const level of levels) {
  const lvl = level;
  const r = solve(lvl, { seconds, every, profile, stopAtBoss: !boss });
  let verdict;
  if (r.beaten) {
    const check = replay(lvl, r.trace, { profile, stopAtBoss: !boss });
    verdict = check.state === "win" ? (r.boss ? "✅ beaten (reached the boss portal)" : "✅ beaten")
      : `⚠️  robot won, but replaying its moves ${check.state === "dead" ? "died" : "didn't finish"} at block ${check.x.toFixed(1)} (game and robot disagree; worth a look)`;
    if (check.state !== "win") fails++;
  } else {
    fails++;
    const f = r.furthest;
    verdict = `❌ not beaten: ${r.reason}. Furthest: block ${f.x}, height ${(11 - f.y).toFixed(1)}${f.inBoss ? " (in the boss arena)" : ""}`;
  }
  console.log(`${level.name.padEnd(28)} ${verdict}   [${r.tries} tries, ${r.seconds.toFixed(1)} s; robot's run ${(r.ticks / 120).toFixed(1)} s]`);
  if (saveDir && r.trace.length) {
    fs.mkdirSync(saveDir, { recursive: true });
    const file = path.join(saveDir, level.name.replace(/[^a-z0-9]+/gi, "-").toLowerCase() + ".json");
    fs.writeFileSync(file, JSON.stringify({ level: level.name, beaten: r.beaten, bag, trace: r.trace }) + "\n");
  }
}
process.exit(fails ? 1 : 0);
