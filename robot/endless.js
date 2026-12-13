#!/usr/bin/env node
// Robot check for Endless (and the Daily): can every segment be beaten?
//
// Endless is built from pieces, a few at a time, with a gate after each
// segment: a low doorway you can only run through on the floor. Leaving a
// gate, you're always in the same spot, so each segment can be checked on its
// own, from just past one gate to the next: if every segment can be beaten,
// so can any run made of them. That's far quicker than playing 4000 blocks,
// and a failure points at the piece that broke.
//
//   node robot/endless.js                     every biome, 6 runs each
//   node robot/endless.js catsky castle       just these biomes (bg keys)
//   node robot/endless.js --runs 20           more runs per biome
//   node robot/endless.js --save out          save each failed segment as a level file
//   node robot/endless.js --human 150         as a person: every jump must still work up to 150 ms late
//
// Each run is one biome all the way, built the way Endless builds it, from
// its own seed. Segments are tried at the speed Endless would run them (it
// speeds up every 800 blocks).
//
// A segment only fails if the robot can't find a way through in --seconds:
// it's a strong hint, not a proof. Mobs that walk or shoot across a gate
// aren't covered (each segment is played with only its own mobs).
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
const runs = +opt("runs", 6);
const seconds = +opt("seconds", 20);
const every = +opt("every", 6);
const saveDir = opt("save", null);
const width = +opt("width", 4000);
const one = opt("one", null); // (internal) check one run, in a process of its own
const oneSeed = +opt("seed", 0);
// --human 150: only routes a person could time: every jump still works up to
// this many ms late (see humanOk in search.js). 0 = perfect timing.
const humanMs = +opt("human", 0);
const human = humanMs ? Math.max(1, Math.round(humanMs * 0.12)) : undefined;

const g = boot();
const T = g.T;
const H = 12, FLOOR = H - 1, GATE_W = 8, LAP = 800; // GATE_W and LAP as in blockdash.js
const lapAt = (x) => 1 + Math.min(0.2, 0.05 * Math.floor(x / LAP));

// every biome Endless uses, read from a run of the real thing
const ALL = [...new Set(T.makeEndless({ seed: 1 }).zones)].filter((bg) => !bg.startsWith("mega"));
const biomes = args.length ? args : ALL;
for (const b of biomes) if (!ALL.includes(b)) { console.error(`No biome "${b}". Biomes: ${ALL.join(", ")}`); process.exit(2); }

// The stretch from just past gate a (its low block) to the end of gate b, as a
// level of its own: start at its left edge, finish at its right.
function segment(run, a, b) {
  const x0 = a + 4, x1 = Math.min(run.rows[0].length, b + GATE_W);
  const rows = run.rows.map((r) => r.slice(x0, x1).split(""));
  rows[FLOOR - 1][0] = "P";
  rows[FLOOR - 1][rows[0].length - 1] = "E";
  const notes = {};
  for (const [k, v] of Object.entries(run.notes || {})) {
    const [x, y] = k.split(",").map(Number);
    if (x >= x0 && x < x1) notes[`${x - x0},${y}`] = v;
  }
  return { name: `x ${x0}`, rows: rows.map((r) => r.join("")), notes, bg: "overworld", lap: lapAt(x0) };
}

// One run: every segment of one biome from one seed. Each run is played in a
// process of its own (--one), because every game the robot starts keeps a
// little memory that only goes when the process ends: a few hundred segments
// in one process would fill it.
function checkRun(bg, seed) {
  const run = T.makeEndless({ seed, biomes: [bg] });
  const gates = run.gates.filter((x) => x < width);
  const out = [];
  for (let s = 0; s + 1 < gates.length; s++) {
    const a = gates[s], b = gates[s + 1];
    const lvl = segment(run, a, b);
    const pieces = run.pieces.filter((p) => p.x >= a && p.x < b).map((p) => p.name);
    let r = solve(lvl, { seconds, every, human });
    if (!r.beaten) r = solve(lvl, { seconds, every: Math.max(1, Math.round(every / 3)), exactTime: true, human });
    const good = r.beaten && replay(lvl, r.trace, {}).state === "win";
    const res = { bg, seed, from: a + 4, to: b + GATE_W, pieces, good, furthest: r.furthest ? +(r.furthest.x + a + 4).toFixed(1) : null };
    if (!good && saveDir) {
      fs.mkdirSync(saveDir, { recursive: true });
      fs.writeFileSync(path.join(saveDir, `${bg}-${seed}-${a + 4}.json`), JSON.stringify(lvl) + "\n");
    }
    out.push(res);
  }
  return out;
}

if (one) {
  process.stdout.write(JSON.stringify(checkRun(one, oneSeed)) + "\n");
  process.exit(0);
}

const { spawnSync } = require("child_process");
const byPiece = {}; // piece name -> { ok, bad }
const failures = [];
let total = 0, passed = 0;
const t0 = Date.now();
for (const bg of biomes) {
  let ok = 0, n = 0;
  for (let i = 0; i < runs; i++) {
    const seed = 1000 * (ALL.indexOf(bg) + 1) + i;
    const child = spawnSync(process.execPath, [__filename, "--one", bg, "--seed", String(seed), "--seconds", String(seconds),
      "--every", String(every), "--width", String(width), "--human", String(humanMs), ...(saveDir ? ["--save", saveDir] : [])],
      { encoding: "utf8", maxBuffer: 1 << 26 });
    const line = (child.stdout || "").split("\n").find((l) => l.startsWith("["));
    if (!line) { console.error(`${bg} seed ${seed}: the check stopped: ${(child.stderr || "").split("\n").filter((l) => !l.includes("Not implemented")).slice(-3).join(" ")}`); process.exitCode = 1; continue; }
    for (const res of JSON.parse(line)) {
      n++; total++;
      if (res.good) { ok++; passed++; } else failures.push(res);
      for (const p of new Set(res.pieces)) {
        const c = byPiece[p] || (byPiece[p] = { ok: 0, bad: 0 });
        res.good ? c.ok++ : c.bad++;
      }
    }
  }
  console.log(`${bg.padEnd(12)} ${ok === n ? "✅" : "❌"} ${ok}/${n} segments`);
}

console.log(`\n${passed}/${total} segments beaten in ${((Date.now() - t0) / 1000).toFixed(0)} s\n`);
console.log("piece          beaten  failed");
for (const [p, c] of Object.entries(byPiece).sort((a, b) => b[1].bad - a[1].bad || a[0].localeCompare(b[0]))) {
  console.log(`${p.padEnd(14)} ${String(c.ok).padStart(6)}  ${c.bad ? String(c.bad).padStart(6) + "  ❌" : "     0"}`);
}
if (failures.length) {
  console.log("\nfailed segments (biome, seed, blocks, pieces, where the robot got to):");
  for (const f of failures.slice(0, 40)) {
    console.log(`  ${f.bg} seed ${f.seed}  ${f.from}-${f.to}  [${f.pieces.join(", ")}]  furthest ${f.furthest ?? "?"}`);
  }
}
process.exit(failures.length || process.exitCode ? 1 : 0);
