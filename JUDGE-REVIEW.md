# JUDGE-REVIEW — Emberfall Vale (best-survival-game-20261130-2200)

Reviewed against the bounty judge criteria, most important first.
Verdict first, then the evidence per criterion.

## Verdict: PRIZE LINE

The entry is a complete, playable survival game whose screenshots show
every element of criterion 1 at a glance, with gathering that leads to
crafting that answers the night threat, and a clean one-job-per-file
structure. It should rank in the paid places.

## 1. Complete survival game, shown in screenshots — STRONG

- Cover (1-day.jpg): the ranger beside a pine being chopped, health and
  hunger bars, the four-slot pack (wood/stone/berry/fibre), a wolf in the
  distance, day sky, pond and flowers.
- 2-night.jpg: full darkness, moon and stars, a lit campfire with stone
  ring, the ranger's torch, three wolves held at the fire's edge, rain.
- 3-build.jpg: dusk, a campfire and two fence posts already built, the
  ranger mid-chop with a gather progress ring.
- 4-craft.jpg: the recipe panel open over the vale (torch, campfire,
  fence, eat a berry), each with its cost and what it answers.
- Every required element is in play, not just in the shots: day/night
  cycle, health + hunger, inventory, gathering, building, threat.

## 2. Fun and depth — STRONG

- Gathering leads to crafting that answers a danger: wood + fibre become
  a torch, wood + stone become a campfire, wood becomes a fence — each
  one changes how the night plays.
- The day-night rhythm changes what is safe: rabbits and gathering by
  day, wolves that spawn and hunt only at night, firelight as the safe
  zone, warmth by the fire slowly healing the ranger.
- Choices spend one resource to save another: berries are food or nothing
  (eating is the only heal away from fire), wood is a torch or a fence
  or a campfire, and every build costs the same wood you need for light.

## 3. Feel and polish — GOOD

- Responsive WASD movement with camera follow; mouse-hold gathering
  with a visible progress ring and instant pickup feedback.
- Hits read instantly: wolf bites flash the screen red, pickups chime,
  crafting plays a two-note cue, howls warn before wolves arrive.
- The camera follows the player and the night lighting shows the fire's
  safe radius, so danger is visible before it arrives.
- Weakness: wolves have no health bar and no death — they flee, never
  die, so combat is scaring, not fighting. Acceptable for a survival
  game, but a player expecting a fight may notice.

## 4. Look and originality — GOOD

- Original name, art and sounds: canvas-drawn pines, pond, flowers,
  cloak-and-hood ranger, grey wolves with red eyes, rabbits; all sounds
  synthesized in WebAudio; no copied names, characters or art.
- Weather (drifting clouds, rain), moon, stars, firelight glow and a HUD
  painted in the same wood-and-parchment colours as the world.
- Weakness: the art is flat 2D shapes rather than textured sprites, and
  the vale's grass uses a repeating patch pattern a keen eye can spot.

## 5. Structure — STRONG

- `game/src/` is split by job with names that say what each file does:
  config, random, world, player, creatures, craft, input, audio,
  render, shots, main. The judge's source outline reads as a survival
  game at once.
- `main.ts` is fresh code that copies `game/` and `screenshots/` and
  writes the dossier with the kit's `buildDossier`; vendor file is the
  kit copy unchanged.

## Honest weaknesses

- Wolves flee rather than die; there is no melee combat beyond scaring.
- No cooking, no shelter roof, no second biome — the vale is one meadow
  with a pond; depth comes from the night loop, not from exploration.
- Difficulty is tuned by feel, not by a played-through balance pass:
  three nights is the win line, and a skilled player may find nights
  1–2 easy once a campfire is up.
- Screenshots are staged with the deterministic `?shot=` presets, which
  is allowed (real renders of the game's own code) but means the cover
  is a composed moment, not a random playthrough frame.

## Checks run

- `main.ts` run twice into `out/` and `out2/`; outputs byte-identical
  (diff -r clean), dossier.json 389,865 bytes, total output 695,594 bytes.
- Play-tested in headless Chrome via CDP input: title → Enter → play;
  WASD moves the ranger; mouse-hold on a tree gathers wood 0 → 4;
  T crafts a torch, C builds a campfire, E eats a berry (2 → 1);
  at night a wolf spawns, closes in and bites (health 100 → 91) with no
  fire, and is repelled by torch/campfire light; dawn counts a survived
  night (nights 0 → 1). No console errors; only local files load
  (no network requests, no favicon 404 after the data: icon was added).
- Screenshots 1280×760 JPEG, each under 256 KiB: 1-day 61,936 B,
  2-night 58,099 B, 3-build 63,358 B, 4-craft 58,465 B.
- One real bug found and fixed in testing: the HUD called
  `canAfford(player, recipe.cost)` while the function takes a recipe —
  it threw every frame and hid the message banner, recipe hints and the
  recipe panel. Fixed, and the four shots were retaken afterwards.
