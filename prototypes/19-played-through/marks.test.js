const test = require("node:test");
const assert = require("node:assert");
require("./load.js");
const { startServer } = require("./server.js");

const still = { x: 0, y: 0, aim: 0, distance: 60 };
const run = (world, seconds) => { for (let i = 0; i < seconds * 60; i++) world.step(1 / 60, still); };
function emptyAt(x, y, power = "weight-steal-cone-none-rush") {
  const things = MAP.things;
  MAP.things = () => [];
  const world = new Valley(findPower(power), { random: makeRandom(5) });
  MAP.things = things;
  Object.assign(world.hero, { x, y });
  world.lookRound();
  return world;
}
const meadow = (power) => emptyAt(3900, 6000, power);
const home = () => {
  const world = emptyAt(MAP.home.x - 350, MAP.home.y - 50);
  teachAll(world.hero);
  return world;
};
const act = (world, action, hero = world.hero) => CRAFTING.act(world, hero, action);
const loose = (world) => Object.fromEntries(world.bodies.filter((body) => body.kind === "chunk").map((body) => [body.item, true]));
const smash = (world, body) => world.as(world.hero, () => { world.touch(body); world.hurt(body, 999, "hit"); });

test("goods keep what a law had done to their source when it broke", () => {
  const world = meadow(), boulder = world.add("boulder", world.hero.x + 200, world.hero.y, { ore: true });
  world.change(boulder, "weight", -2, 5);
  smash(world, boulder);
  assert.deepEqual(Object.keys(loose(world)).sort(), ["light stone", "ore"]);
});

test("an untouched source gives plain goods", () => {
  const world = meadow();
  smash(world, world.add("boulder", world.hero.x + 200, world.hero.y));
  assert.deepEqual(Object.keys(loose(world)), ["stone"]);
});

test("the strongest change is the mark", () => {
  const world = meadow(), body = world.add("boulder", world.hero.x + 200, world.hero.y);
  world.change(body, "grip", 1, 5);
  world.change(body, "size", -2, 5);
  assert.equal(stampOf(body), "tiny");
});

test("a felled tree keeps its mark all the way home, long after the change wears off", () => {
  const world = meadow(), { hero } = world, tree = world.add("tree", hero.x + 200, hero.y);
  world.change(tree, "grip", 2, 1);
  smash(world, tree);
  run(world, 8);
  const log = world.bodies.find((body) => body.kind === "log");
  Object.assign(log, { x: MAP.home.x - 350, y: MAP.home.y - 50 });
  Object.assign(hero, { x: log.x + 300, y: log.y });
  world.lookRound();
  THINGS.log.step(world, log);
  assert.ok(hero.pack["sticky wood"] > 0);
});

test("recipes for plain goods take marked ones too, plain first", () => {
  const world = home(), { hero } = world;
  hero.pack = { wood: 2, "light wood": 10 };
  assert.ok(act(world, { do: "make", id: "bench" }).ok);
  assert.deepEqual(hero.pack, { "light wood": 6 });
});

const beside = (world, kind) => world.add(kind, world.hero.x + 60, world.hero.y);

test("a raft takes five airy planks and five clinging wood", () => {
  const world = home(), { hero } = world;
  beside(world, "bench");
  hero.pack = { "light planks": 5, "sticky wood": 4, wood: 20 };
  assert.ok(!act(world, { do: "make", id: "raft" }).ok);
  hero.pack["sticky wood"] = 5;
  assert.ok(act(world, { do: "make", id: "raft" }).ok);
  assert.equal(hero.kit.raft, 1);
  assert.deepEqual(hero.pack, { wood: 20 });
});

test("a recipe's two marks come from two different laws", () => {
  const world = home(), { hero } = world;
  beside(world, "bench");
  hero.pack = { "light:2 wood": 5, "heavy:2 brick": 5 };
  assert.match(act(world, { do: "make", id: "springboard" }).why, /different/);
  hero.pack["tall:2 brick"] = 5;
  assert.ok(act(world, { do: "make", id: "springboard" }).ok);
  assert.deepEqual(hero.pack, { "heavy:2 brick": 5 });
});

