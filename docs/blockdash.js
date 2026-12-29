// Block Dash — a blocky platformer with a built-in level editor.
(() => {
  "use strict";

  // ---------- constants ----------

  const H = 12; // the screen's height in blocks, and the shortest a level can be
  const MAX_H = 120; // the tallest a level can be; taller levels scroll up and down
  const AIR = ".";
  const ERASER = "X";

  const TILES = {
    g: { name: "Grass", solid: true },
    s: { name: "Stone", solid: true },
    p: { name: "Deepslate", solid: true },
    A: { name: "Spike" },
    // hidden: shown in the editor, invisible (but still working) in play
    K: { name: "Dialog", hidden: true },
    O: { name: "Stop", hidden: true },
    M: { name: "Free move", hidden: true },
    m: { name: "Slime", solid: true },
    t: { name: "TNT" },
    h: { name: "Hidden TNT" },
    C: { name: "Save point" },
    // Hidden TNT sharing a square with an item. A square holds one letter, so
    // each combo gets its own: in play it looks like the item but explodes.
    1: { name: "Hidden TNT", over: "d" },
    2: { name: "Hidden TNT", over: "b" },
    3: { name: "Hidden TNT", over: "w" },
    4: { name: "Hidden TNT", over: "B" },
    5: { name: "Hidden TNT", over: "f" },
    6: { name: "Hidden TNT", over: "r" },
    7: { name: "Hidden TNT", over: "o" },
    d: { name: "Diamond" },
    b: { name: "Bolt" },
    w: { name: "Rose" },
    f: { name: "Wings" },
    n: { name: "Netherrack", solid: true },
    k: { name: "Nether bricks", solid: true },
    L: { name: "Lava" },
    U: { name: "Rising lava" },
    D: { name: "Falling lava" },
    F: { name: "Fire" },
    S: { name: "Shooter", solid: true },
    Z: { name: "Spawner", solid: true },
    r: { name: "Blaze rod" },
    e: { name: "End stone", solid: true },
    I: { name: "Blink" },
    W: { name: "Watcher", solid: true },
    Y: { name: "Staring watcher", solid: true },
    T: { name: "End TNT" },
    o: { name: "Eye of ender" },
    9: { name: "Ender pearl" },
    H: { name: "Crafting table" },
    R: { name: "Portal frame" },
    V: { name: "End watcher", mob: true },
    Q: { name: "Corrupted end watcher", mob: true },
    N: { name: "Short-legged enderman", mob: true },
    E: { name: "End" },
    G: { name: "Boss portal" },
    J: { name: "Boss platform", solid: true },
    B: { name: "Bush" },
    $: { name: "Emerald" },
    "+": { name: "Gold" },
    "@": { name: "Megatite" },
    "%": { name: "Fake lightning" },
    // mega blocks: placing one in the Level Maker means buying it in the shop first
    8: { name: "Mega TNT", mega: true },
    0: { name: "Mega slime", solid: true, mega: true },
    "&": { name: "Mega bush", mega: true },
    P: { name: "Start" },
    // Doors are two blocks tall: the letter sits in the bottom square and the
    // square above it counts as door too. Shut, they're solid; they open as
    // you reach them. `reach` is how close (in blocks) that is.
    "\u0180": { name: "Normal door", solid: true, door: true, reach: 0.4 },
    "\u0181": { name: "Nether door", solid: true, door: true, reach: 0.4 },
    "\u0182": { name: "End door", solid: true, door: true, reach: 0.4 },
    "\u0183": { name: "Mushroom door", solid: true, door: true, reach: 0.4 },
    "\u0184": { name: "Mechanical door", solid: true, door: true, reach: 2.5 },
    "\u0185": { name: "Upgraded door", solid: true, door: true, reach: 0.4, locked: true },
    "\u0186": { name: "Key" },
    "\u0187": { name: "Glitchy stone", solid: true },
    "\u0188": { name: "Glitchy iron", solid: true },
    "\u0189": { name: "Water" },
    "\u018a": { name: "Iron", solid: true },
    "\u018b": { name: "Fake crash", hidden: true },
    "\u0210": { name: "Code 0" }, // the forbidden code (blockdash-play-code0.js)
    "\u018c": { name: "Auto teleport" },
    "\u018d": { name: "Fall block", solid: true },
    "\u018e": { name: "Push block", solid: true },
    "\u018f": { name: "Shove block", solid: true },
    "\u0190": { name: "Enter" },
    "\u0191": { name: "Enter (done)", solid: true }, // only ever made in play
    "\u0192": { name: "Elevator", solid: true },
    // decorations: you run straight past them (mostly for the background layer)
    "\u0193": { name: "Stone wall" },
    "\u0194": { name: "Wood wall" },
    "\u0195": { name: "Window" },
    "\u0196": { name: "Torch" },
    "\u01a4": { name: "Red flower" },
    "\u01a5": { name: "Yellow flower" },
    "\u01a6": { name: "Blue flower" },
    "\u01a7": { name: "Tulip" },
    "\u01a8": { name: "Slime mob" },
    "\u01a9": { name: "Skeleton" },
    "\u01aa": { name: "TNT Soldier" },
    "\u01ab": { name: "Up elevator", solid: true },
    "\u01ac": { name: "Up elevator (short)", solid: true },
    "\u01ad": { name: "Background change", hidden: true },
    "\u0227": { name: "Background change (down)", hidden: true },
    "\u0228": { name: "Factory block (out)", solid: true },
    "\u0229": { name: "Factory block (in)", solid: true },
    "\u022e": { name: "Mini bot" }, // friendly: rolls about like the cats walk
    "\u022f": { name: "Mini hostile bot" }, // chases you: stomp it
    "\u0237": { name: "Far Away eye", solid: true },
    "\u0238": { name: "Far Away square", solid: true },
    "\u0239": { name: "Far Away triangle", solid: true },
    "\u023a": { name: "Far Away fin", solid: true },
    "\u023b": { name: "Far Away egg", solid: true },
    "\u023c": { name: "Far Away maze", solid: true },
    "\u023d": { name: "Far Away sprout", solid: true },
    "\u023e": { name: "Far Away circles", solid: true },
    "\u023f": { name: "Far Away window", solid: true },
    "\u0236": { name: "Mega cat boss" }, // (the Mega cat block is an ordinary mega: see BDArt.MEGA) (blockdash-play-megacat.js)
    "\u0235": { name: "Giant robot" }, // a boss (blockdash-play-giantbot.js)
    "\u0230": { name: "Normal bot" }, // walks after you: two stomps
    "\u0231": { name: "Advanced bot" }, // chases you over holes and walls, shooting lasers: three stomps
    "\u0232": { name: "Drone bot" }, // flies over you shooting down, then rests low: stomp it then
    // the outside of a factory
    "\u022a": { name: "Factory wall", solid: true },
    "\u022b": { name: "Factory window", solid: true },
    "\u022c": { name: "Factory roof", solid: true },
    "\u022d": { name: "Factory chimney", solid: true },
    "\u0233": { name: "Stamper", solid: true }, // slams down again and again (blockdash-play-stamper.js)
    "\u0234": { name: "Conveyor belt", solid: true }, // carries you right
    "\u0211": { name: "Lag", hidden: true },
    "\u0225": { name: "Cool fall", hidden: true },
    "\u0226": { name: "New area", hidden: true }, // says the area's name on an unlock screen (blockdash-areas.js)
    "\u0221": { name: "Glitchy link" }, // click it and you're in the code (blockdash-play-code.js)
    "\u0222": { name: "Computer screen" }, // says a secret code, glitches and shuts down (drawScreen)
    "\u0223": { name: "Secret code screen" }, // ends the level: the code un-technofies the world (blockdash-play-untech.js)
    "\u0220": { name: "Cutscene", hidden: true }, // from here on it's like a movie (blockdash-play-essence.js)
    "\u01ae": { name: "Mini game" },
    // Ultra Cat world
    "\u01af": { name: "Cat bed", solid: true },
    "\u01b0": { name: "Scratching post" },
    "\u01b1": { name: "Sleepy cat" },
    "\u01b2": { name: "Cat" },
    "\u020b": { name: "Flying cat" },
    // Mysterious potion: run near it, drink it, and you're tiny in the
    // level's Tiny arena (blockdash-play-tiny.js). The rest only exist in there.
    "\u020c": { name: "Mysterious potion" },
    "\u020d": { name: "Grow potion" }, // at the end of the Tiny arena: back to normal size
    "\u020e": { name: "Giant pixel", solid: true }, // one pixel of a giant block
    "\u020f": { name: "Giant pixel (see-through)" }, // one pixel of a giant non-solid block, or a crack // throw it a fish and it gives you a diamond (blockdash-play-flycat.js)
    "\u01b3": { name: "Wall jump power" },
    "\u01b4": { name: "Nine lives power" },
    "\u01b5": { name: "Fish" },
    "\u01b6": { name: "Yarn ball" },
    "\u01b7": { name: "Cat face block", solid: true },
    "\u01b8": { name: "Carpet", solid: true },
    "\u01b9": { name: "Sofa", solid: true },
    "\u01ba": { name: "Cat tree" },
    "\u01bb": { name: "Cat leaves" },
    "\u01bc": { name: "Box", solid: true },
    "\u01bd": { name: "Cardboard", solid: true },
    "\u01be": { name: "Box (opened)", solid: true }, // only ever made in play
    "\u01bf": { name: "Catnip" },
    "\u01c0": { name: "Giant vacuum cleaner" },
    "\u01c1": { name: "Wallpaper", solid: true },
    "\u01c2": { name: "Diamond block", solid: true },
    "\u01c3": { name: "Gold block", solid: true },
    "\u01c4": { name: "Emerald block", solid: true },
    "\u01c5": { name: "Cat door" },
    // cat tree parts
    "\u01c6": { name: "Cat tree post" },
    "\u01c7": { name: "Cat tree platform", solid: true },
    "\u01c8": { name: "Cat tree cat house", solid: true },
    "\u01c9": { name: "Cat tree base", solid: true },
    "\u01ca": { name: "Cat tree slant /" },
    "\u01cb": { name: "Cat tree slant \\" },
    "\u01cc": { name: "Void block", solid: true },
    "\u01cd": { name: "Harmful void block" },
    "\u01ce": { name: "Fan" }, // where the fan goes, inside the giant vacuum
    // castle (the son's design): concrete in 16 colours, castle blocks, a
    // treasure chest, moving platforms and a grey villager that acts like a zombie
    "\u01d0": { name: "White concrete", solid: true },
    "\u01d1": { name: "Light grey concrete", solid: true },
    "\u01d2": { name: "Grey concrete", solid: true },
    "\u01d3": { name: "Black concrete", solid: true },
    "\u01d4": { name: "Brown concrete", solid: true },
    "\u01d5": { name: "Red concrete", solid: true },
    "\u01d6": { name: "Orange concrete", solid: true },
    "\u01d7": { name: "Yellow concrete", solid: true },
    "\u01d8": { name: "Lime concrete", solid: true },
    "\u01d9": { name: "Green concrete", solid: true },
    "\u01da": { name: "Cyan concrete", solid: true },
    "\u01db": { name: "Light blue concrete", solid: true },
    "\u01dc": { name: "Blue concrete", solid: true },
    "\u01dd": { name: "Purple concrete", solid: true },
    "\u01de": { name: "Magenta concrete", solid: true },
    "\u01df": { name: "Pink concrete", solid: true },
    "\u01ee": { name: "Light brown concrete", solid: true },
    "\u01ef": { name: "Glitchy End portal", hidden: true },
    // the Sift (his design, after Minecraft's new dimension): reached through the Deep Dark portal
    "\u01f0": { name: "Deep Dark portal" },
    "\u01f1": { name: "Sift portal" },
    "\u01f2": { name: "Sift grass", solid: true },
    "\u01f3": { name: "Sift stone", solid: true },
    "\u01f4": { name: "Coral sculk", solid: true },
    "\u01f5": { name: "Glow plant" },
    "\u01f6": { name: "Soul" },
    "\u01f7": { name: "Reinforced deepslate", solid: true },
    "\u01f8": { name: "Sculk", solid: true },
    "\u01f9": { name: "Sculk sensor" }, // not solid: you run past (and over) it
    "\u01fb": { name: "Deepslate bricks", solid: true },
    "\u01fc": { name: "Golden apple" },
    "\u01fd": { name: "Sculk golden apple detector" }, // not solid, like the sensor
    "\u01fe": { name: "Sculk golden apple detector (on)" }, // only ever made in play
    "\u01ff": { name: "Piston", solid: true },
    "\u0200": { name: "Piston head", solid: true }, // only ever made in play
    "\u0201": { name: "Red energy block", solid: true },
    "\u0202": { name: "Cobweb" },
    // Beach and Ice caves
    "\u0203": { name: "Sand", solid: true },
    "\u0204": { name: "Sandstone", solid: true },
    "\u0205": { name: "Magma" }, // not solid: it sits in the floor, and burns like lava
    "\u0206": { name: "Cactus" }, // deletes you on touch, like a spike
    "\u0207": { name: "Ice", solid: true },
    "\u0208": { name: "Icicle" }, // decoration
    "\u0209": { name: "Ice crystal" }, // deletes you on touch, like a spike
    "\u020a": { name: "Brittle ice", solid: true }, // breaks soon after you stand on it
    // Liminal spaces: ordinary places with nobody in them
    "\u0212": { name: "Yellow wallpaper", solid: true },
    "\u0213": { name: "Office carpet", solid: true },
    "\u0214": { name: "Ceiling tile", solid: true },
    "\u0215": { name: "Pool tile", solid: true },
    "\u0216": { name: "Buzzing light" },
    "\u0217": { name: "Exit sign" },
    "\u0218": { name: "Infinite hallway" },
    "\u0219": { name: "Lonely chair" },
    "\u021a": { name: "Wall crack" },
    "\u021b": { name: "Big wall crack" },
    "\u021d": { name: "Shadow block" }, // see-through: makes what's behind it darker
    "\u021e": { name: "Lighter shadow block" },
    "\u021f": { name: "Darkest shadow block" }, // completely black, but you still run through it
    "\u021c": { name: "Dark essence" }, // ends the level (blockdash-play-essence.js)
    "\u01fa": { name: "Sign" }, // not solid: shows the words set on it (blockdash-signs.js)
    "\u01e0": { name: "Castle wall", solid: true },
    "\u01e1": { name: "Battlements", solid: true },
    "\u01e2": { name: "Castle window" },
    "\u01e3": { name: "Flag" },
    "\u01e4": { name: "Treasure chest" },
    "\u01e5": { name: "Treasure chest (open)" }, // only ever made in play
    "\u01e6": { name: "Side-to-side platform", solid: true },
    "\u01e7": { name: "Up-and-down platform", solid: true },
    "\u01e8": { name: "Grey villager" },
    "\u01e9": { name: "Flip floor", solid: true },
    "\u01ea": { name: "Flip floor (flipped)" }, // only ever made in play
    "\u01eb": { name: "Tree" },
    "\u01ec": { name: "Vines" },
    "\u01ed": { name: "Tall grass" },
    // wires are solid bars: you can stand on them
    "\u0197": { name: "Red wire", solid: true },
    "\u019d": { name: "Green wire", solid: true },
    "\u019e": { name: "Blue wire", solid: true },
    "\u019f": { name: "Purple wire", solid: true },
    "\u0198": { name: "Button" },
    "\u0199": { name: "Lever" },
    "\u019a": { name: "Lamp", solid: true },
    "\u019b": { name: "Button (pressed)" }, // only ever made in play
    "\u019c": { name: "Lever (on)" }, // only ever made in play
    "\u01a0": { name: "Elevator door", solid: true },
    "\u01a1": { name: "Elevator door (open)" }, // only ever made in play
    "\u0224": { name: "Up elevator door" }, // open until its Up elevator goes; shut on the way; opens when it stops
    "\u01a2": { name: "Zombie trap", solid: true },
    "\u01a3": { name: "Zombie trap (used)", solid: true }, // only ever made in play
  };
  const KEY = "\u0186";
  const DOORS = ["\u0180", "\u0181", "\u0182", "\u0183", "\u0184", "\u0185"];
  const isDoor = (ch) => !!(TILES[ch] && TILES[ch].door);
  // Glitchy stone blinks: there for BLINK_TIME seconds, then gone (you fall
  // through) for the same again. Timed from the (re)start, like the Watchers.
  const GLITCH_STONE = "\u0187";
  const BLINK_TIME = 1;
  const blinkOn = (t) => t % (2 * BLINK_TIME) < BLINK_TIME;
  // Glitchy iron falls once it's on screen and lands as a block again. It
  // doesn't hurt: landing on you pushes you down instead.
  const GLITCH_IRON = "\u0188";
  const FALL_PUSH = 8; // blocks a second, downward
  const FALL_MAX = 2.5; // blocks a second: it floats down gently
  const FALL_ACCEL = 12; // how fast it gets up to that speed
  const ELEVATOR_BOOST = 3.2;
  // Up elevators: when power reaches one, it and every Up elevator block joined
  // to it rise together, once. The plain one rises until it bumps a ceiling;
  // the short one rises the number of blocks set on it in the Level Maker.
  const UP_LIFT = "\u01ab", UP_LIFT_SHORT = "\u01ac";
  const UP_SPEED = 2.5, UP_DEFAULT = 3;
  // Background change block: invisible in play; run through it and the
  // background becomes the one set on it in the Level Maker.
  const BG_CHANGE = "\u01ad";
  // The same, but downwards (his idea): everything from it down has its background
  const BG_DOWN = "\u0227";
  const isBgChange = (ch) => ch === BG_CHANGE || ch === BG_DOWN;
  // Mini game block: touch it and you're taken to the level's mini game arena
  // against a second player (same keyboard: you W A D, them the arrows) or the
  // computer. Lasers or meteors come down; last one standing wins.
  const MINIGAME = "\u01ae";
  const MINI_GAMES = [["laser", "⚡ Laser dodge"], ["meteor", "☄️ Meteor dodge"], ["pvp", "⚔️ PvP"]];
  const MINI_OPPS = [["cpu", "🤖 Computer"], ["2p", "👥 Player 2 (arrow keys)"]];
  const MINI_DEFAULT = "laser:cpu";
  // A Mini game block is 2x2 squares showing one big picture. Each square works
  // out which quarter it is by counting Mini game squares to its left and above.
  const miniQuarter = (g, x, y) => {
    let l = 0, u = 0;
    while (x - l - 1 >= 0 && baseOf(g[y][x - l - 1]) === MINIGAME) l++;
    while (y - u - 1 >= 0 && baseOf(g[y - u - 1][x]) === MINIGAME) u++;
    return [l % 2, u % 2];
  };
  // the four squares of the Mini game block at (x, y)
  const miniGroup = (g, x, y) => {
    const [qx, qy] = miniQuarter(g, x, y);
    const out = [];
    for (const [dx, dy] of [[0, 0], [1, 0], [0, 1], [1, 1]]) {
      const gx = x - qx + dx, gy = y - qy + dy;
      if (g[gy] && baseOf(g[gy][gx]) === MINIGAME) out.push([gx, gy]);
    }
    return out;
  };
  const drawMiniQuarter = (ctx, g, x, y, px, py, ts) => {
    const [qx, qy] = miniQuarter(g, x, y);
    ctx.save();
    ctx.beginPath(); ctx.rect(px, py, ts, ts); ctx.clip();
    Art.drawSprite(ctx, MINIGAME, px - qx * ts, py - qy * ts, ts * 2, ts * 2);
    ctx.restore();
  }; // hold jump while riding an elevator: this many times faster
  // Water: you sink slowly, each jump press is a swim stroke up, and you keep
  // running forward, just slower. Near the surface a press jumps you out.
  const WATER = "\u0189";
  const IRON = "\u018a";
  // The fake crash block: touch it and the game pretends to crash. Respawn
  // takes you to the level's crash arena, where the Galactic Monstrosity fires
  // ender bullets until you escape through an End portal, which wins the level.
  const CRASH = "\u018b";
  // Code 0, the forbidden code: touch it and the Galactic Monstrosity and its
  // army are released (blockdash-play-code0.js)
  const CODE0 = "\u0210";
  const CUTSCENE = "\u0220";
  const LINK = "\u0221", LINK_W = 8; // how many blocks wide it is
  const LAG = "\u0211"; // the game pretends to lag for a few seconds
  // Cool fall (his idea): touch it and from then on you fall with your
  // hands in the air. Only
  // looks: how you move stays exactly the same.
  const COOL_FALL = "\u0225";
  // New area unlocked (his idea): blockdash-areas.js shows the name you typed on it
  const NEW_AREA = "\u0226";
  // the blocks you type words on, and what they say until you do
  const WORDS = { K: "Hello!", [NEW_AREA]: "Secret place" };
  const GLITCH_END = "\u01ef";
  // The Sift: the Deep Dark portal takes you to the level's Sift dimension; its
  // Sift portal brings you back, just past the Deep Dark portal. Souls float
  // around in there, and a mob a soul touches gets corrupted (blockdash-play-sift.js).
  const DEEP_PORTAL = "\u01f0", SIFT_PORTAL = "\u01f1", SOUL = "\u01f6";
  const SIFT_BLOCKS = ["\u01f2", "\u01f3", "\u01f4"]; // grass, stone, coral sculk
  const GLOW_PLANT = "\u01f5";
  // Reinforced deepslate: solid, and nothing can break it (not even The Glitch)
  const REINFORCED = "\u01f7";
  // Sculk builds the Deep Dark; a Sculk sensor makes everything go dark when you come near (blockdash-play-sculk.js)
  const SIGN = "\u01fa"; // shows words and can point (blockdash-signs.js)
  const SCULK = "\u01f8", SCULK_SENSOR = "\u01f9";
  // Golden apple: grab it and you eat it; it saves you the next time you'd die.
  // A Sculk golden apple detector senses an eaten apple when you come near,
  // and powers wires from then on (blockdash-play-sculk.js).
  const GOLD_APPLE = "\u01fc", APPLE_DETECTOR = "\u01fd", APPLE_DETECTOR_ON = "\u01fe";
  // Piston and Red energy block (a power flipper): each faces the way set on it (blockdash-pistons.js)
  const PISTON = "\u01ff", PISTON_HEAD = "\u0200", RED_ENERGY = "\u0201";
  // Cobweb: inside one you move slowly, and jump and fall slowly
  const SAND = "\u0203", SANDSTONE = "\u0204", MAGMA = "\u0205", CACTUS = "\u0206";
  const ICE = "\u0207", ICICLE = "\u0208", ICE_CRYSTAL = "\u0209", BRITTLE_ICE = "\u020a";
  const BRITTLE_TIME = 0.35; // seconds brittle ice holds you before it breaks
  const COBWEB = "\u0202", WEB_SLOW = 0.3, WEB_UP = 3.5, WEB_FALL = 1.5; // his design: invisible; a white screen and a rune button that wins (blockdash-glitchend.js)
  const GALAXY_SHOOT = 1; // seconds between ender bullets
  const GALAXY_W = 7.5, GALAXY_H = 6; // the Galactic Monstrosity's size, in blocks: half the screen tall
  const ENDER_BULLET_SPEED = 6;
  const GALAXY_LOOK = "playerGalaxy"; // the skin you unlock by escaping
  // Auto teleport: touch one and you zoom to the nearest one further ahead
  // (no jump needed, unlike Blink). Falling blocks riding into one go too.
  const TELEPORT = "\u018c";
  // Fall block: stand on it and it carries you down, then stops.
  const ELEVATOR = "\u018d";
  // Elevator: like the Fall block but always on: it starts down by itself as
  // soon as it's on screen, rider or not, and stops at the bottom (or zooms
  // on through an Auto teleport). You wait on it while it moves.
  const LIFT = "\u0192";
  // Elevator door: falls with the Elevator blocks, shut (solid) the whole
  // way, and slides open once everything near it has landed.
  const ELEV_DOOR = "\u01a0", ELEV_DOOR_OPEN = "\u01a1"; // two squares tall, like the doors
  const UP_DOOR = "\u0224"; // the same for Up elevators
  const isTall = (ch) => isDoor(ch) || baseOf(ch) === ELEV_DOOR || baseOf(ch) === UP_DOOR; // drawn (and placed) two squares tall
  // Push and Shove blocks: run into one and a Push block slides ahead of you
  // (and you stop, not explode, if it's stuck); a Shove block slides up to
  // SHOVE_DIST blocks by itself. Both fall down holes. Push one into an Enter
  // and the Enter turns green; when every Enter is green, you win.
  const PUSH = "\u018e", SHOVE = "\u018f", ENTER = "\u0190", ENTER_DONE = "\u0191";
  const SHOVE_DIST = 4;
  // Power: Buttons (run over one) and Levers (touch one) switch on for good,
  // and so does a green Enter. Power runs along Wires that touch side by side,
  // and opens any door, or lights any Lamp, touching a powered wire or source.
  const WIRE = "\u0197", BUTTON = "\u0198", LEVER = "\u0199", LAMP = "\u019a";
  // Zombie trap: when power reaches it, the screen flashes red and you're
  // whisked to a plains biome, where a zombie drops out of a portal in the sky.
  // You have ZOMBIE_LIVES hits; stomp it ZOMBIE_HP times to win and go back.
  const ZOMBIE_TRAP = "\u01a2", ZOMBIE_TRAP_USED = "\u01a3";
  const ZOMBIE_LIVES = 4, ZOMBIE_HP = 3, ZOMBIE_SPEED = 2.2;
  // Wires come in four colours, each its own circuit: power only passes
  // between wires of the same colour (any source powers any colour touching it).
  const WIRES = [WIRE, "\u019d", "\u019e", "\u019f"]; // red, green, blue, purple
  const isWire = (ch) => WIRES.includes(baseOf(ch));
  const BUTTON_ON = "\u019b", LEVER_ON = "\u019c";
  // Critters: mobs that come alive once they're on screen. Slimes hop at you
  // and split when stomped (big, medium, tiny); Skeletons walk at you shooting
  // arrows; TNT Soldiers march up quietly, fizz, and blow up. Stomp any of them.
  const SLIME_MOB = "\u01a8", SKELETON = "\u01a9", TNT_SOLDIER = "\u01aa";
  // Ultra Cat world (the son's design): a bouncy cat bed, a scratching post you
  // climb, cats that never hurt you, two cat powers, and fish and yarn to collect.
  const CAT_BED = "\u01af", SCRATCH_POST = "\u01b0", SLEEPY_CAT = "\u01b1", CAT_MOB = "\u01b2", FLY_CAT = "\u020b";
  const POTION = "\u020c", GROW_POTION = "\u020d", TINY_PX = "\u020e", TINY_BG = "\u020f";
  const WALL_JUMP = "\u01b3", NINE_LIVES = "\u01b4", FISH = "\u01b5", YARN = "\u01b6";
  const CAT_BLOCKS = ["\u01b7", "\u01b8", "\u01b9"]; // cat face, carpet, sofa: just for building
  const MINI_BOT = "\u022e", BAD_BOT = "\u022f", NORMAL_BOT = "\u0230", ADV_BOT = "\u0231", DRONE_BOT = "\u0232";
  const BOTS = { [MINI_BOT]: "miniBot2", [BAD_BOT]: "badBot2", [NORMAL_BOT]: "normalBot2", [ADV_BOT]: "advancedBot2", [DRONE_BOT]: "droneBot2" }; // each one's other step
  const STAMPER = "\u0233", BELT = "\u0234";
  const GIANT_BOT = "\u0235", GIANT_W = 4, GIANT_H = 5;
  const MEGA_CAT = "\u0236", MEGA_CAT_SIZE = 3;
  const TALL_BOTS = [NORMAL_BOT, ADV_BOT];
  const CAT_MOBS = [SLEEPY_CAT, CAT_MOB, MINI_BOT]; // the friendly ones: they stroll about and never hurt you
  const CAT_LEAVES = "\u01bb";
  // Cat tree parts: the post and the two slants are climbed; the platform,
  // the cat house and the base are solid
  const TREE_PARTS = ["\u01c6", "\u01c7", "\u01c8", "\u01c9", "\u01ca", "\u01cb"];
  const CLIMBABLE = [SCRATCH_POST, CAT_LEAVES, "\u01c6", "\u01ca", "\u01cb"]; // touch one and you climb straight up
  // Land on a Box, or just come near it (it's a magnet), and you're inside it: the level's Box arena, inside a
  // cardboard box. Climb out of the top and you pop back out on the box.
  const BOX = "\u01bc", CARDBOARD = "\u01bd", BOX_OPEN = "\u01be";
  // Catnip: zoomies, mega jumps and a wobbly rainbow screen, all at once
  const CATNIP = "\u01bf", NIP_TIME = 6, NIP_JUMP = 1.3;
  // A giant vacuum cleaner, as tall as the screen, rolls after you (straight
  // through blocks, it's too big to stop), faster and faster, and sucks you in
  const VACUUM = "\u01c0", VAC_SIZE = 9, VAC_PULL = 7, VAC_REACH = 14; // 9 tall: room above it to stomp from
  const WALLPAPER = "\u01c1";
  // Cat door: inside a Box, click it while you're next to it to pop back out
  // on top of the box (a way out besides the top)
  const CAT_DOOR = "\u01c5", DOOR_REACH = 2.5;
  // Void block: solid, looks like empty space. Harmful void: touch it, you're out.
  const VOID = "\u01cc", HARM_VOID = "\u01cd";
  const FAN = "\u01ce"; // Inside the vacuum tab: a big spinning fan here
  // Concrete comes in 17 colours, each its own block in the palette
  const CONCRETES = [...Array.from({ length: 16 }, (_, i) => String.fromCharCode(0x1d0 + i)), "\u01ee"]; // + light brown
  const CASTLE_WALL = "\u01e0", BATTLEMENTS = "\u01e1", CASTLE_WINDOW = "\u01e2", FLAG = "\u01e3";
  const CHEST = "\u01e4", CHEST_OPEN = "\u01e5";
  // Moving platforms: one square a PLAT_STEP, up to PLAT_RANGE squares, then
  // back; anything standing on one rides along
  const PLAT_SIDE = "\u01e6", PLAT_UPDOWN = "\u01e7", PLAT_STEP = 0.35, PLAT_RANGE = 4;
  // Grey villager: walks after you like the zombie; VILLAGER_HP stomps
  const VILLAGER = "\u01e8", VILLAGER_SPEED = 1.6, VILLAGER_HP = 3;
  // Flip floor (a castle trap, the son's idea): looks like floor; stand on it
  // and it wobbles for FLIP_WOBBLE, flips open for FLIP_OPEN (you fall
  // through), then flips back
  const FLIP = "\u01e9", FLIPPED = "\u01ea", FLIP_WOBBLE = 0.35, FLIP_OPEN = 1.6;
  // Decorations: a big tree drawn TREE_W wide and TREE_H tall from one square,
  // hanging vines and tall grass
  const TREE = "\u01eb", TREE_W = 3, TREE_H = 4, VINES = "\u01ec", TALL_GRASS = "\u01ed";
  // The giant vacuum is a boss (the son's design), fought right in the level.
  // Three stages, round and round: 1, it rolls after you and sucks (catch you
  // and you're INSIDE it: press jump VAC_ESCAPE times to pop out of its
  // nozzle); 2, its battery runs out and platforms appear beside it: stomp
  // its top; 3, it shoots dirt. VAC_HP stomps beat it.
  // Inside it you have VAC_FAN seconds to get out, or the fan gets you.
  const VAC_SUCK = 6, VAC_LOW = 7, VAC_DIRT = 5, VAC_HP = 3, VAC_ESCAPE = 30, VAC_FAN = 8;
  const SHINY_BLOCKS = ["\u01c2", "\u01c3", "\u01c4"]; // diamond, gold and emerald blocks: just for building
  const CAT_BED_BOUNCE = 1.42; // times a jump's speed: twice as high
  const CLIMB_V = 5, CAT_SPEED = 1.2;
  const NINE_SAFE = 1.2; // seconds you can't be hurt again after a life saves you
  const CRITTERS = [SLIME_MOB, SKELETON, TNT_SOLDIER, ...CAT_MOBS, VACUUM, VILLAGER, BAD_BOT, NORMAL_BOT, ADV_BOT, DRONE_BOT, GIANT_BOT, MEGA_CAT];
  // mobs that can be placed tiny in the Tiny arena (not the giant vacuum: it takes you somewhere else)
  const MINI_MOBS = ["W", "Y", "V", "Q", "N", ...CRITTERS.filter((c) => c !== VACUUM && c !== GIANT_BOT && c !== MEGA_CAT), FLY_CAT];
  const SLIME_SIZES = [null, [0.55, 0.45], [0.9, 0.75], [1.4, 1.1]]; // tiny, medium, big: [w, h]
  const SKELETON_SPEED = 1.5, SKELETON_SHOOT = 2, ARROW_SPEED = 8;
  const SOLDIER_SPEED = 1.8, SOLDIER_FUSE = 1.2, SOLDIER_BLAST = 2.2;
  const HEALTH_MAX = 4, HURT_SAFE = 1.2; // your health against them, and the safe moment after a hit
  const makeCritter = (ch, x, y) => {
    const kind = baseOf(ch);
    const [w, h] = kind === SLIME_MOB ? SLIME_SIZES[3] : kind === SKELETON ? [0.8, 1.8] : kind === GIANT_BOT ? [GIANT_W, GIANT_H] : kind === MEGA_CAT ? [MEGA_CAT_SIZE, MEGA_CAT_SIZE] : kind === MINI_BOT || kind === BAD_BOT ? [0.8, 0.8] : TALL_BOTS.includes(kind) ? [0.9, 1.8] : CAT_MOBS.includes(kind) || kind === DRONE_BOT ? [1, 0.75] : kind === VACUUM ? [VAC_SIZE, VAC_SIZE] : kind === VILLAGER ? [0.8, 1.8] : [0.8, 1.6];
    return { kind, ch, x: x + (1 - w) / 2, y: y + 1 - h, w, h, vy: 0, vx: 0, onGround: false, awake: false,
      size: 3, t: 0.6, fuse: 0, shootT: 1, gone: false,
      mood: kind === SLEEPY_CAT ? "sleep" : "walk", face: -1, meowT: 0, step: 0, spd: 1.5, hp: kind === NORMAL_BOT ? 2 : VILLAGER_HP, hurtT: 0 };
  };
  const FLOWERS = ["\u01a4", "\u01a5", "\u01a6", "\u01a7"]; // red, yellow, blue, tulip
  const ESSENCE = "\u021c", HALLWAY = "\u0218";
  const SCREEN = "\u0222", CODE_SCREEN = "\u0223", SCREEN_W = 5;
  const BEHIND = [HALLWAY, SCREEN, CODE_SCREEN]; // the big ones that go behind the level's blocks
  const BIG = { [ESSENCE]: 3, [HALLWAY]: 5, [SCREEN]: SCREEN_W, [CODE_SCREEN]: SCREEN_W, [LINK]: 1 }; // blocks wide and tall (drawBigs; the link has its own drawing)
  const LIMINAL = ["\u0212", "\u0213", "\u0214", "\u0215", ESSENCE]; // yellow wallpaper, office carpet, ceiling tile, pool tile, dark essence
  const SHADOWS = ["\u021e", "\u021d", "\u021f"]; // lighter shadow, shadow, darkest shadow
  const LIMINAL_DECOR = ["\u0216", "\u0217", "\u0218", "\u0219", "\u021a", "\u021b", ...SHADOWS]; // buzzing light, exit sign, infinite hallway, lonely chair, cracks
  const DECOR = ["\u0193", "\u0194", "\u0195", "\u0196", ...FLOWERS, "\u01ba", "\u01e2", "\u01e3", "\u01eb", "\u01ec", "\u01ed", "\u01f5", ...LIMINAL_DECOR, SCREEN, SIGN];
  const CAT_FLAP = "\ue5ca"; // a built-in extra block that acts like a teleport
  const CATS = [CAT_BED, SCRATCH_POST, CAT_LEAVES, SLEEPY_CAT, CAT_MOB, FLY_CAT, WALL_JUMP, NINE_LIVES, FISH, YARN, CATNIP, BOX,
    CAT_DOOR, VACUUM, WALLPAPER, CARDBOARD, ...CAT_BLOCKS, MEGA_CAT, "\u01ba", ...TREE_PARTS, CAT_FLAP];
  // Themes (his idea): everything for one kind of place together. A block can
  // be in more than one theme, and still has its "what it does" tab too.
  const FAR_AWAY = ["\u0237", "\u0238", "\u0239", "\u023a", "\u023b", "\u023c", "\u023d", "\u023e", "\u023f"]; // the Far Away language (his secret alphabet), just for building: see blockdash-art.js
  const FACTORY_BLOCKS = ["\u022a", "\u022b", "\u022c", "\u022d", "\u0228", "\u0229"]; // just for building: a factory's outside, and two machines
  const TECH_TOO = ["\u0197", "\u019d", "\u019e", "\u019f", "\u0198", "\u0199", "\u019a", "\u01ff"]; // wires, button, lever, lamp, piston
  // What un-technofying (the Secret code screen) turns things into: his list.
  // "" is gone; wires crumble to dust and Computer screens leave 1s and 0s,
  // the survivors, which blockdash-play-untech.js draws.
  const UNTECH = {
    "\u018a": "s", "\u0187": "s", "\u0188": "s", "\u0228": "s", "\u0229": "s", "\u022a": "s", "\u022b": "s", "\u022c": "s", "\u022d": "s", "\u0233": "s", "\u0234": "s", // iron, the glitchy ones and factory blocks: stone
    "\u019a": window.BDArt.MEGA.p, // lamp: mega deepslate
    "\u0198": "\u01a4", "\u019b": "\u01a4", "\u0199": "\u01a5", "\u019c": "\u01a5", // button: red flower; lever: yellow flower
    "\u01ff": "\u018a", "\u0200": "", // piston: iron
    "\u0192": "\u0203", "\u01ab": "\u0203", "\u01ac": "\u0203", "\u01a0": "", "\u01a1": "", "\u0224": "", // elevators: sand (their doors go)
    "\u0197": "", "\u019d": "", "\u019e": "", "\u019f": "", [SCREEN]: "", [CODE_SCREEN]: "",
  };
  const OBSIDIAN = ["\ue002", "\uea0a"], MYCELIUM = ["\ue003", "\uecb9"]; // built-in extra blocks
  const THEMES = {
    cats: ["🐱 Cats", CATS],
    deepdark: ["🌑 Deep Dark", [SCULK, SCULK_SENSOR, REINFORCED, "\u01fb", APPLE_DETECTOR, GOLD_APPLE, DEEP_PORTAL, SIFT_PORTAL, ...SIFT_BLOCKS, GLOW_PLANT, SOUL]],
    liminal: ["🚪 Liminal", [...LIMINAL, ...LIMINAL_DECOR]],
    // (the wires and machines are here and in Default too: see ALWAYS)
    tech: ["🤖 Technology", [GIANT_BOT, STAMPER, BELT, ...Object.keys(BOTS), ...FACTORY_BLOCKS, SCREEN, CODE_SCREEN, ...TECH_TOO]],
    nether: ["🔥 Nether", ["n", "k", "L", "U", "D", "F", "S", "Z", "r", "w", MAGMA, "\u0181", ...OBSIDIAN]],
    end: ["🌌 The End", ["e", "I", "W", "Y", "T", "o", "9", "R", "V", "Q", "N", "E", "\u0182", GLITCH_END, ...OBSIDIAN]],
    mushroom: ["🍄 Mushroom", [...MYCELIUM, "\u0183"]],
    castle: ["🏰 Castle", [CASTLE_WALL, BATTLEMENTS, CASTLE_WINDOW, FLAG, CHEST, FLIP, VILLAGER, PLAT_SIDE, PLAT_UPDOWN, "\u0196", COBWEB]],
    beach: ["🏖 Beach", [SAND, SANDSTONE, CACTUS, MAGMA, WATER]],
    ice: ["🧊 Ice", [ICE, ICICLE, ICE_CRYSTAL, BRITTLE_ICE]],
    // the newest blocks: when new ones are added, put them here and take the oldest out
    new: ["🆕 New", [...FAR_AWAY, MEGA_CAT, GIANT_BOT, STAMPER, BELT, ...Object.keys(BOTS), ...FACTORY_BLOCKS, BG_DOWN, NEW_AREA, COOL_FALL, SCREEN, CODE_SCREEN, ...LIMINAL, ...LIMINAL_DECOR, LINK, CUTSCENE, LAG, CODE0, POTION, GROW_POTION, FLY_CAT]],
  };
  // Texture packs (his idea): each theme is a pack you tick to get its blocks.
  // Everything else is the Default pack, always there. So are these, which
  // belong to a theme but lots of levels need.
  const ALWAYS = ["E", "L", WATER, "\u0196", PLAT_SIDE, PLAT_UPDOWN, ...TECH_TOO];
  const { new: newest, ...PACKS } = THEMES; // New isn't a pack, just a tab
  // The Art Studio's tabs: the same packs, and groups for pictures that aren't
  // blocks. Each pack also gets the pictures its blocks turn into.
  const PACK_ART = {
    cats: ["catWalk2", "catScared", "flyCat2", BOX_OPEN, "vacuumLow", "vacuumHandleDown", "armorCat", "megaCatNap"],
    deepdark: [APPLE_DETECTOR_ON],
    nether: ["bullet", "blaze", "fireball"],
    tech: [...Object.values(BOTS), "giantBot2", "giantBotDown", "giantBotUp"],
    end: ["watcherClosed", "frameOn", "enderBullet"],
    castle: [CHEST_OPEN, FLIPPED],
  };
  const PLAYER_ART = ["player", "playerSide", "playerGalaxy", "playerMowMow", "armorSuit", "armorCat", "wingsWorn", "swordStone", "swordIron", "swordDiamond", "shield"];
  const MOB_ART = ["W", "watcherClosed", "Y", "V", "Q", "N", ...CRITTERS, FLY_CAT, SOUL, "catWalk2", "catScared", ...Object.values(BOTS), "giantBot2", "giantBotDown", "giantBotUp", "megaCatNap", "flyCat2", "vacuumLow", "vacuumHandleDown",
    "blaze", "zombie", "boss", "dragon", "galaxyMonster"];
  // The background layer: blocks drawn darker behind the level, just for
  // looks. Nothing in it is solid or does anything. The foreground layer (his
  // idea) is the opposite: in front of the level and of you. These can't go in either.
  const BACK_HIDE = "PKOMhCGE" + NEW_AREA + CRASH + CUTSCENE + LINK + CODE_SCREEN;
  const BLOCK_STEP = 0.06; // seconds for a pushed, shoved or dropping block to move one square
  const GALAXY_KEY = "blockdash_galaxy"; // "1" once you've escaped: armor and the skin are yours
  const galaxyWon = () => {
    try { return localStorage.getItem(GALAXY_KEY) === "1"; } catch (e) { return false; }
  };
  const WATER_GRAVITY = 15; // blocks a second, every second (out of water it's GRAVITY)
  const SINK_MAX = 3;
  const SWIM_V = 6.5;
  const WATER_SLOW = 0.6; // of your usual speed
  // an opened door stays in its square as "/" + the door, so it can still be drawn
  const isOpenDoor = (ch) => ch.length === 2 && ch[0] === "/";
  // the rest of the mega blocks: one per ordinary block (see BDArt.MEGA)
  const MEGA = window.BDArt.MEGA;
  const MEGA_BASE = window.BDArt.MEGA_BASE;
  for (const [b, m] of Object.entries(MEGA)) {
    const nm = { b: "Lightning", w: "Wither rose", "%": "Fake lightning", "\u01b7": "Cat block" }[b] || TILES[b].name;
    TILES[m] = { name: "Mega " + nm[0].toLowerCase() + nm.slice(1), mega: true, solid: TILES[b].solid };
  }
  const megaOf = (base) => MEGA[base];

  // The player's own blocks (made in the Art Studio) are extra looks for the
  // blocks above. Everywhere the rules care what a square is, they ask baseOf.
  // One this browser has no art for, or made from something that can't be
  // placed, acts as stone.
  const isMine = window.BDArt.isMine;
  const baseOf = (ch) => {
    if (MEGA_BASE[ch]) return MEGA_BASE[ch];
    if (!isMine(ch)) return ch;
    const b = window.BDArt.baseOf(ch);
    return b && TILES[b] && !TILES[b].over ? b : "s";
  };
  const tileOf = (ch) => TILES[baseOf(ch)];
  const typeName = (base) => (base === "player" ? "Player" : /^pet[A-Z]/.test(base) ? "Pet" : TILES[base] && !isMine(base) ? TILES[base].name : "Stone");
  const MINE = "*"; // the one palette button that stands for all of them
  const MEGA_PICK = "~"; // likewise, the palette button that opens the mega blocks

  const PALETTE = ["g", "s", "p", "n", "k", "e", "m", "t", "T", "h", "A", "L", "U", "D", "F", "S", "Z",
    "W", "Y", "V", "Q", "N", "I", "C", "d", "+", "$", "@", "r", "9", "o", "H", "R", "b", "%", "w", "f", "K", "O", LAG, CUTSCENE, LINK, CODE_SCREEN, "M", "E", "G", "J", "B", IRON, GLITCH_STONE, GLITCH_IRON, WATER, CRASH, CODE0, GLITCH_END, DEEP_PORTAL, SIFT_PORTAL, ...SIFT_BLOCKS, SOUL, TELEPORT, ELEVATOR, LIFT, ELEV_DOOR, UP_DOOR, UP_LIFT, UP_LIFT_SHORT, BG_CHANGE, BG_DOWN, COOL_FALL, NEW_AREA, MINIGAME, CAT_BED, SCRATCH_POST, WALL_JUMP, NINE_LIVES, FISH, YARN, CAT_LEAVES, BOX, CATNIP, WALLPAPER, CARDBOARD, ...CAT_BLOCKS, ...SHINY_BLOCKS, STAMPER, BELT, ...FACTORY_BLOCKS, ...FAR_AWAY, CAT_DOOR, ...TREE_PARTS, VOID, HARM_VOID, FAN, CASTLE_WALL, BATTLEMENTS, ...CONCRETES, CHEST, PLAT_SIDE, PLAT_UPDOWN, FLIP, COBWEB, SAND, SANDSTONE, MAGMA, CACTUS, ICE, ICICLE, ICE_CRYSTAL, BRITTLE_ICE, ...LIMINAL, REINFORCED, "\u01fb", SCULK, SCULK_SENSOR, APPLE_DETECTOR, GOLD_APPLE, PISTON, RED_ENERGY, ...CRITTERS, FLY_CAT, POTION, GROW_POTION, PUSH, SHOVE, ENTER, ...WIRES, BUTTON, LEVER, LAMP, ZOMBIE_TRAP, ...DECOR, ...DOORS, KEY, "P", ERASER];

  // The boss arena is drawn in the same editor as the level, with a slightly
  // different set of blocks: no portals or save points in the arena, and Boss
  // platforms only there. (Dialog, Stop and Lag work in there too: his ask, 2026-12-25)
  const LEVEL_ONLY = "MGECHR" + CRASH + CODE0 + CUTSCENE + LINK + CODE_SCREEN + GROW_POTION; // (the Grow potion only goes in the Tiny arena)
  // the fake crash's arena: like the boss arena, but End portals (the way
  // out) instead of Boss platforms
  const CRASH_HIDE = LEVEL_ONLY.replace("E", "") + "J";
  // the Zombie trap's plains: like an arena, minus Boss platforms
  const PLAINS_HIDE = LEVEL_ONLY + "J";
  const ARENA_ONLY = "J" + "\u01ce" + GROW_POTION; // the Fan only goes inside the vacuum

  const isSolid = (ch) => !!(tileOf(ch) && tileOf(ch).solid);
  const overOf = (ch) => TILES[ch] && TILES[ch].over;
  const isHiddenTnt = (ch) => ch === "h" || !!overOf(ch);
  const TRAP_OVER = { d: "1", b: "2", w: "3", B: "4", f: "5", r: "6", o: "7" };
  const isMob = (ch) => !!(tileOf(ch) && tileOf(ch).mob);
  const isHidden = (ch) => baseOf(ch) === "h" || !!(tileOf(ch) && tileOf(ch).hidden);

  // physics, in blocks and seconds
  const GRAVITY = 62;
  const JUMP_V = 17.5;
  const BOUNCE_V = 25;
  const MEGA_BOUNCE_V = 33; // a mega slime throws you about 1.7 times as high
  const MEGA_BLAST = 1; // a mega TNT goes off when you come within this many blocks of it
  const SPEED_BASE = 7.5;
  const SPEED_FAST = 12;
  const SPEED_SLOW = 4.2;
  const EFFECT_TIME = 3;
  const DOOR_SWING = 0.25; // seconds for a door to swing open
  const BOOST_TIME = 1.5; // a mega wings boost
  const BOOST_RECHARGE = 3;
  const FLY_THRUST = 110; // upward push while jump is held (beats GRAVITY)
  const FLY_UP_V = 10; // fastest climb
  const GLIDE_FALL = 3; // fastest fall with wings on and jump let go
  const PLAYER_W = 0.7;
  const PLAYER_H = 0.9;
  const COYOTE = 0.1;
  const STOP_DEFAULT = 2; // seconds a Stop block holds you, unless the editor says otherwise
  const STOP_MIN = 0.1;
  // The Lag block: the whole picture hitches, unevenly, then hurries to catch
  // up. Each beat is [seconds the game runs, seconds it then freezes]. They go
  // by the game's own time, so the hitches are the same every try.
  const LAG_DEFAULT = 3, LAG_CATCH_UP = 0.6; // (it catches up at 1.6 times the speed)
  const LAG_BEATS = [[0.2, 0.08], [0.12, 0.14], [0.4, 0.05], [0.1, 0.25], [0.5, 0.08], [0.14, 0.16], [0.3, 0.06], [0.6, 0.3]];
  // The TNT Mech boss fight (starts at a Boss portal)
  const ARENA_W = 22; // just wider than one screen
  const BOSS_HP = 5; // stomps on its head to win, bare-handed
  const BOSS_STAGE = 9; // seconds each of its three attacks lasts
  const BOSS_PX = 0.2; // blocks per pixel of the 24x32 boss sprite
  const BOSS_X = 15.2; // where its left (spike) arm starts
  const BOSS_TOP = H - 1 - 32 * BOSS_PX; // top of its head
  const BOSS_BODY = BOSS_X + 5 * BOSS_PX; // left edge of the head-and-torso column
  const BOSS_PLATS = [[4, 9], [5, 9], [6, 9], [8, 7], [9, 7], [10, 7], [12, 5], [13, 5], [14, 5]];
  const RAIN_SPEED = 10; // blocks per second for falling TNT
  // The Glitch (the secret boss): a 2x2 block of broken pixels. Each spot
  // is [left, top], with its top in jumping reach (about 2.4 blocks) of the
  // floor or a platform, so it can always be stomped.
  const GLITCH_SIZE = 2;
  const GLITCH_SPOTS = [[17, 9], [11, 9], [8.5, 4.8], [16.5, 3.5], [4.5, 6.8]];
  const GLITCH_SOLID = 6; // seconds it stays stompable
  const GLITCH_HP = 10; // stomps to beat it; a sword doesn't shorten this one
  const GLITCH_BLOCKS = 5; // squares to fix before it turns solid
  const GLITCH_FIX_TIME = 15; // seconds to fix them all, or they glitch again
  const GLITCH_COLORS = ["#ff2bd6", "#21e6ff", "#111111", "#ffffff", "#7b2bff"];
  const BOSS_SHOT_SPEED = 7; // its stars fly straight, so this can beat the Shooter's 5.5
  const CUT_END = 5; // seconds the intro runs for
  const POOF_AFTER = 0.25; // a spiked player tips over this long, then puffs away
  const JUMP_BUFFER = 0.14;
  const LAVA_RISE = 1.2; // new blocks per second from a rising-lava source
  const LAVA_FALL = 0.7; // falling lava "slowly falls"
  const FLOWED = "l"; // lava grown from a source during play; never in saved levels
  // Lava logging: flowing lava soaks through a plant instead of stopping at
  // it. The square becomes "l" + the plant, so it still shows the plant (lava
  // behind it) and burns like lava. Play-only, like FLOWED.
  const LOGGABLE = "wB";
  const isLogged = (ch) => ch.length === 2 && ch[0] === FLOWED;
  // Lava touching water (above, below or beside it) turns into stone, like in
  // Minecraft. Returns the squares it changed.
  const NEXT_TO = [[1, 0], [-1, 0], [0, 1], [0, -1]];
  const nextToWater = (g, x, y) =>
    NEXT_TO.some(([dx, dy]) => g[y + dy] && baseOf(g[y + dy][x + dx] || AIR) === WATER);
  const quench = (g) => {
    const hit = [];
    for (let y = 0; y < g.length; y++) {
      for (let x = 0; x < g[y].length; x++) {
        const ch = g[y][x];
        const lava = ch === FLOWED || "LUD".includes(baseOf(ch));
        if (lava && nextToWater(g, x, y)) hit.push([x, y]);
      }
    }
    for (const [x, y] of hit) g[y][x] = "s";
    return hit;
  };
  const isLava = (ch) => ch === "L" || ch === "U" || ch === "D" || ch === FLOWED || isLogged(ch);
  const SHOOT_EVERY = 2; // seconds between stars
  const BULLET_SPEED = 5.5; // slower than you run, so they hit from ahead
  const BULLET_TURN = 2.2; // how hard a star can steer toward you, per second
  const BULLET_LIFE = 4;
  const SPAWN_EVERY = 3.5; // seconds between blazes from one spawner
  const BLAZE_MAX = 2; // blazes alive at once per spawner
  const BLAZE_REACH = 3; // how far (blocks) a blaze drifts from its spawner
  const BLAZE_DRIFT = 1.6; // blocks per second
  const BLAZE_SHOOT = 2.6; // seconds between fireballs
  const FIREBALL_SPEED = 6.5; // flies straight, unlike the stars
  const WATCH_DEPTH = 6; // how far down a Watcher's cone of vision reaches
  const WATCH_SPREAD = 0.5; // the cone widens this much each side per block down
  const WATCH_CYCLE = 3; // seconds for its eye to open and shut once…
  const WATCH_OPEN = 1.2; // …of which it's open this long
  const WARP_TIME = 0.45; // seconds the camera takes to glide to the next Blink
  const CHASE_SPEED = 6.6; // a woken end watcher; a bit slower than you run
  const GLITCH_EVERY = 2.2; // a corrupted one also jumps ahead this often…
  const GLITCH_HOP = 2; // …by this many blocks, so it keeps up with you
  const ENDER_NOTICE = 7; // enderman teleports when you get this close…
  const ENDER_AHEAD = 3.5; // …to this far in front of you
  const MOB_W = 0.8;
  const MOB_H = 1.8;

  const STORE_KEY = "blockdash_levels_v1";
  const BEST_KEY = "blockdash_best_v1";
  const BAG_KEY = "blockdash_bag_v1";
  const HERO_KEY = "blockdash_hero_v1";

  // Money. Picking these up pays coins (which is also the level's score);
  // megatite pays megacoins instead.
  const COIN_VALUE = { d: 10, "+": 15, $: 20, [FISH]: 10 };
  const MEGATITE_PAYS = 30;
  const COINS_PER_MEGACOIN = 2;
  // The coin shop. A better sword means fewer stomps to beat the boss; you
  // always fight with the best one you own. (Dearer since 2026-12-24, his call:
  // the price should match what it does. All 5 levels pay up to 390 coins.)
  const SWORDS = [
    null,
    { key: "swordStone", name: "Stone sword", cost: 100, hits: 4 },
    { key: "swordIron", name: "Iron sword", cost: 300, hits: 3 },
    { key: "swordDiamond", name: "Diamond sword", cost: 1000, hits: 2 },
  ];
  const SHIELD_COST = 150;
  const SHIELD_TIME = 2; // seconds nothing can hurt you after a shield saves you
  const MEGA_COST = 30; // megacoins to unlock one mega block
  // What each mega does. Blocks not listed with a power just glow: they
  // act exactly like the ordinary block.
  const MEGA_POWER = {
    8: "Explodes when you come within a block of it, not just on touch",
    0: "Bounces you much higher than a normal slime",
    "&": "A bush in bloom. Just decoration",
    d: "Pays double: 20 coins", "+": "Pays double: 30 coins", $: "Pays double: 40 coins",
    "@": "Pays double: 60 megacoins",
    r: "Counts as 2 blaze rods", 9: "Counts as 2 ender pearls", o: "Counts as 2 eyes of ender",
    T: "Explodes when you come within a block of it, not just on touch",
    b: "Super fast for twice as long: 6 seconds",
    w: "Slows you for twice as long: 6 seconds",
    L: "Burns you from a block away, not just on touch",
    U: "Burns you from a block away, not just on touch",
    D: "Burns you from a block away, not just on touch",
    F: "Burns you from a block away, not just on touch",
    f: "Wings with a ⚡ Boost button (or Shift): a burst of speed whenever it's charged",
  };
  const MEGA_GLOW = "Glows. Otherwise just like the normal block";
  const MEGA_BLOCKS = [
    ["8", MEGA_POWER[8]], ["0", MEGA_POWER[0]], ["&", MEGA_POWER["&"]],
    ...Object.entries(MEGA).map(([b, m]) => [m, MEGA_POWER[b] || MEGA_GLOW]),
  ];
  // the ones with a power come first in the shop and the Level Maker
  MEGA_BLOCKS.sort((a, b) => (a[1] === MEGA_GLOW) - (b[1] === MEGA_GLOW));
  const MEGA_LIST = MEGA_BLOCKS.map(([ch]) => ch);

  let root = document.getElementById("bd-root"); // drawOffPage swaps it for a moment

  // ---------- tiny helpers ----------

  const el = (tag, cls, html) => {
    const e = document.createElement(tag);
    if (cls) e.className = cls;
    if (html != null) e.innerHTML = html;
    return e;
  };

  // Every screen starts by clearing the page: clear("shop") and so on.
  // A different screen starts at the top of the page (it used to keep the
  // last screen's scroll, so you could land halfway down or at the bottom);
  // the same screen drawn again (the shop after buying) stays where it was;
  // back from ▶ Test or the Art Studio, the Level Maker scrolls back to
  // where you were building; and playing scrolls the level to fill the window.
  if ("scrollRestoration" in history) history.scrollRestoration = "manual"; // a reload starts at the top too
  let screenNow = null, makerY = 0;
  // The big-screen zoom makes the level as big as it can be, which can be a
  // little taller than the window: scroll down just enough that the bottom of
  // the level shows, without going past the progress bar at its top.
  const fitGame = () => {
    const game = document.getElementById("play-canvas");
    const bar = root.querySelector(".progress");
    if (!game) return;
    const down = Math.min(game.getBoundingClientRect().bottom + 8 - innerHeight,
      (bar || game).getBoundingClientRect().top - 8);
    if (down > 0) scrollBy(0, down);
  };
  // Drawing by dragging, the same in every editor. A fast drag skips squares, so
  // the ones in between are filled in, and only the finger that started it draws.
  //   cellAt(e): the square under the pointer
  //   start(cell, e): give false if this press isn't the start of a stroke
  //   draw(cells): the new squares     end(): let go
  const strokes = (canvas, { cellAt, start, draw, end }) => {
    let last = null, id = null;
    canvas.addEventListener("pointerdown", (e) => {
      if (last) return;
      const c = cellAt(e);
      if (start(c, e) === false) return;
      last = c;
      id = e.pointerId;
      if (canvas.setPointerCapture) canvas.setPointerCapture(id);
      draw([c]);
    });
    canvas.addEventListener("pointermove", (e) => {
      if (!last || e.pointerId !== id) return;
      const c = cellAt(e), steps = Math.max(Math.abs(c.x - last.x), Math.abs(c.y - last.y));
      if (!steps) return;
      const cells = Array.from({ length: steps }, (_, i) => ({
        x: Math.round(last.x + ((c.x - last.x) * (i + 1)) / steps), y: Math.round(last.y + ((c.y - last.y) * (i + 1)) / steps) }));
      last = c;
      draw(cells);
    });
    const stop = (e) => {
      if (!last || (e && e.pointerId !== id)) return;
      last = id = null;
      if (end) end();
    };
    for (const n of ["pointerup", "pointercancel", "lostpointercapture"]) canvas.addEventListener(n, stop);
    return () => stop(); // to end one early
  };
  // The Level Maker saves once a stroke, not once a square. This saves what's
  // been drawn so far, if you leave in the middle of one.
  let saveStroke = null;
  window.addEventListener("pagehide", () => { if (saveStroke) saveStroke(); });

  const clear = (screen) => {
    if (saveStroke) saveStroke();
    saveStroke = null;
    if (screenNow === "level maker") makerY = scrollY;
    const backToMaker = screen === "level maker" && (screenNow === "test play" || screenNow === "art studio");
    root.innerHTML = "";
    document.title = ["menu", "play"].includes(screen) ? "Block Dash"
      : ({ "level maker menu": "My Levels", "levels by players": "Shared Levels" }[screen]
        || screen.replace(/\b[a-z]/g, (c) => c.toUpperCase())) + " · Block Dash";
    if (screen !== screenNow) {
      scrollTo(0, 0);
      // (once the Level Maker is drawn again, so there's room to scroll)
      if (backToMaker) requestAnimationFrame(() => scrollTo(0, makerY));
      if (screen === "play" || screen === "test play") requestAnimationFrame(fitGame);
    }
    screenNow = screen;
    window.BDWeirdLook.set(weirdOn() && !WEIRD_NOT.includes(screen));
    window.BDWeirdFall.set(weirdOn() && !WEIRD_NOT.includes(screen));
    window.BDWeirdWords.set(weirdOn() && !WEIRD_NOT.includes(screen));
    window.BDWeirdTasks.set(weirdOn() && !WEIRD_NOT.includes(screen), () => { setWeird(false); toast("😎 The Weird Update is off"); showMenu(); });
    window.BDWeirdAds.menu(weirdOn() && screen !== "play" && !WEIRD_NOT.includes(screen));
  };

  const toast = (msg) => {
    const t = el("div", "toast", msg);
    document.body.appendChild(t);
    setTimeout(() => t.remove(), 1800);
  };

  const clamp = (v, lo, hi) => (v < lo ? lo : v > hi ? hi : v);

  // ---------- storage ----------

  const loadLevels = () => {
    try {
      const raw = localStorage.getItem(STORE_KEY);
      const arr = raw ? JSON.parse(raw) : [];
      return Array.isArray(arr) ? arr : [];
    } catch (e) {
      return [];
    }
  };

  const saveLevels = (levels) => {
    try {
      localStorage.setItem(STORE_KEY, JSON.stringify(levels));
      return true;
    } catch (e) {
      toast("Could not save (storage full?)");
      return false;
    }
  };

  const getBest = (name) => {
    try {
      return (JSON.parse(localStorage.getItem(BEST_KEY) || "{}")[name]) || 0;
    } catch (e) {
      return 0;
    }
  };

  // a level counts as beaten once it's won: winning saves it in the best scores
  const beaten = (name) => {
    try {
      return name in (JSON.parse(localStorage.getItem(BEST_KEY) || "{}") || {});
    } catch (e) {
      return false;
    }
  };

  const setBest = (name, score) => {
    try {
      const all = JSON.parse(localStorage.getItem(BEST_KEY) || "{}");
      if (!(all[name] > score)) {
        all[name] = score;
        localStorage.setItem(BEST_KEY, JSON.stringify(all));
      }
    } catch (e) { /* ignore */ }
  };

  // ---------- ghosts ----------
  // Your best run on each level, replayed as a see-through blue copy of you.
  // Kept apart from the levels, and only the newest few, so ghosts never
  // crowd out level saves in the browser's storage.
  const GHOST_KEY = "blockdash_ghosts_v1";
  const GHOST_ON_KEY = "blockdash_ghost_on";
  const GHOST_EVERY = 6; // record a spot every 6 game steps (20 a second)
  const GHOST_MAX = 4000; // spots: about 3 minutes
  const GHOST_KEEP = 30; // levels
  const GHOST_BONUS = 10; // coins for beating it

  // keyed by the level's blocks too, so an edited level starts a fresh ghost.
  // Each mode has its own ghost. Normal's key has no mode in it, so ghosts
  // from before there were modes still work.
  const ghostKey = (lvl, mode) => {
    const str = lvl.name + "|" + lvl.rows.join("/");
    let h = 0;
    for (let i = 0; i < str.length; i++) h = (h * 31 + str.charCodeAt(i)) | 0;
    return (h >>> 0).toString(36) + (mode === "normal" ? "" : "-" + mode);
  };
  const loadGhosts = () => {
    try { return JSON.parse(localStorage.getItem(GHOST_KEY) || "{}") || {}; } catch (e) { return {}; }
  };
  const saveGhost = (key, g) => {
    const all = loadGhosts();
    all[key] = g;
    Object.keys(all).sort((a, b) => (all[b].at || 0) - (all[a].at || 0))
      .slice(GHOST_KEEP).forEach((k) => delete all[k]);
    try { localStorage.setItem(GHOST_KEY, JSON.stringify(all)); } catch (e) { /* no room: keep the old one */ }
  };
  const ghostOn = () => {
    try { return localStorage.getItem(GHOST_ON_KEY) !== "0"; } catch (e) { return true; }
  };
  // Does run a beat the saved best b? Finishing beats not finishing, then
  // faster wins; otherwise reaching the boss, then getting further.
  const beats = (a, b) => {
    if (a.done !== b.done) return a.done;
    if (a.done) return a.t < b.t;
    if (a.boss !== b.boss) return a.boss;
    return a.far > b.far + 1;
  };

  // "Leave my sword at home": fight the boss bare-handed even though you own
  // a sword. Kept outside the bag, because loadBag only keeps the bag's own fields.
  const SWORD_HOME_KEY = "blockdash_sword_home";
  const swordAtHome = () => {
    try { return localStorage.getItem(SWORD_HOME_KEY) === "1"; } catch (e) { return false; }
  };
  const setSwordAtHome = (on) => {
    try { localStorage.setItem(SWORD_HOME_KEY, on ? "1" : "0"); } catch (e) { /* ignore */ }
  };

  // The bag: blaze rods, ender pearls and eyes of ender you're carrying.
  // Unlike diamonds it is kept from level to level and between visits.
  const loadBag = () => {
    let b = {};
    try { b = JSON.parse(localStorage.getItem(BAG_KEY) || "{}") || {}; } catch (e) { /* empty bag */ }
    const n = (v) => (Number.isFinite(v) && v > 0 ? Math.floor(v) : 0);
    return {
      rods: n(b.rods), pearls: n(b.pearls), eyes: n(b.eyes),
      coins: n(b.coins), mega: n(b.mega), shields: n(b.shields),
      sword: Math.min(n(b.sword), SWORDS.length - 1),
      unlocked: Array.isArray(b.unlocked) ? b.unlocked.filter((k) => TILES[k] && TILES[k].mega) : [],
      // songs with their mega upgrade
      songs: Array.isArray(b.songs) ? b.songs.filter((k) => window.BDMusic.SONGS[k] && k !== "off") : [],
      // mega backgrounds bought in the shop
      bgs: Array.isArray(b.bgs) ? b.bgs.filter((k) => window.BDArt.BACKGROUNDS.some((x) => x.mega && x.key === k)) : [],
    };
  };

  const saveBag = (bag) => {
    try { localStorage.setItem(BAG_KEY, JSON.stringify(bag)); } catch (e) { /* ignore */ }
    window.BDBadges.coins(bag.coins);
    window.BDMusic.setUpgrades(bag.songs);
  };

  // ---------- grid helpers ----------

  const newGrid = (width) => {
    const g = Array.from({ length: H }, () => Array(width).fill(AIR));
    for (let x = 0; x < width; x++) g[H - 1][x] = "g"; // start with a floor
    g[H - 2][2] = "P";
    return g;
  };

  const gridToRows = (g) => g.map((r) => r.join(""));

  const rowsToGrid = (rows) => {
    const width = Math.max(...rows.map((r) => r.length));
    return Array.from({ length: clamp(rows.length, H, MAX_H) }, (_, y) => {
      const row = rows[y] || "";
      return Array.from({ length: width }, (_, x) => {
        const ch = row[x];
        return ch && (TILES[ch] || ch === AIR || isMine(ch)) ? ch : AIR;
      });
    });
  };

  // A layer made the same size as its level: rows are added or cut at the top
  // (the floor stays put), columns at the right.
  const fitLayer = (g, width, height) => {
    const rows = g.length > height ? g.slice(g.length - height)
      : [...Array.from({ length: height - g.length }, () => Array(width).fill(AIR)), ...g];
    return resizeGrid(rows, width);
  };
  const layerRows = (g) => (g.some((r) => r.some((ch) => ch !== AIR)) ? gridToRows(g) : undefined);
  // Draws the background layer's blocks in columns x0..x1 and rows y0..y1,
  // darkened so they sit behind. ox shifts it (the play screen's scroll).
  // a Tree square draws a big tree growing up from it, centred on it
  const drawTree = (ctx, ch, px, py, ts) =>
    Art.drawSprite(ctx, ch, px - ts * (TREE_W - 1) / 2, py - ts * (TREE_H - 1), ts * TREE_W, ts * TREE_H);
  // Big things: one square in the grid, drawn BIG blocks wide and tall, growing
  // up from it. In the background and foreground layers they're drawn after the
  // other blocks, so walls don't cover them. In the level the hallway comes first
  // (behind: true), and the Computer screen, so they can never hide a block or a spike you could hit.
  // The Glitchy link: a little glitching window with the game's address in it,
  // w wide, floating around (cx, cy)
  const LINK_TEXT = "https://pickright2.com/blockdash.html";
  const drawLink = (ctx, cx, cy, w, t) => {
    const h = w * 0.17, u = w / 100;
    const x = cx - w / 2, y = cy - h / 2 + Math.sin(t * 1.7) * h * 0.12;
    const slip = window.BDEffects.calm() ? 9 : Math.floor(t * 7) % 9; // now and then a strip of it slides sideways
    ctx.save();
    ctx.fillStyle = "#21e6ff"; ctx.fillRect(x - u, y + u * 0.6, w, h);
    ctx.fillStyle = "#ff2bd6"; ctx.fillRect(x + u, y - u * 0.6, w, h);
    ctx.fillStyle = "#15121f"; ctx.fillRect(x, y, w, h);
    ctx.fillStyle = "#6a4fc4"; ctx.fillRect(x, y, w, h * 0.24);
    ctx.fillStyle = "#ff3b3b"; ctx.fillRect(x + w - h * 0.2, y + h * 0.05, h * 0.14, h * 0.14);
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.font = `bold ${w * 0.038}px ui-monospace, monospace`;
    const ty = y + h * 0.62, most = w * 0.94;
    ctx.globalAlpha = 0.7;
    ctx.fillStyle = "#ff2bd6"; ctx.fillText(LINK_TEXT, cx + u * 0.5, ty, most);
    ctx.fillStyle = "#21e6ff"; ctx.fillText(LINK_TEXT, cx - u * 0.5, ty, most);
    ctx.globalAlpha = 1;
    ctx.fillStyle = "#eaf6ff"; ctx.fillText(LINK_TEXT, cx, ty, most);
    ctx.fillRect(cx - w * 0.43, ty + h * 0.2, w * 0.86, Math.max(1, u * 0.4)); // underlined, like a link
    if (slip < 2) {
      ctx.fillStyle = slip ? "#21e6ff" : "#ff2bd6";
      ctx.fillRect(x + (slip ? -4 : 3) * u, y + h * (slip ? 0.35 : 0.78), w * 0.4, h * 0.07);
      ctx.fillRect(x + w * 0.62, y + h * (slip ? 0.85 : 0.3), w * 0.42, h * 0.05);
    }
    ctx.restore();
  };
  // The Computer screen (his idea): it says a secret code, then glitches and
  // shuts down. (x, y) is its top left, u one of its pixels (16 to a block; it's
  // 80 x 48), since: how long ago it started to glitch (less than 0: not yet).
  const FONT = { S: "011100010001110", E: "111100110100111", C: "111100100100111", R: "110101110101101", T: "111010010010010", O: "111101101101111", D: "110101101101110",
    5: "111100110001110", 2: "111001111100111", 3: "111001011001111", 7: "111001010010010", 8: "111101111101111", 9: "111101111001110", "?": "110001010000010", ".": "000000000000010", " ": "000000000000000" }; // 3 wide, 5 tall
  const SCREEN_WORDS = [["SECRET CODE", 18, 9, 1, "#1f9c48"], ["5523...", 12, 20, 2, "#3dff6e"]]; // words, x, y, how big, colour
  const SCREEN_OFF = 0.9; // seconds of glitching before it shuts down
  // code: it's the Secret code screen, saying these numbers
  const drawScreen = (ctx, x, y, u, t, since, shade, code) => {
    const box = (bx, by, w, h, c) => { // whole pixels, so there are no seams
      const l = Math.round(x + bx * u), p = Math.round(y + by * u);
      ctx.fillStyle = c;
      ctx.fillRect(l, p, Math.round(x + (bx + w) * u) - l, Math.round(y + (by + h) * u) - p);
    };
    const parts = [[0, 0, 80, 41, code ? "#8a6414" : "#5c606e"], [1, 1, 78, 38, code ? "#e0b030" : "#8b8f9c"], [3, 3, 74, 34, "#050607"], [36, 41, 8, 4, "#4a4d59"], [26, 45, 28, 3, "#5c606e"]];
    for (const p of parts) box(...p);
    const off = since >= SCREEN_OFF, bad = since >= 0 && !off;
    box(72, 38, 3, 1, off ? "#5a1414" : "#3dff6e"); // its little light
    if (!off) {
      box(3, 3, 74, 34, "#06160d");
      const tick = bad ? (window.BDEffects.calm() ? 1 : 1 + Math.floor(since * 8)) : 0;
      const any = (n) => { const v = Math.sin(n * 127.1 + tick * 311.7) * 43758.5; return v - Math.floor(v); };
      for (const [words, wx, wy, big, color] of code ? [SCREEN_WORDS[0], [code, 9, 20, 2, "#3dff6e"]] : SCREEN_WORDS) {
        for (let r = 0; r < 5; r++) { // a row of the words at a time: glitching, each slides its own way
          const slip = bad ? Math.round((any(wy + r) - 0.5) * 14) : 0;
          [...words].forEach((l, i) => {
            for (let c = 0; c < 3; c++) {
              if (FONT[l][r * 3 + c] !== "1") continue;
              const px = wx + (i * 4 + c) * big + slip;
              if (px >= 3 && px + big <= 77) box(px, wy + r * big, big, big, bad && any(wy + r + 40) > 0.6 ? (r % 2 ? "#ff2bd6" : "#21e6ff") : color);
            }
          });
        }
      }
      if (bad) {
        for (let i = 0; i < 6; i++) box(3 + Math.floor(any(i) * 54), 4 + Math.floor(any(i + 10) * 30), 6 + Math.floor(any(i + 20) * 14), 2, ["#ff2bd6", "#21e6ff", "#6a4fc4"][i % 3]);
      } else if (!code && t % 1 < 0.5) box(68, 20, 5, 10, "#3dff6e"); // waiting for the next number
    } else if (since < SCREEN_OFF + 0.35) { // the picture squashes into a line, and the line into nothing
      const k = (since - SCREEN_OFF) / 0.35, w = k < 0.4 ? 74 : 74 * (1 - k) / 0.6, h = k < 0.4 ? Math.max(1, 20 * (1 - k / 0.4)) : 1;
      box(40 - w / 2, 20 - h / 2, w, h, "#b8ffd0");
    }
    if (shade) for (const [a, b, w, h] of [parts[0], parts[3], parts[4]]) box(a, b, w, h, `rgba(0, 0, 0, ${shade})`);
  };
  const isBig = (ch) => !!BIG[baseOf(ch)];
  const drawBigs = (ctx, g, x0, x1, ts, ox, t, { lookOf = (x, y) => g[y][x], shade = 0, behind = null, noLink = false, clock = null } = {}) => {
    const found = [];
    for (let y = 0; y < g.length; y++) {
      for (let x = Math.max(0, x0 - 5); x <= Math.min(g[0].length - 1, x1 + 5); x++) if (isBig(g[y][x]) && (behind === null || BEHIND.includes(baseOf(g[y][x])) === behind)) found.push([x, y]);
    }
    const left = (x, n) => (x - (n - 1) / 2) * ts + ox;
    for (const [x, y] of found) {
      const kind = baseOf(g[y][x]);
      if (!BEHIND.includes(kind)) continue;
      const n = BIG[kind];
      // (with no clock, in the Level Maker, it does it over and over)
      if (kind === SCREEN) drawScreen(ctx, left(x, n), (y - 2) * ts, ts / 16, t, clock ? clock(x, y) : (t % 6) - 3.5, shade);
      else if (kind === CODE_SCREEN) drawScreen(ctx, left(x, n), (y - 2) * ts, ts / 16, t, -1, shade, "5523????");
      else Art.drawSprite(ctx, lookOf(x, y), left(x, n), (y + 1 - n) * ts, n * ts, n * ts);
      if (shade && kind === HALLWAY) { ctx.fillStyle = `rgba(0, 0, 0, ${shade})`; ctx.fillRect(left(x, n), (y + 1 - n) * ts, n * ts, n * ts); }
      if (behind) continue; // the other blocks are still to come
      // decorations and items in front of it: a chair, a sign, a diamond
      for (let yy = Math.max(0, y + 1 - n); yy <= y; yy++) {
        for (let xx = Math.max(0, x - 2); xx <= Math.min(g[0].length - 1, x + 2); xx++) {
          const b = baseOf(g[yy][xx]);
          if (b !== TREE && !BEHIND.includes(b) && (DECOR.includes(b) || "d$+@".includes(b))) drawTile(ctx, lookOf(xx, yy), xx * ts + ox, yy * ts, ts, t, false);
        }
      }
    }
    // the Dark essence floats up and down, just over the ground
    for (const [x, y] of found) {
      if (baseOf(g[y][x]) === LINK && !noLink) drawLink(ctx, (x + 0.5) * ts + ox, (y + 0.5) * ts, LINK_W * ts, t);
      if (baseOf(g[y][x]) !== ESSENCE) continue;
      const n = BIG[ESSENCE];
      Art.drawSprite(ctx, lookOf(x, y), left(x, n), (y + 1 - n - 0.3 + 0.3 * Math.sin(t * 1.8)) * ts, n * ts, n * ts);
    }
  };
  const drawBackLayer = (ctx, g, x0, x1, y0, y1, ts, ox, t, clock) => {
    for (let y = Math.max(0, y0); y <= Math.min(g.length - 1, y1); y++) {
      for (let x = Math.max(0, x0); x <= Math.min(g[0].length - 1, x1); x++) {
        const ch = g[y][x];
        if (ch === AIR) continue;
        const tall = isTall(ch);
        if (baseOf(ch) === TREE) { drawTree(ctx, ch, x * ts + ox, y * ts, ts); continue; }
        if (isBig(ch)) continue;
        if (tall) Art.drawSprite(ctx, ch, x * ts + ox, (y - 1) * ts, ts, ts * 2);
        else drawTile(ctx, overOf(ch) || ch, x * ts + ox, y * ts, ts, t, false);
        ctx.fillStyle = "rgba(0, 0, 0, 0.38)";
        ctx.fillRect(x * ts + ox, (tall ? y - 1 : y) * ts, ts, tall ? ts * 2 : ts);
      }
    }
    drawBigs(ctx, g, x0, x1, ts, ox, t, { shade: 0.2, clock });
  };

  // The foreground layer, the same way but bright and in front of everything.
  // It hides you completely when you're behind it (his choice: secret passages).
  const drawFrontLayer = (ctx, g, x0, x1, y0, y1, ts, ox, t, clock) => {
    for (let y = Math.max(0, y0); y <= Math.min(g.length - 1, y1); y++) {
      for (let x = Math.max(0, x0); x <= Math.min(g[0].length - 1, x1); x++) {
        const ch = g[y][x];
        if (ch === AIR) continue;
        const tree = baseOf(ch) === TREE, tall = isTall(ch);
        if (isBig(ch)) continue;
        if (tree) drawTree(ctx, ch, x * ts + ox, y * ts, ts);
        else if (tall) Art.drawSprite(ctx, ch, x * ts + ox, (y - 1) * ts, ts, ts * 2);
        else drawTile(ctx, overOf(ch) || ch, x * ts + ox, y * ts, ts, t, false);
      }
    }
    drawBigs(ctx, g, x0, x1, ts, ox, t, { clock });
  };

  const resizeGrid = (g, width) =>
    g.map((row) =>
      Array.from({ length: width }, (_, x) => (x < row.length ? row[x] : AIR)),
    );

  // The arena a level gets until someone draws their own: a floor, a start
  // and three Boss platforms stepping up toward the boss's head.
  const defaultArena = (bg) => {
    const floor = { nether: "n", end: "e", endStorage: "e", deepCave: "p" }[window.BDArt.bgBase(bg)] || "g";
    const g = Array.from({ length: H }, (_, y) => Array(ARENA_W).fill(y === H - 1 ? floor : AIR));
    g[H - 2][2] = "P";
    for (const [x, y] of BOSS_PLATS) g[y][x] = "J";
    return g;
  };
  const arenaGrid = (rows, bg) =>
    (Array.isArray(rows) && rows.length ? resizeGrid(rowsToGrid(rows.map(String)), ARENA_W) : defaultArena(bg));

  // The fake crash's arena until someone draws their own: a floor, a start,
  // stone steps and two End portals in front of the Galactic Monstrosity.
  const defaultCrashArena = () => {
    const g = Array.from({ length: H }, (_, y) => Array(ARENA_W).fill(y === H - 1 ? "e" : AIR));
    g[H - 2][2] = "P";
    for (const [x, y] of BOSS_PLATS) g[y][x] = "e";
    g[4][ARENA_W - 10] = "E";
    g[H - 2][ARENA_W - 10] = "E";
    return g;
  };
  // It can be longer than the boss arena (never shorter): the monster waits at the far end.
  const crashArenaGrid = (rows) => {
    if (!Array.isArray(rows) || !rows.length) return defaultCrashArena();
    const g = rowsToGrid(rows.map(String));
    return resizeGrid(g, clamp(g[0].length, ARENA_W, 400));
  };
  // The Zombie trap's plains until someone draws their own: a grassy floor,
  // a start, and a couple of little hills. The zombie's portal opens in the
  // sky at PLAINS_PORTAL. One screen wide, like the boss arena.
  const PLAINS_PORTAL = { x: 15, y: 2 };
  const defaultPlains = () => {
    const g = Array.from({ length: H }, (_, y) => Array(ARENA_W).fill(y === H - 1 ? "g" : AIR));
    for (const [x0, x1, top] of [[6, 8, H - 2], [14, 15, H - 2], [15, 15, H - 3]]) {
      for (let x = x0; x <= x1; x++) for (let y = top; y < H - 1; y++) g[y][x] = "g";
    }
    g[H - 2][2] = "P";
    // flowers grow on the plains
    for (const [x, f] of [[4, 0], [10, 1], [12, 3], [18, 2], [20, 0]]) g[H - 2][x] = FLOWERS[f];
    return g;
  };
  // The Mini game arena until someone draws their own: a floor, two ledges,
  // and the Start (player 2 starts at the mirror spot on the other side).
  const defaultMiniArena = () => {
    const g = Array.from({ length: H }, (_, y) => Array(ARENA_W).fill(y === H - 1 ? "s" : AIR));
    for (const [x0, x1, y] of [[3, 6, H - 5], [ARENA_W - 7, ARENA_W - 4, H - 5], [9, 12, H - 8]]) for (let x = x0; x <= x1; x++) g[y][x] = "s";
    g[H - 2][3] = "P";
    return g;
  };
  // The Box arena until someone builds their own: inside a cardboard box,
  // with steps and a scratching post up to the open top (the way out), and
  // a few fish.
  const defaultBoxArena = () => {
    const g = Array.from({ length: H }, (_, y) => Array(ARENA_W).fill(AIR));
    for (let y = 0; y < H; y++) g[y][0] = g[y][ARENA_W - 1] = CARDBOARD;
    for (let x = 0; x < ARENA_W; x++) g[H - 1][x] = CARDBOARD;
    for (const [x0, y] of [[4, 9], [8, 7], [12, 5], [16, 3]]) {
      for (let x = x0; x < x0 + 3; x++) g[y][x] = CARDBOARD;
      g[y - 1][x0 + 1] = FISH;
    }
    // and an easy way out: a scratching post up the far side, right to the top
    for (let y = 0; y < H - 1; y++) g[y][ARENA_W - 2] = SCRATCH_POST;
    g[H - 2][2] = "P";
    return g;
  };
  const boxArenaGrid = (rows) =>
    (Array.isArray(rows) && rows.length ? resizeGrid(rowsToGrid(rows.map(String)), ARENA_W) : defaultBoxArena());
  // The Sift, until someone builds their own: pink ground, glow plants, a few
  // souls, two mobs for them to corrupt, and the Sift portal home at the far end.
  const defaultSiftArena = () => {
    const g = Array.from({ length: H }, () => Array(ARENA_W).fill(AIR));
    for (let x = 0; x < ARENA_W; x++) { g[H - 1][x] = SIFT_BLOCKS[0]; }
    for (const x of [4, 9, 15]) g[H - 2][x] = GLOW_PLANT;
    for (let x = 7; x < 11; x++) g[H - 5][x] = SIFT_BLOCKS[2];
    for (const [x, y] of [[6, 4], [12, 3], [17, 5]]) g[y][x] = SOUL;
    g[H - 2][11] = SLIME_MOB;
    g[H - 2][16] = SKELETON;
    g[H - 2][ARENA_W - 2] = SIFT_PORTAL;
    g[H - 2][2] = "P";
    return g;
  };
  // The Sift can be longer than one screen (his ask, 2026-12-20): at least ARENA_W, up to a level's 400
  const siftArenaGrid = (rows) => {
    if (!Array.isArray(rows) || !rows.length) return defaultSiftArena();
    const g = rowsToGrid(rows.map(String));
    return resizeGrid(g, clamp(g[0].length, ARENA_W, 400));
  };
  // The Tiny arena (Mysterious potion), until someone builds their
  // own: just a grass floor. In play every block of it is giant.
  const defaultTinyArena = () => {
    const g = Array.from({ length: H }, () => Array(ARENA_W).fill(AIR));
    g[H - 1].fill("g");
    return g;
  };
  const tinyArenaGrid = (rows) =>
    (Array.isArray(rows) && rows.length ? resizeGrid(rowsToGrid(rows.map(String)), ARENA_W) : defaultTinyArena());
  // Being tiny happens right where you drank (his design): the Tiny arena is a
  // copy of that part of the level, there to edit and carve. This is the part:
  // ARENA_W wide and a screen tall, with the potion TINY_BEFORE blocks along.
  const TINY_BEFORE = 13;
  const tinySpot = (g, pot) => ({
    x: clamp(pot.x - TINY_BEFORE, 0, Math.max(0, g[0].length - ARENA_W)),
    y: clamp(pot.y - (H - 4), 0, Math.max(0, g.length - H)),
  });
  // the first Mysterious potion you come to
  const firstPotion = (g) => {
    for (let x = 0; x < g[0].length; x++) for (let y = 0; y < g.length; y++) if (baseOf(g[y][x]) === POTION) return { x, y };
    return null;
  };
  const tinyCopy = (g, pot) => {
    const at = tinySpot(g, pot);
    return Array.from({ length: H }, (_, y) => Array.from({ length: ARENA_W }, (_, x) => {
      const ch = (g[at.y + y] || [])[at.x + x];
      return !ch || baseOf(ch) === POTION || baseOf(ch) === "P" ? AIR : ch;
    }));
  };
  // drawn by someone, and not just the plain grass floor it used to start as
  const tinyDrawn = (rows) => Array.isArray(rows) && rows.length > 0 &&
    gridToRows(tinyArenaGrid(rows)).join() !== gridToRows(defaultTinyArena()).join();
  // Its cracks and tunnels, carved with the ⛏ Carving pen: for each block
  // ("x,y" in the Tiny arena) 16 rows of 4 hex digits, one bit per pixel
  // (set: carved out). And its tiny diamonds: "x,y" pixel squares.
  const TINY_MAX_H = MAX_H; // (the arena is H tall; a little room in case that ever changes)
  const cleanCracks = (c) => {
    const out = {};
    if (!c || typeof c !== "object") return out;
    for (const [k, v] of Object.entries(c)) {
      const m = /^(\d+),(\d+)$/.exec(k);
      if (!m || +m[1] >= ARENA_W || +m[2] >= TINY_MAX_H) continue;
      if (typeof v !== "string" || !/^[0-9a-f]{64}$/.test(v) || /^0+$/.test(v)) continue;
      out[k] = v;
    }
    return out;
  };
  // Its mini blocks: a block the size of tiny you, on one pixel square:
  // { "x,y": block }
  const cleanMinis = (m) => {
    const out = {};
    if (!m || typeof m !== "object") return out;
    for (const [k, v] of Object.entries(m)) {
      const mm = /^(\d+),(\d+)$/.exec(k);
      if (!mm || +mm[1] >= ARENA_W * 16 || +mm[2] >= TINY_MAX_H * 16) continue;
      if (typeof v !== "string" || [...v].length !== 1 || !(TILES[baseOf(v)] || isMine(v))) continue;
      out[k] = v;
      if (Object.keys(out).length >= 600) break;
    }
    return out;
  };
  const cleanGems = (g) => (Array.isArray(g) ? [...new Set(g.map(String).filter((k) => {
    const m = /^(\d+),(\d+)$/.exec(k);
    return m && +m[1] < ARENA_W * 16 && +m[2] < TINY_MAX_H * 16;
  }))].slice(0, 300) : []);
  // Inside the giant vacuum (what you see while you spam your way out),
  // until someone builds their own: just the fan, in the middle.
  const defaultVacInside = () => {
    const g = Array.from({ length: H }, () => Array(ARENA_W).fill(AIR));
    g[4][Math.floor(ARENA_W / 2)] = FAN;
    return g;
  };
  const vacInsideGrid = (rows) =>
    (Array.isArray(rows) && rows.length ? resizeGrid(rowsToGrid(rows.map(String)), ARENA_W) : defaultVacInside());
  const miniArenaGrid = (rows) =>
    (Array.isArray(rows) && rows.length ? resizeGrid(rowsToGrid(rows.map(String)), ARENA_W) : defaultMiniArena());

  // ----- Boss fights, places and dimensions -----
  // Everywhere a level can send you, in one list (his three groups). Saving,
  // sharing, copying and the Level Maker all go through this list, so a new
  // one is one more entry here.
  //   key: the Level Maker's name for it    field: where the level keeps its blocks
  //   share: its letters in a share code   portals: the blocks that take you there
  //   build: its grid from saved rows (or the starting one)
  //   hide: blocks the palette hides while you build it
  //   bgField: where its own background is kept (none: bgNote says why it can't change)
  //   long / tall: whether it can be longer / taller than one screen
  const PLACES = [
    { key: "arena", group: "boss", emoji: "💥", name: "Boss arena", field: "arena", share: "a", portals: ["G"],
      build: (rows, bg) => arenaGrid(rows, bg), hide: () => LEVEL_ONLY, bgField: "arenaBg" },
    { key: "crash", group: "boss", emoji: "🌌", name: "Crash arena", field: "crashArena", share: "c", portals: [CRASH],
      build: (rows) => crashArenaGrid(rows), hide: () => CRASH_HIDE, bgField: "crashBg", long: true },
    { key: "plains", group: "boss", emoji: "🌾", name: "Plains arena", field: "plains", share: "pl", portals: [ZOMBIE_TRAP],
      build: (rows) => plainsGrid(rows), hide: () => PLAINS_HIDE, bgNote: "The plains always have the Overworld sky" },
    { key: "mini", group: "dimension", emoji: "🕹️", name: "Mini game arena", field: "mini", share: "mg", portals: [MINIGAME],
      build: (rows) => miniArenaGrid(rows), hide: () => PLAINS_HIDE + "KO" + LAG + NEW_AREA, bgNote: "The mini game picks its own sky: night for lasers, space for meteors" },
    { key: "box", group: "place", emoji: "📦", name: "Box arena", field: "box", share: "bx", portals: [BOX],
      build: (rows) => boxArenaGrid(rows), hide: () => PLAINS_HIDE + BOX, bgNote: "The Box arena is always inside a cardboard box" },
    { key: "vac", group: "place", emoji: "🌀", name: "Inside the vacuum", field: "vac", share: "vc", portals: [VACUUM],
      build: (rows) => vacInsideGrid(rows), hide: () => PLAINS_HIDE + "KO" + LAG + NEW_AREA + BOX + VACUUM + "P", bgNote: "Inside the vacuum always looks like inside the vacuum" },
    { key: "sift", group: "dimension", emoji: "🌸", name: "The Sift", field: "sift", share: "sf", portals: [DEEP_PORTAL],
      build: (rows) => siftArenaGrid(rows), hide: () => PLAINS_HIDE + BOX + DEEP_PORTAL, bgNote: "The Sift always has its turquoise sky", long: true, tall: true },
    { key: "tiny", group: "place", emoji: "🧪", name: "Tiny arena", field: "tiny", share: "ty", portals: [POTION],
      build: (rows) => tinyArenaGrid(rows), hide: () => PLAINS_HIDE.replace(GROW_POTION, "") + "KO" + LAG + NEW_AREA + BOX + POTION, bgNote: "The Tiny arena's sky is the giant world itself" },
  ];
  // A level can have more than one of each boss fight (his design): every
  // Boss portal, Fake crash and Zombie trap you put in gets its own arena.
  // Fight 1 keeps the old names (arena, crashArena, plains), so old levels and
  // codes still work; fights 2 and up are arena2, crashArena2… The block
  // remembers its fight number in a note (none = fight 1). They share fight
  // 1's background.
  const MAX_FIGHTS = 4;
  for (const base of PLACES.filter((p) => p.group === "boss")) {
    base.fight = 1;
    base.base = base.key;
    for (let n = 2; n <= MAX_FIGHTS; n++) {
      PLACES.push({ ...base, key: base.key + n, field: base.field + n, share: base.share + n, name: `${base.name} ${n}`, fight: n });
    }
  }
  const placeOf = (key) => PLACES.find((p) => p.key === key);
  const kindOf = (key) => (placeOf(key) && placeOf(key).base) || key; // "arena2" → "arena"
  const FIGHT_BLOCKS = ["G", CRASH, ZOMBIE_TRAP];
  // the fight a boss block at x,y leads to, and where that fight's blocks are kept
  const fightAt = (notes, x, y) => clamp(Math.round(+(notes && notes[x + "," + y]) || 1), 1, MAX_FIGHTS);
  const fightField = (kind, n) => (placeOf(n > 1 ? kind + n : kind) || placeOf(kind)).field;
  const fightKey = (kind, n) => (n > 1 && placeOf(kind + n) ? kind + n : kind);
  const drawnRows = (rows) => Array.isArray(rows) && rows.length > 0;
  // every row of blocks you can meet in a level, wherever it sends you (not its
  // decorations, or the pictures inside the vacuum and the Tiny arena)
  const playRows = (l) => [...l.rows, ...PLACES.filter((p) => !NO_NOTES.includes(p.key)).flatMap((p) => l[p.field] || []),
    Object.values(l.tinyMinis || {}).join("")];
  // the parts of a level that aren't its own blocks (for copying a level)
  const placesData = (l) => {
    const o = {};
    for (const p of PLACES) if (drawnRows(l[p.field])) o[p.field] = l[p.field];
    for (const k of ["arenaBg", "crashBg", "back", "front", "tinyCracks", "tinyGems", "tinyMinis"]) if (l[k] !== undefined) o[k] = l[k];
    return o;
  };
  // ----- 🎼 Music Maker -----
  // Songs are built from premade pieces, like a level from blocks: a row of
  // boxes, one bar each, and every box gets a tune piece (moved up or down if
  // you like) and a drum beat. The pieces live in blockdash-music.js (MAKER).
  const SPOOKY_SONGS = ["boss", "nether", "fortress", "spooky", "final", "glitch", "end", "rain"];
  // a song to start from: a tune, the tune again higher, a second tune, a drum
  // roll, and an ending
  const surpriseSong = (mood = "happy", bpm = 128) => {
    const { TUNES } = window.BDMusic.MAKER;
    const lively = ["hop", "rocket", "wave", "fanfare", "shout", "stomp", "jumpy", "twirl", "ding", "parachute"];
    const pick = (list) => list[Math.floor(Math.random() * list.length)];
    const a = pick(lively), b = pick(lively.filter((t) => t !== a)), c = pick(["sparkle", "long", "ding", "twirl"]);
    const beat = mood === "spooky" ? pick(["march", "soft", "rock"]) : pick(["pop", "dance", "rock"]);
    const up = mood === "spooky" ? 3 : 2;
    const slots = [[a, 0], [a, up], [b, 0], [b, -1], [a, 0], [a, up], [c, 0], ["end", 0]]
      .map(([t, p], i) => ({ t, p, b: i === 6 ? "roll" : beat }));
    return { bpm, mood, sound: pick(["beep", "bell", "flute", "buzz"]), slots: slots.filter((x) => TUNES[x.t]) };
  };

  // Its own page. opts.name: show a name box starting with this name.
  // done gets (song, name), or undefined for Cancel; it decides where to go next.
  const openMusicMaker = (start, done, opts = {}) => {
    const Mu = window.BDMusic, { TUNES, BEATS, MOODS, SOUNDS, SLOTS } = Mu.MAKER;
    window.BDUsage?.did("music-maker");
    let song = cleanSong(start) || surpriseSong();
    let sel = 0; // the box new pieces go into
    const history = [];
    const remember = () => { history.push(JSON.stringify(song)); if (history.length > 60) history.shift(); };
    let playing = false;
    Mu.level("off"); // quiet until you press Play
    clear("music maker");

    const head = el("div", "row");
    head.appendChild(el("h1", null, "🎼 Music Maker"));
    head.appendChild(el("div", "spacer"));
    const playBtn = el("button", "green", "▶ Play");
    const undoBtn = el("button", "small", "↶ Undo");
    const cancelBtn = el("button", "small", "✖ Cancel");
    const doneBtn = el("button", "green", "✔ Done");
    head.append(playBtn, undoBtn, cancelBtn, doneBtn);
    root.appendChild(head);

    const top = el("div", "panel");
    const nameBox = el("input");
    if (opts.name != null) {
      const nameRow = el("div", "row");
      nameBox.value = opts.name;
      nameBox.maxLength = 30;
      nameRow.append(el("span", "hint", "Song name:"), nameBox);
      top.appendChild(nameRow);
    }
    const choiceRow = (label, table, keyOf, setTo) => {
      const row = el("div", "row tight");
      row.appendChild(el("span", "hint", label));
      for (const [k, v] of Object.entries(table)) {
        const b = el("button", "small" + (keyOf() === k ? " green" : ""), `${v.icon} ${v.name}`);
        b.onclick = () => { remember(); setTo(k); changed(); };
        row.appendChild(b);
      }
      return row;
    };
    const settingsBox = el("div");
    top.appendChild(settingsBox);
    root.appendChild(top);

    const strip = el("div", "panel");
    root.appendChild(strip);
    const palette = el("div", "panel");
    root.appendChild(palette);

    const preview = (slot) => Mu.preview({ bpm: song.bpm, mood: song.mood, sound: song.sound, slots: [slot] });
    const replay = () => { if (playing) Mu.custom(cleanSong(song)); };
    const changed = () => { replay(); draw(); };

    const tuneOf = (k) => (song.tunes && song.tunes[k]) || TUNES[k] || { name: "?", icon: "❓", notes: [] };
    // put one of your piano tunes into the song (it keeps its own copy)
    const useMine = (t) => {
      song.tunes = Object.assign({}, song.tunes, { ["u_" + t.id]: { name: t.name, icon: t.icon, notes: t.notes } });
    };
    const cards = [];
    const drawSettings = () => {
      settingsBox.textContent = "";
      settingsBox.append(
        choiceRow("Mood:", MOODS, () => song.mood, (k) => { song.mood = k; }),
        choiceRow("Sound:", SOUNDS, () => song.sound, (k) => { song.sound = k; }));
      const speedRow = el("div", "row tight");
      const speed = el("input");
      speed.type = "range"; speed.min = "60"; speed.max = "200"; speed.step = "4"; speed.value = String(song.bpm);
      speed.onchange = () => { remember(); song.bpm = +speed.value; replay(); };
      const surprise = el("button", "small", "🎲 Surprise me");
      surprise.onclick = () => { remember(); song = surpriseSong(song.mood, song.bpm); sel = 0; changed(); };
      speedRow.append(el("span", "hint", "Speed: 🐢"), speed, el("span", "hint", "🐇"), el("div", "spacer"), surprise);
      settingsBox.appendChild(speedRow);
    };
    const drawStrip = () => {
      strip.textContent = "";
      strip.appendChild(el("h2", null, "Your song"));
      strip.appendChild(el("p", "hint", "Tap a box, then tap a tune or a beat below to put it in. ⬆ ⬇ move a tune higher or lower."));
      const row = el("div");
      Object.assign(row.style, { display: "flex", flexWrap: "wrap", gap: "8px" });
      cards.length = 0;
      song.slots.forEach((slot, i) => {
        const tune = tuneOf(slot.t), beat = BEATS[slot.b];
        const card = el("div");
        Object.assign(card.style, { position: "relative", width: "112px", padding: "6px 4px", borderRadius: "6px", cursor: "pointer", textAlign: "center",
          background: i === sel ? "#4a3a7a" : "#2c2940", border: i === sel ? "3px solid #ffd54a" : "3px solid #3a3650" });
        const big = el("div", null, tune.icon);
        big.style.fontSize = "30px";
        const nm = el("div", null, tune.name);
        nm.style.fontWeight = "bold";
        const upDown = el("div");
        Object.assign(upDown.style, { display: "flex", alignItems: "center", justifyContent: "center", gap: "6px", margin: "4px 0" });
        const down = el("button", "small", "⬇"), up = el("button", "small", "⬆");
        for (const b of [down, up]) Object.assign(b.style, { padding: "2px 8px", margin: "0", minWidth: "0" });
        const lvl = el("span", "hint", slot.p > 0 ? "+" + slot.p : String(slot.p));
        down.onclick = (e) => { e.stopPropagation(); if (slot.p > -4) { remember(); slot.p--; sel = i; changed(); preview(slot); } };
        up.onclick = (e) => { e.stopPropagation(); if (slot.p < 7) { remember(); slot.p++; sel = i; changed(); preview(slot); } };
        upDown.append(down, lvl, up);
        const bars = Mu.tuneBars(tune);
        if (bars > 1) { card.style.width = `${112 + (bars - 1) * 60}px`; nm.textContent += ` (${bars} bars)`; }
        const bt = el("div", "hint", `${beat.icon} ${beat.name}`);
        const del = el("button", "small", "✖");
        Object.assign(del.style, { position: "absolute", top: "2px", right: "2px", padding: "0 5px", margin: "0", minWidth: "0", fontSize: "11px" });
        del.title = "Take this box out";
        del.onclick = (e) => {
          e.stopPropagation();
          if (song.slots.length <= 1) { toast("A song needs at least one box"); return; }
          remember(); song.slots.splice(i, 1); sel = Math.min(sel, song.slots.length - 1); changed();
        };
        card.append(big, nm, upDown, bt, del);
        card.onclick = () => { sel = i; draw(); preview(slot); };
        cards.push(card);
        row.appendChild(card);
      });
      if (song.slots.length < SLOTS) {
        const add = el("button", "", "➕ Add a box");
        add.style.minHeight = "100px";
        add.onclick = () => {
          remember();
          const copy = Object.assign({}, song.slots[sel] || { t: "hop", p: 0, b: "pop" });
          song.slots.splice(sel + 1, 0, copy);
          sel++;
          changed();
        };
        row.appendChild(add);
      }
      strip.appendChild(row);
    };
    const drawPalette = () => {
      palette.textContent = "";
      const section = (title, table, field) => {
        palette.appendChild(el("h2", null, title));
        const row = el("div", "row tight");
        row.style.flexWrap = "wrap";
        for (const [k, v] of Object.entries(table)) {
          const now = song.slots[sel] && song.slots[sel][field] === k;
          const b = el("button", now ? "green" : "", `${v.icon} ${v.name}`);
          b.onclick = () => {
            const slot = song.slots[sel];
            if (!slot) return;
            remember();
            slot[field] = k;
            changed();
            preview(slot);
          };
          row.appendChild(b);
        }
        palette.appendChild(row);
      };
      section("🎵 Tunes", TUNES, "t");
      // your own tunes from the piano
      palette.appendChild(el("h2", null, "🎹 My tunes"));
      const mine = el("div", "row tight");
      mine.style.flexWrap = "wrap";
      for (const t of loadMyTunes()) {
        const k = "u_" + t.id;
        const now = song.slots[sel] && song.slots[sel].t === k;
        const b = el("button", now ? "green" : "", `${t.icon} ${t.name}`);
        b.onclick = () => {
          const slot = song.slots[sel];
          if (!slot) return;
          remember();
          useMine(t);
          slot.t = k;
          changed();
          preview(slot);
        };
        const edit = el("button", "small", "✏");
        edit.title = "Change this tune on the piano";
        edit.onclick = () => openPiano(t);
        mine.append(b, edit);
      }
      const newTune = el("button", "green", "🎹 New tune");
      newTune.onclick = () => openPiano(null);
      mine.appendChild(newTune);
      palette.appendChild(mine);
      section("🥁 Beats", BEATS, "b");
    };

    // ----- the piano: make a tune one note at a time -----
    // Each key press adds a note of the chosen length to the end of the tune,
    // until it's 4 bars (64 steps) long. The keys are the song's scale, so
    // whatever you play fits.
    const pianoBox = el("div", "panel");
    let onPianoKey = null;
    const openPiano = (editing) => {
      const FULL = 64, COL = 16; // 4 bars; each step's width in the picture
      const KEYS = "asdfghjkl;", COLORS = ["#ff5a5a", "#ff9a3d", "#ffd54a", "#8fe05a", "#3ad0c8", "#4a9fff", "#8a6ae0", "#e06ad0", "#ff5a8a", "#ffffff"];
      const ICONS = ["🎹", "🎵", "🐱", "🐶", "🦄", "🔥", "⚡", "💎", "👾", "🍕", "🌈", "🐉"];
      // the tune as a list of notes and rests: { deg (null for a rest), len }
      const parts = [];
      if (editing) {
        let at = 0;
        for (const [s0, deg, len] of editing.notes.slice().sort((a, b) => a[0] - b[0])) {
          if (s0 > at) parts.push({ deg: null, len: s0 - at });
          if (s0 >= at) { parts.push({ deg, len }); at = s0 + len; }
        }
      }
      let name = editing ? editing.name : "My tune", icon = editing ? editing.icon : "🎹", len = 2;
      const used = () => parts.reduce((a, x) => a + x.len, 0);
      const toNotes = () => {
        const out = [];
        let at = 0;
        for (const x of parts) { if (x.deg != null) out.push([at, x.deg, Math.min(x.len, FULL - at)]); at += x.len; }
        return out.filter((n) => n[0] < FULL);
      };
      const hear = (notes) => Mu.preview({ bpm: song.bpm, mood: song.mood, sound: song.sound,
        tunes: { u_x: { notes } }, slots: [{ t: "u_x", p: 0, b: "none" }] });
      const add = (deg) => {
        const room = FULL - used();
        if (room <= 0) { toast("Your tune is full! Press ⌫ Back to change the end"); return; }
        parts.push({ deg, len: Math.min(len, room) });
        if (deg != null) hear([[0, deg, Math.min(len, 4)]]);
        draw();
      };
      strip.style.display = palette.style.display = top.style.display = head.style.display = "none";
      root.appendChild(pianoBox);
      const draw = () => {
        pianoBox.textContent = "";
        pianoBox.appendChild(el("h2", null, editing ? "🎹 Change your tune" : "🎹 New tune"));
        const nameRow = el("div", "row tight");
        const nameIn = el("input");
        nameIn.value = name; nameIn.maxLength = 16;
        nameIn.oninput = () => { name = nameIn.value; };
        nameRow.append(el("span", "hint", "Name:"), nameIn);
        for (const ic of ICONS) {
          const b = el("button", "small" + (ic === icon ? " green" : ""), ic);
          b.onclick = () => { icon = ic; draw(); };
          nameRow.appendChild(b);
        }
        pianoBox.appendChild(nameRow);
        // the tune so far: one column per step, coloured like the key it came from
        const cv = el("canvas");
        cv.width = FULL * COL; cv.height = 10 * 12 + 4;
        cv.style.maxWidth = "100%";
        const c = cv.getContext("2d");
        c.fillStyle = "#16141f"; c.fillRect(0, 0, cv.width, cv.height);
        for (let s = 0; s < FULL; s++) {
          c.fillStyle = Math.floor(s / 4) % 2 ? "#272436" : "#211e2c";
          c.fillRect(s * COL + 1, 0, COL - 2, cv.height);
          if (s % 16 === 0 && s) { c.fillStyle = "#8a84aa"; c.fillRect(s * COL - 1, 0, 2, cv.height); } // where each box ends
        }
        let at = 0;
        for (const x of parts) {
          if (x.deg != null && x.deg >= 0 && x.deg < 10) {
            c.fillStyle = COLORS[x.deg];
            c.fillRect(at * COL + 2, (9 - x.deg) * 12 + 2, Math.min(x.len, FULL - at) * COL - 4, 10);
          }
          at += x.len;
        }
        pianoBox.appendChild(cv);
        const bars = Math.max(1, Math.ceil(used() / 16));
        pianoBox.appendChild(el("p", "hint", `${Math.min(FULL, used())} of ${FULL} filled (${bars} box${bars > 1 ? "es" : ""} long). ` +
          "Tap the keys (or type A S D F G H J K L ;) to add notes. It can be up to 4 boxes long."));
        const lenRow = el("div", "row tight");
        lenRow.appendChild(el("span", "hint", "Each note is:"));
        for (const [n, label] of [[1, "· Tiny"], [2, "♪ Short"], [4, "♩ Medium"], [8, "𝅗𝅥 Long"]]) {
          const b = el("button", "small" + (n === len ? " green" : ""), label);
          b.onclick = () => { len = n; draw(); };
          lenRow.appendChild(b);
        }
        pianoBox.appendChild(lenRow);
        // the piano
        const keys = el("div");
        Object.assign(keys.style, { display: "flex", gap: "4px", margin: "10px 0" });
        for (let deg = 0; deg < 10; deg++) {
          const k = el("button", "", KEYS[deg].toUpperCase());
          Object.assign(k.style, { flex: "1", height: "150px", background: "#f4f0ff", color: "#1b1b22", borderBottom: `14px solid ${COLORS[deg]}`,
            display: "flex", alignItems: "flex-end", justifyContent: "center", paddingBottom: "8px", margin: "0", minWidth: "0" });
          k.onclick = () => add(deg);
          keys.appendChild(k);
        }
        pianoBox.appendChild(keys);
        const btns = el("div", "row tight");
        const rest = el("button", "", "🤫 Rest");
        rest.onclick = () => add(null);
        const back = el("button", "", "⌫ Back");
        back.onclick = () => { parts.pop(); draw(); };
        const wipe = el("button", "", "🗑 Start over");
        wipe.onclick = () => { parts.length = 0; draw(); };
        const play = el("button", "", "▶ Hear it");
        play.onclick = () => { const n = toNotes(); if (n.length) hear(n); else toast("Tap some keys first"); };
        const cancel = el("button", "", "✖ Cancel");
        cancel.onclick = () => closePiano();
        const save = el("button", "green", "✔ Save tune");
        save.onclick = () => {
          const notes = toNotes();
          if (!notes.length) { toast("Tap some keys first"); return; }
          const list = loadMyTunes();
          const t = { id: editing ? editing.id : Date.now().toString(36), name: name.trim() || "My tune", icon, notes };
          const i = list.findIndex((x) => x.id === t.id);
          if (i >= 0) list[i] = t; else list.push(t);
          saveMyTunes(list);
          remember();
          // a changed tune changes in this song too; a new one goes in the picked box
          if (editing && song.tunes && song.tunes["u_" + t.id]) useMine(t);
          if (!editing && song.slots[sel]) { useMine(t); song.slots[sel].t = "u_" + t.id; }
          closePiano();
          changed();
        };
        btns.append(rest, back, wipe, play, el("div", "spacer"), cancel, save);
        pianoBox.appendChild(btns);
      };
      onPianoKey = (e) => {
        if (e.target && e.target.tagName === "INPUT") return;
        const deg = KEYS.indexOf(e.key.toLowerCase());
        if (deg >= 0 && !e.repeat) { e.preventDefault(); add(deg); }
        else if (e.key === "Backspace") { e.preventDefault(); parts.pop(); draw(); }
      };
      window.addEventListener("keydown", onPianoKey);
      draw();
    };
    const closePiano = () => {
      window.removeEventListener("keydown", onPianoKey);
      onPianoKey = null;
      pianoBox.remove();
      strip.style.display = palette.style.display = top.style.display = head.style.display = "";
    };
    const draw = () => { drawSettings(); drawStrip(); drawPalette(); };
    draw();

    // light up the box you're hearing
    let lit = -1;
    const loop = () => {
      if (!strip.isConnected) { if (playing) Mu.level(null); return; } // left the page some other way
      const at = playing && Mu.stepNow >= 0 ? Mu.slotAt(song, Mu.stepNow) : -1;
      if (at !== lit) {
        if (cards[lit]) cards[lit].style.boxShadow = "";
        if (cards[at]) cards[at].style.boxShadow = "0 0 0 3px #8ff09a";
        lit = at;
      }
      requestAnimationFrame(loop);
    };
    requestAnimationFrame(loop);

    const stop = () => { playing = false; playBtn.textContent = "▶ Play"; Mu.level("off"); lit = -2; };
    playBtn.onclick = () => {
      if (playing) { stop(); return; }
      if (Mu.muted) Mu.setMuted(false);
      Mu.custom(cleanSong(song));
      Mu.level(null); // so it starts from the top
      Mu.level("custom");
      playing = true;
      playBtn.textContent = "⏹ Stop";
    };
    undoBtn.onclick = () => {
      if (!history.length) { toast("Nothing to undo"); return; }
      song = JSON.parse(history.pop());
      sel = Math.min(sel, song.slots.length - 1);
      changed();
    };
    doneBtn.onclick = () => { if (onPianoKey) closePiano(); if (playing) stop(); done(cleanSong(song), nameBox.value.trim() || "My song"); };
    cancelBtn.onclick = () => { if (onPianoKey) closePiano(); if (playing) stop(); done(undefined); };
  };

  const plainsGrid = (rows) =>
    (Array.isArray(rows) && rows.length ? resizeGrid(rowsToGrid(rows.map(String)), ARENA_W) : defaultPlains());
  // its background: The End unless it's been given another
  const crashBgOf = (o) => (window.BDArt.BACKGROUNDS.some((b) => b.key === o.crashBg) ? o.crashBg : "end");

  const findSpawn = (g) => {
    const width = g[0].length;
    for (let y = 0; y < g.length; y++) {
      for (let x = 0; x < width; x++) {
        if (baseOf(g[y][x]) === "P") return { x, y };
      }
    }
    // no start block placed — drop in above the first floor we can find
    for (let x = 0; x < width; x++) {
      for (let y = g.length - 1; y >= 0; y--) {
        if (isSolid(g[y][x])) return { x, y: y - 1 };
      }
    }
    return { x: 1, y: g.length - 2 };
  };

  // ---------- the Watcher's cone of vision ----------
  // The cone points straight down from the eye. Each column of it is cut off at
  // the first solid block, so what you see shaded is exactly where it can see.

  const coneStop = (g, wy, cx) => {
    for (let y = wy + 1; y < g.length; y++) if (isSolid(g[y][cx])) return y;
    return g.length;
  };

  const inCone = (g, wx, wy, px, py) => {
    const dy = py - (wy + 0.5);
    if (dy <= 0.5 || dy > WATCH_DEPTH) return false;
    if (Math.abs(px - (wx + 0.5)) > dy * WATCH_SPREAD) return false;
    const cx = Math.floor(px);
    return cx >= 0 && cx < g[0].length && py < coneStop(g, wy, cx);
  };

  // ox shifts the drawing sideways (the play screen scrolls; the editor doesn't)
  const drawCone = (ctx, g, wx, wy, ts, ox, open) => {
    const ax = wx + 0.5, ay = wy + 0.5, half = WATCH_DEPTH * WATCH_SPREAD;
    ctx.save();
    ctx.beginPath();
    for (let cx = Math.floor(ax - half); cx <= Math.floor(ax + half); cx++) {
      if (cx < 0 || cx >= g[0].length) continue;
      ctx.rect(cx * ts + ox, (wy + 1) * ts, ts, (coneStop(g, wy, cx) - wy - 1) * ts);
    }
    ctx.clip();
    ctx.beginPath();
    ctx.moveTo(ax * ts + ox, ay * ts);
    ctx.lineTo((ax - half) * ts + ox, (ay + WATCH_DEPTH) * ts);
    ctx.lineTo((ax + half) * ts + ox, (ay + WATCH_DEPTH) * ts);
    ctx.closePath();
    ctx.fillStyle = open ? "rgba(255, 50, 80, 0.32)" : "rgba(255, 255, 255, 0.1)";
    ctx.fill();
    ctx.restore();
  };

  // the blocks someone placed in the level: not the Start, and not the floor
  // along the bottom: grass, which every new level starts with, or a whole row
  // of one block, which Fill floor makes. Any other bottom square does count
  const countBlocks = (g) => {
    let n = 0;
    const last = g[g.length - 1], floor = last.every((ch) => ch === last[0]) ? last[0] : "g";
    g.forEach((row, y) => row.forEach((ch) => {
      if (ch === AIR || ch === "P" || (y === g.length - 1 && ch === floor)) return;
      n++;
    }));
    return n;
  };
  const countDiamonds = (g) => {
    let n = 0;
    for (const row of g) for (const ch of row) if (baseOf(ch) === "d") n++;
    return n;
  };

  // ---------- levels that ship with the game (blockdash-levels.js) ----------

  const bgOf = (o) =>
    (window.BDArt.BACKGROUNDS.some((b) => b.key === o.bg) ? o.bg : "overworld");
  // what goes in a saved or downloaded level; overworld levels stay { name, rows }
  // A square holds one letter, which has no room for a Dialog block's words or
  // a Stop block's seconds. Those ride alongside the rows as notes, keyed by
  // square: { "x,y": "text" | seconds }. Notes whose block is gone are dropped.
  const noteKey = (x, y) => x + "," + y;
  // A level's notes also hold its places' settings (the boss arenas, the Sift…),
  // with the place's key in front: "5,7" is a square of the level, "arena:5,7"
  // one of its Boss arena. (All in one list, so whoever checks a level's words
  // sees every one.)
  const NO_NOTES = ["vac", "tiny"]; // nothing in these has settings: one is a picture, one is all giant pixels
  const placeNotes = (notes, key) => {
    const out = {}, pre = key === "level" ? "" : key + ":";
    for (const [k, v] of Object.entries(notes || {})) {
      if (pre ? k.startsWith(pre) : !k.includes(":")) out[k.slice(pre.length)] = v;
    }
    return out;
  };
  const keyNotes = (key, own) => Object.fromEntries(Object.entries(own).map(([k, v]) => [key + ":" + k, v]));
  // places: the level's places, by field (a level is fine). Without it, only the level's own notes.
  const cleanNotes = (rows, notes, places) => {
    if (!notes || typeof notes !== "object") return {};
    const out = cleanSquares(rows, placeNotes(notes, "level"));
    for (const p of places ? PLACES : []) {
      if (!drawnRows(places[p.field]) || NO_NOTES.includes(p.key)) continue;
      Object.assign(out, keyNotes(p.key, cleanSquares(places[p.field], placeNotes(notes, p.key))));
    }
    return out;
  };
  const cleanSquares = (rows, notes) => {
    const out = {};
    for (const [k, v] of Object.entries(notes)) {
      const [x, y] = k.split(",").map(Number);
      const ch = baseOf(rows[y] && rows[y][x]);
      if (ch === "K" && typeof v === "string" && v.trim()) out[k] = v.slice(0, 200);
      else if (ch === NEW_AREA && typeof v === "string" && v.trim()) out[k] = v.trim().slice(0, window.BDAreas.MAX);
      else if (ch === "O" && +v > 0) out[k] = clamp(+v, STOP_MIN, 30);
      else if (ch === LAG && +v > 0) out[k] = clamp(+v, 0.5, 10);
      else if (ch === "C" && Number.isInteger(+v) && +v >= 1 && +v < SAVE_ALL) out[k] = +v; // which modes it's for
      else if (ch === UP_LIFT_SHORT && +v >= 1) out[k] = clamp(Math.round(+v), 1, MAX_H);
      else if (isBgChange(ch) && window.BDArt.BACKGROUNDS.some((b) => b.key === v)) out[k] = v;
      else if (ch === MINIGAME && /^(laser|meteor|pvp):(cpu|2p)$/.test(v)) out[k] = v;
      else if (ch === SIGN && window.BDSigns.valid(v)) out[k] = window.BDSigns.make(v[0], v.slice(2));
      else if ((ch === PISTON || ch === RED_ENERGY) && window.BDPistons.valid(v)) out[k] = v;
      else if (ch === SCULK_SENSOR && ["1", "2", "3"].includes(String(v))) out[k] = String(v);
      else if (FIGHT_BLOCKS.includes(ch) && Number.isInteger(+v) && +v >= 2 && +v <= MAX_FIGHTS) out[k] = +v; // which boss fight
      else if (ch === TELEPORT && typeof v === "string" && /^\d+,\d+$/.test(v)) {
        // a linked Auto teleport: its partner's square, kept while the partner is still a teleport
        const [px, py] = v.split(",").map(Number);
        if (baseOf(rows[py] && rows[py][px]) === TELEPORT && v !== k) out[k] = v;
      }
    }
    return out;
  };

  // a level's own song, or null to play whatever the player picked
  // A Music Maker song: { bpm, m: melody rows, b: bass rows, d: drum rows },
  // each row a string with "x" where a note plays. null if it isn't one.
  // A tune made on the piano: { name, icon, notes: [[step, note, length]] }
  // up to 4 bars (64 steps) long. null if it isn't one.
  const cleanTune = (o) => {
    if (!o || typeof o !== "object" || !Array.isArray(o.notes)) return null;
    const notes = o.notes.filter((n) => Array.isArray(n) && n.length === 3 && n.every((v) => Number.isFinite(+v)))
      .map(([at, deg, len]) => [clamp(Math.round(at), 0, 63), clamp(Math.round(deg), -7, 14), clamp(Math.round(len), 1, 16)]);
    return { name: String(o.name || "My tune").slice(0, 16), icon: String(o.icon || "🎹").slice(0, 4), notes };
  };
  const cleanSong = (o) => {
    if (!o || typeof o !== "object" || !Array.isArray(o.slots)) return null;
    const { TUNES, BEATS, MOODS, SOUNDS, SLOTS } = window.BDMusic.MAKER;
    const tunes = {};
    for (const [k, t] of Object.entries(o.tunes && typeof o.tunes === "object" ? o.tunes : {})) {
      if (/^u_\w+$/.test(k) && cleanTune(t)) tunes[k] = cleanTune(t);
    }
    const slots = o.slots.slice(0, SLOTS).filter((x) => x && (TUNES[x.t] || tunes[x.t]))
      .map((x) => ({ t: x.t, p: clamp(Math.round(+x.p) || 0, -4, 7), b: BEATS[x.b] ? x.b : "none" }));
    if (!slots.length) return null;
    // only the piano tunes the song actually uses
    const used = {};
    for (const x of slots) if (tunes[x.t]) used[x.t] = tunes[x.t];
    return { bpm: clamp(Math.round(+o.bpm) || 120, 60, 220), mood: MOODS[o.mood] ? o.mood : "happy",
      sound: SOUNDS[o.sound] ? o.sound : "beep", slots, ...(Object.keys(used).length ? { tunes: used } : {}) };
  };
  // your piano tunes, kept in this browser, to use in any song: [{ id, ...tune }]
  const MYTUNES_KEY = "blockdash_mytunes_v1";
  const loadMyTunes = () => {
    try {
      const a = JSON.parse(localStorage.getItem(MYTUNES_KEY) || "[]");
      return Array.isArray(a) ? a.filter((x) => x && /^\w+$/.test(x.id) && cleanTune(x)).map((x) => ({ id: x.id, ...cleanTune(x) })) : [];
    } catch (e) { return []; }
  };
  const saveMyTunes = (list) => {
    try { localStorage.setItem(MYTUNES_KEY, JSON.stringify(list)); } catch (e) { /* ignore */ }
  };
  // Songs made on the Music page's Music Maker, kept in this browser.
  const MYSONGS_KEY = "blockdash_mysongs_v1";
  const loadMySongs = () => {
    try {
      const a = JSON.parse(localStorage.getItem(MYSONGS_KEY) || "[]");
      return Array.isArray(a) ? a.filter((x) => x && x.id && cleanSong(x.song)).map((x) => ({ id: String(x.id), name: String(x.name || "My song").slice(0, 30), song: cleanSong(x.song) })) : [];
    } catch (e) { return []; }
  };
  const saveMySongs = (list) => {
    try { localStorage.setItem(MYSONGS_KEY, JSON.stringify(list)); } catch (e) { /* ignore */ }
    window.BDMusic.mine(list);
  };
  const musicOf = (o) => (o && window.BDMusic.SONGS[o.music] && (o.music !== "custom" || cleanSong(o.song)) ? o.music : null);

  // the boss arena can have its own background; without one it matches the level
  const arenaBgOf = (o) =>
    (window.BDArt.BACKGROUNDS.some((b) => b.key === o.arenaBg) ? o.arenaBg : bgOf(o));

  const levelData = (l) => {
    const o = bgOf(l) === "overworld" ? { name: l.name, rows: l.rows } : { name: l.name, bg: l.bg, rows: l.rows };
    if (STAT_ID.test(l.statId || "")) o.statId = l.statId;
    const notes = cleanNotes(l.rows, l.notes, l);
    if (Object.keys(notes).length) o.notes = notes;
    // only the places drawn by hand are kept (the rest use their starting grid)
    for (const p of PLACES) if (drawnRows(l[p.field])) o[p.field] = l[p.field];
    if (arenaBgOf(l) !== bgOf(l)) o.arenaBg = l.arenaBg;
    if (crashBgOf(l) !== "end") o.crashBg = l.crashBg;
    for (const k of ["back", "front"]) if (Array.isArray(l[k]) && l[k].some((r) => /[^.]/.test(r))) o[k] = l[k];
    if (Object.keys(cleanCracks(l.tinyCracks)).length) o.tinyCracks = cleanCracks(l.tinyCracks);
    if (cleanGems(l.tinyGems).length) o.tinyGems = cleanGems(l.tinyGems);
    if (Object.keys(cleanMinis(l.tinyMinis)).length) o.tinyMinis = cleanMinis(l.tinyMinis);
    // kept even when this browser has no art for it; it just plays as the usual player
    if (isMine(l.hero)) o.hero = l.hero;
    if (musicOf(l)) o.music = l.music;
    if (cleanSong(l.song)) o.song = cleanSong(l.song);
    if (cleanEmoji(l.emoji)) o.emoji = cleanEmoji(l.emoji);
    if (cleanNum(l.num)) o.num = cleanNum(l.num);
    return o;
  };

  // Normalise anything that claims to be a level into { name, rows } with
  // H to MAX_H rows of equal length, or throw.
  const STAT_ID = /^[a-z0-9-]{1,40}$/; // an official level's fixed id for its play counts
  const normalizeLevel = (o, fallbackName) => {
    if (!o || typeof o !== "object" || !Array.isArray(o.rows) || !o.rows.length) {
      throw new Error("not a level");
    }
    const rows = o.rows.map(String);
    if (!rows.some((r) => r.length)) throw new Error("empty level");
    const clean = gridToRows(rowsToGrid(rows));
    // only the boss arenas, places and dimensions drawn by hand are kept
    const places = Object.fromEntries(PLACES.filter((p) => drawnRows(o[p.field])).map((p) => [p.field, gridToRows(p.build(o[p.field]))]));
    return {
      name: String(o.name || fallbackName || "Untitled"),
      ...(STAT_ID.test(o.statId || "") ? { statId: o.statId } : {}),
      rows: clean,
      bg: bgOf(o),
      ...(arenaBgOf(o) !== bgOf(o) ? { arenaBg: o.arenaBg } : {}),
      ...(isMine(o.hero) ? { hero: o.hero } : {}),
      ...(musicOf(o) ? { music: o.music } : {}),
      ...(cleanSong(o.song) ? { song: cleanSong(o.song) } : {}),
      ...(cleanEmoji(o.emoji) ? { emoji: cleanEmoji(o.emoji) } : {}),
      ...(cleanNum(o.num) ? { num: cleanNum(o.num) } : {}),
      notes: cleanNotes(clean, o.notes, places),
      ...places,
      ...(crashBgOf(o) !== "end" ? { crashBg: o.crashBg } : {}),
      ...(Object.keys(cleanCracks(o.tinyCracks)).length ? { tinyCracks: cleanCracks(o.tinyCracks) } : {}),
      ...(cleanGems(o.tinyGems).length ? { tinyGems: cleanGems(o.tinyGems) } : {}),
      ...(Object.keys(cleanMinis(o.tinyMinis)).length ? { tinyMinis: cleanMinis(o.tinyMinis) } : {}),
      // the background and foreground layers, made the level's size
      ...Object.fromEntries(["back", "front"].filter((k) => Array.isArray(o[k]) && o[k].length)
        .map((k) => [k, gridToRows(fitLayer(rowsToGrid(o[k].map(String)), clean[0].length, clean.length))])),
    };
  };

  const builtinLevels = () =>
    (window.BLOCKDASH_LEVELS || []).flatMap((l, i) => {
      try {
        return [{ ...normalizeLevel(l, `Level ${i + 1}`), builtin: true }];
      } catch (e) {
        return [];
      }
    });

  // One of My Levels can be the one an official level came from: it keeps that
  // level's statId, through edits and syncing, so the official one can be
  // updated from it. Nobody sets it by hand: on this computer (localhost), a
  // level that's exactly the same as an official one gets linked to it. There's
  // one link for each official level, and it only moves if the official one was
  // updated from another level.
  const LOCAL = /^(localhost|127\.0\.0\.1)$/.test(location.hostname);
  const insides = (l) => { // everything but its name and number, to compare
    const { name, num, statId, builtin, notes, ...rest } = normalizeLevel(l, "");
    return JSON.stringify([rest, Object.entries(notes).sort()]);
  };
  const linkOfficial = () => {
    if (!LOCAL) return;
    const all = loadLevels();
    const inside = all.map((l) => { try { return insides(l); } catch (e) { return null; } });
    let moved = false;
    for (const o of builtinLevels()) {
      const same = insides(o), i = all.findIndex((l) => l.statId === o.statId);
      if (!o.statId || (i >= 0 && inside[i] === same)) continue;
      const j = inside.findIndex((x, k) => x === same && !all[k].statId);
      if (j < 0) continue;
      if (i >= 0) delete all[i].statId;
      all[j].statId = o.statId;
      moved = true;
    }
    if (moved && saveLevels(all)) window.BDSync.changed();
  };
  // "official level 7", or that it's been changed since (localhost only)
  const officialNote = (lvl) => {
    if (!LOCAL || !lvl.statId) return "";
    const all = builtinLevels(), i = all.findIndex((o) => o.statId === lvl.statId);
    if (i < 0) return "";
    const named = lvl.name === all[i].name || [" copy", " (copy"].some((c) => lvl.name.startsWith(all[i].name + c));
    return ` · official level ${i + 1}${named && insides(lvl) === insides(all[i]) ? "" : ", changed since"}`;
  };

  // best scores are namespaced so a built-in and a custom level can share a name
  // (official levels that were renamed keep the key they had, so nobody loses
  // their best score, their tries or having beaten it)
  const OLD_NAMES = { nether: "in to the nether", glitch: "glich", "mooshroom-glitch": "moshroom glich" };
  // One of My Levels goes by its id, and a shared level by its gallery id, so
  // renaming one keeps its score and two with the same name don't share one.
  const bestKey = (lvl) => (lvl.builtin ? "b:" + (OLD_NAMES[lvl.statId] || lvl.name)
    : lvl.gid ? "g:" + lvl.gid : lvl.sid ? "s:" + lvl.sid : "m:" + lvl.name);
  // Once: My Levels used to be scored by name. Each one that's the only one
  // with its name gets its old score and tries (the old ones are left there too).
  const BEST_BY_ID = "blockdash_best_by_id";
  const moveOldBests = () => {
    try {
      if (localStorage.getItem(BEST_BY_ID)) return;
      const mine = window.BDSync.withIds(), moves = {};
      for (const l of mine) if (mine.filter((o) => o.name === l.name).length === 1) moves["m:" + l.name] = bestKey(l);
      const all = JSON.parse(localStorage.getItem(BEST_KEY) || "{}") || {};
      for (const [was, now] of Object.entries(moves)) if (was in all && !(now in all)) all[now] = all[was];
      localStorage.setItem(BEST_KEY, JSON.stringify(all));
      window.BDPlayCounts?.copyMine(moves);
      localStorage.setItem(BEST_BY_ID, "1");
    } catch (e) { /* no storage: nothing to move */ }
  };

  // ---------- files ----------

  const download = (filename, text, mime) => {
    const blob = new Blob([text], { type: mime || "application/json" });
    const url = URL.createObjectURL(blob);
    const a = el("a");
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  };

  const slug = (s) =>
    s.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "") || "level";

  const levelJson = (lvl) =>
    JSON.stringify(levelData(lvl), null, 2) + "\n";

  // Accepts a .json level, a .json array of levels, or a blockdash-levels.js file
  const parseLevelFile = (text, filename) => {
    const trimmed = text.trim();
    let data;
    if (trimmed.startsWith("{") || trimmed.startsWith("[")) {
      data = JSON.parse(trimmed);
    } else {
      const start = trimmed.indexOf("[");
      const end = trimmed.lastIndexOf("]");
      if (start < 0 || end < start) throw new Error("no level data found");
      data = JSON.parse(trimmed.slice(start, end + 1));
    }
    const list = Array.isArray(data) ? data : [data];
    const base = (filename || "").replace(/\.[^.]*$/, "");
    return list.map((o, i) => normalizeLevel(o, list.length > 1 ? `${base} ${i + 1}` : base));
  };

  // ---------- share codes ----------

  const encodeLevel = (lvl) => {
    const json = JSON.stringify({ n: lvl.name, r: lvl.rows, b: bgOf(lvl), x: cleanNotes(lvl.rows, lvl.notes, lvl), ...Object.fromEntries(PLACES.map((p) => [p.share, lvl[p.field]])), ab: lvl.arenaBg, cb: lvl.crashBg, k: lvl.back, fg: lvl.front, tc: lvl.tinyCracks, tg: lvl.tinyGems, tm: lvl.tinyMinis, h: lvl.hero, m: musicOf(lvl) || undefined, sg: cleanSong(lvl.song) || undefined, em: cleanEmoji(lvl.emoji) || undefined, nm: cleanNum(lvl.num) || undefined });
    const bytes = new TextEncoder().encode(json);
    let s = "";
    for (const b of bytes) s += String.fromCharCode(b);
    return btoa(s);
  };

  const decodeLevel = (code) => {
    const bin = atob(code.trim());
    const bytes = Uint8Array.from(bin, (c) => c.charCodeAt(0));
    const o = JSON.parse(new TextDecoder().decode(bytes));
    if (!o || !Array.isArray(o.r) || !o.r.length) throw new Error("bad code");
    return { name: String(o.n || "Imported level"), rows: o.r.map(String), bg: o.b, notes: o.x, ...Object.fromEntries(PLACES.map((p) => [p.field, o[p.share]])), arenaBg: o.ab, crashBg: o.cb, back: o.k, front: o.fg, tinyCracks: o.tc, tinyGems: o.tg, tinyMinis: o.tm, hero: o.h, music: o.m, song: o.sg, emoji: o.em, num: o.nm };
  };

  // Art codes are much bigger than level codes, so each drawing is stored as
  // a small colour list plus one letter per pixel, then gzipped where the
  // browser can. "A1:" = gzipped, "A0:" = plain.
  const PIX = "abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789+/";
  const toB64 = (bytes) => {
    let s = "";
    for (let i = 0; i < bytes.length; i += 0x8000) s += String.fromCharCode.apply(null, bytes.subarray(i, i + 0x8000));
    return btoa(s);
  };
  const fromB64 = (b64) => Uint8Array.from(atob(b64), (c) => c.charCodeAt(0));
  const pipe = async (bytes, stream) =>
    new Uint8Array(await new Response(new Blob([bytes]).stream().pipeThrough(stream)).arrayBuffer());

  const encodeArt = async (art) => {
    const o = {};
    for (const [key, { w, h, px, name, base }] of Object.entries(art)) {
      const pal = [...new Set(px.filter(Boolean))];
      if (pal.length >= PIX.length) continue; // more colours than letters; skip rather than break
      o[key] = [w, h, pal.map((c) => c.slice(1)).join(","), px.map((c) => (c ? PIX[pal.indexOf(c)] : ".")).join("")];
      if (name) o[key].push(name, base); // the player's own blocks carry their name and what they act like
    }
    const bytes = new TextEncoder().encode(JSON.stringify(o));
    if (typeof CompressionStream === "undefined") return "A0:" + toB64(bytes);
    return "A1:" + toB64(await pipe(bytes, new CompressionStream("gzip")));
  };

  const decodeArt = async (code) => {
    const m = /^A([01]):(.*)$/s.exec(code.replace(/\s+/g, ""));
    if (!m) throw new Error("bad code");
    let bytes = fromB64(m[2]);
    if (m[1] === "1") bytes = await pipe(bytes, new DecompressionStream("gzip"));
    const o = JSON.parse(new TextDecoder().decode(bytes));
    const art = {};
    for (const [key, [w, h, pal, idx, name, base]] of Object.entries(o)) {
      const colors = String(pal).split(",").map((c) => "#" + c);
      art[key] = { w, h, name, base, px: [...String(idx)].map((ch) => (ch === "." ? null : colors[PIX.indexOf(ch)] || null)) };
    }
    return art;
  };

  // ---------- block art (see blockdash-art.js) ----------

  const { drawTile, drawPlayer, drawExplosion, drawEraser } = window.BDArt;
  const Art = window.BDArt;

  // ---------- screen: main menu ----------

  // A level's optional emoji, shown beside its number (a cat for the cat
  // level). Emoji only, so nothing in it can be read as HTML.
  const cleanEmoji = (v) => {
    // only non-plain-text characters (emoji and their joiners), up to 8 of them
    return [...String(v == null ? "" : v)].filter((c) => c.codePointAt(0) > 0x7f).slice(0, 8).join("");
  };
  // A level's own number, typed in the Level Maker: digits only, up to 4.
  const cleanNum = (v) => String(v == null ? "" : v).replace(/[^0-9]/g, "").slice(0, 4);
  // short: the game's menu, without "N blocks long · N blocks placed" (his ask)
  const levelCard = (lvl, actions, num, short) => {
    const g = rowsToGrid(lvl.rows);
    const card = el("div", "level-card");
    const best = getBest(bestKey(lvl));
    // a level's emoji takes the place of its number; its own number comes next
    if (cleanEmoji(lvl.emoji)) card.appendChild(el("div", "num emoji", cleanEmoji(lvl.emoji)));
    else if (cleanNum(lvl.num)) card.appendChild(el("div", "num", cleanNum(lvl.num)));
    else if (num) card.appendChild(el("div", "num", num));
    const facts = short ? (best ? `best ${best}` : "")
      : `${g[0].length} blocks long · ${countBlocks(g)} blocks placed${best ? ` · best ${best}` : ""}`;
    card.appendChild(el("div", "name", `${lvl.name}<span class="meta">${facts}</span>`));
    const meta = card.querySelector(".meta");
    window.BDPlayCounts?.show(meta, bestKey(lvl));
    if (meta.textContent.startsWith(" · ")) meta.textContent = meta.textContent.slice(3);
    actions.forEach((b) => card.appendChild(b));
    return card;
  };

  // Play a list of levels back to back — finishing one offers up the next, and
  // diamonds carry over so a whole run has a single total.
  // The story between two groups comes first, the first time (blockdash-story.js).
  const playSeries = (levels, i, carried, onExit) => {
    const { builtin, statId } = levels[i], Story = window.BDStory;
    if (builtin && Story.has(statId) && !Story.seen(statId)) {
      watchStory(statId, () => playSeries(levels, i, carried, onExit));
      return;
    }
    showPlay(levels[i], onExit, false, {
      i,
      count: levels.length,
      carried,
      // why the next one can't be played yet (asked once this one is won), or ""
      nextLock: () => (levels[i + 1] && levels[i + 1].builtin && groupLocked(levels, i + 1) ? lockWords(levels, i + 1) : ""),
      playNext: (total) => playSeries(levels, i + 1, total, onExit),
    });
  };
  // tall: doors are two blocks tall
  const storyOpts = () => ({ strokes, Art: window.BDArt, look: pickedHero() || "player", tall: (k) => isTall(baseOf(k)) });
  // the blocks for the movie editor: anything that looks right as a block or a decoration
  const storyBlocks = () => {
    const { tall } = storyOpts();
    // what a house is made of comes first, so it's easy to find
    const house = ["\u0194", "\u0193", "s", ...DOORS, "\u0195", "\u0196"];
    const fits = [...new Set([...house, ...PALETTE, ...DECOR])].filter((k) => TILES[k] && (TILES[k].solid || tall(k) || DECOR.includes(k)) &&
      !TILES[k].hidden && !TILES[k].over && !isBig(k) && k !== TREE && k !== SIGN && window.BDArt.SPRITES[k]);
    const mine = window.BDArt.customBlocks().filter((b) => b.base !== "player" && b.base !== window.BDArt.BG_BASE && !PET_SOUND[b.base]);
    // (dirt is only a picture, not a block in levels, so it's added by hand after the grass)
    return [...fits.flatMap((k) => [{ key: k, label: TILES[k].name, solid: !DECOR.includes(k) && !tall(k) },
      ...(k === "g" ? [{ key: "dirt", label: "Dirt", solid: true }] : [])]),
      ...mine.map((b) => ({ key: b.key, label: b.label, solid: !!(tileOf(b.key) || {}).solid && !tall(b.key) }))];
  };
  const watchStory = (statId, done) => window.BDStory.play(statId, storyOpts(), done);

  const stack = () => {
    const list = el("div", "row");
    list.style.flexDirection = "column";
    list.style.alignItems = "stretch";
    return list;
  };

  // Official levels come in groups of five, each with its own theme (his rule):
  // a line of blocks goes between one group and the next
  const GROUP = 5;
  const groupLine = (list, i) => {
    if (!i || i % GROUP) return;
    const line = el("div", "group-line");
    line.setAttribute("role", "separator");
    list.appendChild(line);
    const levels = builtinLevels();
    if (levels[i] && groupLocked(levels, i)) {
      const say = el("p", "group-lock");
      say.textContent = lockWords(levels, i);
      list.appendChild(say);
    } else if (levels[i] && window.BDStory.has(levels[i].statId) && !prankLocked()) { // (it goes on into its level)
      const row = el("div", "group-lock"), again = el("button", "small", "▶ Watch the story");
      again.onclick = () => watchStory(levels[i].statId, () => playSeries(levels, i, 0, () => showMenu())); // and on into its level (his ask)
      row.appendChild(again);
      if (LOCAL) { // the movie editor (his idea): only on this computer, like ✏ Edit on official levels
        const change = el("button", "small", "✏ Edit the movie");
        change.onclick = () => window.BDStory.edit(levels[i].statId, { ...storyOpts(), blocks: storyBlocks() }, () => again.click(), () => change.focus({ preventScroll: true }));
        row.appendChild(change);
      }
      list.appendChild(row);
    }
  };
  // How many levels are open: up to the one after the furthest you've beaten
  const openTo = (levels) => levels.reduce((n, lvl, i) => (beaten(bestKey(lvl)) ? Math.max(n, i + 1) : n), 0);
  // the numbers of the levels you haven't beaten in the group before level i's
  const stillToBeat = (levels, i) => {
    const first = Math.floor(i / GROUP) * GROUP;
    return levels.slice(Math.max(0, first - GROUP), first)
      .map((lvl, k) => (beaten(bestKey(lvl)) ? 0 : first - GROUP + k + 1)).filter(Boolean);
  };
  // A group stays locked, with no skipping into it, until you've beaten every
  // level of the group before. Already beaten one in it? It stays open.
  const groupLocked = (levels, i) => {
    const first = Math.floor(i / GROUP) * GROUP;
    return first > 0 && stillToBeat(levels, i).length > 0 && openTo(levels) <= first;
  };
  const lockWords = (levels, i) => {
    const first = Math.floor(i / GROUP) * GROUP, left = stillToBeat(levels, i);
    const some = left.length < GROUP ? `. Still to beat: ${left.join(", ")}` : "";
    return `🔒 Beat levels ${first - GROUP + 1} to ${first} to open levels ${first + 1} to ${Math.min(first + GROUP, levels.length)}${some}`;
  };
  const lockCard = (card) => {
    card.classList.add("ahead", "group-locked");
    return card;
  };
  const lockedLabel = () => el("span", "locked-label", "🔒 Locked");

  // The look the player picked on the menu. A level that sets its own
  // Player look in the Level Maker still wins over this.
  const pickedHero = () => {
    let k = null;
    try { k = localStorage.getItem(HERO_KEY); } catch (e) { /* the usual player */ }
    if (k === GALAXY_LOOK && galaxyWon()) return k;
    if (catBox.hasHero(k)) return k;
    return window.BDArt.baseOf(k) === "player" ? k : null;
  };

  const pickHero = (k) => {
    try {
      if (k) localStorage.setItem(HERO_KEY, k);
      else localStorage.removeItem(HERO_KEY);
    } catch (e) { /* ignore */ }
  };

  // ---------- pets ----------
  // A pet just follows you around for fun. Bought in the shop; one at a time.
  // Pets drawn in the Art Studio start from one of these and sound like it.
  const PET_KEY = "blockdash_pets_v1";
  const PET_COST = 50;
  const PETS = [
    ["petCat", "Cat", "cat"], ["petDog", "Dog", "dog"], ["petFrog", "Frog", "frog"],
    ["petParrot", "Parrot", "parrot"], ["petDragon", "Baby dragon", "dragon"],
  ];
  const PET_SOUND = Object.fromEntries(PETS.map(([k, , snd]) => [k, snd]));
  PET_SOUND.petGlitch = "glitch"; // The Glitch's reward: not in the shop, not needed for Pet Lover
  // Sir Rock, from the original Pick Right adventure: unlocked by picking
  // the pet rock there. Makes no sound (there's no "rock" sound) and never
  // moves from the start.
  PET_SOUND.petRock = "rock";
  PET_SOUND.petKitten = "cat"; // for getting every yarn ball in a level
  PET_SOUND.petMegaCat = "cat"; // for taming the Mega cat boss: not in the shop
  PET_SOUND.petHorse = "horse"; // for winning a level with the Castle background
  PET_SOUND.petGalaxy = "galaxy"; // for escaping the Galactic Monstrosity, like the Glitch pet
  const FLYING_PETS = ["petParrot", "petDragon", "petGlitch", "petGalaxy"];
  const STILL_PETS = ["petRock"];
  const CAT_LOOK = "\ue934"; // the shipped black-cat player look
  const petBaseOf = (k) => (PET_SOUND[k] ? k : PET_SOUND[Art.baseOf(k)] ? Art.baseOf(k) : null);
  const allPets = () => PETS.map(([key, label]) => ({ key, label })).concat([{ key: "petGlitch", label: "Glitch" }, { key: "petGalaxy", label: "Galaxy" }, { key: "petRock", label: "Sir Rock" }, { key: "petKitten", label: "Kitten" }, { key: "petMegaCat", label: "Mega cat" }, { key: "petHorse", label: "Horse" }])
    .concat(Art.customBlocks().filter((b) => PET_SOUND[b.base]).map((b) => ({ key: b.key, label: b.label })));
  const rockFound = () => {
    try { return localStorage.getItem("pickright_sir_rock") === "1"; } catch (e) { return false; }
  };
  const loadPets = () => {
    let p = {};
    try { p = JSON.parse(localStorage.getItem(PET_KEY) || "{}") || {}; } catch (e) { /* no pets yet */ }
    // a drawn pet whose art isn't in this browser is kept, just not shown
    const owned = Array.isArray(p.owned) ? p.owned.filter((k) => typeof k === "string") : [];
    // Sir Rock is owned only while the adventure says you picked him; a save
    // from when he was briefly free for everyone may list him anyway
    const rockAt = owned.indexOf("petRock");
    if (rockFound() && rockAt < 0) owned.push("petRock");
    if (!rockFound() && rockAt >= 0) owned.splice(rockAt, 1);
    return { owned, pick: owned.includes(p.pick) && petBaseOf(p.pick) ? p.pick : null };
  };
  const savePets = (p) => {
    try { localStorage.setItem(PET_KEY, JSON.stringify(p)); } catch (e) { /* ignore */ }
    if (PETS.every(([k]) => p.owned.includes(k))) window.BDBadges.earn("pets");
  };

  // all the yarn in a level: a kitten pet, the first time. True if it's new.
  const unlockPet = (key) => {
    const pets = loadPets();
    if (pets.owned.includes(key)) return false;
    pets.owned.push(key);
    savePets(pets);
    return true;
  };
  const unlockKitten = () => unlockPet("petKitten");

  const petPanel = () => {
    const pets = loadPets();
    const panel = el("div", "panel");
    panel.appendChild(el("h2", null, "🐾 Pick your pet"));
    const mine = allPets().filter((pt) => pets.owned.includes(pt.key));
    if (!mine.length) panel.appendChild(el("p", "hint", `No pets yet. Buy one in the 🛒 Shop for ${PET_COST} coins!`));
    const row = el("div", "row");
    // a locked card, so there's something to go looking for
    const lockedRock = () => {
      const item = el("div", "pal-item");
      item.style.minWidth = "76px";
      item.style.opacity = "0.45";
      item.title = "Find me in Pick Right";
      item.append(spriteThumb("petRock", 48, 48), el("div", "lbl", "🔒 Sir Rock"), el("div", "lbl", "Find me in Pick Right"));
      return item;
    };
    (mine.length ? [{ key: null, label: "None" }].concat(mine) : []).forEach(({ key, label }) => {
      const item = el("div", "pal-item" + (key === pets.pick ? " sel" : ""));
      item.style.minWidth = "76px";
      const thumb = key ? spriteThumb(key, 48, 48) : el("canvas");
      if (!key) { thumb.width = thumb.height = 48; }
      item.append(thumb, el("div", "lbl", label));
      item.onclick = () => {
        savePets(Object.assign(pets, { pick: key }));
        if (key) window.BDMusic.sfx(PET_SOUND[petBaseOf(key)]);
        showMenu();
      };
      row.appendChild(item);
    });
    if (!rockFound()) row.appendChild(lockedRock());
    panel.appendChild(row);
    return panel;
  };

  // Badge Master's surprise: a crown, a secret song and a pile of coins
  const MASTER_COINS = 1000;
  window.addEventListener("bd-badge", (e) => {
    if (e.detail !== "master") return;
    const b = loadBag();
    saveBag(Object.assign(b, { coins: b.coins + MASTER_COINS }));
    // a big message that stays until OK, so the surprise can't be missed;
    // shown after the "Badge unlocked!" pop-up has had its moment
    setTimeout(() => rewardBox("🏆 BADGE MASTER!", "You got every badge! Your surprise:", [
      "👑 A golden crown on your player",
      "🎵 A secret song, Champion, in Music",
      `💰 +${MASTER_COINS} coins`,
      "👾 A secret 6th level on the title screen…",
    ]), 3200);
  });

  // ---------- feedback ----------
  // Sent to the backend for Adam to read (blockdash-feedback.js), and a copy
  // kept in this browser so players can see what they sent.
  const FEEDBACK_KEY = "blockdash_feedback_v1";
  const loadFeedback = () => {
    try {
      const f = JSON.parse(localStorage.getItem(FEEDBACK_KEY) || "[]");
      return Array.isArray(f) ? f.filter((x) => x && typeof x.text === "string") : [];
    } catch (e) { return []; }
  };
  const saveFeedback = (list) => {
    try { localStorage.setItem(FEEDBACK_KEY, JSON.stringify(list)); return true; } catch (e) { return false; }
  };

  const FEEDBACK_KINDS = [["idea", "💡 Idea"], ["broken", "🐛 Something's broken"], ["love", "❤️ I love this"]];
  // only when the game isn't in English. The backend knows three kinds, so it's
  // sent as "broken" with [translation ja] in front of the words.
  const WORDS_KIND = ["words", "💬 Translation"];
  const kindIcon = (k) => ({ idea: "💡", broken: "🐛", love: "❤️" }[k] || "💬");

  const SEND_TROUBLE = {
    "no-links": "Please leave out web addresses, then send it again.",
    "robot-check": "The robot check didn't work. Try again in a moment.",
    "full-today": "Lots of notes today! Saved here; try sending again tomorrow.",
    offline: "Couldn't send it right now. It's saved here.",
  };
  const showFeedback = (justSent, startKind = "idea") => {
    window.BDStats?.screen("feedback");
    clear("feedback");
    const head = el("div", "row");
    head.appendChild(el("h1", null, "📬 Feedback"));
    head.appendChild(el("div", "spacer"));
    const back = el("button", "small", "← Back");
    back.onclick = () => showMenu();
    head.appendChild(back);
    root.appendChild(head);

    const panel = el("div", "panel");
    panel.appendChild(el("h2", null, "What's your idea or problem?"));
    let kind = startKind;
    const asks = window.BDLang.lang === "en" ? FEEDBACK_KINDS : [...FEEDBACK_KINDS, WORDS_KIND];
    const kinds = el("div", "row tight");
    kinds.style.marginBottom = "8px";
    const kindBtns = asks.map(([k, label]) => {
      const b = el("button", "small" + (k === kind ? " green" : ""), label);
      b.onclick = () => { kind = k; kindBtns.forEach((x, i) => x.classList.toggle("green", asks[i][0] === k)); showAsk(); };
      kinds.appendChild(b);
      return b;
    });
    panel.appendChild(kinds);
    const ta = el("textarea");
    ta.rows = 4;
    ta.maxLength = 980; // (1000, with room for [translation ja])
    // many players are kids: nothing that says who they are. (A country is fine
    // for a translation: Spain and Mexico use different words.)
    const keepOut = el("p", "hint");
    const showAsk = () => {
      const words = kind === "words";
      ta.placeholder = words ? "What didn't sound right? How would you say it?" : "Type it here…";
      keepOut.textContent = words ? "You can say which country's words you use. Please don't write your name, age, address or town." : "Please don't write your name, age or where you live.";
    };
    showAsk();
    ta.style.width = "100%";
    panel.appendChild(ta);
    panel.appendChild(keepOut);
    // the robot check and the hidden box bots fill in
    const check = el("div");
    panel.appendChild(check);
    const fb = window.BDFeedback ? window.BDFeedback.form(check) : null;
    const row = el("div", "row");
    row.style.marginTop = "8px";
    const send = el("button", "green", "📨 Send");
    const status = el("span", "hint", justSent === true ? "✓ Thanks!"
      : justSent ? SEND_TROUBLE[justSent] || SEND_TROUBLE.offline : "");
    send.onclick = async () => {
      const text = ta.value.trim();
      if (!text) { toast("Type something first!"); return; }
      send.disabled = true;
      status.textContent = "Sending…";
      const result = fb && window.BDFeedback.on() ? await fb.send(kind === "words" ? { kind: "broken", text: `[translation ${window.BDLang.lang}] ${text}` } : { kind, text }) : "local";
      send.disabled = false;
      // a note with a web address goes nowhere: let them fix it first
      if (result === "no-links") { status.textContent = SEND_TROUBLE[result]; return; }
      const list = loadFeedback();
      list.unshift({ kind, text, at: Date.now(), sent: result === "sent" });
      if (!saveFeedback(list)) { toast("Could not save (storage full?)"); return; }
      showFeedback(result === "sent" || result === "local" ? true : result);
    };
    row.append(send, status);
    panel.appendChild(row);
    root.appendChild(panel);

    const list = loadFeedback();
    if (!list.length) return;
    const sent = el("div", "panel");
    sent.appendChild(el("h2", null, `Feedback so far (${list.length})`));
    list.forEach((f, i) => {
      const item = el("div", "row tight shop-item");
      const words = el("div");
      words.style.flex = "1";
      const when = new Date(f.at).toLocaleDateString(undefined, { month: "short", day: "numeric" });
      const sentNote = window.BDFeedback && window.BDFeedback.on() ? (f.sent ? " · ✓ sent" : " · saved here only") : "";
      words.append(el("div", "hint", `${kindIcon(f.kind)} ${when}${sentNote}`), el("div"));
      words.lastChild.textContent = f.text; // text, never HTML: anyone can type here
      const del = el("button", "small", "🗑");
      del.title = "Delete";
      del.onclick = () => {
        if (!confirm("Delete this feedback?")) return;
        const all = loadFeedback();
        all.splice(i, 1);
        saveFeedback(all);
        showFeedback();
      };
      item.append(words, del);
      sent.appendChild(item);
    });
    root.appendChild(sent);
  };

  // ---------- badges screen ----------
  const showBadges = () => {
    window.BDStats?.screen("badges");
    clear("badges");
    const B = window.BDBadges;
    const head = el("div", "row");
    head.appendChild(el("h1", null, `🏅 Badges ${B.count()}/${B.total}${B.has("glitch") ? " + 🌀" : ""}`));
    head.appendChild(el("div", "spacer"));
    const back = el("button", "small", "← Back");
    back.onclick = () => showMenu();
    head.appendChild(back);
    root.appendChild(head);
    const panel = el("div", "panel");
    const grid = el("div", "badge-grid");
    for (const b of B.LIST) {
      const got = B.has(b.id);
      const hide = b.secret && !got;
      const card = el("div", "badge-card " + (got ? "got" : "locked"));
      card.append(el("div", "icon", hide ? "❓" : b.icon), el("div", "name", hide ? "Secret" : b.name),
        el("div", "how", hide ? "Keep playing to find it!" : b.how));
      if (b.id === "oops") { // the secret way out of Daddy mode (even while the badge is still a ❓)
        let clicks = 0;
        card.onclick = () => {
          if (!prankOn() || ++clicks < 5) return;
          setPrank(false);
          toast("😵 Oops! You found it. Daddy Fun Edition is off");
        };
      }
      grid.appendChild(card);
    }
    panel.appendChild(grid);
    root.appendChild(panel);
  };

  // ---------- made-up levels: Endless and the daily level ----------
  // Built from a seed out of short pieces. Every biome has its own ground and
  // hazard, and pieces made from the blocks it's known for (the ones the
  // official levels use there): cat beds and scratching posts in Cat sky,
  // a Button lift in the Overworld, Blinks in the End, and so on.
  //
  // A few pieces make a segment, and every segment ends at a gate: a doorway
  // 2 blocks tall that you can't jump over or fly through. So whatever came
  // before, you leave a gate in a known spot (its doorway), at running speed.
  // That's what lets the robot (robot/endless.js) check each segment on its
  // own: if every segment can be beaten from its gate to the next, so can
  // any run made of them.
  //
  // A jump covers about 4 blocks across and 2.4 up, so plain gaps are at most
  // 3 wide and steps at most 2 high.
  const PIT = null; // a biome whose hazard is just a hole
  // pieces: name -> how often, next to the plain ones (flat, gap, hazard, step, platform, double)
  const BIOMES = [
    { bg: "overworld", mega: "megaOverworld", ground: "g", hazard: "t", trap: "t", loot: ["d", "b"], water: true,
      deco: [TREE, TREE, TALL_GRASS, ...FLOWERS],
      pieces: { slimeLaunch: 0.12, buttonLift: 0.08, skeleton: 0.06, treeSlime: 0.12 } },
    { bg: "nether", mega: "megaNether", ground: "n", step: "k", hazard: "L", trap: "F", loot: ["d", "r"],
      pieces: { brickTower: 0.12, fireStep: 0.1 } },
    { bg: "mooshroom", mega: "megaMooshroom", ground: "g", step: "s", hazard: "A", trap: "A", loot: ["d", "$"], water: true,
      deco: [TALL_GRASS, ...FLOWERS],
      pieces: { slimeLaunch: 0.08, floatHop: 0.1 } },
    { bg: "end", mega: "megaEnd", ground: "e", hazard: "T", trap: "T", loot: ["d", "9"],
      pieces: { blinkWall: 0.12, enderman: 0.08 } },
    { bg: "endStorage", mega: "megaEndStorage", ground: "e", hazard: "T", trap: "T", loot: ["9", "d"],
      pieces: { blinkWall: 0.1, floatHop: 0.1 } },
    { bg: "deepCave", mega: "megaDeepCave", ground: "p", hazard: "A", trap: "A", loot: ["@", "d"], water: true,
      pieces: { tunnel: 0.14 } },
    { bg: "night", ground: "g", hazard: "t", trap: "t", loot: ["d"], water: true, deco: [TREE, TALL_GRASS, ...FLOWERS],
      pieces: { skeleton: 0.1, slimeMob: 0.08, tntSoldier: 0.06 } },
    { bg: "space", ground: IRON, hazard: HARM_VOID, trap: null, loot: ["d", "+"],
      pieces: { floatHop: 0.16, sidePlatform: 0.08 } },
    { bg: "catsky", ground: "\u01b7", step: "\u01b8", hazard: PIT, trap: null, loot: [FISH, YARN],
      pieces: { bedLaunch: 0.14, leafClimb: 0.1, sleepyCat: 0.08 } },
    { bg: "cathouse", ground: "\u01b8", step: "\u01b9", hazard: PIT, trap: null, loot: [FISH, YARN], deco: ["\u01ba"],
      pieces: { bedLaunch: 0.1, postClimb: 0.1, cat: 0.1 } },
    { bg: "castle", ground: CASTLE_WALL, hazard: "t", trap: "t", loot: ["+", "d"],
      pieces: { flipFloor: 0.12, cobweb: 0.1, sidePlatform: 0.06 } },
    { bg: "deepdark", ground: SCULK, step: "p", hazard: "A", trap: "A", loot: ["d"],
      pieces: { sensor: 0.08, tunnel: 0.1 } },
    { bg: "sift", ground: "\u01f2", step: "\u01f3", hazard: "A", trap: "A", loot: ["d"], deco: [GLOW_PLANT],
      pieces: { floatHop: 0.1 } },
    // sand and sandstone, magma in the floor, cactus on top of things, and deep sand pits
    { bg: "beach", ground: SAND, step: SANDSTONE, hazard: MAGMA, trap: CACTUS, loot: ["d"],
      pieces: { sandPits: 0.14, cactusPatch: 0.1 } },
    // ice, a roof with icicles hanging from it, ice crystals, and crevasses
    // bridged with brittle ice
    { bg: "icecaves", ground: ICE, hazard: ICE_CRYSTAL, trap: ICE_CRYSTAL, loot: ["d"], roof: ICICLE,
      pieces: { crevasse: 0.14 } },
  ];
  const biomeOf = (bg) => BIOMES.find((b) => b.bg === bg || b.mega === bg);
  // Pieces every biome gets too (a biome's own weight for one wins), so a
  // run is a mix of all sorts of blocks: Endless should be colourful, with
  // elevators, teleporters and everything else. pool: only biomes with water.
  const SHARED_PIECES = { teleWall: 0.05, teleHole: 0.05, rainbowSteps: 0.06, buttonLift: 0.04, slimeLaunch: 0.04, pool: 0.06, wings: 0.15 };
  const piecesOf = (w) => {
    const all = { ...SHARED_PIECES, ...(w.pieces || {}) };
    if (!w.water) delete all.pool;
    if (w.pieces && w.pieces.bedLaunch) delete all.slimeLaunch; // the cat biomes bounce on beds
    return all;
  };
  // a colour for a coloured block: a concrete, now and then a diamond, gold or emerald block
  const colourBlock = (rand) => (rand() < 0.15 ? SHINY_BLOCKS[Math.floor(rand() * 3)] : CONCRETES[Math.floor(rand() * 17)]);
  // the Daily's worlds before the biomes: kept for anything that remembers them
  const ZONE = 200; // Endless changes biome every this many blocks
  const LAP = 800; // and speeds up every this many
  const ENDLESS_W = 4000; // built at the start
  const ENDLESS_MORE = 1000; // and this much more each time you get near the end
  const ENDLESS_HARDEST = 2000; // blocks until the pieces are as hard as they get
  // +5% speed per lap, up to +20%. Even then a jump goes about 5 blocks, so a
  // 3-wide gap and its 3 blocks of landing still work.
  const lapSpeed = (x) => 1 + Math.min(0.2, 0.05 * Math.floor(x / LAP));
  // a gate doesn't have to be in the same spot every time, it just has
  // to put you somewhere known. So a gate is a doorway 2 blocks tall (run
  // through it or hop through it) at one of these heights above the floor:
  // on the floor, up a step, up two steps, or bounced up near the top.
  const GATE_HEIGHTS = [[0, 0.4], [2, 0.25], [4, 0.2], [7, 0.15]];
  // How much loot (diamonds and the biome's own) compared with each spot's
  // own chance. At 1 there were about 4 diamonds every 100 blocks, which
  // was far too many; 0.35 gives about 1.5.
  const LOOT = 0.35;
  // Endless has fewer diamonds than that (his call, 2026-12-18): this much
  // of a diamond's usual chance. The Daily keeps the full amount.
  const ENDLESS_DIAMONDS = 0.5;
  // At a gate you see about 18 blocks past it (a wide phone screen a few more)
  const MOB_AFTER_GATE = 22;

  const seeded = (seed) => () => { // mulberry32: same seed, same level
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };

  // The biome pieces. Each starts at x on floor ground, builds itself, and
  // returns where it ends: on 3 blocks of floor, so the next piece can start.
  const BIOME_PIECES = {
    // run onto a slime block (or cat bed) and it throws you over a gap too wide to jump
    slimeLaunch: (k) => k.launch("m"),
    bedLaunch: (k) => k.launch(CAT_BED),
    // a wall too tall to jump, with something to climb in front of it
    leafClimb: (k) => k.climb(CAT_LEAVES),
    postClimb: (k) => k.climb(k.rand() < 0.5 ? SCRATCH_POST : "\u01c6"),
    // a stretch with a mob on it (cats are friendly; the rest you stomp or jump)
    cat: (k) => k.stroll(CAT_MOB),
    sleepyCat: (k) => k.stroll(SLEEPY_CAT),
    skeleton: (k) => k.stroll(SKELETON),
    slimeMob: (k) => k.stroll(SLIME_MOB),
    tntSoldier: (k) => k.stroll(TNT_SOLDIER),
    enderman: (k) => k.stroll("N"),
    // run over the Button and the floor you're on rises 3, up to a ledge;
    // a Fall block at its end takes you back down
    buttonLift: ({ x, put, ground, floor, notes }) => {
      ground(x, 3);
      for (let i = 3; i < 15; i++) { put(x + i, floor, UP_LIFT_SHORT); notes[noteKey(x + i, floor)] = 3; }
      put(x + 4, floor - 1, BUTTON); // on the elevator: you're riding it when it goes
      for (let i = 15; i < 19; i++) for (let y = floor - 3; y <= floor; y++) ground(x + i, 1, y);
      put(x + 19, floor - 3, ELEVATOR);
      put(x + 20, floor - 3, ELEVATOR);
      ground(x + 19, 5);
      return x + 24;
    },
    // press jump at the Blink to teleport past a wall too tall to jump
    blinkWall: ({ x, put, ground, floor }) => {
      ground(x, 4);
      put(x + 2, floor - 1, "I");
      for (let i = 4; i < 6; i++) for (let y = floor - 7; y <= floor; y++) ground(x + i, 1, y);
      ground(x + 6, 4);
      put(x + 7, floor - 1, "I");
      return x + 10;
    },
    // a low ceiling: jump too high and you bump your head
    tunnel: ({ x, ground, floor, w, loot }) => {
      ground(x, 10);
      for (let i = 2; i < 8; i++) ground(x + i, 1, floor - 3);
      loot(x + 5, floor - 1, w.loot[0]);
      return x + 10;
    },
    // a tower of the biome's step blocks: up two, up two more, and down
    brickTower: ({ x, ground, floor }) => {
      ground(x, 2);
      for (let i = 2; i < 5; i++) for (let y = floor - 2; y <= floor; y++) ground(x + i, 1, y, true);
      for (let i = 5; i < 8; i++) for (let y = floor - 4; y <= floor; y++) ground(x + i, 1, y, true);
      ground(x + 8, 3);
      return x + 11;
    },
    // a step with fire on its top: jump the fire
    fireStep: ({ x, put, ground, floor }) => {
      ground(x, 2);
      for (let i = 2; i < 8; i++) for (let y = floor - 1; y <= floor; y++) ground(x + i, 1, y, true);
      put(x + 5, floor - 2, "F");
      ground(x + 8, 3);
      return x + 11;
    },
    // floating platforms over a wide hole
    floatHop: ({ x, put, ground, floor, w, loot, rand }) => {
      ground(x, 2);
      const a = rand() < 0.5 ? colourBlock(rand) : null, b = a && colourBlock(rand);
      for (let i = 4; i < 6; i++) if (a) put(x + i, floor - 2, a); else ground(x + i, 1, floor - 2);
      for (let i = 8; i < 10; i++) if (b) put(x + i, floor - 1, b); else ground(x + i, 1, floor - 1);
      loot(x + 4, floor - 3, w.loot[0]);
      ground(x + 12, 3);
      return x + 15;
    },
    // a platform sliding side to side across a hole: ride it or hop it
    sidePlatform: ({ x, put, ground, floor }) => {
      ground(x, 2);
      // 3 wide: with 2, landing on it while it slides took a robot's timing
      for (let i = 4; i < 7; i++) put(x + i, floor, PLAT_SIDE);
      ground(x + 9, 3);
      return x + 12;
    },
    // floor that flips you off: jump it like a gap
    flipFloor: ({ x, put, ground, floor }) => {
      ground(x, 2);
      put(x + 2, floor, FLIP);
      put(x + 3, floor, FLIP);
      ground(x + 4, 3);
      return x + 7;
    },
    // a cobweb slows you down for a moment
    cobweb: ({ x, put, ground, floor }) => {
      ground(x, 7);
      put(x + 3, floor - 1, COBWEB);
      return x + 7;
    },
    // an Auto teleport zooms you through a wall too tall to jump
    teleWall: ({ x, put, ground, floor }) => {
      ground(x, 12);
      put(x + 2, floor - 1, TELEPORT);
      for (let i = 5; i < 7; i++) for (let y = floor - 8; y < floor; y++) ground(x + i, 1, y, true);
      put(x + 9, floor - 1, TELEPORT);
      return x + 12;
    },
    // and over a hole too wide to jump
    teleHole: ({ x, put, ground, floor }) => {
      ground(x, 3);
      put(x + 2, floor - 1, TELEPORT);
      ground(x + 13, 5);
      put(x + 14, floor - 1, TELEPORT);
      return x + 18;
    },
    // coloured stairs: up 1, 2, 3 and back down, each step its own colour.
    // 3 wide: with 2 you had to jump again a quarter second after landing,
    // which only the robot could keep up with
    rainbowSteps: ({ x, put, ground, floor, rand }) => {
      ground(x, 3); // a block more run-up: at top speed after a double hazard, 2 was too few
      [1, 2, 3, 2, 1].forEach((h, s) => {
        const c = colourBlock(rand);
        for (let i = 0; i < 3; i++) for (let y = floor - h; y <= floor; y++) put(x + 3 + 3 * s + i, y, c);
      });
      ground(x + 18, 3);
      return x + 21;
    },
    // a pool to swim through (tap jump to swim up). the water has to be
    // in something that holds it, so it's a tank: a wall each side (the
    // biome's step blocks, 2 high, so you can jump in and out) and a floor.
    pool: ({ x, put, ground, floor }) => {
      ground(x, 3);
      for (const wx of [x + 3, x + 12]) for (let y = floor - 2; y <= floor; y++) ground(wx, 1, y, true);
      ground(x + 4, 8);
      for (let i = 4; i < 12; i++) for (let y = floor - 2; y < floor; y++) put(x + i, y, WATER);
      ground(x + 13, 3);
      return x + 16;
    },
    // drawing: a tree on the grass, a slime that bounces you up onto
    // an orange platform, a teleport down to three coloured blocks, a blue
    // pool with a tall pillar and a Blink each side, and a jump to a blue block
    treeSlime: ({ x, put, ground, floor }) => {
      ground(x, 3);
      put(x, floor - 1, TREE);
      put(x + 2, floor, "m");
      for (let i = 7; i < 12; i++) put(x + i, floor - 3, "ǖ"); // orange
      put(x + 11, floor - 4, TELEPORT);
      ["ǚ", "Ǚ", "ǖ"].forEach((c, i) => put(x + 13 + i, floor, c)); // cyan, green, orange
      put(x + 14, floor - 1, TELEPORT);
      ground(x + 16, 1);
      for (let i = 19; i < 29; i++) put(x + i, floor, "ǜ"); // blue
      put(x + 21, floor - 1, "I");
      for (let i = 23; i < 25; i++) for (let y = floor - 7; y < floor; y++) put(x + i, y, "ǜ");
      put(x + 26, floor - 1, "I");
      put(x + 32, floor, "ǜ");
      ground(x + 33, 3);
      return x + 36;
    },
    // wings: grab them and fly over a long hole, up over a tall
    // pillar, down under one hanging from the sky, then glide low enough to
    // get into the tunnel before the gate. The gate takes the wings off (see
    // wingsOff in the physics), and the tunnel's roof runs over the gate, so
    // you can't fly over it: you leave it on the floor like any other gate.
    // A flight climbs about 6 blocks in 5 across but glides down only 3 a
    // second (about 2.5 down for every 6 across), so the pillars are spaced for that.
    wings: ({ x, put, ground, floor, w, loot }) => {
      ground(x, 4);
      put(x + 1, floor - 1, "f");
      // up: a pillar from the bottom, its top 6 above the floor
      for (let i = 9; i < 11; i++) for (let y = floor - 6; y <= floor; y++) ground(x + i, 1, y);
      loot(x + 13, floor - 9, w.loot[0]);
      // down a bit: one hanging from the top, its bottom 6 above the floor
      for (let i = 17; i < 19; i++) for (let y = 0; y <= floor - 7; y++) ground(x + i, 1, y);
      loot(x + 23, floor - 4, "d");
      ground(x + 26, 10);
      // the tunnel: a roof 2 above the floor, solid up to the sky, over the gate's low block
      for (let i = 32; i < 40; i++) for (let y = 0; y <= floor - 3; y++) ground(x + i, 1, y);
      return x + 36;
    },
    // sand pits: deep pits one after another, with sandstone posts
    // between them to land on (3 wide: room to land and jump again)
    sandPits: ({ x, ground, floor, loot }) => {
      ground(x, 2);
      ground(x + 5, 3, floor, true);
      ground(x + 5, 3, floor - 1, true);
      loot(x + 6, floor - 3, "d", 0.5);
      ground(x + 11, 3, floor, true);
      ground(x + 11, 3, floor - 1, true);
      ground(x + 14, 1);
      ground(x + 17, 3);
      return x + 20;
    },
    // a patch of cactus: two to jump, with room to land between them
    cactusPatch: ({ x, put, ground, floor }) => {
      ground(x, 12);
      put(x + 3, floor - 1, CACTUS);
      put(x + 8, floor - 1, CACTUS);
      return x + 12;
    },
    // crevasse: a deep crack in the ice with a brittle ice bridge over
    // it. It breaks soon after you step on it, so you keep running; an ice
    // crystal on the bridge has to be jumped, landing back on the bridge.
    crevasse: ({ x, put, ground, floor, rand }) => {
      ground(x, 3);
      for (let i = 3; i < 13; i++) put(x + i, floor, BRITTLE_ICE);
      if (rand() < 0.5) put(x + 7, floor - 1, ICE_CRYSTAL);
      ground(x + 13, 3);
      return x + 16;
    },
    // a sculk sensor: the screen goes dark for a bit
    sensor: ({ x, put, ground, floor }) => {
      ground(x, 6);
      put(x + 2, floor - 1, SCULK_SENSOR);
      return x + 6;
    },
  };

  // hardAt(x): 0 (gentle) to 1 (hardest) at block x. Returns the grid, the
  // level's notes (Up elevators' heights), where each gate is, and what each
  // piece was (for the robot's report).
  // x0: where this stretch starts in the whole run (Endless adds stretches as you go)
  // diamonds: how many diamonds compared with usual (Endless has fewer)
  const buildLevel = (width, worldAt, rand, hardAt = () => 0.3, x0 = 0, diamonds = 1) => {
    const g = Array.from({ length: H }, () => Array(width).fill(AIR));
    const floor = H - 1;
    // gates: each gate's doorway column; gateRows: the row you run through it in
    const notes = {}, gates = [], gateRows = [], pieces = [];
    const put = (x, y, ch) => { if (x >= 0 && x < width && y >= 0 && y < H) g[y][x] = ch; };
    // loot at (x, y), with this chance times LOOT
    const loot = (x, y, ch, chance = 1) => { if (rand() < chance * LOOT * (ch === "d" ? diamonds : 1)) put(x, y, ch); };
    // n blocks of the biome's ground from x (in row y; step: its step blocks, if it has them)
    const ground = (x, n = 1, y = floor, step = false) => {
      for (let i = 0; i < n; i++) { const w = worldAt(x + i); put(x + i, y, (step && w.step) || w.ground); }
    };
    const pick = (n) => Math.floor(rand() * n);
    // How wide a hazard can be at x. A hole (or lava or void in the floor)
    // only needs you over ground when you come down: up to 3 is fine. TNT,
    // spikes and the like sit on the floor, so you must clear their height
    // the whole way across: the robot measured 2 TNT at 133 ms to time it
    // at normal speed and 3 TNT at 33-83 ms, too tight for a person (150 ms
    // is about the limit). And a row of them adds up: land a little late
    // and the next jump starts late. So 1 wide for the first three laps, 2
    // after (with a block more floor after it: see spare), checked with the
    // robot's human mode (robot/endless.js --human 150): at +10% speed 2
    // wide was still too tight in a row; from +15% the jumps are long enough.
    const onFloor = (x) => { const h = worldAt(x).hazard; return !(h === PIT || h === "L" || h === HARM_VOID || h === MAGMA); };
    const widest = (x) => (!onFloor(x) ? 3 : x + x0 < 3 * LAP ? 1 : 2);
    // a block more floor after a 2-wide floor hazard, to land and get ready
    const spare = (x, n) => (n >= 2 && onFloor(x) ? 1 : 0);
    // n squares of the biome's hazard from x (lava and void sit in the floor,
    // a hole is just a hole, the rest sit on the floor)
    const hazard = (x, n) => {
      const w = worldAt(x);
      for (let i = 0; i < n; i++) {
        if (w.hazard === PIT) continue;
        if (w.hazard === "L" || w.hazard === HARM_VOID || w.hazard === MAGMA) put(x + i, floor, w.hazard);
        else { ground(x + i); put(x + i, floor - 1, w.hazard); }
      }
    };
    const kit = {
      put, ground, floor, notes, rand, pick, loot,
      // A run-up, the bouncy block, a hole, and a ledge 3 high: a jump only
      // goes 2.4 high, so only the bounce (twice as high) gets you up. It
      // lands you 1 to 2 blocks onto the 4-wide ledge, so it isn't fiddly.
      // (A 6-wide hole instead needed exact timing: you landed just short.)
      launch: (ch) => {
        const x = kit.x;
        ground(x, 3);
        put(x + 2, floor, ch);
        for (let i = 7; i < 11; i++) for (let y = floor - 3; y <= floor; y++) ground(x + i, 1, y, true);
        ground(x + 11, 3);
        return x + 14;
      },
      climb: (ch) => {
        const x = kit.x;
        ground(x, 3);
        for (let y = floor - 5; y < floor; y++) put(x + 2, y, ch);
        for (let i = 3; i < 7; i++) for (let y = floor - 4; y <= floor; y++) ground(x + i, 1, y, true);
        ground(x + 7, 4);
        return x + 11;
      },
      // A mob wakes up when it comes on screen. It must not be on screen
      // before the last gate, or it would already be moving when you got
      // there, and the gate wouldn't fix where everything is: closer than
      // MOB_AFTER_GATE, the stretch has no mob.
      stroll: (mob) => {
        const x = kit.x, w = kit.w;
        ground(x, 10);
        if (x + 7 - kit.gateAt >= MOB_AFTER_GATE) put(x + 7, floor - 1, mob);
        for (let i = 2; i < 5; i++) loot(x + i, floor - 2, w.loot[pick(w.loot.length)], 0.5);
        return x + 10;
      },
    };
    // A gate h blocks above the floor (h 0: on the floor). Its roof is one
    // block 2 above where you stand: a jump only goes 2.4 high, so you can't
    // get over it, and you can't run in above it either. Under a raised
    // gate it's solid down to the floor, so you can't go under it: you climb
    // up to it (a step is at most 2, so 7 needs the bouncy block), run
    // through, and drop off the far end back to the floor.
    const gate = (x, h = 0) => {
      // ledges: [from, to, height], in blocks after x
      let ledges, door, end;
      if (h === 0) { ground(x, 9); door = x + 3; end = x + 9; } else {
        if (h === 7) {
          // a run-up and a bouncy block (a cat bed in the cat biomes), a hole, then a ledge 3 up
          ground(x, 3);
          put(x + 2, floor, worldAt(x).pieces && worldAt(x).pieces.bedLaunch ? CAT_BED : "m");
          ledges = [[7, 12, 3], [12, 17, 5], [17, 24, 7]];
        } else {
          ground(x, 3);
          ledges = h === 2 ? [[3, 10, 2]] : [[3, 8, 2], [8, 15, 4]];
        }
        for (const [a, b, lh] of ledges) for (let i = a; i < b; i++) for (let y = floor - lh; y <= floor; y++) ground(x + i, 1, y, true);
        const top = ledges[ledges.length - 1];
        door = x + top[0] + 3;
        if (rand() < LOOT * 1.5 * (worldAt(x).loot[0] === "d" ? diamonds : 1)) put(door - 2, floor - h - 2, worldAt(x).loot[0]);
        // the drop back down: room to land, however you went off the end
        const land = h >= 4 ? 9 : 6;
        ground(x + top[1], land);
        end = x + top[1] + land;
      }
      put(door, floor - h - 3, worldAt(door).ground);
      gates.push(door);
      gateRows.push(floor - h - 1);
      kit.gateAt = door;
      return end;
    };
    const gateHeight = () => {
      let r = rand() * GATE_HEIGHTS.reduce((a, [, n]) => a + n, 0), i = 0;
      while (r > GATE_HEIGHTS[i][1]) r -= GATE_HEIGHTS[i++][1];
      return GATE_HEIGHTS[i][0];
    };
    ground(0, 10);
    put(2, floor - 1, "P");
    let x = 10, left = 0, onFloor0 = true; // pieces until the next gate; the next gate must be on the floor
    while (x < width - 50) {
      if (left === 0) { x = gate(x, onFloor0 ? 0 : gateHeight()); onFloor0 = false; left = 3 + pick(3); continue; }
      left--;
      const d = hardAt(x), w = worldAt(x);
      // harder: fewer flat breathers, more hazards; then the biome's own pieces
      const special = Object.entries(piecesOf(w));
      const weights = [0.22 - 0.14 * d, 0.2, 0.2 + 0.05 * d, 0.2, 0.18, 0.2 * d, ...special.map(([, n]) => n)];
      let r = rand() * weights.reduce((a, b) => a + b), kind = 0;
      while (r > weights[kind]) r -= weights[kind++];
      const start = x;
      const name = kind >= 6 ? special[kind - 6][0] : ["flat", "gap", "hazard", "step", "platform", "double"][kind];
      if (kind >= 6) {
        Object.assign(kit, { x, w, d });
        x = BIOME_PIECES[name](kit);
        if (name === "wings") { left = 0; onFloor0 = true; } // its tunnel runs into a floor gate, which takes the wings off
      } else if (kind === 0) { // flat, with loot to hop for
        const n = Math.max(3, 4 + pick(4) - Math.round(2 * d));
        ground(x, n);
        for (let i = 1; i < n - 1; i++) loot(x + i, floor - 2 - pick(2), w.loot[pick(w.loot.length)], 0.35);
        if (w.deco && n >= 4) put(x + 1, floor - 1, w.deco[pick(w.deco.length)]);
        x += n;
      } else if (kind === 1) { // a gap
        const n = 2 + pick(2);
        loot(x + 1, floor - 3, "d", 0.5);
        ground(x + n, 3);
        x += n + 3;
      } else if (kind === 2) { // the biome's hazard, wider when it's hard
        ground(x, 2);
        const n = Math.min(widest(x), 1 + pick(d > 0.5 ? 3 : 2)), e = spare(x, n);
        hazard(x + 2, n);
        loot(x + 2, floor - 3, "d", 0.5);
        ground(x + 2 + n, 3 + e);
        x += 2 + n + 3 + e;
      } else if (kind === 3) { // a step up and back down, maybe with a trap on top
        const h = 1 + pick(2), n = 3 + pick(3);
        ground(x, 2);
        for (let i = 0; i < n; i++) for (let y = floor; y >= floor - h; y--) ground(x + 2 + i, 1, y, true);
        if (d > 0.6 && n >= 4 && w.trap && rand() < 0.5) {
          // on its last block: run along the top and jump it. (In the middle,
          // you had to land on two blocks and jump again at once, which the
          // robot found can't be done at full speed after a double hazard.)
          put(x + 2 + n - 1, floor - h - 1, w.trap);
          ground(x + 2 + n, 1);
          x++; // and a block more floor after it, to land and get ready
        } else loot(x + 2 + (n >> 1), floor - h - 1, "d", 0.6);
        ground(x + 2 + n, 3);
        x += 2 + n + 3;
      } else if (kind === 4) { // a wide gap with a low platform in the middle: two jumps
        ground(x, 2);
        const c = rand() < 0.5 ? colourBlock(rand) : null; // half of them coloured
        for (let i = 4; i < 8; i++) if (c) put(x + i, floor - 1, c); else ground(x + i, 1, floor - 1);
        loot(x + 5, floor - 2, "d");
        ground(x + 10, 3);
        x += 13;
      } else { // two hazards close together (only once it's getting hard)
        ground(x, 2);
        const a = Math.min(widest(x), 1 + pick(2)), b = Math.min(widest(x), 1 + pick(2));
        const ea = spare(x, a), eb = spare(x, b);
        hazard(x + 2, a);
        ground(x + 2 + a, 3 + ea);
        hazard(x + 5 + a + ea, b);
        ground(x + 5 + a + ea + b, 3 + eb);
        x += 8 + a + b + ea + eb;
      }
      pieces.push({ x: start, to: x, name, bg: w.bg });
    }
    x = gate(x);
    ground(x, width - x);
    // a biome with a roof (the Ice caves): its ground along the top, with
    // something hanging from it now and then, wherever nothing's there yet
    for (let rx = 0; rx < width; rx++) {
      const w = worldAt(rx);
      if (!w.roof) continue;
      if (g[0][rx] === AIR) g[0][rx] = w.ground;
      if (g[1][rx] === AIR && g[2][rx] === AIR && rand() < 0.3) g[1][rx] = w.roof;
    }
    return { g, notes, gates, gateRows, pieces };
  };

  // Endless: the Overworld first, then every other biome in a shuffled order,
  // then round again in the Mega versions (where there is one), shuffled again.
  // opts (for the robot): seed, and biomes to use instead (bg keys).
  const makeEndless = (opts = {}) => {
    const rand = seeded(opts.seed != null ? opts.seed : Math.floor(Math.random() * 1e9));
    const shuffle = (a) => { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rand() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
    let order;
    if (opts.biomes) order = opts.biomes.slice();
    else {
      const rest = BIOMES.filter((b) => b.bg !== "overworld").map((b) => b.bg);
      order = ["overworld", ...shuffle(rest.slice())];
      order.push(...shuffle(BIOMES.map((b) => b.mega || b.bg)));
    }
    const zones = Array.from({ length: Math.ceil(ENDLESS_W / ZONE) }, (_, i) => order[i % order.length]);
    const worldAt = (x) => biomeOf(zones[Math.min(zones.length - 1, Math.floor(x / ZONE))]);
    const hard = (x) => Math.min(1, x / ENDLESS_HARDEST);
    const built = buildLevel(ENDLESS_W, worldAt, rand, hard, 0, ENDLESS_DIAMONDS);
    // it should build more as you go. The play screen calls extend when
    // you get near the end: the next stretch, built the same way, from the
    // same seed, going on through the biomes.
    let end = ENDLESS_W;
    const extend = () => {
      const from = end;
      while (zones.length * ZONE < from + ENDLESS_MORE) zones.push(...shuffle(BIOMES.map((b) => b.mega || b.bg)));
      const c = buildLevel(ENDLESS_MORE, (x) => worldAt(x + from), rand, (x) => hard(x + from), from, ENDLESS_DIAMONDS);
      c.g[H - 2][2] = AIR; // its start mark: you're already running
      end += ENDLESS_MORE;
      const notes = {};
      for (const [k, v] of Object.entries(c.notes)) { const [x, y] = k.split(",").map(Number); notes[noteKey(x + from, y)] = v; }
      return { rows: c.g.map((r) => r.join("")), notes, gates: c.gates.map((g) => g + from), gateRows: c.gateRows,
        pieces: c.pieces.map((p) => ({ ...p, x: p.x + from, to: p.to + from })) };
    };
    return { name: "♾️ Endless", rows: built.g.map((r) => r.join("")), notes: built.notes, bg: zones[0],
      zones, zoneW: ZONE, endless: true, gates: built.gates, gateRows: built.gateRows, pieces: built.pieces, extend };
  };

  // ---------- daily challenge ----------
  const DAILY_KEY = "blockdash_daily_v1";
  const ENDLESS_BEST_KEY = "blockdash_endless_best";
  // Creative mode: unlocked by searching "cool cat" in the
  // level list, then switched on and off there. { unlocked, on }
  const CREATIVE_KEY = "blockdash_creative_v1";
  const creative = () => {
    try { return JSON.parse(localStorage.getItem(CREATIVE_KEY)) || {}; } catch (e) { return {}; }
  };
  const setCreative = (c) => { try { localStorage.setItem(CREATIVE_KEY, JSON.stringify(c)); } catch (e) { /* ignore */ } };
  const TRAIL_KEY = "blockdash_trail";

  // ---------- modes ----------
  // His five modes (designed 2026-12-20). time: the whole game's speed
  // (slow motion or fast-forward: jumps land in the same places). run: only
  // your speed on the ground. In the air it's normal (his idea, 2026-12-23), so
  // jumps go as far as ever. shots: a Shooter block's stars' speed (1 if left
  // out): stars must stay slower than you run, so Easy slows them down too.
  // hits: how many hits you can take before you die. saves: "level" (the level's
  // save points for this mode), "one" (one of those, picked at random), "none".
  // Each save point says which modes it's for (see SAVE_MODES): Noob used to
  // save by itself anywhere, but some of those spots couldn't be won from.
  // Still to decide (his answers to come): hard and pro are fast-forward for
  // now.
  const MODES = {
    noob: { name: "Noob", time: 0.5, run: 1, hits: 4, saves: "level" },
    easy: { name: "Easy", time: 1, run: 0.5, shots: 0.5, hits: 2, saves: "level" },
    normal: { name: "Normal", time: 1, run: 1, hits: 1, saves: "level" },
    hard: { name: "Hard", time: 1.25, run: 1, hits: 1, saves: "one" },
    pro: { name: "Pro", time: 1.5, run: 1, hits: 1, saves: "none" },
  };
  // The modes a save point can be for, each with its own colour in the Level
  // Maker. A save point's note adds up its modes' numbers; no note = all four.
  // (Pro never has save points.)
  const SAVE_MODES = [["noob", 1, "#5fd35f"], ["easy", 2, "#4fc3ff"], ["normal", 4, "#ffd54a"], ["hard", 8, "#ff5a4a"]];
  const SAVE_ALL = 15;
  const saveModesAt = (notes, x, y) => +(notes && notes[noteKey(x, y)]) || SAVE_ALL;
  const MODE_KEY = "blockdash_mode_v1";
  const modeNow = () => {
    let m = null;
    try { m = localStorage.getItem(MODE_KEY); } catch (e) { /* none */ }
    return MODES[m] ? m : "normal";
  };
  const setMode = (m) => { try { localStorage.setItem(MODE_KEY, m); } catch (e) { /* ignore */ } };
  // Daddy mode, "Daddy Fun Edition" in the game (his prank on his dad): nothing can hurt you, but you can't hurt
  // the boss either, so the fight never ends, wall jumps sometimes slip,
  // and the level slowly gets faster and faster. Search "daddy mode" to switch it
  // on. The way out is a secret (his idea): click the Oops badge 5 times.
  // Nothing you do in it is saved. Not for Endless, the daily level or the Cat Box's.
  const PRANK_KEY = "blockdash_prank", PRANK_PHRASE = "daddy mode";
  const PRANK_TOP = 2, PRANK_RAMP = 100; // up to twice as fast, after this many seconds of a level
  const prankOn = () => { try { return localStorage.getItem(PRANK_KEY) === "1"; } catch (e) { return false; } };
  const setPrank = (on) => {
    try { if (on) localStorage.setItem(PRANK_KEY, "1"); else localStorage.removeItem(PRANK_KEY); } catch (e) { /* just not saved */ }
    if (!on) setTheo(false);
  };
  // The detector (blockdash-detector.js) said it's Theo: his secret powers. Only
  // until this tab is closed, so his dad doesn't find them switched on.
  const THEO_KEY = "blockdash_theo";
  const theoIn = () => { try { return prankOn() && sessionStorage.getItem(THEO_KEY) === "1"; } catch (e) { return false; } };
  const setTheo = (on) => { try { if (on) sessionStorage.setItem(THEO_KEY, "1"); else sessionStorage.removeItem(THEO_KEY); } catch (e) { /* no powers, then */ } };
  const prankOffButton = (after) => {
    const b = el("button", "small", "😜 Turn off Daddy mode");
    b.onclick = () => { setPrank(false); toast("😎 Daddy Fun Edition is off"); after(); };
    return b;
  };
  // The Weird Update (his idea): another prank mode with its own detector questions.
  // Search "the weird update". So far it changes the title and the looks (blockdash-weirdlook.js): its pranks come next.
  const WEIRD_KEY = "blockdash_weird", WEIRD_THEO_KEY = "blockdash_weird_theo", WEIRD_PHRASE = "the weird update";
  const WEIRD_NOT = ["level maker", "test play", "art studio", "music maker"]; // where he's making things, so he can see what he's doing
  const weirdOn = () => { try { return localStorage.getItem(WEIRD_KEY) === "1"; } catch (e) { return false; } };
  const weirdTheo = () => { try { return weirdOn() && sessionStorage.getItem(WEIRD_THEO_KEY) === "1"; } catch (e) { return false; } }; // (until this tab is closed)
  const setWeird = (on, theo) => {
    try {
      if (on) localStorage.setItem(WEIRD_KEY, "1"); else localStorage.removeItem(WEIRD_KEY);
      if (on && theo) sessionStorage.setItem(WEIRD_THEO_KEY, "1"); else sessionStorage.removeItem(WEIRD_THEO_KEY);
    } catch (e) { /* just not saved */ }
  };
  // Five tasks to beat it (his idea): each sounds easy, but one of the tricks is
  // in the way. The sneaky ways so far: "easy" is waking the
  // cat with the button that falls off (see looseButton), "wall" is luck, "speed" is a level full of wither roses (see creativeWin), "fail" is
  // dragging the boss's TNT onto yourself (see grabTnt), "boss" is
  // dragging five of them onto the boss (see tntHitsMech).
  const PRANK_TASKS_KEY = "blockdash_prank_tasks";
  const PRANK_TASKS = [["easy", "Turn on Easy mode"], ["boss", "Defeat the boss"], ["wall", "Finish a wall jump"], ["speed", "Play a level on the same speed"], ["fail", "Fail a level"]];
  const prankTasks = () => { try { return JSON.parse(localStorage.getItem(PRANK_TASKS_KEY)) || {}; } catch (e) { return {}; } };
  const prankTask = (id) => {
    const got = prankTasks();
    if (got[id]) return;
    got[id] = 1;
    try { localStorage.setItem(PRANK_TASKS_KEY, JSON.stringify(got)); } catch (e) { /* just not saved */ }
    toast(`✅ Task done: ${PRANK_TASKS.find((t) => t[0] === id)[1]}! ${Object.keys(got).length} of ${PRANK_TASKS.length}`);
    if (Object.keys(got).length < PRANK_TASKS.length) return;
    // (after the finish show, if that's playing)
    const ending = () => { if (window.BDPrankShow.showing()) setTimeout(ending, 500); else dealShow(askDeal); };
    setTimeout(ending, 2500);
  };
  // All five done: beaten! The ending is a deal (his idea), and his dad can't have
  // both: "fixed" leaves the TNT Mech's hiding place out of the normal fight,
  // and allows the mode his dad wants to make; "kept" brings the hiding place back, and
  // that mode isn't allowed. The mode isn't made yet: it should ask prankDeal().
  // The mode stays on until he picks, so it asks again on the menu if he left.
  const DEAL_KEY = "blockdash_prank_deal";
  const prankDeal = () => { try { return localStorage.getItem(DEAL_KEY); } catch (e) { return null; } };
  // The show before the question (his ask): it goes dark, the five things he beat
  // fly in, whirl round faster and faster, crash together, and the title slams
  // down. A click skips it. On low effects nothing flashes or shakes.
  const DEAL_SHOW = 5.2, DEAL_CRASH = 3.4;
  const dealScene = (ctx, w, h, t, calm) => {
    const cx = w / 2, cy = h / 2, u = Math.min(w, h) / 10, ease = (k) => 1 - (1 - k) ** 3;
    const part = (from, long) => clamp((t - from) / long, 0, 1);
    const after = t - DEAL_CRASH;
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.clearRect(0, 0, w, h);
    // two dark doors slide shut
    const shut = ease(part(0, 0.6));
    ctx.fillStyle = "#07070c";
    ctx.fillRect(0, 0, cx * shut + 1, h);
    ctx.fillRect(w - cx * shut - 1, 0, cx * shut + 1, h);
    if (after > 0 && after < 0.5 && !calm) ctx.translate(Math.sin(t * 90) * u * 0.3 * (1 - after * 2), Math.cos(t * 77) * u * 0.3 * (1 - after * 2));
    if (after > 0) {
      // rays of light turning behind the title
      ctx.save();
      ctx.translate(cx, cy);
      ctx.rotate(t * 0.4);
      ctx.fillStyle = "#ffd54a";
      ctx.globalAlpha = 0.16 * Math.min(1, after * 2);
      for (let i = 0; i < 12; i++) {
        ctx.rotate(Math.PI / 6);
        ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(w, -w * 0.12); ctx.lineTo(w, w * 0.12); ctx.fill();
      }
      ctx.restore();
    }
    // the cat, the boss, the wall jump, the wither rose and the TNT
    if (after < 0) {
      const inwards = part(DEAL_CRASH - 0.6, 0.6);
      const turn = t * 1.2 + Math.max(0, t - 1.6) ** 2 * 2.6;
      [SLEEPY_CAT, "boss", WALL_JUMP, "w", "t"].forEach((key, i) => {
        const come = ease(part(0.5 + i * 0.3, 0.45));
        if (!come) return;
        const far = (w + h) * (1 - come) + u * 3 * (1 - inwards ** 2);
        for (let ghost = calm ? 0 : 3; ghost >= 0; ghost--) { // with a trail when it's going fast
          if (ghost && t < 2) continue;
          const a = turn + i * Math.PI * 0.4 - ghost * 0.12;
          const size = u * 1.7, x = cx + Math.cos(a) * far, y = cy + Math.sin(a) * far;
          ctx.globalAlpha = ghost ? 0.28 - ghost * 0.07 : 1;
          if (key === "boss") Art.drawSprite(ctx, "boss", x - size * 0.45, y - size * 0.6, size * 0.9, size * 1.2);
          else drawTile(ctx, key, x - size / 2, y - size / 2, size, 0, false);
        }
      });
      ctx.globalAlpha = 1;
      return;
    }
    // the crash: rings, and blocky bits flying everywhere
    const colors = ["#ffd54a", "#ff8a3d", "#e04a2f", "#4fe0d8", "#c58bff", "#ffffff"];
    for (let i = 0; i < 3; i++) {
      const k = clamp((after - i * 0.12) / 0.9, 0, 1);
      if (!k || k === 1) continue;
      ctx.globalAlpha = 1 - k;
      ctx.lineWidth = u * 0.35 * (1 - k);
      ctx.strokeStyle = colors[i];
      ctx.beginPath(); ctx.arc(cx, cy, ease(k) * w * 0.6, 0, Math.PI * 2); ctx.stroke();
    }
    for (let i = 0; i < 90; i++) {
      const a = i * 2.4, v = u * (4 + (i * 37 % 11)), s = u * (0.12 + (i % 4) * 0.07);
      ctx.globalAlpha = clamp(1.8 - after, 0, 1);
      ctx.fillStyle = colors[i % colors.length];
      ctx.fillRect(cx + Math.cos(a) * v * after, cy + Math.sin(a) * v * after + u * 4 * after * after, s, s);
    }
    if (!calm && after < 0.35) { ctx.globalAlpha = 0.85 * (1 - after / 0.35); ctx.fillStyle = "#fff"; ctx.fillRect(-u, -u, w + u * 2, h + u * 2); }
    // the title slams down
    const slam = part(DEAL_CRASH + 0.25, 0.3);
    if (slam) {
      ctx.globalAlpha = slam;
      ctx.translate(cx, cy);
      const big = calm ? 1 : 1 + (1 - slam) ** 2 * 5;
      ctx.scale(big, big);
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      for (const [text, y, size, color] of [["YOU BEAT", -u * 0.9, u * 1.1, "#ffffff"], ["DADDY FUN EDITION!", u * 0.6, Math.min(u * 1.3, w / 13), "#ffd54a"]]) {
        ctx.font = `bold ${size}px ui-monospace, monospace`;
        ctx.fillStyle = "#7a3b00"; ctx.fillText(text, size * 0.07, y + size * 0.07);
        ctx.fillStyle = color; ctx.fillText(text, 0, y);
      }
    }
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.globalAlpha = 1;
  };
  // The show when you win a level in Daddy mode (blockdash-prankshow.js)
  const finishShow = () => window.BDPrankShow.play({
    tile: (ctx, key, x, y, size) => drawTile(ctx, key, x, y, size, 0, false),
    sprite: (ctx, key, x, y, w, h) => Art.drawSprite(ctx, key, x, y, w, h),
    ratio: (key) => { const sp = Art.SPRITES[key]; return sp && sp.height ? sp.width / sp.height : 1; },
    cat: SLEEPY_CAT, fish: FISH, chest: CHEST, chestOpen: CHEST_OPEN,
    things: ["d", "t", SLEEPY_CAT, "$", WALL_JUMP, "w", "+"],
  }, theoIn()); // (only Theo can skip it)
  const dealShow = (then) => {
    if (document.querySelector(".prank-deal")) return;
    const c = el("canvas", "deal-show prank-deal");
    c.width = innerWidth; c.height = innerHeight;
    document.body.appendChild(c);
    const ctx = c.getContext("2d"), calm = window.BDEffects.calm(), start = performance.now();
    const beats = [0.9, 1.2, 1.5, 1.8, 2.1].map((at) => [at, "thud"]).concat([[DEAL_CRASH, "boom"]]);
    let over = false;
    const finish = () => { if (over) return; over = true; c.remove(); then(); };
    const draw = () => {
      if (over) return;
      const t = (performance.now() - start) / 1000;
      while (beats.length && t >= beats[0][0]) window.BDMusic.sfx(beats.shift()[1]);
      dealScene(ctx, c.width, c.height, t, calm);
      requestAnimationFrame(draw);
    };
    c.onclick = finish;
    setTimeout(finish, DEAL_SHOW * 1000); // (not from draw: that stops in a hidden tab)
    draw();
  };
  const askDeal = () => {
    if (!prankOn() || Object.keys(prankTasks()).length < PRANK_TASKS.length || document.querySelector(".prank-deal")) return;
    const shade = el("div", "reward-shade prank-deal"), box = el("div", "reward-box");
    box.append(el("div", "reward-big", "😜 YOU BEAT DADDY FUN EDITION!"), el("p", null, "Now you have to choose. You can't have both!"));
    const pick = (deal, text, done) => {
      const b = el("button", "green", text);
      b.onclick = () => {
        try { localStorage.setItem(DEAL_KEY, deal); } catch (e) { /* just not saved */ }
        setPrank(false);
        shade.remove();
        toast(done);
        if (document.querySelector(".prank-tasks")) showMenu();
      };
      box.appendChild(b);
    };
    pick("fixed", "🔧 Remove the boss glitch, and have your features", "🤝 Deal! The boss glitch is gone, and you can have your features");
    pick("kept", "🤖 Keep the boss glitch, but no features for you", "🤝 Deal! The boss glitch stays, and no features for you");
    shade.appendChild(box);
    document.body.appendChild(shade);
  };
  // Flung out of the boss fight (see hidingUnderArm): every level after the first
  // is locked until the first one is beaten again. Only in Daddy mode: the real
  // progress isn't touched.
  const PRANK_LOCK_KEY = "blockdash_prank_locked";
  const prankLocked = () => { try { return prankOn() && localStorage.getItem(PRANK_LOCK_KEY) === "1"; } catch (e) { return false; } };
  const setPrankLock = (on) => { try { if (on) localStorage.setItem(PRANK_LOCK_KEY, "1"); else localStorage.removeItem(PRANK_LOCK_KEY); } catch (e) { /* ignore */ } };
  const prankPanel = () => {
    const got = prankTasks();
    const panel = el("div", "panel prank-tasks");
    panel.appendChild(el("h2", null, `😜 Daddy Fun Edition: ${Object.keys(got).length} of ${PRANK_TASKS.length} tasks`));
    PRANK_TASKS.forEach(([id, name], i) => panel.appendChild(el("div", "prank-task", `${got[id] ? "✅" : "⬜"} ${i + 1}. ${name}`)));
    return panel;
  };
  // ...and a cat is asleep on the modes and the player's settings (his idea), so
  // they can't be clicked. Never on Special effects (someone may need it to stop
  // the flashing) or the sound.
  const SNORES = ["😴 Zzz… the cat is sleeping on that", "😾 Shhh! You'll wake the cat", "😴 The cat rolled over and went back to sleep"];
  let snores = 0;
  const catNaps = (buttons) => {
    if (!prankOn()) return;
    for (const b of buttons) {
      if (catsUp.has(b.dataset.nap)) continue; // this one's been woken up
      const works = b.onclick;
      b.wakeCat = () => {
        catsUp.add(b.dataset.nap);
        b.classList.remove("cat-nap");
        b.classList.add("cat-up");
        setTimeout(() => cat.remove(), 700); // after it has run off
        b.onclick = works;
        window.BDMusic.sfx("cat");
        toast("🙀 MEOW! You woke up the cat, and it ran away");
      };
      const cat = spriteThumb(SLEEPY_CAT, 48, 32);
      cat.classList.add("nap-cat");
      b.classList.add("cat-nap");
      b.appendChild(cat);
      b.onclick = () => {
        if (theoIn()) { b.wakeCat(); return; } // one of his secret powers
        window.BDMusic.sfx("cat");
        toast(SNORES[snores++ % SNORES.length]);
      };
    }
  };
  let testMode = "normal"; // the mode the Level Maker's ▶ Test plays in
  // the mode picker on the Play tab (where it goes is still his call)
  // The way to wake a cat (his idea): the "into the nether" button is broken. Tap
  // it enough and it falls off, and you can drag it onto a cat. All of this
  // starts over with a new go, or when the page is loaded again.
  const LOOSE_LEVEL = "into the nether";
  const QUIET_TAPS = 10, LOOSE_TAPS = 16; // nothing at all for the first 10 (his number), then it creaks, then it falls
  const catsUp = new Set(); // the buttons whose cat is awake
  let looseTaps = 0, looseAt = null; // where the fallen button was left
  const looseReset = () => { catsUp.clear(); looseTaps = 0; looseAt = null; };
  const looseButton = (b) => {
    if (looseTaps >= LOOSE_TAPS) { b.style.visibility = "hidden"; dropButton(b, false); return; }
    // no messages: it shouldn't be obvious (his ask)
    const hang = () => { b.style.transformOrigin = "top left"; b.style.transform = `rotate(${Math.max(0, looseTaps - QUIET_TAPS) * 3}deg)`; };
    hang();
    b.onclick = () => {
      if (looseTaps >= LOOSE_TAPS) return;
      looseTaps++;
      hang();
      if (looseTaps > QUIET_TAPS) window.BDMusic.sfx(looseTaps < LOOSE_TAPS ? "creak" : "thud");
      if (looseTaps < LOOSE_TAPS) return;
      b.style.visibility = "hidden";
      dropButton(b, true);
      toast("💥 CLUNK! The button fell off. You can pick it up and drag it");
    };
  };
  const dropButton = (from, falling) => {
    const b = el("button", from.className + " loose-button" + (falling ? " falling" : ""), from.textContent);
    if (looseAt) { b.style.left = looseAt.x + "px"; b.style.top = looseAt.y + "px"; b.style.bottom = "auto"; }
    b.onpointerdown = (e) => {
      e.preventDefault();
      const box = b.getBoundingClientRect(), dx = e.clientX - box.left, dy = e.clientY - box.top;
      b.classList.remove("falling");
      const move = (m) => {
        if (m.pointerId !== e.pointerId) return;
        looseAt = { x: clamp(m.clientX - dx, 0, Math.max(0, innerWidth - box.width)), y: clamp(m.clientY - dy, 0, Math.max(0, innerHeight - box.height)) };
        b.style.left = looseAt.x + "px"; b.style.top = looseAt.y + "px"; b.style.bottom = "auto";
      };
      const stop = () => {
        window.removeEventListener("pointermove", move);
        window.removeEventListener("pointerup", up);
        window.removeEventListener("pointercancel", stop);
      };
      const up = (u) => {
        if (u.pointerId !== e.pointerId) return;
        stop();
        b.style.visibility = "hidden"; // to see what's under it
        const under = document.elementFromPoint(u.clientX, u.clientY);
        b.style.visibility = "";
        const napping = under && under.closest(".cat-nap");
        if (napping) napping.wakeCat();
      };
      window.addEventListener("pointermove", move);
      window.addEventListener("pointerup", up);
      window.addEventListener("pointercancel", stop);
    };
    root.appendChild(b);
  };
  const modeRow = () => {
    const row = el("div", "mode-row");
    row.appendChild(el("span", "mode-label", "Mode:"));
    for (const [key, m] of Object.entries(MODES)) {
      const b = el("button", "small" + (key === modeNow() ? " green" : ""), m.name);
      b.dataset.nap = "mode " + key;
      b.dataset.mode = key;
      b.onclick = () => {
        setMode(key);
        window.BDStats?.tap("mode", key);
        if (prankOn() && key === "easy") prankTask("easy");
        if (key === "easy") window.BDWeirdTasks.done("easy");
        showMenu();
      };
      row.appendChild(b);
    }
    window.BDWeirdTasks.modes(row.querySelectorAll("button"));
    catNaps(row.querySelectorAll("button"));
    return row;
  };
  // A level as this mode plays it: only the save points that are for it. Hard
  // keeps one of those (picked at random each time you start it), pro has none.
  const modeLevel = (level, mode) => {
    const saves = MODES[mode].saves;
    const bit = (SAVE_MODES.find(([k]) => k === mode) || [])[1] || 0;
    const spots = [];
    let all = 0;
    level.rows.forEach((r, y) => {
      for (let x = 0; x < r.length; x++) {
        if (baseOf(r[x]) !== "C") continue;
        all++;
        if (saveModesAt(level.notes, x, y) & bit) spots.push(y + "," + x);
      }
    });
    if (!all || (saves === "level" && spots.length === all)) return level;
    const keep = new Set(saves === "one" && spots.length ? [spots[Math.floor(Math.random() * spots.length)]] : saves === "level" ? spots : []);
    const rows = level.rows.map((r, y) => r.split("").map((c, x) => (baseOf(c) !== "C" || keep.has(y + "," + x) ? c : AIR)).join(""));
    return Object.assign({}, level, { rows });
  };
  const DAILY_COINS = 100;
  const dayKey = (d = new Date()) =>
    `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
  const yesterdayKey = () => { const d = new Date(); d.setDate(d.getDate() - 1); return dayKey(d); };
  const daySeed = (k) => Number(k.replace(/-/g, ""));
  const DAILY_TASKS = [
    { text: "Grab 15 diamonds", goal: 15, stat: "diamond" },
    { text: "Finish 2 levels", goal: 2, stat: "win" },
    { text: "Run 300 blocks in one Endless run", goal: 300, stat: "endless", best: true },
    { text: "Finish a level without dying", goal: 1, stat: "perfect" },
    { text: "Beat a boss", goal: 1, stat: "boss" },
  ];
  const todayTask = () => DAILY_TASKS[daySeed(dayKey()) % DAILY_TASKS.length];

  // A new day clears today's progress but keeps the streak and its rewards.
  const loadDaily = () => {
    let d = {};
    try { d = JSON.parse(localStorage.getItem(DAILY_KEY) || "{}") || {}; } catch (e) { /* first day */ }
    if (d.day !== dayKey()) Object.assign(d, { day: dayKey(), levelDone: false, taskDone: false, progress: 0 });
    d.streak = d.streak || 0;
    d.got = d.got || {};
    return d;
  };
  const saveDaily = (d) => {
    try { localStorage.setItem(DAILY_KEY, JSON.stringify(d)); } catch (e) { /* ignore */ }
  };
  // the streak only shows while it's still alive (done today or yesterday)
  const liveStreak = (d) => (d.last === dayKey() || d.last === yesterdayKey() ? d.streak : 0);
  const trailOn = () => {
    try { return loadDaily().got[7] && localStorage.getItem(TRAIL_KEY) !== "0"; } catch (e) { return false; }
  };

  const dailyNote = (stat, n = 1) => {
    const d = loadDaily(), t = todayTask();
    if (d.taskDone || t.stat !== stat) return;
    d.progress = t.best ? Math.max(d.progress, n) : d.progress + n;
    if (d.progress >= t.goal) {
      d.taskDone = true;
      const b = loadBag();
      saveBag(Object.assign(b, { coins: b.coins + DAILY_COINS }));
      toast(`✅ Daily task done! +${DAILY_COINS} coins`);
    }
    saveDaily(d);
  };

  // Finishing today's daily level: coins, the streak, and streak rewards.
  const dailyLevelDone = () => {
    const d = loadDaily();
    if (d.levelDone) return null;
    d.levelDone = true;
    d.streak = d.last === yesterdayKey() ? d.streak + 1 : 1;
    d.last = dayKey();
    const b = loadBag();
    b.coins += DAILY_COINS;
    const lines = [`+${DAILY_COINS} coins`];
    if (d.streak >= 3 && !d.got[3]) { d.got[3] = true; b.mega += 10; lines.push("3-day reward: +10 megacoins"); }
    if (d.streak >= 7 && !d.got[7]) { d.got[7] = true; lines.push("7-day reward: 🌈 rainbow trail!"); }
    if (d.streak >= 30 && !d.got[30]) {
      d.got[30] = true;
      b.mega += 1000;
      lines.push("30-day reward: +1000 megacoins and Daily Legend!");
    }
    saveBag(b);
    saveDaily(d);
    if (d.got[30]) window.BDBadges.earn("legend");
    return { streak: d.streak, lines };
  };

  // A level W blocks long, all in one world, the same every time for a seed,
  // with this many save points spread along it, on clear floor. hard: 0 to 1
  const makeSeeded = (seed, W, saves, hard = 0.3) => {
    const rand = seeded(seed), world = BIOMES[seed % BIOMES.length];
    const built = buildLevel(W, () => world, rand, () => hard), g = built.g;
    // Only just before a new piece starts, on three clear blocks of floor.
    // Inside a piece, one could trap you: past a Blink block, facing the wall
    // it takes you through, you had no way on (found by a player, 2026-12-24).
    const clear = (x) => isSolid(g[H - 1][x]) && g[H - 2][x] === AIR && g[H - 3][x] === AIR;
    const spots = built.pieces.map((p) => p.x - 2).filter((x) => clear(x - 1) && clear(x) && clear(x + 1));
    for (let i = 1; i <= saves; i++) {
      const at = (i * W) / (saves + 1);
      const free = spots.filter((x) => g[H - 2][x] !== "C");
      if (free.length) g[H - 2][free.reduce((a, x) => (Math.abs(x - at) < Math.abs(a - at) ? x : a))] = "C";
    }
    return { rows: g.map((r) => r.join("")), notes: built.notes, bg: world.bg, gates: built.gates };
  };

  const makeDaily = () => {
    const k = dayKey();
    const label = new Date().toLocaleDateString(undefined, { month: "short", day: "numeric" });
    return { name: `📅 Daily ${label}`, ...makeSeeded(daySeed(k), 160, 2), daily: k };
  };

  // The Cat Box's level, for another gift (his idea, 2026-12-24): like the
  // Daily but twice as long. n: how many you've won today, so the next one is
  // a new level, and one you gave up on is the same when you try again.
  // The first two are alike; from the third, each is 80 blocks longer and
  // harder than the last (his rule), up to 960 blocks and as hard as they get.
  // A save point about every 64 blocks.
  const makeCatLevel = (n) => {
    const up = Math.max(0, n - 1), W = Math.min(960, 320 + 80 * up);
    return { name: `Cat Box level ${n + 1}`, ...makeSeeded(daySeed(dayKey()) * 7 + 3 + n, W, Math.round(W / 64) - 1, Math.min(1, 0.3 + 0.1 * up)) };
  };

  const showEndless = () => showPlay(makeEndless(), () => showMenu());

  const dailyPanel = () => {
    const panel = el("div", "panel");
    panel.appendChild(el("h2", null, "♾️ Endless & 📅 Daily"));
    const list = stack();
    let best = 0;
    try { best = Number(localStorage.getItem(ENDLESS_BEST_KEY)) || 0; } catch (e) { /* none */ }
    const endless = el("div", "level-card");
    endless.append(el("div", "name",
      `♾️ Endless<span class="meta">The world changes every ${ZONE} blocks. No save points! · best ${best} blocks` +
      `${creative().on ? " · 🎨 Creative is on: no best score" : ""}</span>`));
    const goE = el("button", "green small", "▶ Play");
    goE.onclick = () => showEndless();
    endless.appendChild(goE);
    list.appendChild(endless);

    const d = loadDaily(), t = todayTask();
    const daily = el("div", "level-card");
    daily.append(el("div", "name",
      `📅 Daily level<span class="meta">A new level every day · ${d.levelDone ? "done today ✓" : `+${DAILY_COINS} coins`}</span>`));
    const goD = el("button", "green small", "▶ Play");
    goD.onclick = () => showPlay(makeDaily(), () => showMenu());
    daily.appendChild(goD);
    list.appendChild(daily);
    panel.appendChild(list);

    const prog = t.best ? `${Math.min(d.progress, t.goal)}/${t.goal}` : `${Math.min(d.progress, t.goal)}/${t.goal}`;
    panel.appendChild(el("p", null,
      `✅ Daily task: <b>${t.text}</b> · ${d.taskDone ? "done ✓" : `${prog} · +${DAILY_COINS} coins`}`));
    const streak = liveStreak(d);
    const next = [[3, "10 megacoins"], [7, "🌈 rainbow trail"], [30, "Daily Legend + 1000 megacoins"]].find(([n]) => !d.got[n]);
    panel.appendChild(el("p", "hint",
      `🔥 Streak: <b>${streak} day${streak === 1 ? "" : "s"}</b> (finish the daily level each day)` +
      (next ? ` · next reward at ${next[0]} days: ${next[1]}` : " · every streak reward collected!")));
    return panel;
  };

  // ---------- The Glitch: the secret boss ----------
  // A secret 6th level for Badge Masters, ending in The Glitch's arena.
  const GLITCH_LOOK_KEY = "blockdash_glitch_look";
  const glitchLookOn = () => {
    try { return window.BDBadges.has("glitch") && localStorage.getItem(GLITCH_LOOK_KEY) !== "0"; } catch (e) { return false; }
  };
  const GLITCH_LEVEL = (() => {
    const W = 40;
    const rows = Array.from({ length: H }, () => Array(W).fill(AIR));
    for (let x = 0; x < W; x++) if (x !== 14 && x !== 15 && x !== 26 && x !== 27) rows[H - 1][x] = "e";
    rows[H - 2][2] = "P";
    rows[H - 2][9] = "A";
    for (const x of [20, 21, 22]) rows[7][x] = "e";
    rows[6][21] = "d";
    for (const y of [8, 9, 10]) rows[y][36] = "G";
    return { name: "???", rows: rows.map((r) => r.join("")), bg: "megaEnd", arenaBg: "end", glitch: true };
  })();
  const GLITCH_COINS = 5000, GLITCH_MEGA = 500;

  // the reward box that waits for OK (Badge Master's surprise uses it too)
  const rewardBox = (title, intro, lines) => {
    const shade = el("div", "reward-shade");
    const box = el("div", "reward-box");
    box.append(el("div", "reward-big", title), el("p", null, intro));
    const list = el("div", "reward-list");
    for (const line of lines) list.appendChild(el("div", null, line));
    const ok = el("button", "green", "OK");
    ok.onclick = () => shade.remove();
    box.append(list, ok);
    shade.appendChild(box);
    document.body.appendChild(shade);
  };

  // first win against The Glitch: its drops
  window.addEventListener("bd-badge", (e) => {
    if (e.detail !== "glitch") return;
    const b = loadBag();
    saveBag(Object.assign(b, { coins: b.coins + GLITCH_COINS, mega: b.mega + GLITCH_MEGA }));
    const pets = loadPets();
    if (!pets.owned.includes("petGlitch")) pets.owned.push("petGlitch");
    savePets(pets);
    setTimeout(() => rewardBox("🌀 GLITCH DEFEATED!", "You beat the secret boss! It dropped:", [
      "🌀 A glitchy look for your player (switch it on and off on the title screen)",
      "👾 A Glitch pet",
      `💰 +${GLITCH_COINS} coins and +${GLITCH_MEGA} megacoins`,
      "🌀 The Glitch Slayer badge",
    ]), 3200);
  });

  const heroPanel = () => {
    const panel = el("div", "panel");
    panel.appendChild(el("h2", null, "Pick your player"));
    const row = el("div", "row");
    const picked = pickedHero();
    [[null, "Usual"]]
      .concat(galaxyWon() ? [[GALAXY_LOOK, "Galaxy"]] : [])
      .concat(catBox.myHeroes())
      .concat(window.BDArt.customBlocks().filter((b) => b.base === "player").map((b) => [b.key, b.label]))
      .forEach(([k, label]) => {
        const item = el("div", "pal-item" + (k === picked ? " sel" : ""));
        item.style.minWidth = "76px";
        item.append(spriteThumb(k || "player", 48, 48), el("div", "lbl", label));
        item.onclick = () => {
          pickHero(k);
          showMenu();
        };
        row.appendChild(item);
      });
    panel.appendChild(row);
    if (loadDaily().got[7]) {
      const on = trailOn();
      const tb = el("button", "small" + (on ? " green" : ""), on ? "🌈 Rainbow trail: on" : "🌈 Rainbow trail: off");
      tb.style.marginTop = "8px";
      tb.onclick = () => {
        try { localStorage.setItem(TRAIL_KEY, on ? "0" : "1"); } catch (e) { /* ignore */ }
        showMenu();
      };
      panel.appendChild(tb);
    }
    let cape = null, capeOn = null; // won in Code 0's epic level (blockdash-play-code0.js)
    try { cape = localStorage.getItem("blockdash_cape_v1"); capeOn = localStorage.getItem("blockdash_cape_on"); } catch (e) { /* none */ }
    if (cape === "1") {
      const on = capeOn !== "0";
      const cb = el("button", "small" + (on ? " green" : ""), on ? "Cape: on" : "Cape: off");
      cb.style.marginTop = "8px";
      cb.onclick = () => {
        try { localStorage.setItem("blockdash_cape_on", on ? "0" : "1"); } catch (e) { /* ignore */ }
        showMenu();
      };
      panel.appendChild(cb);
    }
    if (window.BDBadges.has("glitch")) {
      const on = glitchLookOn();
      const fx = el("button", "small" + (on ? " green" : ""), on ? "🌀 Glitch effect: on" : "🌀 Glitch effect: off");
      fx.style.marginTop = "8px";
      fx.onclick = () => {
        try { localStorage.setItem(GLITCH_LOOK_KEY, on ? "0" : "1"); } catch (e) { /* ignore */ }
        showMenu();
      };
      panel.appendChild(fx);
    }
    catNaps(panel.querySelectorAll("button, .pal-item"));
    const effects = window.BDEffects.button(); // full, or low: no flashing or shaking
    effects.style.marginTop = "8px";
    panel.appendChild(el("div")).appendChild(effects);
    return panel;
  };

  // What you're carrying, and the recipe, laid out like inventory slots.
  const bagPanel = () => {
    const bag = loadBag();
    const panel = el("div", "panel");
    panel.appendChild(el("h2", null, "🎒 Inventory"));
    const slot = (ch, count) => {
      const d = el("div", "bag-slot");
      const c = el("canvas");
      c.width = c.height = 40;
      drawTile(c.getContext("2d"), ch, 0, 0, 40, 0, false);
      d.appendChild(c);
      if (count !== undefined) d.appendChild(el("span", "bag-count", String(count)));
      d.title = TILES[ch] ? TILES[ch].name : { coin: "Coins", megacoin: "Megacoins", shield: "Shields" }[ch] || "Sword";
      return d;
    };
    const have = el("div", "row tight");
    have.append(slot("r", bag.rods), slot("9", bag.pearls), slot("o", bag.eyes));
    panel.appendChild(have);
    const recipe = el("div", "row tight bag-recipe");
    recipe.append(slot("r"), el("span", null, "+"), slot("9"), el("span", null, "+"),
      slot("H"), el("span", null, "="), slot("o"));
    panel.appendChild(recipe);
    panel.appendChild(el("p", "hint",
      "Blaze rods, ender pearls and eyes of ender stay with you from level to level. " +
      "Put eyes in portal frames to open the boss portal."));
    const money = el("div", "row tight bag-recipe");
    money.append(slot("coin", bag.coins), slot("megacoin", bag.mega));
    if (bag.sword) money.append(slot(SWORDS[bag.sword].key));
    if (bag.shields) money.append(slot("shield", bag.shields));
    if (bag.sword) {
      const home = swordAtHome();
      const swordBtn = el("button", "small" + (home ? "" : " green"), home ? "⚔️ Sword: left at home" : "⚔️ Sword: taking it");
      swordBtn.title = "Leave your sword at home to fight the boss with bare hands";
      swordBtn.onclick = () => { setSwordAtHome(!home); showMenu(); };
      money.append(swordBtn);
    }
    const shop = el("button", "green small", "🛒 Shop");
    shop.onclick = () => showTab("shop");
    money.append(el("div", "spacer"), shop);
    panel.appendChild(money);
    return panel;
  };

  // ---------- the tutorial (blockdash-tutorial.js) ----------

  const showTutorial = () => {
    window.BDStats?.screen("tutorial");
    window.BDTutorial.show({
      root, el, clear: () => clear("tutorial"),
      look: pickedHero(),
      onMenu: () => showMenu(),
      onPlay: () => playSeries(builtinLevels(), 0, 0, () => showMenu()),
    });
  };

  // ---------- the music screen ----------

  const showMusic = () => {
    window.BDStats?.screen("music");
    clear("music");
    const M = window.BDMusic;
    menuTop("music");

    // the Music Maker, for your own songs and copies of these ones
    const openMaker = (start, name, id) => openMusicMaker(start, (made, newName) => {
      M.level(null);
      if (made === undefined) { showMusic(); return; } // cancelled
      const list = loadMySongs();
      const at = list.findIndex((x) => x.id === id);
      if (!made) { toast("That song was empty, so it wasn't saved"); showMusic(); return; }
      if (at >= 0) list[at] = { id, name: newName, song: made };
      else list.push({ id: Date.now().toString(36), name: newName, song: made });
      saveMySongs(list);
      window.BDUsage?.did("song");
      showMusic();
    }, { name });
    const makeRow = el("div", "panel");
    makeRow.appendChild(el("h2", null, "🎼 Music Maker"));
    const newBtn = el("button", "green", "🎼 New song");
    newBtn.onclick = () => openMaker(null, "My song", null);
    makeRow.append(newBtn, el("p", "hint", "Build your own song from tune and beat pieces, or press 🎲 Make one like this next to any song below. " +
      "Your songs show up in this list and in the Level Maker's Music choices."));
    root.appendChild(makeRow);

    const songs = el("div", "panel");
    songs.appendChild(el("h2", null, "Pick a song"));
    const list = stack();
    // each song, followed by its mega version once that's unlocked
    const order = Object.keys(M.SONGS).filter((k) => !M.SONGS[k].mega)
      .flatMap((k) => [k, "mega_" + k]).filter((k) => M.available(k));
    for (const k of order) {
      const song = M.SONGS[k];
      const row = el("div", "row tight");
      const pick = el("button", k === M.song ? "green" : "",
        `${song.icon} ${song.name}${k === M.song ? " ✓" : ""}`);
      pick.style.minWidth = "170px";
      pick.onclick = () => { M.setSong(k); showMusic(); };
      row.append(pick);
      if (song.mine) {
        const id = k.slice(3), mine = loadMySongs().find((x) => x.id === id);
        const edit = el("button", "small", "✏ Edit");
        edit.onclick = () => openMaker(mine.song, mine.name, id);
        const del = el("button", "small", "🗑 Delete");
        del.onclick = () => {
          if (del.dataset.sure !== "1") { del.dataset.sure = "1"; del.textContent = "🗑 Sure? Tap again"; return; }
          saveMySongs(loadMySongs().filter((x) => x.id !== id));
          showMusic();
        };
        row.append(edit, del);
      } else if (k !== "off" && !song.mega) {
        const copy = el("button", "small", "🎲 Make one like this");
        copy.title = "Start a new song in the Music Maker with this one's mood and speed";
        copy.onclick = () => openMaker(surpriseSong(SPOOKY_SONGS.includes(song.base || k) ? "spooky" : "happy", Math.min(200, M.bpmOf(k))), `My ${song.name}`, null);
        row.append(copy);
      }
      row.append(el("span", "hint", song.what));
      list.appendChild(row);
    }
    songs.appendChild(list);
    songs.appendChild(el("p", "hint", "Your song keeps playing until you pick another one. " +
      "Unlock ✨ Mega versions in the 🛒 Shop."));
    root.appendChild(songs);

    const vol = el("div", "panel");
    vol.appendChild(el("h2", null, "Volume"));
    const row = el("div", "row tight");
    for (const [k, label] of [["quiet", "🔈 Quiet"], ["mid", "🔉 Medium"], ["loud", "🔊 Loud"]]) {
      const b = el("button", k === M.vol ? "green" : "", label);
      b.onclick = () => { M.setVolume(k); showMusic(); };
      row.appendChild(b);
    }
    vol.appendChild(row);
    root.appendChild(vol);
  };

  // ---------- the shop ----------

  const MEGA_BG_WHAT = {
    megaOverworld: "A sunset, a rainbow, birds and mountains",
    megaNether: "Lava waterfalls, embers and crimson trees",
    megaMooshroom: "Giant glowing mushrooms and floating spores",
    megaEnd: "A galaxy swirl, shooting stars and floating islands",
    megaEndStorage: "Glowing crystals, pulsing lights and floating crates",
    megaDeepCave: "A waterfall, glowing crystals and sparkly dripstone",
  };

  const showShop = () => {
    window.BDStats?.screen("shop");
    clear("shop");
    const bag = loadBag();
    menuTop("shop");

    const thumb = (key) => {
      if (key === null) { const c = el("canvas"); c.width = c.height = 1; return c; } // songs: no picture
      if (petBaseOf(key)) return spriteThumb(key, 48, 48); // pets aren't square
      if (Art.BACKGROUNDS.some((b) => b.key === key)) {
        const c = el("canvas");
        c.width = 86;
        c.height = 48;
        Art.drawBackground(c.getContext("2d"), key, 86, 48, 0, 8, 3, null);
        return c;
      }
      const c = el("canvas");
      c.width = c.height = 48;
      drawTile(c.getContext("2d"), key, 0, 0, 48, 0, false);
      return c;
    };
    const spend = (change) => { saveBag(Object.assign(bag, change)); showShop(); };

    const wallet = el("div", "panel");
    wallet.appendChild(el("h2", null, "Your money"));
    const have = el("div", "row tight");
    have.append(thumb("coin"), el("b", null, `${bag.coins} coins`), el("div", "spacer"),
      thumb("megacoin"), el("b", null, `${bag.mega} megacoins`));
    wallet.appendChild(have);
    wallet.appendChild(el("p", "hint",
      `Diamonds pay 10 coins, gold 15, emeralds 20. Megatite pays ${MEGATITE_PAYS} megacoins. ` +
      "You keep what you picked up when you finish an official level or the Daily, and in Endless when your run ends. Levels players make don't pay."));
    const conv = el("div", "row tight");
    const toCoins = el("button", "small", `1 megacoin → ${COINS_PER_MEGACOIN} coins`);
    toCoins.disabled = bag.mega < 1;
    toCoins.onclick = () => spend({ mega: bag.mega - 1, coins: bag.coins + COINS_PER_MEGACOIN });
    const toMega = el("button", "small", `${COINS_PER_MEGACOIN} coins → 1 megacoin`);
    toMega.disabled = bag.coins < COINS_PER_MEGACOIN;
    toMega.onclick = () => spend({ coins: bag.coins - COINS_PER_MEGACOIN, mega: bag.mega + 1 });
    const allMega = el("button", "small", "All coins → megacoins");
    allMega.disabled = bag.coins < COINS_PER_MEGACOIN;
    allMega.onclick = () => {
      const n = Math.floor(bag.coins / COINS_PER_MEGACOIN);
      spend({ coins: bag.coins - n * COINS_PER_MEGACOIN, mega: bag.mega + n });
    };
    const allCoins = el("button", "small", "All megacoins → coins");
    allCoins.disabled = bag.mega < 1;
    allCoins.onclick = () => spend({ mega: 0, coins: bag.coins + bag.mega * COINS_PER_MEGACOIN });
    conv.append(el("span", "hint", "Convert:"), toCoins, toMega, allCoins, allMega);
    wallet.appendChild(conv);
    root.appendChild(wallet);

    // one row of a shop: picture, what it is, and a Buy button (or why not)
    const item = (key, name, what, price, unit, state, onBuy) => {
      const row = el("div", "row tight shop-item");
      const words = el("div");
      words.style.flex = "1";
      words.append(el("b", null, name), el("div", "hint", what));
      const have = unit === "coins" ? bag.coins : bag.mega;
      const buy = el("button", "green small", state || `Buy · ${price} ${unit}`);
      buy.disabled = !!state || have < price;
      if (!state && have < price) buy.title = `You need ${price - have} more ${unit}`;
      buy.onclick = onBuy;
      row.append(thumb(key), words, buy);
      return row;
    };

    const coinShop = el("div", "panel");
    coinShop.appendChild(el("h2", null, "Coin shop"));
    coinShop.appendChild(el("p", "hint",
      `With no sword the boss takes ${BOSS_HP} stomps. You always use the best sword you own.`));
    SWORDS.forEach((sw, i) => {
      if (!sw) return;
      const state = bag.sword === i ? "Yours ✓" : bag.sword > i ? "You have better" : "";
      coinShop.appendChild(item(sw.key, sw.name, `Beat the boss in ${sw.hits} stomps`, sw.cost, "coins", state,
        () => spend({ coins: bag.coins - sw.cost, sword: i })));
    });
    coinShop.appendChild(item("shield", `Shield${bag.shields ? ` (you have ${bag.shields})` : ""}`,
      "Saves you once from a mob hit (blazes, fireballs, end mobs, the boss). Then it's used up",
      SHIELD_COST, "coins", "", () => spend({ coins: bag.coins - SHIELD_COST, shields: bag.shields + 1 })));
    root.appendChild(coinShop);

    const pets = loadPets();
    const petShop = el("div", "panel");
    petShop.appendChild(el("h2", null, "🐾 Pet shop"));
    petShop.appendChild(el("p", "hint",
      "A pet follows you through every level and makes its sound when you grab a diamond. Pick it on the title screen."));
    for (const pt of allPets().filter((p) => !["petGlitch", "petGalaxy", "petRock", "petMegaCat"].includes(p.key))) {
      const owned = pets.owned.includes(pt.key);
      const row = item(pt.key, pt.label, owned ? "Yours!" : "Follows you around", PET_COST, "coins",
        owned ? "Owned ✓" : "", () => {
          saveBag(Object.assign(bag, { coins: bag.coins - PET_COST }));
          pets.owned.push(pt.key);
          if (!pets.pick) pets.pick = pt.key;
          savePets(pets);
          window.BDMusic.sfx(PET_SOUND[petBaseOf(pt.key)]);
          showShop();
        });
      petShop.appendChild(row);
    }
    const draw = el("button", "small", "🎨 Draw your own pet");
    draw.onclick = () => showTab("art");
    petShop.append(draw, el("p", "hint",
      "In the Art Studio, make a New block and start it from one of the pets. Then buy it here."));
    root.appendChild(petShop);

    const megaShop = el("div", "panel");
    megaShop.appendChild(el("h2", null, "Megacoin shop"));
    megaShop.appendChild(el("p", "hint",
      "Mega blocks are stronger or fancier versions of normal blocks. Buy one and you can place it in the Level Maker."));
    MEGA_BLOCKS.forEach(([ch, what]) => {
      megaShop.appendChild(item(ch, TILES[ch].name, what, MEGA_COST, "megacoins",
        bag.unlocked.includes(ch) ? "Yours ✓" : "",
        () => spend({ mega: bag.mega - MEGA_COST, unlocked: bag.unlocked.concat(ch) })));
    });
    root.appendChild(megaShop);

    const bgShop = el("div", "panel");
    bgShop.appendChild(el("h2", null, "✨ Mega backgrounds"));
    bgShop.appendChild(el("p", "hint",
      "Fancier versions of the backgrounds. Buy one and you can pick it for your levels in the Level Maker."));
    Art.BACKGROUNDS.filter((b) => b.mega).forEach((b) => {
      bgShop.appendChild(item(b.key, b.label.replace("✨ ", ""), MEGA_BG_WHAT[b.key], MEGA_COST, "megacoins",
        bag.bgs.includes(b.key) ? "Yours ✓" : "",
        () => spend({ mega: bag.mega - MEGA_COST, bgs: bag.bgs.concat(b.key) })));
    });
    root.appendChild(bgShop);

    const songShop = el("div", "panel");
    songShop.appendChild(el("h2", null, "✨ Mega songs"));
    songShop.appendChild(el("p", "hint",
      "Unlock an epic remix of a song: faster, with dance drums, a big synth lead, a breakdown, a build-up " +
      "and a key change. It's a new song in 🎵 Music; the normal one stays too."));
    Object.entries(window.BDMusic.SONGS)
      .filter(([k, sg]) => k !== "off" && !sg.mega && window.BDMusic.available(k))
      .forEach(([k, sg]) => {
        const row = item(null, `✨ Mega ${sg.name}`, `The epic remix of ${sg.icon} ${sg.name}`, MEGA_COST, "megacoins",
          bag.songs.includes(k) ? "Unlocked ✓" : "",
          () => spend({ mega: bag.mega - MEGA_COST, songs: bag.songs.concat(k) }));
        songShop.appendChild(row);
      });
    root.appendChild(songShop);
  };

  // ---------- the menu: the same bar on every page ----------
  // His design, drawn on paper (2026-12-22): Play, Shared Levels, Me, Shop and
  // My Levels, with Art, Music and Pictures tucked under More. The bar never
  // changes from page to page (it used to, and "it is a maze"). It's hidden
  // while you play or build. An icon has to look right inside a blocky game:
  // the pencil does, and the others are his drawings (＋ New icon on the Art page).
  const editMode = new URLSearchParams(location.search).has("edit"); // blockdash.html?edit opens My Levels
  let menuTab = editMode ? "mine" : "play";
  const MENU_TABS = [["play", "Play"], ["shared", "Shared Levels"], ["me", "Me"], ["shop", "Shop"], ["world", "World"], ["mine", "My Levels"]];
  const MORE_TABS = [["box", ""], ["art", "Art"], ["music", "Music"], ["pictures", "Pictures"]];
  const showTab = (tab) => {
    if (tab === "shop" && menuTab !== "shop") { window.BDWeirdTasks.shop(() => { menuTab = tab; showMenu(); }); return; }
    menuTab = tab;
    showMenu();
  };
  // the Mystery Box, or the Cat Box once you have a cat (blockdash-catbox.js)
  const catBox = window.BDCatBox({ Art, dayKey, el, loadBag, saveBag, loadPets, petBaseOf, PET_SOUND, SWORDS, showTab, toast, pickedHero, pickHero,
    playForGift: (n, onWin) => showPlay({ ...makeCatLevel(n), onWin }, () => showTab("box")) });
  const showCatBox = () => {
    window.BDStats?.screen("cat box");
    clear("cat box");
    menuTop("box");
    catBox.show(root);
  };

  // the World map and its lands (blockdash-world.js)
  let world = null;
  const showWorld = (land) => {
    world = world || window.BDWorld({ Art, el, levelCard, levelPic, loadLevels: () => window.BDSync.withIds(), playSeries, showTab, stack, spriteThumb, toast, toMenu: () => showTab("play") });
    window.BDStats?.screen(land ? "world: " + land : "world");
    clear("world");
    menuTop("world");
    if (land) { menuTab = "land-" + land; world.land(root, land); } else world.map(root);
  };

  // a menu button's icon and words; no icon drawn yet: just the words
  const iconLabel = (tab, words) => {
    const out = document.createDocumentFragment();
    const key = "icon_" + tab;
    if (Art.iconDrawn(key)) {
      const pic = spriteThumb(key, 32, 32);
      pic.className = "menu-icon";
      out.append(pic);
    } else if (tab === "mine") out.append("✏ ");
    out.append(words);
    return out;
  };

  // the title row and the bar, on top of every menu page. tab: the page it's on
  const menuTop = (tab) => {
    menuTab = tab;
    const head = el("div", "row menu-head");
    const title = el("h1", "game-title", weirdOn() ? "Block Dash: The Weird Update!!!" : "Block Dash");
    title.onclick = () => window.BDBadges.titleClick();
    head.append(title, el("div", "spacer"));
    if (theoIn()) head.appendChild(prankOffButton(() => showMenu()));
    if (weirdTheo()) {
      const off = el("button", "small", "🤪 Turn off The Weird Update");
      off.onclick = () => { setWeird(false); toast("😎 The Weird Update is off"); showMenu(); };
      head.appendChild(off);
    }
    const tutorial = el("button", "small");
    tutorial.append(iconLabel("tutorial", "Tutorial"));
    tutorial.onclick = () => showTutorial();
    head.appendChild(tutorial);
    // Shown once notes can reach Adam (on the real site, with the robot
    // check set up). Add ?feedback to the address to see it anyway: then
    // notes only save in this browser.
    const canTell = (window.BDFeedback && window.BDFeedback.on()) || new URLSearchParams(location.search).has("feedback");
    if (canTell) {
      const fb = el("button", "small", "📬 Feedback");
      fb.onclick = () => showFeedback();
      head.appendChild(fb);
    }
    const home = el("a", "btn small", "← Home");
    home.href = "index.html";
    head.append(home, window.BDLang.picker());
    const langNote = window.BDLang.note(canTell ? () => showFeedback(false, "words") : null);
    root.append(head, menuNav(tab), ...(langNote ? [langNote] : []));
  };
  const menuNav = (tab) => {
    const nav = el("nav", "menu-nav");
    nav.setAttribute("aria-label", "Menu");
    const row = (cls, tabs) => {
      const r = el("div", cls);
      for (const [key, label] of tabs) {
        const b = el("button", (key === tab ? "on" : "") + (key === "world" ? " chalk" : "")); // World: his chalk drawing's look
        b.append(iconLabel(key, key === "box" ? catBox.label() : label));
        if (key === "box" && catBox.ready()) { b.appendChild(el("span", "box-ready")); b.title = "There's a box to open!"; }
        if (key === tab) b.setAttribute("aria-current", "page");
        b.onclick = () => showTab(key);
        r.appendChild(b);
      }
      return r;
    };
    // (no Shared Levels until sharing is set up)
    const bar = row("menu-tabs", MENU_TABS.filter(([k]) => k !== "shared" || (window.BDShare && window.BDShare.on())));
    const under = row("menu-tabs menu-more", MORE_TABS);
    const inMore = MORE_TABS.some(([k]) => k === tab);
    const more = el("button", inMore ? "on" : "");
    const open = (yes) => {
      under.hidden = !yes;
      more.replaceChildren(iconLabel("more", yes ? "More −" : "More +"));
      if (!yes && catBox.ready()) more.appendChild(el("span", "box-ready")); // the box is in here now, so the gold square shows here too
      more.setAttribute("aria-expanded", yes ? "true" : "false");
    };
    more.onclick = () => open(under.hidden);
    open(inMore); // stays open while you're on one of its pages
    bar.appendChild(more);
    nav.append(bar, under);
    return nav;
  };

  // A wide picture of a level's first screen, drawn after the page is up,
  // one level at a time. Kept, so going back to the menu doesn't redraw them.
  const levelPics = new Map();
  let picQueue = Promise.resolve();
  const levelPic = (lvl) => {
    const box = el("div", "level-pic");
    const frame = window.BDLevelPics?.frameOf(lvl); // the part of the level he chose for its photo
    const key = JSON.stringify(frame ? [lvl, frame] : lvl); // the whole level: an edited one gets a new picture
    const put = (c) => { if (c) { const img = el("img"); img.src = c; img.alt = ""; box.replaceChildren(img); } };
    // his own picture for an official level (Level Pictures, blockdash-levelpics.js)
    const own = !frame && window.BDLevelPics?.url(lvl);
    if (own) { put(own); return box; }
    if (levelPics.has(key)) { put(levelPics.get(key)); return box; }
    picQueue = picQueue.then(() => new Promise((done) => setTimeout(() => {
      try {
        if (!levelPics.has(key)) {
          const copy = normalizeLevel(JSON.parse(JSON.stringify(lvl)), lvl.name);
          const c = frame ? window.BDLevelPics.framePhoto(copy, frame) : drawOffPage(copy, true, true);
          levelPics.set(key, c ? c.toDataURL("image/png") : null);
        }
        if (box.isConnected) put(levelPics.get(key));
      } catch (e) { /* no picture: the card still works */ }
      done();
    }, 0)));
    return box;
  };

  const showGameMenu = () => {
    window.BDStats?.screen(menuTab === "play" ? "menu" : "menu: " + menuTab);
    clear("menu");
    menuTop(menuTab);

    if (menuTab === "me") {
      const badges = el("div", "panel");
      badges.appendChild(el("h2", null, "🏅 Badges"));
      const row = el("div", "row");
      const bar = el("div", "badge-bar");
      const fill = el("div");
      fill.style.width = Math.round(100 * window.BDBadges.count() / window.BDBadges.total) + "%";
      bar.appendChild(fill);
      const see = el("button", "small", `${window.BDBadges.count()}/${window.BDBadges.total}${window.BDBadges.has("glitch") ? " 🌀" : ""} · See them`);
      see.onclick = () => showBadges();
      row.append(bar, see);
      badges.appendChild(row);
      root.append(heroPanel(), petPanel(), bagPanel(), badges);
      return;
    }

    // ▶ Play
    const builtin = builtinLevels();
    const search = searchRow();
    search[0].classList.add("menu-search");
    root.append(...search);
    root.appendChild(modeRow());
    if (prankOn()) root.appendChild(prankPanel());
    askDeal();
    if (weirdOn()) root.appendChild(window.BDWeirdTasks.panel());
    if (!builtin.length) {
      root.appendChild(el("div", "panel empty-note", "No levels yet — check back soon!"));
      return;
    }
    const cols = el("div", "menu-cols");
    const bp = el("div", "panel");
    bp.appendChild(el("h2", null, "Levels"));
    const list = stack();
    // New players work their way up (his ask): each level says Play once the one
    // before it is beaten. Until then it's a darker "Skip to level", which asks
    // first (his ask too; it used to be locked). Beating a later one opens
    // everything before it.
    const open = openTo(builtin);
    builtin.forEach((lvl, i) => {
      groupLine(list, i);
      const locked = i > open;
      let action;
      const flungLock = prankLocked() && i > 0 && lvl.name !== LOOSE_LEVEL; // (its button is broken anyway, and has to be there to fall off)
      if (flungLock || groupLocked(builtin, i)) {
        action = lockedLabel();
      } else if (locked) {
        action = el("button", "skip small", "Skip to level");
        action.onclick = () => {
          const sure = confirm(`Are you sure you want to skip to "${lvl.name}"?\n\nYou haven't beaten "${builtin[i - 1].name}" yet.`);
          window.BDStats?.tap("skip to level", (sure ? "yes: " : "no: ") + lvl.name);
          if (sure) playSeries(builtin, i, 0, () => showMenu());
        };
      } else {
        action = el("button", "green small", i ? "▶ Play" : "▶ Start");
        action.onclick = () => playSeries(builtin, i, 0, () => showMenu());
      }
      if (prankOn() && lvl.name === LOOSE_LEVEL && action.tagName === "BUTTON") looseButton(action);
      const card = levelCard(lvl, [action], i + 1, true);
      card.insertBefore(levelPic(lvl), card.querySelector(".name"));
      if (flungLock || groupLocked(builtin, i)) lockCard(card);
      else if (locked) card.classList.add("ahead");
      list.appendChild(card);
    });
    if (window.BDBadges.has("master")) {
      groupLine(list, builtin.length);
      const play = el("button", "green small", "▶ Play");
      play.onclick = () => showPlay(GLITCH_LEVEL, () => showMenu());
      const card = levelCard(GLITCH_LEVEL, [prankLocked() ? lockedLabel() : play], "?");
      card.classList.add("glitch-card");
      list.appendChild(card);
    }
    bp.appendChild(list);
    if (builtin.length > 1) {
      bp.appendChild(el("p", "hint",
        "Finish one level and it leads straight into the next. Diamonds add up " +
        "across the whole run."));
    }
    const side = el("div", "menu-side");
    // levels other players shared (once the backend is set up), then Endless & Daily
    if (window.BDShare && window.BDShare.on()) side.appendChild(window.BDShare.galleryPanel());
    side.appendChild(dailyPanel());
    cols.append(bp, side);
    root.appendChild(cols);
  };

  // 🔍 the menus' search box: type part of a level's name and only matching
  // levels show (and the Creative switch beside it, once unlocked)
  const searchRow = () => {
    const levelSearch = el("input");
    levelSearch.type = "search";
    levelSearch.placeholder = "🔍 Search levels";
    levelSearch.oninput = () => {
      const q = levelSearch.value.trim().toLowerCase();
      if (window.BDSync.typed(q)) return; // ☁ the phrase that opens syncing
      // secret: searching "cool cat" unlocks Creative mode
      if (LOCAL && q.replace(/\s+/g, " ") === "daddy ending") { // just to look at the show: only on this computer
        levelSearch.value = "";
        dealShow(() => {});
        return;
      }
      if (LOCAL && q.replace(/\s+/g, " ") === "daddy finish") { // the same, for the show after a level
        levelSearch.value = "";
        finishShow();
        return;
      }
      if (LOCAL && q === "admin") { // features that can be switched off: only on this computer
        levelSearch.value = "";
        window.BDFeatures.panel();
        return;
      }
      if (q.replace(/\s+/g, " ") === PRANK_PHRASE) {
        levelSearch.value = "";
        window.BDDetector.run((who) => { // is it Theo or Daddy?
          if (prankOn() && who === "daddy") toast("😜 It's already on! Want out? Find the badge for a mistake, and make it 5 times");
          if (!prankOn()) {
            looseReset();
            setPrankLock(false);
            try { localStorage.removeItem(PRANK_TASKS_KEY); } catch (e) { /* ignore */ } // a new go starts with no tasks done
          }
          setPrank(true);
          setTheo(who === "theo");
          showMenu();
        });
        return;
      }
      if (q.replace(/\s+/g, " ") === WEIRD_PHRASE) {
        levelSearch.value = "";
        window.BDDetector.run((who) => { if (!weirdOn()) window.BDWeirdTasks.reset(); setWeird(true, who === "theo"); showMenu(); }, window.BDDetector.WEIRD);
        return;
      }
      if (q.replace(/\s+/g, " ") === "cool cat" && !creative().unlocked) {
        setCreative({ unlocked: true, on: true });
        levelSearch.value = "";
        toast("😎 Cool cat! Creative mode unlocked. It's on: every level is Creative until you switch it off");
        showMenu();
        return;
      }
      for (const card of root.querySelectorAll(".level-card")) {
        const name = card.querySelector(".name");
        const text = name ? name.firstChild.textContent : card.textContent;
        card.classList.toggle("search-hide", !!q && ![text, window.BDWeirdWords.real(text)].some((t) => t.toLowerCase().includes(q)));
      }
      for (const line of root.querySelectorAll(".group-line, .group-lock")) line.classList.toggle("search-hide", !!q);
      none.hidden = !q || !!root.querySelector(".level-card:not(.search-hide)");
    };
    // nothing found: say so, and point at the levels this box doesn't look through
    const none = el("div", "row search-none");
    none.hidden = true;
    none.appendChild(el("span", "hint", "No levels here with that name."));
    if (window.BDShare && window.BDShare.on()) {
      const look = el("button", "small", "Look in Shared Levels");
      look.onclick = () => showTab("shared");
      none.appendChild(look);
    }
    // one row: the search box, and the Creative switch to its right
    const out = el("div", "search-row");
    out.appendChild(levelSearch);
    // the Creative switch, next to the search box, once "cool cat" has unlocked it
    if (creative().unlocked) {
      const sw = el("button", creative().on ? "green small" : "small", creative().on ? "🎨 Creative: ON" : "🎨 Creative: off");
      sw.title = "Creative mode: fly, move freely, place blocks, shoot lasers, never lose. Wins don't give coins or badges.";
      sw.onclick = () => { setCreative({ ...creative(), on: !creative().on }); showMenu(); };
      out.appendChild(sw);
    }
    return [out, none];
  };

  const showMenu = () => {
    window.BDMusic.level(null);
    // pets and coins from before badges existed still count
    window.BDBadges.coins(loadBag().coins);
    if (PETS.every(([k]) => loadPets().owned.includes(k))) window.BDBadges.earn("pets");
    window.BDBadges.checkMaster();
    moveOldBests();
    // Beat The Glitch while an old saved copy of the badge code was loaded?
    // That win never counted, so finishing "???" gives the rewards now.
    if (!window.BDBadges.has("glitch")) {
      let beaten = false;
      try { beaten = bestKey(GLITCH_LEVEL) in (JSON.parse(localStorage.getItem(BEST_KEY) || "{}") || {}); } catch (e) { /* no scores */ }
      if (beaten) window.BDBadges.earn("glitch");
    }
    const page = {
      shared: () => window.BDShare.showGallery(), shop: showShop, box: showCatBox, mine: showMyLevels,
      art: () => showArtStudio(), music: showMusic, pictures: () => window.BDLevelPics.studio(),
      world: () => showWorld(), "land-cat": () => showWorld("cat"), "land-techno": () => showWorld("techno"),
    }[menuTab] || showGameMenu; // Play and Me
    page();
  };

  // Open one of your levels in the Level Maker. still(): are you still on the
  // page you pressed Edit on? stay(): it can't be edited, and you're staying put.
  const editMine = async (lvl, still, stay) => {
    if (window.BDSync.connected()) {
      // only the computer a level belongs to can edit it, so check (blockdash-sync.js)
      const can = await window.BDSync.mayEdit(lvl.sid);
      if (can === "moved") { toast("That level lives on another computer now"); showMenu(); return; }
      if (!still()) return; // you went somewhere else meanwhile
      if (can === "offline") {
        if (confirm("Can't reach the internet, so this level can't be edited right now. Edit a copy instead?")) showEditor(window.BDSync.copyOf(lvl), null);
        else stay();
        return;
      }
    }
    const now = savedLevel(lvl.sid);
    if (now) showEditor(now, now.sid); else showMenu();
  };

  // ---------- My Levels (blockdash.html?edit opens it) ----------
  const showMyLevels = () => {
    window.BDStats?.screen("level maker menu");
    clear("level maker menu");
    window.BDSync.editing(null); // no level is open in this tab
    linkOfficial();
    const levels = window.BDSync.withIds(); // each has an id: the buttons go by it, as the list can change
    const builtin = builtinLevels();
    menuTop("mine");
    root.append(...searchRow());

    // Your own levels first, then your other computers', then the official ones
    // to copy, then syncing and the backup file.
    // ---- levels that ship with the game: shown after My levels ----
    let official = null;
    if (builtin.length) {
      const bp = el("div", "panel");
      official = bp;
      bp.appendChild(el("h2", null, "Official Levels"));
      bp.appendChild(el("p", "hint", "Play them, or ✏ Copy & edit one to start your own level from it."));
      const list = stack();
      builtin.forEach((lvl, i) => {
        groupLine(list, i);
        const play = el("button", "green small", i ? "▶ Play" : "▶ Start");
        play.onclick = () => playSeries(builtin, i, 0, () => showMenu());
        const copy = el("button", "small", "✏ Copy & edit");
        copy.onclick = () => { showEditor({ name: lvl.name + " copy", rows: lvl.rows, bg: lvl.bg, notes: lvl.notes, hero: lvl.hero, music: lvl.music, song: lvl.song, emoji: lvl.emoji, num: lvl.num, ...placesData(lvl) }, null); };
        const shut = (prankLocked() && i > 0) || groupLocked(builtin, i);
        const card = levelCard(lvl, shut ? [lockedLabel()] : [play, copy], i + 1);
        if (shut) lockCard(card);
        card.insertBefore(levelPic(lvl), card.querySelector(".name"));
        list.appendChild(card);
      });
      if (window.BDBadges.has("master")) {
        groupLine(list, builtin.length);
        const play = el("button", "green small", "▶ Play");
        play.onclick = () => showPlay(GLITCH_LEVEL, () => showMenu());
        const card = levelCard(GLITCH_LEVEL, [prankLocked() ? lockedLabel() : play], "?");
        card.classList.add("glitch-card");
        list.appendChild(card);
      }
      bp.appendChild(list);
    }

    // ---- levels saved in this browser ----
    const panel = el("div", "panel");
    panel.appendChild(el("h2", null, "My Levels"));

    if (!levels.length) {
      panel.appendChild(
        el("div", "empty-note",
          "No levels yet!<br>Hit <b>+ New Level</b> to open the level maker<br>and build your first one."),
      );
    } else {
      const list = stack();
      // swapping two neighbours is how the play order (and the pack order) is set
      const move = (i, dir) => {
        const all = loadLevels();
        const from = all.findIndex((l) => l.sid === levels[i].sid), j = from + dir;
        if (from < 0 || j < 0 || j >= all.length) { showMenu(); return; }
        [all[from], all[j]] = [all[j], all[from]];
        saveLevels(all);
        showMenu();
      };
      levels.forEach((lvl, i) => {
        const up = el("button", "small", "▲");
        up.title = "Play this one earlier";
        up.disabled = i === 0;
        up.onclick = () => move(i, -1);
        const down = el("button", "small", "▼");
        down.title = "Play this one later";
        down.disabled = i === levels.length - 1;
        down.onclick = () => move(i, 1);
        const play = el("button", "green small", i ? "▶ Play" : "▶ Start");
        // playing your own level: ✏ Edit is right there on the play screen too
        play.onclick = () => playSeries(levels.map((l) => ({ ...l, onEdit: () => editMine(l, () => true, () => showMenu()) })), i, 0, () => showMenu());
        const edit = el("button", "small", "✏ Edit");
        edit.onclick = async () => {
          edit.disabled = true;
          await editMine(lvl, () => edit.isConnected, () => { edit.disabled = false; });
        };
        // a second one just like it, right under it, to change however you like
        const copy = el("button", "small", "📋 Copy");
        copy.title = "Make another level just like this one";
        copy.onclick = () => {
          const all = loadLevels(), at = all.findIndex((l) => l.sid === lvl.sid);
          if (at < 0) { showMenu(); return; }
          const twin = { ...window.BDSync.copyOf(all[at]), sid: window.BDSync.newId() };
          all.splice(at + 1, 0, twin);
          if (!saveLevels(all)) return;
          window.BDUsage?.newLevel(twin.sid, true);
          window.BDSync.changed();
          showMenu();
          toast(`Made "${twin.name}"`);
        };
        const file = el("button", "small", "⬇ File");
        file.onclick = () => {
          download(slug(lvl.name) + ".json", levelJson(lvl));
          toast("Saved " + slug(lvl.name) + ".json");
        };
        const del = el("button", "danger small", "🗑 Delete");
        del.onclick = () => {
          if (!confirm(`Delete "${lvl.name}"?`)) return;
          window.BDSync.deleted(lvl.sid);
          saveLevels(loadLevels().filter((l) => l.sid !== lvl.sid));
          showMenu();
        };
        const order = levels.length > 1 ? [up, down] : [];
        // share with everyone (once the backend is set up)
        const shareAll = window.BDShare && window.BDShare.on() ? [window.BDShare.shareButton(lvl)] : [];
        // (no picture here: his call, 2026-12-18)
        // His pick (2026-12-18): every button on one row. The ▲▼ arrows stack
        // small on the left, and Delete sits apart at the far end, behind a line.
        const sep = el("span", "card-sep");
        sep.setAttribute("aria-hidden", "true");
        const card = levelCard(lvl, [play, edit, copy, ...shareAll, file, sep, del], i + 1);
        card.classList.add("my-level");
        card.querySelector(".meta").append(officialNote(lvl));
        if (order.length) {
          const arrows = el("div", "card-move");
          arrows.append(...order);
          card.insertBefore(arrows, card.firstChild);
        }
        list.appendChild(card);
      });
      panel.appendChild(list);
      if (levels.length > 1) {
        panel.appendChild(el("p", "hint",
          "The number is where a level comes in the run — use <b>▲ ▼</b> to move it. " +
          "<b>▶ Start</b> on level 1 plays straight through all of them."));
      }
    }

    const newBtn = el("button", "green wide", "+ New Level");
    newBtn.style.marginTop = "10px";
    newBtn.onclick = () => showEditor(null, null);
    panel.appendChild(newBtn);
    // ☁ how syncing is going, if this computer syncs (blockdash-sync.js)
    const synced = window.BDSync.statusLine();
    if (synced) panel.appendChild(synced);
    root.appendChild(panel);
    // a section for each of your other computers' levels
    const others = window.BDSync.others();
    if (others) root.appendChild(others);
    if (official) root.appendChild(official);
    const sync = window.BDSync.panel();
    if (sync) root.appendChild(sync);

    // ---- dev tools: turn saved levels into the game's built-in pack ----
    const pack = el("details", "panel pack-tools");
    const sum = el("summary", null, "Level pack tools");
    sum.style.cursor = "pointer";
    sum.style.letterSpacing = "1px";
    sum.style.textTransform = "uppercase";
    pack.appendChild(sum);
    pack.appendChild(el("p", "hint",
      "<b>Download all</b> saves every level in My Levels as one " +
      "<code>blockdash-levels.json</code> file, in the order listed above. Use it " +
      "as a backup, or to pick which levels become the game's official ones. " +
      "<b>Load file</b> reads a <code>.json</code> file back into My Levels."));

    const packRow = el("div", "row");
    packRow.style.marginTop = "8px";

    const dlJson = el("button", "small", "⬇ Download all (.json)");
    dlJson.disabled = !levels.length;
    dlJson.onclick = () => {
      const data = levels.map(levelData);
      download("blockdash-levels.json", JSON.stringify(data, null, 2) + "\n");
      toast("Saved blockdash-levels.json");
    };

    const fileInput = el("input");
    fileInput.type = "file";
    fileInput.accept = ".json,.js,application/json,text/javascript";
    fileInput.multiple = true;
    fileInput.style.display = "none";
    fileInput.onchange = async () => {
      const files = [...fileInput.files];
      fileInput.value = "";
      if (!files.length) return;
      const all = loadLevels();
      let added = 0;
      for (const f of files) {
        try {
          const parsed = parseLevelFile(await f.text(), f.name);
          parsed.forEach((lvl) => { all.push(lvl); added++; });
        } catch (e) {
          toast(`Couldn't read ${f.name}`);
        }
      }
      if (added) {
        saveLevels(all);
        toast(`Loaded ${added} level${added === 1 ? "" : "s"}`);
        showMenu();
      }
    };
    const loadBtn = el("button", "small", "⬆ Load file");
    loadBtn.onclick = () => fileInput.click();

    packRow.append(dlJson, loadBtn, fileInput);
    pack.appendChild(packRow);
    if (builtin.length) {
      pack.appendChild(el("p", "hint",
        `Currently shipping ${builtin.length} built-in ` +
        `level${builtin.length === 1 ? "" : "s"}.`));
    }
    root.appendChild(pack);


    const legal = el("p", "hint",
      "An unofficial fan-made game with original art. Not affiliated with, " +
      "endorsed by, or connected to Mojang, Microsoft, or any other game.");
    legal.style.textAlign = "center";
    root.appendChild(legal);
  };

  // ---------- screen: art studio ----------

  // Paint box: greys, browns/skins, greens, teals/blues, purples, hots, pinks.
  const ART_COLORS = [
    "#000000", "#1c1c1a", "#3a3a48", "#5c5c5c", "#8a8a8a", "#b8b8b8", "#e6e6e6", "#ffffff",
    "#42230f", "#633718", "#8b5a2b", "#b8813f", "#d29a58", "#eab06a", "#f6d6a8", "#ffe9c9",
    "#1d3a12", "#3c7023", "#4a8b2c", "#5fa83c", "#7cb342", "#8bc34a", "#b6e06a", "#dff5a8",
    "#04565d", "#05777f", "#07aeb4", "#3ad0c8", "#8ff5ee", "#152438", "#093a80", "#0c4699",
    "#1f56a8", "#2f65b8", "#5aa9e6", "#6ec0ff", "#5b1f96", "#7b2fbe", "#a855e8", "#dcb6ff",
    "#7a1410", "#a8291f", "#d1402f", "#e5401f", "#ff6b3d", "#ff9800", "#ffc107", "#ffe98a",
    "#7a1a4a", "#c2185b", "#e91e63", "#ff8fb1", "#4a3520", "#9c6b43", "#23232c", "#6b4220",
  ];

  // px stays one flat array — but broken one image row per line, so a saved art
  // file is still readable and diffs a pixel change to a single line.
  const artJson = (art) => {
    const parts = Object.entries(art).map(([key, s]) => {
      const rows = [];
      for (let y = 0; y < s.h; y++) {
        rows.push("      " + s.px.slice(y * s.w, (y + 1) * s.w)
          .map((p) => JSON.stringify(p === undefined ? null : p)).join(","));
      }
      const nm = s.name ? `    "name": ${JSON.stringify(s.name)},\n    "base": ${JSON.stringify(s.base)},\n` : "";
      return `  ${JSON.stringify(key)}: {\n${nm}    "w": ${s.w},\n    "h": ${s.h},\n` +
        `    "px": [\n${rows.join(",\n")}\n    ]\n  }`;
    });
    return `{\n${parts.join(",\n")}\n}`;
  };

  // Accepts a .json art file or a blockdash-artpack.js pack
  const parseArtFile = (text) => {
    const trimmed = text.trim();
    if (trimmed.startsWith("{")) return JSON.parse(trimmed);
    const start = trimmed.indexOf("{");
    const end = trimmed.lastIndexOf("}");
    if (start < 0 || end < start) throw new Error("no art data found");
    return JSON.parse(trimmed.slice(start, end + 1));
  };

  // Draw a sprite into a canvas at its own aspect ratio, bottom-aligned.
  const spriteThumb = (key, boxW, boxH) => {
    const c = el("canvas");
    c.width = boxW;
    c.height = boxH;
    const sp = Art.SPRITES[key];
    const cx = c.getContext("2d");
    cx.imageSmoothingEnabled = false;
    if (!sp) return c;
    const sw = sp.width || sp.naturalWidth;
    const sh = sp.height || sp.naturalHeight;
    const scale = Math.min(boxW / sw, boxH / sh);
    const w = Math.round(sw * scale);
    const h = Math.round(sh * scale);
    Art.drawCrisp(cx, sp, Math.round((boxW - w) / 2), boxH - h, w, h);
    return c;
  };

  // The chestplate off the Armor drawing, as a little picture to put in text
  // (his rule: an icon has to be blocky and fit the game)
  // 🛡️ for now, until the other icons are drawn too (his choice, 2026-12-23).
  // Set this to "" to go back to the chestplate.
  const ARMOR_FOR_NOW = "🛡️";
  const armorPic = () => {
    if (ARMOR_FOR_NOW) return ARMOR_FOR_NOW;
    const c = el("canvas");
    c.width = 16;
    c.height = 8;
    c.getContext("2d").drawImage(Art.SPRITES.armorSuit, 0, 8, 16, 8, 0, 0, 16, 8);
    return `<img class="text-pic" src="${c.toDataURL()}" alt="Armor">`;
  };

  // onBack: where "back" goes, when the studio was opened from the Level Maker
  // (then there's no menu bar, so you can't wander off from your level)
  // Undo and Redo work the same in the Art Studio and the Level Maker (and
  // Level Pictures): every drawing and level has its own history, kept until the
  // page is reloaded. If the thing was changed some other way (syncing, another
  // tab), its history is dropped, so Undo can't put old work over newer work.
  const HISTORY_MAX = 50;
  const addStep = (h, step) => {
    h.undo.push(step);
    h.redo.length = 0; // something new: there's nothing to put back any more
    if (h.undo.length > HISTORY_MAX) h.undo.shift();
  };

  // A drawing's steps: { own, img, batch }. own: it was painted here (img), or
  // else it was the original. batch: the drawings that changed together with it
  // (Reset ALL art, a loaded art file), which Undo puts back together.
  const artHistories = new Map(); // sprite key -> { undo, redo, now }
  const artLook = (k) => { const p = Art.getPixels(k); return p.w + "x" + p.h + ":" + p.px.join(); };
  const artHistory = (k) => {
    const now = artLook(k);
    let h = artHistories.get(k);
    if (!h || h.now !== now) artHistories.set(k, h = { undo: [], redo: [], now });
    return h;
  };
  const artStep = (k, batch) => ({ own: Art.isCustom(k), img: Art.getPixels(k), batch });
  // false: nothing to undo (or redo); otherwise the step it went back to
  const artBack = (k, redo) => {
    const pile = (h) => (redo ? h.redo : h.undo);
    const step = pile(artHistory(k)).at(-1);
    if (!step) return false;
    // one that's been painted since keeps its newer painting
    const all = (step.batch || [k]).filter((b) => Art.getPixels(b)).map((b) => [b, artHistory(b)])
      .filter(([b, h]) => b === k || (pile(h).at(-1) || {}).batch === step.batch);
    for (const [b, h] of all) {
      const was = pile(h).pop();
      (redo ? h.undo : h.redo).push(artStep(b, was.batch));
      if (was.own) Art.setPixels(b, was.img); else Art.resetSprite(b);
    }
    for (const [b, h] of all) h.now = artLook(b);
    return step;
  };
  // Runs change() (which can change any of the art) as one step, that Undo on
  // any of the changed drawings, or on k, takes back.
  const artTogether = (k, change) => {
    const was = Art.customArt(), mine = new Set(Art.customBlocks().map((b) => b.key));
    const known = new Map([...artHistories.keys()].filter((b) => Art.getPixels(b)).map((b) => [b, artHistory(b)]));
    const result = change();
    const is = Art.customArt();
    const batch = [...new Set([...Object.keys(was), ...Object.keys(is)])].filter((b) =>
      JSON.stringify(was[b]) !== JSON.stringify(is[b]) && Art.getPixels(b) && (!isMine(b) || mine.has(b)));
    if (!batch.length) return result;
    if (!batch.includes(k)) batch.push(k);
    for (const b of batch) {
      const h = known.get(b) || artHistory(b);
      addStep(h, { own: b in was, img: was[b], batch });
      h.now = artLook(b);
    }
    return result;
  };

  const showArtStudio = (startKey, onBack) => {
    window.BDStats?.screen("art studio");
    clear("art studio");
    if (!onBack) menuTop("art");

    const mine = Art.customBlocks();
    const mineBy = Object.fromEntries(mine.map((b) => [b.key, b]));
    const madeHere = mine.filter((b) => !b.shipped).length;
    // menu icons: the ones that have a picture, and the one being drawn
    const icons = Art.ICONS.filter((i) => i.key === startKey || Art.iconDrawn(i.key));
    const info = Art.SPRITE_INFO.concat(icons, mine);
    const reopen = (k) => showArtStudio(k, onBack);
    let key = info.some((s) => s.key === startKey) ? startKey : info[0].key;
    let img = Art.getPixels(key);
    let color = "#e5401f";
    let tool = "pen"; // pen | fill | erase | pick
    let brush = 1; // how many pixels across Paint and Rub out cover
    let hist = null; // this drawing's Undo and Redo (set by selectSprite)

    const header = el("div", "row");
    header.appendChild(el("h1", null, "Art Studio"));
    header.appendChild(el("div", "spacer"));
    let backBtn = null;
    if (onBack) {
      backBtn = el("button", "small", "← Back to my level");
      backBtn.onclick = onBack;
      header.appendChild(backBtn);
    }
    root.appendChild(header);
    root.appendChild(el("p", "sub",
      "Repaint the blocks and the player. It saves itself in this browser — " +
      "use Art pack tools at the bottom to make it stick for everyone."));

    // ---- which sprite are we painting? ----
    const pickPanel = el("div", "panel");
    pickPanel.appendChild(el("h2", null, "Pick something to paint"));
    const pickGrid = el("div", "palette");
    const pickItems = {};
    info.forEach(({ key: k, label }) => {
      const item = el("div", "pal-item");
      const holder = el("div");
      item.appendChild(holder);
      const lbl = el("div", "lbl");
      item.appendChild(lbl);
      item.onclick = () => selectSprite(k);
      pickItems[k] = { item, holder, lbl, label };
      pickGrid.appendChild(item);
    });
    // 🔍 search: type part of a name and only matching pictures show
    const artSearch = el("input");
    artSearch.type = "search";
    artSearch.placeholder = "🔍 Search pictures";
    artSearch.style.marginBottom = "8px";
    artSearch.oninput = () => {
      const q = artSearch.value.trim().toLowerCase();
      for (const { item, label } of Object.values(pickItems)) {
        item.classList.toggle("search-hide", !!q && !String(label).toLowerCase().includes(q));
      }
    };
    pickPanel.appendChild(artSearch);
    // Tabs (his choice: nothing is ever hidden here, so no ticking like in the
    // Level Maker). They filter together with the search box.
    const isPet = (k) => /^pet[A-Z]/.test(k);
    const artTabs = {
      ...Object.fromEntries(Object.entries(PACKS).map(([k, [label, keys]]) => [k, [label, (a) => keys.includes(a) || (PACK_ART[k] || []).includes(a)]])),
      players: ["🧍 Players and pets", (a, own) => PLAYER_ART.includes(a) || isPet(a) || (!!own && (own.base === "player" || isPet(own.base)))],
      mobs: ["👾 Mobs and bosses", (a) => MOB_ART.includes(a)],
      mega: ["✨ Mega", (a) => MEGA_LIST.includes(a)],
      mine: ["🎨 My art", (a, own) => (!!own && !own.shipped) || Art.ICONS.some((i) => i.key === a)],
    };
    const tabsOf = (a) => Object.keys(artTabs).filter((t) => artTabs[t][1](a, mineBy[a]));
    const artRow = el("div", "cat-tabs"), artBtns = {};
    const showArtTab = (t) => {
      for (const [k, b] of Object.entries(artBtns)) b.classList.toggle("green", k === t);
      for (const [a, { item }] of Object.entries(pickItems)) {
        const tabs = tabsOf(a);
        item.classList.toggle("cat-hide", t === "default" ? tabs.length > 0 && !ALWAYS.includes(a) : t !== "all" && !tabs.includes(t));
      }
    };
    for (const [t, label] of [["all", "All"], ["default", "🌳 Default"], ...Object.entries(artTabs).map(([t, [label]]) => [t, label])]) {
      const b = artBtns[t] = el("button", "small", label);
      b.onclick = () => showArtTab(t);
      artRow.appendChild(b);
    }
    showArtTab("all");
    pickPanel.appendChild(artRow);
    pickPanel.appendChild(pickGrid);

    // ---- inventing a new block ----
    // (the steps themselves are in blockdash-new-block.js: what kind of block,
    // which one it acts like, its picture or blank, then paint it)
    const newRow = el("div", "row");
    newRow.style.marginTop = "8px";
    const newBtn = el("button", "green small", "＋ New block");
    newRow.append(newBtn, el("span", "hint",
      madeHere >= Art.MAX_CUSTOM
        ? `You've made ${Art.MAX_CUSTOM} blocks of your own, which is the most there's room for. Delete one to make another.`
        : "Make your own block: pick what it acts like, then paint it. " +
          "Find it under <b>🎨 My blocks</b> in the Level Maker."));
    pickPanel.appendChild(newRow);
    newBtn.disabled = madeHere >= Art.MAX_CUSTOM;
    // What a new block can start from. Not megas: a homemade block acts like
    // its starting block, and the rules only know megas by their own letters.
    // Nor doors, keys or the fake crash block: the rules know those only by
    // their own letters, so a homemade copy wouldn't work.
    const starts = Art.SPRITE_INFO.filter((s) => s.key === "player" || s.key === "dirt" || PET_SOUND[s.key] ||
      (TILES[s.key] && !TILES[s.key].over && !MEGA_BASE[s.key] &&
        !isDoor(s.key) && s.key !== KEY && s.key !== CRASH))
      .map((s) => ({ key: s.key, label: s.label }))
      .concat(mine.filter((b) => b.base !== Art.BG_BASE).map((b) => ({ key: b.key, label: b.label })));
    // ---- a background of your own: pick and mix a start, then paint it (blockdash-bgmaker.js) ----
    const newBgBtn = el("button", "green small", "＋ New background");
    newBgBtn.disabled = newBtn.disabled;
    newRow.insertBefore(newBgBtn, newBtn.nextSibling);
    const bgForm = window.BDBgMaker.form((name, px) => {
      const made = Art.addBackground(name, px);
      if (!made) { toast("Couldn't make the background"); return; }
      reopen(made);
      toast("Made! Paint it, then pick it as a Background in the Level Maker");
    }, toast);
    bgForm.el.style.display = "none";
    pickPanel.appendChild(bgForm.el);
    newBgBtn.onclick = () => { bgForm.el.style.display = ""; bgForm.focus(); };
    // ---- an icon for a menu button: pick the button, then paint it (his idea) ----
    const newIconBtn = el("button", "green small", "＋ New icon");
    newRow.insertBefore(newIconBtn, newBgBtn.nextSibling);
    const iconForm = el("div", "icon-form");
    iconForm.hidden = true;
    iconForm.appendChild(el("h2", null, "Which button is it for?"));
    const iconRow = el("div", "row tight");
    for (const { key: k, tab, name } of Art.ICONS) {
      const b = el("button", "small");
      b.append(iconLabel(tab, name));
      b.onclick = () => {
        reopen(k);
        document.getElementById("art-canvas").scrollIntoView({ block: "center" });
        toast(Art.iconDrawn(k) ? "Change it here. The button changes as you paint" : "Paint it! It shows on the button as you go");
      };
      iconRow.appendChild(b);
    }
    iconForm.appendChild(iconRow);
    pickPanel.appendChild(iconForm);
    newIconBtn.onclick = () => { iconForm.hidden = !iconForm.hidden; };
    root.appendChild(pickPanel);
    // the menu bar shows an icon the moment it's painted
    const showIcon = (lots) => { if (!onBack && (lots || Art.ICONS.some((i) => i.key === key))) root.querySelector(".menu-nav").replaceWith(menuNav("art")); };

    const refreshThumbs = () => {
      info.forEach(({ key: k }) => {
        const { item, holder, lbl, label } = pickItems[k];
        holder.innerHTML = "";
        holder.appendChild(spriteThumb(k, 32, 32));
        lbl.textContent = Art.isCustom(k) && !isMine(k) ? label + " ✎" : label;
        item.classList.toggle("sel", k === key);
      });
    };

    // ---- the paint grid ----
    const gridPanel = el("div", "panel");
    const title = el("h2", null, "");
    gridPanel.appendChild(title);
    const wrap = el("div", "art-wrap");
    const canvas = el("canvas");
    canvas.id = "art-canvas";
    const ctx = canvas.getContext("2d");
    wrap.appendChild(canvas);
    gridPanel.appendChild(wrap);

    const tools = el("div", "row tight");
    tools.style.marginTop = "8px";

    const toolBtns = {};
    const addTool = (id, label) => {
      const b = el("button", "small tool-btn", label);
      b.onclick = () => {
        tool = id;
        Object.entries(toolBtns).forEach(([t, n]) => n.classList.toggle("sel", t === tool));
      };
      toolBtns[id] = b;
      tools.appendChild(b);
    };
    addTool("pen", "✏ Paint");
    addTool("fill", "🪣 Fill");
    addTool("erase", "🧽 Rub out");
    addTool("pick", "💧 Grab colour");
    toolBtns.pen.classList.add("sel");

    // Brush size, for Paint and Rub out: 1, 2 or 4 pixels across.
    const brushBtns = {};
    tools.appendChild(el("span", "hint", "Brush:"));
    for (const [n, label] of [[1, "▪ 1"], [2, "◼ 2"], [4, "⬛ 4"]]) {
      const b = el("button", "small tool-btn" + (n === brush ? " sel" : ""), label);
      b.title = `Brush ${n} pixel${n > 1 ? "s" : ""} wide`;
      b.onclick = () => {
        brush = n;
        Object.entries(brushBtns).forEach(([k, node]) => node.classList.toggle("sel", +k === brush));
      };
      brushBtns[n] = b;
      tools.appendChild(b);
    }

    const undoBtn = el("button", "small", "↶ Undo");
    const goBack = (redo) => {
      const step = artBack(key, redo);
      if (!step) { toast(redo ? "Nothing to redo" : "Nothing to undo"); return; }
      showNow(!!step.batch);
    };
    undoBtn.onclick = () => goBack(false);
    const redoBtn = el("button", "small", "↷ Redo");
    redoBtn.title = "Put back what you just undid";
    redoBtn.onclick = () => goBack(true);
    const resetBtn = el("button", "small", "↺ Original");
    // A block made in this browser has no original to go back to; it can be deleted instead.
    // One that ships with the game works like any built-in block: repaint or reset, never delete.
    const deleteBtn = el("button", "danger small", mineBy[key] && mineBy[key].base === Art.BG_BASE ? "🗑 Delete this background" : "🗑 Delete this block");
    deleteBtn.onclick = () => {
      if (!confirm(`Delete your block "${pickItems[key].label}"? ` +
        "Levels that use it will show plain stone there instead.")) return;
      Art.removeBlock(key);
      reopen();
      toast("Block deleted");
    };
    resetBtn.onclick = () => {
      if (!confirm(`Put ${pickItems[key].label} back the way it was?`)) return;
      artTogether(key, () => Art.resetSprite(key));
      showNow();
      toast("Back to the original. ↶ Undo brings yours back");
    };
    // a blank canvas, to draw something from scratch (Undo brings it back)
    const eraseAllBtn = el("button", "small", "🧽 Erase all");
    eraseAllBtn.onclick = () => {
      pushUndo();
      img.px = img.px.map(() => null);
      commit();
      toast("All erased! ↶ Undo brings it back");
    };
    tools.append(undoBtn, redoBtn, eraseAllBtn, resetBtn, deleteBtn);
    gridPanel.appendChild(tools);
    gridPanel.appendChild(el("p", "hint",
      "Tap or drag on the big grid to paint. <b>🪣 Fill</b> floods everything the " +
      "same colour that's touching, <b>🧽 Rub out</b> makes pixels see-through, and " +
      "<b>💧 Grab colour</b> picks a colour up off the picture."));
    root.appendChild(gridPanel);

    // ---- colours ----
    const colPanel = el("div", "panel");
    colPanel.appendChild(el("h2", null, "Colours"));
    const colRow = el("div", "row");
    const chip = el("input");
    chip.type = "color";
    chip.className = "color-chip";
    chip.value = color;
    chip.oninput = () => { setColor(chip.value, true); };
    colRow.appendChild(chip);
    const colLabel = el("span", "hint");
    colRow.appendChild(colLabel);
    colPanel.appendChild(colRow);

    const swatchWrap = el("div", "swatches");
    swatchWrap.style.marginTop = "8px";
    const swatches = [];
    ART_COLORS.forEach((hex) => {
      const sw = el("div", "swatch");
      sw.style.background = hex;
      sw.title = hex;
      sw.onclick = () => setColor(hex, false);
      swatches.push({ hex, node: sw });
      swatchWrap.appendChild(sw);
    });
    colPanel.appendChild(swatchWrap);
    colPanel.appendChild(el("p", "hint",
      "Tap a colour, or use the box on the left to mix your own."));
    root.appendChild(colPanel);

    const setColor = (hex, fromChip) => {
      color = hex.toLowerCase();
      if (!fromChip) chip.value = color;
      colLabel.textContent = color;
      swatches.forEach(({ hex: h, node }) => node.classList.toggle("sel", h === color));
      if (tool === "erase" || tool === "pick") toolBtns.pen.onclick();
    };

    // ---- preview at game size ----
    const prevPanel = el("div", "panel");
    prevPanel.appendChild(el("h2", null, "In the game"));
    const preview = el("div", "art-preview");
    prevPanel.appendChild(preview);
    root.appendChild(prevPanel);

    const renderPreview = () => {
      preview.innerHTML = "";
      [24, 40, 72].forEach((size) => {
        const sp = Art.SPRITES[key];
        const sw = sp.width || sp.naturalWidth;
        const sh = sp.height || sp.naturalHeight;
        const c = el("canvas");
        c.width = size;
        c.height = Math.round((size * sh) / sw);
        const cx = c.getContext("2d");
        Art.drawCrisp(cx, sp, 0, 0, c.width, c.height);
        preview.appendChild(c);
      });
    };

    // ---- saving, sharing, starting over ----
    const filePanel = el("details", "panel");
    const sum = el("summary", null, "Art pack tools");
    sum.style.cursor = "pointer";
    sum.style.letterSpacing = "1px";
    sum.style.textTransform = "uppercase";
    filePanel.appendChild(sum);
    filePanel.appendChild(el("p", "hint",
      "Your art is already saved in this browser. <b>Download art</b> saves it " +
      "as <code>blockdash-art.json</code>: a backup you can load on another " +
      "device, or the file to send in to make your art the game's official art."));

    const fileRow = el("div", "row");
    fileRow.style.marginTop = "8px";

    const dlJson = el("button", "small", "⬇ Download art (.json)");
    dlJson.onclick = () => {
      const art = Art.customArt();
      if (!Object.keys(art).length) { toast("Nothing painted yet"); return; }
      download("blockdash-art.json", artJson(art) + "\n");
      toast("Saved blockdash-art.json");
    };

    const fileInput = el("input");
    fileInput.type = "file";
    fileInput.accept = ".json,.js,application/json,text/javascript";
    fileInput.style.display = "none";
    fileInput.onchange = async () => {
      const f = fileInput.files[0];
      fileInput.value = "";
      if (!f) return;
      try {
        const loaded = ((pack) => artTogether(key, () => Art.applyPack(pack, true)))(parseArtFile(await f.text()));
        if (!loaded.length) { toast("No art in that file"); return; }
        reopen(key);
        toast(`Loaded ${loaded.length} sprite${loaded.length === 1 ? "" : "s"}`);
      } catch (e) {
        toast("Couldn't read that file");
      }
    };
    const loadBtn = el("button", "small", "⬆ Load art file");
    loadBtn.onclick = () => fileInput.click();

    const resetAllBtn = el("button", "danger small", "Reset ALL art");
    resetAllBtn.onclick = () => {
      if (!confirm("Throw away every painting and go back to the original art? (Blocks you made yourself stay.)")) return;
      artTogether(key, () => Art.resetAllSprites());
      showNow(true);
      toast("All art reset. ↶ Undo brings it back");
    };

    fileRow.append(dlJson, loadBtn, resetAllBtn, fileInput);
    filePanel.appendChild(fileRow);
    root.appendChild(filePanel);

    // ---- art codes: share a texture pack as text ----
    const codePanel = el("div", "panel");
    codePanel.appendChild(el("h2", null, "Art code"));
    codePanel.appendChild(el("p", "hint",
      "<b>Make code</b> turns everything you've painted into a code someone else " +
      "can paste here and press <b>Use code</b>."));
    const codeTa = el("textarea");
    codeTa.placeholder = "paste an art code here…";
    codePanel.appendChild(codeTa);
    const codeRow = el("div", "row");
    codeRow.style.marginTop = "8px";
    const makeBtn = el("button", "green small", "⧉ Make code");
    makeBtn.onclick = async () => {
      const art = Art.customArt();
      if (!Object.keys(art).length) { toast("Nothing painted yet"); return; }
      codeTa.value = await encodeArt(art);
      codeTa.select();
      try {
        await navigator.clipboard.writeText(codeTa.value);
        toast("Code copied!");
      } catch (e) {
        toast("Select the code and copy it");
      }
    };
    const useBtn = el("button", "small", "Use code");
    useBtn.onclick = async () => {
      try {
        const loaded = ((pack) => artTogether(key, () => Art.applyPack(pack, true)))(await decodeArt(codeTa.value));
        if (!loaded.length) { toast("No art in that code"); return; }
        reopen(key);
        toast(`Loaded ${loaded.length} drawing${loaded.length === 1 ? "" : "s"}`);
      } catch (e) {
        toast("That code didn't work");
      }
    };
    codeRow.append(makeBtn, useBtn);
    codePanel.appendChild(codeRow);
    root.appendChild(codePanel);

    // ---- painting ----

    const pushUndo = () => {
      addStep(hist, { own: Art.isCustom(key), img: { w: img.w, h: img.h, px: img.px.slice() } });
    };

    // Save straight away — a kid shouldn't have to remember a save button.
    const commit = () => {
      if (!Art.setPixels(key, img)) toast("Could not save (storage full?)");
      hist.now = artLook(key);
      showIcon();
      render();
      refreshThumbs();
      renderPreview();
    };
    // the drawing (or lots of them) changed: show it as it is now
    const showNow = (lots) => {
      hist = artHistory(key);
      img = Art.getPixels(key);
      showIcon(lots);
      render();
      refreshThumbs();
      renderPreview();
    };

    const setOne = (x, y) => {
      if (x < 0 || y < 0 || x >= img.w || y >= img.h) return false;
      const i = y * img.w + x;
      const want = tool === "erase" ? null : color;
      if (img.px[i] === want) return false;
      img.px[i] = want;
      return true;
    };
    // paints (or rubs out) a brush-sized square around the pixel
    const setPx = (x, y) => {
      const x0 = x - Math.floor((brush - 1) / 2), y0 = y - Math.floor((brush - 1) / 2);
      let changed = false;
      for (let dy = 0; dy < brush; dy++) for (let dx = 0; dx < brush; dx++) changed = setOne(x0 + dx, y0 + dy) || changed;
      return changed;
    };

    const floodFill = (x, y) => {
      if (x < 0 || y < 0 || x >= img.w || y >= img.h) return;
      const target = img.px[y * img.w + x];
      const want = tool === "erase" ? null : color;
      if (target === want) return;
      pushUndo();
      const stack = [[x, y]];
      while (stack.length) {
        const [cx, cy] = stack.pop();
        if (cx < 0 || cy < 0 || cx >= img.w || cy >= img.h) continue;
        const i = cy * img.w + cx;
        if (img.px[i] !== target) continue;
        img.px[i] = want;
        stack.push([cx + 1, cy], [cx - 1, cy], [cx, cy + 1], [cx, cy - 1]);
      }
      commit();
    };

    // The canvas is sized to whatever space it has, so work the cell out from
    // the rendered box rather than a fixed pixel size.
    const cellFrom = (e) => {
      const r = canvas.getBoundingClientRect();
      return {
        x: Math.floor(((e.clientX - r.left) / r.width) * img.w),
        y: Math.floor(((e.clientY - r.top) / r.height) * img.h),
      };
    };

    strokes(canvas, {
      cellAt: cellFrom,
      start: (c, e) => {
        e.preventDefault();
        if (tool === "pick") {
          if (c.x < 0 || c.y < 0 || c.x >= img.w || c.y >= img.h) return false;
          const hex = img.px[c.y * img.w + c.x];
          if (!hex) { toast("That bit is see-through"); return false; }
          setColor(hex, false);
          return false;
        }
        if (tool === "fill") { floodFill(c.x, c.y); return false; }
        pushUndo();
        return true;
      },
      draw: (cells) => {
        let changed = false;
        for (const c of cells) changed = setPx(c.x, c.y) || changed;
        if (changed) render();
      },
      end: () => commit(),
    });
    canvas.addEventListener("contextmenu", (e) => e.preventDefault());

    // ---- drawing the paint grid ----

    const render = () => {
      // one canvas pixel per screen pixel, as big as fits without scrolling
      const availW = Math.max(120, wrap.clientWidth - 12);
      const availH = clamp(window.innerHeight * 0.62, 200, 520);
      const z = clamp(Math.min(Math.floor(availW / img.w), Math.floor(availH / img.h)), 6, 30);
      // check both: a picture as wide as the last one but shorter left the
      // last one's bottom rows showing
      if (canvas.width !== img.w * z || canvas.height !== img.h * z) {
        canvas.width = img.w * z;
        canvas.height = img.h * z;
      }

      // checkerboard behind see-through pixels
      for (let y = 0; y < img.h; y++) {
        for (let x = 0; x < img.w; x++) {
          ctx.fillStyle = (x + y) % 2 ? "#23232c" : "#2e2e3a";
          ctx.fillRect(x * z, y * z, z, z);
        }
      }

      for (let y = 0; y < img.h; y++) {
        for (let x = 0; x < img.w; x++) {
          const hex = img.px[y * img.w + x];
          if (!hex) continue;
          ctx.fillStyle = hex;
          ctx.fillRect(x * z, y * z, z, z);
        }
      }

      ctx.lineWidth = 1;
      for (let x = 0; x <= img.w; x++) {
        ctx.strokeStyle = x % 4 ? "rgba(0,0,0,0.25)" : "rgba(255,255,255,0.22)";
        ctx.beginPath();
        ctx.moveTo(x * z + 0.5, 0);
        ctx.lineTo(x * z + 0.5, canvas.height);
        ctx.stroke();
      }
      for (let y = 0; y <= img.h; y++) {
        ctx.strokeStyle = y % 4 ? "rgba(0,0,0,0.25)" : "rgba(255,255,255,0.22)";
        ctx.beginPath();
        ctx.moveTo(0, y * z + 0.5);
        ctx.lineTo(canvas.width, y * z + 0.5);
        ctx.stroke();
      }
    };

    const selectSprite = (k) => {
      key = k;
      img = Art.getPixels(key);
      hist = artHistory(k);
      const own = mineBy[k];
      title.textContent = `${pickItems[k].label} — ${img.w} × ${img.h}` +
        (own ? (own.base === "player" ? " — a player look" : own.base === Art.BG_BASE ? " — a background" : PET_SOUND[own.base] ? " — a pet" : ` — acts like ${typeName(own.base)}`) : "");
      resetBtn.style.display = own && !own.shipped ? "none" : "";
      deleteBtn.style.display = own && !own.shipped ? "" : "none";
      render();
      refreshThumbs();
      renderPreview();
    };

    const onResize = () => render();
    window.addEventListener("resize", onResize);
    // drop the listener once this screen is replaced
    const observer = new MutationObserver(() => {
      if (!document.body.contains(canvas)) {
        window.removeEventListener("resize", onResize);
        observer.disconnect();
      }
    });
    observer.observe(root, { childList: true });

    setColor(color, false);
    selectSprite(key);

    // making a new block, and how the studio's parts are laid out (blockdash-new-block.js)
    window.BDNewBlock.studio({ root, header, backBtn, onBack, pickPanel, pickGrid, newBtn, gridPanel, colPanel,
      prevPanel, starts, spriteThumb, startKey, getKey: () => key, isMine: (k) => !!(mineBy[k] && !mineBy[k].shipped),
      reopen, toast });
  };

  // ---------- screen: editor ----------

  // rune mode, in every level and in the Level Maker: type
  // C O O L C A T and everything you type after that shows up as runes in a
  // bar (under the level), until you type C O O L C A T again. (Elder
  // Futhark, one rune for each letter.) Returns the bar, to put on the page,
  // and type(key), to call for each key pressed.
  const RUNE_OF = { a: "ᚨ", b: "ᛒ", c: "ᚲ", d: "ᛞ", e: "ᛖ", f: "ᚠ", g: "ᚷ", h: "ᚺ", i: "ᛁ", j: "ᛃ", k: "ᚲ", l: "ᛚ", m: "ᛗ",
    n: "ᚾ", o: "ᛟ", p: "ᛈ", q: "ᚲ", r: "ᚱ", s: "ᛊ", t: "ᛏ", u: "ᚢ", v: "ᚹ", w: "ᚹ", x: "ᛉ", y: "ᛃ", z: "ᛉ", " ": " " };
  const makeRuneMode = () => {
    const line = el("div", "rune-line");
    line.style.cssText = "display:none;min-height:1.6em;margin:6px 0;padding:4px 10px;font-size:1.5rem;letter-spacing:0.15em;" +
      "color:#e6c8ff;text-shadow:0 0 8px #b46bff;background:#1a0f2a;border:2px solid #7a2fd0;border-radius:6px;overflow:hidden;white-space:nowrap";
    let typed = "", runes = false, runeText = "";
    const type = (key) => {
      if (key === "Backspace" && runes) { runeText = runeText.slice(0, -1); line.textContent = runeText || "\u00a0"; return; }
      const k = key.toLowerCase();
      if (!RUNE_OF[k]) return;
      typed = (typed + k).slice(-7);
      if (runes) runeText = (runeText + RUNE_OF[k]).slice(-60);
      if (typed === "coolcat") {
        typed = "";
        runes = !runes;
        runeText = "";
        toast(runes ? "ᚲᛟᛟᛚ ᚲᚨᛏ! Rune mode: everything you type is runes. Type COOLCAT again to stop" : "Rune mode off");
      }
      line.style.display = runes ? "" : "none";
      line.textContent = runeText || "\u00a0";
    };
    return { line, type, isOn: () => runes };
  };
  // While rune mode is on, a letter typed in this text box goes in as its rune
  // (the Dialog block's words). Call it from a keydown listener;
  // returns true if it put a rune in.
  const typeRuneInto = (box, e) => {
    const k = e.key.length === 1 ? e.key.toLowerCase() : "";
    if (!k || k === " " || !RUNE_OF[k] || e.ctrlKey || e.metaKey || e.altKey) return false;
    e.preventDefault();
    const at = box.selectionStart ?? box.value.length, to = box.selectionEnd ?? at;
    const rune = RUNE_OF[k];
    if (box.maxLength > 0 && box.value.length - (to - at) + rune.length > box.maxLength) return true;
    box.value = box.value.slice(0, at) + rune + box.value.slice(to);
    box.selectionStart = box.selectionEnd = at + rune.length;
    box.dispatchEvent(new Event("input", { bubbles: true }));
    return true;
  };

  const savedLevel = (sid) => loadLevels().find((l) => l.sid === sid);
  // The Level Maker's Undo and Redo for each of My levels, by its id:
  // { undo, redo, saved, notes }. saved: the level as the maker last saved it, to
  // tell if something else changed it since. Settings like its name, background
  // picture and song don't count: Undo doesn't touch those.
  const levelHistories = new Map();
  const levelBlocks = (l) => {
    try {
      const { name, num, statId, hero, music, song, emoji, bg, arenaBg, crashBg, ...rest } = normalizeLevel(l, "");
      return JSON.stringify(rest, (k, v) => (v && typeof v === "object" && !Array.isArray(v)
        ? Object.fromEntries(Object.entries(v).sort(([a], [b]) => (a < b ? -1 : 1))) : v));
    } catch (e) { return null; }
  };
  // sid: which of My levels this is (its id), or null for a new one
  const showEditor = (existing, sid) => {
    window.BDSync.editing(sid);
    window.BDStats?.screen("level maker");
    clear("level maker");

    let grid = existing ? rowsToGrid(existing.rows) : newGrid(48);
    let name = existing ? existing.name : "My Level " + (loadLevels().length + 1);
    let bg = existing ? bgOf(existing) : "overworld";
    // Never pruned while editing, so Undo brings a block back with its note;
    // cleanNotes drops the leftovers whenever the level is saved or tested.
    let hist = sid && existing && levelHistories.get(sid);
    if (!hist || levelBlocks(existing) !== levelBlocks(hist.saved)) hist = { undo: [], redo: [], saved: existing, notes: {} };
    if (sid) levelHistories.set(sid, hist);
    // The level and each of its places have their own settings; `notes` is the
    // ones for what's on screen, like `grid`. The background and foreground are
    // just for looks: their blocks have no settings.
    const savedNotes = existing ? cleanNotes(existing.rows, existing.notes, existing) : {};
    const noteSets = { back: {}, front: {} };
    for (const k of ["level", ...PLACES.map((p) => p.key)]) noteSets[k] = { ...hist.notes[k], ...placeNotes(savedNotes, k) };
    hist.notes = noteSets; // with the notes of blocks that are gone
    let notes = noteSets.level;
    const allNotes = () => PLACES.reduce((all, p) => Object.assign(all, keyNotes(p.key, noteSets[p.key])), { ...noteSets.level });
    const justLooks = () => editing === "back" || editing === "front";
    // `grid` is whichever of the level, its boss arena and its crash arena is on
    // screen; `parked` holds the other two until you switch to them.
    let editing = "level";
    // null = "same as the level", so changing the level's background carries
    // over until the arena is given one of its own
    let arenaBg = existing && arenaBgOf(existing) !== bg ? existing.arenaBg : null;
    let hero = existing && isMine(existing.hero) ? existing.hero : null;
    let music = musicOf(existing);
    let emoji = cleanEmoji(existing && existing.emoji);
    let num = cleanNum(existing && existing.num);
    let song = cleanSong(existing && existing.song); // made in the Music Maker
    window.BDMusic.custom(song);
    window.BDMusic.level(music); // so you hear the level's song while building it
    let crashBg = existing ? crashBgOf(existing) : "end";
    const shownBg = () => (kindOf(editing) === "arena" ? arenaBg || bg : kindOf(editing) === "crash" ? crashBg : editing === "sift" ? "sift" : bg);
    const parked = {
      // each boss arena, place and dimension (PLACES)
      ...Object.fromEntries(PLACES.map((p) => [p.key, p.build(existing && existing[p.field], arenaBg || bg)])),
      // the level's background layer, always the level's size (see syncLayers)
      back: fitLayer(existing && existing.back ? rowsToGrid(existing.back) : [[AIR]], grid[0].length, grid.length),
      front: fitLayer(existing && existing.front ? rowsToGrid(existing.front) : [[AIR]], grid[0].length, grid.length), // and its foreground
    };
    // until one is opened, the level uses its starting grid (nothing is saved for it)
    const drawn = Object.fromEntries(PLACES.map((p) => [p.key, !!(existing && drawnRows(existing[p.field]))]));
    // the Tiny arena's cracks and tiny diamonds (carved with the ⛏ Carving pen)
    const tinyCracks = cleanCracks(existing && existing.tinyCracks);
    let tinyGems = cleanGems(existing && existing.tinyGems);
    const tinyMinis = cleanMinis(existing && existing.tinyMinis); // mini blocks, placed with the Carving pen's 🧱 Mini block
    const gridOf = (m) => (editing === m ? grid : parked[m]);
    const levelG = () => gridOf("level");
    // every drawn place's rows, by the level's field names
    const placeRows = () => Object.fromEntries(PLACES.map((p) => [p.field, drawn[p.key] ? gridToRows(gridOf(p.key)) : undefined]));
    const backRows = () => layerRows(gridOf("back"));
    const frontRows = () => layerRows(gridOf("front"));
    const LAYERS = ["level", "back", "front"];
    // The level and its background and foreground stay the same size: whichever
    // one you're editing leads (Higher, Longer and so on), the others follow.
    const syncLayers = () => {
      if (!LAYERS.includes(editing)) return;
      for (const k of LAYERS) if (k !== editing) parked[k] = fitLayer(parked[k], grid[0].length, grid.length);
    };
    let stopSecs = STOP_DEFAULT;
    let lagSecs = LAG_DEFAULT;
    let upBlocks = UP_DEFAULT;
    let changeBg = "night";
    let miniGame = "laser", miniOpp = "cpu";
    let dialogText = "";
    let signText = "", signDir = "N";
    let faceDir = "R"; // which way a Piston or Red energy block faces
    let saveFor = SAVE_ALL; // which modes a new Save point is for
    let darkness = "1"; // how dark a Sculk sensor makes it
    let sel = "g";
    let mode = "draw"; // draw | pan
    let panFrom = null; // dragging along the level with the mouse

    const TS = 36; // editor block size in px

    const header = el("div", "row");
    header.appendChild(el("h1", null, "Level Maker"));
    header.appendChild(el("div", "spacer"));
    const backBtn = el("button", "small", "← Levels");
    backBtn.onclick = () => showMenu();
    header.appendChild(backBtn);
    root.appendChild(header);

    // name + save row
    const namePanel = el("div", "panel");
    const nameRow = el("div", "row");
    const nameInput = el("input");
    nameInput.type = "text";
    nameInput.value = name;
    nameInput.placeholder = "Level name";
    // Saves on every change, so a kid never loses work to a forgotten button.
    let syncPlaceTabs = () => {}; // (shows a place's tab once its block is in the level: set up with the tabs)
    // A new level (or a copy) only goes in My levels once it's changed.
    const savedLabel = el("span", "hint", sid ? "✓ Saved" : "");
    const autosave = () => {
      syncLayers();
      const all = loadLevels();
      const lvl = levelData({ name: (name || "").trim() || "Untitled", rows: gridToRows(levelG()), bg, notes: allNotes(),
        ...placeRows(), arenaBg, crashBg, back: backRows(), front: frontRows(), tinyCracks, tinyGems, tinyMinis, hero, music, song, emoji, num });
      syncPlaceTabs();
      if (!sid) { sid = window.BDSync.newId(); window.BDSync.editing(sid); window.BDUsage?.newLevel(sid, !!existing); }
      lvl.sid = sid;
      hist.saved = lvl;
      levelHistories.set(sid, hist);
      const at = all.findIndex((l) => l.sid === sid); // never by its place: another tab can change the list
      if (at >= 0 && all[at].statId) lvl.statId = all[at].statId; // still the one an official level came from
      if (at >= 0) all[at] = lvl; else all.push(lvl);
      savedLabel.textContent = saveLevels(all) ? "✓ Saved" : "⚠ Not saved";
      window.BDSync.changed();
      window.BDBadges.earn("builder");
    };
    // while you draw: saved when you let go, and once a second in a long stroke
    let unsaved = false, savedAt = 0;
    const saveNow = () => {
      if (!unsaved) return;
      unsaved = false;
      savedAt = Date.now();
      autosave();
    };
    const saveSoon = () => {
      if (!sid) { autosave(); return; } // (a new level gets its id right away)
      if (!unsaved) { unsaved = true; savedAt = Date.now(); }
      else if (Date.now() - savedAt > 1000) { saveNow(); }
    };
    saveStroke = saveNow;
    nameInput.oninput = () => { name = nameInput.value; autosave(); };
    const testBtn = el("button", "", "▶ Test");
    testBtn.onclick = () => {
      const places = placeRows();
      const lvl = { ...(sid ? { sid } : {}), name: (nameInput.value || "Untitled").trim(), rows: gridToRows(levelG()), bg,
        notes: cleanNotes(levelG(), allNotes(), places), ...places, arenaBg, crashBg,
        back: (syncLayers(), backRows()), front: frontRows(), tinyCracks, tinyGems, tinyMinis, hero, music, song, emoji, num };
      // beating it offers 🌍 Share it (blockdash-play-life.js): the saved level, then back here
      if (window.BDShare && window.BDShare.on()) {
        lvl.onShare = () => { autosave(); window.BDShare.showShare(savedLevel(sid), () => showEditor(savedLevel(sid), sid)); };
      }
      // the Dark essence goes straight on to the next of My Levels, in a test too;
      // leaving that one comes back here
      const all = loadLevels(), at = all.findIndex((l) => l.sid === sid);
      if (at >= 0 && at + 1 < all.length) {
        lvl.goOn = () => playSeries(all.map((l) => ({ ...l, onEdit: () => editMine(l, () => true, () => showMenu()) })), at + 1, 0, () => showEditor(savedLevel(sid) || lvl, sid));
      }
      window.BDUsage?.tested(sid);
      showPlay(lvl, () => showEditor(lvl, sid), { mode: testMode });
    };
    // which mode ▶ Test plays in, so its save points can be tried
    const testPick = el("select", "music-pick");
    testPick.title = "Which mode to test in";
    for (const [k, m] of Object.entries(MODES)) { const o = el("option", null, "in " + m.name); o.value = k; o.selected = k === testMode; testPick.appendChild(o); }
    testPick.onchange = () => { testMode = testPick.value; };
    nameRow.append(nameInput, testBtn, testPick);
    // 🌍 Share (blockdash-share.js): saves first, so it shares exactly what's here
    if (window.BDShare && window.BDShare.on()) {
      nameRow.append(window.BDShare.shareButton(() => { autosave(); return savedLevel(sid); },
        () => showEditor(savedLevel(sid), sid)));
    }
    nameRow.append(savedLabel);
    namePanel.appendChild(nameRow);
    // the emoji: one button showing it, which opens a pop-up of choices
    const emojiRow = el("div", "row tight");
    emojiRow.style.marginTop = "8px";
    emojiRow.style.position = "relative";
    const emojiBtns = [];
    const emojiPick = el("button", "small", "");
    const emojiPop = el("div", "panel");
    Object.assign(emojiPop.style, { position: "absolute", top: "100%", left: "0", zIndex: "20", marginTop: "4px",
      display: "none", flexWrap: "wrap", gap: "6px", maxWidth: "min(560px, 90vw)" });
    const popOpen = () => emojiPop.style.display !== "none";
    const setPop = (open) => { emojiPop.style.display = open ? "flex" : "none"; };
    const showEmoji = () => {
      emojiBtns.forEach(([e, b]) => b.classList.toggle("green", e === emoji));
      emojiPick.textContent = (emoji || "None") + " ▾";
    };
    emojiPick.onclick = () => setPop(!popOpen());
    // a click anywhere else closes it
    const closeEmoji = (e) => {
      if (!emojiPop.isConnected) { document.removeEventListener("pointerdown", closeEmoji, true); return; }
      if (popOpen() && !emojiPop.contains(e.target) && e.target !== emojiPick) setPop(false);
    };
    document.addEventListener("pointerdown", closeEmoji, true);
    const emojiIn = el("input");
    emojiIn.type = "text";
    emojiIn.placeholder = "or type one";
    emojiIn.style.flex = "0 0 9em"; // (never squashed by the emojis beside it)
    emojiIn.value = emoji;
    emojiIn.oninput = () => { emoji = cleanEmoji(emojiIn.value); showEmoji(); autosave(); };
    emojiRow.append(el("span", "hint", "Emoji:"), emojiPick, emojiPop);
    for (const e of ["", "🐱", "🐶", "🔥", "❄️", "🌋", "🏰", "🌌", "🚀", "👾", "💀", "👻", "🧟", "🐉", "🌊", "🌳", "💎", "⚡", "⭐", "🎃", "🍕", "🤖", "🏁",
      "🧱", "⚠️", "⚙️", "🚩", "🌸", "✨", "🎨"]) { // (with 👾 💎 🐱 above: all the Blocks tabs' icons)
      const b = el("button", "small", e || "None");
      b.onclick = () => { emoji = e; emojiIn.value = e; showEmoji(); autosave(); setPop(false); };
      emojiBtns.push([e, b]);
      emojiPop.appendChild(b);
    }
    emojiPop.appendChild(emojiIn);
    showEmoji();
    // the level's own number sits beside its emoji: both decide what its card shows
    const numIn = el("input");
    numIn.type = "text";
    numIn.inputMode = "numeric";
    numIn.placeholder = "auto";
    numIn.title = "Your own number for this level's card (numbers only). Empty = its place in the list. An emoji wins over it.";
    numIn.style.width = "4em";
    numIn.value = num;
    numIn.oninput = () => { num = cleanNum(numIn.value); numIn.value = num; autosave(); };
    emojiRow.append(el("span", "hint", "Number:"), numIn);
    namePanel.appendChild(emojiRow);
    const bgRow = el("div", "row");
    bgRow.style.marginTop = "8px";
    bgRow.appendChild(el("span", "hint", "Background:"));
    const bgBtns = Art.BACKGROUNDS.map((b) => {
      const btn = el("button", "small", b.label);
      btn.onclick = () => {
        // a mega background has to be bought in the shop before it can be picked
        if (b.mega && !loadBag().bgs.includes(b.key) && b.key !== shownBg()) {
          toast(`Buy ${b.label.replace("✨ ", "")} in the Shop: ${MEGA_COST} megacoins`);
          return;
        }
        // the buttons set the background of whichever one is being edited
        const place = placeOf(editing);
        if (place && place.bgNote) { toast(place.bgNote); return; }
        if (kindOf(editing) === "arena") arenaBg = b.key; // (every TNT Mech fight shares it)
        else if (kindOf(editing) === "crash") crashBg = b.key;
        else bg = b.key;
        showBg();
        autosave();
        render();
      };
      btn.classList.toggle("green", b.key === bg);
      return btn;
    });
    const showBg = () =>
      bgBtns.forEach((x, i) => x.classList.toggle("green", Art.BACKGROUNDS[i].key === shownBg()));
    // locked mega backgrounds look locked
    const ownedBgs = loadBag().bgs;
    Art.BACKGROUNDS.forEach((b, i) => {
      if (b.mega && !ownedBgs.includes(b.key)) bgBtns[i].textContent = "🔒 " + b.label.replace("✨ ", "");
    });
    bgRow.append(...bgBtns);
    namePanel.appendChild(bgRow);

    // which player this level uses: the usual one, or a look made in the Art Studio
    const heroRow = el("div", "row");
    heroRow.style.marginTop = "8px";
    heroRow.appendChild(el("span", "hint", "Player look:"));
    const heroItems = [[null, "Usual"]]
      .concat(Art.customBlocks().filter((b) => b.base === "player").map((b) => [b.key, b.label]))
      .map(([k, label]) => {
        const item = el("div", "pal-item");
        item.style.minWidth = "62px";
        item.append(spriteThumb(k || "player", 32, 32), el("div", "lbl", label));
        item.onclick = () => { hero = k; showHero(); autosave(); };
        heroRow.appendChild(item);
        return [k, item];
      });
    const showHero = () => heroItems.forEach(([k, item]) => item.classList.toggle("sel", k === hero));
    // a look this browser has no art for stays saved on the level, but shows as the usual player
    if (!heroItems.some(([k]) => k === hero)) heroItems[0][1].classList.add("sel");
    else showHero();
    const heroNew = el("button", "small", "🎨 New look");
    heroNew.onclick = () => toStudio(hero || "player");
    heroRow.appendChild(heroNew);
    namePanel.appendChild(heroRow);

    // the level's own song; "Player's choice" plays whatever the player picked
    const musicRow = el("div", "row");
    musicRow.style.marginTop = "8px";
    musicRow.appendChild(el("span", "hint", "Music:"));
    const musicPick = el("select", "music-pick");
    const fillMusicPick = () => {
      musicPick.textContent = "";
      [[null, "Player's choice"]]
        .concat(song ? [["custom", "🎼 This level's song (Music Maker)"]] : [])
        .concat(loadMySongs().map((m) => ["mine:" + m.id, `🎼 ${m.name} (yours)`]))
        .concat(Object.entries(window.BDMusic.SONGS)
          .filter(([k, sg]) => k !== "custom" && !sg.mine && (window.BDMusic.available(k) || k === music))
          .map(([k, sg]) => [k, `${sg.icon} ${sg.name}`]))
        .forEach(([k, label]) => {
          const opt = el("option", null, label);
          opt.value = k || "";
          opt.selected = k === music;
          musicPick.appendChild(opt);
        });
    };
    fillMusicPick();
    musicPick.onchange = () => {
      music = musicPick.value || null;
      if (music && music.startsWith("mine:")) {
        // one of your saved songs: the level gets its own copy, so it still
        // plays after you change or delete the saved one, and in shared levels
        const m = loadMySongs().find((x) => "mine:" + x.id === music);
        song = m ? m.song : song;
        music = song ? "custom" : null;
        window.BDMusic.custom(song);
        fillMusicPick();
      }
      window.BDMusic.level(music);
      autosave();
    };
    musicRow.appendChild(musicPick);
    const makerBtn = el("button", "small", "🎼 Music Maker");
    makerBtn.onclick = () => {
      autosave(); // so the level is saved, to come back to
      openMusicMaker(song, (made) => {
        const all = loadLevels();
        const at = all.findIndex((l) => l.sid === sid);
        if (made !== undefined && at >= 0) {
          const lvl = Object.assign({}, all[at], { song: made || undefined });
          if (made) lvl.music = "custom";
          else if (lvl.music === "custom") delete lvl.music;
          all[at] = Object.assign(levelData(lvl), { sid });
          saveLevels(all);
          if (made) window.BDUsage?.did("song");
        }
        showEditor(savedLevel(sid), sid);
      });
    };
    musicRow.appendChild(makerBtn);
    namePanel.appendChild(musicRow);

    // level <-> boss arena
    const editRow = el("div", "row");
    editRow.style.marginTop = "8px";
    editRow.appendChild(el("span", "hint", "Editing:"));
    const levelTab = el("button", "small green", "🗺 Level");
    // one tab for each boss arena, place and dimension (PLACES)
    const placeTabs = Object.fromEntries(PLACES.map((p) => [p.key, el("button", "small", `${p.emoji} ${p.name}`)]));
    // His rule: a place's tab only shows up once you put the block that takes
    // you there in the level (a Box, a Deep Dark portal…), grouped into his
    // Boss fights, Places and Dimensions. One already built whose block is gone
    // stays, marked, so nothing he made is lost. (No dropdown: he didn't like it.)
    const GROUPS = [["boss", "Boss fights:", "boss fight"], ["place", "Places:", "place"], ["dimension", "Dimensions:", "dimension"]];
    const groupEls = Object.fromEntries(GROUPS.map(([g, label]) => {
      const box = el("span", "place-group");
      box.appendChild(el("span", "hint", label));
      for (const p of PLACES.filter((q) => q.group === g)) box.appendChild(placeTabs[p.key]);
      return [g, box];
    }));
    let shownBefore = null; // null until the first look, so opening a level doesn't announce anything
    syncPlaceTabs = () => {
      // the blocks in the level, and each boss block's fight as "block#n"
      const used = new Set();
      gridOf("level").forEach((r, y) => r.forEach((c, x) => {
        const ch = baseOf(c);
        used.add(ch);
        if (FIGHT_BLOCKS.includes(ch)) used.add(ch + "#" + fightAt(noteSets.level, x, y));
      }));
      const shown = new Set();
      for (const p of PLACES) {
        const tab = placeTabs[p.key];
        const linked = p.portals.some((c) => used.has(p.fight ? c + "#" + p.fight : c));
        const show = linked || drawn[p.key] || editing === p.key;
        tab.style.display = show ? "" : "none";
        tab.textContent = `${p.emoji} ${p.name}` + (linked ? "" : " (no way in yet)");
        tab.title = linked ? "" : `Put a ${TILES[p.portals[0]].name} in the level to get here`;
        if (!show) continue;
        shown.add(p.key);
        if (shownBefore && !shownBefore.has(p.key)) {
          const word = GROUPS.find(([g]) => g === p.group)[2];
          toast(`${p.emoji} New ${word}: ${p.name}! Click its tab to build it`);
          tab.animate([{ transform: "scale(1.25)", background: "#ffd54a" }, { transform: "scale(1)" }], { duration: 700 });
        }
      }
      for (const [g, box] of Object.entries(groupEls)) box.style.display = PLACES.some((p) => p.group === g && shown.has(p.key)) ? "" : "none";
      shownBefore = shown;
    };
    const editHint = el("span", "hint", "");
    let showArenaInTab = () => {}; // set up with the tabs below
    const setEditing = (m) => {
      if (m === editing) return;
      doneDialog();
      parked[editing] = grid;
      grid = parked[m];
      notes = noteSets[m];
      delete parked[m];
      editing = m;
      // the Tiny arena starts as a copy of the room the potion is in
      if (m === "tiny" && !tinyDrawn(gridToRows(grid)) && firstPotion(levelG())) grid = tinyCopy(levelG(), firstPotion(levelG()));
      if (m in drawn) drawn[m] = true;
      if (m !== "tiny" && crackOn) setCrack(false);
      crackBtn.style.display = roomBtn.style.display = m === "tiny" ? "" : "none";
      if (linking) { linking = false; linkSel = null; linkBtn.classList.remove("green"); }
      showErase();
      levelTab.classList.toggle("green", LAYERS.includes(m));
      layerBtn.classList.toggle("green", m === "back");
      layerBtn.textContent = m === "back" ? "🖼 Background: on" : "🖼 Background: off";
      frontBtn.classList.toggle("green", m === "front");
      frontBtn.textContent = m === "front" ? "🌿 Foreground: on" : "🌿 Foreground: off";
      for (const [k, tab] of Object.entries(placeTabs)) tab.classList.toggle("green", m === k);
      showArenaInTab();
      showBg();
      refreshPalette();
      autosave();
      wrap.scrollLeft = 0;
      render();
    };
    levelTab.onclick = () => setEditing("level");
    for (const [k, tab] of Object.entries(placeTabs)) tab.onclick = () => setEditing(k);
    // the level's background layer: blocks placed while it's on go behind
    const layerBtn = el("button", "small", "🖼 Background: off");
    layerBtn.onclick = () => {
      if (!LAYERS.includes(editing)) { toast(editing === "sift" ? "Background blocks are for the level, not the Sift" : "Background blocks are for the level, not the arenas"); return; }
      syncLayers();
      setEditing(editing === "back" ? "level" : "back");
    };
    // and its foreground layer: the same, but in front of you
    const frontBtn = el("button", "small", "🌿 Foreground: off");
    frontBtn.title = "Blocks in front of the level: you run behind them";
    frontBtn.onclick = () => {
      if (!LAYERS.includes(editing)) { toast("Foreground blocks are for the level, not the other places"); return; }
      syncLayers();
      setEditing(editing === "front" ? "level" : "front");
    };
    editRow.append(levelTab, layerBtn, frontBtn, ...Object.values(groupEls), editHint);
    namePanel.appendChild(editRow);

    // Background and Arenas each show just what's picked, on one button that
    // pops up the choices (like the emoji), so the panel stays short
    const popOut = (row, items, pickFrom = items) => {
      row.style.position = "relative";
      const pick = el("button", "small", "");
      const pop = el("div", "panel");
      Object.assign(pop.style, { position: "absolute", top: "100%", left: "0", zIndex: "20", marginTop: "4px",
        display: "none", flexWrap: "wrap", gap: "6px", maxWidth: "min(680px, 92vw)" });
      row.insertBefore(pick, items[0]);
      for (const it of items) pop.appendChild(it);
      row.appendChild(pop);
      const sync = () => {
        const on = pickFrom.find((b) => b.classList.contains("green"));
        pick.textContent = (on ? on.textContent : "Pick one") + " ▾";
      };
      pick.onclick = () => { pop.style.display = pop.style.display === "none" ? "flex" : "none"; };
      pop.addEventListener("click", () => setTimeout(() => { sync(); pop.style.display = "none"; }, 0));
      const close = (e) => {
        if (!pop.isConnected) { document.removeEventListener("pointerdown", close, true); return; }
        if (pop.style.display !== "none" && !pop.contains(e.target) && e.target !== pick) pop.style.display = "none";
      };
      document.addEventListener("pointerdown", close, true);
      sync();
      return sync;
    };
    const syncBgPick = popOut(bgRow, bgBtns);
    // the background layer button stays out beside Level, where he wanted it
    syncPlaceTabs();
    showArenaInTab = () => setTimeout(() => { syncBgPick(); syncPlaceTabs(); }, 0); // after the buttons update
    root.appendChild(namePanel);

    // palette
    const palPanel = el("div", "panel");
    palPanel.appendChild(el("h2", null, "Blocks"));
    const pal = el("div", "palette");
    const palItems = {};
    // The player's own blocks share one palette button, so the palette stays
    // the same size however many they make; a tray under it picks which one.
    const hiddenNow = () => (placeOf(editing) ? placeOf(editing).hide()
      : editing === "back" || editing === "front" ? BACK_HIDE + ARENA_ONLY : ARENA_ONLY);
    // player looks aren't blocks; they're picked with Player look above
    const myBlocks = Art.customBlocks().filter((b) => b.base !== "player" && b.base !== Art.BG_BASE && !PET_SOUND[b.base])
      .map((b) => ({ key: b.key, label: b.label, base: baseOf(b.key) }));
    let myLast = myBlocks.length ? myBlocks[0].key : null;
    let trayOpen = false;
    const tray = el("div", "palette");
    tray.style.marginTop = "8px";
    tray.style.paddingTop = "8px";
    tray.style.borderTop = "3px solid #2a2a35";
    const toStudio = (k) => {
      // every change is already saved, so it's safe to leave and come back
      showArtStudio(k, () => (sid ? showEditor(savedLevel(sid), sid) : showEditor(null, null)));
    };
    const drawMine = () => {
      if (!palItems[MINE]) return; // (the More blocks button is now the 🎨 More tab)
      const cx = palItems[MINE].firstChild.getContext("2d");
      cx.clearRect(0, 0, 32, 32);
      if (myLast) drawTile(cx, myLast, 0, 0, 32, 0, false);
      else {
        cx.fillStyle = "#8a8a8a";
        cx.font = "bold 26px sans-serif";
        cx.textAlign = "center";
        cx.fillText("+", 16, 25);
      }
    };
    const showTray = () => {
      tray.innerHTML = "";
      tray.style.display = trayOpen ? "" : "none";
      if (!trayOpen) return;
      if (trayOpen === MEGA_PICK) {
        // a mega block has to be bought in the shop before it can be placed
        const owned = loadBag().unlocked;
        MEGA_LIST.forEach((k) => {
          if (hiddenNow().includes(baseOf(k))) return;
          const locked = !owned.includes(k);
          const item = el("div", "pal-item" + (k === sel ? " sel" : ""));
          const c = el("canvas");
          c.width = c.height = 32;
          drawTile(c.getContext("2d"), k, 0, 0, 32, 0, false);
          if (locked) c.style.opacity = "0.35";
          item.append(c, el("div", "lbl", (locked ? "🔒 " : "") + TILES[k].name));
          item.onclick = () => {
            if (locked) { toast(`Buy ${TILES[k].name} in the Shop: ${MEGA_COST} megacoins`); return; }
            sel = k;
            Object.values(palItems).forEach((n) => n.classList.remove("sel"));
            palItems[MEGA_PICK].classList.add("sel");
            showTray();
            showOpts();
          };
          tray.appendChild(item);
        });
        return;
      }
      myBlocks.forEach(({ key: k, label, base }) => {
        if (hiddenNow().includes(base)) return;
        const item = el("div", "pal-item" + (k === sel ? " sel" : ""));
        // the small print says what it acts like, so a bouncy block and a solid one can't be mixed up
        const kind = el("div", "lbl", typeName(base));
        kind.style.opacity = "0.6";
        item.append(spriteThumb(k, 32, 32), el("div", "lbl", label), kind);
        item.onclick = () => { sel = k; myLast = k; drawMine(); showTray(); showOpts(); };
        tray.appendChild(item);
      });
      const add = el("div", "pal-item");
      const plus = el("div", null, myBlocks.length ? "🎨" : "＋");
      plus.style.cssText = "height:32px;line-height:32px;font-size:22px;margin-bottom:3px";
      add.append(plus, el("div", "lbl", myBlocks.length ? "New / paint" : "Make a block"));
      add.title = "Make your own block in the Art Studio, or repaint the one picked here";
      add.onclick = () => toStudio(isMine(sel) ? sel : undefined);
      tray.appendChild(add);
    };
    // a shadow is only dark see-through, so its button shows it over half a wall
    const drawPicked = (cx, ch) => {
      if (SHADOWS.includes(baseOf(ch))) {
        drawTile(cx, LIMINAL[0], 0, 0, 32, 0, false);
        cx.save();
        cx.beginPath(); cx.rect(0, 8, 24, 24); cx.clip();
        drawTile(cx, ch, 0, 0, 32, 0, false);
        cx.restore();
      } else drawTile(cx, ch, 0, 0, 32, 0, false);
    };
    PALETTE.forEach((ch) => {
      const item = el("div", "pal-item" + (ch === sel ? " sel" : ""));
      const c = el("canvas");
      c.width = c.height = 32;
      const cx = c.getContext("2d");
      if (ch === ERASER) drawEraser(cx, 0, 0, 32);
      else if (ch === MEGA_PICK) drawTile(cx, megaOf("s"), 0, 0, 32, 0, false);
      else if (ch !== MINE) drawPicked(cx, ch);
      item.appendChild(c);
      item.appendChild(el("div", "lbl", ch === ERASER ? "Erase" : ch === MINE ? "More blocks ▾"
        : ch === MEGA_PICK ? "Mega blocks ▾" : TILES[ch].name));
      item.onclick = () => {
        if (ch === MEGA_PICK) {
          // opening a tray keeps the block you had; pick one inside it
          trayOpen = ch;
          showTray();
          return;
        }
        // with no blocks made yet there is nothing to draw with: keep the old block picked
        if (ch !== MINE) sel = ch;
        else if (myLast) sel = myLast;
        trayOpen = ch === MINE ? MINE : false;
        if (ch !== MINE || myLast) {
          Object.values(palItems).forEach((n) => n.classList.remove("sel"));
          item.classList.add("sel");
        }
        showTray();
        showOpts();
      };
      palItems[ch] = item;
      pal.appendChild(item);
    });
    // Mega blocks and your own blocks sit in the list too (under the ✨ Mega
    // and 🎨 More tabs), instead of behind buttons that open a tray
    const pickItem = (k, item) => {
      sel = k;
      Object.values(palItems).forEach((n) => n.classList.remove("sel"));
      item.classList.add("sel");
      showTray();
      showOpts();
    };
    const megaOwned = loadBag().unlocked;
    for (const k of MEGA_LIST) {
      const locked = !megaOwned.includes(k);
      const item = el("div", "pal-item" + (k === sel ? " sel" : ""));
      const c = el("canvas");
      c.width = c.height = 32;
      drawTile(c.getContext("2d"), k, 0, 0, 32, 0, false);
      if (locked) c.style.opacity = "0.35";
      item.append(c, el("div", "lbl", (locked ? "🔒 " : "") + TILES[k].name));
      item.onclick = () => {
        if (locked) { toast(`Buy ${TILES[k].name} in the Shop: ${MEGA_COST} megacoins`); return; }
        pickItem(k, item);
      };
      palItems[k] = item;
      pal.appendChild(item);
    }
    for (const { key: k, label, base } of myBlocks) {
      const item = el("div", "pal-item" + (k === sel ? " sel" : ""));
      // the small print says what it acts like, so a bouncy block and a solid one can't be mixed up
      const kind = el("div", "lbl", typeName(base));
      kind.style.opacity = "0.6";
      item.append(spriteThumb(k, 32, 32), el("div", "lbl", label), kind);
      item.onclick = () => { myLast = k; pickItem(k, item); };
      palItems[k] = item;
      pal.appendChild(item);
    }
    const NEW_BLOCK = "new-block"; // not a block: the button to make one in the Art Studio
    {
      const add = el("div", "pal-item");
      const plus = el("div", null, "🎨");
      plus.style.cssText = "height:32px;line-height:32px;font-size:22px;margin-bottom:3px";
      add.append(plus, el("div", "lbl", "New / paint"));
      add.title = "Make your own block in the Art Studio, or repaint the one picked here";
      add.onclick = () => toStudio(isMine(sel) ? sel : undefined);
      palItems[NEW_BLOCK] = add;
      pal.appendChild(add);
    }
    // his rule: Erase is always the last square (bottom right), in every tab
    pal.appendChild(palItems[ERASER]);
    drawMine();
    // 🔍 search: type part of a block's name and only matching blocks show
    const search = el("input");
    search.type = "search";
    search.placeholder = "🔍 Search blocks";
    search.style.marginBottom = "8px";
    const doSearch = () => {
      const q = search.value.trim().toLowerCase();
      const hit = (name) => !q || String(name).toLowerCase().includes(q);
      for (const [ch, item] of Object.entries(palItems)) {
        const lbl = item.querySelector(".lbl");
        const name = ch === ERASER ? "erase eraser"
          : (lbl ? lbl.textContent : "") + " " + ((TILES[ch] || {}).name || "");
        item.classList.toggle("search-hide", !hit(name));
      }
      // a block in a pack that's off can't be shown, so say where it is
      const off = q ? Object.keys(PACKS).filter((k) => !packOn(k) && PACKS[k][1].some((ch) => palItems[ch] && palItems[ch].classList.contains("pack-hide") && !palItems[ch].classList.contains("search-hide"))) : [];
      searchNote.textContent = off.length ? "Also in packs that are off: " + off.map((k) => PACKS[k][0]).join(", ") : "";
    };
    search.oninput = doSearch;
    const searchNote = el("div", "cat-name");
    palPanel.append(search, searchNote);
    // Category tabs: All to start with; a category shows only its blocks.
    // They filter together with the search box.
    const DANGER = ["t", "T", "h", "A", "L", "U", "D", "F", "S", "Z", "8", HARM_VOID, FLIP, COBWEB, MAGMA, CACTUS, ICE_CRYSTAL, BRITTLE_ICE];
    const MOBS = ["W", "Y", "V", "Q", "N", ...CRITTERS, FLY_CAT, SOUL];
    const ITEMS = ["d", "b", "w", POTION, GROW_POTION, "f", "r", "o", "9", "$", "+", "@", "%", KEY, FISH, YARN, CATNIP, WALL_JUMP, NINE_LIVES, CHEST, GOLD_APPLE];
    const MACHINES = [STAMPER, BELT, ELEVATOR, LIFT, ELEV_DOOR, UP_LIFT, UP_LIFT_SHORT, UP_DOOR, PUSH, SHOVE, ...WIRES, BUTTON, LEVER, LAMP,
      PLAT_SIDE, PLAT_UPDOWN, TELEPORT, ...DOORS, "I", "m", "0", CAT_BED, SCRATCH_POST, CAT_LEAVES, "\u01c6", "\u01ca", "\u01cb", APPLE_DETECTOR, PISTON, RED_ENERGY];
    const SPECIAL = ["P", "E", "C", "K", "O", LAG, CUTSCENE, LINK, CODE_SCREEN, "M", "G", "R", "H", "J", BG_CHANGE, BG_DOWN, COOL_FALL, NEW_AREA, MINIGAME, BOX, CAT_DOOR, ZOMBIE_TRAP, ENTER, FAN, CRASH, GLITCH_END, ESSENCE, DEEP_PORTAL, SIFT_PORTAL, SCULK_SENSOR, CODE0];
    // Texture packs: tick one to get its blocks (THEMES and PACKS are up top)
    const PACKS_KEY = "blockdash_packs"; // the ticked ones, for every level
    let packsOn = [];
    try { packsOn = (JSON.parse(localStorage.getItem(PACKS_KEY)) || []).filter((k) => PACKS[k]); } catch (e) { /* none ticked */ }
    let packsUsed = new Set(); // packs this level already has blocks from: on here, ticked or not
    const packOn = (k) => packsOn.includes(k) || packsUsed.has(k);
    const packsOf = (ch) => (ALWAYS.includes(ch) ? [] : Object.keys(PACKS).filter((k) => PACKS[k][1].includes(ch)));
    const inTheme = (ch, k) => !!THEMES[k] && (THEMES[k][1].includes(ch)
      || (ch.length === 1 && isMine(ch) && !shipped.has(ch) && THEMES[k][1].includes(baseOf(ch))));
    // Extra blocks (built-in ones like Stone bricks, and his own) go in the
    // category of what they act like; his own are also under My blocks.
    const shipped = new Set(Art.customBlocks().filter((b) => b.shipped).map((b) => b.key));
    const kindOf = (ch) => (MEGA_LIST.includes(ch) ? "mega" : ch === NEW_BLOCK ? "mine"
      : ch.length === 1 && isMine(ch) ? kindOf(baseOf(ch))
      : DANGER.includes(ch) ? "danger" : MOBS.includes(ch) ? "mobs" : ITEMS.includes(ch) ? "items"
      : MACHINES.includes(ch) ? "machines" : SPECIAL.includes(ch) ? "special" : DECOR.includes(ch) ? "decor" : "building");
    const inCat = (ch, k) => k === "all" || ch === ERASER || kindOf(ch) === k || inTheme(ch, k)
      || (k === "mine" && ch.length === 1 && isMine(ch) && !shipped.has(ch));
    const themeTabs = el("div", "cat-tabs"), catTabs = el("div", "cat-tabs");
    const catBtns = {};
    let catNow = "all";
    const showCat = (k) => {
      catNow = k;
      for (const [kk, b] of Object.entries(catBtns)) b.classList.toggle("green", kk === k);
      // the eraser stays in every category
      for (const [ch, item] of Object.entries(palItems)) item.classList.toggle("cat-hide", !inCat(ch, k));
    };
    const addTab = (row, k, label) => {
      const b = el("button", "small", label);
      b.onclick = () => showCat(k);
      catBtns[k] = b;
      row.appendChild(b);
    };
    for (const [k, [label]] of Object.entries(THEMES)) addTab(themeTabs, k, label);
    for (const [k, label] of [["all", "All"], ["building", "🧱 Building"], ["danger", "⚠️ Danger"], ["mobs", "👾 Mobs"],
      ["items", "💎 Items"], ["machines", "⚙️ Moving"], ["special", "🚩 Special"], ["decor", "🌸 Decoration"],
      ["mega", "✨ Mega"], ["mine", "🎨 My blocks"]]) addTab(catTabs, k, label);
    showCat("all");
    const packBtn = el("button", "small", ""), packList = el("div", "pack-list");
    packList.hidden = true;
    const packWords = () => { packBtn.textContent = "📦 Texture packs " + (packList.hidden ? "▾" : "▴"); };
    packBtn.onclick = () => { packList.hidden = !packList.hidden; packWords(); };
    packWords();
    const packRow = (label, on, change) => {
      const row = el("label"), box = el("input"), words = el("span", null, label);
      box.type = "checkbox";
      box.checked = on;
      box.disabled = !change;
      if (change) box.onchange = () => change(box.checked);
      row.append(box, words);
      packList.appendChild(row);
      return words;
    };
    packRow("🌳 Default (always on)", true, null);
    const packLabels = {};
    for (const [k, [label]] of Object.entries(PACKS)) {
      packLabels[k] = packRow(label, packsOn.includes(k), (on) => {
        packsOn = packsOn.filter((p) => p !== k).concat(on ? [k] : []);
        try { localStorage.setItem(PACKS_KEY, JSON.stringify(packsOn)); } catch (e) { /* no room: just for now */ }
        refreshPalette();
      });
    }
    const showPacks = () => {
      const grids = [grid, ...Object.keys(parked).filter((m) => LAYERS.includes(m) || drawn[m]).map((m) => parked[m])];
      packsUsed = new Set();
      // (a block in two packs, like Magma, is fine if either one is ticked)
      for (const g of grids) for (const r of g) for (const c of r) {
        const packs = packsOf(c);
        if (!packs.some((k) => packsOn.includes(k))) packs.forEach((k) => packsUsed.add(k));
      }
      for (const [ch, item] of Object.entries(palItems)) {
        const packs = packsOf(ch);
        item.classList.toggle("pack-hide", packs.length > 0 && !packs.some(packOn));
      }
      for (const k of Object.keys(PACKS)) {
        catBtns[k].style.display = packOn(k) ? "" : "none";
        packLabels[k].textContent = PACKS[k][0] + (packsUsed.has(k) && !packsOn.includes(k) ? " (used in this level)" : "");
      }
      if (PACKS[catNow] && !packOn(catNow)) showCat("all");
      doSearch();
    };
    palPanel.append(packBtn, packList, themeTabs, el("div", "cat-name", "What it does"), catTabs);
    palPanel.appendChild(pal);
    palPanel.appendChild(tray);
    showTray();

    // settings for the blocks that carry one: Stop (seconds) and Dialog (words)
    // Which arena a new or tapped boss block goes to (0: Auto). Its row is right
    // under the grid's buttons, as the block list is long and you tap the grid next.
    let fightPick = 0;
    const fightRow = el("div", "row");
    fightRow.style.marginTop = "8px";
    const showFights = () => {
      const on = FIGHT_BLOCKS.includes(baseOf(sel)) && editing === "level";
      fightRow.style.display = on ? "" : "none";
      if (!on) return;
      const picks = ["Auto", ...Array.from({ length: MAX_FIGHTS }, (_, i) => "#" + (i + 1))].map((label, n) => {
        const b = el("button", "small" + (n === fightPick ? " green" : ""), label);
        b.onclick = () => { fightPick = n; showFights(); };
        return b;
      });
      fightRow.replaceChildren(el("span", "hint", `${TILES[baseOf(sel)].name} goes to arena:`), ...picks,
        el("span", "hint", fightPick ? "Tap one in the level to send it there. Each arena has its own tab to build it."
          : "Auto: a new arena each, but ones side by side share. Pick a number to choose."));
    };
    const optRow = el("div", "row");
    optRow.style.marginTop = "8px";
    const stopInput = el("input");
    stopInput.type = "number";
    stopInput.min = String(STOP_MIN);
    stopInput.max = "30";
    stopInput.step = "0.1";
    stopInput.value = String(stopSecs);
    stopInput.style.width = "5em";
    stopInput.oninput = () => { stopSecs = clamp(parseFloat(stopInput.value) || STOP_DEFAULT, STOP_MIN, 30); };
    const lagInput = el("input");
    lagInput.type = "number";
    lagInput.min = "0.5";
    lagInput.max = "10";
    lagInput.step = "0.5";
    lagInput.value = String(lagSecs);
    lagInput.style.width = "5em";
    lagInput.oninput = () => { lagSecs = clamp(parseFloat(lagInput.value) || LAG_DEFAULT, 0.5, 10); };
    const upInput = el("input");
    upInput.type = "number";
    upInput.min = "1";
    upInput.max = String(MAX_H);
    upInput.value = String(upBlocks);
    upInput.style.width = "4em";
    upInput.oninput = () => { upBlocks = clamp(Math.round(+upInput.value) || UP_DEFAULT, 1, MAX_H); };
    const bgPick = el("select", "music-pick");
    const ownedForChange = loadBag().bgs;
    for (const b of Art.BACKGROUNDS) {
      if (b.mega && !ownedForChange.includes(b.key)) continue; // mega ones once bought
      const opt = el("option", null, b.label);
      opt.value = b.key;
      opt.selected = b.key === changeBg;
      bgPick.appendChild(opt);
    }
    bgPick.onchange = () => { changeBg = bgPick.value; };
    const miniGamePick = el("select", "music-pick"), miniOppPick = el("select", "music-pick");
    for (const [k, label] of MINI_GAMES) { const o = el("option", null, label); o.value = k; miniGamePick.appendChild(o); }
    for (const [k, label] of MINI_OPPS) { const o = el("option", null, label); o.value = k; miniOppPick.appendChild(o); }
    miniGamePick.onchange = () => { miniGame = miniGamePick.value; };
    miniOppPick.onchange = () => { miniOpp = miniOppPick.value; };
    const dialogInput = el("input");
    dialogInput.type = "text";
    dialogInput.maxLength = 200;
    dialogInput.placeholder = "What should it say?";
    dialogInput.style.flex = "1";
    // Tapping a Dialog that's already there puts its words in the box, and
    // typing changes them. Tapping anywhere else puts a new one down.
    let dialogAt = null; // the one being changed: { x, y, changed }
    const dialogHint = el("span", "hint");
    // its box is with the blocks, which can be a long way down the page, so
    // while you're changing one it's right under the level
    const dialogRow = el("div", "row tight dialog-row");
    dialogRow.hidden = true;
    // (the New area block uses it too, for the area's name)
    const wordsKind = () => (dialogAt ? dialogAt.kind : baseOf(sel));
    const putDialogBox = (where) => {
      const area = wordsKind() === NEW_AREA;
      dialogInput.maxLength = area ? window.BDAreas.MAX : 200;
      dialogInput.placeholder = area ? "What's this place called?" : "What should it say?";
      where.append(el("span", "hint", area ? "Area name:" : "Says:"), dialogInput, dialogHint);
    };
    const showDialogHint = () => {
      dialogHint.textContent = dialogAt ? "The one with the yellow frame. It saves as you type." : (wordsKind() === NEW_AREA
        ? "Tap the grid, then type. Players unlock it when they touch it. Tap one to change its name."
        : "Tap the grid, then type. Tap a Dialog to change its words.");
    };
    const editDialog = (x, y) => {
      const kind = baseOf(grid[y][x]);
      dialogText = dialogInput.value = String(notes[noteKey(x, y)] || WORDS[kind]);
      dialogAt = { x, y, kind, changed: false };
      showDialogHint();
      optRow.replaceChildren();
      dialogRow.replaceChildren();
      putDialogBox(dialogRow);
      dialogRow.hidden = false;
      render(); // (it gets a yellow frame)
      dialogInput.focus({ preventScroll: true });
      if (dialogText === WORDS[kind]) dialogInput.select();
    };
    const doneDialog = () => {
      if (!dialogAt) return;
      dialogAt = null;
      dialogText = dialogInput.value = ""; // its words don't go in the next new one
      showDialogHint();
      dialogRow.replaceChildren();
      dialogRow.hidden = true;
      if (WORDS[baseOf(sel)]) { optRow.replaceChildren(); putDialogBox(optRow); }
    };
    dialogInput.oninput = () => {
      dialogText = dialogInput.value;
      if (!dialogAt) return;
      const { x, y, kind, changed } = dialogAt;
      if (!grid[y] || baseOf(grid[y][x]) !== kind) { doneDialog(); return; }
      if (!changed) { // one undo step for the whole change
        const at = dialogAt;
        dialogAt = null; // (so the undo step doesn't end the change)
        pushUndo();
        dialogAt = { ...at, changed: true };
      }
      notes[noteKey(x, y)] = dialogText.trim() || WORDS[kind];
      autosave();
      render();
    };
    const signInput = el("input");
    signInput.type = "text";
    signInput.maxLength = window.BDSigns.MAX;
    signInput.placeholder = "What should the sign say?";
    signInput.style.flex = "1";
    signInput.oninput = () => { signText = signInput.value; };
    const signDirPick = el("select", "music-pick");
    for (const [k, label] of window.BDSigns.ARROWS) { const o = el("option", null, label); o.value = k; signDirPick.appendChild(o); }
    signDirPick.onchange = () => { signDir = signDirPick.value; };
    const facePick = el("select", "music-pick");
    for (const [k, label] of window.BDPistons.DIRS) { const o = el("option", null, label); o.value = k; facePick.appendChild(o); }
    facePick.onchange = () => { faceDir = facePick.value; };
    const darkPick = el("select", "music-pick");
    for (const [k, label] of [["1", "🌘 Dim"], ["2", "🌑 Dark"], ["3", "⬛ Deep dark"]]) { const o = el("option", null, label); o.value = k; darkPick.appendChild(o); }
    darkPick.onchange = () => { darkness = darkPick.value; };
    let showFloor = () => {}; // the picked block's picture on the Fill floor button
    const showOpts = () => {
      showFloor();
      if (dialogAt) { doneDialog(); render(); }
      showFights();
      optRow.innerHTML = "";
      const kind = baseOf(sel);
      if (kind === "C") {
        optRow.style.display = "";
        optRow.append(el("span", "hint", "Save point for:"));
        for (const [k, bit, colour] of SAVE_MODES) {
          const b = el("button", "small" + (saveFor & bit ? " green" : ""));
          const dot = el("span", "save-dot");
          dot.style.background = colour;
          b.append(dot, MODES[k].name);
          b.onclick = () => {
            if (saveFor === bit) { toast("Pick at least one mode"); return; }
            saveFor ^= bit;
            showOpts();
          };
          optRow.append(b);
        }
        optRow.append(el("span", "hint", "Pick, then tap the grid. Tap one again to change it."));
        return;
      }
      if (kind === SCULK_SENSOR) {
        optRow.style.display = "";
        darkPick.value = darkness;
        optRow.append(el("span", "hint", "How dark:"), darkPick,
          el("span", "hint", "Pick, then tap the grid. Tap one again to change it."));
        return;
      }
      if (kind === PISTON || kind === RED_ENERGY) {
        optRow.style.display = "";
        facePick.value = faceDir;
        optRow.append(el("span", "hint", kind === PISTON ? "Pushes:" : "Front faces:"), facePick,
          el("span", "hint", "Pick, then tap the grid. Tap one again to turn it."));
        return;
      }
      optRow.style.display = kind === "O" || kind === LAG || WORDS[kind] || kind === UP_LIFT_SHORT || isBgChange(kind) ? "" : "none";
      if (kind === MINIGAME) {
        optRow.style.display = "";
        optRow.append(el("span", "hint", "Game:"), miniGamePick, el("span", "hint", "against"), miniOppPick,
          el("span", "hint", "Pick, then tap the grid."));
      }
      if (kind === SIGN) {
        optRow.style.display = "";
        optRow.append(el("span", "hint", "Says:"), signInput, signDirPick,
          el("span", "hint", "Type, pick, then tap the grid. Tap one again to change it."));
      }
      if (isBgChange(kind)) {
        optRow.append(el("span", "hint", kind === BG_DOWN ? "From here down, the background is" : "Changes the background to"), bgPick,
          el("span", "hint", "Pick, then tap the grid. Tap one again to change it."));
      }
      if (kind === UP_LIFT_SHORT) {
        optRow.append(el("span", "hint", "Goes up"), upInput,
          el("span", "hint", "blocks. Set this, then tap the grid. Tap one again to change it."));
      }
      if (kind === "O") {
        optRow.append(el("span", "hint", "Stop for"), stopInput,
          el("span", "hint", "seconds. Set this, then tap the grid. Tap a Stop block again to change it."));
      } else if (kind === LAG) {
        optRow.append(el("span", "hint", "The game lags for"), lagInput,
          el("span", "hint", "seconds. Set this, then tap the grid. Tap a Lag block again to change it."));
      } else if (WORDS[kind]) {
        putDialogBox(optRow);
        showDialogHint();
      }
    };
    showOpts();
    palPanel.appendChild(optRow);

    // show only the blocks that make sense for what's being edited
    const refreshPalette = () => {
      const hide = hiddenNow();
      showFights();
      for (const [ch, item] of Object.entries(palItems)) item.style.display = hide.includes(ch) || (ch.length === 1 && hide.includes(baseOf(ch))) ? "none" : "";
      showPacks();
      if (hide.includes(baseOf(sel)) || (palItems[sel] && palItems[sel].classList.contains("pack-hide"))) palItems.g.onclick();
      else showTray();
      const kind = kindOf(editing);
      editHint.textContent = kind === "arena"
        ? "This is where the boss fight happens (reached through a Boss portal). The faded boss shows where it stands. " +
          "Boss platforms only appear during CLIMB UP; everything else is always there. " +
          "The Background buttons above now change the arena's background, not the level's."
        : editing === "back"
          ? "🖼 Background is on: blocks you place now go BEHIND the level, darker, and you run right past them. " +
            "Your level shows faded on top. Click 🖼 Background again to go back."
        : editing === "front"
          ? "🌿 Foreground is on: blocks you place now go IN FRONT of the level, and they HIDE you when you run behind them. They're just for looks, " +
            "so you can't stand on them. Your level shows faded underneath. Click 🌿 Foreground again to go back."
        : editing === "vac"
          ? "🌀 Inside the giant vacuum: what you see when it sucks you in and you spam Space to get out. " +
            "Put 🌀 Fan blocks where the fans spin, and any blocks you like as junk in there. Just for looks: you don't walk in here."
        : editing === "tiny"
          ? "🧪 This is the potion's room, copied from your level. When you drink the potion you stay right where you are, but TINY: " +
            "each pixel of a block is one square, and you're 1 pixel tall. Use ⛏ Carving pen to carve tunnels " +
            "and gaps through the blocks (that's the only way through!) and hide 💎 tiny diamonds. Put a Grow potion where " +
            "you want to get big again (without one, it's at the far end). Changed the level? 📍 Copy the real room makes this match again."
        : editing === "sift"
          ? "🌸 This is the Sift: where a 🌑 Deep Dark portal takes you. Put the Start where you arrive and a Sift portal " +
            "for the way home (it brings you back just past the Deep Dark portal). Souls float around: if one touches a mob, the mob gets corrupted."
        : editing === "box"
          ? "📦 This is inside a Box: where you go when you land on one. Put the Start where you land, and build a way " +
            "up: getting out of the TOP takes you back to the level. One screen wide, and you can move both ways in here."
        : editing === "mini"
          ? "🕹️ This is where a Mini game block sends you. Put the Start where you begin; player 2 (or the computer) " +
            "starts at the faded spot on the other side. One screen wide. (☄️ Meteor dodge doesn't use it: that one's out in empty space, flying.)"
        : kind === "plains"
          ? "🌾 This is where a Zombie trap sends you. The faded portal shows where the zombie drops in; " +
            "put the Start where you want to land. The plains are always one screen, with the Overworld sky."
        : kind === "crash"
          ? "This is where a Fake crash block sends you. The faded Galactic Monstrosity shows where it floats " +
            "(up and down); put End portals in front of it as the way out. " +
            "The Background buttons above now change this arena's background."
          : "";
    };
    refreshPalette();
    root.appendChild(palPanel);

    // canvas
    const gridPanel = el("div", "panel");
    const wrap = el("div", "grid-wrap");
    const canvas = el("canvas");
    canvas.id = "editor-canvas";
    canvas.className = "draw-mode";
    const ctx = canvas.getContext("2d");
    wrap.appendChild(canvas);
    gridPanel.append(wrap, dialogRow);
    // rune mode here too: C O O L C A T, typed anywhere but a text box.
    // While it's on, the Dialog block's words come out in runes.
    const runeMode = makeRuneMode();
    gridPanel.appendChild(runeMode.line);
    const onRuneKey = (e) => {
      if (!runeMode.line.isConnected) { window.removeEventListener("keydown", onRuneKey); return; } // left the Level Maker
      const t = e.target;
      if (e.repeat || e.ctrlKey || e.metaKey || e.altKey) return;
      if (t === dialogInput && runeMode.isOn()) { typeRuneInto(dialogInput, e); return; } // the Dialog block's words, in runes
      if (t && (t.tagName === "INPUT" || t.tagName === "TEXTAREA" || t.tagName === "SELECT" || t.isContentEditable)) return;
      runeMode.type(e.key);
    };
    window.addEventListener("keydown", onRuneKey);

    // tools under the canvas
    const tools = el("div", "row tight");
    tools.style.marginTop = "8px";

    // Draw lights up like the other tools: green means it's the one you're
    // using. Press it while it's green to turn it off; with nothing green,
    // dragging moves along the level.
    const drawBtn = el("button", "small", "✏ Draw");
    drawBtn.title = "Draw with your block; press again to turn it off, then drag to move along the level";
    const setMode = (m) => {
      mode = m;
      canvas.classList.toggle("draw-mode", m === "draw");
    };
    const drawing = () => mode === "draw" && sel !== ERASER && !filling && !linking && !picking && !(crackOn && editing === "tiny");
    const showDraw = () => {
      drawBtn.classList.toggle("green", drawing());
      drawBtn.setAttribute("aria-pressed", drawing() ? "true" : "false");
    };
    drawBtn.onclick = () => {
      if (drawing()) { setMode("pan"); toast("✋ Drawing is off: drag to move along the level"); return; }
      setMode("draw");
      filling = false;
      fillBtn.classList.remove("green");
      if (linking) { linking = false; linkSel = null; linkBtn.classList.remove("green"); render(); }
      if (crackOn) setCrack(false);
      stopPicking();
      if (sel === ERASER) eraseBtn.onclick(); // back to the block you had
    };

    // Link tool: tap an Auto teleport (it glows), then another, to link the
    // two: each sends you to the other. Tap a glowing one again to unlink it.
    let linking = false, linkSel = null;
    const linkBtn = el("button", "small", "🔗 Link");
    linkBtn.title = "Link two Auto teleports together";
    linkBtn.onclick = () => {
      if (justLooks()) { toast("Background and foreground teleports are just for looks"); return; }
      linking = !linking;
      linkSel = null;
      linkBtn.classList.toggle("green", linking);
      if (linking) { filling = false; fillBtn.classList.remove("green"); stopPicking(); toast("🔗 Tap a teleport, then another to link them"); }
      render();
    };
    const unlink = (k) => {
      const partner = notes[k];
      delete notes[k];
      if (partner && notes[partner] === k) delete notes[partner];
    };
    const linkTap = (cx, cy) => {
      if (baseOf((grid[cy] || [])[cx]) !== TELEPORT) { toast("🔗 Tap an Auto teleport"); return; }
      const k = noteKey(cx, cy);
      if (!linkSel) { linkSel = k; render(); return; }
      pushUndo();
      if (linkSel === k) {
        const had = notes[k];
        unlink(k);
        linkSel = null;
        if (had) toast("Unlinked");
      } else {
        unlink(linkSel);
        unlink(k);
        notes[linkSel] = k;
        notes[k] = linkSel;
        linkSel = null;
        toast("🔗 Linked!");
      }
      autosave();
      render();
    };

    // Bucket fill: a tap fills every connected square that matches the one tapped.
    let filling = false;
    const fillBtn = el("button", "small", "🪣 Fill");
    fillBtn.title = "Tap the level to fill an area with the selected block";
    fillBtn.onclick = () => {
      filling = !filling;
      fillBtn.classList.toggle("green", filling);
      if (filling && linking) { linking = false; linkSel = null; linkBtn.classList.remove("green"); render(); }
      if (filling) { stopPicking(); toast("🪣 Fill is on: tap an area to fill it"); }
    };

    // Eyedropper: tap a block on the level and it becomes the block you draw with.
    let picking = false;
    const pickBtn = el("button", "small", "💧 Pick");
    pickBtn.title = "Tap a block on the level to draw with that block";
    const stopPicking = () => { picking = false; pickBtn.classList.remove("green"); showErase(); };
    pickBtn.onclick = () => {
      picking = !picking;
      pickBtn.classList.toggle("green", picking);
      showErase();
      if (!picking) return;
      filling = false;
      fillBtn.classList.remove("green");
      if (linking) { linking = false; linkSel = null; linkBtn.classList.remove("green"); render(); }
      toast("💧 Tap a block on the level to pick it");
    };
    const pickFrom = (cx, cy) => {
      stopPicking();
      const ch = (grid[cy] || [])[cx];
      if (ch === undefined) return;
      const item = ch === AIR ? palItems[ERASER] : palItems[ch] || palItems[baseOf(ch)];
      if (!item) { toast("Can't pick that one; find it in the blocks list"); return; }
      item.click();
      const lbl = item.querySelector(".lbl");
      toast("💧 Picked " + (lbl ? lbl.textContent : "it"));
      if (WORDS[baseOf(ch)] && !justLooks()) editDialog(cx, cy);
    };

    // Erase: switch to the eraser, and tap again to go back to the block you had
    let beforeErase = null;
    const eraseBtn = el("button", "small", "🧽 Erase");
    eraseBtn.title = "Draw with the eraser; tap again to go back to your block";
    // while Pick is on, your next tap picks instead of erasing, so only Pick lights up
    const showErase = () => { eraseBtn.classList.toggle("green", mode === "draw" && sel === ERASER && !picking); showDraw(); };
    eraseBtn.onclick = () => {
      if (mode !== "draw" && sel === ERASER) { setMode("draw"); showErase(); return; } // it was off, so on again
      if (picking) { stopPicking(); if (sel === ERASER) return; }
      if (sel !== ERASER) { beforeErase = sel; palItems[ERASER].click(); }
      else if (beforeErase && palItems[beforeErase]) palItems[beforeErase].click();
      else palItems.g.click();
      showErase();
    };
    // picking a block means you want to draw with it
    palPanel.addEventListener("click", (e) => {
      if (e.target.closest(".pal-item")) setMode("draw");
      setTimeout(showErase, 0);
    });
    // and so does any other tool that you tap the level with
    tools.addEventListener("click", (e) => {
      if ([fillBtn, linkBtn, pickBtn, eraseBtn, crackBtn].includes(e.target.closest("button"))) setMode("draw");
      showErase();
    });
    const canFill = (want) => {
      // only one allowed, more than one square big, or linked in pairs
      if (baseOf(want) !== "P" && !isDoor(want) && ![MINIGAME, TELEPORT].includes(baseOf(want))) return true;
      toast("Fill can't do that block; place it by hand");
      return false;
    };
    // Fills these squares with the picked block, each with the setting you picked
    const fillCells = (cells, want) => {
      const kind = baseOf(want), setting = settingFor(kind);
      let fight = 0;
      if (FIGHT_BLOCKS.includes(kind) && editing === "level") { // all one doorway, so all one fight
        fight = fightPick || freeFight(kind, cells);
        if (fight > MAX_FIGHTS) { toast(`A level can have up to ${MAX_FIGHTS} of these boss fights`); return; }
      }
      pushUndo();
      for (const [x, y] of cells) {
        // no halves of a Mini game left behind
        if (baseOf(grid[y][x]) === MINIGAME) for (const [gx, gy] of miniGroup(grid, x, y)) { grid[gy][gx] = AIR; delete notes[noteKey(gx, gy)]; }
        grid[y][x] = want;
        if (want === AIR) continue; // (its setting stays behind, as with the eraser)
        delete notes[noteKey(x, y)];
        if (setting !== undefined) notes[noteKey(x, y)] = setting;
        else if (fight > 1) notes[noteKey(x, y)] = fight;
      }
      autosave();
      render();
    };
    const fillFrom = (cx, cy) => {
      if (cy < 0 || cy >= grid.length || cx < 0 || cx >= grid[0].length) return;
      const want = sel === ERASER ? AIR : sel;
      if (!canFill(want)) return;
      const target = grid[cy][cx];
      if (target === want && settingFor(baseOf(want)) === undefined) return;
      const stack = [[cx, cy]], cells = [], seen = new Set();
      while (stack.length) {
        const [x, y] = stack.pop();
        if (y < 0 || y >= grid.length || x < 0 || x >= grid[0].length || grid[y][x] !== target || seen.has(noteKey(x, y))) continue;
        seen.add(noteKey(x, y));
        cells.push([x, y]);
        stack.push([x + 1, y], [x - 1, y], [x, y + 1], [x, y - 1]);
      }
      fillCells(cells, want);
    };

    const undoBtn = el("button", "small", "↶ Undo");
    undoBtn.onclick = () => {
      if (!hist.undo.length) { toast("Nothing to undo"); return; }
      doneDialog();
      stepBack(hist.undo, hist.redo, "Undid");
    };
    const redoBtn = el("button", "small", "↷ Redo");
    redoBtn.title = "Put back what you just undid";
    redoBtn.onclick = () => {
      if (!hist.redo.length) { toast("Nothing to redo"); return; }
      doneDialog();
      stepBack(hist.redo, hist.undo, "Redid");
    };
    // swap what's here with the last step in one pile; what was here goes on the other
    const stepBack = (from, to, did) => {
      const step = from.pop();
      // it was in another part of the level: go there, to see it change
      const moved = step.where !== editing;
      if (moved) {
        setEditing(step.where);
        const place = placeOf(step.where);
        toast(`${did} a change in ${place ? `${place.emoji} ${place.name}` : { level: "the level", back: "the background", front: "the foreground" }[step.where]}`);
      }
      to.push(snapNow());
      setNotes(notesHere(), step.notes);
      if (step.tiny) {
        for (const [now, was] of [[tinyCracks, step.tiny.cracks], [tinyMinis, step.tiny.minis]]) {
          for (const k of Object.keys(now)) delete now[k];
          Object.assign(now, was);
        }
        tinyGems = step.tiny.gems;
      }
      const old = grid;
      grid = asGrid(step.rows);
      const sized = old.length !== grid.length || old[0].length !== grid[0].length;
      // the level changed size: the other layers go back too, so they stay lined up
      if (sized && step.others) for (const [k, rows] of Object.entries(step.others)) parked[k] = asGrid(rows);
      autosave();
      render();
      if (crackAt) drawCrack();
      if (moved && !sized) {
        const x = grid[0].findIndex((_, i) => grid.some((r, y) => r[i] !== old[y][i]));
        if (x >= 0) wrap.scrollLeft = x * TS - wrap.clientWidth / 2;
      }
    };

    const leftBtn = el("button", "small", "◀");
    leftBtn.onclick = () => { wrap.scrollLeft -= TS * 8; };
    const rightBtn = el("button", "small", "▶");
    rightBtn.onclick = () => { wrap.scrollLeft += TS * 8; };

    // Fill floor fills the bottom row with the block you've picked (his idea),
    // and shows it, so you know what you'll get. With Erase it takes the floor away.
    const floorBtn = el("button", "small", "Fill floor ");
    const floorPic = el("canvas");
    floorPic.width = floorPic.height = 32;
    floorPic.style.cssText = "width:36px;height:36px;margin:-6px 0 -6px 4px;vertical-align:middle;image-rendering:pixelated";
    floorBtn.appendChild(floorPic);
    showFloor = () => {
      const cx = floorPic.getContext("2d");
      cx.clearRect(0, 0, 32, 32);
      if (sel === ERASER) drawEraser(cx, 0, 0, 32); else drawPicked(cx, sel);
      floorBtn.title = sel === ERASER ? "Take the whole floor away" : "Fill the whole floor with the block you picked";
    };
    showFloor();
    floorBtn.onclick = () => {
      const want = sel === ERASER ? AIR : sel;
      if (!canFill(want)) return;
      fillCells(grid[0].map((_, x) => [x, grid.length - 1]), want);
    };

    const shorterBtn = el("button", "small", "− Shorter");
    shorterBtn.onclick = () => setWidth(grid[0].length - 10);
    const longerBtn = el("button", "small", "+ Longer");
    longerBtn.onclick = () => setWidth(grid[0].length + 10);

    // Taller levels grow (or shrink) at the top, so the floor stays where it is.
    const lowerBtn = el("button", "small", "− Lower");
    lowerBtn.onclick = () => setHeight(grid.length - 4);
    const higherBtn = el("button", "small", "+ Higher");
    higherBtn.onclick = () => setHeight(grid.length + 4);
    // ...and Deeper adds room underneath, to dig down into
    const deeperBtn = el("button", "small", "+ Deeper");
    deeperBtn.onclick = () => setHeight(grid.length + 4, true);

    const clearBtn = el("button", "danger small", "Clear all");
    clearBtn.onclick = () => {
      if (!confirm("Erase the whole level?")) return;
      pushUndo();
      const w = grid[0].length;
      grid = Array.from({ length: grid.length }, () => Array(w).fill(AIR));
      grid[grid.length - 2][2] = "P";
      autosave();
      render();
    };

    const lenLabel = el("span", "hint");

    // ⛏ Carving pen, only in the Tiny arena tab: tap a block and it
    // opens big under the level, 16 by 16 pixels, to carve tunnels and
    // cracks in (the only way through when you're tiny) and hide tiny diamonds.
    let crackOn = false, crackAt = null, crackTool = "carve";
    const crackBtn = el("button", "small", "⛏ Carving pen");
    crackBtn.title = "Tap a block in the Tiny arena to carve tunnels and gaps in it";
    crackBtn.style.display = "none";
    const crackPanel = el("div", "panel");
    crackPanel.style.cssText = "display:none;margin-top:8px";
    const crackTitle = el("div", "hint", "");
    const ZOOM = 20; // screen pixels for each of the block's pixels
    const crackCanvas = el("canvas");
    crackCanvas.width = crackCanvas.height = 16 * ZOOM;
    crackCanvas.style.cssText = "touch-action:none;cursor:crosshair;image-rendering:pixelated;max-width:100%";
    const crackCtx = crackCanvas.getContext("2d");
    const toolRow = el("div", "row tight");
    toolRow.style.marginTop = "6px";
    const toolBtns = {};
    for (const [k, label] of [["carve", "⛏ Carve"], ["fill", "🩹 Fill back"], ["gem", "💎 Tiny diamond"], ["mini", "🧱 Mini block or mob"]]) {
      const b = el("button", "small" + (k === crackTool ? " green" : ""), label);
      b.onclick = () => {
        crackTool = k;
        for (const [kk, bb] of Object.entries(toolBtns)) bb.classList.toggle("green", kk === k);
        if (k === "mini") toast("🧱 Pick a block or a mob in the Blocks list, then tap pixels to put tiny ones there");
      };
      toolBtns[k] = b;
      toolRow.appendChild(b);
    }
    const crackDone = el("button", "small", "✓ Done");
    crackDone.onclick = () => { crackAt = null; crackPanel.style.display = "none"; };
    toolRow.appendChild(crackDone);
    crackPanel.append(crackTitle, crackCanvas, toolRow);
    const setCrack = (on) => {
      crackOn = on;
      crackBtn.classList.toggle("green", on);
      if (!on) { crackAt = null; crackPanel.style.display = "none"; }
      else {
        filling = false; fillBtn.classList.remove("green"); stopPicking();
        toast("⛏ Carving pen: tap a block in the Tiny arena to open it up big");
      }
    };
    crackBtn.onclick = () => setCrack(!crackOn);
    // 📍 the potion's room again, after the level (or the Tiny arena) has changed
    const roomBtn = el("button", "small", "📍 Copy the real room");
    roomBtn.title = "Make the Tiny arena match the part of the level where the potion is";
    roomBtn.style.display = "none";
    roomBtn.onclick = () => {
      const pot = firstPotion(levelG());
      if (!pot) { toast("Put a Mysterious potion in the level first"); return; }
      if (!confirm("Copy the potion's room from your level? It replaces the blocks here. Your Grow potion, carving, mini blocks and tiny diamonds stay where they are.")) return;
      pushUndo();
      const old = grid;
      grid = tinyCopy(levelG(), pot).map((r, y) => r.map((ch, x) => (old[y] && old[y][x] === GROW_POTION ? GROW_POTION : ch)));
      autosave();
      render();
      if (crackAt) drawCrack();
      toast("📍 Now it's the same room. You start right where you drink the potion");
    };
    // Blocks that work as mini blocks: ones that just sit there (building
    // blocks, decorations, items, and spikes and the like you touch) and
    // mobs, not machines, shooters, portals or the potion itself
    const MINI_DANGER = ["t", "T", "h", "A", "L", HARM_VOID, COBWEB, MAGMA, CACTUS, ICE_CRYSTAL, BRITTLE_ICE];
    const miniOk = (ch) => {
      if (!ch || ch === ERASER || ch === MINE || baseOf(ch) === POTION) return false;
      const k = kindOf(ch.length === 1 && isMine(ch) ? baseOf(ch) : ch);
      return k === "building" || k === "decor" || k === "items" || ch === "m" || ch === CAT_BED || MINI_DANGER.includes(baseOf(ch)) || MINI_MOBS.includes(baseOf(ch));
    };
    // a block's picture as pixels (null if it can't be read: then it's shown grey)
    const blockPixels = (ch) => { try { const p = Art.getPixels(ch); return p && p.w === 16 && p.h === 16 ? p : null; } catch (e) { return null; } };
    // what's on a square: the top half of a door is on the square above it
    const squarePixels = (bx, by) => {
      const tall = (y) => grid[y] && isTall(grid[y][bx]);
      const top = grid[by][bx] === AIR && tall(by + 1);
      if (!top && !tall(by)) return grid[by][bx] === AIR ? { px: [] } : blockPixels(grid[by][bx]);
      try {
        const p = Art.getPixels(grid[top ? by + 1 : by][bx]);
        return { px: Array.from({ length: 256 }, (_, i) =>
          p.px[Math.floor(((i >> 4) + (top ? 0 : 16) + 0.5) * p.h / 32) * p.w + Math.floor(((i & 15) + 0.5) * p.w / 16)]) };
      } catch (e) { return null; }
    };
    // a block's crack mask as 16 rows of 16 bits
    const maskRows = (k) => {
      const m = tinyCracks[k] || "0".repeat(64);
      return Array.from({ length: 16 }, (_, r) => parseInt(m.substr(r * 4, 4), 16));
    };
    const setMask = (k, rows) => {
      const m = rows.map((v) => v.toString(16).padStart(4, "0")).join("");
      if (/^0+$/.test(m)) delete tinyCracks[k]; else tinyCracks[k] = m;
    };
    const drawCrack = () => {
      if (!crackAt) return;
      const { x: bx, y: by } = crackAt;
      const ch = grid[by][bx];
      const px = squarePixels(bx, by);
      const rows = maskRows(bx + "," + by);
      crackCtx.clearRect(0, 0, crackCanvas.width, crackCanvas.height);
      crackCtx.fillStyle = "#1a1a24";
      crackCtx.fillRect(0, 0, crackCanvas.width, crackCanvas.height);
      for (let y = 0; y < 16; y++) {
        for (let x = 0; x < 16; x++) {
          const c = px ? px.px[y * 16 + x] : "#7a7a86";
          if (!c && ch === AIR && (x + y) % 2) { crackCtx.fillStyle = "#22222e"; crackCtx.fillRect(x * ZOOM, y * ZOOM, ZOOM, ZOOM); } // empty: a checkerboard
          const cut = (rows[y] >> (15 - x)) & 1;
          if (c) {
            crackCtx.fillStyle = c;
            crackCtx.fillRect(x * ZOOM, y * ZOOM, ZOOM, ZOOM);
          }
          if (cut) { // carved: shown dark, with a light edge so it stands out
            crackCtx.fillStyle = "rgba(10, 8, 20, 0.82)";
            crackCtx.fillRect(x * ZOOM, y * ZOOM, ZOOM, ZOOM);
          }
          if (tinyGems.includes((bx * 16 + x) + "," + (by * 16 + y))) drawTile(crackCtx, "d", x * ZOOM, y * ZOOM, ZOOM, 0, false);
          const mini = tinyMinis[(bx * 16 + x) + "," + (by * 16 + y)];
          if (mini) drawTile(crackCtx, mini, x * ZOOM, y * ZOOM, ZOOM, 0, false);
        }
      }
      crackCtx.strokeStyle = "rgba(255, 255, 255, 0.12)";
      crackCtx.lineWidth = 1;
      for (let i = 1; i < 16; i++) {
        crackCtx.beginPath(); crackCtx.moveTo(i * ZOOM + 0.5, 0); crackCtx.lineTo(i * ZOOM + 0.5, 16 * ZOOM); crackCtx.stroke();
        crackCtx.beginPath(); crackCtx.moveTo(0, i * ZOOM + 0.5); crackCtx.lineTo(16 * ZOOM, i * ZOOM + 0.5); crackCtx.stroke();
      }
    };
    const openCrack = (bx, by) => {
      const ch = (grid[by] || [])[bx];
      if (ch === undefined) return;
      crackAt = { x: bx, y: by };
      crackTitle.textContent = ch === AIR
        ? "⛏ Empty space — put 🧱 mini blocks or mobs (and 💎 tiny diamonds) here, like little platforms in the air."
        : `⛏ ${(TILES[baseOf(ch)] || {}).name || "Block"} — tap or drag pixels. Carved pixels are tunnels you can go through when you're tiny.`;
      crackPanel.style.display = "";
      drawCrack();
      crackPanel.scrollIntoView?.({ block: "nearest", behavior: "smooth" });
    };
    let endCrack = () => {};
    const crackPixel = ({ x, y }) => {
      if (!crackAt || x < 0 || y < 0 || x > 15 || y > 15) return;
      const k = crackAt.x + "," + crackAt.y;
      const rows = maskRows(k);
      const bit = 1 << (15 - x);
      const gem = (crackAt.x * 16 + x) + "," + (crackAt.y * 16 + y);
      if (crackTool === "mini") {
        if (!miniOk(sel)) { toast("That block can't be mini. Try a building block, an item, a spike, or a mob"); endCrack(); return; }
        if (tinyMinis[gem] === sel) return;
        tinyMinis[gem] = sel;
        saveSoon();
        return;
      }
      if (crackTool === "carve") rows[y] |= bit;
      else if (crackTool === "fill") { rows[y] &= ~bit; tinyGems = tinyGems.filter((g) => g !== gem); delete tinyMinis[gem]; }
      else if (!tinyGems.includes(gem)) {
        // a tiny diamond needs room: in a carved pixel, or a see-through one
        const px = squarePixels(crackAt.x, crackAt.y);
        const open = (rows[y] & bit) || (px && px.px && !px.px[y * 16 + x]);
        if (!open) { toast("Carve a space first, then put the tiny diamond in it"); return; }
        tinyGems = tinyGems.concat(gem);
      }
      setMask(k, rows);
      saveSoon();
    };
    endCrack = strokes(crackCanvas, {
      cellAt: (e) => {
        const r = crackCanvas.getBoundingClientRect();
        return { x: Math.floor(((e.clientX - r.left) / r.width) * 16), y: Math.floor(((e.clientY - r.top) / r.height) * 16) };
      },
      start: (c, e) => { e.preventDefault(); pushUndo(); return true; }, // one step for the whole drag
      draw: (cells) => {
        for (const c of cells) crackPixel(c);
        drawCrack();
        render();
        if (crackTool === "gem") endCrack(); // (one at a time)
      },
      end: () => saveNow(),
    });

    showErase();
    tools.append(drawBtn, crackBtn, roomBtn, fillBtn, linkBtn, pickBtn, eraseBtn, undoBtn, redoBtn, leftBtn, rightBtn, floorBtn,
      shorterBtn, longerBtn, lowerBtn, higherBtn, deeperBtn, clearBtn, lenLabel);
    gridPanel.appendChild(tools);
    gridPanel.appendChild(fightRow);
    gridPanel.appendChild(crackPanel);
    gridPanel.appendChild(
      el("p", "hint",
        "Tap or drag on the grid to place the selected block. " +
        "Turn <b>✏ Draw</b> off if you want to drag along the level instead of drawing. " +
        "Every level needs a <b>Start</b> block and an <b>End</b> portal.")
    );
    root.appendChild(gridPanel);
    // the layout he picked: Default, Side by side or Hotbar (blockdash-layouts.js)
    window.BDLayouts.apply({ root, header, namePanel, nameRow, savedLabel,
      settingsRows: [emojiRow, bgRow, heroRow, musicRow, editRow], palPanel, gridPanel, palItems,
      reopen: () => showEditor((sid && savedLevel(sid)) || existing, sid) });
    // 🎨 New / paint starts a new block; coming back picks the block you painted
    window.BDNewBlock.editor({ palItems, newBlockItem: palItems[NEW_BLOCK], getSel: () => sel, toStudio, toast,
      kindOf: (k) => kindOf(k), isCat: (k) => inCat(k, "cats") });

    // the settings a change here can touch: this place's own, or the level's if
    // it's a decoration layer (making that taller moves the level too)
    const notesHere = () => (justLooks() ? noteSets.level : notes);
    // one step remembers the blocks and their settings together
    const snapNow = () => {
      const snap = { where: editing, rows: gridToRows(grid) }; // (as text: it takes much less room)
      if (LAYERS.includes(editing)) snap.others = Object.fromEntries(LAYERS.filter((k) => k !== editing).map((k) => [k, gridToRows(parked[k])]));
      snap.notes = { ...notesHere() };
      if (editing === "tiny") snap.tiny = { cracks: { ...tinyCracks }, minis: { ...tinyMinis }, gems: tinyGems }; // and its carving
      return snap;
    };
    const asGrid = (rows) => rows.map((r) => r.split(""));
    const pushUndo = () => {
      doneDialog();
      addStep(hist, snapNow());
    };

    const setWidth = (w) => {
      const place = placeOf(editing);
      if (place && !place.long) { toast("This is always one screen wide"); return; }
      w = clamp(w, place ? ARENA_W : 20, 400);
      if (w === grid[0].length) return;
      pushUndo();
      grid = resizeGrid(grid, w);
      autosave();
      render();
    };

    const setNotes = (set, n) => {
      for (const k of Object.keys(set)) delete set[k];
      Object.assign(set, n);
    };

    // below: grow at the bottom (Deeper) instead of the top; nothing moves then
    const setHeight = (h, below) => {
      // the level, its background layer and the Sift can be taller; the arenas can't
      // (the Sift is a dimension, not an arena: his word for it)
      const sift = editing === "sift";
      if (placeOf(editing) && !placeOf(editing).tall) { toast("Arenas are always one screen tall"); return; }
      h = clamp(h, H, MAX_H);
      const add = h - grid.length;
      const what = sift ? "The Sift" : "Levels";
      if (!add) { toast(h === H ? `${what} can't be lower than one screen` : `${what} can be up to ${MAX_H} tall`); return; }
      if (below && add > 0) {
        pushUndo();
        const more = (g) => [...g, ...Array.from({ length: add }, () => Array(g[0].length).fill(AIR))];
        grid = more(grid);
        // the other layers grow underneath too, so they stay lined up (not for the Sift: it has none)
        if (!sift) {
          for (const k of LAYERS) if (k !== editing) parked[k] = more(parked[k]);
        }
        autosave();
        render();
        return;
      }
      if (add < 0 && grid.slice(0, -add).some((r) => r.some((ch) => ch !== AIR))) {
        if (!confirm("The top rows have blocks in them. Remove them anyway?")) return;
      }
      pushUndo();
      const w = grid[0].length;
      const set = notesHere(), was = sift ? grid : levelG(); // the settings, and the blocks they're for, before it moves
      grid = add > 0
        ? [...Array.from({ length: add }, () => Array(w).fill(AIR)), ...grid]
        : grid.slice(-add);
      // notes are keyed by square, and every square just moved down (or up)
      const moved = {};
      for (const [k, v] of Object.entries(set)) {
        const [x, y] = k.split(",").map(Number);
        if (y + add < 0) continue;
        // a teleport's link points at a square too, which has moved as well
        const link = typeof v === "string" && /^\d+,\d+$/.test(v) && !!was[y] && baseOf(was[y][x]) === TELEPORT;
        const [lx, ly] = link ? v.split(",").map(Number) : [];
        moved[noteKey(x, y + add)] = link ? noteKey(lx, ly + add) : v;
      }
      setNotes(set, moved);
      autosave();
      render();
    };

    // the setting a new block of this kind gets: what's picked beside the blocks now
    const settingFor = (kind) => {
      if (justLooks()) return undefined;
      return kind === "O" ? stopSecs : kind === LAG ? lagSecs : WORDS[kind] ? (dialogText.trim() || WORDS[kind]) : kind === UP_LIFT_SHORT ? upBlocks : isBgChange(kind) ? changeBg : kind === MINIGAME ? miniGame + ":" + miniOpp : kind === SIGN ? window.BDSigns.make(signDir, signText) : kind === PISTON || kind === RED_ENERGY ? faceDir : kind === SCULK_SENSOR ? darkness : kind === "C" && editing === "level" ? saveFor : undefined;
    };
    // the lowest boss fight number no other block of its kind is using (cells: the squares being placed on)
    const freeFight = (kind, cells) => {
      const skip = new Set(cells.map(([x, y]) => noteKey(x, y))), taken = new Set();
      grid.forEach((row, y) => row.forEach((c, x) => { if (baseOf(c) === kind && !skip.has(noteKey(x, y))) taken.add(fightAt(notes, x, y)); }));
      let n = 1;
      while (taken.has(n)) n++;
      return n;
    };
    const setCell = (cx, cy) => {
      const w = grid[0].length;
      if (cx < 0 || cx >= w || cy < 0 || cy >= grid.length) return false;
      let ch = sel === ERASER ? AIR : sel;
      const cur = grid[cy][cx];
      // Hidden TNT and an item stack into one trapped square, in either order.
      if (ch === "h" && overOf(cur)) return false;
      if (ch === "h" && TRAP_OVER[cur]) ch = TRAP_OVER[cur];
      else if (TRAP_OVER[ch] && isHiddenTnt(cur)) ch = TRAP_OVER[ch];
      const kind = baseOf(ch);
      const want = settingFor(kind);
      if (WORDS[kind] && baseOf(cur) === kind) return false; // (dragged over one: its words stay)
      // re-tapping a Stop block with a new setting updates it
      const toFight = FIGHT_BLOCKS.includes(kind) && editing === "level" ? fightPick : 0;
      if (cur === ch && (toFight ? fightAt(notes, cx, cy) === toFight : want === undefined || notes[noteKey(cx, cy)] === want)) return false;
      if (want !== undefined) notes[noteKey(cx, cy)] = want;
      // a setting left by a block that was here isn't for this one (an erased
      // teleport put back finds its link again, though)
      else if (ch !== AIR && baseOf(cur) !== kind && kind !== TELEPORT) delete notes[noteKey(cx, cy)];
      // A new boss block gets its own fight: the lowest number no other one of
      // its kind is using (his rule: a second Boss portal is a second boss
      // fight). One that touches another of its kind joins that one's fight.
      if (FIGHT_BLOCKS.includes(kind) && (toFight || baseOf(cur) !== kind) && editing === "level") {
        let n = toFight;
        for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) {
          if ((dx || dy) && !n && grid[cy + dy] && grid[cy + dy][cx + dx] && baseOf(grid[cy + dy][cx + dx]) === kind) n = fightAt(notes, cx + dx, cy + dy);
        }
        if (!n) n = freeFight(kind, [[cx, cy]]);
        if (n > MAX_FIGHTS) { toast(`A level can have up to ${MAX_FIGHTS} of these boss fights`); return false; }
        if (n > 1) notes[noteKey(cx, cy)] = n;
        else delete notes[noteKey(cx, cy)];
      }
      if (kind === "P") {
        for (let y = 0; y < grid.length; y++) {
          for (let x = 0; x < w; x++) if (baseOf(grid[y][x]) === "P") grid[y][x] = AIR;
        }
      }
      if (kind === MINIGAME) {
        if (cx + 1 >= w || cy + 1 >= grid.length) { toast("A Mini game block is 2×2: leave room to the right and below"); return false; }
        for (const [dx, dy] of [[0, 0], [1, 0], [0, 1], [1, 1]]) {
          grid[cy + dy][cx + dx] = ch;
          if (want !== undefined) notes[noteKey(cx + dx, cy + dy)] = want;
        }
        saveSoon();
        window.BDUsage?.block(sid);
        return true;
      }
      if (baseOf(cur) === MINIGAME && ch !== cur) {
        for (const [gx, gy] of miniGroup(grid, cx, cy)) { grid[gy][gx] = AIR; delete notes[noteKey(gx, gy)]; }
      }
      grid[cy][cx] = ch;
      saveSoon();
      if (ch !== AIR) window.BDUsage?.block(sid);
      return true;
    };

    // pointer painting
    const cellFrom = (e) => {
      const rect = canvas.getBoundingClientRect();
      // Measure against the drawn size, not TS: the page may be scaled up on
      // big screens, so one block can cover more than TS screen pixels.
      return {
        x: Math.floor(((e.clientX - rect.left) / rect.width) * canvas.width / TS),
        y: Math.floor(((e.clientY - rect.top) / rect.height) * canvas.height / TS),
      };
    };

    // one press: false if it isn't the start of drawing blocks
    const startPaint = (c, e) => {
      if (mode !== "draw") {
        // a finger scrolls by itself; a mouse needs a hand
        if (e.pointerType === "mouse" && e.button === 0) {
          panFrom = { x: e.clientX, left: wrap.scrollLeft };
          canvas.setPointerCapture(e.pointerId);
        }
        return false;
      }
      e.preventDefault();
      if (filling) { fillFrom(c.x, c.y); return false; }
      if (linking) { linkTap(c.x, c.y); return false; }
      if (picking) { pickFrom(c.x, c.y); return false; }
      if (crackOn && editing === "tiny") { openCrack(c.x, c.y); return false; }
      if (WORDS[baseOf(sel)] && !justLooks() && grid[c.y] && baseOf(grid[c.y][c.x] || AIR) === baseOf(sel)) { editDialog(c.x, c.y); return false; }
      pushUndo();
      // a new Dialog (or New area) with no words typed yet: type them now
      if (WORDS[baseOf(sel)] && !justLooks() && !dialogText.trim()) {
        if (setCell(c.x, c.y)) { saveNow(); render(); }
        if (grid[c.y] && baseOf(grid[c.y][c.x] || AIR) === baseOf(sel)) { editDialog(c.x, c.y); return false; }
      }
      return true;
    };
    strokes(canvas, {
      cellAt: cellFrom,
      start: startPaint,
      draw: (cells) => {
        let changed = false;
        for (const c of cells) changed = setCell(c.x, c.y) || changed;
        if (changed) render();
      },
      end: () => saveNow(),
    });
    // Draw is off: a mouse drags the level along
    canvas.addEventListener("pointermove", (e) => { if (panFrom) wrap.scrollLeft = panFrom.left - (e.clientX - panFrom.x); });
    for (const n of ["pointerup", "pointercancel"]) canvas.addEventListener(n, () => { panFrom = null; });
    canvas.addEventListener("contextmenu", (e) => e.preventDefault());

    let animT = 0;
    let raf = null;

    const render = () => {
      const w = grid[0].length;
      if (canvas.width !== w * TS || canvas.height !== grid.length * TS) {
        canvas.width = w * TS;
        canvas.height = grid.length * TS;
      }
      lenLabel.textContent = `${w} long · ${grid.length} tall · ${countDiamonds(grid)} 💎`;

      // the editor canvas is the whole level, so draw the backdrop once per screen-width
      const view = Math.min(canvas.width, 24 * TS);
      const moves = Art.BACKGROUNDS.some((b) => b.moves && b.key === shownBg());
      for (let x0 = 0; x0 < canvas.width; x0 += view) {
        ctx.save();
        ctx.translate(x0, 0);
        ctx.beginPath();
        ctx.rect(0, 0, view, canvas.height);
        ctx.clip();
        Art.drawBackground(ctx, shownBg(), view, canvas.height, 0, TS, moves ? animT : 0, null);
        ctx.restore();
      }
      syncLayers();
      if (editing === "level" || editing === "front") drawBackLayer(ctx, parked.back, 0, w - 1, 0, grid.length - 1, TS, 0, animT);
      const fadedLevel = () => { // under or over the layer you're editing
        ctx.save();
        ctx.globalAlpha = editing === "front" ? 0.5 : 0.35;
        drawFrontLayer(ctx, parked.level, 0, w - 1, 0, parked.level.length - 1, TS, 0, animT); // (doors and trees at their full height)
        ctx.restore();
      };
      if (editing === "front") fadedLevel();
      const inLevel = editing !== "back" && editing !== "front";
      if (inLevel) drawBigs(ctx, grid, 0, w - 1, TS, 0, animT, { behind: true });

      for (let y = 0; y < grid.length; y++) {
        for (let x = 0; x < w; x++) {
          const ch = grid[y][x];
          if (ch !== AIR) {
            if (overOf(ch)) {
              drawTile(ctx, overOf(ch), x * TS, y * TS, TS, animT, false);
              drawTile(ctx, "h", x * TS, y * TS, TS, animT, false);
            } else if (ch === PISTON) {
              window.BDPistons.drawTurned(ctx, window.BDPistons.dirOf(notes, x, y), x * TS, y * TS, TS,
                (px, py) => drawTile(ctx, ch, px, py, TS, animT, false));
            } else if (baseOf(ch) === MEGA_CAT) {
              Art.drawSprite(ctx, ch, (x - 1) * TS, (y + 1 - MEGA_CAT_SIZE) * TS, TS * MEGA_CAT_SIZE, TS * MEGA_CAT_SIZE);
            } else if (baseOf(ch) === GIANT_BOT) {
              Art.drawSprite(ctx, ch, x * TS + TS * 0.5 - TS * GIANT_W / 2, (y + 1 - GIANT_H) * TS, TS * GIANT_W, TS * GIANT_H);
            } else if (baseOf(ch) === VACUUM) {
              Art.drawSprite(ctx, ch, x * TS + TS * 0.5 - TS * VAC_SIZE / 2, (y + 1 - VAC_SIZE) * TS, TS * VAC_SIZE, TS * VAC_SIZE);
            } else if ([MINI_BOT, BAD_BOT].includes(baseOf(ch))) {
              Art.drawSprite(ctx, ch, x * TS + TS * 0.1, y * TS + TS * 0.2, TS * 0.8, TS * 0.8);
            } else if (TALL_BOTS.includes(baseOf(ch))) {
              Art.drawSprite(ctx, ch, x * TS + TS * 0.05, (y - 0.8) * TS, TS * 0.9, TS * 1.8);
            } else if (CAT_MOBS.includes(baseOf(ch)) || baseOf(ch) === DRONE_BOT) {
              Art.drawSprite(ctx, ch, x * TS, y * TS + TS * 0.25, TS, TS * 0.75);
            } else if (isMob(ch) || [SKELETON, TNT_SOLDIER, VILLAGER].includes(baseOf(ch))) {
              Art.drawSprite(ctx, ch, x * TS + TS * 0.05, (y - 1) * TS, TS * 0.9, TS * 2);
            } else if (isTall(ch)) {
              Art.drawSprite(ctx, ch, x * TS, (y - 1) * TS, TS, TS * 2);
            } else if (baseOf(ch) === TREE) {
              drawTree(ctx, ch, x * TS, y * TS, TS);
            } else if (isBig(ch)) {
              continue; // drawn below, over the other blocks
            } else if (baseOf(ch) === MINIGAME) {
              drawMiniQuarter(ctx, grid, x, y, x * TS, y * TS, TS);
            } else {
              drawTile(ctx, ch, x * TS, y * TS, TS, animT, y > 0 && isSolid(grid[y - 1][x]));
            }
          }
        }
      }
      drawBigs(ctx, grid, 0, w - 1, TS, 0, animT, inLevel ? { behind: false } : {});
      for (let y = 0; y < grid.length; y++) {
        for (let x = 0; x < w; x++) if ("WY".includes(baseOf(grid[y][x]))) drawCone(ctx, grid, x, y, TS, 0, true);
      }
      if (!justLooks()) window.BDSigns.drawAll(ctx, grid, notes, TS, SIGN, baseOf, 0, w - 1, 0);
      if (!justLooks()) window.BDPistons.drawArrows(ctx, grid, notes, TS, [PISTON, RED_ENERGY], 0, w - 1, 0);
      if (!justLooks()) {
        ctx.save();
        ctx.strokeStyle = "rgba(244, 240, 255, 0.85)";
        ctx.lineWidth = 3;
        ctx.setLineDash([8, 6]);
        for (const [k, v] of Object.entries(notes)) {
          const [x, y] = k.split(",").map(Number);
          if (baseOf((grid[y] || [])[x]) !== TELEPORT || typeof v !== "string" || k > v) continue; // each pair once
          const [px, py] = v.split(",").map(Number);
          ctx.beginPath();
          ctx.moveTo((x + 0.5) * TS, (y + 0.5) * TS);
          ctx.lineTo((px + 0.5) * TS, (py + 0.5) * TS);
          ctx.stroke();
        }
        ctx.restore();
        if (linking && linkSel) {
          const [sx, sy] = linkSel.split(",").map(Number);
          ctx.save();
          ctx.globalAlpha = 0.5 + 0.4 * Math.sin(animT * 6);
          ctx.strokeStyle = "#ffd54a";
          ctx.lineWidth = 4;
          ctx.strokeRect(sx * TS + 2, sy * TS + 2, TS - 4, TS - 4);
          ctx.fillStyle = "rgba(255, 213, 74, 0.35)";
          ctx.fillRect(sx * TS, sy * TS, TS, TS);
          ctx.restore();
        }
      }
      if (editing === "back") fadedLevel();
      if (editing === "level") { // see-through here, so you can still see your level behind it
        ctx.save();
        ctx.globalAlpha = 0.45;
        drawFrontLayer(ctx, parked.front, 0, w - 1, 0, grid.length - 1, TS, 0, animT);
        ctx.restore();
      }

      if (editing === "tiny") {
        // the carved cracks, dark, and the tiny diamonds, at their real (tiny) size
        const u = TS / 16;
        ctx.fillStyle = "rgba(10, 8, 20, 0.85)";
        for (const [k, m] of Object.entries(tinyCracks)) {
          const [bx, by] = k.split(",").map(Number);
          if (!grid[by] || grid[by][bx] === undefined || (grid[by][bx] === AIR && !(grid[by + 1] && isDoor(grid[by + 1][bx])))) continue;
          for (let y = 0; y < 16; y++) {
            const row = parseInt(m.substr(y * 4, 4), 16);
            for (let x = 0; x < 16; x++) if ((row >> (15 - x)) & 1) ctx.fillRect(bx * TS + x * u, by * TS + y * u, u, u);
          }
        }
        for (const [k, mini] of Object.entries(tinyMinis)) {
          const [x, y] = k.split(",").map(Number);
          drawTile(ctx, mini, x * u, y * u, u, animT, false);
        }
        ctx.fillStyle = "#6ff2ff";
        for (const k of tinyGems) {
          const [x, y] = k.split(",").map(Number);
          ctx.fillRect(x * u - u / 2, y * u - u / 2, u * 2, u * 2);
        }
        if (crackAt) {
          ctx.strokeStyle = "#ffd54a";
          ctx.lineWidth = 3;
          ctx.strokeRect(crackAt.x * TS + 1.5, crackAt.y * TS + 1.5, TS - 3, TS - 3);
        }
      }
      if (kindOf(editing) === "arena") {
        ctx.save();
        ctx.globalAlpha = 0.45;
        Art.drawSprite(ctx, "boss", BOSS_X * TS, BOSS_TOP * TS, 24 * BOSS_PX * TS, 32 * BOSS_PX * TS);
        ctx.restore();
      } else if (editing === "vac") {
        ctx.save();
        ctx.globalAlpha = 0.5;
        grid.forEach((row, y) => row.forEach((ch, x) => {
          if (ch === FAN) Art.drawFan(ctx, (x + 0.5) * TS, (y + 0.5) * TS, TS * 2.6, animT);
        }));
        ctx.restore();
      } else if (editing === "mini") {
        // where player 2 starts: the mirror of the Start
        const st = findSpawn(grid);
        ctx.save();
        ctx.globalAlpha = 0.45;
        Art.drawPlayer(ctx, (w - 1 - st.x + 0.15) * TS, (st.y + 0.1) * TS, TS * 0.7, TS * 0.9, 0, "playerGalaxy");
        ctx.restore();
      } else if (kindOf(editing) === "plains") {
        ctx.save();
        ctx.globalAlpha = 0.45;
        drawTile(ctx, TELEPORT, (PLAINS_PORTAL.x - 0.7) * TS, (PLAINS_PORTAL.y - 0.7) * TS, TS * 2.4, 0, false);
        Art.drawSprite(ctx, "zombie", (PLAINS_PORTAL.x + 0.1) * TS, (H - 1 - MOB_H) * TS, MOB_W * TS, MOB_H * TS);
        ctx.restore();
      } else if (kindOf(editing) === "crash") {
        ctx.save();
        ctx.globalAlpha = 0.45;
        Art.drawSprite(ctx, "galaxyMonster", (w - GALAXY_W) * TS, 2.5 * TS, GALAXY_W * TS, GALAXY_H * TS);
        ctx.restore();
      }

      // what each Stop and Dialog block is set to
      ctx.font = `bold ${Math.round(TS * 0.3)}px ui-monospace, monospace`;
      ctx.textBaseline = "bottom";
      ctx.lineWidth = 3;
      ctx.strokeStyle = "rgba(0,0,0,0.75)";
      ctx.fillStyle = "#ffffff";
      for (let y = 0; y < grid.length; y++) {
        for (let x = 0; x < w; x++) {
          const ch = baseOf(grid[y][x]);
          if (ch !== "O" && ch !== LAG && !WORDS[ch] && ch !== UP_LIFT_SHORT && !isBgChange(ch) && ch !== MINIGAME) continue;
          if (ch === MINIGAME && miniQuarter(grid, x, y).join() !== "0,0") continue;
          const n = notes[noteKey(x, y)];
          let label = ch === "O" ? (n || STOP_DEFAULT) + "s" : ch === LAG ? (n || LAG_DEFAULT) + "s" : ch === UP_LIFT_SHORT ? "↑" + (n || UP_DEFAULT)
            : isBgChange(ch) ? (ch === BG_DOWN ? "↓" : "") + ((Art.BACKGROUNDS.find((b) => b.key === n) || {}).label || "?").split(" ")[0]
            : ch === MINIGAME ? ({ meteor: "☄️", pvp: "⚔️" }[String(n || MINI_DEFAULT).split(":")[0]] || "⚡") + (String(n || MINI_DEFAULT).endsWith("2p") ? "👥" : "🤖")
            : String(n || "…");
          if (label.length > 16) label = label.slice(0, 15) + "…";
          const mid = ch === "O" || ch === LAG || ch === UP_LIFT_SHORT || isBgChange(ch) || ch === MINIGAME;
          ctx.textAlign = mid ? "center" : "left";
          const big = ch === MINIGAME; // centred on the whole 2x2 block
          const lx = big ? (x + 1) * TS : mid ? (x + 0.5) * TS : x * TS + 2;
          const ly = big ? y * TS + TS * 0.15 : mid ? y * TS + TS * 0.36 : y * TS;
          ctx.strokeText(label, lx, ly);
          ctx.fillText(label, lx, ly);
        }
      }
      if (dialogAt) { // the Dialog whose words are in the box
        ctx.lineWidth = 3;
        ctx.strokeStyle = "#ffd54a";
        ctx.strokeRect(dialogAt.x * TS + 1.5, dialogAt.y * TS + 1.5, TS - 3, TS - 3);
      }
      // which modes a save point is for: a square of each mode's colour
      if (editing === "level") {
        const q = Math.round(TS / 6);
        for (let y = 0; y < grid.length; y++) {
          for (let x = 0; x < w; x++) {
            if (baseOf(grid[y][x]) !== "C") continue;
            const on = saveModesAt(notes, x, y);
            if (on === SAVE_ALL) continue; // for every mode: just the block
            SAVE_MODES.filter(([, bit]) => on & bit).forEach(([, , colour], i) => {
              const px = x * TS + 3 + i * (q + 2), py = y * TS + 3;
              ctx.fillStyle = "#000000";
              ctx.fillRect(px - 1, py - 1, q + 2, q + 2);
              ctx.fillStyle = colour;
              ctx.fillRect(px, py, q, q);
            });
          }
        }
        ctx.fillStyle = "#ffffff";
      }
      // which boss fight each boss block leads to, once a level has two of a kind
      if (editing === "level") {
        const count = {};
        for (const row of grid) for (const c of row) if (FIGHT_BLOCKS.includes(baseOf(c))) count[baseOf(c)] = (count[baseOf(c)] || 0) + 1;
        ctx.textAlign = "center";
        for (let y = 0; y < grid.length; y++) {
          for (let x = 0; x < w; x++) {
            const ch = baseOf(grid[y][x]);
            if (!(count[ch] > 1)) continue;
            const label = "#" + fightAt(notes, x, y);
            ctx.strokeText(label, (x + 0.5) * TS, y * TS + TS * 0.36);
            ctx.fillText(label, (x + 0.5) * TS, y * TS + TS * 0.36);
          }
        }
      }

      // grid lines + a marker every 5 columns
      ctx.strokeStyle = "rgba(0,0,0,0.12)";
      ctx.lineWidth = 1;
      for (let x = 0; x <= w; x++) {
        ctx.beginPath();
        ctx.moveTo(x * TS + 0.5, 0);
        ctx.lineTo(x * TS + 0.5, canvas.height);
        ctx.stroke();
      }
      for (let y = 0; y <= grid.length; y++) {
        ctx.beginPath();
        ctx.moveTo(0, y * TS + 0.5);
        ctx.lineTo(canvas.width, y * TS + 0.5);
        ctx.stroke();
      }
      ctx.fillStyle = "rgba(0,0,0,0.45)";
      ctx.font = `${Math.round(TS * 0.3)}px ui-monospace, monospace`;
      ctx.textAlign = "left";
      ctx.textBaseline = "top";
      for (let x = 0; x < w; x += 5) ctx.fillText(String(x), x * TS + 3, 3);
    };

    const tick = () => {
      animT += 1 / 60;
      render();
      raf = requestAnimationFrame(tick);
    };
    tick();

    // stop animating when we leave this screen
    const observer = new MutationObserver(() => {
      if (!document.body.contains(canvas)) {
        cancelAnimationFrame(raf);
        observer.disconnect();
      }
    });
    observer.observe(root, { childList: true });

  };

  // ---------- screen: play ----------

  // blockdash.js's own names that the play files (blockdash-play-*.js) use
  const BD = {
    CODE0, fightAt, fightField, AIR, APPLE_DETECTOR, APPLE_DETECTOR_ON, ARENA_W, arenaBgOf, arenaGrid, armorPic, ARROW_SPEED, Art,
    baseOf, bestKey, BG_CHANGE, BG_DOWN, COOL_FALL, NEW_AREA, bgOf, BLAZE_DRIFT, BLAZE_MAX, BLAZE_REACH, BLAZE_SHOOT,
    BLINK_TIME, blinkOn, BLOCK_STEP, BOSS_BODY, BOSS_HP, BOSS_PX, BOSS_SHOT_SPEED,
    BOSS_STAGE, BOSS_TOP, BOSS_X, BOUNCE_V, BOX, BOX_OPEN, boxArenaGrid, builtinLevels,
    BULLET_LIFE, BULLET_SPEED, BULLET_TURN, BUTTON, BUTTON_ON, CARDBOARD, CASTLE_WALL,
    CAT_BED, CAT_BED_BOUNCE, CAT_DOOR, CAT_LOOK, CAT_MOB, CAT_MOBS, STAMPER, BELT, MEGA_CAT, YARN, GIANT_BOT, GIANT_W, GIANT_H, BOTS, TALL_BOTS, BAD_BOT, NORMAL_BOT, ADV_BOT, DRONE_BOT, CAT_SPEED, CATNIP, FISH, FLY_CAT, GROW_POTION, POTION, TINY_BG, TINY_PX,
    BRITTLE_ICE, BRITTLE_TIME, CACTUS, ICE_CRYSTAL, MAGMA,
    CHASE_SPEED, CHEST, CHEST_OPEN, clamp, CLIMB_V, CLIMBABLE, COBWEB, COIN_VALUE, CONCRETES,
    COYOTE, CRASH, crashArenaGrid, crashBgOf, CRITTERS, CUT_END, dailyLevelDone, dailyNote,
    dayKey, DEEP_PORTAL, DOOR_REACH, DOOR_SWING, drawBackLayer, drawFrontLayer, drawCone, drawExplosion,
    drawMiniQuarter, drawPlayer, drawTile, drawTree, EFFECT_TIME, el, ELEV_DOOR,
    ELEV_DOOR_OPEN, UP_DOOR, isTall, ELEVATOR, ELEVATOR_BOOST, ENDER_AHEAD, ENDER_BULLET_SPEED, ENDER_NOTICE,
    ENTER, ENTER_DONE, FALL_ACCEL, FALL_MAX, FALL_PUSH, FAN, findSpawn, firstPotion, MINI_MOBS, tinyArenaGrid, tinyCopy, tinyDrawn, tinySpot, TREE_H, TREE_W, FIREBALL_SPEED, FLIP,
    FLIP_OPEN, FLIP_WOBBLE, FLIPPED, FLOWED, FLY_THRUST, FLY_UP_V, FLYING_PETS, GALAXY_H,
    GALAXY_KEY, GALAXY_LOOK, GALAXY_SHOOT, GALAXY_W, galaxyWon, getBest, GHOST_BONUS,
    GHOST_EVERY, GLIDE_FALL, GLITCH_BLOCKS, GLITCH_COLORS, GLITCH_END, ESSENCE, CODE_SCREEN, SCREEN_W, drawScreen, SCREEN, UNTECH, CUTSCENE, LINK, LINK_W, drawLink, HALLWAY, BIG, isBig, drawBigs, GLITCH_EVERY,
    GLITCH_FIX_TIME, GLITCH_HOP, GLITCH_HP, GLITCH_IRON, GLITCH_SIZE, GLITCH_SOLID,
    GLITCH_SPOTS, GLITCH_STONE, glitchLookOn, GOLD_APPLE, GRAVITY, H, HARM_VOID, HEALTH_MAX,
    HURT_SAFE, inCone, isDoor, isHidden, isHiddenTnt, isLava, isLogged, isMob, isOpenDoor,
    isSolid, isWire, JUMP_BUFFER, JUMP_V, KEY, LAMP, lapSpeed, LAVA_FALL, LAVA_RISE, LEVER,
    LEVER_ON, LIFT, loadBag, loadPets, LOGGABLE, makeCritter, MEGA_BASE, MEGA_BLAST,
    MEGA_BOUNCE_V, MEGATITE_PAYS, MINI_DEFAULT, miniArenaGrid, MINIGAME, miniGroup, MOB_H,
    MOB_W, musicOf, nextToWater, NINE_LIVES, NINE_SAFE, NIP_JUMP, NIP_TIME, noteKey, overOf,
    PET_SOUND, OBSIDIAN, PISTON, PISTON_HEAD, fightKey, playRows, PLAINS_PORTAL, plainsGrid, PLAT_RANGE, PLAT_SIDE,
    PLAT_STEP, PLAT_UPDOWN, PLAYER_H, PLAYER_W, POOF_AFTER, PUSH, RAIN_SPEED, RED_ENERGY,
    REINFORCED, saveBag, savePets, SCRATCH_POST, SCULK_SENSOR, setBest, SHIELD_TIME,
    SHOOT_EVERY, SHOVE, SHOVE_DIST, SIFT_PORTAL, siftArenaGrid, SIGN, SINK_MAX, SKELETON,
    SKELETON_SHOOT, SKELETON_SPEED, SLEEPY_CAT, SLIME_MOB, SLIME_SIZES, SOLDIER_BLAST,
    SOLDIER_FUSE, SOLDIER_SPEED, SOUL, SPAWN_EVERY, SPEED_BASE, SPEED_FAST, SPEED_SLOW,
    STILL_PETS, STOP_DEFAULT, LAG, LAG_DEFAULT, SWIM_V, catBox, SWORDS, TELEPORT, TILES, TNT_SOLDIER, toast, trailOn,
    TREE, unlockKitten, unlockPet, UP_DEFAULT, UP_LIFT, UP_LIFT_SHORT, UP_SPEED, VAC_DIRT,
    VAC_ESCAPE, VAC_FAN, VAC_HP, VAC_LOW, VAC_PULL, VAC_REACH, VAC_SIZE, VAC_SUCK,
    vacInsideGrid, VACUUM, VILLAGER, VILLAGER_HP, VILLAGER_SPEED, VOID, WALL_JUMP, WARP_TIME,
    WATCH_CYCLE, WATCH_OPEN, WATER, WATER_GRAVITY, WATER_SLOW, WEB_FALL, WEB_SLOW, WEB_UP,
    WIRE, WIRES, YARN, ZOMBIE_HP, ZOMBIE_LIVES, ZOMBIE_SPEED, ZOMBIE_TRAP, ZOMBIE_TRAP_USED,
    // the blocks Creative mode can place: the Level Maker's, minus ones that
    // only work when the level starts (mobs, movers, shooters, portals and
    // other blocks that carry settings)
    CREATIVE_BLOCKS: PALETTE.filter((ch) => ch !== "P" && ch !== ERASER && !isMob(ch) && !CRITTERS.includes(ch) &&
      !"UDSZWYJCKOMGHRE".includes(ch) && ![PLAT_SIDE, PLAT_UPDOWN, ZOMBIE_TRAP, MINIGAME, BG_CHANGE, BG_DOWN, COOL_FALL, NEW_AREA, LAG, CUTSCENE, LINK, CODE_SCREEN, DEEP_PORTAL,
      SIFT_PORTAL, CRASH, GLITCH_END, ESSENCE, SOUL, FLY_CAT, POTION, GROW_POTION].includes(ch)),
  };

  // `chain` links a level to the ones after it: { i, count, carried, playNext }.
  // Absent when a level is played on its own (from the editor's Test button).
  // fromEditor: true, or { mode } to test in that mode (also how the robot picks one).
  const showPlay = (level, onExit, fromEditor, chain) => {
    // S: this play's changing values, shared with the play files.
    // P: functions and fixed values shared between them.
    const S = {};
    const P = {};
    // offPage: only drawing a picture of the level (drawOffPage): no stats,
    // no counts, no music, and the screen the player is on stays as it is
    const offPage = !!(chain && chain.review && chain.review.offPage);
    // a level that flashes asks first (blockdash-effects.js); not ▶ Test or pictures
    if (!fromEditor && !offPage && window.BDEffects.warn(level, bestKey(level), baseOf, () => showPlay(level, onExit, fromEditor, chain), () => {
      // ← Back, after a level that goes straight on to this one: that one is over
      // and has no Level Complete box, so there's nothing to go back to but the levels
      if (!document.querySelector("#play-canvas") || document.querySelector(".play-msg button")) return;
      window.BD_FROM_DARK = false;
      onExit();
    })) return;
    // the mode (see MODES): ▶ Test has its own; not for Endless, Creative
    // mode or pictures, which always play as normal
    const mode = fromEditor && MODES[fromEditor.mode] ? fromEditor.mode : fromEditor || offPage || level.endless || (creative().on && !level.daily && !level.onWin) ? "normal" : modeNow();
    const MODE = MODES[mode];
    const gKey = ghostKey(level, mode); // before Hard picks its save point, so it's the same every time
    level = modeLevel(level, mode);
    if (!offPage) {
      window.BDStats?.screen(fromEditor ? "test play" : "play");
      clear(fromEditor ? "test play" : "play");
      window.BDStats?.started(level, fromEditor, mode);
      window.BDUsage?.started(level, fromEditor, creative().on && !level.daily && !level.onWin ? "creative" : mode);
      if (!fromEditor) window.BDPlayCounts?.record(level, "start");
      window.BDMusic.custom(cleanSong(level.song));
      window.BDMusic.level(musicOf(level));
    }

    // These three describe the level being played. A Boss portal swaps them
    // for the boss arena; `home` is how a full restart gets the level back.
    // The rules only ever see built-in blocks: each of the player's own blocks
    // is swapped for the block it acts like, and `looks` remembers which
    // squares should be drawn with the player's picture instead.
    const strip = (g) => {
      const lk = {};
      const out = g.map((row, y) => row.map((ch, x) => {
        if (!isMine(ch) && !MEGA_BASE[ch]) return ch;
        lk[noteKey(x, y)] = ch;
        return baseOf(ch);
      }));
      return [out, lk];
    };
    // S.looks and S.notes belong to this attempt: a block that moves takes its
    // own along (P.moveProps). S.startLooks and S.startNotes are how this place
    // was built, to go with S.template.
    const allNotes = cleanNotes(level.rows, level.notes, level);
    // go into a place: g, its blocks; key, which one (for its notes), or null
    const setPlace = (g, key) => {
      [S.template, S.startLooks] = strip(g);
      S.startNotes = key ? placeNotes(allNotes, key) : {};
      S.looks = { ...S.startLooks };
      S.notes = { ...S.startNotes };
      S.pistons = {};
      S.flippersOn = new Set();
    };
    setPlace(rowsToGrid(level.rows), "level");
    // blocks moved: [[x, y, new x, new y], …], after the grid has changed.
    // clear: squares that something new is in now
    const moveProps = (moves, clear = []) => {
      const to = {}, kept = moves.map(([x, y]) => [S.looks[noteKey(x, y)], S.notes[noteKey(x, y)]]);
      for (const [x, y] of clear) { delete S.looks[noteKey(x, y)]; delete S.notes[noteKey(x, y)]; }
      for (const [x, y, nx, ny] of moves) {
        to[noteKey(x, y)] = noteKey(nx, ny);
        for (const k of [noteKey(x, y), noteKey(nx, ny)]) { delete S.looks[k]; delete S.notes[k]; }
      }
      moves.forEach(([, , nx, ny], i) => {
        if (kept[i][0] !== undefined) S.looks[noteKey(nx, ny)] = kept[i][0];
        if (kept[i][1] !== undefined) S.notes[noteKey(nx, ny)] = kept[i][1];
      });
      // teleports linked to one that moved still find it
      for (const [k, v] of Object.entries(S.notes)) {
        if (!to[v]) continue;
        const [x, y] = k.split(",").map(Number);
        if (S.grid[y] && S.grid[y][x] === TELEPORT) S.notes[k] = to[v];
      }
    };
    // Megas play as their ordinary block (so every rule still applies) and
    // `looks` remembers which squares are mega, for their extra power.
    const megaAt = (x, y) => !!MEGA_BASE[S.looks[noteKey(x, y)]];
    // 2 for a mega square: pays double, counts double, lasts twice as long
    const megaTimes = (x, y) => (megaAt(x, y) ? 2 : 1);
    const hero = Art.baseOf(level.hero) === "player" ? level.hero : pickedHero();
    const pet = loadPets().pick;
    const petBase = pet && petBaseOf(pet);
    if (!offPage) window.BDBadges.nightCheck();
    S.width = S.template[0].length;
    S.spawn = findSpawn(S.template);
    const home = { template: S.template, width: S.width, spawn: S.spawn, looks: S.startLooks, notes: S.startNotes };
    // the level's background layer (just for looks), the level's size
    P.backGrid = level.back ? fitLayer(rowsToGrid(level.back), S.width, S.template.length) : null;
    P.frontGrid = level.front ? fitLayer(rowsToGrid(level.front), S.width, S.template.length) : null; // and its foreground

    // The play screen (his and Adam's pick, 2026-12-18, from a ChatGPT mockup):
    // one slim bar on top (name, Level i of n, counters, Pause, Fullscreen), a
    // thin progress strip, the game, and the rest (ghost, stats, help, leaving)
    // in the Pause menu. Level Complete shows over the game.
    const header = el("div", "row play-bar");
    header.appendChild(el("h1", null, level.name || "Level"));
    const quit = el("button", "small", fromEditor ? "✏ Edit" : level.onWin ? "← Cat Box" : "← Levels");
    quit.onclick = () => { stop(); onExit(); };
    // ✏ Edit: back to the Level Maker, from ▶ Test or from playing a level of
    // yours (level.onEdit). On the bar, in Pause and on Level Complete.
    const goEdit = fromEditor ? onExit : level.onEdit;
    P.editButton = () => {
      if (!goEdit) return null;
      const b = el("button", "small", "✏ Edit");
      b.title = "Change this level";
      b.onclick = () => { b.disabled = true; stop(); goEdit(); };
      return b;
    };
    S.showGhost = ghostOn();
    const ghostBtn = el("button", "small", "");
    const showGhostBtn = () => { ghostBtn.textContent = S.showGhost ? "👻 Ghost: on" : "👻 Ghost: off"; };
    showGhostBtn();
    // pointerdown + preventDefault so the button never takes focus, or the
    // Space bar (jump) would switch the ghost on and off
    ghostBtn.addEventListener("pointerdown", (e) => {
      e.preventDefault();
      S.showGhost = !S.showGhost;
      try { localStorage.setItem(GHOST_ON_KEY, S.showGhost ? "1" : "0"); } catch (err) { /* ignore */ }
      showGhostBtn();
    });
    // header and panel together, so Fullscreen can show both
    const playWrap = el("div", "play-wrap");
    playWrap.appendChild(header);
    P.playWrap = playWrap;
    root.appendChild(playWrap);

    const panel = el("div", "panel");
    const hud = el("div", "play-hud");
    const scoreEl = el("span", "score", "💎 0");
    const rodsEl = el("span", "score", "🪄 0");
    const attEl = el("span", "att", "Attempt 1");
    const pctEl = el("span", "att", "0%");
    // only levels that have rods or spawners show a rod counter
    const blocksHere = new Set(playRows(level).flatMap((r) => [...r].map(baseOf)));
    // …or ones you walk in already carrying some. Same for pearls and eyes.
    const bag = loadBag();
    const has = (...chs) => chs.some((c) => blocksHere.has(c));
    const crafts = has("H");
    const hasRods = crafts || bag.rods > 0 || has("Z", "r", "6");
    const pearlsEl = el("span", "score", "🔮 0");
    const hasPearls = crafts || bag.pearls > 0 || has("9");
    const eyesEl = el("span", "score", "👁 0");
    const hasEyes = crafts || bag.eyes > 0 || has("o", "7", "R");
    // megacoins earned in this level; they join the wallet when you finish
    const megaEl = el("span", "score", "Ⓜ 0");
    const hasMega = has("@");
    const keysEl = el("span", "score", "🔑 0");
    const hasKeys = has(KEY, "\u0185");
    const shieldEl = el("span", "score", "🛡 " + bag.shields);
    const armorEl = el("span", "score", "");
    const sword = swordAtHome() ? 0 : bag.sword;
    const bossMax = sword ? SWORDS[sword].hits : BOSS_HP;
    hud.append(scoreEl, ...(hasMega ? [megaEl] : []), ...(hasRods ? [rodsEl] : []), ...(hasPearls ? [pearlsEl] : []),
      ...(hasEyes ? [eyesEl] : []), ...(hasKeys ? [keysEl] : []), ...(bag.shields ? [shieldEl] : []),
      ...(galaxyWon() ? [armorEl] : []), pctEl, attEl);

    if (chain && chain.count > 1) {
      const step = el("div", "play-step");
      step.innerHTML = `Level ${chain.i + 1} of ${chain.count}` +
        (chain.carried ? ` · ${chain.carried} carried over` : "");
      header.appendChild(step);
    }
    if (mode !== "normal") header.appendChild(el("span", "play-step mode-tag", MODE.name));
    P.armFixed = prankDeal() !== "kept"; // (his dad chose "fixed", so that's how it is until someone picks "kept")
    // what his dad won in the deal, each with its admin switch (blockdash-features.js)
    P.miniJump = P.armFixed && window.BDFeatures.on("miniJump");
    P.crashGame = P.armFixed && window.BDFeatures.on("crashGame");
    P.fireworks = P.armFixed && window.BDFeatures.on("fireworks");
    P.weird = weirdOn() && !offPage && !fromEditor; // The Weird Update's space behind the level
    if (prankOn() && !offPage && !level.endless && !level.daily && !level.onWin && !creative().on) {
      S.prank = true;
      P.prankTask = prankTask;
      P.prankShow = finishShow;
      P.flungOut = () => {
        if (!running) return; // left the level while flying
        setPrankLock(true);
        stop();
        playSeries(builtinLevels(), 0, 0, () => showMenu());
      };
      P.prankWon = () => {
        if (!prankLocked() || !level.builtin || level.statId !== builtinLevels()[0].statId) return;
        setPrankLock(false);
        toast("🔓 The other levels are open again");
      };
      // (for Theo, the button that switches it off goes where this says it's on)
      header.appendChild(theoIn() ? prankOffButton(() => { stop(); onExit(); }) : el("span", "play-step mode-tag", "😜 Daddy Fun Edition"));
    }
    const pauseBtn = el("button", "small pause-btn", "⏸ Pause");
    pauseBtn.title = "Pause (P or Esc)";
    const fullBtn = el("button", "small", "⛶");
    fullBtn.title = "Fullscreen";
    fullBtn.setAttribute("aria-label", "Fullscreen");
    fullBtn.onclick = () => {
      window.BDStats?.tap("fullscreen", document.fullscreenElement ? "off" : "on");
      if (document.fullscreenElement) document.exitFullscreen().catch(() => {});
      else document.documentElement.requestFullscreen?.().catch(() => toast("Fullscreen didn't work here"));
      fullBtn.blur();
    };
    if (!document.fullscreenEnabled) fullBtn.style.display = "none";
    header.append(hud, el("div", "spacer"), ...(goEdit ? [P.editButton()] : []), pauseBtn, fullBtn);

    const prog = el("div", "progress");
    const fill = el("div", "fill");
    prog.appendChild(fill);
    panel.appendChild(prog);

    const canvas = el("canvas");
    canvas.id = "play-canvas";
    if (S.prank) canvas.style.touchAction = "none"; // so a finger can drag the TNT
    // a sideways phone's wider screen shows more columns (blockdash-phone.js)
    canvas.width = (chain && chain.review && chain.review.width) || window.BDPhone?.viewWidth() || 960;
    canvas.height = 540;
    // the game, with Level Complete and the Pause menu laid over it
    const stage = el("div", "play-stage");
    stage.appendChild(canvas);
    panel.appendChild(stage);
    const ctx = canvas.getContext("2d");
    // your attempts and wins on this level, and everyone's
    const counter = window.BDPlayCounts?.forPlay(level, bestKey(level), fromEditor);
    P.counter = counter; // the win is counted in blockdash-play-life.js (shown in the Pause menu)

    const msgSlot = el("div", "play-msg");
    stage.appendChild(msgSlot);

    // ◀ ▶ only appear inside a Free move zone
    const padRow = el("div", "row");
    padRow.style.marginTop = "8px";
    padRow.style.flexWrap = "nowrap";
    const leftBtn = el("button", "move-btn", "◀");
    const rightBtn = el("button", "move-btn", "▶");
    const jumpBtn = el("button", "green", "JUMP");
    jumpBtn.id = "jump-btn";
    const boostBtn = el("button", "boost-btn", "⚡ Boost");
    padRow.append(leftBtn, jumpBtn, boostBtn, rightBtn);
    panel.appendChild(padRow);
    playWrap.appendChild(panel);

    // ⏸ the Pause menu: how to play, your and everyone's tries, the ghost, leaving
    let paused = false;
    const pauseBox = el("div", "play-pause");
    pauseBox.hidden = true;
    const pauseCard = el("div", "overlay-msg");
    pauseCard.appendChild(el("div", "big", "⏸ Paused"));
    if (chain && chain.count > 1) pauseCard.appendChild(el("div", "pause-small", `${level.name} · Level ${chain.i + 1} of ${chain.count}`));
    pauseCard.appendChild(el("p", "pause-help",
      "Tap the screen, press SPACE or ▲ to jump. Hold to keep jumping. " +
      "In a free-move zone, steer with ◀ ▶ or the arrow keys."));
    if (counter) pauseCard.appendChild(counter.el);
    const pauseRow = el("div", "row");
    pauseRow.style.justifyContent = "center";
    const resume = el("button", "green", "▶ Resume");
    pauseRow.append(resume, ghostBtn, ...(level.onEdit ? [P.editButton()] : []), quit);
    pauseCard.appendChild(pauseRow);
    pauseCard.appendChild(window.BDEffects.button());
    pauseBox.appendChild(pauseCard);
    stage.appendChild(pauseBox);
    const setPaused = (on, how) => {
      if (on && how === "button" && P.weird) window.BDWeirdTasks.done("pause");
      if (on) window.BDStats?.tap("pause", how || "button");
      paused = on;
      pauseBox.hidden = !on;
      S.holding = S.moveL = S.moveR = false;
      pauseBtn.textContent = on ? "▶ Resume" : "⏸ Pause";
      pauseBtn.blur();
    };
    pauseBtn.onclick = () => setPaused(!paused, "button");
    resume.onclick = () => setPaused(false);

    if (!offPage) window.BDPhone?.enter(root, { header, panel, msgSlot, padRow, jumpBtn,
      hide: [prog, header.querySelector(".play-step"), fullBtn] });

    const TS = canvas.height / H; // 45px per block
    const VIEW_COLS = canvas.width / TS;

    // flipT is The Glitch's control flip: ◀ ▶ are swapped while it runs
    Object.assign(S, {
      grid: undefined, player: undefined, score: undefined, attempts: 0, state: undefined,
      camX: undefined, effect: undefined, effectT: undefined, rot: undefined,
      coyote: undefined, buffer: undefined, particles: undefined, deadT: undefined, time: 0,
      holding: false, keys: 0, doorT: {}, checkpoint: null, flying: false, deathKind: "boom",
      movers: [], shooters: [], bullets: [], spawners: [], blazes: [], fireballs: [],
      rods: 0, pearls: 0, eyes: 0, megas: 0, shieldT: 0, framesLeft: 0, told: {},
      watchers: [], mobs: [], runT: 0, warp: null, free: false, moveL: false, moveR: false,
      stopT: 0, talk: null, talkAt: 0, poofed: false, inBoss: false, boss: null,
      introSeen: false, cutT: 0, downT: 0, knock: 0, plats: [], flipT: 0, fallers: [], camY: 0,
      crash: false, armor: galaxyWon() ? 1 : 0, slides: [], blockT: 0, tpSkip: null, entersLeft: 0, doorsLanded: [], critters: [], arrows: [], hp: 4, hurtT: 0, risers: [], bgNow: null, mini: null, box: null, inside: null, movPlats: [], platT: 0, flipTraps: [], nipT: 0, climb: null, wallT: 0, wallSide: 1, runDir: 1, lastWall: 0, wallJump: false, nineLives: 0, nineT: 0, safe: null, yarnGot: 0, yarnTotal: 0, powered: new Set(),
    });

    // Creative mode: switched on in the level list; Endless too, but
    // not the Daily, the Cat Box's level or test play. A Creative Endless run sets no best.
    S.creative = !!creative().on && !level.daily && !level.onWin && !fromEditor;
    // the mode's parts the play files use (see MODES)
    S.runMul = MODE.run;
    S.shotMul = MODE.shots || 1;
    P.setupCell = (x, y) => setupCell(x, y); // (tiny mobs: blockdash-play-tiny.js)

    const showItems = () => {
      rodsEl.textContent = "🪄 " + S.rods;
      pearlsEl.textContent = "🔮 " + S.pearls;
      eyesEl.textContent = "👁 " + S.eyes;
      keysEl.textContent = "🔑 " + S.keys;
      if (galaxyWon()) armorEl.innerHTML = armorPic() + (ARMOR_FOR_NOW ? " Armor " : " ") + S.armor; // (the word: the Shop's shields are 🛡 too)
    };

    // toasts for things you stand in for many frames: once per attempt
    const tellOnce = (what, msg) => {
      if (S.told[what]) return;
      S.told[what] = true;
      toast(msg);
    };

    const setFree = (on) => {
      S.free = on;
      leftBtn.style.display = rightBtn.style.display = on ? "" : "none";
    };

    // Mega wings come with a Boost: a short burst at Lightning speed, then a
    // wait while it recharges. The button fills up as it charges.
    Object.assign(S, {
      boostOn: false, boostCD: 0, boostShown: "",
    });
    const setBoost = (on) => {
      S.boostOn = on;
      S.boostCD = 0;
      boostBtn.style.display = on ? "" : "none";
    };
    const boost = () => {
      if (!S.boostOn || S.boostCD > 0 || S.state !== "run") return;
      S.effect = "fast";
      S.effectT = BOOST_TIME;
      S.boostCD = BOOST_RECHARGE;
    };
    const showBoost = () => {
      const pct = S.boostCD > 0 ? Math.round((1 - S.boostCD / BOOST_RECHARGE) * 100) : 100;
      const key = S.boostOn + ":" + pct;
      if (key === S.boostShown) return;
      S.boostShown = key;
      boostBtn.disabled = pct < 100;
      boostBtn.style.setProperty("--charge", pct + "%");
    };

    // ----- runs, for the ghost -----
    // A run starts at the level's start and lasts through save-point respawns
    // and the boss fight. It's replayed by game step, so pauses replay too.
    S.best = loadGhosts()[gKey] || null;
    Object.assign(S, {
      run: null, runStep: 0, lifeStep: 0,
    });
    const PET_LAG = 18; // steps the pet trails behind you
    const trail = [];

    const startRun = () => {
      S.run = { path: [], far: 0, boss: false, deaths: 0 };
      S.runStep = 0;
    };
    // True when the run beat the saved ghost. The very first run just
    // becomes the ghost: there's nothing to beat yet.
    const endRun = (finished) => {
      if (!S.run || S.run.ended || level.endless || S.creative || S.prank) return false;
      S.run.ended = true;
      const r = { path: S.run.path, far: S.run.far, boss: S.run.boss, done: finished, t: S.runStep, at: Date.now() };
      const old = S.best;
      if (old && !beats(r, old)) return false;
      if (!old && r.path.length < 6) return false;
      S.best = r;
      saveGhost(gKey, r);
      if (!old) return false;
      window.BDBadges.add("ghostWins");
      if (r.done && old.done && old.t - r.t < 0.5 / STEP) window.BDBadges.earn("photo");
      return true;
    };
    const ghostBonus = () => {
      const b = loadBag();
      saveBag(Object.assign(b, { coins: b.coins + GHOST_BONUS }));
      toast(`👻 NEW BEST! You beat your ghost! +${GHOST_BONUS} coins`);
    };
    // Endless: one death ends the run. Diamonds turn into coins either way.
    let overShown = false;
    const endlessOver = () => {
      if (overShown) return;
      overShown = true;
      const dist = Math.floor(S.player.x);
      if (S.creative) return; // infinite lives: it can't end, and it wouldn't count
      let best = 0;
      try { best = Number(localStorage.getItem(ENDLESS_BEST_KEY)) || 0; } catch (e) { /* none */ }
      const record = dist > best;
      if (record) { try { localStorage.setItem(ENDLESS_BEST_KEY, String(dist)); } catch (e) { /* ignore */ } }
      const b = loadBag();
      saveBag(Object.assign(b, { coins: b.coins + S.score }));
      dailyNote("endless", dist);
      const box = el("div", "overlay-msg");
      box.innerHTML = `<div class="big">${record ? "🏆 NEW RECORD!" : "Game over!"}</div>` +
        `<div>You ran <b>${dist}</b> blocks · best ${Math.max(dist, best)}</div>` +
        `<div class="coin-sum">🪙 +${S.score} coins from diamonds</div>`;
      const row = el("div", "row");
      row.style.justifyContent = "center";
      row.style.marginTop = "10px";
      const again = el("button", "green small", "▶ Run again");
      again.onclick = () => { stop(); showEndless(); };
      const out = el("button", "small", "← Levels");
      out.onclick = () => { stop(); onExit(); };
      row.append(again, out);
      box.appendChild(row);
      msgSlot.innerHTML = "";
      msgSlot.appendChild(box);
      jumpBtn.disabled = true;
    };

    const afterStep = () => {
      if (level.extend && S.state === "run" && !S.inBoss && S.player.x > S.width - 150) growEndless();
      if (S.creative) P.creativeStep(STEP); // Creative mode: flying, free move and lasers
      // Creative's ultra speed: the extra steps that make it 20 times as fast
      if (S.creative && S.ultra) {
        for (let i = 1; i < P.ULTRA && S.state === "run" && !S.warp; i++) { update(STEP); P.creativeStep(STEP); }
      }
      S.runStep++;
      S.lifeStep++;
      if (S.state === "run" && !S.warp) {
        trail.push(S.player.x, S.player.y);
        if (trail.length > PET_LAG * 2) trail.splice(0, 2);
      }
      if (!S.run || S.run.ended) return;
      if (S.inBoss) { S.run.boss = true; return; } // the arena isn't part of the level's map
      if (S.state === "run") S.run.far = Math.max(S.run.far, S.player.x);
      if (S.runStep % GHOST_EVERY === 0 && S.run.path.length < GHOST_MAX * 3) {
        S.run.path.push(+S.player.x.toFixed(2), +S.player.y.toFixed(2), +S.rot.toFixed(1));
      }
    };

    // fromStart: Play again. Otherwise (after dying) respawn at the last
    // checkpoint with the level as it was when you got there, so diamonds
    // grabbed before it stay grabbed.
    // One square, at the start of an attempt: blocks that move, shoot or walk
    // get going (mobs and creatures leave the grid and live in lists)
    const setupCell = (x, y) => {
      if (S.grid[y][x] === FLOWED) S.grid[y][x] = AIR;
      else if (isLogged(S.grid[y][x])) S.grid[y][x] = S.grid[y][x][1];
      const ch = S.template[y][x];
      // Boss platforms start out missing; the climb stage puts them in
      if (ch === "J") { S.grid[y][x] = AIR; S.plats.push([x, y]); }
      if (ch === "U" || ch === "D") {
        S.movers.push({ x, tip: y, dir: ch === "U" ? -1 : 1, t: 0, active: false, done: false });
      } else if (ch === "S") {
        S.shooters.push({ x, y, t: 1 });
      } else if (ch === "Z") {
        S.spawners.push({ x, y, t: 0.6, alive: 0 });
      } else if (ch === "W" || ch === "Y") {
        S.watchers.push({ x, y, ph: (x * 0.37) % WATCH_CYCLE, stare: ch === "Y" });
      }
      if (ch === PLAT_SIDE || ch === PLAT_UPDOWN) S.movPlats.push({ x, y, dx: ch === PLAT_SIDE ? 1 : 0, dy: ch === PLAT_UPDOWN ? -1 : 0, went: 0 });
      // creatures live outside the grid while you play; they restart on every respawn
      if (CRITTERS.includes(baseOf(ch))) {
        S.grid[y][x] = AIR;
        S.critters.push(makeCritter(ch, x, y));
      }
      if (baseOf(ch) === FLY_CAT) { S.grid[y][x] = AIR; P.addFlyCat(ch, x, y); }
      if (baseOf(ch) === POTION) { S.grid[y][x] = AIR; P.addPotion(ch, x, y); }
      if (isMob(ch)) {
        S.grid[y][x] = AIR;
        S.mobs.push({ kind: ch, look: S.startLooks[noteKey(x, y)], x: x + (1 - MOB_W) / 2, y: y + 1 - MOB_H, vy: 0,
          awake: false, glitchT: GLITCH_EVERY, onGround: false });
      }
    };

    // Endless builds more as you go: near the end, the next stretch is
    // added on, to the level and to its starting map, and its squares set up
    const growEndless = () => {
      const more = level.extend();
      const from = S.width;
      const [add] = strip(rowsToGrid(more.rows));
      for (let y = 0; y < S.template.length; y++) {
        S.template[y].push(...add[y]);
        S.grid[y].push(...add[y]);
      }
      S.width = home.width = from + add[0].length;
      Object.assign(home.notes, more.notes);
      Object.assign(S.notes, more.notes);
      level.gates.push(...more.gates);
      level.pieces.push(...more.pieces);
      for (let y = 0; y < S.grid.length; y++) for (let x = from; x < S.width; x++) setupCell(x, y);
      quench(S.grid);
      P.updatePower();
    };

    const reset = (fromStart) => {
      if (S.state === "crash") return; // only its own button gets you out of the crash screen
      overShown = false;
      S.flipT = 0;
      canvas.style.transform = ""; // The Glitch's screen shake
      canvas.style.filter = ""; // catnip's rainbow
      S.nipT = 0;
      if (S.box) P.leaveBox(false); // died in the Box arena: the level comes back for the respawn
      if (S.sift) P.leaveSift(false); // likewise for the Sift
      if (S.tiny) P.leaveTiny(false); // and the Tiny arena
      S.inside = null; // not inside the giant vacuum any more
      if (fromStart || !S.checkpoint) {
        if (S.run && endRun(false)) ghostBonus();
        startRun();
      }
      S.lifeStep = 0;
      S.prankGlitch = null;
      S.fire = null; // the fireworks after a level
      S.area = null; // the New area unlocked screen
      if (fromStart || !S.areasSeen) S.areasSeen = []; // the names shown so far
      S.boxPull = null; // a Box pulling you in
      trail.length = 0;
      if (fromStart) {
        S.slipped = false;
        S.flyers = null; // Daddy mode's diamonds that are flying away
        S.tinyJump = false;
        S.springs = 0;
        S.prankSlow = 0;
        S.prankT = 0; // Daddy mode's speed-up starts over
        S.wallJump = false; // the cat powers last until you start the level again
        S.nineLives = 0;
        S.apples = 0; // golden apples eaten
        S.checkpoint = null;
        S.inBoss = false;
        S.crash = false;
        S.code0 = null; // Code 0's battle, armageddon or epic level: over
        S.bossBack = null; // the level put aside during a boss fight (blockdash-play-bosses.js)
        S.bossesBeaten = 0;
        S.armor = galaxyWon() ? 1 : 0;
        S.introSeen = false;
        ({ template: S.template, width: S.width, spawn: S.spawn, looks: S.startLooks, notes: S.startNotes } = home);
      }
      const at = S.checkpoint || S.spawn;
      S.bgNow = S.checkpoint ? S.checkpoint.bg || null : null; // set by Background change blocks
      S.bgLeft = S.checkpoint ? S.checkpoint.bgLeft || null : null; // the one left of the first block on screen
      S.bgSplit = !!(S.checkpoint && S.checkpoint.bgSplit); // one of those blocks is on screen
      S.coolFall = !!(S.checkpoint && S.checkpoint.coolFall); // touched a Cool fall block
      S.fallTop = null; // your highest point since you last stood on something
      S.face = 1; // which way you last ran: 1 right, -1 left
      S.running = false; // on the ground and moving: your legs go
      S.ranFar = 0; // blocks you've run, for which step your legs are on
      S.fallK = 0; // how fast you're falling, for the Cool fall: 0 to 1
      S.climb = null;
      S.wallT = 0;
      S.runDir = 1;
      S.lastWall = 0;
      S.yarnGot = S.checkpoint ? S.checkpoint.yarn || 0 : 0;
      S.yarnTotal = S.template.reduce((n, row) => n + row.filter((ch) => ch === YARN).length, 0);
      S.grid = (S.checkpoint ? S.checkpoint.grid : S.template).map((r) => r.slice());
      S.looks = { ...(S.checkpoint ? S.checkpoint.looks : S.startLooks) };
      S.notes = { ...(S.checkpoint ? S.checkpoint.notes : S.startNotes) };
      // Lava sources and shooters always restart, even after a save point:
      // grown lava is cleared and the sources start growing again.
      S.movers = [];
      S.movPlats = [];
      S.platT = 0;
      S.flipTraps = [];
      S.cracks = {}; // brittle ice you've stood on: seconds since
      S.shooters = [];
      S.bullets = [];
      S.spawners = [];
      S.blazes = [];
      S.fireballs = [];
      S.watchers = [];
      S.mobs = [];
      S.critters = [];
      P.resetFlyCats();
      P.resetPotions();
      S.risers = [];
      S.hp = HEALTH_MAX;
      S.hurtT = 0;
      S.hitsLeft = MODE.hits - 1; // the mode's extra hits, back each time you come back
      S.arrows = [];
      S.plats = [];
      S.fallers = [];
      S.doorsLanded = [];
      S.runT = 0;
      for (let y = 0; y < S.grid.length; y++) for (let x = 0; x < S.width; x++) setupCell(x, y);
      quench(S.grid);
      S.zombie = null;
      S.zombieQueued = false;
      S.mini = null;
      S.box = null;
      S.powered = new Set();
      S.slides = [];
      S.blockT = 0;
      S.tpSkip = null;
      S.entersLeft = S.grid.reduce((n, row) => n + row.filter((ch) => baseOf(ch) === ENTER).length, 0);
      S.pistons = {}; // each piston starts pulled in
      P.takeSouls();
      S.darkT = 0; // a sculk sensor's darkness ends with the attempt
      S.rearmT = 0;
      P.updatePower();
      for (const m of S.movers) if (S.grid[m.tip][m.x] === "s") m.done = true;
      S.player = {
        x: at.x + 0.15,
        y: at.y + (1 - PLAYER_H),
        vy: 0,
        onGround: false,
      };
      S.score = S.checkpoint ? S.checkpoint.score : 0;
      scoreEl.textContent = "💎 " + S.score;
      // Without a save point you start with what's in the bag. What you pick
      // up only goes into the bag for keeps when you finish the level.
      ({ rods: S.rods, pearls: S.pearls, eyes: S.eyes } = S.checkpoint || bag);
      S.megas = S.checkpoint ? S.checkpoint.megas : 0;
      // keys only work in the level you find them in
      S.keys = S.checkpoint ? S.checkpoint.keys || 0 : 0;
      S.fish = S.checkpoint ? S.checkpoint.fish || 0 : 0; // fish you carry, to throw to a Flying cat
      P.showFish();
      megaEl.textContent = "Ⓜ " + S.megas;
      S.shieldT = 0;
      showItems();
      S.framesLeft = S.grid.reduce((n, row) => n + row.filter((ch) => ch === "R").length, 0);
      S.told = {};
      S.state = "run";
      S.warp = null;
      setFree(false);
      S.stopT = 0;
      S.lag = null;
      S.talk = null;
      S.camX = clamp(S.player.x - VIEW_COLS * 0.32, 0, Math.max(0, S.width - VIEW_COLS));
      S.camY = clamp(S.player.y - H / 2, 0, S.grid.length - H);
      S.effect = null;
      S.effectT = 0;
      S.flying = false;
      setBoost(false);
      S.rot = 0;
      S.coyote = 0;
      S.buffer = 0;
      S.particles = [];
      S.deadT = 0;
      S.attempts++;
      attEl.textContent = "Attempt " + S.attempts;
      counter?.attempt();
      if (!offPage) window.BDUsage?.tried();
      msgSlot.innerHTML = "";
      jumpBtn.disabled = false;
      S.knock = 0;
      S.thrown = 0;
      S.boss = null;
      if (S.inBoss) startBoss();
      if (hero === CAT_LOOK && petBase === "petCat" && window.BDMusic.playing === "meow") window.BDBadges.earn("cat");
    };

    Object.assign(P, {
      bag, bossMax, canvas, chain, ctx, endlessOver, endRun, fill, fromEditor, hasEyes,
      hasPearls, hasRods, hero, jumpBtn, level, megaAt, megaEl, megaTimes, moveProps, msgSlot,
      onExit, pctEl, pet, petBase, reset, scoreEl, setBoost, setFree, shieldEl, showBoost,
      setPlace, showItems, sword, tellOnce, trail, TS, VIEW_COLS
    });
    Object.defineProperty(P, "notes", { get: () => S.notes }); // the settings where you are now
    // the boss fights (the TNT Mech and The Glitch) (blockdash-play-bosses.js)
    const bosses = window.BDPlayBosses(S, P, BD);
    Object.assign(P, bosses);
    const { startBoss } = bosses;

    // dying and winning, explosions and sparkles, and Blink teleports (blockdash-play-life.js)
    const life = window.BDPlayLife(S, P, BD);
    Object.assign(P, life);

    // things that move and hurt you (lava, shooters, mobs, blazes, Watchers) (blockdash-play-hazards.js)
    const hazards = window.BDPlayHazards(S, P, BD);
    Object.assign(P, hazards);

    // the Sift: its portals, floating souls and corrupted mobs (blockdash-play-sift.js)
    Object.assign(P, window.BDPlaySift(S, P, BD));
    // sculk sensors and the darkness they bring (blockdash-play-sculk.js)
    Object.assign(P, window.BDPlaySculk(S, P, BD));
    // the Dark essence and its end animation (blockdash-play-essence.js)
    Object.assign(P, window.BDPlayEssence(S, P, BD));
    // the Glitchy link and the world of 1s and 0s (blockdash-play-code.js)
    Object.assign(P, window.BDPlayCode(S, P, BD));
    // the Secret code screen, which un-technofies the world (blockdash-play-untech.js)
    Object.assign(P, window.BDPlayUntech(S, P, BD));

    // the Mysterious potion and the Tiny arena (blockdash-play-tiny.js)
    Object.assign(P, window.BDPlayTiny(S, P, BD));

    // Code 0, the forbidden code (blockdash-play-code0.js)
    Object.assign(P, window.BDPlayCode0(S, P, BD));

    // Flying cats: throw one a fish and it gives you a diamond (blockdash-play-flycat.js)
    Object.assign(P, window.BDPlayFlyCat(S, P, BD));
    // the Giant robot (blockdash-play-giantbot.js)
    Object.assign(P, window.BDPlayGiantBot(S, P, BD));
    // the Mega cat block (blockdash-play-megacat.js)
    Object.assign(P, window.BDPlayMegaCat(S, P, BD));
    if (P.swordBtn) padRow.appendChild(P.swordBtn);
    // the Stamper and the Conveyor belt (blockdash-play-stamper.js)
    Object.assign(P, window.BDPlayStamper(S, P, BD));
    // The Weird Update's special blocks (blockdash-weirdblocks.js)
    Object.assign(P, window.BDWeirdBlocks(S, P, BD));
    if (P.fishEl) { hud.insertBefore(P.fishEl, pctEl); padRow.appendChild(P.fishBtn); }

    // Creative mode: flying, free move, placing blocks and lasers (blockdash-play-creative.js)
    if (S.creative) {
      Object.assign(P, window.BDPlayCreative(S, P, BD));
      canvas.after(P.creativeBar);
      padRow.appendChild(P.laserBtn);
      padRow.appendChild(P.ultraBtn);
      const hint = panel.querySelector(".hint");
      if (hint) hint.textContent = "🎨 Creative: hold jump to fly, ◀ ▶ or the arrow keys to move. Click or tap an empty square " +
        "to place the block picked in the bar (scroll or click to pick, Next ▶ for more). E, Enter or 🔫 shoots a laser. You can't lose, " +
        "and wins give no coins or badges.";
    }

    // Daddy mode's fake glitches (blockdash-play-prank.js)
    Object.assign(P, window.BDPlayPrank(S, P, BD));

    // how the player moves each step (running, jumping, doors and what you touch) (blockdash-play-physics.js)
    const physics = window.BDPlayPhysics(S, P, BD);
    Object.assign(P, physics);
    const { pressJump, update } = physics;

    // drawing each frame (level, player, pet, ghost, mobs, bosses and the HUD) (blockdash-play-draw.js)
    const draw = window.BDPlayDraw(S, P, BD);
    Object.assign(P, draw);
    const { render, drawTitle, TITLE_T } = draw;

    // The level's name, big on the screen, slowly disappearing; then the level
    // starts (his idea). Once each time you open a level, not every time you
    // lose. Jump skips it. (The replay test turns it off.)
    let titleT = window.BD_NO_TITLE ? TITLE_T : 0;
    const titleOn = () => titleT < TITLE_T || P.seeping(); // (or the darkness is still seeping away)
    const skipTitle = () => { titleT = TITLE_T; P.endSeep(); };

    // --- loop ---
    const STEP = 1 / 120;
    let acc = 0;
    let last = performance.now();
    let raf = null;
    let running = true;

    // the Lag block (LAG_BEATS): counts game time, and freezes when a beat is up
    const frozen = () => !!S.lag && S.state === "run" && S.lag.hold > 0;
    const lagStep = () => {
      const l = S.lag;
      if (!l || S.state !== "run") return;
      l.left -= STEP;
      if (l.left <= 0) { S.lag = null; return; }
      l.run += STEP;
      const [run, hold] = LAG_BEATS[l.beat % LAG_BEATS.length];
      if (l.run >= run) { l.run = 0; l.beat++; l.hold = hold; }
    };

    let adSeen = false;
    const loop = (now) => {
      if (!running) return;
      // The Weird Update: an ad each time you lose, once the boom is over (blockdash-weirdads.js)
      if (P.weird && S.state !== "dead") adSeen = false;
      else if (P.weird && !adSeen && S.deadT > 0.7) { adSeen = true; window.BDWeirdAds.show(); }
      if (paused || window.BDWeirdAds.showing()) { last = now; raf = requestAnimationFrame(loop); return; }
      let dt = (now - last) / 1000;
      last = now;
      if (dt > 0.1) dt = 0.1;
      if (titleOn()) { // the level waits behind its name
        titleT += dt;
        P.seep(dt);
        render();
        if (titleT < TITLE_T) drawTitle(level.name, titleT);
        raf = requestAnimationFrame(loop);
        return;
      }
      if (frozen()) { // nothing moves and nothing is drawn: the last picture stays up
        S.lag.hold -= dt;
        S.lag.owed += dt;
        raf = requestAnimationFrame(loop);
        return;
      }
      if (S.lag) {
        const more = Math.min(S.lag.owed, dt * LAG_CATCH_UP);
        S.lag.owed -= more;
        dt += more;
      }
      let rush = 1;
      if (S.prank) { // Daddy mode: the level slowly gets faster, but not while a wither rose slows you
        const slowed = S.effect === "slow";
        if (S.state === "run") {
          if (slowed) S.prankSlow = (S.prankSlow || 0) + dt;
          else S.prankT = (S.prankT || 0) + dt;
        }
        if (!slowed) rush = 1 + (PRANK_TOP - 1) * Math.min(1, (S.prankT || 0) / PRANK_RAMP);
      }
      acc += dt * MODE.time * rush; // slow motion (noob) or fast-forward (hard, pro)
      let guard = 0;
      while (acc >= STEP && guard++ < 30 && !frozen()) { update(STEP); afterStep(); acc -= STEP; lagStep(); }
      render();
      if (S.creative) P.creativeDraw();
      window.BDMusic.boss(S.inBoss && S.state !== "win" ? (level.glitch ? "glitch" : true) : false);
      raf = requestAnimationFrame(loop);
    };

    const release = (e) => { if (e.pointerId === jumpPointer) { jumpPointer = null; S.holding = false; } };
    // switched to another window: it won't hear the keys come up
    const letGo = () => { jumpPointer = null; S.holding = S.moveL = S.moveR = false; };
    const stopHolds = () => {
      window.removeEventListener("pointerup", release);
      window.removeEventListener("pointercancel", release);
      window.removeEventListener("blur", letGo);
    };

    const stop = () => {
      stopHolds();
      if (!offPage) window.BDPhone?.leave();
      running = false;
      cancelAnimationFrame(raf);
      if (S.run && endRun(false)) ghostBonus();
      window.BDMusic.boss(false);
      window.BDMusic.level(null);
      window.removeEventListener("keydown", onKeyDown);
      window.removeEventListener("keyup", onKeyUp);
    };

    // rune mode (type C O O L C A T): see makeRuneMode
    const runeMode = makeRuneMode();
    canvas.after(runeMode.line);
    const typeRune = runeMode.type;

    const onKeyDown = (e) => {
      // P or Esc: pause and go on
      if ((e.key === "p" || e.key === "P" || e.key === "Escape") && !e.repeat && S.state !== "win") {
        e.preventDefault();
        setPaused(!paused, "key");
        return;
      }
      if (paused) return;
      if (!e.repeat) typeRune(e.key);
      if (titleOn() && !/^(Arrow(Left|Right)|[adAD])$/.test(e.key)) { // (which way you're holding still counts)
        if ([" ", "ArrowUp", "w", "W", "Enter"].includes(e.key)) { e.preventDefault(); if (!e.repeat) skipTitle(); }
        return;
      }
      if (S.mini && P.miniKey(e.key, true)) { e.preventDefault(); return; }
      if ((e.key === "e" || e.key === "E" || e.key === "Enter") && !e.repeat && P.throwFish()) { e.preventDefault(); return; }
      if ((e.key === "s" || e.key === "S") && !e.repeat && P.swingAtGiant()) { e.preventDefault(); return; } // S for sword
      if (S.creative && P.creativeKey(e)) return;
      if (e.key === " " || e.key === "ArrowUp" || e.key === "w" || e.key === "W") {
        e.preventDefault();
        if (e.repeat || S.holding) return;
        if (!pressJump()) S.holding = true;
      } else if (e.key === "ArrowLeft" || e.key === "a" || e.key === "A") {
        S.moveL = true;
      } else if (e.key === "ArrowRight" || e.key === "d" || e.key === "D") {
        S.moveR = true;
      } else if (e.key === "Shift") {
        boost();
      }
    };
    const onKeyUp = (e) => {
      if (S.mini && P.miniKey(e.key, false)) return;
      if (e.key === " " || e.key === "ArrowUp" || e.key === "w" || e.key === "W") S.holding = false;
      else if (e.key === "ArrowLeft" || e.key === "a" || e.key === "A") S.moveL = false;
      else if (e.key === "ArrowRight" || e.key === "d" || e.key === "D") S.moveR = false;
    };
    window.addEventListener("keydown", onKeyDown);
    window.addEventListener("keyup", onKeyUp);

    // Where on the game's picture a tap is, in canvas pixels, or null if it's
    // beside the picture: full screen and on phones, the canvas can be wider or
    // taller than what's drawn in it (object-fit: contain), and it has a border.
    P.tapAt = (e) => {
      const r = canvas.getBoundingClientRect();
      const k = r.width / canvas.offsetWidth || 1; // (the page can be scaled up)
      const w = canvas.clientWidth * k, h = canvas.clientHeight * k;
      const scale = Math.min(w / canvas.width, h / canvas.height);
      if (!(scale > 0)) return null;
      const x = (e.clientX - r.left - canvas.clientLeft * k - (w - canvas.width * scale) / 2) / scale;
      const y = (e.clientY - r.top - canvas.clientTop * k - (h - canvas.height * scale) / 2) / scale;
      return x >= 0 && y >= 0 && x < canvas.width && y < canvas.height ? { x, y } : null;
    };
    // and which square of the level that is
    P.tapSquare = (e) => {
      const at = P.tapAt(e);
      return at && { x: Math.floor(S.camX + at.x / TS / S.zoom), y: Math.floor(S.camY + at.y / TS / S.zoom) };
    };

    // a click on a Cat door next to you (inside a box) uses the door instead of jumping
    const clickedDoor = (e) => {
      if (e.currentTarget !== canvas || S.state !== "run") return false;
      const at = P.tapSquare(e);
      if (!at) return false;
      const { x: gx, y: gy } = at;
      if (!S.grid[gy] || S.grid[gy][gx] !== CAT_DOOR) return false;
      const near = Math.hypot(S.player.x + PLAYER_W / 2 - (gx + 0.5), S.player.y + PLAYER_H / 2 - (gy + 0.5)) < DOOR_REACH;
      if (!S.box) toast("🚪 Cat doors take you out of a box");
      else if (!near) toast("🚪 Get next to the cat door, then click it");
      else P.leaveBox(true);
      return true;
    };
    // Daddy mode: hold a falling TNT and it follows the finger or mouse until you let go
    const spotOf = (e) => {
      const r = canvas.getBoundingClientRect();
      return [S.camX + ((e.clientX - r.left) / r.width) * canvas.width / TS / S.zoom,
        S.camY + ((e.clientY - r.top) / r.height) * canvas.height / TS / S.zoom];
    };
    const grabbedTnt = (e) => {
      if (!S.prank || e.currentTarget !== canvas) return false;
      const tnt = P.grabTnt(...spotOf(e));
      if (!tnt) return false;
      const move = (m) => {
        if (m.pointerId !== e.pointerId) return;
        const [x, y] = spotOf(m);
        tnt.x = x - 0.5;
        tnt.y = Math.min(y - 0.5, H - 2); // not into the floor
      };
      const drop = (u) => {
        if (u.type !== "blur" && u.pointerId !== e.pointerId) return;
        tnt.held = false;
        window.removeEventListener("pointermove", move);
        for (const ev of ["pointerup", "pointercancel", "blur"]) window.removeEventListener(ev, drop);
      };
      window.addEventListener("pointermove", move);
      for (const ev of ["pointerup", "pointercancel", "blur"]) window.addEventListener(ev, drop);
      return true;
    };
    let jumpPointer = null; // the finger or mouse that's holding jump
    const press = (e) => {
      e.preventDefault();
      jumpPointer = e.pointerId;
      if (titleOn()) { skipTitle(); return; }
      if (S.state === "link" && e.currentTarget === canvas) {
        const at = P.tapAt(e);
        if (at) P.clickLink(at.x, at.y);
        return;
      }
      if (clickedDoor(e) || grabbedTnt(e)) return;
      if (S.creative && e.currentTarget === canvas && P.placeBlock(e)) return; // Creative: a click places a block
      if (!pressJump()) S.holding = true;
    };
    const hold = (btn, set) => {
      btn.addEventListener("pointerdown", (e) => { e.preventDefault(); set(true); });
      for (const ev of ["pointerup", "pointercancel", "pointerleave"]) btn.addEventListener(ev, () => set(false));
    };
    hold(leftBtn, (v) => { S.moveL = v; });
    hold(rightBtn, (v) => { S.moveR = v; });
    canvas.addEventListener("pointerdown", press);
    jumpBtn.addEventListener("pointerdown", press);
    // letting go counts anywhere, not just over the game, or you'd keep jumping
    window.addEventListener("pointerup", release);
    window.addEventListener("pointercancel", release);
    window.addEventListener("blur", letGo);
    boostBtn.addEventListener("pointerdown", (e) => { e.preventDefault(); if (!titleOn()) boost(); });

    Object.assign(P, {
      STEP, stop
    });

    reset();
    if (chain && chain.review) {
      // The moderator's review picture (blockdash-share.js): the level drawn the
      // way the game draws it, every effect included, from one end to the other
      // and top to bottom, then nothing runs.
      running = false;
      stopHolds();
      window.removeEventListener("keydown", onKeyDown);
      window.removeEventListener("keyup", onKeyUp);
      if (!offPage) window.BDMusic.level(null);
      P.bare = !!chain.review.bare;
      if (chain.review.camera) { // (levelCamera)
        chain.review.shoot = (x, y) => {
          const to = (v, most) => Math.round(clamp(v, 0, Math.max(0, most)) * TS) / TS;
          S.camX = to(x, S.width - VIEW_COLS);
          S.camY = to(y, S.grid.length - H);
          render();
          return { canvas, x: S.camX, y: S.camY, ts: TS };
        };
        return;
      }
      if (chain.review.start) {
        // just the first screen, as the player sees it when the level starts
        const first = document.createElement("canvas");
        first.width = canvas.width;
        first.height = canvas.height;
        render();
        first.getContext("2d").drawImage(canvas, 0, 0);
        chain.review.canvas = first;
        return;
      }
      const rows = S.grid.length, out = document.createElement("canvas");
      out.width = S.width * TS;
      out.height = Math.max(rows, H) * TS;
      const o = out.getContext("2d");
      for (let cy = 0; ; cy = Math.min(cy + H, rows - H)) {
        for (let cx = 0; ; cx = Math.min(cx + VIEW_COLS, S.width - VIEW_COLS)) {
          S.camX = Math.max(0, cx);
          S.camY = Math.max(0, cy);
          render();
          o.drawImage(canvas, 0, 0, VIEW_COLS * TS, H * TS, S.camX * TS, S.camY * TS, VIEW_COLS * TS, H * TS);
          if (cx >= S.width - VIEW_COLS) break;
        }
        if (cy >= rows - H) break;
      }
      chain.review.canvas = out;
      return;
    }
    loop(performance.now());
  };

  // A picture of a level, drawn by the play screen off the page, so the screen
  // the player is on stays as it is (the gallery's pictures). start: just its
  // first screen; otherwise all of it. bare: without the player and the pet (his
  // pick for the level list's pictures). Gives a canvas.
  const drawOffPage = (level, start, bare) => {
    const page = root;
    root = document.createElement("div");
    const review = { offPage: true, start, bare };
    try {
      showPlay(level, () => {}, true, { review });
    } finally {
      root = page;
    }
    return review.canvas;
  };

  // A camera for photos of a level: shoot(x, y) draws one screen with its top left
  // at that block (or as near as the level's edges allow), and gives { canvas, x,
  // y, ts }. One screen, because clouds and hills scroll slower than the blocks:
  // screens put side by side (drawOffPage) cut them in half where they meet.
  // width: how wide the screen is, in the canvas's pixels.
  const levelCamera = (level, width) => {
    const page = root;
    root = document.createElement("div");
    const review = { offPage: true, camera: true, width, bare: true };
    try {
      showPlay(level, () => {}, true, { review });
    } finally {
      root = page;
    }
    return review.shoot;
  };

  // what blockdash-share.js needs to build its screens and read level codes
  window.BDGame = { root, clear, toast, showMenu, menuTop, showPlay, drawOffPage, levelCamera, normalizeLevel, encodeLevel, decodeLevel, encodeArt, decodeArt,
    el, builtinLevels, ART_COLORS, PLACES, loadLevels, saveLevels };

  // ---------- go ----------
  window.BDMusic.setUpgrades(loadBag().songs);
  window.BDMusic.mine(loadMySongs());
  // blockdash.html?gallery opens Shared Levels (the homepage's portal), when
  // sharing is set up; ?edit&sync scrolls down to the ☁ panel
  const asked = new URLSearchParams(location.search);
  if (!editMode && asked.has("gallery") && window.BDShare && window.BDShare.on()) menuTab = "shared";
  if (editMode && asked.has("sync")) requestAnimationFrame(() => root.querySelector(".sync-panel")?.scrollIntoView());
  showMenu();
})();
