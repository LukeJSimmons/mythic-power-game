// Upgraded carts, sprinklers, windbreaks and scarecrows.
const HANDY_LINK = { near: 60, rope: 6, most: 3 };
const HANDY_SAIL = { quick: 1.35, gust: 220, mounts: 30 };
const HANDY_HALL = { r: 120, thick: 10, door: 0.45 };
const HANDY_STORM = { every: 4, shove: 260 };
const HANDY_CANNON = { speed: 110 };
const HANDY_WALK = { speed: 80, far: 400, herds: 600 };

upgradeRegister({
  wagon: { name: "Wagon", from: "cart", near: "anvil", cost: { planks: 10, "sky-iron": 3 }, reach: 8, text: "A far bigger load, with my law on whatever it bumps." },
  train: { name: "Train", from: "wagon", near: "relicTable", cost: { planks: 12, relics: 3 }, reach: 8, text: "Carts I leave close behind it link on and follow." },
  barrow: { name: "Barrow", from: "cart", near: "anvil", cost: { planks: 6, "sky-iron": 3 }, reach: 8, text: "Light and fast, and it takes a smaller load." },
  runner: { name: "Runner", from: "barrow", near: "relicTable", cost: { planks: 8, hides: 3 }, reach: 8, text: "Grab it, run it up to speed and I hop in. Stop and I'm out again." },
  rainPost: { name: "Rain post", from: "sprinkler", near: "kiln", cost: { brick: 8, "cloud-wool": 4 }, reach: 340, text: "It waters very widely, with my law on whatever gets wet." },
  stormPost: { name: "Storm post", from: "rainPost", near: "glassworks", cost: { brick: 10, "glow-shard": 6 }, reach: 460, text: "It waters a whole field and pushes what's in it." },
  hose: { name: "Hose", from: "sprinkler", near: "kiln", cost: { brick: 4, "cloud-wool": 5 }, reach: 8, text: "An aimed jet. I hit it to point it away from where I stand." },
  waterCannon: { name: "Water cannon", from: "hose", near: "glassworks", cost: { brick: 6, "glow-shard": 6 }, reach: 8, text: "A jet that drives boulders and foes before it." },
  windWall: { name: "Wall", from: "windbreak", near: "anvil", cost: { planks: 8, "sky-iron": 3 }, reach: 40, text: "A long windbreak that shelters a wide stretch." },
  hall: { name: "Hall", from: "windWall", near: "relicTable", cost: { planks: 12, relics: 3 }, reach: 100, text: "A ring of walls with one doorway, and shelter inside." },
  sail: { name: "Sail", from: "windbreak", near: "anvil", cost: { cloth: 8, "sky-iron": 3 }, reach: 40, text: "I carry this, and when I walk with a gust it drives me on." },
  greatSail: { name: "Great sail", from: "sail", near: "relicTable", cost: { cloth: 10, hides: 3 }, reach: 60, text: "I set this on a raft or a cart to drive it faster, or carry it." },
  herder: { name: "Herder", from: "scarecrow", near: "anvil", cost: { cloth: 6, "sky-iron": 3 }, reach: 70, text: "I hit it and it walks the way I sent it." },
  shepherd: { name: "Shepherd", from: "herder", near: "relicTable", cost: { cloth: 8, relics: 3 }, reach: 70, text: "Two of these walk together and sweep along what is between them." },
  decoy: { name: "Decoy", from: "scarecrow", near: "anvil", cost: { cloth: 6, "sky-iron": 3 }, reach: 70, text: "Foes go for this instead of me." },
  effigy: { name: "Effigy", from: "decoy", near: "relicTable", cost: { cloth: 8, hides: 3 }, reach: 70, text: "When foes break it, it bursts and lays my law all around." },
});
Object.assign(ITEM_REACHES, { cart: 8, sprinkler: 170, windbreak: 40, scarecrow: 70 });

