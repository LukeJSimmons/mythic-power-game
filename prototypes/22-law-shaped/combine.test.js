const test = require("node:test");
const assert = require("node:assert");
require("./load.js");
require("./server.js");

const OPEN = { x: 3900, y: 5200 };

function heavy() {
  const things = MAP.things;
  MAP.things = () => [];
  const world = new Valley(findPower("weight-steal-cone-none-rush"), { random: makeRandom(3) });
  MAP.things = things;
  Object.assign(world.hero, OPEN, { seller: 0 });
  world.lookRound();
  return world;
}

test("two people's laws join, mine first", () => {
  const hero = heavy().hero;
  assert.deepEqual(itemJoin("size:low:7", "high", hero), { make: "weight:high:0+size:low:7" });
  assert.deepEqual(itemJoin("size:low:7", "plain", hero), { make: "size:low:7" });
  assert.deepEqual(itemJoin("weight:low:0", "high", hero), { make: "weight:high:0" });
});

test("matching laws stack and opposites are refused", () => {
  const hero = heavy().hero;
  assert.deepEqual(itemJoin("weight:high:7", "high", hero), { make: "weight:high:0+weight:high:7" });
  assert.match(itemJoin("weight:low:7", "high", hero).why, /opposite/i);
});

test("an item that already holds two laws keeps both", () => {
  const hero = heavy().hero;
  for (const make of ["weight:low:0+size:low:7", "size:low:7+speed:low:8"]) assert.deepEqual(itemJoin(make, "high", hero), { make });
});

test("a combined item is known, named for both and refuses nonsense", () => {
  assert.ok(itemIsKnown("raft@weight:high:0+size:low:7"));
  assert.equal(itemName("raft@weight:high:0+size:low:7"), `Raft (${LAWS.weight.high}, ${LAWS.size.low})`);
  for (const make of ["weight:high:0+weight:low:7", "weight:high:0+size:low:0", "weight:high:0+size:low:7+speed:low:8", "weight:high:0+"])
    assert.ok(!itemIsKnown(`raft@${make}`), make);
});

test("a placed combined item hands out both laws", () => {
  const world = heavy();
  const x = world.hero.x, y = world.hero.y;
  world.add("campfire", x, y, { make: "weight:high:0+size:low:7", holder: 0 });
  const rock = world.add("boulder", x + 50, y);
  for (let i = 0; i < 30; i++) world.step(1 / 60, { x: 0, y: 0, aim: 0, distance: 60 });
  assert.equal(rock.dials.weight.target, 1);
  assert.equal(rock.dials.size.target, -1);
});

test("every law has an icon at both ends", () => {
  for (const law of Object.keys(LAWS)) for (const end of ["low", "high"]) assert.ok(ITEM_ICONS[law]?.[end], `${law} ${end}`);
});
