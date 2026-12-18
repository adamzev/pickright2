// Block Dash → Minecraft Bedrock add-on.
//
//   npm run minecraft                  build from the levels in minecraft/levels/
//   npm run minecraft -- my-level.json build from these level files instead
//   npm run minecraft -- --depth 7     make the 3D levels 7 blocks deep
//   npm run minecraft -- --no-install  only make the .mcaddon file
//
// Every Block Dash block a level uses becomes a Minecraft block called
// blockdash:<name> (blockdash:ice, blockdash:brittle_ice...). Each level becomes
// a function: in a world with cheats on, stand where it should go and type
//   /function blockdash/<level name>
//
// What it uses (see minecraft/README.md):
//   settings.json   depth, mobs (TNT Soldier → creeper), vanilla block swaps
//   models/         Blockbench models: <block>.geo.json and <block>.png
//   art.json        his Art Studio "Download art" file. If it isn't here, the
//                   newest blockdash-art*.json in Downloads is used instead.
"use strict";

const fs = require("fs");
const path = require("path");
const os = require("os");
const zlib = require("zlib");
const crypto = require("crypto");
const { JSDOM } = require("jsdom");
const softcanvas = require("./softcanvas");

const HERE = __dirname;
const ROOT = path.join(HERE, "..");
const OUT = path.join(HERE, "out");
const NS = "blockdash";

// ---------- command line ----------
const args = process.argv.slice(2);
const flag = (n) => { const i = args.indexOf(n); if (i < 0) return null; args.splice(i, 1); return true; };
const opt = (n) => { const i = args.indexOf(n); if (i < 0) return null; const v = args[i + 1]; args.splice(i, 2); return v; };
const settings = JSON.parse(fs.readFileSync(path.join(HERE, "settings.json"), "utf8"));
const DEPTH = Math.max(1, Math.min(32, parseInt(opt("--depth") || settings.depth || 5, 10)));
const artArg = opt("--art");
const noInstall = flag("--no-install");
const levelFiles = args.length ? args : (fs.existsSync(path.join(HERE, "levels"))
  ? fs.readdirSync(path.join(HERE, "levels")).filter((f) => f.endsWith(".json")).map((f) => path.join(HERE, "levels", f))
  : []);
if (!levelFiles.length) {
  console.log("No levels. In Block Dash press ⬇ File on a level, then put the .json in minecraft/levels/");
  process.exit(1);
}

// ---------- the game's blocks ----------
const gameSrc = fs.readFileSync(path.join(ROOT, "docs/blockdash.js"), "utf8");
const tStart = gameSrc.indexOf("const TILES = {");
const TILES = Function("return " + gameSrc.slice(tStart + 14, gameSrc.indexOf("\n  };", tStart) + 4))();
// critters walk around in the game: in Minecraft they're statues until they can move
const CRITTER_NAMES = ["Slime mob", "Skeleton", "TNT Soldier", "Sleepy cat", "Cat", "Giant vacuum cleaner", "Grey villager"];

// ---------- art: what he sees in his game ----------
// Placeholder art ← the game's art pack ← his own browser drawings (newest wins).
const findArt = () => {
  if (artArg) return artArg;
  const local = path.join(HERE, "art.json");
  if (fs.existsSync(local)) return local;
  const dl = path.join(os.homedir(), "Downloads");
  if (!fs.existsSync(dl)) return null;
  const found = fs.readdirSync(dl).filter((f) => /^blockdash-art.*\.json$/i.test(f))
    .map((f) => path.join(dl, f)).sort((a, b) => fs.statSync(b).mtimeMs - fs.statSync(a).mtimeMs);
  return found[0] || null;
};
const artFile = findArt();
const myArt = artFile ? JSON.parse(fs.readFileSync(artFile, "utf8")) : {};
const dom = new JSDOM("<!DOCTYPE html><body></body>", { url: "http://localhost/", runScripts: "outside-only" });
softcanvas.install(dom.window);
dom.window.localStorage.setItem("blockdash_art_v1", JSON.stringify(myArt));
for (const f of ["docs/blockdash-artpack.js", "docs/blockdash-art.js"]) {
  dom.window.eval(fs.readFileSync(path.join(ROOT, f), "utf8"));
}
const Art = dom.window.BDArt;
const pixelsOf = (ch) => {
  try { return Art.getPixels(ch); } catch (e) { return null; }
};

// ---------- levels ----------
const levels = [];
for (const f of levelFiles) {
  const data = JSON.parse(fs.readFileSync(f, "utf8"));
  for (const l of Array.isArray(data) ? data : [data]) if (l && Array.isArray(l.rows)) levels.push(l);
}

const slug = (s) => String(s).toLowerCase().normalize("NFKD").replace(/[^a-z0-9]+/g, "_").replace(/^_+|_+$/g, "") || "x";

