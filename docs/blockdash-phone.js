// Phone play: on a phone held sideways the game fills the whole screen, with
// the score and buttons laid over it and no JUMP button (tap anywhere to
// jump). Held upright, a banner asks you to turn it.
//
// A phone is a touch screen whose short side is under 600px. ?phone in the
// address forces it, for trying on a computer.
(() => {
  const forced = new URLSearchParams(location.search).has("phone");
  const isPhone = () => forced
    || (!!window.matchMedia && window.matchMedia("(pointer: coarse)").matches && Math.min(screen.width, screen.height) < 600);

  // The game is always 12 blocks tall, so a sideways phone's wider shape
  // means more columns, not smaller blocks.
  const viewWidth = () => {
    if (!isPhone()) return null;
    const long = forced ? 844 : Math.max(screen.width, screen.height);
    const short = forced ? 390 : Math.min(screen.width, screen.height);
    return Math.round(Math.min(1300, Math.max(720, (540 * long) / short)));
  };

  const css = `
  .phone-rotate { display: none; }
  @media (orientation: portrait) {
    body.phone-play .phone-rotate { display: block; padding: 10px; margin-bottom: 8px; text-align: center;
      background: #2a2a35; border: 2px solid var(--grass, #5bbf3a); font-size: 15px; }
  }
  @media (orientation: landscape) {
    body.phone-play { overflow: hidden; }
    /* big screens zoom the page (blockdash.css); full screen must not be zoomed */
    html:has(body.phone-play) { zoom: 1 !important; }
    body.phone-play .phone-panel { position: fixed; inset: 0; z-index: 50; margin: 0; padding: 0; border: 0;
      background: #000; display: flex; align-items: center; justify-content: center; }
    /* fills the screen without stretching; any spare edge is black */
    body.phone-play #play-canvas { width: 100vw; height: 100vh; height: 100dvh; object-fit: contain; border: 0; background: #000; }
    body.phone-play .phone-top { position: fixed; z-index: 60; top: 4px; right: calc(46px + env(safe-area-inset-right, 0px)); margin: 0; padding-right: 8px; }
    body.phone-play .phone-top h1 { display: none; }
    body.phone-play .phone-top button { padding: 4px 8px; font-size: 11px; }
    /* the score sits on the game; taps go through it to jump */
    body.phone-play .play-hud { position: fixed; z-index: 60; top: 6px; left: max(8px, env(safe-area-inset-left, 0px));
      pointer-events: none; font-size: 12px; text-shadow: 0 1px 2px #000; margin: 0; }
    body.phone-play .in-boss .play-hud .att { display: none; } /* the boss's name and health go there */
    body.phone-play .phone-hide { display: none !important; }
    body.phone-play .phone-msg { position: fixed; z-index: 60; left: 50%; bottom: 10px; transform: translateX(-50%); }
    body.phone-play .phone-pad { position: fixed; z-index: 60; left: 0; right: 0; bottom: 10px; margin: 0;
      justify-content: space-between; padding: 0 16px; pointer-events: none; }
    body.phone-play .phone-pad button { pointer-events: auto; }
    /* ◀ in the left corner and ▶ in the right one, a thumb each (he wants them on opposite sides) */
    body.phone-play .phone-pad { justify-content: flex-start; align-items: flex-end; gap: 6px; padding: 0 max(4px, env(safe-area-inset-right, 0px)) 0 max(4px, env(safe-area-inset-left, 0px)); }
    body.phone-play .phone-pad .move-btn { order: -2; flex: 0 0 82px; height: 88px; padding: 0; margin: 0; font-size: 1.9rem; }
    body.phone-play .phone-pad .move-right { order: 3; }
    body.phone-play .phone-pad::after { content: ""; order: 0; flex: 1; }
    body.phone-play .phone-pad button:not(.move-btn) { order: 1; margin: 0; flex: 0 0 auto; padding: 14px 12px; }
    /* Creative: the blocks along the top, out of the way of the game */
    body.phone-play .creative-bar { position: fixed; z-index: 60; top: 42px; left: 50%; transform: translateX(-50%); margin: 0 !important; padding: 3px 6px; background: rgba(13, 13, 24, 0.6); flex-wrap: nowrap !important; }
    body.phone-play .creative-bar canvas { width: 30px !important; height: 30px !important; }
    body.phone-play .creative-bar button { margin: 0; padding: 6px 7px; font-size: 10px; white-space: nowrap; }
    body.phone-play .phone-pad #jump-btn.fly-btn, body.phone-play .phone-pad .boost-btn { order: -1; /* by ◀: the thumb that's free while you go right */ flex: 0 0 82px; width: 82px; height: 88px; padding: 0; font-size: 0.8rem; }
    /* Like Minecraft's on a phone (he likes those): the button is nearly clear, with a thin dark
       edge, and what's on it is easy to see. Brighter while you press it */
    body.phone-play :is(.phone-pad, .phone-top, .creative-bar) button { background: rgba(215, 222, 235, 0.2); color: #fff;
      text-shadow: 0 0 2px #000, 0 0 2px #000, 0 1px 3px #000; border: 2px solid rgba(12, 12, 20, 0.6); box-shadow: inset 0 0 0 2px rgba(255, 255, 255, 0.16); opacity: 1; }
    body.phone-play :is(.phone-pad, .phone-top, .creative-bar) button:active { background: rgba(235, 240, 250, 0.45); }
    /* above each arrow: slide your thumb up into it, or tap it. (Taps go through to the game, where any tap jumps) */
    body.phone-play .phone-pad .move-btn { position: relative; }
    body.phone-play .phone-pad .jump-pad { display: flex; align-items: center; justify-content: center; position: absolute; left: -2px; right: -2px; bottom: calc(100% + 6px); height: 46px;
      box-sizing: border-box; font-size: 0.85rem; letter-spacing: 0; background: rgba(110, 200, 90, 0.25); border: 2px solid rgba(12, 12, 20, 0.6); pointer-events: none; }
    body.phone-play .phone-pad .boost-btn { background: linear-gradient(to right, rgba(255, 213, 74, 0.5) var(--charge, 100%), rgba(90, 74, 32, 0.25) var(--charge, 100%)); }
    body.phone-play .creative-bar { background: rgba(13, 13, 24, 0.3); }
  }`;
  let styled = false;
  // whether the phone layout turned on full screen itself; the play screen's
  // Fullscreen button's full screen stays on from one level to the next
  let ownFull = false;
  let leaving = 0, waiting = null; // full screen about to be turned off; a tap that will turn it on

  // `els`: the play screen's parts, so this file can lay them out
  const enter = (root, els) => {
    if (!isPhone()) return;
    if (!styled) {
      const st = document.createElement("style");
      st.textContent = css;
      document.head.appendChild(st);
      styled = true;
    }
    document.body.classList.add("phone-play");
    const hint = document.createElement("div");
    hint.className = "phone-rotate";
    hint.textContent = "📱↻ Turn your phone sideways to play full screen";
    // inside the part that Fullscreen shows, or it's hidden behind it
    (root.querySelector(".play-wrap") || root).prepend(hint);
    els.header.classList.add("phone-top");
    els.panel.classList.add("phone-panel");
    els.msgSlot.classList.add("phone-msg");
    els.padRow.classList.add("phone-pad");
    els.jumpBtn.classList.add("phone-hide");
    els.hide.forEach((n) => n && n.classList.add("phone-hide"));
    // full screen hides the browser's own bars; only works from a tap, and not on iPhones
    const doc = document.documentElement;
    // Straight from one level into the next: it just stays on
    clearTimeout(leaving);
    stopWaiting();
    if (forced || !doc.requestFullscreen || document.fullscreenElement) return;
    const ask = () => doc.requestFullscreen().then(() => { ownFull = true; stopWaiting(); return screen.orientation?.lock?.("landscape"); });
    // It didn't work (a movie came first, so the tap was too long ago)? The next tap does it.
    // Only until it has worked once: anyone who then swipes it away wants it off.
    waiting = () => { ask().catch(() => {}); };
    window.addEventListener("pointerup", waiting);
    ask().catch(() => {});
  };

  const stopWaiting = () => { if (waiting) window.removeEventListener("pointerup", waiting); waiting = null; };
  // held sideways, playing: the buttons are on top of the game
  const sideways = () => document.body.classList.contains("phone-play") && window.innerWidth > window.innerHeight;

  const leave = () => {
    stopWaiting();
    document.body.classList.remove("phone-play");
    // (in a moment, or the next level would start while full screen is still turning off, and not get it back)
    clearTimeout(leaving);
    leaving = setTimeout(() => {
      if (ownFull && document.fullscreenElement) document.exitFullscreen().catch(() => {});
      ownFull = false;
    }, 400);
  };

  window.BDPhone = { viewWidth, enter, leave, sideways };
})();
