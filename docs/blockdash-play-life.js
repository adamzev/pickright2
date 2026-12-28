// Block Dash play screen: dying and winning, explosions and sparkles, and Blink teleports.
//
// Part of showPlay in blockdash.js, which calls this once per level played.
// S holds the play screen's changing values (S.player, S.grid, …), P the
// helpers shared between the play files, BD blockdash.js's own constants.
window.BDPlayLife = (S, P, BD) => {
  "use strict";
  const {
    armorPic, bestKey, builtinLevels, dailyLevelDone, dailyNote, dayKey, el, GALAXY_KEY, galaxyWon,
    getBest, GHOST_BONUS, H, JUMP_V, loadBag, loadPets, musicOf, NINE_SAFE, noteKey,
    PLAYER_H, PLAYER_W, saveBag, savePets, setBest, SHIELD_TIME, TELEPORT, toast, unlockPet
  } = BD;
  const {
    bag, chain, endRun, fromEditor, hasEyes, hasPearls, hasRods, jumpBtn, level, msgSlot,
    onExit, petBase, reset, shieldEl, showItems, sword, tellOnce, VIEW_COLS
  } = P;

  const explode = (cx, cy, colors) => {
    for (let i = 0; i < 34; i++) {
      const a = Math.random() * Math.PI * 2;
      const sp = 3 + Math.random() * 11;
      S.particles.push({
        x: cx, y: cy,
        vx: Math.cos(a) * sp,
        vy: Math.sin(a) * sp - 4,
        life: 0.5 + Math.random() * 0.6,
        c: colors[(Math.random() * colors.length) | 0],
      });
    }
  };

  // g = this particle's own gravity (negative floats up), s = its size in blocks
  const ember = () => {
    S.particles.push({
      x: S.player.x + Math.random() * PLAYER_W, y: S.player.y + Math.random() * PLAYER_H,
      vx: (Math.random() - 0.5) * 2, vy: -1 - Math.random() * 3, g: -5,
      life: 0.4 + Math.random() * 0.5,
      c: ["#ffd54a", "#ff8a3d", "#e04a2f", "#ff5a1f"][(Math.random() * 4) | 0],
    });
  };

  const puff = () => {
    for (let i = 0; i < 16; i++) {
      const s = 0.22 + Math.random() * 0.26;
      S.particles.push({
        x: S.player.x + PLAYER_W / 2 + (Math.random() - 0.5) * 0.9 - s / 2,
        y: S.player.y + PLAYER_H / 2 + (Math.random() - 0.5) * 0.9 - s / 2,
        vx: (Math.random() - 0.5) * 1.6, vy: -0.3 - Math.random() * 1.2, g: -1.5, s,
        life: 0.35 + Math.random() * 0.3,
        c: ["#ffffff", "#e6e6e6", "#cfcfcf"][(Math.random() * 3) | 0],
      });
    }
  };

  // Each kind of death looks different: TNT and walls go boom, lava and fire
  // set you alight, a spike makes you tip over and puff away, a watcher deletes.
  // A shield from the shop turns one mob hit (blaze, fireball, end mob, the boss) into
  // a couple of seconds where mobs can't hurt you. Only mobs: saving you
  // from lava or a pit would need somewhere safe to put you, and not every
  // safe-looking square is one you can still beat the level from. It is
  // used up for good straight away, even if you then quit the level.
  const shielded = () => {
    if (S.shieldT > 0) return true;
    if (S.armor > 0) {
      S.armor--;
      showItems();
      S.shieldT = SHIELD_TIME;
      toast(armorPic() + " Your armor saved you! It broke off");
      // it cracks and falls off in starry pieces
      explode(S.player.x + PLAYER_W / 2, S.player.y + PLAYER_H / 2, ["#1a1850", "#2b2a7a", "#7ee8ff", "#ffffff"]);
      return true;
    }
    if (bag.shields < 1) return false;
    bag.shields--;
    saveBag(Object.assign(loadBag(), { shields: bag.shields }));
    shieldEl.textContent = "🛡 " + bag.shields;
    S.shieldT = SHIELD_TIME;
    toast("🛡 Your shield saved you!");
    sparkle(S.player.x + PLAYER_W / 2, S.player.y + PLAYER_H / 2, ["#3f7fd6", "#9cc4ff", "#ffffff"]);
    return true;
  };

  // A crash page over the whole screen, with the music off, made to look like
  // this level (blockdash-crash.js). Respawn takes you to the arena and the
  // Galactic Monstrosity.
  const fakeCrash = () => {
    S.state = "crash";
    S.holding = false;
    window.BDMusic.level(null);
    window.BDCrashPage.start({
      rows: S.template, looks: S.startLooks, bg: S.bgNow || BD.bgOf(level), hero: P.hero, BD, game: P.crashGame,
      onRespawn: () => {
        window.BDMusic.level(musicOf(level));
        S.state = "run";
        P.enterCrash();
      },
    });
  };

  // back to the last ground you stood on, a little way back, so a pit,
  // lava or a wall can't keep you stuck. A mob's hit just knocks you back.
  const bounceBack = (byMob) => {
    if (!byMob && S.safe) {
      S.player.x = Math.max(0, S.safe.x - 1.5); S.player.y = S.safe.y; S.player.vy = 0;
    } else { S.knock = -6; S.player.vy = -JUMP_V * 0.6; }
    S.climb = null;
    sparkle(S.player.x + PLAYER_W / 2, S.player.y + PLAYER_H / 2, ["#ff9800", "#ffd54a", "#ffffff"]);
  };

  const die = (kind = "boom", byMob = false) => {
    if (S.state !== "run") return;
    if (S.nineT > 0) return; // a life just saved you: a moment to get clear
    if (S.prank) { // Daddy mode: nothing hurts, and nothing you own gets used up
      S.nineT = NINE_SAFE;
      bounceBack(byMob);
      window.BDMusic.sfx("cat");
      toast("😹 Meow! You can't lose in Daddy Fun Edition");
      return;
    }
    // the mode's free hits go before a bought shield or armor, which are used up for good
    if (byMob && (S.shieldT > 0 || (!(S.hitsLeft > 0) && shielded()))) return;
    if (S.creative || S.hitsLeft > 0 || S.nineLives > 0 || S.apples > 0) {
      // Nine lives (or a golden apple, or a mode's extra hit): this one
      // doesn't count. Bounce back (or, falling, go back to where you last
      // stood). The mode's hits go first (they come back each life), then an apple.
      // Creative mode has endless lives: nothing gets used up.
      const modeHit = !S.creative && S.hitsLeft > 0;
      const apple = !S.creative && !modeHit && S.apples > 0;
      if (S.creative) { /* infinite lives */ } else if (modeHit) S.hitsLeft--; else if (apple) S.apples--; else S.nineLives--;
      S.nineT = NINE_SAFE;
      bounceBack(byMob);
      if (S.creative) { tellOnce("creativeLife", "🎨 Creative: infinite lives!"); return; }
      if (modeHit) { toast(S.hitsLeft ? `💔 Ouch! ${S.hitsLeft + 1} hits left` : "💔 Ouch! Next hit and you're out"); return; }
      toast(apple ? "🍎 The golden apple saved you!"
        : S.nineLives ? `😺 Saved! ${S.nineLives} li${S.nineLives === 1 ? "fe" : "ves"} left` : "😺 Saved! That was your last extra life");
      return;
    }
    goDown(kind);
  };
  // really losing a life (die() above decides whether you do)
  const goDown = (kind) => {
    S.state = "dead";
    S.deathKind = kind;
    window.BDStats?.died(level, kind, S.player.x);
    S.deadT = 0;
    if (!S.prank) window.BDBadges.add("deaths");
    if (S.run) S.run.deaths++;
    if (S.lifeStep < 1 / P.STEP && !S.checkpoint && !S.prank) window.BDBadges.earn("oops");
    S.poofed = false;
    if (kind === "burn") {
      for (let i = 0; i < 14; i++) ember();
    } else if (kind !== "poof") {
      if (kind === "megaboom") {
        explode(S.player.x + PLAYER_W / 2, S.player.y + PLAYER_H / 2, ["#f08bff", "#c22fd0", "#ffd54a", "#ffffff"]);
      }
      explode(S.player.x + PLAYER_W / 2, S.player.y + PLAYER_H / 2,
        kind === "delete" ? ["#b46bff", "#2a1240", "#f4f0ff", "#7a2fd0"]
          : ["#ffd54a", "#ff8a3d", "#e04a2f", "#8c8c8c"]);
    }
    jumpBtn.disabled = true;
  };

  // Daddy mode's one way to lose (his idea): TNT you grabbed out of the air yourself
  const ownTnt = () => {
    if (S.state !== "run") return;
    goDown("boom");
    P.prankTask("fail");
  };

  // Fireworks after a level (his dad's prize): rockets fly up from the bottom of
  // the screen and burst. On low effects there are only a few, and they're slower.
  const FIRE_COLORS = [["#ffd54a", "#fff3b0"], ["#ff5a4a", "#ffb0a0"], ["#4fe0d8", "#b6fffa"], ["#c58bff", "#ead4ff"], ["#5fd35f", "#c8ffc8"]];
  const startFire = () => {
    if (!P.fireworks) return;
    msgSlot.classList.add("fireworks"); // not so dark behind the message, so you can see them
    const calm = window.BDEffects.calm();
    S.fire = { left: calm ? 4 : 12, gap: calm ? 1.1 : 0.4, t: 0.3, n: 0, up: [] };
  };
  const fireShow = (dt) => {
    const f = S.fire, cols = VIEW_COLS / S.zoom, rows = H / S.zoom;
    f.t -= dt;
    if (f.t <= 0 && f.left > 0) {
      f.left--;
      f.t = f.gap;
      // (steps of 0.62 so they spread out over the whole screen)
      f.up.push({ x: S.camX + cols * (0.06 + 0.88 * ((f.n * 0.62 + 0.15) % 1)), y: S.camY + rows,
        to: S.camY + rows * (0.12 + Math.random() * 0.25), c: FIRE_COLORS[f.n % FIRE_COLORS.length] });
      f.n++;
    }
    for (const r of f.up) {
      r.y -= rows * 1.3 * dt;
      S.particles.push({ x: r.x, y: r.y, vx: (Math.random() - 0.5) * 0.8, vy: 1, g: 2, life: 0.35, c: "#ffd54a" });
      if (r.y > r.to) continue;
      r.done = true;
      window.BDMusic.sfx("pop");
      for (let i = 0; i < 48; i++) { // two rings, one inside the other
        const a = (i / 24) * Math.PI * 2, sp = i < 24 ? 6 : 3.2;
        S.particles.push({ x: r.x, y: r.y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp - 1, g: 4,
          life: 0.9 + Math.random() * 0.5, s: 0.2, c: r.c[i < 24 ? 0 : 1] });
      }
    }
    f.up = f.up.filter((r) => !r.done);
    if (!f.left && !f.up.length) S.fire = null;
  };

  // Creative mode's win: just for fun, so no coins, badges, best score or ghost
  const creativeWin = () => {
    S.state = "win";
    // Daddy mode's task (his answer to it): wither roses nearly the whole way, so it never sped up
    if (S.prank && S.prankSlow > 1 && S.prankSlow > 3 * S.prankT) P.prankTask("speed");
    if (S.prank) { P.prankWon(); P.prankShow(); } else startFire();
    jumpBtn.disabled = true;
    explode(S.player.x + PLAYER_W / 2, S.player.y + PLAYER_H / 2, ["#4fe0d8", "#b6fffa", "#ffd54a", "#c58bff"]);
    const box = el("div", "overlay-msg");
    box.innerHTML = S.prank ? `<div class="big">😜 Daddy Fun Edition: level done!</div><div>But it doesn't count. Turn Daddy Fun Edition off to win for real!</div>`
      : `<div class="big">🎨 Creative: level done!</div><div>Creative mode doesn't give coins or badges.</div>`;
    const row = el("div", "row");
    row.style.justifyContent = "center";
    const again = el("button", "green small", "▶ Play again");
    again.onclick = () => reset(true);
    const out = el("button", "small", "← Levels");
    out.onclick = () => { P.stop(); onExit(); };
    row.append(again, out, ...(level.onEdit ? [P.editButton()] : []));
    box.appendChild(row);
    msgSlot.innerHTML = "";
    msgSlot.appendChild(box);
  };

  const boom = (kind) => {
    if (S.state === "run" && !S.prank) window.BDBadges.add("tnt");
    die(kind);
  };

  const win = () => {
    if (S.state !== "run") return;
    if (S.creative || S.prank) { creativeWin(); return; }
    if (P.weird) window.BDWeirdTasks.done("finish");
    const beatGhost = endRun(true);
    window.BDStats?.won(level, S.run && S.run.deaths);
    P.counter?.win();
    const M = window.BDMusic, B = window.BDBadges;
    B.cleared(bestKey(level), builtinLevels().map(bestKey));
    // first, so their coins are in the bag before the bag is re-read below
    if (S.inBoss && level.glitch) B.earn("glitch");
    const gift = !!(level.onWin && level.onWin()); // the Cat Box's level: another gift
    const daily = level.daily && level.daily === dayKey() ? dailyLevelDone() : null;
    dailyNote("win");
    if (S.run && !S.run.deaths) dailyNote("perfect");
    // (Code 0's battle and epic level aren't the TNT Mech: no boss badges for them)
    if (S.inBoss && !S.crash && !S.code0) dailyNote("boss");
    if (S.inBoss && !level.glitch && !S.crash && !S.code0) { B.earn("boss"); if (!sword) B.earn("bare"); }
    // Code 0's epic level, finished: the cape, and its diamond rain pays in any level
    const epic = P.winCode0();
    // a castle level won (the Castle background): the horse pet, the first time
    if ((S.bgNow || level.bg) === "castle" && unlockPet("petHorse")) toast("🐴 You beat a castle! The horse pet is yours: pick it on the title screen");
    // escaping the Galactic Monstrosity: armor and the Galaxy skin, the first time
    const galaxyFirst = S.crash && !galaxyWon();
    if (galaxyFirst) { try { localStorage.setItem(GALAXY_KEY, "1"); } catch (e) { /* ignore */ } }
    // and its mini version as a pet (given on any escape, for anyone who escaped before the pet existed)
    let galaxyPet = false;
    if (S.crash) {
      const pets = loadPets();
      if (!pets.owned.includes("petGalaxy")) { pets.owned.push("petGalaxy"); savePets(pets); galaxyPet = true; }
    }
    if (S.run && !S.run.deaths) B.earn("perfect");
    if (!M.playing) B.earn("silent");
    if (petBase === "petDog" && M.playing === "woof") B.earn("goodboy");
    S.state = "win";
    setBest(bestKey(level), S.score);
    // re-read first: a shield used on the way has already been saved
    Object.assign(bag, loadBag(), { rods: S.rods, pearls: S.pearls, eyes: S.eyes });
    // Diamonds (and megacoins) only pay in the game's own levels: the
    // official ones, the Daily and the Glitch's. Not in levels players make,
    // where anyone could fill a level with diamonds (his rule, 2026-12-18).
    const pays = !!(level.builtin || level.daily || level.glitch);
    const megasWon = pays ? S.megas : 0;
    // (Code 0's diamond rain counts anywhere: a boss with an army can't be farmed, his call)
    const won = (pays ? S.score : epic ? epic.gems : 0) + (beatGhost ? GHOST_BONUS : 0);
    bag.coins += won;
    bag.mega += megasWon;
    saveBag(bag);
    jumpBtn.disabled = true;
    explode(S.player.x + PLAYER_W / 2, S.player.y + PLAYER_H / 2,
      ["#4fe0d8", "#b6fffa", "#ffd54a", "#c58bff"]);
    startFire();
    const carried = chain ? chain.carried : 0;
    const runTotal = carried + S.score;
    const lock = chain && chain.nextLock ? chain.nextLock() : ""; // the next group of levels isn't open yet
    const more = chain && chain.i + 1 < chain.count && !lock;
    const goOn = more ? () => chain.playNext(runTotal) : level.goOn; // (goOn: from the Level Maker's Test)
    if (goOn && S.straightOn) { // (after this frame is finished)
      setTimeout(() => { if (S.state === "win") { P.stop(); window.BD_FROM_DARK = S.stayBlack === true; goOn(); } }, 0);
      return;
    }

    const box = el("div", "overlay-msg");
    box.innerHTML =
      `<div class="big">${more || lock || !chain ? "Level Complete!" : "You Finished!"}</div>` +
      (galaxyFirst || galaxyPet ? `<div class="big" style="font-size:1.1rem">🌌 You escaped! Unlocked: ${[
        galaxyFirst && armorPic() + " Armor (survive 1 hit every level)", galaxyFirst && "the Galaxy skin",
        galaxyPet && "a mini Galactic Monstrosity pet"].filter(Boolean).join(", ")}. Pick them on the menu!</div>` : "") +
      (beatGhost ? `<div class="big" style="font-size:1.1rem">👻 NEW BEST! You beat your ghost! +${GHOST_BONUS} coins</div>` : "") +
      (epic ? `<div class="big" style="font-size:1.1rem">🍀 You survived Code 0's epic level!${epic.capeFirst ? " 🦸 You won the CAPE!" : ""}</div>` : "") +
      (daily ? `<div class="big" style="font-size:1.1rem">📅 Daily level done! 🔥 ${daily.streak}-day streak · ${daily.lines.join(" · ")}</div>` : "") +
      (gift ? `<div class="big" style="font-size:1.1rem">You won another gift!</div>` : "") +
      `<div>Score: ${S.score} · Best: ${getBest(bestKey(level))}</div>` +
      // he found "you now have" confusing (old or new?): so just what you won
      (won || megasWon ? `<div class="coin-sum">🪙 +${won} coins${megasWon ? ` · Ⓜ +${megasWon} megacoins` : ""}</div>` : "") +
      (!pays && !epic && (S.score || S.megas) ? `<div class="pause-small">💎 Diamonds turn into coins in official levels</div>` : "") +
      (hasRods || hasPearls || hasEyes
        ? `<div>In your inventory: ${S.rods} 🪄 · ${S.pearls} 🔮 · ${S.eyes} 👁</div>` : "") +
      (chain && chain.count > 1
        ? `<div class="run-total">Run total: ${runTotal} 💎` +
          (more ? ` · ${chain.count - chain.i - 1} to go` : lock ? "" : ` · all ${chain.count} levels!`) +
          `</div>`
        : "") +
      (lock ? `<div>${lock}</div>` : "");
    const row = el("div", "row");
    row.style.justifyContent = "center";
    row.style.marginTop = "10px";
    if (more) {
      const next = el("button", "green small", "▶ Next level");
      next.onclick = () => { window.BDStats?.tap("level complete", "next level"); P.stop(); chain.playNext(runTotal); };
      row.appendChild(next);
    }
    const again = el("button", more || gift ? "small" : "green small", "▶ Play again");
    again.onclick = () => { window.BDStats?.tap("level complete", "play again"); reset(true); };
    const out = el("button", gift ? "green small" : "small", fromEditor ? "✏ Edit" : gift ? "Open your gift" : level.onWin ? "← Cat Box" : "← Levels");
    out.onclick = () => { window.BDStats?.tap("level complete", fromEditor ? "editor" : "levels"); P.stop(); onExit(); };
    // only Next level and Play again (his pick); ← Levels when there's no next
    // one, and the Level Maker's test play keeps ✏ Edit. (Pause has ← Levels.)
    row.append(...(gift ? [out] : [again, ...(more && !fromEditor ? [] : [out])]));
    if (!fromEditor && level.onEdit) row.appendChild(P.editButton()); // your own level, played from My Levels
    // a test run of your own level, beaten: a good moment to share it (set by the Level Maker)
    if (fromEditor && level.onShare) {
      const share = el("button", "small", "🌍 Share it");
      share.onclick = () => { P.stop(); level.onShare(); };
      row.appendChild(share);
    }
    box.appendChild(row);
    msgSlot.innerHTML = "";
    msgSlot.appendChild(box);
    msgSlot.style.marginTop = "8px";
  };

  const sparkle = (x, y, colors) => {
    for (let i = 0; i < 10; i++) {
      S.particles.push({ x, y, vx: (Math.random() - 0.5) * 6, vy: -2 - Math.random() * 4,
        life: 0.4 + Math.random() * 0.3, c: colors[(Math.random() * colors.length) | 0] });
    }
  };

  const gotRod = (x, y) => {
    S.rods++;
    showItems();
    sparkle(x, y, ["#ffe98a", "#f0a020"]);
  };

  // Jump to the nearest Blink further right. Only forward, so Blinks
  // can't be used to loop back and farm gems.
  // the nearest square of this block further right than fromX, or null
  const nextAhead = (tile, fromX, fromY) => {
    let best = null, bestD = Infinity;
    for (let y = 0; y < S.grid.length; y++) {
      for (let x = fromX + 1; x < S.width; x++) {
        if (S.grid[y][x] !== tile) continue;
        const d = (x - fromX) ** 2 + (y - fromY) ** 2;
        if (d < bestD) { bestD = d; best = { x, y }; }
      }
    }
    return best;
  };

  // tile: "I" for Blink, or the Auto teleport
  // a linked Auto teleport's partner square, or null. Teleports never send
  // you backwards, so a link only works from the one further back.
  // For an elevator entering a row of Auto teleports: the row is one doorway,
  // so "next ahead" starts after its last teleport. Otherwise a wide elevator
  // finds the teleport right beside it and only moves one square.
  const nextAheadOfRow = (tile, x, y) => {
    while (S.grid[y] && S.grid[y][x + 1] === tile) x++;
    return nextAhead(tile, x, y);
  };

  const linkOf = (x, y) => {
    const v = P.notes[noteKey(x, y)];
    if (typeof v !== "string" || !/^\d+,\d+$/.test(v)) return null;
    const [px, py] = v.split(",").map(Number);
    if (px < x) return null;
    return S.grid[py] && S.grid[py][px] === TELEPORT ? { x: px, y: py } : null;
  };

  const blink = (fromX, fromY, tile = "I") => {
    const best = (tile === TELEPORT && linkOf(fromX, fromY)) || nextAhead(tile, fromX, fromY);
    if (!best) return false;
    if (tile === "I") // no need to be told how any more
    sparkle(S.player.x + PLAYER_W / 2, S.player.y + PLAYER_H / 2, ["#b46bff", "#f4f0ff"]);
    S.player.x = best.x + (1 - PLAYER_W) / 2;
    S.player.y = best.y + (1 - PLAYER_H);
    S.player.vy = 0;
    // The game holds still while the camera glides over, so the jump is
    // easy on the eyes and you're never dropped straight into danger.
    S.warp = { t: 0, from: S.camX };
    // arriving on an Auto teleport mustn't send you straight on to the next one
    if (tile !== "I") S.tpSkip = noteKey(best.x, best.y);
    return true;
  };

  return {
    linkOf, nextAhead, nextAheadOfRow,
    blink, boom, die, ember, explode, fakeCrash, fireShow, gotRod, ownTnt, puff, sparkle, win
  };
};