// What a level square turns into: null (nothing), { start }, { mob }, or a block.
const blocks = new Map(); // char → { id, name, solid, texture, vanilla }
const usedIds = new Set();
const tileInfo = (ch) => {
  let t = TILES[ch];
  const art = myArt[ch];
  if (!t && art && art.name) t = { ...(TILES[art.base] || {}), name: art.name }; // his own Art Studio blocks
  return t;
};
// Touch these and you're out, like in the game (blockdash-play-physics.js):
// "boom" blows up (TNT), "die" pokes or burns you.
const BOOM = ["t", "T", "8", "h", "1", "2", "3", "4", "5", "6", "7"];
const DIE = ["A", "Ȇ", "ȉ", "Ǎ", "F", "ȅ", "L", "U", "D"]; // spike, cactus, ice crystal, harmful void, fire, magma, lava ×3
const FLOOR = ["ȅ"]; // magma sits in the floor, so it fills the depth like a solid block
const thing = (ch) => {
  if (!ch || ch === ".") return null;
  const t = tileInfo(ch);
  if (!t) return null;
  if (ch === "P") return { start: true };
  if (t.hidden) return null;
  if (settings.mobs && settings.mobs[t.name]) return { mob: settings.mobs[t.name] };
  if (!blocks.has(ch)) {
    // hidden TNT disguised as an item looks like the item, but blows up
    const look = t.over ? tileInfo(t.over) : t;
    const name = t.over ? `${look.name} (hidden TNT)` : t.name;
    let id = slug(t.over ? `${look.name} trap` : t.name);
    while (usedIds.has(id)) id += "_" + ch.charCodeAt(0).toString(16);
    usedIds.add(id);
    let vanilla = !t.over && settings.vanilla && settings.vanilla[t.name];
    if (vanilla && !vanilla.includes(":")) vanilla = "minecraft:" + vanilla;
    const solid = !!look.solid;
    // water and lava would spill sideways from one spot, so they fill the depth too
    const fullDepth = solid || FLOOR.includes(ch) || /:(water|lava)$/.test(vanilla || "");
    const hazard = BOOM.includes(ch) ? "boom" : DIE.includes(ch) ? "die" : null;
    blocks.set(ch, {
      ch, art: t.over || ch, id, name, solid, fullDepth, door: !!t.door, vanilla, hazard,
      invisible: ch === "h", // plain hidden TNT can't be seen in the game either
    });
  }
  return { block: blocks.get(ch) };
};

// the same "random" every build, so a level doesn't reshuffle each time
const rnd = (...k) => {
  const h = crypto.createHash("md5").update(k.join("|")).digest();
  return h.readUInt32LE(0) / 4294967296;
};

const blockName = (b) => b.vanilla || `${NS}:${b.id}`;

// Block Dash physics, copied with Minecraft effects while you're in a level.
// The game: you run 7.5 blocks a second and jump about 2.5 blocks high.
// Minecraft: you walk 4.3 a second (Speed IV makes it 7.8) and jump 1.25
// blocks (Jump Boost II makes it about 2.5).
// Fire resistance: lava and fire get you through the hazard check instead
// (straight back to your save point, like the game), not by slowly burning.
const PHYSICS = [["speed", 3], ["jump_boost", 1], ["fire_resistance", 0]];
const PIT = -3; // fall this far below the level and you're out, like falling off the screen

// Giant pixels for the Tiny arena: one plain block per colour of his art.
const pxBlocks = new Map(); // "#rrggbb" → block id
const pxBlock = (hex) => {
  if (!pxBlocks.has(hex)) pxBlocks.set(hex, `px_${hex.slice(1)}`);
  return `${NS}:${pxBlocks.get(hex)}`;
};
const darker = (hex) => { // a crack is dark inside, as in the game
  const n = parseInt(hex.slice(1), 16);
  const f = (v) => Math.round(v * 0.35).toString(16).padStart(2, "0");
  return "#" + f(n >> 16) + f((n >> 8) & 255) + f(n & 255);
};
const carved = (mask, px, py) => !!mask && (parseInt(mask.substr(py * 4, 4), 16) >> (15 - px)) & 1;
const PX = 16; // in the Tiny arena each pixel of a block's picture is one square
const GROW_FROM_END = 6; // the Grow potion curtain stands this many squares before the far end
const POTION = "Ȍ", GROW_POTION = "ȍ";

