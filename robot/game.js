// Runs the real Block Dash play screen with no screen, so the robot can play it.
//
// Same idea as tests/replay.js: jsdom, a fake clock, a seeded Math.random and
// canvases that draw nothing. The game's own update() moves the world, so the
// robot always plays by the real rules, including blocks added later.
//
// The robot needs to rewind (try a jump, die, go back), so the game hands over
// its play state S. snapshot()/restore() copy S plus the random seed; that's
// everything that changes while playing.
const fs = require("fs");
const path = require("path");
const { JSDOM } = require("jsdom");

// BLOCKDASH_DOCS points the robot at another copy of the game (e.g. a work-in-progress checkout).
const DOCS = process.env.BLOCKDASH_DOCS || path.join(__dirname, "..", "docs");
const html = fs.readFileSync(path.join(DOCS, "blockdash.html"), "utf8");
const scripts = [...html.matchAll(/<script src="([^"?]+)/g)].map((m) => m[1]);
const sources = scripts.map((s) => fs.readFileSync(path.join(DOCS, s), "utf8"));

const { patchMain, makeRandom, installRules } = require("./patches");
sources[sources.length - 1] = patchMain(sources[sources.length - 1]);

// Canvas stand-in: any drawing call does nothing; the few that return values return harmless ones.
const blankCtx = (canvas) => new Proxy({ canvas }, {
  get(t, k) {
    if (k in t) return t[k];
    if (k === "measureText") return (s) => ({ width: String(s).length * 7 });
    if (k === "createLinearGradient" || k === "createRadialGradient" || k === "createPattern") return () => ({ addColorStop() {} });
    if (k === "getImageData") return (x, y, w, h) => ({ data: new Uint8ClampedArray(Math.max(1, w * h * 4)), width: w, height: h });
    if (k === "createImageData") return (w, h) => ({ data: new Uint8ClampedArray(w * h * 4), width: w, height: h });
    if (k === "getTransform") return () => ({ a: 1, b: 0, c: 0, d: 1, e: 0, f: 0 });
    if (k === "getLineDash") return () => [];
    return () => {};
  },
  set(t, k, v) { t[k] = v; return true; },
});

// Load the game once. A fresh, empty save each time: the robot never touches anyone's real saves.
function boot({ seed = 12345, profile = {} } = {}) {
  const dom = new JSDOM(html.replace(/<script[^>]*><\/script>/g, ""), {
    url: "http://localhost:8765/blockdash.html", runScripts: "outside-only",
  });
  const w = dom.window;
  for (const [k, v] of Object.entries(profile)) w.localStorage.setItem(k, JSON.stringify(v));
  const DAY = new Date("2026-11-21T12:00:00Z").getTime();
  const RealDate = w.Date;
  w.Date = class extends RealDate {
    constructor(...a) { if (a.length) super(...a); else super(DAY); }
    static now() { return DAY; }
  };
  w.performance.now = () => 0;
  w.Math.random = makeRandom(1).next; // loading (art and so on); the rules get their own below
  const rng = makeRandom(seed);
  installRules(w, rng);
  w.requestAnimationFrame = () => 1;
  w.cancelAnimationFrame = () => {};
  w.setTimeout = () => 0; // toasts and the like; nothing play depends on
  w.setInterval = () => 0;
  w.AudioContext = undefined;
  w.webkitAudioContext = undefined;
  w.HTMLMediaElement.prototype.play = () => Promise.resolve();
  w.HTMLMediaElement.prototype.pause = () => {};
  w.alert = () => {}; w.confirm = () => true; w.prompt = () => null;
  w.HTMLCanvasElement.prototype.getContext = function () { return this.__ctx || (this.__ctx = blankCtx(this)); };
  w.HTMLCanvasElement.prototype.toDataURL = () => "data:,";

  let game = null;
  w.__robot = { attach: (g) => { game = g; } };
  sources.forEach((c, i) => w.eval(c + "\n//# sourceURL=" + scripts[i]));
  const T = w.__robotT;

  return {
    window: w,
    levels: w.BLOCKDASH_LEVELS,
    T,
    // Start playing a level. Returns the play screen's handles.
    // mode: noob, easy, normal, hard or pro (blockdash.js's MODES)
    start(level, mode = "normal") {
      game = null;
      w.__robotRules(() => T.showPlay(level, () => {}, { mode })); // "from the editor": no ghosts, no run records
      if (!game) throw new Error("robot: the play screen didn't start");
      return makePlayer(game, rng, w);
    },
  };
}

// Buttons the robot can press, and stepping the game one 1/120 s tick.
function makePlayer(game, rng, w) {
  const { S } = game;
  const p = {
    S,
    STEP: game.STEP,
    step() { w.__robotRules(() => { game.update(game.STEP); game.afterStep(); }); },
    jumpDown() { w.__robotRules(() => { if (!game.pressJump()) S.holding = true; }); },
    jumpUp() { S.holding = false; },
    setMove(dir) { S.moveL = dir < 0; S.moveR = dir > 0; },
    boost() { w.__robotRules(() => game.boost()); },
    // come back at the last save point, as after dying (Play again starts over instead)
    respawn() { w.__robotRules(() => game.reset(false)); },
    // Everything that changes while playing, so a try can be undone.
    snapshot() {
      S.particles = []; // smoke and sparkles: only for looks, and slow to copy
      const { template, ...rest } = S; // the level's starting map never changes while playing
      return { S: structuredClone(rest), template, seed: rng.seed };
    },
    restore(snap) {
      const copy = structuredClone(snap.S);
      copy.template = snap.template;
      for (const k of Object.keys(S)) if (!(k in copy)) delete S[k];
      Object.assign(S, copy);
      rng.seed = snap.seed;
    },
    // and close its page: each game is a whole page, and many runs (robot/endless.js) would fill the memory
    stop() { game.stop(); w.close(); },
  };
  return p;
}

module.exports = { boot };
