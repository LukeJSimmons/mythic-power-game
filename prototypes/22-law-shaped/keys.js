// Upgraded springboards, ridge boots, seam lanterns and ward posts.
const KEYS_GEAR = new Set(["ridgeBoots", "seamLantern"]);
const KEYS_LENT = 4;
const KEYS_CATAPULT = { far: 520, high: 130, takes: 1 };
const KEYS_GREAT = { far: 1500, high: 260, takes: 2, stranded: 20 };
const KEYS_PAD = { reach: 600, high: 130, takes: 0.7 };
const KEYS_ROAD = { keeps: 2.5, pace: 1.6, turns: 1.75 };
const KEYS_BOOTS = { beside: 150, rides: 260, glides: 45 };
const KEYS_FLARE = { far: 240, lasts: 30, waits: 4, costs: 30, fan: 0.6, spare: 1 };
const KEYS_LANTERN = { hushed: 0.35, feeds: 6 };
const KEYS_WARDS = { wardPost: 240, bastion: 380, keep: 240 };
const KEYS_WALL = { reach: 600, thick: 12 };
const KEYS_SNARE = { mouth: 60, ring: 240, wakes: 400 };

upgradeRegister({
  catapult: { name: "Catapult", from: "springboard", near: "kiln", cost: { brick: 8, "cloud-wool": 4 }, reach: 0, text: "I hit this to aim it, and it flings goods, rocks and foes while still hopping me up." },
  greatCatapult: { name: "Great catapult", from: "catapult", near: "glassworks", cost: { brick: 10, "glow-shard": 6 }, reach: 0, text: "Throws anyone very far, even past what I'm ready for, and carries home whoever is stranded." },
  springPad: { name: "Spring pad", from: "springboard", near: "kiln", cost: { brick: 6, "cloud-wool": 6 }, reach: 0, text: "Two of these hop me between them, and one alone still hops me up." },
  springRoad: { name: "Spring road", from: "springPad", near: "glassworks", cost: { brick: 8, "glow-shard": 6 }, reach: 0, text: "A chain of pads that passes me along the way I'm heading and leaves me quick." },
  anchorBoots: { name: "Anchor boots", from: "ridgeBoots", near: "anvil", gear: true, cost: { brick: 6, "sky-iron": 4 }, reach: 10, text: "Wind and blows can't shove me in these." },
  mountainBoots: { name: "Mountain boots", from: "anchorBoots", near: "relicTable", gear: true, cost: { brick: 8, hides: 3 }, reach: 10, text: "Nothing shoves me, or the friends standing close to me." },
  windBoots: { name: "Wind boots", from: "ridgeBoots", near: "anvil", gear: true, cost: { cloth: 6, "sky-iron": 4 }, reach: 10, text: "I walk with a gust and it carries me fast." },
  skyBoots: { name: "Sky boots", from: "windBoots", near: "relicTable", gear: true, cost: { cloth: 8, relics: 3 }, reach: 10, text: "I ride gusts, and drift down slowly from any height." },
  flare: { name: "Flare", from: "seamLantern", near: "glassworks", gear: true, cost: { brick: 4, "glow-shard": 4 }, reach: 90, text: "I throw its light from my bag, and it stays where it lands." },
  flareBundle: { name: "Flare bundle", from: "flare", near: "relicTable", gear: true, cost: { cloth: 6, relics: 3 }, reach: 90, text: "I throw three lights at once." },
  hoodedLantern: { name: "Hooded lantern", from: "seamLantern", near: "glassworks", gear: true, cost: { cloth: 6, "glow-shard": 4 }, reach: 30, text: "A narrow, quiet light that sleepers barely hear and that burns longer." },
  fedLantern: { name: "Fed lantern", from: "hoodedLantern", near: "relicTable", gear: true, cost: { brick: 6, hides: 3 }, reach: 30, text: "Each thing that takes my law in the Hollows feeds its flame." },
  bastion: { name: "Bastion", from: "wardPost", near: "relicTable", cost: { planks: 10, hides: 2 }, reach: 390, text: "Foes keep far off, and it burns a long while." },
  keep: { name: "Keep", from: "bastion", near: "relicTable", cost: { brick: 10, relics: 3 }, reach: 250, text: "Two of these wall off the ground between them." },
  snarePost: { name: "Snare post", from: "wardPost", near: "relicTable", cost: { cloth: 8, hides: 2 }, reach: 250, text: "It lets a foe in and holds it fast." },
  echoPost: { name: "Echo post", from: "snarePost", near: "relicTable", cost: { cloth: 8, relics: 3 }, reach: 250, text: "What happens to the foe it holds happens to the foes in its ring." },
});
Object.assign(ITEM_REACHES, { springboard: 0, ridgeBoots: 10, seamLantern: 90, wardPost: 250, flareLight: 90 });
Object.assign(CRAFT_WEARS, {
  catapult: 60, greatCatapult: 60, springPad: 80, springRoad: 160,
  anchorBoots: 240, mountainBoots: 360, windBoots: 240, skyBoots: 360,
  flare: 240, flareBundle: 360, hoodedLantern: 480, fedLantern: 480,
  bastion: 600, keep: 600, snarePost: 300, echoPost: 300,
});
craftFree.add("catapult").add("greatCatapult");

