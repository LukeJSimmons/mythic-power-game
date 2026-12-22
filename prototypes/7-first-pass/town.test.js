const test = require("node:test");
const assert = require("node:assert/strict");
require("./load.js");

const wait = (room, seconds) => { for (let t = 0; t < seconds; t += STEP) room.step(STEP); };
function townWith(...names) {
  const room = new Room({ random: makeRandom(4) }), ids = names.map((name) => room.join(name));
  return { room, ids, seats: ids.map((id) => room.seats.get(id)), gate: (trip) => room.town.place.gates.find((one) => one.trip === trip) };
}
const stand = (seat, { x, y }) => Object.assign(seat.hero, { x, y });

test("everyone who joins stands in the same town", () => {
  const { room, seats } = townWith("Ann", "Bo", "Cy");
  assert.ok(seats.every(({ world, hero }) => world === room.town && room.town.bodies.includes(hero)));
  assert.equal(room.state().isOut, false);
});

test("one player alone sets out quickly from any gate", () => {
  for (const trip of Object.keys(TRIPS)) {
    const { room, seats: [ann], gate } = townWith("Ann");
    stand(ann, gate(trip));
    wait(room, GATE.alone + 0.2);
    assert.equal(ann.world.tripId, trip);
    assert.equal(ann.world.place.name, TRIPS[trip][0].name);
    assert.equal(room.town, null);
  }
});

test("a gate shows who is ready, waits a moment for the rest, and never longer", () => {
  const { room, seats: [ann, bo, cy], gate } = townWith("Ann", "Bo", "Cy");
  stand(ann, gate("mine"));
  wait(room, 1);
  assert.equal(ann.hero.atGate, "mine");
  assert.equal(cy.hero.atGate, null);
  assert.ok(gate("mine").leavesIn >= 4);
  wait(room, GATE.waits - 2);
  assert.equal(ann.world, room.town);
  stand(bo, gate("mine"));
  wait(room, 1.2);
  assert.ok(ann.world === bo.world && ann.world.tripId === "mine");
  assert.equal(cy.world, room.town);
});

test("everyone in the gate means no waiting, and stepping out calls it off", () => {
  const { room, seats: [ann, bo], gate } = townWith("Ann", "Bo");
  stand(ann, gate("pass"));
  wait(room, 2);
  stand(ann, TOWN.start);
  wait(room, GATE.waits);
  assert.equal(ann.world, room.town);
  assert.equal(gate("pass").leavesIn, null);
  for (const seat of [ann, bo]) stand(seat, gate("pass"));
  wait(room, GATE.alone + 0.2);
  assert.ok(ann.world === bo.world && ann.world !== room.town);
});

test("a trip under way can be joined through its gate, and another can start beside it", () => {
  const { room, ids, seats: [ann, bo, cy], gate } = townWith("Ann", "Bo", "Cy");
  room.hear(ids[0], { type: "go", trip: "fort" });
  wait(room, 1);
  assert.ok(gate("fort").isUnderWay);
  stand(bo, gate("fort"));
  wait(room, GATE.alone + 0.2);
  assert.equal(bo.world, ann.world);
  stand(cy, gate("mine"));
  wait(room, GATE.alone + 0.2);
  assert.equal(cy.world.tripId, "mine");
  assert.equal(room.trips.size, 2);
});

test("leaving, falling and winning all lead back to the town, with everything earned", () => {
  const { room, ids, seats: [ann] } = townWith("Ann", "Bo");
  const setOut = () => { room.hear(ids[0], { type: "go", trip: "fort" }); ann.world.gain(7); };
  setOut();
  room.hear(ids[0], { type: "home" });
  assert.ok(ann.world === room.town && ann.hero.earned === 7);
  setOut();
  ann.world.hurt(ann.hero, 999, "shot");
  wait(room, 0.1);
  assert.ok(ann.world === room.town && ann.hero.earned === 14 && ann.last.won === false);
  setOut();
  Object.assign(ann.world, { won: true, done: true });
  wait(room, 0.1);
  assert.ok(ann.world === room.town && ann.hero.earned === 21 && ann.last.won);
  assert.equal(room.trips.size, 0);
});

test("nothing in the town can harm you, and the dummies come back", () => {
  const { room, seats: [ann] } = townWith("Ann");
  room.town.setPower(ann.hero, findPower("weight-steal-cone-struck"));
  stand(ann, { x: 200, y: 520 });
  wait(room, 6);
  assert.ok(room.town.stats.taken > 0, "the archer never shot");
  assert.equal(ann.hero.hp, 100);
  const dummy = room.town.foes[0];
  room.town.hurt(dummy, 999, "hit");
  wait(room, 2.5);
  assert.equal(room.town.foes.length, TOWN.dummies.length);
  assert.equal(ann.hero.earned, 0);
});

test("the well gives a new power and starts you again", () => {
  const { room, ids, seats: [ann] } = townWith("Ann");
  ann.hero.earned = 50;
  const before = ann.powerId, pickIt = () => room.hear(ids[0], { type: "offer", offer: "reroll", choice: "yes" });
  pickIt();
  assert.equal(ann.powerId, before);
  stand(ann, TOWN.spots.find(({ kind }) => kind === "well"));
  wait(room, 0.1);
  assert.equal(ann.hero.offer.id, "reroll");
  pickIt();
  assert.notEqual(ann.powerId, before);
  assert.equal(ann.earned, 0);
  assert.equal(ann.hero.power.id, ann.powerId);
});

test("a computer player walks to where a friend waits", () => {
  const { room, seats: [ann, bo], gate } = townWith("Ann", "Bo");
  stand(ann, gate("fort"));
  for (let t = 0; t < GATE.waits && bo.world === room.town; t += STEP) {
    bo.hero.input = walkTown(room.town, bo.hero);
    room.step(STEP);
  }
  assert.ok(bo.world === ann.world && bo.world !== room.town);
});

test("a mirror follows you from the town to a trip and back", () => {
  const { room, ids, seats: [ann] } = townWith("Ann", "Bo"), mirror = new Mirror(ids[0]);
  const show = () => {
    const sender = new Sender();
    sender.next(ann.world);
    mirror.take(JSON.parse(JSON.stringify(sender.whole())));
    return mirror.world;
  };
  assert.ok(show().isTown && mirror.isReady && show().place.gates.length === 3 && !show().canLeave);
  room.hear(ids[0], { type: "go", trip: "pass" });
  wait(room, 2);
  assert.ok(!show().isTown && show().goal.kind === "hold" && show().tripId === "pass");
  room.hear(ids[0], { type: "home" });
  assert.ok(show().isTown && show().goal === null);
});