// Everything is placed relative to an invisible marker left where you stood
// (a tagged armor stand). The level starts 2 blocks in front of it, and its
// Tiny arena (if it has one) is built just behind it.
const makeFunctions = (lvl, saveBase) => {
  const rows = lvl.rows.map((r) => [...r]);
  const H = rows.length, W = Math.max(...rows.map((r) => r.length));
  const mid = Math.floor(DEPTH / 2);
  const cmds = [];
  const mobs = [];
  const saves = [], ends = [], potions = [];
  const X = (c) => 2 + c;

  // fill is limited to 32768 blocks at a time, so big boxes go in slices
  const fillBox = (x1, y1, z1, x2, y2, z2, block) => {
    const per = Math.max(1, Math.floor(32768 / ((y2 - y1 + 1) * (z2 - z1 + 1))));
    for (let x = x1; x <= x2; x += per) {
      cmds.push(`fill ~${x} ~${y1} ~${z1} ~${Math.min(x2, x + per - 1)} ~${y2} ~${z2} ${block}`);
    }
  };

  // An area: a grid of cells, each null or { name, full } (fills the depth),
  // { name, z } (one spot) or { name, back } (the wall behind). Same-block
  // rectangles go in one fill, so the giant arena doesn't need 50,000 commands.
  const area = (cells, w, h, z0) => {
    const Y = (r) => h - 1 - r;
    const xA = 1, xB = w + 2;
    fillBox(xA, PIT, z0 - 1, xB, h - 1, z0 + DEPTH + 1, "air"); // empty it, with a pit below
    const BAR = "barrier"; // invisible walls all round, so you can't walk off the sides
    fillBox(xA, PIT - 1, z0 - 1, xB, PIT - 1, z0 + DEPTH + 1, BAR);
    fillBox(xA, h, z0 - 1, xB, h, z0 + DEPTH + 1, BAR);
    fillBox(xA, PIT, z0 - 1, xB, h - 1, z0 - 1, BAR);
    fillBox(xA, PIT, z0 + DEPTH, xB, h - 1, z0 + DEPTH + 1, BAR); // the back wall replaces some
    fillBox(xA, PIT, z0, xA, h - 1, z0 + DEPTH - 1, BAR);
    fillBox(xB, PIT, z0, xB, h - 1, z0 + DEPTH - 1, BAR);
    const layers = [["full", z0, z0 + DEPTH - 1], ["back", z0 + DEPTH, z0 + DEPTH]];
    for (const [kind, za, zb] of layers) {
      let open = new Map(); // "c1,c2,name" → [rowStart, rowEnd]
      const close = (key, [r1, r2]) => {
        const [c1, c2, name] = key.split("|");
        cmds.push(`fill ~${X(+c1)} ~${Y(r2)} ~${za} ~${X(+c2)} ~${Y(r1)} ~${zb} ${name}`);
      };
      const maxRows = (c1, c2) => Math.max(1, Math.floor(32768 / ((c2 - c1 + 1) * (zb - za + 1))));
      for (let r = 0; r <= h; r++) {
        const next = new Map();
        for (let c = 0; r < h && c < w;) {
          const it = cells[r][c];
          if (!it || !it[kind]) { c++; continue; }
          let e = c;
          while (e + 1 < w && cells[r][e + 1] && cells[r][e + 1][kind] && cells[r][e + 1].name === it.name) e++;
          const key = `${c}|${e}|${it.name}`;
          const was = open.get(key);
          if (was && was[1] - was[0] + 1 < maxRows(c, e)) { next.set(key, [was[0], r]); open.delete(key); }
          else next.set(key, [r, r]);
          c = e + 1;
        }
        for (const [key, span] of open) close(key, span);
        open = next;
      }
    }
    for (let r = 0; r < h; r++) for (let c = 0; c < w; c++) {
      const it = cells[r][c];
      if (it && it.z !== undefined) cmds.push(`setblock ~${X(c)} ~${Y(r)} ~${z0 + it.z} ${it.name}`);
    }
    return { xA, xB, h, z0 };
  };

  // ---- the level ----
  const Y = (r) => H - 1 - r;
  let start = [X(0), Y(H - 2), mid];
  const cells = rows.map((row, r) => Array.from({ length: W }, (_, c) => {
    const ch = row[c] || ".";
    const it = thing(ch);
    if (!it) return null;
    if (it.start) { start = [X(c), Y(r), mid]; return null; }
    const z = Math.floor(rnd(lvl.name, r, c) * DEPTH);
    if (it.mob) { mobs.push(`summon ${it.mob} ~${X(c)} ~${Y(r)} ~${z}`); return null; }
    if (ch === "C") saves.push([X(c), Y(r)]);
    if (ch === "E") ends.push([X(c), Y(r)]);
    if (ch === POTION) potions.push([c, r]);
    const name = blockName(it.block);
    return it.block.fullDepth ? { name, full: true } : { name, z };
  }));
  // doors are two blocks tall
  for (let r = 1; r < H; r++) for (let c = 0; c < W; c++) {
    const it = thing(rows[r][c]);
    if (it && it.block && it.block.door && !cells[r - 1][c]) cells[r - 1][c] = { name: blockName(it.block), full: true };
  }
  // the background layer, just behind the level (the barrier is behind it)
  const back = Array.isArray(lvl.back) ? lvl.back.map((r) => [...r]) : [];
  for (let r = 0; r < Math.min(H, back.length); r++) for (let c = 0; c < W; c++) {
    const it = thing(back[r][c]);
    if (!it || !it.block) continue;
    const name = blockName(it.block);
    if (!cells[r][c]) cells[r][c] = { name, back: true };
    else if (cells[r][c].z !== undefined) cells[r][c] = { ...cells[r][c], back: true, backName: name };
  }
  // a sprite and a background block in the same square: the sprite's spot, then the wall
  for (let r = 0; r < H; r++) for (let c = 0; c < W; c++) {
    const it = cells[r][c];
    if (it && it.backName) {
      cmds.push(`setblock ~${X(c)} ~${Y(r)} ~${DEPTH} ${it.backName}`);
      cells[r][c] = { name: it.name, z: it.z };
    }
  }
  const areas = [area(cells, W, H, 0)];

  // ---- the Tiny arena: every pixel of a block's picture is one block ----
  let tiny = null;
  const solidAt = (r, c) => { const it = thing((rows[r] || [])[c]); return !!(it && it.block && it.block.solid); };
  if (potions.length && Array.isArray(lvl.tiny) && lvl.tiny.length) {
    const tb = lvl.tiny.map((r) => [...r]);
    const bh = tb.length, bw = Math.max(...tb.map((r) => r.length));
    const tw = bw * PX, th = bh * PX;
    const z0 = DEPTH + 4;
    const pix = Array.from({ length: th }, () => Array(tw).fill(null));
    const cracks = lvl.tinyCracks || {};
    let tstart = null;
    for (let by = 0; by < bh; by++) for (let bx = 0; bx < bw; bx++) {
      const ch = tb[by][bx] || ".";
      if (ch === "P") { tstart = [bx * PX + PX / 2, (by + 1) * PX - 1]; continue; }
      const t = tileInfo(ch);
      if (ch === "." || !t) continue;
      const p = pixelsOf(ch);
      const px = p && p.w === PX && p.h === PX ? p.px : null;
      const mask = cracks[bx + "," + by];
      for (let py = 0; py < PX; py++) for (let qx = 0; qx < PX; qx++) {
        const c = px ? px[py * PX + qx] : (t.solid ? "#7a7a86" : null);
        if (!c) continue;
        const cell = carved(mask, qx, py)
          ? { name: pxBlock(darker(c)), back: true } // a crack: you can go in, and it's dark inside
          : t.solid ? { name: pxBlock(c), full: true } : { name: pxBlock(c), back: true };
        pix[by * PX + py][bx * PX + qx] = cell;
      }
    }
    // mini blocks: ordinary blocks, one pixel each, so they're your size in here
    for (const [k, ch] of Object.entries(lvl.tinyMinis || {})) {
      const [x, y] = String(k).split(",").map(Number);
      const it = thing(ch);
      if (!pix[y] || x < 0 || x >= tw || !it || !it.block) continue;
      const name = blockName(it.block);
      pix[y][x] = it.block.fullDepth ? { name, full: true } : { name, z: Math.floor(rnd(lvl.name, "mini", k) * DEPTH) };
    }
    const dia = thing("d");
    for (const k of lvl.tinyGems || []) {
      const [x, y] = String(k).split(",").map(Number);
      if (pix[y] && x >= 0 && x < tw && !(pix[y][x] && pix[y][x].full)) {
        pix[y][x] = { name: blockName(dia.block), z: Math.floor(rnd(lvl.name, "gem", k) * DEPTH) };
      }
    }
    // the Grow potion: a curtain across the far end, so you can't miss it
    const gx = tw - GROW_FROM_END;
    const grow = thing(GROW_POTION);
    for (let y = 0; y < th; y++) if (!(pix[y][gx] && pix[y][gx].full)) pix[y][gx] = { name: blockName(grow.block), z: mid };
    if (!tstart) {
      for (let y = 0; y < th - 1 && !tstart; y++) {
        if (!(pix[y][2] && pix[y][2].full) && pix[y + 1][2] && pix[y + 1][2].full) tstart = [2, y];
      }
      if (!tstart) tstart = [2, 0];
    }
    areas.push(area(pix, tw, th, z0));
    // where you come back out: as far along as you got (16 squares in there
    // is one block out here), on the free spot nearest the row you drank at
    const landing = (x, nearY) => {
      let best = null;
      for (let y = 0; y < H - 1; y++) {
        if (solidAt(y, x) || !solidAt(y + 1, x) || (y > 0 && solidAt(y - 1, x))) continue;
        if (best === null || Math.abs(y - nearY) < Math.abs(best - nearY)) best = y;
      }
      return best;
    };
    const lands = potions.map(([pc, pr]) => {
      let x = Math.min(W - 2, pc + 1 + Math.floor(gx / PX));
      let y = landing(x, pr);
      while (y === null && x > pc + 1) y = landing(--x, pr);
      if (y === null) { x = pc + 1; y = pr; }
      return [X(x) + 0.5, Y(y), mid + 0.5];
    });
    tiny = {
      start: [X(tstart[0]) + 0.5, th - 1 - tstart[1], z0 + mid + 0.5],
      growX: X(gx),
      z: [z0, z0 + DEPTH],
      potions: potions.map(([c, r]) => [X(c) + 0.5, Y(r) + 0.5]),
      lands,
      depth: [0, DEPTH],
    };
  }

  cmds.push(...mobs);
  cmds.push(`scoreboard objectives add bd_save dummy`);
  cmds.push(`scoreboard players set @a bd_save 0`);
  cmds.push(`tp @p ~${start[0]} ~${start[1]} ~${start[2]} facing ~${start[0] + 10} ~${start[1]} ~${start[2]}`);

  // Every tick, for this level (run by blockdash/tick):
  const tag = `bd_${slug(lvl.name)}`;
  const at = `execute at @e[type=armor_stand,tag=${tag}]`;
  const home = `at @e[type=armor_stand,tag=${tag}]`;
  const column = ([x, y]) => `@a[x=~${x},y=~${y},z=~0,dx=0,dy=1,dz=${DEPTH - 1}]`;
  const tick = [`# ${lvl.name}`];
  for (const a of areas) {
    const inside = `@a[x=~${X(0)},y=~0,z=~${a.z0},dx=${a.xB - a.xA - 2},dy=${a.h - 1},dz=${DEPTH - 1}]`;
    tick.push(`${at} as ${inside} run tag @s add bd_in`);
    for (const [fx, amp] of PHYSICS) tick.push(`${at} as ${inside} run effect @s ${fx} 1 ${amp} true`);
  }
  // touch a save point and that's where you come back after falling or dying
  saves.forEach((s, i) => tick.push(`${at} as ${column(s)} run scoreboard players set @s bd_save ${saveBase + i + 1}`));
  for (const a of areas) {
    // falling into the pit, or tagged bd_dead by a hazard (blockdash/main.js)
    const pit = (extra) => `@a[x=~${a.xA},y=~${PIT},z=~${a.z0},dx=${a.xB - a.xA},dy=0,dz=${DEPTH - 1}${extra || ""}]`;
    const dead = (extra) => `@a[x=~${a.xA},y=~${PIT},z=~${a.z0},dx=${a.xB - a.xA},dy=${a.h - 1 - PIT},dz=${DEPTH - 1},tag=bd_dead${extra || ""}]`;
    for (const box of [pit, dead]) {
      saves.forEach(([x, y], i) => tick.push(
        `${at} as ${box(`,scores={bd_save=${saveBase + i + 1}}`)} ${home} run tp @s ~${x} ~${y} ~${mid}`));
      tick.push(`${at} as ${box()} ${home} run tp @s ~${start[0]} ~${start[1]} ~${start[2]}`);
    }
  }
  // reach the End: you win, and step out beside the level
  for (const e of ends) {
    tick.push(`${at} as ${column(e)} run title @s title §bYou win!`);
    tick.push(`${at} as ${column(e)} ${home} run tp @s ~0 ~0 ~-3`);
  }
  const far = areas[areas.length - 1];
  const xMax = Math.max(...areas.map((a) => a.xB)), yMax = Math.max(...areas.map((a) => a.h));
  return {
    cmds, tick, tag, W, H, tiny,
    span: `~1 ~${PIT - 1} ~-1 ~${xMax} ~${yMax} ~${far.z0 + DEPTH + 1}`,
  };
};

