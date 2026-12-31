// Level pictures: your own pictures for the official levels, shown on the
// level list instead of the photo the game takes of each level's start.
// Start from any picture (an AI one, say), then paint on it here. It's
// shrunk to blocky pixels in the Art Studio's colours, so it looks like the
// game. Saved in this browser; the ones promoted to the game live in PACK.
(() => {
  const W = 120, H = 40; // the level list's pictures are 3 times as wide as tall
  const KEY = "blockdash_levelpics_v1";
  // pictures promoted to the game for everyone: { [statId]: { w, h, px } }
  const PACK = {};

  const G = () => window.BDGame;
  const load = () => { try { return JSON.parse(localStorage.getItem(KEY)) || {}; } catch (e) { return {}; } };
  const save = (all) => { try { localStorage.setItem(KEY, JSON.stringify(all)); window.BDSync?.changed(); } catch (e) { G().toast("Couldn't save: the browser is full"); } };
  const idOf = (lvl) => (lvl && lvl.builtin ? lvl.statId || lvl.name : null);
  // this browser's picture wins over the game's, like the Art Studio's art
  const pictureOf = (lvl) => { const id = idOf(lvl); return id ? load()[id] || PACK[id] || null : null; };

  const paint = (pic, canvas) => {
    const colors = G().ART_COLORS;
    canvas.width = pic.w;
    canvas.height = pic.h;
    const cx = canvas.getContext("2d");
    const data = cx.createImageData(pic.w, pic.h);
    pic.px.forEach((i, n) => {
      const hex = colors[i] || "#000000";
      data.data[n * 4] = parseInt(hex.slice(1, 3), 16);
      data.data[n * 4 + 1] = parseInt(hex.slice(3, 5), 16);
      data.data[n * 4 + 2] = parseInt(hex.slice(5, 7), 16);
      data.data[n * 4 + 3] = 255;
    });
    cx.putImageData(data, 0, 0);
    return canvas;
  };

  // A level's own picture as a data URL, or null (then the game takes a photo).
  const urls = new Map();
  const url = (lvl) => {
    const pic = pictureOf(lvl);
    if (!pic) return null;
    const k = JSON.stringify(pic.px);
    if (!urls.has(k)) urls.set(k, paint(pic, document.createElement("canvas")).toDataURL("image/png"));
    return urls.get(k);
  };

  // Any picture or canvas, cut to the middle 3:1 and shrunk to W x H, each
  // pixel set to the nearest paint box colour.
  const toPixels = (src) => {
    const sw = src.naturalWidth || src.width, sh = src.naturalHeight || src.height;
    let cw = sw, ch = sw * H / W;
    if (ch > sh) { ch = sh; cw = sh * W / H; }
    const c = document.createElement("canvas");
    c.width = W;
    c.height = H;
    const cx = c.getContext("2d");
    cx.imageSmoothingEnabled = true;
    cx.imageSmoothingQuality = "high";
    cx.drawImage(src, (sw - cw) / 2, (sh - ch) / 2, cw, ch, 0, 0, W, H);
    const d = cx.getImageData(0, 0, W, H).data;
    const pal = G().ART_COLORS.map((h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16)));
    const px = [];
    for (let n = 0; n < W * H; n++) {
      const r = d[n * 4], g = d[n * 4 + 1], b = d[n * 4 + 2];
      let best = 0, bestD = Infinity;
      pal.forEach(([pr, pg, pb], i) => {
        const dd = 2 * (r - pr) ** 2 + 4 * (g - pg) ** 2 + 3 * (b - pb) ** 2; // eyes see green best
        if (dd < bestD) { bestD = dd; best = i; }
      });
      px.push(best);
    }
    return { w: W, h: H, px };
  };

  // ---------- the editor ----------
  const studio = (startId) => {
    const { el, clear, toast, menuTop, drawOffPage, builtinLevels, ART_COLORS } = G();
    window.BDStats?.screen("level pictures");
    clear("level pictures");
    const root = G().root;
    const levels = builtinLevels();
    let lvl = levels.find((l) => idOf(l) === startId) || levels[0];
    let color = ART_COLORS.indexOf("#e5401f");
    let tool = "pen";
    let brush = 1;
    let undo = [];

    menuTop("pictures");
    root.appendChild(el("p", "sub", "Your own picture for each official level, shown on the level list. " +
      "Open any picture to start from (it turns into blocky pixels), then paint on it. It saves itself in this browser."));

    // which level
    const pickRow = el("div", "row tight");
    levels.forEach((l, i) => {
      const b = el("button", "small" + (l === lvl ? " green" : ""), `${i + 1} ${l.name}`);
      b.onclick = () => studio(idOf(l));
      pickRow.appendChild(b);
    });
    root.appendChild(pickRow);

    // the picture: this browser's, or else the game's photo of the level, to start from
    let pic = pictureOf(lvl);
    const fromGame = () => {
      const photo = drawOffPage(lvl, true);
      return photo ? toPixels(photo) : { w: W, h: H, px: Array(W * H).fill(ART_COLORS.indexOf("#6ec0ff")) };
    };
    if (!pic) pic = fromGame();
    pic = { w: pic.w, h: pic.h, px: pic.px.slice() };

    const panel = el("div", "panel");
    const canvas = el("canvas", "levelpic-canvas");
    panel.appendChild(canvas);
    const redraw = () => paint(pic, canvas);
    const store = () => { const all = load(); all[idOf(lvl)] = pic; save(all); };
    redraw();

    // tools: the same as the Art Studio's
    const tools = el("div", "row tight");
    tools.style.marginTop = "8px";
    const toolBtns = {};
    for (const [id, label] of [["pen", "✏ Paint"], ["fill", "🪣 Fill"], ["pick", "💧 Grab colour"]]) {
      const b = el("button", "small tool-btn" + (id === tool ? " sel" : ""), label);
      b.onclick = () => { tool = id; Object.entries(toolBtns).forEach(([t, n]) => n.classList.toggle("sel", t === tool)); };
      toolBtns[id] = b;
      tools.appendChild(b);
    }
    tools.appendChild(el("span", "hint", "Brush:"));
    const brushBtns = {};
    for (const [n, label] of [[1, "▪ 1"], [2, "◼ 2"], [4, "⬛ 4"]]) {
      const b = el("button", "small tool-btn" + (n === brush ? " sel" : ""), label);
      b.onclick = () => { brush = n; Object.entries(brushBtns).forEach(([k, x]) => x.classList.toggle("sel", +k === brush)); };
      brushBtns[n] = b;
      tools.appendChild(b);
    }
    const undoBtn = el("button", "small", "↶ Undo");
    undoBtn.onclick = () => {
      const prev = undo.pop();
      if (!prev) { toast("Nothing to undo"); return; }
      pic.px = prev;
      redraw();
      store();
    };
    tools.appendChild(undoBtn);
    panel.appendChild(tools);

    // the paint box
    const swatches = el("div", "swatches");
    const swatchEls = ART_COLORS.map((hex, i) => {
      const s = el("button", "swatch" + (i === color ? " sel" : ""));
      s.style.background = hex;
      s.title = hex;
      s.onclick = () => { color = i; swatchEls.forEach((x, j) => x.classList.toggle("sel", j === color)); };
      swatches.appendChild(s);
      return s;
    });
    panel.appendChild(swatches);
    root.appendChild(panel);

    // painting
    const spot = (e) => {
      const r = canvas.getBoundingClientRect();
      return [Math.floor((e.clientX - r.left) / r.width * W), Math.floor((e.clientY - r.top) / r.height * H)];
    };
    const dab = (x, y) => {
      for (let dy = 0; dy < brush; dy++) for (let dx = 0; dx < brush; dx++) {
        const px = x + dx, py = y + dy;
        if (px >= 0 && px < W && py >= 0 && py < H) pic.px[py * W + px] = color;
      }
    };
    const fill = (x, y) => {
      const from = pic.px[y * W + x];
      if (from === color) return;
      const todo = [[x, y]];
      while (todo.length) {
        const [fx, fy] = todo.pop();
        if (fx < 0 || fx >= W || fy < 0 || fy >= H || pic.px[fy * W + fx] !== from) continue;
        pic.px[fy * W + fx] = color;
        todo.push([fx + 1, fy], [fx - 1, fy], [fx, fy + 1], [fx, fy - 1]);
      }
    };
    let down = false, lastX = 0, lastY = 0;
    // a fast stroke jumps several pixels between moves: fill in the line between
    const line = (x0, y0, x1, y1) => {
      const n = Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0), 1);
      for (let i = 0; i <= n; i++) dab(Math.round(x0 + (x1 - x0) * i / n), Math.round(y0 + (y1 - y0) * i / n));
    };
    canvas.addEventListener("pointerdown", (e) => {
      e.preventDefault();
      const [x, y] = spot(e);
      if (tool === "pick") {
        color = pic.px[y * W + x];
        swatchEls.forEach((s, j) => s.classList.toggle("sel", j === color));
        toolBtns.pen.click(); // straight back to painting with it
        return;
      }
      undo.push(pic.px.slice());
      if (undo.length > 50) undo.shift();
      if (tool === "fill") { fill(x, y); redraw(); store(); return; }
      down = true;
      canvas.setPointerCapture(e.pointerId);
      dab(x, y);
      [lastX, lastY] = [x, y];
      redraw();
    });
    canvas.addEventListener("pointermove", (e) => {
      if (!down) return;
      const [x, y] = spot(e);
      line(lastX, lastY, x, y);
      [lastX, lastY] = [x, y];
      redraw();
    });
    const up = () => { if (down) { down = false; store(); } };
    canvas.addEventListener("pointerup", up);
    canvas.addEventListener("pointercancel", up);

    // where the picture comes from
    const fromRow = el("div", "panel");
    fromRow.appendChild(el("h2", null, "Start from"));
    const row = el("div", "row");
    const file = el("input");
    file.type = "file";
    file.accept = "image/*";
    file.style.display = "none";
    file.onchange = () => {
      const f = file.files && file.files[0];
      if (!f) return;
      const img = new Image();
      img.onload = () => {
        undo.push(pic.px.slice());
        pic = toPixels(img);
        URL.revokeObjectURL(img.src);
        redraw();
        store();
        toast("🖼 Here it is in blocky pixels. Paint away!");
      };
      img.onerror = () => toast("That file isn't a picture");
      img.src = URL.createObjectURL(f);
      file.value = "";
    };
    const open = el("button", "green", "📂 Open a picture");
    open.onclick = () => file.click();
    const photo = el("button", "", "📷 The level's own photo");
    photo.title = "Start again from the photo the game takes of the level's start (Undo brings yours back)";
    photo.onclick = () => { undo.push(pic.px.slice()); pic = fromGame(); redraw(); store(); };
    const gone = el("button", "danger", "🗑 Use the game's photo");
    gone.title = "Stop using your picture for this level: the level list shows the game's photo again";
    gone.onclick = () => {
      const all = load();
      delete all[idOf(lvl)];
      save(all);
      toast("The level list shows the game's photo again");
      studio(idOf(lvl));
    };
    row.append(open, file, photo, gone);
    fromRow.appendChild(row);
    fromRow.appendChild(el("p", "hint", "Your pictures are saved in this browser. To put them in the game for everyone, " +
      "ask for them to be added, the same as your Art Studio drawings."));
    root.appendChild(fromRow);
  };

  // ---- pictures from another computer (blockdash-sync.js) ----
  const knows = (pic) => !!pic && pic.w === W && pic.h === H && !pic.more && Array.isArray(pic.px) // a newer version saves some another way
    && pic.px.length === W * H && pic.px.every((i) => i >= 0 && i < G().ART_COLORS.length);
  const draw = (pic) => { const c = document.createElement("canvas"); paint(pic, c); return c; };
  // has this level got a picture that was made here?
  const changed = (lvl) => !!load()[idOf(lvl)];
  const bringIn = (lvl, pic) => { // false: it didn't fit
    const all = load();
    all[idOf(lvl)] = pic;
    save(all);
    return JSON.stringify(load()[idOf(lvl)]) === JSON.stringify(pic);
  };

  window.BDLevelPics = { all: load, knows, draw, changed, bringIn, url, studio, toPixels, KEY };
})();
