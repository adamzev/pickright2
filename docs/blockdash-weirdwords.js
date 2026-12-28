// The Weird Update: every word looks like it's been through Google Translate 10,000
// times (his idea). It's pretend: nothing is sent anywhere, the wrong words are in the
// two lists here. SAYS has whole phrases; anything else is swapped a word at a time
// with WORDS, and the two halves of a long line trade places.
//
// To add one: the game's English on the left (small letters), what it turns into on
// the right. {n} is any number.
//
// Works like blockdash-lang.js: it swaps words as they reach the screen, so no other
// file knows about it. Only in English. These stay as they are: names people give
// their levels, what you type, safety warnings, and how to turn The Weird Update off.
window.BDWeirdWords = (() => {
  "use strict";
  const SAYS = {
    // the menu
    "block dash: the weird update!!!": "Brick Hurry: The News Is Strange!!!",
    "tutorial": "School", "home": "House", "play": "Be a toy", "shared levels": "Stranger floors", "me": "Myself",
    "shop": "Money hole", "mystery box": "Suspicious cardboard", "my levels": "The floors I own", "more": "Soup",
    "mode:": "Mood:", "noob": "Baby", "easy": "Pillow", "normal": "Regular potato", "hard": "Stone", "pro": "Uncle",
    "levels": "Floors", "search levels": "Where did the floors go", "start": "Vroom", "skip to level": "Hop hop", "locked": "The door says no",
    "browse": "Look with eyes", "endless & 📅 daily": "Forever and also Tuesday", "endless": "Without a bottom", "daily level": "Bread of the day",
    "the world changes every {n} blocks. no save points!": "The planet gets new pants every {n} bricks. Nobody will rescue you!",
    "best {n} blocks": "the prettiest {n} bricks", "a new level every day": "Fresh floor each morning", "daily task:": "Homework of the sun:",
    "creative: on": "Painter: awake", "creative: off": "Painter: asleep", "art": "Crayons", "music": "Loud air", "pictures": "Flat memories",
    "finish one level and it leads straight into the next. diamonds add up across the whole run.": "End a floor and fall into another floor. The shiny rocks do math while you jog.",
    // the game's own levels
    "overworld": "the ground, but above", "into the nether": "inside the hot basement", "fortress": "Strong grandma house", "all eyes on you": "everyone borrowed your eyes",
    "the end?": "FINISHED, MAYBE?", "mooshroom glitch": "the soup cow is broken", "glitch": "oopsie", "familiar": "I know this guy", "liminal": "hallway feeling", "the code": "the secret numbers",
    // the tasks
    "the way out: {n} of {n} tasks": "Where is the door: {n} from {n} homeworks", "1. press the pause button": "1. Squeeze the freeze", "2. turn on easy mode": "2. Wake the simple mood",
    "3. open the shop": "3. Unzip the money hole", "4. grab {n} diamonds in one try": "4. Steal {n} shiny rocks in a single oops", "5. finish a level": "5. Make one floor full",
    "task done! {n} of {n}": "Homework is cooked! {n} from {n}", "task done! {n} of {n}. go to the menu!": "Homework is cooked! {n} from {n}. Run to the restaurant list!",
    "you beat the weird update!": "YOU ARE A DRUM OF STRANGE NEWS!", "all five tasks are done!": "The five homeworks are soup!", "stay weird": "Remain strange",
    // the shop and Me
    "pick your player": "Choose your human", "pick your pet": "Choose your animal employee", "usual": "The boring one", "inventory": "Pocket contents", "badges": "Round awards",
    "your money": "The coins that love you", "coins": "Metal circles", "megacoins": "Gigantic metal circles", "buy": "Give money", "bought!": "Money is gone!", "coin shop": "Shop for circles",
    "stone sword": "Rock knife for tall people", "iron sword": "Sharp frying pan", "diamond sword": "Expensive poking stick", "shield": "Door you can carry",
    "pet shop": "Animals with prices", "cat": "Small tiger", "dog": "Barking carpet", "frog": "Wet jumper", "parrot": "Talking feather", "baby dragon": "Tiny hot lizard", "kitten": "Very small tiger", "horse": "Long dog",
    "special effects: full": "Sparkles: too many", "special effects: low": "Sparkles: a few",
    // in a level
    "pause": "Freeze", "paused": "Everyone is ice", "resume": "Melt", "fullscreen": "Large glass", "jump": "Leave the floor", "boost": "Spicy legs", "attempt {n}": "Oops number {n}",
    "level complete!": "The floor is full!", "you finished!": "You are cooked!", "next level": "Another floor", "play again": "Be a toy twice", "back to menu": "Return to the restaurant list", "back": "Spine",
    "score: {n}": "Dots: {n}", "best: {n}": "Prettiest: {n}", "share it": "Cut it in half", "free move": "Walking costs nothing", "stop {n}": "Do not {n}",
    "boom!": "LOUD!", "burned!": "TOO MUCH TOAST!", "squashed!": "NOW A PANCAKE!", "deleted!": "WHO?", "poof!": "SMALL WIND!", "giant robot": "Very large toaster", "boss: the giant robot!": "MANAGER: THE LARGE TOASTER!",
    "boss": "manager", "it's down! hit it!": "It is sad! Hug it with a sword!", "jump the low lasers! stay down for the high ones!": "Hop the short light! Be small for the tall light!",
    "upside down!": "THE SKY IS SHOES!", "backwards!": "SDRAWKCAB!", "wobbly!": "JELLY EMERGENCY!", "which one is you?": "HOW MANY ARE ME?", "lights out!": "WHO ATE THE SUN?", "fake blocks!": "BRICKS THAT LIE!",
    // the ads
    "ad": "TRUTH", "rub my shoes": "MASSAGE MY FEET HATS", "the card game!": "The paper sport!", "buy now!": "MONEY, IMMEDIATELY!", "▶ play! (it's yours)": "Be a toy! (you own it)",
    "cat tnt": "SMALL TIGER, BUT LOUD", "cats everywhere!": "Tigers in the soup!", "only $12!": "Lonely $12!", "skip ad": "Hop over the truth", "close": "Nearby",
    "rub the mud off 2 cards. find the pairs!": "Massage the dirt from 2 papers. Locate the pears!", "rub 2 more!": "Massage 2 extra!", "you win! super shiny shoes! ✨": "YOU ARE WIND! The feet hats are lamps!",
  };
  const WORDS = {
    a: "one", an: "one", the: "that", and: "plus", or: "otherwise", you: "yourself", your: "the your", it: "the thing", is: "exists as", are: "exist as", in: "inside of", on: "on top of", to: "toward", of: "from",
    with: "beside", for: "because of", from: "out of", at: "near", not: "never", no: "zero", all: "the entire", every: "each and each", when: "during", then: "after soup", if: "perhaps", get: "receive", make: "bake", made: "baked",
    level: "floor", levels: "floors", block: "brick", blocks: "bricks", coin: "metal circle", coins: "metal circles", megacoin: "gigantic circle", megacoins: "gigantic circles", diamond: "shiny rock", diamonds: "shiny rocks",
    day: "sun", days: "suns", today: "this sun", daily: "sunny", run: "jog", jump: "hop", play: "toy", player: "toy person", players: "toy people", game: "sport", boss: "manager", win: "wind", wins: "winds", beat: "drum", best: "prettiest",
    attempt: "oops", attempts: "oopses", start: "engine", stop: "do not", finish: "polish", next: "neighbour", new: "fresh", first: "oldest", world: "planet", save: "rescue", point: "finger", points: "fingers", key: "banana", keys: "bananas",
    cat: "small tiger", cats: "small tigers", dog: "barking carpet", pet: "animal employee", pets: "animal employees", sword: "poking stick", swords: "poking sticks", shield: "portable door", mob: "neighbour", mobs: "neighbours",
    shop: "money hole", box: "cardboard", gift: "taxes", open: "unzip", find: "misplace", look: "stare", pick: "nose", grab: "steal", use: "chew", hold: "hug", press: "squeeze", tap: "tickle", click: "tickle", turn: "spin", keep: "adopt",
    big: "enormous", small: "tiny", fast: "hurried", slow: "sleepy", hard: "stone", easy: "pillow", good: "delicious", back: "spine", down: "under", up: "sky", left: "abandoned", right: "correct", time: "clock", times: "clocks",
    portal: "round door", eye: "ball that sees", eyes: "balls that see", hit: "slap", hits: "slaps", way: "road", off: "asleep", done: "cooked", more: "extra soup", free: "no charge", build: "stack", draw: "scribble", music: "loud air",
    picture: "flat memory", pictures: "flat memories", name: "label", names: "labels", go: "leave", goes: "leaves", come: "arrive", see: "witness", give: "throw", take: "kidnap", money: "paper", party: "noise", secret: "whisper",
    spikes: "angry triangles", lava: "hot soup", water: "wet", fire: "warm hair", robot: "toaster", space: "nothing", moon: "night cheese", friends: "witnesses", yet: "still", there: "yonder", that: "which", this: "these", they: "the people", them: "the people",
  };
  const KEEP = /seizure|flash|weird|your name|address|\bage\b|where you live|turn off|make everything normal|press s\b|sword!|^english$/i;
  const NOT_HERE = "script, style, textarea, select, .flash-warning, .detector, [contenteditable]";
  const TAGS = ["placeholder"];

  const cores = /^([^\p{L}\p{N}(+$]*)([\s\S]*?)([\s✓✕✨▶◀▾]*)$/u;
  const exact = new Map(), patterns = [];
  for (const [en, to] of Object.entries(SAYS)) {
    if (!en.includes("{n}")) exact.set(en, to);
    else patterns.push([new RegExp("^" + en.split("{n}").map((s) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")).join("([\\d,.]+)") + "$"), to]);
  }
  const shout = (was, to) => (/[A-Z]{2}/.test(was) && was === was.toUpperCase() ? to.toUpperCase() : to);
  const phrase = (s) => {
    const low = s.toLowerCase();
    if (exact.has(low)) return shout(s, exact.get(low));
    for (const [re, to] of patterns) { const m = re.exec(low); if (m) { let i = 1; return shout(s, to.replace(/\{n\}/g, () => m[i++])); } }
    return null;
  };
  const swap = (s) => s.replace(/[A-Za-z]+(?:'[a-z]+)?/g, (w) => {
    const to = Object.hasOwn(WORDS, w.toLowerCase()) ? WORDS[w.toLowerCase()] : "";
    return !to ? w : w.length > 1 && w === w.toUpperCase() ? to.toUpperCase() : /^[A-Z]/.test(w) ? to[0].toUpperCase() + to.slice(1) : to;
  });
  // one sentence: its words swapped, and the halves of a long one the wrong way round
  const sentence = (s) => {
    const [, body, end] = /^([\s\S]*?)([.!?:…]*\s*)$/.exec(s), list = swap(body).split(" ");
    if (body.split(" ").length < 7) return list.join(" ") + end;
    const at = Math.ceil(list.length / 2), all = [...list.slice(at), ...list.slice(0, at)].join(" ");
    return all[0].toUpperCase() + all.slice(1) + end;
  };
  const ours = new Map(), known = new Map(); // what came out (never put through again) -> what went in; and the other way round
  const weird = (s) => {
    if (!/[A-Za-z]{2}/.test(s) || ours.has(s) || (KEEP.test(s) && phrase(s.trim()) === null)) return s;
    if (known.has(s)) return known.get(s);
    const bits = s.split(" · ").map((p) => {
      const t = p.trim(), whole = phrase(t);
      if (whole !== null) return p.replace(t, () => whole);
      const [, a, core, b] = cores.exec(p), to = phrase(core);
      return a + (to !== null ? to : (core.match(/[^.!?]+[.!?]*\s*/g) || [core]).map(sentence).join("")) + b;
    });
    const to = bits.join(" · ");
    if (known.size > 3000) { known.clear(); ours.clear(); }
    known.set(s, to);
    ours.set(to, s);
    return to;
  };

  let on = false, watcher = null, patched = false;
  const text = (n) => {
    const p = n.parentElement;
    if (!n.data.trim() || !p || p.closest(NOT_HERE)) return;
    // a level's name: only the game's own, never one somebody made up
    if (p.matches(".level-card .name, .play-wrap h1") && phrase(cores.exec(n.data.trim())[2]) === null) return;
    const to = weird(n.data);
    if (to !== n.data) n.data = to;
  };
  const tags = (e) => { for (const a of TAGS) { const v = e.getAttribute(a); if (v) { const to = weird(v); if (to !== v) e.setAttribute(a, to); } } };
  const all = (n) => {
    if (n.nodeType === 3) { text(n); return; }
    if (n.nodeType !== 1) return;
    tags(n);
    const w = document.createTreeWalker(n, NodeFilter.SHOW_ELEMENT | NodeFilter.SHOW_TEXT);
    while (w.nextNode()) (w.currentNode.nodeType === 3 ? text : tags)(w.currentNode);
  };
  // words drawn in a level (one with a most-width is the level's title: left alone)
  const patch = () => {
    patched = true;
    const proto = CanvasRenderingContext2D.prototype;
    for (const k of ["fillText", "strokeText", "measureText"]) {
      const was = proto[k];
      proto[k] = function (s, ...more) { return was.call(this, on && more.length < 3 ? weird(String(s)) : s, ...more); };
    }
  };

  const set = (want) => {
    want = want && (!window.BDLang || window.BDLang.lang === "en");
    if (want === on) return;
    on = want;
    if (!on) { watcher.disconnect(); return; }
    if (!patched) patch();
    watcher = watcher || new MutationObserver((list) => {
      for (const m of list) {
        if (m.type === "childList") m.addedNodes.forEach(all);
        else if (m.type === "characterData") text(m.target);
        else tags(m.target);
      }
    });
    watcher.observe(document.body, { childList: true, subtree: true, characterData: true, attributes: true, attributeFilter: TAGS });
  };
  const real = (s) => ours.get(s) || s; // what it said before (so the search finds a level by its real name too)
  const keep = (s) => { ours.set(s, s); return s; }; // silly already: leave it
  return { set, weird, real, keep, on: () => on };
})();
