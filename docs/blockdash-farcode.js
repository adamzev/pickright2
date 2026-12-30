// The Far Away button and door (his idea): a secret code lock. Touch the button and the
// game waits while you click the Far Away signs. In the right order, the closest Far Away
// door opens. In the wrong order they clear, and you can try as often as you like.
//
// The code is picked on the block in the Level Maker, and kept as its level note: a number
// for each sign, by its place in the list of Far Away blocks ("379"). What the signs mean
// isn't written anywhere in the game: players have to find out (his rule).
window.BDFarCode = (() => {
  "use strict";
  const MOST = 9, START = "123"; // the longest code, and the code until he picks one
  const valid = (v) => typeof v === "string" && new RegExp(`^[1-9]{1,${MOST}}$`).test(v);
  const make = (tag, cls, text) => { const n = document.createElement(tag); if (cls) n.className = cls; if (text) n.textContent = text; return n; };
  // o: { Art, signs (the nine blocks), nameOf(block) }
  const picture = (o, i, size) => {
    const c = make("canvas");
    c.width = c.height = size;
    o.Art.drawSprite(c.getContext("2d"), o.signs[i - 1], 0, 0, size, size);
    return c;
  };
  const signButton = (o, i, pick) => {
    const b = make("button", "far-sign");
    b.type = "button";
    b.setAttribute("aria-label", o.nameOf(o.signs[i - 1]));
    b.append(picture(o, i, 64));
    b.onclick = () => pick(i);
    return b;
  };
  const signs = (o, pick) => {
    const box = make("div", "far-signs");
    for (let i = 1; i <= 9; i++) box.append(signButton(o, i, pick));
    return box;
  };
  // the signs picked so far, and empty squares up to `long`
  const showPicked = (o, row, code, long) => {
    row.replaceChildren();
    for (let i = 0; i < Math.max(long, code.length); i++) {
      const slot = make("span", "far-slot");
      if (code[i]) slot.append(picture(o, +code[i], 64));
      row.append(slot);
    }
  };

  // picking the code, in the Level Maker. changed: called with each new code
  const form = (o, words, changed) => {
    let code = valid(words) ? words : START, fresh = code === START; // (the first sign you pick takes the place of the starting code)
    const box = make("div", "far-form"), row = make("div", "far-picked"), clear = make("button", "small", "Clear");
    const show = () => showPicked(o, row, code, 1);
    const pick = (i) => {
      if (fresh) code = "";
      fresh = false;
      if (code.length >= MOST) return;
      code += i;
      show();
      changed(code);
    };
    clear.type = "button";
    clear.onclick = () => { code = ""; fresh = false; show(); }; // (the old code stays until you pick a new sign)
    const top = make("div", "far-top");
    top.append(make("span", "hint", "Secret code:"), row, clear);
    box.append(top, signs(o, pick));
    show();
    return box;
  };
  // the code, small, on the block in the Level Maker
  const drawCode = (ctx, o, code, x, y, size) => {
    [...(valid(code) ? code : START)].forEach((d, i) => o.Art.drawSprite(ctx, o.signs[d - 1], x + i * size, y, size, size));
  };

  // One play. o also has: { BUTTON, ON, DOOR, AIR, stage, pause(on), noteKey, sparkle, toast, isDoor }
  const forPlay = (S, o) => {
    let box = null, timer = 0;
    const close = () => {
      if (!box) return;
      clearTimeout(timer);
      box.remove();
      box = null;
      o.pause(false);
    };
    // opens the closest shut Far Away door
    const unlock = (x, y) => {
      let best = null, least = Infinity;
      S.grid.forEach((row, dy) => row.forEach((ch, dx) => {
        const d = Math.hypot(dx - x, dy - y);
        if (ch === o.DOOR && d < least) { least = d; best = { x: dx, y: dy }; }
      }));
      S.grid[y][x] = o.ON; // (used up, and it stays that way past a save point)
      if (!best) { o.toast("That's the code! But there's no Far Away door left to open"); return; }
      S.grid[best.y][best.x] = "/" + o.DOOR;
      S.doorT[o.noteKey(best.x, best.y)] = S.time;
      window.BDMusic.sfx("door");
      o.sparkle(x + 0.5, y + 0.5, ["#e8d9b0", "#ffffff", "#b46bff"]);
      o.sparkle(best.x + 0.5, best.y, ["#e8d9b0", "#ffffff", "#b46bff"]);
      o.toast("🔓 The closest Far Away door opened!");
    };
    const open = (x, y) => {
      if (box) return;
      const saved = S.notes[o.noteKey(x, y)], code = valid(saved) ? saved : START;
      let got = "", wait = false;
      S.farAt = o.noteKey(x, y); // it won't open again until you've stepped off it
      o.pause(true);
      box = make("div", "play-pause far-code");
      box.setAttribute("role", "dialog");
      box.setAttribute("aria-label", "Far Away button");
      const card = make("div", "overlay-msg"), row = make("div", "far-picked"), says = make("p", "far-says"), leave = make("button", "small", "Leave");
      says.setAttribute("role", "status");
      const show = () => showPicked(o, row, got, code.length);
      const pick = (i) => {
        if (wait) return;
        says.textContent = "";
        got += i;
        show();
        window.BDMusic.sfx("drop");
        if (got.length < code.length) return;
        const right = got === code;
        wait = true;
        row.classList.add(right ? "right" : "wrong");
        if (!right) { window.BDMusic.sfx("glitch"); says.textContent = "Nope! Try again"; }
        timer = setTimeout(() => {
          if (right) { close(); unlock(x, y); return; }
          got = ""; wait = false;
          row.classList.remove("wrong");
          show();
        }, right ? 500 : 800);
      };
      leave.type = "button";
      leave.onclick = close;
      card.append(row, says, signs(o, pick), leave);
      box.append(card);
      o.stage.append(box);
      show();
      box.querySelector(".far-sign").focus({ preventScroll: true });
    };
    // while it's open every key is for it: 1 to 9 for the signs, Esc to leave
    const key = (e) => {
      if (!box) return false;
      if (e.key === "Escape" || e.key === "p" || e.key === "P") { e.preventDefault(); close(); }
      else if (/^[1-9]$/.test(e.key) && !e.repeat) box.querySelectorAll(".far-sign")[e.key - 1].click();
      // Space goes on being held from a jump: it mustn't press a sign by itself
      else if ((e.key === " " || e.key === "Enter") && e.repeat) e.preventDefault();
      return true;
    };
    return { open, key, close };
  };

  return { START, valid, form, drawCode, forPlay };
})();
