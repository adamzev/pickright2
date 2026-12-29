// The cat friend (his idea, 2026-12-29): a cat follows you once you touch its block. It isn't in
// a level without the block (his rule). Press Talk (T) and the game stops while you chat: the cat says
// something, and you choose what to say. When you've beaten the whole world, it
// says bye and walks away.
//
// What it says is his to write. TALKS has it, by a level's statId, or by "group 1",
// "group 2"… for all of a group's levels, or "all" for anywhere else. Each talk is
//   says:    the cat's words
//   answers: [what you can say, what the cat says back] and maybe more answers after that
// Everything in it now is only there to try it out.
//
// The Cat friend block does the same in any level: it follows you once you touch it, and its
// words are typed on the block. They're kept as one level note, a line for each: what the cat
// says, then your answer and what it says back, up to three times.
window.BDCatFriend = (() => {
  "use strict";
  const GROUP = 5;
  const TALKS = {
    all: { says: "Meow! Hi!", answers: [
      ["What is this place?", "I don't know yet. Let's find out!"],
      ["Do you like me?", "Yes! You're my friend."],
    ] },
    "the-tower": { says: "Meow! This tower is so tall!", answers: [
      ["Are you scared?", "A little. Don't look down!"],
      ["What's at the top?", "I heard something purring up there..."],
    ] },
  };
  const ANSWERS = 3, LONG = 80; // how many you can choose from, and the most letters in each line
  const line = (s) => String(s || "").replace(/\s+/g, " ").slice(0, LONG);
  const read = (words) => {
    const [says, ...rest] = String(words).split("\n");
    const answers = [];
    for (let i = 0; i < ANSWERS; i++) answers.push([line(rest[i * 2]), line(rest[i * 2 + 1])]);
    return { says: line(says), answers };
  };
  const pack = ({ says, answers }) => [says.trim() ? says : "Meow!", ...answers.flat()].join("\n").replace(/\n+$/, "");
  const clean = (words) => pack(read(words));
  // an answer the cat has no words for gets a meow
  const talkOf = (words) => { const t = read(words); return { says: t.says, own: true, answers: t.answers.filter(([say]) => say.trim()).map(([say, back]) => [say, back.trim() ? back : "Meow!"]) }; };
  // the boxes to type them in, in the Level Maker. The next answer's boxes show once you've used the last ones
  const form = (words, changed) => {
    const now = words ? read(words) : { says: "", answers: read("").answers };
    const box = make("div", "cat-form"), pairs = [];
    const input = (label, value, hint, set) => {
      const l = make("label", null), i = make("input");
      i.type = "text"; i.maxLength = LONG; i.value = value; i.placeholder = hint;
      i.oninput = () => { set(line(i.value)); showPairs(); changed(pack(now)); };
      l.append(make("span", "hint", label), i);
      return l;
    };
    const showPairs = () => pairs.forEach((p, i) => { p.hidden = i > 0 && !now.answers.slice(i - 1).some(([say, back]) => say.trim() || back.trim()); });
    box.append(input("Cat says:", now.says, "Meow!", (v) => { now.says = v; }));
    now.answers.forEach((a, i) => {
      const p = make("div", "cat-pair");
      p.append(input(`You can say (${i + 1}):`, a[0], "Type an answer", (v) => { a[0] = v; }), input("Then the cat says:", a[1], "Meow!", (v) => { a[1] = v; }));
      pairs.push(p);
      box.append(p);
    });
    showPairs();
    return box;
  };
  const BYE = "Bye!";
  const make = (tag, cls, text) => { const n = document.createElement(tag); if (cls) n.className = cls; if (text) n.textContent = text; return n; };
  // his cat drawing, taking steps when it moves
  const drawCat = (ctx, { Art, look, step }, walking, t, x, feet, h, left) => {
    const sp = Art.SPRITES[walking && Math.floor(t * 8) % 2 ? step : look];
    if (!sp) return;
    const w = (h * (sp.width || sp.naturalWidth)) / (sp.height || sp.naturalHeight);
    ctx.save();
    ctx.translate(Math.round(x), Math.round(feet - h));
    if (left) ctx.scale(-1, 1);
    Art.drawCrisp(ctx, sp, -w / 2, 0, w, h);
    ctx.restore();
  };

  // One play. n: which official level this is, from 0, or -1 (then the cat comes when you touch its block). o: { Art, look, step, stage, TS, PLAYER_W, PLAYER_H, pause(on) }
  const forPlay = (S, level, n, o) => {
    const LAG = 40, trail = []; // steps behind you (a pet is 18, so there's room for both)
    let left = false, still = 0, box = null;
    const button = make("button", "chalk talk-btn", "Talk (T)");
    if (window.matchMedia?.("(pointer: coarse)").matches) button.textContent = "Talk";
    const here = () => n >= 0 || !!S.catTalk;
    const showButton = () => { if (button.hidden === here()) button.hidden = !here(); };
    showButton();
    const step = () => { // after each step of the game
      showButton();
      if (!here()) { trail.length = 0; return; }
      if (S.state !== "run" || S.warp) return;
      const k = trail.length;
      if (k && Math.hypot(trail[k - 2] - S.player.x, trail[k - 1] - S.player.y) > 3) trail.length = 0; // you teleported, or started over
      trail.push(S.player.x, S.player.y);
      if (trail.length <= LAG * 2) return;
      const [x] = trail.splice(0, 2), go = trail[0] - x;
      if (Math.abs(go) > 0.001) { left = go < 0; still = 0; } else still++;
    };
    const draw = (ctx) => {
      if (trail.length < 2) return;
      drawCat(ctx, o, still < 5 && S.state === "run", S.time, (trail[0] + o.PLAYER_W / 2 - S.camX) * o.TS - (left ? -0.4 : 0.4) * o.TS,
        (trail[1] + o.PLAYER_H) * o.TS, o.TS * 0.62, left);
    };
    const close = () => {
      if (!box) return;
      box.remove();
      box = null;
      o.pause(false);
    };
    const show = (talk) => {
      box.replaceChildren();
      const card = make("div", "overlay-msg"), top = make("div", "cat-says"), pic = make("canvas"), row = make("div", "cat-answers");
      pic.width = 96; pic.height = 72;
      drawCat(pic.getContext("2d"), o, false, 0, 48, 72, 66, false);
      top.append(pic, make("p", talk.own ? "own-words" : "", talk.says));
      (talk.answers || []).forEach(([say, back, more], i) => {
        const b = make("button", "small" + (talk.own ? " own-words" : ""), `${i + 1}. ${say}`);
        b.onclick = () => { window.BDMusic.sfx("cat"); show({ says: back, answers: more, own: talk.own }); };
        row.append(b);
      });
      const done = make("button", "green small", "▶ Keep playing");
      done.onclick = close;
      row.append(done);
      card.append(top, row);
      box.append(card);
      row.querySelector("button").focus({ preventScroll: true });
    };
    const open = () => {
      if (box || !here() || S.state !== "run" || S.warp) return false;
      o.pause(true);
      box = make("div", "play-pause cat-talk");
      box.setAttribute("role", "dialog");
      box.setAttribute("aria-label", "Talk to the cat");
      o.stage.append(box);
      window.BDMusic.sfx("cat");
      show(S.catTalk ? talkOf(S.catTalk) : TALKS[level.statId] || TALKS["group " + (Math.floor(n / GROUP) + 1)] || TALKS.all);
      return true;
    };
    // the keys, while you talk: 1, 2, 3 to answer, Esc to stop. True if it was for the talk
    const key = (e) => {
      if (!box) return false;
      if (e.key === "Escape" || e.key === "p" || e.key === "P") { e.preventDefault(); close(); } else if (/^[1-9]$/.test(e.key)) box.querySelectorAll(".cat-answers button:not(.green)")[e.key - 1]?.click();
      // Space goes on being held from a jump: it mustn't press an answer by itself
      else if ((e.key === " " || e.key === "Enter") && e.repeat) e.preventDefault();
      return true;
    };
    button.addEventListener("pointerdown", (e) => { e.preventDefault(); open(); });
    return { step, draw, open, key, button };
  };

  // The goodbye, before the end of the world movie: it says bye and walks away
  const bye = (o, done) => {
    const W = 960, H = 480, TS = 48, GROUND = 384, END = 5.6;
    const page = make("div", "story cat-bye"), c = make("canvas"), skip = make("button", "small", "Skip");
    page.setAttribute("role", "dialog");
    page.setAttribute("aria-label", "The cat says bye");
    c.width = W; c.height = H;
    page.append(c, skip);
    document.body.append(page);
    const ctx = c.getContext("2d");
    let t = 0, last = 0, over = false, said = false;
    const finish = () => {
      if (over) return;
      over = true;
      window.removeEventListener("keydown", key, true);
      page.remove();
      done();
    };
    const key = (e) => {
      if (e.key === "Tab" || (document.activeElement === skip && (e.key === "Enter" || e.key === " "))) return;
      e.stopPropagation();
      if ([" ", "ArrowUp", "ArrowDown", "Escape"].includes(e.key)) e.preventDefault();
      if (e.key === "Escape" && !e.repeat) finish();
    };
    window.addEventListener("keydown", key, true);
    skip.onclick = finish;
    const frame = (now) => {
      if (over) return;
      t += last ? Math.min(0.1, (now - last) / 1000) : 0;
      last = now;
      if (t >= END) { finish(); return; }
      ctx.imageSmoothingEnabled = false;
      o.Art.drawBackground(ctx, o.bg, W, H, 0, TS, t, null);
      for (let x = 0; x < W / TS; x++) for (let y = 0; y < 2; y++) o.Art.drawTile(ctx, y ? "dirt" : "g", x * TS, GROUND + y * TS, TS, t, false);
      o.Art.drawPlayer(ctx, 330, GROUND - 90, 70, 90, 0, o.hero);
      const gone = Math.max(0, t - 2.4), x = 480 + gone * 190; // off to the right
      drawCat(ctx, o, gone > 0, t, x, GROUND, 54, !gone);
      if (t > 0.7 && t < 3.6) {
        if (!said) { said = true; window.BDMusic.sfx("cat"); }
        ctx.font = '26px "Press Start 2P", ui-monospace, monospace';
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        const w = ctx.measureText(BYE).width + 36, bx = Math.round(x + 20), by = GROUND - 120;
        ctx.fillStyle = "#14141a"; ctx.fillRect(bx - w / 2 - 4, by - 30, w + 8, 60); ctx.fillRect(bx - 34, by + 26, 20, 18);
        ctx.fillStyle = "#ffffff"; ctx.fillRect(bx - w / 2, by - 26, w, 52); ctx.fillRect(bx - 30, by + 22, 12, 16);
        ctx.fillStyle = "#14141a"; ctx.fillText(BYE, bx, by + 2);
      }
      const dark = Math.max(1 - t / 0.5, (t - END + 0.6) / 0.5);
      if (dark > 0) { ctx.fillStyle = `rgba(0, 0, 0, ${Math.min(1, dark)})`; ctx.fillRect(0, 0, W, H); }
      requestAnimationFrame(frame);
    };
    requestAnimationFrame(frame);
  };

  // Have you ever met it? If not, it doesn't say bye at the end (his rule)
  const MET = "blockdash_cat_met_v1";
  const meet = () => { try { localStorage.setItem(MET, "1"); } catch (e) { /* not saved */ } };
  const met = () => { try { return !!localStorage.getItem(MET); } catch (e) { return false; } };

  return { forPlay, bye, form, clean, meet, met };
})();
