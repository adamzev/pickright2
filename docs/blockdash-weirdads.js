// The Weird Update's ads (his idea): made-up products that pop up in the menus and
// every time you lose. You can skip one straight away (he took the 10 second wait out). Nothing is really for
// sale and nothing costs anything: BUY NOW plays a prank, or gives you the thing (Rub My Shoes, the card game). The level waits while one is showing.
window.BDWeirdAds = (() => {
  "use strict";
  const FIRST = 6, AGAIN = 40; // seconds: until a menu's first ad; until its next one

  // Buy the Cat TNT and it really goes off (his idea): cats fly out over the whole
  // screen, bounce about, then drop off the bottom. Clicks go straight through them.
  const CATS = ["petCat", "\u01b2", "catScared", "\u01b1", "\u020b", "\u01b7"]; // the game's own cats, his drawings
  const MANY = 80, MOST = 320, STAY = 7; // cats in one go; the most at once; seconds before they drop
  let cats = [], sheet = null;
  const catBoom = (x, y) => {
    const calm = window.BDEffects.calm();
    window.BDMusic.sfx("boom");
    setTimeout(() => window.BDMusic.sfx("cat"), 350);
    for (let i = 0; i < MANY && cats.length < MOST; i++) {
      const a = Math.random() * Math.PI * 2, v = 300 + Math.random() * 1100;
      cats.push({ key: CATS[i % CATS.length], size: 44 + Math.random() * 70, t: 0, x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 500,
        turn: Math.random() * 6, spin: (Math.random() - 0.5) * 9, ...(calm ? { x: Math.random() * innerWidth, y: Math.random() * innerHeight, turn: 0, still: true } : {}) });
    }
    if (sheet) return; // some are still flying: these join in
    sheet = make("canvas", "ad-cats");
    sheet.setAttribute("aria-hidden", "true");
    document.body.append(sheet);
    const ctx = sheet.getContext("2d");
    let last = performance.now();
    const step = (now) => {
      const dt = Math.min(0.05, (now - last) / 1000), W = innerWidth, H = innerHeight;
      last = now;
      if (sheet.width !== W || sheet.height !== H) { sheet.width = W; sheet.height = H; }
      ctx.clearRect(0, 0, W, H);
      for (const c of cats) {
        c.t += dt;
        const r = c.size / 2, leaving = c.t > STAY;
        if (!c.still) {
          c.vy += 1300 * dt;
          c.x += c.vx * dt; c.y += c.vy * dt; c.turn += c.spin * dt;
          if ((c.x < r && c.vx < 0) || (c.x > W - r && c.vx > 0)) c.vx *= -0.8;
          if (!leaving && c.y > H - r && c.vy > 0) { c.y = H - r; c.vy *= -(0.72 + Math.random() * 0.2); c.vx *= 0.9; c.spin *= 0.8; }
        }
        ctx.save();
        ctx.translate(c.x, c.y);
        ctx.rotate(c.turn);
        window.BDArt.drawSprite(ctx, c.key, -r, -r, c.size, c.size);
        ctx.restore();
      }
      cats = cats.filter((c) => c.t < STAY || (!c.still && c.y < H + c.size && c.t < STAY + 5));
      if (cats.length) requestAnimationFrame(step); else { sheet.remove(); sheet = null; }
    };
    requestAnimationFrame(step);
  };

  // Rub My Shoes, the card game (he wanted to be able to buy it). Every card is a muddy
  // shoe: rub the mud off two at a time to find the pairs. The joker gets mud on the
  // clean ones again, once. It's played inside its ad; once bought, the ad says PLAY.
  const SHOES = ["👞", "👟", "👢", "👠"], MUD = 16, RUB = 9; // bits of mud on a card; how far to rub for each bit, in pixels
  const OWN_KEY = "blockdash_rub_my_shoes";
  const owned = () => { try { return localStorage.getItem(OWN_KEY) === "1"; } catch (e) { return false; } };
  const rubMyShoes = (box, skip) => {
    try { localStorage.setItem(OWN_KEY, "1"); } catch (e) { /* just not remembered */ }
    const say = make("p", "hint", "Rub the mud off 2 cards. Find the pairs!"), board = make("div", "rub-board"), again = make("button", "green", "Play again");
    say.setAttribute("role", "status");
    let cards = [], open = [], waiting = false, last = null, timer = null;
    const dirty = (c) => {
      c.done = c.up = false; c.far = 0;
      c.mud.replaceChildren(...Array.from({ length: MUD }, () => make("i")));
      c.node.className = "rub-card";
      c.node.setAttribute("aria-label", "Muddy card");
    };
    const turned = (c) => {
      c.up = true;
      c.mud.replaceChildren();
      c.node.classList.add("up");
      c.node.setAttribute("aria-label", c.shoe);
      if (c.shoe === "🃏") {
        c.done = true;
        c.node.classList.add("joker");
        const others = cards.filter((o) => o !== c && (o.done || o.up || o.mud.children.length < MUD));
        window.BDMusic.sfx("drop");
        others.forEach(dirty);
        open = [];
        say.textContent = others.length ? "JOKER! Your shoes are muddy again!" : "JOKER! Phew, no clean shoes to mess up.";
        return;
      }
      open.push(c);
      if (open.length < 2) { window.BDMusic.sfx("pop"); return; }
      const [a, b] = open;
      open = [];
      if (a.shoe === b.shoe) {
        for (const o of [a, b]) { o.done = true; o.node.classList.add("done"); }
        const left = cards.filter((o) => !o.done && o.shoe !== "🃏").length / 2;
        window.BDMusic.sfx(left ? "pop" : "cat");
        say.textContent = left ? `A pair! ${left} to go.` : "YOU WIN! Super shiny shoes! ✨";
        if (!left) again.style.display = "";
        return;
      }
      waiting = true;
      say.textContent = "Not a pair! Back in the mud...";
      timer = setTimeout(() => { waiting = false; dirty(a); dirty(b); say.textContent = "Rub 2 more!"; }, 1100);
    };
    const rub = (c, bits) => {
      if (waiting || c.up || c.done) return;
      for (; bits > 0 && c.mud.querySelector("i:not(.gone)"); bits--) {
        const left = c.mud.querySelectorAll("i:not(.gone)");
        left[Math.floor(Math.random() * left.length)].className = "gone";
      }
      if (c.mud.querySelectorAll("i:not(.gone)").length <= 3) turned(c);
    };
    const under = (e) => { const n = document.elementFromPoint(e.clientX, e.clientY); return cards.find((c) => n && c.node.contains(n)); };
    board.addEventListener("pointerdown", (e) => { last = [e.clientX, e.clientY]; const c = under(e); if (c) rub(c, 2); });
    board.addEventListener("pointermove", (e) => {
      if (!last || !e.buttons) { last = null; return; }
      const c = under(e);
      if (c) {
        c.far += Math.hypot(e.clientX - last[0], e.clientY - last[1]);
        const bits = Math.floor(c.far / RUB);
        c.far -= bits * RUB;
        rub(c, bits);
      }
      last = [e.clientX, e.clientY];
    });
    const deal = () => {
      const shoes = [...SHOES, ...SHOES, "🃏"];
      for (let i = shoes.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [shoes[i], shoes[j]] = [shoes[j], shoes[i]]; }
      cards = shoes.map((shoe) => {
        const node = make("button"), c = { shoe, node, mud: make("span", "mud") };
        node.append(make("span", "shoe", shoe), c.mud);
        node.onclick = (e) => { if (e.detail === 0) rub(c, MUD); }; // Enter or Space: all of it in one go
        dirty(c);
        return c;
      });
      clearTimeout(timer);
      open = []; waiting = false;
      board.replaceChildren(...cards.map((c) => c.node));
      again.style.display = "none";
      say.textContent = "Rub the mud off 2 cards. Find the pairs!";
    };
    again.onclick = deal;
    deal();
    box.replaceChildren(make("div", "reward-big", "RUB MY SHOES"), say, board, again, skip);
    box.setAttribute("aria-label", "Rub My Shoes, the card game");
    box.focus();
    return () => clearTimeout(timer);
  };

  // His products: [picture, name, what it does, price, what BUY NOW does]. BUY NOW gets where the button is, or { play }: a game to play in the ad
  const PRODUCTS = [
    ["👞🃏", "RUB MY SHOES", "The card game!", "$12", { play: rubMyShoes, owned }],
    ["🐱🧨🐱", "CAT TNT", "Cats EVERYWHERE!", "your life savings, 2 houses, your kid and your pet", catBoom],
  ];
  const make = (tag, cls, text) => {
    const n = document.createElement(tag);
    if (cls) n.className = cls;
    if (text) n.textContent = text;
    return n;
  };
  let shade = null, tidy = null, turn = 0, timer = null;
  const showing = () => !!shade;
  const close = () => { if (!shade) return; tidy(); shade.remove(); shade = null; };

  const show = (after) => {
    if (shade) return;
    const [pic, name, what, price, bought] = PRODUCTS[turn++ % PRODUCTS.length];
    shade = make("div", "reward-shade weird-ad");
    const box = make("div", "reward-box");
    box.setAttribute("role", "dialog");
    box.setAttribute("aria-label", "Ad: " + name);
    box.tabIndex = -1;
    let stop = null;
    const buy = make("button", "green ad-buy", bought.play && bought.owned() ? "▶ PLAY! (it's yours)" : "BUY NOW!"), skip = make("button", "small ad-skip", "Skip ad ✕");
    const say = make("p", "hint", " ");
    buy.onclick = () => {
      if (bought.play) { window.BDMusic.sfx("pop"); stop = bought.play(box, skip); skip.textContent = "Close ✕"; return; }
      const at = buy.getBoundingClientRect();
      say.textContent = "BOOM! Cats EVERYWHERE!";
      bought(at.left + at.width / 2, at.top + at.height / 2);
    };
    box.append(make("div", "ad-tag", "AD"), make("div", "ad-pic", pic), make("div", "reward-big", name), make("p", null, what),
      make("div", "ad-price", "Only " + price + "!"), buy, say, skip);
    shade.append(box);
    document.body.append(shade);
    const done = () => { close(); if (after) after(); };
    skip.onclick = done;
    // the game underneath doesn't hear any keys; Enter and Space still press the ad's own buttons
    const key = (e) => { e.stopImmediatePropagation(); if (e.type === "keydown" && e.key === "Escape") { e.preventDefault(); done(); } };
    window.addEventListener("keydown", key, true);
    tidy = () => { if (stop) stop(); window.removeEventListener("keydown", key, true); };
    box.focus();
  };

  // on: this is a menu, so ads come by themselves
  const menu = (on) => {
    clearTimeout(timer);
    timer = null;
    if (!on) return;
    const next = (secs) => {
      timer = setTimeout(() => {
        if (document.hidden || document.querySelector(".reward-shade")) next(5); // not on top of another pop-up
        else show(() => next(AGAIN));
      }, secs * 1000);
    };
    next(FIRST);
  };
  return { show, showing, menu, close, PRODUCTS };
})();