// ---------- files ----------
const files = new Map(); // "BP/..." or "RP/..." → Buffer
const put = (p, data) => files.set(p, Buffer.isBuffer(data) ? data : Buffer.from(
  typeof data === "string" ? data : JSON.stringify(data, null, 2) + "\n"));

const crcTable = Array.from({ length: 256 }, (_, n) => {
  let c = n;
  for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
  return c >>> 0;
});
const crc32 = (buf) => {
  let c = 0xffffffff;
  for (const b of buf) c = crcTable[(c ^ b) & 0xff] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
};
const png = (w, h, px) => {
  const raw = Buffer.alloc((w * 4 + 1) * h);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const p = px[y * w + x], o = y * (w * 4 + 1) + 1 + x * 4;
    if (!p) continue;
    raw[o] = parseInt(p.slice(1, 3), 16); raw[o + 1] = parseInt(p.slice(3, 5), 16);
    raw[o + 2] = parseInt(p.slice(5, 7), 16); raw[o + 3] = 255;
  }
  const chunk = (type, data) => {
    const len = Buffer.alloc(4); len.writeUInt32BE(data.length);
    const td = Buffer.concat([Buffer.from(type), data]);
    const crc = Buffer.alloc(4); crc.writeUInt32BE(crc32(td));
    return Buffer.concat([len, td, crc]);
  };
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(w, 0); ihdr.writeUInt32BE(h, 4); ihdr[8] = 8; ihdr[9] = 6;
  return Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), chunk("IHDR", ihdr),
    chunk("IDAT", zlib.deflateSync(raw)), chunk("IEND", Buffer.alloc(0))]);
};
const bigger = (p, k) => { // pixel art scaled up k times, for the pack icon
  const px = [];
  for (let y = 0; y < p.h * k; y++) for (let x = 0; x < p.w * k; x++) px.push(p.px[Math.floor(y / k) * p.w + Math.floor(x / k)]);
  return { w: p.w * k, h: p.h * k, px };
};
const zip = (entries) => { // a plain (stored) .zip, which is all a .mcaddon is
  const parts = [], central = [];
  let off = 0;
  for (const [name, data] of entries) {
    const nm = Buffer.from(name), crc = crc32(data);
    const h = Buffer.alloc(30);
    h.writeUInt32LE(0x04034b50, 0); h.writeUInt16LE(20, 4); h.writeUInt32LE(crc, 14);
    h.writeUInt32LE(data.length, 18); h.writeUInt32LE(data.length, 22); h.writeUInt16LE(nm.length, 26);
    parts.push(h, nm, data);
    const c = Buffer.alloc(46);
    c.writeUInt32LE(0x02014b50, 0); c.writeUInt16LE(20, 4); c.writeUInt16LE(20, 6); c.writeUInt32LE(crc, 16);
    c.writeUInt32LE(data.length, 20); c.writeUInt32LE(data.length, 24); c.writeUInt16LE(nm.length, 28);
    c.writeUInt32LE(off, 42);
    central.push(c, nm);
    off += 30 + nm.length + data.length;
  }
  const cd = Buffer.concat(central), end = Buffer.alloc(22);
  end.writeUInt32LE(0x06054b50, 0); end.writeUInt16LE(entries.length, 8); end.writeUInt16LE(entries.length, 10);
  end.writeUInt32LE(cd.length, 12); end.writeUInt32LE(off, 16);
  return Buffer.concat([...parts, cd, end]);
};

