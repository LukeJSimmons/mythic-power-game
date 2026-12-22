const test = require("node:test");
const assert = require("node:assert/strict");
require("./load.js");

const still = { x: 0, y: 0, aim: 0, distance: 200 };
const ALLY = "weight-steal";

function open(id, lesson) {
  const world = new World(findPower(id), { random: makeRandom(1), training: true, unbeatable: true });
  world.setLesson(lesson, findPower(ALLY));
  return world;
}

function run(world, seconds, choose = () => still) {
  for (let i = 0; i < seconds * 60; i++) world.step(1 / 60, choose(world, i));
}

const at = (frame, ...seconds) => seconds.some((second) => frame % 330 === Math.round(second * 60));

function beginner(world, frame) {
  const { hero, lesson } = world;
  if (lesson.spots.some(([, , , extra]) => extra?.shootsAt)) return still;
  if (lesson.title.startsWith("Your shape")) {
    const middle = { x: 0, y: 0 };
    for (const [, x, y] of lesson.spots) {
      middle.x += x / lesson.spots.length;
      middle.y += y / lesson.spots.length;
    }
    return { ...still, aim: angleTo(hero, middle), distance: gap(hero, middle), hit: at(frame, 0.3) };
  }
  const foe = nearestTo(hero, world.foes);
  if (!foe) return still;
  const aim = angleTo(hero, foe), distance = gap(hero, foe);
  const closer = distance > (frame % 330 > 132 ? 0 : 80);
  return { x: closer ? Math.cos(aim) : 0, y: closer ? Math.sin(aim) : 0, aim, distance, hit: at(frame, 0.4, 1.1, 1.8), dash: at(frame, 2.3, 3.9) };
}

test("a beginner can finish every lesson for every law, bend and shape", () => {
  for (const power of allPowers({ reactions: ["none"] }))
    for (const lesson of lessonsFor(power).filter(({ range }) => !range)) {
      const world = open(power.id, lesson);
      for (let i = 0; i < 15 && !world.lessonDone; i++) run(world, 1, (now, frame) => beginner(now, i * 60 + frame));
      assert.ok(world.lessonDone, `${power.name}: ${lesson.title}`);
    }
});

test("a beginner can set off every reaction with every law, bend and shape", () => {
  for (const power of allPowers().filter(({ reaction }) => reaction.lesson)) {
    const world = open(power.id, lessonsFor(power).find(({ title }) => title.startsWith("Your reaction")));
    for (let i = 0; i < 35 && !world.lessonDone; i++) run(world, 1, (now, frame) => beginner(now, i * 60 + frame));
    assert.ok(world.lessonDone, power.name);
  }
});

test("nothing moves and no lesson finishes until you do something", () => {
  for (const id of ["weight-steal-cone-fallen", "pull-spread-ring-impact", "size-place-throw-fallen", "solidity-store-line-impact"])
    for (const lesson of lessonsFor(findPower(id), { greet: true })) {
      const world = open(id, lesson);
      const before = world.foes.map(({ x, y }) => [x, y]);
      run(world, 6);
      assert.deepEqual(world.foes.map(({ x, y }) => [x, y]), before, `${id}: ${lesson.title}`);
      assert.equal(world.lessonDone, false, `${id}: ${lesson.title}`);
    }
});

test("the open range goes back to how it was once you leave it alone", () => {
  for (const { id } of allPowers({ shapes: ["cone"], reactions: ["impact"] })) {
    const lesson = lessonsFor(findPower(id)).at(-1);
    const world = open(id, lesson);
    run(world, 8, beginner);
    Object.assign(world.hero, { x: 100, y: 100 });
    run(world, 25);
    for (const [, x, y] of lesson.spots)
      assert.ok(world.foes.some((foe) => gap(foe, { x, y }) < 8 && foe.hp === foe.maxHp), `${id} at ${x}, ${y}`);
  }
});

test("training foes never attack, and only weak ones can fall", () => {
  const world = open("size-steal-ring-fallen", lessonsFor(findPower("size-steal-ring-fallen")).at(-1));
  for (const foe of world.foes) world.hurt(foe, 500, "hit");
  run(world, 1);
  assert.equal(world.felled, 1);
  assert.equal(world.stats.taken, 0);
});
