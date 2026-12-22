const FOES = {}, WORTH = {};

function addFoe(kind, { body, worth, ...ways }) {
  KINDS[kind] = body;
  WORTH[kind] = worth;
  FOES[kind] = ways;
}

const PACK = { ring: 135, near: 125, lunge: 540, lasts: 0.42, patience: 1.6, hit: 17, pace: 1.25 };
const BOWMAN = { flees: 230, keeps: 290, shot: 17, arrow: 270, pace: 1.3 };
const SLAM = { reach: 95, hit: 26, shove: 520, jams: 1.1, flinch: 130 };

const turnFrom = (a, b) => Math.abs(Math.atan2(Math.sin(a - b), Math.cos(a - b)));

addFoe("hound", {
  name: "Hound", worth: 1,
  body: { r: 15, hp: 28, mass: 1, walkSpeed: 165, grip: 700, hit: 7, windup: 0.4, rest: 1.2, reach: 60, lunge: 430 },
  think(world, foe, target, dt) {
    if (world.has(foe, "lunging")) {
      const touches = !foe.ghost && !target.ghost && target.z < 40 && foe.z < 40 && gap(foe, target) < foe.r + target.r + 7;
      if (!touches || foe.bitten) return;
      foe.bitten = true;
      world.hurt(target, PACK.hit * foe.scale, "shot");
      return;
    }
    const pack = world.foes.filter((one) => one.kind === "hound" && !one.gone && !one.dummy);
    const place = pack.indexOf(foe);
    if (foe.windupLeft > 0) {
      foe.windupLeft -= dt;
      if (foe.windupLeft > 0.12) foe.facing = angleTo(foe, target);
      if (foe.windupLeft <= 0) {
        Object.assign(foe, { vx: Math.cos(foe.facing) * PACK.lunge, vy: Math.sin(foe.facing) * PACK.lunge, bitten: false, waitsSince: world.time, restsUntil: world.time + foe.rest * (0.8 + world.random() * 0.5) });
        world.set(foe, "lunging", PACK.lasts);
      }
      return;
    }
    foe.facing = angleTo(foe, target);
    const away = gap(foe, target), biting = pack.filter((one) => one.windupLeft > 0 || world.has(one, "lunging")).length;
    const isBehind = turnFrom(angleTo(target, foe), target.facing) > 1.6;
    const isPatient = world.time - (foe.waitsSince ??= world.time) < foe.rest + PACK.patience;
    const mayBite = world.time > (foe.restsUntil ?? 0) && biting < (pack.length > 7 ? 4 : pack.length > 3 ? 3 : 2);
    if (mayBite && away < PACK.near + foe.r + target.r && (isBehind || !isPatient)) {
      foe.windupLeft = foe.windup;
      return;
    }
    const spread = pack.length > 1 ? ((place / (pack.length - 1)) * 2 - 1) * 1.35 : 0;
    const wanted = isPatient ? target.facing + Math.PI + spread : angleTo(target, foe);
    const now = angleTo(target, foe), turn = Math.atan2(Math.sin(wanted - now), Math.cos(wanted - now));
    const next = now + clamp(turn, -0.7, 0.7), ring = away > PACK.ring * 2.2 ? away * 0.7 : PACK.ring;
    const spot = { x: target.x + Math.cos(next) * ring, y: target.y + Math.sin(next) * ring };
    if (gap(foe, spot) > 14) world.foeWalks(foe, angleTo(foe, spot), PACK.pace);
  },
});

addFoe("archer", {
  name: "Archer", worth: 1,
  body: { r: 15, hp: 22, mass: 0.8, walkSpeed: 115, grip: 700, hit: 8, windup: 0.6, rest: 2.1, reach: 330, ranged: true },
  think(world, foe, target, dt) {
    const away = gap(foe, target);
    if (foe.windupLeft > 0) {
      foe.windupLeft -= dt;
      const soon = away / BOWMAN.arrow, at = { x: target.x + target.vx * target.pace * soon * 0.6, y: target.y + target.vy * target.pace * soon * 0.6 };
      if (foe.windupLeft > 0.15) foe.facing = angleTo(foe, at);
      if (foe.windupLeft > 0) return;
      foe.restsUntil = world.time + foe.rest * (0.85 + world.random() * 0.3);
      const shot = world.add("shot", foe.x, foe.y, { vx: Math.cos(foe.facing) * BOWMAN.arrow, vy: Math.sin(foe.facing) * BOWMAN.arrow, z: 20, owner: foe, life: 2.6, hits: BOWMAN.shot });
      shot.baseR *= foe.scale;
      return;
    }
    foe.facing = angleTo(foe, target);
    if (world.time > (foe.restsUntil ?? 0) && away < foe.reach + 40) foe.windupLeft = foe.windup;
    else if (away < BOWMAN.flees) world.foeWalks(foe, foe.facing + Math.PI, BOWMAN.pace);
    else if (away > BOWMAN.keeps) world.foeWalks(foe, foe.facing);
  },
});

addFoe("brute", {
  name: "Brute", worth: 3,
  body: { r: 27, hp: 110, mass: 2.4, walkSpeed: 90, grip: 500, hit: 18, windup: 0.75, rest: 1.5, reach: 34 },
  steady: (foe, impulse) => (impulse * foe.flung) / foe.mass < SLAM.flinch,
  think(world, foe, target, dt) {
    if (foe.windupLeft > 0) {
      foe.windupLeft -= dt;
      if (foe.windupLeft > 0) return;
      foe.restsUntil = world.time + foe.rest;
      const reach = SLAM.reach * foe.scale + foe.r;
      world.jolt = Math.max(world.jolt, 9);
      world.mark({ type: "pulse", x: foe.x, y: foe.y, r: reach, tone: "foe", life: 0.45 });
      if (foe.ghost) return;
      for (const hero of world.heroes) {
        if (hero.down || hero.ghost || hero.z > 40 || gap(hero, foe) > reach + hero.r) continue;
        world.hurt(hero, SLAM.hit * foe.scale, "shot");
        world.push(hero, angleTo(foe, hero), SLAM.shove * Math.sqrt(hero.mass));
        for (const action of ["hit", "dash"]) hero.ready[action] = Math.max(hero.ready[action] ?? 0, world.time + SLAM.jams);
        world.mark({ type: "word", body: hero, text: "Staggered!", tone: "foe", life: 0.9 });
      }
      return;
    }
    foe.facing = angleTo(foe, target);
    const away = gap(foe, target) - foe.r - target.r;
    if (world.time > (foe.restsUntil ?? 0) && away < SLAM.reach * 0.6) foe.windupLeft = foe.windup;
    else if (away > 8) world.foeWalks(foe, foe.facing);
  },
});