// pack ids stay the same forever, so Minecraft sees a new build as an update
const idsFile = path.join(HERE, "pack-ids.json");
const ids = fs.existsSync(idsFile) ? JSON.parse(fs.readFileSync(idsFile, "utf8")) : {
  bp: crypto.randomUUID(), bpData: crypto.randomUUID(), rp: crypto.randomUUID(), rpRes: crypto.randomUUID(), build: 0,
};
ids.build++;
ids.script = ids.script || crypto.randomUUID();
fs.writeFileSync(idsFile, JSON.stringify(ids, null, 2) + "\n");
const version = [1, 0, ids.build];
const ENGINE = [1, 21, 90]; // the first Minecraft with @minecraft/server 2.0 scripts

// ---------- build ----------
const ticks = [];
const scriptLevels = []; // what the rules script needs to know about each level
const levelInfo = levels.map((lvl, i) => {
  const name = slug(lvl.name);
  const { cmds, tick, tag, W, H, span, tiny } = makeFunctions(lvl, (i + 1) * 1000);
  ticks.push(...tick);
  if (tiny) scriptLevels.push({ tag, ...tiny });
  const marker = `@e[type=armor_stand,tag=${tag}]`;
  // The marker stays (invisible) so the level's physics know where it is.
  // Building it again somewhere else moves it there.
  // Far parts of a long level may not be loaded yet, so load them first.
  put(`BP/functions/${NS}/${name}.mcfunction`, [
    `# ${lvl.name} — ${W} long, ${H} tall, ${DEPTH} deep`,
    `kill ${marker}`,
    `summon armor_stand ~ ~ ~`,
    `tag @e[type=armor_stand,r=1,c=1,tag=!bd_level] add ${tag}`,
    `tag ${marker} add bd_level`,
    `effect ${marker} invisibility infinite 0 true`,
    `tickingarea remove bd_load`,
    `tickingarea add ${span} bd_load`,
    `schedule on_area_loaded add ${span} ${NS}/${name}_go`,
    `say Building "${lvl.name}"...`,
  ].join("\n") + "\n");
  const parts = [];
  for (let k = 0; k < cmds.length; k += 5000) parts.push(cmds.slice(k, k + 5000));
  put(`BP/functions/${NS}/${name}_go.mcfunction`, [
    // a function file can hold 10,000 commands, so a big build comes in parts
    ...parts.map((_, k) => `execute as ${marker} at @s run function ${NS}/${name}_blocks${k + 1}`),
    `tickingarea remove bd_load`,
  ].join("\n") + "\n");
  parts.forEach((p, k) => put(`BP/functions/${NS}/${name}_blocks${k + 1}.mcfunction`, p.join("\n") + "\n"));
  return { name: lvl.name, fn: `${NS}/${name}`, W, H, commands: cmds.length };
});
put(`BP/functions/${NS}/tick.mcfunction`,
  ["tag @a remove bd_in", ...ticks, "tag @a remove bd_dead"].join("\n") + "\n");
