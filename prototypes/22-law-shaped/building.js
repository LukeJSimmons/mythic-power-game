// Upgraded fences, plank bridges and lanterns; upgrades.js registers them.
const BUILDING_FAR = new Set(["lighthouse", "star"]);
const BUILDING_CARRIED = new Set(["handLantern", "spotlight"]);
const BUILDING_BEAMS = { spotlight: { long: 420, half: 0.17 } };
const BUILDING_GATE = { opens: 90 };
const BUILDING_SLUICE = ["friends", "goods", "foes", "water"];
const BUILDING_CLIMB = { up: 44, takes: 0.4, edge: 6 };
const BUILDING_TALL = 100;
const BUILDING_SWING = { takes: 0.6, again: 3, shove: 520, hop: 220 };
const BUILDING_PAVED = 1.3;

upgradeRegister({
  palisade: { name: "Palisade", from: "fence", near: "loom", cost: { planks: 8, reeds: 4 }, reach: 8, text: "Longer, taller pieces that nothing hops over, with my law for whatever touches them." },
  rampart: { name: "Rampart", from: "palisade", near: "anvil", cost: { planks: 6, "sky-iron": 3 }, reach: 8, text: "A wall I climb by walking into it, and then walk along the top of." },
  gate: { name: "Gate", from: "fence", near: "loom", cost: { cloth: 4, reeds: 6 }, reach: 8, text: "It opens for me and my friends and stays shut to everything else." },
  sluice: { name: "Sluice", from: "gate", near: "anvil", cost: { planks: 4, "sky-iron": 4 }, reach: 8, text: "I hit this to choose what passes: friends, goods, foes or water." },
  causeway: { name: "Causeway", from: "planks", near: "anvil", cost: { planks: 10, "sky-iron": 3 }, reach: 0, text: "A wide paved crossing where carts roll faster." },
  span: { name: "Span", from: "causeway", near: "relicTable", cost: { planks: 12, relics: 3 }, reach: 0, text: "I lay this across a cliff as well as water, and walk over." },
  drawbridge: { name: "Drawbridge", from: "planks", near: "anvil", cost: { planks: 8, "sky-iron": 4 }, reach: 0, text: "I hit this from the bank to lift it or drop it." },
  turningBridge: { name: "Turning bridge", from: "drawbridge", near: "relicTable", cost: { planks: 10, hides: 3 }, reach: 0, text: "I hit this from the bank and it swings, flinging whatever is aboard." },
  lighthouse: { name: "Lighthouse", from: "lantern", near: "kiln", cost: { brick: 8, "cloud-wool": 4 }, reach: 130, text: "Seen from anywhere in the valley, so it always points me back." },
  star: { name: "Star", from: "lighthouse", near: "glassworks", cost: { brick: 8, "glow-shard": 6 }, reach: 300, text: "Seen from anywhere, and it lights a very wide area with my law." },
  handLantern: { name: "Hand lantern", from: "lantern", near: "kiln", cost: { brick: 3, "cloud-wool": 5 }, reach: 90, text: "I carry this alight and its ring of my law moves with me, or I set it down." },
  spotlight: { name: "Spotlight", from: "handLantern", near: "glassworks", cost: { brick: 4, "glow-shard": 5 }, reach: 8, text: "A narrow beam that lays my law far off wherever I aim it." },
});

function itemCarried(hero) {
  const key = hero.carried;
  if (!key || hero.down || hero.gone || !craftCount(hero.kit, key)) return null;
  const aim = Number.isFinite(hero.input?.aim) ? hero.input.aim : hero.beam ?? hero.facing;
  return { kind: itemKind(key), make: itemMake(key), x: hero.x, y: hero.y, r: hero.r, scale: 1, angle: aim, isCarried: true };
}

function buildingInBeam(light, other) {
  const away = gap(light, other), beam = BUILDING_BEAMS[light.kind];
  if (away <= light.r || away > beam.long * light.scale + other.r) return false;
  return Math.abs(upgradeTurn(angleTo(light, other) - light.angle)) <= beam.half + Math.atan2(other.r, away);
}