const keysActive = (hero, root) => Object.keys(hero.kit ?? {}).findLast((key) => itemRoot(itemKind(key)) === root && craftCount(hero.kit, key));
const keysKind = (hero, root) => {
  const key = keysActive(hero, root);
  return key && itemKind(key);
};

function keysGear(hero) {
  if (hero.down || hero.gone) return [];
  return [...KEYS_GEAR].flatMap((root) => {
    const key = keysActive(hero, root);
    return key && itemMake(key) ? [{ kind: itemKind(key), make: itemMake(key), x: hero.x, y: hero.y, r: hero.r, scale: 1, isCarried: true, hero }] : [];
  });
}

const keysFed = new WeakMap();
function keysFeeds(world, hero, body) {
  const key = keysActive(hero, "seamLantern"), wear = hero.worn?.[key]?.[0];
  if (body === hero || !MAP.isHollow(hero.x, hero.y)) return;
  const fed = keysFed.get(hero) ?? keysFed.set(hero, new Set()).get(hero);
  if (fed.has(body) || !wear) return;
  fed.add(body);
  hero.worn = { ...hero.worn, [key]: [Math.max(0, wear - KEYS_LANTERN.feeds)] };
}
const keysHush = (hero) => (["hoodedLantern", "fedLantern"].includes(keysKind(hero, "seamLantern")) ? KEYS_LANTERN.hushed : 1);

const keysHolds = new Set(["anchorBoots", "mountainBoots"]);
function keysHeldFast(world, body) {
  if (body.kind !== "hero") return false;
  return keysHolds.has(keysKind(body, "ridgeBoots")) || world.players.some((hero) => hero !== body && !hero.down && gap(hero, body) < KEYS_BOOTS.beside && keysKind(hero, "ridgeBoots") === "mountainBoots");
}

function keysLends(world, body, item) {
  const law = itemLaw(item.make);
  if (!law) return;
  body.lawCarried = itemLent(item.make, world.time + KEYS_LENT);
  if (body.kind !== "hero") world.lofted = [...(world.lofted ?? []).filter((one) => one !== body && one.lawCarried.until > world.time), body];
}

const keysIsFlying = (world, body) => Boolean(world.flights?.some((flight) => flight.body === body));
function keysFlies(world, body, { x, y }, { high, takes }, then) {
  (world.flights ??= []).push({ body, vx: (x - body.x) / takes, vy: (y - body.y) / takes, from: world.time, takes, high, then, dry: { x: body.x, y: body.y } });
  Object.assign(body, { z: Math.max(body.z, 20), vz: 0 });
}

const keysLocked = (hero) => (MAP.isGale(hero.x, hero.y) && !hasBoots(hero)) || (MAP.isHollow(hero.x, hero.y) && !hasLantern(hero));
const keysIsVisiting = (world, hero) => hero.strandedUntil > 0;

function keysLands(world, { body, dry, then }) {
  if (MAP.isWall(body.x, body.y)) Object.assign(body, dry);
  Object.assign(body, { z: 1, vz: 0, vx: 0, vy: 0 });
  then?.();
}

