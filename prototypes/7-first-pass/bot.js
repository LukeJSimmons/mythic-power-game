function safeWay(world, body, angle) {
  const clear = (turn) => [30, 60, 90].every((away) => {
    const at = { x: body.x + Math.cos(angle + turn) * away, y: body.y + Math.sin(angle + turn) * away };
    return !world.overPit(at) && !world.place.posts.some((post) => gap(at, post) < post.r + body.r - 2);
  });
  return angle + ([0, 0.5, -0.5, 1, -1, 1.6, -1.6, 2.2, -2.2, Math.PI].find(clear) ?? 0);
}

function dodge(world, hero) {
  const threat = world.foes.find((foe) => (foe.windupLeft > 0 || world.has(foe, "lunging")) && !foe.ranged && gap(foe, hero) < (foe.kind === "brute" ? 175 : 190));
  const arrow = world.bodies.find((body) => body.kind === "shot" && !body.bent && gap(body, hero) < 170 && Math.cos(angleTo(body, hero) - Math.atan2(body.vy, body.vx)) > 0.9);
  if (!threat && !arrow) return null;
  if (!threat) {
    const flight = Math.atan2(arrow.vy, arrow.vx);
    return flight + (Math.sin(angleTo(arrow, hero) - flight) >= 0 ? 1 : -1) * (Math.PI / 2);
  }
  const away = angleTo(threat, hero);
  return threat.kind === "brute" ? away : away + (Math.sin(away - threat.facing) >= 0 ? 1 : -1) * 1.2;
}

function flee(world, hero) {
  for (const body of world.bodies) for (const warn of body.warns ?? []) {
    if (!warn.reach) {
      if (gap(warn, hero) < warn.r + hero.r + 6) return angleTo(warn, hero);
      continue;
    }
    const x = hero.x - warn.x, y = hero.y - warn.y, across = y * Math.cos(warn.angle) - x * Math.sin(warn.angle);
    if (Math.abs(across) < warn.wide + hero.r + 12) return warn.angle + (across >= 0 ? 1 : -1) * (Math.PI / 2);
  }
  return null;
}

function playBot(world, hero, careful = false) {
  const foe = nearestTo(hero, world.foes), errand = world.errandOf?.(hero);
  const isAway = errand && gap(hero, errand) > errand.r * 0.6 && !(foe && gap(foe, hero) < foe.r + hero.r + 50);
  if (!foe && !isAway) return { x: 0, y: 0, aim: hero.facing, distance: 200 };
  if (!foe) {
    const way = safeWay(world, hero, (careful ? flee(world, hero) : null) ?? world.wayFor(hero, errand));
    return { x: Math.cos(way), y: Math.sin(way), aim: way, distance: 200 };
  }
  const aim = angleTo(hero, foe);
  const away = gap(hero, foe) - hero.r - foe.r;
  const pit = world.place.drops.find((drop) => drop.r && gap(hero, drop) < drop.r + 50);
  const toPit = pit ? angleTo(pit, hero) : null;
  const ram = world.foes.find(({ mood }) => mood === "aim" || mood === "charge");
  const { keeps } = hero.power.shape, tooClose = keeps && gap(hero, foe) < keeps - 35;
  let heading = toPit ?? (tooClose ? aim + Math.PI * 0.8 : gap(hero, foe) > (keeps ?? 45 + hero.r + foe.r) ? aim : aim + Math.PI / 2);
  if (ram && gap(ram, hero) < 700) {
    const side = Math.sin(angleTo(ram, hero) - ram.facing) >= 0 ? 1 : -1;
    if (ram.mood === "aim" ? world.time > ram.chargesAt - 0.45 : Math.cos(angleTo(ram, hero) - ram.facing) > 0) heading = ram.facing + (side * Math.PI) / 2;
  }
  if (isAway) heading = world.wayFor(hero, errand);
  else if (away > 45 && world.wayFor) heading = world.wayFor(hero, foe);
  if (careful) heading = flee(world, hero) ?? dodge(world, hero) ?? heading;
  if (world.place.isCliff) heading = safeWay(world, hero, heading);
  const goes = hero.power.movement.aims ? aim : heading;
  const lands = [-190, -120, -60, 60, 120, 190, 250].map((away) => ({ x: hero.x + Math.cos(goes) * away, y: hero.y + Math.sin(goes) * away }));
  const crowd = world.foes.filter((other) => gap(hero, other) < 150).length;
  return {
    x: Math.cos(heading), y: Math.sin(heading), aim, distance: gap(hero, foe), hit: (keeps ? !tooClose && away < 140 : away < 100) && (Math.abs(foe.z - hero.z) < 50 || world.time % 7 < 1),
    dash: crowd > 0 && toPit === null && !lands.some((at) => world.overPit(at)) && world.time % 2.4 < (world.mastered("movement") ? 1 : 0.05),
  };
}

function walkTrip(trip, forkId = "", careful = false) {
  const { hero } = trip;
  if (!trip.cleared) return playBot(trip, hero, careful);
  if (trip.mayChoose && !hero.power.fork) trip.chooseFork(findPower(`${hero.power.id}-${forkId || forksOf(hero.power.bendId)[0]}`));
  const { gate } = trip.place;
  if (!gate) return { x: 0, y: 0, aim: 0, distance: 200 };
  const heading = trip.wayFor(hero, gate);
  return { x: Math.cos(heading), y: Math.sin(heading), aim: heading, distance: 200 };
}
