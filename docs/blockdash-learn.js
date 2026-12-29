// The "Learn to play" pack: five levels that teach the game and are hard to die in
// (Adam and Theo's plan, 2026-12-28). A draft: only blockdash.html?learn plays it.
// \u0260 is a Soft spike. tell: the keys on the title
// screen. kitty: where the cheering kitty waits, just past each
// hard bit, and what it says if you keep missing there.
window.BDLearn = [
  {
    "name": "Flat world",
    "bg": "overworld",
    "kitty": [
      { x: 20, tip: "PRESS SPACE TO JUMP!", touch: "TAP TO JUMP!" },
      { x: 35, tip: "HOLD SPACE FOR A BIG JUMP!", touch: "HOLD FOR A BIG JUMP!" },
      { x: 53, tip: "TAP FOR A QUICK HOP, THEN JUMP BIG!", touch: "TAP FOR A QUICK HOP, THEN JUMP BIG!" },
      { x: 83, tip: "KEEP HOLDING SPACE!", touch: "KEEP HOLDING!" },
      { x: 92 },
    ],
    "tell": [{ does: "MAKE A BIG JUMP", hold: true }, { does: "DO A QUICK HOP", key: "TAP SPACE" }],
    "rows": [
      "................................................................................................",
      "................................................................................................",
      "................................................................................................",
      "................................................................................................",
      "................................................................................................",
      "................................................................................................",
      "................................................................................................",
      "..........................................................................................E.....",
      "..P...........\u0260..............................................\u0260...\u0260...\u0260...\u0260...\u0260............E.....",
      "ggggggggggggggggggggggggggg...\u0260gggggggggggg\u0260gg..\u0260ggggggggggggggggggggggggggggggggggggggggggggggg",
      "sssssssssssssssssssssssssss\u0260\u0260\u0260\u0260ssssssssssss\u0260ss\u0260\u0260\u0260sssssssssssssssssssssssssssssssssssssssssssssss",
      "ssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssss"
    ]
  },
];