test("trail meals come three at a time and let me slip past foes", () => {
  const world = home(), { hero } = world;
  beside(world, "campfire");
  hero.pack = { "fast dried-fish": 5, "sticky food": 5 };
  assert.ok(act(world, { do: "make", id: "trailMeal" }).ok);
  assert.equal(hero.kit.trailMeal, 3);
  const far = [...Array(100).keys()].map((i) => ({ x: 4000, y: i * 80 })).find((spot) => MAP.dangerAt(spot.x, spot.y) > 0.3);
  const foe = world.add("hound", far.x + 80, far.y);
  Object.assign(hero, far);
  assert.ok(foeSees(foe, hero));
  assert.ok(act(world, { do: "eat", id: "trailMeal" }).ok);
  assert.ok(!foeSees(foe, hero));
});

test("what I bring home is mine alone", () => {
  const world = home(), friend = world.addPlayer(findPower("size-bind-cone-none-rush"));
  Object.assign(friend, { x: world.hero.x, y: world.hero.y });
  world.hero.pack = { "light wood": 3 };
  world.lookRound();
  assert.deepEqual(world.hero.stores, { "light wood": 3 });
  assert.deepEqual(friend.stores, {});
});

test("storage survives saving", () => {
  const world = home();
  world.hero.stores = { "slow fish": 2 };
  const save = JSON.parse(JSON.stringify(world.save()));
  assert.deepEqual(new Valley(world.hero.power, { save }).hero.stores, { "slow fish": 2 });
});

test("the exchange gives one of a mark for ten of another, within one material", () => {
  const world = home(), { hero } = world;
  hero.stores = { "light wood": 25 };
  assert.ok(!act(world, { do: "exchange", give: "light wood", want: "sticky stone" }).ok);
  assert.ok(!act(world, { do: "exchange", give: "light wood", want: "wooden wood" }).ok);
  assert.ok(act(world, { do: "exchange", give: "light wood", want: "sticky wood" }).ok);
  assert.deepEqual(hero.stores, { "light wood": 15, "sticky wood": 1 });
  hero.stores["light wood"] = 9;
  assert.ok(!act(world, { do: "exchange", give: "light wood", want: "sticky wood" }).ok);
});

function pair() {
  const world = home(), friend = world.addPlayer(findPower("size-bind-cone-none-rush"), { seller: 7 });
  Object.assign(friend, { x: world.hero.x, y: world.hero.y });
  return { world, me: world.hero, friend };
}
const offer = { do: "offer", give: "light wood", count: 5, want: "sticky wood", wantCount: 4 };

test("a friend can take my offer, and I am paid into storage", () => {
  const { world, me, friend } = pair();
  me.stores = { "light wood": 5 };
  assert.ok(act(world, offer).ok);
  assert.deepEqual(me.stores, {});
  const [{ id }] = world.offers;
  assert.ok(!act(world, { do: "accept", offer: id }).ok);
  assert.ok(!act(world, { do: "accept", offer: id }, friend).ok);
  friend.pack = { "sticky wood": 4 };
  assert.ok(act(world, { do: "accept", offer: id }, friend).ok);
  assert.deepEqual([me.stores, friend.stores, friend.pack, world.offers], [{ "sticky wood": 4 }, { "light wood": 5 }, {}, []]);
});

test("only I can withdraw my offer, and it comes back to me", () => {
  const { world, me, friend } = pair();
  me.stores = { "light wood": 5 };
  act(world, offer);
  const [{ id }] = world.offers;
  assert.ok(!act(world, { do: "withdraw", offer: id }, friend).ok);
  assert.ok(act(world, { do: "withdraw", offer: id }).ok);
  assert.deepEqual([me.stores, world.offers], [{ "light wood": 5 }, []]);
});

test("offers reject nonsense and are kept when saved", () => {
  const world = home();
  world.hero.stores = { "light wood": 5 };
  for (const bad of [{ count: 0 }, { count: 6 }, { count: 1.5 }, { wantCount: -1 }, { want: "gold" }, { give: "toString" }]) assert.ok(!act(world, { ...offer, ...bad }).ok, JSON.stringify(bad));
  act(world, offer);
  const save = JSON.parse(JSON.stringify(world.save()));
  assert.deepEqual(new Valley(world.hero.power, { save }).offers, world.offers);
});

