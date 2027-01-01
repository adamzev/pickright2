// 🤖 Robot in the Level Maker (Adam's idea): a robot plays the level, and its way
// through is drawn on the level as a dotted line, so you can see where jumps land.
// Only on this computer: the robot runs in robot/serve.js (npm run servers).
window.BDRobotLine = (() => {
  "use strict";
  const AT = "http://localhost:8766/solve";
  const PW = 0.7, PH = 0.9; // the player's size in blocks

  const make = (tag, cls, text) => { const n = document.createElement(tag); if (cls) n.className = cls; if (text) n.textContent = text; return n; };

  // level(): the level as ▶ Test would play it. mode(): the mode to play in. rows(): just its blocks
  const attach = ({ level, mode, rows }) => {
    const button = make("button", "", "🤖 Robot"), line = make("p", "hint robot-line");
    button.title = "Watch where a robot would go";
    line.hidden = true;
    let run = null, was = "", asking = null, note = "", ranIn = "";
    let soFar = null; // { deaths, path } while it's trying; the deaths stay with the finished line
    const say = (text) => { note = text; line.textContent = text; line.hidden = !text; };
    const stop = () => { if (asking) { clearInterval(asking.tick); asking.abort.abort(); asking = null; } };
    // the answer comes in lines: how it's going so far, then how it ended
    const listen = async (res, me) => {
      const reader = res.body.getReader(), text = new TextDecoder();
      let rest = "", last = null;
      for (;;) {
        const { done, value } = await reader.read();
        const lines = (rest + (done ? "\n" : text.decode(value, { stream: true }))).split("\n");
        rest = lines.pop();
        for (const l of lines) {
          if (!l) continue;
          const o = JSON.parse(l);
          if (!o.soFar) last = o;
          else if (asking === me) {
            for (const [x, y] of o.soFar.deaths) soFar.deaths.set(Math.round(x * 4) + "," + Math.round(y * 4), [x, y]); // (one mark for each spot)
            soFar.path = o.soFar.path;
          }
        }
        if (done) return last || { error: "failed" };
      }
    };
    const rest = () => { button.textContent = run ? "🤖 Hide line" : "🤖 Robot"; };

    const words = (r) => {
      if (r.beaten) {
        return (r.boss ? "The robot got to the boss" : "The robot beat it") +
          (r.person ? "." : ", but only with perfect timing. That could be too hard for a person.") +
          " Big squares are where it landed. Red dots are where it died on the way to finding it.";
      }
      return (r.minigame ? "The robot can't play minigames, so it stopped at the X." : "The robot got stuck at the X. Red dots are where it died. It isn't always right: it can miss a clever way.");
    };
    const ask = async () => {
      const me = asking = { abort: new AbortController(), from: Date.now() };
      const tick = () => {
        if (!button.isConnected) { stop(); return; } // left the Level Maker
        button.textContent = `🤖 Stop (${Math.round((Date.now() - me.from) / 1000)}s)`;
      };
      me.tick = setInterval(tick, 500);
      tick();
      soFar = { deaths: new Map(), path: [] };
      say("The robot is trying your level. Red dots are where it died. It can take up to a minute.");
      const asked = rows().join(""), askedIn = mode();
      let art = null;
      try { art = JSON.parse(localStorage.getItem("blockdash_art_v1")); } catch (e) { /* no drawings */ } // (only read)
      let r;
      try {
        const lvl = level();
        r = await listen(await fetch(AT, { method: "POST", signal: me.abort.signal, body: JSON.stringify({ level: lvl, art, mode: askedIn, live: true }) }), me);
      } catch (e) { r = { error: "offline" }; }
      if (asking !== me) return; // stopped
      stop();
      if (r.error) {
        soFar = null;
        say({ offline: "The robot isn't running. Start it with: npm run servers", memory: "The computer is too busy for the robot right now. Close something and try again." }[r.error]
          || "The robot couldn't finish this one.");
      } else {
        run = r;
        was = asked;
        ranIn = askedIn;
        say(words(r));
      }
      rest();
      changed();
    };
    button.onclick = () => {
      if (asking) { stop(); soFar = null; say(""); } else if (run) { run = soFar = null; say(""); } else { ask(); return; }
      rest();
    };
    // the level was changed: the line stays, to build along, but it's from before
    const changed = () => {
      if (!run) return;
      const old = rows().join("") !== was;
      line.textContent = old ? "This line is from before you changed the level. Hide it and press Robot again for a new one." : note;
    };

    const square = (ctx, x, y, size, color) => {
      const s = Math.round(size), l = Math.round(x - s / 2), t = Math.round(y - s / 2);
      ctx.fillStyle = "#14141a";
      ctx.fillRect(l - 2, t - 2, s + 4, s + 4);
      ctx.fillStyle = color;
      ctx.fillRect(l, t, s, s);
    };
    const draw = (ctx, ts) => {
      if (!run && !soFar) return;
      ctx.save();
      if (soFar) for (const [x, y] of soFar.deaths.values()) square(ctx, (x + PW / 2) * ts, (y + PH / 2) * ts, ts / 7, "#ff5a5a");
      if (!run) {
        for (const [x, y, boss] of soFar.path) if (!boss) square(ctx, (x + PW / 2) * ts, (y + PH / 2) * ts, ts / 9, "#ffd54a");
        ctx.restore();
        return;
      }
      const path = run.path.filter((p) => !p[2]); // (not the boss arena: that's another place)
      for (const [x, y] of path) square(ctx, (x + PW / 2) * ts, (y + PH / 2) * ts, ts / 9, "#ffd54a");
      for (const [x, y] of run.lands) square(ctx, (x + PW / 2) * ts, (y + PH) * ts - ts / 7, ts / 3.5, "#6ff2ff");
      const end = path[path.length - 1];
      if (!run.beaten && end) {
        const u = Math.round(ts / 7), cx = Math.round((end[0] + PW / 2) * ts), cy = Math.round((end[1] + PH / 2) * ts);
        for (const [color, grow] of [["#14141a", 2], ["#ff5a5a", 0]]) {
          ctx.fillStyle = color;
          for (let i = -2; i <= 2; i++) for (const j of [i, -i]) ctx.fillRect(cx + i * u - u / 2 - grow, cy + j * u - u / 2 - grow, u + 2 * grow, u + 2 * grow);
        }
      }
      ctx.restore();
    };
    // for the photo: what the robot's line on the level means, and where it pressed jump
    const info = () => {
      if (asking) return { words: "The robot was still trying when this was taken: " + line.textContent, presses: [] };
      if (!run) return { words: "", presses: [] };
      const old = rows().join("") !== was;
      return { words: (old ? "THE LEVEL WAS CHANGED AFTER THE ROBOT PLAYED IT, so its line can be wrong. " : "") + `Robot, in ${ranIn} mode: ${words(run)}` +
        (run.presses ? " Green arrows are where it pressed jump." : ""), presses: run.presses || [] };
    };
    return { button, line, draw, changed, info };
  };

  // 📷 Photo (Adam's idea): all of the level as the Level Maker shows it, with the
  // robot's line, as one picture to look over with an agent. A long level is cut
  // into strips, one under the other, with the block numbers along the sides.
  // from: the Level Maker's canvas. ts: pixels in a block there. title, words: what goes on top.
  const MOST = 7800, EDGE = 30, GAP = 14, LINE = 20; // (agents can't open pictures over 8000 pixels)
  const photo = ({ from, ts, title, words, presses }) => {
    const cols = Math.round(from.width / ts), rows = Math.round(from.height / ts);
    // as many strips as makes it closest to square: that shrinks the least
    const size = (n) => Math.max(Math.ceil(cols / n) + 1, n * (rows + 1.5) + 4);
    let n = 1;
    for (let i = 2; i <= Math.ceil(cols / 12); i++) if (size(i) < size(n)) n = i;
    const wide = Math.ceil(cols / n), t = Math.max(4, Math.min(ts, 36, Math.floor((MOST - 300) / size(n))));
    const out = make("canvas"), ctx = out.getContext("2d");
    out.width = Math.max(700, EDGE * 2 + wide * t);
    const font = (px) => { ctx.font = `bold ${px}px ui-monospace, Consolas, monospace`; };
    font(14);
    const lines = [];
    for (const text of [title, words, "Numbers are blocks across and down, counting from 0."]) {
      let l = "";
      for (const w of text.split(" ").filter(Boolean)) {
        if (l && ctx.measureText(l + " " + w).width > out.width - EDGE * 2) { lines.push(l); l = w; } else l = l ? l + " " + w : w;
      }
      if (l) lines.push(l);
    }
    const top = EDGE / 2 + lines.length * LINE, each = LINE + rows * t + GAP;
    out.height = Math.ceil(top + n * each);
    ctx.fillStyle = "#14141a";
    ctx.fillRect(0, 0, out.width, out.height);
    ctx.fillStyle = "#ffffff";
    ctx.textBaseline = "top";
    font(14);
    lines.forEach((l, i) => ctx.fillText(l, EDGE, EDGE / 2 + i * LINE));
    ctx.imageSmoothingQuality = "high";
    const every = t >= 14 ? 5 : 10;
    for (let s = 0; s < n; s++) {
      const x0 = s * wide, w = Math.min(wide, cols - x0), y0 = top + s * each + LINE;
      if (w <= 0) break;
      ctx.drawImage(from, x0 * ts, 0, w * ts, rows * ts, EDGE, y0, w * t, rows * t);
      font(12);
      for (let x = Math.ceil(x0 / every) * every; x < x0 + w; x += every) {
        const at = EDGE + (x - x0) * t;
        ctx.fillStyle = "rgba(255, 255, 255, 0.25)";
        ctx.fillRect(at, y0, 1, rows * t);
        ctx.fillStyle = "#ffffff";
        ctx.textAlign = "left";
        ctx.fillText(x, at, y0 - 14);
      }
      for (let y = 0; y < rows; y += every) {
        ctx.fillStyle = "#ffffff";
        ctx.textAlign = "right";
        ctx.fillText(y, EDGE - 5, y0 + y * t);
      }
      ctx.textAlign = "left";
      for (const [x, y] of presses) { // under the player's feet, pointing up
        const px = x + PW / 2;
        if (px < x0 || px >= x0 + w) continue;
        const cx = EDGE + (px - x0) * t, cy = y0 + (y + PH) * t, a = Math.max(4, t / 4);
        ctx.beginPath();
        ctx.moveTo(cx, cy + 2);
        ctx.lineTo(cx + a, cy + 2 + a * 1.6);
        ctx.lineTo(cx - a, cy + 2 + a * 1.6);
        ctx.closePath();
        ctx.fillStyle = "#5aff6a";
        ctx.strokeStyle = "#14141a";
        ctx.lineWidth = 2;
        ctx.stroke();
        ctx.fill();
      }
    }
    return out;
  };
  return { attach, photo };
})();
