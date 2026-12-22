const { test } = require("node:test");
const assert = require("node:assert/strict");
require("./load.js");

const STAND = { x: 0, y: 0, aim: 0, distance: 200 };
const FLAT = { name: "Flat", width: 1500, height: 1000, start: { x: 700, y: 500 }, home: true, posts: [], drops: [], rocks: [], entries: [[1400, 500]], waves: [] };
const flat = (id = "weight-steal", options = {}) => {
  const trip = new Trip(findPower(id), { random: makeRandom(3), unbeatable: true, ...options });
  trip.setPlace(FLAT);
  Object.assign(trip, { bodies: trip.heroes, stepFight() {} });
  Object.assign(trip.hero, { x: 700, y: 500 });
  return trip;
};
const wait = (trip, seconds, input = STAND, each = () => {}) => { for (let t = 0; t < seconds; t += 1 / 60) { trip.step(1 / 60, input); each(); } };
const strike = (trip, angle, hero = trip.hero) => trip.as(hero, () => trip.strike({ hero, angle, area: trip.areaOf(hero, angle, 80) }));

test("every foe is one whole entry", () => {
  for (const [kind, foe] of Object.entries(FOES)) assert.ok(foe.name && foe.think && (kind === "den" || (KINDS[kind].hit && WORTH[kind])), kind);
});

test("a shield blocks a hit from the front, and not from behind", () => {
  const harm = (facing) => {
    const trip = flat("speed-store"), shield = trip.add("shield", 780, 500, { facing });
    strike(trip, 0);
    return shield.maxHp - shield.hp;
  };
  assert.equal(harm(Math.PI), 0);
  assert.ok(harm(0) > 0);
});

test("a blocked hit still carries your power, and every law can open a guard", () => {
  for (const lawId of Object.keys(LAWS)) {
    const trip = flat(`${lawId}-store`), shield = trip.add("shield", 780, 500, { facing: Math.PI, restsUntil: 999 });
    let opened = false;
    trip.hero.marked.clear();
    strike(trip, 0);
    assert.equal(trip.hero.marked.get(shield), 1);
    trip.dash(trip.hero, Math.PI, 100);
    wait(trip, 2.5, STAND, () => { if (shield.mood === "open") opened = true; });
    assert.ok(opened, lawId);
  }
});

test("a shield turns slowly enough to run around", () => {
  const trip = flat(), shield = trip.add("shield", 760, 500, { facing: Math.PI, restsUntil: 999 });
  let behind = false;
  for (let i = 0; i < 180; i++) {
    const around = angleTo(shield, trip.hero) + Math.PI / 2;
    trip.step(1 / 60, { ...STAND, x: Math.cos(around), y: Math.sin(around) });
    if (turnFrom(angleTo(shield, trip.hero), shield.facing) > SHIELD.arc) behind = true;
  }
  assert.ok(behind);
});

test("a shield stands between you and an archer", () => {
  const trip = flat(), archer = trip.add("archer", 1080, 500, { restsUntil: 999 }), shield = trip.add("shield", 1080, 700, { restsUntil: 999 });
  wait(trip, 5);
  assert.ok(Math.abs(angleTo(trip.hero, shield) - angleTo(trip.hero, archer)) < 0.35);
  assert.ok(gap(trip.hero, shield) < gap(trip.hero, archer));
});

test("a hurler's rock shows where it lands, and hurts you if you stay", () => {
  const taken = () => {
    const trip = flat();
    trip.add("hurler", 1080, 500);
    let warned = 0;
    wait(trip, 2.1, STAND, () => {
      const rock = trip.bodies.find(({ thrown }) => thrown);
      if (rock) warned = Math.max(warned, rock.warns[0].at - trip.time);
    });
    assert.ok(warned > 1, `${warned}`);
    return trip.stats.taken;
  };
  assert.ok(taken() > 15);
});

test("walking out of a hurler's circle is enough", () => {
  const trip = flat();
  trip.add("hurler", 1080, 500);
  for (let i = 0; i < 140; i++) trip.step(1 / 60, trip.bodies.some(({ thrown }) => thrown) ? { ...STAND, y: 1 } : STAND);
  assert.equal(trip.stats.taken, 0);
});

