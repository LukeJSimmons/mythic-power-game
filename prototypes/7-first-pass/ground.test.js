const test = require("node:test");
const assert = require("node:assert/strict");
require("./load.js");

const STILL = { x: 0, y: 0, aim: 0, distance: 200 };
const OPEN = { name: "Open", theme: "fort", isCliff: true, width: 1400, height: 1000, start: { x: 200, y: 500 }, gate: { x: 1370, y: 500 }, drops: [], posts: [], rocks: [], entries: [[1300, 500]], waves: [{}] };
const everyPlace = [...Object.entries(TRIPS).flatMap(([id, places]) => places.map((place, i) => ({ label: `${id} ${i + 1}`, place }))), { label: "town", place: TOWN }];

function tripIn(place = {}, id = "weight-steal", options = {}) {
  const trip = new Trip(findPower(id), { random: makeRandom(5), unbeatable: true, place: { ...OPEN, ...place }, ...options });
  return Object.assign(trip, { wave: 1, stepFight() {} });
}
const wait = (trip, seconds, input = STILL) => { for (let t = 0; t < seconds; t += 1 / 60) trip.step(1 / 60, input); };

test("every place has a theme, a gate or an end, and decor that is only drawn", () => {
  for (const { label, place } of everyPlace) {
    assert.ok(["fort", "mine", "pass", "town"].includes(place.theme), label);
    assert.ok(place.gate || place.home || place.gates, label);
    for (const { kind, x, y } of place.decor) assert.ok(kind && x >= 0 && y >= 0 && x <= place.width && y <= place.height, label);
  }
  for (const places of Object.values(TRIPS)) assert.ok(places.length === 4 && places[3].home && places[3].boss && places[3].lair);
});

test("nothing is walled off in any place, for the smallest or the largest hero", () => {
  for (const { label, place } of everyPlace) {
    const ways = new Ways(place);
    ways.open.forEach((isOpen, tile) => assert.ok(!isOpen || ways.joined[tile] < FAR, `${label} has a pocket at ${JSON.stringify(ways.middle(tile))}`));
    const wide = new Ways({ ...place, posts: place.posts.map((post) => ({ ...post, r: post.r + 20 })) });
    const spots = [place.gate, ...(place.gates ?? []), ...place.entries.map(([x, y]) => ({ x, y })), ...(place.goal?.dens ?? []).map(([x, y]) => ({ x, y })), ...(place.goal?.spots ?? [])].filter(Boolean);
    for (const spot of spots) assert.ok(wide.isJoined(spot), `${label} can't be walked to ${JSON.stringify(spot)}`);
    for (const { points } of place.rails ?? []) for (const [x, y] of points) assert.ok(ways.isJoined({ x, y }), `${label} has a rail in a wall at ${x}, ${y}`);
  }
});

for (const lawId of Object.keys(LAWS)) test(`nobody gets stuck in any place while ${LAWS[lawId].low} or ${LAWS[lawId].high}`, () => {
  const random = makeRandom(lawId.length);
  for (const { label, place } of everyPlace) for (const level of [-2, 2]) for (let i = 0; i < 2; i++) {
    const trip = tripIn({ ...place, goal: null }, `${lawId}-steal`), { hero } = trip, to = place.gate ?? place.gates?.[0] ?? place.lair;
    trip.cleared = true;
    trip.stepPause = () => {};
    Object.assign(hero, { x: random() * place.width, y: random() * place.height });
    trip.change(hero, lawId, level, Infinity);
    let left = 40;
    for (; left > 0 && gap(hero, to) > 90; left -= 1 / 60) {
      const way = trip.wayFor(hero, to);
      trip.step(1 / 60, { x: Math.cos(way), y: Math.sin(way), aim: way, distance: 200 });
    }
    assert.ok(left > 0, `${label} at ${lawId} ${level}: ${hero.x | 0}, ${hero.y | 0}`);
  }
});

test("foes find their way round walls", () => {
  const trip = tripIn(TRIPS.mine[0]);
  Object.assign(trip.hero, { x: 380, y: 135 });
  for (const kind of ["hound", "brute"]) {
    const foe = trip.add(kind, 420, 720);
    let least = Infinity;
    for (let t = 0; t < 14; t += 1 / 60) { trip.step(1 / 60, STILL); least = Math.min(least, gap(foe, trip.hero)); }
    assert.ok(least < 170, `${kind} got no nearer than ${least}`);
  }
});

