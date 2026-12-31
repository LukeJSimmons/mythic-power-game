const test = require("node:test");
const assert = require("node:assert");
require("./load.js");
require("./server.js");

const OPEN = { x: 3900, y: 5200 };
const at = ({ x, y } = OPEN) => {
  const things = MAP.things;
  MAP.things = () => [];
  const world = new Valley(findPower("weight-steal-cone-none-rush"), { random: makeRandom(5) });
  MAP.things = things;
  Object.assign(world.hero, { x, y });
  world.lookRound();
  return world;
};
const act = (world, action) => CRAFTING.act(world, world.hero, action);
const station = (world, kind) => world.add(kind, world.hero.x + 60, world.hero.y);
const tick = (world) => world.step(1 / 60, { x: 0, y: 0, aim: 0, distance: 60 });

test("refining is a recipe made beside its workshop", () => {
  for (const [kind, id, raw, made] of [["sawbench", "sawPlanks", "wood", "planks"], ["loom", "weaveCloth", "wood", "cloth"], ["kiln", "fireBrick", "stone", "brick"], ["rack", "dryFish", "fish", "dried-fish"], ["rack", "dryFood", "food", "dried-food"]]) {
    const world = at();
    teachAll(world.hero);
    world.hero.pack = { [raw]: 7 };
    assert.match(act(world, { do: "make", id }).why, /close by/);
    station(world, kind);
    assert.ok(act(world, { do: "make", id }).ok, id);
    assert.deepEqual(world.hero.pack, { [raw]: 2, [made]: 5 });
  }
});

test("hitting a workshop refines nothing, and it takes no law", () => {
  const world = at(), body = station(world, "sawbench");
  world.hero.pack = { wood: 30 };
  for (let i = 0; i < 300; i++) world.step(1 / 60, { x: 0, y: 0, aim: 0, distance: 60, hit: true });
  assert.deepEqual(world.hero.pack, { wood: 30 });
  for (const law of Object.keys(LAWS)) world.change(body, law, 2, 9);
  assert.deepEqual(body.dials, {});
});

test("the workbench is known from the start and building it reveals its recipes", () => {
  const world = at(), { hero } = world;
  assert.ok(RECIPES.knows(hero, "bench"));
  hero.pack = { wood: 6 };
  assert.ok(!RECIPES.knows(hero, "campfire"));
  assert.ok(act(world, { do: "make", id: "bench" }).ok);
  tick(world);
  for (const id of WORKSHOPS.bench) assert.ok(RECIPES.knows(hero, id), id);
  assert.ok(!RECIPES.knows(hero, "raft"));
});

test("a region's material reveals the workshop it builds", () => {
  for (const [item, kinds] of Object.entries(WORKSHOP_MATERIALS)) {
    const world = at();
    tick(world);
    for (const kind of kinds) assert.ok(!RECIPES.knows(world.hero, kind), kind);
    world.give(world.hero, item, 1);
    tick(world);
    for (const kind of kinds) assert.ok(RECIPES.knows(world.hero, kind), kind);
  }
});

test("each recipe is revealed by one workshop, or is a workshop", () => {
  const listed = [...Object.values(WORKSHOPS).flat(), ...Object.keys(WORKSHOPS)];
  assert.deepEqual(listed.sort(), Object.keys(CRAFTS).sort());
});

test("anyone may craft at another's workshop, and only its owner picks it up", () => {
  const world = at(), { hero } = world, saw = world.add("sawbench", hero.x + 60, hero.y, { owner: 7 });
  hero.pack = { wood: 5 };
  tick(world);
  assert.ok(act(world, { do: "make", id: "sawPlanks" }).ok);
  assert.match(act(world, { do: "take" }).why, /someone else's/);
  assert.ok(!saw.gone);
});

test("cooked food is revealed by its workshop and needs a campfire to make", () => {
  const world = at(), { hero } = world;
  station(world, "rack");
  tick(world);
  hero.pack = { "dried-fish": 5, food: 5 };
  assert.match(act(world, { do: "make", id: "trailMeal" }).why, /campfire/);
  world.add("campfire", hero.x, hero.y + 60);
  assert.ok(act(world, { do: "make", id: "trailMeal" }).ok);
});

const reload = (world, change) => {
  const save = JSON.parse(JSON.stringify(world.save()));
  change(save);
  return new Valley(findPower("weight-steal-cone-none-rush"), { random: makeRandom(1), save });
};

test("what an old save knows stays known, with its workshop revealed", () => {
  const again = reload(at(), (save) => Object.assign(save.hero.own.firsts, { "read raft": true, "read springboard": true, "glimpse stew": true }));
  for (const id of ["raft", "springboard", "sawbench", "loom"]) assert.ok(RECIPES.knows(again.hero, id), id);
  assert.ok(!RECIPES.knows(again.hero, "stew"));
});

test("a save from before pages keeps what it shows signs of having made", () => {
  const before = at();
  Object.assign(before.hero, { kit: { trailMeal: 2 }, stores: { brick: 3 }, firsts: { tree: true } });
  before.add("raft", OPEN.x + 200, OPEN.y);
  before.add("campfire", OPEN.x - 200, OPEN.y);
  const { hero } = reload(before, (save) => delete save.hero.own.firsts.pages);
  for (const id of ["trailMeal", "kiln", "raft", "campfire", "stew"]) assert.ok(RECIPES.knows(hero, id), id);
  assert.ok(!RECIPES.knows(hero, "springboard"));
});

const FITTED = { loom: ["reeds", 10], rack: ["cloud-wool", 6], sawbench: ["sky-iron", 4], kiln: ["glow-shard", 4] };

test("fittings in an old save go back to storage once", () => {
  const world = at();
  Object.keys(FITTED).forEach((kind, i) => world.add(kind, OPEN.x + 200 * i, OPEN.y + 200, { reeded: true }));
  const again = reload(reload(world, () => {}), () => {});
  for (const [item, count] of Object.values(FITTED)) assert.equal(goodsCount(again.hero.stores, item) + goodsCount(again.hero.pack, item), count, item);
});

test("in a friends' valley each fitting goes back to whoever owns the station", () => {
  const world = new SharedValley({ random: makeRandom(3) }), ann = "a".repeat(32), bob = "b".repeat(32);
  const first = world.enter(ann, "Ann"), second = world.enter(bob, "Bob");
  world.add("kiln", MAP.start.x + 200, MAP.start.y, { owner: second.seller, reeded: true });
  world.add("loom", MAP.start.x - 200, MAP.start.y, { owner: first.seller, reeded: true });
  const again = new SharedValley({ random: makeRandom(4), save: JSON.parse(JSON.stringify(world.save())) });
  assert.equal(again.profiles.get(bob).stores["glow-shard"], 4);
  assert.equal(again.profiles.get(ann).stores.reeds, 10);
  assert.ok(!again.profiles.get(ann).stores["glow-shard"]);
});

test("a raft wears from being steered, keeps its wear when picked up, and breaks", () => {
  const world = at(), body = station(world, "raft");
  body.wear = 100;
  Object.assign(world.hero, { x: body.x, y: body.y });
  assert.ok(act(world, { do: "take" }).ok);
  assert.deepEqual(world.hero.worn.raft, [100]);
  const springboard = station(world, "springboard");
  springboard.wear = CRAFT_WEARS.springboard - 1;
  Object.assign(world.hero, { x: springboard.x, y: springboard.y, z: 0, vz: 0, wish: { x: 1, y: 0 } });
  craftThrows(world, springboard);
  assert.ok(springboard.gone);
});
