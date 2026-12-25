// Stories: a little movie between one group of levels and the next (his idea,
// 2026-12-25). Each belongs to the level it plays before, by its statId, and
// plays by itself the first time you go into that level. The Play page has a
// button to watch it again.
//
// Before level 6, his story: you come home from your adventure, walk in and sort your
// loot, you see a glitchy wall, you're curious and touch it, it gets bigger,
// flies out, BOOM, and a sonic wave flings you onto a mushroom island.
window.BDStory = (() => {
  "use strict";
  const KEY = "blockdash_stories_seen";
  const W = 960, H = 480, TS = 40, GROUND = 400;
  const COLORS = ["#ff2bd6", "#21e6ff", "#111111", "#ffffff", "#7b2bff"]; // the glitch's
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const part = (t, a, b) => clamp((t - a) / (b - a), 0, 1); // how far from a to b, 0 to 1
  const seen = () => { try { return JSON.parse(localStorage.getItem(KEY)) || []; } catch (e) { return []; } };
  const see = (id) => { try { localStorage.setItem(KEY, JSON.stringify([...new Set([...seen(), id])])); } catch (e) { /* not saved */ } };
  // the same "random" number each time for the same n, 0 to 1
  const rnd = (n) => { const v = Math.sin(n * 127.1 + 311.7) * 43758.5453; return v - Math.floor(v); };

  // a block of glitch: squares in its colours, changing a few times a second
  // (slowly, and only some of them, so a big one doesn't flash)
  const glitch = (ctx, x, y, w, h, cell, t) => {
    const beat = window.BDEffects.calm() ? 0 : Math.floor(t * 3);
    for (let j = 0; j * cell < h; j++) {
      for (let i = 0; i * cell < w; i++) {
        const n = i * 31 + j * 57, turn = beat % 6 === n % 6 ? beat : 0;
        ctx.fillStyle = COLORS[Math.floor(rnd(n + turn) * COLORS.length)];
        ctx.fillRect(Math.round(x + i * cell), Math.round(y + j * cell), Math.ceil(Math.min(cell, w - i * cell)), Math.ceil(Math.min(cell, h - j * cell)));
      }
    }
  };

  // ---- before level 6 ----
  const HOUSE = { x0: 3, x1: 16, top: 4 }; // in blocks; the ground is row 10
  const LOOT = ["d", "$", "+", "9", "d", "o"];
  const T = { sorted: 4.2, look: 5.2, walk: 7, touch: 7.8, big: 10.6, out: 11.6, boom: 12.6, hit: 13.3, land: 16.4, end: 19 };
  const INTRO = 3.4; // before all that: you walk in with your loot
  const CHEST = 6 * TS, SORTING = 8 * TS, WALL = HOUSE.x1 * TS;
  const WORDS = [[-3, -0.4, "Home at last!"], [0.2, 4, "Time to sort your loot."], [4.4, 7, "Huh? What's wrong with that wall?"], [7.4, 8.6, "You touch it..."],
    [8.7, 10.8, "It's getting bigger!"], [T.boom, T.boom + 1.2, "BOOM!", true], [T.land + 0.8, 18.7, "A mushroom island?!"]]
    .map(([a, b, say, quiet]) => [a + INTRO, b + INTRO, say, quiet]); // quiet: not read out (the boom says it)
  const SOUNDS = [[-2.25, "door"], [-0.1, "drop"], [T.boom + 0.8, "thud"], [T.sorted, "crackle"], [T.touch, "crackle"], [9.2, "crackle"], [10.2, "crackle"], [T.boom, "boom"], [T.land, "thud"],
    ...LOOT.map((_, i) => [0.95 + i * 0.5, "drop"])].map(([at, kind]) => [at + INTRO, kind]);

  // the mushroom island, sliding in under you: hills at both ends, sea around it
  const HILLS = [2, 2, 1, 2, 2, 1, 1, 0, 0, 0, 0, 0, 0, 0, 0, 1, 1, 2, 3, 3, 2, 1, 0]; // how high each block of it is (the left end and the door are his, 2026-12-25)
  const SHROOMS = [[2.1, 12], [5.2, 6], [7.6, 4], [13.4, 7], [16.3, 15], [20.1, 8]]; // where, and how big
  let over = null; // drawn here first, so all of it can fade in together
  // a block of the island: his Mycelium, or dirt if there's a block on it
  const LAND = "~", MYCELIUM = "\ue003";
  const islandAt = (x, y) => (x < HILLS.length && y >= 10 - HILLS[x] ? [LAND, x === 5 && y === 10 ? "\u0180" : ""] : ["", ""]);
  // his house, built in the movie editor (2026-12-25)
  const HOME = [
    "........................",
    ".....rrrrrrrrrr.........",
    "....rrrrrrrrrrrr........",
    "...rrrrrrrrrrrrrr.......",
    "..rrrrrrrrrrrrrrrr......",
    "...lwwwwwwwwwwwwl.......",
    "...lwwioiwwioiwwl.......",
    "...lwwwwwwwwwwwwl.......",
    "...wwwwwwwwwwwwwl.......",
    "...dwwwwwwwctttcl.......",
  ];
  const PLANK = "\u0194";
  const HOME_KEY = { ".": ["", ""], s: ["s", ""], r: ["\u0213", ""], l: ["\u0204", ""], w: [PLANK, ""], t: ["\u01d4", ""], // roof, logs, wall, table
    i: [PLANK, "\u0196"], o: [PLANK, "\u0195"], c: [PLANK, "\u0219"], d: [PLANK, "\u0180"] }; // torch, window, chair, the way in
  const homeAt = (x, y) => {
    if (y >= 10) return [y === 10 ? "g" : "dirt", ""];
    return HOME_KEY[HOME[y][x]];
  };
  // What's in a square: [the block, what's on top of it]. Squares changed in the
  // editor (his idea) are in edits, by "x,y"
  const cellAt = (at, edits, x, y) => (edits && edits[x + "," + y]) || at(x, y);
  const COLS = W / TS, ROWS = H / TS;
  // a block in its square; a door stands in its bottom one, two blocks tall
  const put = (ctx, { Art, tall }, k, x, y, t) => {
    if (tall(k)) Art.drawSprite(ctx, k, x, y - TS, TS, TS * 2);
    else Art.drawTile(ctx, k, x, y, TS, t, false);
  };

  const island = (ctx, t, opts, bg, edits) => {
    const { Art } = opts;
    const p = 1 - part(t, T.hit + 0.3, 15.8), off = p * p * W;
    Art.drawBackground(ctx, bg, W, H, 900 + off * 0.8, TS, t, null);
    ctx.fillStyle = "#4a78c8"; ctx.fillRect(0, GROUND + 24, W, H - GROUND);
    ctx.fillStyle = "#7fa6e6"; // ripples
    for (let i = 0; i < 14; i++) ctx.fillRect((i * 83 + Math.floor(t * 2) * 8) % W, GROUND + 30 + (i % 3) * 14, 28, 4);
    const topAt = (x) => GROUND - (HILLS[Math.floor(x)] || 0) * TS;
    for (const [x, u] of SHROOMS) { // blocky mushrooms
      const mx = Math.round(x * TS - off - u * 4), y = topAt(x);
      ctx.fillStyle = "#e9dcc6"; ctx.fillRect(mx + u * 3, y - u * 6, u * 2, u * 6 + 4);
      ctx.fillStyle = "#c8342c"; ctx.fillRect(mx, y - u * 9, u * 8, u * 3); ctx.fillRect(mx + u, y - u * 10, u * 6, u);
      ctx.fillStyle = "#ffffff"; ctx.fillRect(mx + u, y - u * 9, u, u); ctx.fillRect(mx + u * 4, y - u * 8, u * 2, u);
    }
    for (let y = 0; y < ROWS; y++) {
      for (let k = 0; k < COLS; k++) {
        const x = Math.round(k * TS - off);
        for (const b of cellAt(islandAt, edits, k, y)) {
          if (!b) continue;
          const open = b === LAND && !(y && cellAt(islandAt, edits, k, y - 1)[0]);
          put(ctx, opts, b !== LAND ? b : open ? MYCELIUM : "dirt", x, y * TS, t);
        }
      }
    }
    // bits of the glitch came too
    for (let i = 0; i < 7; i++) glitch(ctx, 120 + i * 118 - off * 0.5, 50 + rnd(i) * 130 + Math.sin(t * 1.5 + i) * 6, 16, 16, 8, t + i);
  };

  // a door, open this much (0 to 1), the way each kind opens in the game
  const drawDoor = (ctx, Art, k, x, y, open) => {
    const kind = Art.baseOf(k) || k, top = y - TS;
    if (kind === "\u01a0") { Art.drawSprite(ctx, open > 0.5 ? "\u01a1" : k, x, top, TS, TS * 2); return; }
    ctx.save();
    if (kind === "\u0184" && open) { // it splits: the top half goes up, the bottom half down
      for (const [half, by] of [[0, -open], [1, open]]) {
        ctx.save();
        ctx.beginPath(); ctx.rect(x, top + half * TS, TS, TS); ctx.clip();
        Art.drawSprite(ctx, k, x, top + by * TS * 0.85, TS, TS * 2);
        ctx.restore();
      }
    } else {
      ctx.globalAlpha *= 1 - 0.25 * open;
      Art.drawSprite(ctx, k, x, top, TS * (1 - 0.82 * open), TS * 2);
    }
    ctx.restore();
  };
  const FRONT = (t) => W + 160 - part(t, T.boom, 13.9) * (W + 500) * 1.1; // where the sonic wave is

  const glitchStory = (ctx, real, opts) => {
    const { Art, look, bgs, blocks, tall } = opts, t = real - INTRO;
    // where you are until the wave gets you: in through the door, over to the wall, then backing away
    const youX = t < 0 ? -40 + (SORTING + 40) * part(t, -INTRO + 0.4, -0.6)
      : SORTING + (WALL - 24 - SORTING) * part(t, T.look, T.walk) - part(t, 8.6, 10) * 70;
    const calm = window.BDEffects.calm();
    const tile = (k, x, y, s = TS) => Art.drawTile(ctx, k, x, y, s, t, false);
    const player = (x, y, rot = 0, left = false) => {
      ctx.save();
      ctx.translate(Math.round(x), Math.round(y));
      if (left) ctx.scale(-1, 1);
      Art.drawPlayer(ctx, -TS * 0.35 * 1.3, -TS * 0.9 * 1.3, TS * 0.7 * 1.3, TS * 0.9 * 1.3, rot, look);
      ctx.restore();
    };
    ctx.save();
    const rumble = t > T.touch && t < T.out ? part(t, T.touch, T.big) * 3 : t > T.boom && t < T.boom + 1 ? 9 * (1 - part(t, T.boom, T.boom + 1)) : 0;
    if (rumble && !calm) ctx.translate(Math.round(Math.sin(t * 41) * rumble), Math.round(Math.cos(t * 37) * rumble));

    if (t < T.hit + 2) {
      // home. When the wave hits, it all slides away behind you
      const slide = part(t, T.hit, T.hit + 1.6) ** 1.6 * W * 1.6;
      Art.drawBackground(ctx, bgs.home, W, H, -slide, TS, t, null);
      ctx.save();
      ctx.translate(Math.round(slide), 0);
      for (let x = -42; x < 0; x++) { tile("g", x * TS, GROUND); tile("dirt", x * TS, GROUND + TS); }
      const hole = t >= T.big; // the glitch took the wall with it
      const flying = []; // doors
      for (let y = 0; y < ROWS; y++) {
        for (let x = 0; x < COLS; x++) {
          if (x === HOUSE.x1 && y >= 7 && y < 10 && hole) continue;
          for (const b of cellAt(homeAt, blocks.home, x, y)) {
            if (!b) continue;
            if (!tall(b)) { put(ctx, opts, b, x * TS, y * TS, t); continue; }
            // doors open as you walk through, and the wave blasts them off
            const mid = x * TS + TS / 2;
            if (t > T.boom && FRONT(t) < mid) { flying.push([b, x, y]); continue; }
            const walking = t < -0.2 || (t > T.look && t < T.walk);
            drawDoor(ctx, Art, b, x * TS, y * TS, walking && y === 9 ? clamp((85 - Math.abs(youX - mid)) / 35, 0, 1) : 0);
          }
        }
      }
      tile(t > -0.3 && t < T.sorted ? "\u01e5" : "\u01e4", CHEST, 9 * TS);
      // the loot hops from beside you into the chest, one at a time
      LOOT.forEach((k, i) => {
        const p = part(t, 0.5 + i * 0.5, 0.95 + i * 0.5);
        if (p >= 1) return;
        const x0 = SORTING + 26 + (i % 3) * 22, y0 = GROUND - 26 - Math.floor(i / 3) * 18;
        const down = part(t, -0.55, -0.1); // carried in a pile over your head, then put down
        if (down < 1) {
          const cx = youX - 34 + (i % 3) * 22, cy = GROUND - 84 - Math.floor(i / 3) * 20 - Math.abs(Math.sin(t * 11 - 0.4)) * 6;
          tile(k, cx + (x0 - cx) * down, cy + (y0 - cy) * down, 26);
          return;
        }
        tile(k, x0 + (CHEST + 7 - x0) * p, y0 + (GROUND - 30 - y0) * p - Math.sin(p * Math.PI) * 70, 26);
      });
      for (const [k, x, y] of flying) {
        // when the wave got here, and how long ago that was
        const hit = T.boom + (13.9 - T.boom) * (W + 160 - (x + 0.5) * TS) / ((W + 500) * 1.1), ago = t - hit;
        ctx.save();
        ctx.translate(Math.round((x + 0.5) * TS - ago * 900), Math.round(y * TS - Math.sin(Math.min(1, ago / 0.9) * Math.PI) * 150));
        ctx.rotate(-ago * (calm ? 3 : 9));
        Art.drawSprite(ctx, k, -TS / 2, -TS, TS, TS * 2);
        ctx.restore();
      }
      // the glitchy wall: small, then bigger and bigger, then it flies out
      if (t > 3 && t < T.out + 0.3) {
        const grow = part(t, T.touch, T.big), fly = part(t, T.big, T.out) ** 2;
        const s = TS * (1 + grow * 3.6), tall = TS * (3 + grow * 2.8);
        glitch(ctx, WALL - (s - TS) * 0.35 + fly * W * 0.7, GROUND - tall - fly * H * 0.9, s, tall, 8 + Math.floor(grow * 2) * 4, t);
      }
      ctx.restore();
    }

    // the sky slowly turns into the mushroom one as you fly (his ask)
    const there = part(t, T.hit + 0.3, T.hit + 2);
    if (there) {
      if (!over) { over = document.createElement("canvas"); over.width = W; over.height = H; }
      const o = over.getContext("2d");
      o.imageSmoothingEnabled = false;
      island(o, t, opts, bgs.island, blocks.island);
      ctx.globalAlpha = there;
      ctx.drawImage(over, 0, 0);
      ctx.globalAlpha = 1;
    }

    // you
    if (t < T.hit) {
      const x = youX;
      const walking = (t > -INTRO + 0.4 && t < -0.6) || (t > T.look && t < T.walk) || (t > 8.6 && t < 10);
      player(x, GROUND - (walking ? Math.abs(Math.sin(t * 11)) * 5 : 0), 0, t > 0 && t < T.sorted);
      if (t > T.sorted && t < T.look) { // !
        ctx.fillStyle = "#ffd54a"; ctx.fillRect(x - 4, GROUND - 92, 8, 20); ctx.fillRect(x - 4, GROUND - 67, 8, 8);
      }
    } else if (t < T.land) {
      const p = part(t, T.hit, T.land), x0 = WALL - 94;
      player(x0 + (W * 0.44 - x0) * p, GROUND - 20 * (1 - p) - Math.sin(p * Math.PI) * 250, -p * Math.PI * (calm ? 2 : 6));
    } else {
      const lying = t < T.land + 1, bump = part(t, T.land, T.land + 0.5);
      if (lying) player(W * 0.44, GROUND + 12 - Math.sin(bump * Math.PI) * 26, -Math.PI / 2);
      else player(W * 0.44, GROUND, 0, Math.floor((t - T.land) / 0.7) % 2 === 1); // looking round
      for (let i = 0; i < 10; i++) { // dust
        const d = part(t, T.land, T.land + 0.7);
        if (d >= 1) break;
        ctx.fillStyle = "#cbb9cf";
        ctx.fillRect(W * 0.44 + (i - 4.5) * 14 * (0.4 + d), GROUND - 8 - rnd(i) * 40 * d, 8, 8);
      }
    }

    // the sonic wave: tall blocky lines rushing in from far away
    if (t > T.boom && t < 14) {
      const front = FRONT(t);
      for (let k = 0; k < 4; k++) {
        for (let y = 0; y < H; y += 20) {
          const bend = Math.round(((y - H / 2) / 60) ** 2 / 2) * 8; // bent like a bow
          ctx.fillStyle = `rgba(${k % 2 ? "33, 230, 255" : "255, 255, 255"}, ${0.7 - k * 0.15})`;
          ctx.fillRect(Math.round(front) + k * 44 + bend, y, 14 - k * 2, 20);
        }
      }
    }
    ctx.restore();
    // one soft flash with the boom
    if (!calm && t > T.boom && t < T.boom + 0.7) { ctx.fillStyle = `rgba(255, 255, 255, ${0.45 * (1 - part(t, T.boom, T.boom + 0.7))})`; ctx.fillRect(0, 0, W, H); }
  };

  // parts: where its background can be changed: [name, label, usual background, the moment the editor shows, its usual blocks]
  const STORIES = { "mooshroom-glitch": { draw: glitchStory, end: T.end + INTRO, words: WORDS, sounds: SOUNDS,
    parts: [["home", "🏠 Home", "overworld", INTRO + 0.2, homeAt], ["island", "🍄 Island", "mooshroom", INTRO + 17.8, islandAt]] } };

  // What's changed in the movie editor (his idea), in this browser: the
  // backgrounds, and the blocks as { [story]: { [part]: { "x,y": [block, on top] } } }
  const BLOCK_KEY = "blockdash_story_blocks";
  const blocksOf = (id) => { try { return (JSON.parse(localStorage.getItem(BLOCK_KEY)) || {})[id] || {}; } catch (e) { return {}; } };
  const BG_KEY = "blockdash_story_bgs";
  const picked = () => { try { return JSON.parse(localStorage.getItem(BG_KEY)) || {}; } catch (e) { return {}; } };
  // every background there is: the game's, then the ones painted in the Art Studio
  const allBgs = (Art) => [...Art.BACKGROUNDS, ...Art.customBlocks().filter((b) => b.base === Art.BG_BASE)];
  const bgsOf = (id, Art) => {
    const mine = picked()[id] || {}, there = allBgs(Art).map((b) => b.key);
    return Object.fromEntries(STORIES[id].parts.map(([k, , usual]) => [k, there.includes(mine[k]) ? mine[k] : usual]));
  };

  // The editor, one part of the movie at a time: its background, and its blocks
  // (pick one, then tap or drag on the picture). It all saves itself.
  // opts.blocks: [{ key, label, solid }] to pick from.
  // onPlay: watch the movie; onClose: back to the menu
  const edit = (id, opts, onPlay, onClose) => {
    const story = STORIES[id], { Art } = opts, ERASE = "";
    const make = (tag, cls, text) => { const n = document.createElement(tag); if (cls) n.className = cls; if (text) n.textContent = text; return n; };
    const page = make("div", "story story-edit");
    page.setAttribute("role", "dialog");
    page.setAttribute("aria-label", "Edit the movie");
    const c = make("canvas");
    c.width = W; c.height = H;
    const ctx = c.getContext("2d");
    let now = story.parts[0], block = opts.blocks[0].key, past = [];
    const show = () => {
      ctx.imageSmoothingEnabled = false;
      story.draw(ctx, now[3], { ...opts, bgs: bgsOf(id, Art), blocks: blocksOf(id) });
    };
    const write = (key, mine) => {
      let all = {};
      try { all = JSON.parse(localStorage.getItem(key)) || {}; } catch (e) { /* start again */ }
      all[id] = mine;
      try { localStorage.setItem(key, JSON.stringify(all)); } catch (e) { /* not saved */ }
    };
    const both = () => JSON.stringify([picked()[id] || {}, blocksOf(id)]);
    const remember = () => { past.push(both()); if (past.length > 60) past.shift(); };

    // which part, and its background
    const top = make("div", "story-picks"), tabs = [];
    for (const p of story.parts) {
      const b = make("button", "small", p[1]);
      b.onclick = () => { now = p; refresh(); };
      tabs.push([p, b]);
      top.appendChild(b);
    }
    const bgBox = make("label", null, "Background:"), bgs = make("select");
    for (const b of allBgs(Art)) { const o = make("option", null, b.label); o.value = b.key; bgs.appendChild(o); }
    bgs.onchange = () => { remember(); write(BG_KEY, { ...bgsOf(id, Art), [now[0]]: bgs.value }); refresh(); };
    bgBox.appendChild(bgs);
    top.appendChild(bgBox);

    // the blocks
    const strip = make("div", "story-blocks"), tiles = [];
    for (const { key: k, label } of [{ key: ERASE, label: "Eraser" }, ...opts.blocks]) {
      const b = make("button"), pic = make("canvas");
      pic.width = pic.height = 32;
      if (k) Art.drawTile(pic.getContext("2d"), k, 0, 0, 32, 0, false); else Art.drawEraser(pic.getContext("2d"), 0, 0, 32);
      b.title = label;
      b.setAttribute("aria-label", label);
      b.onclick = () => { block = k; refresh(); };
      b.appendChild(pic);
      tiles.push([k, b]);
      strip.appendChild(b);
    }
    const refresh = () => {
      for (const [p, b] of tabs) b.classList.toggle("green", p === now);
      for (const [k, b] of tiles) b.classList.toggle("sel", k === block);
      bgs.value = bgsOf(id, Art)[now[0]];
      undo.disabled = !past.length;
      show();
    };

    // draw on the picture: see-through blocks go on top of what's there, the
    // eraser takes off the top one first
    let stroke = null;
    const paint = (e) => {
      const r = c.getBoundingClientRect();
      const x = Math.floor((e.clientX - r.left) / r.width * COLS);
      let y = Math.floor((e.clientY - r.top) / r.height * ROWS);
      // rubbing out the top half of a door takes the door
      const foot = block === ERASE && y + 1 < ROWS && cellAt(now[4], blocksOf(id)[now[0]], x, y + 1)[1];
      if (foot && opts.tall(foot)) y++;
      if (x < 0 || y < 0 || x >= COLS || y >= ROWS || stroke.has(x + "," + y)) return;
      stroke.add(x + "," + y);
      const mine = blocksOf(id), edits = { ...mine[now[0]] }, [under, on] = cellAt(now[4], edits, x, y);
      const solid = (opts.blocks.find((b) => b.key === block) || {}).solid;
      edits[x + "," + y] = block === ERASE ? [on ? under : "", ""] : solid ? [block, ""] : [under, block];
      write(BLOCK_KEY, { ...mine, [now[0]]: edits });
      refresh();
    };
    c.addEventListener("pointerdown", (e) => { e.preventDefault(); remember(); stroke = new Set(); c.setPointerCapture(e.pointerId); paint(e); });
    c.addEventListener("pointermove", (e) => { if (stroke) paint(e); });
    for (const n of ["pointerup", "pointercancel"]) c.addEventListener(n, () => { stroke = null; });

    const row = make("div", "story-picks");
    const close = (then) => { window.removeEventListener("keydown", key, true); page.remove(); then(); };
    const key = (e) => { if (e.key === "Escape") { e.stopPropagation(); close(onClose); } };
    window.addEventListener("keydown", key, true);
    const play = make("button", "green small", "▶ Play the movie"), undo = make("button", "small", "↶ Undo"),
      usual = make("button", "small", "Start this part over"), back = make("button", "small", "← Back");
    play.onclick = () => close(onPlay);
    undo.onclick = () => {
      const [b, k] = JSON.parse(past.pop());
      write(BG_KEY, b); write(BLOCK_KEY, k);
      refresh();
    };
    usual.onclick = () => { // (Undo brings it back)
      remember();
      write(BG_KEY, { ...picked()[id], [now[0]]: undefined });
      write(BLOCK_KEY, { ...blocksOf(id), [now[0]]: undefined });
      refresh();
    };
    back.onclick = () => close(onClose);
    // take a movie from one window to another, as words to copy and paste
    const copy = make("button", "small", "📋 Copy my movie"), paste = make("button", "small", "📥 Paste a movie");
    copy.onclick = async () => {
      const words = "MOVIE" + both();
      try {
        await navigator.clipboard.writeText(words);
        copy.textContent = "✓ Copied!";
        setTimeout(() => { copy.textContent = "📋 Copy my movie"; }, 2500);
      } catch (e) { prompt("Press Ctrl + C to copy this:", words); }
    };
    paste.onclick = () => {
      const words = prompt("Press Ctrl + V to paste your movie here, then OK:");
      if (!words) return;
      try {
        const [b, k] = JSON.parse(words.trim().replace(/^MOVIE/, "")), bg = {}, bl = {};
        for (const [p] of story.parts) { // only what belongs in a movie
          if (b && typeof b[p] === "string") bg[p] = b[p];
          if (k && k[p]) bl[p] = Object.fromEntries(Object.entries(k[p]).filter(([at, v]) => /^\d+,\d+$/.test(at) && Array.isArray(v) && v.length === 2 && v.every((x) => typeof x === "string")));
        }
        remember();
        write(BG_KEY, bg); write(BLOCK_KEY, bl);
        refresh();
      } catch (e) { alert("That isn't a movie. Press Copy my movie in the other window first."); }
    };
    row.append(play, undo, usual, copy, paste, back);
    page.append(top, c, strip, row);
    document.body.appendChild(page);
    refresh();
  };

  // A voice reads the words (his idea): the computer's own, so nothing is sent anywhere
  const synth = window.speechSynthesis;
  if (synth) synth.getVoices(); // (the list takes a moment to arrive the first time)
  const hush = () => { if (synth) synth.cancel(); };
  const speak = (words) => {
    if (!synth || window.BDMusic.muted) return;
    // a higher voice if there is one: the usual one was too deep (he said)
    const HIGH = /zira|jenny|aria|ana\b|samantha|karen|moira|tessa|hazel|susan|female/i;
    const own = synth.getVoices().filter((v) => v.localService && /^en/i.test(v.lang));
    const voice = own.find((v) => HIGH.test(v.name)) || own.find((v) => /^en[-_]US/i.test(v.lang)) || own[0];
    if (!voice) return; // only ever a voice that's on this device
    const u = new SpeechSynthesisUtterance(words.replace(/\.\.\./g, "."));
    u.voice = voice; u.lang = voice.lang; u.rate = 1.05; u.pitch = 1.5;
    synth.speak(u);
  };

  // Play a level's story, then done(). opts: Art, look (the player's picture)
  const play = (id, opts, done) => {
    const story = STORIES[id];
    if (!story) { done(); return; }
    const page = document.createElement("div");
    page.className = "story";
    page.setAttribute("role", "dialog");
    page.setAttribute("aria-label", "Story");
    const c = document.createElement("canvas");
    c.width = W; c.height = H;
    const words = document.createElement("p");
    const skip = document.createElement("button");
    skip.className = "small";
    skip.textContent = "Skip";
    window.BDMusic.level("off"); // no song over the movie, so its own sounds stand out
    // the game starts with its sound off, and the movie covers the speaker that turns it on
    const sound = document.createElement("button");
    sound.className = "small sound";
    const showSound = () => { sound.textContent = window.BDMusic.muted ? "🔇 Turn sound on" : "🔊 Sound is on"; };
    sound.onclick = () => { window.BDMusic.mute(!window.BDMusic.muted); showSound(); sound.blur(); hush(); if (line && !line[3]) speak(line[2]); };
    showSound();
    page.append(c, words, sound, skip);
    document.body.appendChild(page);
    const ctx = c.getContext("2d");
    opts = { ...opts, bgs: bgsOf(id, opts.Art), blocks: blocksOf(id) };
    let line = null; // what's being said
    let t = 0, last = 0, over = false, next = 0;
    const sounds = story.sounds.slice().sort((a, b) => a[0] - b[0]);
    const finish = () => {
      if (over) return;
      over = true;
      window.removeEventListener("keydown", key, true);
      page.remove();
      hush();
      window.BDMusic.level(null);
      see(id);
      done();
    };
    // the keys are the movie's until it's over. Only Esc skips: you may still
    // be pressing Space from the level you just won
    const key = (e) => {
      if (e.key === "Tab" || ([skip, sound].includes(document.activeElement) && (e.key === "Enter" || e.key === " "))) return;
      e.stopPropagation();
      if ([" ", "ArrowUp", "ArrowDown", "Escape"].includes(e.key)) e.preventDefault();
      if (e.key === "Escape") finish();
    };
    window.addEventListener("keydown", key, true);
    skip.onclick = finish;
    const frame = (now) => {
      if (over) return;
      t += last ? Math.min(0.1, (now - last) / 1000) : 0;
      last = now;
      if (t >= story.end) { finish(); return; }
      while (next < sounds.length && t >= sounds[next][0]) window.BDMusic.sfx(sounds[next++][1]);
      ctx.imageSmoothingEnabled = false;
      story.draw(ctx, t, opts);
      const dark = Math.max(1 - part(t, 0, 0.6), part(t, story.end - 0.7, story.end - 0.1));
      if (dark) { ctx.fillStyle = `rgba(0, 0, 0, ${dark})`; ctx.fillRect(0, 0, W, H); }
      const say = story.words.find(([a, b]) => t >= a && t < b);
      if (say !== line) {
        line = say;
        words.textContent = say ? say[2] : "";
        if (say && !say[3]) speak(say[2]);
      }
      requestAnimationFrame(frame);
    };
    requestAnimationFrame(frame);
  };

  return { has: (id) => !!STORIES[id], seen: (id) => seen().includes(id), play, edit };
})();
