require("./load.js");
const { test } = require("node:test");
const assert = require("node:assert");

const STILL = { x: 0, y: 0, aim: 0, distance: 200 };
const tripWith = (id, options = {}) => new Trip(findPower(id), { random: makeRandom(3), ...options });
const wait = (trip, seconds, input = STILL) => { for (let t = 0; t < seconds; t += 1 / 60) trip.step(1 / 60, input); };
function meetRam(id = "weight-steal", options) {
  const trip = tripWith(id, options);
  trip.enterStage(3);
  while (!trip.foes.length) trip.step(1 / 60, STILL);
  return { trip, ram: trip.foes[0] };
}
function clearStage(trip) {
  trip.wave = trip.place.waves.length;
  if (trip.goal) trip.goal.done = true;
  trip.bodies = trip.bodies.filter(({ isFoe }) => !isFoe);
  wait(trip, 2);
}

test("each level costs half as much again as the last", () => {
  for (const level of [2, 4, 6]) assert.ok(Math.abs(levelAt(costOf(level)) - level) < 1e-9);
  assert.ok(Math.abs((costOf(5) - costOf(4)) / (costOf(4) - costOf(3)) - 1.5) < 1e-9);
});

test("all six levels are reached before the Ram", () => {
  const trip = tripWith("weight-steal");
  const worth = TRIPS.fort.slice(0, 3).flatMap(({ waves }) => waves).flatMap(Object.entries).reduce((sum, [kind, many]) => sum + WORTH[kind] * many, 0);
  assert.equal(trip.rank, 1);
  assert.equal(trip.hero.limit, 1);
  trip.gain(worth);
  assert.equal(trip.rank, 6);
  assert.equal(trip.hero.limit, 2);
});

test("every part of every list has its own upgrade in words", () => {
  for (const list of [SHAPES, MOVEMENTS, LAWS, BENDS, REACTIONS]) for (const [id, part] of Object.entries(list)) assert.ok(part.mastered?.length > 10, id);
  const texts = tripWith("weight-steal-cone-none-leap");
  texts.gain(costOf(6) + 1);
  assert.equal(new Set(texts.news).size, 5);
});

test("each level hits harder, and shows a burst that throws foes back", () => {
  const harmAt = (level) => {
    const trip = tripWith("weight-steal", { earned: costOf(level) + 0.01 });
    const brute = trip.add("brute", 600, 420);
    trip.hurt(brute, 5, "hit");
    return brute.maxHp - brute.hp;
  };
  for (let level = 2; level <= 6; level++) assert.ok(harmAt(level) > harmAt(level - 1) * 1.25);
  const trip = tripWith("weight-steal");
  const hound = trip.add("hound", trip.hero.x + 80, trip.hero.y);
  trip.gain(costOf(2) + 0.01);
  assert.ok(hound.vx > 300);
  assert.ok(trip.slowFor > 0 && trip.told.text.includes("cone"));
});

test("a hound takes four hits on the path, and two by the courtyard", () => {
  const hitsAt = (earned) => {
    const trip = tripWith("weight-steal", { earned });
    const hound = trip.add("hound", 600, 420);
    let hits = 0;
    while (hound.hp > 0 && hits < 20) { trip.hurt(hound, HIT.damage, "hit"); hits++; }
    return hits;
  };
  const before = TRIPS.fort.slice(0, 2).flatMap(({ waves }) => waves).flatMap(Object.entries).reduce((sum, [kind, many]) => sum + WORTH[kind] * many, 0);
  assert.equal(hitsAt(0), 4);
  assert.ok(hitsAt(before + 10) <= 2);
});

test("level three gives a second dash straight after the first", () => {
  const dashesIn = (level) => {
    const trip = tripWith("weight-steal", { earned: costOf(level) + 0.01, unbeatable: true });
    let dashes = 0;
    const dash = trip.dash.bind(trip);
    trip.dash = (...all) => { dashes++; dash(...all); };
    wait(trip, 0.9, { ...STILL, dash: true });
    return dashes;
  };
  assert.equal(dashesIn(2), 1);
  assert.equal(dashesIn(3), 2);
});

