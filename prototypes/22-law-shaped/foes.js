const FOE_SIGHT = { near: 380, loud: 0.6, quiet: 80, leash: 900, safe: 0.08, home: 90, roam: 150, stuck: 20, heal: 0.12 };
const FOE_PACK = { ring: 135, near: 125, lunge: 520, lasts: 0.42, patience: 0.9, hit: 15, pace: 1.25 };
const FOE_BOW = { flees: 200, keeps: 290, far: 370, arrow: 270, hit: 18, pace: 1.3, lead: 0.5 };
const FOE_SLAM = { reach: 95, hit: 38, shove: 480, jams: 0.6, flinch: 130, breaks: 40 };
const FOE_SPAWN = { least: 0.15, every: 1, close: 700, far: 1000, around: 1400, moved: 1100, waits: 40, sooner: 32, enough: 2, together: 900, den: 230, most: 12, tries: 12 };
const FOE_WIND = { warns: 1.5, lasts: 2.2, rests: 6, speed: 115, most: 2.5, hero: 1.2, least: 0.12 };
const FOE_HEAL = { wild: 2, home: 14, calm: 5, clear: 500 };
const FOE_BRACE = { after: 2.5, firm: 260 };
const FOE_ROLL = { speed: 70, harm: 0.07, most: 40, wait: 0.5 };
const FOE_PAY = { from: 0.25, more: 1.9, most: 0.7 };
const FOE_EARS = { reach: 850, lasts: 7 };
const FOE_OPEN = { trees: 110, looks: 0.7 };
const FOE_GIANT = { size: 1.8, health: 240, each: 0.6, hit: 52, windup: 1.35, rest: 1.9, danger: 0.9, near: 1100, returns: 600, calls: 3, pays: 5, shares: 900, ore: 10 };
const FOE_DROP = { lasts: 600, each: 4, most: 6, spread: 70 };

const foeTurn = (from, to) => Math.atan2(Math.sin(to - from), Math.cos(to - from));
const foeCanStand = (x, y) => x > 20 && y > 20 && x < MAP.width - 20 && y < MAP.height - 20 && !MAP.isHome(x, y) && !MAP.isWall(x, y) && !MAP.isWater(x, y);
const foeIsShaken = (world, foe) => foe.z > 6 || (world.has(foe, "pushed") && !(foe.windupLeft > 0));
const foeSpeedUp = (foe, impulse) => (impulse * foe.flung) / foe.mass;

function foeBraces(foe, impulse) {
  if (!(foe.windupLeft > 0)) return false;
  if (foe.thoughtAt < (foe.bracedUntil ?? 0) && foeSpeedUp(foe, impulse) < FOE_BRACE.firm) return true;
  foe.bracedUntil = foe.thoughtAt + FOE_BRACE.after;
  return false;
}
const foeIsResting = (world, foe) => world.time < (foe.restsUntil ?? 0);
const foeRests = (world, foe) => { foe.restsUntil = world.time + foe.rest * (0.85 + world.random() * 0.4); };

function foeWalk(foe, angle, pace = 1) {
  const ahead = foe.r + 24;
  const turn = [0, 0.7, -0.7, 1.4, -1.4, 2.2, -2.2].find((one) => foeCanStand(foe.x + Math.cos(angle + one) * ahead, foe.y + Math.sin(angle + one) * ahead)) ?? 0;
  foe.wish = { x: Math.cos(angle + turn) * pace, y: Math.sin(angle + turn) * pace };
}

function foeWarn(world, foe, mark) {
  foe.windupLeft = foe.windup;
  world.mark({ x: foe.x, y: foe.y, z: 0, angle: foe.facing, tone: "foe", warning: true, life: foe.windup, ...mark });
  foe.warning = world.marks.at(-1);
}

function foeCalm(foe) {
  foe.windupLeft = 0;
  if (foe.warning) foe.warning.life = 0;
  foe.warning = null;
}

function foeWindsUp(foe, dt) {
  foe.windupLeft -= dt;
  if (foe.warning) Object.assign(foe.warning, { x: foe.x, y: foe.y, angle: foe.facing });
  if (foe.windupLeft > 0) return true;
  foeCalm(foe);
  return false;
}

