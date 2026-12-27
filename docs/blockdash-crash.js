// The fake crash page (the Fake crash block): the game "ran into a block" and
// is putting the level back together, one block at a time, and gets stuck on
// the last one. Then the wrong things come out of the hole, and you can jump over
// them until you press Respawn (his ask: funny, and something to play). Respawn
// goes on to the crash arena.
// With the game it looks like the broken part of a movie he made: one plain
// colour, a huge :( and a fat green bar, which is what you run along. With the
// game switched off it's made out of the level you're in instead: its
// background and its most common ground.
(() => {
  "use strict";
  const BLOCKS = 16, STEP_MS = 110;
  const css = `
  html:has(.fake-crash) { overflow: hidden; } /* the game behind it doesn't scroll */
  .fake-crash { position: fixed; inset: 0; z-index: 1000; overflow: auto; background: var(--crash); color: #fff; container-type: size; }
  .fake-crash > canvas { position: fixed; inset: 0; width: 100%; height: 100%; image-rendering: pixelated; }
  /* It all fits on one page, Respawn too: everything is sized in --u, a
     hundredth of the page's width, or less when the page is short. (cqw and cqh
     and not vw and vh, which are wrong when the game is zoomed for a big screen.) */
  .fake-crash .in { --u: min(1cqw, 1.8cqh, 11px); position: relative; box-sizing: border-box; min-height: 100cqh; width: min(100cqw, max(calc(100 * var(--u)), 300px)); margin: 0 auto;
    padding: calc(2.5 * var(--u)) calc(4 * var(--u)); display: flex; flex-direction: column; justify-content: center; }
  .fake-crash .face { width: max(calc(7.5 * var(--u)), 28px); height: auto; margin-bottom: calc(2.6 * var(--u)); image-rendering: pixelated; }
  .fake-crash h1, .fake-crash p, .fake-crash button { font-family: "Press Start 2P", ui-monospace, monospace; letter-spacing: 0;
    text-transform: none; text-shadow: 3px 3px 0 var(--crash-dark); }
  .fake-crash h1 { color: #fff; font-size: max(calc(2.8 * var(--u)), 13px); margin: 0 0 calc(1.4 * var(--u)); }
  .fake-crash p { font-size: max(calc(1.45 * var(--u)), 9px); line-height: 1.7; margin: 0; }
  .fake-crash .placed { margin-top: calc(1.2 * var(--u)); font-size: max(calc(1.2 * var(--u)), 9px); }
  .fake-crash .road { position: relative; margin: calc(7.5 * var(--u)) 0 calc(3.5 * var(--u)); display: grid;
    grid-template-columns: repeat(${BLOCKS}, 1fr); border: 4px solid var(--crash-dark); background: var(--crash-dark); }
  .fake-crash .road canvas, .fake-crash .road i { display: block; width: 100%; aspect-ratio: 1; image-rendering: pixelated; }
  .fake-crash .road i { box-sizing: border-box; border: 2px dashed transparent; }
  .fake-crash .road i.next { border-color: #fff; }
  .fake-crash .road .you { position: absolute; bottom: 100%; width: ${100 / BLOCKS * 0.75}%; aspect-ratio: auto; }
  .fake-crash.game { touch-action: manipulation; user-select: none; -webkit-user-select: none; }
  .fake-crash.game .road { margin-top: calc(12 * var(--u)); }
  /* the movie look */
  .fake-crash.game .in { padding-block: calc(1.6 * var(--u)); }
  .fake-crash.game button { padding-block: max(calc(1 * var(--u)), 9px); }
  .fake-crash.game h1, .fake-crash.game p { font-family: ui-monospace, Consolas, monospace; font-weight: bold; text-shadow: none; }
  .fake-crash.game .face { width: auto; margin: 0 0 calc(1 * var(--u)); font-weight: bold; font-size: max(calc(10 * var(--u)), 40px); line-height: 1; white-space: nowrap; }
  .fake-crash.game h1 { font-size: max(calc(3.8 * var(--u)), 19px); margin-bottom: calc(0.8 * var(--u)); }
  .fake-crash.game p { font-size: max(calc(2.7 * var(--u)), 13px); line-height: 1.35; }
  .fake-crash.game .road { border: 0; margin-bottom: calc(2 * var(--u)); }
  .fake-crash.game .road i.next { border-color: transparent; }
  .fake-crash .road b { display: block; aspect-ratio: 1; background: #7ee07e; box-shadow: 1px 0 0 #7ee07e; }
  .fake-crash.game .road canvas.jammed { background: #7ee07e; }
  /* the words type themselves (by uncovering them, so it works in every language) */
  .fake-crash.game h1, .fake-crash.game .reason { animation: crash-type 0.7s steps(18) 0.2s backwards; }
  .fake-crash.game .reason { animation-delay: 0.9s; }
  .calm .fake-crash.game h1, .calm .fake-crash.game .reason { animation: none; }
  @keyframes crash-type { from { clip-path: inset(0 100% 0 0); } to { clip-path: inset(0 0 0 0); } }
  .fake-crash .who { position: absolute; right: calc(5 * var(--u)); top: max(calc(5 * var(--u)), calc(50cqh - 28 * var(--u))); width: max(calc(17 * var(--u)), 80px); image-rendering: pixelated; }
  .fake-crash .who.breathe { animation: crash-breathe 2.4s ease-in-out infinite; transform-origin: bottom; }
  .fake-crash .who.swim { animation: crash-swim 5s ease-in-out infinite; }
  .fake-crash .who.bounce { animation: crash-bounce 0.9s ease-in-out infinite; transform-origin: bottom; }
  .fake-crash .who.roll { animation: crash-roll 5s ease-in-out infinite; }
  .fake-crash .who.float { animation: crash-float 6s ease-in-out infinite; }
  .fake-crash .who.shake { animation: crash-shake 1.6s linear infinite; }
  .calm .fake-crash .who { animation: none; }
  @keyframes crash-breathe { 50% { transform: scaleY(0.9); } }
  @keyframes crash-swim { 0%, 100% { transform: translateX(0) scaleX(-1); } 25% { transform: translate(-60%, 12%) scaleX(-1); } 49% { transform: translateX(-120%) scaleX(-1); } 51% { transform: translateX(-120%); } 75% { transform: translate(-60%, -12%); } 98% { transform: translateX(0); } }
  @keyframes crash-bounce { 0%, 100% { transform: scale(1.1, 0.85); } 50% { transform: translateY(-35%) scale(0.95, 1.05); } }
  @keyframes crash-roll { 0%, 100% { transform: translateX(0) rotate(0); } 50% { transform: translateX(-130%) rotate(-540deg); } }
  @keyframes crash-float { 0%, 100% { transform: rotate(150deg); } 50% { transform: translateY(-20%) rotate(215deg); } }
  @keyframes crash-shake { 0%, 60%, 100% { transform: none; } 65%, 75%, 85%, 95% { transform: translateX(-4%) rotate(-3deg); } 70%, 80%, 90% { transform: translateX(4%) rotate(3deg); } }
  @container (max-height: 420px) { /* a phone on its side: everything a bit closer */
    .fake-crash.game .face { font-size: calc(7 * var(--u)); margin-bottom: calc(0.5 * var(--u)); }
    .fake-crash.game .road { margin-bottom: calc(1 * var(--u)); }
    .fake-crash.game button { padding-block: 7px; }
  }
  .fake-crash .road .wrong { position: absolute; bottom: 100%; width: ${100 / BLOCKS * 0.8}%; aspect-ratio: 1; }
  .fake-crash .low { display: flex; flex-wrap: wrap; gap: max(calc(1.6 * var(--u)), 10px); align-items: center; justify-content: space-between; }
  .fake-crash .why { display: flex; gap: calc(1.5 * var(--u)); align-items: center; }
  .fake-crash .why canvas { width: max(calc(6 * var(--u)), 28px); image-rendering: pixelated; }
  .fake-crash button { font-size: max(calc(1.7 * var(--u)), 12px); color: #fff; background: #83808f; padding: max(calc(1.6 * var(--u)), 11px) max(calc(6 * var(--u)), 24px);
    border: 4px solid #14101f; border-radius: 0; box-shadow: inset 4px 4px 0 #c4c1cf, inset -4px -4px 0 #57545f; cursor: pointer; }
  .fake-crash button:hover { background: #9793a6; }
  .fake-crash button:focus-visible { outline: 4px solid #fff; outline-offset: 3px; }`;
  let styled = false;

  const FACE = ["......#", "#....#.", "....#..", "....#..", "#....#.", "......#"]; // :(

  const make = (tag, cls, text) => {
    const n = document.createElement(tag);
    if (cls) n.className = cls;
    if (text) n.textContent = text;
    return n;
  };
  const picture = (sp) => {
    const c = make("canvas"), w = sp.width || sp.naturalWidth, h = sp.height || sp.naturalHeight;
    c.width = w;
    c.height = h;
    c.getContext("2d").drawImage(sp, 0, 0);
    return c;
  };

  // the block this level mostly runs along: solid, with air on top. looks: the
  // squares that are one of the player's own blocks, by "x,y".
  const ground = (rows, looks, BD) => {
    const count = {};
    for (let y = 1; y < rows.length; y++) {
      for (let x = 0; x < rows[y].length; x++) {
        const ch = looks[x + "," + y] || rows[y][x];
        if (rows[y - 1][x] === BD.AIR && BD.isSolid(ch) && BD.Art.SPRITES[ch]) count[ch] = (count[ch] || 0) + 1;
      }
    }
    return Object.keys(count).sort((a, b) => count[b] - count[a])[0] || "g";
  };
  const nameOf = (ch, BD) => {
    const own = BD.Art.customBlocks().find((b) => b.key === ch);
    const name = (own ? own.label || own.name : BD.TILES[ch] && BD.TILES[ch].name) || "dirt";
    return name.replace(/\s+v\d+$/i, "").toLowerCase();
  };

  // One flat colour for the page, from the level's background: its own hue,
  // but dark enough to read white words on.
  const tint = (ctx, w, h) => {
    const d = ctx.getImageData(0, 0, w, h).data;
    let r = 0, g = 0, b = 0;
    for (let i = 0; i < d.length; i += 4) { r += d[i]; g += d[i + 1]; b += d[i + 2]; }
    const max = Math.max(r, g, b) || 1, min = Math.min(r, g, b);
    // stretch the difference between the colours, so a greyish sky still has one
    const part = (v) => (max === min ? 0.6 : 0.3 + 0.7 * (v - min) / (max - min));
    const rgb = [part(r), part(g), part(b)];
    const light = 0.3 * rgb[0] + 0.59 * rgb[1] + 0.11 * rgb[2];
    const at = (bright) => rgb.map((v) => Math.round(Math.min(1, v * bright / light) * 255));
    return { page: at(0.24), dark: at(0.12) };
  };
  const css3 = (c) => `rgb(${c.join(",")})`;

  // Why it broke: a different silly reason each time, all of them shown before one
  // comes round again (his ask: like "a cat sat on it", but more of them). Add one
  // here and it's in the game.
  //   reason: what the page says   face: the big one at the top   fix: what it's doing about it
  //   stuck: what it says when it can't place the last block
  //   who: the block or mob that did it, moving about in the corner (how: see the
  //   crash- animations above); it's also the first thing to jump over (or sends is)
  //   color: the page's colour and its darker shade
  const REASONS = [
    { reason: "a cat sat on it.", fix: "Moving the cat", stuck: "The cat came back.",
      face: ":(", who: "\u01b1", sends: "\u01b2", how: "breathe", color: ["#1546b0", "#0b2a70"] },
    { reason: "a fish swam into the computer.", fix: "Drying everything", stuck: "It's still wet.",
      face: ":O", who: "\u01b5", how: "swim", color: ["#0b6478", "#053845"] },
    { reason: "it got slimed.", fix: "Wiping off the slime", stuck: "Now the cloth is stuck too.",
      face: ":S", who: "\u01a8", how: "bounce", color: ["#2a6b2c", "#143a16"] },
    { reason: "it's all tangled up in yarn.", fix: "Untangling", stuck: "Oops. Made another knot.",
      face: "@_@", who: "\u01b6", how: "roll", color: ["#8a2459", "#4d0f30"] },
    { reason: "gravity took the day off.", fix: "Looking for down", stuck: "It's not up there either.",
      face: "):", who: "\u0219", how: "float", color: ["#4a3a94", "#271d57"] },
    { reason: "somebody pressed the TNT button.", fix: "Sweeping up", stuck: "Who keeps pressing it?!",
      face: "X_X", who: "t", how: "shake", color: ["#8f2d1c", "#501409"] },
  ];
  let left = [], before = null;
  const nextReason = () => {
    if (!left.length) left = REASONS.filter((x) => x !== before);
    before = left.splice(Math.floor(Math.random() * left.length), 1)[0];
    return before;
  };

  // The little game: wrong things pop out of the hole and slide at you, and every
  // one you jump over gets jammed into the green bar. Everything is in blocks, with
  // x from the left of the bar and y up from the top of it.
  const WRONG = ["t", "\u01b2", "\u0219", "\u01b5", "\u0206", "\u01b9", "\u01a8", "\u01b6", "m", "\u01b7"];
  const OUCH = ["Oops. Fixing the fixing.", "That was also the wrong block.", "Have you tried jumping?", "We blame the cat."];
  const RUN_X = 1.5, FALL = 42, JUMP = 12.8, HOP = 7, HOLE = BLOCKS - 1;
  const play = ({ page, road, you, placed, btn, BD, miniJump, who }) => {
    const Art = BD.Art, order = [who, ...WRONG.filter((ch) => ch !== who)];
    let y = 0, vy = 0, x = HOLE - 1, held = false, cut = false, wait = 1.2, wrong = [], sent = 0, jumped = 0, best = 0, ouches = 0, last = performance.now();
    const tiles = () => [...road.children].filter((c) => c !== you && !c.classList.contains("wrong"));
    const down = () => {
      if (held) return;
      held = true;
      if (y === 0) { vy = JUMP; cut = miniJump; }
    };
    const up = () => { held = false; };
    const isJump = (e) => [" ", "ArrowUp", "w", "W"].includes(e.key);
    // (first in line, and kept from the game behind it; it also stops SPACE pressing Respawn)
    const onKey = (e) => {
      if (!isJump(e)) return;
      e.preventDefault();
      e.stopPropagation();
      if (e.type === "keydown") { if (!e.repeat) down(); } else up();
    };
    const onPress = (e) => { if (!btn.contains(e.target)) down(); };
    const listen = (how) => {
      for (const k of ["keydown", "keyup"]) window[how](k, onKey, true);
      for (const k of ["pointerup", "pointercancel", "blur"]) window[how](k, up);
    };
    listen("addEventListener");
    page.addEventListener("pointerdown", onPress);
    placed.textContent = "Uh oh. The wrong blocks got out! Jump!";

    const hit = () => {
      for (const w of wrong) w.el.remove();
      wrong = [];
      // the bar is all green again
      tiles().slice(0, HOLE).forEach((c) => road.replaceChild(make("b"), c));
      placed.textContent = `${OUCH[ouches++ % OUCH.length]} You jumped ${jumped}. Best: ${best}`;
      jumped = 0;
      wait = 1.4;
      window.BDMusic.sfx("thud");
    };
    const step = (dt) => {
      if (x > RUN_X) x = Math.max(RUN_X, x - 14 * dt); // back to the start of the road first
      if (cut && !held && vy > 0 && y >= 0.7) { vy = Math.min(vy, HOP); cut = false; }
      if (y > 0 || vy > 0) {
        y += vy * dt;
        vy -= FALL * dt;
        if (y <= 0) { y = vy = 0; cut = false; }
      }
      wait -= dt;
      if (wait <= 0) {
        const ch = order[sent++ % order.length], el = picture(Art.SPRITES[ch]);
        el.className = "wrong";
        road.appendChild(el);
        wrong.push({ ch, el, x: HOLE + 0.1 });
        wait = Math.max(0.85, 1.7 - jumped * 0.05) + Math.random() * 0.7;
      }
      const speed = Math.min(12, 6 + jumped * 0.3);
      for (const w of wrong) {
        w.x -= speed * dt;
        // (0.75 is how wide you are, 0.8 how wide they are, with a bit let off all round)
        if (w.x < x + 0.6 && w.x + 0.65 > x && y < 0.6) { hit(); return; }
        if (w.x + 0.8 < x) {
          w.gone = true;
          w.el.remove();
          best = Math.max(best, ++jumped);
          // a different square each time, until the whole bar is wrong
          const jam = picture(Art.SPRITES[w.ch]);
          jam.className = "jammed";
          road.replaceChild(jam, tiles()[(jumped * 4) % HOLE]);
          placed.textContent = `${jumped} wrong block${jumped === 1 ? "" : "s"} jumped, and now ${jumped === 1 ? "it's" : "they're"} stuck in your level`;
        }
      }
      wrong = wrong.filter((w) => !w.gone);
    };
    const frame = (now) => {
      if (!page.isConnected) { stop(); return; }
      let dt = Math.min(0.1, Math.max(0, (now - last) / 1000));
      last = now;
      for (; dt > 0; dt -= 1 / 120) step(Math.min(dt, 1 / 120));
      you.style.left = `${x * 100 / BLOCKS}%`;
      you.style.transform = `translateY(${-y / 0.75 * 100 * you.width / you.height}%)`;
      for (const w of wrong) w.el.style.left = `${w.x * 100 / BLOCKS}%`;
      requestAnimationFrame(frame);
    };
    const stop = () => listen("removeEventListener");
    requestAnimationFrame(frame);
    return stop;
  };

  // the level's own background, faint and torn sideways, like a stuck picture
  const torn = (page, bg, Art) => {
    const W = 320, H = 180, scene = make("canvas"), back = make("canvas");
    scene.width = back.width = W;
    scene.height = back.height = H;
    const sc = scene.getContext("2d"), bc = back.getContext("2d");
    Art.drawBackground(sc, bg, W, H, 0, 15, 0, null);
    const col = tint(sc, W, H);
    page.style.setProperty("--crash", css3(col.page));
    page.style.setProperty("--crash-dark", css3(col.dark));
    bc.fillStyle = css3(col.page);
    bc.fillRect(0, 0, W, H);
    bc.globalAlpha = 0.2;
    bc.drawImage(scene, 0, 0);
    for (const [y, h, by] of [[22, 5, 14], [61, 3, -20], [97, 8, 9], [131, 4, -12], [158, 6, 24]]) {
      bc.globalAlpha = 0.35;
      bc.drawImage(scene, 0, y, W, h, by, y, W, h);
      bc.globalAlpha = 0.5;
      bc.fillStyle = by > 0 ? "#21e6ff" : "#ff2bd6";
      bc.fillRect(by > 0 ? 0 : W + by, y, Math.abs(by), 1);
    }
    return back;
  };
  const pixelFace = () => {
    const face = make("canvas", "face");
    face.width = FACE[0].length;
    face.height = FACE.length;
    const fc = face.getContext("2d");
    fc.fillStyle = "#fff";
    FACE.forEach((row, y) => [...row].forEach((c, x) => { if (c === "#") fc.fillRect(x, y, 1, 1); }));
    return face;
  };

  // opts: rows and looks (the level's squares), bg, hero, BD, onRespawn, and
  // game: play while you wait (miniJump: with little hops)
  const start = ({ rows, looks, bg, hero, BD, onRespawn, game, miniJump }) => {
    if (!styled) {
      const st = make("style");
      st.textContent = css;
      document.head.appendChild(st);
      styled = true;
    }
    const Art = BD.Art, block = ground(rows, looks, BD);
    const page = make("div", game ? "fake-crash game" : "fake-crash");

    const broke = game ? nextReason() : null;
    if (broke) {
      page.style.setProperty("--crash", broke.color[0]);
      page.style.setProperty("--crash-dark", broke.color[1]);
    } else {
      page.appendChild(torn(page, bg, Art));
    }

    const box = make("div", "in");
    const placed = make("p", "placed");

    const road = make("div", "road");
    for (let i = 0; i < BLOCKS; i++) road.appendChild(make("i"));
    const you = picture(Art.SPRITES[hero] || Art.SPRITES.player);
    you.className = "you";
    road.appendChild(you);

    const low = make("div", "low"), btn = make("button", null, "Respawn"), percent = make("p");
    if (broke) {
      low.append(percent, btn);
      const pic = picture(Art.SPRITES[broke.who]);
      pic.className = "who " + broke.how;
      box.append(make("div", "face", broke.face), make("h1", null, "Block Dash broke."), make("p", "reason", "Reason: " + broke.reason), placed, road, low, pic);
    } else {
      const why = make("div", "why"), words = make("div");
      words.append(make("p", null, "Stop code: WRONG_BLOCK"), make("p", null, `Expected ${nameOf(block, BD)}. Found TNT.`));
      why.append(picture(Art.SPRITES.t), words);
      low.append(why, btn);
      box.append(pixelFace(), make("h1", null, "Block Dash ran into a block."), make("p", null, "We're putting your level back together."), placed, road, low);
    }
    page.appendChild(box);

    let n = 0, stopGame = null, soon = 0;
    const stuck = () => {
      if (game) soon = setTimeout(() => { stopGame = play({ page, road, you, placed, btn, BD, miniJump, who: broke.sends || broke.who }); }, 2400);
    };
    const show = () => {
      const full = n === BLOCKS - 1;
      placed.textContent = !broke ? `${n} / ${BLOCKS} blocks placed` : full ? broke.stuck : broke.fix + "...";
      percent.textContent = Math.round(n * 99 / (BLOCKS - 1)) + "%"; // (it never gets to 100)
      [...road.children].forEach((c, i) => { if (c.tagName === "I") c.classList.toggle("next", i === n); });
      you.style.left = `${(Math.max(n - 1, 0) + 0.125) * 100 / BLOCKS}%`;
    };
    const place = () => { road.replaceChild(broke ? make("b") : picture(Art.SPRITES[block]), road.children[n]); n++; show(); };
    show();
    // the last one never goes in
    if (window.BDEffects.calm()) while (n < BLOCKS - 1) place();
    const timer = n < BLOCKS - 1 ? setInterval(() => {
      if (!page.isConnected || n >= BLOCKS - 1) { clearInterval(timer); if (page.isConnected) stuck(); return; }
      place();
    }, STEP_MS) : null;
    if (!timer) stuck();

    btn.onclick = () => { clearInterval(timer); clearTimeout(soon); if (stopGame) stopGame(); page.remove(); onRespawn(); };
    document.body.appendChild(page);
  };

  window.BDCrashPage = { start, ground };
})();
