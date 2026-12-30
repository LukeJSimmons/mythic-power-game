const test = require("node:test");
const assert = require("node:assert");
require("./load.js");

const still = { x: 0, y: 0, aim: 0, distance: 100 };
const { island } = MAP.lake;
const start = () => new Valley(findPower("weight-steal-cone-none-rush"), { random: makeRandom(3) });
const run = (world, seconds, input = still) => { for (let i = 0; i < seconds * 60; i++) world.step(1 / 60, input); };
function at(x, y, world = start()) {
  Object.assign(world.hero, { x, y });
  world.lookRound();
  return world;
}
const deep = { x: island.x, y: island.y - island.r - 300 };
const shore = (x) => ({ x, y: MAP.shore(x) + 60 });
const all = (world) => world.save().things;

test("the island lies across deep water, with shallows round every shore", () => {
  assert.ok(MAP.isDeep(deep.x, deep.y) && MAP.regionAt(deep.x, deep.y) === "lake");
  assert.ok(!MAP.isWater(island.x, island.y) && MAP.isIsland(island.x, island.y));
  for (const { x, y } of [shore(deep.x), { x: island.x, y: island.y - island.r - 60 }]) assert.ok(MAP.isWater(x, y) && !MAP.isDeep(x, y));
  for (let x = 100; x < MAP.width; x += 100) assert.ok(MAP.isWater(x, MAP.shore(x) + 20) && !MAP.isDeep(x, MAP.shore(x) + 20), `${x}`);
});

test("swimming out, from either side, ends back on the home shore", () => {
  for (const from of [deep, { x: island.x, y: island.y + island.r + 200 }, { x: island.x + island.r + 200, y: island.y }]) {
    const world = at(from.x, from.y);
    run(world, 8);
    assert.ok(!MAP.isDeep(world.hero.x, world.hero.y) && !MAP.isIsland(world.hero.x, world.hero.y) && world.hero.y < island.y, `${from.x}, ${from.y}`);
    assert.ok(!world.hero.title);
  }
});

test("a raft holds me on deep water and the current carries us both", () => {
  const world = at(deep.x, deep.y), raft = world.add("raft", deep.x, deep.y);
  run(world, 3);
  assert.ok(Math.hypot(raft.x - deep.x, raft.y - deep.y) > 150);
  assert.ok(gap(world.hero, raft) < raft.r);
  assert.ok(!raft.wear);
});

test("a raft that falls apart mid-lake still lets me get back", () => {
  const world = at(deep.x, deep.y), raft = world.add("raft", deep.x, deep.y, { wear: CRAFT_WEARS.raft - 0.1 });
  run(world, 1, { ...still, x: 1 });
  assert.ok(raft.gone);
  run(world, 5);
  assert.ok(!MAP.isDeep(world.hero.x, world.hero.y) && world.hero.y < MAP.shore(world.hero.x) + 130);
});

test("a raft left in the shallows stays put", () => {
  const spot = shore(deep.x), world = at(spot.x, spot.y - 300), raft = world.add("raft", spot.x, spot.y);
  run(world, 3);
  assert.deepEqual([raft.x, raft.y], [spot.x, spot.y]);
});

test("things drift on while nobody is near", () => {
  const world = at(deep.x, deep.y);
  world.add("raft", deep.x + 100, deep.y);
  at(MAP.start.x, MAP.start.y, world);
  world.time += 20;
  at(deep.x, deep.y, world);
  const raft = world.bodies.find(({ kind }) => kind === "raft");
  assert.ok(Math.hypot(raft.x - deep.x - 100, raft.y - deep.y) > 500);
  assert.ok(MAP.isDeep(raft.x, raft.y));
});

test("only a raft or a catch can go on the deep water", () => {
  const world = at(deep.x, deep.y - 100);
  for (const [id, isAllowed] of [["planks", false], ["fishtrap", true], ["raft", true]]) {
    for (const body of world.bodies) if (body.made) body.gone = true;
    world.bodies = world.bodies.filter((body) => !body.gone);
    Object.assign(world.hero, { kit: { [id]: 1 }, holding: id });
    const { ok, why } = CRAFTING.act(world, world.hero, { do: "place", x: deep.x, y: deep.y, angle: 0 });
    assert.equal(ok, isAllowed, `${id} ${why}`);
  }
});

test("reaching the island earns a title once, and then the ferry", () => {
  const [home, far] = OUTLANDS.stillwater.shortcut.ends;
  const world = at(home.x, home.y);
  run(world, 2);
  assert.ok(gap(world.hero, home) < 5);
  at(island.x, island.y, world);
  run(world, 0.2);
  assert.equal(world.hero.title, "Lake-crosser");
  assert.ok(world.hero.firsts["crossed stillwater"]);
  at(home.x, home.y, world);
  run(world, 2);
  assert.ok(gap(world.hero, far) < 5, "ferried");
  run(world, 3);
  assert.ok(gap(world.hero, far) < 5, "it doesn't send me straight back");
  assert.ok(!MAP.isWater(far.x, far.y) && !MAP.isWater(home.x, home.y));
});

test("reeds and pearls are plain goods, got only at Stillwater", () => {
  const world = at(island.x, island.y);
  for (const kind of ["reed", "shell"]) {
    const thing = world.bodies.find((body) => body.kind === kind);
    world.change(thing, "weight", -2, 5);
    world.as(world.hero, () => world.hurt(thing, 999, "hit"));
  }
  assert.deepEqual([...new Set(world.bodies.filter(({ kind }) => kind === "chunk").map(({ item }) => item))].sort(), ["pearls", "reeds"]);
  assert.ok(all(start()).filter(({ kind }) => kind === "reed" || kind === "shell").every(({ x, y }) => gap({ x, y }, island) < 900));
});

test("a valley saved before Stillwater gains it once", () => {
  const save = JSON.parse(JSON.stringify(start().save()));
  const old = { ...save, seeded: undefined, things: save.things.filter(({ kind }) => kind !== "reed" && kind !== "shell") };
  const again = new Valley(findPower(save.hero.power), { random: makeRandom(3), save: old });
  const twice = new Valley(findPower(save.hero.power), { random: makeRandom(3), save: JSON.parse(JSON.stringify(again.save())) });
  for (const world of [again, twice]) assert.equal(all(world).filter(({ kind }) => kind === "reed").length, 16);
});

test("chosen reeds are threaded into a loom, which then weaves more", () => {
  const world = at(MAP.home.x - 350, MAP.home.y - 50), { hero } = world, loom = world.add("loom", hero.x + 60, hero.y);
  const strike = (times) => { for (let i = 0; i < times; i++) stationStruck(world, hero, loom); };
  Object.assign(hero, { pack: { wood: 30, reeds: 9 }, stores: {}, loading: ["reeds"] });
  strike(3);
  assert.equal(hero.pack.reeds, 9);
  assert.ok(!loom.reeded);
  hero.pack.reeds = 10;
  strike(3);
  assert.ok(loom.reeded);
  assert.equal(hero.pack.reeds, undefined);
  strike(3);
  assert.equal(hero.pack.cloth, 8);
  assert.ok(all(world).some(({ kind, reeded }) => kind === "loom" && reeded));
  CRAFTING.act(world, hero, { do: "take" });
  assert.equal(hero.pack.reeds, 10);
});

test("the springboard asks for its key grade", () => {
  assert.deepEqual(Object.keys(CRAFTS.springboard.cost).map(goodsGrade), [2, 2]);
  assert.deepEqual(Object.keys(CRAFTS.raft.cost).map(goodsGrade), [1, 1]);
});
