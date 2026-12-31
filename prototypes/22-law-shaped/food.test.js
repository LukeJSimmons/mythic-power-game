const test = require("node:test");
const assert = require("node:assert");
require("./load.js");
require("./server.js");

const still = { x: 0, y: 0, aim: 0, distance: 60 };
const OPEN = { x: 3900, y: 5200 };
const power = (law) => findPower(`${law}-steal-cone-none-rush`);
const copy = (value) => JSON.parse(JSON.stringify(value));
const run = (world, seconds, input = still) => { for (let i = 0; i < seconds * 60; i++) world.step(1 / 60, input); };
const act = (world, action, hero = world.hero) => CRAFTING.act(world, hero, action);

function at(spot = OPEN) {
  const things = MAP.things;
  MAP.things = () => [];
  const world = new Valley(power("weight"), { random: makeRandom(3) });
  MAP.things = things;
  Object.assign(world.hero, spot);
  teachAll(world.hero);
  world.lookRound();
  Object.assign(world, { foesNextAt: Infinity, gustNextAt: Infinity });
  return world;
}
const lawed = (world, kind, x, y, more = {}) => world.add(kind, x, y, { make: "weight:high:0", holder: 0, ...more });
const stocked = (world) => {
  Object.keys(WORKSHOPS).forEach((kind, i) => world.add(kind, world.hero.x + 90 + (i % 4) * 20, world.hero.y - 90 + i * 20));
  world.hero.pack = Object.fromEntries(CRAFT_GOODS.map((item) => [item, 99]));
  return world;
};
const PATHS = {
  grilledFish: [["fishSkewers", "fishFry"], ["baitFish", "chum"]],
  stew: [["cauldron", "feast"], ["richStew", "heartyStew"]],
  trailBread: [["loaf", "journeyBread"], ["crumbs", "crumbRoad"]],
  trailMeal: [["packMeal", "caravanMeal"], ["scentMeal", "banquetBait"]],
};
const eater = (kind, law = "weight:high:0") => {
  const world = at(), key = law ? `${kind}@${law}` : kind;
  world.hero.kit = { [key]: 3 };
  return { world, key, ate: act(world, { do: "eat", id: key }) };
};
const friendOf = (world) => world.addPlayer(power("size"), { x: world.hero.x + 40, y: world.hero.y, seller: 1, kit: {} });

test("each dish has two paths of two tiers that keep its law", () => {
  for (const [base, both] of Object.entries(PATHS))
    for (const [second, third] of both) {
      assert.deepEqual([CRAFTS[second].from, CRAFTS[third].from, itemRoot(third)], [base, second, base]);
      assert.ok(itemIsKnown(`${third}@size:low:3`) && CRAFTS[third].text && CRAFT_MEALS[third]);
      const world = stocked(at());
      world.add("campfire", OPEN.x + 60, OPEN.y + 60);
      for (const id of [base, second, third]) assert.ok(act(world, { do: "make", id, way: "low" }).ok, id);
      assert.ok(world.hero.kit[`${third}@weight:low:0`] >= 1);
    }
});

test("eating lawed food gives me its law for a while, and plain food none", () => {
  const { world, ate } = eater("stew");
  assert.ok(ate.ok);
  run(world, 1);
  assert.equal(world.hero.dials.weight.target, 1);
  run(world, FOOD.law);
  assert.equal(world.hero.dials.weight?.target ?? 0, 0);
  assert.equal(eater("stew", "").ate.ok, false);
  const rich = eater("richStew").world;
  run(rich, 0.1);
  assert.equal(rich.hero.ate.level, 2);
});

test("shared dishes hand a serving to a friend, who has not eaten", () => {
  const world = at(), friend = friendOf(world), key = "cauldron@weight:high:0";
  world.hero.kit = { [key]: 4 };
  act(world, { do: "eat", id: key });
  assert.deepEqual([world.hero.kit[key], friend.kit[key], friend.ate], [2, 1, undefined]);
});

test("a fish fry mends everyone at the fire", () => {
  const world = at(), friend = friendOf(world);
  world.add("campfire", OPEN.x, OPEN.y + 50);
  world.hero.kit = { fishFry: 1 };
  assert.ok(act(world, { do: "eat", id: "fishFry" }).ok);
  assert.equal(friend.meal, CRAFT_MEALS.grilledFish.mends);
});

test("hearty stew gets me up once", () => {
  const { world } = eater("heartyStew", "");
  Object.assign(world.hero, { down: true, hp: 0 });
  run(world, 0.1);
  assert.ok(!world.hero.down && world.hero.hp > 0 && !world.hero.hearty);
});

test("journey bread lasts until I'm hurt", () => {
  const { world } = eater("journeyBread", "");
  run(world, 1);
  assert.ok(world.hero.strideUntil > world.time + 1000);
  world.hurt(world.hero, 5, "shot");
  run(world, 0.1);
  assert.ok(world.hero.strideUntil <= world.time);
  assert.equal(world.hero.walkSpeed, KINDS.hero.walkSpeed);
});

test("crumbs hold the law where I walked, and friends walk a crumb road fast", () => {
  const { world } = eater("crumbRoad");
  run(world, 1, { ...still, x: 1 });
  const rock = world.add("boulder", OPEN.x + 40, OPEN.y), friend = friendOf(world);
  Object.assign(friend, { x: OPEN.x, y: OPEN.y });
  run(world, 0.2);
  assert.equal(rock.dials.weight?.target, 1);
  assert.equal(friend.walkSpeed, KINDS.hero.walkSpeed * FOOD.road);
});

test("pack and caravan meals cover what is beside me", () => {
  const { world } = eater("caravanMeal", ""), friend = friendOf(world), cart = world.add("cart", OPEN.x - 60, OPEN.y);
  run(world, 0.1);
  assert.ok(friend.unseen && cart.coveredUntil > world.time);
});

test("thrown bait and dropped scent draw creatures, which take the law, and banquet bait holds them", () => {
  for (const [kind, pile] of [["baitFish", "thrownBait"], ["chum", "chumCloud"], ["scentMeal", "scentPile"], ["banquetBait", "banquetPile"]]) {
    const world = at(), key = `${kind}@weight:high:0`;
    world.hero.kit = { [key]: 1 };
    assert.ok(act(world, { do: "throw", id: key }).ok, kind);
    const thrown = world.bodies.find((body) => body.kind === pile);
    const hound = world.add("hound", thrown.x + 10, thrown.y, { isFoe: true, isHostile: true });
    Object.assign(world.hero, { unseen: true, unseenUntil: world.time + 99 });
    run(world, 0.1);
    assert.equal(hound.dials.weight?.target, 1, kind);
    if (pile === "banquetPile") assert.equal(hound.heldBy, thrown.id);
    assert.equal(world.hero.kit[key], undefined);
  }
});
