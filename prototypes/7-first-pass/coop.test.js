const { test } = require("node:test");
const assert = require("node:assert/strict");
require("./load.js");

const quiet = (ids, options = {}) => {
  const trip = new Trip(findPower(ids[0]), { random: makeRandom(3), ...options });
  trip.stepFight = () => {};
  ids.slice(1).forEach((id, i) => trip.addPlayer(findPower(id), { name: `Friend ${i}`, ...options }));
  trip.players.forEach((hero, i) => Object.assign(hero, { x: 400 + i * 400, y: 420 }));
  trip.bodies = trip.players;
  return { trip, heroes: trip.players };
};
const wait = (trip, seconds, each = () => {}) => { for (let t = 0; t < seconds; t += 1 / 60) { trip.step(1 / 60); each(); } };

test("someone down has a clock, and it stops while a friend helps", () => {
  const { trip, heroes: [ann, bo] } = quiet(["weight-steal", "size-tide"]);
  trip.hurt(ann, 500, "shot");
  const { losesAt } = ann;
  assert.ok(ann.down && losesAt - trip.time > 15);
  wait(trip, 1);
  assert.equal(ann.losesAt, losesAt);
  Object.assign(bo, { x: ann.x + 40, y: ann.y });
  wait(trip, 1);
  assert.ok(ann.losesAt > losesAt + 0.9 && ann.helped > 0.9);
  bo.hp = 50;
  wait(trip, 1.7);
  assert.ok(!ann.down && ann.hp > 30);
  assert.equal(bo.hp, 50 + RESCUE.heals);
});

test("two friends help faster than one, and being hurt sets it back", () => {
  const after = (many, isHurt) => {
    const { trip, heroes } = quiet(["weight-steal", "size-tide", "speed-tide"]);
    trip.hurt(heroes[0], 500, "shot");
    heroes.slice(1, 1 + many).forEach((hero) => Object.assign(hero, { x: heroes[0].x + 40, y: 420 }));
    wait(trip, 1);
    if (isHurt) trip.hurt(heroes[1], 10, "shot");
    return heroes[0].helped;
  };
  assert.ok(after(2) > after(1) * 1.4);
  assert.ok(after(1, true) < after(1) - 0.5);
});

test("out of time means out until the place is clear, or a boss gets angry", () => {
  const { trip, heroes: [ann, bo] } = quiet(["weight-steal", "size-tide"]);
  trip.hurt(ann, 500, "shot");
  wait(trip, RESCUE.lasts + 0.5);
  assert.ok(ann.out && ann.down && !trip.over);
  Object.assign(bo, { x: ann.x + 40, y: ann.y });
  wait(trip, 4);
  assert.ok(ann.down);
  const boss = trip.arrive("ram", [1200, 420]);
  boss.hp = boss.maxHp * 0.6;
  trip.step(1 / 60);
  assert.ok(!ann.down && !ann.out);
});

test("someone down can crawl", () => {
  const { trip, heroes: [ann] } = quiet(["weight-steal", "size-tide"]);
  trip.hurt(ann, 500, "shot");
  ann.input = { x: 1, y: 0, aim: 0, distance: 100 };
  const from = ann.x;
  wait(trip, 1);
  assert.ok(ann.x - from > 30 && ann.x - from < 70);
});

test("throwing a friend's floating foe counts as together: more harm, and both heal", () => {
  const falls = (isTogether) => {
    const { trip, heroes: [ann, bo] } = quiet(["weight-tide", "speed-store"]);
    const brute = trip.add("brute", 700, 300, { restsUntil: 999, dummy: false });
    for (const hero of [ann, bo]) hero.hp = 50;
    trip.as(isTogether ? ann : bo, () => trip.change(brute, "weight", -2, 5));
    trip.as(bo, () => trip.push(brute, 0, 500));
    trip.as(bo, () => trip.hurt(brute, 10, "crash"));
    return { harm: brute.maxHp - brute.hp, healed: [ann.hp - 50, bo.hp - 50], isShown: trip.marks.some(({ type }) => type === "together") };
  };
  const alone = falls(false), both = falls(true);
  assert.ok(Math.abs(both.harm / alone.harm - TOGETHER.harm) < 0.01);
  assert.deepEqual(both.healed, [TOGETHER.heals, TOGETHER.heals]);
  assert.deepEqual(alone.healed, [0, 0]);
  assert.ok(both.isShown && !alone.isShown);
});

test("together heals only every so often", () => {
  const { trip, heroes: [ann, bo] } = quiet(["weight-tide", "speed-store"]);
  ann.hp = 20;
  for (let i = 0; i < 8; i++) {
    const hound = trip.add("hound", 600 + i * 30, 300);
    trip.as(ann, () => trip.change(hound, "weight", -1, 5));
    trip.as(bo, () => trip.push(hound, 0, 100));
  }
  assert.equal(ann.hp, 20 + TOGETHER.heals);
});

test("a rock one friend changes and another throws makes a together hit", () => {
  const { trip, heroes: [ann, bo] } = quiet(["weight-tide", "speed-store"]);
  const rock = trip.add("rock", 700, 300), brute = trip.add("brute", 790, 300, { restsUntil: 999 });
  trip.as(ann, () => trip.change(rock, "bounce", 1, 5));
  trip.as(bo, () => trip.push(rock, 0, 1200));
  wait(trip, 0.3);
  assert.ok(brute.together > trip.time);
});

test("friends' powers barely hurt each other, for every law and bend", () => {
  for (const lawId of Object.keys(LAWS)) for (const bendId of Object.keys(BENDS)) {
    const { trip, heroes: [ann, bo] } = quiet([`${lawId}-${bendId}-ring-none-rush`, "speed-store"], { earned: 300 });
    for (let i = 0; i < 600; i++) {
      Object.assign(ann, { x: 700, y: 420 });
      if (i % 120 === 0) Object.assign(bo, { x: 760, y: 420, vx: 0, vy: 0 });
      ann.input = { x: 0, y: 0, aim: 0, distance: 60, hit: true, dash: i % 90 === 0 };
      trip.step(1 / 60);
    }
    assert.ok(bo.hp > 70, `${lawId}-${bendId} left ${bo.hp}`);
  }
});

test("a friend with the same law never changes yours", () => {
  const { trip, heroes: [ann, bo] } = quiet(["weight-steal", "weight-tide"]);
  trip.change(ann, "weight", 1, Infinity);
  trip.as(bo, () => trip.change(ann, "weight", -1, 3));
  assert.equal(trip.level(ann, "weight"), 1);
});