const buildingDeck = ITEM_COVERS.planks;
Object.assign(ITEM_COVERS, { causeway: buildingDeck, span: buildingDeck, drawbridge: buildingDeck, turningBridge: buildingDeck, spotlight: buildingInBeam });

const buildingLoose = (body) => !body.gone && !body.ghost && !body.keeper && !body.rooted && body.kind !== "shot" && (!body.made || itemRoot(body.kind) === "raft");

function buildingStops(body, wall) {
  const away = gap(wall, body), room = wall.r + body.r;
  if (away >= room) return;
  const angle = away > 0.1 ? angleTo(wall, body) : body.facing + Math.PI;
  Object.assign(body, { x: wall.x + Math.cos(angle) * room, y: wall.y + Math.sin(angle) * room });
  const into = body.vx * Math.cos(angle) + body.vy * Math.sin(angle);
  if (into < 0) Object.assign(body, { vx: body.vx - into * Math.cos(angle), vy: body.vy - into * Math.sin(angle) });
}

function buildingTallStops(world, wall) {
  if (wall.ghost || !upgradeIsNear(world, wall)) return;
  for (const body of world.bodies) if (buildingLoose(body) && !body.onTop && body.z - wall.z > 40 && body.z < BUILDING_TALL) buildingStops(body, wall);
}

function buildingSortOf(body) {
  if (body.kind === "hero") return "friends";
  if (body.isHostile) return "foes";
  if (body.kind === "chunk" || body.kind === "log") return "goods";
  if (body.kind === "fish" || body.kind === "shell" || itemRoot(body.kind) === "raft") return "water";
  return "";
}

function buildingPasses(gate, body) {
  if (gate.kind === "gate") return body.kind === "hero";
  if (body.kind === "hero" && gate.holder !== undefined && body.seller === gate.holder) return true;
  return buildingSortOf(body) === (gate.passes ?? "friends");
}

function buildingGates(world, gate) {
  if (gate.ghost || !upgradeIsNear(world, gate)) return;
  for (const body of world.bodies) if (body !== gate && buildingLoose(body) && body.z < 40 && !buildingPasses(gate, body)) buildingStops(body, gate);
}

function buildingChooses(world, hero, sluice) {
  if (!upgradeOwns(sluice, hero)) return;
  sluice.passes = BUILDING_SLUICE[(BUILDING_SLUICE.indexOf(sluice.passes ?? "friends") + 1) % BUILDING_SLUICE.length];
  world.mark({ type: "word", body: sluice, text: `Passes: ${sluice.passes}`, high: true, life: 1.6 });
}

function buildingClimbs(world, dt) {
  const walls = world.bodies.filter((body) => body.kind === "rampart" && !body.gone && !body.ghost);
  for (const hero of world.players) {
    if (hero.onTop) {
      if (!hero.down && walls.some((wall) => gap(hero, wall) < wall.r + BUILDING_CLIMB.edge)) Object.assign(hero, { z: BUILDING_CLIMB.up, vz: 0 });
      else hero.onTop = false;
      continue;
    }
    const { x = 0, y = 0 } = hero.wish ?? {};
    const wall = !hero.down && hero.z < 6 && walls.find((one) => gap(hero, one) < one.r + hero.r + 3 && x * Math.cos(angleTo(hero, one)) + y * Math.sin(angleTo(hero, one)) > 0.5);
    hero.climbing = wall ? (hero.climbing ?? 0) + dt : 0;
    if (hero.climbing < BUILDING_CLIMB.takes) continue;
    const angle = angleTo(wall, hero), far = Math.min(gap(wall, hero), wall.r);
    Object.assign(hero, { onTop: true, climbing: 0, x: wall.x + Math.cos(angle) * far, y: wall.y + Math.sin(angle) * far, z: BUILDING_CLIMB.up, vz: 0 });
  }
}

