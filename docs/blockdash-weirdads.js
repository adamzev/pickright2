// The Weird Update's ads (his idea): made-up products that pop up in the menus and
// every time you lose, and you can't skip one for 10 seconds. Nothing is really for
// sale: BUY NOW only says it's sold out, or plays a prank. The level waits while one is showing.
// Theo, if the detector knew it was him, can skip straight away.
window.BDWeirdAds = (() => {
  "use strict";
  const WAIT = 10, FIRST = 6, AGAIN = 40; // seconds: before you can skip; until a menu's first ad; until its next one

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

  // His products: [picture, name, what it does, price, what BUY NOW does (else it's sold out)]
  const PRODUCTS = [
    ["👞🃏", "RUB MY SHOES", "The card game!", "$12"],
    ["🐱🧨🐱", "CAT TNT", "Cats EVERYWHERE!", "your life savings, 2 houses, your kid and your pet", catBoom],
  ];
  const make = (tag, cls, text) => {
    const n = document.createElement(tag);
    if (cls) n.className = cls;
    if (text) n.textContent = text;
    return n;
  };
  let shade = null, tidy = null, turn = 0, timer = null, theo = () => false;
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
    const buy = make("button", "green ad-buy", "BUY NOW!"), skip = make("button", "small ad-skip");
    const say = make("p", "hint", " ");
    buy.onclick = () => {
      if (!bought) { say.textContent = "Sorry, sold out!"; return; }
      const at = buy.getBoundingClientRect();
      say.textContent = "BOOM! Cats EVERYWHERE!";
      bought(at.left + at.width / 2, at.top + at.height / 2);
    };
    box.append(make("div", "ad-tag", "AD"), make("div", "ad-pic", pic), make("div", "reward-big", name), make("p", null, what),
      make("div", "ad-price", "Only " + price + "!"), buy, say, skip);
    shade.append(box);
    document.body.append(shade);
    const end = performance.now() + WAIT * 1000;
    const count = () => {
      const left = Math.ceil((end - performance.now()) / 1000);
      skip.disabled = left > 0 && !theo();
      skip.textContent = left <= 0 ? "Skip ad ✕" : theo() ? `😎 Theo can skip (${left})` : `Skip in ${left}`;
    };
    const every = setInterval(count, 200);
    const done = () => { close(); if (after) after(); };
    skip.onclick = done;
    // the game underneath doesn't hear any keys; Enter and Space still press the ad's own buttons
    const key = (e) => { e.stopImmediatePropagation(); if (e.type === "keydown" && e.key === "Escape") { e.preventDefault(); if (!skip.disabled) done(); } };
    window.addEventListener("keydown", key, true);
    tidy = () => { clearInterval(every); window.removeEventListener("keydown", key, true); };
    count();
    box.focus();
  };

  // on: this is a menu, so ads come by themselves
  const menu = (on, isTheo) => {
    clearTimeout(timer);
    timer = null;
    if (isTheo) theo = isTheo;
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
