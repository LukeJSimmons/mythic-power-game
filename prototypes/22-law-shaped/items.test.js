const test = require("node:test");
const assert = require("node:assert");
require("./load.js");
require("./server.js");

const still = { x: 0, y: 0, aim: 0, distance: 60 };
const run = (world, seconds) => { for (let i = 0; i < seconds * 60; i++) world.step(1 / 60, still); };
const OPEN = { x: 2400, y: 6000 };
const power = (law) => findPower(`${law}-steal-cone-none-rush`);
const copy = (value) => JSON.parse(JSON.stringify(value));
function at(law) {
  const things = MAP.things;
  MAP.things = () => [];
  const world = new Valley(power(law), { random: makeRandom(3) });
  MAP.things = things;
  Object.assign(world.hero, OPEN);
  teachAll(world.hero);
  world.lookRound();
  return world;
}
const act = (world, action, hero = world.hero) => CRAFTING.act(world, hero, action);
function made(law, way, id = "raft") {
  const world = at(law);
  for (const [i, kind] of ["bench", "sawbench"].entries()) world.add(kind, OPEN.x + 60, OPEN.y + i * 60);
  world.hero.pack = Object.fromEntries(CRAFT_GOODS.map((item) => [item, 99]));
  assert.ok(act(world, { do: "make", id, way }).ok);
  return { world, key: Object.keys(world.hero.kit)[0] };
}
const laid = (law, way, kind = "raft", far = 300) => {
  const world = at(law);
  return { world, item: world.add(kind, OPEN.x + far, OPEN.y, { make: `${law}:${way}:0`, holder: 0 }) };
};

test("a campfire, trap or raft takes its maker's law, at the end I choose", () => {
  for (const id of ["campfire", "fishtrap", "raft"]) assert.equal(made("size", "low", id).key, `${id}@size:low:0`);
  assert.equal(made("weight", undefined).key, "raft@weight:high:0");
  assert.equal(made("weight", "low", "fence").key, "fence");
  assert.equal(itemName("raft@weight:low:0"), "Raft (light)");
});

test("two powers make visibly different rafts, and a reload keeps them", () => {
  const big = laid("size", "high"), ghostly = laid("solidity", "low");
  for (const { world } of [big, ghostly]) run(world, 1);
  assert.ok(big.item.scale > 1.2 && !big.item.ghost);
  assert.ok(ghostly.item.ghost && ghostly.item.scale === 1);
  for (let i = 0; i < 60; i++) {
    ghostly.world.step(1 / 60, still);
    assert.ok(ghostly.item.ghost);
  }
  for (const { world, item } of [big, ghostly]) {
    const again = new Valley(power("weight"), { save: copy(world.save()) });
    run(again, 1);
    const back = again.bodies.find((body) => body.kind === "raft");
    assert.deepEqual([back.make, back.holder, back.scale, back.ghost], [item.make, 0, item.scale, item.ghost]);
  }
});

test("an item passes its law to whatever is near, its maker too, and to nothing far off", () => {
  const { world, item } = laid("size", "high", "campfire", 50);
  const near = world.add("boulder", item.x + 60, item.y), far = world.add("boulder", item.x + 400, item.y);
  run(world, 1);
  assert.ok(near.scale > 1 && world.hero.scale > 1);
  assert.equal(far.scale, 1);
  near.x = item.x + 500;
  run(world, 2);
  assert.equal(near.scale, 1);
});

test("two items of one law never push past double, and items leave each other alone", () => {
  const { world, item } = laid("weight", "high", "campfire", 60);
  const more = [1, 2].map((i) => world.add("campfire", item.x, item.y + i * 40, { make: "weight:high:0", holder: 0 }));
  const other = world.add("campfire", item.x + 40, item.y, { make: "size:high:0", holder: 0 });
  const boulder = world.add("boulder", item.x + 20, item.y + 20);
  run(world, 1);
  assert.equal(boulder.dials.weight.target, LIMIT);
  assert.ok([item, ...more].every((one) => one.scale === 1 && one.dials.weight.target === 1));
  assert.equal(other.dials.weight?.target ?? 0, 0);
});

