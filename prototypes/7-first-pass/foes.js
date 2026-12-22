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
    foe.prey = target;
    const pack = world.foes.filter((one) => one.kind === "hound" && !one.gone && !one.dummy && one.prey === target);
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
  name: "Archer", worth: 1, staysBack: true,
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

const SHIELD = { arc: 1.15, turn: 1.7, nudge: 0.15, bash: 400, lasts: 0.26, hit: 15, shove: 330, near: 62, ward: 480, front: 75 };
const HURLER = { flees: 250, keeps: 400, far: 500, seconds: 1.25, r: 70, hit: 21 };
const DRUM = { beat: 560, pace: 1.25, rests: 0.6, flees: 300, keeps: 400 };
const BURROW = { pace: 2, longest: 3.2, warns: 0.8, r: 66, hit: 19, shove: 340, up: 290, dazed: 1, dug: 2.2 };

const turnTo = (body, angle, most) => { body.facing += clamp(Math.atan2(Math.sin(angle - body.facing), Math.cos(angle - body.facing)), -most, most); };
const isShaken = (world, foe) => foe.z > 12 || foe.ghost || world.has(foe, "pushed") || world.has(foe, "swept") || world.has(foe, "crashed");
const isGuarding = (world, foe) => foe.kind === "shield" && !foe.dummy && foe.scale > 0.75 && !isShaken(world, foe) && !world.has(foe, "lunging");

addFoe("shield", {
  name: "Shield", worth: 2,
  body: { r: 19, hp: 46, mass: 1.6, walkSpeed: 110, grip: 700, hit: 15, windup: 0.5, rest: 1.7, reach: 62, lunge: 400 },
  watch(world, foe) { foe.mood = isGuarding(world, foe) ? "guard" : "open"; },
  blocks: (world, foe, from) => isGuarding(world, foe) && turnFrom(from, foe.facing) < SHIELD.arc,
  think(world, foe, target, dt) {
    if (world.has(foe, "lunging")) {
      if (foe.bitten || foe.ghost || target.ghost || target.z > 40 || gap(foe, target) > foe.r + target.r + 8) return;
      foe.bitten = true;
      world.hurt(target, SHIELD.hit * foe.scale, "shot");
      world.push(target, foe.facing, SHIELD.shove * Math.sqrt(target.mass));
      return;
    }
    if (foe.windupLeft > 0) {
      foe.windupLeft -= dt;
      if (foe.windupLeft > 0) return;
      Object.assign(foe, { vx: Math.cos(foe.facing) * SHIELD.bash, vy: Math.sin(foe.facing) * SHIELD.bash, bitten: false, restsUntil: world.time + foe.rest });
      world.set(foe, "lunging", SHIELD.lasts);
      return;
    }
    turnTo(foe, angleTo(foe, target), SHIELD.turn * foe.pace * dt);
    const away = gap(foe, target) - foe.r - target.r;
    if (world.time > (foe.restsUntil ?? 0) && away < SHIELD.near && turnFrom(foe.facing, angleTo(foe, target)) < 0.4) {
      foe.windupLeft = foe.windup;
      return;
    }
    const wards = world.foes.filter((one) => FOES[one.kind]?.staysBack && !one.gone && gap(one, foe) < SHIELD.ward);
    const wall = world.foes.filter((one) => one.kind === "shield" && !one.gone), place = wall.indexOf(foe);
    const ward = wards[place % wards.length];
    const way = ward && angleTo(ward, target);
    const spot = ward && away > 130 ? ahead(ward, way, SHIELD.front, [0, 46, -46][Math.floor(place / wards.length) % 3]) : target;
    if (gap(foe, spot) > (spot === target ? foe.r + target.r + 20 : 12)) world.foeWalks(foe, angleTo(foe, spot));
  },
});

addFoe("hurler", {
  name: "Hurler", worth: 2, staysBack: true,
  body: { r: 21, hp: 40, mass: 1.6, walkSpeed: 85, grip: 600, hit: 21, windup: 0.6, rest: 2.7, reach: 500, ranged: true },
  think(world, foe, target, dt) {
    foe.facing = angleTo(foe, target);
    const away = gap(foe, target);
    if (foe.windupLeft > 0) {
      foe.windupLeft -= dt;
      if (foe.windupLeft > 0) return;
      foe.restsUntil = world.time + foe.rest * (0.85 + world.random() * 0.3);
      const lead = HURLER.seconds * 0.35 * target.pace;
      sendRock(world, foe, { x: target.x + target.vx * lead, y: target.y + target.vy * lead }, { seconds: HURLER.seconds, r: HURLER.r, harm: HURLER.hit });
      return;
    }
    if (world.time > (foe.restsUntil ?? 0) && away < HURLER.far) foe.windupLeft = foe.windup;
    else if (away < HURLER.flees) world.foeWalks(foe, foe.facing + Math.PI);
    else if (away > HURLER.keeps) world.foeWalks(foe, foe.facing);
  },
});

