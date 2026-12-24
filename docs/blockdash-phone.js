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
    body.phone-play .phone-top button { padding: 4px 8px; font-size: 11px; opacity: 0.85; }
    /* the score sits on the game; taps go through it to jump */
    body.phone-play .play-hud { position: fixed; z-index: 60; top: 6px; left: max(8px, env(safe-area-inset-left, 0px));
      pointer-events: none; font-size: 12px; text-shadow: 0 1px 2px #000; margin: 0; }
    body.phone-play .phone-hide { display: none !important; }
    body.phone-play .phone-msg { position: fixed; z-index: 60; left: 50%; bottom: 10px; transform: translateX(-50%); }
    body.phone-play .phone-pad { position: fixed; z-index: 60; left: 0; right: 0; bottom: 10px; margin: 0;
      justify-content: space-between; padding: 0 16px; pointer-events: none; }
    body.phone-play .phone-pad button { pointer-events: auto; }
  }`;
  let styled = false;
  // whether the phone layout turned on full screen itself; the play screen's
  // Fullscreen button's full screen stays on from one level to the next
  let ownFull = false;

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
    if (!forced && doc.requestFullscreen && !document.fullscreenElement) {
      doc.requestFullscreen().then(() => { ownFull = true; screen.orientation?.lock?.("landscape"); }).catch(() => {});
    }
  };

  const leave = () => {
    document.body.classList.remove("phone-play");
    if (ownFull && document.fullscreenElement) document.exitFullscreen().catch(() => {});
    ownFull = false;
  };

  window.BDPhone = { viewWidth, enter, leave };
})();