put("BP/functions/tick.json", { values: [`${NS}/tick`] });

const modelsDir = path.join(HERE, "models");
const terrain = {};
const lang = [`pack.name=Block Dash`, `pack.description=Block Dash levels in 3D`];
const report = [];
for (const b of blocks.values()) {
  if (b.vanilla) { report.push(`  ${b.name} → ${b.vanilla}`); continue; }
  const tex = `${NS}_${b.id}`;
  const geoFile = path.join(modelsDir, `${b.id}.geo.json`);
  const pngFile = path.join(modelsDir, `${b.id}.png`);
  let geometry, see = false;
  if (fs.existsSync(geoFile)) { // his Blockbench model
    const geo = JSON.parse(fs.readFileSync(geoFile, "utf8"));
    geometry = geo["minecraft:geometry"][0].description.identifier;
    put(`RP/models/blocks/${b.id}.geo.json`, fs.readFileSync(geoFile));
    see = true;
  } else {
    geometry = b.solid ? "minecraft:geometry.full_block" : "geometry.blockdash_cross";
  }
  if (fs.existsSync(pngFile)) {
    put(`RP/textures/blocks/${tex}.png`, fs.readFileSync(pngFile));
    see = see || !b.solid;
  } else {
    const p = b.invisible ? { w: 16, h: 16, px: Array(256).fill(null) }
      : pixelsOf(b.art) || { w: 16, h: 16, px: Array(256).fill("#ff00ff") };
    put(`RP/textures/blocks/${tex}.png`, png(p.w, p.h, p.px));
    see = see || !b.solid || p.px.some((c) => !c);
  }
  terrain[tex] = { textures: `textures/blocks/${tex}` };
  lang.push(`tile.${NS}:${b.id}.name=${b.name}`);
  const components = {
    "minecraft:geometry": geometry,
    "minecraft:material_instances": { "*": {
      texture: tex,
      render_method: see ? "alpha_test" : "opaque",
      ...(see ? { ambient_occlusion: false, face_dimming: false } : {}),
    } },
    "minecraft:destructible_by_mining": { seconds_to_destroy: 0.5 },
  };
  if (!b.solid) {
    components["minecraft:collision_box"] = false;
    components["minecraft:light_dampening"] = 0;
  } else if (see) {
    components["minecraft:light_dampening"] = 0;
  }
  if (b.invisible) components["minecraft:selection_box"] = false;
  put(`BP/blocks/${b.id}.json`, {
    format_version: "1.21.40",
    "minecraft:block": {
      description: { identifier: `${NS}:${b.id}`, menu_category: { category: "construction" } },
      components,
    },
  });
  report.push(`  ${b.name} → ${NS}:${b.id}${fs.existsSync(geoFile) ? "  (Blockbench model)" : ""}`);
}

