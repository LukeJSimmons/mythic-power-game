const { test } = require("node:test");
const assert = require("node:assert/strict");
require("./load.js");
const { LAIRS, wary } = require("./lairs.js");

const THREAT = [{ shield: 1, hound: 3 }, { hurler: 1, drummer: 1, hound: 3 }, { burrower: 2, archer: 2 }];
for (let players = 1; players <= 6; players++) test(`the copy matches with every new foe and boss: ${players} playing`, () => {
  const ids = ["weight-steal", "size-tide-ring", "speed-store-line", "pull-place-throw", "bounce-spread", "solidity-bind"];
  const trip = new Trip(findPower(ids[0]), { random: makeRandom(players), earned: 200, unbeatable: true });
  Object.assign(trip.hero, { seat: 1, name: "One", picks: ["again", "handover"] });
  trip.places = [{ ...TRIPS.fort[0], waves: THREAT }, { ...LAIRS.digger, home: false, gate: { x: 1400, y: 550 } }, LAIRS.giant];
  trip.enterStage(0);
  for (let i = 1; i < players; i++) trip.addPlayer(findPower(ids[i]), { earned: 200, seat: i + 1, name: `P${i + 1}`, picks: ["wake", "linger", "outnumbered", "wind"] });
  const sender = new Sender(), mirror = new Mirror(players);
  let ticks = 0, sent = 0;
  const seen = new Set();
  while (!trip.won && trip.time < 500) {
    if (trip.cleared) trip.enterStage(trip.stage + 1);
    for (const hero of trip.players) hero.input = wary(trip, hero);
    trip.step(1 / 60);
    for (const { kind } of trip.foes) seen.add(kind);
    if (++ticks % 2) continue;
    const news = JSON.stringify(sender.next(trip));
    sent += news.length;
    mirror.take(JSON.parse(news));
    if (ticks % 60) continue;
    mirror.glide(1);
    for (const body of trip.bodies) {
      const same = mirror.bodies.get(body.id);
      assert.ok(gap(same, body) < 0.02 && same.kind === body.kind);
      assert.equal(Boolean(same.under), Boolean(body.under));
      assert.equal(same.warns?.length ?? 0, body.warns?.length ?? 0);
    }
    assert.equal(mirror.world.hero.seat, players);
    assert.equal(mirror.world.place.thin?.length, trip.place.thin?.length);
    assert.deepEqual(mirror.world.hero.picks, trip.players[players - 1].picks);
  }
  assert.ok(trip.won, `stage ${trip.stage} with ${trip.foes.map(({ kind, mood, x, y, z }) => [kind, mood, x | 0, y | 0, z | 0])}`);
  seen.delete("den");
  assert.equal(seen.size, THREAT.flatMap(Object.keys).filter((kind, i, all) => all.indexOf(kind) === i).length + 2, [...seen].join());
  assert.ok(sent / (ticks / 60) < 90000, `${Math.round(sent / (ticks / 60))} characters a second`);
});
