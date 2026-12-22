const prop = (x, y) => ({ x, y, r: 18, isProp: true });

const LAIRS = {
  digger: {
    name: "The deep hall", width: 1500, height: 1100, start: { x: 350, y: 550 }, home: true, lair: { x: 1100, y: 550 }, drops: [], rocks: [],
    posts: [prop(500, 320), prop(1000, 320), prop(750, 550), prop(500, 780), prop(1000, 780)],
    entries: [[1400, 150], [1400, 950], [100, 150], [100, 950]], waves: [{ digger: 1 }],
  },
  giant: {
    name: "The high pass", isCliff: true, width: 1600, height: 1100, start: { x: 350, y: 600 }, home: true, lair: { x: 1150, y: 600 }, drops: [{ x: 0, y: 0, width: 1600, height: 160 }], posts: [], rocks: [],
    thin: [{ x: 550, y: 380, r: 95 }, { x: 1050, y: 400, r: 95 }, { x: 800, y: 700, r: 95 }, { x: 500, y: 930, r: 95 }],
    entries: [[1500, 260], [1500, 1000], [100, 260], [100, 1000]], waves: [{ giant: 1 }],
  },
};

function meetBoss(kind, id, { players = 1, seed = 3, earned = 200, ...options } = {}) {
  const trip = new Trip(findPower(id), { random: makeRandom(seed), earned, ...options });
  trip.places = [LAIRS[kind]];
  trip.enterStage(0);
  for (let i = 1; i < players; i++) trip.addPlayer(findPower(id), { earned, seat: i + 1, name: `Friend ${i}` });
  while (!trip.foes.length) trip.step(1 / 60);
  return { trip, boss: trip.foes[0] };
}

function safeWay(world, body, angle) {
  const clear = (turn) => [30, 60, 90].every((away) => {
    const at = { x: body.x + Math.cos(angle + turn) * away, y: body.y + Math.sin(angle + turn) * away };
    return !world.overPit(at) && !world.place.posts.some((post) => gap(at, post) < post.r + body.r - 2);
  });
  return angle + ([0, 0.5, -0.5, 1, -1, 1.6, -1.6, 2.2, -2.2, Math.PI].find(clear) ?? 0);
}

function wary(trip, hero, { lures = false } = {}) {
  const input = playBot(trip, hero, true);
  const warned = trip.bodies.filter(({ turned }) => !turned).flatMap((body) => body.warns ?? []);
  const circle = warned.find((one) => gap(one, hero) < one.r + hero.r + 10);
  const goes = (angle) => { const way = safeWay(trip, hero, angle); return { ...input, x: Math.cos(way), y: Math.sin(way), dash: false }; };
  if (circle) return goes(gap(circle, hero) > 1 ? angleTo(circle, hero) : 0);
  const boss = lures && trip.foes.find(({ isBoss }) => isBoss);
  const bait = boss && nearestTo(hero, trip.place.thin ?? trip.place.posts.filter(({ isProp }) => isProp));
  if (!bait || trip.has(boss, "stunned") || (boss.kind === "digger" && !boss.under && boss.mood !== "dive")) return input;
  return gap(bait, hero) > (bait.isProp ? 60 : 20) ? goes(angleTo(hero, bait)) : { ...input, x: 0, y: 0 };
}

module.exports = { LAIRS, meetBoss, wary };
