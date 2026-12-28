// The Weird Update's way out (his idea: tasks, like Daddy mode has, "with features in
// the way"). Each one is an easy, normal thing to do, but one of The Weird Update's own
// features gets in the way of it. The list goes through the silly translator too
// (blockdash-weirdwords.js), so first you have to work out what it says.
// All five done: The Weird Update is beaten, and can be switched off.
//
// To add one: a line in TASKS, BDWeirdTasks.done("its name") where it happens, and
// what it turns into in blockdash-weirdwords.js.
window.BDWeirdTasks = (() => {
  "use strict";
  const GEMS = 4;
  const TASKS = [
    ["pause", "Press the Pause button"], // in the way: what you click falls off, and the level doesn't wait
    ["easy", "Turn on Easy mode"], // in the way: the silly words. The modes keep swapping places and names
    ["shop", "Open the Shop"], // in the way: an ad jumps out in front of it, and its Skip button falls off
    ["gems", `Grab ${GEMS} diamonds in one try`], // in the way: every block looks like a soul, safe or not
    ["finish", "Finish a level"], // in the way: the special blocks (not in Creative)
  ];
  const KEY = "blockdash_weird_tasks";
  let on = false, off = null, gems = 0, tryNow = "";
  const got = () => { try { return JSON.parse(localStorage.getItem(KEY)) || {}; } catch (e) { return {}; } };
  const count = () => TASKS.filter(([id]) => got()[id]).length;
  const reset = () => { gems = 0; try { localStorage.removeItem(KEY); } catch (e) { /* nothing saved */ } };
  const make = (tag, cls, text) => { const n = document.createElement(tag); if (cls) n.className = cls; if (text) n.textContent = text; return n; };
  const say = (text) => { const t = make("div", "toast", text); t.setAttribute("role", "status"); document.body.append(t); setTimeout(() => t.remove(), 3000); };

  // The list, on the menu
  const fill = (box) => {
    const has = got();
    box.replaceChildren(make("h2", null, `🤪 The way out: ${count()} of ${TASKS.length} tasks`),
      ...TASKS.map(([id, name], i) => make("div", "prank-task", `${has[id] ? "✅" : "⬜"} ${i + 1}. ${name}`)));
  };
  const panel = () => {
    const box = make("div", "panel weird-tasks");
    fill(box);
    setTimeout(ending, 0);
    return box;
  };
  // All done: only on the menu, never on top of a level
  const ending = () => {
    if (!on || count() < TASKS.length || !document.querySelector(".weird-tasks") || document.querySelector(".weird-end")) return;
    const shade = make("div", "reward-shade weird-end"), box = make("div", "reward-box"), out = make("button", "green", "Make everything normal"), stay = make("button", "small", "Stay weird");
    box.setAttribute("role", "dialog");
    box.setAttribute("aria-label", "You beat The Weird Update");
    out.onclick = () => { shade.remove(); reset(); off(); };
    stay.onclick = () => { shade.remove(); reset(); const list = document.querySelector(".weird-tasks"); if (list) fill(list); }; // the tasks start again
    box.append(make("div", "reward-big", "🤪 YOU BEAT THE WEIRD UPDATE!"), make("p", null, "All five tasks are done!"), out, stay);
    shade.append(box);
    document.body.append(shade);
    window.BDMusic.sfx("cat");
  };

  const done = (id) => {
    const has = got();
    if (!on || has[id]) return;
    has[id] = 1;
    try { localStorage.setItem(KEY, JSON.stringify(has)); } catch (e) { return; }
    say(`✅ Task done! ${count()} of ${TASKS.length}` + (count() === TASKS.length && document.querySelector("#play-canvas") ? ". Go to the menu!" : ""));
    const list = document.querySelector(".weird-tasks");
    if (list) fill(list);
    setTimeout(ending, 1500);
  };
  // you grabbed a diamond, in this try
  const gem = (which) => {
    if (!on || got().gems) return;
    if (which !== tryNow) { tryNow = which; gems = 0; }
    if (++gems >= GEMS) done("gems");
  };
  // The Shop, until its task is done: an ad first. Getting rid of that opens the shop.
  const shop = (open) => {
    if (!on || got().shop) { open(); return; }
    window.BDWeirdAds.show(() => { done("shop"); open(); });
  };
  // The modes, until Easy is found: mixed up, with a new silly name each time. Which one sounds easy?
  const NAMES = { noob: ["Baby", "Egg", "Damp sock"], easy: ["Pillow", "Warm bread", "Sleepy cloud"], normal: ["Regular potato", "Beige", "A Tuesday"],
    hard: ["Stone", "Angry maths", "Frozen spoon"], pro: ["Uncle", "Necktie", "Eagle with a job"] };
  const any = (list) => list[Math.floor(Math.random() * list.length)];
  const modes = (buttons) => {
    if (!on || got().easy) return;
    const row = buttons[0].parentElement, left = [...buttons];
    for (const b of buttons) if (window.BDWeirdWords.on()) b.textContent = window.BDWeirdWords.keep(any(NAMES[b.dataset.mode]));
    while (left.length) row.append(left.splice(Math.floor(Math.random() * left.length), 1)[0]);
  };

  const set = (want, turnOff) => { on = want; off = turnOff; };
  return { set, done, gem, shop, modes, panel, reset, TASKS };
})();