for (const [hex, id] of pxBlocks) {
  const tex = `${NS}_${id}`;
  put(`RP/textures/blocks/${tex}.png`, png(16, 16, Array(256).fill(hex)));
  terrain[tex] = { textures: `textures/blocks/${tex}` };
  lang.push(`tile.${NS}:${id}.name=Giant pixel ${hex}`);
  put(`BP/blocks/${id}.json`, {
    format_version: "1.21.40",
    "minecraft:block": {
      description: { identifier: `${NS}:${id}`, menu_category: { category: "none" } },
      components: {
        "minecraft:geometry": "minecraft:geometry.full_block",
        "minecraft:material_instances": { "*": { texture: tex, render_method: "opaque" } },
        "minecraft:destructible_by_mining": { seconds_to_destroy: 0.5 },
      },
    },
  });
}
if (pxBlocks.size) report.push(`  Tiny arena: ${pxBlocks.size} giant pixel colours`);

// the rules script, told which Minecraft blocks do what
const rules = { hazards: {}, slime: {}, doors: {}, keys: [], levels: scriptLevels };
const SLIME_VY = { m: 0.914, 0: 1.25 }; // Minecraft upward speeds for the game's 5 and 9 block bounces
for (const b of blocks.values()) {
  const id = blockName(b);
  if (b.hazard) {
    rules.hazards[id] = b.hazard;
    if (id === "minecraft:lava") rules.hazards["minecraft:flowing_lava"] = b.hazard;
  }
  if (SLIME_VY[b.ch]) rules.slime[id] = SLIME_VY[b.ch];
  if (b.door) rules.doors[id] = { reach: TILES[b.ch].reach, locked: !!TILES[b.ch].locked };
  if (b.ch === "Ɔ") rules.keys.push(id);
}
put("BP/scripts/main.js", fs.readFileSync(path.join(HERE, "game-script.js"), "utf8")
  .replace("/*CONFIG*/ {}", JSON.stringify(rules, null, 2)));

