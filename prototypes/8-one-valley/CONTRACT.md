# Contract for building version 8 in parallel

Read `PLAN.md` for the game and `look/valley.png` for the look. Everyone works in this one folder at once: **touch only your own files**, commit nothing, switch no branch, don't edit other prototypes. Need something changed in another file? Say so in your report.

- Plain browser scripts sharing globals. No modules, packages or build step. `index.html` opens straight from disk. Load order is in `load.js`, which also loads the game (not page or drawing files) into Node for tests.
- Top-level names must be unique across all files, so prefix yours (`mapNoise`, `THING_...`, `foe...`, `skill...`, `paint...`).
- Almost no comments. Short, clear names. No name of one law, bend or skill inside another's code: read body numbers only.
- Laws work by changing numbers on a body: `mass scale r pace walk gravity lift pull bounce impact flung hold ghost toughness slick sticky tall edge bite noise` (see `shape` in `world.js`, and `laws.js`). Neutral: `mass=baseMass`, `scale pace walk gravity impact flung hold toughness bite` 1, `bounce` 0.4, the rest 0.

## Core: `valley.js` (main session), `class Valley extends World`

`new Valley(power, { random, save })`. `world.step(1/60, input)`, input `{ x, y, aim, distance, hit, dash }`. `world.hero`, `world.players`, `world.time` (seconds).

- `world.bodies` holds only awake things: those in areas near a player. Others sleep.
- **Everything loose has `isFoe: true`** (trees, crops, fish, rocks, foes), so every bend works on it unchanged. Only real enemies have `isHostile: true`.
- `world.add(kind, x, y, extra)`; `world.push(body, angle, impulse)`; `world.hurt(body, amount, cause)`; `world.mark({ type, x, y, r, tone, life })` for effects (see `world.js`); `body.gone = true` removes it.
- `world.pay(hero, what, amount)`: a result earned growth. `what` is a kind such as `"tree"`.
- `world.give(hero, item, count)`: into `hero.pack`, e.g. `{ wood: 3 }`. Items: `wood food fish stone ore`. Reaching home moves the pack into `world.stores`.
- `body.by` is the hero who last touched a thing.

## `map.js`: `const MAP`

`{ width: 12000, height: 8000, start, home: { x, y, r }, houses: [{ x, y, size }], river: { points: [[x, y]...], half }, bridges: [{ x, y, length, width, angle }], paths: [[[x, y]...]...], fields: [{ x, y, w, h }], ridge: { edge: [[x, y]...] }, ramps: [{ x, y, r }] }`
and functions `isWater(x, y)` (false on bridges), `isWall(x, y)` (cliff band, except ramps), `isRidge`, `isHome`, `isField`, `regionAt(x, y)` -> `"home" | "field" | "wood" | "river" | "hill" | "ridge" | "meadow"`, `dangerAt(x, y)` -> 0 to 1, `things(random)` -> list of `{ kind, x, y, ...extra }` for the whole valley. These are called for every body every step, so they must be quick.

## `things.js`: `const THINGS`

`THINGS[kind] = { r, hp, mass, grip, rooted, walkSpeed: 0, step(world, body, dt), wake(world, body, seconds), broken(world, body, cause), touched(world, body, hero) }`. All functions optional. Kinds: `tree` (extra `size`, `look: "round" | "pine"`), `stump`, `log`, `crop` (`ripe` 0 to 1), `soil`, `fish`, `boulder` (`ore: true | false`, `size`), `chunk` (`item`, for anything lying about to pick up).
- `step` runs every step while awake. `wake` runs once, with how long it slept. `broken` runs when health reaches 0. `touched` runs while a hero overlaps it.
- `rooted` things never move or leave the ground.

## `foes.js`: `const FOES`, same shape as `THINGS`

plus `hit reach windup rest walkSpeed` and `think(world, foe, dt)`. Also `const DANGER = { step(world, dt), fall(world, hero) }`: wind on the ridge, foes appearing out in the wild, and falling.

## `growth.js`, `skills.js`: `const GROW`, `SKILLS`

- `GROW.pay(world, hero, what, amount)` adds to `hero.earned`, with first-time bonuses, and levels up. `GROW.levelOf(hero)`, `GROW.shareOf(hero)` (0 to 1 towards the next), `GROW.limitOf(hero)` (how far the law goes: 0.8 new to 1.4 at level 10), `GROW.mightOf(hero)` (1 to about 1.6).
- `hero.skills` is a plain object `{ skillId: true }`. `SKILLS[id] = { branch, name, text(power), ...hooks }`. Core calls each hook on every skill the hero has:
  `area(world, hero) -> factor`, `seconds(world, hero, body, seconds) -> seconds`, `target(world, hero, body, target) -> target`, `struck(world, hero, bodies, center, blow)`, `broke(world, hero, body)`, `ended(world, hero, body, law, target)` when a change runs out, `step(world, hero, dt)`.
- `world.change(body, law, target, seconds)` changes a thing by a law. `hero.law` is the hero's own law id. Guard against hooks setting themselves off.

## `panel.js` (growth) : `const PANEL = { mount(element, world), refresh() }`

HTML panel with the power described, level, points left and the skill tree. Own CSS in `panel.css`.

## `draw*.js`: `class Painter`

`new Painter(canvas)`; `painter.draw(world, { aim, distance })` follows `world.hero`; `painter.toWorld(px, py)` -> world `{ x, y }`. The ground is squashed: screen y = `(y - z) * 0.72` before the camera. Must skip whatever is off screen.

**Time:** the whole build has under 25 minutes. Have something that loads within 6 minutes, then improve it. Report by 11:59 at the latest. Reports: under 150 words, with what's done, what's weak and anything needed elsewhere.
