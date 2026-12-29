// Languages. The game is written in English; this swaps the words as they
// reach the screen, so no other file has to know about it:
//   - words on the page: watched, and swapped before they're ever painted
//   - words drawn on a canvas: fillText and measureText look them up
// Anything without a translation just stays English. In English none of this
// runs at all.
//
// To add a language: copy blockdash-lang-ja.js, translate the right-hand side,
// add it to NAMES below and to blockdash.html. In a word list, {n} is any
// number, {w} is words that are in the list themselves ("Mega {w}" with
// "diamond"), and " · " splits a line into parts that are looked up one by one.
// Emoji, arrows and spaces at the ends don't matter: "Play" also does "▶ Play".
//
// What players write (level names, signs, dialogs) is never translated.
// On localhost, BDLang.missing() lists what's been on screen without a translation.
window.BDLang = (() => {
  "use strict";
  const NAMES = { en: "English", ja: "日本語", es: "Español", zh: "简体中文", ko: "한국어", fr: "Français" };
  const KEY = "blockdash_lang"; // what the player picked; not set: the browser's language
  const LISTS = {}; // each language's file adds itself: { page: {…}, canvas: {…}, font }

  const known = (v) => (Object.hasOwn(NAMES, v) ? v : null);
  const pick = () => {
    const asked = known(new URLSearchParams(location.search).get("lang")); // ?lang=ja, for trying one out
    if (asked) return asked;
    try { const v = known(localStorage.getItem(KEY)); if (v) return v; } catch (e) { /* not saved */ }
    for (const l of navigator.languages || [navigator.language || "en"]) {
      if (/^zh-(tw|hk|mo|hant)/i.test(l)) continue; // (they read Traditional Chinese, and ours is Simplified)
      const v = known(String(l).toLowerCase().split("-")[0]);
      if (v) return v;
    }
    return "en";
  };
  const lang = pick();
  // Once it's the saved choice, ?lang isn't needed, so the address is tidied up
  window.addEventListener("load", () => {
    const u = new URL(location.href);
    try { if (!u.searchParams.has("lang") || localStorage.getItem(KEY) !== lang) return; } catch (e) { return; }
    const rest = u.search.slice(1).split("&").filter((q) => !q.startsWith("lang=")).join("&");
    history.replaceState(history.state, "", u.pathname + (rest ? "?" + rest : "") + u.hash);
  });
  const missed = new Set(), done = new Set(); // (done: our own words, seen again when they reach the page)

  // "Level {n} of {n}" → a pattern that finds the numbers (and the words, for {w})
  const compile = (list) => {
    const exact = new Map(), patterns = [];
    for (const [en, to] of Object.entries(list)) {
      const holes = en.match(/\{[nw]\}/g);
      if (!holes) { exact.set(en, to); continue; }
      const re = en.split(/\{[nw]\}/).map((s) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"))
        .reduce((a, b, i) => a + (holes[i - 1] === "{w}" ? "(.+)" : "([\\d,.]+)") + b);
      patterns.push([new RegExp("^" + re + "$"), to, holes]);
    }
    return { exact, patterns };
  };
  // {n} or {w} is the next one; {1} {2} pick one, for languages that say them in another order
  const fill = (to, nums) => { let i = 0; return to.replace(/\{([nw]|\d)\}/g, (_, k) => nums[/\d/.test(k) ? k - 1 : i++]); };
  const find = (list, s) => {
    let to = list.exact.has(s) ? list.exact.get(s) : null;
    for (const [re, t, holes] of to === null ? list.patterns : []) {
      const m = re.exec(s);
      if (!m) continue;
      const got = m.slice(1).map((v, i) => (holes[i] === "{w}" ? inner(list, v) : v));
      if (got.includes(null)) continue; // words we don't know (a player's own): leave the whole line
      to = fill(t, got);
      break;
    }
    if (to !== null && done.size < 5000) done.add(to);
    return to;
  };
  const EDGES = /^([^\p{L}\p{N}(+]*)([\s\S]*?)([\s+−▶▾✓▮▯]*)$/u;
  // the words in a {w}, with any emoji in front of them, or null if they aren't in the list
  const inner = (list, s) => {
    const [, a, core, b] = EDGES.exec(s);
    const to = core ? find(list, core) : null;
    return to === null ? null : a + to + b;
  };
  const part = (list, s) => {
    const whole = find(list, s.trim());
    if (whole !== null) return s.replace(s.trim(), () => whole);
    const [, a, core, b] = EDGES.exec(s);
    const to = core && find(list, core);
    if (to) { done.add((a + to + b).trim()); return a + to + b; }
    if (/[A-Za-z]{2}/.test(core) && !done.has(s.trim())) missed.add(s.trim());
    return s;
  };
  const words = (list, s) => {
    if (!/[A-Za-z]/.test(s)) return s;
    const whole = find(list, s.trim());
    return whole !== null ? s.replace(s.trim(), () => whole) : s.split(" · ").map((p) => part(list, p)).join(" · ");
  };

  // The setting: at the top of the menu, in the same place in every language.
  // It has a blocky 文A sign (in the css) and each language's own name for
  // itself, so anyone can find their way, whatever language they've landed in.
  const picker = () => {
    const pick = document.createElement("select");
    pick.className = "music-pick lang-pick";
    pick.setAttribute("aria-label", "Language");
    for (const [k, name] of Object.entries(NAMES)) {
      const o = document.createElement("option");
      o.value = k;
      o.lang = k;
      o.textContent = name;
      o.selected = k === lang;
      pick.append(o);
    }
    pick.onchange = () => {
      try { localStorage.setItem(KEY, pick.value); } catch (e) { return; }
      // A new address and not a reload: after a reload, Chrome's "translate this
      // page?" still goes by the language before
      const u = new URL(location.href);
      u.searchParams.set("lang", pick.value);
      u.hash = "";
      location.replace(u);
    };
    return pick;
  };

  // On the menu, in any language but English: says that an AI translated it,
  // and asks for help. tell: opens the feedback page (or nothing, if it's off)
  const note = (tell) => {
    if (lang === "en") return null;
    const p = document.createElement("p");
    p.className = "hint lang-note";
    p.append("This was translated by AI, so there may be mistakes.");
    if (tell) {
      const b = document.createElement("button");
      b.className = "small";
      b.textContent = "Fix a translation";
      b.onclick = tell;
      p.append(" ", b);
    }
    return p;
  };

  // called by the language's own file, once its words are loaded
  const add = (code, list) => {
    LISTS[code] = list;
    if (code === lang) start(list);
  };

  const start = (raw) => {
    const page = compile(raw.page), canvas = compile(raw.canvas);
    document.documentElement.lang = lang;
    if (raw.font) {
      const link = document.createElement("link");
      link.rel = "stylesheet";
      link.href = `https://fonts.googleapis.com/css2?family=${raw.font.replace(/ /g, "+")}&display=swap`;
      document.head.append(link);
    }

    // Names players give their levels stay as they are. The game's own two
    // cards look the same as a level's, so those are let through.
    const OWN = new Set(["Endless", "Daily level"]);
    const theirs = (n) => {
      const p = n.parentElement;
      if (!p || p.closest("script, style, textarea, .own-words, .play-wrap h1, .flash-warning h1")) return true;
      const name = p.closest(".level-card .name");
      return !!name && name === p && !OWN.has(EDGES.exec(n.data.trim())[2]);
    };
    const ATTRS = ["placeholder", "title", "aria-label"];
    const text = (n) => {
      if (!n.data.trim() || theirs(n)) return;
      const to = words(page, n.data);
      if (to !== n.data) n.data = to;
    };
    const attrs = (e) => {
      for (const a of ATTRS) {
        const v = e.getAttribute(a);
        if (!v) continue;
        const to = words(page, v);
        if (to !== v) e.setAttribute(a, to);
      }
    };
    const all = (n) => {
      if (n.nodeType === 3) { text(n); return; }
      if (n.nodeType !== 1) return;
      attrs(n);
      const w = document.createTreeWalker(n, NodeFilter.SHOW_ELEMENT | NodeFilter.SHOW_TEXT);
      while (w.nextNode()) (w.currentNode.nodeType === 3 ? text : attrs)(w.currentNode);
    };
    new MutationObserver((list) => {
      for (const m of list) {
        if (m.type === "childList") m.addedNodes.forEach(all);
        else if (m.type === "characterData") text(m.target);
        else attrs(m.target);
      }
    }).observe(document.body, { childList: true, subtree: true, characterData: true, attributes: true, attributeFilter: ATTRS });
    all(document.body);

    // The game's own pop-up questions
    for (const k of ["confirm", "alert", "prompt"]) {
      const was = window[k].bind(window);
      window[k] = (msg, ...more) => was(words(page, String(msg)), ...more);
    }

    // Words on a canvas. A level's title is drawn with a most-width (the 4th
    // argument), and it's the player's own words, so those are left alone.
    const proto = CanvasRenderingContext2D.prototype;
    const drawn = new Map(); // each is looked up once, as these run every frame
    const look = (s) => {
      if (!drawn.has(s)) {
        if (drawn.size > 2000) drawn.clear(); // (timers and scores make new ones all the time)
        drawn.set(s, words(canvas, s));
      }
      return drawn.get(s);
    };
    const withFont = (ctx, go) => {
      const was = ctx.font;
      if (raw.font && !was.includes(raw.font)) ctx.font = was.replace(/px /, `px "${raw.font}", `);
      const r = go();
      ctx.font = was;
      return r;
    };
    for (const k of ["fillText", "strokeText", "measureText"]) {
      const was = proto[k];
      proto[k] = function (s, ...more) {
        const str = String(s), to = more.length > 2 ? str : look(str);
        return to === str ? was.call(this, s, ...more) : withFont(this, () => was.call(this, to, ...more));
      };
    }
  };

  return { lang, add, picker, note, missing: () => [...missed] };
})();
