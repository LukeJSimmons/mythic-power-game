const { test } = require("node:test");
const assert = require("node:assert/strict");
require("./load.js");

const STAND = { x: 0, y: 0, aim: 0, distance: 60 };
const having = (picks, id = "weight-steal", options = {}) => {
  const trip = new Trip(findPower(id), { random: makeRandom(3), ...options });
  trip.stepFight = () => {};
  Object.assign(trip.hero, { picks, x: 700, y: 420 });
  trip.bodies = trip.heroes;
  return trip;
};
const wait = (trip, seconds, input = STAND) => { for (let t = 0; t < seconds; t += 1 / 60) trip.step(1 / 60, input); };
const harmTo = (trip, foe) => { const { hp } = foe; trip.as(trip.hero, () => trip.hurt(foe, 5, "crash")); return hp - foe.hp; };

test("no choice names a part of a power", () => {
  const names = [LAWS, BENDS, SHAPES, REACTIONS, MOVEMENTS].flatMap((list) => Object.keys(list)).filter((id) => id !== "none");
  const source = require("node:fs").readFileSync(`${__dirname}/choices.js`, "utf8");
  for (const name of names) assert.ok(!new RegExp(`["'.]${name}\\b(?!\\()`).test(source), name);
});

test("a choice opens only for a win that began fully grown, one at a time", () => {
  const seat = { earned: 0, picks: [], won: 0 };
  wonAgain(seat, costOf(5));
  assert.equal(offerFor(seat), null);
  wonAgain(seat, costOf(6));
  const offer = offerFor(seat);
  assert.equal(offer.choices.length, 2);
  assert.ok(!pickOffer(seat, { offer: offer.id, choice: "thirst" }));
  assert.ok(pickOffer(seat, { offer: offer.id, choice: offer.choices[1].id }));
  assert.ok(!pickOffer(seat, { offer: offer.id, choice: offer.choices[0].id }));
  assert.equal(offerFor(seat), null);
  for (let i = 0; i < 9; i++) wonAgain(seat, costOf(6));
  while (offerFor(seat)) pickOffer(seat, { offer: offerFor(seat).id, choice: offerFor(seat).choices[0].id });
  assert.equal(seat.picks.length, OFFERS.length);
});

test("choices are kept under your name, through new powers, and reach the fight", () => {
  const room = new Room({ random: makeRandom(3) }), id = room.join("Ann"), seat = room.seats.get(id);
  seat.hero.earned = costOf(6) + 1;
  room.hear(id, { type: "go" });
  room.world.won = room.world.done = true;
  room.step(STEP);
  const { offer } = room.state().seats[0];
  room.hear(id, { type: "offer", offer: offer.id, choice: "wake" });
  assert.deepEqual(seat.picks, ["wake"]);
  room.hear(id, { type: "reroll" });
  room.leave(id);
  const back = room.join("ann");
  assert.deepEqual(room.seats.get(back).picks, ["wake"]);
  room.hear(back, { type: "go" });
  assert.deepEqual(room.world.hero.picks, ["wake"]);
});

test("nonsense in a save is dropped", () => {
  assert.deepEqual(cleanPicks(["wind", "linger", 4]), ["linger"]);
  assert.deepEqual(cleanPicks("x"), []);
});

test("Again: every third hit lands twice", () => {
  const hits = (picks) => {
    const trip = having(picks), foe = trip.add("brute", 780, 420, { hp: 1e6, maxHp: 1e6, restsUntil: 999 });
    let many = 0;
    const strike = trip.strike;
    trip.strike = function (due) { many++; strike.call(this, due); };
    for (let i = 0; i < 6; i++) { trip.as(trip.hero, () => trip.hit(trip.hero, 0, 80)); wait(trip, 0.3); }
    return many;
  };
  assert.equal(hits([]), 6);
  assert.equal(hits(["again"]), 8);
});

test("Wake: every way of dashing ends in a hit", () => {
  for (const id of Object.keys(MOVEMENTS)) {
    const trip = having(["wake"], `weight-steal-ring-none-${id}`);
    let many = 0;
    const strike = trip.strike;
    trip.strike = function (due) { many++; strike.call(this, due); };
    trip.step(1 / 60, { ...STAND, dash: true, distance: 200 });
    wait(trip, 1.5);
    assert.equal(many, 1, id);
  }
});

test("Grip: what your power does lasts twice as long", () => {
  const lasts = (picks) => {
    const trip = having(picks), foe = trip.add("brute", 780, 420);
    trip.as(trip.hero, () => trip.change(foe, "weight", 1, 3));
    return foe.dials.weight.until - trip.time;
  };
  assert.equal(lasts(["again", "linger"]), lasts([]) * 2);
});

test("Hand over: your power jumps on when a foe falls", () => {
  const trip = having(["again", "handover"]), first = trip.add("hound", 780, 420), next = trip.add("hound", 900, 420);
  trip.as(trip.hero, () => { trip.change(first, "weight", -1, 3); trip.hurt(first, 999, "hit"); });
  assert.equal(trip.level(next, "weight"), -1);
});

test("Outnumbered and One on one pull opposite ways", () => {
  const harm = (pick, many) => {
    const trip = having(["again", "linger", pick]), foe = trip.add("brute", 780, 420, { hp: 1e6, maxHp: 1e6 });
    for (let i = 1; i < many; i++) trip.add("hound", 700, 300 + i * 20);
    return harmTo(trip, foe);
  };
  assert.ok(harm("outnumbered", 6) > harm("outnumbered", 1) * 1.6);
  assert.ok(harm("duel", 1) > harm("duel", 6) * 1.9);
});

test("Second wind: once in each place", () => {
  const trip = having(["again", "linger", "outnumbered", "wind"]);
  trip.hurt(trip.hero, 999, "shot");
  assert.ok(!trip.hero.down && !trip.over && trip.hero.hp === 50);
  wait(trip, 2);
  trip.hurt(trip.hero, 999, "shot");
  assert.ok(trip.hero.down && trip.over);
});

test("Thirst: felling heals", () => {
  const trip = having(["again", "linger", "outnumbered", "thirst"]), foe = trip.add("hound", 780, 420);
  trip.hero.hp = 40;
  trip.as(trip.hero, () => trip.hurt(foe, 999, "hit"));
  assert.equal(trip.hero.hp, 47);
});

const pairsUp = OFFERS.reduce((sets, pair) => sets.flatMap((set) => pair.map((id) => [...set, id])), [[]]);
for (const lawId of Object.keys(LAWS)) test(`every choice works with any power: ${lawId}`, () => {
  const random = makeRandom(lawId.charCodeAt(1));
  const powers = allPowers().filter((power) => power.lawId === lawId);
  pairsUp.filter((_, i) => i % 3 === lawId.length % 3).forEach((picks, i) => {
    const power = pick(powers, random), trip = new Trip(power, { random: makeRandom(i + 1), earned: 200 });
    trip.hero.picks = picks;
    while (!trip.over && !trip.done && trip.time < 900) trip.step(1 / 60, walkTrip(trip, "", true));
    assert.ok(trip.over || trip.won, `${power.id} ${picks} stuck`);
    for (const body of trip.bodies) assert.ok([body.x, body.y, body.z].every(Number.isFinite) && !Number.isNaN(body.hp), power.id);
  });
});