test("your own law never shields foes once it is mastered", () => {
  const harm = (level) => {
    const trip = tripWith("solidity-steal", { earned: costOf(level) + 0.01 });
    const hound = trip.add("brute", 600, 420);
    trip.change(hound, "solidity", trip.hero.limit, 9);
    for (let i = 0; i < 40; i++) trip.turnDials(hound, 1 / 60);
    const before = hound.hp;
    trip.hurt(hound, 5, "hit");
    return before - hound.hp;
  };
  assert.ok(harm(4) > harm(3) * 1.8);
});

test("hounds get behind you, and only a few bite at once", () => {
  const trip = tripWith("weight-steal", { unbeatable: true });
  trip.wave = 99;
  trip.hero.x = 700;
  for (let i = 0; i < 6; i++) trip.add("hound", 1000, 300 + i * 40);
  let behind = 0, seen = 0, most = 0;
  for (let i = 0; i < 900; i++) {
    trip.step(1 / 60, STILL);
    const biting = trip.foes.filter((foe) => foe.windupLeft > 0 || trip.has(foe, "lunging"));
    most = Math.max(most, biting.length);
    if (i < 200) continue;
    for (const foe of trip.foes) { seen++; if (Math.cos(angleTo(trip.hero, foe) - trip.hero.facing) < 0) behind++; }
  }
  assert.ok(behind / seen > 0.6, `${behind / seen}`);
  assert.ok(most <= 3, `${most}`);
  assert.ok(trip.stats.taken > 30);
});

test("a hound's bite misses if you step aside", () => {
  const trip = tripWith("weight-steal");
  trip.wave = 99;
  trip.hero.x = 700;
  const hound = trip.add("hound", 800, 420);
  hound.windupLeft = 0.4;
  for (let i = 0; i < 50; i++) trip.step(1 / 60, { ...STILL, y: -1 });
  assert.equal(trip.hero.hp, 100);
});

test("a brute staggers you, and a plain hit doesn't stop its slam", () => {
  const trip = tripWith("weight-steal");
  trip.wave = 99;
  trip.hero.x = 700;
  const brute = trip.add("brute", 780, 420);
  brute.windupLeft = 0.3;
  trip.push(brute, 0, HIT.shove);
  assert.ok(brute.windupLeft > 0);
  wait(trip, 0.4);
  assert.ok(trip.hero.hp < 80);
  assert.ok(trip.hero.ready.hit > trip.time + 0.5);
});

test("hitting a ghost doesn't keep it a ghost", () => {
  const trip = tripWith("solidity-steal", { earned: costOf(6) + 1, unbeatable: true });
  trip.wave = 99;
  const brute = trip.add("brute", trip.hero.x + 60, trip.hero.y, { restsUntil: 999 });
  let solidAgain = false;
  for (let i = 0; i < 420; i++) {
    trip.hero.bend.hit(trip, trip.hero, [brute], brute);
    trip.step(1 / 60, STILL);
    if (i > 60 && !brute.ghost) solidAgain = true;
  }
  assert.ok(solidAgain);
});

test("archers back away from you", () => {
  const trip = tripWith("weight-steal", { unbeatable: true });
  trip.wave = 99;
  trip.hero.x = 700;
  const archer = trip.add("archer", 820, 420, { restsUntil: 9 });
  wait(trip, 2);
  assert.ok(gap(trip.hero, archer) > 200);
});

test("waves no longer heal you, but clearing a place does", () => {
  const trip = tripWith("weight-steal");
  trip.hero.hp = 40;
  trip.wave = 1;
  wait(trip, 1.1);
  assert.equal(trip.wave, 2);
  assert.equal(trip.hero.hp, 40);
});

test("a foe you've met is never tougher later", () => {
  const trip = tripWith("weight-steal", { earned: 200 });
  trip.enterStage(2);
  assert.equal(trip.add("hound", 700, 400).hp, KINDS.hound.hp);
});

