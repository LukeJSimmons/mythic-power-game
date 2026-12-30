const test = require("node:test");
const assert = require("node:assert");
require("./load.js");
require("./server.js");

const power = () => findPower("weight-steal-cone-none-rush");
const fresh = (save) => new Valley(power(), { random: makeRandom(5), save });
const tick = (world) => world.step(1 / 60, { x: 0, y: 0, aim: 0, distance: 60 });
const site = (id) => pageSite(id);
const walkTo = (world, { x, y }, off = 0) => { Object.assign(world.hero, { x: x + off, y }); tick(world); };
const saved = (world) => JSON.parse(JSON.stringify(world.save()));

test("every recipe is found somewhere dry and open, and listed in one group", () => {
  const found = PAGE_SITES.flatMap(({ recipes }) => recipes), grouped = PAGE_GROUPS.flatMap(([, ids]) => ids);
  for (const list of [found, grouped]) assert.deepEqual([...list].sort(), Object.keys(CRAFTS).sort());
  for (const { x, y, name } of PAGE_SITES) assert.ok(!MAP.isWater(x, y) && !MAP.isWall(x, y) && !MAP.isHouse(x, y), name);
  for (const one of PAGE_SITES) assert.ok(PAGE_SITES.every((other) => other === one || gap(one, other) > PAGE_SIGHT.read * 2), one.name);
});

test("a newcomer starts with no pages and can find the first one from where they arrive", () => {
  const world = fresh(), { hero } = world;
  assert.equal(PAGES.anyRead(hero), false);
  assert.ok(gap(MAP.start, site("bench")) < 300);
  hero.pack = { wood: 20 };
  assert.match(CRAFTING.check(world, hero, "bench").why, /don't know/);
});

test("a page is a silhouette once glimpsed and readable once examined", () => {
  const world = fresh(), { hero } = world;
  walkTo(world, site("raft"), -300);
  assert.equal(PAGES.state(hero, "raft"), "glimpsed");
  assert.equal(PAGES.unread(hero)[0], "raft");
  walkTo(world, site("raft"), -40);
  assert.equal(PAGES.state(hero, "raft"), "read");
  assert.ok(!PAGES.unread(hero).includes("raft"));
});

test("receiving an item teaches its recipe", () => {
  const world = fresh(), { hero } = world;
  const raft = world.add("raft", hero.x + 50, hero.y);
  hero.facing = 0;
  assert.ok(CRAFTING.act(world, hero, { do: "take" }).ok, raft.kind);
  tick(world);
  assert.ok(PAGES.knows(hero, "raft"));
});

test("the station is named only once everything is held", () => {
  const world = fresh(), { hero } = world;
  PAGES.learn(world, hero, "raft");
  assert.doesNotMatch(CRAFTING.check(world, hero, "raft").why, /workbench/);
  hero.pack = { "light planks": 5, "sticky wood": 5 };
  assert.match(CRAFTING.check(world, hero, "raft").why, /workbench/);
});

test("a slot says how I last got the material, and when my power can't mark it", () => {
  const world = fresh(), { hero } = world;
  assert.equal(PAGES.slot(hero, "wood"), "I haven't had any yet.");
  Object.assign(hero, { x: 2300, y: 1500 });
  world.give(hero, "light wood", 2);
  assert.equal(PAGES.slot(hero, "airy wood"), "I last got light wood (grade 1) in the wood.");
  assert.match(PAGES.slot(hero, "clinging wood"), /can't make this mark. The exchange/);
  assert.doesNotMatch(PAGES.slot(hero, "sturdy stone"), /can't make/);
  assert.match(PAGES.slot(hero, "airy planks"), /worked/);
  assert.equal(fresh(saved(world)).hero.got["light wood"].from, "in the wood");
});

test("a save from before pages keeps what it shows signs of having made", () => {
  const before = fresh();
  Object.assign(before.hero, { kit: { trailMeal: 2 }, stores: { brick: 3 }, firsts: { tree: true } });
  before.add("raft", MAP.start.x + 200, MAP.start.y);
  before.add("campfire", MAP.start.x - 200, MAP.start.y);
  const old = saved(before);
  delete old.hero.own.firsts.pages;
  const { hero } = fresh(old);
  for (const id of ["trailMeal", "kiln", "raft", "campfire", "stew"]) assert.ok(PAGES.knows(hero, id), id);
  assert.ok(!PAGES.knows(hero, "springboard"));
});

test("a friend's pages and sources are kept, and a newcomer is taught nothing by others' things", () => {
  const world = new SharedValley({ random: makeRandom(3) }), key = "a".repeat(32);
  world.add("raft", MAP.start.x + 600, MAP.start.y + 600);
  let hero = world.enter(key, "Ann");
  assert.equal(PAGES.anyRead(hero), false);
  PAGES.learn(world, hero, "loom");
  world.give(hero, "wood", 1);
  world.leave(hero);
  hero = world.enter(key, "Ann");
  assert.ok(PAGES.knows(hero, "loom"));
  assert.ok(hero.got.wood);
});

test("only a mark my law doesn't make is one I can't", () => {
  const hero = { power: findPower("weight-tide-cone-none-rush") };
  assert.deepEqual(["airy wood", "clinging wood", "wood"].map((need) => PAGES.cantMake(hero, need)), [false, true, false]);
});
