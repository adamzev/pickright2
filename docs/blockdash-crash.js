// The fake crash page (the Fake crash block): the game "ran into a block" and
// is putting the level back together, one block at a time, and gets stuck on
// the last one. Respawn goes on to the crash arena.
//
// With the show on (blockdash-features.js) it's like the broken part of a movie
// he made instead: a silly reason, a fix that gets to 99% and then goes wrong in
// its own way, error windows piling up (press them, and more come), and at last
// whoever broke it shoves them all away. Respawn is there the whole time.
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
  .fake-crash > * { --u: min(1cqw, 1.8cqh, 11px); }
  .fake-crash .in { position: relative; box-sizing: border-box; min-height: 100cqh; width: min(100cqw, max(calc(100 * var(--u)), 300px)); margin: 0 auto;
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
  /* the movie look */
  .fake-crash.game .in { padding-block: calc(1.6 * var(--u)); }
  .fake-crash.game button { padding-block: max(calc(1 * var(--u)), 9px); }
  .fake-crash.game h1, .fake-crash.game p { font-family: ui-monospace, Consolas, monospace; font-weight: bold; text-shadow: none; }
  .fake-crash.game .face { width: auto; align-self: flex-start; margin: 0 0 calc(1 * var(--u)); font-weight: bold; font-size: max(calc(10 * var(--u)), 40px); line-height: 1; white-space: nowrap; }
  .fake-crash.game h1 { font-size: max(calc(3.8 * var(--u)), 19px); margin-bottom: calc(0.8 * var(--u)); }
  .fake-crash.game p { font-size: max(calc(2.7 * var(--u)), 13px); line-height: 1.35; }
  .fake-crash.game { overflow: hidden; }
  .fake-crash .bar { position: relative; height: max(calc(6.5 * var(--u)), 24px); margin: calc(5.5 * var(--u)) 0 calc(2 * var(--u)); background: var(--crash-dark); }
  .fake-crash .fill { height: 100%; width: 0; background: #7ee07e; }
  .fake-crash.game .placed { margin-top: calc(2.5 * var(--u)); }
  .fake-crash.game .low { min-height: max(calc(6 * var(--u)), 46px); }
  .fake-crash .pusher { position: absolute; bottom: 100%; width: calc(8 * var(--u)); image-rendering: pixelated; }
  /* always in the same corner, on top of everything that goes wrong */
  .fake-crash.game > button { position: absolute; z-index: 5; right: 24px; bottom: 20px; }
  .fake-crash.fixed > button { background: #3f8f3f; box-shadow: inset 4px 4px 0 #8fdc8f, inset -4px -4px 0 #2a622a; }
  /* how the fix goes wrong */
  .fake-crash .water { position: absolute; z-index: 1; left: 0; right: 0; bottom: 0; height: 0; background: rgba(60, 170, 255, 0.45); border-top: 6px solid rgba(255, 255, 255, 0.6); pointer-events: none; visibility: hidden; transition: height 3s; }
  .fake-crash.wrong-swim .water { height: 72%; visibility: visible; }
  .fake-crash.wrong-swim .in > * { animation: crash-bob 2s ease-in-out infinite alternate; }
  .fake-crash.wrong-swim .in > :nth-child(even) { animation-direction: alternate-reverse; }
  .fake-crash.wrong-bounce .in > * { animation: crash-squish 0.8s ease-in-out infinite; transform-origin: bottom; }
  .fake-crash.wrong-bounce .in > :nth-child(even) { animation-delay: 0.2s; }
  .fake-crash.wrong-roll .in > * { transition: transform 2.5s; }
  .fake-crash.wrong-roll .face { transform: rotate(-24deg); }
  .fake-crash.wrong-roll h1 { transform: rotate(9deg) translateX(8%); }
  .fake-crash.wrong-roll .reason { transform: rotate(-7deg) translateX(3%); }
  .fake-crash.wrong-roll .placed { transform: rotate(6deg); }
  .fake-crash.wrong-roll .bar { transform: rotate(-5deg); }
  .fake-crash.wrong-float .in { transform: rotate(180deg); transition: transform 2.5s ease-in-out; }
  .fake-crash.wrong-shake .bar { transform: rotate(4deg) translateY(30%); transition: transform 0.2s; }
  .fake-crash.wrong-shake .face { transform: rotate(80deg); transition: transform 0.3s; }
  .fake-crash.wrong-shake h1 { transform: rotate(-5deg); transition: transform 0.2s; }
  .fake-crash .bit { position: absolute; z-index: 1; animation: crash-fly 1.5s ease-in forwards; background: #7ee07e; }
  .calm .fake-crash .in > * { animation: none !important; }
  .calm .fake-crash .water, .calm .fake-crash.game .in, .calm .fake-crash.game .in > * { transition: none !important; }
  @keyframes crash-bob { from { transform: translate(-1.5%, -12%) rotate(-2deg); } to { transform: translate(1.5%, 12%) rotate(2deg); } }
  @keyframes crash-squish { 0%, 100% { transform: scale(1.03, 0.8); } 50% { transform: scale(0.97, 1.15); } }
  @keyframes crash-fly { to { transform: translate(var(--x), 100cqh) rotate(var(--turn)); } }
  /* the error windows */
  .fake-crash .win { position: absolute; z-index: 2; box-sizing: border-box; width: calc(34 * var(--u)); min-width: 170px; background: #d6d3df; color: #1c1c28; box-shadow: 6px 6px 0 #1c1c28; animation: crash-pop 0.15s; }
  .fake-crash .win .top { background: #5b4bb5; color: #fff; padding: 0.35em 0.6em; font: bold max(calc(2.3 * var(--u)), 13px) ui-monospace, Consolas, monospace; }
  .fake-crash .win.red .top { background: #c23b3b; }
  .fake-crash .win .body { display: flex; justify-content: space-between; align-items: flex-end; padding: calc(1.4 * var(--u)) calc(1.6 * var(--u)); }
  .fake-crash .win canvas { height: max(calc(8 * var(--u)), 34px); width: auto; image-rendering: pixelated; }
  .fake-crash .win button { min-height: 0; min-width: 0; margin: 0; padding: 0.4em 1.1em; border: 0; box-shadow: none; background: #f4f2fa; color: #1c1c28; text-shadow: none; font: bold max(calc(2.2 * var(--u)), 13px) ui-monospace, Consolas, monospace; }
  .fake-crash .win button:hover { background: #fff; }
  .calm .fake-crash .win { animation: none; }
  @keyframes crash-pop { from { transform: scale(0.2); } }
  .fake-crash .sweeper { position: absolute; z-index: 3; bottom: 4%; left: 0; height: 62cqh; image-rendering: pixelated; }
  .fake-crash .done { position: absolute; z-index: 4; inset: 0; display: flex; align-items: center; justify-content: center; text-align: center; padding: 4%; }
  .fake-crash.fixed .in { visibility: hidden; }
  .fake-crash.fixed .water { height: 0; }
  .fake-crash.game .done h1 { font-size: max(calc(7 * var(--u)), 28px); animation: crash-pop 0.3s; }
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
    .fake-crash.game .placed { margin-top: calc(1 * var(--u)); }
  }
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
  //   who: the block or mob that did it, moving about in the corner (how: see the
  //   crash- animations above), and by: what it's called at the end. how is also
  //   which way the fix goes wrong (wrong- above)   oh: what it says when it does
  //   sends: another picture of it, for when it moves   ok: what its buttons say
  //   color: the page's colour and its darker shade
  const REASONS = [
    { reason: "a cat sat on it.", fix: "Moving the cat", oh: "Oh no. The cat is un-fixing it...", by: "CAT", ok: "MEOW",
      face: ":(", who: "\u01b1", sends: "\u01b2", how: "breathe", color: ["#1546b0", "#0b2a70"] },
    { reason: "a fish swam into the computer.", fix: "Drying everything", oh: "Oh no. It's getting wetter...", by: "FISH", ok: "BLUB",
      face: ":O", who: "\u01b5", how: "swim", color: ["#0b6478", "#053845"] },
    { reason: "it got slimed.", fix: "Wiping off the slime", oh: "Oh no. Now everything is bouncy...", by: "SLIME", ok: "SPLAT",
      face: ":S", who: "\u01a8", how: "bounce", color: ["#2a6b2c", "#143a16"] },
    { reason: "it's all tangled up in yarn.", fix: "Untangling", oh: "Oh no. Now the words are tangled too...", by: "YARN", ok: "KNOT OK",
      face: "@_@", who: "\u01b6", how: "roll", color: ["#8a2459", "#4d0f30"] },
    { reason: "gravity took the day off.", fix: "Looking for down", oh: "Oh no. Wrong way up...", by: "CHAIR", ok: "UP",
      face: "):", who: "\u0219", how: "float", color: ["#4a3a94", "#271d57"] },
    { reason: "somebody pressed the TNT button.", fix: "Sweeping up", oh: "Oh no. Somebody pressed it again...", by: "TNT", ok: "BOOM",
      face: "X_X", who: "t", how: "shake", color: ["#8f2d1c", "#501409"] },
  ];
  let left = [], before = null;
  const nextReason = () => {
    if (!left.length) left = REASONS.filter((x) => x !== before);
    before = left.splice(Math.floor(Math.random() * left.length), 1)[0];
    return before;
  };

  // The show, second by second (t). It all goes by the clock, so a slow computer
  // sees the same thing.
  const TITLES = ["ERROR", "OOPS", "TOO SILLY", "NO CHEESE", "ERROR ERROR", "WHO DID THAT?", "404 BLOCKS", "UH OH", "TRY A SOFA"];
  const THINGS = ["t", "\u0219", "\u01b5", "\u0206", "\u01b9", "\u01a8", "\u01b6", "\u01b2", "m", "\u01b7"];
  const FIX = 2.2, ALMOST = 4.8, WRONG = 6.6, WINDOWS = 10, SWEEP = 16.5, DONE = 19, MOST = 40;
  const part = (t, from, long) => Math.max(0, Math.min(1, (t - from) / long));
  const ease = (v) => v * v * (3 - 2 * v);
  const show = ({ page, bar, fill, line, percent, broke, Art }) => {
    const calm = window.BDEffects.calm(), sfx = (k) => window.BDMusic.sfx(k);
    const mover = Art.SPRITES[broke.sends || broke.who], first = performance.now(), wins = [];
    let made = 0, planned = 0, wrong = false, pusher = null, sweeper = null, over = false;
    const say = (words) => { if (line.textContent !== words) line.textContent = words; };

    const open = () => {
      if (sweeper || wins.length >= MOST) return;
      const i = made++, el = make("div", i % 3 ? "win" : "win red"), body = make("div", "body");
      const btn = make("button", null, i % 2 ? "OK" : broke.ok);
      body.append(picture(Art.SPRITES[THINGS[i % THINGS.length]]), btn);
      el.append(make("div", "top", TITLES[i % TITLES.length]), body);
      page.appendChild(el);
      const w = { el, x: (page.clientWidth - el.offsetWidth) * ((i * 0.618 + 0.1) % 1), y: (page.clientHeight - el.offsetHeight) * ((i * 0.7549 + 0.2) % 1) };
      el.style.left = w.x + "px";
      el.style.top = w.y + "px";
      // closing one opens two more
      btn.onclick = () => { el.remove(); wins.splice(wins.indexOf(w), 1); open(); open(); };
      wins.push(w);
      sfx("pop");
    };
    const goWrong = () => {
      wrong = true;
      page.classList.add("wrong-" + broke.how);
      sfx("thud");
      if (broke.how === "breathe") { // it walks back along the bar, and the green goes with it
        pusher = picture(mover);
        pusher.className = "pusher";
        bar.appendChild(pusher);
        page.querySelector(".who").style.visibility = "hidden";
      }
      if (broke.how === "shake" && !calm) { // the bar in bits
        const b = bar.getBoundingClientRect(), size = b.height / 2;
        for (let i = 0; i < 24; i++) {
          const bit = make("i", "bit");
          bit.style.cssText = `left:${b.left + (i % 12) * b.width / 12}px;top:${b.top + (i > 11 ? size : 0)}px;width:${size}px;height:${size}px;--x:${(i * 37 % 100 - 50) * 6}px;--turn:${i * 97 % 720 - 360}deg`;
          page.appendChild(bit);
        }
      }
    };
    const finish = () => {
      over = true;
      sweeper.remove();
      for (const w of wins) w.el.remove();
      page.classList.remove("wrong-" + broke.how);
      page.classList.add("fixed");
      const done = make("div", "done");
      done.appendChild(make("h1", null, "✅ FIXED BY " + broke.by));
      page.appendChild(done);
    };
    const frame = (now) => {
      if (!page.isConnected || over) return;
      const t = (now - first) / 1000;
      const back = part(t, WRONG + 0.4, 2.6), pct = Math.round(99 * ease(part(t, FIX, 2.2)) - 122 * back);
      bar.style.visibility = line.style.visibility = percent.style.visibility = t < FIX - 0.3 ? "hidden" : "";
      fill.style.width = Math.max(0, pct) + "%";
      if (percent.textContent !== pct + "%") percent.textContent = pct + "%";
      say(t < ALMOST ? broke.fix + "..." : t < WRONG ? "Almost there..." : broke.oh);
      if (t >= WRONG && !wrong) goWrong();
      if (pusher) pusher.style.left = `${Math.max(-4, 99 - 122 * back)}%`;
      // faster and faster
      const many = calm ? 9 : 22;
      while (planned < many && t >= WINDOWS + 5 * (1 - (1 - planned / many) ** 0.6)) { planned++; open(); }
      if (t >= SWEEP) {
        if (!sweeper) {
          sweeper = picture(mover);
          sweeper.className = "sweeper";
          page.appendChild(sweeper);
          if (pusher) pusher.remove(); // (it's the same cat, only bigger)
          sfx("cat");
        }
        const wide = sweeper.offsetWidth, x = -wide + part(t, SWEEP, DONE - SWEEP) * (page.clientWidth + wide * 1.2);
        sweeper.style.transform = `translateX(${x}px)${calm ? "" : ` rotate(${Math.sin(t * 9) * 3}deg)`}`;
        wins.forEach((w, i) => { w.el.style.left = Math.max(w.x, x + wide * 0.85 + (i % 5) * 8) + "px"; });
      }
      if (t >= DONE) { finish(); return; }
      requestAnimationFrame(frame);
    };
    requestAnimationFrame(frame);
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
  // game: the show, instead of the plain page
  const start = ({ rows, looks, bg, hero, BD, onRespawn, game }) => {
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

    const low = make("div", "low"), btn = make("button", "respawn", "Respawn"), percent = make("p");
    if (broke) {
      const pic = picture(Art.SPRITES[broke.who]), bar = make("div", "bar"), fill = make("div", "fill");
      pic.className = "who " + broke.how;
      bar.appendChild(fill);
      low.append(percent);
      box.append(make("div", "face", broke.face), make("h1", null, "Block Dash broke."), make("p", "reason", "Reason: " + broke.reason), placed, bar, low, pic);
      page.append(box, make("div", "water"), btn);
      btn.onclick = () => { page.remove(); onRespawn(); };
      document.body.appendChild(page);
      show({ page, bar, fill, line: placed, percent, broke, Art });
      return;
    }
    const why = make("div", "why"), words = make("div");
    words.append(make("p", null, "Stop code: WRONG_BLOCK"), make("p", null, `Expected ${nameOf(block, BD)}. Found TNT.`));
    why.append(picture(Art.SPRITES.t), words);
    low.append(why, btn);
    box.append(pixelFace(), make("h1", null, "Block Dash ran into a block."), make("p", null, "We're putting your level back together."), placed, road, low);
    page.appendChild(box);

    let n = 0;
    const count = () => {
      placed.textContent = `${n} / ${BLOCKS} blocks placed`;
      [...road.children].forEach((c, i) => { if (c.tagName === "I") c.classList.toggle("next", i === n); });
      you.style.left = `${(Math.max(n - 1, 0) + 0.125) * 100 / BLOCKS}%`;
    };
    const place = () => { road.replaceChild(picture(Art.SPRITES[block]), road.children[n]); n++; count(); };
    count();
    // the last one never goes in
    if (window.BDEffects.calm()) while (n < BLOCKS - 1) place();
    const timer = n < BLOCKS - 1 ? setInterval(() => {
      if (!page.isConnected || n >= BLOCKS - 1) { clearInterval(timer); return; }
      place();
    }, STEP_MS) : null;

    btn.onclick = () => { clearInterval(timer); page.remove(); onRespawn(); };
    document.body.appendChild(page);
  };

  window.BDCrashPage = { start, ground };
})();