test("an offer taken while its owner is away waits in their storage", () => {
  const world = new SharedValley({ random: makeRandom(3) }), key = (letter) => letter.repeat(20);
  const at = { x: MAP.home.x - 350, y: MAP.home.y - 50 };
  const seller = world.enter(key("a"), "Ann");
  Object.assign(seller, at, { stores: { "light wood": 5 } });
  assert.ok(world.craft(seller, offer).ok);
  world.leave(seller);
  const buyer = world.enter(key("b"), "Bo");
  Object.assign(buyer, at, { pack: { "sticky wood": 4 } });
  assert.ok(world.craft(buyer, { do: "accept", offer: world.offers[0].id }).ok);
  assert.deepEqual(world.enter(key("a"), "Ann").stores, { "sticky wood": 4 });
});

test("a hit damages a ghostly thing without shoving it, but still passes a ghostly foe", () => {
  const world = meadow(), { hero } = world;
  const boulder = world.add("boulder", hero.x + 50, hero.y), seed = world.add("seed", hero.x + 50, hero.y, { buried: true, ghost: true, grows: "tree", wait: 99 }), hound = world.add("hound", hero.x + 60, hero.y);
  for (const body of [boulder, hound]) {
    world.change(body, "solidity", -2, 30);
    world.turnDials(body, 1);
  }
  const hp = hound.hp;
  world.strike({ hero, area: { center: hero, origin: hero, points: [{ x: hero.x, y: hero.y - 80 }, { x: hero.x + 120, y: hero.y - 80 }, { x: hero.x + 120, y: hero.y + 80 }, { x: hero.x, y: hero.y + 80 }] }, angle: 0 });
  assert.ok(boulder.hp < boulder.maxHp);
  assert.equal(boulder.vx, 0);
  assert.equal(hound.hp, hp);
  assert.ok(!seed.gone);
});

test("Steal's dash hands what was stolen to the first thing it touches", () => {
  const world = meadow(), { hero } = world;
  const first = world.add("boulder", hero.x + 40, hero.y), owner = world.add("boulder", hero.x - 300, hero.y);
  hero.bend.hit(world, hero, [owner]);
  hero.bend.dashed(world, hero);
  Object.assign(first, { x: hero.x + 20, y: hero.y });
  hero.bend.step(world, hero, 1 / 60);
  assert.ok(world.level(first, "weight") > 0);
  assert.equal(owner.dials.weight.until, 0);
  assert.equal(world.level(hero, "weight") > 0 && hero.dials.weight.until > 0, false);
});

test("Steal's dash that touches nothing gives it all back", () => {
  const world = meadow(), { hero } = world, owner = world.add("boulder", hero.x - 300, hero.y);
  hero.bend.hit(world, hero, [owner]);
  hero.bend.dashed(world, hero);
  world.time += 1;
  hero.bend.step(world, hero, 1 / 60);
  assert.equal(owner.dials.weight.until, 0);
  assert.deepEqual(hero.stolen, []);
});

test("friends see the swap chest and their own storage, not each other's", () => {
  const world = new SharedValley({ random: makeRandom(9) }), reporter = new Reporter(world), mirror = new Mirror();
  const [ann, bo] = ["Ann", "Bo"].map((name) => world.enter(name.toLowerCase().repeat(10), name));
  Object.assign(ann, { x: bo.x, y: bo.y, stores: { "light wood": 2 } });
  bo.stores = { "slow fish": 3 };
  world.offers = [{ id: 1, seller: ann.seller, name: "Ann", give: "wood", count: 1, want: "stone", wantCount: 1 }];
  world.board = [{ id: 2, seller: ann.seller, name: "Ann", give: "", want: "ore" }];
  world.step(1 / 60);
  reporter.look();
  mirror.take(JSON.parse(JSON.stringify(reporter.newsFor({ hero: bo }))));
  assert.deepEqual(mirror.world.offers, world.offers);
  assert.deepEqual([mirror.world.board, mirror.world.folk], [world.board, 2]);
  assert.deepEqual(mirror.world.hero.stores, bo.stores);
  assert.equal(mirror.world.hero.seller, bo.seller);
  assert.equal(mirror.bodies.get(ann.id).stores, undefined);
});