function foeSees(foe, body) {
  if (body === foe || body.gone || body.down || body.unseen) return false;
  if (body.coveredUntil > foe.thoughtAt) return false;
  const lure = KINDS[body.kind]?.lures;
  if (lure) return !body.ghost && MAP.dangerAt(body.x, body.y) >= FOE_SIGHT.safe && gap(foe, body) < lure;
  const isLoud = body.noise > CHANGED;
  if (body.kind !== "hero" && !isLoud) return false;
  if (MAP.dangerAt(body.x, body.y) < FOE_SIGHT.safe) return false;
  const reach = body.noise < -CHANGED ? FOE_SIGHT.quiet : FOE_SIGHT.near * (1 + Math.max(0, body.noise) * FOE_SIGHT.loud);
  return gap(foe, body) < (body === foe.prey ? Math.max(reach, body.noise < -CHANGED ? reach : FOE_SIGHT.leash) : reach);
}

function foeTarget(world, foe) {
  if (foe.noise < -CHANGED) return null;
  const seen = world.bodies.filter((body) => foeSees(foe, body));
  return nearestTo(foe, seen.filter(({ kind }) => KINDS[kind]?.lures)) ?? nearestTo(foe, seen.filter(({ noise }) => noise > CHANGED)) ?? nearestTo(foe, seen) ?? null;
}

function foeWanders(world, foe) {
  if (!foe.stroll || world.time > foe.stroll.until) {
    const angle = world.random() * Math.PI * 2, away = Math.sqrt(world.random()) * FOE_SIGHT.roam;
    foe.stroll = { x: foe.home.x + Math.cos(angle) * away, y: foe.home.y + Math.sin(angle) * away, until: world.time + 3 + world.random() * 4 };
  }
  if (gap(foe, foe.stroll) < 16) return;
  foe.facing = angleTo(foe, foe.stroll);
  foeWalk(foe, foe.facing, 0.35);
}

function foeHears(world, foe) {
  const sound = world.foeSound;
  if (!foe.hunts || !sound || world.time > sound.until || gap(foe, sound) > FOE_EARS.reach || gap(foe, sound) < 50) return false;
  foe.facing = angleTo(foe, sound);
  foeWalk(foe, foe.facing, 0.8);
  return true;
}

function foeBreaks(world, foe, thing) {
  thing.by = null;
  if (thing.rooted) {
    world.hurt(thing, FOE_SLAM.breaks, "crash");
    thing.leanAngle = foe.facing;
  } else world.push(thing, foe.facing, FOE_SLAM.shove);
}

const foeInTheWay = (world, foe) => world.bodies.find((body) => (body.kind === "tree" || body.kind === "boulder") && !body.gone && !body.ghost && body.fallAge === undefined
  && gap(foe, body) < foe.r + body.r + 12 && Math.abs(foeTurn(foe.facing, angleTo(foe, body))) < 0.9);

function foeStand(world, foe, target) {
  if (world.time < (foe.looksAt ?? 0)) return foe.stand;
  foe.looksAt = world.time + FOE_OPEN.looks;
  const guard = nearestTo(foe, world.bodies.filter((body) => body.kind === "brute" && !body.gone && body.prey === target));
  const trees = world.bodies.filter((body) => body.kind === "tree" && gap(body, foe) < 420);
  const now = angleTo(target, foe), behind = guard ? angleTo(target, guard) : now;
  const spots = [-1, -0.5, 0, 0.5, 1].flatMap((turn) => [FOE_BOW.keeps - 40, FOE_BOW.keeps + 40].map((away) => ahead(target, now + turn, away))).filter(({ x, y }) => foeCanStand(x, y));
  const cost = (spot) => trees.filter((tree) => gap(tree, spot) < FOE_OPEN.trees).length * 90 + Math.abs(foeTurn(angleTo(target, spot), behind)) * 120 + gap(foe, spot) * 0.5;
  return (foe.stand = spots.sort((a, b) => cost(a) - cost(b))[0] ?? null);
}

function foeGoesBack(world, foe, dt) {
  foe.prey = null;
  foe.hp = Math.min(foe.maxHp, foe.hp + foe.maxHp * FOE_SIGHT.heal * dt);
  if (world.time - foe.backSince > FOE_SIGHT.stuck && foeCanStand(foe.x, foe.y) && MAP.dangerAt(foe.x, foe.y) >= FOE_SPAWN.least) foe.home = { x: foe.x, y: foe.y };
  if (gap(foe, foe.home) < FOE_SIGHT.home) return void (foe.backSince = null);
  foe.facing = angleTo(foe, foe.home);
  foeWalk(foe, foe.facing, 0.8);
}

