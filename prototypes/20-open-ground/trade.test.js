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
const wood = (bot, mark) => B.total(bot, "wood", (item) => MARK_GROUPS[mark].includes(goodsMark(item)));
function earn(bot, mark) {
  for (let i = 0; i < 120 && wood(bot, mark) < 10; i++) B.harvest(bot, "wood", MAP.home);
  assert.ok(wood(bot, mark) >= 10, B.heldAll(bot).join());
  B.home(bot);
  B.step(bot, B.still, 30);
  return B.marked(bot, "wood").find((item) => MARK_GROUPS[mark].includes(goodsMark(item)));
}

test("two friends earn their own marks and swap, one of them away, and it all reloads", () => {
  const world = new SharedValley({ random: makeRandom(4) });
  const ann = friend(world, "Ann", "weight-tide-cone-none-rush"), airy = earn(ann, "airy");
  const bo = friend(world, "Bo", "grip-store-cone-none-rush"), clinging = earn(bo, "clinging");

  const offered = Math.min(5, B.held(ann, airy)), asked = Math.min(5, B.held(bo, clinging));
  assert.ok(B.act(ann, { do: "offer", give: airy, count: offered, want: clinging, wantCount: asked }).ok);
  assert.ok(B.act(ann, { do: "post", give: airy, want: clinging }).ok);
  world.leave(ann.who);
  const had = B.held(bo, airy);
  assert.ok(B.act(bo, { do: "accept", offer: world.offers[0].id }).ok);
  assert.equal(B.held(bo, airy), had + offered);

  const again = new SharedValley({ random: makeRandom(5), save: copy(world.save()) });
  assert.equal(again.board.length, 1);
  assert.equal(again.offers.length, 0);
  const back = friend(again, "Ann");
  assert.equal(B.held(back, clinging), asked);
  assert.ok(B.act(back, { do: "unpost", offer: again.board[0].id }).ok);
  assert.equal(again.board.length, 0);
});

test("a version 10 save loads, keeps its goods and plays on", () => {
  const world = new Valley(findPower(save10.hero.power), { random: makeRandom(2), save: copy(save10) });
  const bot = { world, peaceful: true }, { hero } = world;
  assert.deepEqual(hero.stores, save10.hero.own.stores);
  assert.deepEqual(hero.kit, save10.hero.own.kit);
  B.step(bot, B.still, 120);
  assert.ok(B.total(bot, "wood") > 20);
  B.read(bot, "bench");
  B.home(bot);
  B.make(bot, "bench");
  const again = new Valley(findPower(save10.hero.power), { random: makeRandom(3), save: copy(world.save()) });
  assert.deepEqual(again.hero.kit, hero.kit);
});

test("away from home trading uses only what I carry, and what I get goes to storage", () => {
  const world = new SharedValley({ random: makeRandom(6) }), ann = world.enter(keyOf("Ann"), "Ann");
  Object.assign(ann, { x: MAP.home.x + 2000, y: MAP.home.y, pack: { "light wood": 10 }, stores: { "light wood": 10, "heavy wood": 10 } });
  assert.ok(!MAP.isHome(ann.x, ann.y));
  assert.ok(!world.craft(ann, { do: "exchange", give: "heavy wood", want: "sticky wood" }).ok);
  assert.ok(world.craft(ann, { do: "exchange", give: "light wood", want: "sticky wood" }).ok);
  assert.deepEqual([ann.pack, ann.stores], [{}, { "light wood": 10, "heavy wood": 10, "sticky wood": 1 }]);
  assert.ok(!world.craft(ann, { do: "offer", give: "heavy wood", count: 1, want: "ore", wantCount: 1 }).ok);
  ann.pack = { ore: 2 };
  assert.ok(world.craft(ann, { do: "offer", give: "ore", count: 1, want: "wood", wantCount: 1 }).ok);
  assert.ok(world.craft(ann, { do: "post", give: "ore" }).ok);
});

test("the exchange only shows what my goods can buy", () => {
  const hero = { x: MAP.home.x, y: MAP.home.y, pack: { "light wood": 4 }, stores: { "light wood": 36, ore: 50 } };
  const buys = tradeBuys(hero, "light wood", TRADE.sells);
  assert.ok(buys.includes("sticky wood") && buys.includes("light:2 wood"));
  assert.ok(!buys.includes("light wood") && !buys.includes("sticky:3 wood") && !buys.includes("sticky ore"));
  assert.deepEqual(tradeBuys(hero, "ore", TRADE.sells), []);
  hero.x += 2000;
  assert.deepEqual(tradeBuys(hero, "light wood", TRADE.sells), []);
});
