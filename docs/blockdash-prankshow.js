// Daddy mode's finish show (his idea): win a level in Daddy Fun Edition and you
// have to sit through a movie that's even cooler than the big ending, and much
// longer. It has four scenes, each a very different little world (he asked for that):
//   1. space: cats on rockets, a dance break, a whirlpool, and a pretend ending
//   2. under the sea: a chase, treasure, and something very big and hungry
//   3. the movie "breaks": loading that goes backwards, and too many error windows
//   4. Mega Cat is about to smash the city, but meets a tiny cat, and the buildings
//      are really the computers this code runs on. They say bye, and it explodes
//      (all his ideas)
// It keeps pretending to be over. Only Theo can skip it (his pick), but it always
// ends by itself. On low effects nothing flashes or shakes, and there are fewer
// things flying.
window.BDPrankShow = (() => {
  "use strict";
  const SCENE = 22; // seconds each
  const COLORS = ["#ffd54a", "#ff8a3d", "#e04a2f", "#4fe0d8", "#c58bff", "#ffffff"];
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const ease = (k) => 1 - (1 - k) ** 3;
  const FONT = "ui-monospace, monospace";

  // What every scene draws with. u: a tenth of the screen's short side; t: seconds
  // into this scene. art: { tile, sprite, ratio, cat, fish, chest, chestOpen, things }
  const tools = (ctx, w, h, t, calm, art) => {
    const cx = w / 2, cy = h / 2, u = Math.min(w, h) / 10;
    const part = (from, long) => clamp((t - from) / long, 0, 1);
    const turned = (x, y, turn, flip, f) => {
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(turn || 0);
      if (flip) ctx.scale(-1, 1);
      f();
      ctx.restore();
    };
    // x, y: the middle
    const tile = (key, x, y, size, turn, flip) => turned(x, y, turn, flip, () => art.tile(ctx, key, -size / 2, -size / 2, size));
    // x: the middle, y: the feet; tall: how high
    const sprite = (key, x, y, tall, turn, flip) => {
      const wide = tall * art.ratio(key);
      turned(x, y, turn, flip, () => art.sprite(ctx, key, -wide / 2, -tall, wide, tall));
    };
    const say = (text, y, size, color, k, dark = "#7a3b00") => {
      if (k <= 0) return;
      size = Math.min(size, w / (text.length * 0.68));
      ctx.save();
      ctx.translate(cx, y);
      const big = calm ? 1 : 1 + (1 - k) ** 2 * 5;
      ctx.scale(big, big);
      ctx.globalAlpha = k;
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.font = `bold ${size}px ${FONT}`;
      ctx.fillStyle = dark; ctx.fillText(text, size * 0.07, size * 0.07);
      ctx.fillStyle = color; ctx.fillText(text, 0, 0);
      ctx.restore();
    };
    const fill = (color, x = 0, y = 0, ww = w, hh = h) => { ctx.fillStyle = color; ctx.fillRect(x, y, ww, hh); };
    const sky = (top, bottom) => {
      const g = ctx.createLinearGradient(0, 0, 0, h);
      g.addColorStop(0, top); g.addColorStop(1, bottom);
      fill(g);
    };
    const shake = (from, long) => {
      const k = (t - from) / long;
      if (!calm && k > 0 && k < 1) ctx.translate(Math.sin(t * 90) * u * 0.3 * (1 - k), Math.cos(t * 77) * u * 0.3 * (1 - k));
    };
    const fireworks = (from, first) => {
      for (let f = 0; f < 9; f++) {
        const age = t - from - f * 0.42;
        if (age < 0 || age > 1.6) continue;
        const big = first && !f, fx = big ? cx : w * (0.12 + (f * 0.37) % 0.76), fy = big ? cy : h * (0.15 + (f * 0.23) % 0.5);
        const n = calm ? 14 : big ? 90 : 36;
        for (let i = 0; i < n; i++) {
          const a = i * 2.4, v = u * (big ? 4 : 1.5) * (1 + (i % 5) * 0.4), s = u * (0.12 + (i % 3) * 0.06);
          ctx.globalAlpha = clamp(1.6 - age, 0, 1);
          fill(COLORS[(i + f) % COLORS.length], fx + Math.cos(a) * v * age, fy + Math.sin(a) * v * age + u * 1.5 * age * age, s, s);
        }
      }
      ctx.globalAlpha = 1;
    };
    return { ctx, w, h, t, calm, art, cx, cy, u, part, tile, sprite, say, fill, sky, shake, fireworks };
  };

  // ---- 1. space ----
  const FLY = 0.6, DANCE = 5, FAKE = 9.5, KIDDING = 11.5, SPIN = 13, BANG = 17.5; // when each part starts
  const space = ({ ctx, w, h, t, calm, art, cx, cy, u, part, tile, sprite, say, fill, shake, fireworks }) => {
    fill("#07070c", 0, 0, w, h * ease(part(0, FLY)) + 1); // the dark comes down like a curtain
    if (t < FLY) return;
    if (t < FAKE || t >= SPIN) { // stars rushing out of the middle
      for (let i = 0; i < (calm ? 40 : 140); i++) {
        const k = (t * (calm ? 0.08 : 0.35) + i * 0.7549) % 1, a = i * 2.4, d = k * k * Math.max(w, h) * 0.75;
        ctx.globalAlpha = k;
        fill("#fff", cx + Math.cos(a) * d, cy + Math.sin(a) * d, u * 0.1 * k + 1, u * 0.1 * k + 1);
      }
      ctx.globalAlpha = 1;
    }
    if (t < DANCE) { // sleeping cats ride TNT rockets
      for (let i = 0; i < 7; i++) {
        const k = (t - FLY - i * 0.35) / 2.2;
        if (k < 0 || k > 1) continue;
        const left = i % 2, x = (left ? 1 - k : k) * (w + u * 6) - u * 3, y = h * (0.18 + (i * 3 % 7) * 0.11) + Math.sin(t * 5 + i) * u * 0.4;
        for (let p = 1; p < 8; p++) { // the flames
          const s = u * (0.7 - p * 0.06);
          ctx.globalAlpha = 0.8 - p * 0.1;
          fill(COLORS[p % 3], x + (left ? 1 : -1) * p * u * 0.55 - s / 2, y + Math.sin(t * 9 + p) * u * 0.15 - s / 2, s, s);
        }
        ctx.globalAlpha = 1;
        tile("t", x, y, u * 1.4);
        tile(art.cat, x, y - u * 1.1, u * 1.5);
      }
    } else if (t < FAKE) { // the TNT Mech dances, with backup dancers
      const up = ease(part(DANCE, 0.8)), beat = (t - DANCE) * Math.PI * 2;
      sprite("boss", cx + Math.sin(beat / 2) * u * 1.5, h + u * 5 - up * (cy + u * 2.6 - u * 0.4 * Math.abs(Math.sin(beat))), u * 5, Math.sin(beat / 2) * 0.18);
      for (let i = 0; i < 8; i++) {
        const hop = Math.abs(Math.sin(beat / 2 + (i % 2) * Math.PI / 2));
        tile(i % 2 ? "t" : art.cat, w * (i + 0.5) / 8, h - up * u * 1.1 - hop * u * 0.9, u * 1.3, Math.sin(beat / 2 + i) * 0.25);
      }
      say("🎵 DANCE BREAK! 🎵", u * 1.2, u * 0.9, "#ffd54a", part(DANCE + 0.4, 0.3));
    } else if (t < KIDDING) say("THE END", cy, u * 1.6, "#ffffff", part(FAKE + 0.3, 0.3));
    else if (t < SPIN) say("JUST KIDDING! 😜", cy, u * 1.6, "#ffd54a", part(KIDDING, 0.3));
    else if (t < BANG) { // everything is sucked into a whirlpool, while it counts down
      const k = (t - SPIN) / (BANG - SPIN);
      for (let i = 0; i < (calm ? 14 : 40); i++) {
        const far = Math.max(w, h) * 0.7 * (0.25 + (i * 0.7549) % 1) * (1 - k ** 3);
        const a = i * 2.4 + (calm ? k * 3 : k * 4 + k ** 3 * 14);
        tile(art.things[i % art.things.length], cx + Math.cos(a) * far, cy + Math.sin(a) * far, u * (0.8 + (i % 3) * 0.3), a);
      }
      const left = Math.ceil(BANG - t);
      if (left <= 3) say(String(left), cy, u * 3, COLORS[left], clamp((left - (BANG - t)) / 0.25, 0, 1));
    } else {
      const after = t - BANG;
      shake(BANG, 0.6);
      fireworks(BANG, true);
      if (!calm && after < 0.35) { ctx.globalAlpha = 0.85 * (1 - after / 0.35); fill("#fff", -u, -u, w + u * 2, h + u * 2); ctx.globalAlpha = 1; }
      say("YOU WON!!!", cy - u * 0.8, u * 1.7, "#ffd54a", part(BANG + 0.3, 0.3));
      say("(but it's not over)", cy + u * 1.1, u * 0.7, "#ffffff", part(BANG + 2, 0.3));
    }
  };

  // ---- 2. under the sea ----
  const CHASE = 1.5, TREASURE = 8.5, EYES = 14, GULP = 17.2;
  const sea = ({ ctx, w, h, t, calm, art, cx, cy, u, part, tile, sprite, say, fill, sky, shake }) => {
    const closing = ease(part(GULP + 0.9, 0.5));
    // the water pours in from the bottom, over the end of space
    fill("#07070c");
    ctx.save();
    const top = h * (1 - ease(part(0, 1.4)));
    ctx.beginPath();
    ctx.moveTo(0, h);
    for (let x = 0; x <= w + 20; x += 20) ctx.lineTo(x, top + (top > 0 ? Math.sin(x / u + t * 6) * u * 0.25 : -1));
    ctx.lineTo(w, h);
    ctx.clip();
    sky("#1e88c9", "#062a4d");
    for (let i = 0; i < 5; i++) { // sunshine from above
      const x = w * (0.1 + i * 0.22) + Math.sin(t * 0.5 + i) * u;
      ctx.globalAlpha = 0.09;
      ctx.fillStyle = "#fff";
      ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x + u, 0); ctx.lineTo(x - u, h); ctx.lineTo(x - u * 4, h); ctx.fill();
    }
    ctx.globalAlpha = 1;
    fill("#d9c27a", 0, h - u * 0.9, w, u);
    for (let i = 0; i < 14; i++) for (let j = 0; j < 4 + (i * 7) % 5; j++) { // seaweed, swaying
      fill(i % 2 ? "#2f9e5b" : "#1f7a4a", w * (i + 0.5) / 14 + Math.sin(t * 1.6 + i + j * 0.5) * j * u * 0.07, h - u * (1.1 + j * 0.4), u * 0.25, u * 0.42);
    }
    for (let i = 0; i < (calm ? 15 : 40); i++) { // bubbles
      const k = (t * 0.16 + i * 0.7549) % 1, s = u * (0.12 + (i % 4) * 0.07);
      ctx.globalAlpha = 0.5;
      ctx.strokeStyle = "#cdefff";
      ctx.lineWidth = Math.max(1, u * 0.04);
      ctx.strokeRect(w * ((i * 0.381) % 1) + Math.sin(t * 2 + i) * u * 0.2, h * (1.05 - k * 1.1), s, s);
    }
    ctx.globalAlpha = 1;

    // little fish, a school going each way
    const scared = part(EYES, 1); // they all rush off
    for (let i = 0; i < 16; i++) {
      const way = i % 2 ? -1 : 1, k = ((t * 0.09 + i * 0.7549) % 1), x = (way > 0 ? k : 1 - k) * (w + u * 4) - u * 2 + way * scared * scared * w * 1.5;
      tile(art.fish, x, h * (0.12 + ((i * 0.381) % 1) * 0.7) + Math.sin(t * 2 + i) * u * 0.25, u * 0.7, Math.sin(t * 5 + i) * 0.12, way < 0);
    }
    if (t < TREASURE) { // a cat chases a fish... then the fish's big friend chases the cat
      const first = (t - CHASE) / 3, back = (t - CHASE - 3.4) / 3.2;
      const paddle = Math.sin(t * 14) * 0.15;
      if (first > 0 && first < 1) {
        const x = first * (w + u * 10) - u * 2;
        tile(art.fish, x, cy + Math.sin(t * 4) * u * 0.5, u * 1.1, 0);
        sprite("petCat", x - u * 3.6, cy + u + Math.sin(t * 4 - 0.8) * u * 0.5, u * 2, paddle);
      }
      if (back > 0 && back < 1) {
        const x = (1 - back) * (w + u * 16) - u * 9;
        sprite("petCat", x, cy + u + Math.sin(t * 6) * u * 0.5, u * 2, paddle, true);
        tile(art.fish, x + u * 5.8, cy + Math.sin(t * 3) * u * 0.3, u * 6, Math.sin(t * 5) * 0.06, true);
      }
      say(back > 0 ? "WRONG WAY!!!" : "🐟 UNDER THE SEA 🐟", u * 1.2, u * 0.9, "#ffffff", back > 0 ? clamp(back / 0.1, 0, 1) : part(1.5, 0.3), "#04203a");
    } else if (t < EYES) { // treasure sinks down and opens
      const down = part(TREASURE, 2), open = t > TREASURE + 2.4, y = -u * 2 + (h - u * 1.9 + u * 2) * down;
      if (open) for (let i = 0; i < 26; i++) { // it all floats away, of course
        const age = t - TREASURE - 2.4 - i * 0.1;
        if (age < 0) continue;
        tile(["d", "$", "+"][i % 3], cx + Math.sin(age * 2 + i * 2.4) * u * (0.6 + age * 1.6), y - age * age * u * 0.5 - age * u, u * 0.8, Math.sin(age * 3 + i) * 0.4);
      }
      tile(open ? art.chestOpen : art.chest, cx, y, u * 2.2, open ? 0 : Math.sin(t * 3) * 0.2 * (1 - down));
      say(t > TREASURE + 4 ? "HEY! COME BACK!" : "TREASURE!!!", u * 1.2, u, "#ffd54a", t > TREASURE + 4 ? part(TREASURE + 4, 0.3) : part(TREASURE + 2.4, 0.3), "#04203a");
    } else { // it gets dark, two eyes open, and then...
      ctx.globalAlpha = 0.8 * part(EYES, 1);
      fill("#010a16");
      ctx.globalAlpha = 1;
      const lids = ease(part(EYES + 1, 0.5)) * (Math.abs(t - EYES - 2.2) < 0.1 ? 0.1 : 1), near = 1 + part(EYES + 1.5, 1.7) * 1.2;
      if (t < GULP + 0.9) for (const side of [-1, 1]) {
        const ex = cx + side * u * 1.9 * near, s = u * 1.5 * near;
        fill("#ffe98a", ex - s / 2, cy - s * lids / 2, s, s * lids);
        fill("#101010", ex - s * 0.14, cy - s * lids * 0.42, s * 0.28, s * lids * 0.84);
      }
      if (t < GULP) say("...WHAT WAS THAT?", h - u * 1.6, u * 0.8, "#ffffff", part(EYES + 1.6, 0.3), "#000");
      const bite = part(GULP, 0.9) ** 3; // the mouth: teeth from above and below
      if (bite) for (const side of [0, 1]) for (let i = 0; i < 9; i++) {
        const tw = w / 9, edge = side ? h - cy * bite : cy * bite;
        fill("#3a0d1c", i * tw, side ? edge : 0, tw + 1, side ? h - edge + 1 : edge);
        ctx.fillStyle = "#fff";
        ctx.beginPath(); ctx.moveTo(i * tw, edge); ctx.lineTo((i + 1) * tw, edge); ctx.lineTo((i + 0.5) * tw, edge + (side ? -1 : 1) * u * 1.3 * (1 - closing)); ctx.fill();
      }
    }
    ctx.restore();
    if (closing) {
      shake(GULP + 0.9, 0.5);
      ctx.globalAlpha = closing; fill("#07070c", -u, -u, w + u * 2, h + u * 2); ctx.globalAlpha = 1;
      say("GULP!", cy - u * 0.5, u * 2.4, "#ff8a3d", part(GULP + 1, 0.25), "#3a0d1c");
      say("the end (it ate the movie)", cy + u * 1.4, u * 0.6, "#ffffff", part(GULP + 2.4, 0.3), "#3a0d1c");
    }
  };

  // ---- 3. the movie breaks ----
  const FIX = 4, WINDOWS = 11, SWEEP = 17;
  const OOPS = ["ERROR", "MEOW", "OOPS", "TOO SILLY", "NO CHEESE", "ERROR ERROR", "WHO DID THAT?", "404 DADS"];
  const broken = ({ ctx, w, h, t, calm, art, cx, cy, u, part, tile, sprite, say, fill }) => {
    fill("#1546b0");
    const left = cx - Math.min(w * 0.42, u * 7), size = Math.min(u * 0.5, w / 32);
    const line = (text, y, s = size, color = "#fff") => {
      ctx.textAlign = "left"; ctx.textBaseline = "middle"; ctx.fillStyle = color;
      ctx.font = `bold ${s}px ${FONT}`;
      ctx.fillText(text, left, y);
    };
    const typed = (text, from) => text.slice(0, Math.max(0, Math.floor((t - from) * 28)));
    line(":(", h * 0.18, u * 1.7);
    line(typed("The movie broke.", 0.8), h * 0.36, size * 1.3);
    line(typed("Reason: a cat sat on it.", 1.8), h * 0.44);
    tile(art.cat, left + Math.min(w * 0.7, u * 11), h * 0.2, u * 2.4);
    if (t > FIX) {
      // up to 99%, stuck there, and then all the way back
      const up = part(FIX + 0.4, 2.4), back = part(FIX + 4.6, 2.2);
      const pct = Math.round(99 * ease(up) - 122 * back), bar = Math.min(w * 0.84, u * 14);
      line(back ? "Oh no. Un-fixing the movie..." : up === 1 ? "Almost there..." : "Fixing the movie...", h * 0.58);
      fill("#0b2a70", left, h * 0.64, bar, u * 0.8);
      fill("#7ee07e", left, h * 0.64, bar * Math.max(0, pct) / 100, u * 0.8);
      line(pct + "%", h * 0.64 + u * 1.3);
    }
    if (t > WINDOWS) { // error windows pile up, until a cat pushes them all away
      const push = part(SWEEP, 2.6), front = push * (w + u * 9) - u * 4, n = calm ? 14 : 26;
      const ww = Math.min(u * 5, w * 0.5), hh = u * 2.6;
      for (let i = 0; i < n; i++) {
        const at = WINDOWS + 5 * (1 - (1 - i / n) ** 0.6); // faster and faster
        if (t < at) break;
        const pop = ease(clamp((t - at) / 0.15, 0, 1));
        const x = Math.max((w - ww) * ((i * 0.618 + 0.1) % 1), push ? front + u * 1.2 + (i % 5) * u * 0.2 : 0), y = (h - hh) * ((i * 0.7549 + 0.2) % 1);
        if (x > w) continue;
        ctx.save();
        ctx.translate(x + ww / 2, y + hh / 2);
        ctx.scale(pop, pop);
        fill("#1c1c28", -ww / 2 + u * 0.1, -hh / 2 + u * 0.1, ww, hh);
        fill("#d6d3df", -ww / 2, -hh / 2, ww, hh);
        fill(i % 3 ? "#5b4bb5" : "#c23b3b", -ww / 2, -hh / 2, ww, u * 0.6);
        ctx.textAlign = "left"; ctx.textBaseline = "middle";
        ctx.font = `bold ${u * 0.36}px ${FONT}`;
        ctx.fillStyle = "#fff"; ctx.fillText(OOPS[i % OOPS.length], -ww / 2 + u * 0.2, -hh / 2 + u * 0.32);
        ctx.fillText("x", ww / 2 - u * 0.4, -hh / 2 + u * 0.3);
        art.tile(ctx, art.things[i % art.things.length], -ww / 2 + u * 0.3, -u * 0.35, u * 1.2);
        fill("#f4f2fa", ww / 2 - u * 2, u * 0.25, u * 1.6, u * 0.6);
        ctx.fillStyle = "#1c1c28"; ctx.fillText(i % 2 ? "OK" : "MEOW", ww / 2 - u * 1.85, u * 0.57);
        ctx.restore();
      }
      if (push && push < 1) sprite("petCat", front, h - u * 0.2, u * 6.5, Math.sin(t * 9) * 0.05);
      if (push === 1) { fill("#1546b0"); say("✅ FIXED BY CAT", cy, u * 1.4, "#ffffff", part(SWEEP + 2.6, 0.3), "#0b2a70"); }
    }
  };

  // ---- 4. Mega Cat in the city ----
  const WALK = 1, SMASH = 5.2, TINY = 7, REVEAL = 10.5, BYE = 15, KABOOM = 17.6;
  // on the screens: this movie's own code, more or less
  const CODE = ["const cat = MEGA;", "if (dad.isWatching) {", "  movie.time *= 4;", "  skip = false;", "}", "tile(\"t\", x, y, u);", "sprite(\"petCat\", x);",
    "while (dad.waits) {", "  meow();", "}", "pct = pct - 122;", "// do not explode", "city.explode(17.6);", "say(\"BYE!\");", "return \"doesn't count\";", "ERRORS []"];
  const city = ({ ctx, w, h, t, calm, art, cx, cy, u, part, sprite, say, fill, sky, shake, fireworks }) => {
    const street = h - u * 0.8, after = t - KABOOM, gone = after > 0;
    sky("#5a2a83", "#ff9a5a");
    fill("#ffe08a", cx - u * 1.6, h * 0.34, u * 3.2, u * 3.2); // the sun
    ctx.globalAlpha = part(REVEAL, 1.5) * 0.8; sky("#04140c", "#0c3a24"); ctx.globalAlpha = 1; // computer light
    if (gone) shake(KABOOM, 1.4);
    else if (t < SMASH) shake(Math.floor(t * 1.5) / 1.5, 0.35); // stomp, stomp

    const rise = ease(part(0, 1)), n = 7, bw = w / n;
    for (let i = 0; i < n; i++) { // the buildings, which turn out to be computers
      const bh = u * (4 + ((i * 3 + 1) % 4) * 0.8) * rise, x = i * bw + bw * 0.04, wide = bw * 0.92, y = street - bh;
      const on = part(REVEAL + ((i * 3) % n) * 0.22, 0.35); // one after another, all over the place
      ctx.save();
      if (gone) { // each one flies off its own way
        const a = -Math.PI / 2 + (i - (n - 1) / 2) * 0.35, far = u * 11 * after;
        ctx.translate(x + wide / 2 + Math.cos(a) * far, y + bh / 2 + Math.sin(a) * far + u * 5 * after * after);
        ctx.rotate((i % 2 ? 1 : -1) * after * (calm ? 0.8 : 2.5));
        ctx.translate(-x - wide / 2, -y - bh / 2);
      }
      fill(on ? "#c9c5d6" : "#3b2358", x, y, wide, bh + (gone ? 0 : u));
      if (on < 1) for (let c = 0; c < 4; c++) for (let q = 0; q < Math.floor(bh / u / 0.7); q++) {
        if ((i * 5 + c * 3 + q * 7) % 4) fill("#ffd98a", x + wide * (0.1 + c * 0.22), y + u * (0.25 + q * 0.7), wide * 0.12, u * 0.3);
      }
      if (on) { // a screen, with code going up it
        const px = u * 0.2, sw = wide - px * 2, sh = (bh - u * 0.9) * on;
        fill("#06130c", x + px, y + px, sw, sh);
        ctx.save();
        ctx.beginPath(); ctx.rect(x + px, y + px, sw, sh); ctx.clip();
        const size = u * 0.27, row = size * 1.5, up = t * (calm ? 0.8 : 2.2) + i * 5;
        ctx.font = `bold ${size}px ${FONT}`; ctx.textAlign = "left"; ctx.textBaseline = "top";
        for (let q = 0; q < sh / row + 1; q++) {
          ctx.fillStyle = (q + Math.floor(up)) % 5 ? "#5df08f" : "#c8ffd8";
          ctx.fillText(CODE[(q + Math.floor(up) + i * 3) % CODE.length], x + px * 1.6, y + px + (q - up % 1) * row);
        }
        ctx.restore();
        fill("#ff5a5a", x + wide - u * 0.5, y + bh - u * 0.45, u * 0.2, u * 0.2); // its little light
      }
      ctx.restore();
    }

    // Mega Cat stomps in, gets ready to smash, and stops
    const step = t < WALK + 4 ? Math.abs(Math.sin(t * 4.7)) * u * 0.4 : 0;
    const crouch = part(SMASH, 0.6) * (1 - part(TINY, 0.3)), look = ease(part(TINY + 0.6, 0.8)) * (1 - part(BYE - 0.6, 0.5));
    const wave = t > BYE && !gone ? Math.abs(Math.sin(t * 7)) * u * 0.25 : 0;
    const megaX = -u * 5 + (cx - u * 2.6 + u * 5) * ease(part(WALK, 4)) + look * u * 0.5;
    const tinyX = w + u - (w + u - cx - u * 3) * part(TINY, 1.8), hop = t < TINY + 1.8 ? Math.abs(Math.sin(t * 12)) * u * 0.15 : wave;
    if (!gone) {
      sprite("petCat", megaX - crouch * u * 0.6, street + u * 0.3 - step - crouch * u * 1.2 - wave, u * 5.5, Math.sin(t * 4.7) * 0.03 - crouch * 0.28 + look * 0.1);
      fill("#15101f", 0, street + u * 0.25, w, u);
      if (t > TINY) sprite("petCat", tinyX, h - u * 0.12 - hop, u * 1.1, 0, true);
      if (t < TINY) for (let i = 0; i < 8; i++) { // everybody runs
        const x = ((t * 0.17 + i * 0.7549) % 1) * (w + u * 2) - u;
        sprite(i % 3 ? "player" : "zombie", x, h - u * 0.15 - Math.abs(Math.sin(t * 12 + i)) * u * 0.25, u * 0.75);
      }
    } else { // the two cats fly off together, waving
      const fly = after * u * 5, small = Math.max(0.25, 1 - after * 0.3);
      sprite("petCat", megaX + fly * 0.35, street - fly * 1.1, u * 5.5 * small, -after * 0.5);
      sprite("petCat", tinyX + fly * 0.5, street - fly * 1.2, u * 1.1, after * 2, true);
    }

    // what they say, in a bubble with its tail at x, y
    const bubble = (text, x, y, size, k) => {
      if (k <= 0) return;
      ctx.save();
      ctx.font = `bold ${size}px ${FONT}`;
      const wide = ctx.measureText(text).width + size, tall = size * 1.6;
      ctx.translate(clamp(x, wide / 2 + 4, w - wide / 2 - 4), y);
      ctx.scale(k, k);
      fill("#fff", -wide / 2, -tall - size * 0.4, wide, tall);
      fill("#fff", -size * 0.2, -size * 0.45, size * 0.4, size * 0.45);
      ctx.fillStyle = "#1c1c28"; ctx.textAlign = "center"; ctx.textBaseline = "middle";
      ctx.fillText(text, 0, -tall / 2 - size * 0.4);
      ctx.restore();
    };
    const megaTop = street - u * 5.4, tinyTop = h - u * 1.4;
    if (t > TINY + 1.9 && t < REVEAL) bubble("mew", tinyX, tinyTop, u * 0.45, ease(part(TINY + 1.9, 0.2)));
    if (t > BYE && !gone) {
      bubble("BYE!", megaX + u * 2.6, megaTop, u * 0.95, ease(part(BYE, 0.2)));
      bubble("bye!", tinyX, tinyTop, u * 0.45, ease(part(BYE + 0.9, 0.2)));
    }

    const title = (text, from, color = "#ffffff") => say(text, u * 1.1, u * 0.9, color, part(from, 0.3), "#1a0a2a");
    if (t < SMASH) title("OH NO! MEGA CAT!", WALK + 1);
    else if (t < TINY) title("IT'S GOING TO SMASH THE CITY!!!", SMASH, "#ff8a3d");
    else if (t < REVEAL) title(t < TINY + 1.9 ? "...huh?" : "A TINY CAT!", t < TINY + 1.9 ? TINY + 0.2 : TINY + 1.9, "#ffd54a");
    else if (t < REVEAL + 2.2) title("WAIT... THOSE AREN'T BUILDINGS", REVEAL + 0.4);
    else if (t < BYE) title("THIS MOVIE RUNS ON THOSE COMPUTERS!", REVEAL + 2.2, "#5df08f");

    if (gone) {
      for (let i = 0; i < (calm ? 30 : 110); i++) { // bits of computer and code
        const a = i * 2.4, v = u * (3 + (i * 37 % 11)), x = cx + Math.cos(a) * v * after, y = street - u * 2 + Math.sin(a) * v * after + u * 2 * after * after;
        ctx.globalAlpha = clamp(2.6 - after, 0, 1);
        if (i % 3) fill(COLORS[i % 4], x, y, u * (0.15 + (i % 4) * 0.09), u * (0.15 + (i % 4) * 0.09));
        else { ctx.fillStyle = "#5df08f"; ctx.font = `bold ${u * 0.5}px ${FONT}`; ctx.fillText("{}();=<>01"[i % 10], x, y); }
      }
      ctx.globalAlpha = part(KABOOM + 1, 1.2) * 0.9; fill("#07070c", -u, -u, w + u * 2, h + u * 2); ctx.globalAlpha = 1; // the lights go out
      if (!calm && after < 0.4) { ctx.globalAlpha = 0.85 * (1 - after / 0.4); fill("#fff", -u, -u, w + u * 2, h + u * 2); ctx.globalAlpha = 1; }
      fireworks(KABOOM + 0.4);
      say("KABOOM!!!", cy - u * 0.8, u * 2.2, "#ff8a3d", part(KABOOM + 0.15, 0.25), "#5a1408");
      say("(you won, but it doesn't count)", cy + u * 1.3, u * 0.7, "#ffffff", part(KABOOM + 2, 0.3), "#1a0a2a");
    }
  };

  // each scene with its sounds: [when, which]
  const SCENES = [
    [space, [[FLY, "cat"], [1.6, "boom"], [3.2, "cat"], [DANCE, "thud"], [6, "thud"], [7, "thud"], [8, "thud"], [9, "thud"], [KIDDING, "cat"],
      [BANG - 3, "thud"], [BANG - 2, "thud"], [BANG - 1, "thud"], [BANG, "boom"], [BANG + 1.7, "boom"], [BANG + 3, "cat"]]],
    [sea, [[0.2, "drop"], [0.8, "drop"], [CHASE + 1, "cat"], [CHASE + 3.6, "cat"], [CHASE + 4.6, "cat"], [TREASURE + 2, "thud"], [TREASURE + 2.4, "door"],
      [TREASURE + 3, "galaxy"], [TREASURE + 4, "galaxy"], [EYES + 0.9, "creak"], [GULP, "dragon"], [GULP + 0.9, "thud"], [GULP + 2.4, "frog"]]],
    [broken, [[0, "crash"], [0.8, "glitch"], [1.8, "glitch"], [2.8, "cat"], [FIX + 0.4, "galaxy"], [FIX + 4.6, "crash"], [WINDOWS, "glitch"], [WINDOWS + 1, "glitch"],
      [WINDOWS + 2, "glitch"], [WINDOWS + 2.8, "crash"], [WINDOWS + 3.6, "glitch"], [WINDOWS + 4.2, "crash"], [SWEEP, "cat"], [SWEEP + 1.2, "cat"], [SWEEP + 2.6, "galaxy"]]],
    [city, [[WALK + 0.7, "thud"], [WALK + 1.4, "thud"], [WALK + 2.1, "thud"], [WALK + 2.8, "thud"], [SMASH, "dragon"], [TINY, "creak"], [TINY + 1.9, "cat"],
      [REVEAL, "glitch"], [REVEAL + 0.6, "glitch"], [REVEAL + 1.2, "glitch"], [REVEAL + 2.2, "galaxy"], [BYE, "cat"], [BYE + 0.9, "cat"],
      [KABOOM, "boom"], [KABOOM + 1.2, "boom"], [KABOOM + 2, "crash"]]],
  ];
  const BEATS = SCENES.flatMap(([, beats], i) => beats.map(([at, sound]) => [at + i * SCENE, sound]));

  const scene = (ctx, w, h, time, calm, art) => {
    const i = Math.min(SCENES.length - 1, Math.floor(time / SCENE));
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.globalAlpha = 1;
    ctx.clearRect(0, 0, w, h);
    ctx.save();
    SCENES[i][0](tools(ctx, w, h, time - i * SCENE, calm, art));
    ctx.restore();
    ctx.globalAlpha = 1;
  };

  const showing = () => !!document.querySelector(".prank-show");
  // canSkip: the detector knows it's Theo (blockdash-detector.js)
  const play = (art, canSkip) => {
    if (showing()) return;
    const c = document.createElement("canvas");
    c.className = "deal-show prank-show";
    c.width = innerWidth; c.height = innerHeight;
    document.body.appendChild(c);
    const ctx = c.getContext("2d"), calm = window.BDEffects.calm(), start = performance.now(), beats = BEATS.slice();
    const time = () => (performance.now() - start) / 1000;
    let over = false;
    // the game's keys wait until it's over; the browser's own (F5, Ctrl+R, Ctrl+W) still work
    const keys = (e) => { e.stopImmediatePropagation(); if (!e.ctrlKey && !e.metaKey && !e.altKey && !/^F\d/.test(e.key)) e.preventDefault(); };
    let skip = null;
    const finish = () => { if (over) return; over = true; window.removeEventListener("keydown", keys, true); c.remove(); if (skip) skip.remove(); };
    if (canSkip) {
      skip = document.createElement("button");
      skip.className = "small movie-skip";
      skip.textContent = "⏭ Skip";
      skip.onclick = finish;
      document.body.appendChild(skip);
    }
    const draw = () => {
      if (over) return;
      requestAnimationFrame(draw); // (first, so a mistake in a scene can't stop the rest)
      const t = time();
      while (beats.length && t >= beats[0][0]) window.BDMusic.sfx(beats.shift()[1]);
      scene(ctx, c.width, c.height, t, calm, art);
    };
    c.style.cursor = "default"; // nothing to click
    window.addEventListener("keydown", keys, true);
    setTimeout(finish, SCENES.length * SCENE * 1000); // (not from draw: that stops in a hidden tab)
    draw();
  };
  return { play, showing, scene };
})();
