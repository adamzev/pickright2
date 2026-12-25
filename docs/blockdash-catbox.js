// The Mystery Box tab, which turns into the Cat Box once you have a cat or
// kitten pet (his idea, 2026-12-24, from Minecraft: cats bring you a gift when
// you wake up). One box a day of each kind:
//   Mystery Box: a couple of coins.
//   Cat Box:     a new trail, a new look for your sword, or a character. Only looks: a
//                gift never makes you stronger. Never the same one twice.
// After a gift from your cat, you can play a level (like the Daily, but longer)
// to win another, or keep what you got. After two levels in a day, each one is
// longer and harder than the last (makeCatLevel in blockdash.js). You never lose a gift you have.
// Add a gift by adding it to TRAILS, SWORD_LOOKS or HEROES below.
//
// blockdash.js calls window.BDCatBox(BD) with what this needs from it.
window.BDCatBox = (BD) => {
  "use strict";
  const { Art, dayKey, el, loadBag, saveBag, loadPets, petBaseOf, PET_SOUND, SWORDS, showTab, toast, pickedHero, pickHero, playForGift } = BD;
  const KEY = "blockdash_catbox_v1"; // { mysteryDay, catDay, got: [keys], trail, sword,
  // askDay: the day it's asking if you want to play for another; won: { day, n } levels won; extra: a won gift to open }

  // ---- the gifts ----
  const TRAILS = [
    { key: "paws", name: "Paw prints" },
    { key: "yarn", name: "Yarn" },
    { key: "feathers", name: "Feathers" },
    { key: "phantom", name: "Phantom dust" },
    { key: "fire", name: "Fire" },
    { key: "ender", name: "Ender sparks" },
    { key: "redstone", name: "Redstone" },
    { key: "notes", name: "Music notes" },
    { key: "emerald", name: "Emerald dust" },
    { key: "catnip", name: "Catnip" },
  ];
  // blade(x, y, shiny): the colour of one pixel of the blade. shiny: a pixel
  // that's light in his own drawing of the sword.
  const NOTE_COLORS = ["#5fd35f", "#ffd54a", "#ff8a3d", "#ff5aa0", "#a86aff", "#4ab8ff"]; // the music notes' colours, on the Song sword too
  const SWORD_LOOKS = [
    { key: "calico", name: "Calico sword", blade: (x, y, shiny) => (shiny ? "#ffffff" : ["#ff9800", "#2a2a2e", "#fff3df"][Math.floor(x / 2) % 3]) },
    { key: "yarn", name: "Yarn sword", blade: (x, y, shiny) => (shiny ? "#ffd0e8" : (x + y) % 3 ? "#ff6aa8" : "#c23a78") },
    { key: "fish", name: "Fish sword", blade: (x, y, shiny) => (shiny ? "#e8fbff" : (x + 2 * y) % 4 < 2 ? "#5aa8d8" : "#9ad8f0") },
    { key: "phantom", name: "Phantom sword", blade: (x, y, shiny) => (shiny || (x * 3 + y) % 7 === 0 ? "#9cff5a" : (x + y) % 2 ? "#3f4f9c" : "#5868b8") },
    { key: "lava", name: "Lava sword", blade: (x, y, shiny) => (shiny ? "#ffe07a" : ["#ff8a1e", "#e04a10", "#ff8a1e", "#ffc23a"][(x * 3 + y) % 4]) },
    { key: "ender", name: "Ender sword", blade: (x, y, shiny) => (shiny || (x * 3 + y) % 5 === 0 ? "#e08aff" : (x + y) % 2 ? "#2a1440" : "#5a2a8a") },
    { key: "tnt", name: "TNT sword", blade: (x, y, shiny) => (shiny ? "#ffffff" : Math.floor((x - y + 16) / 3) % 2 ? "#e53a2a" : "#f4f0ea") },
    { key: "emerald", name: "Emerald sword", blade: (x, y, shiny) => (shiny ? "#d0ffe0" : (x + 2 * y) % 3 ? "#1fc45a" : "#0f8a3c") },
    { key: "song", name: "Song sword", blade: (x, y, shiny) => (shiny ? "#ffffff" : NOTE_COLORS[Math.floor((x - y + 16) / 2) % 6]) },
    // see-through in places, like wind
    { key: "air", name: "Air sword", blade: (x, y, shiny) => (shiny ? "#ffffff" : ["#ffffff", "rgba(190, 225, 255, 0.45)", "#cfe8ff", "rgba(190, 225, 255, 0.45)"][(x + 2 * y) % 4]) },
  ];
  // characters: key is the picture in blockdash-art.js.
  // warns: says "!" when danger is near (blockdash-play-draw.js)
  const HEROES = [
    { key: "playerMowMow", name: "Mow Mow", warns: true, about: "A calico cat who says ! when danger is nearby." },
  ];
  // a trail and a sword look that go together, put on with one press (his idea)
  const SETS = [
    { name: "Cat set", trail: "paws", sword: "calico" },
    { name: "Yarn set", trail: "yarn", sword: "yarn" },
    { name: "Phantom set", trail: "phantom", sword: "phantom" },
    { name: "Fire set", trail: "fire", sword: "lava" },
    { name: "Ender set", trail: "ender", sword: "ender" },
    { name: "Boom set", trail: "redstone", sword: "tnt" },
    { name: "Song set", trail: "notes", sword: "song" },
    { name: "Emerald set", trail: "emerald", sword: "emerald" },
    { name: "Fish set", trail: "catnip", sword: "fish" },
    { name: "Air set", trail: "feathers", sword: "air" },
  ];
  const GIFTS = [...TRAILS.map((g) => ({ ...g, id: "trail:" + g.key, kind: "trail" })),
    ...SWORD_LOOKS.map((g) => ({ ...g, id: "sword:" + g.key, kind: "sword" })),
    ...HEROES.map((g) => ({ ...g, id: "hero:" + g.key, kind: "hero" }))];

  // ---- what's saved ----
  const load = () => {
    let s = null;
    try { s = JSON.parse(localStorage.getItem(KEY)); } catch (e) { /* none yet */ }
    if (!s || typeof s !== "object") s = {};
    const got = Array.isArray(s.got) ? GIFTS.map((g) => g.id).filter((id) => s.got.includes(id)) : [];
    const has = (kind, key) => (got.includes(kind + ":" + key) ? key : null);
    return { mysteryDay: s.mysteryDay, catDay: s.catDay, askDay: s.askDay, won: s.won, extra: !!s.extra, got, trail: has("trail", s.trail), sword: has("sword", s.sword) };
  };
  const save = (s) => { try { localStorage.setItem(KEY, JSON.stringify(s)); return true; } catch (e) { return false; } };

  // your cat or kitten: the one that's following you, or any you own (cats
  // drawn in the Art Studio count too)
  const isCat = (k) => PET_SOUND[petBaseOf(k)] === "cat";
  const myCat = () => {
    const p = loadPets();
    return p.pick && isCat(p.pick) ? p.pick : p.owned.find(isCat) || null;
  };
  const label = () => (myCat() ? "Cat Box" : "Mystery Box");
  const ready = () => { const s = load(); return myCat() ? s.extra || s.catDay !== dayKey() : s.mysteryDay !== dayKey(); };

  // ---- characters: picked on the Me page like the others, or here ----
  const hasHero = (key) => load().got.includes("hero:" + key);
  const myHeroes = () => HEROES.filter((h) => hasHero(h.key)).map((h) => [h.key, h.name]);
  const heroWarns = (key) => HEROES.some((h) => h.key === key && h.warns);

  // ---- the level you can play for another gift ----
  const wonToday = (s) => (s.won && s.won.day === dayKey() ? +s.won.n || 0 : 0);
  // (what's saved can change while you play, in another tab: so look again)
  const play = () => {
    const n = wonToday(load());
    let done = false;
    playForGift(n, () => {
      if (done) return false; // one gift for each time you play it
      done = true;
      const now = load();
      if (!now.askDay) return false; // won already, or kept what they had
      now.askDay = null;
      now.extra = true;
      now.won = { day: dayKey(), n: n + 1 };
      return save(now);
    });
  };

  // ---- drawing ----
  const canvasOf = (w, h) => { const c = el("canvas"); c.width = w; c.height = h; c.getContext("2d").imageSmoothingEnabled = false; return c; };
  const rect = (c, x, y, w, h, col) => { c.fillStyle = col; c.fillRect(x, y, w, h); };

  // his own cardboard box, with a "?" on it, or with his kitten's ears and face
  const BOX = "\u01bc", BOX_OPEN = "\u01be";
  const boxPic = (cat, open) => {
    const small = canvasOf(24, 28), c = small.getContext("2d");
    if (open && cat) { // the cat pops out
      const sp = Art.SPRITES[cat];
      const w = sp.width || sp.naturalWidth, h = sp.height || sp.naturalHeight, k = Math.min(1, 16 / w, 14 / h);
      c.drawImage(sp, Math.round(12 - (w * k) / 2), Math.round(15 - h * k), Math.round(w * k), Math.round(h * k));
    }
    Art.drawSprite(c, open ? BOX_OPEN : BOX, 4, 12, 16, 16);
    if (open) return big(small);
    if (cat) {
      for (const x of [5, 15]) { rect(c, x + 1, 9, 2, 1, "#ff9800"); rect(c, x, 10, 4, 2, "#ff9800"); rect(c, x + 1, 11, 2, 1, "#a855e8"); }
      rect(c, 7, 17, 2, 3, "#000000"); rect(c, 15, 17, 2, 3, "#000000"); // eyes
      rect(c, 11, 21, 2, 1, "#a855e8"); // nose
      rect(c, 10, 22, 1, 1, "#6a4420"); rect(c, 13, 22, 1, 1, "#6a4420");
    } else {
      rect(c, 7, 14, 10, 12, "#6a4420"); // a dark label, with a blocky "?"
      [[10, 15, 4, 2], [9, 16, 2, 2], [13, 16, 2, 3], [11, 19, 3, 1], [11, 20, 2, 2], [11, 23, 2, 2]]
        .forEach(([x, y, w, h]) => rect(c, x, y, w, h, "#ffffff"));
    }
    return big(small);
  };
  const big = (small, k = 8) => {
    const c = canvasOf(small.width * k, small.height * k);
    c.getContext("2d").drawImage(small, 0, 0, c.width, c.height);
    return c;
  };

  // His drawing of the sword with a new blade. The blade is what's different
  // between his stone and iron swords: the handle is the same on both.
  const swordPic = (swordKey, look) => {
    const own = Art.getPixels(swordKey), a = Art.getPixels("swordStone"), b = Art.getPixels("swordIron");
    const L = SWORD_LOOKS.find((x) => x.key === look);
    const c = canvasOf(own.w, own.h), x2 = c.getContext("2d");
    const same = L && a.w === own.w && b.w === own.w && a.h === own.h && b.h === own.h;
    const light = (hex) => parseInt(hex.slice(1, 3), 16) + parseInt(hex.slice(3, 5), 16) + parseInt(hex.slice(5, 7), 16);
    const blade = same ? own.px.map((col, i) => !!col && a.px[i] !== b.px[i]) : [];
    const shades = own.px.filter((col, i) => blade[i]).map(light);
    const lo = Math.min(...shades), hi = Math.max(...shades);
    own.px.forEach((col, i) => {
      if (!col) return;
      const x = i % own.w, y = Math.floor(i / own.w);
      rect(x2, x, y, 1, 1, blade[i] ? L.blade(x, y, hi > lo && light(col) > (lo + hi) / 2) : col);
    });
    return c;
  };
  // the sword to draw in your hand, or null for the ordinary one
  const swordInHand = (swordKey) => {
    const look = load().sword;
    try { return look ? swordPic(swordKey, look) : null; } catch (e) { return null; }
  };

  // One spot of a trail. age: 0 (new) to 1 (gone); u: a pixel of the game's art.
  const PAINT = {
    paws: (c, x, y, u, age) => {
      c.globalAlpha = (1 - age) * 0.9;
      for (const dx of [-2, 0, 2]) rect(c, x + (dx - 0.5) * u, y - (dx ? 3 : 4) * u, u, u, "#ff9800");
      rect(c, x - 1.5 * u, y - 2 * u, 3 * u, 2 * u, "#ff9800");
    },
    yarn: (c, x, y, u, age, n) => {
      c.globalAlpha = 1 - age * age;
      rect(c, x - u, y + Math.round(Math.sin(n * 0.9) * 2) * u - 5 * u, 2 * u, 2 * u, n % 3 ? "#ff6aa8" : "#ffd0e8");
    },
    feathers: (c, x, y, u, age, n) => {
      c.globalAlpha = 1 - age;
      const fx = x + Math.round(Math.sin(n + age * 6) * 2) * u, fy = y - 9 * u + age * 8 * u;
      rect(c, fx - 2 * u, fy, 4 * u, u, "#ffffff"); rect(c, fx - u, fy - u, 3 * u, u, "#e6e6f0"); rect(c, fx + 2 * u, fy + u, u, u, "#b8b8c8");
    },
    phantom: (c, x, y, u, age, n) => {
      c.globalAlpha = 1 - age;
      const s = (n % 3 === 0 ? 2 : 1) * u;
      rect(c, x + ((n * 7) % 5 - 2) * u, y - ((n * 5) % 11) * u - age * 5 * u, s, s, ["#9cff5a", "#5868b8", "#7ee8ff"][n % 3]);
    },
    // flames that shrink and rise
    fire: (c, x, y, u, age, n) => {
      c.globalAlpha = 1 - age * age;
      const w = Math.max(1, Math.round(4 * (1 - age))) * u, up = age * 9 * u + (n % 3) * u;
      rect(c, x - w / 2, y - w - up, w, w, age < 0.3 ? "#ffe07a" : age < 0.6 ? "#ff8a1e" : "#e04a10");
    },
    // purple bits pulled in towards the path, like an enderman's
    ender: (c, x, y, u, age, n) => {
      c.globalAlpha = 1 - age;
      const s = (n % 2 ? 2 : 1) * u, out = (1 - age) * 5 * u;
      rect(c, x + ((n % 4) - 1.5) * out * 0.7, y - 6 * u + (((n * 3) % 5) - 2) * out * 0.6, s, s, ["#e08aff", "#a03ae0", "#5a2a8a"][n % 3]);
    },
    // a line of dust on the ground that flickers as it runs out of power
    redstone: (c, x, y, u, age, n) => {
      c.globalAlpha = 1 - age * age;
      rect(c, x - 1.5 * u, y - 2 * u, 3 * u, 2 * u, age < 0.5 ? "#ff2a1a" : "#8a1008");
      if (n % 3 === 0) rect(c, x - u, y - (4 + age * 5) * u, u, u, "#ff6a4a");
    },
    // little emeralds that twinkle and sink
    emerald: (c, x, y, u, age, n) => {
      c.globalAlpha = 1 - age * age;
      const ex = x + ((n * 5) % 7 - 3) * u, ey = y - (5 + (n * 4) % 9) * u + age * 4 * u;
      const col = Math.floor(age * 6 + n) % 3 ? "#1fc45a" : "#d0ffe0"; // twinkling
      rect(c, ex - u, ey - u, 3 * u, 3 * u, col); rect(c, ex, ey - 2 * u, u, 5 * u, col); rect(c, ex, ey, u, u, "#0f8a3c");
    },
    // catnip leaves tumbling about, with a pink flower now and then
    catnip: (c, x, y, u, age, n) => {
      c.globalAlpha = 1 - age;
      const lx = x + Math.round(Math.sin(n * 2 + age * 9) * 3) * u, ly = y - (3 + (n * 3) % 8) * u - age * 3 * u;
      if (n % 4 === 0) { rect(c, lx - u, ly, 3 * u, u, "#ff6aa8"); rect(c, lx, ly - u, u, 3 * u, "#ff6aa8"); rect(c, lx, ly, u, u, "#ffd54a"); return; }
      const f = n % 2 ? 1 : -1;
      rect(c, lx - u, ly, 3 * u, 2 * u, "#7ad86a"); rect(c, lx + f * u, ly - u, 2 * u, u, "#7ad86a"); rect(c, lx - f * 2 * u, ly + 2 * u, u, u, "#3f8a3a");
    },
    // note block notes, a new colour each time, floating up
    notes: (c, x, y, u, age, n) => {
      c.globalAlpha = 1 - age;
      const top = y - (13 + age * 8) * u, col = NOTE_COLORS[n % 6];
      rect(c, x, top, u, 6 * u, col); rect(c, x + u, top, 2 * u, 2 * u, col); rect(c, x - 2 * u, top + 5 * u, 3 * u, 2 * u, col);
    },
  };
  // blocks between spots, and seconds each lasts
  const STEPS = { paws: 0.8, yarn: 0.13, feathers: 0.9, phantom: 0.16, fire: 0.18, ender: 0.12, redstone: 0.2, notes: 1.1, emerald: 0.45, catnip: 0.4 };
  const LASTS = { paws: 1, yarn: 0.7, feathers: 0.9, phantom: 0.8, fire: 0.6, ender: 0.7, redstone: 0.9, notes: 1, emerald: 0.8, catnip: 0.9 };

  // The trail you picked, for one play: follow() each frame; null if none.
  const makeTrail = () => {
    const key = load().trail;
    if (!key) return null;
    let spots = [], n = 0, last = null;
    // x, feet: where you are, in blocks; now: the level's clock
    const follow = (x, feet, grounded, now) => {
      if (last && (now < last.now || Math.hypot(x - last.x, feet - last.feet) > 2)) { spots = []; last = null; } // a new try, or teleported
      spots = spots.filter((s) => now - s.t < LASTS[key]);
      if (!last) last = { x, feet, now, mark: { x, feet } };
      last = { x, feet, now, mark: last.mark };
      if ((key === "paws" || key === "redstone") && !grounded) return; // these lie on the ground
      const m = last.mark;
      if (Math.hypot(x - m.x, feet - m.feet) >= STEPS[key]) { spots.push({ x, feet, t: now, n: n++ }); last.mark = { x, feet }; }
    };
    const draw = (c, TS, camX, now) => {
      c.save();
      for (const s of spots) PAINT[key](c, (s.x - camX) * TS, s.feet * TS, TS / 16, Math.min(1, Math.max(0, (now - s.t) / LASTS[key])), s.n);
      c.restore();
    };
    return { follow, draw };
  };

  // ---- the page ----
  const giftPic = (g, k = 1) => {
    if (g.kind === "hero") { // sitting at the bottom of its square, a bit bigger than life
      const sp = Art.SPRITES[g.key], c = canvasOf(48 * k, 48 * k), x = c.getContext("2d");
      const w = sp.width || sp.naturalWidth || 16, h = sp.height || sp.naturalHeight || 21;
      x.drawImage(sp, (48 - 2 * w) / 2 * k, (48 - 2 * h) * k, 2 * w * k, 2 * h * k);
      return c;
    }
    if (g.kind === "sword") {
      const sw = SWORDS[loadBag().sword] || SWORDS[1];
      return big(swordPic(sw.key, g.key), 3 * k);
    }
    const c = canvasOf(80 * k, 48 * k), x = c.getContext("2d");
    x.scale(k, k);
    for (let i = 0, at = 6; at < 78; i++, at += Math.max(5, STEPS[g.key] * 26)) PAINT[g.key](x, at, 42, 2, 0.75 * (1 - at / 78), i);
    return c;
  };

  // a "?" for a gift that's still a surprise
  const mystery = () => {
    const q = canvasOf(48, 48), x = q.getContext("2d");
    [[18, 10, 12, 4], [14, 14, 4, 6], [30, 14, 4, 6], [26, 20, 4, 4], [22, 24, 4, 6], [22, 34, 4, 4]].forEach(([a, b, w, h]) => rect(x, a, b, w, h, "#6a6a80"));
    return q;
  };

  const show = (root) => {
    const s = load(), cat = myCat(), left = GIFTS.filter((g) => !s.got.includes(g.id));
    const panel = el("div", "panel cat-box");
    panel.appendChild(el("h2", null, label()));
    const stage = el("div", "cat-box-stage");
    stage.appendChild(boxPic(cat, !ready()));
    const words = el("p");
    const open = el("button", "green", cat ? "Open your cat's gift" : "Open the box");
    const say = (text) => { words.textContent = text; };
    if (ready()) say(cat ? "Your cat left you something!" : "What's inside?");
    else { say("You opened today's box. There's a new one tomorrow!"); open.disabled = true; }
    open.onclick = () => {
      if (!ready()) { show2(); return; } // opened in another tab
      open.disabled = true;
      stage.firstChild.classList.add("shake");
      setTimeout(() => {
        const now = load();
        const day = cat ? "catDay" : "mysteryDay";
        if (now[day] !== dayKey()) now[day] = dayKey();
        else if (cat && now.extra) now.extra = false; // the one you won
        else { show2(); return; }
        const more = GIFTS.filter((g) => !now.got.includes(g.id));
        const gift = cat && more.length ? more[Math.floor(Math.random() * more.length)] : null;
        if (gift) { now.got.push(gift.id); if (gift.kind !== "hero") now[gift.kind] = gift.key; } // you're wearing it right away
        now.askDay = cat && more.length > 1 ? dayKey() : null; // more to win? Then ask
        if (!save(now)) { toast("Couldn't save it, so the box stayed shut"); show2(); return; } // no saving here: no endless coins
        if (gift && gift.kind === "hero") pickHero(gift.key);
        let coins = 0;
        if (!gift) {
          coins = 2 + Math.floor(Math.random() * 4);
          const bag = loadBag();
          saveBag(Object.assign(bag, { coins: bag.coins + coins }));
        }
        if (cat) window.BDMusic.sfx("cat");
        if (panel.isConnected) show2(gift ? { pic: giftPic(gift, 3), text: gift.kind === "hero" ? `Your cat brought you a new character: ${gift.name}! ${gift.about} You're ${gift.name} now.`
          : `Your cat gave you: ${gift.name}! You're using it now.` }
          : { text: `You got ${coins} coins!` });
      }, 700);
    };
    // the page again, with what you just got
    const show2 = (got) => {
      if (!panel.isConnected) return;
      showTab("box");
      if (!got) return;
      const p = document.querySelector(".cat-box p"), st = document.querySelector(".cat-box-stage");
      if (p) p.textContent = got.text;
      if (st && got.pic) st.appendChild(got.pic);
    };
    panel.append(stage, words);
    const ask = cat && !ready() && left.length && s.askDay === dayKey();
    if (!ask) panel.appendChild(open);
    else {
      say("You opened your cat's gift.");
      panel.appendChild(el("p", "cat-box-ask", "Play a level to win another gift, or keep what you got?"));
      const row = el("div", "row cat-box-choice");
      const go = el("button", "green", "▶ Play for another gift");
      go.onclick = play;
      const keep = el("button", null, "Keep what I got");
      keep.onclick = () => { const now = load(); now.askDay = null; save(now); showTab("box"); };
      row.append(go, keep);
      panel.append(row, el("p", "hint", (wonToday(s) < 2 ? "It's like the Daily level, but longer." : "This one is longer and harder than your last one!") + " If you don't beat it, you still keep your gifts, and you can try again today."));
    }
    if (!cat) {
      panel.appendChild(el("p", "hint", "Get a cat pet and this turns into the Cat Box, with much better gifts: trails, and new looks for your sword!"));
      const shop = el("button", "small", "Get a cat in the Shop");
      shop.onclick = () => showTab("shop");
      panel.appendChild(shop);
    } else if (!left.length) panel.appendChild(el("p", "hint", "You have every gift! Now your cat brings you a few coins."));
    root.appendChild(panel);
    // only on this computer, never on the website: for trying the gifts out
    if (/^(localhost|127\.0\.0\.1)$/.test(location.hostname)) {
      const test = el("div", "row tight");
      const all = el("button", "small", "Get all the gifts");
      all.onclick = () => { const now = load(); now.got = GIFTS.map((g) => g.id); save(now); showTab("box"); };
      const again = el("button", "small", "Fill the box again");
      again.onclick = () => { const now = load(); now.catDay = now.mysteryDay = now.askDay = null; save(now); showTab("box"); };
      const none = el("button", "small", "Start over with no gifts");
      none.onclick = () => { save({}); showTab("box"); };
      test.append(el("span", "hint", "For testing (not on the website):"), all, again, none);
      panel.appendChild(test);
    }
    if (!cat && !s.got.length) return;

    const mine = el("div", "panel");
    mine.appendChild(el("h2", null, `Your gifts (${s.got.length} of ${GIFTS.length})`));
    // sets first: the quick way to dress up. One you have half of shows what's missing.
    mine.appendChild(el("h3", null, "Sets"));
    const sets = el("div", "row");
    for (const set of SETS) {
      const parts = ["trail", "sword"].map((kind) => GIFTS.find((g) => g.id === kind + ":" + set[kind]));
      const have = parts.filter((g) => s.got.includes(g.id)), full = have.length === 2;
      const on = s.trail === set.trail && s.sword === set.sword;
      const card = el("div", "pal-item gift-set" + (on ? " sel" : ""));
      const pics = el("div", "gift-set-pics");
      for (const g of parts) pics.appendChild(s.got.includes(g.id) ? giftPic(g) : mystery());
      const b = el("button", "small" + (full && !on ? " green" : ""), on ? "Take off" : full ? "Put on set" : `${have.length} of 2`);
      b.disabled = !full;
      if (!full) b.title = "Your cat hasn't brought you all of this set yet";
      b.onclick = () => { const now = load(); now.trail = on ? null : set.trail; now.sword = on ? null : set.sword; save(now); showTab("box"); };
      card.append(pics, el("div", "lbl", have.length ? set.name : "???"), b);
      sets.appendChild(card);
    }
    mine.appendChild(sets);
    for (const [kind, title] of [["hero", "Characters"], ["trail", "Trails"], ["sword", "Sword looks"]]) {
      mine.appendChild(el("h3", null, title));
      const row = el("div", "row");
      const card = (name, pic, on, pick) => {
        const item = el("button", "pal-item gift" + (on ? " sel" : ""));
        item.append(pic, el("div", "lbl", name));
        if (pick) item.onclick = pick;
        else { item.disabled = true; item.title = "Your cat hasn't brought you this one yet"; }
        row.appendChild(item);
      };
      const wear = (key) => () => {
        if (kind === "hero") pickHero(key);
        else { const now = load(); now[kind] = key; save(now); }
        showTab("box");
      };
      const worn = kind === "hero" ? pickedHero() : s[kind];
      if (kind === "hero") card("Usual", giftPic({ kind, key: "player" }), !worn, wear(null));
      else card("None", canvasOf(48, 48), !worn, wear(null));
      for (const g of GIFTS.filter((x) => x.kind === kind)) {
        if (s.got.includes(g.id)) card(g.name, giftPic(g), worn === g.key, wear(g.key));
        else {
          card("???", mystery(), false, null);
        }
      }
      mine.appendChild(row);
    }
    mine.appendChild(el("p", "hint", "Your sword's look shows when you fight a boss. Looks don't make you stronger."));
    root.appendChild(mine);
  };

  return { label, ready, show, makeTrail, swordInHand, hasHero, myHeroes, heroWarns };
};
