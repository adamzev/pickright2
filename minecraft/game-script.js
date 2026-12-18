// Block Dash rules inside Minecraft: copied into the add-on as scripts/main.js
// by minecraft/build.js, which fills in CONFIG for the blocks it made.
//
// Only for players inside a Block Dash level (the tick function tags them
// bd_in). To come back at a save point, this tags you bd_dead and the tick
// function does the rest.
import { world, system } from "@minecraft/server";

const CONFIG = /*CONFIG*/ {};

const lastKick = new Map(); // player id → tick of their last slime bounce
let now = 0;

// Throw a player straight up, keeping how fast they move sideways.
const kick = (p, vy) => {
  const v = p.getVelocity();
  try {
    p.applyKnockback({ x: v.x, z: v.z }, vy);
  } catch (e) {
    try { p.applyKnockback(0, 0, 0, vy); } catch (e2) { /* can't bounce */ }
  }
};

const out = (p, kind) => {
  const at = p.location;
  p.addTag("bd_dead");
  p.setDynamicProperty("bd_tiny", undefined); // dying in the Tiny arena puts you back in the level
  if (kind === "boom") {
    try { p.dimension.spawnParticle("minecraft:huge_explosion_emitter", at); } catch (e) { /* no effect */ }
    try { p.dimension.playSound("random.explode", at); } catch (e) { /* quiet */ }
  } else {
    try { p.playSound("game.player.hurt"); } catch (e) { /* quiet */ }
  }
};

// a door is a column of blocks (2 tall, the level's depth): open all of it
const openDoor = (block, p) => {
  const id = block.typeId;
  const seen = new Set();
  const todo = [block.location];
  let n = 0;
  while (todo.length && n < 200) {
    const l = todo.pop();
    const k = `${l.x},${l.y},${l.z}`;
    if (seen.has(k)) continue;
    seen.add(k);
    const b = p.dimension.getBlock(l);
    if (!b || b.typeId !== id) continue;
    b.setType("minecraft:air");
    n++;
    for (const [dy, dz] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) todo.push({ x: l.x, y: l.y + dy, z: l.z + dz });
  }
  try { p.dimension.playSound("random.door_open", block.location); } catch (e) { /* quiet */ }
};

// ---- the Mysterious potion and the Tiny arena ----
// A level's marker (where it was built from), looked up once a second.
const markers = new Map();
const baseOf = (tag, dim) => {
  const m = markers.get(tag);
  if (m && now - m.t < 20) return m.at;
  const e = dim.getEntities({ type: "minecraft:armor_stand", tags: [tag] })[0];
  const at = e && { x: Math.floor(e.location.x), y: Math.floor(e.location.y), z: Math.floor(e.location.z) };
  markers.set(tag, { at, t: now });
  return at;
};
const go = (p, base, [x, y, z]) => {
  const to = { x: base.x + x, y: base.y + y, z: base.z + z };
  p.teleport(to, { facingLocation: { x: to.x + 10, y: to.y, z: to.z } });
};
const sparkle = (p) => {
  try { p.dimension.spawnParticle("minecraft:totem_particle", p.location); } catch (e) { /* no effect */ }
};

const tinyStep = (p) => {
  const l = p.location;
  const inTiny = p.getDynamicProperty("bd_tiny");
  for (const L of CONFIG.levels) {
    const base = baseOf(L.tag, p.dimension);
    if (!base) continue;
    const rz = l.z - base.z;
    if (inTiny === L.tag) {
      // reached the Grow potion curtain: big again, back in the level
      if (rz >= L.z[0] && rz < L.z[1] && l.x - base.x >= L.growX) {
        const back = JSON.parse(p.getDynamicProperty("bd_back") || "null");
        p.setDynamicProperty("bd_tiny", undefined);
        if (back) go(p, base, back);
        p.onScreenDisplay.setTitle("🧪 Big again!");
        sparkle(p);
      }
      return true;
    }
    if (inTiny || rz < L.depth[0] || rz >= L.depth[1]) continue;
    // run near a Mysterious potion and you drink it
    const i = L.potions.findIndex(([px, py]) =>
      Math.abs(l.x - (base.x + px)) < 1.6 && Math.abs(l.y + 0.9 - (base.y + py)) < 1.6);
    if (i < 0) continue;
    p.setDynamicProperty("bd_tiny", L.tag);
    p.setDynamicProperty("bd_back", JSON.stringify(L.lands[i]));
    go(p, base, L.start);
    p.onScreenDisplay.setTitle("🧪 You're TINY!", { subtitle: "Find the way through to the Grow potion" });
    try { p.playSound("random.drink"); } catch (e) { /* quiet */ }
    sparkle(p);
    return true;
  }
  return false;
};

const keysOf = (p) => p.getDynamicProperty("bd_keys") || 0;

const step = (p) => {
  const d = p.dimension;
  const l = p.location;
  const x0 = Math.floor(l.x - 0.3), x1 = Math.floor(l.x + 0.3);
  const z0 = Math.floor(l.z - 0.3), z1 = Math.floor(l.z + 0.3);
  const below = Math.floor(l.y - 0.05);
  const y1 = Math.floor(l.y + 1.75);

  if (CONFIG.levels.length && tinyStep(p)) return;

  // what you touch: from the block under your feet to the one at your head
  for (let y = below; y <= y1; y++) for (let x = x0; x <= x1; x++) for (let z = z0; z <= z1; z++) {
    const b = d.getBlock({ x, y, z });
    if (!b) continue;
    const kind = CONFIG.hazards[b.typeId];
    if (kind) { out(p, kind); return; }
    if (CONFIG.keys.includes(b.typeId)) {
      b.setType("minecraft:air");
      p.setDynamicProperty("bd_keys", keysOf(p) + 1);
      p.onScreenDisplay.setActionBar(`🔑 ${keysOf(p)}`);
      try { p.playSound("random.orb"); } catch (e) { /* quiet */ }
    }
  }

  // slime throws you up the same height every time, like in the game
  if (p.getVelocity().y <= 0.01 && now - (lastKick.get(p.id) || -99) > 4) {
    for (let x = x0; x <= x1; x++) for (let z = z0; z <= z1; z++) {
      const b = d.getBlock({ x, y: below, z });
      const vy = b && CONFIG.slime[b.typeId];
      if (vy) { kick(p, vy); lastKick.set(p.id, now); return; }
    }
  }

  // doors open as you reach them (the level runs along +x)
  const fz = Math.floor(l.z);
  for (let x = Math.floor(l.x) - 4; x <= Math.floor(l.x) + 4; x++) {
    for (const y of [Math.floor(l.y), Math.floor(l.y) + 1]) {
      const b = d.getBlock({ x, y, z: fz });
      const door = b && CONFIG.doors[b.typeId];
      if (!door) continue;
      const gap = x >= l.x + 0.3 ? x - (l.x + 0.3) : (l.x - 0.3) - (x + 1);
      if (gap > door.reach) continue;
      if (door.locked) {
        if (keysOf(p) < 1) { p.onScreenDisplay.setActionBar("This door is locked. Find a 🔑 key!"); continue; }
        p.setDynamicProperty("bd_keys", keysOf(p) - 1);
      }
      openDoor(b, p);
    }
  }
};

system.runInterval(() => {
  now++;
  for (const p of world.getAllPlayers()) {
    if (!p.hasTag("bd_in") || p.hasTag("bd_dead")) continue;
    try { step(p); } catch (e) { /* a block in an unloaded spot: try again next tick */ }
  }
}, 1);
