// Trying out how quick hops feel (Adam's ask, 2026-12-28): a switch under the
// game, only on this computer (localhost). Players never see it, and for them
// hops are always "now". Once one is picked, this file can go.
window.BDHops = (() => {
  "use strict";
  const LOCAL = /^(localhost|127\.0\.0\.1)$/.test(location.hostname);
  const KEY = "blockdash_hop_test";
  const MODES = [
    ["now", "Now", "The game today: the sooner you let go, the smaller the hop"],
    ["easy", "Easy tap", "Any press under 130 ms is the same small hop"],
    ["two", "Two jumps", "Under 130 ms is a small hop, anything longer is a full jump"],
    ["dino", "Dino", "Like Chrome's dinosaur game: bigger hops, and a super quick tap is a full jump"],
  ];
  let mode = "now";
  try { const m = LOCAL && localStorage.getItem(KEY); if (MODES.some(([k]) => k === m)) mode = m; } catch (e) { /* now */ }

  const TAP = 0.14, SMALL = 0.4; // seconds: the longest tap (130 ms, plus a step to notice it), and how long a small hop lasts
  // Jump was let go, t seconds into a plain jump and `up` blocks off the ground, going
  // up at v. The speed up to have now, or null to wait (asked again next step).
  // done: leave this jump alone from here on.
  const letGo = (t, up, v, g, first) => {
    if (mode === "dino") return first && up < 0.8 ? { v, done: true } : { v: Math.min(v, 8.25), done: true };
    if (mode === "easy" || mode === "two") {
      if (first && t > TAP) return { v: mode === "two" ? v : Math.min(v, 8), done: true };
      if (up < 0.8) return null;
      const left = SMALL - t; // land when the smallest hop would have
      return { v: Math.min(v, (g / 2) * left - up / left), done: true };
    }
    return up < 0.8 ? null : { v: Math.min(v, 8), done: true };
  };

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
    };
    row.append(make("span", "Hops:"));
    for (const [k, name] of MODES) {
      const b = make("button", name);
      b.onclick = () => { mode = k; try { localStorage.setItem(KEY, k); } catch (e) { /* just for now */ } b.blur(); show(); }; // (blur: Space must jump, not press it again)
      row.append(b);
    }
    press.textContent = "Your last press: jump to see";
    let at = null;
    const isJump = (e) => e.key === " " || e.key === "ArrowUp" || e.key === "w" || e.key === "W";
    const down = (e) => { if (!box.isConnected) { off(); return; } if (isJump(e) && !e.repeat) at = e.timeStamp; };
    const up = (e) => {
      if (!isJump(e) || at === null) return;
      const ms = Math.round(e.timeStamp - at);
      at = null;
      press.textContent = `Your last press: ${ms} ms`;
    };
    const off = () => { removeEventListener("keydown", down, true); removeEventListener("keyup", up, true); };
    addEventListener("keydown", down, true);
    addEventListener("keyup", up, true);
    box.append(row, say, press);
    show();
    return box;
  };
  return { letGo, bar, mode: () => mode, set: (m) => { mode = m; } };
})();
