// The Weird Update: anything you click falls off (his idea). Buttons, words, pictures,
// whole cards: it comes loose, drops to the bottom of the screen and lies there.
//
// Then you click it down there (his idea too): a button does its job, and anything
// else jumps back to its place. So nothing is ever lost, and nobody gets stuck.
// What you need to play or type with stays put: the level itself, the ◀ ▶ and jump
// buttons, text boxes, and the Rub My Shoes cards.
// With Special effects on low things drop straight down, without spinning or bouncing.
window.BDWeirdFall = (() => {
  "use strict";
  const WAIT = 0.12, PULL = 2200, MOST = 25; // seconds before it drops; how fast it falls; most lying about at once
  const PRESS = "button, .btn, a";
  const BIG = 0.3; // bigger than this much of the screen isn't a thing, it's the page
  const STAYS = "input, select, textarea, option, label, #play-canvas, .rub-board, .detector, .loose-button";
  const LOOKS = ["color", "font", "letterSpacing", "textAlign", "textTransform", "textShadow", "lineHeight", "whiteSpace", "display", "alignItems", "justifyContent",
    "gap", "gridTemplateColumns", "flex", "flexDirection", "flexWrap", "padding", "margin", "border", "borderRadius", "boxShadow", "background", "width", "height", "boxSizing", "position", "inset", "imageRendering", "opacity"];

  // it: the real one, hidden in its place; node: the copy that falls
  let on = false, pieces = [], frame = 0, last = 0, tidy = null;

  const thing = (at) => {
    if (!at || !at.closest || at.closest(STAYS) || at.closest(".weird-fell")) return null;
    const jump = document.getElementById("jump-btn");
    if (jump && jump.parentElement.contains(at)) return null; // you need those to play
    const it = at.closest(PRESS) || (at.closest("svg") || at);
    if (it === document.body || it === document.documentElement || it.id === "bd-root") return null;
    const r = it.getBoundingClientRect();
    return r.width && r.height && r.width * r.height < innerWidth * innerHeight * BIG ? it : null;
  };

  // a picture of it that looks the same anywhere on the page
  const copyOf = (it) => {
    const c = it.cloneNode(true), from = [it, ...it.querySelectorAll("*")], to = [c, ...c.querySelectorAll("*")];
    from.forEach((f, i) => {
      const t = to[i];
      t.removeAttribute("id");
      if (i < 80 && t.style) { const s = getComputedStyle(f); for (const k of LOOKS) t.style[k] = s[k]; t.style.animation = t.style.transition = "none"; if (f.matches(PRESS)) t.style.flexShrink = "0"; }
      if (f.tagName === "CANVAS") try { t.getContext("2d").drawImage(f, 0, 0); } catch (e) { /* an empty one */ }
    });
    return c;
  };

  const away = (f) => {
    f.node.remove();
    f.it.classList.remove("weird-gone");
    pieces = pieces.filter((o) => o !== f);
    if (!pieces.length) { clearInterval(tidy); tidy = null; }
  };
  // the page changed, so the real one isn't there any more
  const sweep = () => { for (const f of [...pieces]) if (!f.it.isConnected) away(f); };

  // the bottom of the screen, or on a phone the top of the buttons you play with
  const floor = () => {
    const jump = document.getElementById("jump-btn"), pad = jump && jump.parentElement.getBoundingClientRect();
    return pad && pad.height && pad.bottom > innerHeight - 40 && pad.top > innerHeight / 2 ? pad.top - 4 : innerHeight - 6;
  };
  const step = (now) => {
    const dt = Math.min(0.04, (now - last) / 1000), calm = window.BDEffects.calm(), ground = floor();
    last = now;
    sweep();
    for (const f of pieces) {
      if (f.lying) continue;
      f.t += dt;
      if (f.t < WAIT) { if (!calm) f.turn = f.spin * 0.05 * (f.t / WAIT); }
      else {
        f.vy += PULL * dt;
        f.y += f.vy * dt;
        if (!calm) {
          f.x = Math.min(Math.max(f.x + f.vx * dt, 4 - f.left), Math.max(4 - f.left, innerWidth - 4 - f.w - f.left)); // never off the side
          if (f.landed) f.turn += (f.rest - f.turn) * Math.min(1, dt * 14); else f.turn += f.spin * dt;
        }
        const half = Math.abs(f.h / 2 * Math.cos(f.turn)) + Math.abs(f.w / 2 * Math.sin(f.turn)), low = ground - (f.top + f.h / 2 + half);
        if (f.y >= low && f.vy >= 0) {
          f.y = low;
          if (!f.landed) { f.landed = true; f.rest = calm ? 0 : Math.round(f.turn / (Math.PI * 2)) * Math.PI * 2 + (Math.random() - 0.5) * 0.24; window.BDMusic.sfx("thud"); }
          f.vy = calm || f.vy < 260 ? 0 : -f.vy * 0.35; // bounce
          f.vx *= 0.5;
          if (!f.vy && Math.abs(f.rest - f.turn) < 0.01) f.lying = true;
        }
      }
      f.node.style.transform = `translate(${f.x}px, ${f.y}px) rotate(${f.turn}rad)`;
    }
    frame = pieces.some((f) => !f.lying) ? requestAnimationFrame(step) : 0;
  };
  const go = () => { if (!frame) { last = performance.now(); frame = requestAnimationFrame(step); } };

  // clicked where it lies: a button does its job (in a fallen card too), anything else goes back
  const picked = (f, e) => {
    e.stopPropagation();
    e.preventDefault();
    const b = e.target.closest(PRESS), real = b && f.node.contains(b) ? [f.it, ...f.it.querySelectorAll("*")][[f.node, ...f.node.querySelectorAll("*")].indexOf(b)] : null;
    away(f);
    if (real) real.click(); else window.BDMusic.sfx("pop");
  };

  const drop = (it) => {
    if (pieces.length >= MOST) away(pieces[0]);
    const r = it.getBoundingClientRect(), side = Math.random() < 0.5 ? -1 : 1, node = copyOf(it);
    node.classList.add("weird-fell");
    Object.assign(node.style, { position: "fixed", inset: "auto", left: r.left + "px", top: r.top + "px", width: r.width + "px", height: r.height + "px", margin: "0", boxSizing: "border-box",
      zIndex: String((it.closest(".reward-shade") ? 400 : 45) + (it.matches(PRESS) ? 1 : 0)), cursor: "pointer", transformOrigin: "center" }); // (under a pop-up, unless it fell off the pop-up; buttons lie on top)
    const f = { it, node, t: 0, x: 0, y: 0, vx: side * (40 + Math.random() * 200), vy: 0, turn: 0, spin: side * (2 + Math.random() * 4), rest: 0, left: r.left, top: r.top, w: r.width, h: r.height };
    node.addEventListener("click", (e) => picked(f, e));
    (document.fullscreenElement || document.body).append(node);
    it.classList.add("weird-gone");
    pieces.push(f);
    if (!tidy) tidy = setInterval(sweep, 250);
    window.BDMusic.sfx("creak");
    go();
  };

  const click = (e) => {
    if (!e.detail) return; // pressed with a key, or by a fallen one: it just works
    const it = thing(e.target);
    if (!it) return;
    e.preventDefault();
    e.stopImmediatePropagation(); // not yet: it has to be clicked at the bottom
    drop(it);
  };
  const resized = () => { for (const f of pieces) f.lying = false; if (pieces.length) go(); };

  const set = (want) => {
    if (want === on) return;
    on = want;
    if (on) { window.addEventListener("click", click, true); window.addEventListener("resize", resized); return; }
    window.removeEventListener("click", click, true);
    window.removeEventListener("resize", resized);
    for (const f of [...pieces]) away(f);
  };
  return { set };
})();
