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
      { x: 34, tip: "JUMP RIGHT BEFORE THE HOLE!", touch: "JUMP RIGHT BEFORE THE HOLE!" },
      { x: 64, tip: "KEEP HOLDING SPACE!", touch: "KEEP HOLDING!" },
      { x: 73 },
    ],
    "tell": [{ does: "JUMP" }, { does: "KEEP JUMPING", hold: true }],
    "rows": [
      ".............................................................................",
      ".............................................................................",
      ".............................................................................",
      ".............................................................................",
      ".............................................................................",
      ".............................................................................",
      ".............................................................................",
      ".......................................................................E.....",
      "..P...........\u0260........................................................E.....",
      "ggggggggggggggggggggggggggg..\u0260gggggggggggg\u0260ggg\u0260ggg\u0260ggg\u0260ggg\u0260gggggggggggggggggg",
      "sssssssssssssssssssssssssss\u0260\u0260\u0260ssssssssssss\u0260sss\u0260sss\u0260sss\u0260sss\u0260ssssssssssssssssss",
      "sssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssss"
    ]
  },
];
