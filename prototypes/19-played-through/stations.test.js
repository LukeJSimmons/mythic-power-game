const test = require("node:test");
const assert = require("node:assert");
require("./load.js");

const home = () => {
  const things = MAP.things;
  MAP.things = () => [];
  const world = new Valley(findPower("weight-steal-cone-none-rush"), { random: makeRandom(5) });
  MAP.things = things;
  Object.assign(world.hero, { x: 2900, y: 6000 });
  world.lookRound();
  return world;
};
const act = (world, action) => CRAFTING.act(world, world.hero, action);
const station = (world, kind) => world.add(kind, world.hero.x + 60, world.hero.y);
const strike = (world, body, times) => { for (let i = 0; i < times; i++) stationStruck(world, world.hero, body); };

test("a few hits refine one load, keeping mark and grade", () => {
  for (const [kind, raw, made] of [["sawbench", "light:3 wood", "light:3 planks"], ["loom", "limp wood", "limp cloth"], ["kiln", "stone", "brick"], ["rack", "fast fish", "fast dried-fish"], ["rack", "food", "dried-food"]]) {
    const world = home(), body = station(world, kind);
    world.hero.pack = { [raw]: 7 };
    strike(world, body, 2);
    assert.deepEqual(world.hero.pack, { [raw]: 7 });
    strike(world, body, 1);
    assert.deepEqual(world.hero.pack, { [raw]: 2, [made]: 5 });
  }
});

test("my own hit works a station", () => {
  const world = home(), body = station(world, "sawbench");
  world.hero.pack = { wood: 5 };
  for (let i = 0; i < 600 && !world.hero.pack.planks && !world.hero.stores.planks; i++) world.step(1 / 60, { x: 0, y: 0, aim: 0, distance: 60, hit: true });
  assert.ok(world.hero.pack.planks || world.hero.stores.planks);
  assert.ok(!body.gone);
});

test("a law that changes speed or size changes the work", () => {
  const world = home(), body = station(world, "sawbench");
  world.hero.pack = { wood: 30 };
  body.pace = 1.5;
  strike(world, body, 2);
  assert.equal(world.hero.pack.planks, 5);
  body.pace = 1;
  body.tall = 2;
  strike(world, body, 3);
  assert.ok(world.hero.pack.planks > 10);
});

test("the chosen goods are worked first", () => {
  const world = home(), body = station(world, "sawbench");
  world.hero.pack = { "light wood": 9, "sticky wood": 5 };
  assert.ok(act(world, { do: "load", id: "sticky wood" }).ok);
  strike(world, body, 3);
  assert.equal(world.hero.pack["sticky planks"], 5);
});

test("the joining table puts two laws' marks in one material at the lower grade", () => {
  const world = home(), table = station(world, "joiner");
  world.hero.pack = { "light:3 cloth": 2, "limp:2 cloth": 2 };
  for (const id of Object.keys(world.hero.pack)) act(world, { do: "load", id });
  strike(world, table, 3);
  assert.equal(world.hero.pack["light+limp:2 cloth"], 1);
  assert.equal(world.hero.pack["light:3 cloth"], 1);
  assert.ok(goodsFits("light+limp:2 cloth", "airy cloth") && goodsFits("light+limp:2 cloth", "sturdy cloth"));
  assert.equal(goodsName("light+limp:2 cloth"), "light, limp cloth (grade 2)");
});

test("joined goods never hold two marks of one law, or more than two", () => {
  assert.ok(!goodsIsKnown("light+heavy wood"));
  assert.ok(!goodsIsKnown("light+sticky+tall wood"));
  assert.ok(!stationJoinable("light wood", "heavy wood"));
  assert.ok(!stationJoinable("light+sticky wood", "tall wood"));
  assert.ok(!stationJoinable("light wood", "tall stone"));
});

test("a joined material fills either slot, or both when there is enough", () => {
  const cost = CRAFTS.raft.cost;
  assert.ok(goodsPlan([{ "light+sticky planks": 5, "sticky wood": 5 }], cost).ok);
  assert.ok(!goodsPlan([{ "light+sticky planks": 5 }], cost).ok);
  assert.ok(goodsPlan([{ "light+sticky stone": 10 }], { "airy stone": 5, "clinging stone": 5 }).ok);
  assert.ok(!goodsPlan([{ "light+sticky stone": 9 }], { "airy stone": 5, "clinging stone": 5 }).ok);
});

test("stations are only built on a plot, and the joining table stays put", () => {
  assert.equal(craftBlocked("kiln", 4000, 5200, []), "This belongs on my plot");
  const world = home();
  assert.equal(world.bodies.filter(({ kind }) => kind === "joiner").length + [...world.areas.values()].flatMap(({ things }) => things).filter(({ kind }) => kind === "joiner").length, 1);
  const table = world.bodies.find(({ kind }) => kind === "joiner");
  Object.assign(world.hero, { x: table.x - 50, y: table.y });
  assert.notEqual(CRAFTING.nearby(world, world.hero)?.kind, "joiner");
  const again = new Valley(findPower("weight-steal-cone-none-rush"), { save: JSON.parse(JSON.stringify(world.save())) });
  assert.equal(again.bodies.filter(({ kind }) => kind === "joiner").length, 1);
});

test("a raft wears from being steered, keeps its wear when picked up, and breaks", () => {
  const world = home(), body = station(world, "raft");
  body.wear = 100;
  Object.assign(world.hero, { x: body.x, y: body.y });
  assert.ok(act(world, { do: "take" }).ok);
  assert.deepEqual(world.hero.worn.raft, [100]);
  const springboard = station(world, "springboard");
  for (let i = 0; i < 1000; i++) world.step(1 / 60, { x: 0, y: 0, aim: 0, distance: 60 });
  assert.equal(springboard.wear, undefined);
  springboard.wear = CRAFT_WEARS.springboard - 1;
  Object.assign(world.hero, { x: springboard.x, y: springboard.y, z: 0, vz: 0, wish: { x: 1, y: 0 } });
  craftThrows(world, springboard);
  assert.ok(springboard.gone);
});

test("a ghostly station says why my hit does nothing", () => {
  const world = home(), body = station(world, "sawbench");
  world.hero.pack = { wood: 5 };
  body.ghost = true;
  strike(world, body, 3);
  assert.deepEqual(world.hero.pack, { wood: 5 });
  assert.ok(world.marks.some((mark) => mark.text === "Ghostly, so my hit passes through"));
});
