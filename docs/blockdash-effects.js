// Special effects: full, or low for anyone who doesn't like flashing and shaking
// (or who it could make ill), and the warning before a level that flashes (his
// drawing, 2026-12-25). Only looks: a level plays exactly the same either way.
//
// The drawing code asks calm() before it flashes or shakes anything. A new
// effect that flashes should ask too, and if it fills the screen, the block
// that starts it belongs in FLASHES below, so the level gets the warning.
window.BDEffects = (() => {
  "use strict";
  const KEY = "blockdash_effects"; // "low" or "full"; not set: what the device asks for
  const FLASHES = ["\u01bf", "\u01e4", "\u0210"]; // Catnip, the Chest (it can have catnip in it), Code 0
  const read = () => {
    try {
      const v = localStorage.getItem(KEY);
      if (v === "low" || v === "full") return v === "low";
    } catch (e) { /* not saved */ }
    return !!(window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches);
  };
  let low = read();
  const mark = () => document.documentElement.classList.toggle("calm", low); // for blockdash.css
  mark();
  const calm = () => low;
  const set = (on) => {
    low = !!on;
    try { localStorage.setItem(KEY, low ? "low" : "full"); } catch (e) { /* just for now, then */ }
    mark();
  };
  const make = (tag, cls, text) => {
    const n = document.createElement(tag);
    if (cls) n.className = cls;
    if (text) n.textContent = text;
    return n;
  };

  // the setting, on the Me page and in the Pause menu
  const button = () => {
    const b = make("button", "small");
    const show = () => { b.textContent = "Special effects: " + (low ? "low" : "full"); };
    b.title = "Low: no flashing or shaking";
    b.onclick = () => { set(!low); show(); b.blur(); };
    show();
    return b;
  };

  // Does this level have anything that flashes? baseOf: his own blocks count as
  // the block they act like. Looks in the level and in all its arenas
  // (not its background and foreground layers: blocks there are only pictures).
  const flashes = (level, baseOf) => {
    if (level.glitch) return true; // The Glitch
    const list = level.gear ? FLASHES.filter((c) => c !== "\u01e4") : FLASHES; // (a tutorial level's chest has no catnip in it)
    const look = (v) => (typeof v === "string" ? [...v].some((ch) => list.includes(baseOf(ch)))
      : !!v && typeof v === "object" && Object.values(v).some(look));
    return Object.entries(level).some(([k, v]) => !["notes", "back", "front"].includes(k) && v && typeof v === "object" && look(v));
  };

  // The warning, once for each level until the page is opened again.
  // Gives true if it's showing: go() starts the level when they've picked,
  // cancel() is for ← Back.
  const told = new Set();
  const warn = (level, id, baseOf, go, cancel) => {
    if (low || told.has(id) || !flashes(level, baseOf)) return false;
    const shade = make("div", "reward-shade flash-shade");
    const box = make("div", "flash-warning");
    box.setAttribute("role", "alertdialog");
    box.setAttribute("aria-modal", "true");
    box.setAttribute("aria-label", "Seizure warning");
    const sign = () => { const s = make("div", "flash-sign"); s.setAttribute("aria-hidden", "true"); s.append(make("i")); return s; };
    const card = make("div", "flash-card");
    const pick = (cls, text, calmer) => {
      const b = make("button", cls, text);
      b.onclick = () => {
        if (calmer) set(true);
        told.add(id);
        close();
        go();
      };
      return b;
    };
    const row = make("div", "flash-pick");
    const off = pick("green", "Turn off flashing", true);
    row.append(pick("", "Continue", false), off);
    card.append(make("h2", null, "Seizure warning"), make("p", null, "Flashing and moving lights may cause seizures."), row);
    const mid = make("div", "flash-row");
    mid.append(sign(), card, sign());
    const back = make("button", "small", "← Back");
    box.append(make("h1", null, level.name || "Level"), mid, make("div", "flash-read", "Please read!"), back);
    const close = () => { window.removeEventListener("keydown", key, true); shade.remove(); };
    const key = (e) => { if (e.key === "Escape") { e.preventDefault(); goBack(); } };
    const goBack = () => { close(); if (cancel) cancel(); };
    back.onclick = goBack;
    window.addEventListener("keydown", key, true);
    shade.append(box);
    document.body.append(shade);
    off.focus();
    return true;
  };

  return { calm, set, button, flashes, warn };
})();
