const test = require("node:test");
const assert = require("node:assert");
require("./load.js");

const power = () => findPower("weight-steal-cone-none-rush");
const still = { x: 0, y: 0, aim: 0, distance: 100 };
const run = (world, seconds) => { for (let i = 0; i < seconds * 60; i++) world.step(1 / 60, still); };
const act = (world, what) => CRAFTING.act(world, world.hero, { do: what });
const all = (world, kind) => [...world.bodies.filter((body) => body.kind === kind && !body.gone), ...[...world.areas.values()].flatMap(({ things }) => things).filter((thing) => thing.kind === kind)];

function empty(at, options = {}) {
  const things = MAP.things;
  MAP.things = () => [];
  const world = new Valley(power(), { random: makeRandom(5), ...options });
  MAP.things = things;
  Object.assign(world.hero, at);
  world.lookRound();
  return world;
}

const PLOT = MAP.plotCentre(0);
function workshop() {
  const world = empty(PLOT);
  const saw = world.add("sawbench", PLOT.x - 100, PLOT.y), kiln = world.add("kiln", PLOT.x + 100, PLOT.y);
  world.hero.pack = { wood: 100, stone: 100, "spring-stone": 1 };
  return { world, saw, kiln };
}
const work = (world, station) => { for (let i = 0; i < STATION.work; i++) stationStruck(world, world.hero, station); };

test("plots are safe home ground that never overlap", () => {
  for (const seller of [0, 1, 499]) {
    const { x, y } = MAP.plotCentre(seller);
    assert.equal(MAP.plotAt(x, y), seller);
    assert.ok(MAP.isHome(x, y) && !MAP.isWall(x, y) && !MAP.isWater(x, y));
    assert.ok(MAP.isWall(x + MAP.home.r + 5, y));
  }
  assert.ok(MAP.plotCentre(1).x - PLOT.x > MAP.home.r * 2 + AWAKE);
});

test("standing at the gate goes to my own plot and back", () => {
  const world = empty(GATE);
  world.hero.seller = 3;
  run(world, 2);
  assert.equal(MAP.plotAt(world.hero.x, world.hero.y), 3);
  run(world, 3);
  assert.equal(MAP.plotAt(world.hero.x, world.hero.y), 3);
  Object.assign(world.hero, { y: world.hero.y - 200 });
  run(world, 0.2);
  Object.assign(world.hero, { y: world.hero.y + 200 });
  run(world, 2);
  assert.ok(gap(world.hero, GATE) < 1);
});

test("an old save's home things move to the owner's plot with nothing lost", () => {
  const world = empty(MAP.start);
  world.add("sawbench", MAP.home.x + 100, MAP.home.y);
  world.add("campfire", MAP.home.x, MAP.home.y - 200);
  world.add("lantern", 5000, 5000);
  const old = JSON.parse(JSON.stringify(world.save()));
  delete old.plots;
  const again = empty(MAP.start, { save: old });
  assert.deepEqual(all(again, "sawbench").map(({ x, y }) => [x, y]), [[PLOT.x + 100, PLOT.y]]);
  assert.equal(all(again, "campfire")[0].x, PLOT.x);
  assert.equal(all(again, "lantern")[0].x, 5000);
  assert.equal(all(again, "joiner")[0].x, JOINER_AT.x);
  assert.equal(all(empty(MAP.start, { save: JSON.parse(JSON.stringify(again.save())) }), "sawbench")[0].x, PLOT.x + 100);
});

test("in a shared valley the old things go to the earliest player", () => {
  const save = { things: [{ kind: "kiln", x: MAP.home.x, y: MAP.home.y }], profiles: { a: { seller: 4 }, b: { seller: 2 } }, hero: {} };
  PLOTS.moveHome(save);
  assert.equal(save.things[0].x, MAP.plotCentre(2).x);
});

test("a catch set in the current must drift away and come back to give a spring stone", () => {
  const { island } = MAP.lake, at = { x: island.x + 500, y: island.y };
  const world = empty({ x: island.x + 440, y: island.y });
  const trap = world.add("fishtrap", at.x, at.y);
  run(world, 1);
  assert.ok(!world.hero.pack["spring-stone"]);
  const far = { x: island.x - 440, y: island.y };
  for (let i = 0; i < 60 * 60 && !world.hero.pack["spring-stone"]; i++) {
    Object.assign(world.hero, far);
    world.step(1 / 60, still);
  }
  assert.equal(world.hero.pack["spring-stone"], 1);
  assert.equal(world.hero.kit.fishtrap, 1);
  assert.ok(trap.gone);
});

test("a catch that stays beside me catches nothing", () => {
  const { island } = MAP.lake, world = empty({ x: island.x + 500, y: island.y });
  const trap = world.add("fishtrap", island.x + 560, island.y);
  for (let i = 0; i < 60 * 20; i++) {
    Object.assign(world.hero, { x: trap.x - 60, y: trap.y });
    world.step(1 / 60, still);
  }
  assert.ok(!trap.gone && !world.hero.pack["spring-stone"]);
});

test("a channel works a load at the other end", () => {
  const { world, saw } = workshop();
  assert.ok(act(world, "lay").ok);
  assert.ok(!world.hero.pack["spring-stone"]);
  work(world, saw);
  assert.equal(world.hero.pack.planks, STATION.load);
  assert.equal(world.hero.pack.brick, STATION.load);
});

test("a channel silts up with use only, and pearls clear it", () => {
  const { world, saw } = workshop();
  act(world, "lay");
  const [stone] = all(world, "springstone");
  world.time += 1e6;
  assert.ok(!stone.silt);
  for (let i = 0; i < CHANNEL.silts + 2; i++) work(world, saw);
  assert.equal(stone.silt, CHANNEL.silts);
  assert.equal(world.hero.pack.brick, CHANNEL.silts * STATION.load);
  assert.ok(!act(world, "lift").ok);
  work(world, stone);
  assert.equal(stone.silt, CHANNEL.silts);
  world.hero.pack.pearls = CHANNEL.pearls;
  work(world, stone);
  assert.equal(stone.silt, 0);
  assert.ok(act(world, "lift").ok);
  assert.equal(world.hero.pack["spring-stone"], 1);
});

test("a channel needs my plot and two stations", () => {
  const town = empty(MAP.start);
  town.hero.pack = { "spring-stone": 1 };
  assert.equal(act(town, "lay").why, "This belongs on my plot");
  const bare = empty(PLOT);
  bare.hero.pack = { "spring-stone": 1 };
  assert.equal(act(bare, "lay").why, "I need two stations close by");
  assert.equal(bare.hero.pack["spring-stone"], 1);
});

test("a spring stone can go through the swap chest", () => {
  const world = empty(MAP.start);
  world.hero.pack = { "spring-stone": 1 };
  assert.ok(CRAFTING.act(world, world.hero, { do: "offer", give: "spring-stone", count: 1, want: "pearls", wantCount: 5 }).ok);
});
