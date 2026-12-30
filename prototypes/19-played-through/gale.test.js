const test = require("node:test");
const assert = require("node:assert");
require("./load.js");

const still = { x: 0, y: 0, aim: 0, distance: 100 };
const run = (world, seconds, input = still) => { for (let i = 0; i < seconds * 60; i++) world.step(1 / 60, input); };
function at(x, y) {
  const things = MAP.things;
  MAP.things = () => [];
  const world = new Valley(findPower("weight-steal-cone-none-rush"), { random: makeRandom(3) });
  MAP.things = things;
  Object.assign(world.hero, { x, y });
  world.lookRound();
  return world;
}
const act = (world, what) => CRAFTING.act(world, world.hero, { do: what });
const find = (world, kind) => world.bodies.find((body) => body.kind === kind && !body.gone);
const hit = (world, body) => { for (let i = 0; i < STATION.work; i++) stationStruck(world, world.hero, body); };
const GAP = MAP.galeEdge(1700);
const calm = (world) => Object.assign(world, { gust: null, gustNextAt: Infinity });

test("the boots ask for grade 3 heavy stone and sharp ore", () => {
  assert.deepEqual(Object.keys(CRAFTS.ridgeBoots.cost).map(goodsGrade), [3, 3]);
  assert.ok(goodsFits("heavy:3 brick", "sturdy:3 brick") && goodsFits("sharp:3 ore", "clinging:3 ore"));
});

test("without boots the wind sweeps me back across the gap, and with them I stand", () => {
  const bare = at(GAP + 200, 1700);
  calm(bare);
  run(bare, 3);
  assert.ok(bare.hero.x < MAP.galeEdge(bare.hero.y));
  assert.ok(!bare.hero.title);
  const booted = at(GAP + 200, 1700);
  booted.hero.kit = { ridgeBoots: 1 };
  calm(booted);
  run(booted, 3);
  assert.ok(Math.abs(booted.hero.x - GAP - 200) < 1);
  assert.equal(booted.hero.title, "Gale-walker");
});

test("boots wear out in the gale, and then I'm set down safely", () => {
  const world = at(GAP + 200, 1700);
  Object.assign(world.hero, { kit: { ridgeBoots: 1 }, worn: { ridgeBoots: [CRAFT_WEARS.ridgeBoots - 0.5] } });
  calm(world);
  run(world, 4);
  assert.ok(!world.hero.kit.ridgeBoots && !world.hero.down);
  assert.ok(world.hero.x < MAP.galeEdge(world.hero.y));
});

test("the wind carries light things off and leaves heavy ones", () => {
  const world = at(GAP + 300, 1700);
  world.hero.kit = { ridgeBoots: 1 };
  calm(world);
  const light = world.add("chunk", GAP + 300, 1400, { item: "sky-iron", count: 1 }), heavy = world.add("boulder", GAP + 300, 2100);
  run(world, 2);
  assert.ok(light.x < GAP + 100);
  assert.ok(Math.abs(heavy.x - GAP - 300) < 5);
});

test("sky iron is only across the gap and takes no mark", () => {
  assert.ok(OUTLANDS.galeridge.things().every(({ x, y }) => MAP.isGale(x, y)));
  const world = at(11500, 1000);
  world.hero.kit = { ridgeBoots: 1 };
  const rock = world.add("ironstone", 11550, 1000);
  world.as(world.hero, () => world.hurt(rock, 999, "hit"));
  assert.equal(find(world, "chunk").item, "sky-iron");
  assert.ok(!MARKABLE.includes("sky-iron"));
});

test("the vane only comes loose in a storm", () => {
  const world = at(11830, 1700), stuck = world.add("stuckvane", 11880, 1700);
  calm(world);
  hit(world, stuck);
  assert.ok(!world.hero.pack["wind-vane"]);
  world.gust = { angle: 0, strength: 1, from: 0, until: Infinity };
  hit(world, stuck);
  assert.equal(world.hero.pack["wind-vane"], 1);
  hit(world, stuck);
  assert.equal(world.hero.pack["wind-vane"], 1);
});

test("a vane works my station while I'm away, bends with use and takes sky iron", () => {
  const plot = MAP.plotCentre(0), world = at(plot.x, plot.y), { hero } = world;
  const saw = world.add("sawbench", plot.x + 100, plot.y);
  Object.assign(hero, { pack: { "wind-vane": 1, wood: 200, "sky-iron": VANE.iron } });
  assert.ok(act(world, "mount").ok);
  const vane = find(world, "windvane");
  run(world, VANE.every + 2);
  assert.ok(!hero.stores.planks && !hero.pack.planks, "nothing while I'm here");
  Object.assign(hero, { x: MAP.start.x, y: MAP.start.y });
  run(world, 1);
  world.time += VANE.every * 3;
  Object.assign(hero, { x: plot.x, y: plot.y });
  run(world, 1);
  assert.equal(vane.bent, 3);
  assert.equal((hero.stores.planks ?? 0) + (hero.pack.planks ?? 0), 3 * stationLoad(saw));
  vane.bent = VANE.bends;
  assert.match(act(world, "lift").why, /mending/);
  hit(world, vane);
  assert.equal(vane.bent, 0);
});

test("sky iron fitted to a sawbench saws more at a time", () => {
  const plot = MAP.plotCentre(0), world = at(plot.x, plot.y), { hero } = world, saw = world.add("sawbench", plot.x + 100, plot.y);
  Object.assign(hero, { pack: { "sky-iron": 4, wood: 20 }, loading: ["sky-iron"] });
  hit(world, saw);
  hit(world, saw);
  assert.equal(hero.pack.planks, 8);
});