const handyWet = (item, other) => gap(item, other) < CRAFTING.reachOf(item);
const HANDY_JETS = { hose: { long: 320, half: 0.16 }, waterCannon: { long: 360, half: 0.2 } };
Object.assign(BUILDING_BEAMS, HANDY_JETS);
const handyBehind = (angle, item, other) => gap(item, other) < item.r + other.r + ITEM_REACHES[item.kind] * item.scale && (gap(item, other) <= item.r || Math.abs(upgradeTurn(angleTo(item, other) - angle)) < Math.PI / 2);
const handyGusts = new WeakMap();
// A windbreak's lee is downwind of the last gust; before any gust has blown, only what touches it counts.
const handyLee = (item, other) => {
  const gust = handyGusts.get(item);
  return gust === undefined ? gap(item, other) < item.r + other.r + 8 : handyBehind(gust, item, other);
};
const handySail = (item, other) => (item.isCarried ? handyBehind(item.angle + Math.PI, item, other) : itemAround(item, other));
const handyInside = (item, other) => gap(item, other) < HANDY_HALL.r * item.scale;

Object.assign(ITEM_COVERS, {
  sprinkler: handyWet, rainPost: handyWet, stormPost: handyWet, hose: buildingInBeam, waterCannon: buildingInBeam,
  windbreak: handyLee, windWall: handyLee, hall: handyInside, sail: handySail, greatSail: handySail,
});

const handyMounts = (kind, at, near) => kind === "greatSail" && near.find((body) => ["raft", "cart"].includes(itemRoot(body.kind)) && !body.gone && gap(body, at) < body.r + HANDY_SAIL.mounts);
const handyIsSailed = (world, host) => host.sailedAt >= world.time - 0.1;
const handyQuick = (world, cart) => (THINGS[cart.kind].quick ?? 1) * (handyIsSailed(world, cart) ? HANDY_SAIL.quick : 1);

function handyLinks(world, train) {
  craftLoads(world, train);
  if (!upgradeIsNear(world, train) || train.ghost) return;
  const chain = [train], loose = world.bodies.filter((body) => body !== train && itemRoot(body.kind) === "cart" && body.kind !== "train" && !body.gone && !body.ghost && body.holder === train.holder);
  while (chain.length <= HANDY_LINK.most) {
    const last = chain.at(-1), next = nearestTo(last, loose.filter((cart) => !chain.includes(cart) && gap(cart, last) < cart.r + last.r + HANDY_LINK.near));
    if (!next) return;
    const rope = next.r + last.r + HANDY_LINK.rope;
    if (gap(next, last) > rope) {
      const angle = angleTo(last, next), x = last.x + Math.cos(angle) * rope, y = last.y + Math.sin(angle) * rope;
      if (!MAP.isWall(x, y)) Object.assign(next, { x, y, vx: 0, vy: 0, angle: angle + Math.PI });
    }
    chain.push(next);
  }
}

const HANDY_RIDE = { after: 0.6, rests: 0.25, climbs: 0.2, pace: 1.7, hops: 150 };

// Run it up to speed and I hop in; standing still a moment puts me out again.
function handyBoards(world, cart, hero, isMoving) {
  if (isMoving) Object.assign(cart, { ranAt: world.time, ranFrom: cart.ranFrom ?? world.time });
  else if (world.time - (cart.ranAt ?? -9) > HANDY_RIDE.rests) Object.assign(cart, { ranFrom: null, boarded: false });
  if (cart.boarded || cart.ranFrom == null || world.time - cart.ranFrom < HANDY_RIDE.after) return;
  Object.assign(cart, { boarded: true, boardedAt: world.time });
  hero.vz = HANDY_RIDE.hops;
}

const handyMovable = (body) => !body.gone && !body.ghost && !body.down && !body.made && !body.keeper && body.kind !== "shot";

function handyStorms(world, post, dt) {
  post.beat = (post.beat ?? 0) + dt;
  if (post.beat < HANDY_STORM.every) return;
  post.beat = 0;
  const reach = CRAFTING.reachOf(post);
  world.mark({ type: "pulse", x: post.x, y: post.y, r: reach, tone: "low", life: 0.6 });
  for (const body of world.bodies) if (handyMovable(body) && !body.rooted && gap(body, post) < reach) world.push(body, angleTo(post, body), HANDY_STORM.shove);
}

