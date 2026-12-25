// The Glitchy End portal (the kids' design): invisible in play. Touch it and
// everything fades to white, then a glitching world appears with a stone button
// in glyphs that say DO NOT PRESS (one glyph for each letter, always the same,
// so players can work them out). Pressing it wins the level.
//
// The look is from the family's own Block-Dash-Glyphs.html. Its floating
// islands are made of the ground of the level you're in.
(() => {
  "use strict";
  const FADE = 1.2; // seconds to go all white
  const PRESSED = 350; // ms the button stays down before you win
  // 5 x 7 each: two hex digits a row
  const GLYPHS = [
    "11110a040a1111", "040a110a04040e", "0404140e050404", "0e111115040404", "10181814121110", "1f010109091110", "111b1504040a11",
    "0e080e020e081f", "04150e04150a04", "1f11151d10101f", "01050d15150501", "1f04041f110a04", "0a0a1b041b0a0a", "1111111f041504",
    "1f110a04041f04", "040a110a110a04", "0e0a0e041c0407", "15151f04040e04", "1f100e0a0e0202", "041f1115111f04", "10081c02070810",
    "1f11110e0a0a1b", "04151f040a1104", "110a041f041f04", "1c040415150a04", "040e15151f0404", "11151f04041511", "040a111f040a11",
  ];
  // D O N O T P R E S S
  const WORD = [0, 1, 2, 1, 4, 5, 6, 7, 8, 8];
  const CYAN = "#54f7ed", PURPLE = "#ca73ff";
  const css = `
  html:has(.glitch-end) { overflow: hidden; } /* the game behind it doesn't scroll */
  .glitch-end { position: fixed; inset: 0; z-index: 100; background: #fff; opacity: 0; transition: opacity ${FADE}s ease-in; }
  .glitch-end.on { opacity: 1; }
  .glitch-end main { position: absolute; inset: 0; overflow: hidden; background: #090914; opacity: 0; transition: opacity 0.6s; max-width: none; margin: 0; padding: 0; }
  .glitch-end main.on { opacity: 1; }
  .glitch-end svg { position: absolute; inset: 0; display: block; width: 100%; height: 100%; pointer-events: none; }
  .glitch-end button, .glitch-end button:hover, .glitch-end button:disabled { position: absolute; top: 50%; left: 50%; transform: translate(-50%, -50%); margin: 0; padding: 0;
    border: 0; background: transparent; box-shadow: none; opacity: 1; cursor: pointer; touch-action: manipulation; }
  .glitch-end button:focus-visible { outline: 3px solid #52eee5; outline-offset: 4px; }
  @media (prefers-reduced-motion: reduce) { .glitch-end, .glitch-end main { transition: none; } }`;
  let styled = false;

  const paths = GLYPHS.map((s) => s.match(/../g).map((hex, y) => {
    let d = "";
    for (let x = 0; x < 5; x++) if (parseInt(hex, 16) & 16 >> x) d += `M${x} ${y}h1v1h-1z`;
    return d;
  }).join(""));
  const rect = (x, y, w, h, c, a = 1) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${c}" opacity="${a}"/>`;
  const mark = (id, x, y, size, c, a = 1) => `<path fill="${c}" opacity="${a}" transform="translate(${x} ${y}) scale(${size})" d="${paths[id]}"/>`;

  // block: the picture of the block the islands are made of
  const makeScene = (block) => {
    let seed = 5239;
    const rand = (n) => Math.floor((seed = seed * 16807 % 2147483647) * n / 2147483647);
    const one = (x, y) => `<image x="${x}" y="${y}" width="48" height="48" preserveAspectRatio="none" style="image-rendering:pixelated" href="${block}"/>`;
    const defs = '<defs><radialGradient id="ge-void"><stop stop-color="#291546"/><stop offset="1" stop-color="#090914"/></radialGradient>' +
      '<filter id="ge-indigo" color-interpolation-filters="sRGB"><feColorMatrix values="0 .78 0 0 -.06 0 .44 0 0 -.02 0 1.32 0 0 .02 0 0 0 1 0"/></filter></defs>';
    let land = "", sky = "", bits = "";
    for (const [x, y, n] of [[-16, 456, 4], [176, 504, 1], [272, 552, 2], [944, 552, 2], [1088, 504, 1], [1184, 408, 3], [-16, -24, 3], [1040, -24, 1],
      [1184, 24, 3], [128, 72, 1], [992, 120, 1], [-16, 264, 1], [224, 360, 1], [1136, 312, 1], [848, 504, 1], [320, 72, 1]]) {
      for (let i = 0; i < n; i++) {
        const X = x + i * 48;
        land += one(X, y);
        if ((y >= 408 && y !== 504) || (y === 504 && x !== 848)) {
          for (let yy = y + 48; yy < 600; yy += 48) land += one(X, yy) + rect(X, yy, 48, 48, "#100e24", 0.5);
        }
        if (y <= 24) land += one(X, y - 48);
      }
    }
    for (let i = 0; i < 130; i++) {
      const x = rand(320) * 4, y = rand(150) * 4;
      if (x > 300 && x < 980 && y > 168 && y < 432) continue;
      const s = [3, 4, 5, 7][rand(4)];
      sky += rect(x, y, s, s, ["#bd68ff", "#59efe8", "#764de2", "#bdb1ff"][rand(4)], (rand(5) + 1) * 0.09);
    }
    for (let i = 0; i < 23; i++) {
      const x = rand(320) * 4, y = rand(150) * 4;
      if (x > 288 && x < 992 && y > 180 && y < 420) continue;
      const s = rand(3) * 8 + 8;
      bits += rect(x, y, s, s, "#7058b6", 0.19) + rect(x, y, s, 2, "#b097e6", 0.17);
    }
    let slab = rect(0, 8, 560, 136, "#080613", 0.76) + rect(0, 0, 560, 136, "#060513") + rect(5, 5, 550, 126, "#3c325f") + rect(5, 5, 550, 117, "#9184bb") +
      rect(12, 12, 543, 110, "#605184") + rect(15, 15, 530, 104, "#141228") + rect(20, 20, 520, 94, "#27213e");
    for (let i = 0; i < 52; i++) slab += rect(22 + rand(122) * 4, 22 + rand(21) * 4, rand(6) * 4 + 4, 4 + rand(2) * 4, "#8470a6", 0.075);
    slab += rect(5, 5, 78, 7, "#b7a1e5") + rect(438, 5, 39, 7, "#b7a1e5") + rect(12, 122, 44, 7, "#504077");
    const world = defs + rect(0, 0, 1280, 600, "url(#ge-void)") + sky + bits +
      `<g opacity="0.68"><g filter="url(#ge-indigo)">${land}</g></g>`; // (the islands, turned purple)
    return { world, slab };
  };

  const FLOATERS = [[85, 187, 3], [190, 287, 2], [266, 150, 4], [418, 101, 2], [531, 170, 3], [715, 73, 3], [818, 154, 2], [939, 108, 3], [1060, 212, 3],
    [1190, 152, 2], [1014, 352, 3], [1156, 439, 2], [936, 455, 4], [772, 498, 3], [684, 402, 2], [490, 463, 3], [370, 411, 2], [129, 401, 3], [600, 542, 2],
    [1009, 520, 2], [297, 483, 3]];
  // t: 0 to 47, round and round
  const plate = (slab, t, hot, down) => {
    let letters = "", dust = "", tears = "";
    const r = t % 24, glitch = r === 5 || r === 17 || down;
    WORD.forEach((own, i) => {
      const x = 60 + i * 42 + (i >= 2 ? 26 : 0) + (i >= 5 ? 26 : 0);
      const j = (t + 13 * i) % 48;
      const swap = j === 6 || j === 7 || j === 29 || j === 30 || (hot && j % 7 < 2);
      const id = swap ? (i + 10 + (j >= 29 ? 10 : 0)) % GLYPHS.length : down ? (18 + i) % GLYPHS.length : own;
      letters += mark(id, x + 3, 51, 6, "#090619") + mark(id, x - 2, 46, 6, CYAN, 0.76) + mark(id, x + 2, 48, 6, "#cf52f2", 0.85) + mark(id, x, 46, 6, swap ? CYAN : "#fbf6ff");
    });
    FLOATERS.forEach(([x, y, s], i) => {
      const phase = t / 48 * 2 * Math.PI + i * 7;
      dust += mark(((t + i * 3) % 48 < 3 ? i + 5 : i * 5) % GLYPHS.length, x + Math.round(4 * Math.cos(phase)), y + Math.round(10 * Math.sin(phase)), s,
        i % 4 ? PURPLE : CYAN, 0.21 + 0.11 * Math.cos(phase));
    });
    const o = Math.round(5 * Math.sin(t / 48 * 2 * Math.PI));
    tears += rect(-11, 32 + o, 36, 4, CYAN, 0.89) + rect(5, 36 + o, 57, 4, CYAN, 0.4) + rect(-29, 40 + o, 10, 4, CYAN, 0.8) +
      rect(520, 96 - o, 56, 5, PURPLE, 0.97) + rect(583, 96 - o, 10, 5, PURPLE, 0.8) + rect(544, 102 - o, 16, 5, PURPLE, 0.6);
    if (glitch) tears += rect(326, 64, 104, 4, CYAN, 0.76) + rect(168, 42, 50, 3, PURPLE, 0.94) + rect(486, 48, 88, 4, CYAN, 0.89) + rect(-14, 107, 65, 5, PURPLE, 0.78);
    return dust + `<g transform="translate(360 ${232 + (down ? 7 : 0)})">${slab}${hot ? rect(20, 20, 520, 94, "#946aff", 0.18) : ""}${letters}${tears}</g>`;
  };

  // onPress runs when the button is pressed (it wins the level). block: the
  // picture of the level's ground.
  const start = (onPress, block) => {
    if (!styled) {
      const st = document.createElement("style");
      st.textContent = css;
      document.head.appendChild(st);
      styled = true;
    }
    const c = document.createElement("canvas");
    c.width = c.height = 16;
    if (block) c.getContext("2d").drawImage(block, 0, 0, 16, 16);
    const scene = makeScene(c.toDataURL());
    const page = document.createElement("div");
    page.className = "glitch-end";
    page.innerHTML = '<main><svg class="world" aria-hidden="true" shape-rendering="crispEdges" preserveAspectRatio="none"></svg>' +
      '<svg class="marks" aria-hidden="true" shape-rendering="crispEdges"></svg></main>';
    const main = page.firstChild, [world, marks] = main.children;
    const btn = document.createElement("button");
    btn.title = "?";
    btn.setAttribute("aria-label", "Do not press");
    btn.disabled = true;
    main.appendChild(btn);
    world.innerHTML = scene.world;

    let t = 0, hot = false, down = false, done = false;
    const render = () => { marks.innerHTML = plate(scene.slab, t, hot, down); };
    const resize = () => {
      const w = innerWidth, h = innerHeight, scale = Math.min(w / 690, h / 390, Math.max(w / 1280, h / 600));
      const vw = w / scale, vh = h / scale;
      marks.setAttribute("viewBox", [640 - vw / 2, 300 - vh / 2, vw, vh].join(" "));
      const k = Math.max(w / 1280, h / 600);
      world.setAttribute("viewBox", [640 - w / k / 2, 300 - h / k / 2, w / k, h / k].join(" "));
      btn.style.width = 560 * scale + "px";
      btn.style.height = Math.max(44, 136 * scale) + "px";
    };
    const still = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const timer = setInterval(() => {
      if (document.hidden || still || !main.classList.contains("on")) return;
      t = (t + 1) % 48;
      render();
    }, 100);
    const close = () => { clearInterval(timer); window.removeEventListener("resize", resize); page.remove(); };
    btn.addEventListener("pointerenter", (e) => { hot = e.pointerType === "mouse"; render(); });
    btn.addEventListener("pointerdown", () => { down = true; render(); });
    btn.addEventListener("pointerleave", () => { down = hot = false; render(); });
    btn.addEventListener("pointercancel", () => { down = false; render(); });
    btn.addEventListener("pointerup", () => { down = false; render(); });
    btn.onclick = () => {
      if (done) return;
      done = true;
      down = true;
      render();
      setTimeout(() => { close(); onPress(); }, PRESSED);
    };
    window.addEventListener("resize", resize);
    resize();
    render();
    document.body.appendChild(page);
    requestAnimationFrame(() => page.classList.add("on"));
    setTimeout(() => { btn.disabled = false; main.classList.add("on"); btn.focus({ preventScroll: true }); }, FADE * 1000);
    return close; // for leaving the level some other way
  };

  window.BDGlitchEnd = { start };
})();
