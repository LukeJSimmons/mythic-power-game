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

test("goods are plain whatever a law had done to their source", () => {
  const world = meadow(), boulder = world.add("boulder", world.hero.x + 200, world.hero.y, { ore: true });
  world.change(boulder, "weight", -2, 5);
  smash(world, boulder);
  assert.deepEqual(Object.keys(loose(world)).sort(), ["ore", "stone"]);
});

test("an old save's marked goods become plain ones, with their counts summed", () => {
  const world = home();
  const save = JSON.parse(JSON.stringify(world.save()));
  Object.assign(save.hero, { x: 3900, y: 6000 });
  Object.assign(save.hero.own, { pack: { wood: 2, "sticky wood": 3, "light:3 wood": 1 }, stores: { "light+limp:2 cloth": 4 }, loading: ["sticky wood", "light wood"], got: { "light wood": { from: "in the wood" } } });
  save.offers = [{ id: 1, seller: 0, name: "Ann", give: "light wood", count: 1, want: "airy:2 stone", wantCount: 1 }];
  save.board = [{ id: 2, seller: 0, name: "Ann", give: "", want: "sticky ore" }];
  save.things.push({ kind: "joiner", x: 2750, y: 5950 }, { kind: "cart", x: 2800, y: 6000, "light wood": 4, wood: 1 });
  const again = new Valley(world.hero.power, { save });
  assert.deepEqual(again.hero.pack, { wood: 6 });
  assert.deepEqual(again.hero.stores, { cloth: 4 });
  assert.ok(again.hero.got.wood);
  assert.deepEqual([again.offers[0].give, again.offers[0].want, again.board[0].want], ["wood", "stone", "ore"]);
  const things = again.save().things;
  assert.ok(!things.some(({ kind }) => kind === "joiner"));
  assert.equal(things.find(({ kind }) => kind === "cart").wood, 5);
});

test("a friend's old marked goods are plain too", () => {
  const world = new SharedValley({ random: makeRandom(3) }), ann = world.enter("a".repeat(20), "Ann");
  ann.stores = { wood: 1 };
  world.leave(ann);
  const save = JSON.parse(JSON.stringify(world.save()));
  const profiles = Object.values(save.profiles ?? {});
  assert.equal(profiles.length, 1);
  profiles[0].stores = { "sticky wood": 2, wood: 1 };
  const again = new SharedValley({ random: makeRandom(3), save });
  assert.deepEqual(again.enter("a".repeat(20), "Ann").stores, { wood: 3 });
});

function pair() {
  const world = home(), friend = world.addPlayer(findPower("size-bind-cone-none-rush"), { seller: 7 });
  Object.assign(friend, { x: world.hero.x, y: world.hero.y });
  return { world, me: world.hero, friend };
}
const offer = { do: "offer", give: "wood", count: 5, want: "stone", wantCount: 4 };

const beside = (world, kind) => world.add(kind, world.hero.x + 60, world.hero.y);

test("trail meals come three at a time and let me slip past foes", () => {
  const world = home(), { hero } = world;
  beside(world, "campfire");
  hero.pack = { "dried-fish": 5, food: 5 };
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
  world.hero.pack = { wood: 3 };
  assert.ok(act(world, { do: "store", id: null }).ok);
  assert.deepEqual(world.hero.stores, { wood: 3 });
  assert.deepEqual(friend.stores, {});
});

test("storage survives saving", () => {
  const world = home();
  world.hero.stores = { fish: 2 };
  const save = JSON.parse(JSON.stringify(world.save()));
  assert.deepEqual(new Valley(world.hero.power, { save }).hero.stores, { fish: 2 });
});

test("a friend can take my offer, and I am paid into storage", () => {
  const { world, me, friend } = pair();
  me.stores = { wood: 5 };
  assert.ok(act(world, offer).ok);
  assert.deepEqual(me.stores, {});
  const [{ id }] = world.offers;
  assert.ok(!act(world, { do: "accept", offer: id }).ok);
  assert.ok(!act(world, { do: "accept", offer: id }, friend).ok);
  friend.pack = { stone: 4 };
  assert.ok(act(world, { do: "accept", offer: id }, friend).ok);
  assert.deepEqual([me.stores, friend.stores, friend.pack, world.offers], [{ stone: 4 }, { wood: 5 }, {}, []]);
});