test("a thing shows the mark it would give before it breaks", () => {
  const world = meadow(), { x, y } = world.hero;
  const boulder = world.add("boulder", x + 200, y), hound = world.add("hound", x - 200, y);
  assert.strictEqual(markShown(boulder), "");
  world.change(boulder, "weight", -2, 5);
  world.change(hound, "weight", -2, 5);
  assert.strictEqual(markShown(boulder), "light");
  assert.strictEqual(markShown(hound), "");
});

test("a log keeps showing the mark of the tree it came from", () => {
  assert.strictEqual(markShown({ kind: "log", stamp: "heavy" }), "heavy");
  assert.strictEqual(markShown({ kind: "log", stamp: "heavy", gone: true }), "");
});

test("only the marked thing you aim at is named", () => {
  const near = { kind: "tree", x: 100, y: 0, r: 20, stamp: "", dials: { weight: { target: -2 } } };
  const far = { ...near, x: 160 }, plain = { kind: "tree", x: 110, y: 0, r: 20 };
  assert.strictEqual(markAimed([far, near, plain], { x: 115, y: 0 }), near);
  assert.strictEqual(markAimed([far, near], { x: 150, y: 0 }), far);
  assert.strictEqual(markAimed([near, plain], { x: 400, y: 0 }), null);
});

test("a change word is left off things that carry a badge", () => {
  const tree = { kind: "tree" }, hound = { kind: "hound" };
  assert.strictEqual(markSaysAlready({ body: tree, text: "light" }), true);
  assert.strictEqual(markSaysAlready({ body: hound, text: "light" }), false);
  assert.strictEqual(markSaysAlready({ body: tree, text: "I'm not hurt" }), false);
});

const levelled = (level) => GROW_COSTS.slice(0, level - 1).reduce((sum, cost) => sum + cost, 0);
const broken = (level, push) => {
  const world = meadow(), { hero } = world, boulder = world.add("boulder", hero.x + 200, hero.y, { ore: true });
  hero.earned = levelled(level);
  world.as(hero, () => world.change(boulder, "weight", push, 5));
  smash(world, boulder);
  return Object.keys(loose(world)).sort();
};

test("goods record the grade my level and push allow", () => {
  assert.deepEqual(broken(1, -2), ["light stone", "ore"]);
  assert.deepEqual(broken(10, -2), ["light:2 stone", "ore"]);
  assert.deepEqual(broken(10, -0.5), ["light stone", "ore"]);
});

test("ore takes a mark from level thirty", () => {
  assert.deepEqual(broken(30, -2), ["light:3 ore", "light:3 stone"]);
});

test("a graded stack is a known good with a name", () => {
  assert.ok(goodsIsKnown("light:3 wood") && goodsIsKnown("light ore"));
  for (const bad of ["light:9 wood", "light:1 wood", ":3 wood", "wooden:2 wood"]) assert.ok(!goodsIsKnown(bad), bad);
  assert.equal(goodsName("light:3 wood"), "light wood (grade 3)");
  assert.equal(goodsName("wood"), "wood");
});

test("making uses the lowest grades first, mixing grades of one mark", () => {
  const plan = goodsPlan([{ "light:3 planks": 4, "light planks": 3, "sticky:2 wood": 5 }], CRAFTS.raft.cost);
  assert.ok(plan.ok);
  assert.deepEqual(plan.take, [["light planks", 3], ["light:3 planks", 2], ["sticky:2 wood", 5]]);
  assert.deepEqual(goodsPlan([{ "light:3 wood": 2, wood: 2, "light wood": 9 }], { wood: 3 }).take, [["wood", 2], ["light wood", 1]]);
});

test("a recipe can ask a lowest grade", () => {
  assert.ok(!goodsPlan([{ "light wood": 5 }], { "airy:2 wood": 5 }).ok);
  assert.ok(goodsPlan([{ "light:4 wood": 5 }], { "airy:2 wood": 5 }).ok);
});

test("the exchange keeps the grade", () => {
  const world = home(), { hero } = world;
  hero.stores = { "light:2 wood": 10 };
  assert.ok(!act(world, { do: "exchange", give: "light:2 wood", want: "sticky wood" }).ok);
  assert.ok(act(world, { do: "exchange", give: "light:2 wood", want: "sticky:2 wood" }).ok);
  assert.deepEqual(hero.stores, { "sticky:2 wood": 1 });
});

