const test = require("node:test");
const assert = require("node:assert/strict");
require("./load.js");

const wait = (room, seconds, act = () => {}) => { for (let t = 0; t < seconds; t += STEP) { act(); room.step(STEP); } };
const party = (names, options) => {
  const room = new Room({ random: makeRandom(3), ...options });
  const ids = names.map((name) => room.join(name));
  return { room, ids, seats: ids.map((id) => room.seats.get(id)) };
};

test("everyone gets a different power, and keeps it under their name", () => {
  const { room, ids, seats } = party(["Ann", "Bo", "Cy"]);
  assert.equal(new Set(seats.map(({ powerId }) => powerId)).size, 3);
  const { powerId } = seats[1];
  room.leave(ids[1]);
  assert.equal(room.seats.get(room.join("bo")).powerId, powerId);
});

test("friends share a trip, earn the same and level on their own", () => {
  const { room, ids, seats } = party(["Ann", "Bo"]);
  seats[0].hero.earned = costOf(3);
  for (const id of ids) room.hear(id, { type: "go" });
  assert.equal(room.world.players.length, 2);
  room.world.gain(11);
  assert.ok(seats[0].hero.earned - seats[1].hero.earned > 20);
  assert.ok(room.world.rankOf(seats[0].hero) > room.world.rankOf(seats[1].hero));
  assert.ok(room.world.mightOf(seats[0].hero) > room.world.mightOf(seats[1].hero));
});

test("each player moves only their own hero", () => {
  const { room, ids, seats } = party(["Ann", "Bo"]);
  for (const id of ids) room.hear(id, { type: "go" });
  const [ann, bo] = seats.map(({ hero }) => hero), from = [ann.x, bo.x];
  room.hear(ids[1], { type: "input", x: 1, y: 0, aim: 0, distance: 100 });
  wait(room, 0.5);
  assert.ok(Math.abs(ann.x - from[0]) < 5);
  assert.ok(bo.x - from[1] > 60);
});

test("a fallen friend can be helped up, and the trip ends only when all are down", () => {
  const { room, ids, seats } = party(["Ann", "Bo"]);
  for (const id of ids) room.hear(id, { type: "go" });
  const { world } = room, [ann, bo] = seats.map(({ hero }) => hero);
  Object.assign(world, { stepFight() {} });
  world.hurt(ann, 500, "shot");
  assert.ok(ann.down && !world.over);
  Object.assign(bo, { x: ann.x + 40, y: ann.y });
  wait(room, 4.5);
  assert.ok(!ann.down && ann.hp > 20);
  world.hurt(ann, 500, "shot");
  world.hurt(bo, 500, "shot");
  room.step(STEP);
  assert.equal(room.world, null);
  assert.ok(seats.every(({ world, last }) => world === room.town && last.won === false));
});

test("friends can join late and leave early", () => {
  const { room, ids, seats } = party(["Ann", "Bo"]);
  room.hear(ids[0], { type: "go" });
  wait(room, 1);
  room.hear(ids[1], { type: "go" });
  assert.equal(room.world.players.length, 2);
  room.hear(ids[0], { type: "home" });
  assert.equal(seats[0].world, room.town);
  assert.equal(room.world.hero, seats[1].hero);
  wait(room, 1);
  room.leave(ids[1]);
  assert.equal(room.world, null);
  assert.equal(room.town.players.length, 1);
  room.leave(ids[0]);
  assert.equal(room.town, null);
});

test("nonsense from the network can't break the room", () => {
  const { room, ids } = party(["Ann"]);
  room.hear(ids[0], { type: "go" });
  for (const message of [null, 5, {}, { type: "input", x: "a", y: 1e99, aim: {}, distance: -4 }, { type: "fork", id: "__proto__" }, { type: "power", id: 7 }, { type: "nope" }]) room.hear(ids[0], message);
  wait(room, 0.5);
  assert.ok(Number.isFinite(room.world.hero.x) && Number.isFinite(room.world.hero.y));
});

for (const [i, tripId] of ["fort", "mine", "pass", "fort", "mine", "pass"].entries()) test(`a mirror matches the real trip, and four players can finish: ${tripId} ${i}`, () => {
  const seed = i + 1;
  const { room, ids } = party(["Ann", "Bo", "Cy", "Di"], { random: makeRandom(seed) });
  for (const id of ids) room.hear(id, { type: "go", trip: tripId });
  const sender = new Sender(), mirror = new Mirror(ids[2]), late = new Mirror(ids[0]);
  let ticks = 0, sent = 0;
  while (room.world && room.world.time < 900) {
    const { world } = room;
    for (const id of ids) {
      const { hero } = room.seats.get(id);
      if (world.mayPick(hero) && !hero.power.fork) room.hear(id, { type: "fork", id: forksOf(hero.power.bendId)[0] });
      const way = world.wayFor(hero, world.place.gate ?? hero), input = world.cleared ? { x: Math.cos(way), y: Math.sin(way), aim: 0, distance: 100 } : playBot(world, hero, true);
      room.hear(id, { type: "input", ...input });
    }
    room.step(STEP);
    if (++ticks % 2 || !room.world) continue;
    const news = JSON.stringify(sender.next(world));
    sent += news.length;
    mirror.take(JSON.parse(news));
    if (ticks === 600) late.take(JSON.parse(JSON.stringify(sender.whole())));
    else if (ticks > 600) late.take(JSON.parse(news));
    if (ticks % 300) continue;
    for (const copy of ticks > 600 ? [mirror, late] : [mirror]) {
      copy.glide(1);
      assert.equal(copy.world.bodies.length, world.bodies.length);
      for (const body of world.bodies) {
        const same = copy.bodies.get(body.id);
        assert.ok(gap(same, body) < 0.02 && same.kind === body.kind && Math.abs((same.hp ?? 0) - body.hp) < 0.02 || !Number.isFinite(body.hp));
      }
      assert.equal(copy.world.hero.power.id, room.seats.get(copy.seat).hero.power.id);
      for (const hero of copy.world.heroes) assert.ok(hero.bend.name && Array.isArray(hero.ties) && hero.marked instanceof Map && Array.isArray(hero.circles));
      assert.equal(copy.world.canLeave, world.mayGo(room.seats.get(copy.seat).hero));
    }
  }
  assert.ok(room.seats.get(ids[0]).last, "never finished");
  assert.ok(sent / (ticks / 60) < 90000, `${Math.round(sent / (ticks / 60))} characters a second`);
});
