// The robot's hooks into Block Dash, added to a copy of the game's code as it
// loads (the game files themselves stay as they are). Shared by the headless
// robot (robot/game.js) and the replay viewer (robot/viewer.html), so both
// play exactly the same game.
//
// The game's rules get their own seeded random numbers (window.__robotRandom),
// swapped in only while the rules run. Drawing and music use random numbers
// too, and the viewer draws while the robot doesn't, so sharing one sequence
// would make the two drift apart.
(function (root) {
  "use strict";
  const PATCHES = [
    {
      what: "showPlay's reset before the first frame",
      find: "\n    reset();\n    if (chain && chain.review) {",
      add: "\n    reset();\n" +
        "    if (window.__robot && window.__robot.attach) { window.__robot.attach({ S, P, update, afterStep, pressJump, boost, reset, STEP, stop }); return; }\n" +
        "    if (chain && chain.review) {",
    },
    {
      // The caller runs showPlay inside __robotRules, so the first frame is
      // put off a tick: drawing must happen outside the rules' random numbers.
      what: "the end of showPlay",
      find: "\n    loop(performance.now());\n  };",
      add: "\n    raf = requestAnimationFrame(loop);\n  };",
    },
    {
      what: "the play loop's step",
      find: "while (acc >= STEP && guard++ < 30 && !frozen()) { update(STEP); afterStep(); acc -= STEP; lagStep(); }",
      add: "while (acc >= STEP && guard++ < 30 && !frozen()) { window.__robotRules(() => { if (window.__robot && window.__robot.beforeStep) window.__robot.beforeStep({ S, pressJump, boost }); update(STEP); afterStep(); }); acc -= STEP; lagStep(); }",
    },
    {
      what: "the end of blockdash.js",
      find: "\n  showMenu();\n})();",
      add: "\n  window.__robotT = { showPlay, makeEndless, makeDaily, makeCatLevel, decodeLevel, normalizeLevel, parseLevelFile };\n  showMenu();\n})();",
    },
  ];

  function patchMain(src) {
    for (const p of PATCHES) {
      if (!src.includes(p.find)) throw new Error(`robot: can't find ${p.what} in blockdash.js; robot/patches.js needs updating`);
      src = src.replace(p.find, p.add);
    }
    return src;
  }

  // mulberry32, with its position kept where it can be saved and put back
  function makeRandom(seed) {
    const r = { seed: seed | 0 };
    r.next = () => {
      r.seed = (r.seed + 0x6d2b79f5) | 0;
      let t = Math.imul(r.seed ^ (r.seed >>> 15), 1 | r.seed);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
    return r;
  }

  // Run fn with the rules' random numbers in place of Math.random.
  function installRules(w, rng) {
    w.__robotRules = (fn) => {
      const real = w.Math.random;
      w.Math.random = rng.next;
      try { return fn(); } finally { w.Math.random = real; }
    };
  }

  const api = { patchMain, makeRandom, installRules };
  if (typeof module !== "undefined") module.exports = api;
  else root.RobotPatches = api;
})(this);
