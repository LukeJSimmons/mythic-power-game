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
const lit = (world) => Object.assign(world.hero, { kit: { seamLantern: 1 } });
const act = (world, what) => CRAFTING.act(world, world.hero, { do: what });
const find = (world, kind) => world.bodies.find((body) => body.kind === kind && !body.gone);
const hit = (world, body) => { for (let i = 0; i < STATION.work; i++) stationStruck(world, world.hero, body); };

test("the lantern asks for grade 3 ghostly ore and slow food", () => {
  assert.deepEqual(Object.keys(CRAFTS.seamLantern.cost).map(goodsGrade), [3, 3]);
  assert.ok(goodsFits("ghostly:3 ore", "airy:3 ore") && goodsFits("slow:3 food", "clinging:3 food"));
});

test("the Hollows are walled, and the crack lets only a light through", () => {
  const dark = at(CRACK[0].x, CRACK[0].y);
  assert.ok(MAP.isWall(10900, 7000));
  run(dark, 3);
  assert.ok(!MAP.isHollow(dark.hero.x, dark.hero.y));
  const world = at(CRACK[0].x, CRACK[0].y);
  lit(world);
  run(world, 3);
  assert.ok(MAP.isHollow(world.hero.x, world.hero.y));
  Object.assign(world.hero, { x: 11200, y: 7200 });
  run(world, 0.2);
  assert.equal(world.hero.title, "Deep-delver");
});

test("a lantern burns out in the dark, and I'm brought out safely", () => {
  const world = at(11300, 7200);
  lit(world);
  world.hero.worn = { seamLantern: [CRAFT_WEARS.seamLantern - 0.5] };
  run(world, 1);
  assert.ok(!world.hero.kit.seamLantern && !world.hero.down);
  assert.ok(gap(world.hero, CRACK[0]) < 5);
});

test("a quiet walk carries the glowstone out, and noise wakes what lives there", () => {
  const quiet = at(11800, 7180);
  lit(quiet);
  quiet.add("sleeper", 11620, 7040);
  quiet.add("glowheart", 11800, 7250);
  run(quiet, 1, { ...still, y: 1 });
  assert.ok(quiet.hero.bearing);
  Object.assign(quiet.hero, CRACK[0]);
  run(quiet, 0.1);
  assert.equal(quiet.hero.pack.glowstone, 1);
  const loud = at(11800, 7180);
  lit(loud);
  loud.add("sleeper", 11620, 7040);
  loud.add("glowheart", 11800, 7250);
  run(loud, 1, { ...still, y: 1 });
  run(loud, 0.5, { ...still, hit: true });
  assert.ok(!loud.hero.bearing && !loud.hero.pack.glowstone);
  assert.ok(gap(loud.hero, CRACK[0]) < 5);
});

test("glow shards are only in the Hollows, take no mark, and set into a kiln", () => {
  assert.ok(OUTLANDS.hollows.things().every(({ x, y }) => MAP.isHollow(x, y)));
  assert.ok(!MARKABLE.includes("glow-shard"));
  const plot = MAP.plotCentre(0), world = at(plot.x, plot.y), kiln = world.add("kiln", plot.x + 100, plot.y);
  Object.assign(world.hero, { pack: { "glow-shard": 4 }, loading: ["glow-shard"] });
  hit(world, kiln);
  assert.ok(kiln.reeded);
});

test("a glowstone grows a garden on my plot, dims with use and takes shards", () => {
  const plot = MAP.plotCentre(0), world = at(plot.x, plot.y), { hero } = world;
  hero.pack = { glowstone: 1, "glow-shard": 3 };
  assert.ok(act(world, "glow").ok);
  const lamp = find(world, "glowlamp");
  run(world, 41);
  assert.equal(world.bodies.filter((body) => body.kind === "crop" && body.ripe >= 1).length, 6);
  assert.equal(lamp.dim, 6);
  assert.match(act(world, "lift").why, /brightening/);
  hit(world, lamp);
  assert.equal(lamp.dim, 0);
  assert.ok(act(world, "lift").ok);
  run(world, 0.1);
  assert.ok(!find(world, "crop") && (hero.pack.glowstone ?? hero.stores.glowstone) === 1);
});