test("throwing a tied foe over the edge doesn't hurt you", () => {
  const { trip, ram } = meetRam("weight-bind");
  trip.hero.ties = [{ body: ram, until: 99 }];
  trip.goOver(ram);
  assert.equal(trip.hero.hp, 100);
});

test("a shoved foe goes over the edge and counts, whoever shoved it", () => {
  const trip = tripWith("weight-steal");
  const hound = trip.add("hound", 700, 640);
  trip.push(hound, Math.PI / 2, 700);
  wait(trip, 0.5);
  assert.ok(!trip.bodies.includes(hound));
  assert.equal(trip.earned, 1);
});

test("hounds and archers never walk over the edge by themselves", () => {
  for (const kind of ["hound", "archer", "brute"]) for (const stage of [0, 1, 2]) {
    const trip = tripWith("weight-steal", { unbeatable: true });
    let fallen = 0;
    trip.goOver = () => { fallen++; };
    trip.enterStage(stage);
    trip.wave = 9;
    const [x, y] = trip.place.entries[1];
    trip.add(kind, x, y);
    trip.heroes[0].y = stage === 1 ? 600 : trip.place.drops[0].y - 25;
    wait(trip, 12);
    assert.equal(fallen, 0, `${kind} at ${stage}`);
  }
});

test("a fallen hero climbs back up hurt", () => {
  const trip = tripWith("weight-steal");
  Object.assign(trip.hero, { x: 700, y: 640 });
  trip.push(trip.hero, Math.PI / 2, 700);
  wait(trip, 0.5);
  assert.equal(trip.hero.hp, 80);
  assert.ok(!trip.overPit(trip.hero));
});

test("the way on opens only when the fight is over, and healing comes with it", () => {
  const trip = tripWith("weight-steal");
  trip.hero.hp = 30;
  assert.ok(!trip.canLeave);
  clearStage(trip);
  assert.ok(trip.canLeave);
  assert.equal(trip.hero.hp, 100);
  Object.assign(trip.hero, { x: trip.place.gate.x - 20, y: trip.place.gate.y });
  wait(trip, 0.1);
  assert.equal(trip.stage, 1);
});

test("the choice comes after the courtyard, with three foes to try it on", () => {
  const trip = tripWith("pull-tide", { earned: 100 });
  trip.enterStage(2);
  clearStage(trip);
  assert.ok(trip.mayChoose && !trip.canLeave);
  assert.equal(trip.foes.length, 3);
  trip.chooseFork(findPower(`${trip.hero.power.id}-${forksOf("tide")[1]}`));
  assert.ok(trip.canLeave);
});

test("the Ram loses a sixth when it goes over, whatever your level, then climbs back angrier with hounds", () => {
  for (const earned of [0, 200]) {
    const { trip, ram } = meetRam("weight-steal", { unbeatable: true, earned });
    trip.dropIn(ram);
    assert.ok(Math.abs(ram.hp / ram.maxHp - 5 / 6) < 0.01);
  }
  const { trip, ram } = meetRam("weight-steal", { unbeatable: true });
  trip.dropIn(ram);
  trip.dropIn(ram);
  wait(trip, 0.2);
  assert.ok(!trip.overPit(ram));
  assert.equal(trip.foes.filter(({ kind }) => kind === "hound").length, 2);
});

test("the Ram warns before it charges and stops short of the edge by itself", () => {
  const { trip, ram } = meetRam("weight-steal", { unbeatable: true });
  trip.place.posts.length = 0;
  Object.assign(ram, { x: 900, y: 550 });
  Object.assign(trip.hero, { x: 1200, y: 550 });
  while (ram.mood !== "aim") trip.step(1 / 60, STILL);
  const from = trip.time;
  while (ram.mood === "aim") trip.step(1 / 60, STILL);
  assert.ok(trip.time - from > 0.9);
  wait(trip, 2.5);
  assert.equal(ram.hp, ram.maxHp);
});

