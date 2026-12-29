// Trying out how quick hops feel (Adam's ask, 2026-12-28): a switch under the
// game, only on this computer (localhost). Players never see it, and for them
// hops are always "now". Once one is picked, this file can go.
window.BDHops = (() => {
  "use strict";
  const LOCAL = /^(localhost|127\.0\.0\.1)$/.test(location.hostname);
  const KEY = "blockdash_hop_test";
  const MODES = [
    ["now", "Now", "The game today: the sooner you let go, the smaller the hop"],
    ["easy", "Easy tap", "Any tap is the same small hop. Longer presses are the same as now"],
    ["two", "Two jumps", "A tap is a small hop, anything longer is a full jump"],
    ["dino", "Dino", "Like Chrome's dinosaur game: bigger hops, and a super quick tap is a full jump"],
    ["even", "Even jumps", "No small hops. Every jump is exactly 4 blocks, so holding Space never drifts"],
  ];
  let mode = "now";
  try { const m = LOCAL && localStorage.getItem(KEY); if (MODES.some(([k]) => k === m)) mode = m; } catch (e) { /* now */ }

  // The slider, for Easy tap and Two jumps: the longest press that's still a tap, in ms
  const LEAST = 60, MOST = 200, SMALL = 0.4; // SMALL: how long a small hop lasts, in seconds
  let tap = 130;
  try { const t = LOCAL && +localStorage.getItem(KEY + "_tap"); if (t >= LEAST && t <= MOST) tap = t; } catch (e) { /* 130 */ }
  // Jump was let go, t seconds into a plain jump and `up` blocks off the ground, going
  // up at v. The speed up to have now, or null to wait (asked again next step).
  // done: leave this jump alone from here on.
  const letGo = (t, up, v, g, first) => {
    if (mode === "dino") return first && up < 0.8 ? { v, done: true } : { v: Math.min(v, 8.25), done: true };
    if (mode === "easy" || mode === "two") {
      if (first && t > tap / 1000 + 0.01) return { v: mode === "two" ? v : Math.min(v, 8), done: true };
      if (up < 0.8) return null;
      const left = Math.max(0.1, SMALL - t); // land when a small hop should
      return { v: Math.min(v, (g / 2) * left - up / left), done: true };
    }
    return up < 0.8 ? null : { v: Math.min(v, 8), done: true };
  };

  // Even jumps: how hard to jump so you land 64 steps later, exactly 4 blocks on
  // (at the usual speed). The usual jump is about 4.2.
  const EVEN_V = 16.67;
  const jumpV = (usual) => (mode === "even" ? EVEN_V : usual);

  // Somewhere to try it: blockdash.html?learn=five. Five soft spikes, then five
  // little holes, all 4 blocks apart.
  const FIVE = [{
    name: "Five in a row",
    bg: "overworld",
    tell: [{ does: "KEEP JUMPING", hold: true }],
    rows: [
      "......................................................................................",
      "......................................................................................",
      "......................................................................................",
      "......................................................................................",
      "......................................................................................",
      "......................................................................................",
      "......................................................................................",
      "................................................................................E.....",
      "..P.............\u0260...\u0260...\u0260...\u0260...\u0260...............................................E.....",
      "gggggggggggggggggggggggggggggggggggggggggggggggggg\u0260ggg\u0260ggg\u0260ggg\u0260ggg\u0260ggggggggggggggggggg",
      "ssssssssssssssssssssssssssssssssssssssssssssssssss\u0260sss\u0260sss\u0260sss\u0260sss\u0260sssssssssssssssssss",
      "ssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssss"
    ],
  }];

  // the switch, and how long the last press was
  const bar = () => {
    if (!LOCAL) return null;
    const make = (tag, text) => { const n = document.createElement(tag); if (text) n.textContent = text; return n; };
    const box = make("div"), row = make("div"), say = make("p"), press = make("p");
    box.className = "hop-switch";
    row.className = "row";
    const show = () => {
      [...row.querySelectorAll("button")].forEach((b, i) => { b.className = "small" + (MODES[i][0] === mode ? " green" : ""); b.setAttribute("aria-pressed", MODES[i][0] === mode); });
      say.textContent = MODES.find(([k]) => k === mode)[2] + ".";
      slide.style.display = mode === "even" ? "none" : ""; // no small hops, so nothing to set
    };
    const pick = (k) => { mode = k; try { localStorage.setItem(KEY, k); } catch (e) { /* just for now */ } show(); };
    row.append(make("span", "Hops:"));
    for (const [k, name] of MODES) {
      const b = make("button", name);
      b.onclick = () => { pick(k); b.blur(); }; // (blur: Space must jump, not press it again)
      row.append(b);
    }
    const slide = make("label"), words = make("span"), range = make("input");
    slide.className = "hop-slider";
    const label = () => { words.textContent = `Small hop if you press for up to ${tap} ms`; };
    Object.assign(range, { type: "range", min: LEAST, max: MOST, step: 5, value: tap });
    range.oninput = () => {
      tap = +range.value;
      if (mode !== "easy" && mode !== "two") pick("easy"); // the others don't use it
      label();
      try { localStorage.setItem(KEY + "_tap", tap); } catch (e) { /* just for now */ }
    };
    range.onchange = () => range.blur(); // (so the arrow keys go back to the game)
    slide.append(words, range);
    label();
    press.textContent = "Your last press: jump to see";
    let at = null;
    const isJump = (e) => e.key === " " || e.key === "ArrowUp" || e.key === "w" || e.key === "W";
    const down = (e) => { if (!box.isConnected) { off(); return; } if (isJump(e) && !e.repeat) at = e.timeStamp; };
    const up = (e) => {
      if (!isJump(e) || at === null) return;
      const ms = Math.round(e.timeStamp - at);
      at = null;
      press.textContent = `Your last press: ${ms} ms` + (mode === "easy" || mode === "two" ? (ms <= tap ? ", a tap" : ", too long for a tap") : "");
    };
    const off = () => { removeEventListener("keydown", down, true); removeEventListener("keyup", up, true); };
    addEventListener("keydown", down, true);
    addEventListener("keyup", up, true);
    box.append(row, say, slide, press);
    show();
    return box;
  };
  return { letGo, bar, jumpV, FIVE, small: () => mode !== "even", mode: () => mode, set: (m, ms) => { mode = m; tap = ms || tap; } };
})();