// a "+" of two flat pictures, like a Minecraft flower: for things you walk through
put("RP/models/blocks/blockdash_cross.geo.json", {
  format_version: "1.12.0",
  "minecraft:geometry": [{
    description: { identifier: "geometry.blockdash_cross", texture_width: 16, texture_height: 16 },
    bones: [{ name: "root", pivot: [0, 0, 0], cubes: [
      { origin: [-8, 0, 0], size: [16, 16, 0], uv: {
        north: { uv: [16, 0], uv_size: [-16, 16] }, south: { uv: [0, 0], uv_size: [16, 16] } } },
      { origin: [0, 0, -8], size: [0, 16, 16], uv: {
        east: { uv: [16, 0], uv_size: [-16, 16] }, west: { uv: [0, 0], uv_size: [16, 16] } } },
    ] }],
  }],
});
put("RP/textures/terrain_texture.json", {
  resource_pack_name: "blockdash", texture_name: "atlas.terrain", padding: 8, num_mip_levels: 4, texture_data: terrain,
});
put("RP/texts/en_US.lang", lang.join("\n") + "\n");
put("RP/texts/languages.json", ["en_US"]);
const icon = pixelsOf("Ʒ") || pixelsOf("player");
if (icon) for (const side of ["BP", "RP"]) put(`${side}/pack_icon.png`, png(...Object.values(bigger(icon, 8))));
const desc = `Block Dash levels in 3D (build ${ids.build})`;
put("BP/manifest.json", {
  format_version: 2,
  header: { name: "Block Dash", description: desc, uuid: ids.bp, version, min_engine_version: ENGINE },
  modules: [
    { type: "data", uuid: ids.bpData, version },
    { type: "script", language: "javascript", uuid: ids.script, entry: "scripts/main.js", version },
  ],
  dependencies: [{ uuid: ids.rp, version }, { module_name: "@minecraft/server", version: "2.0.0" }],
});
put("RP/manifest.json", {
  format_version: 2,
  header: { name: "Block Dash", description: desc, uuid: ids.rp, version, min_engine_version: ENGINE },
  modules: [{ type: "resources", uuid: ids.rpRes, version }],
});

// ---------- write it out ----------
// Worlds remember the version of a pack they were given, and a pack with any
// other version counts as missing. So the copy in Minecraft's development
// folders always says 1.0.1 (the version his world has); only the .mcaddon
// file counts up, because Minecraft won't import the same version twice.
const DEV_VERSION = [1, 0, 1];
const devManifest = (data) => {
  const m = JSON.parse(data);
  m.header.version = DEV_VERSION;
  for (const mod of m.modules) mod.version = DEV_VERSION;
  for (const dep of m.dependencies || []) if (dep.uuid) dep.version = DEV_VERSION;
  return JSON.stringify(m, null, 2) + "\n";
};
const writeTree = (prefix, dir, dev) => {
  fs.rmSync(dir, { recursive: true, force: true });
  for (const [p, data] of files) {
    if (!p.startsWith(prefix + "/")) continue;
    const f = path.join(dir, p.slice(prefix.length + 1));
    fs.mkdirSync(path.dirname(f), { recursive: true });
    fs.writeFileSync(f, dev && p.endsWith("/manifest.json") ? devManifest(data) : data);
  }
};
fs.mkdirSync(OUT, { recursive: true });
writeTree("BP", path.join(OUT, "BlockDash_BP"));
writeTree("RP", path.join(OUT, "BlockDash_RP"));
const addon = path.join(OUT, "BlockDash.mcaddon");
fs.writeFileSync(addon, zip([...files].map(([p, d]) => [p.replace(/^BP\//, "BlockDash_BP/").replace(/^RP\//, "BlockDash_RP/"), d])));

console.log(`Art: ${artFile ? artFile : "the game's art (no blockdash-art.json found)"}`);
console.log(`Levels (${DEPTH} deep):`);
for (const l of levelInfo) console.log(`  /function ${l.fn}    ${l.name}, ${l.W}×${l.H}, ${l.commands} commands`);
console.log(`Blocks:\n${report.join("\n")}`);
console.log(`Made ${addon}`);

// Straight into Minecraft's development pack folders: re-enter the world to see changes.
const mojang = [
  path.join(process.env.APPDATA || "", "Minecraft Bedrock/Users/Shared/games/com.mojang"),
  path.join(process.env.LOCALAPPDATA || "", "Packages/Microsoft.MinecraftUWP_8wekyb3d8bbwe/LocalState/games/com.mojang"),
].find((d) => fs.existsSync(path.join(d, "development_behavior_packs")));
if (!noInstall && mojang) {
  writeTree("BP", path.join(mojang, "development_behavior_packs", "BlockDash_BP"), true);
  writeTree("RP", path.join(mojang, "development_resource_packs", "BlockDash_RP"), true);
  console.log(`Installed in Minecraft: ${mojang}`);
}