function handyBlasts(world, cannon, dt) {
  const angle = cannon.angle ?? 0;
  for (const body of world.bodies) {
    if (!handyMovable(body) || !(body.isHostile || body.kind === "boulder") || body.buried || !buildingInBeam(cannon, body)) continue;
    const far = (HANDY_CANNON.speed * dt) / Math.sqrt(Math.max(0.5, body.mass));
    const x = body.x + Math.cos(angle) * far, y = body.y + Math.sin(angle) * far;
    if (!MAP.isWall(x, y)) Object.assign(body, { x, y });
  }
}

function handySprinkles(world, post, dt) {
  const isJet = Boolean(HANDY_JETS[post.kind]);
  craftWaters(world, post, dt, isJet ? (crop) => buildingInBeam(post, crop) : undefined);
  if (post.ghost || !upgradeIsNear(world, post)) return;
  if (post.kind === "stormPost") handyStorms(world, post, dt);
  if (post.kind === "waterCannon") handyBlasts(world, post, dt);
}

function handyShelters(world, screen) {
  if (world.gust && world.time >= world.gust.from) handyGusts.set(screen, world.gust.angle);
  craftShelters(world, screen);
}

function handyHall(world, hall) {
  if (hall.ghost || !upgradeIsNear(world, hall)) return;
  const ring = HANDY_HALL.r * hall.scale, door = hall.angle ?? Math.PI / 2, isGusting = world.gust && world.time >= world.gust.from;
  for (const body of world.bodies) {
    if (body === hall || body.gone || body.ghost || body.rooted || body.made || body.kind === "shot" || body.z > 60) continue;
    const away = gap(body, hall), edge = body.r + HANDY_HALL.thick;
    if (isGusting && away < ring) (world.sheltered ??= []).push({ body, x: body.x, y: body.y, calm: 1 });
    if (Math.abs(away - ring) >= edge || Math.abs(upgradeTurn(angleTo(hall, body) - door)) < HANDY_HALL.door) continue;
    const to = away < ring ? ring - edge : ring + edge, angle = angleTo(hall, body);
    Object.assign(body, { x: hall.x + Math.cos(angle) * to, y: hall.y + Math.sin(angle) * to, vx: 0, vy: 0 });
  }
}

function handyMounted(world, sail) {
  if (!upgradeIsNear(world, sail)) return;
  const host = handyMounts(sail.kind, sail, world.bodies.filter((body) => body.holder === sail.holder));
  if (!host) return;
  host.sailedAt = world.time;
  Object.assign(sail, { x: host.x, y: host.y });
}

function handyWalks(world, figure, dt) {
  if (figure.toX === undefined) return;
  const far = gap(figure, { x: figure.toX, y: figure.toY }), step = Math.min(far, HANDY_WALK.speed * dt), angle = angleTo(figure, { x: figure.toX, y: figure.toY });
  const x = figure.x + Math.cos(angle) * step, y = figure.y + Math.sin(angle) * step;
  if (far < 2 || MAP.isWall(x, y) || MAP.isWater(x, y) || MAP.isHouse(x, y)) figure.toX = figure.toY = undefined;
  else Object.assign(figure, { x, y });
}

const handyShepherds = (world) => keysPairs(world.bodies.filter((body) => body.kind === "shepherd" && !body.gone), HANDY_WALK.herds);

function handyHerds(world, figure, dt) {
  craftScares(world, figure);
  if (!upgradeIsNear(world, figure)) return;
  const was = { x: figure.x, y: figure.y };
  handyWalks(world, figure, dt);
  if (figure.kind !== "shepherd" || (figure.x === was.x && figure.y === was.y)) return;
  const other = handyShepherds(world).get(figure);
  if (!other || (figure.id > other.id && other.toX !== undefined)) return;
  const wide = other.x - figure.x, deep = other.y - figure.y, long = wide * wide + deep * deep || 1, way = Math.atan2(figure.y - was.y, figure.x - was.x);
  for (const body of world.bodies) {
    if (!handyMovable(body) || !(body.isHostile || body.kind === "fish")) continue;
    const along = ((body.x - figure.x) * wide + (body.y - figure.y) * deep) / long;
    if (along < 0 || along > 1 || gap(body, { x: figure.x + wide * along, y: figure.y + deep * along }) > body.r + 14) continue;
    const x = body.x + Math.cos(way) * 16, y = body.y + Math.sin(way) * 16;
    if (!MAP.isWall(x, y)) Object.assign(body, { x, y });
  }
}

