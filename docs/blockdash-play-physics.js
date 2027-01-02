// Block Dash play screen: how the player moves each step (running, jumping, doors and what you touch).
//
// Part of showPlay in blockdash.js, which calls this once per level played.
// S holds the play screen's changing values (S.player, S.grid, …), P the
// helpers shared between the play files, BD blockdash.js's own constants.
window.BDPlayPhysics = (S, P, BD) => {
  "use strict";
  const TILT_UP = 0.6, TILT_DOWN = 0.45, TILT_EASE = 7; // flying: the most you lean (1.57 is lying flat), and how quickly
  const BIG_FALL = 3; // blocks you fall before the Cool fall starts
  const SPACE_FLY_V = 6; // how fast you float up or down in Meteor dodge
  const {
    AIR, baseOf, BG_CHANGE, COOL_FALL, NEW_AREA, CAT_FRIEND, DOWN_DEVICE, FAR_BUTTON, BRITTLE_ICE, BRITTLE_TIME, CACTUS, ICE_CRYSTAL, MAGMA, SOFT_SPIKE, SOFT_UP, SOFT_BACK, blinkOn, BOSS_X, BOUNCE_V, BOX, BUTTON, BUTTON_ON, CAT_BED,
    CAT_BED_BOUNCE, CAT_DOOR, CATNIP, CHEST, CHEST_OPEN, clamp, CLIMB_V, CLIMBABLE, COBWEB,
    COIN_VALUE, COYOTE, FISH, LAG, LAG_DEFAULT, CODE0, CRASH, dailyNote, DEEP_PORTAL, DOOR_REACH, EFFECT_TIME, ELEV_DOOR,
    ELEVATOR, FLIP, FLY_THRUST, FLY_UP_V, GLIDE_FALL, GLITCH_END, GLITCH_STONE, GOLD_APPLE,
    GRAVITY, H, HARM_VOID, isDoor, isHiddenTnt, isLava, isSolid, JUMP_BUFFER, JUMP_V, PLAIN_JUMP_V, PLAIN_JUMP_G, KEY,
    lapSpeed, LEVER, LEVER_ON, MEGA_BASE, MEGA_BLAST, MEGA_BOUNCE_V, MEGATITE_PAYS, MINIGAME,
    miniGroup, NINE_LIVES, NIP_JUMP, NIP_TIME, noteKey, PET_SOUND, PLAYER_H, PLAYER_W,
    POOF_AFTER, PUSH, SCRATCH_POST, SHOVE, SHOVE_DIST, SIFT_PORTAL, SINK_MAX, SPEED_BASE,
    SPEED_FAST, SPEED_SLOW, STOP_DEFAULT, SWIM_V, TELEPORT, TILES, toast, unlockKitten,
    WALL_JUMP, WARP_TIME, WATER, WATER_GRAVITY, WATER_SLOW, WEB_FALL, WEB_SLOW, WEB_UP, YARN
  } = BD;
  const {
    blink, boom, die, ember, endCut, endlessOver, enterBoss, fill, gotRod, level, megaAt,
    megaEl, megaTimes, moveBlock, pctEl, petBase, puff, reset, scoreEl, setBoost,
    setFree, showItems, sparkle, tellOnce, updateBoss, updateBossDown, updateCut,
    updateHazards, updatePower, VIEW_COLS, win
  } = P;

  // Open any shut door you've reached (from either side). A door's letter
  // is in its bottom square; the square above is door too.
  const openDoors = () => {
    const y0 = Math.floor(S.player.y), y1 = Math.floor(S.player.y + PLAYER_H - 0.01);
    for (let x = Math.floor(S.player.x - 3); x <= Math.floor(S.player.x + PLAYER_W + 3); x++) {
      if (x < 0 || x >= S.width) continue;
      // above the top of the level there's nothing to open (and no row to look in)
      for (let y = Math.max(0, y0); y <= Math.min(S.grid.length - 1, y1 + 1); y++) {
        const ch = S.grid[y][x];
        if (!isDoor(ch) || y - 1 > y1 || y < y0) continue;
        const gap = x >= S.player.x + PLAYER_W ? x - (S.player.x + PLAYER_W) : S.player.x - (x + 1);
        if (gap > TILES[ch].reach) continue;
        if (TILES[ch].code) { tellOnce("code", "This door needs a secret code"); continue; }
        if (TILES[ch].locked) {
          if (S.keys < 1) { tellOnce("lock", "This door is locked. Find a 🔑 key!"); continue; }
          S.keys--;
          showItems();
        }
        S.grid[y][x] = "/" + ch;
        S.doorT[noteKey(x, y)] = S.time;
      }
    }
  };

  const solidAt = (x, y) => {
    if (x < 0 || x >= S.width || y < 0 || y >= S.grid.length) return false;
    const ch = S.grid[y][x];
    if (baseOf(ch) === GLITCH_STONE) {
      // One that blinks back on around you lets you out instead of trapping you:
      // squares you were already in at the start of this step don't count.
      const b = S.stepBox;
      const inside = b && x < b.x1 && x + 1 > b.x0 && y < b.y1 && y + 1 > b.y0;
      return blinkOn(S.runT) && !inside;
    }
    return isSolid(ch) || (y + 1 < S.grid.length && (isDoor(S.grid[y + 1][x]) || baseOf(S.grid[y + 1][x]) === ELEV_DOOR));
  };

  // A fresh press while touching a Blink teleports instead of jumping.
  // Holding jump doesn't count, so you don't chain through every Blink.
  // Returns true when the press was used up closing a dialog, so the caller
  // doesn't also treat it as "holding jump".
  // Inside a box, next to a Cat door: jump (Space) goes out through it instead
  const catDoorNear = () => {
    if (!S.box) return false;
    const cx = S.player.x + PLAYER_W / 2, cy = S.player.y + PLAYER_H / 2;
    for (let y = Math.floor(cy - DOOR_REACH); y <= Math.floor(cy + DOOR_REACH); y++) {
      for (let x = Math.floor(cx - DOOR_REACH); x <= Math.floor(cx + DOOR_REACH); x++) {
        if (S.grid[y] && S.grid[y][x] === CAT_DOOR && Math.hypot(cx - (x + 0.5), cy - (y + 0.5)) < DOOR_REACH) return true;
      }
    }
    return false;
  };
  const THROW_SPEED = 13; // blocks a second

  // The chest in the tutorial levels (Adam, 2027-01-01): you stop in front of it, press
  // to open it, and the treasure is always good. A Chest anywhere else is a surprise.
  // S.treasure: { x, y, t, open, prize } from when you stop until you run on.
  const TREASURE = 200, TREASURE_T = 2;
  const openTreasure = () => {
    const c = S.treasure;
    Object.assign(c, { open: true, t: 0, prize: TREASURE });
    S.grid[c.y][c.x] = CHEST_OPEN;
    S.score += TREASURE;
    scoreEl.textContent = "💎 " + S.score;
    window.BDMusic.sfx("door");
    window.BDMusic.sfx("drop");
    sparkle(c.x + 0.5, c.y + 0.2, ["#ffd54a", "#ffffff", "#6ff2ff"]);
  };
  const atTreasure = (dt) => {
    if (!S.treasure) {
      // one just ahead, even if you're above it: you can't jump over it
      const x = Math.floor(S.player.x + PLAYER_W + 0.4), y0 = Math.max(0, Math.floor(S.player.y));
      for (let y = y0; y < Math.min(S.grid.length, y0 + 6); y++) {
        if (S.grid[y][x] === CHEST) { S.treasure = { x, y, t: 0, open: false, prize: 0 }; S.holding = false; break; }
        if (isSolid(S.grid[y][x] || AIR)) break;
      }
      if (!S.treasure) return;
    }
    if (S.player.onGround) S.treasure.t += dt;
    if (S.treasure.open && S.treasure.t > TREASURE_T) { S.treasure = null; return; }
    S.stopT = 0.05;
    S.stopQuiet = true;
  };
  const pressJump = () => {
    if (S.state === "cut") { S.boss.x = BOSS_X; endCut(); return true; } // skip the intro
    if (S.state === "link") { P.enterCode(); return true; }
    if (S.state === "talk") {
      // a short grace so a jump you were already mashing doesn't skip the words
      if (S.time - S.talkAt > 0.35) { S.state = "run"; S.talk = null; }
      return true;
    }
    if (S.state === "area") { // skip the unlock screen, once you've had a look at it
      if (S.time - S.area.at > window.BDAreas.SKIP) S.state = "run";
      return true;
    }
    if (S.state === "run" && S.treasure) { // the chest you're standing at
      if (!S.treasure.open && S.treasure.t > 0.3) openTreasure();
      return true;
    }
    if (S.state === "run" && catDoorNear()) { P.leaveBox(true); return true; }
    if (S.inside) { P.mashOut(); return true; } // inside the giant vacuum: each press moves you forward
    if (S.state === "run") {
      for (let y = Math.floor(S.player.y); y <= Math.floor(S.player.y + PLAYER_H - 0.01); y++) {
        for (let x = Math.floor(S.player.x); x <= Math.floor(S.player.x + PLAYER_W - 0.01); x++) {
          if (S.grid[y] && S.grid[y][x] === "I" && blink(x, y)) return;
        }
      }
    }
    doJump();
  };

  const isPushy = (ch) => baseOf(ch) === PUSH || baseOf(ch) === SHOVE;
  // Run into a Push block and it moves one square ahead of you (if there's
  // room); a Shove block starts sliding. Returns whether it moved.
  const pushBlock = (x, y, dir) => {
    if (baseOf(S.grid[y][x]) === SHOVE) {
      if (!S.slides.some((s) => s.x === x && s.y === y)) S.slides.push({ x, y, dir, left: SHOVE_DIST });
      return false; // it slides off on its own; you bump it and stop this step
    }
    return moveBlock(x, y, x + dir, y);
  };

  // Does the player, at (px, py), overlap this falling glitchy iron?
  // (a falling Elevator door is two squares tall: its top is a square above f.y)
  const topOf = (f) => (f.tall ? f.y - 1 : f.y);
  const overlapsFaller = (f, px, py) =>
    px < f.x + 1 && px + PLAYER_W > f.x && py < f.y + 1 && py + PLAYER_H > topOf(f);

  // Is this square water? Whether you're swimming goes by the middle of you;
  // whether you're at the surface, by the square at the top of you.
  const waterAt = (x, y) => {
    const row = S.grid[Math.floor(y)];
    return !!row && baseOf(row[Math.floor(x)] || AIR) === WATER;
  };
  const swimming = () => waterAt(S.player.x + PLAYER_W / 2, S.player.y + PLAYER_H / 2);

  // standing on a moving elevator (Elevator, Fall block or Elevator door)?
  const onMovingElevator = () => S.fallers.concat(S.risers).some((f) => f.elevator &&
    S.player.x < f.x + 1 && S.player.x + PLAYER_W > f.x && Math.abs(S.player.y + PLAYER_H - topOf(f)) < 0.1);

  // Wall jumping, made easy to do: a slow slide, a moment after leaving the
  // wall when jump still works, and a little extra spring.
  const WALL_GRACE = 0.35, WALL_SLIDE = 1.2, WALL_SPRING = 1.1;
  // Off a wall, but never the same side twice in a row before you land: you
  // bounce between walls, you can't climb up just one.
  const canWallJump = () => S.wallJump && S.wallT > 0 && !S.player.onGround && (S.wallSide || 1) !== S.lastWall;
  // A Soft spike throws you up and back the way you came, with no steering until
  // you land. Jump is let go for you, so you land running, ready to press again.
  const softThrow = (x, y) => {
    const right = S.free && S.player.x + PLAYER_W / 2 > x + 0.5;
    S.soft = { x, y, t: S.time, v: right ? -SOFT_BACK : SOFT_BACK };
    S.thrown = 1.5;
    S.player.vy = -SOFT_UP;
    S.player.onGround = false;
    S.coyote = S.buffer = 0;
    S.holding = false;
    window.BDMusic.sfx("boing");
    sparkle(x + 0.5, y + 0.3, ["#ffe3ee", "#ffffff"]);
  };
  const doJump = () => {
    if (S.state !== "run" || S.stopT > 0 || S.thrown > 0) return;
    if (S.movie) return; // no jumping in a cutscene (his pick)
    if (onMovingElevator()) return; // holding jump speeds the elevator up instead (see the falling blocks)
    if (swimming() && !S.flying) {
      // a stroke up, or a full jump out when your head's already out of the water
      const surface = !waterAt(S.player.x + PLAYER_W / 2, S.player.y);
      S.player.vy = surface ? -JUMP_V : -SWIM_V;
      S.player.onGround = false;
      S.buffer = 0;
      return;
    }
    if (canWallJump()) {
      // a wall jump: up and away from the wall, running the other way until
      // you hit the next wall (and jump off that) or land
      S.player.vy = -JUMP_V * WALL_SPRING;
      S.lastWall = S.wallSide || 1;
      const away = -(S.wallSide || 1);
      if (S.free) S.knock = away * 6;
      else S.runDir = away;
      S.wallT = 0;
      S.buffer = 0;
    } else if (S.player.onGround || S.coyote > 0) {
      S.player.vy = -PLAIN_JUMP_V * (S.nipT > 0 ? NIP_JUMP : 1); // catnip: mega jumps
      S.leap = S.player.vy;
      S.player.onGround = false;
      S.coyote = 0;
      S.buffer = 0;
    } else {
      S.buffer = JUMP_BUFFER;
    }
  };

  // --- physics ---
  const update = (dt) => {
    S.time += dt;
    if (S.inside) {
      // inside the giant vacuum: everything waits while you mash your way
      // out; too slow and the fan gets you
      S.inside.t -= dt;
      if (S.inside.t <= 0) { S.inside = null; S.nineT = 0; die("fan"); }
      return;
    }
    S.runT += dt;

    if (S.fire) P.fireShow(dt); // fireworks after a level
    for (const p of S.particles) {
      p.vy += (p.g === undefined ? 26 : p.g) * dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.life -= dt;
    }
    S.particles = S.particles.filter((p) => p.life > 0);

    if (S.state === "area") { // New area unlocked: the padlock's sound, the name's, then on you go
      const t = S.time - S.area.at, A = window.BDAreas;
      for (const [i, at, sound] of [[0, A.OPEN, "door"], [1, A.NAME, "thud"]]) {
        if (S.area.sounds === i && t >= at) { S.area.sounds++; window.BDMusic.sfx(sound); }
      }
      if (t >= A.SHOW) S.state = "run";
      return;
    }

    if (S.warp) {
      S.warp.t += dt;
      const k = clamp(S.warp.t / WARP_TIME, 0, 1);
      const ease = k * k * (3 - 2 * k);
      const to = clamp(S.player.x - VIEW_COLS * 0.32, 0, Math.max(0, S.width - VIEW_COLS));
      S.camX = S.warp.from + (to - S.warp.from) * ease;
      if (S.warp.fromY != null && S.grid.length > H) { // the Down device: up and down too
        const toY = clamp(S.player.y - H / 2, 0, S.grid.length - H);
        S.camY = S.warp.fromY + (toY - S.warp.fromY) * ease;
      }
      if (k >= 1) {
        S.warp = null;
        sparkle(S.player.x + PLAYER_W / 2, S.player.y + PLAYER_H / 2, ["#b46bff", "#f4f0ff"]);
      }
      return;
    }

    if (S.state === "dead") {
      S.deadT += dt;
      if (S.deathKind === "burn" && S.deadT < 0.7 && Math.random() < 0.5) ember();
      if (S.deathKind === "poof" && !S.poofed && S.deadT >= POOF_AFTER) { S.poofed = true; puff(); }
      if (S.deadT > 0.9) {
        if (level.endless) endlessOver();
        else if (S.code0 && S.code0.phase === "fight") P.code0Lost(); // Code 0: the dice roll
        else reset();
      }
      return;
    }
    if (S.state === "code0in") { P.updateCode0Intro(dt); return; }
    if (S.state === "armageddon") { P.updateArmageddon(dt); return; }
    if (S.state === "essence") { P.updateEssence(dt); return; }
    if (S.state === "untech") { P.updateUntech(dt); return; }
    if (S.state === "link" || S.state === "code") { P.updateCode(dt); return; }
    if (S.state === "cut") { updateCut(dt); return; }
    if (S.state === "zombie") { P.updateZombieIntro(dt); return; }
    if (S.state === "mini") { P.updateMiniIntro(dt); return; }
    if (S.state === "bossdown") { updateBossDown(dt); return; }
    if (S.state !== "run") return;
    P.updateMovie(dt);
    if (P.nearLink()) return;

    if (S.boostCD > 0) S.boostCD -= dt;
    openDoors();
    if (S.effect) {
      S.effectT -= dt;
      if (S.effectT <= 0) S.effect = null;
    }
    if (S.shieldT > 0) S.shieldT -= dt;

    let speed = S.effect === "fast" ? SPEED_FAST : S.effect === "slow" ? SPEED_SLOW : SPEED_BASE;
    if (S.player.onGround) speed *= S.runMul || 1; // Easy mode: half speed on the ground, normal in the air
    const wet = swimming();
    if (wet) speed *= WATER_SLOW;
    // in a cobweb: slow going, every way
    const p0 = S.player;
    const webbed = [Math.floor(p0.y + 0.1), Math.floor(p0.y + PLAYER_H - 0.1)].some((y) =>
      [Math.floor(p0.x + 0.1), Math.floor(p0.x + PLAYER_W - 0.1)].some((x) => S.grid[y] && S.grid[y][x] === COBWEB));
    if (webbed) speed *= WEB_SLOW;
    if (level.endless || level.lap) {
      // level.lap: a fixed speed-up, for the robot's Endless segments (robot/endless.js)
      const lap = level.lap || lapSpeed(S.player.x);
      speed *= lap;
      if (lap > 1) tellOnce("lap" + lap, `⚡ FASTER! Speed +${Math.round((lap - 1) * 100)}%`);
    }

    S.stepBox = { x0: S.player.x, y0: S.player.y, x1: S.player.x + PLAYER_W, y1: S.player.y + PLAYER_H };
    if (S.wallT > 0) S.wallT -= dt;
    if (S.nineT > 0) S.nineT -= dt;
    if (S.nipT > 0) S.nipT -= dt;
    // catnip's silly (flipped) controls wear off too; in a boss fight The
    // Glitch's flip counts itself down (blockdash-play-bosses.js)
    if (S.flipT > 0 && !S.inBoss) S.flipT -= dt;

    // horizontal — always forward, unless a Free move block handed you the controls
    const oldX = S.player.x;
    // climbing a scratching post, you go straight up, not along
    // after a wall jump you run back the other way (runDir) until you land
    const dir = S.climb != null ? 0 : S.free ? ((S.moveR ? 1 : 0) - (S.moveL ? 1 : 0)) * (S.flipT > 0 ? -1 : 1) : S.runDir || 1;
    // Holding jump on an elevator speeds it up; once it lands, that held jump
    // stops counting (press again to jump), so you don't leap into the doorway.
    const riding = onMovingElevator();
    if (S.wasRiding && !riding) S.holding = false;
    S.wasRiding = riding;
    // riding a Fall elevator down, you wait on it (unless you're in Free move)
    const onElevator = !S.free && (S.fallers.concat(S.risers).some((f) => f.elevator &&
      S.player.x < f.x + 1 && S.player.x + PLAYER_W > f.x && Math.abs(S.player.y + PLAYER_H - topOf(f)) < 0.1) ||
      // landed, but its Elevator door hasn't opened yet: wait for it
      S.doorsLanded.some((d) => Math.abs(d.x + 0.5 - (S.player.x + PLAYER_W / 2)) < 3 && Math.abs(d.y - S.player.y) < 3));
    if (level.gear && !S.inBoss) atTreasure(dt);
    if (S.stopT > 0) S.stopT -= dt;
    else if (S.thrown > 0) { // the boss threw you off its head: no steering until you land
      S.thrown -= dt;
      if (S.player.onGround) S.thrown = 0;
      else S.player.x -= (S.soft ? S.soft.v : THROW_SPEED) * dt;
    } else if (!onElevator) S.player.x += dir * speed * dt;
    if (!(S.thrown > 0)) S.soft = null;
    if (S.knock) {
      // the shove from stomping the boss, fading out over about half a second
      S.player.x += S.knock * dt;
      S.knock *= Math.max(0, 1 - 4 * dt);
      if (Math.abs(S.knock) < 0.5) S.knock = 0;
    }
    if (S.player.x < 0) S.player.x = 0;
    if (S.inBoss || S.zombie || S.mini || S.box || S.sift) S.player.x = Math.min(S.player.x, S.width - PLAYER_W);
    const y0 = Math.floor(S.player.y + 0.02);
    const y1 = Math.floor(S.player.y + PLAYER_H - 0.02);
    const rightCol = Math.floor(S.player.x + PLAYER_W);
    let hitRow = -1;
    for (let y = y0; y <= y1; y++) {
      if (solidAt(rightCol, y)) { hitRow = y; break; }
    }
    if (hitRow >= 0) {
      const overlap = S.player.y + PLAYER_H - hitRow;
      if (S.grid[hitRow][rightCol] === "m" || S.grid[hitRow][rightCol] === "0") {
        // Slime launches you off any side, not just the top.
        S.player.x = oldX;
        S.player.vy = S.grid[hitRow][rightCol] === "0" ? -MEGA_BOUNCE_V : -BOUNCE_V;
        S.player.onGround = false;
        S.rot = 0;
      } else if (S.player.vy >= 0 && overlap < 0.35) {
        // Clipped the very top of the block on the way down? Slide up onto
        // the ledge instead of exploding — much kinder than pure GD rules.
        S.player.y = hitRow - PLAYER_H;
        S.player.vy = 0;
        S.player.onGround = true;
        S.rot = 0;
      } else if (isPushy(S.grid[hitRow][rightCol])) {
        // a Push or Shove block: it moves (or you just stop), never a crash
        if (!pushBlock(rightCol, hitRow, 1)) S.player.x = oldX;
      } else {
        S.player.x = oldX;
        if (S.wallJump) {
          // the Wall jump power: slide slowly down the wall; jump to spring off it
          S.wallT = WALL_GRACE;
          S.wallSide = 1;
          if (S.player.vy > WALL_SLIDE) S.player.vy = WALL_SLIDE;
        } else if (!S.free && S.grid[hitRow][rightCol - 1] === SOFT_SPIKE) softThrow(rightCol - 1, hitRow); // a wall with a Soft spike on it is soft too
        else if (!S.free) { die(); return; } // ran straight into a wall — only deadly when you can't stop yourself
      }
    }
    if (S.player.x < oldX) {
      const leftCol = Math.floor(S.player.x);
      for (let y = y0; y <= y1; y++) {
        if (solidAt(leftCol, y)) {
          if (!(isPushy(S.grid[y][leftCol]) && pushBlock(leftCol, y, -1))) {
            S.player.x = oldX;
            if (S.wallJump && !S.player.onGround) {
              // a wall on your left, after springing off the one on your right
              S.wallT = WALL_GRACE;
              S.wallSide = -1;
              if (S.player.vy > WALL_SLIDE) S.player.vy = WALL_SLIDE;
            }
          }
          break;
        }
      }
    }
    // Falling glitchy iron is solid too: run into its side and it's a wall.
    // Only just clipping its top steps you up onto it, as with any block.
    for (const f of S.fallers.concat(S.risers)) {
      if (!overlapsFaller(f, S.player.x, S.player.y)) continue;
      if (S.player.vy >= 0 && S.player.y + PLAYER_H - topOf(f) < 0.35) {
        S.player.y = topOf(f) - PLAYER_H;
        S.player.vy = 0;
        S.player.onGround = true;
        S.rot = 0;
      } else {
        S.player.x = oldX;
        if (!S.free) { die(); return; }
      }
    }

    // vertical
    const floating = S.mini && S.mini.game === "meteor"; // floating in space: up, down, or stay
    if (floating) S.player.vy = S.holding ? -SPACE_FLY_V : S.mini.p1.down ? SPACE_FLY_V : 0;
    else if (wet && !S.flying) S.player.vy = Math.min(S.player.vy + WATER_GRAVITY * dt, SINK_MAX);
    else if (S.climb != null) {
      // up the scratching post until your feet are past its top, then a little
      // hop, so you step off onto whatever's beside the top
      const row = Math.floor(S.player.y + PLAYER_H - 0.05);
      if (S.grid[row] && CLIMBABLE.includes(S.grid[row][S.climb])) S.player.vy = -CLIMB_V;
      else { S.climb = null; S.player.vy = -JUMP_V * 0.45; }
    } else {
      // S.leap is the speed an ordinary jump should have now. If anything else has changed it
      // (landing, a slime, wings), it isn't one any more, and the usual gravity is back.
      const leap = S.leap != null && S.leap === S.player.vy;
      S.player.vy += (leap ? PLAIN_JUMP_G : GRAVITY) * dt;
      S.leap = leap ? S.player.vy : null;
    }
    if (S.flying && S.wingsOff != null && S.player.x >= S.wingsOff) {
      S.flying = false;
      S.wingsOff = null;
      setBoost(false);
      toast("Wings off!");
    }
    if (S.flying) {
      if (S.holding) {
        S.player.vy = Math.max(S.player.vy - FLY_THRUST * dt, -FLY_UP_V);
        if (Math.random() < 0.35) {
          S.particles.push({
            x: S.player.x + PLAYER_W * 0.3, y: S.player.y + PLAYER_H,
            vx: -2 - Math.random() * 3, vy: 2 + Math.random() * 3,
            life: 0.3 + Math.random() * 0.3,
            c: ["#ffd54a", "#ff8a3d", "#e04a2f", "#c58bff"][(Math.random() * 4) | 0],
          });
        }
      } else {
        S.player.vy = Math.min(S.player.vy, GLIDE_FALL);
      }
    }
    if (webbed) S.player.vy = Math.max(-WEB_UP, Math.min(S.player.vy, WEB_FALL));
    S.player.y += S.player.vy * dt;
    if (floating) S.player.y = Math.max(0, Math.min(S.player.y, S.grid.length - PLAYER_H));
    if (S.flying && S.player.y < 0) { S.player.y = 0; S.player.vy = Math.max(0, S.player.vy); }
    S.player.onGround = false;
    const cx0 = Math.floor(S.player.x + 0.02);
    const cx1 = Math.floor(S.player.x + PLAYER_W - 0.02);

    if (S.player.vy > 0) {
      const footRow = Math.floor(S.player.y + PLAYER_H);
      for (let x = cx0; x <= cx1; x++) {
        if (solidAt(x, footRow)) {
          S.player.y = footRow - PLAYER_H;
          if (S.grid[footRow][x] === "m" || S.grid[footRow][x] === "0") {
            S.player.vy = S.grid[footRow][x] === "0" ? -MEGA_BOUNCE_V : -BOUNCE_V;
            S.rot = 0;
          } else if (S.grid[footRow][x] === BOX && !S.box) {
            P.startBox(x, footRow);
            return;
          } else if (S.grid[footRow][x] === CAT_BED) {
            S.player.vy = -JUMP_V * CAT_BED_BOUNCE; // boing!
            S.rot = 0;
            sparkle(x + 0.5, footRow, ["#ffd0e8", "#c86ad8", "#ffffff"]);
          } else {
            S.runDir = 1; // landed: running forwards again after any wall jumps
            if (S.grid[footRow][x] === FLIP && !S.flipTraps.some((f) => f.x === x && f.y === footRow)) {
              // the trap floor starts to go, and every flip floor joined to it in the row goes too
              let x0 = x, x1 = x;
              while (S.grid[footRow][x0 - 1] === FLIP) x0--;
              while (S.grid[footRow][x1 + 1] === FLIP) x1++;
              for (let fx = x0; fx <= x1; fx++) {
                if (!S.flipTraps.some((f) => f.x === fx && f.y === footRow)) S.flipTraps.push({ x: fx, y: footRow, t: 0, open: false });
              }
            }
            S.lastWall = 0;
            // somewhere to come back to (Nine lives): real ground, not the bottom of a pit
            if (footRow < S.grid.length && !isLava(S.grid[footRow - 1] ? S.grid[footRow - 1][x] : AIR)) {
              S.safe = { x: S.player.x, y: S.player.y };
            }
            S.player.vy = 0;
            S.player.onGround = true;
            S.rot = 0;
            if (baseOf(S.grid[footRow][x]) === ELEVATOR && !solidAt(x, footRow + 1)) {
              S.fallers.push({ x, y: footRow, vy: 0, ch: S.grid[footRow][x], elevator: true });
              S.grid[footRow][x] = AIR;
            }
          }
          break;
        }
      }
    } else if (S.player.vy < 0) {
      const headRow = Math.floor(S.player.y);
      for (let x = cx0; x <= cx1; x++) {
        if (solidAt(x, headRow)) {
          S.player.y = headRow + 1;
          S.player.vy = 0;
          S.climb = null;
          break;
        }
      }
    }

    for (const f of S.fallers.concat(S.risers)) {
      if (!overlapsFaller(f, S.player.x, S.player.y)) continue;
      if (S.player.vy >= 0 && S.player.y + PLAYER_H - topOf(f) < 0.5) {
        S.player.y = topOf(f) - PLAYER_H;
        S.player.vy = 0;
        S.player.onGround = true;
        S.rot = 0;
      } else if (S.player.vy < 0 && f.y + 1 - S.player.y < 0.5) {
        S.player.y = f.y + 1;
        S.player.vy = 0;
      }
    }

    // Brittle ice: each block you stand on starts cracking, and breaks
    // BRITTLE_TIME later (whether you're still on it or not)
    if (S.player.onGround) {
      const fy = Math.floor(S.player.y + PLAYER_H + 0.05);
      for (let x = cx0; x <= cx1; x++) {
        if (S.grid[fy] && S.grid[fy][x] === BRITTLE_ICE && S.cracks[x + "," + fy] === undefined) S.cracks[x + "," + fy] = 0;
      }
    }
    for (const k in S.cracks) {
      S.cracks[k] += dt;
      if (S.cracks[k] < BRITTLE_TIME) continue;
      const [bx, by] = k.split(",").map(Number);
      delete S.cracks[k];
      if (S.grid[by][bx] !== BRITTLE_ICE) continue;
      S.grid[by][bx] = AIR;
      sparkle(bx + 0.5, by + 0.5, ["#c4e4fa", "#ffffff", "#3a6a98"]);
    }

    S.coyote = S.player.onGround ? COYOTE : Math.max(0, S.coyote - dt);
    if (S.buffer > 0) {
      S.buffer -= dt;
      if (S.player.onGround || canWallJump()) doJump(); // a jump pressed just before you reached the wall counts too
    }
    if (S.holding && (S.player.onGround || canWallJump()) && !(S.mini && S.mini.game === "meteor")) doJump();
    // running on your own legs (not carried, held still or pushing at a wall)
    const ran = Math.min(Math.abs(S.player.x - oldX), speed * dt);
    S.running = !!dir && S.player.onGround && !(S.stopT > 0) && !onElevator && ran > 0.0001;
    if (S.running) S.ranFar += ran;
    if (dir) S.face = dir;
    // Cool fall is only for big falls: further down from your highest point than
    // a normal jump goes (2.5 blocks), so jumping about looks the way it always does.
    const falling = !S.player.onGround && S.player.vy > 0 && !S.flying && !wet && S.climb == null;
    if (!falling || S.fallTop == null || S.player.y < S.fallTop) S.fallTop = S.player.y;
    const bigFall = S.coolFall && falling && S.player.y - S.fallTop > BIG_FALL;
    let feetDown = false; // feet-down enough to put your hands up
    if (S.flying) {
      // Flying (his idea: the tilting): lean back as you climb and dive forward
      // as you drop, by how fast you're going up or down, easing into it.
      // (The whole turns are taken off first, or he'd unwind his jump's spins.)
      const vy = S.player.onGround ? 0 : S.player.vy;
      const lean = (vy < 0 ? Math.max(-1, vy / FLY_UP_V) * TILT_UP : Math.min(1, vy / GLIDE_FALL) * TILT_DOWN) * (S.face || 1);
      S.rot -= Math.round(S.rot / (2 * Math.PI)) * 2 * Math.PI;
      S.rot += (lean - S.rot) * Math.min(1, dt * TILT_EASE);
    }
    else if (wet) S.rot = 0; // no spinning while you swim
    else if (bigFall) {
      // Cool fall: turn feet-down, the short way round, instead of spinning
      const upright = Math.round(S.rot / (2 * Math.PI)) * 2 * Math.PI;
      S.rot += (upright - S.rot) * Math.min(1, dt * 22);
      feetDown = Math.abs(upright - S.rot) < 0.3;
    } else if (!S.player.onGround) S.rot += dt * 7;
    if (S.coolFall) {
      if (bigFall) {
        if (feetDown) S.fallK = Math.max(S.fallK, clamp(S.player.vy / 18, 0, 1));
      } else {
        if (S.player.onGround && S.fallK > 0.3) {
          for (let i = 0; i < 8; i++) { // dust, out to both sides of your feet
            const side = i % 2 ? 1 : -1;
            S.particles.push({ x: S.player.x + PLAYER_W / 2, y: S.player.y + PLAYER_H - 0.15,
              vx: side * (2 + Math.random() * 3), vy: -0.5 - Math.random() * 1.5, g: 3, s: 0.12 + Math.random() * 0.1,
              life: 0.25 + Math.random() * 0.25, c: i % 3 ? "#ffffff" : "#cfcfcf" });
          }
        }
        S.fallK = 0;
      }
    }

    // items — a slightly smaller box, so near-misses are forgiving
    const inset = 0.14;
    const ix0 = Math.floor(S.player.x + inset);
    const ix1 = Math.floor(S.player.x + PLAYER_W - inset);
    const iy0 = Math.floor(S.player.y + inset);
    const iy1 = Math.floor(S.player.y + PLAYER_H - inset);
    // mega TNT doesn't wait to be touched: getting near is enough
    for (let y = Math.floor(S.player.y - MEGA_BLAST); y <= Math.floor(S.player.y + PLAYER_H + MEGA_BLAST); y++) {
      for (let x = Math.floor(S.player.x - MEGA_BLAST); x <= Math.floor(S.player.x + PLAYER_W + MEGA_BLAST); x++) {
        if (x < 0 || x >= S.width || y < 0 || y >= S.grid.length || S.state !== "run") continue;
        const near = S.grid[y][x];
        // and the same for mega End TNT, mega lava and mega fire. Ask what the
        // mega square started as: lava that later flowed into a square where
        // a mega item was picked up is ordinary lava.
        const was = MEGA_BASE[S.looks[noteKey(x, y)]];
        if (near === "8" || (near === "T" && was === "T")) {
          boom("megaboom");
          return;
        }
        if (near === was && "LUDF".includes(near)) {
          die("burn");
          return;
        }
      }
    }
    // the teleport you just arrived on works again once you've stepped off it
    if (S.tpSkip) {
      const [tx, ty] = S.tpSkip.split(",").map(Number);
      if (!(tx >= ix0 && tx <= ix1 && ty >= iy0 && ty <= iy1)) S.tpSkip = null;
    }
    if (S.farAt) { // and so does a Far Away button
      const [fx, fy] = S.farAt.split(",").map(Number);
      if (!(fx >= ix0 && fx <= ix1 && fy >= iy0 && fy <= iy1)) S.farAt = null;
    }
    // A Soft spike set into the ground still pokes you if you just run over it: a
    // one-block hole is too short to fall into. (Landing next to one is fine.)
    if (!S.soft && !S.player.onGround && S.player.vy >= 0 && S.player.vy < 4) {
      const ux = Math.floor(S.player.x + PLAYER_W / 2), feet = S.player.y + PLAYER_H, uy = Math.floor(feet + 0.02);
      if (feet - uy < 0.14 && S.grid[uy] && S.grid[uy][ux] === SOFT_SPIKE) softThrow(ux, uy);
    }
    if (P.touchEssence() || P.nearCode()) return;
    for (let y = iy0; y <= iy1; y++) {
      for (let x = ix0; x <= ix1; x++) {
        if (x < 0 || x >= S.width || y < 0 || y >= S.grid.length) continue;
        const ch = S.grid[y][x];
        if (ch === "t" || ch === "T") { boom(); return; }
        if (ch === "8") { boom("megaboom"); return; }
        if (isHiddenTnt(ch)) { boom(); return; }
        if (ch === "A" || ch === CACTUS || ch === ICE_CRYSTAL) { die("poof"); return; }
        if (ch === SOFT_SPIKE) {
          if (S.soft && S.time - S.soft.t < 0.2) continue;
          softThrow(x, y);
          continue;
        }
        if (ch === HARM_VOID) { die("delete"); return; }
        if (CLIMBABLE.includes(ch) && S.climb == null) { S.climb = x; S.rot = 0; }
        if (ch === WALL_JUMP) {
          S.grid[y][x] = AIR;
          if (!S.wallJump) toast("🧗 Wall jump! Jump off a wall to spring the other way: bounce between walls to climb. Yours for the whole level");
          S.wallJump = true;
          sparkle(x + 0.5, y + 0.5, ["#5fd35f", "#ffffff", "#ff9800"]);
        }
        if (ch === CHEST && !level.gear) {
          // a random prize: coins, a power, or a TNT surprise
          S.grid[y][x] = CHEST_OPEN;
          const r = Math.random();
          sparkle(x + 0.5, y + 0.3, ["#ffd54a", "#ffffff", "#c8955a"]);
          if (r < 0.15) { toast("🎁 It was… a TNT SURPRISE!"); boom(); return; }
          if (r < 0.6) {
            S.score += 30;
            scoreEl.textContent = "💎 " + S.score;
            toast("🎁 Treasure! +30 💎");
          } else {
            const power = ["wings", "nine", "wall", "nip"][Math.floor(Math.random() * 4)];
            if (power === "wings") { S.flying = true; toast("🎁 Wings! Hold jump to fly"); }
            if (power === "nine") { S.nineLives = 9; toast("🎁 Nine lives!"); }
            if (power === "wall") { S.wallJump = true; toast("🎁 Wall jump power!"); }
            if (power === "nip") { S.nipT = NIP_TIME; S.effect = "fast"; S.effectT = NIP_TIME; S.flipT = NIP_TIME; toast("🎁 Catnip! ZOOMIES!"); }
          }
        }
        if (ch === CATNIP) {
          S.grid[y][x] = AIR;
          S.nipT = NIP_TIME;
          S.effect = "fast"; // zoomies
          S.effectT = NIP_TIME;
          S.flipT = NIP_TIME; // and silly controls (in Free move)
          toast("🌿 CATNIP! ZOOMIES!");
          sparkle(x + 0.5, y + 0.5, ["#7ad86a", "#ff6aa8", "#ffd54a", "#7ee8ff"]);
        }
        if (ch === GOLD_APPLE) {
          S.grid[y][x] = AIR;
          S.apples = (S.apples || 0) + 1;
          toast("🍎 You ate a golden apple! It will save you once");
          sparkle(x + 0.5, y + 0.5, ["#ffd54a", "#fff6b0", "#ff9800"]);
        }
        if (ch === NINE_LIVES) {
          S.grid[y][x] = AIR;
          S.nineLives = 9;
          toast("😺 Nine lives! The next 9 things that would get you won't");
          sparkle(x + 0.5, y + 0.5, ["#ff9800", "#ffd54a", "#ffffff"]);
        }
        if (ch === YARN) {
          S.grid[y][x] = AIR;
          S.yarnGot++;
          sparkle(x + 0.5, y + 0.5, ["#ff6aa8", "#c2185b", "#ffffff"]);
          if (S.yarnGot >= S.yarnTotal) {
            toast(unlockKitten() ? "🧶 You got ALL the yarn! A kitten pet is yours: pick it on the title screen 🐱"
              : "🧶 You got all the yarn!");
          } else toast(`🧶 Yarn ${S.yarnGot} of ${S.yarnTotal}`);
        }
        // The three invisible blocks work once each, then clear themselves
        // (they come back when the level resets).
        if (ch === "K") {
          S.grid[y][x] = AIR;
          S.talk = S.notes[noteKey(x, y)] || "…";
          S.talkAt = S.time;
          S.state = "talk";
          S.holding = false;
          continue;
        }
        if (ch === BUTTON || ch === LEVER) {
          S.grid[y][x] = ch === BUTTON ? BUTTON_ON : LEVER_ON;
          sparkle(x + 0.5, y + 0.5, ["#ff5a4a", "#ffd54a", "#ffffff"]);
          updatePower();
        }
        // (riding an elevator, you don't use teleports yourself: it takes you through)
        if (ch === TELEPORT && S.tpSkip !== noteKey(x, y) && !onMovingElevator()) {
          if (blink(x, y, TELEPORT)) return;
        }
        if (ch === MINIGAME) {
          const setting = S.notes[noteKey(x, y)];
          for (const [gx, gy] of miniGroup(S.grid, x, y)) S.grid[gy][gx] = AIR;
          P.startMini(setting);
          return;
        }
        if (ch === BG_CHANGE) {
          const want = S.notes[noteKey(x, y)];
          if (want && want !== S.bgNow) S.bgNow = want;
        }
        if (ch === COOL_FALL) S.coolFall = true;
        if (ch === CAT_FRIEND) { // it follows you from here (blockdash-catfriend.js)
          S.grid[y][x] = AIR;
          S.catTalk = S.notes[noteKey(x, y)] || "Meow!";
          window.BDMusic.sfx("cat");
          continue;
        }
        if (ch === FAR_BUTTON) {
          if (S.farAt === noteKey(x, y) || onMovingElevator()) continue;
          P.farCode?.open(x, y);
          return;
        }
        if (ch === DOWN_DEVICE) { S.grid[y][x] = AIR; P.gotDevice(x, y); continue; }
        if (ch === NEW_AREA) {
          S.grid[y][x] = AIR;
          const name = S.notes[noteKey(x, y)] || "Secret place";
          if (!S.areasSeen.includes(name)) { // (once each: a whole wall of them shows one screen)
            S.areasSeen.push(name);
            S.area = { name, at: S.time, sounds: 0 };
            S.state = "area";
            S.holding = false;
          }
          continue;
        }
        if (ch === CRASH) {
          S.grid[y][x] = AIR;
          S.crashFrom = { x, y }; // which crash arena: a level can have several
          P.fakeCrash();
          return;
        }
        if (ch === CODE0) {
          S.grid[y][x] = AIR;
          P.enterCode0();
          return;
        }
        if (ch === "O") {
          S.grid[y][x] = AIR;
          S.stopT = S.notes[noteKey(x, y)] || STOP_DEFAULT;
          S.stopQuiet = S.stopT < 0.5; // too short to read "STOP": it's a hitch
        } else if (ch === LAG) {
          // a second one while it's lagging keeps it going
          const secs = S.notes[noteKey(x, y)] || LAG_DEFAULT;
          S.grid[y][x] = AIR;
          if (S.lag) S.lag.left = Math.max(S.lag.left, secs);
          else S.lag = { left: secs, run: 0, beat: 0, hold: 0, owed: 0 };
        } else if (ch === "M") {
          S.grid[y][x] = AIR;
          setFree(true);
        }
        if (ch === "F" || ch === MAGMA || isLava(ch)) {
          die("burn");
          return;
        }
        if (ch === "C") {
          // Wings come off here, so each stretch between save points
          // has to earn its own pair.
          S.flying = false;
          setBoost(false);
          // like wings, free moving ends at a save point. Not while you're fighting a boss that's in
          // the level, though: then it ends once the boss is beaten
          const fight = S.critters.filter((c) => c.boss && !c.gone);
          for (const c of fight) c.boss.free = false;
          if (!fight.length) setFree(false);
          S.grid[y][x] = "checkpointOn";
          saveHere(x, y);
          if (level.gear && !S.armor) { S.armor = 1; showItems(); toast("Checkpoint! New armor!"); }
          else toast("Checkpoint!");
        }
        if (COIN_VALUE[ch]) {
          S.grid[y][x] = AIR;
          S.score += COIN_VALUE[ch] * megaTimes(x, y);
          scoreEl.textContent = "💎 " + S.score;
          if (baseOf(ch) === FISH) { S.fish += megaTimes(x, y); P.showFish(); } // and you keep it, for a Flying cat
          if (ch === "d" && !S.creative) { window.BDBadges.add("diamonds", megaTimes(x, y)); dailyNote("diamond", megaTimes(x, y)); }
          if (petBase) window.BDMusic.sfx(PET_SOUND[petBase]);
        } else if (ch === "@") {
          S.grid[y][x] = AIR;
          S.megas += MEGATITE_PAYS * megaTimes(x, y);
          megaEl.textContent = "Ⓜ " + S.megas;
          sparkle(x + 0.5, y + 0.5, ["#f08bff", "#c22fd0", "#ffd54a"]);
        } else if (ch === "b") {
          S.effect = "fast";
          S.effectT = EFFECT_TIME * megaTimes(x, y);
        } else if (ch === "w") {
          S.effect = "slow";
          S.effectT = EFFECT_TIME * megaTimes(x, y);
        } else if (ch === "r") {
          S.grid[y][x] = AIR;
          S.rods += megaTimes(x, y) - 1;
          gotRod(x + 0.5, y + 0.5);
        } else if (ch === "o") {
          S.grid[y][x] = AIR;
          S.eyes += megaTimes(x, y);
          showItems();
          sparkle(x + 0.5, y + 0.5, ["#7be0c2", "#c8fff0"]);
        } else if (ch === "9") {
          S.grid[y][x] = AIR;
          S.pearls += megaTimes(x, y);
          showItems();
          sparkle(x + 0.5, y + 0.5, ["#1c6b60", "#8ff0dc"]);
        } else if (ch === KEY) {
          S.grid[y][x] = AIR;
          S.keys++;
          showItems();
          sparkle(x + 0.5, y + 0.5, ["#ffd54a", "#a87a12", "#ffffff"]);
        } else if (ch === "H") {
          const made = Math.min(S.rods, S.pearls);
          if (made) {
            S.rods -= made;
            S.pearls -= made;
            S.eyes += made;
            showItems();
            sparkle(x + 0.5, y + 0.2, ["#7be0c2", "#c8fff0", "#ffe98a"]);
            toast(made === 1 ? "Crafted an eye of ender!" : `Crafted ${made} eyes of ender!`);
          } else if (!S.eyes) {
            tellOnce("craft", "Crafting needs a blaze rod and an ender pearl");
          }
        } else if (ch === "R") {
          if (S.eyes) {
            S.eyes--;
            S.framesLeft--;
            S.grid[y][x] = "frameOn";
            showItems();
            sparkle(x + 0.5, y + 0.2, ["#7be0c2", "#c8fff0"]);
            if (!S.framesLeft) toast("The boss portal is open!");
          } else {
            tellOnce("frame", "This frame needs an eye of ender");
          }
        } else if (ch === "f") {
          S.grid[y][x] = AIR;
          S.flying = true;
          if (megaAt(x, y)) setBoost(true);
          // Endless and the Daily have no save points: the next gate takes them off
          const gate = level.gates && level.gates.find((g) => g > x); // each gate's doorway
          S.wingsOff = gate != null ? gate : null;
        } else if (ch === "E") {
          // out of a crash arena with another boss still ahead: back to the level
          if (S.crash && S.bossBack) { P.backFromBoss(); return; }
          win();
          return;
        } else if (ch === DEEP_PORTAL && !S.sift) {
          P.startSift(x, y);
          return;
        } else if (ch === SIFT_PORTAL && S.sift) {
          P.leaveSift(true);
          return;
        } else if (ch === GLITCH_END) {
          S.state = "glitchend";
          S.holding = false;
          // pressing the glyph button wins, with the usual win screen
          window.BDGlitchEnd.start(() => { S.state = "run"; win(); }, BD.Art.SPRITES[window.BDCrashPage.ground(S.template, S.startLooks, BD)]);
          return;
        } else if (ch === "G") {
          // Shut until every portal frame in the level has its eye. You run
          // straight through a shut one and the level carries on.
          if (S.framesLeft) {
            tellOnce("portal", S.framesLeft === 1 ? "The boss portal needs 1 more eye"
              : `The boss portal needs ${S.framesLeft} more eyes`);
            continue;
          }
          enterBoss(x, y); // (this portal's own fight: a level can have several)
          return;
        }
      }
    }

    if (updateHazards(dt)) return;
    if (S.boss && updateBoss(dt)) return;
    if (S.code0 && P.updateCode0(dt)) return; // the epic level's diamond rain
    if (S.zombie && S.zombie.phase !== "flash" && P.updateZombie(dt)) return;
    if (S.mini && S.mini.phase !== "count" && P.updateMini(dt)) return;
    if (S.zombieQueued && !S.zombie) { P.startZombie(); return; }

    if (S.box && S.player.y < 0.15) { P.leaveBox(true); return; } // climbed out of the box
    if (S.player.y > S.grid.length + 1) {
      die();
      return;
    }
    if (S.player.x > S.width) { win(); return; }

    if (S.tiny && S.tiny.intro !== null) return; // shrinking or growing: it moves the camera itself
    const cols = VIEW_COLS / S.zoom, rows = H / S.zoom; // zoom: further back in the Tiny arena
    S.camX = clamp(S.player.x - cols * 0.32, 0, Math.max(0, S.width - cols));
    // In a level taller than the screen, the screen follows you up and down,
    // keeping you at least 3 blocks from its top and 4 from its bottom.
    if (S.grid.length > H) {
      const up = 3, down = rows - 4;
      if (S.player.y < S.camY + up) S.camY = S.player.y - up;
      else if (S.player.y + PLAYER_H > S.camY + down) S.camY = S.player.y + PLAYER_H - down;
      S.camY = clamp(S.camY, 0, S.grid.length - rows);
    } else S.camY = 0;

    const pct = clamp(Math.round((S.player.x / S.width) * 100), 0, 100);
    fill.style.width = level.endless ? "0%" : pct + "%";
    pctEl.textContent = level.endless ? "🏃 " + Math.floor(S.player.x) : pct + "%";
  };

  // makes x, y your save point, with the level as it is now
  const saveHere = (x, y) => {
    S.checkpoint = { x, y, score: S.score, megas: S.megas, rods: S.rods, pearls: S.pearls, eyes: S.eyes, keys: S.keys, fish: S.fish, grid: S.grid.map((r) => r.slice()), looks: { ...S.looks }, notes: { ...S.notes }, bg: S.bgNow, bgLeft: S.bgLeft, bgSplit: S.bgSplit, coolFall: S.coolFall, catTalk: S.catTalk, heroPart: S.heroPart, device: S.device && { ...S.device }, yarn: S.yarnGot };
    // glitchy iron still falling goes back where it is, to fall again after a respawn
    for (const f of S.fallers) {
      const fy = Math.floor(f.y);
      if (fy >= 0 && fy < S.grid.length && S.checkpoint.grid[fy][f.x] === AIR) S.checkpoint.grid[fy][f.x] = f.ch;
    }
  };

  return {
    pressJump, saveHere, solidAt, onMovingElevator, update
  };
};
