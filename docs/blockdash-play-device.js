// Block Dash play screen: the Down device (his idea). Touch it and you carry it.
// Press Enter and it teleports you straight down to the bottom of the level; press
// Enter again and you're back up where you came from. (On a touch screen: a button.)
//
// S.device: null, or { up } while you carry it. up: where you go back up to, once you've gone down.
// Part of showPlay in blockdash.js, called once per level played.
window.BDPlayDevice = (S, P, BD) => {
  "use strict";
  const { AIR, Art, baseOf, BOX, BRITTLE_ICE, CAT_BED, clamp, COIN_VALUE, DECOR, DOWN_DEVICE, el, FLIP, GLITCH_STONE,
    isHiddenTnt, MAGMA, NINE_SAFE, PLAYER_H, PLAYER_W, playRows, STAMPER, toast } = BD;
  const { ctx, level, sparkle, TS } = P;
  const SIDE = 12; // how far to the side it looks for a safe spot, in blocks
  const AHEAD = 8; // room it likes you to have in front of you
  const BAD_GROUND = ["m", "0", MAGMA, BOX, CAT_BED, FLIP, GLITCH_STONE, BRITTLE_ICE]; // these burn you, throw you, or give way
  const COLORS = ["#7ee8ff", "#ffffff", "#2f9dc0"];

  // nothing in this square that could get you
  const clear = (x, y) => {
    const ch = S.grid[y] && S.grid[y][x];
    return ch === AIR || ch === "P" || ch === "C" || ch === "checkpointOn" || ch === DOWN_DEVICE || !!COIN_VALUE[ch] || DECOR.includes(baseOf(ch || "s"));
  };
  const ground = (x, y) => P.solidAt(x, y) && y < S.grid.length && !isHiddenTnt(S.grid[y][x]) && !BAD_GROUND.includes(baseOf(S.grid[y][x]));
  const stand = (x, y) => {
    if (x < 0 || x >= S.width || y < 0 || !clear(x, y) || !ground(x, y + 1)) return false;
    for (let up = 1; up <= 4; up++) if (S.grid[y - up] && baseOf(S.grid[y - up][x]) === STAMPER) return false;
    return true;
  };
  // how many blocks you can run on from here before a wall, a hole or lava (up to AHEAD)
  const room = (x, y) => { let n = 0; while (n < AHEAD && clear(x + n + 1, y) && ground(x + n + 1, y + 1)) n++; return n; };
  // the best square to land in: safe, lowest cost, and with room to run on (you never stop running)
  const best = (x0, x1, y0, y1, cost) => {
    let at = null, least = Infinity;
    for (let y = Math.max(0, y0); y <= Math.min(S.grid.length - 2, y1); y++) for (let x = Math.max(0, x0); x <= Math.min(S.width - 1, x1); x++) {
      if (!stand(x, y)) continue;
      const c = cost(x, y) + (S.free ? 0 : (AHEAD - room(x, y)) * 3);
      if (c < least) { least = c; at = { x, y }; }
    }
    return at;
  };
  const square = (p) => ({ x: Math.floor(p.x + PLAYER_W / 2), y: Math.floor(p.y + PLAYER_H - 0.05) });
  const goTo = ({ x, y }) => {
    const p = S.player;
    sparkle(p.x + PLAYER_W / 2, p.y + PLAYER_H / 2, COLORS);
    Object.assign(p, { x: x + (1 - PLAYER_W) / 2, y: y + 1 - PLAYER_H, vy: 0 });
    Object.assign(S, { climb: null, soft: null, fallTop: null, knock: 0, thrown: 0, runDir: 1, rot: 0, buffer: 0,
      nineT: Math.max(S.nineT || 0, NINE_SAFE), // a moment to look round
      warp: { t: 0, from: S.camX, fromY: S.camY } }); // the screen glides there
    window.BDMusic.sfx("galaxy");
  };

  const works = () => S.state === "run" && !S.warp && !S.inside && !(S.tiny && S.tiny.intro !== null);
  // Returns true if you're carrying one (so Enter was for it)
  const useDevice = () => {
    if (!S.device || S.state !== "run") return false;
    if (!works()) return true;
    if (S.inBoss || S.box || S.sift || S.tiny || S.mini || S.zombie) { toast("The Down device doesn't work in here"); return true; }
    const me = square(S.player), up = S.device.up;
    if (up && me.y > up.y) {
      const at = best(up.x - SIDE, up.x + SIDE, up.y - 6, Math.min(up.y + 6, me.y - 1), (x, y) => Math.abs(x - up.x) + Math.abs(y - up.y));
      S.device.up = null;
      if (at) goTo(at); else toast("There's nowhere safe up there any more");
      return true;
    }
    const last = S.grid.length - 2;
    const at = best(me.x - SIDE, me.x + SIDE, me.y + 1, last, (x, y) => Math.abs(x - me.x) + (last - y));
    if (!at) { toast("You're already at the bottom!"); return true; }
    S.device.up = S.player.onGround || !S.safe ? me : square(S.safe); // in the air: the last ground you stood on
    goTo(at);
    return true;
  };
  const gotDevice = (x, y) => {
    S.device = { up: null };
    sparkle(x + 0.5, y + 0.5, COLORS);
    window.BDMusic.sfx("bot");
    toast(touch ? "⬇️ You got the Down device! Tap its button to go down, and again to go back up" : "⬇️ You got the Down device! Press Enter to go down, and again to go back up");
  };

  // the button, for touch screens: only there while you carry one
  const touch = !!window.matchMedia?.("(pointer: coarse)").matches;
  const deviceBtn = touch && playRows(level).some((r) => [...r].some((ch) => baseOf(ch) === DOWN_DEVICE)) ? el("button", "chalk talk-btn device-btn", "Down") : null;
  if (deviceBtn) {
    deviceBtn.hidden = true;
    deviceBtn.addEventListener("pointerdown", (e) => { e.preventDefault(); useDevice(); });
  }
  // in your hand (it isn't drawn in a boss fight: your sword is there)
  const drawDevice = () => {
    const p = S.player, up = S.device && S.device.up && square(p).y > S.device.up.y;
    if (deviceBtn) {
      if (deviceBtn.hidden === !!S.device) deviceBtn.hidden = !S.device;
      const says = up ? "Up" : "Down";
      if (deviceBtn.textContent !== says) deviceBtn.textContent = says;
    }
    if (!S.device || S.inBoss || S.critters.some((c) => c.boss && !c.gone)) return;
    const size = TS * 0.5, way = S.face < 0 ? -1 : 1;
    ctx.save();
    ctx.translate((p.x + PLAYER_W / 2 + way * PLAYER_W * 0.6 - S.camX) * TS, (p.y + PLAYER_H * 0.6) * TS);
    if (up) ctx.scale(1, -1); // the arrow points the way it will take you
    Art.drawSprite(ctx, DOWN_DEVICE, -size / 2, -size / 2, size, size);
    ctx.restore();
  };

  return { deviceBtn, drawDevice, gotDevice, useDevice };
};