function handySends(world, hero, figure) {
  if (!upgradeOwns(figure, hero) || gap(hero, figure) < 1) return;
  const angle = angleTo(hero, figure), other = figure.kind === "shepherd" && handyShepherds(world).get(figure);
  for (const one of other ? [figure, other] : [figure]) {
    const to = ahead(one, angle, HANDY_WALK.far);
    Object.assign(one, { toX: to.x, toY: to.y });
  }
}

function handyBursts(world, effigy) {
  const law = itemLaw(effigy.make), reach = 160;
  if (!law) return;
  world.mark({ type: "pulse", x: effigy.x, y: effigy.y, r: reach, tone: law.end, life: 0.8 });
  for (const body of world.bodies)
    if (handyMovable(body) && !body.buried && gap(body, effigy) < reach + body.r)
      for (const one of itemLaws(effigy.make)) world.change(body, one.law, one.level * (itemLaws(effigy.make).filter(({ law }) => law === one.law).length), 10);
}

const handyCart = (more) => ({ ...THINGS.cart, ...more });
const handyPost = (more) => craftMade({ r: 14, step: handySprinkles, wake: THINGS.sprinkler.wake, ...more });
const handyFigure = (more) => craftMade({ r: 14, mass: 1.5, step: craftScares, ...more });
Object.assign(THINGS, {
  wagon: handyCart({ r: 32, hp: 60, holds: 72 }),
  train: handyCart({ r: 32, hp: 60, holds: 72, step: handyLinks }),
  barrow: handyCart({ r: 18, mass: 1, holds: 16, quick: 1.35 }),
  runner: handyCart({ r: 20, mass: 1, holds: 16, quick: 1.35 }),
  sprinkler: handyPost({}),
  rainPost: handyPost({}),
  stormPost: handyPost({ r: 16 }),
  hose: handyPost({ struck: buildingAims }),
  waterCannon: handyPost({ r: 20, mass: 3, struck: buildingAims }),
  windbreak: craftMade({ r: 26, hp: 45, step: handyShelters }),
  windWall: craftMade({ r: 44, hp: 90, mass: 6, step: handyShelters, wide: 3.4 }),
  hall: craftMade({ r: 20, hp: 90, mass: 6, soft: true, step: handyHall }),
  sail: craftMade({ r: 14, mass: 1.5, soft: true }),
  greatSail: craftMade({ r: 18, mass: 1.5, soft: true, step: handyMounted }),
  herder: handyFigure({ step: handyHerds, struck: handySends }),
  shepherd: handyFigure({ step: handyHerds, struck: handySends }),
  decoy: handyFigure({ hp: 90, lures: 420, breaks: true }),
  effigy: handyFigure({ hp: 90, lures: 420, breaks: true, broken: handyBursts }),
});
craftFree.add("hose").add("waterCannon");
for (const kind of ["sail", "greatSail"]) BUILDING_CARRIED.add(kind);

UPGRADE_STEPS.push((world, dt) => {
  const { gust } = world;
  for (const hero of world.players) {
    const carried = itemCarried(hero);
    if (!["sail", "greatSail"].includes(carried?.kind) || !gust || world.time < gust.from || !MAP.isRidge(hero.x, hero.y)) continue;
    const { x = 0, y = 0 } = hero.wish ?? {};
    if (x * Math.cos(gust.angle) + y * Math.sin(gust.angle) < 0.3) continue;
    const at = { x: hero.x + Math.cos(gust.angle) * HANDY_SAIL.gust * dt, y: hero.y + Math.sin(gust.angle) * HANDY_SAIL.gust * dt };
    if (!MAP.isWall(at.x, at.y)) Object.assign(hero, at);
  }
});
