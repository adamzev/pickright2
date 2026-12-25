// The fake crash page (the Fake crash block): the game "ran into a block" and
// is putting the level back together, one block at a time, and gets stuck on
// the last one. It's made out of the level you're in: its background, its most
// common ground, and you. Respawn goes on to the crash arena.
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

  // opts: rows and looks (the level's squares), bg, hero, BD, onRespawn
  const start = ({ rows, looks, bg, hero, BD, onRespawn }) => {
    if (!styled) {
      const st = make("style");
      st.textContent = css;
      document.head.appendChild(st);
      styled = true;
    }
    const Art = BD.Art, block = ground(rows, looks, BD);
    const page = make("div", "fake-crash");

    // the level's own background, faint and torn sideways, like a stuck picture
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
    page.appendChild(back);

    const box = make("div", "in");
    const face = make("canvas", "face");
    face.width = FACE[0].length;
    face.height = FACE.length;
    const fc = face.getContext("2d");
    fc.fillStyle = "#fff";
    FACE.forEach((row, y) => [...row].forEach((c, x) => { if (c === "#") fc.fillRect(x, y, 1, 1); }));
    const placed = make("p", "placed");

    const road = make("div", "road");
    for (let i = 0; i < BLOCKS; i++) road.appendChild(make("i"));
    const you = picture(Art.SPRITES[hero] || Art.SPRITES.player);
    you.className = "you";
    road.appendChild(you);

    const low = make("div", "low"), why = make("div", "why"), words = make("div");
    words.append(make("p", null, "Stop code: WRONG_BLOCK"), make("p", null, `Expected ${nameOf(block, BD)}. Found TNT.`));
    why.append(picture(Art.SPRITES.t), words);
    const btn = make("button", null, "Respawn");
    low.append(why, btn);
    box.append(face, make("h1", null, "Block Dash ran into a block."), make("p", null, "We're putting your level back together."), placed, road, low);
    page.appendChild(box);

    let n = 0;
    const show = () => {
      placed.textContent = `${n} / ${BLOCKS} blocks placed`;
      [...road.children].forEach((c, i) => { if (c.tagName === "I") c.classList.toggle("next", i === n); });
      you.style.left = `${(Math.max(n - 1, 0) + 0.125) * 100 / BLOCKS}%`;
    };
    const place = () => { road.replaceChild(picture(Art.SPRITES[block]), road.children[n]); n++; show(); };
    show();
    // the last one never goes in
    if (window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches) while (n < BLOCKS - 1) place();
    const timer = n < BLOCKS - 1 ? setInterval(() => {
      if (!page.isConnected || n >= BLOCKS - 1) { clearInterval(timer); return; }
      place();
    }, STEP_MS) : null;

    btn.onclick = () => { clearInterval(timer); page.remove(); onRespawn(); };
    document.body.appendChild(page);
  };

  window.BDCrashPage = { start, ground };
})();
