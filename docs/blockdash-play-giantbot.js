// Block Dash play screen: the Giant robot, a boss (his idea).
//
// It wakes up when you come close, and a laser wall shuts the way on until you
// beat it. It stays where it is, so it can never trap you in a corner (his rule),
// and does two things in turn:
//   1 shoot:    shoots lasers: jump the low ones, stay down for the high ones
//   2 punch:    bends down and punches the ground, with a fast shockwave each way (jump it).
//               It's down low now: hit it with your sword
// S (for sword), or the Sword button, swings your sword all through the fight, so there's
// one button to remember (his idea). It only hurts the robot while it's down.
// Its health bar is at the top; a better sword from the shop takes off more. When
// it's nearly beaten it calls Mini hostile bots too.
//
// Part of showPlay in blockdash.js, which calls this once per level played.
// S holds the play screen's changing values, P the helpers shared between
// the play files, BD blockdash.js's own constants.
window.BDPlayGiantBot = (S, P, BD) => {
  "use strict";
  const { Art, BAD_BOT, baseOf, clamp, el, GIANT_BOT, GIANT_H, GIANT_W, GRAVITY, HEROBRINE, JUMP_V, makeCritter, MEGA_CAT, PLAYER_H, PLAYER_W, SWORDS, toast } = BD;
  const { canvas, ctx, explode, level, sparkle, sword, TS } = P;
  const calm = window.BDEffects.calm;

  const HEALTH = 100, NEARLY = 35, HITS = [4, 5, 6, 8]; // its health, and what a swing takes off: with no sword of your own, stone, iron, diamond
  const SWING = 0.18, SWING_WAIT = 0.3, REACH = 1.7; // seconds, and how far the sword reaches in blocks
  const WAKE = 10; // how close you come before it wakes, in blocks
  const TIME = { shoot: 4.6, punch: 4 }; // seconds
  const NEXT = { shoot: "punch", punch: "shoot" };
  const PUNCH_EVERY = 1.9, PUNCH_SPEED = 8, WAVE_LIFE = 1.6, SHOOT_EVERY = 1.1;
  const DOWN_H = 1.9; // how tall it is, bent down to punch
  const ARENA_R = 8; // how far past it the laser wall is

  const setHeight = (c, h) => { c.y += c.h - h; c.h = h; };
  const start = (c, stage) => {
    const b = c.boss;
    b.stage = stage;
    b.open = stage === "punch"; // open: your sword can hurt it
    b.t = TIME[stage];
    b.next = stage === "shoot" ? 1.2 : 0.9; // a moment before its first shot or punch
    b.shots = 0;
    b.standT = stage === "shoot" ? 0.8 : 0; // time to get clear as it stands up
    setHeight(c, stage === "punch" ? DOWN_H : GIANT_H);
    if (stage === "shoot" && b.hp <= NEARLY) b.call = true;
  };
  const wake = (c) => {
    c.awake = true;
    c.boss = { hp: HEALTH, shown: HEALTH, hurtT: 0, waves: [], wall: c.x + c.w + ARENA_R, free: S.free };
    start(c, "shoot");
    P.setFree(true);
    toast("🤖 BOSS: THE GIANT ROBOT!");
    window.BDMusic.sfx("boom");
  };
  const beat = (c) => {
    c.gone = true;
    P.setFree(c.boss.free);
    for (let i = 0; i < 5; i++) explode(c.x + (i + 0.5) * c.w / 5, c.y + c.h * (i % 2 ? 0.2 : 0.7), ["#ff3b3b", "#ffd54a", "#a9b4c0", "#ffffff"]);
    for (const m of S.critters) if (m.called && !m.gone) { m.gone = true; sparkle(m.x + m.w / 2, m.y + m.h / 2, ["#ff3b3b", "#ffffff"]); }
    S.arrows = S.arrows.filter((a) => !a.giant);
    window.BDMusic.sfx("boom");
    toast("🏆 You beat the giant robot!");
  };

  // Returns true if you died. hurt and touches: from blockdash-play-hazards.js; born: new creatures go in it
  const giantStep = (c, dt, { hurt, touches, born }) => {
    const p = S.player, mid = c.x + c.w / 2, me = p.x + PLAYER_W / 2;
    // it stands on the ground
    const feet = (y) => { for (let x = Math.floor(c.x + 0.3); x <= Math.floor(c.x + c.w - 0.3); x++) if (P.solidAt(x, Math.floor(y))) return true; return false; };
    c.vy = Math.min(c.vy + GRAVITY * dt, 20);
    const foot = c.y + c.h + c.vy * dt;
    if (feet(foot)) { c.y = Math.floor(foot) - c.h; c.vy = 0; } else c.y = foot - c.h;
    if (c.y > S.grid.length + 2) { if (c.boss) beat(c); c.gone = true; return false; }
    if (!c.boss) {
      if (Math.abs(me - mid) < WAKE && Math.abs(p.y + PLAYER_H - c.y - c.h) < 7) wake(c);
      return false;
    }
    const b = c.boss, dir = me < mid ? -1 : 1, floor = c.y + c.h;
    if (b.hurtT > 0) b.hurtT -= dt;
    if (S.swingT > 0) S.swingT -= dt;
    if (S.swingWait > 0) S.swingWait -= dt;
    if (b.shown > b.hp) b.shown = Math.max(b.hp, b.shown - 25 * dt); // the white part of the bar catches up
    if (p.x + PLAYER_W > b.wall) p.x = b.wall - PLAYER_W; // the laser wall
    b.t -= dt;
    b.next -= dt;
    if (b.stage === "punch") {
      if (b.next <= 0) { // both fists: a faster shockwave each way
        b.next = PUNCH_EVERY;
        b.shake = 0.35;
        window.BDMusic.sfx("boom");
        for (const way of [-1, 1]) b.waves.push({ x: way < 0 ? c.x : c.x + c.w, y: floor, way, speed: PUNCH_SPEED, life: WAVE_LIFE });
        for (const fx of [c.x + 0.4, c.x + c.w - 0.4]) sparkle(fx, floor - 0.2, ["#ffd54a", "#ffffff", "#f08a2c"]);
      }
    } else if (b.stage === "shoot") {
      c.face = dir;
      if (b.call) {
        b.call = false;
        for (const way of [-1, 1]) born.push({ ...makeCritter(BAD_BOT, Math.floor(mid + way * 3), Math.floor(floor - 0.1)), awake: true, called: true });
      }
      if (b.next <= 0) {
        b.next = SHOOT_EVERY;
        const high = b.shots++ % 2 === 1;
        S.arrows.push({ x: mid + dir * 1.6, y: floor - (high ? 1.7 : 0.45), dir, life: 3, laser: true, giant: true });
        window.BDMusic.sfx("bot");
      }
    }
    if (b.shake > 0) b.shake -= dt;
    for (const w of b.waves) {
      w.x += w.way * w.speed * dt;
      w.life -= dt;
      if (P.solidAt(Math.floor(w.x), Math.floor(w.y - 0.1)) || !P.solidAt(Math.floor(w.x), Math.floor(w.y + 0.1))) w.life = 0;
      if (w.life > 0 && touches(w.x - 0.25, w.y - 0.55, w.x + 0.25, w.y)) { w.life = 0; if (hurt(1, w.x - w.way)) return true; }
    }
    b.waves = b.waves.filter((w) => w.life > 0);

    if (touches(c.x + 0.25, c.y, c.x + c.w - 0.25, floor)) {
      if (b.stage !== "punch") { if (b.standT <= 0 && hurt(1, mid)) return true; }
      else if (p.vy > 0 && p.y + PLAYER_H < c.y + 0.7) p.vy = -JUMP_V * 0.7; // you bounce off its head
      else if (p.y + PLAYER_H > c.y + 0.7) p.x = me < mid ? c.x + 0.25 - PLAYER_W : c.x + c.w - 0.25; // it's only in the way
    }
    if (b.standT > 0) b.standT -= dt;
    if (b.t <= 0) start(c, NEXT[b.stage]);
    return false;
  };

  // the boss you're fighting: the Giant robot, the Mega cat (blockdash-play-megacat.js) or Herobrine (blockdash-play-herobrine.js)
  const giant = () => S.critters.find((c) => [GIANT_BOT, MEGA_CAT, HEROBRINE].includes(c.kind) && c.boss && !c.boss.over && !c.gone);
  const gapTo = (c) => Math.max(c.x - (S.player.x + PLAYER_W), S.player.x - (c.x + c.w), 0);
  const inReach = (c) => gapTo(c) <= REACH && S.player.y + PLAYER_H >= c.y - 1.2;
  // While it's down: a big sign over it and yellow corners round it, so you can't miss that it's
  // time to hit it. Yellow and "GET CLOSE!" until your sword reaches, then green.
  const touch = !!(window.matchMedia && window.matchMedia("(pointer: coarse)").matches);
  const drawHitMe = (c) => {
    const near = inReach(c), color = near ? "#6dff7a" : "#ffd54a", beat = calm() ? 0 : Math.abs(Math.sin(S.time * 7));
    const x = (c.x - S.camX) * TS, y = c.y * TS, w = c.w * TS, h = c.h * TS, out = TS * (0.12 + beat * 0.14), arm = TS * 0.6, thick = TS * 0.12;
    ctx.fillStyle = color;
    for (const [cx, sx] of [[x - out, 1], [x + w + out, -1]]) for (const [cy, sy] of [[y - out, 1], [y + h, -1]]) {
      ctx.fillRect(sx > 0 ? cx : cx - arm, sy > 0 ? cy : cy - thick, arm, thick);
      ctx.fillRect(sx > 0 ? cx : cx - thick, sy > 0 ? cy : cy - arm, thick, arm);
    }
    const text = !near ? "GET CLOSE!" : touch ? "⚔️ SWORD!" : "⚔️ PRESS S!", size = Math.round(TS * (0.85 + (near ? beat * 0.15 : 0)));
    ctx.textAlign = "center"; ctx.textBaseline = "middle";
    ctx.font = `bold ${size}px ui-monospace, monospace`;
    const mx = x + w / 2, my = y - TS * 1.75, bw = ctx.measureText(text).width + TS * 0.7, bh = TS * 1.3;
    ctx.fillStyle = "#101218"; ctx.fillRect(mx - bw / 2 - 4, my - bh / 2 - 4, bw + 8, bh + 8);
    ctx.fillStyle = color; ctx.fillRect(mx - bw / 2, my - bh / 2, bw, bh);
    for (let i = 0; i < 4; i++) ctx.fillRect(mx - TS * (0.4 - i * 0.1), my + bh / 2 + 4 + i * TS * 0.1, TS * (0.8 - i * 0.2), TS * 0.1); // an arrow, down at it
    ctx.fillStyle = "#101218"; ctx.fillText(text, mx, my + 2);
  };
  // Swings your sword. Returns true if there was a robot to fight.
  const swingAtGiant = () => {
    const c = giant();
    if (!c || S.state !== "run") return false;
    if (S.swingWait > 0) return true;
    const p = S.player, b = c.boss, mid = c.x + c.w / 2, me = p.x + PLAYER_W / 2;
    S.swingT = SWING;
    S.swingWait = SWING_WAIT;
    const gap = gapTo(c);
    if (!inReach(c)) { window.BDMusic.sfx("drop"); return true; } // missed: too far away
    if (!b.open) { // standing up, its metal is too thick: clang!
      window.BDMusic.sfx("drop");
      sparkle(clamp(me + Math.sign(mid - me) * (gap + 0.5), c.x, c.x + c.w), p.y + 0.3, ["#c3ccd6", "#8794a3"]);
      return true;
    }
    b.hp = Math.max(0, b.hp - HITS[Math.min(sword, HITS.length - 1)]);
    b.hurtT = 0.25;
    window.BDMusic.sfx("thud");
    sparkle(clamp(me + Math.sign(mid - me) * (gap + 0.6), c.x, c.x + c.w), p.y + 0.3, ["#ffffff", "#ffd54a", "#ff3b3b"]);
    if (b.hp <= 0) (b.beaten || beat)(c);
    return true;
  };
  // there all through the fight, in the same place, and green when it's time to hit
  // (only in levels with one of these bosses)
  const hasGiant = BD.playRows(level).some((r) => [...r].some((ch) => [GIANT_BOT, MEGA_CAT, HEROBRINE].includes(baseOf(ch))));
  const swordBtn = hasGiant ? el("button", "sword-btn", touch ? "⚔️ SWORD" : "⚔️ SWORD (S)") : null;
  if (swordBtn) {
    swordBtn.style.display = "none";
    swordBtn.addEventListener("pointerdown", (e) => { e.preventDefault(); swingAtGiant(); });
  }
  const showSword = () => {
    if (!swordBtn) return;
    const c = giant(), show = c ? "" : "none", now = !!c && c.boss.open;
    if (swordBtn.style.display !== show) swordBtn.style.display = show;
    if (swordBtn.classList.contains("green") !== now) swordBtn.classList.toggle("green", now);
  };
  // your sword, in your hand all through the fight
  const drawGiantSword = () => {
    const c = giant();
    if (!c) return;
    const p = S.player, way = p.x + PLAYER_W / 2 < c.x + c.w / 2 ? 1 : -1, k = S.swingT > 0 ? 1 - S.swingT / SWING : -1;
    ctx.save();
    ctx.translate((p.x + PLAYER_W / 2 + way * PLAYER_W * 0.45 - S.camX) * TS, (p.y + PLAYER_H * 0.55) * TS);
    ctx.scale(way, 1);
    if (k >= 0) { // the swoosh
      ctx.strokeStyle = "rgba(255, 255, 255, 0.7)"; ctx.lineWidth = TS * 0.12;
      ctx.beginPath(); ctx.arc(0, 0, TS * 1.15, -1.5, -1.5 + 2 * k); ctx.stroke();
    }
    ctx.rotate(k >= 0 ? -0.7 + k * 1.9 : -0.35);
    Art.drawSprite(ctx, sword ? SWORDS[sword].key : "swordIron", 0, -TS * 1.05, TS * 1.05, TS * 1.05);
    ctx.restore();
  };

  const drawGiant = (c) => {
    const b = c.boss, x = (c.x - S.camX) * TS, y = c.y * TS, w = c.w * TS, h = c.h * TS;
    if (b) {
      // the laser wall
      const wx = (b.wall - S.camX) * TS, top = (c.y + c.h - 12) * TS;
      ctx.fillStyle = "rgba(255, 59, 59, 0.3)"; ctx.fillRect(wx, top, TS * 0.3, 12 * TS);
      ctx.fillStyle = "#ff8a8a"; ctx.fillRect(wx + TS * 0.11, top, TS * 0.08, 12 * TS);
      for (const v of b.waves) {
        const vx = (v.x - S.camX) * TS, vy = v.y * TS;
        ctx.fillStyle = "#ffb65f"; ctx.fillRect(vx - TS * 0.3, vy - TS * 0.3, TS * 0.6, TS * 0.3);
        ctx.fillStyle = "#fff4b4"; ctx.fillRect(vx - TS * 0.12, vy - TS * 0.55, TS * 0.24, TS * 0.55);
      }
      if (b.stage === "punch" && S.state === "run") drawHitMe(c);
      if (b.hurtT > 0 && !calm() && Math.floor(b.hurtT * 14) % 2) return; // flashes when bonked
    }
    const down = b && b.stage === "punch", fists = down && b.next > 0 && b.next < 0.45; // fists up, about to punch
    ctx.save();
    ctx.translate(x + w / 2, y + h);
    if (c.face > 0) ctx.scale(-1, 1); // the art faces left
    if (b && b.shake > 0 && !calm()) ctx.translate(0, Math.sin(S.time * 70) * 2);
    Art.drawSprite(ctx, fists ? "giantBotUp" : down ? "giantBotDown" : b && b.shots > 0 && b.next > SHOOT_EVERY - 0.25 ? "giantBot2" : c.ch, -w / 2, -h, w, h);
    ctx.restore();
  };
  const drawGiantHud = () => {
    showSword();
    const c = giant(), cat = !!c && c.kind === MEGA_CAT;
    if (!c || S.state !== "run") return;
    ctx.textAlign = "center"; ctx.textBaseline = "top";
    ctx.lineWidth = 4; ctx.strokeStyle = "rgba(0, 0, 0, 0.6)";
    const say = (text, y, color, size) => { ctx.font = `bold ${size}px ui-monospace, monospace`; ctx.strokeText(text, canvas.width / 2, y); ctx.fillStyle = color; ctx.fillText(text, canvas.width / 2, y); };
    const b = c.boss, w = Math.min(520, canvas.width * 0.6), x = (canvas.width - w) / 2, y = 76, h = 22;
    say(b.name || (cat ? "🐱 MEGA CAT" : "🤖 GIANT ROBOT"), 48, b.color || (cat ? "#ffb65f" : "#ff8a8a"), 22);
    if (b.quiet) { say(b.says, 80, "#ffffff", 18); return; } // no health bar yet: he can't be hurt
    ctx.fillStyle = "#101218"; ctx.fillRect(x - 4, y - 4, w + 8, h + 8);
    ctx.fillStyle = "#c3ccd6"; ctx.fillRect(x - 2, y - 2, w + 4, h + 4);
    ctx.fillStyle = "#2a1a20"; ctx.fillRect(x, y, w, h);
    ctx.fillStyle = "#ffffff"; ctx.fillRect(x, y, w * b.shown / HEALTH, h); // what you just knocked off
    ctx.fillStyle = b.hp > 60 ? "#5fd35f" : b.hp > NEARLY ? "#ffc22e" : "#ff3b3b"; ctx.fillRect(x, y, w * b.hp / HEALTH, h);
    ctx.fillStyle = "rgba(255, 255, 255, 0.3)"; ctx.fillRect(x, y, w * b.hp / HEALTH, h * 0.3);
    ctx.fillStyle = "rgba(16, 18, 24, 0.55)"; for (let i = 1; i < 10; i++) ctx.fillRect(x + (w * i) / 10 - 1, y, 2, h);
    say(b.says || { shoot: "🔴 Jump the low lasers! Stay down for the high ones!", punch: "⚔️ It's down! Hit it!",
      yarn: "🧶 Jump the yarn balls!", fish: "🐟 It's raining fish! Get off the red marks!", nap: "⚔️ It's asleep! Hit it!" }[b.stage], y + h + 10, b.open ? "#8ff09a" : "#ffffff", 18);
  };

  return { drawGiant, drawGiantHud, drawGiantSword, drawHitMe, giantStep, swingAtGiant, swordBtn };
};
