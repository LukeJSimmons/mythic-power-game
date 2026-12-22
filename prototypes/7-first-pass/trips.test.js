const test = require("node:test");
const assert = require("node:assert/strict");
require("./load.js");

function run(tripId, { seed, lawId, players = 1, earned = 0, unbeatable = true }) {
  const random = makeRandom(seed), roll = () => { for (;;) { const power = randomPower(random); if (!lawId || power.lawId === lawId) return power; } };
  const trip = new Trip(roll(), { trip: tripId, random, earned, unbeatable });
  for (let i = 1; i < players; i++) trip.addPlayer(roll(), { earned });
  while (!trip.over && !trip.done && trip.time < 1200) {
    for (const hero of trip.players) {
      if (trip.mayPick(hero) && !hero.power.fork) trip.chooseFork(findPower(`${hero.power.id}-${pick(forksOf(hero.power.bendId), random)}`), hero);
      const { gate } = trip.place, way = trip.cleared && gate ? trip.wayFor(hero, gate) : null;
      hero.input = way === null ? playBot(trip, hero, true) : { x: Math.cos(way), y: Math.sin(way), aim: way, distance: 200 };
    }
    trip.step(1 / 60);
  }
  for (const body of trip.bodies) assert.ok([body.x, body.y, body.z].every(Number.isFinite) && !Number.isNaN(body.hp));
  return trip;
}
const says = ({ stage, wave, goal, foes }) => JSON.stringify({ stage, wave, goal, foes: foes.map(({ kind, x, y, z }) => [kind, x | 0, y | 0, z | 0]) });

test("all six levels are reached before the boss of every trip", () => {
  for (const [id, places] of Object.entries(TRIPS)) {
    const worth = places.slice(0, 3).flatMap(({ waves }) => waves).flatMap(Object.entries).reduce((sum, [kind, many]) => sum + (WORTH[kind] ?? 0) * many, 0);
    assert.ok(worth >= costOf(6), `${id} is worth ${worth}`);
  }
});

for (const tripId of Object.keys(TRIPS)) {
  for (const [i, lawId] of Object.keys(LAWS).entries()) test(`${tripId}: ${lawId} never gets stuck, alone or as four`, () => {
    for (const players of [1, 4]) {
      const trip = run(tripId, { seed: i + 11, lawId, players });
      assert.ok(trip.won, says(trip));
    }
  });

  for (const players of [1, 4]) test(`${tripId}: ${players === 1 ? "one computer player" : "four computer players"} can win it for real`, () => {
    const isWon = Array.from({ length: 12 }, (_, i) => i + 1).some((seed) => run(tripId, { seed, players, unbeatable: false }).won);
    assert.ok(isWon);
  });
}
