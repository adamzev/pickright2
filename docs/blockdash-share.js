// Sharing levels with everyone (pickright2-backend's /levels).
//
//   🌍 Share (My levels) -> sent to the moderators -> a moderator checks it
//   (a model looks first, then a person) -> approved or featured levels show
//   in Shared Levels; official ones become the game's own levels.
//
// No accounts. Each shared level comes with a secret "owner key", kept in this
// browser, which lets it take the level down or send a new version. Players
// are shown with a made-up name ("Brave Fox 4"): they pick it from the word
// lists (or roll one with 🎲) but can't type it.
//
// Other players' own blocks come with their level and are only borrowed while
// it's played (blockdash-art.js borrow / giveBack): never saved, never mixed
// up with this player's own blocks.
//
// Everything here stays hidden until the backend and robot check are set up
// (window.BDRobot.on()), except on localhost, where it's a preview that sends
// nothing (window.BDRobot.preview()).
(() => {
  "use strict";

  // The only words names are made from. Keep in step with ADJECTIVES, ANIMALS,
  // PRAISE_ONLY and PRAISE in pickright2-backend's lambdas/community/levels.py.
  const ADJECTIVES = ["Brave", "Happy", "Swift", "Clever", "Sunny", "Lucky", "Mighty", "Jolly", "Quiet", "Speedy",
    "Bouncy", "Cosmic", "Golden", "Shiny", "Sleepy", "Silly", "Fuzzy", "Daring", "Gentle", "Bold",
    "Bright", "Calm", "Eager", "Fancy", "Frosty", "Kind", "Proud", "Rapid", "Witty", "Zippy"];
  const ANIMALS = ["Fox", "Otter", "Panda", "Tiger", "Koala", "Falcon", "Turtle", "Penguin", "Rabbit", "Badger",
    "Dolphin", "Llama", "Owl", "Hedgehog", "Robin", "Kitten", "Puppy", "Lynx", "Moose", "Gecko",
    "Parrot", "Seal", "Squirrel", "Axolotl", "Bison", "Heron", "Lemur", "Newt", "Yak",
    "Armadillo", "Bee", "Camel", "Chicken", "Cod", "Frog", "Goat", "Horse", "Ocelot",
    "Pufferfish", "Salmon", "Sheep", "Squid", "Tadpole", "Wolf"];
  // These could sound like an insult with some words ("Silly Cow"), so they
  // only get the kind ones.
  const PRAISE_ONLY = ["Cow", "Pig", "Donkey", "Mule", "Bat", "Cat"];
  const PRAISE = ["Brave", "Happy", "Swift", "Clever", "Sunny", "Lucky", "Mighty", "Jolly", "Speedy", "Cosmic",
    "Golden", "Shiny", "Daring", "Gentle", "Bold", "Bright", "Kind", "Rapid", "Witty", "Zippy"];
  const NAME = /^([A-Z][a-z]+) ([A-Z][a-z]+) ([0-9])$/; // one digit: no 69s or 88s

  const CREATOR_KEY = "blockdash_creator_v1";
  const SHARED_KEY = "blockdash_shared_v1"; // [{ id, owner, name, pending }]
  const REPORTED_KEY = "blockdash_reported_v1"; // ids of gallery levels this player reported: once each
  // every grid a level can have
  // the level, its background layer, and every boss arena, place and dimension (PLACES in blockdash.js)
  const gridsOf = () => ["rows", "back", "front", ...window.BDGame.PLACES.map((p) => p.field)];

  const G = () => window.BDGame;
  const Art = () => window.BDArt;
  const Robot = () => window.BDRobot;
  const on = () => !!(Robot() && (Robot().on() || Robot().preview()));

  const read = (k, fallback) => { try { return JSON.parse(localStorage.getItem(k)) ?? fallback; } catch (e) { return fallback; } };
  const write = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); return true; } catch (e) { return false; } };
  const pick = (list) => list[Math.floor(Math.random() * list.length)];

  const validName = (n) => {
    const m = NAME.exec(n || "");
    return !!m && (ANIMALS.includes(m[2]) ? ADJECTIVES.includes(m[1]) : PRAISE_ONLY.includes(m[2]) && PRAISE.includes(m[1]));
  };
  const newName = () => {
    const animal = pick(ANIMALS.concat(PRAISE_ONLY));
    return pick(PRAISE_ONLY.includes(animal) ? PRAISE : ADJECTIVES) + " " + animal + " " + Math.floor(Math.random() * 10);
  };
  const myName = () => {
    let n = read(CREATOR_KEY, "");
    if (!validName(n)) { n = newName(); write(CREATOR_KEY, n); }
    return n;
  };
  const records = () => {
    const r = read(SHARED_KEY, []);
    return Array.isArray(r) ? r.filter((x) => x && x.id && x.owner) : [];
  };

  // ---- levels and their blocks ----

  const usedKeys = (lvl) => {
    const keys = new Set();
    for (const g of gridsOf()) for (const row of lvl[g] || []) for (const ch of String(row)) keys.add(ch);
    if (lvl.hero) keys.add(lvl.hero);
    return keys;
  };
  // the player's own blocks (not ones that ship) that this level uses
  const artFor = (lvl) => {
    const used = usedKeys(lvl);
    const pack = {};
    for (const b of Art().customBlocks()) {
      if (b.shipped || !used.has(b.key)) continue;
      const px = Art().getPixels(b.key);
      if (px) pack[b.key] = Object.assign(px, { name: b.label, base: b.base });
    }
    return pack;
  };
  const remap = (lvl, map) => {
    if (!Object.keys(map).length) return;
    for (const g of gridsOf()) {
      if (Array.isArray(lvl[g])) lvl[g] = lvl[g].map((row) => [...String(row)].map((c) => map[c] || c).join(""));
    }
    if (lvl.hero && map[lvl.hero]) lvl.hero = map[lvl.hero];
  };
  // a shared level, ready to play, with its blocks borrowed
  const open = async (item) => {
    const lvl = G().decodeLevel(item.code);
    const art = item.art ? await G().decodeArt(item.art) : {};
    remap(lvl, Art().borrow(art));
    return Object.assign(G().normalizeLevel(lvl, item.title), item.id ? { gid: item.id } : {}); // (its own id, for your best score)
  };

  // ---- small screen parts ----

  const el = (tag, cls, text) => {
    const n = document.createElement(tag);
    if (cls) n.className = cls;
    if (text != null) n.textContent = text;
    return n;
  };
  const header = (title, back) => {
    const head = el("div", "row");
    head.appendChild(el("h1", null, title));
    head.appendChild(el("div", "spacer"));
    const b = el("button", "small", "← Back");
    b.onclick = back;
    head.appendChild(b);
    return head;
  };
  const ownerHeader = (r) => ({ "X-Owner-Key": r.owner });

  // ---------- 🌍 Share with everyone ----------

  const TROUBLE = {
    "no-links": "Please take web addresses out of the level's name and signs.",
    "bad-level": "Something in this level couldn't be sent.",
    "bad-art": "One of your blocks couldn't be sent. Try repainting it.",
    "too-big": "This level is too big to share.",
    "full-today": "Lots of levels today! Try again tomorrow.",
    "not-yours": "This level was shared from another browser, so it can't be changed from here.",
    "robot-check": "The robot check didn't work. Try again in a moment.",
    preview: "Preview: nothing was sent. Sharing only works on pickright2.com.",
  };
  const STATUS = {
    pending: "⏳ Waiting for a moderator",
    approved: "✓ In the gallery",
    featured: "⭐ Featured in the gallery",
    rejected: "✗ Not shared",
  };

  // back: where ← Back goes (the menu, or the Level Maker it came from)
  // fresh: they said it's a different level from an earlier one with its name
  const showShare = (lvl, back, fresh) => {
    const g = G();
    Art().giveBack();
    window.BDStats?.screen("share with everyone");
    g.clear("share with everyone");
    g.root.appendChild(header("🌍 Share with everyone", back || g.showMenu));

    const p = el("div", "panel");
    // Which shared level this one is goes by its id, so a renamed level is still
    // the same one and a copy isn't. Ones shared before 2026-12-25 only kept
    // their name, so for those we ask.
    const mine = records().find((r) => r.sid && r.sid === lvl.sid);
    const old = !mine && !fresh && records().find((r) => !r.sid && r.name === lvl.name);
    if (old) {
      p.appendChild(el("h2", null, "Share " + lvl.name));
      p.appendChild(el("p", null, "You shared a level with this name before. Is this the same one?"));
      const row = el("div", "row");
      const same = el("button", "green", "Yes, send a new version");
      same.onclick = () => {
        const all = records(), r = all.find((x) => x.id === old.id);
        if (r) { r.sid = lvl.sid; write(SHARED_KEY, all); }
        showShare(lvl, back);
      };
      const other = el("button", "", "No, it's a different level");
      other.onclick = () => showShare(lvl, back, true);
      row.append(same, other);
      p.appendChild(row);
      g.root.append(p, mySharedPanel(() => showShare(lvl, back)));
      return;
    }
    p.appendChild(el("h2", null, (mine ? "Send a new version of " : "Share ") + lvl.name));

    // The name: three dropdowns (word, animal, number), so a player can pick
    // their own name, but only from the word lists. 🎲 picks one at random.
    const nameRow = el("div", "row tight");
    nameRow.appendChild(el("span", "hint", "Everyone will see it as made by"));
    const adjPick = el("select", "music-pick"), animalPick = el("select", "music-pick"), numPick = el("select", "music-pick");
    adjPick.title = "First word"; animalPick.title = "Animal"; numPick.title = "Number";
    const fill = (sel, words, now) => {
      sel.textContent = "";
      for (const w of words) { const o = el("option", null, w); o.value = w; sel.appendChild(o); }
      sel.value = words.includes(now) ? now : words[0];
    };
    for (const a of ANIMALS.concat(PRAISE_ONLY).sort()) { const o = el("option", null, a); o.value = a; animalPick.appendChild(o); }
    for (let i = 0; i < 10; i++) { const o = el("option", null, String(i)); o.value = String(i); numPick.appendChild(o); }
    const showName = (n) => {
      const [, adj, animal, num] = NAME.exec(n);
      animalPick.value = animal;
      // some animals only get the kind words (see PRAISE_ONLY)
      fill(adjPick, PRAISE_ONLY.includes(animal) ? PRAISE : ADJECTIVES, adj);
      numPick.value = num;
    };
    const keep = () => {
      showName(adjPick.value + " " + animalPick.value + " " + numPick.value); // fixes the word if the animal changed
      write(CREATOR_KEY, adjPick.value + " " + animalPick.value + " " + numPick.value);
    };
    adjPick.onchange = animalPick.onchange = numPick.onchange = keep;
    showName(myName());
    const spin = el("button", "small", "🎲");
    spin.title = "Pick a name at random";
    spin.onclick = () => { const n = newName(); write(CREATOR_KEY, n); showName(n); };
    nameRow.append(adjPick, animalPick, numPick, spin);
    p.appendChild(nameRow);

    const art = artFor(lvl);
    const nBlocks = Object.keys(art).length;
    if (nBlocks) p.appendChild(el("p", "hint", `It uses ${nBlocks} of your own block${nBlocks > 1 ? "s" : ""}: their pictures go with it.`));
    if (mine) p.appendChild(el("p", "hint", "The version in the gallery stays until the moderator checks this one."));

    const check = el("div");
    p.appendChild(check);
    const form = Robot().form(check);
    const row = el("div", "row");
    const send = el("button", "green", mine ? "🌍 Send the new version" : "🌍 Send to the moderators");
    const status = el("span", "hint", "");
    send.onclick = async () => {
      if (Robot().hasLink(lvl.name)) { status.textContent = TROUBLE["no-links"]; return; }
      send.disabled = true;
      status.textContent = "Sending…";
      const body = { code: g.encodeLevel(lvl), art: nBlocks ? await g.encodeArt(art) : "", creator: myName() };
      if (mine) body.replaces = mine.id;
      const res = await form.send("POST", "/levels", body, mine ? ownerHeader(mine) : null);
      send.disabled = false;
      if (res.status < 200 || res.status >= 300) {
        status.textContent = TROUBLE[res.body.error] || "Couldn't send it right now. Try again later.";
        return;
      }
      const all = records();
      if (mine) {
        const r = all.find((x) => x.id === mine.id);
        if (r) { r.pending = res.body.id; r.name = lvl.name; }
      } else {
        all.push({ id: res.body.id, owner: res.body.ownerKey, name: lvl.name, sid: lvl.sid });
      }
      const kept = write(SHARED_KEY, all);
      window.BDUsage?.shared(lvl.sid);
      if (!kept) { // without its key, this browser can't change it or take it down later
        send.disabled = true;
        status.textContent = "It was sent, but this browser is full and couldn't save that it's yours, so you can't change it from here later.";
        return;
      }
      showShare(lvl, back);
      toast("✓ Sent!");
    };
    row.append(send, status);
    p.appendChild(row);
    g.root.appendChild(p);
    g.root.appendChild(mySharedPanel(() => showShare(lvl, back)));
  };

  const toast = (msg) => G().toast(msg);

  // the levels this browser has shared, and what the moderator said
  const mySharedPanel = (redraw) => {
    const p = el("div", "panel");
    const all = records();
    p.appendChild(el("h2", null, `My shared levels (${all.length})`));
    if (!all.length) { p.appendChild(el("p", "hint", "None yet.")); return p; }
    for (const r of all) {
      const item = el("div", "row tight shop-item");
      const words = el("div");
      words.style.flex = "1";
      const title = el("div", null, r.name);
      const st = el("div", "hint", "…");
      words.append(title, st);
      const down = el("button", "danger small", "Take it down");
      down.onclick = async () => {
        if (Robot().preview()) { toast(TROUBLE.preview); return; }
        if (!confirm(`Take "${r.name}" out of the gallery? Nobody else will be able to play it.`)) return;
        down.disabled = true;
        // It's only forgotten here once every version is really gone (404: it
        // already was): its key is the only way to try again.
        const left = [];
        let why = "";
        for (const id of [r.pending, r.id]) {
          if (!id) continue;
          const res = await Robot().call("DELETE", `/levels/${id}`, null, ownerHeader(r));
          if ((res.status >= 200 && res.status < 300) || res.status === 404) { if (id === r.id) Ahead().forget(id); continue; }
          left.push(id);
          why = TROUBLE[res.body.error] || "";
        }
        const all = records();
        const x = all.find((y) => y.id === r.id);
        if (x && r.pending && !left.includes(r.pending)) delete x.pending;
        write(SHARED_KEY, left.length ? all : all.filter((y) => y.id !== r.id));
        redraw();
        if (left.length) toast(why || "Couldn't take it down right now. Try again in a moment.");
      };
      item.append(words, down);
      p.appendChild(item);
      // ask the backend how each one is doing
      (async () => {
        const one = async (id) => {
          const res = await Robot().call("GET", `/levels/${id}`, null, ownerHeader(r));
          if (res.status === 404) return "gone";
          return res.status === 200 ? res.body : null;
        };
        const main = await one(r.id);
        const next = r.pending ? await one(r.pending) : null;
        const say = (x) => (x === "gone" ? "Not there any more" : !x ? "Couldn't check right now"
          : (STATUS[x.status] || x.status) + (x.status === "rejected" && x.reason ? ": " + x.reason : ""));
        let text = say(main);
        if (next && next !== "gone") text += " · new version: " + say(next);
        st.textContent = text;
        // an approved new version has become the level itself
        if (next === "gone") {
          const left = records();
          const x = left.find((y) => y.id === r.id);
          if (x) { delete x.pending; write(SHARED_KEY, left); }
        }
      })();
    }
    return p;
  };

  // ---------- Shared Levels ----------

  // the levels fetched ahead of time, on every page (blockdash-levels-ahead.js)
  const Ahead = () => window.BDLevelsAhead;

  const showGallery = () => {
    const g = G();
    Art().giveBack();
    window.BDStats?.screen("levels by players");
    g.clear("levels by players");
    g.menuTop("shared");
    const p = el("div", "panel");
    p.appendChild(el("p", "hint", "These are levels other people made. Go check them out or make your own."));
    const list = el("div");
    list.appendChild(el("p", "hint", "Loading…"));
    p.appendChild(list);
    g.root.appendChild(p);

    // Cards that didn't change stay where they are, so a fresh list doesn't
    // blink or close a 🚩 report someone is filling in.
    const cards = new Map();
    const show = (levels) => {
      if (!levels.length) { cards.clear(); list.replaceChildren(el("p", "hint", "No levels yet. Share one of yours from My Levels!")); return; }
      const want = levels.map((lv) => [JSON.stringify(lv), lv]);
      const keys = new Set(want.map(([k]) => k));
      for (const [k, card] of cards) if (!keys.has(k)) cards.delete(k);
      const stay = new Set(cards.values());
      for (const n of [...list.childNodes]) if (!stay.has(n)) n.remove();
      let at = list.firstChild;
      for (const [k, lv] of want) {
        if (!cards.has(k)) cards.set(k, galleryCard(lv));
        const card = cards.get(k);
        if (card === at) at = at.nextSibling;
        else list.insertBefore(card, at);
      }
    };
    // What this browser has first, then always a fresh one behind it, in case
    // something just changed. (A featured level can get a new version without
    // its line in the list changing, so those are asked for again too.)
    const had = Ahead().list();
    if (had) show(had);
    Ahead().freshList().then(async (levels) => {
      if (!list.isConnected) return; // left already
      if (levels) {
        show(levels);
        if (!had) return; // nothing old on the screen
        for (const lv of levels.filter((l) => l.status === "featured")) {
          if (!list.isConnected) return;
          const res = await Ahead().freshData(lv);
          const box = res.changed && cards.get(JSON.stringify(lv))?.querySelector(".gallery-pic-box");
          if (box) picture(lv, box);
        }
      } else if (!cards.size) list.replaceChildren(el("p", "hint", "Couldn't load them right now. Try again later."));
    });
  };

  // A featured level's picture: its first screen, drawn by the game. One at a
  // time: each borrows the level's own blocks while it's drawn.
  let drawing = Promise.resolve();
  const picture = (lv, box) => {
    drawing = drawing.then(async () => {
      if (!box.isConnected) return; // left the gallery
      const res = await Ahead().data(lv);
      if (res.status !== 200 || !box.isConnected) return;
      try {
        const lvl = G().decodeLevel(res.body.code);
        const art = res.body.art ? await G().decodeArt(res.body.art) : {};
        if (!box.isConnected) return;
        remap(lvl, Art().borrow(art));
        const c = G().drawOffPage(G().normalizeLevel(lvl, lv.title), true, true);
        if (c) { c.className = "gallery-pic"; box.replaceChildren(c); }
      } catch (e) { /* no picture: the card still works */ }
      Art().giveBack();
    });
  };

  const galleryCard = (lv) => {
    const g = G();
    const card = el("div", "shop-item");
    // featured ones get a small picture of their start, left of the name
    const box = lv.status === "featured" ? el("div", "gallery-pic-box") : null;
    if (box) setTimeout(() => picture(lv, box), 0); // once the card is on the page
    const top = el("div", "row tight");
    const words = el("div");
    words.style.flex = "1";
    words.append(el("div", null, (lv.status === "featured" ? "⭐ " : "") + lv.title),
      el("div", "hint", "by " + (lv.credit || lv.creator)));
    const play = el("button", "green small", "▶ Play");
    play.onclick = async () => {
      play.disabled = true;
      const res = await Ahead().data(lv);
      play.disabled = false;
      if (res.status !== 200) { toast("Couldn't open that level"); return; }
      let level;
      try { level = await open(res.body); } catch (e) { toast("Couldn't open that level"); return; }
      g.showPlay(level, () => { Art().giveBack(); showGallery(); });
    };
    const reported = () => { const ids = read(REPORTED_KEY, []); return Array.isArray(ids) && ids.includes(lv.id); };
    const report = el("button", "small", "🚩");
    const markReported = () => { report.textContent = "🚩 ✓"; report.disabled = true; report.title = "You reported this level"; };
    if (reported()) markReported();
    report.title = "Tell a moderator something's wrong with this level";
    const reportBox = el("div");
    report.onclick = () => {
      if (reportBox.childNodes.length) { reportBox.innerHTML = ""; return; }
      reportBox.appendChild(el("p", "hint", "What's wrong with it?"));
      const check = el("div");
      const form = Robot().form(check);
      const btns = el("div", "row tight");
      for (const [reason, label] of [["words", "Rude words"], ["picture", "Rude picture"], ["other", "Something else"]]) {
        const b = el("button", "small", label);
        b.onclick = async () => {
          btns.querySelectorAll("button").forEach((x) => { x.disabled = true; });
          const res = await form.send("POST", `/levels/${lv.id}/report`, { reason });
          const ok = res.status >= 200 && res.status < 300;
          reportBox.innerHTML = "";
          reportBox.appendChild(el("p", "hint", ok ? "Thanks!"
            : res.body.error === "full-today" ? "Lots of reports today. Try again tomorrow."
            : res.body.error === "preview" ? TROUBLE.preview
            : "Couldn't send that right now. Try again later."));
          if (ok) {
            const ids = read(REPORTED_KEY, []);
            write(REPORTED_KEY, (Array.isArray(ids) ? ids : []).concat(lv.id).slice(-500));
            markReported();
          }
        };
        btns.appendChild(b);
      }
      reportBox.append(btns, check);
    };
    top.append(...(box ? [box] : []), words, play, report);
    card.append(top, reportBox);
    return card;
  };

  // ---------- menu parts ----------

  const galleryPanel = () => {
    const p = el("div", "panel");
    p.appendChild(el("h2", null, "Shared Levels"));
    const b = el("button", "green", "Browse");
    b.onclick = showGallery;
    p.appendChild(b);
    return p;
  };
  // lvl: the level, or a function giving it as it is when pressed (the Level Maker's)
  const shareButton = (lvl, back) => {
    const b = el("button", "small", "🌍 Share");
    b.title = "Share this level with everyone";
    b.onclick = () => showShare(typeof lvl === "function" ? lvl() : lvl, back);
    return b;
  };

  // ---------- for the moderator: one picture of everything in a level ----------
  // Every grid, every word and every one of the player's own blocks, drawn by
  // the game's own code (pickright2-backend's scripts/render_review.mjs calls this).
  const sheet = async ({ code, art, creator }) => {
    const lvl = G().decodeLevel(code);
    const artObj = art ? await G().decodeArt(art) : {};
    const map = Art().borrow(artObj);
    remap(lvl, map);
    // The main level as the game draws it: lights, Watcher cones, glowing wires,
    // the back layer and the rest, which the block diagram below leaves out.
    // The play screen draws it and stops (blockdash.js showPlay's review).
    const review = {};
    G().showPlay(G().normalizeLevel(JSON.parse(JSON.stringify(lvl)), lvl.name), () => {}, true, { review });
    const played = review.canvas;
    const PAD = 16, LINE = 22;
    const texts = ["Title: " + lvl.name, "Creator: " + (creator || "?")];
    if (lvl.emoji) texts.push("Emoji: " + lvl.emoji);
    for (const [at, v] of Object.entries(lvl.notes || {})) if (typeof v === "string") texts.push(`Note at ${at}: ${v}`);
    const grids = gridsOf().filter((k) => Array.isArray(lvl[k]) && lvl[k].length);
    const blocks = Object.entries(artObj).map(([k, b]) => ({ k: map[k] || k, b }));
    const widest = Math.max(...grids.map((k) => Math.max(...lvl[k].map((r) => [...r].length))));
    // small levels drawn big, big ones small enough to fit
    const T = Math.max(8, Math.min(24, Math.floor(1800 / widest)));
    const gridW = Math.max(900, widest * T);
    const blockH = Math.max(0, ...Object.values(artObj).map((b) => (b.h || 16) * 4));
    const playedH = played ? Math.round(played.height * gridW / played.width) : 0;
    let H = PAD + texts.length * LINE + PAD;
    if (played) H += LINE + playedH + PAD;
    for (const k of grids) H += LINE + lvl[k].length * T + PAD;
    if (blocks.length) H += LINE + blockH + LINE * 2 + PAD * 2;
    const c = document.createElement("canvas");
    c.width = gridW + PAD * 2;
    c.height = H;
    const ctx = c.getContext("2d");
    ctx.fillStyle = "#15151c";
    ctx.fillRect(0, 0, c.width, c.height);
    ctx.font = "16px monospace";
    ctx.textBaseline = "top";
    let y = PAD;
    ctx.fillStyle = "#ffffff";
    for (const t of texts) { ctx.fillText(t, PAD, y); y += LINE; }
    y += PAD;
    if (played) {
      ctx.fillStyle = "#9ad06a";
      ctx.fillText("As played (the main level, drawn by the game)", PAD, y);
      y += LINE;
      ctx.drawImage(played, PAD, y, gridW, playedH);
      y += playedH + PAD;
    }
    for (const k of grids) {
      ctx.fillStyle = "#9ad06a";
      ctx.fillText(k === "rows" ? "Level" : k, PAD, y);
      y += LINE;
      const rows = lvl[k];
      ctx.fillStyle = "#5c7fa8";
      ctx.fillRect(PAD, y, Math.max(...rows.map((r) => [...r].length)) * T, rows.length * T);
      rows.forEach((row, ry) => [...row].forEach((ch, rx) => {
        if (ch !== ".") Art().drawTile(ctx, ch, PAD + rx * T, y + ry * T, T, 0, false);
      }));
      y += rows.length * T + PAD;
    }
    if (blocks.length) {
      ctx.fillStyle = "#9ad06a";
      ctx.fillText("The player's own blocks (4× size)", PAD, y);
      y += LINE;
      let x = PAD;
      for (const { k, b } of blocks) {
        const w = (b.w || 16) * 4, h = (b.h || 16) * 4;
        if (x + w > c.width - PAD) break;
        ctx.fillStyle = "#2a2a36";
        ctx.fillRect(x, y, w, h);
        Art().drawSprite(ctx, k, x, y, w, h);
        ctx.fillStyle = "#ffffff";
        ctx.fillText(String(b.name || "?").slice(0, 16), x, y + h + 4);
        ctx.fillText("acts like " + (b.base || "?"), x, y + h + 4 + LINE);
        x += Math.max(w, 170) + PAD;
      }
    }
    Art().giveBack();
    return c.toDataURL("image/png");
  };

  // ---------- 🛡 Moderator's review screen ----------
  // Not reachable from the game's menus: pickright2-backend's
  // scripts/review_levels.mjs opens it with levels straight from the
  // moderation queue ([{ id, title, creator, code, art }]), to look at and play.

  // pics: the pictures already drawn, kept for coming back from ▶ Play
  const showReview = async (items, pics) => {
    const g = G();
    Art().giveBack();
    if (!pics) {
      // drawing a picture uses the play screen, so draw them all before the list
      pics = [];
      for (const item of items) {
        try { pics.push(await sheet(item)); } catch (e) { pics.push(e); }
      }
    }
    g.clear("review");
    document.title = "Block Dash — Moderator review"; // easy to find among other windows
    const head = el("div", "row");
    head.appendChild(el("h1", null, "🛡 Levels to review"));
    g.root.appendChild(head);
    const p = el("div", "panel");
    p.appendChild(el("p", "hint", "Look at each picture, play it, then decide in Claude Code. Nothing here changes the queue."));
    g.root.appendChild(p);
    items.forEach((item, i) => {
      const card = el("div", "shop-item");
      const top = el("div", "row tight");
      const words = el("div");
      words.style.flex = "1";
      words.append(el("div", null, item.title || "Untitled"), el("div", "hint", `by ${item.creator} · ${item.id}`));
      const play = el("button", "green small", "▶ Play");
      play.onclick = async () => {
        let level;
        try { level = await open(item); } catch (e) { toast("Couldn't open that level: " + e.message); return; }
        g.showPlay(level, () => showReview(items, pics));
      };
      top.append(words, play);
      card.appendChild(top);
      const pic = el("img");
      pic.alt = "every grid, text and block in " + (item.title || "this level");
      pic.style.cssText = "display:block;max-width:100%;margin-top:8px;border-radius:6px;cursor:zoom-in";
      pic.onclick = () => { pic.style.maxWidth = pic.style.maxWidth ? "" : "100%"; }; // full size and back
      card.appendChild(pic);
      p.appendChild(card);
      if (pics[i] instanceof Error) card.appendChild(el("p", "hint", "Couldn't draw it: " + pics[i].message));
      else pic.src = pics[i];
    });
    if (!items.length) p.appendChild(el("p", "hint", "Nothing to review."));
  };

  window.BDShare = { on, galleryPanel, shareButton, showGallery, showShare };
  window.BDReview = { sheet, show: showReview };
})();