test("a hit bends a placed item for a while, then its own law comes back", () => {
  const { world, item } = laid("size", "high", "raft");
  run(world, 1);
  world.as(world.hero, () => world.change(item, "size", -1, 2));
  run(world, 1);
  assert.ok(item.scale < 1);
  run(world, 2);
  assert.ok(item.scale > 1.2);
});

test("an item from an old save has no law", () => {
  const world = at("size"), raft = world.add("raft", OPEN.x + 100, OPEN.y);
  run(world, 1);
  assert.equal(raft.scale, 1);
  assert.equal(Object.keys(raft.dials).length, 0);
});

test("picking an item up keeps its law, and only its owner can", () => {
  const world = at("size");
  world.hero.seller = 0;
  world.hero.kit = { "campfire@size:low:0": 1 };
  assert.ok(act(world, { do: "hold", id: "campfire" }).ok);
  run(world, 0.1);
  const { x, y, angle, ok, why } = world.hero.placing;
  assert.ok(ok, why);
  assert.ok(act(world, { do: "place", x, y, angle }).ok);
  const friend = world.addPlayer(power("weight"), { seller: 7 });
  Object.assign(friend, { x, y });
  run(world, 0.5);
  assert.ok(!act(world, { do: "take" }, friend).ok);
  Object.assign(world.hero, { x, y });
  assert.ok(act(world, { do: "take" }).ok);
  assert.deepEqual(world.hero.kit, { "campfire@size:low:0": 1 });
});

test("a ghostly raft still carries me", () => {
  const { world, item } = laid("solidity", "low", "raft", 0);
  let x = MAP.lake.island.x - 900;
  while (!MAP.isDeep(x, MAP.lake.island.y)) x += 20;
  Object.assign(item, { x, y: MAP.lake.island.y });
  Object.assign(world.hero, { x, y: MAP.lake.island.y });
  world.lookRound();
  run(world, 1);
  assert.ok(item.ghost && !world.hero.down && !world.hero.washing);
});

test("a law item goes through the swap chest with its law", () => {
  const world = at("size"), friend = world.addPlayer(power("weight"), { seller: 7 });
  Object.assign(world.hero, { seller: 0, x: MAP.home.x - 350, y: MAP.home.y - 50, kit: { "raft@size:high:0": 1 } });
  Object.assign(friend, { x: world.hero.x, y: world.hero.y, kit: { raft: 1 } });
  assert.ok(act(world, { do: "offer", give: "raft@size:high:0", count: 1, want: "raft", wantCount: 1 }).ok);
  assert.ok(act(world, { do: "accept", offer: world.offers[0].id }, friend).ok);
  assert.deepEqual(friend.kit, { "raft@size:high:0": 1 });
  assert.deepEqual(world.hero.kit, { raft: 1 });
});

test("a friends save keeps law items, and a friend sees them", () => {
  const world = new SharedValley({ random: makeRandom(9) }), reporter = new Reporter(world), mirror = new Mirror();
  const key = "a".repeat(20), ann = world.enter(key, "Ann");
  ann.kit = { "raft@size:high:0": 2 };
  const raft = world.add("raft", ann.x + 150, ann.y, { make: "size:high:0", holder: ann.seller });
  world.step(1 / 60);
  reporter.look();
  mirror.take(copy(reporter.newsFor({ hero: ann })));
  assert.equal(mirror.bodies.get(raft.id).make, "size:high:0");
  assert.deepEqual(mirror.world.hero.kit, ann.kit);
  world.leave(ann);
  const again = new SharedValley({ random: makeRandom(9), save: copy(world.save()) });
  assert.deepEqual(again.enter(key, "Ann").kit, { "raft@size:high:0": 2 });
  assert.equal(again.bodies.find((body) => body.kind === "raft").make, "size:high:0");
});