test("a rock you touch in the air comes down on foes, not on you", () => {
  const trip = flat(), hound = trip.add("hound", 740, 500, { restsUntil: 999 });
  const rock = sendRock(trip, trip.add("hurler", 1080, 500, { restsUntil: 999 }), trip.hero, { seconds: 1, r: 70, harm: 20 });
  wait(trip, 0.8);
  trip.as(trip.hero, () => trip.push(rock, 0, 10));
  wait(trip, 0.4);
  assert.ok(rock.turned && !rock.thrown);
  assert.equal(trip.stats.taken, 0);
  assert.ok(hound.hp < hound.maxHp);
});

test("a hurler's rock stays a while and then crumbles", () => {
  const trip = flat();
  const rock = sendRock(trip, trip.add("hurler", 1080, 500, { restsUntil: 999 }), { x: 900, y: 700 }, { seconds: 1, r: 70, harm: 20 });
  wait(trip, 2);
  assert.ok(trip.bodies.includes(rock));
  wait(trip, 7);
  assert.ok(!trip.bodies.includes(rock));
});

test("a drummer speeds foes up until it falls or is thrown about", () => {
  const trip = flat(), drummer = trip.add("drummer", 1050, 500), hound = trip.add("hound", 900, 500);
  wait(trip, 0.2);
  assert.ok(hound.drummed && hound.pace > 1.2);
  trip.push(drummer, 0, 200);
  wait(trip, 0.1);
  assert.ok(!hound.drummed);
  wait(trip, 1);
  assert.ok(hound.drummed);
  trip.hurt(drummer, 999, "hit");
  wait(trip, 0.1);
  assert.ok(!hound.drummed && Math.abs(hound.pace - 1) < 0.01);
});

test("a drummer with nobody left to drum for stops running away", () => {
  const trip = flat(), drummer = trip.add("drummer", 860, 500);
  wait(trip, 1.5);
  assert.equal(drummer.mood, "lost");
  assert.ok(gap(drummer, trip.hero) < 200);
});

test("a burrower can't be hit in the ground, and warns before it comes up", () => {
  const trip = flat("speed-store"), foe = trip.arrive("burrower", [1000, 500]);
  let warned = 0, hidden = 0;
  wait(trip, 6, STAND, () => {
    if (foe.under) hidden++;
    if (foe.under && !foe.warns.length) trip.hurt(foe, 0.4, "hit");
    if (foe.warns.length) warned = Math.max(warned, foe.warns[0].at - trip.time);
  });
  assert.ok(hidden > 30 && warned > 0.7);
  assert.ok(trip.stats.taken >= 15);
});

test("stepping aside from a burrower is enough", () => {
  const trip = flat(), foe = trip.arrive("burrower", [1000, 500]);
  while (!foe.warns.length) trip.step(1 / 60, STAND);
  wait(trip, 1.2, { ...STAND, x: -1 });
  assert.equal(trip.stats.taken, 0);
  assert.equal(foe.mood, "up");
});

test("your power digs a burrower up", () => {
  const trip = flat("weight-tide-cone-none-rush"), foe = trip.arrive("burrower", [1000, 500]);
  while (foe.mood !== "rise") trip.step(1 / 60, STAND);
  strike(trip, angleTo(trip.hero, foe));
  assert.ok(!foe.under && foe.mood === "up" && !foe.warns.length);
  wait(trip, 0.5);
  assert.equal(trip.stats.taken, 0);
});

const MIXES = [{ shield: 2, archer: 2, hound: 3 }, { hurler: 2, hound: 4, brute: 1 }, { drummer: 1, hound: 5, shield: 1 }, { burrower: 2, archer: 2, hound: 3 }, { shield: 1, hurler: 1, drummer: 1, burrower: 1, brute: 1, archer: 1, hound: 2 }];
for (const lawId of Object.keys(LAWS)) test(`mixed fights always end: ${lawId}`, () => {
  Object.keys(BENDS).forEach((bendId, i) => {
    const trip = new Trip(findPower(`${lawId}-${bendId}`), { random: makeRandom(i + 1), earned: 60, unbeatable: true });
    trip.places = [{ ...TRIPS.fort[0], waves: MIXES, home: true }];
    trip.enterStage(0);
    while (!trip.won && trip.time < 400) trip.step(1 / 60, playBot(trip, trip.hero, true));
    assert.ok(trip.won, `${lawId}-${bendId} stuck in wave ${trip.wave} with ${trip.foes.map(({ kind, mood, x, y, z }) => [kind, mood, x | 0, y | 0, z | 0])}`);
  });
});
