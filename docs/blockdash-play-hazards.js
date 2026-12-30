// Block Dash play screen: things that move and hurt you (lava, shooters, mobs, blazes, Watchers).
//
// Part of showPlay in blockdash.js, which calls this once per level played.
// S holds the play screen's changing values (S.player, S.grid, …), P the
// helpers shared between the play files, BD blockdash.js's own constants.
window.BDPlayHazards = (S, P, BD) => {
  "use strict";
  const {
    AIR, APPLE_DETECTOR_ON, ARROW_SPEED, baseOf, BG_CHANGE, COOL_FALL, BLAZE_DRIFT, BLAZE_MAX,
    BLAZE_REACH, BLAZE_SHOOT, BLOCK_STEP, BOSS_SHOT_SPEED, BULLET_LIFE, BULLET_SPEED,
    BULLET_TURN, BUTTON_ON, CAT_MOBS, BOTS, GIANT_BOT, MEGA_CAT, HEROBRINE, TALL_BOTS, BAD_BOT, NORMAL_BOT, ADV_BOT, DRONE_BOT, CAT_SPEED, CHASE_SPEED, clamp, ELEV_DOOR,
    ELEV_DOOR_OPEN, ELEVATOR_BOOST, ENDER_AHEAD, ENDER_BULLET_SPEED, ENDER_NOTICE, ENTER,
    ENTER_DONE, FALL_ACCEL, FALL_MAX, FALL_PUSH, FIREBALL_SPEED, FLIP, FLIP_OPEN,
    FLIP_WOBBLE, FLIPPED, FLOWED, GLITCH_EVERY, GLITCH_HOP, GLITCH_IRON, GRAVITY, H,
    HURT_SAFE, inCone, isDoor, isSolid, isWire, JUMP_V, LAMP, LAVA_FALL, LAVA_RISE, LEVER_ON,
    LIFT, LOGGABLE, MOB_H, MOB_W, nextToWater, noteKey, PISTON, PISTON_HEAD, PLAT_RANGE,
    PLAT_SIDE, PLAT_STEP, PLAT_UPDOWN, PLAYER_H, PLAYER_W, PUSH, OBSIDIAN, RED_ENERGY, REINFORCED,
    SHOOT_EVERY, SHOVE, SKELETON, SKELETON_SHOOT, SKELETON_SPEED, SLIME_MOB, SLIME_SIZES,
    SOLDIER_BLAST, SOLDIER_FUSE, SOLDIER_SPEED, SPAWN_EVERY, TELEPORT, TNT_SOLDIER, toast,
    UP_DEFAULT, UP_DOOR, UP_LIFT, UP_LIFT_SHORT, UP_SPEED, VAC_DIRT, VAC_ESCAPE, VAC_FAN, VAC_HP,
    VAC_LOW, VAC_PULL, VAC_REACH, VAC_SUCK, VACUUM, VILLAGER, VILLAGER_SPEED, WATCH_CYCLE,
    WATCH_OPEN, WIRE, ZOMBIE_TRAP, ZOMBIE_TRAP_USED
  } = BD;
  const {
    die, explode, gotRod, sparkle, VIEW_COLS
  } = P;

  const BAD_BOT_SPEED = 2.4, NORMAL_BOT_SPEED = 2, ADV_BOT_SPEED = 4, DRONE_SPEED = 5; // blocks a second
  const ADV_BOT_SHOOT = 2, DRONE_SHOOT = 1.4, DRONE_CYCLE = 5, DRONE_REST = 2; // seconds
  const mobSolid = (x0, y0, x1, y1) => {
    for (let y = Math.floor(y0); y <= Math.floor(y1 - 0.001); y++) {
      for (let x = Math.floor(x0); x <= Math.floor(x1 - 0.001); x++) {
        if (P.solidAt(x, y)) return true;
      }
    }
    return false;
  };

  // Is any part of you inside this Watcher's cone?
  const canSee = (w) => {
    const i = 0.14;
    const xs = [S.player.x + i, S.player.x + PLAYER_W / 2, S.player.x + PLAYER_W - i];
    const ys = [S.player.y + i, S.player.y + PLAYER_H / 2, S.player.y + PLAYER_H - i];
    return xs.some((px) => ys.some((py) => inCone(S.grid, w.x, w.y, px, py)));
  };
  // timed from the (re)start, so each attempt sees the same rhythm, like a rhythm game
  const eyeOpen = (w) => w.stare || (S.runT + w.ph) % WATCH_CYCLE < WATCH_OPEN;

  // Player's hit box for things that move, a little forgiving like items.
  const touches = (x0, y0, x1, y1) => {
    const inset = 0.14;
    return x1 > S.player.x + inset && x0 < S.player.x + PLAYER_W - inset &&
      y1 > S.player.y + inset && y0 < S.player.y + PLAYER_H - inset;
  };
  // mobs wait while you shrink or grow: you can't move yet
  const shrinking = () => !!S.tiny && S.tiny.intro !== null;
  const onScreen = (x) => x >= S.camX - 1 && x < S.camX + VIEW_COLS / S.zoom + 0.5;

  // Moving lava, shooters and their stars. Returns true if you died.
  const updateHazards = (dt) => {
    for (const m of S.movers) {
      if (!m.active && onScreen(m.x)) m.active = true;
      if (!m.active || m.done) continue;
      m.t += dt * (m.dir < 0 ? LAVA_RISE : LAVA_FALL);
      if (m.t < 1) continue;
      m.t = 0;
      // Grow one block into empty air; anything else (ground, an item,
      // the edge of the level) stops the flow for good.
      const next = m.tip + m.dir;
      const there = next >= 0 && next < S.grid.length ? S.grid[next][m.x] : null;
      const soak = there !== null && LOGGABLE.includes(baseOf(there));
      if (there !== AIR && !soak) { m.done = true; continue; }
      if (nextToWater(S.grid, m.x, next)) {
        // lava meeting water hardens into stone, with a hiss of steam
        S.grid[next][m.x] = "s";
        m.done = true;
        sparkle(m.x + 0.5, next + 0.5, ["#e8e8f0", "#c9c9d6", "#ffffff"]);
        continue;
      }
      S.grid[next][m.x] = soak ? FLOWED + there : FLOWED;
      m.tip = next;
    }

    for (const sh of S.shooters) {
      if (!onScreen(sh.x)) continue;
      sh.t -= dt;
      if (sh.t > 0) continue;
      sh.t = SHOOT_EVERY;
      const bx = sh.x + 0.5, by = sh.y + 0.5;
      const a = Math.atan2(S.player.y + PLAYER_H / 2 - by, S.player.x + PLAYER_W / 2 - bx);
      S.bullets.push({ x: bx, y: by, a, life: BULLET_LIFE, fromX: sh.x, fromY: sh.y });
    }

    for (const b of S.bullets) {
      // steer toward the player, but only so fast — you can outrun a turn
      const want = Math.atan2(S.player.y + PLAYER_H / 2 - b.y, S.player.x + PLAYER_W / 2 - b.x);
      let diff = want - b.a;
      while (diff > Math.PI) diff -= Math.PI * 2;
      while (diff < -Math.PI) diff += Math.PI * 2;
      const slow = b.straight ? 1 : S.shotMul || 1; // Easy: slower stars, same curves
      if (!b.straight) b.a += clamp(diff, -BULLET_TURN * slow * dt, BULLET_TURN * slow * dt);
      const sp = b.ender ? ENDER_BULLET_SPEED : b.straight ? BOSS_SHOT_SPEED : BULLET_SPEED * slow;
      b.x += Math.cos(b.a) * sp * dt;
      b.y += Math.sin(b.a) * sp * dt;
      b.life -= dt;
      const cx = Math.floor(b.x), cy = Math.floor(b.y);
      if ((cx !== b.fromX || cy !== b.fromY) && P.solidAt(cx, cy)) b.life = 0;
      if (b.life > 0 && touches(b.x - 0.2, b.y - 0.2, b.x + 0.2, b.y + 0.2)) {
        die(b.ender ? "delete" : "boom", !!b.straight); // the bosses' shots count as a mob hit, a Shooter block's don't
        return true;
      }
    }
    S.bullets = S.bullets.filter((b) => b.life > 0);

    for (const sp of S.spawners) {
      if (!onScreen(sp.x) || sp.alive >= BLAZE_MAX) continue;
      sp.t -= dt;
      if (sp.t > 0) continue;
      sp.t = SPAWN_EVERY;
      // come out of whichever side of the cage is open, top first
      const exits = [[0, -1], [-1, 0], [1, 0], [0, 1]];
      const ex = exits.find(([dx, dy]) => {
        const cx = sp.x + dx, cy = sp.y + dy;
        return cx >= 0 && cx < S.width && cy >= 0 && cy < S.grid.length && !isSolid(S.grid[cy][cx]);
      });
      if (!ex) continue;
      const bx = sp.x + ex[0] + 0.5, by = sp.y + ex[1] + 0.5;
      sp.alive++;
      S.blazes.push({ x: bx, y: by, homeX: bx, homeY: by, t: BLAZE_SHOOT * 0.6, sp, ph: Math.random() * 6 });
    }

    for (const bz of S.blazes) {
      // drift toward you, but stay near the spawner, bobbing up and down
      const want = clamp(S.player.x + PLAYER_W / 2, bz.homeX - BLAZE_REACH, bz.homeX + BLAZE_REACH);
      bz.x += clamp(want - bz.x, -BLAZE_DRIFT * dt, BLAZE_DRIFT * dt);
      bz.y = bz.homeY + Math.sin(S.time * 2 + bz.ph) * 0.35;
      const r = 0.4;
      if (touches(bz.x - r, bz.y - r, bz.x + r, bz.y + r)) {
        // landing on top pops it and bounces you; any other touch burns
        if (S.player.vy > 0 && S.player.y + PLAYER_H < bz.y + 0.1) {
          bz.dead = true;
          bz.sp.alive--;
          S.player.vy = -JUMP_V * 0.85;
          explode(bz.x, bz.y, ["#ffd54a", "#ff8a3d", "#ffe98a"]);
          gotRod(bz.x, bz.y);
          continue;
        }
        die("burn", true);
        return true;
      }
      if (!onScreen(bz.x)) continue;
      bz.t -= dt;
      if (bz.t > 0) continue;
      bz.t = BLAZE_SHOOT;
      const a = Math.atan2(S.player.y + PLAYER_H / 2 - bz.y, S.player.x + PLAYER_W / 2 - bz.x);
      S.fireballs.push({ x: bz.x, y: bz.y, vx: Math.cos(a) * FIREBALL_SPEED,
        vy: Math.sin(a) * FIREBALL_SPEED, life: BULLET_LIFE });
    }
    S.blazes = S.blazes.filter((bz) => !bz.dead);

    for (const fb of S.fireballs) {
      fb.x += fb.vx * dt;
      fb.y += fb.vy * dt;
      fb.life -= dt;
      if (P.solidAt(Math.floor(fb.x), Math.floor(fb.y))) fb.life = 0;
      if (fb.life > 0 && touches(fb.x - 0.2, fb.y - 0.2, fb.x + 0.2, fb.y + 0.2)) {
        die("burn", true);
        return true;
      }
    }
    S.fireballs = S.fireballs.filter((fb) => fb.life > 0);

    for (const w of S.watchers) {
      if (!shrinking() && onScreen(w.x) && eyeOpen(w) && canSee(w)) {
        die("delete");
        return true;
      }
    }

    for (const m of shrinking() ? [] : S.mobs) {
      if (m.gone) continue;
      if (m.kind === "N" && !m.awake &&
          m.x - S.player.x < ENDER_NOTICE && m.x > S.player.x + PLAYER_W) {
        // teleport to stand on the ground a few blocks in front of you
        m.awake = true;
        const cx = Math.floor(S.player.x + ENDER_AHEAD);
        for (let y = Math.max(1, Math.floor(S.player.y)); y < S.grid.length - 1; y++) {
          if (!P.solidAt(cx, y) && !P.solidAt(cx, y - 1) && P.solidAt(cx, y + 1)) {
            sparkle(m.x + MOB_W / 2, m.y + MOB_H / 2, ["#e08cff", "#1c1c22"]);
            m.x = cx + (1 - MOB_W) / 2;
            m.y = y + 1 - MOB_H;
            m.vy = 0;
            sparkle(m.x + MOB_W / 2, m.y + MOB_H / 2, ["#e08cff", "#1c1c22"]);
            break;
          }
        }
      }
      // woken watchers run after you, hopping up steps in the way
      if ((m.kind === "V" || m.kind === "Q") && m.awake) {
        const dir = Math.sign(S.player.x - m.x) || 1;
        const nx = m.x + dir * CHASE_SPEED * dt;
        if (!mobSolid(nx, m.y, nx + MOB_W, m.y + MOB_H)) m.x = nx;
        else if (m.onGround) m.vy = -JUMP_V;
        if (m.kind === "Q") {
          m.glitchT -= dt;
          if (m.glitchT <= 0) {
            m.glitchT = GLITCH_EVERY;
            const gx = m.x + dir * GLITCH_HOP;
            if (!mobSolid(gx, m.y, gx + MOB_W, m.y + MOB_H)) {
              sparkle(m.x + MOB_W / 2, m.y + MOB_H / 2, ["#ff4fd8", "#4fffb0"]);
              m.x = gx;
            }
          }
        }
      }
      m.vy += GRAVITY * dt;
      const ny = m.y + m.vy * dt;
      m.onGround = false;
      if (m.vy > 0 && mobSolid(m.x, ny, m.x + MOB_W, ny + MOB_H)) {
        m.y = Math.floor(ny + MOB_H) - MOB_H;
        m.vy = 0;
        m.onGround = true;
      } else if (m.vy < 0 && mobSolid(m.x, ny, m.x + MOB_W, ny + MOB_H)) {
        m.vy = 0;
      } else {
        m.y = ny;
      }
      if (m.y > S.grid.length + 2) { m.gone = true; continue; }

      if (!touches(m.x, m.y, m.x + MOB_W, m.y + MOB_H)) continue;
      const stomp = S.player.vy > 0 && S.player.y + PLAYER_H < m.y + 0.45;
      if (stomp) {
        S.player.vy = -JUMP_V * 0.85;
        if (m.kind === "N") {
          m.gone = true;
          sparkle(m.x + MOB_W / 2, m.y + MOB_H / 2, ["#e08cff", "#1c1c22", "#ffffff"]);
        } else if (!m.awake) {
          m.awake = true; // now it's noticed you
        }
        continue;
      }
      // a sleeping end watcher doesn't notice you brushing past; a corrupted one does
      if (m.kind === "V" && !m.awake) continue;
      die("delete", true);
      return true;
    }
    S.mobs = S.mobs.filter((m) => !m.gone);
    if (updateCritters(dt)) return true;
    updateFallers(dt);
    updateRisers(dt);
    updateBlocks(dt);
    updatePlats(dt);
    updateFlips(dt);
    P.updateSift(dt);
    P.updateSculk(dt);
    return false;
  };

  // ----- Critters: Slimes, Skeletons and TNT Soldiers -----
  // They don't get you in one go: you have HEALTH_MAX bars. A hit takes some,
  // knocks you away from where it came from (fromX), and you're safe for a
  // moment. At none left you die (a shield or armor can still save you).
  // Returns true if you died.
  const hurt = (bars, fromX) => {
    if (S.hurtT > 0) return false;
    S.hp -= bars;
    S.hurtT = HURT_SAFE;
    const p = S.player;
    S.knock = (p.x + PLAYER_W / 2 < fromX ? -1 : 1) * 12;
    p.vy = Math.min(p.vy, -7);
    sparkle(p.x + PLAYER_W / 2, p.y + PLAYER_H / 2, ["#ff4a4a", "#ffffff"]);
    if (S.hp > 0) return false;
    die("boom", true);
    if (S.state !== "dead") { S.hp = 1; return false; } // saved by a shield or armor
    return true;
  };

  // Returns true if you died this step.
  const updateCritters = (dt) => {
    const p = S.player;
    if (S.hurtT > 0) S.hurtT -= dt;
    P.tinyStep(dt); // the Mysterious potion and the Tiny arena (blockdash-play-tiny.js)
    if (S.state === "dead") return true; // ran past the Grow potion
    if (shrinking()) return false;
    if (P.stamperStep(dt)) return true; // Stampers and Conveyor belts (blockdash-play-stamper.js)
    P.flyCatStep(dt); // flying cats, thrown fish and the diamonds they give (blockdash-play-flycat.js)
    const born = [];
    for (const c of S.critters) {
      if (c.gone) continue;
      if (c.kind === MEGA_CAT) { if (P.megaCatStep(c, dt, { hurt, touches })) return true; continue; }
      if (c.kind === HEROBRINE) { if (P.heroStep(c, dt, { hurt, touches })) return true; continue; }
      if (c.kind === GIANT_BOT) { if (P.giantStep(c, dt, { hurt, touches, born })) return true; continue; }
      // awake once any part is on screen; the giant vacuum also comes after
      // you from off the screen, when you're anywhere near
      if (!c.awake && (onScreen(c.x) || onScreen(c.x + c.w) ||
        (c.kind === VACUUM && Math.abs(p.x - (c.x + c.w / 2)) < 30 && Math.abs(p.y - (c.y + c.h)) < c.h + 4))) c.awake = true;
      if (!c.awake) continue;
      const dir = p.x + PLAYER_W / 2 < c.x + c.w / 2 ? -1 : 1;
      const near = Math.abs(p.x + PLAYER_W / 2 - (c.x + c.w / 2));
      let vx = 0;
      if (c.kind === SLIME_MOB) {
        // a pause on the ground, then a hop your way
        if (c.onGround) {
          c.t -= dt;
          if (c.t <= 0) { c.vy = -(6 + c.size * 1.5); c.vx = dir * (2 + c.size * 0.4); c.t = 0.5 + c.size * 0.15; }
          else c.vx = 0;
        }
        vx = c.vx;
      } else if (c.kind === SKELETON) {
        if (near > 3) vx = dir * SKELETON_SPEED; // keeps a little distance to shoot from
        c.shootT -= dt;
        if (c.shootT <= 0 && near < 14) {
          c.shootT = SKELETON_SHOOT;
          S.arrows.push({ x: c.x + c.w / 2, y: c.y + c.h - 0.45, dir, life: 3 }); // low: you are shorter than a skeleton
        }
      } else if (c.kind === VACUUM) {
        // the giant vacuum boss (see VAC_SUCK): the fight starts when it wakes
        if (!c.boss) {
          c.boss = { stage: 1, t: VAC_SUCK, hp: VAC_HP, hurtT: 0, dirt: [], dirtT: 0.6, stairs: [], free: S.free };
          P.setFree(true);
          toast("🌀 BOSS: THE GIANT VACUUM!");
        }
        const b = c.boss;
        b.t -= dt;
        if (b.hurtT > 0) b.hurtT -= dt;
        c.face = dir;
        if (b.stage === 1) {
          // faster and faster after you (through anything), sucking you in
          c.spd = Math.min(4.5, c.spd + 0.35 * dt);
          c.x += dir * c.spd * dt;
          c.step += dt;
          if (near < VAC_REACH + c.w / 2) {
            c.sucking = true;
            const nx = p.x - dir * VAC_PULL * Math.max(0, 1 - near / (VAC_REACH + c.w / 2)) * dt;
            const col = Math.floor(dir > 0 ? nx : nx + PLAYER_W);
            if (![Math.floor(p.y + 0.02), Math.floor(p.y + PLAYER_H - 0.02)].some((r) => P.solidAt(col, r))) p.x = nx;
          } else c.sucking = false;
        } else c.sucking = false;
        if (b.stage === 3) {
          b.dirtT -= dt;
          if (b.dirtT <= 0) {
            // along your feet (jump it) or at head height when you jump (stay down)
            b.dirtT = 0.85;
            const feet = p.y + PLAYER_H;
            b.dirt.push({ x: dir > 0 ? c.x + c.w : c.x, y: Math.random() < 0.6 ? feet - 0.45 : feet - 2.4, vx: dir * 6 });
          }
        }
        for (const d of b.dirt) {
          d.x += d.vx * dt;
          if (Math.abs(d.x - (c.x + c.w / 2)) > 30 || P.solidAt(Math.floor(d.x), Math.floor(d.y))) d.gone = true;
          else if (d.x > p.x && d.x < p.x + PLAYER_W && d.y > p.y && d.y < p.y + PLAYER_H) { d.gone = true; die("poof", true); return true; }
        }
        b.dirt = b.dirt.filter((d) => !d.gone);
        if (b.t <= 0) vacNext(c, dir);
      } else if (c.kind === VILLAGER) {
        // walks after you, like the zombie
        if (c.hurtT > 0) c.hurtT -= dt;
        vx = dir * VILLAGER_SPEED;
      } else if (c.kind === BAD_BOT) {
        c.step += dt * 2;
        c.face = dir;
        vx = dir * BAD_BOT_SPEED;
      } else if (c.kind === NORMAL_BOT) {
        // walks after you: two stomps beat it
        if (c.hurtT > 0) c.hurtT -= dt;
        c.step += dt;
        c.face = dir;
        vx = dir * NORMAL_BOT_SPEED;
      } else if (c.kind === ADV_BOT) {
        // chases you, jumping over holes and up walls, and shoots lasers: three stomps beat it
        if (c.hurtT > 0) c.hurtT -= dt;
        c.step += dt;
        c.face = dir;
        vx = dir * ADV_BOT_SPEED;
        const ahead = dir > 0 ? c.x + c.w + 0.1 : c.x - 0.1, there = c.x + dir * 0.3;
        const hole = !mobSolid(ahead, c.y + c.h + 0.05, ahead + 0.01, c.y + c.h + 1.5);
        if (c.onGround && (hole || mobSolid(there, c.y, there + c.w, c.y + c.h))) c.vy = -JUMP_V;
        c.shootT -= dt;
        if (c.shootT <= 0 && near < 14) {
          c.shootT = ADV_BOT_SHOOT;
          S.arrows.push({ x: c.x + c.w / 2, y: c.y + c.h - 0.45, dir, life: 3, laser: true }); // low enough to jump
          window.BDMusic.sfx("bot");
        }
      } else if (c.kind === DRONE_BOT) {
        // flies over your head shooting down, then comes down low to rest: that's when to stomp it
        c.step += dt * 2;
        c.t = (c.t + dt) % DRONE_CYCLE;
        const resting = c.t > DRONE_CYCLE - DRONE_REST;
        const go = (want, at, most) => clamp(want - at, -most * dt, most * dt);
        const nx = c.x + (resting ? 0 : go(p.x + PLAYER_W / 2 - c.w / 2, c.x, DRONE_SPEED));
        if (nx !== c.x) c.face = nx > c.x ? 1 : -1;
        if (!mobSolid(nx, c.y, nx + c.w, c.y + c.h)) c.x = nx;
        const ny = c.y + go(resting ? p.y + PLAYER_H - c.h - 0.05 : p.y - 3.4 + Math.sin(c.step) * 0.15, c.y, DRONE_SPEED);
        // (resting, it stays down there while you jump on it)
        if (!(resting && ny < c.y) && !mobSolid(c.x, ny, c.x + c.w, ny + c.h)) c.y = ny;
        c.shootT -= dt;
        if (!resting && c.shootT <= 0 && near < 6 && c.y < p.y) {
          c.shootT = DRONE_SHOOT;
          S.arrows.push({ x: c.x + c.w / 2, y: c.y + c.h, dir: 0, dy: 1, life: 3, laser: true });
          window.BDMusic.sfx("bot");
        }
      } else if (CAT_MOBS.includes(c.kind)) {
        // Cats never hurt you. A sleepy cat jumps up scared when you come
        // close, then sees you're nice and walks about like the others.
        if (c.meowT > 0) c.meowT -= dt;
        if (c.mood === "sleep") {
          if (near < 2.5 && Math.abs(p.y - c.y) < 3) { c.mood = "scared"; c.vy = -8; c.t = 1.2; window.BDMusic.sfx("cat"); }
        } else if (c.mood === "scared") {
          c.t -= dt;
          if (c.t <= 0 && c.onGround) { c.mood = "happy"; c.t = 2.5; c.face = dir; }
        } else {
          if (c.t > 0) c.t -= dt; // hearts for a bit, once it's made friends
          vx = c.face * CAT_SPEED;
          c.step += dt;
          // turn round at a wall or the edge of a drop
          const ahead = c.face > 0 ? c.x + c.w + 0.05 : c.x - 0.05;
          if (c.onGround && !mobSolid(ahead, c.y + c.h + 0.05, ahead + 0.01, c.y + c.h + 0.3)) { c.face = -c.face; vx = 0; }
        }
      } else if (c.kind === TNT_SOLDIER) {
        if (c.fuse > 0) {
          c.fuse += dt;
          if (c.fuse >= SOLDIER_FUSE) {
            c.gone = true;
            const cx = c.x + c.w / 2, cy = c.y + c.h / 2;
            explode(cx, cy, ["#ffd54a", "#ff8a3d", "#e04a2f", "#8c8c8c"]);
            explode(cx, cy, ["#ffffff", "#ffd54a", "#e04a2f"]);
            if (Math.hypot(p.x + PLAYER_W / 2 - cx, p.y + PLAYER_H / 2 - cy) < SOLDIER_BLAST && hurt(2, cx)) return true;
            continue;
          }
        } else {
          vx = dir * SOLDIER_SPEED;
          if (near < 1.6 && Math.abs(p.y - c.y) < 2) c.fuse = 0.001; // close: it lights its fuse
        }
      }
      // walk or hop, falling onto the ground; a step up gets a little hop
      // (the giant vacuum doesn't: it rolls along at its own height)
      if (c.kind === VACUUM) {
        if (!touches(c.x, c.y, c.x + c.w, c.y + c.h)) continue;
        const b = c.boss;
        if (b.stage === 2 && p.vy > 0 && p.y + PLAYER_H < c.y + 1.2) {
          // stomped its top while its battery's out
          b.hp--;
          b.hurtT = 0.8;
          p.vy = -JUMP_V * 0.9;
          sparkle(c.x + c.w / 2, c.y, ["#d83a4a", "#ffffff", "#ffd54a"]);
          if (b.hp <= 0) {
            c.gone = true;
            clearStairs(b);
            P.setFree(b.free);
            explode(c.x + c.w / 2, c.y + c.h / 2, ["#d83a4a", "#8a8aa0", "#ffd54a", "#ffffff"]);
            toast("🏆 You beat the giant vacuum!");
          } else {
            toast(`💥 STOMP! ${b.hp} more!`);
            vacNext(c, dir); // straight on to the dirt: it's angry
          }
        } else if (b.stage === 1 && S.nineT <= 0) {
          // sucked in! You're inside it until you mash your way out
          S.inside = { vac: c, got: 0, side: dir, t: VAC_FAN };
          S.holding = false;
        } else {
          p.x = dir > 0 ? c.x + c.w : c.x - PLAYER_W; // otherwise it's just in your way
        }
        continue;
      }
      if (vx) {
        const nx = c.x + vx * dt;
        if (!mobSolid(nx, c.y, nx + c.w, c.y + c.h)) c.x = nx;
        else if (c.kind === ADV_BOT) { /* it jumps up on its own */ } else if (CAT_MOBS.includes(c.kind)) c.face = -c.face;
        else if (c.onGround && c.kind !== SLIME_MOB) c.vy = -JUMP_V * 0.7;
      }
      c.vy = c.kind === DRONE_BOT ? 0 : Math.min(c.vy + GRAVITY * dt, 20); // (a drone never falls)
      const ny = c.y + c.vy * dt;
      c.onGround = false;
      if (c.vy > 0 && mobSolid(c.x, ny, c.x + c.w, ny + c.h)) {
        c.y = Math.floor(ny + c.h) - c.h;
        c.vy = 0;
        c.onGround = true;
      } else if (c.vy < 0 && mobSolid(c.x, ny, c.x + c.w, ny + c.h)) {
        c.vy = 0;
      } else c.y = ny;
      if (c.y > S.grid.length + 2) { c.gone = true; continue; }

      if (!touches(c.x, c.y, c.x + c.w, c.y + c.h)) continue;
      if (c.kind === VACUUM) { die("poof", true); return true; } // sucked up!
      if (CAT_MOBS.includes(c.kind)) {
        // a friendly bump: meow!
        if (c.meowT <= 0 && c.mood !== "sleep") { c.meowT = 1.6; window.BDMusic.sfx(BOTS[c.kind] ? "bot" : "cat"); }
        continue;
      }
      if ((c.kind === VILLAGER || TALL_BOTS.includes(c.kind)) && p.vy > 0 && p.y + PLAYER_H < c.y + 0.5) {
        // a stomp takes one of its lives; it flashes for a moment, then you can stomp again
        p.vy = -JUMP_V * 0.85;
        if (c.hurtT > 0) continue;
        c.hp--;
        c.hurtT = 0.6;
        sparkle(c.x + c.w / 2, c.y + 0.3, ["#9a9aa8", "#ffffff", "#5a5a64"]);
        if (c.hp <= 0) c.gone = true;
        continue;
      }
      if (p.vy > 0 && p.y + PLAYER_H < c.y + Math.min(0.45, c.h * 0.5)) {
        // stomped!
        p.vy = -JUMP_V * 0.85;
        c.gone = true;
        const colors = c.kind === SLIME_MOB ? ["#6bdc5a", "#b6ffb0", "#3d8a2a"] : c.kind === SKELETON ? ["#e6e6e6", "#b9b9b9", "#ffffff"] : ["#e04a2f", "#ffffff", "#ffd54a"];
        sparkle(c.x + c.w / 2, c.y + c.h / 2, colors);
        if (c.kind === SLIME_MOB && c.size > 1) {
          // a slime splits into two smaller ones, hopping apart
          for (const side of [-1, 1]) {
            const [w, h] = SLIME_SIZES[c.size - 1];
            born.push({ ...c, size: c.size - 1, w, h, x: c.x + c.w / 2 - w / 2 + side * 0.4, y: c.y + c.h - h, vy: -7, vx: side * 2.5, t: 0.8, gone: false, onGround: false });
          }
        }
        continue;
      }
      if (hurt(1, c.x + c.w / 2)) return true;
    }
    S.critters = S.critters.filter((c) => !c.gone).concat(born);
    // Skeleton arrows fly straight until they hit something
    for (const a of S.arrows) {
      a.x += a.dir * ARROW_SPEED * dt;
      if (a.dy) a.y += a.dy * ARROW_SPEED * dt; // a drone's laser goes down
      a.life -= dt;
      if (P.solidAt(Math.floor(a.x), Math.floor(a.y))) a.life = 0;
      const [ox, oy] = a.dy ? [0.08, 0.3] : [0.3, 0.08];
      if (a.life > 0 && touches(a.x - ox, a.y - oy, a.x + ox, a.y + oy)) {
        a.life = 0;
        if (hurt(1, a.x - a.dir)) return true;
      }
    }
    S.arrows = S.arrows.filter((a) => a.life > 0);
    return false;
  };

  // ----- The giant vacuum boss's stages -----
  const clearStairs = (b) => {
    for (const [x, y] of b.stairs) if (S.grid[y] && S.grid[y][x] === "J") S.grid[y][x] = AIR;
    b.stairs = [];
  };
  // Stage 2: stairs of platforms beside it, on your side, up past its top
  const buildStairs = (c, b, side) => {
    const ground = Math.round(c.y + c.h);
    const edge = side > 0 ? Math.ceil(c.x + c.w) : Math.floor(c.x) - 1;
    for (let k = 0; ground - 2 * (k + 1) >= 0; k++) {
      const y = ground - 2 * (k + 1);
      if (y < c.y - 1.5) break; // the top step is just above its top
      for (let i = 0; i < 2; i++) {
        const x = edge + side * ((4 - Math.min(k, 4)) * 2 + i) - (side < 0 ? 0 : 0);
        if (S.grid[y] && S.grid[y][x] === AIR) { S.grid[y][x] = "J"; b.stairs.push([x, y]); }
      }
    }
  };
  const vacNext = (c, side) => {
    const b = c.boss;
    if (b.stage === 2) clearStairs(b);
    b.stage = b.stage === 3 ? 1 : b.stage + 1;
    b.t = b.stage === 1 ? VAC_SUCK : b.stage === 2 ? VAC_LOW : VAC_DIRT;
    if (b.stage === 1) { b.dirt = []; c.spd = 1.5; }
    if (b.stage === 2) buildStairs(c, b, side);
    if (b.stage === 3) b.dirtT = 1.6; // a moment to land before the first dirt
    toast(b.stage === 1 ? "🌀 It's sucking again!" : b.stage === 2 ? "🔋 LOW BATTERY! Climb up and stomp it!" : "💩 Dirt! Dodge it!");
  };
  // Inside the vacuum, each jump press moves you forward; enough pops you
  // out of its nozzle, and then its battery runs out (stage 2)
  const mashOut = () => {
    const ins = S.inside;
    ins.got++;
    if (ins.got < VAC_ESCAPE) return;
    const c = ins.vac, p = S.player;
    S.inside = null;
    p.x = ins.side > 0 ? c.x + c.w + 0.4 : c.x - PLAYER_W - 0.4;
    p.vy = -JUMP_V * 0.6;
    S.nineT = 1;
    sparkle(p.x + PLAYER_W / 2, p.y + PLAYER_H / 2, ["#c8b888", "#9a9aa8", "#ffffff"]);
    if (c.boss.stage === 1) vacNext(c, ins.side);
  };

  // ----- Power -----
  // Works out which wires and lamps are powered, starting from every pressed
  // Button, flipped Lever and green Enter, and opens doors that touch power.
  // Run whenever one of those switches on.
  const SIDES = [[1, 0], [-1, 0], [0, 1], [0, -1]];
  const updatePower = () => {
    const g = S.grid, rows = g.length;
    const at = (x, y) => (y >= 0 && y < rows && x >= 0 && x < S.width ? g[y][x] : null);
    const sources = [];
    const flippers = []; // Red energy blocks: power in front unless power comes in behind
    for (let y = 0; y < rows; y++) {
      for (let x = 0; x < S.width; x++) {
        const ch = g[y][x];
        if (ch === BUTTON_ON || ch === LEVER_ON || ch === ENTER_DONE || ch === APPLE_DETECTOR_ON) sources.push([x, y]);
        if (ch === RED_ENERGY) {
          const [dx, dy] = window.BDPistons.STEP[window.BDPistons.dirOf(P.notes, x, y)];
          flippers.push({ x, y, fx: x + dx, fy: y + dy, bx: x - dx, by: y - dy });
        }
      }
    }
    // powered squares (sources and wires), from the sources plus the flippers that are on
    const emit = (onFlippers) => {
      const lit = new Set();
      const queue = [];
      for (const [x, y] of sources) { lit.add(noteKey(x, y)); queue.push([x, y]); }
      // a flipper only powers the wire right in front of it
      for (const f of onFlippers) {
        const k = noteKey(f.fx, f.fy);
        if (!lit.has(k) && isWire(at(f.fx, f.fy) || AIR)) { lit.add(k); queue.push([f.fx, f.fy]); }
      }
      while (queue.length) {
        const [x, y] = queue.pop();
        // from a source, power goes into any wire; from a wire, only into the same colour
        const from = isWire(g[y][x]) ? baseOf(g[y][x]) : null;
        for (const [dx, dy] of SIDES) {
          const nx = x + dx, ny = y + dy, k = noteKey(nx, ny);
          const there = at(nx, ny) || AIR;
          if (lit.has(k) || !isWire(there) || (from && baseOf(there) !== from)) continue;
          lit.add(k);
          queue.push([nx, ny]);
        }
      }
      return lit;
    };
    const lit = window.BDPistons.solve(flippers, emit);
    S.flippersOn = new Set(flippers.filter((f) => f.on).map((f) => noteKey(f.x, f.y)));
    S.powered = new Set(lit);
    // pistons push (or pull back) with the new power
    const p = S.player || { x: -99, y: -99 }; // (at the start of a level there's no player yet)
    const free = (x, y) => at(x, y) === AIR && !(x < p.x + PLAYER_W && x + 1 > p.x && y < p.y + PLAYER_H && y + 1 > p.y);
    window.BDPistons.movePistons(g, P.notes, lit, PISTON, PISTON_HEAD,
      // (Reinforced deepslate and Obsidian can't be pushed: his rule. Obsidian acts like stone, so it's told by its look)
      (ch, x, y) => ch === REINFORCED || ch === PISTON || ch === PISTON_HEAD || baseOf(ch) === "P"
        || (OBSIDIAN.includes(S.looks[noteKey(x, y)]) && baseOf(S.looks[noteKey(x, y)]) === ch),
      at, free, S.pistons || (S.pistons = {}), P.moveProps);
    // what's touching power: lamps light, doors open
    for (const k of lit) {
      const [x, y] = k.split(",").map(Number);
      for (const [dx, dy] of SIDES) {
        const nx = x + dx, ny = y + dy, ch = at(nx, ny);
        if (!ch) continue;
        if (baseOf(ch) === LAMP) S.powered.add(noteKey(nx, ny));
        if (isUpLift(ch)) startRise(nx, ny);
        // a Zombie trap goes off once
        if (baseOf(ch) === ZOMBIE_TRAP) { g[ny][nx] = ZOMBIE_TRAP_USED; S.zombieQueued = true; S.zombieFight = BD.fightAt(P.notes, nx, ny); }
        // a door's letter is in its bottom square; the square above it is door too
        const dy2 = isDoor(ch) ? ny : at(nx, ny + 1) && isDoor(at(nx, ny + 1)) ? ny + 1 : null;
        if (dy2 !== null && g[dy2][nx] !== BD.FAR_DOOR) { // (a Far Away door only opens for its code)
          g[dy2][nx] = "/" + g[dy2][nx];
          S.doorT[noteKey(nx, dy2)] = S.time;
        }
      }
    }
  };

  // ----- Up elevators -----
  // Riding an elevator, the blocks it passes through count as touched by you:
  // a Background change changes the background, and an End wins the level.
  // Returns true if it won.
  const elevatorTouches = (blocks) => {
    for (const b of blocks) {
      const y = Math.round(b.y), ch = S.grid[y] && S.grid[y][b.x];
      if (ch === BG_CHANGE) {
        const want = P.notes[noteKey(b.x, y)];
        if (want) S.bgNow = S.bgLeft = want;
      } else if (ch === COOL_FALL) {
        S.coolFall = true;
      } else if (ch === "E") {
        P.win();
        return true;
      }
    }
    return false;
  };
  const isUpLift = (ch) => [UP_LIFT, UP_LIFT_SHORT, UP_DOOR].includes(baseOf(ch || AIR));
  // Lifts out every Up elevator block joined to (x, y) as one rising elevator.
  const startRise = (x, y) => {
    const blocks = [], seen = new Set([noteKey(x, y)]), todo = [[x, y]];
    while (todo.length) {
      const [cx, cy] = todo.pop();
      const ch = S.grid[cy][cx];
      blocks.push({ x: cx, y: cy, ch });
      // a short one goes as far as its number says (the shortest one in the group wins)
      const beside = [[1, 0], [-1, 0], [0, 1], [0, -1]];
      if (baseOf(ch) === UP_DOOR) beside.push([1, -1], [-1, -1], [0, -2]); // its top half touches things too
      else beside.push(...[[1, 1], [-1, 1], [0, 2]].filter(([dx, dy]) => S.grid[cy + dy] && baseOf(S.grid[cy + dy][cx + dx] || AIR) === UP_DOOR));
      for (const [dx, dy] of beside) {
        const nx = cx + dx, ny = cy + dy, k = noteKey(nx, ny);
        if (seen.has(k) || !S.grid[ny] || !isUpLift(S.grid[ny][nx])) continue;
        seen.add(k);
        todo.push([nx, ny]);
      }
    }
    let far = Infinity;
    for (const b of blocks) {
      S.grid[b.y][b.x] = AIR;
      if (baseOf(b.ch) === UP_LIFT_SHORT) far = Math.min(far, +P.notes[noteKey(b.x, b.y)] || UP_DEFAULT);
      // its own look and height go with it
      b.look = S.looks[noteKey(b.x, b.y)];
      b.note = S.notes[noteKey(b.x, b.y)];
      P.moveProps([], [[b.x, b.y]]);
    }
    // A door shuts. It's two squares tall, so its top half rises as a block of
    // its own (half: the bottom one draws both, and is the one that lands). If
    // you're in the doorway, you step in first.
    const p = S.player, mid = blocks.reduce((sum, b) => sum + b.x + 0.5, 0) / blocks.length;
    for (const b of blocks.filter((d) => baseOf(d.ch) === UP_DOOR)) {
      blocks.push({ x: b.x, y: b.y - 1, ch: b.ch, half: true });
      if (p && p.x < b.x + 1 && p.x + PLAYER_W > b.x && p.y < b.y + 1 && p.y + PLAYER_H > b.y - 1) {
        p.x = mid > b.x + 0.5 ? b.x + 1.01 : b.x - PLAYER_W - 0.01;
      }
    }
    const ys = blocks.map((b) => b.y);
    S.risers.push(...blocks.map((b) => ({ x: b.x, y: b.y, ch: b.ch, look: b.look, note: b.note, half: b.half, elevator: true, up: true, group: blocks, top: Math.min(...ys), from: b.y })));
    blocks.far = far;
    blocks.moved = 0;
  };
  // Every rising elevator moves up together; it stops at a ceiling (or the top
  // of the level), or when a short one has gone its distance. Whoever's
  // standing on it goes up with it.
  const updateRisers = (dt) => {
    if (!S.risers.length) return;
    const p = S.player;
    const groups = [...new Set(S.risers.map((r) => r.group))];
    for (const g of groups) {
      const mine = S.risers.filter((r) => r.group === g && !r.done);
      if (!mine.length) continue;
      const ridingNow = mine.some((r) => r.x < p.x + PLAYER_W && r.x + 1 > p.x && Math.abs(p.y + PLAYER_H - r.y) < 0.1);
      // holding jump while riding speeds it up, like the falling elevators
      const speed = UP_SPEED * (ridingNow && S.holding ? ELEVATOR_BOOST : 1);
      let step = Math.min(speed * dt, g.far - g.moved);
      // a ceiling: the square its top would move into is solid (and isn't
      // part of itself), or it's the top of the level: go only up to it
      for (const r of mine) {
        const row = Math.floor(r.y - step);
        const blocked = row < 0 || (P.solidAt(r.x, row) && !mine.some((m) => m.x === r.x && Math.round(m.y) === row));
        if (blocked && row < r.y) step = Math.min(step, Math.max(0, r.y - (row + 1)));
      }
      const riding = mine.some((r) => r.x < p.x + PLAYER_W && r.x + 1 > p.x && Math.abs(p.y + PLAYER_H - r.y) < 0.1);
      if (riding) {
        // and your head mustn't go into the ceiling either
        const row = Math.floor(p.y - step);
        const cols = [Math.floor(p.x + 0.02), Math.floor(p.x + PLAYER_W - 0.02)];
        if (row < 0 || cols.some((x) => P.solidAt(x, row))) step = Math.min(step, Math.max(0, p.y - (row + 1)));
      }
      for (const r of mine) r.y -= step;
      g.moved += step;
      if (riding) {
        p.y -= step;
        p.vy = Math.min(p.vy, 0);
        if (elevatorTouches(mine)) return;
      }
      // Into an Auto teleport: the whole elevator (and you on it) zooms to the
      // linked one or the next one ahead, and keeps going up from there.
      for (const r of mine) {
        const ty = Math.floor(r.y + 0.5), k = noteKey(r.x, ty);
        if (!S.grid[ty] || S.grid[ty][r.x] !== TELEPORT || (g.tpSkip && g.tpSkip.has(k))) continue;
        const to = P.linkOf(r.x, ty) || P.nextAheadOfRow(TELEPORT, r.x, ty);
        if (!to) continue;
        const dx = to.x - r.x, dy = to.y - r.y;
        // only if the whole elevator fits there: not off the level, not into blocks
        const fitsAt = (ddx, ddy) => mine.every((m) => m.x + ddx >= 0 && m.x + ddx < S.width &&
          Math.round(m.y + ddy) >= 0 && Math.round(m.y + ddy) < S.grid.length && !P.solidAt(m.x + ddx, Math.round(m.y + ddy)));
        const fits = fitsAt(dx, dy);
        // Too big to come out with its top at the teleports? Then it comes out
        // sitting just above them instead, and keeps going up from there.
        const bottom = Math.max(...mine.map((m) => m.y));
        const dyAbove = to.y - 1 - bottom;
        if (!fits && fitsAt(dx, dyAbove)) {
          for (const m of mine) { m.x += dx; m.y += dyAbove; }
          if (riding) { p.x += dx; p.y += dyAbove; p.vy = 0; S.warp = { t: 0, from: S.camX }; }
          g.tpSkip = new Set(mine.map((m) => noteKey(m.x, Math.floor(m.y + 0.5))));
          break;
        }
        if (!fits) {
          // it can't fit there at all: it drops you off instead
          if (!riding) continue;
          p.x = to.x + (1 - PLAYER_W) / 2;
          p.y = to.y + 1 - PLAYER_H;
          p.vy = 0;
          S.warp = { t: 0, from: S.camX };
          S.tpSkip = noteKey(to.x, to.y);
          g.tpSkip = new Set(mine.map((m) => noteKey(m.x, Math.floor(m.y + 0.5))));
          break;
        }
        for (const m of mine) { m.x += dx; m.y += dy; }
        if (riding) { p.x += dx; p.y += dy; S.warp = { t: 0, from: S.camX }; }
        // the teleports it comes out on (a whole row, maybe) don't send it on again
        g.tpSkip = new Set(mine.map((m) => noteKey(m.x, Math.floor(m.y + 0.5))));
        break;
      }
      if (step < 1e-6 || g.moved >= g.far - 1e-6) {
        // stopped: blocks again, where they ended up
        for (const r of mine) {
          const at = Math.round(r.y);
          if (!r.half && at >= 0 && S.grid[at] && S.grid[at][r.x] === AIR) {
            S.grid[at][r.x] = r.ch;
            P.moveProps([], [[r.x, at]]);
            if (r.look !== undefined) S.looks[noteKey(r.x, at)] = r.look;
            if (r.note !== undefined) S.notes[noteKey(r.x, at)] = r.note;
          }
          r.done = true;
        }
      }
    }
    S.risers = S.risers.filter((r) => !r.done);
  };

  // ----- Push and Shove blocks, and Enters -----

  const isPushy = (ch) => baseOf(ch) === PUSH || baseOf(ch) === SHOVE;
  // Can a pushed or falling block go into this square?
  const roomAt = (x, y) => {
    if (x < 0 || x >= S.width || y < 0 || y >= S.grid.length) return false;
    const ch = S.grid[y][x];
    if (ch !== AIR && baseOf(ch) !== ENTER) return false;
    // not into you
    const p = S.player;
    return !(x < p.x + PLAYER_W && x + 1 > p.x && y < p.y + PLAYER_H && y + 1 > p.y);
  };
  // Moves a block one square. Into an Enter, it fills it: the Enter turns
  // green, and when the last one does, you win.
  const moveBlock = (x, y, nx, ny) => {
    if (!roomAt(nx, ny)) return false;
    const ch = S.grid[y][x];
    S.grid[y][x] = AIR;
    if (baseOf(S.grid[ny][nx]) === ENTER) {
      S.grid[ny][nx] = ENTER_DONE;
      P.moveProps([], [[x, y], [nx, ny]]);
      updatePower(); // a green Enter powers the wires touching it
      sparkle(nx + 0.5, ny + 0.5, ["#4fbf5a", "#b6ffb0", "#ffffff"]);
      S.entersLeft--;
      if (S.entersLeft <= 0) { P.tellOnce("enters", "✅ Every Enter is green!"); P.win(); }
      return true;
    }
    S.grid[ny][nx] = ch;
    P.moveProps([[x, y, nx, ny]]);
    return true;
  };

  // Flip floors: a wobble, then open (not solid: you drop), then shut again
  const updateFlips = (dt) => {
    for (const f of S.flipTraps) {
      f.t += dt;
      if (!f.open && f.t >= FLIP_WOBBLE) {
        if (S.grid[f.y][f.x] === FLIP) S.grid[f.y][f.x] = FLIPPED;
        f.open = true;
        f.t = 0;
      } else if (f.open && f.t >= FLIP_OPEN) {
        if (S.grid[f.y][f.x] === FLIPPED) S.grid[f.y][f.x] = FLIP;
        f.done = true;
      }
    }
    S.flipTraps = S.flipTraps.filter((f) => !f.done);
  };

  // Moving platforms go one square every PLAT_STEP, PLAT_RANGE squares and
  // back (or back sooner if something's in the way). Standing on one, you
  // ride along; one moving sideways into you pushes you.
  const updatePlats = (dt) => {
    if (!S.movPlats.length) return;
    S.platT += dt;
    if (S.platT < PLAT_STEP) return;
    S.platT -= PLAT_STEP;
    const p = S.player;
    for (const m of S.movPlats) {
      const ch = S.grid[m.y] && S.grid[m.y][m.x];
      if (ch !== PLAT_SIDE && ch !== PLAT_UPDOWN) continue; // blown up or gone
      const free = (x, y) => S.grid[y] && x >= 0 && x < S.width && S.grid[y][x] === AIR;
      if (m.went >= PLAT_RANGE || !free(m.x + m.dx, m.y + m.dy)) { m.dx = -m.dx; m.dy = -m.dy; m.went = 0; }
      const nx = m.x + m.dx, ny = m.y + m.dy;
      if (!free(nx, ny)) continue;
      const riding = Math.abs(p.y + PLAYER_H - m.y) < 0.15 && p.x < m.x + 1 && p.x + PLAYER_W > m.x;
      S.grid[ny][nx] = ch;
      S.grid[m.y][m.x] = AIR;
      if (riding) { p.x += m.dx; p.y += m.dy; }
      else if (m.dx && p.x < nx + 1 && p.x + PLAYER_W > nx && p.y < ny + 1 && p.y + PLAYER_H > ny) p.x += m.dx; // shoved along
      m.x = nx; m.y = ny; m.went++;
    }
  };

  // Every BLOCK_STEP: sliding Shove blocks move on, and Push and Shove blocks
  // on screen with nothing under them drop a square.
  const updateBlocks = (dt) => {
    S.blockT += dt;
    if (S.blockT < BLOCK_STEP) return;
    S.blockT -= BLOCK_STEP;
    for (const s of S.slides) {
      if (s.left > 0 && isPushy(S.grid[s.y][s.x]) && moveBlock(s.x, s.y, s.x + s.dir, s.y)) {
        s.x += s.dir;
        s.left--;
      } else s.left = 0;
    }
    S.slides = S.slides.filter((s) => s.left > 0);
    const x0 = Math.max(0, Math.floor(S.camX) - 2);
    const x1 = Math.min(S.width - 1, Math.ceil(S.camX + VIEW_COLS / S.zoom) + 2);
    for (let x = x0; x <= x1; x++) {
      for (let y = S.grid.length - 2; y >= 0; y--) {
        if (!isPushy(S.grid[y][x]) || !roomAt(x, y + 1)) continue;
        const slide = S.slides.find((s) => s.x === x && s.y === y);
        if (moveBlock(x, y, x, y + 1) && slide) slide.y++; // a sliding block keeps sliding after a drop
      }
    }
  };

  const isLiftish = (ch) => baseOf(ch) === LIFT || baseOf(ch) === ELEV_DOOR;
  // a falling block stops in row `at` and is a block again
  const landAt = (f, at) => {
    if (at >= 0 && at < S.grid.length && (S.grid[at][f.x] === AIR || S.grid[at][f.x] === "P")) {
      S.grid[at][f.x] = f.ch;
      if (baseOf(f.ch) === ELEV_DOOR) S.doorsLanded.push({ x: f.x, y: at });
    }
    f.done = true;
  };

  // An elevator lands all at once: when one of its blocks lands, every moving
  // Elevator block (or door) joined to it, side by side or stacked, lands too,
  // shifted by the same amount, so a cage never comes apart.
  const landGroup = (f, at) => {
    const shift = at - f.y;
    const squares = (g) => (g.tall ? [[g.x, Math.round(g.y) - 1], [g.x, Math.round(g.y)]] : [[g.x, Math.round(g.y)]]);
    const joined = (a, b) => squares(a).some(([ax, ay]) => squares(b).some(([bx, by]) => Math.abs(ax - bx) + Math.abs(ay - by) === 1));
    const group = [f];
    for (let i = 0; i < group.length; i++) {
      for (const g of S.fallers) {
        if (!g.done && isLiftish(g.ch) && !group.includes(g) && joined(group[i], g)) group.push(g);
      }
    }
    // lowest first, so each lands on the one below it
    group.sort((a, b) => b.y - a.y);
    for (const g of group) landAt(g, g === f ? at : Math.round(g.y + shift));
  };

  // Glitchy iron and Elevators: once the column is on screen and there's
  // nothing under it, it lifts out of the grid and falls. It lands as a block again on the
  // first solid square below, or drops out of the level.
  const updateFallers = (dt) => {
    const x0 = Math.max(0, Math.floor(S.camX) - 1);
    const x1 = Math.min(S.width - 1, Math.ceil(S.camX + VIEW_COLS / S.zoom));
    for (let x = x0; x <= x1; x++) {
      if (!onScreen(x)) continue;
      for (let y = S.grid.length - 1; y >= 0; y--) {
        const ch = S.grid[y][x];
        const kind = baseOf(ch);
        if (kind !== GLITCH_IRON && kind !== LIFT && kind !== ELEV_DOOR) continue;
        // resting on something, or on an opened Elevator door (that counts as the
        // floor it landed on; its letter is in its bottom square, so its top is one higher)
        if (P.solidAt(x, y + 1) || [1, 2].some((d) => S.grid[y + d] && S.grid[y + d][x] === ELEV_DOOR_OPEN)) continue;
        S.grid[y][x] = AIR;
        S.fallers.push({ x, y, vy: 0, ch, elevator: kind !== GLITCH_IRON, tall: kind === ELEV_DOOR });
      }
    }
    const p = S.player;
    // Holding jump while riding an elevator speeds it up, and every moving
    // elevator block with it, so a cage's walls and roof keep up with its floor.
    const fastNow = S.holding && S.fallers.some((f) => f.elevator && f.x < p.x + PLAYER_W && f.x + 1 > p.x &&
      Math.abs(p.y + PLAYER_H - (f.tall ? f.y - 1 : f.y)) < 0.1);
    for (const f of S.fallers) {
      if (f.done) continue; // it just landed with the rest of its elevator (or it would land twice, one square up)
      const fast = fastNow && f.elevator;
      f.vy = fast ? Math.min(f.vy + FALL_ACCEL * 4 * dt, FALL_MAX * ELEVATOR_BOOST)
        : f.vy > FALL_MAX ? Math.max(FALL_MAX, f.vy - FALL_ACCEL * 4 * dt) : Math.min(f.vy + FALL_ACCEL * dt, FALL_MAX);
      let ny = f.y + f.vy * dt;
      // never into another falling block below it in the same column
      for (const g of S.fallers) {
        const gTop = g.tall ? g.y - 1 : g.y; // an Elevator door is two squares tall
        if (g !== f && g.x === f.x && g.y > f.y && ny > gTop - 1) { ny = gTop - 1; f.vy = Math.min(f.vy, g.vy); }
      }
      // Landing on you pushes you down. It rests on your head until you run out from under it.
      const overX = f.x < p.x + PLAYER_W && f.x + 1 > p.x;
      // (not when you're jumping up into it: then you just bonk your head on it)
      if (overX && p.vy >= 0 && ny + 1 > p.y && f.y + 1 <= p.y + 0.3) {
        ny = p.y - 1;
        f.vy = 0;
        p.vy = Math.max(p.vy, FALL_PUSH);
      }
      // standing on it? you ride it down
      const riding = overX && Math.abs(p.y + PLAYER_H - (f.tall ? f.y - 1 : f.y)) < 0.05 && p.vy >= 0;
      if (riding) {
        p.y += ny - f.y;
        if (elevatorTouches([{ x: f.x, y: ny }])) return;
      }
      // into an Auto teleport: it (and you, if you're riding it) zooms to the next one ahead
      const ty = Math.floor(ny + 0.5);
      const tKey = noteKey(f.x, ty);
      if (S.grid[ty] && S.grid[ty][f.x] === TELEPORT && f.tpSkip !== tKey) {
        const to = P.linkOf(f.x, ty) || P.nextAheadOfRow(TELEPORT, f.x, ty);
        if (to) {
          // out of a teleport in the top row, it comes out just below it, so
          // whoever's riding it still fits inside the level, on top
          const outY = Math.max(to.y, 1);
          if (riding) {
            p.x += to.x - f.x;
            p.y = outY - PLAYER_H;
            p.vy = 0;
            S.warp = { t: 0, from: S.camX };
          }
          f.x = to.x;
          f.y = outY;
          f.tpSkip = noteKey(to.x, to.y);
          continue;
        }
      }
      const row = Math.floor(ny) + 1;
      if (ny > Math.floor(ny) && P.solidAt(f.x, row)) {
        if (isLiftish(f.ch)) landGroup(f, Math.floor(ny));
        else landAt(f, Math.floor(ny));
        continue;
      }
      // Elevator blocks side by side stop together, like one elevator: one
      // with a landed Elevator block (or door) right beside it stops there too,
      // so a cage's roof doesn't keep falling once its walls have landed.
      if (isLiftish(f.ch)) {
        const ry = Math.round(ny);
        const beside = [f.x - 1, f.x + 1].some((x) => S.grid[ry] && isLiftish(S.grid[ry][x] || AIR));
        if (beside && Math.abs(ny - ry) < 0.25) {
          landAt(f, ry);
          continue;
        }
      }
      f.y = ny;
      if (f.y >= S.grid.length) f.done = true;
    }
    S.fallers = S.fallers.filter((f) => !f.done);
    // a landed Elevator door opens once nothing near it is still falling
    S.doorsLanded = S.doorsLanded.filter((d) => {
      if (S.fallers.some((f) => Math.abs(f.x - d.x) <= 2)) return true;
      if (baseOf(S.grid[d.y][d.x]) === ELEV_DOOR) {
        S.grid[d.y][d.x] = ELEV_DOOR_OPEN;
        sparkle(d.x + 0.5, d.y + 0.5, ["#c9c9d6", "#ffffff", "#ffd54a"]);
      }
      return false;
    });
  };

  return {
    mashOut,
    moveBlock, updatePower,
    eyeOpen, touches, updateHazards
  };
};
