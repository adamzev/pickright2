// ☁ Sync: your own levels, from all your computers
// (pickright2-backend's /sync). Not the same as 🌍 Share: these stay private.
//
// Every level belongs to one computer, and only that one can change it. The
// other computers show it in a section with that computer's name, where you
// can play it, or move it here. After a move, this computer owns it.
//
// Nobody types a password. This browser makes its own secret key and asks to
// join; the backend's scripts/sync_computers.py lets it in, going by the three
// words on the screen ("Brave Fox 4"). Until then the backend shows it nothing.
//
// Everything needed to ask is in this public file, and that's fine: anyone can
// ask, asking gives nothing. The phrase below only keeps the panel out of
// other players' way. (It also shows on localhost, and with ?sync.)
//
// What goes along: the player's own blocks and painted backgrounds a level
// uses. Not coins or scores.
//
// Drawings (everything painted in the Art Studio, and level pictures) are
// listed by computer too, at the bottom of the Art Studio. Nothing arrives by
// itself: "Copy here" copies one, and asks first if it would replace something
// painted on this computer. The other computer keeps its own, as its levels
// may use it.
//
// Nothing is lost by accident:
//   - the backend counts each level's changes, and refuses a save that started
//     from an old one or comes from a computer that doesn't own the level.
//   - ✏ Edit asks first whether this computer still owns the level (mayEdit).
//     No internet? Then you can edit a copy.
//   - changed here, but moved away before that was sent? The changes stay
//     here as "Name (copy)".
//   - a block that comes with a level never repaints one of this computer's.
//   - computers can have different versions of the game (localhost often does).
//     The game drops blocks it doesn't know, so a level this version doesn't
//     fully understand can't be played, moved or sent until it's updated.
(() => {
  "use strict";

  // { code, pc, words, ok, seen: { sid: { v, h } }, trying: { sid: h }, gone: { sid: 1 } }
  //   code: this browser's own secret key     pc: what the player calls this computer
  //   words: shown while it waits to be let in     ok: it was let in
  //   seen: each level's version in the cloud, and what it looked like here then
  //   trying: what was last sent, in case the answer never came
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
    return { code: String(s.code || ""), pc: cleanPc(s.pc), words: String(s.words || ""), ok: !!s.ok,
      seen: s.seen || {}, trying: s.trying || {}, gone: s.gone || {} };
  };
  const change = (code, f) => { // skipped if the key changed meanwhile
    const s = state();
    if (s.code !== code) return;
    f(s);
    try { localStorage.setItem(SYNC_KEY, JSON.stringify(s)); } catch (e) { /* it's worked out again next time */ }
  };
  const connected = () => state().ok;
  const possible = () => !!(backend().API && window.crypto && crypto.subtle && navigator.locks);
  const visible = () => possible() && (state().code || local || new URLSearchParams(location.search).has("sync"));

  // ---- each level's own id ----
  // The game finds a saved level by its id (`sid`), never by its place in the
  // list: another tab, or a sync, can change the list at any moment.

  const newId = () => [...crypto.getRandomValues(new Uint8Array(8))].map((b) => b.toString(16).padStart(2, "0")).join("");
  // My levels, each with an id of its own
  const withIds = () => {
    const levels = G().loadLevels();
    const used = new Set();
    let named = false;
    for (const l of levels) {
      if (!/^[a-f0-9]{16}$/.test(l.sid || "") || used.has(l.sid)) { l.sid = newId(); named = true; }
      used.add(l.sid);
    }
    if (named) G().saveLevels(levels);
    return levels;
  };

  // Which levels are open in a Level Maker, in any tab: a sync leaves those
  // alone. (A lock lets go by itself when its tab is closed.)
  const LOCK = "blockdash-edit-";
  let editingSid = null, letGo = null;
  const editing = (sid) => {
    if (sid === editingSid) return;
    if (letGo) letGo();
    letGo = null;
    editingSid = sid;
    if (!sid || !navigator.locks) return;
    const held = new Promise((done) => { letGo = done; });
    navigator.locks.request(LOCK + sid, { mode: "shared" }, () => held).catch(() => {});
  };
  const openNow = async () => {
    const { held } = await navigator.locks.query();
    const open = new Set(held.filter((l) => l.name.startsWith(LOCK)).map((l) => l.name.slice(LOCK.length)));
    return { has: (sid) => sid === editingSid || open.has(sid) };
  };

  // ---- talking to the backend ----

  const wait = (ms) => new Promise((ok) => setTimeout(ok, ms));
  // patient: keep trying for a few seconds. Otherwise one quick try.
  const call = async (code, method, path, body, patient = true) => {
    for (let tries = 0; ; tries++) {
      let status = 0, answer = {};
      try {
        const res = await fetch(backend().API + path, {
          method,
          cache: "no-store",
          signal: AbortSignal.timeout(patient ? 20000 : 5000),
          headers: backend().headers(Object.assign({ "X-Owner-Key": code }, body ? { "Content-Type": "application/json" } : {})),
          body: body ? JSON.stringify(body) : undefined,
        });
        status = res.status;
        answer = await res.json().catch(() => ({}));
      } catch (e) { /* offline */ }
      // Too fast for the backend, or it's busy: try again. (API Gateway's own
      // "too fast" answer can't be read from a web page, so it looks like 0.)
      // Sending a change twice is safe: the second one is refused as out of date.
      const busy = status === 0 ? navigator.onLine !== false : status >= 500 || (status === 429 && !answer.error);
      if (!busy || !patient || tries >= 4) return { status, body: answer };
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
  // The game's own level code, plus what a code leaves out:
  //   si: its statId     sk: the blocks in it that ship with this version of the game

  const sorted = (x) => (Array.isArray(x) ? x.map(sorted)
    : x && typeof x === "object" ? Object.fromEntries(Object.keys(x).sort().map((k) => [k, sorted(x[k])])) : x);
  const isPrivateUse = (k) => k >= "\ue000" && k < "\uf900";
  const plainOf = (code) => JSON.parse(new TextDecoder().decode(Uint8Array.from(atob(code), (c) => c.charCodeAt(0))));
  const codeOf = (plain) => {
    let s = "";
    for (const b of new TextEncoder().encode(JSON.stringify(plain))) s += String.fromCharCode(b);
    return btoa(s);
  };
  // The level's blocks: every grid (a list of rows; tg is a list of squares),
  // the player look, and the Tiny arena's mini blocks.
  const isGrid = (k, v) => k !== "tg" && Array.isArray(v) && v.every((row) => typeof row === "string");
  const BGS = ["b", "ab", "cb"];
  const blocksIn = (plain) => {
    const used = new Set(plain.h ? [plain.h] : []);
    for (const [k, v] of Object.entries(plain)) if (isGrid(k, v)) for (const row of v) for (const ch of row) used.add(ch);
    for (const ch of Object.values(plain.tm || {})) used.add(ch);
    for (const k of BGS) if (plain[k]) used.add(plain[k]);
    // notes hold words, so only characters that can't be typed count there
    for (const v of Object.values(plain.x || {})) for (const ch of String(v)) if (isPrivateUse(ch)) used.add(ch);
    return used;
  };
  // the same level with some of its blocks under other characters
  const rekey = (plain, map) => {
    const to = (ch) => map[ch] || ch;
    const out = {};
    for (const [k, v] of Object.entries(plain)) {
      out[k] = isGrid(k, v) ? v.map((row) => [...row].map(to).join(""))
        : k === "h" || BGS.includes(k) ? to(v)
        : k === "tm" && v ? Object.fromEntries(Object.entries(v).map(([at, ch]) => [at, to(ch)]))
        : k === "x" && v ? Object.fromEntries(Object.entries(v).map(([at, w]) => [at,
          typeof w === "string" ? [...w].map((ch) => (isPrivateUse(ch) ? to(ch) : ch)).join("") : w]))
        : v;
    }
    return out;
  };
  // a level in the game's own shape
  const levelOf = (plain) => {
    const { si, ...rest } = plain;
    return Object.assign(G().decodeLevel(codeOf(rest)), si ? { statId: si } : {});
  };

  // { code, art, hash }: hash is the same whenever the level and its blocks are
  const pack = async (lvl) => {
    const plain = plainOf(G().encodeLevel(lvl));
    // a painted background that was deleted: the game shows the usual one
    const known = new Set(Art().BACKGROUNDS.map((b) => b.key));
    for (const k of BGS) if (Art().isMine(plain[k]) && !known.has(plain[k])) delete plain[k];
    const used = blocksIn(plain);
    const art = {};
    let ships = "";
    for (const b of Art().customBlocks()) {
      if (!used.has(b.key)) continue;
      if (b.shipped) { ships += b.key; continue; }
      const px = Art().getPixels(b.key);
      if (px) art[b.key] = Object.assign(px, { name: b.label, base: b.base });
    }
    if (lvl.statId) plain.si = lvl.statId;
    if (ships) plain.sk = [...ships].sort().join("");
    const all = new TextEncoder().encode(JSON.stringify([sorted(plain), sorted(art)]));
    const digest = new Uint8Array(await crypto.subtle.digest("SHA-256", all));
    return {
      code: codeOf(plain),
      art: Object.keys(art).length ? await G().encodeArt(art) : "",
      hash: [...digest].map((b) => b.toString(16).padStart(2, "0")).join(""),
    };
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
  // someone's blocks for a moment (blockdash-art.js), backgrounds too
  const borrow = (art) => { const map = Art().borrow(art); Art().applyPack({}, false); return map; };
  const giveBack = () => { Art().giveBack(); Art().applyPack({}, false); };
  // Opens a level from the cloud the way the game would, its blocks borrowed,
  // and looks whether the same level comes out. Gives the level, ready to play
  // (then giveBack), or null when this version doesn't know all of it.
  const openBorrowed = ({ plain, art }) => {
    try {
      const { si, sk, ...rest } = plain;
      const map = borrow(art);
      if ([...(sk || "")].every((k) => map[k] || Art().baseOf(k))
        && Object.entries(art).every(([k, b]) => map[k] && Art().baseOf(map[k]) === b.base)) {
        const lvl = G().normalizeLevel(levelOf(rekey(rest, map)), "Untitled");
        const back = Object.fromEntries(Object.entries(map).map(([k, v]) => [v, k]));
        if (tidy(rekey(plainOf(G().encodeLevel(lvl)), back)) === tidy(rest)) return lvl;
      }
    } catch (e) { /* not one it can open */ }
    giveBack();
    return null;
  };
  const understands = (got) => { const ok = !!openBorrowed(got); giveBack(); return ok; };
  // A level saved here by a newer version (the game was switched back to an
  // older one): are there parts or blocks in it this version would drop?
  const FINE = ["sid", "statId", "notes", "back", "front"];
  const isNewer = (raw) => {
    try {
      const has = (v) => v != null && v !== "" && (typeof v !== "object" || Object.keys(v).length > 0);
      const now = G().normalizeLevel(raw);
      const usual = { bg: "overworld", arenaBg: raw.bg || "overworld", crashBg: "end" };
      return Object.keys(raw).some((k) => {
        const v = raw[k];
        if (FINE.includes(k) || !has(v) || v === usual[k]) return false;
        if (k in usual && Art().isMine(v)) return false; // a painted background that was deleted
        if (!has(now[k])) return true;
        if (!Array.isArray(v) || k === "tinyGems") return false;
        const kept = new Set(now[k].join(""));
        return v.some((row) => typeof row === "string" && [...row].some((ch) => !kept.has(ch)));
      });
    } catch (e) { return true; }
  };

  // ---- putting a level from the cloud in ----

  const samePicture = (a, b) => !!a && a.w === b.w && a.h === b.h && a.px.every((c, i) => c === b.px[i]);

  // Its blocks become this computer's own. If a block here has the same
  // character but isn't exactly the same, the new one gets another character:
  // a drawing here is never painted over.
  const putIn = ({ plain, art }) => {
    const mine = new Map(Art().customBlocks().map((b) => [b.key, b]));
    const add = {}, map = {};
    for (const [key, look] of Object.entries(art)) {
      if (!Art().isMine(key)) continue;
      const fits = (b) => b.label === look.name && b.base === look.base && samePicture(Art().getPixels(b.key), look);
      const b = mine.get(key);
      if (b && fits(b)) continue;
      // it may have come here before, under another character
      const twin = b && [...mine.values()].find(fits);
      if (twin) { map[key] = twin.key; continue; }
      let k = key;
      if (b) {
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
    const { sk, ...rest } = plain;
    return G().normalizeLevel(levelOf(rekey(rest, map)), "Untitled");
  };

  // a name none of `taken` has: "Name (copy)", then "Name (copy 2)"...
  // (scores and 🌍 Share go by name, so two levels here shouldn't have the same one)
  const freeName = (name, word, taken) => {
    for (let n = 1; ; n++) {
      const end = n > 1 ? `${word} ${n}`.trim() : word || "2";
      if (!taken.has(`${name} (${end})`)) return `${name} (${end})`;
    }
  };

  // ---- drawings ----
  // Each computer sends all of its own as one bundle, that only it can change:
  // { art: what the Art Studio saved, pics: the level pictures }

  const Pics = () => window.BDLevelPics;
  const drawingsHere = () => ({ art: Art().customArt(), pics: Pics().all() });
  const zipped = async (bytes, stream) => new Uint8Array(await new Response(new Blob([bytes]).stream().pipeThrough(stream)).arrayBuffer());
  const packDrawings = async () => {
    const all = drawingsHere(), bytes = new TextEncoder().encode(JSON.stringify(sorted(all)));
    const digest = new Uint8Array(await crypto.subtle.digest("SHA-256", bytes));
    return { bytes, any: Object.values(all).some((o) => Object.keys(o).length), hash: [...digest].map((b) => b.toString(16).padStart(2, "0")).join("") };
  };
  // Sends this computer's drawings if they changed. Gives what went wrong, or "".
  const sendDrawings = async (code, got) => {
    if (!got.drawings || typeof CompressionStream === "undefined") return ""; // a backend from before drawings
    const p = await packDrawings(), was = got.drawings.find((d) => d.pc === got.me);
    if (was ? was.hash === p.hash : !p.any) return "";
    let s = "";
    for (const b of await zipped(p.bytes, new CompressionStream("gzip"))) s += String.fromCharCode(b);
    if (state().code !== code) return "";
    const res = await call(code, "POST", "/sync/art", { base: 0, hash: p.hash, art: "D1:" + btoa(s) });
    // too many for the backend, or for its front door (413, or no readable answer)
    if (res.status === 400 || res.status === 413) return "Your drawings couldn't be synced: there may be too many";
    must(res);
    return "";
  };
  const fetched = new Map(); // computer -> { hash, art, pics }
  const fetchDrawings = async (code, { pc, hash }) => {
    const had = fetched.get(pc);
    if (had && had.hash === hash) return had;
    const got = must(await call(code, "GET", "/sync/art-" + pc));
    const bytes = Uint8Array.from(atob(got.art.slice(3)), (c) => c.charCodeAt(0));
    const all = JSON.parse(new TextDecoder().decode(await zipped(bytes, new DecompressionStream("gzip"))));
    fetched.set(pc, Object.assign(all, { hash: got.hash }));
    return all;
  };

  // The ones that look different here (or aren't here), ready to list:
  // { id, label, known, draw(), clash(), copy(bring) }
  //   known: this version of the game has a place for it
  //   clash: copying would replace something painted on this computer
  const differentHere = ({ art, pics }) => {
    const A = Art(), blocks = A.customBlocks(), out = [];
    const names = new Map([...A.SPRITE_INFO, ...A.ICONS].map((i) => [i.key, i.label || i.name]));
    for (const [key, saved] of Object.entries(art)) {
      if (!saved || !Array.isArray(saved.px)) continue;
      const look = Object.assign({}, saved, { px: saved.px.flat().map((c) => (c ? String(c).toLowerCase() : null)) });
      const own = A.isMine(key), block = blocks.find((b) => b.key === key);
      const fits = (b) => (b.shipped || (b.label === look.name && b.base === look.base)) && samePicture(A.getPixels(b.key), look);
      if (own ? (block && fits(block)) || blocks.some((b) => !b.shipped && fits(b)) : samePicture(A.getPixels(key), look)) continue;
      out.push({
        id: key,
        label: (own ? look.name : names.get(key)) || key,
        known: own ? look.base === A.BG_BASE || !!A.getPixels(look.base) : !!A.getPixels(key),
        draw: () => {
          const c = document.createElement("canvas"), cx = c.getContext("2d");
          c.width = look.w; c.height = look.h;
          look.px.forEach((p, i) => { if (p) { cx.fillStyle = p; cx.fillRect(i % look.w, Math.floor(i / look.w), 1, 1); } });
          return c;
        },
        clash: () => key in A.customArt(),
        copy: (bring) => {
          bring({ [key]: look }, key);
          const kept = A.customArt()[key];
          if (!kept || !samePicture(kept, look)) throw new Stop("This browser is full: that drawing didn't fit");
        },
      });
    }
    const here = Pics().all(), levels = G().builtinLevels();
    for (const [id, pic] of Object.entries(pics)) {
      if (JSON.stringify(sorted(here[id])) === JSON.stringify(sorted(pic))) continue;
      const lvl = levels.find((l) => (l.statId || l.name) === id);
      out.push({
        id: "pic " + id,
        label: `Level picture: ${lvl ? lvl.name : id}`,
        known: !!lvl && Pics().knows(pic),
        draw: () => (Pics().knows(pic) ? Pics().draw(pic) : document.createElement("canvas")),
        clash: () => Pics().changed(lvl),
        copy: () => { if (!Pics().bringIn(lvl, pic)) throw new Stop("This browser is full: that picture didn't fit"); },
      });
    }
    return out;
  };

  // ---- one sync ----

  let cloud = null; // the last answer to GET /sync, for the other computers' sections
  const nameOf = (pc) => labels().get(pc) || "another computer";
  // two computers called "Laptop" show as "Laptop" and "Laptop 2"
  const labels = () => {
    const out = new Map(), taken = new Set();
    for (const c of (cloud ? cloud.computers : [])) {
      const name = cleanPc(c.name) || "Computer";
      let label = name;
      for (let n = 2; taken.has(label); n++) label = `${name} ${n}`;
      taken.add(label);
      out.set(c.id, label);
    }
    return out;
  };
  const fetchLevel = async (code, sid) => {
    const got = must(await call(code, "GET", `/sync/${sid}`));
    return Object.assign(got, { plain: plainOf(got.code), art: got.art ? await G().decodeArt(got.art) : {} });
  };
  // puts levels from the cloud, that this computer owns, in My levels
  const bringIn = async (code, gots) => {
    // nothing waits between here and the last change(), so nothing can come in between
    const all = G().loadLevels(), put = [];
    for (const got of gots) {
      if (state().code !== code || state().gone[got.id] || all.some((l) => l.sid === got.id)) continue;
      const lvl = Object.assign(putIn(got), { sid: got.id });
      const name = lvl.name, taken = new Set(all.map((l) => l.name));
      if (taken.has(name)) lvl.name = freeName(name, got.was ? nameOf(got.was) : "", taken);
      all.push(lvl);
      put.push({ got, lvl, name });
    }
    if (!put.length) return 0;
    if (!G().saveLevels(all)) throw new Stop("This browser is full: some levels didn't fit");
    change(code, (s) => { for (const { got } of put) s.seen[got.id] = { v: got.v, h: "" }; });
    for (const { got, lvl, name } of put) {
      // as it looked before a new name was given here: that still has to be sent
      const { hash } = await pack(Object.assign({}, lvl, { name }));
      change(code, (s) => { if (s.seen[got.id] && s.seen[got.id].v === got.v) s.seen[got.id].h = hash; });
      if (lvl.name !== name) again = true;
    }
    return put.length;
  };

  // Sends what changed here, and lets go of levels that were moved away.
  // Resolves to how many levels came or went in My levels.
  const syncOnce = async (code, menuShowing) => {
    const got = must(await call(code, "GET", "/sync"));
    cloud = got;
    const { me } = got, there = new Map(got.levels.map((r) => [r.id, r]));
    const levels = withIds();
    const packs = [];
    for (const l of levels) packs.push(await pack(l));
    if (state().code !== code) return 0;

    const { seen, trying } = state();
    const sends = [], claims = [], leave = [], split = [];
    let tooNew = 0, trouble = null;
    levels.forEach((l, i) => {
      if (isNewer(l)) { tooNew++; return; }
      const { sid } = l, r = there.get(sid), p = packs[i], text = JSON.stringify(l);
      let was = seen[sid];
      if (!r) { sends.push({ sid, p, base: 0 }); return; }
      if (r.pc !== me) {
        // this browser left and joined again as a new computer: still its level
        if (!was && r.hash === p.hash && !r.gone) claims.push({ sid, p, base: r.v });
        else if (was && was.h === p.hash) leave.push({ sid, text });
        else split.push(sid);
        return;
      }
      // the last thing sent did arrive; only the answer got lost
      if (trying[sid] && r.hash === trying[sid] && (!was || was.v !== r.v)) was = { v: r.v, h: r.hash };
      if (was && was.v === r.v ? was.h === p.hash : r.hash === p.hash && !r.gone) {
        change(code, (s) => { s.seen[sid] = { v: r.v, h: p.hash }; });
      } else if (r.gone || (was && was.v === r.v)) sends.push({ sid, p, base: r.v });
      else split.push(sid); // can't tell which is newer: keep both
    });

    const sent = new Map();
    for (const { sid, p, base } of sends) {
      change(code, (s) => { s.trying[sid] = p.hash; });
      const res = await call(code, "POST", `/sync/${sid}`, { base, hash: p.hash, code: p.code, art: p.art });
      if (res.status === 409) { again = true; continue; } // it was moved this very moment, or the answer got lost
      // one level that can't go doesn't hold up the rest
      if (res.status === 400) { trouble = res.body.error === "too-big" ? "One level is too big to sync" : "One level couldn't be synced"; continue; }
      const { v } = must(res);
      sent.set(sid, v);
      change(code, (s) => { s.seen[sid] = { v, h: p.hash }; delete s.trying[sid]; });
    }
    for (const { sid, p, base } of claims) {
      const res = await call(code, "POST", `/sync/${sid}`, { base, move: true });
      if (res.status === 409) { again = true; continue; }
      const { v } = must(res);
      there.get(sid).pc = me;
      change(code, (s) => { s.seen[sid] = { v, h: p.hash }; });
    }
    // deleted here, maybe while it was being sent just now
    for (const sid of Object.keys(state().gone)) {
      const r = there.get(sid);
      const v = sent.get(sid) || (r && r.pc === me && !r.gone && r.v);
      if (v) {
        const res = await call(code, "POST", `/sync/${sid}`, { base: v, gone: true });
        if (res.status === 409) { again = true; continue; }
        must(res);
        if (r) r.gone = true;
      }
      change(code, (s) => { delete s.gone[sid]; delete s.seen[sid]; delete s.trying[sid]; });
    }

    // ---- what comes and goes in My levels ----
    let moved = 0;
    if (leave.length || split.length) {
      const open = await openNow();
      const now = G().loadLevels(); // from here to saveLevels nothing waits
      const taken = new Set([...now.map((l) => l.name), ...got.levels.map((r) => r.title)]);
      const next = now.filter((l) => {
        if (open.has(l.sid)) return true; // when it's closed
        if (leave.some((x) => x.sid === l.sid && x.text === JSON.stringify(l))) { moved++; return false; }
        if (split.includes(l.sid)) {
          l.sid = newId();
          l.name = freeName(l.name, "copy", taken);
          taken.add(l.name);
          moved++;
          again = true;
        }
        return true;
      });
      if (moved && !G().saveLevels(next)) throw new Stop("This browser is full: some levels didn't fit");
      if (moved) change(code, (s) => { for (const sid of Object.keys(s.seen)) if (!next.some((l) => l.sid === sid)) delete s.seen[sid]; });
    }
    // This computer's levels that aren't here: a move whose answer got lost,
    // or this browser lost its levels. Not while playing, which may be using
    // borrowed blocks.
    const here = new Set(G().loadLevels().map((l) => l.sid));
    const missing = [...there.values()].filter((r) => r.pc === me && !r.gone && !here.has(r.id));
    if (missing.length && menuShowing()) {
      const gots = [];
      for (const r of missing) {
        const lvl = await fetchLevel(code, r.id).catch((e) => { if (e instanceof Stop) throw e; return null; });
        if (!lvl || lvl.pc !== me || lvl.gone) continue;
        if (!menuShowing()) break;
        if (understands(lvl)) gots.push(lvl); else tooNew++;
      }
      if (menuShowing()) moved += await bringIn(code, gots);
    }
    const sad = await sendDrawings(code, got);
    if (sad && !trouble) trouble = sad;
    // after the changes above, so the sections are right
    if (sends.length || claims.length) cloud.levels = [...there.values()];
    if (!trouble && tooNew) trouble = `${tooNew} level${tooNew > 1 ? "s need" : " needs"} a newer version of the game than this computer has. The rest are synced`;
    if (trouble) throw Object.assign(new Stop(trouble), { moved });
    return moved;
  };

  // ---- when it runs ----

  let running = null, again = false, tries = 0, lastRun = 0, lastRaw = null, message = "", timer = null;
  let line = null; // where the menu shows how it's going
  const rawLevels = () => JSON.stringify([G().loadLevels(), drawingsHere()]);
  const menuShowing = () => !!(line && line.isConnected);
  const say = (text) => { message = text; if (line) line.textContent = text; };
  // one at a time, in all this browser's tabs together
  const alone = (f) => navigator.locks.request("blockdash-sync", f);

  // Resolves to true if everything is in step
  const run = () => {
    if (running) return running;
    const { code } = state();
    if (!connected() || !possible()) return Promise.resolve(false);
    say("☁ Syncing…");
    running = (async () => {
      let moved = 0, ok = false;
      again = false;
      try {
        moved = await alone(() => syncOnce(code, menuShowing));
        ok = !again;
        say("☁ Synced");
      } catch (e) {
        moved = e.moved || 0;
        if (!(e instanceof Stop)) console.error(e);
        say("⚠ " + (e instanceof Stop ? e.message : "Syncing didn't work. Your levels are safe on this computer"));
      }
      running = null;
      lastRun = Date.now();
      lastRaw = rawLevels();
      tries = again ? tries + 1 : 0;
      if (again && tries < 4) { say("☁ Syncing…"); setTimeout(run, 500 * tries); }
      if (menuShowing()) {
        if (moved) G().showMenu(); else fillSections();
      }
      fillDrawings();
      return ok;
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
  const deleted = (sid) => { if (connected()) change(state().code, (s) => { s.gone[sid] = 1; }); };

  // ✏ Edit was pressed on one of My levels. Resolves to:
  //   "yes", "moved" (another computer has it now), or "offline" (can't tell)
  const mayEdit = async (sid) => {
    const { code } = state();
    const { status, body } = await call(code, "GET", `/sync/${sid}?brief=1`, null, false);
    if (status === 404 || status === 403) return "yes"; // never sent yet, or this computer doesn't sync any more
    if (status !== 200) return "offline";
    if (body.pc === body.me) return "yes";
    await run();
    // still here? Then it's this browser's own from before it joined again, now claimed
    const after = await call(code, "GET", `/sync/${sid}?brief=1`, null, false);
    return after.status === 200 && after.body.pc === after.body.me ? "yes" : "moved";
  };
  // the level to open instead, when it can't tell
  const copyOf = (lvl) => {
    const { sid, statId, ...rest } = lvl;
    return Object.assign(rest, { name: freeName(lvl.name, "copy", new Set(G().loadLevels().map((l) => l.name))) });
  };

  // ⬅ Move here: this computer owns it from now on. Throws a Stop with what went wrong.
  const OLD = "This level needs a newer version of the game. Update the game on this computer first";
  const moveHere = async (sid) => {
    const { code } = state();
    return alone(async () => {
      await syncOnce(code, menuShowing).catch((e) => { if (!(e instanceof Stop) || !("moved" in e)) throw e; });
      if (G().loadLevels().some((l) => l.sid === sid)) throw new Stop("That level is open in another tab here. Close it first");
      const got = await fetchLevel(code, sid);
      if (got.gone) throw new Stop("That level was deleted");
      if (!understands(got)) throw Object.assign(new Stop(OLD), { old: true });
      if (got.pc !== got.me) {
        const res = await call(code, "POST", `/sync/${sid}`, { base: got.v, move: true });
        if (res.status === 409) throw new Stop("That level was just changed or moved. Try again");
        got.v = must(res).v;
        got.was = got.pc;
      }
      const r = cloud.levels.find((x) => x.id === sid);
      if (r) Object.assign(r, { pc: got.me, v: got.v });
      await bringIn(code, [got]);
      return G().loadLevels().find((l) => l.sid === sid);
    });
  };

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

  // a section for each other computer, under My levels
  let sections = null;
  const opened = new Set(); // which ones are unfolded
  const tooOld = new Set(); // "sid v" this version of the game can't open
  const others = () => {
    if (!possible() || !connected()) return null;
    sections = el("div");
    fillSections();
    return sections;
  };
  const fillSections = () => {
    if (!sections || !cloud) return;
    sections.textContent = "";
    for (const [pc, name] of labels()) {
      const theirs = cloud.levels.filter((r) => r.pc === pc && pc !== cloud.me && !r.gone);
      if (!theirs.length) continue;
      const box = el("details", "panel");
      box.open = opened.has(pc);
      box.ontoggle = () => { if (box.open) opened.add(pc); else opened.delete(pc); };
      const top = el("summary", null, `💻 ${name} (${theirs.length})`);
      top.style.cursor = "pointer";
      const list = el("div", "row");
      list.style.cssText = "flex-direction:column;align-items:stretch;margin-top:8px";
      for (const r of theirs.sort((a, b) => a.title.localeCompare(b.title))) list.appendChild(card(r, name));
      box.append(top, el("p", "hint", `These levels live on ${name}. Move one here to edit it.`), list);
      sections.appendChild(box);
    }
  };
  // The same for drawings, at the bottom of the Art Studio (null until this
  // computer is let in). bring(pack, key): how the Art Studio puts a drawing in,
  // so its Undo works. after(key): it's in (not for a level picture).
  // undo: can a copy be undone? If not, the warning says so.
  let art = null; // { box, bring, after, undo }
  const drawings = (bring, after, undo) => {
    if (!possible() || !connected()) return null;
    art = { box: el("div"), bring, after, undo };
    fillDrawings();
    setTimeout(auto, 0);
    return art.box;
  };
  const fillDrawings = async () => {
    const at = art, { code } = state();
    if (!at) return;
    const sections = [];
    for (const [pc, name] of labels()) {
      const d = cloud && cloud.me !== pc && (cloud.drawings || []).find((x) => x.pc === pc);
      if (!d) continue;
      try {
        const all = differentHere(await fetchDrawings(code, d));
        if (all.length) sections.push(drawingSection(pc, name, all, at));
      } catch (e) {
        if (!(e instanceof Stop)) console.error(e);
        sections.push(el("p", "hint", `⚠ Can't get the drawings from ${name} right now`));
      }
    }
    if (art === at) at.box.replaceChildren(...(sections.length || !message.startsWith("⚠") ? sections : [el("p", "hint", message)]));
  };
  const drawingSection = (pc, name, all, { bring, after, undo }) => {
    const box = el("details", "panel drawings-from"), key = "art " + pc;
    box.open = opened.has(key);
    box.ontoggle = () => { if (box.open) opened.add(key); else opened.delete(key); };
    const top = el("summary", null, `💻 Drawings from ${name} (${all.length})`);
    top.style.cursor = "pointer";
    const list = el("div", "row");
    list.style.cssText = "flex-direction:column;align-items:stretch;margin-top:8px";
    for (const d of all.sort((a, b) => a.label.localeCompare(b.label))) {
      const c = el("div", "level-card"), pic = d.draw();
      pic.style.cssText = "width:96px;height:48px;object-fit:contain;image-rendering:pixelated;flex:none";
      const title = el("div", "name", d.label), note = el("span", "meta", d.known ? "" : "This needs a newer version of the game");
      title.appendChild(note);
      const copy = el("button", "small", "⬅ Copy here");
      copy.disabled = !d.known;
      copy.onclick = () => {
        if (d.clash() && !confirm(`You already changed "${d.label}" on this computer. Replace yours with the one from ${name}?${undo ? "" : " You can't undo this."}`)) return;
        try { d.copy(bring); } catch (e) {
          if (!(e instanceof Stop)) console.error(e);
          note.textContent = e instanceof Stop ? e.message : "That didn't work. Try again";
          return;
        }
        G().toast(`Copied "${d.label}"`);
        if (d.id.startsWith("pic ")) fillDrawings(); else after(d.id);
      };
      c.append(pic, title, copy);
      list.appendChild(c);
    }
    box.append(top, el("p", "hint", `These look different on ${name}. Copy one to use it here too.`), list);
    return box;
  };
  const card = (r, name) => {
    const c = el("div", "level-card");
    const title = el("div", "name", r.title || "Untitled");
    const note = el("span", "meta", "");
    title.appendChild(note);
    const play = el("button", "green small", "▶ Play");
    const move = el("button", "small", "⬅ Move here");
    move.title = `Move it from ${name} to this computer, so you can edit it here`;
    const old = () => {
      tooOld.add(r.id + " " + r.v);
      play.disabled = move.disabled = true;
      note.textContent = OLD;
    };
    const busy = async (text, f) => {
      play.disabled = move.disabled = true;
      note.textContent = text;
      try { await f(); } catch (e) {
        if (!(e instanceof Stop)) console.error(e);
        play.disabled = move.disabled = false;
        note.textContent = e instanceof Stop ? e.message : "That didn't work. Try again";
        if (e.old) old();
      }
    };
    play.onclick = () => busy("Opening…", async () => {
      const got = await fetchLevel(state().code, r.id);
      if (!c.isConnected) return;
      const lvl = openBorrowed(got);
      if (!lvl) throw Object.assign(new Stop(OLD), { old: true });
      G().showPlay(lvl, () => { giveBack(); G().showMenu(); });
    });
    move.onclick = () => busy("Moving…", async () => {
      await moveHere(r.id);
      lastRun = 0; // a new name goes out right away
      if (!c.isConnected) return;
      G().toast("☁ It's yours to edit now! Look in My Levels");
      G().showMenu();
    });
    c.append(title, play, move);
    if (tooOld.has(r.id + " " + r.v)) old();
    return c;
  };

  // Asks to join, or asks again whether it's in yet. Resolves to an error to show, or "".
  const ask = async (code, pc) => {
    const before = state().code; // "" the first time
    try {
      const { words, in: ok } = must(await call(code, "POST", "/sync", { from: pc }));
      if (state().code !== before) return ""; // "Never mind" was pressed meanwhile
      localStorage.setItem(SYNC_KEY, JSON.stringify(Object.assign(state(), { code, pc, words, ok })));
      if (ok) lastRun = 0;
      return "";
    } catch (e) { return e instanceof Stop ? e.message : "This browser is full"; }
  };
  // while the panel shows, look now and then whether it was let in
  const watch = (p, note, times = LOOK_TIMES) => {
    const { code, pc, words } = state();
    setTimeout(async () => {
      if (!p.isConnected || state().code !== code) return;
      note.textContent = await ask(code, pc);
      if (!p.isConnected || state().code !== code) return;
      if (connected()) { G().toast("☁ This computer is in!"); G().showMenu(); }
      else if (state().words !== words) G().showMenu(); // the old ask ran out: these are the new words
      else if (times > 1) watch(p, note, times - 1);
    }, times === LOOK_TIMES ? 0 : LOOK_EVERY);
  };
  // at the bottom of My Levels (null for everyone who has no use for it)
  const panel = () => {
    if (!visible()) return null;
    const p = el("div", "panel sync-panel");
    p.appendChild(el("h2", null, "☁ My Levels from every computer"));
    const row = el("div", "row");
    const { code, pc, words } = state();
    const stop = (label, sure) => {
      const b = el("button", "small", label);
      b.onclick = () => {
        if (sure && !confirm(sure)) return;
        localStorage.removeItem(SYNC_KEY);
        message = "";
        cloud = null;
        G().showMenu();
      };
      return b;
    };
    if (connected()) {
      p.appendChild(el("p", "hint", `This computer: ${pc} (${words})`));
      const now = el("button", "green small", "☁ Sync now");
      now.onclick = run;
      row.append(now, stop("Stop syncing here", "Stop syncing on this computer? Your levels stay here, but you'll have to ask again to start syncing, and your other computers will see this one's levels as they are now."));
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

  window.BDSync = { typed, panel, statusLine, others, drawings, newId, withIds, editing, mayEdit, copyOf, connected, changed, deleted, run };
})();
