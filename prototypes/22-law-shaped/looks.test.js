const test = require("node:test");
const assert = require("node:assert");
require("./load.js");
require("./server.js");

const still = { x: 0, y: 0, aim: 0, distance: 60 };
const OPEN = { x: 3900, y: 5200 };
const act = (world, action) => CRAFTING.act(world, world.hero, action);
const PATHS = {
  strawHat: [["wideBrim", "parasolHat"], ["featheredHat", "plumedHat"]],
  flowerCrown: [["fullBlooms", "garland"], ["wovenLeaves", "leafAntlers"]],
  scarf: [["longScarf", "twinTails"], ["hoodScarf", "mantle"]],
  mossCloak: [["deepMoss", "bloomingCloak"], ["leafCape", "leafWings"]],
  emberCloak: [["glowingHem", "cinderTrail"], ["ashCape", "smokePlume"]],
};

function stocked() {
  const things = MAP.things;
  MAP.things = () => [];
  const world = new Valley(findPower("weight-steal-cone-none-rush"), { random: makeRandom(3) });
  MAP.things = things;
  Object.assign(world.hero, OPEN);
  teachAll(world.hero);
  world.lookRound();
  Object.assign(world, { foesNextAt: Infinity, gustNextAt: Infinity });
  Object.keys(WORKSHOPS).forEach((kind, i) => world.add(kind, OPEN.x + 90 + (i % 4) * 20, OPEN.y - 90 + i * 20));
  world.hero.pack = Object.fromEntries(CRAFT_GOODS.map((item) => [item, 999]));
  return world;
}

test("each worn thing has two style paths of two tiers that keep its law and are worn", () => {
  for (const [base, both] of Object.entries(PATHS))
    for (const [second, third] of both) {
      assert.deepEqual([CRAFTS[second].from, CRAFTS[third].from, itemRoot(third)], [base, second, base]);
      const world = stocked(), { hero } = world, slot = CRAFTS[base].makes.slot;
      for (const id of [base, second, third]) assert.ok(act(world, { do: "make", id, way: "low" }).ok, id);
      assert.deepEqual(hero.looks.owned, { [third]: true });
      assert.deepEqual(hero.looks.laws, { [third]: "weight:low:0" });
      assert.equal(hero.looks[slot], third);
      assert.ok(LOOK_HATS[third] || LOOK_BACKS[third]);
      assert.ok(act(world, { do: "wear", id: third }).ok);
      assert.equal(hero.looks[slot], null);
    }
});

test("a plain one cannot be upgraded until it is made again with a law", () => {
  const world = stocked(), { hero } = world;
  assert.ok(act(world, { do: "make", id: "strawHat" }).ok);
  assert.equal(act(world, { do: "make", id: "wideBrim" }).ok, false);
  const paid = { ...hero.pack };
  assert.equal(act(world, { do: "make", id: "strawHat" }).ok, false);
  assert.deepEqual(hero.pack, paid);
  assert.ok(act(world, { do: "make", id: "strawHat", way: "high" }).ok);
  assert.equal(act(world, { do: "make", id: "strawHat", way: "low" }).ok, false);
  assert.ok(act(world, { do: "make", id: "wideBrim" }).ok);
});

test("a law on a worn thing changes how it moves and gives its wearer nothing", () => {
  const world = stocked(), { hero } = world;
  const strength = () => [hero.maxHp, hero.mass, hero.scale, hero.walkSpeed, hero.bite, hero.noise, Object.keys(hero.dials).length];
  const before = strength();
  for (const id of ["strawHat", "scarf", "mossCloak"]) assert.ok(act(world, { do: "make", id, way: "high" }).ok);
  for (let i = 0; i < 60; i++) world.step(1 / 60, still);
  assert.deepEqual(strength(), before);
  assert.ok(lookMotion(lookLaw(hero, "scarf"), 1).high < 1);
  assert.ok(lookMotion(itemLaw("weight:low:0"), 1).y < 0);
  assert.ok(lookMotion(itemLaw("loudness:high:0"), 1).jingles);
});

test("worn things and their laws survive a save", () => {
  const world = stocked();
  assert.ok(act(world, { do: "make", id: "scarf", way: "low" }).ok);
  const loaded = new Valley(findPower("weight-steal-cone-none-rush"), { random: makeRandom(3), save: JSON.parse(JSON.stringify(world.save())) });
  assert.equal(loaded.hero.looks.laws.scarf, "weight:low:0");
  assert.equal(craftStock(loaded.hero)["scarf@weight:low:0"], 1);
});
