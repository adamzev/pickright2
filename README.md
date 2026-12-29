# Pick Right 2

A humorous AI-assisted game project by my 8-year-old.

Play it in your browser: **https://adamzev.github.io/pickright2/**

## What it is

A choose-wisely adventure where most picks end badly. Find a safe house, an axe that doesn't explode, a pet that doesn't eat you, and then build Sir Rock a home — earning resources, dodging fail boxes in a minigame, and trying to please a picky AI.

## Block Dash

A second game on the site, a blocky-sandbox-flavoured auto-runner in the spirit
of rhythm platformers, **plus a level maker**. The menu bar is the same on
every page: Play, Shared Levels, Me, Shop, My Levels, and More (Art, Music,
Pictures). Three links open it on a page:

| Link | Opens |
|---|---|
| `blockdash.html` | Play: the official levels (in `docs/blockdash-levels.js`), back to back |
| `blockdash.html?gallery` | Shared Levels: levels other players shared |
| `blockdash.html?edit` | My Levels: your own levels, saved in your browser, with "Copy & edit" on the official ones under them, then sync and the backup file |

An unofficial fan project with original art. Not affiliated with, endorsed by,
or connected to Mojang, Microsoft, or any other game.

Block rules:

| Block | What it does |
| --- | --- |
| Grass / Stone | Solid ground and walls |
| Deepslate | Tougher stone: solid and dark |
| Spike | Sharp to touch: you tip over and vanish in a puff of smoke |
| Netherrack / Nether bricks | Solid, like Stone, for Nether-themed levels |
| Lava / Fire | Burns you on touch: you go up in flames rather than exploding like TNT |
| Rising / Falling lava | A lava source that stays put and grows new lava upward (or slowly downward) once it's on screen, until it reaches something |
| Shooter | Solid block that fires a star every 2 seconds; stars steer toward you and explode on touch |
| Spawner | Solid cage that lets out a blaze every few seconds (up to 2 at a time). Blazes float near it, drift toward you and shoot straight fireballs. Jump on one to pop it and get its blaze rod; touching it any other way burns |
| Blaze rod | Collectible, counted separately from diamonds (🪄 in the score bar) |
| End stone | Solid, for End levels |
| End TNT | TNT in End colours; same explosion |
| Blink | Press jump (space) while touching it to teleport to the nearest Blink ahead. Never goes backwards. The camera glides there with a short purple fade |
| Watcher | An eye block that looks straight down. Its cone of vision shows as a see-through triangle (red while the eye is open), cut off by solid blocks. The eye opens for 1.2 of every 3 seconds, restarting each attempt; be in the cone while it's open and you're DELETED |
| Staring watcher | Like the Watcher, but its eye never shuts: its cone is always deadly |
| End watcher | Ignores you, even if you run through it, until you jump on it. Then it chases you, a little slower than you run; touching it deletes you |
| Corrupted end watcher | Touching it deletes you even while it's asleep, so you have to jump over or onto it. Jump on it and it chases you, glitching 2 blocks forward every couple of seconds to keep pace |
| Short-legged enderman | When you get within 7 blocks, it teleports to stand 3½ blocks in front of you. Jump on it to beat it; touching it deletes you |
| Ender pearl | Collectible with its own 🔮 counter |
| Eye of ender | Collectible with its own 👁 counter. Also made at a crafting table |
| Crafting table | Run past it and every blaze rod + ender pearl pair you carry becomes an eye of ender |
| Portal frame | Run past it and one of your eyes of ender goes in. A level with frames keeps its Boss portal shut (faded, and you run straight through) until every frame has an eye. Levels with no frames work as before |
| Inventory | Blaze rods, ender pearls and eyes of ender carry over from level to level and between visits (shown on the menu). What you pick up is only kept when you finish the level |
| Slime | Bounces you high — from the top or the side |
| TNT | Instant game over |
| Diamond / Gold / Emerald | Worth 10 / 15 / 20 coins. Coins are the level's score, and join your wallet when you finish the level |
| Megatite | Worth 30 megacoins, the second kind of money |
| Lightning bolt | Super speed for 3 seconds |
| Fake lightning | Looks exactly like Lightning, but does nothing |
| Wither rose | Slows you down for 3 seconds |
| Hidden TNT | Invisible in play (faded in the editor) and explodes on touch. Paint it onto a diamond, bolt, rose, bush or wings to trap that item. |
| Save point | Reach it and later deaths restart you here, with the diamonds you had. Takes your wings off. In the Level Maker you pick which modes each one is for (Noob, Easy, Normal, Hard); Pro has none. |
| Wings + firework | Picked up once: hold jump to fly up, let go to glide, until the next save point |
| Dialog block | Invisible in play. Stops the player and shows the words typed into it in the editor, until they press jump. With the Dialog block picked, tap one that's already there to change its words |
| Stop block | Invisible in play. Holds the player still for a number of seconds set in the editor (2 by default, 0.1 at the least; under 0.5 it doesn't say STOP); lava and creatures keep moving |
| Lag block | Invisible in play. The game pretends to lag for a number of seconds set in the editor (3 by default): the whole picture freezes in short uneven hitches, the same ones every try, and hurries to catch up after each |
| Cool fall | Invisible in play. Touch it and from then on, on big falls (more than 3 blocks; normal jumps look as usual), you fall feet-down with your hands waving in the air and wind lines rushing past, then land in a puff of dust. The hands-up picture is made from whatever look you have on (`armsUp` in `blockdash-art.js`); cats rear up instead. Only looks; you move exactly the same. A save point remembers it |
| Free move block | Invisible in play. Turns off auto-running: move with ◀ ▶ (arrow keys or A/D), walls no longer kill, until the next save point |
| End portal | Finishes the level |
| More blocks (your own) | Extra looks for existing blocks. In the Art Studio, **＋ New block** asks for a name and something to start from (any block, the player, or one of your own); the new block starts as a copy and **acts exactly like what it was started from**, so a blue slime still bounces and an ice spike still poofs you. The Level Maker keeps them all behind one **More blocks** button, which opens a tray; each shows what it acts like in small print. A look started from the player is picked per level with **Player look**. They live with your art in the browser and travel in art codes and art files, not level codes: a level opened without that art shows them as stone. To make them permanent, add the downloaded art to `blockdash-artpack.js` like any other art; shipped ones can be repainted or reset but not deleted |
| Boss platform | Boss arena only. Solid only while the boss's climb stage is on. The Level Maker's **💥 Boss arena** button switches from the level to its one-screen arena, where you can place these and most other blocks. While the arena is showing, the Background buttons set the arena's own background, separate from the level's |
| Boss portal | Use it instead of the End portal. Walking in swaps the level for a one-screen arena: a dragon flies in and is blown up, and the TNT Mech walks out of the smoke (jump skips the intro). You move freely with ◀ ▶. The boss cycles three 9-second attacks: TNT rains down (red marks show where), platforms appear so you can climb up and stomp its head, then its shooter arm fires stars straight at where you are. Five stomps wins the level (fewer with a sword from the Shop); it gets faster after each one. Its spike arm is deadly, and dying restarts the fight, not the level |
| Bush | Decoration only |
| Sand / Sandstone | The Beach's ground and stripy stone |
| Magma | Sits in the floor and burns you like lava |
| Cactus / Ice crystal | Touch one and you're deleted, like a spike |
| Ice | The Ice caves' ground (not slippery) |
| Icicle | Decoration, hanging from the Ice caves' roof |
| Brittle ice | Holds you for a moment after you stand on it, then breaks |
| Yellow wallpaper / Office carpet / Ceiling tile / Pool tile | Liminal spaces: solid blocks for empty, slightly odd places |
| Buzzing light / Exit sign / Infinite hallway / Lonely chair | Liminal spaces: decorations you run past. The hallway is 5 blocks wide and tall, and grows up from the square you place. The light softly dims now and then |
| Wall crack / Big wall crack | Decorations. See-through, so they go over any wall, and they join up when stacked |
| Cutscene | Invisible in play. From its column on, the level is like a movie: black bars with the camera in closer (`CLOSE_UP` in `blockdash-play-essence.js`; `?oldbars` in the address shows it without), no jumping, and the top bar is hidden except Pause. You can still die |
| Glitchy link | Floats in the level showing the game's address. Reach its column and everything stops until you click it (or press jump); then you're in a world of red 1s and 0s that move and flip to green one by one, and go straight on to the next level (or win). It never opens a real page |
| Shadow block / Lighter shadow block | See-through dark squares: whatever is behind them gets darker. In the foreground layer they darken you too |
| Darkest shadow block | Completely black. You still run through it; in the foreground layer it hides you |
| Dark essence | Floating black goo, 3 blocks wide and tall (it grows up from the square you place), that finishes the level: touch it and a creepy end animation plays, then you go straight on to the next level, with no win screen in between (in a level with none after it, you win as usual). That next level starts in the darkness, which seeps away into the ground (jump skips it) |
| Mega TNT / Mega slime / Mega bush | Mega blocks. Mega TNT goes off when you come within a block of it; Mega slime bounces you much higher; Mega bush is a bush in bloom. Each must be bought in the Shop (30 megacoins) before it can be placed in the Level Maker. Anyone can play a level that uses them |
| Doors | Two blocks tall. Normal, Nether, End and Mushroom doors swing open as you reach them; the Mechanical door opens from a couple of blocks away; the Upgraded door needs a Key (found in the same level) |
| Shop | On the menu's Inventory panel. Coin shop: Stone / Iron / Diamond sword (100 / 300 / 1000 coins) cut the boss from 5 stomps to 4 / 3 / 2, and a Shield (150 coins) saves you once from a mob hit (blazes, fireballs, end mobs, the boss), then is used up. Megacoin shop: mega blocks (30 megacoins each). Every ordinary block has a glowing mega version; some have a power: gems pay double, rods/pearls/eyes count double, lightning and wither rose last twice as long, mega lava, fire and End TNT get you from a block away, and mega wings add a ⚡ Boost (button or Shift). 1 megacoin converts to 2 coins and back |
| Start | Where you spawn |

### Two ways levels get made

**In the browser (anyone).** Build in the level maker. Every change saves
itself to localStorage as you go; there's no Save button. Each level also has a
background, picked under its name: Overworld (sky and hills), Nether (netherrack
above and below, ghasts drifting in the distance), Mooshroom realm (giant
mushrooms on a purple-pink sky), The End (stars, floating islands, dark
pillars), End storage rooms (like the Nether, but end stone above and below,
a darker end-stone wall behind, no ghasts) or Deep cave (dark deepslate above
and below, ore glinting in the far wall, big sculk patches that pulse with light). It's saved as `"bg"` in the level; levels without it use Overworld.

**Shipped with the game (us).** Build the levels you want everyone to get, then
open **Level pack tools** at the bottom of My Levels:

- **Download all (.json)** saves every level in My Levels to
  `blockdash-levels.json`; the per-level **File** button saves one. Downloads
  are JSON only, because browsers warn about downloaded `.js` files.
- To ship levels, convert the ones you want from that JSON into
  `docs/blockdash-levels.js` (the same objects inside
  `window.BLOCKDASH_LEVELS = [...]`) and commit. It stays a `.js` file so the
  page can load it without a fetch.
- **Load file** reads a `.json` level, a `.json` array of levels, or an old
  `blockdash-levels.js` pack back into My Levels.

Built-in levels are read-only in the UI; **Copy & edit** drops a copy into My
Levels.

### Art Studio

**More → Art** in the menu bar opens a pixel art editor (blocks, backgrounds, and the
menu buttons' own icons with **＋ New icon**). Players who don't paint just get whatever
art ships in `blockdash-artpack.js`.

Player looks that ship in the art pack (entries with `"base": "player"`) show up
under **Pick your player** on the menu. The pick is remembered in the browser; a
level that sets its own Player look in the Level Maker still uses that one.

**Art code** shares a texture pack as text, like a level code: **Make code**
turns everything painted in this browser into a code (about 2,000 characters
for the whole pack) and copies it; paste one in and press **Use code** to load
someone else's art.

Every
sprite in the game — the player, all ten blocks, the clouds, both explosion
frames — can be repainted pixel by pixel with a paint / fill / rub-out /
grab-colour toolset. Changes save themselves to localStorage as you draw and
show up everywhere the game draws: the level maker palette, the block reference,
and the game itself. **↺ Original** puts one sprite back; **Reset ALL art**
puts everything back.

Sharing art works like sharing levels, under **Art pack tools**:

- **Download art (.json)** saves the painted sprites as `blockdash-art.json`:
  a backup for another device, and the file to ship. To ship it, convert it to
  `docs/blockdash-artpack.js` (`window.BDArtPack = {...};`) and commit;
  everyone who plays gets that art. Whatever a player has painted in their own
  browser still wins over it, and the Art Studio opens on the shipped art.
- **Load art file** reads either format back in.

Once a pack ships, it *is* the original: **↺ Original** and **Reset ALL art**
go back to the pack, not to the art the code draws.

### Files

- `blockdash.html` / `blockdash.css`
- `blockdash.js` — menus, shop, level editor, art studio, storage, pack tools, and
  the play screen's setup, restarts and game loop
- `blockdash-play-*.js` — the rest of the play screen, which `showPlay` in
  `blockdash.js` loads with its shared values (`S`) and helpers (`P`):
  `physics` (moving the player), `hazards` (lava, shooters, mobs, Watchers),
  `life` (dying, winning, effects), `bosses` (TNT Mech, The Glitch), `draw` (each frame)
- `blockdash-art.js` — all the pixel art, isolated so sprites can be swapped for
  PNGs via `BDArt.loadSprites({ g: "art/grass.png", ... })` or repainted via
  `BDArt.getPixels` / `setPixels`
- `blockdash-levels.js` — the official levels, converted from a levels `.json` download
- `blockdash-artpack.js` — the official art, converted from an art `.json` download

### Replay test

`npm install` once, then `npm test` (about 45 seconds). It plays every level,
Endless, the daily level, both bosses and the win screens with scripted key
presses, and checks every frame draws exactly what it did last time
(`tests/replay-golden.json`). Use it to check that a clean-up changed nothing.
When a change *should* alter play (new block, new level, tweaked jump), it will
fail too: check the game in the browser, then `npm run test:update`.

### Browser tests

`npm run test:browser` (a few seconds) plays the game in your installed Chrome,
out of sight, and checks what the other tests can't see: that taps land on the
right square on a phone, that menus scroll, and that fast drags don't leave gaps.

## Versions

- **Web** (`docs/`) — mobile-friendly static site, deployed to GitHub Pages
- **Terminal** (`main.py`) — original Python/curses version

## Running the terminal version

```
python3 main.py
```

## Running the web version locally

```
cd docs && python3 -m http.server 8000
```

Then open http://localhost:8000.

Or start every server at once with `npm run servers`: the game on port 8765,
the robot replay viewer on 8766, and the admin pages on 8790 (from
`../pickright2-backend`; they need `aws login`). Ctrl+C stops them all.