function charge(change, { x = 900, pillar = false } = {}) {
  const { trip, ram } = meetRam("weight-steal", { unbeatable: true });
  if (!pillar) trip.place.posts.length = 0;
  else trip.place.posts.splice(0, 9, { x: 1000, y: 550, r: 26, isPillar: true });
  Object.assign(trip.hero, { x: 1240, y: 300 });
  Object.assign(ram, { x, y: 550, mood: "charge", facing: 0, chargeEnds: trip.time + RAM.lasts, struck: new Set() });
  const [law, level] = change ?? [];
  if (law) { trip.change(ram, law, level, 9); wait(trip, 0.4); Object.assign(ram, { x, y: 550, vx: 0, vy: 0, facing: 0, mood: "charge", chargeEnds: trip.time + RAM.lasts }); }
  wait(trip, 2.2);
  return { trip, ram };
}

test("a dazed Ram always warns again before charging", () => {
  const { trip, ram } = meetRam("weight-steal", { unbeatable: true });
  while (ram.mood !== "aim") trip.step(1 / 60, STILL);
  trip.set(ram, "stunned", 2);
  wait(trip, 2.1);
  const from = trip.time;
  while (ram.mood !== "charge") trip.step(1 / 60, STILL);
  assert.ok(trip.time - from > 0.9);
});

test("a light Ram's own charge carries it over the edge", () => {
  assert.ok(charge(["weight", -2]).ram.hp < KINDS.ram.hp * 0.9);
});

test("a pillar hurts the Ram and breaks, but a tiny Ram bounces off and leaves it standing", () => {
  const normal = charge(null, { x: 800, pillar: true });
  assert.ok(normal.ram.hp < normal.ram.maxHp);
  assert.equal(normal.trip.place.posts.length, 0);
  const tiny = charge(["size", -2], { x: 800, pillar: true });
  assert.ok(tiny.ram.hp < tiny.ram.maxHp);
  assert.equal(tiny.trip.place.posts.length, 1);
});

test("a ghostly Ram that turns solid inside a pillar is hurt", () => {
  const { trip, ram } = meetRam("solidity-steal", { unbeatable: true });
  trip.change(ram, "solidity", -2, 9);
  wait(trip, 0.6);
  Object.assign(ram, { x: 750, y: 550, vx: 0, vy: 0, mood: "wait", restsUntil: trip.time + 5 });
  const before = ram.hp;
  trip.restore(ram, "solidity");
  wait(trip, 1);
  assert.ok(ram.hp < before);
});

test("falling keeps what you earned, and winning gives extra", () => {
  const lost = tripWith("weight-steal", { earned: 40 });
  lost.gain(5);
  lost.hurt(lost.hero, 999, "hound");
  assert.ok(lost.over);
  assert.equal(lost.earned, 45);
  const { trip, ram } = meetRam("weight-steal");
  trip.hurt(ram, ram.maxHp * 2, "crash");
  trip.bodies = trip.bodies.filter(({ gone }) => !gone);
  wait(trip, 1.5);
  assert.ok(trip.won);
  assert.equal(trip.earned, WORTH.ram + GROWTH.home);
});

const PARTS = 60;
for (const lawId of Object.keys(LAWS)) test(`random whole powers with an ally never get stuck: ${lawId}`, () => {
  const random = makeRandom(lawId.length * 7 + lawId.charCodeAt(0));
  const powers = samplePowers({ random, laws: [lawId] });
  for (let i = 0; i < PARTS / 6; i++) {
    const power = pick(powers, random);
    const forkId = pick(forksOf(power.bendId), random);
    const trip = new Trip(power, { random: makeRandom(i + 1), ally: findPower("weight-tide-cone-none-rush") });
    while (!trip.over && !trip.done && trip.time < 900) trip.step(1 / 60, walkTrip(trip, forkId));
    assert.ok(trip.over || trip.won, `${power.id}-${forkId} stuck at stage ${trip.stage} with ${trip.foes.map(({ kind, x, y, z }) => [kind, x | 0, y | 0, z | 0])}`);
    for (const body of trip.bodies) assert.ok([body.x, body.y, body.z].every(Number.isFinite) && !Number.isNaN(body.hp), power.id);
  }
});
