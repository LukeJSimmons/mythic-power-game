const test = require("node:test");
const assert = require("node:assert");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");

for (const file of ["random.js", "map.js"]) vm.runInThisContext(fs.readFileSync(path.join(__dirname, file), "utf8"), file);
const [map, random] = vm.runInThisContext("[MAP, makeRandom]");
const all = map.things(random(7));
const only = (kind) => all.filter((thing) => thing.kind === kind);
const gap = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
const step = 20;

function flood(isShut) {
  const wide = map.width / step, high = map.height / step, seen = new Uint8Array(wide * high);
  const first = Math.floor(map.start.y / step) * wide + Math.floor(map.start.x / step), queue = [first];
  seen[first] = 1;
  while (queue.length) {
    const at = queue.pop(), column = at % wide, row = (at - column) / wide;
    for (let dx = -1; dx <= 1; dx++) for (let dy = -1; dy <= 1; dy++) {
      const c = column + dx, r = row + dy, next = r * wide + c;
      if (c < 0 || r < 0 || c >= wide || r >= high || seen[next] || isShut((c + 0.5) * step, (r + 0.5) * step)) continue;
      seen[next] = 1;
      queue.push(next);
    }
  }
  return (x, y) => seen[Math.floor(y / step) * wide + Math.floor(x / step)] === 1;
}
function eachCell(visit) {
  for (let y = step / 2; y < map.height; y += step) for (let x = step / 2; x < map.width; x += step) visit(x, y);
}
const isShut = (x, y) => map.isWall(x, y) || map.isWater(x, y) || map.isHouse(x, y);

test("the valley holds a sensible number of each thing, for any seed", () => {
  for (const seed of [1, 2, 3, 4, 5, 6, 7]) {
    const count = {};
    for (const { kind } of map.things(random(seed))) count[kind] = (count[kind] || 0) + 1;
    const total = Object.values(count).reduce((a, b) => a + b);
    if (seed === 7) console.log(total, count);
    assert.ok(total >= 3000 && total <= 5000, `${total}`);
    for (const kind of ["tree", "crop", "soil", "fish", "boulder"]) assert.ok(count[kind] >= 20, kind);
  }
});

test("the same seed gives the same valley", () => assert.deepStrictEqual(map.things(random(7)), all));

test("nothing stands in a forbidden spot", () => {
  for (const { kind, x, y } of all) {
    const where = `${kind} at ${x}, ${y}`;
    assert.ok(x > 0 && y > 0 && x < map.width && y < map.height, where);
    assert.ok(!map.isWall(x, y) && !map.isHouse(x, y) && !map.isPath(x, y) && !map.onBridge(x, y), where);
    assert.ok(map.ramps.every((ramp) => gap(ramp, { x, y }) > ramp.r), where);
    assert.strictEqual(map.isWater(x, y), kind === "fish", where);
    assert.strictEqual(map.isField(x, y), kind === "crop" || kind === "soil", where);
  }
});

test("trees leave room to walk between them", () => {
  const trees = only("tree");
  trees.forEach((tree, i) => {
    assert.ok(tree.size >= 0.8 && tree.size <= 1.4);
    for (let j = i + 1; j < trees.length; j++) assert.ok(gap(tree, trees[j]) >= 75);
  });
});

test("a new player finds a tree, crop, fish and boulder close by", () => {
  assert.ok(map.isHome(map.start.x, map.start.y) && !isShut(map.start.x, map.start.y));
  for (const kind of ["tree", "crop", "fish", "boulder"]) {
    const least = Math.min(...only(kind).map((thing) => gap(thing, map.start)));
    console.log(kind, Math.round(least));
    assert.ok(least < 1300, kind);
  }
});

test("ore is richer near danger", () => {
  const share = (list) => list.filter((boulder) => boulder.ore).length / list.length;
  const rocks = only("boulder");
  assert.ok(share(rocks.filter((rock) => map.dangerAt(rock.x, rock.y) > 0.6)) > share(rocks.filter((rock) => map.dangerAt(rock.x, rock.y) < 0.5)));
});

test("paths, bridges and ramps can be walked", () => {
  for (const points of map.paths) for (const [x, y] of points) assert.ok(!isShut(x, y), `path at ${x}, ${y} in ${map.regionAt(x, y)}`);
  for (const { x, y, length, angle } of map.bridges) for (let t = -0.5; t <= 0.5; t += 0.02) assert.ok(!isShut(x + Math.cos(angle) * length * t, y + Math.sin(angle) * length * t));
  for (const { x, y, r } of map.ramps) for (let t = -r + 20; t < r - 20; t += 10) assert.ok(!map.isWall(x, y + t) && !map.isWall(x + t, y));
});

test("every region is reached from the start, and nowhere is cut off", () => {
  const isReached = flood(isShut), reached = {};
  let open = 0, lost = 0;
  eachCell((x, y) => {
    if (isShut(x, y) || map.isIsland(x, y) || map.isShelf(x, y) || map.isHollow(x, y)) return;
    open++;
    if (isReached(x, y)) reached[map.regionAt(x, y)] = true;
    else lost++;
  });
  for (const region of ["home", "field", "wood", "hill", "ridge", "meadow"]) assert.ok(reached[region], region);
  assert.ok(lost / open < 0.001, `${lost} of ${open}`);
});

test("the cliff and the river leak nowhere but at ramps and bridges", () => {
  const isRidgeReached = flood((x, y) => map.isWall(x, y) || map.ramps.some((ramp) => gap(ramp, { x, y }) <= ramp.r));
  const isFarReached = flood((x, y) => map.isWater(x, y) || map.onBridge(x, y, 20));
  eachCell((x, y) => {
    if (map.isRidge(x, y) && !map.isWall(x, y) && map.ramps.every((ramp) => gap(ramp, { x, y }) > ramp.r)) assert.ok(!isRidgeReached(x, y), `${x}, ${y}`);
  });
  assert.ok(!isFarReached(9000, 6000));
});

test("danger rises from home to the ridge", () => {
  assert.strictEqual(map.dangerAt(map.start.x, map.start.y), 0);
  assert.ok(map.dangerAt(9700, 6300) > 0.3);
  assert.ok(map.dangerAt(11500, 500) > 0.9);
});

test("a million wall checks are quick", () => {
  const begin = performance.now();
  let hits = 0;
  for (let i = 0; i < 1e6; i++) if (map.isWall((i * 37) % 12000, (i * 91) % 8000)) hits++;
  const took = performance.now() - begin;
  console.log(`${took.toFixed(1)} ms`, hits);
  assert.ok(took < 100);
});

test("no long empty walks: something is always close on dry land", () => {
  for (let x = 100; x < map.width; x += 100) for (let y = 100; y < map.height; y += 100) {
    if (map.isHome(x, y) || map.isWater(x, y) || map.isHollow(x, y) || Math.hypot(x - map.lake.island.x, y - map.lake.island.y) < map.lake.island.r + 20) continue;
    assert.ok(Math.min(...all.map((thing) => gap(thing, { x, y }))) < 600, `${x}, ${y}`);
  }
});
