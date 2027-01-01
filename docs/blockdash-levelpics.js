// Level pictures: your own pictures for the official levels, shown on the
// level list instead of the photo the game takes of each level's start. And for
// My Levels (the 📷 on each card): those have no picture until you take one.
// Start from any picture (an AI one, say), then paint on it here. It's
// shrunk to blocky pixels in the Art Studio's colours, so it looks like the
// game. Saved in this browser; the ones promoted to the game live in PACK.
// Or take a photo: put a frame around any part of the level. Only where the
// frame is gets saved, so the picture changes when the level does.
(() => {
  // The level list's pictures are 3 times as wide as tall. An opened picture is
  // W x H; a photo of the level is bigger and sharper: one pixel for each pixel
  // of the blocks' art, in its real colours, so it looks like the level.
  const W = 120, H = 40;
  const ART = 16, PHOTO_MAX = 480; // pixels across a block; the widest a photo gets
  const KEY = "blockdash_levelpics_v1";
  // pictures promoted to the game for everyone: { [statId]: { w, h, px } }
  const PACK = {};

  // where the photo frames are, in blocks: { [statId]: { x, y, w } } (always 3:1)
  const FRAME_KEY = "blockdash_levelframes_v1";
  const FRAME_PACK = {}; // promoted ones, like PACK
  const FRAME_MIN = 9, FRAME_MAX = 36; // (36 wide is a whole screen tall)

  const G = () => window.BDGame;
  const load = () => { try { return JSON.parse(localStorage.getItem(KEY)) || {}; } catch (e) { return {}; } };
  const save = (all) => { try { localStorage.setItem(KEY, JSON.stringify(all)); } catch (e) { G().toast("Couldn't save: the browser is full"); } };
  // what a level's pictures are saved under: an official one's statId, or "s:" and the id of one of My Levels
  const idOf = (lvl) => (!lvl ? null : lvl.builtin ? lvl.statId || lvl.name : lvl.sid ? "s:" + lvl.sid : null);
  const isMine = (lvl) => !lvl.builtin;
  // one of My Levels, ready to draw, as it is saved now
  const mineLevel = (sid) => {
    const l = G().loadLevels().find((x) => x.sid === sid);
    return l ? { ...G().normalizeLevel(JSON.parse(JSON.stringify(l)), l.name), sid } : null;
  };
  const takeMine = (sid) => { const lvl = mineLevel(sid); if (lvl) camera(lvl); };
  const has = (lvl) => !!(frameOf(lvl) || pictureOf(lvl));
  // a deleted level's pictures go too, so they don't fill up the browser
  const forget = (sid) => {
    const id = "s:" + sid;
    for (const key of [KEY, FRAME_KEY, UNDO_KEY]) {
      try {
        const all = JSON.parse(localStorage.getItem(key)) || {};
        if (id in all) { delete all[id]; localStorage.setItem(key, JSON.stringify(all)); }
      } catch (e) { /* nothing saved */ }
    }
    for (const m of [undos, redos, cameras]) m.delete(id);
  };
  // this browser's picture wins over the game's, like the Art Studio's art
  const pictureOf = (lvl) => { const id = idOf(lvl); return id ? unpack(load()[id] || PACK[id] || null) : null; };

  // A picture is { w, h, px, more }: px has a number for each pixel, its place in
  // the paint box's colours followed by the picture's own ones (more). Photos are
  // saved squeezed, or a few would fill the browser: s has a letter for each
  // pixel's colour, and one after it for how many times it repeats.
  const COLOR0 = 0x100, RUN0 = 0x3000, RUN_MAX = 4000;
  const pack = (pic) => {
    if (!pic.more || pic.s !== undefined) return pic; // (small, or squeezed already)
    const { w, h, px, more } = pic, out = [];
    for (let i = 0; i < px.length;) {
      let n = 1;
      while (n < RUN_MAX && px[i + n] === px[i]) n++;
      out.push(String.fromCharCode(COLOR0 + px[i]), n > 1 ? String.fromCharCode(RUN0 + n) : "");
      i += n;
    }
    return { w, h, more, s: out.join("") };
  };
  const unpack = (o) => {
    if (!o || o.s === undefined) return o;
    const px = [];
    for (let i = 0; i < o.s.length; i++) {
      const c = o.s.charCodeAt(i), next = o.s.charCodeAt(i + 1);
      const n = next > RUN0 ? next - RUN0 : 1;
      if (n > 1) i++;
      for (let k = 0; k < n; k++) px.push(c - COLOR0);
    }
    return { w: o.w, h: o.h, more: o.more, px };
  };
  const colorsOf = (pic) => G().ART_COLORS.concat(pic.more || []);
  const rgb = (hex) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));

  const loadFrames = () => { try { return JSON.parse(localStorage.getItem(FRAME_KEY)) || {}; } catch (e) { return {}; } };
  const saveFrame = (lvl, frame) => { // null: no frame
    const all = loadFrames();
    if (frame) all[idOf(lvl)] = frame; else delete all[idOf(lvl)];
    try { localStorage.setItem(FRAME_KEY, JSON.stringify(all)); } catch (e) { G().toast("Couldn't save: the browser is full"); }
  };
  // The frame for a level's picture, or null. This browser's frame or painting
  // (setting one turns the other off) wins over the game's.
  const frameOf = (lvl) => {
    const id = idOf(lvl);
    if (!id) return null;
    const f = loadFrames()[id] || (load()[id] ? null : FRAME_PACK[id]);
    return f && [f.x, f.y, f.w].every(Number.isFinite) ? { x: f.x, y: f.y, w: f.w } : null;
  };
  // keep a frame inside a level that's cols x rows blocks
  const fitFrame = (f, cols, rows) => {
    const w = Math.max(Math.min(FRAME_MIN, cols), Math.min(f.w, cols, rows * W / H, FRAME_MAX));
    const h = w * H / W;
    return { x: Math.max(0, Math.min(f.x, cols - w)), y: Math.max(0, Math.min(f.y, rows - h)), w };
  };

  // Undo: how a level's picture was before each change, painting and frame
  // together. The big changes (a photo, an opened picture, back to the game's
  // photo) are saved too, so they can be undone after a reload.
  const UNDO_KEY = "blockdash_levelpics_undo_v1", UNDO_MAX = 50, UNDO_SAVED = 3;
  const UNDO_ROOM = 600000; // letters: a small part of what the browser has, which his levels need too
  const loadUndo = () => { try { return JSON.parse(localStorage.getItem(UNDO_KEY)) || {}; } catch (e) { return {}; } };
  const undos = new Map(); // statId -> [{ pic, frame, big }]
  const redos = new Map(); // the same, for Redo: what was undone
  const redosOf = (lvl) => { const id = idOf(lvl); if (!redos.has(id)) redos.set(id, []); return redos.get(id); };
  const nowOf = (lvl, big) => ({ pic: load()[idOf(lvl)] || null, frame: loadFrames()[idOf(lvl)] || null, big: !!big });
  const undosOf = (lvl) => {
    const id = idOf(lvl);
    if (!undos.has(id)) undos.set(id, loadUndo()[id] || []);
    return undos.get(id);
  };
  const saveUndos = (lvl) => {
    const all = loadUndo();
    all[idOf(lvl)] = undosOf(lvl).filter((u) => u.big).slice(-UNDO_SAVED);
    while (JSON.stringify(all).length > UNDO_ROOM) { // the level with the most loses its oldest
      Object.values(all).sort((a, b) => JSON.stringify(b).length - JSON.stringify(a).length)[0].shift();
    }
    try { localStorage.setItem(UNDO_KEY, JSON.stringify(all)); } catch (e) { /* full: Undo still works until a reload */ }
  };
  const remember = (lvl, big) => {
    const list = undosOf(lvl);
    list.push(nowOf(lvl, big));
    redosOf(lvl).length = 0; // something new: there's nothing to put back any more
    if (list.length > UNDO_MAX) list.splice(Math.max(0, list.findIndex((u) => !u.big)), 1); // small ones go first
    if (big) saveUndos(lvl);
  };
  const savePic = (lvl, pic) => { // null: no painting
    const all = load();
    if (pic) all[idOf(lvl)] = pack(pic); else delete all[idOf(lvl)];
    save(all);
  };
  // Undo (or Redo): swap what's here with the last step in one pile; what was
  // here goes on the other. false: nothing there.
  const stepBack = (lvl, redo) => {
    const [from, to] = redo ? [redosOf(lvl), undosOf(lvl)] : [undosOf(lvl), redosOf(lvl)];
    const was = from.pop();
    if (!was) return false;
    to.push(nowOf(lvl, was.big));
    savePic(lvl, was.pic);
    saveFrame(lvl, was.frame);
    if (was.big) saveUndos(lvl);
    return true;
  };

  const wholeLevel = (lvl) => {
    const pic = G().drawOffPage(lvl, false, true);
    const ts = pic.width / lvl.rows[0].length; // pixels in a block
    return { pic, ts, cols: pic.width / ts, rows: pic.height / ts };
  };
  // Takes photos of a level: photo(frame) gives what's in the frame, as
  // { canvas, ts, f }: f is where the frame is on that canvas, in blocks.
  const SCREEN = 960, WIDE = 1665; // the game's screen, and one wide enough for the biggest frame
  const photographer = (lvl) => {
    const cams = {};
    return (frame) => {
      const cols = lvl.rows[0].length, rows = Math.max(12, lvl.rows.length);
      const f = fitFrame(frame, cols, rows), h = f.w * H / W;
      const width = f.w * 45 <= SCREEN ? SCREEN : WIDE; // (45 pixels a block)
      const shoot = cams[width] || (cams[width] = G().levelCamera(lvl, width));
      const { canvas, x, y, ts } = shoot(f.x + f.w / 2 - width / 90, f.y + h / 2 - 6);
      return { canvas, ts, f: { x: f.x - x, y: f.y - y, w: f.w } };
    };
  };
  const cut = ({ canvas: src, ts, f }, canvas, size = 3) => {
    canvas.width = W * size;
    canvas.height = H * size;
    const cx = canvas.getContext("2d");
    cx.imageSmoothingQuality = "high";
    cx.drawImage(src, f.x * ts, f.y * ts, f.w * ts, f.w * ts * H / W, 0, 0, canvas.width, canvas.height);
    return canvas;
  };
  // What's in the frame, as a canvas.
  const framePhoto = (lvl, frame) => cut(photographer(lvl)(frame), document.createElement("canvas"));

  const paint = (pic, canvas) => {
    const colors = colorsOf(pic).map(rgb);
    canvas.width = pic.w;
    canvas.height = pic.h;
    const cx = canvas.getContext("2d");
    const data = cx.createImageData(pic.w, pic.h);
    pic.px.forEach((i, n) => {
      const c = colors[i] || [0, 0, 0];
      data.data[n * 4] = c[0];
      data.data[n * 4 + 1] = c[1];
      data.data[n * 4 + 2] = c[2];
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
    const k = JSON.stringify(pack(pic));
    if (!urls.has(k)) urls.set(k, paint(pic, document.createElement("canvas")).toDataURL("image/png"));
    return urls.get(k);
  };

  // Part of a drawn level as a picture to paint on, sharp and in its real
  // colours: f says where, in blocks; ts is the size of a block in src.
  const sharp = (src, ts, f) => {
    const u = Math.min(PHOTO_MAX / 3, Math.max(H, Math.floor(f.w * ART / 3 + 0.001))); // how tall
    const native = u === Math.floor(f.w * ART / 3 + 0.001), snap = (v) => (native ? Math.round(v * ART) / ART : v);
    const c = document.createElement("canvas");
    c.width = u * 3;
    c.height = u;
    const cx = c.getContext("2d");
    cx.imageSmoothingEnabled = !native;
    cx.imageSmoothingQuality = "high";
    const w = native ? u * 3 / ART : f.w;
    const x = Math.max(0, Math.min(snap(f.x), src.width / ts - w)), y = Math.max(0, Math.min(snap(f.y), src.height / ts - w / 3));
    cx.drawImage(src, x * ts, y * ts, w * ts, w * ts / 3, 0, 0, c.width, c.height);
    const d = cx.getImageData(0, 0, c.width, c.height).data;
    // glows and shading can have thousands of colours: round them until there aren't too many
    for (const step of [1, 4, 8, 16, 32]) {
      const at = new Map(G().ART_COLORS.map((h, i) => [h, i])), first = at.size, px = [];
      const part = (v) => Math.min(255, Math.round(v / step) * step).toString(16).padStart(2, "0");
      for (let i = 0; i < d.length; i += 4) {
        const hex = "#" + part(d[i]) + part(d[i + 1]) + part(d[i + 2]);
        if (!at.has(hex)) at.set(hex, at.size);
        px.push(at.get(hex));
      }
      if (at.size - first <= 1000 || step === 32) return { w: c.width, h: c.height, px, more: [...at.keys()].slice(first) };
    }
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

  // ---------- 📷 the photo frame ----------
  // where the frame was left, and its Undo and Redo, until a reload:
  // statId -> { saved, frame, moves, undone }. saved: the photo the level had then
  const cameras = new Map();
  const camera = (lvl) => {
    const { el, clear, toast, menuTop } = G();
    window.BDStats?.screen("level pictures");
    clear("level pictures");
    const root = G().root;
    menuTop(isMine(lvl) ? "mine" : "pictures");
    const leave = () => (isMine(lvl) ? G().showTab("mine") : studio(idOf(lvl)));
    root.appendChild(el("p", "sub", `Take a photo of ${lvl.name}: drag the frame to the part you want to show.`));

    const { pic, cols, rows } = wholeLevel(lvl);
    const photo = photographer(lvl);
    const old = frameOf(lvl);
    let cam = cameras.get(idOf(lvl));
    if (!cam || JSON.stringify(cam.saved) !== JSON.stringify(old)) {
      cam = { saved: old, frame: old || { x: 1, y: rows, w: 15 }, moves: [], undone: [] };
      cameras.set(idOf(lvl), cam);
    }
    let frame = fitFrame(cam.frame, cols, rows);

    const panel = el("div", "panel");
    const strip = el("div", "photo-strip");
    const map = el("div", "photo-map");
    pic.className = "photo-level";
    const box = el("div", "photo-frame");
    const corner = el("div", "photo-corner");
    const inside = el("canvas", "photo-inside"); // the photo itself: its clouds aren't quite where the strip's are
    box.append(inside, corner);
    map.append(pic, box);
    strip.appendChild(map);
    panel.appendChild(strip);

    const row = el("div", "row photo-row");
    const card = el("canvas", "photo-card");
    const side = el("div");
    const sizes = el("div", "row tight");
    const smaller = el("button", "small", "➖ Closer");
    const bigger = el("button", "small", "➕ Show more");
    const undoBtn = el("button", "small", "↶ Undo");
    const redoBtn = el("button", "small", "↷ Redo");
    redoBtn.title = "Put back what you just undid";
    sizes.append(smaller, bigger, undoBtn, redoBtn);
    side.append(el("p", "hint", "This is how it looks on the level list."), sizes);
    row.append(card, side);
    panel.appendChild(row);

    const buttons = el("div", "row");
    const use = el("button", "green", "✔ Use this photo");
    use.onclick = () => { remember(lvl, true); saveFrame(lvl, frame); cam.saved = frameOf(lvl); toast(isMine(lvl) ? "📷 It's on your level now" : "📷 It's on the level list now. Undo puts the old one back"); leave(); };
    const draw = el("button", "", "✏ Paint on it");
    draw.title = "Paint on top of this photo (Undo brings your last picture back)";
    draw.onclick = () => {
      remember(lvl, true);
      const p = photo(frame);
      savePic(lvl, sharp(p.canvas, p.ts, p.f));
      saveFrame(lvl, null);
      studio(idOf(lvl));
    };
    const back = el("button", "", "Back");
    back.onclick = leave;
    buttons.append(use, draw, back);
    if (isMine(lvl) && has(lvl)) {
      const gone = el("button", "danger", "🗑 No picture");
      gone.title = "Take the picture off this level";
      gone.onclick = () => { remember(lvl, true); savePic(lvl, null); saveFrame(lvl, null); leave(); };
      buttons.append(gone);
    }
    panel.appendChild(buttons);
    root.appendChild(panel);

    const scale = () => map.getBoundingClientRect().width / cols; // screen pixels in a block
    const show = () => {
      box.style.left = 100 * frame.x / cols + "%";
      box.style.top = 100 * frame.y / rows + "%";
      box.style.width = 100 * frame.w / cols + "%";
      const shot = photo(frame);
      cut(shot, card);
      cut(shot, inside, 9); // big and sharp
    };
    const set = (f) => { frame = cam.frame = fitFrame(f, cols, rows); show(); };
    const { moves, undone } = cam; // where the frame was before each move, and the moves that were undone
    const moving = () => { moves.push(frame); if (moves.length > UNDO_MAX) moves.shift(); };
    const settled = () => { // a move that went nowhere isn't one to undo
      const m = moves[moves.length - 1];
      if (m && m.x === frame.x && m.y === frame.y && m.w === frame.w) moves.pop(); else undone.length = 0;
    };
    const step = (from, to, nothing) => {
      if (!from.length) { toast(nothing); return; }
      to.push(frame);
      set(from.pop());
      strip.scrollLeft = (frame.x + frame.w / 2) * scale() - strip.clientWidth / 2;
    };
    undoBtn.onclick = () => step(moves, undone, "Nothing to undo");
    redoBtn.onclick = () => step(undone, moves, "Nothing to redo");
    const zoom = (by) => { // around the middle of the frame
      const mx = frame.x + frame.w / 2, my = frame.y + frame.w * H / W / 2;
      const w = fitFrame({ ...frame, w: frame.w + by }, cols, rows).w;
      moving();
      set({ x: mx - w / 2, y: my - w * H / W / 2, w });
      settled();
    };
    smaller.onclick = () => zoom(-3);
    bigger.onclick = () => zoom(3);

    // Dragging. Near the side of the strip it scrolls, to reach the rest of the level.
    let drag = null, ticking = false;
    const at = (e) => { const r = map.getBoundingClientRect(); return [(e.clientX - r.left) / scale(), (e.clientY - r.top) / scale()]; };
    const follow = () => {
      const [x, y] = at(drag.e);
      if (drag.size) {
        // stops at the level's edges, with the top left corner staying put
        const room = Math.min(cols - frame.x, (rows - frame.y) * W / H);
        set({ ...frame, w: Math.min(room, Math.max(x - frame.x, (y - frame.y) * W / H)) });
      } else set({ ...frame, x: x - drag.dx, y: y - drag.dy });
    };
    const tick = () => {
      if (!drag || !strip.isConnected) { ticking = false; return; }
      const r = strip.getBoundingClientRect(), edge = 40;
      const by = drag.e.clientX > r.right - edge ? 10 : drag.e.clientX < r.left + edge ? -10 : 0;
      if (by && drag.moved) { strip.scrollLeft += by; follow(); }
      requestAnimationFrame(tick);
    };
    box.addEventListener("pointerdown", (e) => {
      e.preventDefault();
      const [x, y] = at(e);
      drag = { e, size: e.target === corner, dx: x - frame.x, dy: y - frame.y, moved: false };
      moving();
      box.setPointerCapture(e.pointerId);
      if (!ticking) { ticking = true; requestAnimationFrame(tick); }
    });
    box.addEventListener("pointermove", (e) => { if (drag) { drag.e = e; drag.moved = true; follow(); } });
    for (const ev of ["pointerup", "pointercancel"]) box.addEventListener(ev, () => { if (drag) { drag = null; settled(); } });
    // clicking somewhere else in the level brings the frame there
    pic.addEventListener("click", (e) => { const [x, y] = at(e); moving(); set({ ...frame, x: x - frame.w / 2, y: y - frame.w * H / W / 2 }); settled(); });

    show();
    strip.scrollLeft = (frame.x + frame.w / 2) * scale() - strip.clientWidth / 2;
  };

  // ---------- the editor ----------
  const studio = (startId) => {
    const { el, clear, toast, menuTop, drawOffPage, builtinLevels, ART_COLORS } = G();
    window.BDStats?.screen("level pictures");
    clear("level pictures");
    const root = G().root;
    const own = String(startId || "").startsWith("s:") ? mineLevel(startId.slice(2)) : null; // painting on one of My Levels
    const levels = builtinLevels();
    let lvl = own || levels.find((l) => idOf(l) === startId) || levels[0];
    let color = "#e5401f";
    let tool = "pen";
    let brush = 1;

    menuTop("pictures");
    root.appendChild(el("p", "sub", (own ? `Your own picture for ${own.name}, shown in My Levels. ` : "Your own picture for each official level, shown on the level list. ") +
      "Open any picture to start from (it turns into blocky pixels), then paint on it. It saves itself in this browser."));

    // which level
    const pickRow = el("div", "row tight");
    if (own) {
      const b = el("button", "small", "← My Levels");
      b.onclick = () => G().showTab("mine");
      pickRow.appendChild(b);
    } else levels.forEach((l, i) => {
      const b = el("button", "small" + (l === lvl ? " green" : ""), `${i + 1} ${l.name}`);
      b.onclick = () => studio(idOf(l));
      pickRow.appendChild(b);
    });
    root.appendChild(pickRow);

    // the picture: this browser's, or else the game's photo of the level, to start from
    const fromGame = () => {
      const frame = frameOf(lvl);
      if (frame) { const p = photographer(lvl)(frame); return sharp(p.canvas, p.ts, p.f); }
      const photo = drawOffPage(lvl, true, true);
      if (!photo) return { w: W, h: H, px: Array(W * H).fill(ART_COLORS.indexOf("#6ec0ff")) };
      const ts = photo.height / 12; // (a screen is 12 blocks tall)
      const w = photo.width / ts;
      return sharp(photo, ts, { x: 0, y: (12 - w / 3) * 0.7, w }); // the part the level list shows (.level-pic img)
    };
    const current = () => { const p = pictureOf(lvl) || fromGame(); return { ...p, px: p.px.slice(), ...(p.more ? { more: p.more.slice() } : {}) }; };
    let pic = current();
    const goBack = (redo) => {
      if (!stepBack(lvl, redo)) { toast(redo ? "Nothing to redo" : "Nothing to undo"); return; }
      pic = current();
      redraw();
      showPhoto();
    };

    // How it looks on the level list (the same box, .level-pic), always there and
    // keeping up while he paints. live: show the painting, though it isn't saved yet.
    const now = el("div", "panel");
    const nowRow = el("div", "row photo-row");
    const nowBox = el("div", "level-pic");
    const nowImg = el("img");
    nowImg.alt = "";
    nowBox.appendChild(nowImg);
    const nowWords = el("p", "hint");
    const nowUndo = el("button", "small", "↶ Undo");
    nowUndo.onclick = () => goBack(false);
    nowRow.append(nowBox, nowWords, nowUndo);
    now.appendChild(nowRow);
    root.appendChild(now);
    const showPhoto = (live) => {
      const frame = !live && frameOf(lvl);
      const mine = live || pictureOf(lvl);
      const shot = frame ? framePhoto(lvl, frame) : mine ? paint(pic, document.createElement("canvas")) : drawOffPage(lvl, true, true);
      if (shot) nowImg.src = shot.toDataURL("image/png");
      nowWords.textContent = frame ? "📷 The level list shows your photo. If you paint below, it shows your painting instead."
        : mine ? "✏ The level list shows your painting." : "The level list shows the game's photo. Paint below or take a photo to change it.";
    };
    showPhoto();

    const panel = el("div", "panel");
    const canvas = el("canvas", "levelpic-canvas");
    const easel = el("div", "levelpic-easel");
    const outline = el("div", "levelpic-brush"); // what the brush will cover
    outline.hidden = true;
    easel.append(canvas, outline);
    panel.appendChild(easel);
    const redraw = () => paint(pic, canvas);
    const store = () => { savePic(lvl, pic); saveFrame(lvl, null); showPhoto(); };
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
    for (const [n, label] of [[1, "▪ 1"], [2, "◼ 2"], [4, "⬛ 4"], [8, "⬛ 8"]]) {
      const b = el("button", "small tool-btn" + (n === brush ? " sel" : ""), label);
      b.onclick = () => { brush = n; Object.entries(brushBtns).forEach(([k, x]) => x.classList.toggle("sel", +k === brush)); };
      brushBtns[n] = b;
      tools.appendChild(b);
    }
    const undoBtn = el("button", "small", "↶ Undo");
    undoBtn.onclick = () => goBack(false);
    const redoBtn = el("button", "small", "↷ Redo");
    redoBtn.title = "Put back what you just undid";
    redoBtn.onclick = () => goBack(true);
    tools.append(undoBtn, redoBtn);
    panel.appendChild(tools);

    // the paint box
    const swatches = el("div", "swatches");
    const swatchEls = ART_COLORS.map((hex, i) => {
      const s = el("button", "swatch" + (hex === color ? " sel" : ""));
      s.style.background = hex;
      s.title = hex;
      s.onclick = () => pickColor(hex);
      swatches.appendChild(s);
      return s;
    });
    // a colour grabbed from the photo that isn't in the paint box gets a place at the end
    const grabbed = el("button", "swatch");
    grabbed.style.display = "none";
    swatches.appendChild(grabbed);
    const pickColor = (hex) => {
      color = hex;
      swatchEls.forEach((x, j) => x.classList.toggle("sel", ART_COLORS[j] === hex));
      const own = !ART_COLORS.includes(hex);
      if (own) { grabbed.style.background = grabbed.title = hex; grabbed.style.display = ""; grabbed.onclick = () => pickColor(hex); }
      grabbed.classList.toggle("sel", own);
    };
    panel.appendChild(swatches);
    root.appendChild(panel);

    // painting
    // which pixel is under the pointer (the canvas's border isn't part of the picture)
    const inner = () => {
      const r = canvas.getBoundingClientRect(), k = r.width / canvas.offsetWidth; // (the page can be scaled up)
      return { left: r.left + canvas.clientLeft * k, top: r.top + canvas.clientTop * k, width: canvas.clientWidth * k, height: canvas.clientHeight * k };
    };
    const spot = (e) => {
      const r = inner();
      return [Math.floor((e.clientX - r.left) / r.width * pic.w), Math.floor((e.clientY - r.top) / r.height * pic.h)];
    };
    // the brush's top left pixel, with the pointer in its middle (like the Art Studio's)
    const corner = (x, y) => [x - Math.floor((brush - 1) / 2), y - Math.floor((brush - 1) / 2)];
    const showBrush = (e) => {
      const [x, y] = spot(e), size = tool === "pen" ? brush : 1;
      outline.hidden = !inside(x, y);
      if (outline.hidden) return;
      const [x0, y0] = tool === "pen" ? corner(x, y) : [x, y];
      const left = Math.max(0, x0), top = Math.max(0, y0);
      const sx = canvas.clientWidth / pic.w, sy = canvas.clientHeight / pic.h;
      outline.style.left = canvas.clientLeft + left * sx + "px";
      outline.style.top = canvas.clientTop + top * sy + "px";
      outline.style.width = (Math.min(pic.w, x0 + size) - left) * sx + "px";
      outline.style.height = (Math.min(pic.h, y0 + size) - top) * sy + "px";
    };
    canvas.addEventListener("pointermove", showBrush);
    canvas.addEventListener("pointerdown", showBrush);
    canvas.addEventListener("pointerleave", () => { outline.hidden = true; });
    const inside = (x, y) => x >= 0 && x < pic.w && y >= 0 && y < pic.h;
    const paintNum = () => { // the colour's number in this picture
      const all = colorsOf(pic), i = all.indexOf(color);
      if (i >= 0) return i;
      pic.more = (pic.more || []).concat(color);
      return all.length;
    };
    const dab = (x, y) => {
      const n = paintNum(), [x0, y0] = corner(x, y);
      for (let dy = 0; dy < brush; dy++) for (let dx = 0; dx < brush; dx++) {
        if (inside(x0 + dx, y0 + dy)) pic.px[(y0 + dy) * pic.w + x0 + dx] = n;
      }
    };
    const fill = (x, y) => {
      const n = paintNum(), all = colorsOf(pic).map(rgb), from = all[pic.px[y * pic.w + x]];
      // nearly the same colour counts too: a photo's sky is lots of close blues
      const like = all.map((c) => Math.abs(c[0] - from[0]) + Math.abs(c[1] - from[1]) + Math.abs(c[2] - from[2]) <= (pic.more ? 24 : 0));
      const seen = new Uint8Array(pic.px.length), todo = [[x, y]];
      while (todo.length) {
        const [fx, fy] = todo.pop();
        const i = fy * pic.w + fx;
        if (!inside(fx, fy) || seen[i] || !like[pic.px[i]]) continue;
        seen[i] = 1;
        pic.px[i] = n;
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
      if (!inside(x, y)) return;
      if (tool === "pick") {
        pickColor(colorsOf(pic)[pic.px[y * pic.w + x]]);
        toolBtns.pen.click(); // straight back to painting with it
        return;
      }
      remember(lvl);
      if (tool === "fill") { fill(x, y); redraw(); store(); return; }
      down = true;
      canvas.setPointerCapture(e.pointerId);
      dab(x, y);
      [lastX, lastY] = [x, y];
      redraw();
      showPhoto(true);
    });
    canvas.addEventListener("pointermove", (e) => {
      if (!down) return;
      const [x, y] = spot(e);
      line(lastX, lastY, x, y);
      [lastX, lastY] = [x, y];
      redraw();
      showPhoto(true);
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
        remember(lvl, true);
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
    const photo = el("button", "", "📷 Take a photo of the level");
    photo.title = "Put a frame around the part of the level you want to show";
    photo.onclick = () => camera(lvl);
    const gone = el("button", "danger", "🗑 Use the game's photo");
    gone.title = "Stop using your picture for this level: the level list shows the game's photo again";
    gone.onclick = () => {
      if (!load()[idOf(lvl)] && !loadFrames()[idOf(lvl)]) { toast("It's already the game's photo"); return; }
      remember(lvl, true);
      savePic(lvl, null);
      saveFrame(lvl, null);
      toast("The level list shows the game's photo again. Undo brings yours back");
      studio(idOf(lvl));
    };
    row.append(open, file, photo, gone);
    fromRow.appendChild(row);
    fromRow.appendChild(el("p", "hint", "Your pictures are saved in this browser. To put them in the game for everyone, " +
      "ask for them to be added, the same as your Art Studio drawings."));
    root.appendChild(fromRow);
  };

  window.BDLevelPics = { url, frameOf, framePhoto, studio, toPixels, KEY, has, takeMine, forget };
})();
