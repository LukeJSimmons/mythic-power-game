const BEHAVIOUR_RULES = {
  returns: {
    strike(world, aim) {
      let back = false;
      const range = clamp(aim.distance, 150, 380);
      const shot = world.addShot({
        ...world.hero, angle: aim.angle, speed: 640, r: 15, damage: 11, boomerang: true,
        travel(shot, dt) {
          if (!back) {
            shot.speed = shot.fullSpeed * Math.max(0.25, 1 - (shot.gone / range) ** 3);
            if (shot.gone < range) return;
            back = true;
            shot.hits.clear();
          }
          shot.speed = Math.min(shot.fullSpeed * 1.25, shot.speed + shot.fullSpeed * 3 * dt);
          shot.angle = angleTo(shot, world.hero);
          if (gap(shot, world.hero) < 26) shot.done = true;
        },
      });
      return shot;
    },
    move(world, aim) {
      const { x, y } = world.hero;
      world.leap(straightPath(world.hero, aim.angle, 250 * world.element.leap));
      world.addShot({
        x, y, angle: aim.angle, speed: 0, r: 26, damage: 15, chaser: true,
        travel(shot) {
          if (world.time - shot.born < 0.4) return;
          shot.speed = 720 * world.element.speed;
          shot.angle = angleTo(shot, world.hero);
          if (gap(shot, world.hero) < 30) shot.done = true;
        },
      });
    },
    big(world) {
      world.rings.push({ r: 20, widest: 310, speed: 430 * Math.sqrt(world.element.speed), damage: 19, back: false, hits: new Set() });
    },
  },

  splits: {
    strike(world, aim) {
      splitShot(world, world.hero, aim.angle, [
        { range: clamp(aim.distance * 0.5, 80, 180), r: 15, damage: 9, into: [-0.45, 0, 0.45] },
        { range: 125, r: 11, damage: 7, into: [-0.4, 0.4] },
        { range: 95, r: 8, damage: 5 },
      ]);
    },
    move(world, aim) {
      const { hero } = world;
      const distance = 250 * world.element.leap;
      for (const turn of [-0.7, 0.7])
        world.addShot({
          x: hero.x, y: hero.y, angle: aim.angle + turn, speed: 620, r: 17, damage: 7, range: distance, copy: true,
          finish: (shot) => world.burst(shot.x, shot.y, 85, 13),
        });
      world.leap(straightPath(hero, aim.angle, distance));
    },
    big(world, aim) {
      const allAround = [0, 1, 2, 3, 4, 5].map((i) => (i * Math.PI) / 3);
      splitShot(world, world.hero, aim.angle, [
        { range: clamp(aim.distance, 60, 360), r: 25, damage: 16, into: allAround },
        { range: 120, r: 15, damage: 11, into: [-0.7, 0, 0.7] },
        { range: 95, r: 10, damage: 8 },
      ]);
    },
  },

  orbits: {
    strike(world, aim) {
      const circling = world.shots.filter((shot) => shot.orbit && !shot.fromBig);
      if (circling.length >= 5) circling[0].done = true;
      circle(world, { radius: clamp(aim.distance, 65, 240), start: aim.angle, turn: 1, seconds: 3.2, r: 17, damage: 13 });
    },
    move(world, aim) {
      const radius = clamp(aim.distance, 70, 170);
      const path = swingPath(world.hero, aim.angle, radius);
      world.leap(path, 1.9, 9, () => world.burst(path.centre.x, path.centre.y, radius, 11));
    },
    big(world, aim) {
      for (const [radius, turn] of [[95, 1], [195, -1]])
        for (let i = 0; i < 3; i++)
          circle(world, { radius, start: aim.angle + (i * Math.PI * 2) / 3, turn, seconds: 5, r: 21, damage: 15, fromBig: true });
    },
  },

  pulls: {
    strike(world, aim) {
      world.addShot({
        ...world.hero, angle: aim.angle, speed: 700, r: 13, damage: 0, range: clamp(aim.distance, 60, 380), hook: true,
        finish: (shot) => world.yankTo(shot, 165, 13),
      });
    },
    move(world, aim) {
      const { hero } = world;
      const from = { x: hero.x, y: hero.y };
      const path = straightPath(hero, aim.angle, clamp(aim.distance, 120, 330) * world.element.leap);
      const end = path(1);
      const behind = { x: end.x - Math.cos(aim.angle) * 75, y: end.y - Math.sin(aim.angle) * 75 };
      const caught = world.foes.filter((foe) => gapToLine(foe, from, end) < 135);
      world.leap(path);
      for (const foe of caught) {
        world.strikeFoe(foe, 9, { pulling: true });
        world.yank(foe, behind);
        world.mark({ type: "tether", from: { x: foe.x, y: foe.y }, to: behind, life: 0.35 });
      }
    },
    big(world, aim) {
      const spot = pointFrom(world.hero, aim.angle, clamp(aim.distance, 60, 380));
      world.pits.push({ ...spot, r: 255, born: world.time, until: world.time + 1.7, damage: 36 });
    },
  },
};

function splitShot(world, from, angle, [stage, ...rest], hits = new Map()) {
  world.addShot({
    x: from.x, y: from.y, angle, speed: 620, r: stage.r, damage: stage.damage, range: stage.range,
    hits: new Map(hits), stopsOnHit: rest.length > 0,
    finish(shot) {
      if (!stage.into) return;
      world.mark({ type: "fork", x: shot.x, y: shot.y, angles: stage.into.map((turn) => shot.angle + turn), life: 0.25 });
      for (const turn of stage.into) splitShot(world, shot, shot.angle + turn, rest, shot.hits);
    },
  });
}

function circle(world, { radius, start, turn, seconds, r, damage, fromBig = false }) {
  const pace = (turn * 520 * Math.sqrt(world.element.speed)) / Math.max(radius, 110);
  world.addShot({
    x: world.hero.x, y: world.hero.y, angle: start, speed: 0, r, damage, rehit: 0.45, orbit: radius, fromBig, bearing: start,
    travel(shot, dt) {
      const age = world.time - shot.born;
      const reach = radius * Math.min(1, age / 0.22);
      shot.bearing += pace * dt;
      shot.angle = shot.bearing + (Math.PI / 2) * turn;
      shot.x = world.hero.x + Math.cos(shot.bearing) * reach;
      shot.y = world.hero.y + Math.sin(shot.bearing) * reach;
      if (age > seconds) shot.done = true;
    },
  });
}

function straightPath(from, angle, distance) {
  const start = { x: from.x, y: from.y };
  const end = insideArena(pointFrom(start, angle, distance), 20);
  return (part) => ({ x: start.x + (end.x - start.x) * part, y: start.y + (end.y - start.y) * part });
}

function swingPath(from, angle, radius) {
  const centre = pointFrom(from, angle, radius);
  const path = (part) => insideArena(pointFrom(centre, angle + Math.PI + part * Math.PI, radius), 20);
  path.centre = centre;
  return path;
}
