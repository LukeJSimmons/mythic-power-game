const test = require("node:test");
const assert = require("node:assert");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");
const B = require("./loop-bot.js");
const save10 = require("./v10-save.json");
vm.runInThisContext(fs.readFileSync(path.join(__dirname, "shared.js"), "utf8"), "shared.js");

const keyOf = (name) => name.toLowerCase().padEnd(20, "0");
const copy = (value) => JSON.parse(JSON.stringify(value));

function friend(world, name, power) {
  const key = keyOf(name);
  if (!world.profiles.has(key)) world.profiles.set(key, sharedProfile({ name, power, paced: GROW_PACE }));
  const who = world.enter(key, name);
  who.earned = growTotal(GROW_COSTS, 59);
  return { world, who, peaceful: true };
}
function earn(bot, material, from) {
  B.gather(bot, material, 10, { from });
  B.home(bot);
  B.step(bot, B.still, 30);
  return material;
}

test("two friends gather their own goods and swap, one of them away, and it all reloads", () => {
  const world = new SharedValley({ random: makeRandom(4) });
  const ann = friend(world, "Ann", "weight-tide-cone-none-rush"), gift = earn(ann, "wood", MAP.home);
  const bo = friend(world, "Bo", "grip-store-cone-none-rush"), price = earn(bo, "stone", { x: 3700, y: 6500 });

  const offered = Math.min(5, B.held(ann, gift)), asked = Math.min(5, B.held(bo, price));
  assert.ok(B.act(ann, { do: "offer", give: gift, count: offered, want: price, wantCount: asked }).ok);
  assert.ok(B.act(ann, { do: "post", give: gift, want: price }).ok);
  world.leave(ann.who);
  const had = B.held(bo, gift);
  assert.ok(B.act(bo, { do: "accept", offer: world.offers[0].id }).ok);
  assert.equal(B.held(bo, gift), had + offered);

  const again = new SharedValley({ random: makeRandom(5), save: copy(world.save()) });
  assert.equal(again.board.length, 1);
  assert.equal(again.offers.length, 0);
  const back = friend(again, "Ann");
  assert.equal(B.held(back, price), asked);
  assert.ok(B.act(back, { do: "unpost", offer: again.board[0].id }).ok);
  assert.equal(again.board.length, 0);
});

test("a version 10 save loads, keeps its goods and plays on", () => {
  const world = new Valley(findPower(save10.hero.power), { random: makeRandom(2), save: copy(save10) });
  const bot = { world, peaceful: true }, { hero } = world;
  assert.deepEqual(hero.stores, goodsPlainAll(save10.hero.own.stores));
  assert.deepEqual(hero.kit, save10.hero.own.kit);
  B.step(bot, B.still, 120);
  assert.ok(B.total(bot, "wood") > 20);
  B.home(bot);
  B.make(bot, "bench");
  const again = new Valley(findPower(save10.hero.power), { random: makeRandom(3), save: copy(world.save()) });
  assert.deepEqual(again.hero.kit, hero.kit);
});

test("away from home trading uses only what I carry, and what I get goes to storage", () => {
  const world = new SharedValley({ random: makeRandom(6) }), ann = world.enter(keyOf("Ann"), "Ann");
  Object.assign(ann, { x: MAP.home.x + 2000, y: MAP.home.y, pack: {}, stores: { wood: 10 } });
  assert.ok(!MAP.isHome(ann.x, ann.y));
  assert.ok(!world.craft(ann, { do: "offer", give: "wood", count: 1, want: "ore", wantCount: 1 }).ok);
  ann.pack = { ore: 2 };
  assert.ok(world.craft(ann, { do: "offer", give: "ore", count: 1, want: "wood", wantCount: 1 }).ok);
  assert.ok(world.craft(ann, { do: "post", give: "ore" }).ok);
});
