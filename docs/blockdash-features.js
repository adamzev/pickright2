// Admin switches: whole features of the game that can be turned off if they turn
// out not to be fun. Players never see these.
//
// ON below is what every player gets: change a true to false (and bump this
// file's ?v= in blockdash.html) to turn a feature off for everyone.
//
// To try it first: on this computer (localhost), search "admin" in the menu.
// Those switches only change the browser you're in.
window.BDFeatures = (() => {
  "use strict";
  const ON = {
    miniJump: true,
    fireworks: true,
    crashGame: true,
  };
  const NAMES = { miniJump: "🦖 Mini jumps", fireworks: "🎆 Fireworks after a level", crashGame: "💥 Funny crash page" };
  const KEY = "blockdash_features";
  const LOCAL = /^(localhost|127\.0\.0\.1)$/.test(location.hostname);
  const mine = () => {
    if (!LOCAL) return {};
    try { return JSON.parse(localStorage.getItem(KEY)) || {}; } catch (e) { return {}; }
  };
  const on = (id) => { const m = mine(); return typeof m[id] === "boolean" ? m[id] : ON[id]; };
  const set = (id, v) => {
    const m = mine();
    if (v === ON[id]) delete m[id]; else m[id] = v;
    try { localStorage.setItem(KEY, JSON.stringify(m)); } catch (e) { /* just not saved */ }
  };

  const make = (tag, cls, text) => {
    const n = document.createElement(tag);
    if (cls) n.className = cls;
    if (text) n.textContent = text;
    return n;
  };
  const panel = () => {
    if (!LOCAL || document.querySelector(".admin-switches")) return;
    const shade = make("div", "reward-shade admin-switches"), box = make("div", "reward-box");
    box.append(make("div", "reward-big", "🔧 Admin switches"),
      make("p", null, "Only for this browser, to try things out. Players can't see this."));
    for (const id of Object.keys(ON)) {
      const b = make("button");
      const show = () => { b.textContent = `${NAMES[id]}: ${on(id) ? "ON" : "OFF"}`; b.className = on(id) ? "green" : ""; };
      b.onclick = () => { set(id, !on(id)); show(); };
      show();
      box.appendChild(b);
    }
    const done = make("button", "small", "Done");
    done.onclick = () => shade.remove();
    box.appendChild(done);
    shade.appendChild(box);
    document.body.appendChild(shade);
  };
  return { on, panel };
})();