function foeThinks(fight) {
  return (world, foe, dt) => {
    foe.wish = { x: 0, y: 0 };
    foe.home ??= { x: foe.x, y: foe.y };
    foe.thoughtAt = world.time;
    if (foeIsShaken(world, foe)) return foeCalm(foe);
    if (foe.backSince) return foeGoesBack(world, foe, dt);
    const target = foeTarget(world, foe);
    const isTooFar = gap(foe, foe.home) > FOE_SIGHT.leash;
    if (isTooFar || (foe.prey && !target)) {
      foeCalm(foe);
      foe.backSince = world.time;
      return foeGoesBack(world, foe, dt);
    }
    if (!target) return foeHears(world, foe) || foeWanders(world, foe);
    if (!foe.prey) {
      world.mark({ type: "word", body: foe, text: "!", tone: "foe", life: 0.7 });
      foe.restsUntil = Math.max(foe.restsUntil ?? 0, world.time + 0.5);
    }
    foe.prey = target;
    fight(world, foe, target, dt);
  };
}

function foePaysMore(world, foe) {
  const more = Math.min(FOE_PAY.most, (MAP.dangerAt(foe.x, foe.y) - FOE_PAY.from) * FOE_PAY.more);
  if (foe.by && more > 0) world.pay(foe.by, foe.kind, more);
}

const foeKind = (body, fight, more = {}) => ({ isFoe: true, isHostile: true, ...body, ...more, think: foeThinks(fight), broken(world, foe) { foeCalm(foe); (more.broken ?? foePaysMore)(world, foe); if (MAP.isWild?.(foe.x, foe.y)) thingScatter(world, foe, "hides", world.harvest(foe.by, 1)); }, wake(world, foe) { if (foe.isWild) foe.gone = true; } });

