// The story of one visit, for the 👣 Visits admin page (pickright2-backend's
// /stats/visit): "Shop for 40 seconds, then Nether for 3 minutes: 9 tries".
//
// It's about a visit, never a person (many players are kids):
//   - its random id is made when the game opens and gone when the tab closes,
//     or after half an hour away. Coming back is a new visit, and nothing
//     says the two were the same player.
//   - no names, level names or anything typed; levels players made are "other".
//   - the backend keeps the day, not the time, and deletes it after 30 days.
//
// Time only counts while the game is on screen and someone is using it.
// The usage totals (blockdash-usage.js) are separate, and tell this file what
// happens. Only the real site sends anything (localhost: only to the
// admin pages on this computer).
(() => {
  "use strict";
  const KEY = "blockdash_visit_v1"; // in sessionStorage: this tab only, so a reload stays one visit
  const IDLE = 2 * 60 * 1000;  // no key or tap for this long: not playing any more
  const AWAY = 30 * 60 * 1000; // ... and for this long: the next thing is a new visit
  const EVERY = 5 * 60 * 1000; // sent when the page is hidden or closed, and this often
  const MOST_STEPS = 60;       // (the backend's limit)
  const live = () => !!(window.BDBackend && window.BDBackend.usageAt);

  // the game's screen names -> what the log calls them (others are "menu")
  const DOING = {
    play: "play", "test play": "level-maker", "level maker": "level-maker", shop: "shop", badges: "badges", music: "music",
    tutorial: "tutorial", feedback: "feedback", "levels by players": "shared-levels", "share with everyone": "share",
    "art studio": "art-studio", "level pictures": "level-pictures",
  };

  // { id, day, last: when it was last used, steps: [{ do, ms, level, mode, tries, wins, deaths, blocks, tests, ... }] }
  let visit = null, mark = 0, sentAs = "";
  try { visit = JSON.parse(sessionStorage.getItem(KEY)); } catch (e) { /* a new one */ }
  if (!visit || !Array.isArray(visit.steps)) visit = null;
  const save = () => { try { sessionStorage.setItem(KEY, JSON.stringify(visit)); } catch (e) { /* a reload is a new visit */ } };
  const step = () => visit && visit.steps[visit.steps.length - 1];

  // add the time since `mark` to what's being done, up to IDLE after the last key or tap
  const settle = () => {
    const now = Date.now(), s = step();
    if (s && mark && !document.hidden) s.ms += Math.max(0, Math.min(now, visit.last + IDLE) - mark);
    mark = now;
  };
  const fresh = () => {
    const id = Array.from(crypto.getRandomValues(new Uint8Array(16)), (b) => b.toString(16).padStart(2, "0")).join("");
    visit = { id, day: new Date(Date.now() - 5 * 3600e3).toISOString().slice(0, 10), last: Date.now(), steps: [] };
    sentAs = "";
  };
  // someone is here: carry on, or start a new visit after a long time away
  const used = () => {
    if (!live()) return;
    settle();
    if (visit && Date.now() - visit.last > AWAY) {
      const was = step();
      send();
      fresh();
      if (was) visit.steps.push({ do: was.do, ms: 0, level: was.level, mode: was.mode });
    }
    if (!visit) fresh();
    visit.last = Date.now();
  };
  for (const ev of ["pointerdown", "keydown"]) window.addEventListener(ev, used, true);

  const enter = (what) => {
    used();
    const s = step();
    if (s && s.do === what && what !== "play") return;
    if (s && s.do === "menu" && s.ms < 2000 && !s.music) visit.steps.pop(); // only passing through
    const now = step();
    if (now && now.do === what && what !== "play") return;
    if (visit.steps.length >= MOST_STEPS) { if (now.do !== "more") visit.steps[MOST_STEPS - 1] = { do: "more", ms: now.ms }; }
    else visit.steps.push({ do: what, ms: 0 });
    save();
  };
  const add = (field, n = 1) => { const s = live() && step(); if (s && s.do !== "more") s[field] = (s[field] || 0) + n; };

  const NUMBERS = ["tries", "wins", "blocks", "tests", "beat", "music", "songs", "shared"];
  const send = () => {
    if (!live() || !visit || !visit.steps.length) return;
    const { us, touch, back } = window.BDUsage.about();
    const steps = visit.steps.map((s) => {
      const o = { do: s.do, secs: Math.round(s.ms / 1000) };
      if (s.level) { o.level = s.level; o.mode = s.mode; }
      for (const f of NUMBERS) if (s[f]) o[f] = s[f];
      if (s.deaths) o.deaths = s.deaths;
      return o;
    });
    // the whole visit so far each time, so one that gets lost doesn't matter
    const body = JSON.stringify({ id: visit.id, day: visit.day, us, touch, back, steps });
    if (body === sentAs) return;
    sentAs = body;
    const { usageAt, headers } = window.BDBackend;
    fetch(usageAt + "/stats/visit", { method: "POST", keepalive: true, headers: headers({ "Content-Type": "application/json" }), body })
      .then((r) => r.ok, () => false).then((ok) => { if (!ok && sentAs === body) sentAs = ""; });
  };
  document.addEventListener("visibilitychange", () => {
    if (!live()) return;
    if (document.hidden) {
      // (the page is already hidden, so settle() wouldn't count this last bit)
      const s = step(), now = Date.now();
      if (s && mark) s.ms += Math.max(0, Math.min(now, visit.last + IDLE) - mark);
      mark = 0;
      if (visit) save();
      send();
    } else used();
  });
  if (live()) setInterval(() => { if (!document.hidden) { settle(); if (visit) save(); send(); } }, window.BDBackend.local ? 5000 : EVERY);

  window.BDVisit = {
    screen(name) { if (live()) enter(DOING[name] || "menu"); },
    opened(what) { if (live()) enter(what); },
    playing(level, mode) { const s = live() && step(); if (s && s.do === "play") { s.level = level; s.mode = mode; } },
    add,
    died(how) { const s = live() && step(); if (s && s.do === "play") { s.deaths = s.deaths || {}; s.deaths[how] = (s.deaths[how] || 0) + 1; } },
  };
})();
