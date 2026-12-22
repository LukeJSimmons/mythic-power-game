const nothing = { x: 0, y: 0, aim: { angle: 0, distance: 200 } };

function aimAt(from, target) {
  return { angle: angleTo(from, target), distance: gap(from, target) };
}

function keepAway(world, room = 260) {
  const { hero } = world;
  let x = (ARENA.width / 2 - hero.x) / 500, y = (ARENA.height / 2 - hero.y) / 400;
  for (const foe of world.foes) {
    const away = gap(foe, hero);
    if (away > room) continue;
    const push = (room - away) / 90;
    x += Math.cos(angleTo(foe, hero)) * push + Math.cos(angleTo(foe, hero) + 1.4) * push * 0.6;
    y += Math.sin(angleTo(foe, hero)) * push + Math.sin(angleTo(foe, hero) + 1.4) * push * 0.6;
  }
  const size = Math.max(1, Math.hypot(x, y));
  return { x: x / size, y: y / size };
}

const BOTS = {
  runner: (world) => ({ ...nothing, ...keepAway(world) }),

  careful(world) {
    const steer = keepAway(world, world.power.behaviourId === "orbits" ? 170 : 220);
    const { hero, strain } = world;
    const seen = world.suffers("shadow") ? world.foes.filter((foe) => gap(foe, hero) < 120) : world.foes;
    const foe = nearestTo(hero, seen);
    if (!foe) return { ...nothing, ...steer };
    const near = (r) => seen.filter((other) => gap(other, hero) < r).length;
    const aim = aimAt(hero, foe);
    if (near(290) >= 3 && strain < 56) return { ...steer, aim, big: true };
    if (near(75) >= 2 && strain < 80) return { ...steer, aim: { angle: Math.atan2(steer.y, steer.x), distance: 200 }, move: true };
    return { ...steer, aim, strike: aim.distance < 340 && strain < 88 };
  },

  masher(world) {
    const foe = nearestTo(world.hero, world.foes);
    if (!foe) return { ...nothing, ...keepAway(world) };
    const turn = Math.floor(world.time * 3) % 8;
    return { ...keepAway(world), aim: aimAt(world.hero, foe), strike: turn > 1, move: turn === 1, big: turn === 0 };
  },
};

function playOut(power, bot, seed, seconds = 75) {
  const world = new World(power, { random: makeRandom(seed) });
  while (world.time < seconds && !world.over) world.step(1 / 60, BOTS[bot](world));
  return world;
}
