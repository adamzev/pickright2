// Background maker (Adam's son's idea): pick a sky and mix in things (sun,
// moon, stars, clouds, mountains, hills, trees) to make a starting picture,
// then paint on top of it in the Art Studio. Painted backgrounds stay still
// behind the level (see drawBackground in blockdash-art.js).
(() => {
  const W = 64, H = 36;

  // each sky fades from top to bottom in pixel-style bands
  const SKIES = {
    day: { label: "☀️ Day", top: [110, 180, 255], bottom: [205, 232, 255] },
    sunset: { label: "🌅 Sunset", top: [120, 60, 160], bottom: [255, 160, 90] },
    night: { label: "🌙 Night", top: [8, 12, 40], bottom: [40, 55, 110] },
    purple: { label: "🔮 Purple", top: [50, 20, 90], bottom: [150, 90, 200] },
    teal: { label: "🌊 Teal", top: [30, 200, 195], bottom: [170, 255, 240] },
  };
  const EXTRAS = {
    sun: "☀️ Sun", moon: "🌙 Moon", stars: "✨ Stars", clouds: "☁️ Clouds",
    mountains: "⛰ Mountains", hills: "🟢 Hills", trees: "🌲 Trees",
  };

  const hex = (c) => "#" + c.map((v) => Math.max(0, Math.min(255, Math.round(v))).toString(16).padStart(2, "0")).join("");
  const mix = (a, b, k) => a.map((v, i) => v + (b[i] - v) * k);

  const make = (skyKey, extras) => {
    const sky = SKIES[skyKey] || SKIES.day;
    const px = [];
    for (let y = 0; y < H; y++) {
      const band = Math.floor(y / 4) / Math.floor((H - 1) / 4);
      const c = hex(mix(sky.top, sky.bottom, band));
      for (let x = 0; x < W; x++) px.push(c);
    }
    const set = (x, y, c) => { if (x >= 0 && x < W && y >= 0 && y < H) px[y * W + x] = c; };
    const has = (k) => extras.includes(k);
    let seed = 7;
    const rnd = () => { seed = (seed * 9301 + 49297) % 233280; return seed / 233280; };
    if (has("stars")) for (let i = 0; i < 40; i++) set(Math.floor(rnd() * W), Math.floor(rnd() * 22), rnd() < 0.3 ? "#fff6b0" : "#ffffff");
    const disc = (cx, cy, r, c) => { for (let y = -r; y <= r; y++) for (let x = -r; x <= r; x++) if (x * x + y * y <= r * r) set(cx + x, cy + y, c); };
    if (has("sun")) { disc(52, 7, 4, "#ffd54a"); disc(52, 7, 2, "#fff6b0"); }
    if (has("moon")) { disc(12, 7, 4, "#f0f0e0"); disc(14, 6, 3, hex(mix(sky.top, sky.bottom, 0.15))); }
    if (has("clouds")) {
      for (const [cx, cy] of [[8, 13], [30, 9], [46, 15]]) {
        for (let x = 0; x < 10; x++) { set(cx + x, cy, "#ffffff"); set(cx + x, cy + 1, "#e8eef8"); }
        for (let x = 2; x < 7; x++) set(cx + x, cy - 1, "#ffffff");
      }
    }
    if (has("mountains")) {
      for (const [mx, peak, col] of [[10, 14, "#7a8aa8"], [34, 11, "#6a7a98"], [56, 15, "#7a8aa8"]]) {
        for (let y = peak; y < H; y++) {
          const half = (y - peak) * 1.2;
          for (let x = Math.floor(mx - half); x <= mx + half; x++) set(x, y, y < peak + 3 ? "#f4f8ff" : col);
        }
      }
    }
    if (has("hills")) {
      for (let x = 0; x < W; x++) {
        const top = Math.round(27 + Math.sin(x / 7) * 2.5 + Math.sin(x / 3.1) * 0.8);
        for (let y = top; y < H; y++) set(x, y, y === top ? "#7ad86a" : (x + y) % 5 ? "#4fbf3a" : "#45a834");
      }
    }
    if (has("trees")) {
      for (const tx of [6, 19, 41, 58]) {
        const base = has("hills") ? Math.round(27 + Math.sin(tx / 7) * 2.5 + Math.sin(tx / 3.1) * 0.8) : H - 1;
        for (let y = base - 3; y < base; y++) set(tx, y, "#6a4a2a");
        for (let r = 0; r < 4; r++) for (let x = -r; x <= r; x++) set(tx + x, base - 7 + r, "#2e7a32");
      }
    }
    return px;
  };

  // The form in the Art Studio: name, sky, extras, a live preview, and Make it.
  // onMake(name, px) is called with the picture.
  const form = (onMake, toast) => {
    const box = document.createElement("div");
    box.style.marginTop = "8px";
    const row = (label) => {
      const r = document.createElement("div");
      r.className = "row";
      r.style.marginTop = "6px";
      const l = document.createElement("span");
      l.className = "hint";
      l.textContent = label;
      r.appendChild(l);
      box.appendChild(r);
      return r;
    };
    const name = document.createElement("input");
    name.type = "text";
    name.maxLength = 20;
    name.placeholder = "Name your background";
    row("1. Name:").appendChild(name);
    let sky = "day";
    const picked = new Set(["clouds", "hills"]);
    const skyRow = row("2. Sky:");
    const skyBtns = Object.entries(SKIES).map(([k, s]) => {
      const b = document.createElement("button");
      b.className = "small";
      b.textContent = s.label;
      b.onclick = () => { sky = k; show(); };
      skyRow.appendChild(b);
      return [k, b];
    });
    const exRow = row("3. Add:");
    const exBtns = Object.entries(EXTRAS).map(([k, label]) => {
      const b = document.createElement("button");
      b.className = "small";
      b.textContent = label;
      b.onclick = () => { if (picked.has(k)) picked.delete(k); else picked.add(k); show(); };
      exRow.appendChild(b);
      return [k, b];
    });
    const preview = document.createElement("canvas");
    preview.width = W;
    preview.height = H;
    Object.assign(preview.style, { width: "320px", maxWidth: "100%", height: "auto", imageRendering: "pixelated", marginTop: "8px", display: "block" });
    box.appendChild(preview);
    const show = () => {
      skyBtns.forEach(([k, b]) => b.classList.toggle("green", k === sky));
      exBtns.forEach(([k, b]) => b.classList.toggle("green", picked.has(k)));
      const px = make(sky, [...picked]);
      const c = preview.getContext("2d");
      px.forEach((col, i) => { c.fillStyle = col; c.fillRect(i % W, Math.floor(i / W), 1, 1); });
    };
    const go = document.createElement("button");
    go.className = "green small";
    go.textContent = "4. Make it, then paint it!";
    go.style.marginTop = "8px";
    go.onclick = () => {
      if (!name.value.trim()) { toast("Give it a name first"); name.focus(); return; }
      onMake(name.value, make(sky, [...picked]));
    };
    box.appendChild(go);
    show();
    return { el: box, focus: () => name.focus() };
  };

  window.BDBgMaker = { make, form, SKIES, EXTRAS };
})();
