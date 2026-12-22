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
  const striker = lesson.spots.some(([, , , extra]) => extra?.shootsAt) && world.foes.find((foe) => foe.shootsAt);
  if (striker?.kind === "archer") return still;
  if (striker) {
    const sidestep = Math.floor(frame / 330) % 2 ? Math.PI / 2 : 0;
    const away = angleTo(striker, hero) + sidestep, isNear = gap(hero, striker) < 130, flees = striker.windupLeft > 0 && striker.windupLeft < 0.4;
    return flees ? { ...still, x: Math.cos(away), y: Math.sin(away) } : isNear ? still : { ...still, x: -Math.cos(away - sidestep), y: -Math.sin(away - sidestep) };
  }
  if (lesson.todo.startsWith("Walk in")) {
    const middle = { x: lesson.spots.reduce((sum, [, x]) => sum + x, 0) / lesson.spots.length, y: lesson.spots.reduce((sum, [, , y]) => sum + y, 0) / lesson.spots.length };
    const way = angleTo(hero, middle);
    return gap(hero, middle) < 30 ? still : { ...still, x: Math.cos(way), y: Math.sin(way) };
  }
  if (lesson.title.startsWith("Your shape")) {
    const middle = { x: 0, y: 0 };
    for (const [, x, y] of lesson.spots) {
      middle.x += x / lesson.spots.length;
      middle.y += y / lesson.spots.length;
    }
    return { ...still, aim: angleTo(hero, middle), distance: gap(hero, middle), hit: at(frame, 0.3) };
  }
  const triesAnotherFoe = Math.floor(frame / 330) % 3 === 2;
  const nearest = nearestTo(hero, world.foes), foe = (triesAnotherFoe && nearestTo(hero, world.foes.filter((other) => other !== nearest))) || nearest;
  if (!foe) return still;
  const aim = angleTo(hero, foe), distance = gap(hero, foe);
  if (lesson.title.startsWith("Your dash") || lesson.todo.startsWith("Dash at")) return { ...still, aim, distance, dash: at(frame, 0.5, 3) };
  const closer = distance > (frame % 330 > 132 ? 0 : hero.power.shape.keeps ?? 80);
  const dash = at(frame, 2.3, 3.9), triesAnotherWay = dash && Math.floor(frame / 330) % 2 === 1;
  return { x: closer ? Math.cos(aim) : 0, y: closer ? Math.sin(aim) : 0, aim: triesAnotherWay ? aim + Math.PI : aim, distance, hit: at(frame, 0.4, 1.1, 1.8), dash };
}

test("a beginner can finish every lesson for every law, bend and shape", () => {
  const stuck = [];
  for (const power of samplePowers({ reactions: ["none"] }))
    for (const lesson of lessonsFor(power).filter(({ range }) => !range)) {
      const world = open(power.id, lesson);
      for (let i = 0; i < 35 && !world.lessonDone; i++) run(world, 1, (now, frame) => beginner(now, i * 60 + frame));
      if (!world.lessonDone) stuck.push(`${power.id}: ${lesson.title}`);
    }
  assert.deepEqual(stuck, []);
});

test("a beginner can set off every reaction with every law, bend and shape", () => {
  const stuck = [];
  for (const power of samplePowers({ random: makeRandom(2) }).filter(({ reaction }) => reaction.lesson)) {
    const world = open(power.id, lessonsFor(power).find(({ title }) => title.startsWith("Your reaction")));
    for (let i = 0; i < 35 && !world.lessonDone; i++) run(world, 1, (now, frame) => beginner(now, i * 60 + frame));
    if (!world.lessonDone) stuck.push(power.id);
  }
  assert.deepEqual(stuck, []);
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
  for (const { id } of samplePowers({ random: makeRandom(3) })) {
    const lesson = lessonsFor(findPower(id)).at(-1);
    const world = open(id, lesson);
    run(world, 8, beginner);
    run(world, 1.5);
    Object.assign(world.hero, { x: 1340, y: 60 });
    run(world, 25);
    for (const [, x, y] of lesson.spots)
      assert.ok(world.foes.some((foe) => gap(foe, { x, y }) < 8 && foe.hp === foe.maxHp || foe.home.x === x && foe.home.y === y && gap(foe, world.hero) < FIELD.reach), `${id} at ${x}, ${y}`);
  }
});

test("training foes never attack, and only weak ones can fall", () => {
  const world = open("size-steal-ring-fallen", lessonsFor(findPower("size-steal-ring-fallen")).at(-1));
  for (const foe of world.foes) world.hurt(foe, 500, "hit");
  run(world, 1);
  assert.equal(world.felled, 1);
  assert.equal(world.stats.taken, 0);
});

test("each movement carries you somewhere different", () => {
  const ends = Object.keys(MOVEMENTS).map((movement) => {
    const world = open(`weight-store-cone-none-${movement}`, { spots: [["brute", 500, 520]], start: { x: 740, y: 520 }, done: () => false });
    world.step(1 / 60, { ...still, aim: Math.PI, distance: 240, dash: true });
    let highest = 0;
    run(world, 1.2, () => { highest = Math.max(highest, world.hero.z); return still; });
    return { movement, x: Math.round(world.hero.x), foe: Math.round(world.foes[0].x), highest: Math.round(highest) };
  });
  const by = Object.fromEntries(ends.map((end) => [end.movement, end]));
  assert.ok(by.leap.highest > 100 && by.rush.highest < 50, JSON.stringify(ends));
  assert.ok(by.kick.x > 800 && by.rush.x < 700, JSON.stringify(ends));
  assert.ok(by.charge.foe < 470 && by.reel.foe > 510, JSON.stringify(ends));
});
