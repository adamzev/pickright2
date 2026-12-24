// Making your own block, in the order he picked ("Kind first"):
//   1. What kind of block is it? (the Level Maker's tabs: Building, Danger…)
//   2. What should it act like? (only that kind's blocks)
//   3. Start from its picture, or blank?
//   4. Paint it and name it.
// Nothing to paint shows until step 3 is answered.
//
// Only the add-a-block buttons start it (🎨 New / paint in the Level Maker,
// ＋ New block in the Art Studio). Step 4 is the Art Studio laid out for the
// new block: the painting and the colours side by side, the other pictures
// behind "Paint something else", and "Done" takes you back to your level
// with the block picked. Any other way in (the menu's 🎨 Art button, a 🎨
// repaint button) is the Art Studio as it always was.
(() => {
  "use strict";

  // what the Level Maker asks the studio for, and what the studio hands back
  let startNew = false; // open the studio at step 1
  let justMade = false; // the studio is reopening on a block made a moment ago
  let pendingPick = null; // the block to pick when the Level Maker opens again
  let othersOpen = false; // step 4: the "paint something else" pictures are showing
  let kindOf = null, isCat = null; // the Level Maker's sorting of blocks into its tabs

  const KINDS = [["building", "🧱 Building"], ["danger", "⚠️ Danger"], ["mobs", "👾 Mobs"], ["items", "💎 Items"],
    ["machines", "⚙️ Moving"], ["special", "🚩 Special"], ["decor", "🌸 Decoration"], ["cats", "🐱 Cats"],
    ["player", "🧍 Player look"], ["pet", "🐾 Pet"]];

  const css = `
    .nb-paintrow { display: flex; gap: 12px; align-items: flex-start; }
    .nb-paintrow > .panel { margin-top: 0; }
    .nb-paintrow > .nb-paintmain { flex: 1 1 auto; min-width: 0; }
    .nb-paintrow > .nb-side { flex: 0 0 300px; display: flex; flex-direction: column; gap: 12px; }
    .nb-side > .panel { margin: 0; }
    @media (max-width: 800px) {
      .nb-paintrow { flex-direction: column; align-items: stretch; }
      .nb-paintrow > .nb-side { flex-basis: auto; }
    }
    .nb-step { font-size: 13px; opacity: 0.7; letter-spacing: 1px; text-transform: uppercase; }
  `;
  const addCss = () => {
    if (document.getElementById("nb-css")) return;
    const s = document.createElement("style");
    s.id = "nb-css";
    s.textContent = css;
    document.head.appendChild(s);
  };

  const el = (tag, cls, html) => {
    const n = document.createElement(tag);
    if (cls) n.className = cls;
    if (html != null) n.innerHTML = html;
    return n;
  };
  const Art = () => window.BDArt;
  const ownBlock = (k) => Art().customBlocks().some((b) => b.key === k && !b.shipped);
  const labelOf = (k) => (Art().customBlocks().find((b) => b.key === k) || {}).label;

  // ---------- the Level Maker ----------
  // p: { palItems, newBlockItem, getSel, toStudio, toast, kindOf, isCat }
  const editor = (p) => {
    kindOf = p.kindOf;
    isCat = p.isCat;
    // back from the studio: pick the block you were painting, ready to build with
    if (pendingPick && p.palItems[pendingPick]) {
      p.palItems[pendingPick].click();
      p.toast("Picked " + p.palItems[pendingPick].querySelector(".lbl").textContent + ": build with it!");
    }
    pendingPick = null;
    if (!p.newBlockItem) return;
    p.newBlockItem.onclick = () => {
      const sel = p.getSel();
      // one of your own picked: repaint it
      if (ownBlock(sel)) { p.toStudio(sel); return; }
      startNew = true;
      p.toStudio(undefined);
    };
  };

  // ---------- the Art Studio ----------
  // p: see the call at the end of showArtStudio in blockdash.js
  const studio = (p) => {
    addCss();
    const root = p.root;
    const made = justMade;
    justMade = false;
    const asking = startNew;
    startNew = false;

    // leaving with one of your own blocks picks it back in the Level Maker
    const goBack = () => {
      const k = p.getKey();
      if (p.isMine(k)) pendingPick = k;
      p.onBack();
    };
    if (p.onBack) p.backBtn.onclick = goBack;
    p.newBtn.onclick = () => { startNew = true; p.reopen(); };

    if (asking) { steps(p); return; }
    // not making a new block: the Art Studio as it always was
    if (!made) return;

    // ---- the painting and the colours side by side ----
    const sub = root.querySelector(":scope > p.sub");
    const row = el("div", "nb-paintrow");
    const side = el("div", "nb-side");
    p.gridPanel.classList.add("nb-paintmain");
    side.append(p.colPanel, p.prevPanel);
    row.append(p.gridPanel, side);
    (sub || p.header).insertAdjacentElement("afterend", row);

    p.gridPanel.querySelector("h2").insertAdjacentHTML("afterbegin",
      '<span class="nb-step">New block · step 4 of 4: paint it and name it</span><br>');
    // name it here (it starts as "My lava" or the like)
    if (p.isMine(p.getKey())) {
      const k = p.getKey();
      const nameRow = el("div", "row");
      nameRow.appendChild(el("span", "hint", "Name:"));
      const nm = el("input");
      nm.type = "text";
      nm.maxLength = 20;
      nm.value = labelOf(k);
      const save = () => {
        const want = nm.value.trim();
        if (!want || want === labelOf(k)) return;
        Art().applyPack({ [k]: Object.assign(Art().getPixels(k), { name: want }) }, true);
        justMade = true;
        p.reopen(k);
        justMade = false;
        p.toast("Renamed!");
      };
      nm.onchange = save;
      nm.onkeydown = (e) => { if (e.key === "Enter") save(); };
      nameRow.appendChild(nm);
      p.gridPanel.insertBefore(nameRow, p.gridPanel.children[1]);
      nm.focus();
      nm.select();
    }

    // ---- above the painting: Done, and the other pictures behind a button ----
    const doneRow = el("div", "row");
    doneRow.style.margin = "0 0 12px";
    if (p.onBack) {
      const done = el("button", "green", "✓ Done: build with it");
      done.onclick = goBack;
      doneRow.appendChild(done);
    }
    const others = el("button", "small");
    const showOthers = () => {
      p.pickPanel.style.display = othersOpen ? "" : "none";
      others.textContent = othersOpen ? "Close the pictures ▴" : "🖼 Paint something else ▾";
    };
    others.style.marginLeft = "auto";
    others.onclick = () => {
      othersOpen = !othersOpen;
      showOthers();
      if (othersOpen) p.pickPanel.scrollIntoView({ behavior: "smooth", block: "start" });
    };
    doneRow.appendChild(others);
    row.insertAdjacentElement("beforebegin", doneRow);
    row.insertAdjacentElement("afterend", p.pickPanel);
    showOthers();
    // picked a picture: put them away and go back up to the painting
    p.pickGrid.addEventListener("click", () => {
      othersOpen = false;
      showOthers();
      p.gridPanel.scrollIntoView({ behavior: "smooth", block: "start" });
    });

    // the painting sizes itself to its box, which just changed
    dispatchEvent(new Event("resize"));
  };

  // ---------- steps 1 to 3: nothing to paint yet ----------
  const steps = (p) => {
    const root = p.root;
    [...root.children].filter((n) => n !== p.header && !n.matches(".menu-head, .menu-nav")).forEach((n) => { n.style.display = "none"; });
    const box = el("div", "panel");
    root.appendChild(box);
    const head = el("h2");
    const body = el("div");
    box.append(head, body);

    const label = {};
    for (const s of p.starts) label[s.key] = s.label;
    // his own blocks go with what they act like; player looks and pets have their own kinds
    const baseOf = (k) => (Art().customBlocks().find((b) => b.key === k) || {}).base || k;
    const kindOfKey = (k) => (baseOf(k) === "player" ? "player" : /^pet[A-Z]/.test(baseOf(k)) ? "pet"
      : kindOf ? kindOf(k) : "building");
    // not "Button (pressed)" and the like: those are the same block in another state
    const all = p.starts.map((s) => s.key).filter((k) => !/\)$/.test(label[k].trim()));
    const inKind = (kind) => all.filter((k) => kindOfKey(k) === kind || (kind === "cats" && isCat && isCat(k)));
    const card = (k, text, small) => {
      const item = el("div", "pal-item");
      item.appendChild(p.spriteThumb(k, 32, 32));
      item.appendChild(el("div", "lbl", text));
      if (small) { const s2 = el("div", "lbl", small); s2.style.opacity = "0.6"; item.appendChild(s2); }
      return item;
    };

    const navRow = el("div", "row");
    navRow.style.marginTop = "12px";
    const back = el("button", "small", "← Back");
    const cancel = el("button", "small", "Cancel");
    cancel.onclick = () => (p.onBack ? p.onBack() : p.reopen());
    // or change a block that's already there
    const repaint = el("button", "small", "🖌 Repaint a block that's already there");
    repaint.onclick = () => p.reopen(p.getKey());
    repaint.style.marginLeft = "auto";
    navRow.append(back, cancel, repaint);

    const step1 = () => {
      head.innerHTML = '<span class="nb-step">New block · step 1 of 4</span><br>What kind of block is it?';
      body.innerHTML = "";
      const grid = el("div", "palette");
      for (const [kind, kindLabel] of KINDS) {
        const ks = inKind(kind);
        if (!ks.length) continue;
        const item = card(ks[0], kindLabel, ks.length + " to pick from");
        item.onclick = () => step2(kind, kindLabel);
        grid.appendChild(item);
      }
      body.appendChild(grid);
      back.style.display = "none";
      repaint.style.display = "";
      body.appendChild(navRow);
    };
    const step2 = (kind, kindLabel) => {
      head.innerHTML = `<span class="nb-step">New block · step 2 of 4 · ${kindLabel}</span><br>What should it act like?`;
      body.innerHTML = "";
      body.appendChild(el("p", "hint", "Your block works just like the one you pick here. Tap one:"));
      const grid = el("div", "palette");
      for (const k of inKind(kind)) {
        const item = card(k, label[k]);
        item.onclick = () => step3(kind, kindLabel, k);
        grid.appendChild(item);
      }
      body.appendChild(grid);
      back.style.display = "";
      repaint.style.display = "none";
      back.onclick = step1;
      body.appendChild(navRow);
      scrollTo(0, 0);
    };
    // its picture to start from, or a blank one (it acts the same either way)
    const step3 = (kind, kindLabel, from) => {
      head.innerHTML = `<span class="nb-step">New block · step 3 of 4 · acts like ${label[from]}</span><br>Start from its picture, or blank?`;
      body.innerHTML = "";
      const grid = el("div", "palette");
      const pic = card(from, "Its picture");
      pic.onclick = () => make(from, false);
      const blank = el("div", "pal-item");
      const c = el("canvas");
      c.width = c.height = 32;
      const cx = c.getContext("2d");
      for (let y = 0; y < 4; y++) for (let x = 0; x < 4; x++) {
        cx.fillStyle = (x + y) % 2 ? "#23232c" : "#2e2e3a";
        cx.fillRect(x * 8, y * 8, 8, 8);
      }
      blank.append(c, el("div", "lbl", "Blank"));
      blank.onclick = () => make(from, true);
      grid.append(pic, blank);
      body.appendChild(grid);
      back.onclick = () => step2(kind, kindLabel);
      body.appendChild(navRow);
    };
    const make = (from, blank) => {
      const k = Art().addBlock("My " + label[from].toLowerCase(), from);
      if (!k) { p.toast("Couldn't make the block"); return; }
      if (blank) {
        const look = Art().getPixels(k);
        look.px = look.px.map(() => null);
        look.name = labelOf(k);
        Art().applyPack({ [k]: look }, true);
      }
      justMade = true;
      p.reopen(k);
      justMade = false;
    };
    step1();
  };

  window.BDNewBlock = { editor, studio };
})();
