// The Sift (Adam's son's design, after Minecraft's new dimension).
//
// A Deep Dark portal in the level takes you into the level's Sift dimension; its
// Sift portal brings you back, just past the Deep Dark portal, and you keep
// going. Souls float around (anywhere they're placed), and a mob or creature a
// soul touches gets corrupted: it glows purple and moves faster for good.
window.BDPlaySift = (S, P, BD) => {
  "use strict";
  const {
    AIR, ARENA_W, CRITTERS, findSpawn, isMob, JUMP_V, makeCritter, MOB_H, MOB_W, PLAYER_H,
    PLAYER_W, siftArenaGrid, SOUL
  } = BD;
  const { ctx, level, setFree, setPlace, TS } = P;
  const { Art } = BD;

  const SOUL_SPEED = 1.2; // squares a second
  const SOUL_SIZE = 0.6;
  const CORRUPT_BOOST = 0.6; // a corrupted mob moves this much further each step (60% faster)
  // The level is put aside while you're in the Sift (as for a Box).
  const WORLD = ["grid", "template", "looks", "startLooks", "startNotes", "notes", "pistons", "flippersOn", "bgNow", "width", "movers", "shooters", "bullets", "spawners", "blazes", "critters", "arrows",
    "fireballs", "watchers", "mobs", "plats", "fallers", "slides", "doorsLanded", "powered", "camX", "camY", "free", "risers", "souls"];
  const FRESH = ["movers", "shooters", "bullets", "spawners", "blazes", "fireballs", "watchers", "mobs", "plats", "fallers",
    "slides", "doorsLanded", "critters", "arrows", "risers"];

  // Soul blocks become floating souls; called on every (re)start and on entering the Sift.
  const takeSouls = () => {
    S.souls = [];
    S.grid.forEach((row, y) => row.forEach((ch, x) => {
      if (ch !== SOUL) return;
      row[x] = AIR;
      const a = (x * 2.3 + y * 1.7) % (Math.PI * 2);
      S.souls.push({ x: x + 0.2, y: y + 0.2, vx: Math.cos(a) * SOUL_SPEED, vy: Math.sin(a) * SOUL_SPEED, t: x + y });
    }));
  };

  const startSift = (px, py) => {
    const back = { player: { ...S.player }, flying: S.flying, x: px, y: py };
    for (const k of WORLD) back[k] = S[k];
    setPlace(siftArenaGrid(level.sift), "sift");
    S.grid = S.template.map((r) => r.slice());
    S.width = S.template[0].length; // one screen, or longer if it was built longer
    for (const k of FRESH) S[k] = [];
    S.powered = new Set();
    S.grid.forEach((row, y) => row.forEach((ch, x) => {
      if (CRITTERS.includes(ch)) { row[x] = AIR; S.critters.push(makeCritter(ch, x, y)); }
      else if (isMob(ch)) {
        row[x] = AIR;
        S.mobs.push({ kind: ch, x: x + (1 - MOB_W) / 2, y: y + 1 - MOB_H, vy: 0, awake: false, glitchT: 3, onGround: false });
      }
    }));
    takeSouls();
    const at = findSpawn(S.grid);
    S.player.x = at.x + (1 - PLAYER_W) / 2;
    S.player.y = at.y + (1 - PLAYER_H);
    S.player.vy = 0;
    S.camX = 0;
    S.camY = 0;
    S.flying = false;
    S.climb = null;
    S.warp = null;
    S.sift = { back };
    P.updatePower();
    P.sparkle(at.x + 0.5, at.y + 0.5, ["#2ad0c8", "#ff8ac0", "#ffffff"]);
  };

  // home: you went through the Sift portal, so you come out just past the
  // Deep Dark portal. Without it (you died in there), the level is just put
  // back for the respawn.
  const leaveSift = (home) => {
    const s = S.sift;
    if (!s) return;
    for (const k of WORLD) S[k] = s.back[k];
    setFree(s.back.free);
    S.flying = s.back.flying;
    S.sift = null;
    S.climb = null;
    if (!home) return;
    S.player = { ...s.back.player, x: s.back.x + 1 + (1 - PLAYER_W) / 2, vy: -JUMP_V * 0.4, onGround: false };
    P.sparkle(S.player.x, S.player.y + 0.5, ["#5ff0ff", "#0f2228", "#ffffff"]);
  };

  const overlaps = (s, m, w, h) => s.x < m.x + w && s.x + SOUL_SIZE > m.x && s.y < m.y + h && s.y + SOUL_SIZE > m.y;

  // Souls drift and bounce off blocks; corrupted mobs get an extra push each step.
  const updateSift = (dt) => {
    for (const s of S.souls || []) {
      s.t += dt;
      // a gentle wobble, so they look alive
      const wob = Math.sin(s.t * 2) * 0.4;
      let nx = s.x + (s.vx + wob) * dt, ny = s.y + (s.vy - wob) * dt;
      const hit = (x, y) => x < 0 || y < 0 || x + SOUL_SIZE > S.width || y + SOUL_SIZE > S.grid.length
        || P.solidAt(Math.floor(x + SOUL_SIZE / 2), Math.floor(y + SOUL_SIZE / 2));
      if (hit(nx, s.y)) { s.vx = -s.vx; nx = s.x; }
      if (hit(nx, ny)) { s.vy = -s.vy; ny = s.y; }
      s.x = nx;
      s.y = ny;
      for (const c of S.critters) if (!c.corrupt && !c.gone && overlaps(s, c, c.w, c.h)) corrupt(c);
      for (const m of S.mobs) if (!m.corrupt && !m.gone && overlaps(s, m, MOB_W, MOB_H)) corrupt(m);
    }
    for (const m of [...S.critters, ...S.mobs]) {
      if (!m.corrupt) continue;
      if (m.lastX !== undefined) {
        const extra = (m.x - m.lastX) * CORRUPT_BOOST;
        const w = m.w || MOB_W;
        const col = Math.floor(extra > 0 ? m.x + w + extra : m.x + extra);
        if (extra && !P.solidAt(col, Math.floor(m.y + (m.h || MOB_H) - 0.1))) m.x += extra;
      }
      m.lastX = m.x;
    }
  };
  const corrupt = (m) => {
    m.corrupt = true;
    m.lastX = m.x;
    m.awake = true;
    P.sparkle(m.x + 0.4, m.y + 0.4, ["#8a2aff", "#d08aff", "#2a0a40"]);
  };

  // drawn under the mobs: the purple glow of corruption, then the souls
  const drawSift = () => {
    const pulse = 0.35 + 0.2 * Math.sin(S.time * 6);
    for (const m of [...S.critters, ...S.mobs]) {
      if (!m.corrupt || m.gone) continue;
      const w = m.w || MOB_W, h = m.h || MOB_H;
      ctx.fillStyle = `rgba(138, 42, 255, ${pulse.toFixed(2)})`;
      ctx.fillRect((m.x - 0.15 - S.camX) * TS, (m.y - 0.15) * TS, (w + 0.3) * TS, (h + 0.3) * TS);
    }
    for (const s of S.souls || []) {
      Art.drawSprite(ctx, SOUL, (s.x - 0.2 - S.camX) * TS, (s.y - 0.2) * TS, TS, TS);
    }
  };

  return { startSift, leaveSift, takeSouls, updateSift, drawSift };
};
