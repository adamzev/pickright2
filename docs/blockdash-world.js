// Block Dash: the World map (his idea). Tap a land to go there: Main Island is the ordinary
// levels, and Happy Cat Land, Techno City and Glitchy Land are pages of levels. You pick which of your own levels go in
// each; the picks are kept in this browser, and the levels themselves stay in My Levels.
// Techno City also has official levels 11 to 15, and Glitchy Land 6 to 10, for everybody (his
// choice), before your picks.
//
// The map is blocky like the rest of the game, but the shapes are his: they're traced from
// his own pencil map, then filled in with blocks. The stone lands are the rest of his
// drawing: they get opened one at a time, as he says what they are.
//
// blockdash.js calls this once with what it needs, and shows map() and land() as menu pages.
window.BDWorld = (BD) => {
  "use strict";
  const { Art, el, levelCard, levelPic, loadLevels, playSeries, showTab, stack, spriteThumb, toMenu, builtinLevels, groupLocked, lockWords, lockCard, lockedLabel, beaten, bestKey, worldEnding } = BD;
  const KEY = "blockdash_world_v1"; // {"cat": [level ids], "techno": [...]}
  // each land: its shapes, as corners on a map 1000 by 700, and [left, top, right, bottom] of the part you tap
  const LANDS = {
    main: { name: "Main Island", box: [59,412,208,541], go: () => showTab("play"), shapes: [
      [[59,479],[74,421],[143,412],[198,440],[208,503],[143,541]],
      [[9,527],[62,522],[73,569],[55,587]],
      [[343,514],[352,537],[344,559],[323,572],[292,575],[260,566],[235,547],[224,523],[231,500],[254,485],[287,483],[319,494]],
    ] }, // (with its two little islands)
    cat: { name: "Happy Cat Land", box: [265,290,563,504], go: () => showTab("land-cat"), icon: "\u01b7", shapes: [[[265,435],[268,391],[305,346],[353,308],[386,342],[442,312],[515,290],[558,308],[563,371],[553,444],[518,485],[451,499],[364,504],[339,480],[316,442]]] },
    techno: { name: "Techno City", box: [425,528,850,700], go: () => showTab("land-techno"), icon: "\u022e", shapes: [[[430,687],[413,675],[427,634],[494,575],[579,536],[653,528],[713,552],[792,615],[845,674],[865,701],[865,710],[425,710]]] },
    // (Techno City's box goes over its corner, so only its own shape can be tapped: exact)
    glitch: { name: "Glitchy Land", box: [700,326,1010,710], exact: true, go: () => showTab("land-glitch"), icon: "petGlitch", shapes: [[[854,326],[770,351],[754,378],[766,405],[715,483],[700,517],[716,553],[792,615],[845,674],[865,701],[996,700],[962,672],[929,654],[916,611],[916,546],[946,502],[1001,482],[1010,480],[1010,405],[1004,410],[926,357]]] },
  };
  // the official levels that live in a land, by statId
  const OFFICIAL = { techno: ["technology-temple", "the-lab", "the-factory", "the-tower", "secret-reveld"],
    glitch: ["mooshroom-glitch", "glitch", "familiar", "liminal", "the-code"] };
  const STONE = [
    [[988,135],[914,163],[838,213],[814,266],[825,307],[860,333],[926,357],[1004,410],[1010,408],[1010,132]],
    [[1001,482],[946,502],[916,546],[916,611],[929,654],[962,672],[996,700],[1010,710],[1010,480]],
    [[178,694],[207,639],[246,604],[309,623],[353,646],[372,689],[372,710],[178,710]],
    [[-42,474],[14,473],[6,545],[30,565],[78,571],[97,594],[95,655],[88,698],[85,710],[-10,710],[-10,468]],
    [[593,406],[625,377],[681,360],[672,425]],
    [[635,415],[652,417],[656,460],[640,458]],
    [[620,456],[622,480],[637,494],[651,476],[649,459]],
    [[700,307],[696,327],[686,342],[672,349],[657,348],[642,338],[630,321],[622,300],[620,276],[624,254],[635,239],[649,231],[665,233],[680,244],[692,263],[699,285]],
    [[164,271],[180,294],[186,320],[181,347],[166,370],[144,386],[117,394],[89,391],[65,378],[47,357],[39,330],[43,302],[58,277],[82,260],[111,252],[140,257]],
    [[369,162],[375,182],[371,204],[356,223],[334,238],[307,246],[279,246],[254,237],[236,222],[228,201],[231,179],[246,158],[270,142],[298,134],[328,135],[352,145]],
    [[632,174],[633,195],[622,216],[600,233],[571,245],[538,248],[506,244],[481,232],[465,213],[462,190],[473,168],[496,150],[527,138],[562,135],[594,141],[618,154]],
    [[820,71],[819,83],[809,95],[792,104],[772,110],[750,112],[730,109],[715,101],[707,90],[709,78],[719,66],[736,56],[757,50],[780,49],[800,53],[814,60]],
  ];
  const MARKS = [
    [[730,475],[809,487],[801,505],[736,495],[730,475]],
    [[745,501],[742,544]],
    [[758,502],[757,547]],
    [[772,503],[772,550]],
    [[796,523],[838,524]],
    [[794,540],[834,547]],
    [[848,563],[848,542],[862,532],[879,542],[886,566],[882,585]],
    [[842,536],[839,548],[834,558],[826,564],[816,566],[807,563],[798,555],[793,544],[791,532],[792,519],[798,508],[807,502],[817,500],[826,504],[835,512],[840,523]],
  ]; // the building, the ball and the arch he drew
  const PATH = [
    [[317,622],[332,611]],
    [[344,616],[356,602]],
    [[374,599],[401,587]],
    [[419,554],[448,548]],
    [[485,519],[525,514]],
    [[572,490],[604,485]],
    [[76,510],[47,521]],
    [[208,508],[237,526]],
  ];
  const COLS = 60, ROWS = 42, B = 16, CELL = 1000 / COLS; // the map in blocks, and a block in pixels

  const load = () => { try { return JSON.parse(localStorage.getItem(KEY) || "{}") || {}; } catch (e) { return {}; } };
  const picked = (land) => (Array.isArray(load()[land]) ? load()[land] : []);
  const toggle = (land, sid) => {
    const all = load(), now = picked(land);
    all[land] = now.includes(sid) ? now.filter((s) => s !== sid) : now.concat(sid);
    try { localStorage.setItem(KEY, JSON.stringify(all)); } catch (e) { BD.toast("Could not save (storage full?)"); }
  };
  // the land an official level lives in: { key, name, levels: their statIds }, or null
  const landOf = (statId) => {
    const key = Object.keys(OFFICIAL).find((k) => OFFICIAL[k].includes(statId));
    return key ? { key, name: LANDS[key].name, levels: OFFICIAL[key] } : null;
  };
  const button = (cls, words, go) => { const b = el("button", cls, words); b.onclick = go; return b; };

  // ---- drawing it, block by block ----
  const inside = (pts, x, y) => {
    let yes = false;
    for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) {
      const [ax, ay] = pts[i], [bx, by] = pts[j];
      if ((ay > y) !== (by > y) && x < ((bx - ax) * (y - ay)) / (by - ay) + ax) yes = !yes;
    }
    return yes;
  };
  const middle = (n) => (n + 0.5) * CELL;
  // the blocks a line goes through, "x,y"
  const along = (pts, step) => {
    const out = new Set();
    for (let i = 0; i + 1 < pts.length; i++) {
      const [ax, ay] = pts[i], [bx, by] = pts[i + 1], n = Math.max(1, Math.ceil(Math.hypot(bx - ax, by - ay) / step));
      for (let k = 0; k <= n; k++) out.add(Math.floor((ax + ((bx - ax) * k) / n) / CELL) + "," + Math.floor((ay + ((by - ay) * k) / n) / CELL));
    }
    return out;
  };
  // always the same "random" number for a square, so the map looks the same every time
  const chance = (x, y, n = 0) => { const v = Math.sin(x * 127.1 + y * 311.7 + n * 74.7) * 43758.5453; return v - Math.floor(v); };
  const canvas = (key) => { const c = el("canvas"); c.width = COLS * B; c.height = ROWS * B; if (key) c.dataset.land = key; return c; };
  // whose land each square of the map is: a land, a stone one, or "" for the sea
  const ground = () => Array.from({ length: ROWS }, (_, y) => Array.from({ length: COLS }, (_, x) => {
      for (const k of Object.keys(LANDS)) if (LANDS[k].shapes.some((s) => inside(s, middle(x), middle(y)))) return k;
      const n = STONE.findIndex((s) => inside(s, middle(x), middle(y)));
      return n < 0 ? "" : "stone" + n;
    }));
  const drawMap = () => {
    const sea = canvas(), lands = Object.fromEntries(Object.keys(LANDS).map((k) => [k, canvas(k)]));
    const owner = ground();
    const at = (x, y) => (owner[y] && owner[y][x] !== undefined ? owner[y][x] : null); // null: off the map
    const c = sea.getContext("2d");
    for (let y = 0; y < ROWS; y++) for (let x = 0; x < COLS; x++) {
      const who = owner[y][x], px = x * B, py = y * B, above = at(x, y - 1), under = at(x, y + 1);
      // the water, a bit lighter next to land, with a little wave here and there
      const shore = [[0, 1], [0, -1], [1, 0], [-1, 0]].some(([dx, dy]) => at(x + dx, y + dy));
      c.fillStyle = shore ? "#3f86dc" : chance(x, y) < 0.5 ? "#2c62bd" : "#2a5db3";
      c.fillRect(px, py, B, B);
      if (!who && chance(x, y, 1) < 0.13) { c.fillStyle = "#6aa9ee"; c.fillRect(px + 2, py + 6, 6, 2); c.fillRect(px + 8, py + 8, 6, 2); }
      if (!who) continue;
      if (who === "main") {
        const g = lands.main.getContext("2d");
        // grass, seen from above: the top of his grass block, over and over. Its dirt shows along the bottom
        if (under !== "main") g.drawImage(Art.SPRITES.g, px, py, B, B);
        else for (let n = 0; n < B; n += 2) g.drawImage(Art.SPRITES.g, 0, 0, Art.SPRITES.g.width, Art.SPRITES.g.height / 8, px, py + n, B, 2);
      } else if (who === "techno") { // his factory blocks: a striped roof on top, then walls and lit windows
        lands.techno.getContext("2d").drawImage(Art.SPRITES[above !== "techno" ? "\u022c" : x % 4 && y % 2 ? "\u022b" : "\u022a"], px, py, B, B);
      } else if (who === "glitch") { // glitchy stone, with glitchy iron along the top and here and there
        const g = lands.glitch.getContext("2d"), iron = above !== "glitch" || chance(x, y, 3) < 0.12;
        g.drawImage(Art.SPRITES[iron ? "\u0188" : "\u0187"], px, py, B, B);
        // some squares slipped sideways, like a broken screen
        if (chance(x, y, 4) < 0.1 && at(x + 1, y) === "glitch") {
          g.fillStyle = ["#ff2bd6", "#21e6ff", "#7b2bff"][Math.floor(chance(x, y, 5) * 3)];
          g.fillRect(px + 4, py + Math.floor(chance(x, y, 6) * 6) * 2, B, 2);
        }
      } else if (who === "cat") {
        const g = lands.cat.getContext("2d");
        g.fillStyle = above !== "cat" ? "#ffe9c9" : under !== "cat" ? "#c86a00" : "#ff9800"; // his cat's own colours
        g.fillRect(px, py, B, B);
        if (above === "cat" && under === "cat") for (let n = 0; n < 5; n++) {
          g.fillStyle = chance(x, y, n) < 0.5 ? "#f08c00" : "#ffa51f";
          g.fillRect(px + Math.floor(chance(x, y, n + 9) * 7) * 2, py + Math.floor(chance(x, y, n + 20) * 7) * 2, 2, 2);
        }
      } else {
        c.drawImage(Art.SPRITES.s, px, py, B, B);
        c.fillStyle = "rgba(16, 18, 34, 0.55)"; c.fillRect(px, py, B, B); // not open yet
        // a darker line between two lands
        c.fillStyle = "#15161f";
        if (at(x + 1, y) !== null && at(x + 1, y) !== who) c.fillRect(px + B - 3, py, 3, B);
        if (at(x - 1, y) !== null && at(x - 1, y) !== who) c.fillRect(px, py, 3, B);
        if (under !== null && under !== who) c.fillRect(px, py + B - 3, B, 3);
        if (above !== null && above !== who) c.fillRect(px, py, B, 3);
      }
    }
    // his building, ball and arch, in half blocks: they're in Glitchy Land, with a dark edge so they show up on it
    const g = lands.glitch.getContext("2d");
    for (const [color, wide] of [["#14141a", 2], ["#ffffff", 0]]) for (const m of MARKS) for (let i = 0; i < m.length - (m.length > 12 ? 0 : 1); i++) {
      const [ax, ay] = m[i], [bx, by] = m[(i + 1) % m.length], n = Math.ceil(Math.hypot(bx - ax, by - ay) / 3) || 1;
      g.fillStyle = color;
      for (let k = 0; k <= n; k++) g.fillRect(Math.floor(((ax + ((bx - ax) * k) / n) / CELL) * 4) * 4 - wide, Math.floor(((ay + ((by - ay) * k) / n) / CELL) * 4) * 4 - wide, 4 + 2 * wide, 4 + 2 * wide);
    }
    // stepping stones
    for (const line of PATH) for (const k of along(line, 4)) {
      const [x, y] = k.split(",").map(Number);
      if (owner[y] && owner[y][x]) continue;
      c.drawImage(Art.SPRITES.s, x * B + 2, y * B + 2, B - 4, B - 4);
      c.fillStyle = "#1d3f80"; c.fillRect(x * B + 2, y * B + B - 2, B - 4, 2);
    }
    return [sea, ...Object.values(lands)];
  };

  const map = (root) => {
    const panel = el("div", "panel"), top = el("div", "row world-top");
    top.append(button("small", "← Back", toMenu), el("h2", null, "World map"));
    const scroll = el("div", "world-scroll"), box = el("div", "world-map");
    box.append(...drawMap());
    for (const [k, l] of Object.entries(LANDS)) {
      const b = button("world-land", "", l.go), [x0, y0, x1, y1] = l.box;
      b.style.cssText = `left: ${x0 / 10}%; top: ${y0 / 7}%; width: ${(x1 - x0) / 10}%; height: ${(y1 - y0) / 7}%`;
      if (l.exact) {
        const at = ([x, y]) => `${(100 * (x - x0)) / (x1 - x0)}% ${(100 * (y - y0)) / (y1 - y0)}%`;
        b.style.clipPath = `polygon(${l.shapes[0].map(at).join(", ")})`;
        b.classList.add("world-high"); // its name near the top, clear of his building, ball and arch
      }
      if (l.icon) b.append(spriteThumb(l.icon, 64, 64));
      b.append(el("span", null, l.name));
      const lit = box.querySelector(`[data-land="${k}"]`);
      for (const e of ["pointerenter", "focus"]) b.addEventListener(e, () => lit.classList.add("lit"));
      for (const e of ["pointerleave", "blur"]) b.addEventListener(e, () => lit.classList.remove("lit"));
      box.append(b);
    }
    scroll.append(box);
    panel.append(top, scroll);
    root.append(panel);
  };

  const land = (root, key, picking = false) => {
    const again = (yes) => { page.remove(); land(root, key, yes); };
    const page = el("div", "panel"), top = el("div", "row world-top");
    top.append(button("small", "← Back", () => showTab("world")), button("small", "Main Island", LANDS.main.go), el("h2", null, LANDS[key].name));
    page.append(top);
    const all = builtinLevels(), official = all.filter((l) => (OFFICIAL[key] || []).includes(l.statId));
    // (a pick that's the same, block for block, as an official level here isn't shown twice)
    const same = (l) => official.some((o) => o.rows.join() === l.rows.join());
    const mine = loadLevels(), here = official.concat(picked(key).map((sid) => mine.find((l) => l.sid === sid)).filter((l) => l && !same(l)));
    if (picking) {
      page.append(el("p", "hint", "Tap a level to put it in this land, or to take it out."));
      const list = el("div", "world-picks");
      for (const l of mine) {
        const on = picked(key).includes(l.sid), b = button("small" + (on ? " green" : ""), "", () => { toggle(key, l.sid); again(true); });
        b.textContent = (on ? "✓ " : "+ ") + l.name;
        b.setAttribute("aria-pressed", on);
        list.append(b);
      }
      if (!mine.length) list.append(el("p", "hint", "You don't have any levels yet. Make one in My Levels!"));
      page.append(list, button("green", "Done", () => again(false)));
    } else {
      const list = stack(), shut = (l) => l.builtin && groupLocked(all, all.indexOf(l)), locked = here.find(shut);
      if (locked) page.append(el("p", "hint", lockWords(all, all.indexOf(locked))));
      here.forEach((l, i) => {
        const card = levelCard(l, shut(l) ? [lockedLabel()] : [button("green small", i ? "▶ Play" : "▶ Start", () => playSeries(here, i, 0, () => showTab("land-" + key)))], (l.builtin ? all.indexOf(l) : i) + 1);
        card.insertBefore(levelPic(l), card.querySelector(".name"));
        if (shut(l)) lockCard(card);
        list.append(card);
      });
      page.append(here.length ? list : el("p", "empty-note", "No levels here yet."), Object.assign(button("small", "✏ Pick levels", () => again(true)), { style: "margin-top: 12px" }));
      // every official level here beaten: the ending, again or for the first time
      if (official.length && official.every((l) => beaten(bestKey(l)))) {
        page.append(Object.assign(button("green small", "🌅 World complete!", () => worldEnding(official[0], () => {})), { style: "margin: 12px 0 0 8px" }));
      }
    }
    root.append(page);
  };
  return { land, map, ground, landOf };
};