test("someone left inside a sealed gap is brought out", () => {
  const trip = tripIn({ posts: wall(0, 0, 12, 0).map((post, i) => ({ ...post, x: 700 + Math.cos((i * Math.PI) / 6) * 50, y: 500 + Math.sin((i * Math.PI) / 6) * 50 })) });
  Object.assign(trip.hero, { x: 700, y: 500 });
  wait(trip, 3);
  assert.ok(gap(trip.hero, { x: 700, y: 500 }) > 60);
});

test("ice makes everyone slide", () => {
  const slideOn = (ground) => {
    const trip = tripIn({ ground });
    wait(trip, 1.6, { ...STILL, x: 1 });
    const { x } = trip.hero;
    wait(trip, 1);
    return trip.hero.x - x;
  };
  assert.ok(slideOn([{ kind: "ice", x: 0, y: 0, width: 1400, height: 1000 }]) > slideOn([]) * 4);
});

test("wind is shown first, then pushes the light far and the heavy little, and rocks give shelter", () => {
  const ground = [{ kind: "wind", x: 0, y: 0, width: 1400, height: 1000, angle: Math.PI / 2 }];
  const drift = (level, posts = []) => {
    const trip = tripIn({ ground, posts });
    if (level) trip.change(trip.hero, "weight", level, Infinity);
    let isShown = false;
    while (!trip.windAt(ground[0]).blow) { trip.step(1 / 60, STILL); isShown ||= trip.windAt(ground[0]).warn > 0.9; }
    assert.ok(isShown);
    const { y } = trip.hero;
    wait(trip, WIND.lasts);
    return trip.hero.y - y;
  };
  assert.ok(drift(0) > 150);
  assert.ok(drift(-2) > drift(0) * 1.4);
  assert.ok(drift(2) < drift(0) * 0.6);
  assert.equal(drift(0, [crag(200, 420, 40)]), 0);
});

test("a rock from the roof is shown before it lands, hurts whoever is under it, and stays", () => {
  const trip = tripIn({}, "weight-steal", { unbeatable: false }), { hero } = trip;
  const hound = trip.add("hound", 230, 520, { dummy: true, home: { x: 230, y: 520 } });
  const rock = trip.dropRock(hero.x, hero.y);
  wait(trip, 1);
  assert.ok(rock.falling && rock.warns.length === 1 && hero.hp === 100);
  wait(trip, 0.6);
  assert.equal(hero.hp, 100 - FALL.harm);
  assert.ok(hound.hp < hound.maxHp || hound.gone);
  assert.ok(!rock.falling && !rock.warns.length && trip.bodies.includes(rock));
  for (let i = 0; i < 20; i++) { trip.dropRock(300 + i * 40, 200); wait(trip, 1.5); }
  assert.ok(trip.bodies.filter(({ kind }) => kind === "rock").length <= FALL.most + 1);
});

test("you can step out from under a falling rock", () => {
  const trip = tripIn({}, "weight-steal", { unbeatable: false });
  trip.dropRock(trip.hero.x, trip.hero.y);
  wait(trip, 2, { ...STILL, y: -1 });
  assert.equal(trip.hero.hp, 100);
});

test("a boulder waits, rolls down its lane, knocks foes about and breaks at the end", () => {
  const trip = tripIn({ ground: [{ kind: "boulders", every: 50, lanes: [{ x: 700, y: 40, angle: Math.PI / 2, reach: 900 }, { x: 1000, y: 40, angle: Math.PI / 2, reach: 900 }] }] });
  while (!trip.bodies.some(({ kind }) => kind === "boulder")) trip.step(1 / 60, STILL);
  const boulder = trip.bodies.find(({ kind }) => kind === "boulder"), { x, y } = boulder;
  const brute = trip.add("brute", x, 600, { restsUntil: 99, walkSpeed: 0 });
  wait(trip, ROLL.warn - 0.1);
  assert.equal(boulder.y, y);
  wait(trip, 2);
  assert.ok(brute.hp < brute.maxHp || brute.gone);
  wait(trip, ROLL.lasts);
  assert.ok(!trip.bodies.includes(boulder));
});

