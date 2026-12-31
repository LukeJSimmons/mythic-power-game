const test = require("node:test");
const assert = require("node:assert");
require("./load.js");

const all = () => true;
const shelfOf = (shelves, kind) => shelves.find((shelf) => shelf.kind === kind);
const placed = ({ builds, rows, singles }) => [...builds, ...singles, ...rows.flatMap(({ base, paths }) => [base, ...paths.flat()])];

test("every recipe has exactly one place on the shelves", () => {
  assert.deepEqual(recipeShelves(all).flatMap(placed).sort(), Object.keys(CRAFTS).sort());
});

test("a family sits in one row under its base's workshop, with a path for each branch", () => {
  const shelves = recipeShelves(all);
  const fire = shelfOf(shelves, "bench").rows.find(({ base }) => base === "campfire");
  assert.deepEqual(fire.paths, [["beacon", "greatBeacon"], ["forge", "crucible"]]);
  assert.ok(shelfOf(shelves, "kiln").rows.some(({ base }) => base === "ridgeBoots"));
  assert.ok(shelfOf(shelves, "bench").rows.some(({ base }) => base === "cart"));
});

test("what's cooked at a campfire has a shelf of its own", () => {
  const shelves = recipeShelves(all);
  assert.deepEqual(shelfOf(shelves, "campfire").rows.map(({ base }) => base).sort(), ["grilledFish", "stew", "trailBread", "trailMeal"]);
  assert.ok(!shelfOf(shelves, "bench").singles.includes("stew"));
});

test("unknown recipes stay off the shelves, and a known later tier keeps its column", () => {
  const knows = (id) => ["bench", "campfire", "greatBeacon", "cart"].includes(id);
  assert.deepEqual(recipeShelves(knows), [{ kind: "bench", isKnown: true, builds: ["bench"], rows: [{ base: "campfire", paths: [[null, "greatBeacon"]] }], singles: ["cart"] }, { kind: "campfire", isKnown: true, builds: [], rows: [], singles: [] }]);
  const bare = (id) => ["bench", "campfire"].includes(id);
  assert.deepEqual(recipeShelves(bare)[0], { kind: "bench", isKnown: true, builds: ["bench"], rows: [], singles: ["campfire"] });
});

test("filters combine, and only those switched on count", () => {
  const state = { ready: true, near: false, pinned: false };
  assert.ok(recipePasses({ ready: false, near: false, pinned: false }, state));
  assert.ok(recipePasses({ ready: true, near: false, pinned: false }, state));
  assert.ok(!recipePasses({ ready: true, near: true, pinned: false }, state));
});

test("a row stays when any of its tiles match, and a shelf with nothing left goes", () => {
  const shelves = recipeShelves(all);
  const sieve = recipeSieve(shelves, "all", (id) => id === "crucible");
  const bench = shelfOf(sieve, "bench");
  assert.deepEqual(sieve.filter(({ isShown }) => isShown).map(({ kind }) => kind), ["bench"]);
  assert.equal(bench.rows.filter(Boolean).length, 1);
  assert.deepEqual(bench.singles, []);
  assert.deepEqual(recipeSieve(shelves, "kiln", all).filter(({ isShown }) => isShown).map(({ kind }) => kind), ["kiln"]);
});