function keysSoars(world, dt) {
  if (!world.flights?.length) return;
  const here = new Set(world.bodies);
  world.flights = world.flights.filter((flight) => {
    const { body, vx, vy, from, takes, high } = flight, share = (world.time - from) / takes;
    if (body.gone || body.down || !here.has(body)) return false;
    if (share >= 1) return void keysLands(world, flight);
    Object.assign(body, { x: clamp(body.x + vx * dt, body.r, MAP.width - body.r), y: clamp(body.y + vy * dt, body.r, MAP.height - body.r), z: 20 + flight.high * 4 * share * (1 - share), vz: 0, vx: 0, vy: 0 });
    if (!MAP.isWall(body.x, body.y)) flight.dry = { x: body.x, y: body.y };
    return true;
  });
}

function keysStrands(world) {
  for (const hero of world.players) {
    if (!hero.strandedUntil || keysIsFlying(world, hero)) continue;
    if (!keysLocked(hero)) hero.strandedUntil = 0;
    else if (world.time >= hero.strandedUntil) {
      Object.assign(hero, { x: MAP.start.x, y: MAP.start.y, z: 0, vx: 0, vy: 0, vz: 0, strandedUntil: 0 });
      world.mark({ type: "word", body: hero, text: "I was stranded, and carried home", high: false, life: 3 });
    }
  }
}

const keysSteps = (body, board) => !body.gone && !body.ghost && body.z <= 8 && gap(body, board) <= body.r + board.r;
const keysMoves = (hero) => !hero.down && Boolean(hero.wish?.x || hero.wish?.y || hero.dashing);

function keysFlings(world, board) {
  if (!upgradeIsNear(world, board)) return;
  const isGreat = board.kind === "greatCatapult", shot = isGreat ? KEYS_GREAT : KEYS_CATAPULT, angle = board.angle ?? 0;
  for (const body of world.bodies) {
    const isHero = body.kind === "hero";
    if (body === board || body.made || body.rooted || body.keeper || body.kind === "shot" || !keysSteps(body, board) || keysIsFlying(world, body)) continue;
    if (isHero ? !isGreat || !keysMoves(body) : false) continue;
    keysFlies(world, body, ahead(board, angle, shot.far), shot);
    keysLends(world, body, board);
    if (isHero) body.strandedUntil = world.time + shot.takes + shot.stranded;
    world.mark({ type: "pulse", x: board.x, y: board.y, r: board.r * 1.6, tone: "power" });
    craftWearsOut(world, board, 1);
    if (board.gone) return;
  }
  if (!isGreat) craftThrows(world, board);
}

function keysPairs(things, reach) {
  const options = things.flatMap((one, i) => things.slice(i + 1).filter((other) => other.holder === one.holder && gap(one, other) <= reach).map((other) => [one, other]));
  const pairs = new Map();
  for (const [one, other] of options.sort((a, b) => gap(...a) - gap(...b))) if (!pairs.has(one) && !pairs.has(other)) pairs.set(one, other).set(other, one);
  return pairs;
}

const keysOthers = (world, pad) => world.bodies.filter((body) => body !== pad && body.kind === pad.kind && !body.gone && body.holder === pad.holder && gap(body, pad) <= KEYS_PAD.reach);

function keysNext(world, hero, pad) {
  const heading = Math.atan2(hero.wish?.y || Math.sin(hero.facing), hero.wish?.x || Math.cos(hero.facing));
  return nearestTo(pad, keysOthers(world, pad).filter((other) => other.id !== hero.padFrom && Math.abs(upgradeTurn(angleTo(pad, other) - heading)) < KEYS_ROAD.turns));
}

