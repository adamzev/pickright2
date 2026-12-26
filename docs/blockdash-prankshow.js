// Daddy mode's finish show (his idea): win a level in Daddy Fun Edition and you
// have to sit through a show that's even cooler than the big ending, and much
// longer: four rounds (he asked for 4x longer), each bigger than the last. It keeps
// pretending to be over. It can't be skipped (his pick), but it always ends by itself.
// On low effects nothing flashes or shakes, and there are fewer things flying.
window.BDPrankShow = (() => {
  "use strict";
  const ROUND = 22; // seconds
  const FLY = 0.6, DANCE = 5, FAKE = 9.5, KIDDING = 11.5, SPIN = 13, BANG = 17.5; // when each part starts
  // what changes from round to round; also one more boss dances each time
  const ROUNDS = [
    { dance: "🎵 DANCE BREAK! 🎵", end: "THE END", kidding: "JUST KIDDING! 😜", won: "YOU WON!!!", small: "(but it's not over)" },
    { dance: "🎵 DANCE BREAK 2! 🎵", end: "THE REAL END", kidding: "NOPE! 😹", won: "YOU WON AGAIN!!!", small: "(still not over)" },
    { dance: "🎵 EVEN MORE DANCING! 🎵", end: "OK, REALLY THE END", kidding: "HA HA HA! 🤪", won: "SO MUCH WINNING!!!", small: "(one more time!)" },
    { dance: "🎵 EVERYBODY DANCE! 🎵", end: "GOODBYE, DADDY", kidding: "WE'RE BACK! 🙀", won: "YOU REALLY WON!!!", small: "(but it doesn't count)" },
  ];
  const COLORS = ["#ffd54a", "#ff8a3d", "#e04a2f", "#4fe0d8", "#c58bff", "#ffffff"];
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const ease = (k) => 1 - (1 - k) ** 3;

  // art: { tile(ctx, key, x, y, size), boss(ctx, x, y, w, h), cat, things }
  const scene = (ctx, w, h, time, calm, art) => {
    const round = Math.min(ROUNDS.length - 1, Math.floor(time / ROUND)), t = time - round * ROUND, words = ROUNDS[round];
    const cx = w / 2, cy = h / 2, u = Math.min(w, h) / 10;
    const part = (from, long) => clamp((t - from) / long, 0, 1);
    const tile = (key, x, y, size, turn) => {
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(turn || 0);
      art.tile(ctx, key, -size / 2, -size / 2, size);
      ctx.restore();
    };
    const say = (text, y, size, color, k) => {
      if (k <= 0) return;
      size = Math.min(size, w / (text.length * 0.68));
      ctx.save();
      ctx.translate(cx, y);
      const big = calm ? 1 : 1 + (1 - k) ** 2 * 5;
      ctx.scale(big, big);
      ctx.globalAlpha = k;
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.font = `bold ${size}px ui-monospace, monospace`;
      ctx.fillStyle = "#7a3b00"; ctx.fillText(text, size * 0.07, size * 0.07);
      ctx.fillStyle = color; ctx.fillText(text, 0, 0);
      ctx.restore();
    };
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.globalAlpha = 1;
    ctx.clearRect(0, 0, w, h);
    // the dark comes down like a curtain (every round, so you see the game for a moment and think it's over)
    ctx.fillStyle = "#07070c";
    ctx.fillRect(0, 0, w, h * ease(part(0, FLY)) + 1);
    if (t < FLY) return;

    // stars rushing out of the middle, until it pretends to stop
    if (t < FAKE || t >= SPIN) {
      ctx.fillStyle = "#fff";
      for (let i = 0; i < (calm ? 40 : 140); i++) {
        const k = (t * (calm ? 0.08 : 0.35) + i * 0.7549) % 1, a = i * 2.4, d = k * k * Math.max(w, h) * 0.75;
        ctx.globalAlpha = k;
        ctx.fillRect(cx + Math.cos(a) * d, cy + Math.sin(a) * d, u * 0.1 * k + 1, u * 0.1 * k + 1);
      }
      ctx.globalAlpha = 1;
    }

    if (t < DANCE) {
      // sleeping cats ride TNT rockets across the sky
      const riders = 7 + round * (calm ? 0 : 4);
      for (let i = 0; i < riders; i++) {
        const k = (t - FLY - i * 2.1 / (riders - 1)) / 2.2;
        if (k < 0 || k > 1) continue;
        const left = i % 2, x = (left ? 1 - k : k) * (w + u * 6) - u * 3, y = h * (0.18 + (i * 3 % 7) * 0.11) + Math.sin(t * 5 + i) * u * 0.4;
        for (let p = 1; p < 8; p++) { // the flames
          ctx.globalAlpha = 0.8 - p * 0.1;
          ctx.fillStyle = COLORS[p % 3];
          const s = u * (0.7 - p * 0.06);
          ctx.fillRect(x + (left ? 1 : -1) * p * u * 0.55 - s / 2, y + Math.sin(t * 9 + p) * u * 0.15 - s / 2, s, s);
        }
        ctx.globalAlpha = 1;
        tile("t", x, y, u * 1.4, 0);
        tile(art.cat, x, y - u * 1.1, u * 1.5, 0);
      }
    } else if (t < FAKE) {
      // the TNT Mech dances, with a row of backup dancers
      const up = ease(part(DANCE, 0.8)), beat = (t - DANCE) * Math.PI * 2;
      const mechs = round + 1, fit = Math.min(1, w / (mechs * u * 4.4 + u * 2)), bh = u * 5 * fit, bw = u * 3.75 * fit;
      for (let i = 0; i < mechs; i++) {
        const way = i % 2 ? -1 : 1; // next to each other, they lean opposite ways
        ctx.save();
        ctx.translate(cx + (i - round / 2) * u * 4.4 * fit + Math.sin(beat / 2) * u * (round ? 0.4 : 1.5), h + u * 2 - up * (cy + u * 2.3 - u * 0.4 * Math.abs(Math.sin(beat + i))));
        ctx.rotate(Math.sin(beat / 2) * 0.18 * way);
        art.boss(ctx, -bw / 2, -bh / 2, bw, bh);
        ctx.restore();
      }
      for (let i = 0; i < 8; i++) {
        const hop = Math.abs(Math.sin(beat / 2 + (i % 2) * Math.PI / 2));
        tile(i % 2 ? "t" : art.cat, w * (i + 0.5) / 8, h - up * u * 1.1 - hop * u * 0.9, u * 1.3, Math.sin(beat / 2 + i) * 0.25);
      }
      say(words.dance, u * 1.2, u * 0.9, "#ffd54a", part(DANCE + 0.4, 0.3));
    } else if (t < SPIN) {
      if (t < KIDDING) say(words.end, cy, u * 1.6, "#ffffff", part(FAKE + 0.3, 0.3));
      else say(words.kidding, cy, u * 1.6, "#ffd54a", part(KIDDING, 0.3));
    } else if (t < BANG) {
      // everything is sucked into a whirlpool, while it counts down
      const k = (t - SPIN) / (BANG - SPIN);
      for (let i = 0; i < (calm ? 14 : 40 + round * 12); i++) {
        const far = Math.max(w, h) * 0.7 * (0.25 + (i * 0.7549) % 1) * (1 - k ** 3);
        const a = i * 2.4 + (calm ? k * 3 : k * 4 + k ** 3 * 14);
        tile(art.things[i % art.things.length], cx + Math.cos(a) * far, cy + Math.sin(a) * far, u * (0.8 + (i % 3) * 0.3), a);
      }
      const left = Math.ceil(BANG - t);
      if (left <= 3) say(String(left), cy, u * 3, COLORS[left], clamp((left - (BANG - t)) / 0.25, 0, 1));
    } else {
      const after = t - BANG;
      if (!calm && after < 0.6) ctx.translate(Math.sin(t * 90) * u * 0.3 * (1 - after / 0.6), Math.cos(t * 77) * u * 0.3 * (1 - after / 0.6));
      // fireworks, one after another
      for (let f = 0; f < 9; f++) {
        const age = after - f * 0.42;
        if (age < 0 || age > 1.6) continue;
        const fx = f ? w * (0.12 + (f * 0.37) % 0.76) : cx, fy = f ? h * (0.15 + (f * 0.23) % 0.5) : cy, n = calm ? 14 : f ? 36 : 90;
        for (let i = 0; i < n; i++) {
          const a = i * 2.4, v = u * (f ? 1.5 : 4) * (1 + (i % 5) * 0.4), s = u * (0.12 + (i % 3) * 0.06);
          ctx.globalAlpha = clamp(1.6 - age, 0, 1);
          ctx.fillStyle = COLORS[(i + f) % COLORS.length];
          ctx.fillRect(fx + Math.cos(a) * v * age, fy + Math.sin(a) * v * age + u * 1.5 * age * age, s, s);
        }
      }
      ctx.globalAlpha = 1;
      if (!calm && after < 0.35) { ctx.globalAlpha = 0.85 * (1 - after / 0.35); ctx.fillStyle = "#fff"; ctx.fillRect(-u, -u, w + u * 2, h + u * 2); ctx.globalAlpha = 1; }
      say(words.won, cy - u * 0.8, u * 1.7, "#ffd54a", part(BANG + 0.3, 0.3));
      say(words.small, cy + u * 1.1, u * 0.7, "#ffffff", part(BANG + 2, 0.3));
    }
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.globalAlpha = 1;
  };

  const BEATS = ROUNDS.flatMap((_, round) => [[FLY, "cat"], [1.6, "boom"], [3.2, "cat"], [DANCE, "thud"], [6, "thud"], [7, "thud"], [8, "thud"], [9, "thud"],
    [KIDDING, "cat"], [BANG - 3, "thud"], [BANG - 2, "thud"], [BANG - 1, "thud"], [BANG, "boom"], [BANG + 1.7, "boom"], [BANG + 3, "cat"]].map(([at, sound]) => [at + round * ROUND, sound]));

  const showing = () => !!document.querySelector(".prank-show");
  const play = (art) => {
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
    const finish = () => { if (over) return; over = true; window.removeEventListener("keydown", keys, true); c.remove(); };
    const draw = () => {
      if (over) return;
      const t = time();
      while (beats.length && t >= beats[0][0]) window.BDMusic.sfx(beats.shift()[1]);
      scene(ctx, c.width, c.height, t, calm, art);
      requestAnimationFrame(draw);
    };
    c.style.cursor = "default"; // nothing to click
    window.addEventListener("keydown", keys, true);
    setTimeout(finish, ROUNDS.length * ROUND * 1000); // (not from draw: that stops in a hidden tab)
    draw();
  };
  return { play, showing, scene };
})();
