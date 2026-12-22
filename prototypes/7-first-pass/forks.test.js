const test = require("node:test");
const assert = require("node:assert/strict");
require("./load.js");

const still = { x: 0, y: 0, aim: 0, distance: 200 };
const quiet = (id, options) => new World(findPower(id), { random: makeRandom(1), waves: false, ...options });
const forked = (law, bend, fork, shape = "cone") => `${law}-${bend}-${shape}-none-rush-${fork}`;
const dummy = (world, x, y, kind = "hound") => world.add(kind, world.hero.x + x, world.hero.y + y, { dummy: true, hp: 500, maxHp: 500 });
function run(world, seconds, choose = () => still) {
  for (let i = 0; i < seconds * 60; i++) world.step(1 / 60, choose(world, i));
}
const near = (actual, expected) => assert.ok(Math.abs(actual - expected) < 0.01, `${actual}, expected ${expected}`);

function learner(world, frame) {
  const foe = nearestTo(world.hero, world.foes);
  if (!foe) return still;
  const second = (frame % 720) / 60, isPatient = Math.floor(frame / 720) % 2 === 1, aim = angleTo(world.hero, foe), distance = gap(world.hero, foe);
  const way = second > 7.5 ? -1 : distance > (second > (isPatient ? 0.6 : 3.6) ? 0 : world.hero.power.shape.keeps ?? 80) ? 1 : 0;
  const hits = (isPatient ? [0.4] : [0.4, 1, 1.6, 2.2, 2.8, 3.4]).some((at) => frame % 720 === Math.round(at * 60));
  return { x: Math.cos(aim) * way, y: Math.sin(aim) * way, aim, distance, hit: hits, dash: second >= (isPatient ? 1.2 : 4.4) && second < 7.5 && distance < 200 };
}

function finishes(id, grown, isWanted, choose) {
  const power = findPower(id);
  for (const lesson of lessonsFor(power).filter(isWanted)) {
    const world = quiet(id, { training: true, unbeatable: true, grown });
    world.setLesson(lesson);
    for (let i = 0; i < 40 && !world.lessonDone; i++) run(world, 1, (now, frame) => choose(now, i * 60 + frame));
    if (!world.lessonDone) return [`${id}, grown ${grown}: ${lesson.title}`];
  }
  return [];
}

test("a learner can finish the step for every choice, with every law and shape, new or grown", () => {
  const shapes = Object.keys(SHAPES);
  const stuck = allForks().flatMap(({ bendId, forkId }, i) => Object.keys(LAWS).flatMap((law, j) =>
    finishes(forked(law, bendId, forkId, shapes[(i + j) % shapes.length]), (i + j + Math.floor(j / 2)) % 2, ({ title }) => title.startsWith("Your choice"), learner)));
  assert.deepEqual(stuck, []);
});

test("a new player can already hurt foes with every law and bend, whatever they choose", () => {
  const stuck = Object.keys(LAWS).flatMap((law) => Object.keys(BENDS).flatMap((bend) => ["", ...forksOf(bend)].flatMap((fork) =>
    finishes(forked(law, bend, fork).replace(/-$/, ""), 0, ({ title }) => title === "Make it hurt", learner))));
  assert.deepEqual(stuck, []);
});

test("choices never name a law, shape, reaction or movement", () => {
  for (const { bendId, forkId } of allForks()) {
    const source = Object.values(BENDS[bendId].forks[forkId]).map(String).join("\n");
    for (const law of Object.keys(LAWS)) assert.doesNotMatch(source, new RegExp(`["'.]${law}\\b`), `${forkId} names ${law}`);
    assert.doesNotMatch(source, /shapeId|movementId|reactionId|lawId/);
  }
});

test("a power belongs to one bend's choices only, and works without any", () => {
  assert.equal(findPower(forked("weight", "steal", "snap")), null);
  assert.equal(findPower("weight-steal").forkId, "");
  assert.equal(findPower(forked("weight", "steal", "hoard")).id, forked("weight", "steal", "hoard"));
});

test("growing pushes a law further, and can change in the middle of play", () => {
  const strongest = (grown) => {
    const world = quiet("size-place", { grown });
    const foe = dummy(world, 70, 0);
    world.step(1 / 60, { ...still, hit: true });
    run(world, 0.5);
    return world.level(foe, "size");
  };
  near(strongest(0), -NEW_LIMIT);
  near(strongest(1), -LIMIT);
  const world = quiet("size-tide", { grown: 0 });
  world.grow(1);
  world.hero.phase = 0.24;
  run(world, 0.05);
  assert.ok(world.level(world.hero, "size") > 1.9);
});

test("Hoard keeps what I gained after a dash, and loses some when I'm hurt", () => {
  const world = quiet(forked("size", "steal", "hoard"));
  const foe = dummy(world, 60, 0);
  world.act(world.hero, "hit", 0, 60);
  const gained = world.level(world.hero, "size");
  world.act(world.hero, "dash", Math.PI, 100);
  run(world, 1.5);
  near(world.level(world.hero, "size"), gained);
  near(world.level(foe, "size"), 0);
  world.hurt(world.hero, 10, "hit");
  assert.ok(world.level(world.hero, "size") < gained);
});