function keysHops(world, pad) {
  if (!upgradeIsNear(world, pad)) return;
  const others = keysOthers(world, pad), isRoad = pad.kind === "springRoad";
  if (!others.length) return craftThrows(world, pad);
  const pairs = isRoad ? null : keysPairs([pad, ...others], KEYS_PAD.reach);
  if (!isRoad && !pairs.has(pad)) return craftThrows(world, pad);
  for (const hero of world.players) {
    if (!keysSteps(hero, pad) || !keysMoves(hero) || keysIsFlying(world, hero) || (!isRoad && hero.padOff === pad.id)) continue;
    const to = isRoad ? keysNext(world, hero, pad) : pairs.get(pad);
    if (!to) continue;
    Object.assign(hero, { padOff: to.id, padFrom: pad.id });
    if (isRoad) Object.assign(hero, { roadUntil: world.time + KEYS_PAD.takes + KEYS_ROAD.keeps, roadSpeed: KINDS.hero.walkSpeed * KEYS_ROAD.pace });
    keysFlies(world, hero, to, KEYS_PAD);
    keysLends(world, hero, pad);
    world.mark({ type: "pulse", x: pad.x, y: pad.y, r: pad.r * 1.6, tone: "power" });
    craftWearsOut(world, pad, 1);
    if (pad.gone) return;
  }
}

function keysLeavesPads(world) {
  for (const hero of world.players) {
    if (hero.padOff === undefined || keysIsFlying(world, hero)) continue;
    if (!world.bodies.some((body) => ["springPad", "springRoad"].includes(body.kind) && gap(body, hero) <= body.r + hero.r)) Object.assign(hero, { padOff: undefined, padFrom: undefined });
  }
}

function keysStrides(world, dt) {
  const { gust } = world;
  for (const hero of world.players) {
    const boots = keysKind(hero, "ridgeBoots");
    hero.gliding = boots === "skyBoots" && !hero.down && hero.z > 6 && !keysIsFlying(world, hero);
    if (hero.gliding) hero.vz = Math.max(hero.vz, -KEYS_BOOTS.glides);
    if (!["windBoots", "skyBoots"].includes(boots) || hero.down || !gust || world.time < gust.from || !MAP.isRidge(hero.x, hero.y)) continue;
    const { x = 0, y = 0 } = hero.wish ?? {};
    if (x * Math.cos(gust.angle) + y * Math.sin(gust.angle) < 0.3) continue;
    const at = { x: hero.x + Math.cos(gust.angle) * KEYS_BOOTS.rides * dt, y: hero.y + Math.sin(gust.angle) * KEYS_BOOTS.rides * dt };
    if (!MAP.isWall(at.x, at.y)) Object.assign(hero, at);
  }
}

function keysThrows(world, hero) {
  const key = keysActive(hero, "seamLantern"), kind = key && itemKind(key);
  if (kind !== "flare" && kind !== "flareBundle") return craftSay(world, hero, false, "I have no flare to throw");
  if (world.time < (hero.threwAt ?? -99) + KEYS_FLARE.waits) return craftSay(world, hero, false, "The flame hasn't caught again yet");
  const wear = (hero.worn?.[key]?.[0] ?? 0) + KEYS_FLARE.costs;
  if (wear > CRAFT_WEARS[kind] - KEYS_FLARE.spare) return craftSay(world, hero, false, "My lantern is too low to spare a light");
  const why = craftCrowds(world, hero);
  if (why) return craftSay(world, hero, false, why);
  const aim = Number.isFinite(hero.input?.aim) ? hero.input.aim : hero.facing;
  for (const turn of kind === "flare" ? [0] : [-KEYS_FLARE.fan, 0, KEYS_FLARE.fan]) {
    const out = ahead(hero, aim + turn, KEYS_FLARE.far), at = MAP.isWall(out.x, out.y) ? hero : out;
    world.add("flareLight", Math.round(at.x), Math.round(at.y), { until: world.time + KEYS_FLARE.lasts, ...(itemMake(key) && { make: itemMake(key) }), ...(hero.seller !== undefined && { holder: hero.seller }) });
  }
  Object.assign(hero, { threwAt: world.time, worn: { ...hero.worn, [key]: [wear] } });
  return craftSay(world, hero, true, "Thrown");
}

function keysWalls(world, post) {
  const posts = world.bodies.filter((body) => body.kind === "keep" && !body.gone), other = keysPairs(posts, KEYS_WALL.reach).get(post);
  if (!other || post.id > other.id) return;
  const wide = other.x - post.x, deep = other.y - post.y, long = wide * wide + deep * deep || 1;
  for (const foe of world.foes) {
    if (!foe.isHostile || foe.gone) continue;
    const along = ((foe.x - post.x) * wide + (foe.y - post.y) * deep) / long;
    if (along < 0 || along > 1) continue;
    const at = { x: post.x + wide * along, y: post.y + deep * along }, off = gap(foe, at), room = foe.r + KEYS_WALL.thick;
    if (off >= room || !off) continue;
    Object.assign(foe, { x: at.x + ((foe.x - at.x) / off) * room, y: at.y + ((foe.y - at.y) / off) * room, vx: 0, vy: 0 });
    craftWearsOut(world, post, 1 / 60);
  }
}