test("a higher grade costs far more, and nothing above a key's grade is sold", () => {
  const world = home(), { hero } = world, buy = (give, want) => act(world, { do: "exchange", give, want }).ok;
  hero.stores = { "light wood": 39, "light:3 wood": 99 };
  assert.ok(!buy("light wood", "sticky:2 wood"));
  hero.stores["light wood"] = 200;
  assert.ok(!buy("light wood", "sticky:5 wood"));
  assert.ok(!buy("light:3 wood", "sticky:5 wood"));
  assert.ok(buy("light wood", "sticky:2 wood"));
  assert.deepEqual([hero.stores["light wood"], hero.stores["sticky:2 wood"]], [160, 1]);
});

test("higher grades stop selling once there are enough players", () => {
  const world = home(), { hero } = world;
  hero.stores = { "light wood": 100, "light:2 wood": 10 };
  world.folk = TRADE.enough + 1;
  assert.ok(!act(world, { do: "exchange", give: "light wood", want: "sticky:2 wood" }).ok);
  assert.ok(!act(world, { do: "exchange", give: "light:2 wood", want: "sticky:2 wood" }).ok);
  assert.ok(act(world, { do: "exchange", give: "light wood", want: "sticky wood" }).ok);
});

test("the town board keeps what I post until I take it down", () => {
  const { world, friend } = pair();
  const post = { do: "post", give: "light wood", want: "sticky:2 wood" };
  for (const bad of [{ give: "", want: "" }, { give: "gold" }, { want: "light wood" }]) assert.ok(!act(world, { ...post, ...bad }).ok, JSON.stringify(bad));
  assert.ok(act(world, post).ok);
  assert.ok(!act(world, post).ok);
  assert.ok(act(world, { do: "post", want: "ore" }).ok);
  const [{ id }] = world.board;
  assert.ok(!act(world, { do: "unpost", offer: id }, friend).ok);
  const save = JSON.parse(JSON.stringify(world.save()));
  assert.deepEqual(new Valley(world.hero.power, { save }).board, world.board);
  assert.ok(act(world, { do: "unpost", offer: id }).ok);
  assert.equal(world.board.length, 1);
});

test("a post stays on the board while its poster is away, and after the host restarts", () => {
  const world = new SharedValley({ random: makeRandom(3) }), ann = world.enter("a".repeat(20), "Ann");
  Object.assign(ann, { x: MAP.home.x - 350, y: MAP.home.y - 50 });
  assert.ok(world.craft(ann, { do: "post", give: "light wood" }).ok);
  world.leave(ann);
  const again = new SharedValley({ random: makeRandom(3), save: JSON.parse(JSON.stringify(world.save())) });
  assert.deepEqual(again.board, [{ id: 1, seller: ann.seller, name: "Ann", give: "light wood", want: "" }]);
  assert.equal(again.folk, 1);
});

test("a swap takes the grade asked or better, and hands over exactly what was paid", () => {
  const { world, me, friend } = pair();
  me.stores = { "light wood": 5 };
  assert.ok(act(world, { ...offer, want: "sticky:2 wood" }).ok);
  const [{ id }] = world.offers;
  friend.pack = { "sticky wood": 4 };
  assert.ok(!act(world, { do: "accept", offer: id }, friend).ok);
  friend.pack = { "sticky:3 wood": 2, "sticky:2 wood": 2 };
  assert.ok(act(world, { do: "accept", offer: id }, friend).ok);
  assert.deepEqual(me.stores, { "sticky:2 wood": 2, "sticky:3 wood": 2 });
});

test("a friend's page is told the grade of what it sees", () => {
  const world = new SharedValley({ random: makeRandom(9) }), reporter = new Reporter(world), mirror = new Mirror();
  const ann = world.enter("a".repeat(20), "Ann");
  ann.earned = levelled(10);
  const tree = world.add("tree", ann.x + 100, ann.y);
  world.as(ann, () => world.change(tree, "weight", -2, 5));
  world.step(1 / 60);
  reporter.look();
  mirror.take(JSON.parse(JSON.stringify(reporter.newsFor({ hero: ann }))));
  assert.equal(markShown(mirror.bodies.get(tree.id)), "light:2");
});