const FOES = {
  hound: foeKind({ name: "Hound", r: 15, hp: 28, mass: 1, walkSpeed: 165, grip: 700, hit: FOE_PACK.hit, windup: 0.5, rest: 1.1, reach: 60, hunts: true }, (world, foe, target, dt) => {
    if (world.has(foe, "lunging")) {
      const touches = !foe.ghost && !target.ghost && Math.abs(target.z - foe.z) < 40 && gap(foe, target) < foe.r + target.r + 7;
      if (!touches || foe.bitten) return;
      foe.bitten = true;
      return world.hurt(target, foe.hit * foe.scale, "shot");
    }
    if (foe.windupLeft > 0) {
      if (foe.windupLeft > 0.15) foe.facing = angleTo(foe, target);
      if (foeWindsUp(foe, dt)) return;
      Object.assign(foe, { vx: Math.cos(foe.facing) * FOE_PACK.lunge, vy: Math.sin(foe.facing) * FOE_PACK.lunge, bitten: false, waitsSince: world.time });
      foeRests(world, foe);
      return world.set(foe, "lunging", FOE_PACK.lasts);
    }
    foe.facing = angleTo(foe, target);
    const pack = world.bodies.filter((one) => one.kind === foe.kind && !one.gone && one.prey === target), place = pack.indexOf(foe);
    const away = gap(foe, target), biting = pack.filter((one) => one.windupLeft > 0 || world.has(one, "lunging")).length;
    const now = angleTo(target, foe), isBehind = Math.abs(foeTurn(now, target.facing)) > 1.6;
    const isPatient = world.time - (foe.waitsSince ??= world.time) < foe.rest + FOE_PACK.patience;
    if (!foeIsResting(world, foe) && biting < (pack.length > 3 ? 2 : 1) && away < FOE_PACK.near + foe.r + target.r && (isBehind || !isPatient))
      return foeWarn(world, foe, { type: "fan", reach: FOE_PACK.near + foe.r, width: 0.5 });
    const spread = pack.length > 1 ? ((place / (pack.length - 1)) * 2 - 1) * 1.35 : 0;
    const next = now + clamp(isPatient ? foeTurn(now, target.facing + Math.PI + spread) : 0, -0.7, 0.7);
    const ring = away > FOE_PACK.ring * 2.2 ? away * 0.7 : FOE_PACK.ring;
    const spot = { x: target.x + Math.cos(next) * ring, y: target.y + Math.sin(next) * ring };
    if (gap(foe, spot) > 14) foeWalk(foe, angleTo(foe, spot), FOE_PACK.pace);
  }, { steady: foeBraces }),

  archer: foeKind({ name: "Archer", r: 15, hp: 22, mass: 0.8, walkSpeed: 115, grip: 700, hit: FOE_BOW.hit, windup: 0.75, rest: 2.3, reach: 330, ranged: true }, (world, foe, target, dt) => {
    const away = gap(foe, target);
    if (foe.windupLeft > 0) {
      const lead = (away / FOE_BOW.arrow) * FOE_BOW.lead * target.pace;
      if (foe.windupLeft > 0.2) foe.facing = angleTo(foe, { x: target.x + target.vx * lead, y: target.y + target.vy * lead });
      if (foeWindsUp(foe, dt)) return;
      foeRests(world, foe);
      const shot = world.add("shot", foe.x, foe.y, { vx: Math.cos(foe.facing) * FOE_BOW.arrow, vy: Math.sin(foe.facing) * FOE_BOW.arrow, z: 20, owner: foe, life: 2.2, hits: foe.hit });
      shot.baseR *= foe.scale;
      return;
    }
    foe.facing = angleTo(foe, target);
    if (!foeIsResting(world, foe) && away < FOE_BOW.far) foeWarn(world, foe, { type: "fan", reach: FOE_BOW.far, width: 0.08 });
    else if (away < FOE_BOW.flees) foeWalk(foe, foe.facing + Math.PI, FOE_BOW.pace);
    else {
      const stand = foeStand(world, foe, target);
      if (stand && gap(foe, stand) > 25) foeWalk(foe, angleTo(foe, stand));
    }
  }, { steady: foeBraces }),

  brute: foeKind({ name: "Brute", r: 27, hp: 110, mass: 2.4, walkSpeed: 90, grip: 500, hit: FOE_SLAM.hit, windup: 0.9, rest: 1.7, reach: 34 }, (world, foe, target, dt) => {
    const bulk = foe.r / FOES.brute.r, reach = FOE_SLAM.reach * bulk + foe.r;
    if (foe.windupLeft > 0) {
      if (foeWindsUp(foe, dt)) return;
      foeRests(world, foe);
      world.jolt = Math.max(world.jolt, 9);
      world.mark({ type: "pulse", x: foe.x, y: foe.y, r: reach, tone: "foe", life: 0.45 });
      if (foe.ghost) return;
      for (const thing of world.bodies.filter((body) => (body.kind === "tree" || body.kind === "boulder") && !body.gone && !body.ghost && body.fallAge === undefined && gap(body, foe) < reach)) foeBreaks(world, { facing: angleTo(foe, thing) }, thing);
      const isStruck = (body) => !body.gone && !body.down && !body.ghost && body.z < 40 && gap(body, foe) < reach + body.r;
      for (const body of new Set([target, ...world.heroes])) {
        if (!isStruck(body)) continue;
        world.hurt(body, foe.hit * foe.scale, "shot");
        if (!isStruck(body)) continue;
        world.push(body, angleTo(foe, body), FOE_SLAM.shove * Math.sqrt(body.mass));
        if (!body.ready) continue;
        for (const action of ["hit", "dash"]) body.ready[action] = Math.max(body.ready[action] ?? 0, world.time + FOE_SLAM.jams);
        world.mark({ type: "word", body, text: "Staggered!", tone: "foe", life: 0.9 });
      }
      return;
    }
    foe.facing = angleTo(foe, target);
    const away = gap(foe, target) - foe.r - target.r;
    if (!foeIsResting(world, foe) && away < FOE_SLAM.reach * bulk * 0.6) foeWarn(world, foe, { type: "ring", r: reach });
    else if (away > 8) {
      foeWalk(foe, foe.facing);
      const block = world.time > (foe.breaksAt ?? 0) && foeInTheWay(world, foe);
      if (!block) return;
      foe.breaksAt = world.time + 0.8;
      foeBreaks(world, foe, block);
    }
  }, {
    steady: (foe, impulse) => foeSpeedUp(foe, impulse) < FOE_SLAM.flinch,
    broken(world, foe) {
      foePaysMore(world, foe);
      if (!foe.isGiant) return;
      world.giantNextAt = world.time + FOE_GIANT.returns;
      for (const hero of world.players) if (hero === foe.by || gap(hero, foe) < FOE_GIANT.shares) world.pay(hero, foe.kind, FOE_GIANT.pays);
      for (let i = 0; i < 5; i++) world.add("chunk", foe.x + Math.cos(i * 1.26) * 30, foe.y + Math.sin(i * 1.26) * 30, { item: "ore", count: FOE_GIANT.ore / 5, by: foe.by });
      world.mark({ type: "word", body: { x: foe.x, y: foe.y, z: 0, r: 40 }, text: "The old brute falls!", high: true, life: 3 });
    },
  }),
};

