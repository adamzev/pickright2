// The Glitchy End portal (Adam's son's design): invisible in play. Touch it and
// everything fades to white, then a button appears in runes: ᛞᛟ ᚾᛟᛏ ᛈᚱᛖᛊᛊ
// ("DO NOT PRESS" in real Elder Futhark runes). Pressing it wins the level and
// goes straight back to the levels list.
(() => {
  const RUNES = "ᛞᛟ ᚾᛟᛏ ᛈᚱᛖᛊᛊ";
  const FADE = 1.2; // seconds to go all white
  const css = `
  .glitch-end { position: fixed; inset: 0; z-index: 100; background: #fff; opacity: 0;
    transition: opacity ${FADE}s ease-in; display: flex; align-items: center; justify-content: center; }
  .glitch-end.on { opacity: 1; }
  .glitch-end button { font-size: 34px; letter-spacing: 6px; padding: 18px 30px; background: #111; color: #fff;
    border: 3px solid #000; opacity: 0; transition: opacity 0.6s; }
  .glitch-end button.on { opacity: 1; }
  @media (prefers-reduced-motion: reduce) { .glitch-end, .glitch-end button { transition: none; } }`;
  let styled = false;

  // onPress runs when the button is pressed (it wins the level)
  const start = (onPress) => {
    if (!styled) {
      const st = document.createElement("style");
      st.textContent = css;
      document.head.appendChild(st);
      styled = true;
    }
    const page = document.createElement("div");
    page.className = "glitch-end";
    const btn = document.createElement("button");
    btn.textContent = RUNES;
    btn.title = "?";
    btn.disabled = true;
    btn.onclick = () => { page.remove(); onPress(); };
    page.appendChild(btn);
    document.body.appendChild(page);
    requestAnimationFrame(() => page.classList.add("on"));
    setTimeout(() => { btn.disabled = false; btn.classList.add("on"); btn.focus(); }, FADE * 1000);
    return () => page.remove(); // for leaving the level some other way
  };

  window.BDGlitchEnd = { start };
})();
