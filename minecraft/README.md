# Block Dash → Minecraft (Bedrock)

Turns Block Dash levels into 3D levels in Minecraft Bedrock, using blocks you
can reshape in Blockbench.

## Make the add-on

1. In Block Dash, open **My levels** and press **⬇ File** on a level. Put the
   `.json` file in `minecraft/levels/`.
2. To use your own drawings: in **Art Studio** press **⬇ Download art**. The
   newest `blockdash-art.json` in Downloads gets used automatically. You can
   also put it here as `minecraft/art.json`.
3. Run `npm run minecraft`.

This puts the packs straight into Minecraft's development pack folders. It also
makes `minecraft/out/BlockDash.mcaddon`, which you can open to install on
another device.

## Play it in Minecraft

1. Make a world (flat is easiest) with **cheats on**. Under **Behavior packs**,
   turn on **Block Dash** (the matching resource pack comes with it).
2. Stand where you want the level and type `/function blockdash/<level name>`,
   for example `/function blockdash/icy_adventure`. The build prints each
   level's command.
3. You get teleported to the level's start.

After you rebuild, leave the world and go back in to see the changes.

## Settings (`settings.json`)

- `depth`: how many blocks deep the 3D level is (default 5). Solid blocks fill
  the whole depth. Things you walk through (items, decorations, spikes) go in
  one random spot. You can also try a depth for one build:
  `npm run minecraft -- --depth 7`.
- `mobs`: Block Dash things that become real Minecraft mobs, by name:
  `"TNT Soldier": "creeper"`.
- `vanilla`: Block Dash blocks that should be a normal Minecraft block instead,
  by name: `"Grass": "minecraft:grass_block"`.

## Blockbench models

Each Block Dash block becomes `blockdash:<name>`. The build lists them, for
example `blockdash:ice_crystal`. They start as cubes (solid blocks) or as two
crossed pictures (things you walk through), painted with the game's art.

To reshape one:

1. In Blockbench: **File → New → Bedrock Block**. Build the model and paint it.
2. **File → Export → Export Bedrock Geometry**. Save it as
   `minecraft/models/<name>.geo.json`, for example `ice_crystal.geo.json`.
3. Save the texture as `minecraft/models/<name>.png`, for example
   `ice_crystal.png`.
4. Run `npm run minecraft` again.

A block model has to fit inside 30×30×30 pixels. A normal block is 16×16×16.

## Game rules inside a level

- Speed IV and Jump Boost II while you're in the level, to match how fast you
  run and how high you jump in Block Dash.
- Invisible barrier walls keep you in the level. If you fall into a pit or
  touch a hazard (spikes, cactus, ice crystals, fire, magma, lava, TNT, hidden
  TNT), you go back to your last save point.
- Slime throws you 5 blocks up, and mega slime about 9. That's why slime and
  ice are Block Dash blocks rather than Minecraft's: Minecraft slime bounces
  its own way, and Minecraft ice is slippery.
- Doors open when you reach them. Keys open locked doors. The End says "You
  win!".
- Mysterious potion: run near it and you're teleported into the level's Tiny
  arena, built giant just behind the level. Every pixel of a block's picture
  is one Minecraft block. The Grow potion curtain at the far end puts you back
  in the level, as far along as you got, like in the game.

The commands are in the level functions and `blockdash/tick`. The rest is in
`game-script.js`.

## Not yet

- Things that move in Block Dash (enemies, pistons, elevators, bosses) are
  still statues. Mobs listed in `mobs` are the exception.
- No shrinking effect when you drink: Bedrock has no size command.