function foeGroup(world, x, y) {
  const danger = MAP.dangerAt(x, y);
  if (danger < FOE_SPAWN.least) return [];
  if (!MAP.isRidge(x, y)) return Array(clamp(1 + Math.floor((danger - FOE_SPAWN.least) / 0.08), 1, 3)).fill("hound");
  const groups = [["hound", "hound", "archer"], ["brute", "archer"], ["brute", "hound", "hound"], ["archer", "archer", "hound"]];
  const group = groups[Math.floor(world.random() * groups.length)];
  return danger > 0.85 ? [...group, "brute", "archer"] : group;
}

function foeSpot(world, hero) {
  for (let i = 0; i < FOE_SPAWN.tries; i++) {
    const angle = world.random() * Math.PI * 2, away = FOE_SPAWN.close + 60 + world.random() * (FOE_SPAWN.far - FOE_SPAWN.close - 60);
    const x = hero.x + Math.cos(angle) * away, y = hero.y + Math.sin(angle) * away;
    const fits = foeCanStand(x, y) && MAP.dangerAt(x, y) >= FOE_SPAWN.least && MAP.isRidge(x, y) === MAP.isRidge(hero.x, hero.y);
    if (fits && world.players.every((one) => gap(one, { x, y }) > FOE_SPAWN.close + 40)) return { x, y };
  }
}

function foeDen(hero, spot) {
  const angle = angleTo(hero, spot);
  for (const turn of [0, 0.5, -0.5, 1, -1]) {
    const den = ahead(hero, angle + turn, FOE_SPAWN.den);
    if (foeCanStand(den.x, den.y) && MAP.dangerAt(den.x, den.y) >= FOE_SPAWN.least && MAP.isRidge(den.x, den.y) === MAP.isRidge(spot.x, spot.y)) return den;
  }
  return spot;
}

let foeLair;
function foeFindsLair() {
  let best = null;
  for (let x = 200; x < MAP.width; x += 100) for (let y = 200; y < MAP.height; y += 100) {
    if (!MAP.isRidge(x, y) || !foeCanStand(x, y) || MAP.dangerAt(x, y) < FOE_GIANT.danger) continue;
    const far = Math.min(x, y, MAP.width - x, MAP.height - y), score = MAP.dangerAt(x, y) * 1000 + Math.min(600, far);
    if (!best || score > best.score) best = { x, y, score };
  }
  return best;
}

function foeGiantStirs(world, hostiles) {
  const giant = hostiles.find(({ isGiant }) => isGiant);
  if (giant) {
    if (world.time < (giant.callsAt ?? 0)) return;
    giant.callsAt = world.time + FOE_GIANT.calls;
    world.mark({ type: "pulse", x: giant.x, y: giant.y, r: 230, tone: "foe", life: 1.1 });
    return;
  }
  if (world.time < (world.giantNextAt ?? 0)) return;
  foeLair ??= foeFindsLair() ?? { x: -9999, y: -9999 };
  const near = world.players.filter((hero) => !hero.down && gap(hero, foeLair) < FOE_GIANT.near);
  if (!near.length || world.players.some((hero) => gap(hero, foeLair) < FOE_SPAWN.close + 40)) return;
  const { size, each, hit, windup, rest } = FOE_GIANT, health = FOE_GIANT.health * (1 + each * (near.length - 1));
  world.add("brute", foeLair.x, foeLair.y, { name: "Old brute", isGiant: true, isBoss: true, isWild: true, size, maxHp: health, hit, windup, rest, home: { x: foeLair.x, y: foeLair.y } });
  for (const hero of near) world.mark({ type: "word", body: hero, text: "The ground shakes. Something huge is near", tone: "foe", life: 3 });
}