const buildingAboard = (bridge, body) => body.z < 40 && gap(bridge, body) < bridge.r;
const buildingOn = (world, kind, at) => world.bodies.some((body) => body.kind === kind && !body.gone && gap(body, at) < body.r);
const buildingCartPace = (world, cart) => (buildingOn(world, "causeway", cart) ? BUILDING_PAVED : 1);

const buildingSpanLists = new WeakMap();
function buildingSpans(world, body, from) {
  let list = buildingSpanLists.get(world);
  if (!list || list.time !== world.time) buildingSpanLists.set(world, (list = { time: world.time, spans: world.bodies.filter((one) => one.kind === "span" && !one.gone) }));
  if (!list.spans.length || body.made) return false;
  const isOn = (at) => list.spans.some((span) => gap(span, at) < span.r);
  if (isOn(body)) return true;
  if (!isOn(from) || !MAP.isWall(body.x, body.y) || !MAP.isWall(from.x, from.y)) return false;
  Object.assign(body, from);
  return true;
}

function buildingLifts(world, hero, bridge) {
  if (buildingAboard(bridge, hero)) return;
  bridge.raised = !bridge.raised;
  world.mark({ type: "word", body: bridge, text: bridge.raised ? "Lifted" : "Dropped", high: bridge.raised, life: 1.2 });
}

function buildingSwings(world, hero, bridge) {
  if (buildingAboard(bridge, hero) || world.time < (bridge.swungAt ?? -9) + BUILDING_SWING.again) return;
  Object.assign(bridge, { swungAt: world.time, angle: upgradeTurn((bridge.angle ?? 0) + Math.PI / 2) });
  world.mark({ type: "pulse", x: bridge.x, y: bridge.y, r: bridge.r, tone: "shock" });
  for (const body of world.bodies) {
    if (body === bridge || !buildingLoose(body) || body.down || !buildingAboard(bridge, body)) continue;
    world.push(body, angleTo(bridge, body) + Math.PI / 2, BUILDING_SWING.shove);
    body.vz = BUILDING_SWING.hop;
    body.z = Math.max(body.z, 1);
  }
}

function buildingPaves(world, causeway) {
  for (const body of world.bodies) if (itemRoot(body.kind) === "cart" && gap(causeway, body) < causeway.r) body.wades = false;
}

function buildingAims(world, hero, light) {
  if (!upgradeOwns(light, hero) || gap(hero, light) < 1) return;
  light.angle = angleTo(hero, light);
}

const buildingLamp = (kind) => craftMade({ mass: 1.5, ...kind });
const buildingBridge = (kind) => craftMade({ hp: 40, mass: 4, soft: true, carries: true, floats: true, ...kind });
Object.assign(THINGS, {
  palisade: craftMade({ r: 34, hp: 45, step: buildingTallStops }),
  rampart: craftMade({ r: 34, hp: 90, mass: 6, step: buildingTallStops }),
  gate: craftMade({ r: 26, hp: 30, soft: true, step: buildingGates }),
  sluice: craftMade({ r: 26, hp: 45, soft: true, wet: true, step: buildingGates, struck: buildingChooses }),
  causeway: buildingBridge({ r: 150, step: buildingPaves }),
  span: buildingBridge({ r: 130, cliffs: true }),
  drawbridge: buildingBridge({ r: 110, struck: buildingLifts }),
  turningBridge: buildingBridge({ r: 110, struck: buildingSwings }),
  lighthouse: buildingLamp({ r: 16, hp: 45 }),
  star: buildingLamp({ r: 18, hp: 45 }),
  handLantern: buildingLamp({ r: 9, hp: 15 }),
  spotlight: buildingLamp({ r: 14, hp: 30, struck: buildingAims }),
});

UPGRADE_STEPS.push((world, dt) => {
  buildingClimbs(world, dt);
  for (const hero of world.players) {
    const light = itemCarried(hero);
    if (light?.kind === "spotlight") hero.beam = light.angle;
  }
});
