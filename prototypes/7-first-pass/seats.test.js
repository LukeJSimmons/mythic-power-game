const test = require("node:test");
const assert = require("node:assert/strict");
require("./load.js");
const { Seats, AWAY } = require("./seats.js");
const { findAddresses } = require("./addresses.js");

function start() {
  const room = new Room({ random: makeRandom(2) }), seats = new Seats(room);
  const join = (name, key = name, was) => {
    const line = { moves: 0, moved() { this.moves++; } };
    line.seat = seats.enter(line, { name, key, was });
    return line;
  };
  const pass = (seconds) => { for (let i = 0; i < seconds * 60; i++) { seats.step(1 / 60); room.step(1 / 60); } };
  const heroOf = (line) => room.seats.get(line.seat)?.hero;
  const go = (...lines) => lines.forEach(({ seat }) => room.hear(seat, { type: "go" }));
  return { room, seats, join, pass, heroOf, go };
}

test("refreshing the page brings back the same hero in the same spot", () => {
  const { room, seats, join, pass, heroOf, go } = start();
  const ann = join("Ann"), bob = join("Bob");
  go(ann, bob);
  pass(0.5);
  const hero = heroOf(ann);
  Object.assign(hero, { hp: 61, x: 300 });
  seats.lost(ann);
  pass(1);
  const again = join("Ann");
  assert.equal(again.seat, ann.seat);
  assert.equal(heroOf(again), hero);
  assert.ok(room.world.bodies.includes(hero) && hero.hp <= 61);
  assert.equal(room.seats.size, 2);
});

test("alone, the fight waits while the page is gone", () => {
  const { room, seats, join, pass, go } = start();
  const ann = join("Ann");
  go(ann);
  pass(2);
  const { time } = room.world;
  seats.lost(ann);
  pass(60);
  assert.equal(room.world.time, time);
  join("Ann");
  pass(1);
  assert.ok(room.world.time > time + 0.9);
});

test("a player who stays away is lifted out, so friends aren't held up, and comes back beside them", () => {
  const { room, seats, join, pass, heroOf, go } = start();
  const ann = join("Ann"), bob = join("Bob");
  go(ann, bob);
  room.world.stepFight = () => {};
  const hero = heroOf(ann);
  hero.earned = 30;
  seats.lost(ann);
  pass(AWAY.lift + 1);
  assert.deepEqual(room.world.players, [heroOf(bob)]);
  assert.deepEqual(seats.awayIds, [ann.seat]);
  Object.assign(heroOf(bob), { x: 1200, y: 400 });
  const again = join("Ann");
  assert.equal(heroOf(again), hero);
  assert.ok(room.world.players.includes(hero) && !hero.gone);
  assert.ok(gap(hero, heroOf(bob)) < 100);
  assert.equal(hero.earned, 30);
  pass(1);
});

test("a sleeping phone counts as away, and waking brings the hero back", () => {
  const { room, seats, join, pass, heroOf, go } = start();
  const ann = join("Ann"), bob = join("Bob");
  go(ann, bob);
  seats.sleep(ann, true);
  pass(AWAY.lift + 1);
  assert.equal(room.world.players.length, 1);
  seats.sleep(ann, false);
  assert.ok(room.world.players.includes(heroOf(ann)));
});

test("if everyone else goes home, the fight waits for the one who is away", () => {
  const { room, seats, join, pass, heroOf, go } = start();
  const ann = join("Ann"), bob = join("Bob");
  go(ann, bob);
  const hero = heroOf(ann);
  seats.lost(ann);
  pass(AWAY.lift + 1);
  room.hear(bob.seat, { type: "home" });
  pass(5);
  const { time } = room.world;
  assert.deepEqual(room.world.players, [hero]);
  pass(5);
  assert.equal(room.world.time, time);
  join("Ann");
  pass(1);
  assert.ok(room.world.time > time);
});

test("if the trip ends while someone is away, they come back at home", () => {
  const { room, seats, join, pass, heroOf, go } = start();
  const ann = join("Ann"), bob = join("Bob");
  go(ann, bob);
  seats.lost(ann);
  pass(AWAY.lift + 1);
  room.world.over = true;
  pass(0.1);
  const again = join("Ann");
  assert.equal(again.seat, ann.seat);
  assert.ok(room.worldOf(room.seats.get(again.seat)).isTown);
  go(again);
  pass(1);
  assert.ok(heroOf(again));
});

test("the same page open twice hands over to the newer one", () => {
  const { room, join } = start();
  const old = join("Ann"), fresh = join("Ann", "Ann");
  assert.equal(old.moves, 1);
  assert.equal(fresh.seat, old.seat);
  assert.equal(room.seats.size, 1);
});

test("two people with the same name on different phones stay two people", () => {
  const { room, join } = start();
  const one = join("Ann", "phone 1"), two = join("Ann", "phone 2");
  assert.notEqual(one.seat, two.seat);
  assert.equal(room.seats.get(two.seat).name, "Ann 2");
});

test("a new browser with the same name, or an older key, finds the seat of someone who dropped", () => {
  const { seats, join } = start();
  const ann = join("Ann", "old");
  seats.lost(ann);
  const byName = join("ann", "new");
  assert.equal(byName.seat, ann.seat);
  seats.lost(byName);
  assert.equal(join("Annie", "newest", "new").seat, ann.seat);
});

test("a full game turns people away, unless a seat has been empty for a while", () => {
  const { room, seats, join, pass } = start();
  const lines = ["A", "B", "C", "D", "E", "F"].map((name) => join(name));
  assert.equal(join("G").seat, null);
  seats.lost(lines[2]);
  assert.equal(join("G").seat, null);
  pass(AWAY.spare + 1);
  assert.ok(join("G").seat);
  assert.equal(room.seats.size, 6);
});

test("someone gone for good gives up their seat, and their power is saved", () => {
  const { room, seats, join, pass } = start();
  const ann = join("Ann"), { powerId } = room.seats.get(ann.seat);
  seats.lost(ann);
  for (let i = 0; i < AWAY.forget + 2; i++) seats.step(1);
  assert.equal(room.seats.size, 0);
  pass(0.1);
  assert.equal(room.seats.get(join("Ann", "other").seat).powerId, powerId);
});

test("the home Wi-Fi address comes first, and useless ones are left out", () => {
  const card = (address, internal = false) => [{ family: "IPv4", address, internal }];
  const found = findAddresses(4747, { lo0: card("127.0.0.1", true), utun3: card("100.64.0.2"), bridge100: card("192.168.64.1"), en5: card("169.254.3.3"), en1: card("10.0.0.7"), en0: card("192.168.1.20") });
  assert.deepEqual(found, ["http://192.168.1.20:4747", "http://10.0.0.7:4747"]);
});