function foesMeetTheLand(world, hostiles) {
  for (const thing of world.bodies) {
    if (thing.gone || thing.ghost) continue;
    if (thing.fallAge !== undefined && !thing.wasHeard) {
      thing.wasHeard = true;
      world.foeSound = { x: thing.x, y: thing.y, until: world.time + FOE_EARS.lasts };
    }
    if ((thing.kind !== "boulder" && thing.kind !== "log") || thing.z > 40) continue;
    const speed = world.speedOf(thing);
    if (speed < FOE_ROLL.speed) continue;
    for (const foe of hostiles) {
      if (foe.gone || foe.ghost || foe.z > 40 || world.has(foe, "rolledOver") || gap(foe, thing) > foe.r + thing.r + 8) continue;
      world.set(foe, "rolledOver", FOE_ROLL.wait);
      const roll = () => {
        world.push(foe, angleTo(thing, foe), Math.min(400, speed) * Math.sqrt(thing.mass));
        world.hurt(foe, Math.min(FOE_ROLL.most, speed * FOE_ROLL.harm * Math.sqrt(thing.mass)), "crash");
      };
      if (thing.by && !thing.by.gone) world.as(thing.by, roll);
      else roll();
    }
  }
}

function foesAppear(world, hostiles) {
  if (world.time < (world.foesNextAt ?? 0)) return;
  world.foesNextAt = world.time + FOE_SPAWN.every;
  let awake = hostiles.length;
  for (const hero of world.players) {
    if (hero.down || MAP.dangerAt(hero.x, hero.y) < FOE_SPAWN.least) continue;
    const near = hostiles.filter((foe) => gap(foe, hero) < FOE_SPAWN.around);
    const danger = MAP.dangerAt(hero.x, hero.y), isRidge = MAP.isRidge(hero.x, hero.y);
    const packs = Math.ceil(world.players.filter((one) => !one.down && gap(one, hero) < FOE_SPAWN.together).length / 2);
    if (near.filter(({ isGiant }) => !isGiant).length > (isRidge ? FOE_SPAWN.enough : 0) * packs) {
      hero.foesSeenAt = world.time;
      continue;
    }
    const isNewGround = !hero.foesMetAt || gap(hero, hero.foesMetAt) > FOE_SPAWN.moved;
    if (!isNewGround && world.time - hero.foesSeenAt < FOE_SPAWN.waits - FOE_SPAWN.sooner * danger) continue;
    const spot = foeSpot(world, hero);
    if (!spot) continue;
    const group = Array.from({ length: packs }, () => foeGroup(world, spot.x, spot.y)).flat();
    if (awake + group.length > FOE_SPAWN.most * world.players.length) continue;
    awake += group.length;
    Object.assign(hero, { foesSeenAt: world.time, foesMetAt: { x: hero.x, y: hero.y } });
    const den = foeDen(hero, spot);
    for (const [i, kind] of group.entries()) {
      const beside = { x: spot.x + Math.cos(i * 2.4) * 36 * Math.sqrt(i), y: spot.y + Math.sin(i * 2.4) * 36 * Math.sqrt(i) };
      const at = foeCanStand(beside.x, beside.y) && world.players.every((one) => gap(one, beside) > FOE_SPAWN.close) ? beside : spot;
      hostiles.push(world.add(kind, at.x, at.y, { home: { x: den.x + at.x - spot.x, y: den.y + at.y - spot.y }, isWild: true, isFoe: true, isHostile: true, facing: world.random() * 6 }));
    }
  }
}

// keys.js adds the upgraded kinds; on its own this file only knows the plain ones.
const foeGear = (hero, kind) => Boolean(typeof keysActive === "function" ? keysActive(hero, kind) : hero.kit?.[kind]);
const hasBoots = (hero) => foeGear(hero, "ridgeBoots");
const hasLantern = (hero) => foeGear(hero, "seamLantern");

const foeWindShare = (body) => {
  const share = (body.flung * body.scale ** 3 * clamp(1 + body.tall * 0.6, 0.3, 3)) / (body.mass ** 1.5 * (1 + body.sticky));
  return share < FOE_WIND.least ? 0 : Math.min(body.kind === "hero" ? FOE_WIND.hero : FOE_WIND.most, share * (body.z > 6 ? 1.6 : 1));
};