const canHearDrum = (drummer, foe) => foe !== drummer && !foe.isBoss && !foe.dummy && foe.kind !== "drummer" && foe.kind !== "den" && gap(drummer, foe) < DRUM.beat;

addFoe("drummer", {
  name: "Drummer", worth: 2, staysBack: true,
  body: { r: 16, hp: 30, mass: 0.9, walkSpeed: 125, grip: 700, hit: 1, windup: 0.5, rest: 1, reach: 0, ranged: true },
  watch(world, foe) {
    const hears = world.foes.some((one) => !one.gone && canHearDrum(foe, one));
    Object.assign(foe, { mood: foe.dummy || !hears ? "lost" : isShaken(world, foe) ? "hushed" : "drum", beat: DRUM.beat });
  },
  think(world, foe, target) {
    foe.facing = angleTo(foe, target);
    if (foe.mood === "lost") return;
    const away = gap(foe, target);
    if (away < DRUM.flees) world.foeWalks(foe, foe.facing + Math.PI);
    else if (away > DRUM.keeps) world.foeWalks(foe, foe.facing);
  },
});

function stepDrums(world, dt) {
  const drummers = world.foes.filter(({ kind, mood }) => kind === "drummer" && mood === "drum");
  for (const foe of world.foes) {
    const isDrummed = drummers.some((drummer) => canHearDrum(drummer, foe));
    if (isDrummed !== Boolean(foe.drummed)) foe.drummed = isDrummed;
    if (isDrummed && foe.restsUntil > world.time) foe.restsUntil -= dt * DRUM.rests;
  }
}

const BURROWER = {
  up(world, foe, target) {
    foe.facing = angleTo(foe, target);
    if (world.time < (foe.restsUntil ?? 0)) return;
    Object.assign(foe, { mood: "dive", until: world.time + 0.45 });
  },
  dive(world, foe) {
    if (world.time < foe.until) return;
    world.mark({ type: "dust", x: foe.x, y: foe.y, r: foe.r * 1.5, life: 0.6 });
    Object.assign(foe, { mood: "under", under: true, until: world.time + BURROW.longest });
  },
  under(world, foe, target) {
    foe.facing = angleTo(foe, target);
    if (gap(foe, target) > 24 && world.time < foe.until) return world.foeWalks(foe, foe.facing, BURROW.pace);
    world.climbOut(foe);
    Object.assign(foe, { mood: "rise", vx: 0, vy: 0, warns: [circleAt(world, foe, BURROW.r * foe.scale, BURROW.warns)] });
  },
  rise(world, foe) {
    const [circle] = foe.warns;
    Object.assign(foe, { x: circle.x, y: circle.y, vx: 0, vy: 0 });
    if (world.time < circle.at) return;
    surface(world, foe, foe.rest);
    world.mark({ type: "pulse", ...circle, tone: "foe", life: 0.4 });
    strikesCircle(world, circle, BURROW.hit * foe.scale, BURROW.shove, (hero) => { hero.vz = Math.max(hero.vz, 260); });
  },
};

function surface(world, foe, seconds) {
  Object.assign(foe, { mood: "up", under: false, ghost: false, warns: [], z: 1, vz: BURROW.up * 0.7, restsUntil: world.time + seconds });
}

addFoe("burrower", {
  name: "Burrower", worth: 2,
  body: { r: 17, hp: 34, mass: 1.1, walkSpeed: 140, grip: 1400, hit: 19, windup: 0.45, rest: 2.1, reach: 0 },
  arrives: () => ({ mood: "up", warns: [] }),
  think(world, foe, target) { BURROWER[(foe.mood ??= "up")](world, foe, target); },
  digOut(world, foe) {
    surface(world, foe, BURROW.dug);
    world.mark({ type: "word", body: foe, text: "Dug up!", tone: "react", life: 0.9 });
  },
});
