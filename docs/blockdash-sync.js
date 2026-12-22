// ☁ Sync: your own levels, the same on all your computers
// (pickright2-backend's /sync). Not the same as 🌍 Share: these stay private.
//
// Nobody types a password. This browser makes its own secret key and asks to
// join; the backend's scripts/sync_computers.py lets it in, going by the three
// words on the screen ("Brave Fox 4"). Until then the backend shows it nothing.
//
// Everything needed to ask is in this public file, and that's fine: anyone can
// ask, asking gives nothing. The phrase below only keeps the panel out of
// other players' way. (It also shows on localhost, and with ?sync.)
//
// What goes along: every level in My levels, with the player's own blocks and
// painted backgrounds it uses. Not repaints of the game's own blocks, coins or
// scores, or the order of the list.
//
// Nothing is ever overwritten by accident:
//   - each level has an id (`sid`), and the backend counts its saves. A save
//     says which one it started from, and is refused if there's a newer one.
//   - changed on two computers? Both are kept.
//   - two different levels with one name? Scores and 🌍 Share go by name, so
//     one gets its computer's name on the end: "My Level 3 (Laptop)".
//   - a level only goes away here if it was deleted on another computer and
//     hasn't been changed here since.
//   - computers can have different versions of the game (localhost often does).
//     The game drops blocks it doesn't know, so a level this version doesn't
//     fully understand is never put in, or sent, until the game is updated.
//   - levels from other computers are only put in while the Level Maker's menu
//     is showing, never while a level is open.
(() => {
  "use strict";

  const LEVELS_KEY = "blockdash_levels_v1"; // blockdash.js owns it; read here to notice changes
  const SHARED_KEY = "blockdash_shared_v1"; // blockdash-share.js: this browser's shared levels, by name
  // { code, pc, words, ok, seen: { sid: { v, h } }, gone: { sid: v } }
  //   code: this browser's own secret key     pc: what the player calls this computer
  //   words: shown while it waits to be let in     ok: it was let in
  //   seen: the version this computer last had in step, and what it looked like
  //   gone: deleted here, still to be deleted in the cloud
  const SYNC_KEY = "blockdash_sync_v1";
  const PHRASE = "kitten 999"; // typed in a search box, opens the panel
  const LOOK_EVERY = 10 * 1000, LOOK_TIMES = 120; // waiting to be let in: 20 minutes, then on the next visit
  const EVERY = 60 * 1000; // at most this often by itself

  const G = () => window.BDGame;
  const Art = () => window.BDArt;
  const backend = () => window.BDBackend || {};
  const local = /^(localhost|127\.0\.0\.1)$/.test(location.hostname);

  // ---- what this browser remembers ----

  // a computer's name goes in level names, which the game puts on the page
  const cleanPc = (n) => (typeof n === "string" ? n.replace(/[<>&"'()]/g, "").trim().slice(0, 20).trim() : "");
  const state = () => {
    let s = null;
    try { s = JSON.parse(localStorage.getItem(SYNC_KEY)); } catch (e) { /* start over */ }
    s = s && typeof s === "object" ? s : {};
    return { code: String(s.code || ""), pc: cleanPc(s.pc), words: String(s.words || ""), ok: !!s.ok, seen: s.seen || {}, gone: s.gone || {} };
  };
  const change = (code, f) => { // skipped if the code changed meanwhile
    const s = state();
    if (s.code !== code) return;
    f(s);
    try { localStorage.setItem(SYNC_KEY, JSON.stringify(s)); } catch (e) { /* it's worked out again next time */ }
  };
  const rawLevels = () => localStorage.getItem(LEVELS_KEY) || "";
  const connected = () => state().ok;
  const possible = () => !!(backend().API && window.crypto && crypto.subtle);
  const visible = () => possible() && (state().code || local || new URLSearchParams(location.search).has("sync"));

  // ---- talking to the backend ----

  const wait = (ms) => new Promise((ok) => setTimeout(ok, ms));
  const call = async (code, method, path, body) => {
    for (let tries = 0; ; tries++) {
      let status = 0, answer = {};
      try {
        const res = await fetch(backend().API + path, {
          method,
          cache: "no-store",
          headers: backend().headers(Object.assign({ "X-Owner-Key": code }, body ? { "Content-Type": "application/json" } : {})),
          body: body ? JSON.stringify(body) : undefined,
        });
        status = res.status;
        answer = await res.json().catch(() => ({}));
      } catch (e) { /* offline */ }
      // Too fast for the backend, or it's busy: try again. (API Gateway's own
      // "too fast" answer can't be read from a web page, so it looks like 0.)
      // Sending a save twice is safe: the second one is refused as out of date.
      const busy = status === 0 ? navigator.onLine !== false : status >= 500 || (status === 429 && !answer.error);
      if (!busy || tries >= 4) return { status, body: answer };
      await wait(700 * (tries + 1));
    }
  };
  // stops a sync, with what to tell the player
  class Stop extends Error {}
  const must = ({ status, body }) => {
    if (status === 200) return body;
    throw new Stop(status === 403 && body.error === "not-in" ? "This computer isn't allowed to sync any more. Your levels are still here"
      : body.error === "full-today" ? "That's enough for today! Try again tomorrow"
      : "Can't reach the cloud right now. Your levels are safe on this computer");
  };

  // ---- a level as it's sent ----

  const sorted = (x) => (Array.isArray(x) ? x.map(sorted)
    : x && typeof x === "object" ? Object.fromEntries(Object.keys(x).sort().map((k) => [k, sorted(x[k])])) : x);
  const isPrivateUse = (k) => k >= "\ue000" && k < "\uf900";

  // { code, art, hash }: hash is the same whenever the level and its blocks are
  const plainOf = (code) => JSON.parse(new TextDecoder().decode(Uint8Array.from(atob(code), (c) => c.charCodeAt(0))));
  const pack = async (lvl) => {
    const code = G().encodeLevel(lvl);
    const plain = plainOf(code);
    const text = JSON.stringify(sorted(plain));
    const squares = JSON.stringify([plain.r, plain.a, plain.c, plain.k, plain.pl, plain.mg, plain.bx, plain.vc, plain.sf, plain.ty, plain.h]);
    const art = {};
    for (const b of Art().customBlocks()) {
      // the oldest blocks are kept under ordinary letters, which words have too
      if (b.shipped || !(isPrivateUse(b.key) ? text : squares).includes(b.key)) continue;
      const px = Art().getPixels(b.key);
      if (px) art[b.key] = Object.assign(px, { name: b.label, base: b.base });
    }
    const all = new TextEncoder().encode(text + JSON.stringify(sorted(art)));
    const digest = new Uint8Array(await crypto.subtle.digest("SHA-256", all));
    return {
      code,
      art: Object.keys(art).length ? await G().encodeArt(art) : "",
      hash: [...digest].map((b) => b.toString(16).padStart(2, "0")).join(""),
    };
  };
  const newId = () => [...crypto.getRandomValues(new Uint8Array(8))].map((b) => b.toString(16).padStart(2, "0")).join("");

  // ---- putting a level from the cloud in ----

  const swapKeys = (x, map) => (typeof x === "string" ? [...x].map((c) => map[c] || c).join("")
    : Array.isArray(x) ? x.map((y) => swapKeys(y, map))
    : x && typeof x === "object" ? Object.fromEntries(Object.entries(x).map(([k, v]) => [k, swapKeys(v, map)])) : x);
  const samePicture = (a, b) => !!a && a.w === b.w && a.h === b.h && a.px.every((c, i) => c === b.px[i]);

  // the same level with some of its blocks under other characters
  const rekey = (lvl, map) => {
    // the oldest blocks' letters are in ordinary words too, so leave words alone
    const { name, song, notes, music, emoji, bg, arenaBg, crashBg, ...grids } = lvl;
    const safe = Object.fromEntries(Object.entries(map).filter(([k]) => isPrivateUse(k)));
    const bgs = Object.fromEntries(Object.entries({ bg, arenaBg, crashBg }).map(([k, v]) => [k, map[v] || v]));
    return { ...swapKeys(grids, map), ...bgs, name, song, music, emoji, notes: swapKeys(notes, safe) };
  };

  // ---- does this version of the game know everything in a level? ----

  // empty things and the usual settings can be written or left out: no difference
  const USUAL = { b: "overworld", cb: "end" };
  const tidy = (plain) => {
    const out = {};
    for (const [k, v] of Object.entries(plain)) {
      if (v == null || v === "" || v === USUAL[k] || (k === "ab" && v === (plain.b || USUAL.b))) continue;
      if (typeof v === "object" && !Object.keys(v).length) continue;
      out[k] = v;
    }
    return JSON.stringify(sorted(out));
  };
  // A level from the cloud: open it the way the game would, with its blocks
  // borrowed for a moment, and see whether the same level comes out.
  const understands = (code, lvl, art) => {
    const map = Art().borrow(art);
    try {
      Art().applyPack({}, false); // its painted backgrounds count as backgrounds too
      if (Object.entries(art).some(([k, b]) => !map[k] || Art().baseOf(map[k]) !== b.base)) return false;
      const back = Object.fromEntries(Object.entries(map).map(([k, v]) => [v, k]));
      const now = plainOf(G().encodeLevel(G().normalizeLevel(rekey(lvl, map))));
      return tidy(swapKeys(now, back)) === tidy(plainOf(code));
    } catch (e) {
      return false;
    } finally {
      Art().giveBack();
      Art().applyPack({}, false);
    }
  };
  // A level saved here by a newer version (the game was switched back to an
  // older one): are there parts or blocks in it this version would drop?
  const isNewer = (raw) => {
    try {
      const has = (v) => v != null && v !== "" && (typeof v !== "object" || Object.keys(v).length > 0);
      const now = G().normalizeLevel(raw);
      const usual = { bg: "overworld", arenaBg: raw.bg || "overworld", crashBg: "end" };
      return Object.keys(raw).some((k) => k !== "sid" && k !== "statId" && has(raw[k]) && raw[k] !== usual[k] && k !== "notes" && k !== "back"
        && (!has(now[k]) || (Array.isArray(raw[k]) && raw[k].some((row) => typeof row === "string" && [...row].some((ch) => !now[k].join("").includes(ch))))));
    } catch (e) { return true; }
  };

  // Its blocks become this computer's own. A block that's already here but
  // looks different is only repainted when `newer` says this is a newer
  // version of a level nobody changed here; otherwise the one from the cloud
  // comes in beside it, under a character of its own.
  const putIn = ({ lvl, art, newer }) => {
    const mine = new Map(Art().customBlocks().map((b) => [b.key, b]));
    const add = {}, map = {};
    for (const [key, look] of Object.entries(art)) {
      if (!Art().isMine(key)) continue;
      const b = mine.get(key);
      const same = b && b.label === look.name && b.base === look.base;
      if (same && samePicture(Art().getPixels(key), look)) continue;
      let k = key;
      if (b && !(newer && same && !b.shipped)) {
        do k = String.fromCharCode(0xe000 + Math.floor(Math.random() * 6400));
        while (mine.has(k) || k in add || k in art);
        map[key] = k;
      }
      add[k] = look;
    }
    if (Object.keys(add).length) {
      Art().applyPack(add, true);
      const kept = Art().customArt();
      if (Object.keys(add).some((k) => !kept[k] || !samePicture(kept[k], add[k]))) throw new Stop("This browser is full: some blocks didn't fit");
    }
    if (Object.keys(map).length) {
      lvl = rekey(lvl, map);
    }
    return G().normalizeLevel(lvl, "Untitled");
  };

  // a name none of `taken` has: "Name (Laptop)", then "Name (Laptop 2)"...
  const freeName = (name, pc, taken) => {
    for (let n = 1; ; n++) {
      const end = pc ? (n > 1 ? `${pc} ${n}` : pc) : String(n + 1);
      if (!taken.has(`${name} (${end})`)) return `${name} (${end})`;
    }
  };
  // a level got a new name on another computer: "Send a new version" still finds it
  const renameShared = (from, to) => {
    try {
      const all = JSON.parse(localStorage.getItem(SHARED_KEY) || "[]");
      const r = all.find((x) => x && x.name === from);
      if (r) { r.name = to; localStorage.setItem(SHARED_KEY, JSON.stringify(all)); }
    } catch (e) { /* it can still be shared as a new one */ }
  };

  // ---- one sync ----

  // menuShowing(): is the Level Maker's menu still on screen? Only then can
  // levels be added, replaced or taken away. Resolves to how many changed here.
  const syncOnce = async (code, menuShowing) => {
    const cloud = new Map(must(await call(code, "GET", "/sync")).levels.map((r) => [r.id, r]));
    const start = rawLevels();
    const levels = G().loadLevels();
    const packs = [];
    for (const l of levels) packs.push(await pack(l));

    // every level needs an id before it's sent. One that's already in the
    // cloud, exactly the same, takes that one's: no doubles the first time.
    const used = new Set();
    let named = false;
    levels.forEach((l) => { if (l.sid && used.has(l.sid)) { delete l.sid; named = true; } used.add(l.sid); });
    levels.forEach((l, i) => {
      if (l.sid) return;
      const twin = [...cloud.values()].find((r) => !r.gone && !used.has(r.id) && r.hash === packs[i].hash);
      l.sid = twin ? twin.id : newId();
      used.add(l.sid);
      named = true;
    });
    if (rawLevels() !== start) return 0; // changed while we looked: next time
    if (state().code !== code) return 0;
    if (named && !G().saveLevels(levels)) return 0;
    const before = rawLevels();

    const { seen, gone, pc } = state();
    const sends = [], brings = [], drops = [];
    let tooNew = 0;
    levels.forEach((l, i) => {
      if (isNewer(l)) { tooNew++; return; }
      const r = cloud.get(l.sid), was = seen[l.sid], p = packs[i];
      const changed = !was || was.h !== p.hash;
      const saw = (v) => change(code, (s) => { s.seen[l.sid] = { v, h: p.hash }; });
      if (!r) sends.push({ sid: l.sid, p, base: 0 });
      else if (was && r.v === was.v) { if (changed) sends.push({ sid: l.sid, p, base: r.v }); }
      else if (r.gone) { if (changed) sends.push({ sid: l.sid, p, base: r.v }); else drops.push(l.sid); }
      else if (r.hash === p.hash) saw(r.v);
      else brings.push({ sid: l.sid, both: changed });
    });
    for (const [sid, v] of Object.entries(gone)) {
      const r = cloud.get(sid);
      if (r && !r.gone && r.v === v && !used.has(sid)) {
        const res = await call(code, "POST", `/sync/${sid}`, { base: v, gone: true });
        if (res.status === 409) continue; // just changed on another computer: it comes back here
        must(res);
        r.gone = true;
      }
      change(code, (s) => { delete s.gone[sid]; delete s.seen[sid]; });
    }
    for (const r of cloud.values()) if (!r.gone && !used.has(r.id)) brings.push({ sid: r.id, isNew: true });

    let trouble = null;
    for (const { sid, p, base } of sends) {
      const res = await call(code, "POST", `/sync/${sid}`, { base, hash: p.hash, code: p.code, art: p.art, from: pc });
      if (res.status === 409) continue; // another computer was quicker: sorted out next time
      // one level that can't go doesn't hold up the rest
      if (res.status === 400) { trouble = res.body.error === "too-big" ? "One level is too big to sync" : "One level couldn't be synced"; continue; }
      const { v } = must(res);
      change(code, (s) => { s.seen[sid] = { v, h: p.hash }; });
    }

    if (!menuShowing()) return 0;
    for (const b of brings) {
      const got = must(await call(code, "GET", `/sync/${b.sid}`));
      if (got.gone) { b.skip = true; continue; }
      try {
        b.lvl = G().decodeLevel(got.code);
        b.art = got.art ? await G().decodeArt(got.art) : {};
        if (!understands(got.code, b.lvl, b.art)) { b.skip = true; tooNew++; continue; }
        b.v = got.v;
        b.from = cleanPc(got.from);
      } catch (e) { b.skip = true; trouble = "One level couldn't be opened"; }
    }
    const ready = brings.filter((b) => !b.skip);
    if (ready.length || drops.length) {
      // from here to saveLevels nothing waits, so nothing can change in between
      if (!menuShowing() || rawLevels() !== before || state().code !== code) return 0;
      const next = G().loadLevels().filter((l) => !drops.includes(l.sid));
      const taken = (sid) => new Set(next.filter((l) => l.sid !== sid).map((l) => l.name));
      for (const b of ready) {
        const lvl = putIn({ lvl: b.lvl, art: b.art, newer: !b.isNew && !b.both });
        lvl.sid = b.sid;
        b.name = lvl.name; // its name in the cloud
        if (taken(b.sid).has(lvl.name)) lvl.name = freeName(lvl.name, b.from, taken());
        const at = next.findIndex((l) => l.sid === b.sid);
        if (at < 0) { next.push(lvl); continue; }
        if (b.both) {
          const mine = Object.assign({}, next[at], { sid: newId() });
          next[at] = lvl;
          if (taken().has(mine.name)) mine.name = freeName(mine.name, pc, taken());
          next.splice(at + 1, 0, mine);
        } else {
          if (next[at].name !== lvl.name) renameShared(next[at].name, lvl.name);
          next[at] = lvl;
        }
      }
      if (!G().saveLevels(next)) throw new Stop("This browser is full: some levels didn't fit");
      for (const sid of drops) change(code, (s) => { delete s.seen[sid]; });
      // as they are here now (a block may have been given another character)
      const now = G().loadLevels();
      for (const b of ready) {
        const l = now.find((x) => x.sid === b.sid);
        // with its name in the cloud: a new name given here still has to be sent
        const { hash } = await pack(Object.assign({}, l, { name: b.name }));
        if (l.name !== b.name || b.both) again = true;
        change(code, (s) => { s.seen[b.sid] = { v: b.v, h: hash }; });
      }
    }
    if (!trouble && tooNew) trouble = `${tooNew} level${tooNew > 1 ? "s need" : " needs"} a newer version of the game than this computer has. The rest are synced`;
    if (trouble) throw Object.assign(new Stop(trouble), { changed: ready.length + drops.length });
    return ready.length + drops.length;
  };

  // ---- when it runs ----

  let running = null, again = false, lastRun = 0, lastRaw = null, message = "", timer = null;
  let line = null; // where the menu shows how it's going
  const say = (text) => { message = text; if (line) line.textContent = text; };

  const run = () => {
    if (running) return running;
    const { code } = state();
    if (!connected() || !possible()) return Promise.resolve();
    const myLine = line;
    const menuShowing = () => !!(myLine && myLine.isConnected);
    say("☁ Syncing…");
    running = (async () => {
      let changed = 0;
      try {
        changed = await syncOnce(code, menuShowing);
        say("☁ Synced");
      } catch (e) {
        changed = e.changed || 0;
        if (!(e instanceof Stop)) console.error(e);
        say("⚠ " + (e instanceof Stop ? e.message : "Syncing didn't work. Your levels are safe on this computer"));
      }
      running = null;
      lastRun = again ? 0 : Date.now(); // names or copies made here go out right away
      again = false;
      lastRaw = rawLevels();
      if (changed && menuShowing()) {
        G().toast(`☁ ${changed} level${changed > 1 ? "s" : ""} updated from your other computer`);
        G().showMenu();
      } else if (line && line !== myLine && line.isConnected) auto(); // the menu came back while this ran
    })();
    return running;
  };
  // the menu is showing: sync, unless nothing changed and it just did
  const auto = () => { if (Date.now() - lastRun > EVERY || rawLevels() !== lastRaw) run(); };

  // The Level Maker saved a level: send it soon, in case the menu is never
  // opened again before the computer is switched off.
  const changed = () => {
    if (timer || !connected()) return;
    timer = setTimeout(() => { timer = null; run(); }, EVERY);
  };
  document.addEventListener("visibilitychange", () => {
    if (document.visibilityState !== "hidden" || !timer) return;
    clearTimeout(timer);
    timer = null;
    run();
  });

  // 🗑 Delete was pressed on this level
  const deleted = (lvl) => {
    const s = state();
    if (s.ok && lvl && s.seen[lvl.sid]) change(s.code, (x) => { x.gone[lvl.sid] = s.seen[lvl.sid].v; });
  };
  // the Level Maker makes a level afresh each time it saves: keep its id
  const keepId = (was, lvl) => (was && was.sid ? Object.assign(lvl, { sid: was.sid }) : lvl);

  // ---- on screen ----

  const el = (tag, cls, text) => {
    const n = document.createElement(tag);
    if (cls) n.className = cls;
    if (text != null) n.textContent = text;
    return n;
  };
  // one quiet line under My levels (null until this computer is let in)
  const statusLine = () => {
    if (!possible() || !connected()) return null;
    line = el("p", "hint", message || "☁ Syncing…");
    setTimeout(auto, 0); // once it's on the page
    return line;
  };
  // asks to join, or asks again whether it's in yet. Resolves to an error to show, or "".
  const ask = async (code, pc) => {
    try {
      const { words, in: ok } = must(await call(code, "POST", "/sync", { from: pc }));
      if (state().code && state().code !== code) return "";
      const s = Object.assign(state(), { code, pc, words, ok });
      localStorage.setItem(SYNC_KEY, JSON.stringify(s));
      if (ok) lastRun = 0;
      return "";
    } catch (e) { return e instanceof Stop ? e.message : "This browser is full"; }
  };
  // while the panel shows, look now and then whether it was let in
  const watch = (p, note, times = LOOK_TIMES) => {
    const { code, pc } = state();
    setTimeout(async () => {
      if (!p.isConnected || state().code !== code) return;
      note.textContent = await ask(code, pc);
      if (!p.isConnected) return;
      if (connected()) { G().toast("☁ This computer is in!"); G().showMenu(); } else if (times > 1) watch(p, note, times - 1);
    }, times === LOOK_TIMES ? 0 : LOOK_EVERY);
  };
  // on the 🔗 Level code tab (null for everyone who has no use for it)
  const panel = () => {
    if (!visible()) return null;
    const p = el("div", "panel");
    p.appendChild(el("h2", null, "☁ My levels on every computer"));
    const row = el("div", "row");
    const { code, pc, words } = state();
    const stop = (label, sure) => {
      const b = el("button", "small", label);
      b.onclick = () => {
        if (sure && !confirm(sure)) return;
        localStorage.removeItem(SYNC_KEY);
        message = "";
        G().showMenu();
      };
      return b;
    };
    if (connected()) {
      p.appendChild(el("p", "hint", `This computer: ${pc} (${words})`));
      p.appendChild(statusLine());
      const now = el("button", "green small", "☁ Sync now");
      now.onclick = run;
      row.append(now, stop("Stop syncing here", "Stop syncing on this computer? Your levels stay here, but you'll have to ask again to start syncing."));
    } else if (code) {
      p.appendChild(el("p", "hint", "Almost there! Tell the grown-up who runs the game these words:"));
      p.appendChild(el("h1", null, words));
      const note = el("span", "hint", "");
      p.appendChild(el("p", "hint", "⏳ Waiting to be let in. It starts by itself."));
      row.append(stop("Never mind"), note);
      watch(p, note);
    } else {
      p.appendChild(el("p", "hint", "Give this computer a name, like Laptop, and ask to join."));
      const box = el("input");
      box.type = "text";
      box.maxLength = 20;
      box.placeholder = "this computer's name";
      const go = el("button", "green small", "☁ Sync my levels");
      const note = el("span", "hint", "");
      go.onclick = async () => {
        const name = cleanPc(box.value);
        if (!name) { note.textContent = "Give this computer a name first"; return; }
        go.disabled = true;
        note.textContent = "Asking…";
        const key = [...crypto.getRandomValues(new Uint8Array(32))].map((b) => b.toString(16).padStart(2, "0")).join("");
        note.textContent = await ask(key, name);
        go.disabled = false;
        if (state().code && p.isConnected) G().showMenu();
      };
      box.onkeydown = (e) => { if (e.key === "Enter") go.click(); };
      row.append(box, go, note);
    }
    p.appendChild(row);
    return p;
  };
  // a menu's search box: was that the phrase? Then off to the panel.
  const typed = (q) => {
    if (!possible() || q.replace(/\s+/g, " ") !== PHRASE) return false;
    location.href = "blockdash.html?edit&sync";
    return true;
  };

  window.BDSync = { typed, panel, statusLine, changed, deleted, keepId, run };
})();