function keysWards(world, post, dt) {
  if (!upgradeIsNear(world, post)) return;
  if (post.kind === "keep") keysWalls(world, post);
  if (!post.gone) craftWards(world, post, dt);
}

function keysEchoes(world, post) {
  const held = world.bodies.find((body) => body.heldBy === post.id);
  if (!held) return;
  const lost = (held.echoHp ?? held.hp) - held.hp;
  held.echoHp = held.hp;
  const dials = Object.entries(held.dials).filter(([, dial]) => dial.target && !dial.given && dial.until > world.time);
  for (const other of world.foes) {
    if (other === held || other.gone || !other.isHostile || other.heldBy === post.id || gap(other, post) > KEYS_SNARE.ring + other.r) continue;
    if (lost > 0) world.hurt(other, lost, "shock");
    for (const [law, { target }] of dials) world.change(other, law, target, ITEM.lasts);
  }
}

function keysSnares(world, post, dt) {
  if (!upgradeIsNear(world, post) || post.ghost) return;
  if (post.kind === "echoPost") keysEchoes(world, post);
  upgradeHolds(world, post);
  let isBurning = false;
  for (const foe of world.foes) {
    if (!foe.isHostile || foe.gone || gap(foe, post) > KEYS_SNARE.wakes) continue;
    isBurning = true;
    if (foe.isBoss || foe.heldUntil > world.time || foe.freeUntil > world.time || gap(foe, post) > KEYS_SNARE.mouth || upgradeHeld(world, post).length) continue;
    Object.assign(foe, { heldBy: post.id, heldUntil: world.time + UPGRADE_HELD.lasts, echoHp: foe.hp });
    world.mark({ type: "word", body: foe, text: "Snared", high: true, life: 1.2 });
  }
  if (isBurning) craftWearsOut(world, post, dt);
}

function keysBurnsOut(world, flare) {
  if (world.time >= flare.until) flare.gone = true;
}

const keysFoesOnly = (item, other) => other.isHostile && itemAround(item, other);
const keysNothing = () => false;
Object.assign(ITEM_COVERS, {
  springboard: keysNothing, catapult: keysNothing, greatCatapult: keysNothing, springPad: keysNothing, springRoad: keysNothing,
  wardPost: keysFoesOnly, bastion: keysFoesOnly, keep: keysFoesOnly, snarePost: keysFoesOnly, echoPost: keysFoesOnly,
});

const keysPad = (kind) => craftMade({ soft: true, ...kind });
Object.assign(THINGS, {
  catapult: keysPad({ r: 26, step: keysFlings, struck: buildingAims }),
  greatCatapult: keysPad({ r: 32, hp: 45, step: keysFlings, struck: buildingAims }),
  springPad: keysPad({ r: 22, step: keysHops }),
  springRoad: keysPad({ r: 24, step: keysHops }),
  bastion: craftMade({ r: 18, hp: 60, mass: 2, step: keysWards }),
  keep: craftMade({ r: 20, hp: 60, mass: 3, step: keysWards }),
  snarePost: craftMade({ r: 14, mass: 1.5, soft: true, step: keysSnares }),
  echoPost: craftMade({ r: 16, mass: 1.5, soft: true, step: keysSnares }),
  wardPost: craftMade({ r: 14, mass: 1.5, step: keysWards }),
  flareLight: craftMade({ r: 8, hp: 30, soft: true, step: keysBurnsOut }),
});

UPGRADE_STEPS.push((world, dt) => {
  keysSoars(world, dt);
  keysStrands(world);
  keysLeavesPads(world);
  keysStrides(world, dt);
  for (const hero of world.players) if (!MAP.isHollow(hero.x, hero.y)) keysFed.delete(hero);
});
