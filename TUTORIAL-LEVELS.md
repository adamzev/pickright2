# Learn to play: the tutorial pack

Five levels that teach Block Dash, where it's hard to die. All five are playable
drafts now, and everything can change.

**Play them:** run the game from this branch and open `blockdash.html?learn`. They
aren't in the menu yet.

**Change them:** on localhost a linked copy of each is in My Levels by itself
("tutorial level 3"). A new draft takes the place of a copy nobody changed. If you
changed yours, it's left alone and the new draft goes next to it as "(new)".

**The first versions** are kept as alts ("Storm coming (alt)"), in
`docs/blockdash-learn-alts.js` and in My Levels. The jumps in 1, 3, 4 and 5 are the
same in both. The alts are plainer.

## The five levels

One journey: you start on flat land, a storm chases you into a mine, and there's a
chest at the bottom.

| Level | Teaches | Status |
|---|---|---|
| 1. **Flat world** | Jumping, then holding Space to keep jumping | Playable draft |
| 2. **Storm coming** | Wings: hold to climb over the clouds, let go to glide down | Playable draft |
| 3. **Mine entrance** | Slime jumps for you, save points and the first real dangers | Playable draft |
| 4. **Deep mine** | Teleports: Auto teleport first, then Blink | Playable draft |
| 5. **The chest** | Nothing new: everything mixed, with treasure at the end | Playable draft |

## Rules for the pack

- **One new thing per level:** meet it where it's safe, use it, then mix it with
  something you already know.
- **The level does the teaching.** Key hints go on the title screen, not in pop-ups
  while you play. The cheering kitty warns you about new things before you get there,
  and gives a tip if you keep missing a spot.
- **Missing isn't dying.** Theo's **soft spike** squishes, goes *boing* and throws
  you back to try again. Use it in holes and on the front of walls, because running
  into a plain wall kills you.
- **You wear armor and carry a stone sword** in all five (Adam's idea). This armor
  saves you from anything once, spikes too, and comes back at a save point and on
  each new try. There's nothing to hit with the sword yet.
- **Every jump is 4 blocks.** There are no small hops. Obstacles 4 blocks apart on
  flat ground can be cleared by holding Space.

## Notes for each level

**1. Flat world.** One soft spike, a 3-wide hole, then five little holes 4 blocks
apart, which you clear by holding Space.

**2. Storm coming.** Wings build on the holding you just learned. Falling should have
a soft landing. Adam's picture (2026-12-31): old ruins in a storm. You fly over the ones
on the ground and under the ones in the air, and the last one holds the portal. The
taller and broken bits are only background, so there's nothing hidden to bump into. Any
lightning is small and far off in the sky: nothing that hits you, and no flashes.

**3. Mine entrance.** Slime jumps for you, and the title and the cat say so:
1. First, a slime you can't miss carries you over a hole too wide to jump.
2. Then the ride (Adam and Theo's idea, 2026-12-31): slimes bounce you all over the
   screen, a jump course far too hard to do yourself. Press nothing and you're fine.
3. One-block lava you just run over, which the cat tells you too.
4. The first real spikes. The cat warns you before you get there.

Real spikes must look different from soft ones. Rails and mine beams would be new
drawings.

**4. Deep mine.** Auto teleport comes first, because touching it is enough. Blink
needs a **fresh** press of Space while you touch it, and a held press does nothing.
So give Blink a safe room: flat ground with nothing to jump, a wall in the way with
soft spikes on its front, and a Blink on each side. Keep the two kinds apart the first
time.

**5. The chest.** A bit of everything from levels 1 to 4, then the treasure.

## What the drafts filled in

- **Flat world** has a village, and gems that show the path of each jump. The storm
  from level 2 blows in at the very end.
- **Storm coming** has a new Storm background, drawn in code
  (`blockdash-bg-storm.js`). Nothing chases you yet.
- **Mine entrance** has gems at the top of every bounce, mine shafts and waterfalls.
- **Deep mine** is an underground city. Doorways show the two kinds of teleport:
  blue ones work by themselves, purple ones need a press.
- **The chest** is a castle under the ground, with more gold near the end.
- **Mine entrance** is one block high, so you can't jump past the first slime.
- **The chest** stops you, and you press Space to open it. In these levels the prize is
  always good (+200). A Chest in any other level is still a surprise, TNT and all.
- **The blocks behind** are faded in these five levels only, so they look far away.
  Theo's own levels use the background layer as solid walls, so those stay as they were.
- **The title waits for Space every time** in these levels.
- **Checkpoints:** the cat says "TOUCH THE CHECKPOINT TO SAVE!" before the first one, in
  Mine entrance. Jump over one in any of these levels and it says "OOPS! YOU MISSED THE
  CHECKPOINT!" Theo may want his own words for that.
- **Winning:** going past the portal wins too. The cat says "GET TO THE END OR THE
  PORTAL!"
- **Wings are stacked three high,** so nobody can jump over them and get stuck.

## The Warm Up (trying it out)

Adam's idea: call the five levels **The Warm Up** and go from ice to lava. These are
copies in My Levels ("Warm Up 1" to "Warm Up 5"), so the normal five stay as they are.

1. **Flat world:** snow and ice, a new Winter background, icicles on the houses.
2. **Storm coming:** snow at the start, then patches, then grass.
3. **Mine entrance:** green outside. Magma starts to show in the rock near the end.
4. **Deep mine:** the waterfalls are lavafalls, with more lava in the rock as you go.
5. **The chest:** the castle stands on a lake of lava, in the Nether.

- The jumps are the same. Level 5 also has two of level 3's one-block lava holes.
- You can't touch the rest of the lava in levels 4 and 5: it's behind you or under solid rock.

## Still to decide

- How can players tell a soft spike from a real one? A floppy tip, a bright squishy
  color, a jelly wobble, or Theo's own idea.
- Blink or Teleport? The block is named Blink, but the title screen says "JUMP OR
  TELEPORT".
- Do new players start with this pack (and everyone else can skip it), or is it a
  separate "Learn to play" pack?
