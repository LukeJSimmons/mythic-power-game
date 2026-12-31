const vm = require("node:vm");
const test = require("node:test");
const assert = require("node:assert");
require("./load.js");

const pack = { wood: 4, stone: 9, fish: 0, junk: 3 };
const kit = { raft: 1, trailMeal: 3, fence: 0 };
const items = (options) => bagList(pack, kit, options).map((row) => row.item);

test("the bag lists goods you have, then the things you made", () => {
  assert.deepStrictEqual(items(), ["wood", "stone", "raft", "trailMeal"]);
});

test("each row says what it is", () => {
  const rows = bagList(pack, kit);
  assert.deepStrictEqual(rows[0], { item: "wood", count: 4, type: "goods" });
  assert.deepStrictEqual(rows.at(-2), { item: "raft", count: 1, type: "thing" });
  assert.deepStrictEqual(rows.at(-1), { item: "trailMeal", count: 3, type: "food" });
});

test("sorting by count puts the biggest stacks first", () => {
  assert.deepStrictEqual(items({ sort: "count" }), ["stone", "wood", "trailMeal", "raft"]);
});

test("a pinned recipe shows only goods it asks for", () => {
  assert.deepStrictEqual(items({ recipe: "raft" }), ["wood"]);
  assert.deepStrictEqual(items({ recipe: "springboard" }), ["wood"]);
});

test("pinning a recipe swaps the pin, and pinning it again lets it go", () => {
  assert.strictEqual(bagPin(null, "raft"), "raft");
  assert.strictEqual(bagPin("raft", "springboard"), "springboard");
  assert.strictEqual(bagPin("raft", "raft"), null);
});

test("a remembered pin for a recipe that no longer exists is dropped", () => {
  assert.strictEqual(bagPinned("raft"), "raft");
  assert.strictEqual(bagPinned("sail"), null);
  assert.strictEqual(bagPinned("toString"), null);
});

test("the repeat key uses the last item again only while you still have one", () => {
  assert.strictEqual(bagRepeat("raft", { raft: 1 }), "raft");
  assert.strictEqual(bagRepeat("raft", { raft: 0 }), null);
  assert.strictEqual(bagRepeat(null, { raft: 1 }), null);
});

test("items stay where you put them, and new ones go on the end", () => {
  assert.deepStrictEqual(bagArrange(["wood", "raft", "fence", "stone"], ["fence", "gone", "wood"]), ["fence", "wood", "raft", "stone"]);
});

test("moving an item puts it where the other one was", () => {
  assert.deepStrictEqual(bagMove(["a", "b", "c"], "a", "c"), ["b", "c", "a"]);
  assert.deepStrictEqual(bagMove(["a", "b", "c"], "c", "a"), ["c", "a", "b"]);
  assert.deepStrictEqual(bagMove(["a", "b"], "a", "a"), ["a", "b"]);
});

test("an item that is used up keeps its place for when you get more", () => {
  const order = bagMove(bagArrange(["wood", "stone"], ["raft", "wood", "stone"], true), "stone", "wood");
  assert.deepStrictEqual(order, ["raft", "stone", "wood"]);
});

test("every item has a line saying what it does", () => {
  const goods = vm.runInThisContext("CRAFT_GOODS"), about = vm.runInThisContext("GOODS_ABOUT");
  for (const item of goods) assert.ok(about[item], item);
  for (const [id, { text }] of Object.entries(vm.runInThisContext("CRAFTS"))) assert.ok(text, id);
});