function foeWindBlows(world, dt) {
  const { time } = world;
  if (world.gust && time > world.gust.until) Object.assign(world, { gust: null, gustNextAt: time + FOE_WIND.rests * (0.7 + world.random() * 0.8) });
  if (!world.gust) {
    if (time < (world.gustNextAt ??= time + 2) || !world.players.some(({ x, y }) => MAP.isRidge(x, y))) return;
    const from = time + FOE_WIND.warns;
    world.gust = { angle: world.random() * Math.PI * 2, strength: 0.7 + world.random() * 0.5, from, until: from + FOE_WIND.lasts };
  }
  const { angle, strength, from, until } = world.gust;
  if (time < from) return;
  const blow = strength * clamp(Math.min((time - from) * 4, (until - time) * 4), 0, 1) * FOE_WIND.speed * dt;
  for (const body of world.bodies) {
    if (body.gone || body.ghost || body.down || body.rooted || body.dropped || !MAP.isRidge(body.x, body.y)) continue;
    const share = body.kind === "hero" && (hasBoots(body) || world.holdsFast(body)) ? 0 : foeWindShare(body);
    if (!share) continue;
    const x = body.x + Math.cos(angle) * blow * share, y = body.y + Math.sin(angle) * blow * share;
    if (!MAP.isWall(x, y)) Object.assign(body, { x: clamp(x, body.r, MAP.width - body.r), y: clamp(y, body.r, MAP.height - body.r) });
  }
}

function foesHeal(world, hostiles, dt) {
  for (const hero of world.players) {
    if (hero.down || hero.hp >= hero.maxHp) continue;
    const isHome = MAP.isHome(hero.x, hero.y);
    const isCalm = world.time - (hero.hurtAt ?? -99) > FOE_HEAL.calm && !hostiles.some((foe) => gap(foe, hero) < FOE_HEAL.clear);
    if (isHome || isCalm) hero.hp = Math.min(hero.maxHp, hero.hp + (isHome ? FOE_HEAL.home : FOE_HEAL.wild) * dt);
  }
}

function foeStacks(item, count) {
  const pieces = Math.min(FOE_DROP.most, Math.ceil(count / FOE_DROP.each));
  return Array.from({ length: pieces }, (_, i) => ({ item, count: Math.floor(count / pieces) + (i < count % pieces ? 1 : 0) }));
}

const DANGER = {
  step(world, dt) {
    const hostiles = world.bodies.filter((body) => body.isHostile && !body.gone);
    for (const foe of hostiles) {
      if (MAP.isHome(foe.x, foe.y)) Object.assign(foe, foe.outside ?? foe.home, { vx: 0, vy: 0 });
      else foe.outside = { x: foe.x, y: foe.y };
    }
    for (const body of world.bodies) if (body.dropped && world.time > body.goneAt) body.gone = true;
    foesAppear(world, hostiles);
    foeGiantStirs(world, hostiles);
    foesMeetTheLand(world, hostiles);
    foeWindBlows(world, dt);
    foesHeal(world, hostiles, dt);
  },

  fall(world, hero) {
    const { x, y } = hero, items = Object.entries(hero.pack ?? {}).flatMap(([item, count]) => foeStacks(item, count));
    hero.pack = {};
    for (const [i, stack] of items.entries()) {
      const angle = i * 2.4, away = 18 + FOE_DROP.spread * Math.sqrt(i / items.length);
      const at = { x: x + Math.cos(angle) * away, y: y + Math.sin(angle) * away };
      const isClear = !MAP.isWall(at.x, at.y) && !MAP.isWater(at.x, at.y);
      world.add("chunk", isClear ? at.x : x, isClear ? at.y : y, { ...stack, dropped: true, by: hero, goneAt: world.time + FOE_DROP.lasts });
    }
    world.mark({ type: "pulse", x, y, r: 60, tone: "foe", life: 0.6 });
    world.setPower(hero, hero.power);
    Object.assign(hero, {
      x: MAP.start.x, y: MAP.start.y, z: 0, vx: 0, vy: 0, vz: 0, hp: hero.maxHp, down: false, helped: 0,
      dashing: false, dials: {}, timers: {}, queued: {}, wish: { x: 0, y: 0 }, foesMetAt: null, foesSeenAt: world.time, hurtAt: world.time,
    });
    world.mark({ type: "word", body: hero, text: items.length ? "You fell. Your things are where you left them" : "You fell", tone: "foe", life: 3 });
  },
};
