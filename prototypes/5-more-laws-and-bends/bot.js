function playBot(world, hero) {
  const foe = nearestTo(hero, world.foes);
  if (!foe) return { x: 0, y: 0, aim: hero.facing, distance: 200 };
  const aim = angleTo(hero, foe);
  const away = gap(hero, foe) - hero.r - foe.r;
  const toPit = gap(hero, ARENA.pit) < ARENA.pit.r + 50 ? angleTo(ARENA.pit, hero) : null;
  const heading = toPit ?? (away > 45 ? aim : aim + Math.PI / 2);
  const crowd = world.foes.filter((other) => gap(hero, other) < 150).length;
  return {
    x: Math.cos(heading), y: Math.sin(heading), aim, distance: gap(hero, foe), hit: away < 100,
    dash: crowd > 0 && toPit === null && world.time % 2.4 < 0.05,
  };
}
