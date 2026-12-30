const test = require("node:test");
const assert = require("node:assert");
require("./load.js");

const still = { x: 0, y: 0, aim: 0, distance: 100 };
const OPEN = { x: 5200, y: 5200 };
const power = () => findPower("weight-steal-cone-none-rush");

function pair() {
  const things = MAP.things;
  MAP.things = () => [];
  const world = new Valley(power(), { random: makeRandom(5) });
  MAP.things = things;
  const mine = world.hero, theirs = world.addHero(power(), OPEN.x, OPEN.y + 80);
  Object.assign(mine, { x: OPEN.x, y: OPEN.y, seller: 1 });
  theirs.seller = 2;
  world.lookRound();
  const bench = world.add("bench", OPEN.x + 60, OPEN.y, { owner: 1 }), saw = world.add("sawbench", OPEN.x - 60, OPEN.y, { owner: 1 });
  theirs.pack = { wood: 50, stone: 50, "spring-stone": 1, "sky-iron": 4 };
  theirs.loading = ["sky-iron"];
  return { world, mine, theirs, bench, saw };
}
const said = (world) => world.marks.filter(({ type }) => type === "word").map(({ text }) => text);

test("another player can't refine at or fit my station", () => {
  const { world, theirs, saw } = pair();
  Object.assign(theirs, { x: saw.x - 40, y: saw.y, facing: 0 });
  for (let i = 0; i < 4; i++) world.as(theirs, () => world.strike({ hero: theirs, area: { center: saw, origin: theirs, points: [[-20, -20], [20, -20], [20, 20], [-20, 20]].map(([x, y]) => ({ x: saw.x + x, y: saw.y + y })) }, angle: 0 }));
  assert.ok(!saw.worked && !saw.reeded && !theirs.pack.planks);
  assert.ok(said(world).includes("That's someone else's sawbench"));
});

test("another player can't push, hurt, change or pick up what's mine", () => {
  const { world, theirs, bench, saw } = pair();
  const before = [bench.x, bench.y, bench.hp];
  world.as(theirs, () => {
    world.push(bench, 0, 900);
    world.hurt(bench, 100, "hit");
    world.change(saw, "weight", -2, 5);
  });
  assert.deepEqual([bench.x, bench.y, bench.hp], before);
  assert.ok(!bench.vx && !saw.dials.weight);
  Object.assign(theirs, { x: bench.x - 40, y: bench.y });
  assert.match(CRAFTING.act(world, theirs, { do: "take" }).why, /someone else's/);
  assert.ok(!bench.gone);
});

test("another player can't craft beside my bench or channel my stations", () => {
  const { world, mine, theirs, saw } = pair();
  assert.ok(CRAFTING.isBeside(world, mine, "bench"));
  assert.ok(!CRAFTING.isBeside(world, theirs, "bench"));
  world.add("kiln", OPEN.x, OPEN.y - 80, { owner: 1 });
  assert.equal(CRAFTING.act(world, theirs, { do: "lay" }).why, "I need two stations of mine close by");
  assert.ok(!saw.gone);
});

test("ownership lasts through save and load with the owner away", () => {
  const { world } = pair();
  const again = new Valley(power(), { save: JSON.parse(JSON.stringify(world.save())) });
  const things = [...again.bodies, ...[...again.areas.values()].flatMap((area) => area.things)];
  assert.deepEqual(things.filter(({ kind }) => kind === "bench" || kind === "sawbench").map(({ owner }) => owner), [1, 1]);
});
