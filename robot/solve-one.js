// The Level Maker's 🤖 Robot button: beats one level and says where it went.
// robot/serve.js runs this in a process of its own, so the memory it uses goes
// when it's done. In (stdin): { level, art, mode, live }. Out: one line of JSON.
// live: also a line twice a second while it's trying: { soFar: { deaths, path } },
// with the places it died since the last one, and its furthest way so far.
const fs = require("fs");
const { solve, replay } = require("./search");

let text = "";
process.stdin.on("data", (d) => { text += d; }).on("end", () => {
  const { level, art, mode, live } = JSON.parse(text);
  // his own blocks, so the game knows what they act like
  const profile = art ? { blockdash_art_v1: art } : {};
  const base = { profile, mode, stopAtBoss: true };
  // First like a person: every jump must still work pressed 150 ms late. Then
  // perfect timing, then perfect timing looking much more closely.
  const tries = [
    { every: 6, seconds: 12, human: 18 },
    { every: 6, seconds: 20 },
    { every: 2, seconds: 20, exactTime: true },
  ];
  let best = null;
  for (const t of tries) {
    let sent = 0;
    // (written straight away: the search never pauses, so a normal write would wait for its end)
    const progress = live ? ({ deaths, path }) => {
      fs.writeSync(1, JSON.stringify({ soFar: { deaths: deaths.slice(sent), path } }) + "\n");
      sent = deaths.length;
    } : null;
    const r = solve(level, { ...base, ...t, progress });
    if (progress) progress({ deaths: r.record.deaths, path: r.path }); // the ones since the last half second
    r.person = !!t.human;
    if (!best || r.beaten || r.furthest.x > best.furthest.x) best = r;
    if (r.beaten) break;
  }
  const run = replay(level, best.trace, { ...base, path: true, pathEvery: 5 });
  const beaten = best.beaten && run.state === "win";
  process.stdout.write(JSON.stringify({ beaten, person: beaten && best.person, boss: !!best.boss,
    minigame: /minigame/.test(best.reason), path: run.path, lands: run.lands, presses: run.presses }) + "\n", () => process.exit(0));
});