test("only I can withdraw my offer, and it comes back to me", () => {
  const { world, me, friend } = pair();
  me.stores = { wood: 5 };
  act(world, offer);
  const [{ id }] = world.offers;
  assert.ok(!act(world, { do: "withdraw", offer: id }, friend).ok);
  assert.ok(act(world, { do: "withdraw", offer: id }).ok);
  assert.deepEqual([me.stores, world.offers], [{ wood: 5 }, []]);
});

test("offers reject nonsense and are kept when saved", () => {
  const world = home();
  world.hero.stores = { wood: 5 };
  for (const bad of [{ count: 0 }, { count: 6 }, { count: 1.5 }, { wantCount: -1 }, { want: "gold" }, { give: "toString" }]) assert.ok(!act(world, { ...offer, ...bad }).ok, JSON.stringify(bad));
  act(world, offer);
  const save = JSON.parse(JSON.stringify(world.save()));
  assert.deepEqual(new Valley(world.hero.power, { save }).offers, world.offers);
});

test("an offer taken while its owner is away waits in their storage", () => {
  const world = new SharedValley({ random: makeRandom(3) }), key = (letter) => letter.repeat(20);
  const at = { x: MAP.home.x - 350, y: MAP.home.y - 50 };
  const seller = world.enter(key("a"), "Ann");
  Object.assign(seller, at, { stores: { wood: 5 } });
  assert.ok(world.craft(seller, offer).ok);
  world.leave(seller);
  const buyer = world.enter(key("b"), "Bo");
  Object.assign(buyer, at, { pack: { stone: 4 } });
  assert.ok(world.craft(buyer, { do: "accept", offer: world.offers[0].id }).ok);
  assert.deepEqual(world.enter(key("a"), "Ann").stores, { stone: 4 });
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
  Object.assign(ann, { x: bo.x, y: bo.y, stores: { wood: 2 } });
  bo.stores = { fish: 3 };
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

test("the town board keeps what I post until I take it down", () => {
  const { world, friend } = pair();
  const post = { do: "post", give: "wood", want: "stone" };
  for (const bad of [{ give: "", want: "" }, { give: "gold" }, { want: "wood" }]) assert.ok(!act(world, { ...post, ...bad }).ok, JSON.stringify(bad));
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
  assert.ok(world.craft(ann, { do: "post", give: "wood" }).ok);
  world.leave(ann);
  const again = new SharedValley({ random: makeRandom(3), save: JSON.parse(JSON.stringify(world.save())) });
  assert.deepEqual(again.board, [{ id: 1, seller: ann.seller, name: "Ann", give: "wood", want: "" }]);
  assert.equal(again.folk, 1);
});

test("goods stay with me at home until I store them", () => {
  const world = home(), { hero } = world;
  hero.pack = { wood: 3, stone: 2 };
  world.step(1 / 60);
  assert.deepEqual([hero.pack, hero.stores], [{ wood: 3, stone: 2 }, {}]);
  assert.ok(CRAFTING.act(world, hero, { do: "store", id: "wood" }).ok);
  assert.deepEqual([hero.pack, hero.stores], [{ stone: 2 }, { wood: 3 }]);
  assert.ok(CRAFTING.act(world, hero, { do: "store", id: null }).ok);
  assert.deepEqual([hero.pack, hero.stores], [{}, { wood: 3, stone: 2 }]);
  Object.assign(hero, { x: 9000, y: 1400, pack: { wood: 1 } });
  assert.ok(!CRAFTING.act(world, hero, { do: "store", id: null }).ok);
});

test("I can take stored goods back out, but only at home", () => {
  const world = home(), { hero } = world;
  hero.stores = { wood: 3 };
  hero.pack = { wood: 1 };
  assert.ok(act(world, { do: "takeOut", id: "wood" }).ok);
  assert.deepEqual([hero.pack, hero.stores], [{ wood: 4 }, {}]);
  Object.assign(hero, { x: 9000, y: 1400, stores: { wood: 2 } });
  assert.ok(!act(world, { do: "takeOut", id: "wood" }).ok);
});
