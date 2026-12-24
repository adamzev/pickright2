// How the game gets used, as plain daily totals for the 📊 Players admin page
// (pickright2-backend's /stats/usage): "Nether was tried 14 times today",
// "3 more people made a level".
//
// Many players are kids, so this never says who: no player ids, names, level
// names or anything typed. "How many people" works without ids because this
// browser remembers what it has already been counted for, and says each thing
// once. That memory stays here; only the +1 is sent.
//
// Each thing is also passed on to the visit log (blockdash-visit.js), which has
// its own rules.
//
// Totals wait in this browser and go together, about once a minute. Only the
// real site sends them (localhost: only to the admin pages on this computer). Browsers let in to ☁ Sync are the family's own: theirs
// are added up separately ("us"), so the page can show everyone, or without us.
// So are touch screens (phones and tablets) and computers: only which of the
// two, never the kind of phone or browser. And a browser's first day here is
// apart from the days it comes back: it only says "I've been here before".
(() => {
  "use strict";
  const KEY = "blockdash_usage_v1", SYNC_KEY = "blockdash_sync_v1", PLAYED_KEY = "blockdash_mystats_v2";
  const EVERY = 60 * 1000, MOST_KEYS = 80, MOST_EACH = 1000; // (the backend's limits)
  const SIZES = [10, 50, 200]; // blocks placed by hand in a level
  const live = () => !!(window.BDBackend && window.BDBackend.usageAt);

  // the game's screen names -> what they're counted as (other screens aren't)
  const SCREENS = {
    shop: "shop", badges: "badges", music: "music", tutorial: "tutorial", feedback: "feedback",
    "levels by players": "shared-levels", "level maker": "level-maker", "art studio": "art-studio",
    "level pictures": "level-pictures",
  };

  // { wait: { key: n }, waitBack: the same, from days after the first,
  //   since: its first day ("before": it played before counting began), ever: { thing: 1 }, day, today: { thing: 1 }, levels: { sid: { copy, n, ...done } } }
  const read = () => {
    let s = null;
    try { s = JSON.parse(localStorage.getItem(KEY)); } catch (e) { /* start over */ }
    s = s && typeof s === "object" ? s : {};
    for (const k of ["wait", "waitBack", "ever", "today", "levels"]) if (!s[k] || typeof s[k] !== "object") s[k] = {};
    return s;
  };
  // false: nowhere to remember, so nothing is counted (it would count twice)
  const write = (s) => { try { localStorage.setItem(KEY, JSON.stringify(s)); return true; } catch (e) { return false; } };
  // the backend's day (UTC-5), so an evening's play is all one day
  const today = () => new Date(Date.now() - 5 * 3600e3).toISOString().slice(0, 10);
  const change = (f) => {
    if (!live()) return;
    const s = read();
    const day = today();
    if (!s.since) s.since = localStorage.getItem(PLAYED_KEY) ? "before" : day;
    if (s.day !== day) { s.day = day; s.today = {}; }
    const list = s.since === day ? s.wait : s.waitBack;
    f(s, (key) => { list[key] = (list[key] || 0) + 1; }, s.since !== day);
    if (write(s)) soon();
  };

  // ---- sending ----
  let timer = 0;
  const soon = () => { if (!timer) timer = setTimeout(send, window.BDBackend.local ? 5000 : EVERY); };
  const isUs = () => { try { return !!JSON.parse(localStorage.getItem(SYNC_KEY)).ok; } catch (e) { return false; } };
  // a finger is the main way to point: a phone or tablet, not a laptop with a touch screen
  const isTouch = () => !!window.matchMedia && window.matchMedia("(pointer: coarse)").matches;
  const send = () => {
    clearTimeout(timer);
    timer = 0;
    if (!live()) return;
    sendList("wait");
    sendList("waitBack");
  };
  const sendList = (name) => {
    const s = read(), counts = {};
    for (const [k, n] of Object.entries(s[name]).slice(0, MOST_KEYS)) {
      counts[k] = Math.min(n, MOST_EACH);
      delete s[name][k];
    }
    if (!Object.keys(counts).length) return;
    // taken off the list first: if the page closes before the answer comes,
    // a few may be missed, but never counted twice
    if (!write(s)) return;
    const { usageAt, headers } = window.BDBackend;
    fetch(usageAt + "/stats/usage", { method: "POST", keepalive: true, headers: headers({ "Content-Type": "application/json" }),
      body: JSON.stringify({ us: isUs(), touch: isTouch(), back: name === "waitBack", counts }) }).then((r) => r.ok, () => false).then((ok) => {
      if (ok) return;
      const now = read(); // not counted: back on the list, for next time
      for (const [k, n] of Object.entries(counts)) now[name][k] = (now[name][k] || 0) + n;
      write(now);
    });
  };
  document.addEventListener("visibilitychange", () => { if (document.hidden) send(); });

  // ---- what gets counted ----

  // this browser did a thing: once ever, and once a day
  const once = (s, add, thing) => {
    if (!s.ever[thing]) { s.ever[thing] = 1; add("ever:" + thing); }
    if (!s.today[thing]) { s.today[thing] = 1; add("day:" + thing); }
  };
  const did = (thing) => change((s, add) => once(s, add, thing));

  // a step one level reached, counted once for each level. Only for levels
  // started since counting began, so "shared" is always a part of "made".
  const step = (s, add, sid, what) => {
    const l = s.levels[sid];
    if (!l || !l.n || l[what]) return;
    l[what] = 1;
    add("lv:" + what);
  };

  const levelId = (l) => (l.daily ? "daily" : l.endless ? "endless" : (l.builtin && l.statId) || "other");
  let now = null; // what's being played: { id, mode }, or { sid } for a Level Maker test

  const V = () => window.BDVisit;
  window.BDUsage = {
    did(thing) {
      did(thing);
      if (thing === "music-maker") V()?.opened(thing);
      if (thing === "music-on") V()?.add("music");
      if (thing === "song") V()?.add("songs");
    },
    // whose browser, on what, and if it's been here before: all anyone is told
    about: () => ({ us: isUs(), touch: isTouch(), back: read().since !== today() }),
    screen(name) { if (SCREENS[name]) did("open-" + SCREENS[name]); V()?.screen(name); },

    started(level, testing, mode) {
      if (testing) { now = { sid: now && now.next }; return; }
      now = { id: levelId(level), mode };
      V()?.playing(now.id, mode);
      change((s, add) => { once(s, add, "play"); once(s, add, "mode-" + mode); add(`start:${now.id}:${mode}`); });
    },
    tried() { if (now && now.id) { change((s, add) => add(`try:${now.id}:${now.mode}`)); V()?.add("tries"); } },
    won() {
      if (now) V()?.add(now.id ? "wins" : "beat");
      if (now && now.id) change((s, add) => add(`win:${now.id}:${now.mode}`));
      else if (now && now.sid) change((s, add) => step(s, add, now.sid, "beat"));
    },
    died(how) { if (now && now.id) { change((s, add) => add(`die:${now.id}:${how}`)); V()?.died(how); } },

    // the Level Maker. A level counts as made at its first block, not when
    // it's only opened or renamed.
    newLevel(sid, copy) { change((s) => { s.levels[sid] = { n: 0, copy: copy ? 1 : 0 }; }); },
    block(sid) {
      V()?.add("blocks");
      change((s, add) => {
        const l = s.levels[sid];
        if (!l) return;
        l.n++;
        if (l.n === 1) { once(s, add, "make"); add("lv:made"); if (l.copy) add("lv:copied"); }
        add("lv:blocks");
        if (SIZES.includes(l.n)) add("lv:b" + l.n);
      });
    },
    tested(sid) {
      now = { next: sid }; // (started comes right after, for the same level)
      V()?.add("tests");
      change((s, add) => { once(s, add, "test"); step(s, add, sid, "tested"); });
    },
    shared(sid) { change((s, add) => { once(s, add, "share"); step(s, add, sid, "shared"); }); V()?.add("shared"); },
  };

  change((s, add, back) => {
    once(s, add, "visit");
    if (back && !s.ever.back) { s.ever.back = 1; add("ever:back"); } // came back another day
  });
  if (live() && Object.keys({ ...read().wait, ...read().waitBack }).length) soon(); // left over from last time
})();
