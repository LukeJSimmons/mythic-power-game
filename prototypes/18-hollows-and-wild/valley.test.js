const test = require("node:test");
const assert = require("node:assert");
require("./load.js");

const still = { x: 0, y: 0, aim: 0, distance: 100 };
const valley = (id = "weight-steal-cone-none-rush", options = {}) => new Valley(findPower(id), { random: makeRandom(3), ...options });
const run = (world, seconds, input = still) => { for (let i = 0; i < seconds * 60; i++) world.step(1 / 60, input); };
const countOf = (world) => world.save().things.length;

test("only the areas near a player are awake", () => {
  const world = valley(), all = countOf(world), awake = world.foes.length;
  assert.ok(all > 2500 && awake < all / 3, `${awake} of ${all} awake`);
});

test("walking away puts things to sleep and loses none", () => {
  const world = valley(), before = countOf(world);
  Object.assign(world.hero, { x: MAP.width / 2, y: MAP.height - 300 });
  run(world, 1);
  Object.assign(world.hero, { ...MAP.start });
  run(world, 1);
  assert.ok(Math.abs(countOf(world) - before) < 20);
});

test("a saved valley comes back the same", () => {
  const world = valley();
  run(world, 1);
  Object.assign(world.hero, { earned: 12, pack: {} });
  world.hero.stores.wood = 4;
  const again = valley("speed-tide-ring-none-leap", { save: JSON.parse(JSON.stringify(world.save())) });
  assert.equal(again.hero.power.id, "weight-steal-cone-none-rush");
  assert.equal(again.hero.earned, 12);
  assert.equal(again.hero.stores.wood, 4);
  assert.ok(Math.abs(countOf(again) - countOf(world)) < 20);
});

test("saving, loading and saving again changes nothing", () => {
  const world = valley("bounce-spread-ring-none-rush");
  run(world, 5, { x: 0, y: -1, aim: -1.5, distance: 90, hit: true });
  run(world, 3);
  const first = JSON.parse(JSON.stringify({ ...world.save(), at: Date.now() + 1e6 }));
  const { things, offers, hero } = JSON.parse(JSON.stringify(valley("bounce-spread-ring-none-rush", { save: structuredClone(first) }).save()));
  const inOrder = (list) => list.map((thing) => JSON.stringify(Object.entries(thing).sort())).sort();
  assert.deepEqual(inOrder(things), inOrder(first.things));
  assert.deepEqual({ offers, hero }, { offers: first.offers, hero: first.hero });
});

test("a step stays quick with six players far apart", () => {
  const world = valley();
  const spots = [[0.15, 0.2], [0.5, 0.5], [0.8, 0.8], [0.85, 0.2], [0.3, 0.9]];
  for (const [i, [x, y]] of spots.entries()) Object.assign(world.addPlayer(samplePowers({ random: makeRandom(i) })[i]), { x: x * MAP.width, y: y * MAP.height });
  run(world, 1);
  const from = (process.cpuUsage().user / 1000);
  run(world, 3);
  const each = ((process.cpuUsage().user / 1000) - from) / 180;
  console.log(`${each.toFixed(2)} ms a step, ${world.bodies.length} awake of ${countOf(world)}`);
  assert.ok(each < 8, `${each} ms`);
});

test("a sticky hero never gets stuck to something rooted", () => {
  const world = valley("grip-steal-ring-none-rush"), { hero } = world;
  const tree = nearestTo(hero, world.bodies.filter(({ kind }) => kind === "tree"));
  Object.assign(hero, { sticky: 2 });
  Object.assign(tree, { sticky: 2 });
  world.stick(hero, tree);
  world.stick(tree, hero);
  assert.equal(world.bonds.size, 0);
});
