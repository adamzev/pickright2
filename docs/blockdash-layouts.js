// The Level Maker's layouts, picked with the Layout row at the top; the choice
// is remembered in this browser. Until you pick one, a phone or tablet starts
// with Hotbar and a computer with Side by side.
//   Classic:      the Level Maker as it always was.
//   Side by side: the blocks in a column next to the level (the column can be
//                 hidden to see more of the level).
//   Hotbar:       the level first, with your last 8 blocks under it and the
//                 rest behind "More blocks".
// In those two the settings are always out (his pick: no Settings button), and
// what you're editing (Level, Background, Boss arena...) sits right above the level.
// On localhost only, there's also the cursed one (the old "Build on top"),
// which turns every colour inside out.
(() => {
  "use strict";

  const KEY = "blockdash_layout";
  const HIDE_KEY = "blockdash_blocks_hidden";
  const LOCAL = ["localhost", "127.0.0.1"].includes(location.hostname);
  const LAYOUTS = [
    ["default", "Classic"],
    ["side", "Side by side"],
    ["hotbar", "Hotbar"],
  ].concat(LOCAL ? [["cursed", "➡️ CURSED ⬅️"]] : []);
  const store = {
    get: (k) => { try { return localStorage.getItem(k); } catch (e) { return null; } },
    set: (k, v) => { try { localStorage.setItem(k, v); } catch (e) { /* private mode */ } },
  };
  // (the layout tried out before it had a name: a, b, c)
  const OLD = { a: "side", b: "hotbar", c: "cursed" };
  // Fingers, or a screen too narrow for two columns (.lay-body's 800px, below):
  // checked once, so making the window smaller doesn't swap the page under you
  const SMALL = !!window.matchMedia && window.matchMedia("(pointer: coarse), (max-width: 800px)").matches;
  const START = SMALL ? "hotbar" : "side";
  const getLayout = () => {
    const v = store.get(KEY) || OLD[store.get("blockdash_spike_layout")];
    return LAYOUTS.some(([k]) => k === v) ? v : START;
  };

  // Hotbar: the blocks you used last, newest first (kept while the page is open)
  let recent = [];
  const HOTBAR_SIZE = 8;
  // what a brand new hotbar starts with: grass, stone, erase, spike, lava, diamond, End, save point
  const HOTBAR_START = ["g", "s", "X", "A", "L", "d", "E", "C"];

  const css = `
    /* wider for Side by side; the side padding keeps ← Levels clear of the mute button */
    #bd-root:has(> .lay-switch[data-l="side"]) { max-width: 1240px; padding-left: 44px; padding-right: 44px; }
    /* cursed: every colour inside out */
    html:has(.lay-switch[data-l="cursed"]) { filter: invert(1); }
    .lay-switch .hint { margin-right: 4px; }
    .lay-body { display: flex; gap: 12px; align-items: flex-start; }
    .lay-pal { flex: 0 0 340px; position: sticky; top: 8px; overflow-y: auto; }
    .lay-grid { flex: 1 1 auto; min-width: 0; }
    .lay-hide { margin-bottom: 8px; }
    @media (max-width: 800px) {
      .lay-body { flex-direction: column; align-items: stretch; }
      .lay-pal { position: static; max-height: none !important; flex-basis: auto; }
    }
    .lay-two { display: grid; grid-template-columns: 1fr 1fr; gap: 8px 16px; margin-top: 8px; align-items: center; }
    .lay-two > .row { margin-top: 0 !important; }
    .lay-two > .lay-wide { grid-column: 1 / -1; }
    @media (max-width: 600px) { .lay-two { grid-template-columns: 1fr; } }
    .lay-settings { display: flex; flex-wrap: wrap; gap: 8px 24px; margin-top: 8px; align-items: center; position: relative; }
    /* (static: the lists that pop out get the whole width of the panel, not just their row) */
    .lay-settings > .row { margin-top: 0 !important; position: static !important; }
    .lay-settings > .lay-wide { flex: 1 0 100%; }
    .lay-edit { margin: 0 0 8px !important; }
    /* on a phone the level's name gets a line of its own, or you only see "My" */
    @media (max-width: 600px) { .lay-name > input[type="text"] { flex: 1 0 100% !important; width: 100%; max-width: none !important; } }
    .lay-hotbar { display: flex; flex-wrap: wrap; gap: 6px; margin-top: 8px; align-items: stretch; }
    .lay-hotbar .pal-item { width: 74px; }
    .lay-hotbar .lay-more { min-width: 90px; }
  `;
  const addCss = () => {
    if (document.getElementById("lay-css")) return;
    const s = document.createElement("style");
    s.id = "lay-css";
    s.textContent = css;
    document.head.appendChild(s);
  };

  const el = (tag, cls, text) => {
    const n = document.createElement(tag);
    if (cls) n.className = cls;
    if (text != null) n.textContent = text;
    return n;
  };

  // p: the Level Maker's parts (see the call in blockdash.js)
  const apply = (p) => {
    addCss();
    const layout = getLayout();
    p.nameRow.classList.add("lay-name");

    // ---- the Layout row ----
    const sw = el("div", "row tight lay-switch");
    sw.dataset.l = layout;
    sw.appendChild(el("span", "hint", "Layout:"));
    for (const [k, label] of LAYOUTS) {
      const b = el("button", "small" + (k === layout ? " green" : ""), label);
      b.onclick = () => { store.set(KEY, k); if (k !== layout) p.reopen(); };
      sw.appendChild(b);
    }
    p.header.insertAdjacentElement("afterend", sw);
    if (layout === "default") return;

    // ---- settings: always out, or in two columns (cursed) ----
    const [emoji, bg, hero, music, edit] = p.settingsRows;
    if (layout === "cursed") {
      // short settings two to a row; Player look is wide, so it gets a row of its own
      const two = el("div", "lay-two");
      hero.classList.add("lay-wide");
      two.append(emoji, bg, music, edit, hero);
      p.namePanel.appendChild(two);
    } else {
      const box = el("div", "lay-settings");
      hero.classList.add("lay-wide");
      box.append(bg, music, emoji, hero);
      p.namePanel.appendChild(box);
      // the boss arenas and other places: on top of the level they change
      edit.classList.add("lay-edit");
      p.gridPanel.insertBefore(edit, p.gridPanel.firstChild);
    }

    // which block is picked right now (a "▾" item opens a tray, so it isn't one block)
    const pickedKey = () => {
      for (const [k, n] of Object.entries(p.palItems)) {
        if (!n.classList.contains("sel")) continue;
        const lbl = n.querySelector(".lbl");
        if (!n.querySelector("canvas") || (lbl && lbl.textContent.trim().endsWith("▾"))) return null;
        return k;
      }
      return null;
    };

    if (layout === "side") {
      // ---- Side by side: blocks in a column next to the level ----
      const body = el("div", "lay-body");
      p.root.insertBefore(body, p.palPanel);
      body.append(p.palPanel, p.gridPanel);
      p.palPanel.classList.add("lay-pal");
      p.gridPanel.classList.add("lay-grid");
      // the column scrolls by itself, and is never taller than the window
      // (the page is zoomed on big screens, so measure instead of using vh)
      const fit = () => {
        if (!p.palPanel.isConnected) { removeEventListener("resize", fit); return; }
        const z = parseFloat(getComputedStyle(document.documentElement).zoom) || 1;
        p.palPanel.style.maxHeight = Math.floor(innerHeight / z - 16) + "px";
      };
      addEventListener("resize", fit);
      fit();

      // hide the blocks column to see more of the level
      let hidden = (store.get(HIDE_KEY) || store.get("blockdash_spike_blocks_hidden")) === "1";
      const toggle = el("button", "small lay-hide", "");
      const showHidden = () => {
        p.palPanel.style.display = hidden ? "none" : "";
        // with the blocks hidden, still say which one you're drawing with
        const k = pickedKey();
        const lbl = k && p.palItems[k].querySelector(".lbl");
        toggle.textContent = hidden ? "▶ Show blocks" + (lbl ? " · drawing with " + lbl.textContent : "") : "◀ Hide blocks";
      };
      toggle.onclick = () => {
        hidden = !hidden;
        store.set(HIDE_KEY, hidden ? "1" : "0");
        showHidden();
      };
      p.gridPanel.insertBefore(toggle, p.gridPanel.firstChild);
      p.palPanel.addEventListener("click", () => setTimeout(showHidden, 0));
      showHidden();
    }

    if (layout === "hotbar") {
      // ---- Hotbar: the level first, your last blocks under it, the rest behind "More" ----
      p.root.insertBefore(p.gridPanel, p.palPanel);
      const hotbar = el("div", "lay-hotbar");
      p.gridPanel.insertBefore(hotbar, p.gridPanel.querySelector(".grid-wrap").nextSibling);
      const more = el("button", "small lay-more", "");
      let open = false;
      const showPal = () => {
        p.palPanel.hidden = !open;
        more.textContent = open ? "Close ▴" : "More blocks ▾";
      };
      more.onclick = () => {
        open = !open;
        showPal();
        if (open) p.palPanel.scrollIntoView({ behavior: "smooth", block: "start" });
      };
      const draw = () => {
        const now = pickedKey();
        const keys = recent.concat(HOTBAR_START.filter((k) => !recent.includes(k)))
          .filter((k) => p.palItems[k] && p.palItems[k].querySelector("canvas") && !p.palItems[k].classList.contains("pack-hide"))
          .slice(0, HOTBAR_SIZE);
        hotbar.innerHTML = "";
        for (const k of keys) {
          const src = p.palItems[k];
          const item = el("div", "pal-item" + (k === now ? " sel" : ""));
          const c = el("canvas");
          c.width = c.height = 32;
          c.getContext("2d").drawImage(src.querySelector("canvas"), 0, 0, 32, 32);
          const lbl = src.querySelector(".lbl");
          item.append(c, el("div", "lbl", lbl ? lbl.textContent : k));
          item.onclick = () => src.click();
          hotbar.appendChild(item);
        }
        hotbar.appendChild(more);
      };
      let last = pickedKey();
      p.palPanel.addEventListener("click", () => setTimeout(() => {
        const k = pickedKey();
        if (!k || k === last) { draw(); return; }
        last = k;
        recent = [k].concat(recent.filter((x) => x !== k)).slice(0, HOTBAR_SIZE);
        draw();
        // picked a new block from the big list: put the list away, back to building
        if (open) {
          open = false;
          showPal();
          p.gridPanel.scrollIntoView({ behavior: "smooth", block: "nearest" });
        }
      }, 0));
      showPal();
      draw();
    }

    if (layout === "cursed") {
      // ---- cursed: build on top, blocks underneath ----
      p.root.insertBefore(p.gridPanel, p.palPanel);
    }
  };

  window.BDLayouts = { apply };
})();