const track = { rails: [{ points: [[300, 500], [700, 500], [900, 300]], carts: [0.2] }] };
test("a cart rolls when hit or walked into, stays on its rails and rams foes", () => {
  const trip = tripIn(track), cart = trip.bodies.find(({ kind }) => kind === "cart"), from = cart.along;
  const hound = trip.add("brute", 620, 500, { restsUntil: 99, walkSpeed: 0 });
  trip.as(trip.hero, () => trip.push(cart, 0, HIT.shove * 1.5));
  wait(trip, 2);
  assert.ok(cart.along > from + 100);
  assert.ok(hound.hp < hound.maxHp);
  assert.equal(hound.by, trip.hero);
  const at = spotOn(trip.place.rails[0], cart.along);
  assert.ok(gap(at, cart) < 1);
  const walked = tripIn(track), other = walked.bodies.find(({ kind }) => kind === "cart");
  Object.assign(walked.hero, { x: other.x - 60, y: 500 });
  const before = other.along;
  wait(walked, 1.5, { ...STILL, x: 1 });
  assert.ok(other.along > before + 60);
});

test("a cart keeps to its rails whatever law it is under", () => {
  for (const law of Object.keys(LAWS)) for (const level of [-2, 2]) {
    const trip = tripIn(track), cart = trip.bodies.find(({ kind }) => kind === "cart");
    trip.change(cart, law, level, 9);
    for (let i = 0; i < 6; i++) { trip.push(cart, i, 500); wait(trip, 0.5); }
    assert.ok(cart.along >= 0 && cart.along <= trackOf(trip.place.rails[0]).long && gap(cart, spotOn(trip.place.rails[0], cart.along)) < 1, `${law} ${level}`);
  }
});

test("a circle fills only while someone stands in it, then the next one opens", () => {
  const trip = tripIn({ goal: { kind: "hold", seconds: 4, spots: [{ x: 400, y: 500, r: 90 }, { x: 900, y: 500, r: 90 }] } });
  trip.add("hound", 1300, 900, { dummy: true, home: { x: 1300, y: 900 } });
  wait(trip, 1);
  assert.equal(trip.goal.share, 0);
  trip.hero.x = 400;
  wait(trip, 2);
  assert.ok(trip.goal.isOn && trip.goal.share > 0.4 && trip.goal.share < 0.6);
  wait(trip, 2.2);
  assert.equal(trip.goal.at, 2);
  trip.hero.x = 900;
  wait(trip, 4.2);
  assert.ok(trip.goalMet);
});

test("a new den opens for each one smashed, and the last ends the goal", () => {
  const trip = tripIn({ goal: { kind: "break", open: 2, dens: [[500, 300], [800, 300], [1100, 700]] } });
  wait(trip, 0.1);
  for (const left of [3, 2, 1]) {
    assert.equal(trip.goal.left, left);
    const den = trip.foes.find(({ kind }) => kind === "den");
    trip.hurt(den, 999, "hit");
    wait(trip, 0.1);
  }
  assert.ok(trip.goalMet);
});

test("the cart moves while you're beside it, stops for foes, and arriving ends the goal", () => {
  const trip = tripIn({ rails: [{ points: [[300, 500], [700, 500]] }], goal: { kind: "escort", railId: 0 }, start: { x: 200, y: 800 } }), cart = trip.bodies.find(({ escorted }) => escorted);
  wait(trip, 1);
  Object.assign(trip.hero, { x: 300, y: 420 });
  trip.wave = 1;
  const hound = trip.add("hound", 340, 560, { dummy: true, home: { x: 340, y: 560 } });
  wait(trip, 1);
  assert.ok(trip.goal.isBlocked && cart.along < 5);
  hound.gone = true;
  for (let t = 0; t < 12 && !trip.goalMet; t += 1 / 60) { trip.hero.x = cart.x; trip.step(1 / 60, STILL); }
  assert.ok(trip.goalMet);
});

test("meeting the goal early still pays for the waves that never came", () => {
  const trip = tripIn({ waves: [{ hound: 2 }, { hound: 3 }, { brute: 2 }] });
  trip.goal = { kind: "break" };
  trip.meetGoal();
  assert.equal(trip.earned, 3 * WORTH.hound + 2 * WORTH.brute);
});

test("a foe or boss that isn't built yet is skipped or stood in for", () => {
  const trip = tripIn();
  assert.deepEqual(trip.waveNow({ nobody: 3, hound: 2 }), [["hound", 2]]);
  assert.equal(trip.waveNow({ giant: 1 }).length, 1);
});
