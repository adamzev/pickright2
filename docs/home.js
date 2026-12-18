// The homepage: draws the pictures from the Block Dash art.
//
// His newest drawings live in this browser (the Art Studio saves them in
// localStorage) and win over the art pack that ships with the site, like in
// the game. Anything we can't find keeps the picture already in the page
// (home/*.png), which is what other visitors see.
(() => {
  "use strict";

  const art = Object.assign({}, window.BDArtPack || {});
  try { Object.assign(art, JSON.parse(localStorage.getItem("blockdash_art_v1") || "{}")); } catch (e) { /* keep the pack */ }

  const ok = (sp) => sp && Array.isArray(sp.px) && sp.w > 0 && sp.h > 0 && sp.px.length === sp.w * sp.h;

  // paint sprites onto a canvas: rows of letters, each letter a 16x16 block
  const paintBlocks = (rows, legend) => {
    const sprites = {};
    for (const [ch, key] of Object.entries(legend)) {
      if (!ok(art[key]) || art[key].w !== 16 || art[key].h !== 16) return null;
      sprites[ch] = art[key];
    }
    const c = document.createElement("canvas");
    c.width = rows[0].length * 16;
    c.height = rows.length * 16;
    const ctx = c.getContext("2d");
    rows.forEach((row, by) => [...row].forEach((ch, bx) => paint(ctx, sprites[ch], bx * 16, by * 16, 1)));
    return c;
  };

  const paint = (ctx, sp, ox, oy, scale) => {
    for (let y = 0; y < sp.h; y++) {
      for (let x = 0; x < sp.w; x++) {
        const col = sp.px[y * sp.w + x];
        if (!col) continue;
        ctx.fillStyle = col;
        ctx.fillRect(ox + x * scale, oy + y * scale, scale, scale);
      }
    }
  };

  // ---- the three portals, built like in his "Level Portals" level ----
  const PORTALS = {
    nether: [["OOOO", "OPPO", "OPPO", "OPPO", "OOOO"], { O: "\ue002", P: "\uf7fb" }], // obsidian, nether portal esense
    build: [["BBBB", "BUUB", "BUUB", "BUUB", "BBBB"], { B: "\ue06f", U: "\uee2f" }], // mega brick, bild portal
    levels: [["aaaa", "abba", "abba", "acda", "aaaa"], { a: "\uf39a", b: "\uf6fa", c: "\ue246", d: "\uf124" }], // upslate, level peces
  };
  document.querySelectorAll("img[data-portal]").forEach((img) => {
    const p = PORTALS[img.dataset.portal];
    const c = p && paintBlocks(p[0], p[1]);
    if (c) img.src = c.toDataURL();
  });

  // ---- sprites drawn at their own size (the dragon in the sky) ----
  document.querySelectorAll("canvas[data-sprite]").forEach((c) => {
    const sp = art[c.dataset.sprite];
    if (!ok(sp)) { c.hidden = true; return; }
    c.width = sp.w;
    c.height = sp.h;
    paint(c.getContext("2d"), sp, 0, 0, 1);
  });

  // ---- the ground: his Mycelium block ----
  const ground = paintBlocks(["M"], { M: "\ue003" });
  if (ground) document.querySelector(".ground").style.backgroundImage = `url(${ground.toDataURL()})`;

  // ---- the mouse pointer: his Art Studio "Mouse pointer", shown 3x ----
  // (home/pointer.png is the one that ships; only a repaint changes it)
  const ptr = art.mousePointer;
  if (ok(ptr) && ptr.w * 3 <= 128 && ptr.h * 3 <= 128) {
    const c = document.createElement("canvas");
    c.width = ptr.w * 3;
    c.height = ptr.h * 3;
    paint(c.getContext("2d"), ptr, 0, 0, 3);
    const cur = `url(${c.toDataURL()}) 0 0, auto`;
    document.documentElement.style.cursor = cur;
    document.body.style.cursor = cur;
  }
})();
