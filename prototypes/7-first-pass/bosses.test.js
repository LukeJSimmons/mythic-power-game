const { test } = require("node:test");
const assert = require("node:assert/strict");
require("./load.js");
const { LAIRS, meetBoss, wary } = require("./lairs.js");

const STAND = { x: 0, y: 0, aim: 0, distance: 200 };
const until = (trip, done, most = 12, input = STAND) => { for (let t = 0; t < most && !done(); t += 1 / 60) trip.step(1 / 60, input); assert.ok(done(), "never happened"); };

for (const kind of ["digger", "giant"]) {
  test(`${kind}: every attack that hurts is shown at least 0.7 seconds before`, () => {
    const { trip, boss } = meetBoss(kind, "weight-steal", { unbeatable: true });
    const shown = new Map();
    let hits = 0;
    const hurt = trip.hurt;
    trip.hurt = function (body, amount, cause, passed) {
      if (body.kind === "hero" && amount > 10) {
        hits++;
        assert.ok([...shown].some(([warn, from]) => trip.time - from > 0.7 && gap(warn, body) < warn.r + 40), `${boss.mood}`);
      }
      hurt.call(this, body, amount, cause, passed);
    };
    for (let i = 0; i < 1800; i++) {
      for (const body of trip.bodies) for (const warn of body.warns ?? []) if (!shown.has(warn)) shown.set(warn, trip.time);
      trip.step(1 / 60, STAND);
    }
    assert.ok(hits > 3);
  });

  test(`${kind}: has three phases, calls helpers, and grows with the party`, () => {
    const { trip, boss } = meetBoss(kind, "weight-steal", { unbeatable: true, players: 3 });
    for (const [share, phase] of [[0.6, 1], [0.3, 2]]) {
      boss.hp = boss.maxHp * share;
      trip.step(1 / 60);
      assert.equal(boss.phase, phase);
      assert.ok(trip.foes.length > 1);
    }
    const party = new Trip(findPower("weight-steal"), {});
    party.addPlayer(findPower("size-tide"));
    assert.ok(party.arrive(kind, [500, 400]).maxHp > KINDS[kind].hp * 1.5);
  });

  test(`${kind}: can't be held light or ghostly for ever`, () => {
    for (const law of ["weight", "solidity"]) {
      const { trip, boss } = meetBoss(kind, `${law}-steal`, { unbeatable: true });
      let shrugged = false;
      for (let i = 0; i < 900; i++) {
        trip.as(trip.hero, () => trip.change(boss, law, -2, 1));
        trip.step(1 / 60, STAND);
        if (boss.shrugsUntil > trip.time) shrugged = true;
      }
      assert.ok(shrugged, law);
    }
  });

  for (const lawId of Object.keys(LAWS)) test(`${kind}: ${lawId} beats it with every bend, using the place`, () => {
    for (const bendId of Object.keys(BENDS)) {
      const { trip } = meetBoss(kind, `${lawId}-${bendId}`, { unbeatable: true });
      while (!trip.won && trip.time < 240) trip.step(1 / 60, wary(trip, trip.hero, { lures: true }));
      assert.ok(trip.won, bendId);
    }
  });
}

test("the roof falls on the Digger when it comes up by a prop, and the prop comes back", () => {
  const { trip, boss } = meetBoss("digger", "weight-steal", { unbeatable: true });
  Object.assign(trip.hero, { x: 750, y: 600 });
  until(trip, () => trip.has(boss, "stunned"));
  assert.ok(Math.abs(boss.hp / boss.maxHp - (1 - DIGGER.roof)) < 0.02);
  assert.equal(trip.place.posts.length, LAIRS.digger.posts.length - 1);
  Object.assign(boss, { mood: "wait", restsUntil: Infinity });
  until(trip, () => trip.place.posts.length === LAIRS.digger.posts.length, 20);
});

test("the Digger in the open is never dazed", () => {
  const { trip, boss } = meetBoss("digger", "weight-steal", { unbeatable: true });
  trip.place.posts.length = 0;
  for (let i = 0; i < 1200; i++) { trip.step(1 / 60, STAND); assert.ok(!trip.has(boss, "stunned")); }
  assert.equal(boss.hp, boss.maxHp);
});

test("the Giant's own stomp drops it through thin ground", () => {
  const { trip, boss } = meetBoss("giant", "weight-steal", { unbeatable: true });
  Object.assign(trip.hero, { x: 800, y: 700 });
  Object.assign(boss, { x: 960, y: 700 });
  until(trip, () => trip.has(boss, "stunned"));
  assert.ok(boss.hp < boss.maxHp * 0.93);
  assert.equal(trip.place.thin.length, LAIRS.giant.thin.length - 1);
  assert.equal(LAIRS.giant.thin.length, 4);
});

test("the Giant's boulders stay, never bury the place, and hurt it when thrown back", () => {
  const { trip, boss } = meetBoss("giant", "speed-steal", { unbeatable: true });
  until(trip, () => trip.bodies.some(({ isBoulder, thrown }) => isBoulder && !thrown), 20);
  let most = 0;
  for (let i = 0; i < 1800; i++) { trip.step(1 / 60, { ...STAND, y: Math.sin(i / 90) }); most = Math.max(most, trip.bodies.filter(({ isBoulder }) => isBoulder).length); }
  assert.ok(most <= ROCKS.most + 3, `${most}`);
  const rock = trip.add("rock", boss.x - 120, boss.y, { isBoulder: true });
  const before = boss.hp;
  trip.as(trip.hero, () => trip.push(rock, 0, 1200));
  until(trip, () => trip.has(boss, "rocked"), 1);
  assert.ok(boss.hp < before);
});

test("every boss loses the same share over the edge, at any level", () => {
  for (const [kind, share] of [["ram", 1 / 6], ["digger", DIGGER.edge], ["giant", GIANT.edge]]) for (const earned of [0, 300]) {
    const trip = new Trip(findPower("weight-steal"), { earned, unbeatable: true });
    trip.enterStage(3);
    trip.wave = 9;
    const boss = trip.arrive(kind, [750, 300]);
    trip.as(trip.hero, () => trip.touch(boss));
    trip.dropIn(boss);
    assert.ok(Math.abs(boss.hp / boss.maxHp - (1 - share)) < 0.01, `${kind} ${boss.hp / boss.maxHp}`);
    assert.ok(!trip.overPit(boss));
  }
});
