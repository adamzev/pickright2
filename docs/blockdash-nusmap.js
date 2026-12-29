// Block Dash: the map of world 2, traced from his pencil drawing (2026-12-29).
//
// The nus is on the left, with cold flames all around it. A wiggly border (the magic
// barrier) splits the planet: four lands on the cold side, five on the safe side. Every land
// is still "???", and the cold ones have a giant ? as well. A rocket takes off from the safe
// side, and its dotted path goes over the border to the nus.
//
// blockdash-planets.js uses drawNus too, so the nus looks the same on the planet.
window.BDNusMap = (() => {
  "use strict";
  // everything is in his drawing's own numbers: this much of it, from the corner at X, Y
  const X = 496, Y = 230, B = 24, COLS = 58, ROWS = 46;
  const OUTLINE = [[1105,580],[1200,550],[1300,542],[1430,543],[1600,558],[1700,565],[1780,590],[1825,630],[1850,720],[1857,800],[1845,950],[1800,1080],[1750,1190],[1700,1260],[1640,1300],[1550,1318],[1400,1314],[1280,1310],[1180,1285],[1085,1262],[1100,1000],[1103,800]];
  const BORDER = [[1428,543],[1390,600],[1383,620],[1430,670],[1455,710],[1450,750],[1430,810],[1400,840],[1393,880],[1430,940],[1468,1000],[1440,1040],[1400,1095],[1355,1115],[1338,1180],[1345,1195],[1425,1232],[1395,1265],[1372,1318]];
  // the lands on each side, in order: a square belongs to the first one it's in, and what's left is the last
  const COLD = [
    [[1000,400],[1345,400],[1345,530],[1325,625],[1343,700],[1338,750],[1320,780],[1300,820],[1240,808],[1200,822],[1000,800]],
    [[1300,400],[1500,400],[1500,803],[1410,803],[1375,793],[1350,798],[1320,780],[1338,750]],
    [[1000,790],[1500,790],[1500,1112],[1355,1112],[1320,1110],[1240,1060],[1165,982],[1135,980],[1100,920],[1000,900]],
  ];
  const WARM = [
    [[1300,400],[1900,400],[1900,625],[1840,632],[1735,655],[1685,670],[1650,648],[1595,678],[1550,655],[1510,685],[1455,710],[1300,720]],
    [[1300,600],[1725,600],[1725,655],[1685,700],[1670,790],[1640,880],[1620,910],[1560,965],[1500,1000],[1468,1008],[1300,1008]],
    [[1725,600],[1900,600],[1900,945],[1860,948],[1800,958],[1740,945],[1695,970],[1650,950],[1620,910],[1640,880],[1670,790],[1685,700]],
    [[1300,900],[1900,900],[1900,1228],[1780,1228],[1700,1222],[1605,1183],[1535,1195],[1500,1170],[1455,1115],[1405,1120],[1390,1095]],
  ];
  // where he wrote the ??? in each land, and the giant ? of the cold ones
  const ASKS = [[1235,735],[1386,748],[1370,1020],[1190,1235],[1590,625],[1545,850],[1770,810],[1590,1050],[1560,1260]];
  const GIANT = [[1220,625],[1369,665],[1310,905],[1180,1130]];
  const PATH = [[1638,440],[1630,370],[1600,330],[1560,305],[1500,300],[1440,275],[1390,258],[1320,258],[1270,275],[1200,330],[1140,390],[1090,460],[1068,520],[1066,600],[1060,640],[1035,656],[985,660]];
  const ROCKET = [1638, 520];
  // the flames round the nus, and the square in the middle, from its own corner of the paper
  const FLAMES = [[120,425],[170,370],[210,410],[262,340],[270,440],[340,260],[430,270],[500,360],[600,300],[610,440],[735,400],[690,550],[700,600],[590,730],[700,760],[580,915],[520,880],[410,945],[340,870],[60,945],[100,830],[5,740],[10,620],[120,540]];
  const NUS = [165, 440, 420]; // left, top, how big

  const inside = (pts, x, y) => {
    let yes = false;
    for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) {
      const [ax, ay] = pts[i], [bx, by] = pts[j];
      if ((ay > y) !== (by > y) && x < ((bx - ax) * (y - ay)) / (by - ay) + ax) yes = !yes;
    }
    return yes;
  };
  const chance = (x, y, n = 0) => { const v = Math.sin(x * 127.1 + y * 311.7 + n * 74.7) * 43758.5453; return v - Math.floor(v); };
  // points every so often along a line
  const along = (pts, step) => {
    const out = [];
    let left = 0;
    for (let i = 0; i + 1 < pts.length; i++) {
      const [ax, ay] = pts[i], [bx, by] = pts[i + 1], far = Math.hypot(bx - ax, by - ay);
      for (; left < far; left += step) out.push([ax + ((bx - ax) * left) / far, ay + ((by - ay) * left) / far]);
      left -= far;
    }
    return out;
  };

  // The nus, wide by wide with its flames, in squares of b pixels
  const drawNus = (g, left, top, wide, b) => {
    const k = 850 / wide, [nx, ny, size] = NUS, n = Math.ceil(wide / b);
    const flame = (x, y, grow) => inside(FLAMES, 370 + (x - 370) / grow, 640 + (y - 640) / grow);
    for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) {
      const x = -55 + (i + 0.5) * b * k, y = 215 + (j + 0.5) * b * k;
      const deep = Math.min(x - nx, nx + size - x, y - ny, ny + size - y) / size; // how far in from the square's edge
      const color = deep > 0 ? ["#1d3f8f", "#2f6fd0", "#5fb4ee", "#a9e2ff", "#eafaff"][Math.min(4, Math.floor(deep * 10))]
        : flame(x, y, 1) ? (chance(i, j) < 0.5 ? "#d8f4ff" : "#c2ebff") : flame(x, y, 1.14) ? "#7cc8f5" : "";
      if (color) { g.fillStyle = color; g.fillRect(Math.round(left + i * b), Math.round(top + j * b), b, b); }
    }
  };

  const ASK = ["01110", "10001", "00001", "00110", "00100", "00000", "00100"];
  const ask = (g, x, y, s, color) => { // a blocky ?, with a dark edge so it shows up on anything
    const each = (grow, c) => ASK.forEach((row, j) => [...row].forEach((v, i) => {
      if (v === "1") { g.fillStyle = c; g.fillRect(Math.round(x + (i - 2.5) * s) - grow, Math.round(y + (j - 3.5) * s) - grow, s + 2 * grow, s + 2 * grow); }
    }));
    each(3, "#14141a");
    each(0, color);
  };

  // which land a square is in: { cold, n }, or null for space
  const whose = (cx, cy) => {
    const x = X + (cx + 0.5) * B, y = Y + (cy + 0.5) * B;
    if (!inside(OUTLINE, x, y)) return null;
    const cold = inside([[1000,400], [1428,400], ...BORDER, [1372,1400], [1000,1400]], x, y), sides = cold ? COLD : WARM;
    const n = sides.findIndex((s) => inside(s, x, y));
    return (cold ? 0 : 4) + (n < 0 ? sides.length : n);
  };

  const draw = (Art, el) => {
    const c = el("canvas"), g = c.getContext("2d");
    c.width = COLS * B; c.height = ROWS * B;
    g.imageSmoothingEnabled = false;
    g.fillStyle = "#10111d"; g.fillRect(0, 0, c.width, c.height);
    for (let i = 0; i < 90; i++) { // stars
      g.fillStyle = i % 4 ? "#5a6080" : "#c9d3ea";
      g.fillRect(Math.floor((chance(i, 1) * c.width) / 6) * 6, Math.floor((chance(i, 2) * c.height) / 6) * 6, 4, 4);
    }
    g.translate(-X, -Y); // from here on, in his drawing's numbers
    // its cold, going out to the cold side
    g.fillStyle = "rgba(150, 215, 255, 0.1)";
    g.beginPath(); [[900, 450], [1105, 580], [1090, 1262], [850, 880]].forEach((p) => g.lineTo(...p)); g.fill();
    for (let i = 0; i < 40; i++) {
      const k = chance(i, 11), x = 860 + k * 230, y = 560 + chance(i, 12) * (240 + k * 330);
      g.fillStyle = i % 2 ? "#ffffff" : "#bfe8ff"; g.fillRect(Math.round(x / 6) * 6, Math.round(y / 6) * 6, 6, 6);
    }
    drawNus(g, 504, 400, 516, 12);

    const own = Array.from({ length: ROWS }, (_, y) => Array.from({ length: COLS }, (_, x) => whose(x, y)));
    const at = (x, y) => (own[y] && own[y][x] !== undefined ? own[y][x] : null);
    const grass = Art.SPRITES.g;
    own.forEach((row, y) => row.forEach((who, x) => {
      if (who === null) return;
      const px = X + x * B, py = Y + y * B;
      if (who < 4) {
        g.fillStyle = [["#f3f9ff", "#e6f2fc"], ["#b9dcf5", "#abd3f0"], ["#dcecf8", "#cfe4f5"], ["#c9e4f7", "#bcdcf3"]][who][chance(x, y) < 0.5 ? 0 : 1];
        g.fillRect(px, py, B, B);
        if (chance(x, y, 1) < 0.2) { g.fillStyle = "#94c4e6"; g.fillRect(px + 4, py + 8, 6, 3); g.fillRect(px + 10, py + 11, 3, 6); }
      } else {
        for (let n = 0; n < B; n += 3) g.drawImage(grass, 0, 0, grass.width, grass.height / 8, px, py + n, B, 3);
        g.fillStyle = `rgba(10, 40, 10, ${[0.1, 0.32, 0.18, 0.02, 0.26][who - 4]})`; g.fillRect(px, py, B, B); // each land its own green
      }
      g.fillStyle = `rgba(16, 18, 34, ${who < 4 ? 0.05 : 0.18})`; g.fillRect(px, py, B, B); // not open yet
      g.fillStyle = who < 4 ? "#4d7fa8" : "#1e4212"; // the line between two lands
      const next = (dx, dy) => at(x + dx, y + dy) !== null && at(x + dx, y + dy) !== who;
      if (next(1, 0)) g.fillRect(px + B - 3, py, 3, B);
      if (next(-1, 0)) g.fillRect(px, py, 3, B);
      if (next(0, 1)) g.fillRect(px, py + B - 3, B, 3);
      if (next(0, -1)) g.fillRect(px, py, B, 3);
    }));

    // the border: the magic barrier, glowing
    const wall = along([[1428, 505], ...BORDER, [1372, 1345]], 4);
    for (const [color, w] of [["#5b2a86", 22], ["#b45cff", 16], ["#d58bff", 10], ["#ffffff", 4]]) {
      g.fillStyle = color;
      for (const [x, y] of wall) g.fillRect(Math.round((x - w / 2) / 2) * 2, Math.round((y - w / 2) / 2) * 2, w, w);
    }

    ASKS.forEach(([x, y], i) => { for (const d of [-32, 0, 32]) ask(g, x + d, y, 4, i < 4 ? "#ffffff" : "#ffe9a8"); });
    GIANT.forEach(([x, y], i) => ask(g, x, y, i === 1 ? 8 : 11, "#5fb4ee")); // (a thin land: a smaller one)

    // the rocket and its dotted path
    g.fillStyle = "#ffffff";
    for (const [x, y] of along(PATH, 26)) g.fillRect(Math.round(x) - 5, Math.round(y) - 5, 10, 10);
    const ship = ["....r....", "....r....", "...www...", "...wbw...", "...wbw...", "...www...", "..rwwwr..", ".rrwwwrr.", "rr.www.rr", "...ooo...", "...yoy...", "....y...."];
    const paint = { r: "#e04a2f", w: "#eef2fa", b: "#4fc3ff", o: "#ff8a3d", y: "#ffd54a" }, s = 9;
    ship.forEach((row, j) => [...row].forEach((v, i) => { if (paint[v]) { g.fillStyle = paint[v]; g.fillRect(ROCKET[0] + Math.round((i - 4.5) * s), ROCKET[1] + (j - 6) * s, s, s); } }));
    return c;
  };

  // o: { Art, el, name, back() }
  const show = (root, o) => {
    const { Art, el } = o, panel = el("div", "panel"), top = el("div", "row world-top"), back = el("button", "small", "← Back");
    back.onclick = o.back;
    top.append(back, el("h2", null, o.name));
    const scroll = el("div", "world-scroll"), map = draw(Art, el);
    map.className = "nus-map";
    map.setAttribute("role", "img");
    map.setAttribute("aria-label", "A map with nine lands that aren't open yet");
    scroll.append(map);
    panel.append(top, scroll, el("p", "hint", "Not open yet"));
    root.append(panel);
  };
  return { drawNus, show };
})();
