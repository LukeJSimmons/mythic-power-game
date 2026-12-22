const aimAt = (from, target) => ({ angle: angleTo(from, target), distance: gap(from, target) });
const middleOf = (bodies) => ({ x: bodies.reduce((sum, { x }) => sum + x, 0) / bodies.length, y: bodies.reduce((sum, { y }) => sum + y, 0) / bodies.length });

function look(world) {
  const { hero } = world;
  const foes = world.foes.filter((foe) => !foe.held);
  const nearest = nearestTo(hero, foes);
  const crowd = nearest ? middleOf(foes.filter((foe) => gap(foe, nearest) < 220)) : hero;
  const anchor = nearestTo(hero, world.pieces.filter((piece) => piece.kind === "rod" || piece.kind === "boulder")) ?? hero;
  const near = (spot, r) => foes.filter((foe) => gap(foe, spot) < r).length;
  return { hero, foes, nearest, crowd, anchor, near };
}

function walkTo(hero, spot) {
  const away = gap(hero, spot);
  if (away < 12) return { x: 0, y: 0 };
  return { x: (spot.x - hero.x) / away, y: (spot.y - hero.y) / away };
}

function keepAway(world, room) {
  const { hero } = world;
  let x = (ARENA.width / 2 - hero.x) / 500, y = (ARENA.height / 2 - hero.y) / 400;
  for (const foe of world.foes) {
    const away = gap(foe, hero);
    if (away > room || foe.held) continue;
    const push = (room - away) / 90, angle = angleTo(foe, hero);
    x += (Math.cos(angle) + Math.cos(angle + 1.4) * 0.6) * push;
    y += (Math.sin(angle) + Math.sin(angle + 1.4) * 0.6) * push;
  }
  const size = Math.max(1, Math.hypot(x, y));
  return { x: x / size, y: y / size };
}

const plan = (play) => (world) => {
  const seen = look(world);
  if (!seen.nearest) return { ...keepAway(world, 200), aim: { angle: 0, distance: 200 } };
  const aim = aimAt(seen.hero, seen.nearest);
  return { ...keepAway(world, 200), aim, swing: aim.distance < 95, ...play(world, seen) };
};

const STRATEGIES = {
  lineThemUp: plan((world, { hero, foes, crowd, anchor }) => {
    if (world.meter >= 0.7) return walkTo(hero, anchor);
    const between = foes.filter((foe) => gap(foe, hero) < 420 && gapToLine(foe, hero, anchor) < 34).length;
    if (between >= 2) return { rule: true };
    const beyond = pointFrom(crowd, angleTo(hero, crowd), 130);
    if (gapToLine(crowd, hero, anchor) > 90 && gap(hero, crowd) < 280) return { set: true, aim: aimAt(hero, beyond) };
    return {};
  }),
  diveIn: plan((world, { hero, crowd, anchor, near }) => {
    if (gap(anchor, hero) > 90 && near(anchor, 200) >= 1) return { rule: true };
    if (gap(anchor, hero) <= 90 && gap(hero, crowd) < 340) return { set: true, aim: aimAt(hero, pointFrom(crowd, angleTo(hero, crowd), 60)) };
    return gap(anchor, hero) > 90 ? walkTo(hero, anchor) : walkTo(hero, crowd);
  }),
  baitThem: plan((world, { near, hero }) => {
    if (world.meter >= 0.6) return { rule: true };
    return { set: near(hero, 220) >= 1 || world.foeShots.some((shot) => gap(shot, hero) < 220), swing: false };
  }),
  holdTheFence: plan((world, { hero, nearest, crowd, anchor, near }) => {
    if (world.meter >= 0.7) return walkTo(hero, anchor);
    const fresh = world.links.some((link) => link.until - world.time > 1);
    if (!fresh && gap(anchor, nearest) < 210) return { rule: true, aim: aimAt(anchor, crowd) };
    if (gap(anchor, hero) > 300) return { set: true, aim: { angle: angleTo(hero, crowd), distance: 130 } };
    const behind = pointFrom(anchor, angleTo(crowd, anchor), 120);
    return near(hero, 90) ? {} : walkTo(hero, behind);
  }),
  crackAndKnock: plan((world, { hero, nearest, crowd, anchor, near }) => {
    if (anchor !== hero && near(anchor, 190) >= 2) return { rule: true };
    const rock = nearestTo(hero, world.pieces.filter((piece) => piece.kind === "rock"));
    if (rock) return gap(rock, hero) < 88 ? { swing: true, aim: aimAt(rock, nearest) } : near(hero, 110) ? {} : walkTo(hero, rock);
    if (gap(anchor, hero) <= 90 && gap(hero, crowd) < 330) return { set: true, aim: aimAt(hero, crowd) };
    return gap(anchor, hero) > 90 && !near(hero, 110) ? walkTo(hero, anchor) : {};
  }),
  fillAndScatter: plan((world, { hero, near }) => {
    if (world.meter >= 0.45 && near(hero, 240) >= 2) return { rule: true };
    return { set: near(hero, 225) >= 1, swing: false };
  }),
  justSwing: plan((world, { nearest }) => ({ aim: aimAt(world.hero, nearest), swing: true })),
};

const OWN_STRATEGY = {
  "storm-returns": "lineThemUp", "stone-returns": "diveIn", "wind-returns": "baitThem",
  "storm-splits": "holdTheFence", "stone-splits": "crackAndKnock", "wind-splits": "fillAndScatter",
};

function playOut(power, strategy, seed, seconds = 75) {
  const world = new World(power, { random: makeRandom(seed) });
  while (world.time < seconds && !world.over) world.step(1 / 60, { x: 0, y: 0, ...STRATEGIES[strategy](world) });
  return world;
}