test("Deliver gives it all to the first foe I touch", () => {
  const world = quiet(forked("size", "steal", "deliver"));
  const foe = dummy(world, 100, 0);
  world.change(world.hero, "size", 2, Infinity);
  world.act(world.hero, "dash", 0, 100);
  run(world, 0.6);
  assert.ok(world.level(foe, "size") > 1.5);
  near(world.level(world.hero, "size"), 0);
});

test("Leash drags a tied foe along, and plain Bind doesn't", () => {
  const moved = (id) => {
    const world = quiet(id);
    const foe = dummy(world, 60, 200), from = foe.x;
    world.hero.ties = [{ body: foe, until: 9 }];
    run(world, 2, () => ({ ...still, x: -1 }));
    return from - foe.x;
  };
  assert.ok(moved(forked("size", "bind", "leash")) > 100);
  assert.ok(Math.abs(moved("size-bind")) < 5);
});

test("Puppets share changes and harm with each other, and never with me", () => {
  const world = quiet(forked("size", "bind", "puppets"));
  const one = dummy(world, 300, 0), two = dummy(world, 300, 200);
  world.hero.ties = [one, two].map((body) => ({ body, until: 9 }));
  world.act(world.hero, "dash", Math.PI, 100);
  near(world.level(one, "size"), -2);
  near(world.level(two, "size"), -2);
  near(world.level(world.hero, "size"), 0);
  world.hurt(one, 50, "hit");
  assert.ok(two.hp < 500 && world.hero.hp === world.hero.maxHp);
});

test("Snap flips me at once, both ways", () => {
  const world = quiet(forked("size", "tide", "snap"));
  world.hero.phase = 0.2;
  const levels = [];
  for (let i = 0; i < 2; i++) {
    world.hero.ready = {};
    world.act(world.hero, "dash", 0, 100);
    world.step(1 / 60, still);
    levels.push(world.level(world.hero, "size"));
  }
  assert.ok(levels[0] < -1.9 && levels[1] > 1.9, levels.join());
});

test("Undertow swings only those close to me", () => {
  const world = quiet(forked("size", "tide", "undertow"));
  const close = dummy(world, 90, 0), far = dummy(world, 300, 0);
  world.hero.phase = 0.2;
  world.step(1 / 60, still);
  near(world.level(close, "size"), world.level(world.hero, "size"));
  near(world.level(far, "size"), 0);
});

test("Patience piles marks past three, and being hurt wipes them", () => {
  const world = quiet(forked("size", "store", "patience"));
  const foe = dummy(world, 60, 0);
  for (let i = 0; i < 6; i++) world.hero.bend.hit(world, world.hero, [foe]);
  assert.equal(world.hero.marked.get(foe), 6);
  world.hurt(world.hero, 10, "hit");
  assert.equal(world.hero.marked.size, 0);
});

test("Overflow goes off on the third mark", () => {
  const world = quiet(forked("size", "store", "overflow"));
  const foe = dummy(world, 60, 0);
  for (let i = 0; i < 2; i++) world.hero.bend.hit(world, world.hero, [foe]);
  assert.equal(world.hero.landing.length, 0);
  world.hero.bend.hit(world, world.hero, [foe]);
  assert.equal(world.hero.landing.length, 1);
  assert.equal(world.hero.marked.size, 0);
});

test("Shadow follows me", () => {
  const world = quiet(forked("size", "place", "shadow"));
  run(world, 1, () => ({ ...still, x: 1 }));
  assert.equal(world.hero.circles.length, 1);
  assert.ok(gap(world.hero.circles[0], world.hero) < 10);
});

test("Traps outlast plain circles, and keep their hold on whoever leaves", () => {
  const world = quiet(forked("size", "place", "traps"));
  const foe = dummy(world, 60, 0);
  world.act(world.hero, "hit", 0, 60);
  run(world, 16);
  assert.equal(world.hero.circles.length, 1);
  foe.x += 400;
  run(world, 1.5);
  near(world.level(foe, "size"), -2);
});

test("Jump across lets go of the first foe and reaches one that isn't touching", () => {
  const world = quiet(forked("size", "spread", "jump"));
  const one = dummy(world, 60, 0), two = dummy(world, 240, 0);
  world.act(world.hero, "hit", 0, 60);
  run(world, 1);
  near(world.level(one, "size"), 0);
  near(world.level(two, "size"), -2);
});

test("Host lets me catch it, and plain Spread doesn't", () => {
  const caught = (id) => {
    const world = quiet(id);
    const foe = dummy(world, 32, 0);
    world.hero.bend.hit(world, world.hero, [foe]);
    world.step(1 / 60, still);
    return world.level(world.hero, "size");
  };
  near(caught(forked("size", "spread", "host")), -2);
  near(caught("size-spread"), 0);
});

test("changing choice in the middle of a fight is safe", () => {
  for (const { bendId, forkId } of allForks()) for (const law of ["weight", "solidity"]) {
    const world = new World(findPower(forked(law, bendId, forkId)), { random: makeRandom(2), unbeatable: true });
    run(world, 8, (now) => playBot(now, now.hero));
    world.setPower(world.hero, findPower(`${law}-${bendId}`));
    run(world, 4, (now) => playBot(now, now.hero));
    assert.ok(Number.isFinite(world.hero.x) && world.hero.circles.every(({ until }) => until < Infinity));
  }
});
