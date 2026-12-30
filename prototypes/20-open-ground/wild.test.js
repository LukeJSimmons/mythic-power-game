const test = require("node:test");
const assert = require("node:assert");
require("./load.js");

const OPEN = { x: 2400, y: 6000 };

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
const safe = (world, seconds) => { for (let i = 0; i < seconds * 60; i++) { Object.assign(world.hero, { hp: world.hero.maxHp, x: DEN.at.x, y: DEN.at.y + 80 }); world.step(1 / 60, still); } };

test("the ward post asks for grade 4 repelling ore and tall wood", () => {
  assert.deepEqual(Object.keys(CRAFTS.wardPost.cost).map(goodsGrade), [4, 4]);
  assert.ok(goodsFits("repelling:4 ore", "swift:4 ore") && goodsFits("tall:4 wood", "sturdy:4 wood"));
});

test("the wild lies north of the wood, dangerous, with a way in", () => {
  assert.ok(MAP.dangerAt(3900, 400) > 0.8);
  assert.ok(MAP.isWall(3000, 850) && !MAP.isWall(3850, 850));
  const world = at(3850, 500);
  run(world, 0.2);
  assert.equal(world.hero.title, "Wild-warden");
});

test("a ward post keeps foes off and burns down only while it does", () => {
  const world = at(3900, 500), post = world.add("wardPost", 3900, 500);
  run(world, 1);
  assert.ok(!post.wear);
  const hound = world.add("hound", 3950, 500);
  run(world, 1);
  assert.ok(gap(hound, post) > 220 && post.wear > 0.5);
  post.wear = CRAFT_WEARS.wardPost - 0.1;
  run(world, 0.5);
  assert.ok(post.gone);
});

test("one foe's find is the pack's", () => {
  const world = at(3900, 700), near = world.add("hound", 3900, 450), far = world.add("hound", 3900 - 600, 450);
  near.prey = world.hero;
  wildStirs(world);
  assert.equal(far.prey, world.hero);
});

test("hides come only from foes beaten in the wild, and relics from its cairns", () => {
  const world = at(3900, 600), hound = world.add("hound", 3900, 500);
  world.as(world.hero, () => world.hurt(hound, 999, "hit"));
  assert.ok(world.bodies.some((body) => body.item === "hides"));
  const cairn = world.add("cairn", 3800, 600);
  world.as(world.hero, () => world.hurt(cairn, 999, "hit"));
  assert.ok(world.bodies.some((body) => body.item === "relics"));
  assert.ok(!MARKABLE.includes("hides") && !MARKABLE.includes("relics"));
});

test("holding a den through the night earns a young one", () => {
  const world = at(DEN.at.x, DEN.at.y + 80), den = world.add("den", DEN.at.x, DEN.at.y);
  hit(world, den);
  assert.ok(den.attackUntil > world.time);
  safe(world, DEN.holds + 2);
  for (const foe of world.bodies.filter((body) => body.isDenFoe)) foe.gone = true;
  safe(world, 1);
  assert.equal(world.hero.pack["young-creature"], 1);
  assert.ok(!den.attackUntil);
});

test("leaving the den or burning a post beside it gets nothing", () => {
  const world = at(DEN.at.x, DEN.at.y + 80), den = world.add("den", DEN.at.x, DEN.at.y);
  world.add("wardPost", DEN.at.x + 100, DEN.at.y);
  hit(world, den);
  assert.ok(!den.attackUntil);
  find(world, "wardPost").gone = true;
  hit(world, den);
  Object.assign(world.hero, { x: 3850, y: 1500 });
  run(world, 1);
  assert.ok(!den.attackUntil && !world.bodies.some((body) => body.isDenFoe && !body.gone));
  assert.ok(!world.hero.pack["young-creature"]);
});

test("the young one follows, hauls loads home, tires and takes hides", () => {
  const plot = OPEN, world = at(plot.x, plot.y), { hero } = world;
  hero.pack = { "young-creature": 1, hides: 2, food: 10 };
  assert.ok(act(world, "settle").ok);
  const young = find(world, "hauler");
  Object.assign(hero, { x: plot.x + 300 });
  run(world, 2);
  assert.ok(gap(young, hero) < 200);
  young.wood = 8;
  run(world, 0.2);
  assert.equal(hero.stores.wood, 8);
  assert.equal(young.tired, 1);
  young.tired = 8;
  assert.match(act(world, "lift").why, /tired/);
  hit(world, young);
  assert.equal(young.tired, 0);
});

test("relics set into the joining table join three at a time", () => {
  const world = at(JOINER_AT.x + 80, JOINER_AT.y), table = find(world, "joiner");
  Object.assign(world.hero, { pack: { relics: 3, "light wood": 3, "sticky wood": 3 }, loading: ["relics"] });
  hit(world, table);
  world.hero.loading = ["light wood", "sticky wood"];
  hit(world, table);
  assert.equal(world.hero.pack["light+sticky wood"], 3);
});
