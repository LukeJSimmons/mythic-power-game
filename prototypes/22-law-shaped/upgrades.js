// Upgraded campfires, traps and rafts are kinds of their own; the maker's law travels with the old item.
const UPGRADE_HELD = { lasts: 7, immune: 4 };
const UPGRADE_PULSE = { every: 4, shove: 260, hop: 170 };
const UPGRADE_CARRY = 20;
const UPGRADE_TOW = { slack: 22, rafting: 40, snaps: 600 };
const UPGRADE_WEIR = { pull: 70, opens: 0.6 };
const UPGRADE_WAKE = { apart: 30, wide: 30, settles: 0.8, jump: 430, again: 1.5 };
const UPGRADE_FERRY = { waits: 2, reach: 90, speed: 420, from: 400 };

const UPGRADES = {
  beacon: { name: "Beacon", from: "campfire", near: "kiln", cost: { brick: 8, "cloud-wool": 6 }, reach: 230, text: "I raise my fire high, and its law reaches a very wide ring." },
  forge: { name: "Forge", from: "campfire", near: "kiln", cost: { brick: 12, "cloud-wool": 3 }, reach: 60, strength: 2, text: "I close my fire in tight, and whatever stands close gets my law twice as hard." },
  greatBeacon: { name: "Great beacon", from: "beacon", near: "glassworks", cost: { brick: 10, "glow-shard": 6 }, reach: 340, text: "Its ring is vast, and friends carry my law with them for a while after leaving." },
  crucible: { name: "Crucible", from: "forge", near: "glassworks", cost: { brick: 10, "glow-shard": 8 }, reach: 75, strength: 2, text: "A forge that pulses, jolting everything in its ring." },
  net: { name: "Net", from: "fishtrap", near: "loom", cost: { cloth: 5, reeds: 8 }, reach: 75, text: "I walk into this to tow it behind me or my raft, and hit it to let go." },
  trawl: { name: "Trawl", from: "net", near: "anvil", cost: { cloth: 10, "sky-iron": 4 }, reach: 120, text: "A towed net with a far wider mouth that holds several at once." },
  weir: { name: "Weir", from: "fishtrap", near: "loom", cost: { planks: 6, reeds: 8 }, reach: 75, text: "Its two arms turn things aside and funnel them into its mouth." },
  greatWeir: { name: "Great weir", from: "weir", near: "anvil", cost: { planks: 12, "sky-iron": 4 }, reach: 100, text: "I hit this to swing its nearer arm round to where I stand, and it has room for a haul." },
  barge: { name: "Barge", from: "raft", near: "loom", cost: { planks: 10, cloth: 5 }, reach: 8, text: "Friends ride this with me, and it takes on logs and goods that I can hit it to collect." },
  ferry: { name: "Ferry", from: "barge", near: "anvil", cost: { planks: 10, "sky-iron": 6 }, reach: 8, text: "A barge that comes when anyone stands still at the water's edge." },
  skiff: { name: "Skiff", from: "raft", near: "loom", cost: { cloth: 8, reeds: 6 }, reach: 8, text: "Small and fast, leaving a wake that holds my law." },
  racer: { name: "Racer", from: "skiff", near: "anvil", cost: { cloth: 10, "sky-iron": 6 }, reach: 8, text: "Faster still, with a long wake I can jump by cutting across it." },
};
const UPGRADE_WEARS = { barge: 360, ferry: 480, skiff: 240, racer: 360 };

const UPGRADE_STEPS = [];
const itemRoot = (kind) => (Object.hasOwn(UPGRADES, kind) ? itemRoot(UPGRADES[kind].from) : kind);
const upgradeIsNear = (world, body) => world.players.some((hero) => gap(hero, body) < ITEM.near);
const upgradeTurn = (angle) => Math.atan2(Math.sin(angle), Math.cos(angle));
const upgradeOwns = (body, hero) => !itemIsAnothers(body, hero);
const upgradeHeld = (world, trap) => world.bodies.filter((body) => body.heldBy === trap.id && !body.gone);
const upgradeLoad = (body) => goodsKeys(body).reduce((sum, item) => sum + body[item], 0);

function upgradeHolds(world, trap) {
  for (const foe of upgradeHeld(world, trap)) {
    if (world.time >= foe.heldUntil) {
      Object.assign(foe, { heldBy: undefined, freeUntil: world.time + UPGRADE_HELD.immune });
      world.push(foe, world.random() * Math.PI * 2, 200);
      world.mark({ type: "word", body: foe, text: "Struggled free", high: false, life: 1.4 });
      continue;
    }
    foeCalm(foe);
    Object.assign(foe, { x: trap.x, y: trap.y, vx: 0, vy: 0, wish: { x: 0, y: 0 } });
  }
}

function upgradeCatches(world, trap) {
  if (trap.ghost) return;
  upgradeHolds(world, trap);
  const { mouth, slots } = THINGS[trap.kind], most = craftTrapHolds(trap);
  for (const body of world.bodies) {
    if (body.gone || body.ghost || body.z > 30 || body.r > mouth || gap(body, trap) > mouth + body.r * 0.5) continue;
    if (body.kind === "chunk" || body.kind === "log") {
      const item = body.kind === "log" ? "wood" : body.item, count = body.kind === "log" ? body.wood ?? LOG_WOOD : body.count ?? 1;
      if (!goodsIsKnown(item) || (body.age ?? 1) < CHUNK.waits || upgradeLoad(trap) + count > most) continue;
      body.gone = true;
      trap[item] = craftCount(trap, item) + count;
      world.mark({ type: "word", body: trap, text: `+${count} ${goodsWords(item)}`, high: true, life: 0.9 });
    } else if (body.isHostile && !(body.heldUntil > world.time) && !(body.freeUntil > world.time) && upgradeHeld(world, trap).length < slots) {
      Object.assign(body, { heldBy: trap.id, heldUntil: world.time + UPGRADE_HELD.lasts });
      world.mark({ type: "word", body, text: "Caught", high: true, life: 1.2 });
    }
  }
}

function upgradeTows(world, net) {
  if (net.towedBy === undefined) {
    if (net.untied && world.players.every((hero) => gap(hero, net) > hero.r + net.r + 8)) net.untied = false;
    return;
  }
  const hero = world.players.find((one) => one.id === net.towedBy && upgradeOwns(net, one));
  const away = hero ? gap(hero, net) : 0;
  if (!hero || hero.down || away > UPGRADE_TOW.snaps) return void (net.towedBy = undefined);
  const rope = hero.r + net.r + UPGRADE_TOW.slack + (hero.raftedAt >= world.time - 0.1 ? UPGRADE_TOW.rafting : 0);
  if (away <= rope) return;
  const angle = angleTo(hero, net), x = hero.x + Math.cos(angle) * rope, y = hero.y + Math.sin(angle) * rope;
  Object.assign(net, MAP.isWall(x, y) ? { x: hero.x, y: hero.y } : { x, y });
}

const weirAngles = (body) => [body.armA ?? (body.angle ?? 0) - UPGRADE_WEIR.opens, body.armB ?? (body.angle ?? 0) + UPGRADE_WEIR.opens];
function weirArms(body) {
  const { mouth, arm } = KINDS[body.kind], scale = body.scale || 1, long = arm * scale;
  const [first, second] = weirAngles(body), middle = Math.atan2(Math.sin(first) + Math.sin(second), Math.cos(first) + Math.cos(second));
  return [first, second].map((angle) => {
    const side = upgradeTurn(angle - middle) < 0 ? -1 : 1, out = middle + (side * Math.PI) / 2;
    const from = { x: body.x + Math.cos(out) * mouth * scale, y: body.y + Math.sin(out) * mouth * scale };
    return { angle, long, from, to: { x: from.x + Math.cos(angle) * long, y: from.y + Math.sin(angle) * long } };
  });
}

function weirWorks(world, weir, dt) {
  if (weir.ghost) return;
  const arms = weirArms(weir), middle = Math.atan2(Math.sin(arms[0].angle) + Math.sin(arms[1].angle), Math.cos(arms[0].angle) + Math.cos(arms[1].angle));
  const half = Math.abs(upgradeTurn(arms[1].angle - arms[0].angle)) / 2;
  for (const body of world.bodies) {
    if (body.gone || body.ghost || body.down || body.made || body.rooted || body.kind === "shot") continue;
    const away = gap(body, weir);
    if (body.z > 30 || body.heldUntil > world.time || away > arms[0].long + KINDS[weir.kind].mouth * 2 + body.r) continue;
    for (const { from, to } of arms) {
      const wide = to.x - from.x, deep = to.y - from.y, along = clamp(((body.x - from.x) * wide + (body.y - from.y) * deep) / (wide * wide + deep * deep || 1), 0, 1);
      const at = { x: from.x + wide * along, y: from.y + deep * along }, off = gap(body, at), room = body.r + 4;
      if (off >= room || !off) continue;
      Object.assign(body, { x: at.x + ((body.x - at.x) / off) * room, y: at.y + ((body.y - at.y) / off) * room });
    }
    if (body.kind === "hero" || away < 2 || away > arms[0].long || Math.abs(upgradeTurn(angleTo(weir, body) - middle)) > half) continue;
    const step = Math.min(away, UPGRADE_WEIR.pull * dt), angle = angleTo(body, weir);
    Object.assign(body, { x: body.x + Math.cos(angle) * step, y: body.y + Math.sin(angle) * step });
  }
}

function weirAims(world, hero, weir) {
  if (!upgradeOwns(weir, hero)) return;
  const want = angleTo(weir, hero), [first, second] = weirAngles(weir);
  const isFirst = Math.abs(upgradeTurn(want - first)) <= Math.abs(upgradeTurn(want - second));
  Object.assign(weir, { armA: isFirst ? want : first, armB: isFirst ? second : want });
}

function upgradePulses(world, fire, dt) {
  fire.beat = (fire.beat ?? 0) + dt;
  if (fire.beat < UPGRADE_PULSE.every) return;
  fire.beat = 0;
  const ring = fire.r + ITEM_REACHES[fire.kind] * fire.scale;
  world.mark({ type: "pulse", x: fire.x, y: fire.y, r: ring, tone: "power", life: 0.6 });
  for (const body of world.bodies) {
    if (body === fire || body.gone || body.ghost || body.made || body.rooted || body.kind === "shot" || body.down || gap(body, fire) > ring + body.r) continue;
    world.push(body, angleTo(fire, body), UPGRADE_PULSE.shove);
    if (body.z <= 0) body.vz = UPGRADE_PULSE.hop;
  }
}

function boatWakes(world, boat) {
  const { wakes } = THINGS[boat.kind];
  if (!wakes || boat.z > 0) return;
  const last = boat.wakeAt, far = last ? gap(last, boat) : 0;
  if (!last || far > 200) return void (boat.wakeAt = { x: boat.x, y: boat.y });
  if (far < UPGRADE_WAKE.apart) return;
  const [law, also] = itemLaws(boat.make);
  (world.wakes ??= []).push({ x: boat.x, y: boat.y, angle: angleTo(last, boat), born: world.time, until: world.time + wakes, law: law?.law, level: law?.level, ...(also && { also: { law: also.law, level: also.level } }), jumps: boat.kind === "racer" });
  world.mark({ type: "wake", x: Math.round(boat.x), y: Math.round(boat.y), angle: angleTo(last, boat), life: wakes });
  boat.wakeAt = { x: boat.x, y: boat.y };
}

const boatRiders = (world, boat) => world.players.filter((hero) => !hero.down && !hero.washing && hero.z < 40 && gap(hero, boat) < boat.r + 6);

function boatFlies(world, boat) {
  if (!boat.flying) return false;
  if (boat.z <= 0 && boat.vz <= 0) {
    boat.flying = null;
    return false;
  }
  for (const { hero, x, y } of boat.flying) if (!hero.down && !hero.gone) Object.assign(hero, { x: boat.x + x, y: boat.y + y, z: boat.z, vz: boat.vz, vx: 0, vy: 0, raftedAt: world.time });
  for (const { hero } of boat.flying) if (!hero.down && !hero.gone) craftSeats(world, hero, boat);
  return true;
}

function boatJumps(world, boat) {
  if (boat.z > 0 || world.time < (boat.jumpedAt ?? -9) + UPGRADE_WAKE.again || Math.hypot(boat.vx, boat.vy) < 100) return;
  const heading = Math.atan2(boat.vy, boat.vx);
  const crosses = (wake) => wake.jumps && world.time - wake.born > UPGRADE_WAKE.settles && gap(wake, boat) < UPGRADE_WAKE.wide && Math.abs(Math.sin(heading - wake.angle)) > 0.7;
  const riders = boatRiders(world, boat);
  if (!riders.length || !(world.wakes ?? []).some(crosses)) return;
  Object.assign(boat, { jumpedAt: world.time, vz: UPGRADE_WAKE.jump, flying: riders.map((hero) => ({ hero, x: hero.x - boat.x, y: hero.y - boat.y })) });
  for (const hero of riders) Object.assign(hero, { z: 1, vz: UPGRADE_WAKE.jump });
  boat.z = 1;
  world.mark({ type: "word", body: boat, text: "Over the wake!", high: true, life: 1.2 });
}

function bargeCarries(world, barge) {
  const was = barge.was;
  barge.was = { x: barge.x, y: barge.y };
  const dx = was ? barge.x - was.x : 0, dy = was ? barge.y - was.y : 0;
  if (barge.ghost) return;
  const room = THINGS[barge.kind].cargo;
  for (const body of world.bodies) {
    if (body.gone || body.ghost || body.made || body.rooted || body.kind === "hero" || body.kind === "shot" || body.z > 30 || gap(body, barge) > barge.r + body.r * 0.5) continue;
    if (body.kind === "chunk" || body.kind === "log") {
      const item = body.kind === "log" ? "wood" : body.item, count = body.kind === "log" ? body.wood ?? LOG_WOOD : body.count ?? 1;
      if (!goodsIsKnown(item) || (body.age ?? 1) < CHUNK.waits || upgradeLoad(barge) + count > room) continue;
      body.gone = true;
      barge[item] = craftCount(barge, item) + count;
      world.mark({ type: "word", body: barge, text: `+${count} ${goodsWords(item)} aboard`, high: true, life: 0.9 });
    } else if (Math.hypot(dx, dy) < 40) Object.assign(body, { x: body.x + dx, y: body.y + dy });
  }
}

function bargeUnloads(world, hero, barge) {
  if (!upgradeOwns(barge, hero) || gap(hero, barge) < barge.r + 6 || !upgradeLoad(barge)) return;
  for (const item of goodsKeys(barge)) {
    world.give(hero, item, barge[item], "from my barge");
    barge[item] = 0;
  }
}

function boatSails(world, boat, dt) {
  if (!upgradeIsNear(world, boat)) return;
  if (boat.coming) {
    const far = gap(boat, boat.coming), step = UPGRADE_FERRY.speed * dt, angle = angleTo(boat, boat.coming);
    if (far <= step) Object.assign(boat, { x: boat.coming.x, y: boat.coming.y, coming: null });
    else Object.assign(boat, { x: boat.x + Math.cos(angle) * step, y: boat.y + Math.sin(angle) * step, angle });
    Object.assign(boat, { vx: 0, vy: 0, wakeAt: null, was: null });
    return;
  }
  if (!boatFlies(world, boat)) {
    craftFloats(world, boat, dt);
    if (boat.gone) return;
    boatJumps(world, boat);
  }
  boatWakes(world, boat);
  if (THINGS[boat.kind].cargo) bargeCarries(world, boat);
}

function ferryLanding(hero) {
  for (let far = 30; far <= UPGRADE_FERRY.reach; far += 10)
    for (let i = 0; i < 8; i++) {
      const way = (i * Math.PI) / 4, at = (share) => ({ x: hero.x + Math.cos(way) * share, y: hero.y + Math.sin(way) * share });
      const near = at(far), out = at(Math.min(68, far + 30));
      if (MAP.isWater(near.x, near.y)) return { way, ...(far < 68 && MAP.isWater(out.x, out.y) ? out : near) };
    }
  return null;
}

function ferryComes(world, hero, { x, y, way }) {
  const isFree = (body) => body.kind === "ferry" && !body.gone && !body.coming && !world.players.some((one) => gap(one, body) < KINDS.ferry.r + 6);
  const owned = (one) => (one.holder === hero.seller ? 0 : 1), best = (list) => [...list].sort((a, b) => owned(a) - owned(b) || gap(a, hero) - gap(b, hero))[0];
  let ferry = best(world.bodies.filter(isFree));
  if (!ferry) {
    const asleep = [...(world.areas?.values() ?? [])].flatMap((area) => area.things.filter((thing) => thing.kind === "ferry").map((thing) => ({ area, thing, x: thing.x, y: thing.y, holder: thing.holder })));
    const found = best(asleep);
    if (!found) return false;
    found.area.things.splice(found.area.things.indexOf(found.thing), 1);
    Object.assign(found.thing, { x: x + Math.cos(way) * UPGRADE_FERRY.from, y: y + Math.sin(way) * UPGRADE_FERRY.from });
    world.wakeThing(found.thing, 0);
    ferry = world.bodies.at(-1);
  }
  ferry.coming = { x, y };
  world.mark({ type: "word", body: hero, text: "The ferry is coming", high: true, life: 2 });
  return true;
}

function ferryHails(world, hero, dt) {
  if (hero.down || hero.washing || hero.dashing || hero.wish?.x || hero.wish?.y) return void (hero.hail = 0);
  if (hero.hail < 0 || MAP.isWater(hero.x, hero.y) || world.bodies.some((body) => itemRoot(body.kind) === "raft" && !body.gone && gap(body, hero) < body.r + 40)) return;
  hero.hail = (hero.hail ?? 0) + dt;
  if (hero.hail < UPGRADE_FERRY.waits) return;
  const landing = ferryLanding(hero);
  hero.hail = landing && ferryComes(world, hero, landing) ? -1 : 0;
}

Object.assign(UPGRADES, {
  step(world, dt) {
    if (world.wakes) world.wakes = world.wakes.filter((wake) => wake.until > world.time);
    for (const hero of world.players) ferryHails(world, hero, dt);
    for (const step of UPGRADE_STEPS) step(world, dt);
  },
});
Object.defineProperty(UPGRADES, "step", { enumerable: false });

function upgradeRegister(table) {
  for (const [kind, one] of Object.entries(table)) {
    const { name, from, near, cost, reach, text } = one;
    UPGRADES[kind] = one;
    CRAFTS[kind] = { name, group: CRAFTS[itemRoot(kind)]?.group ?? CRAFTS[from].group, from, cost, near, makes: one.food ? { food: kind, ...(one.count && { count: one.count }) } : one.look ? { look: kind, slot: CRAFTS[from].makes.slot } : one.gear ? { gear: kind } : { thing: kind }, text };
    ITEM_REACHES[kind] = reach;
    WORKSHOPS[near].push(kind);
  }
}
upgradeRegister({ ...UPGRADES });
Object.assign(CRAFT_WEARS, UPGRADE_WEARS);

const upgradeFire = (kind) => craftMade({ soft: true, step: craftWarms, ...kind });
function upgradeTrap(kind, more) {
  return craftMade({
    mass: 1.5, soft: true, floats: true, ...kind,
    step(world, trap, dt) {
      craftFishes(trap, dt * trap.pace);
      if (!upgradeIsNear(world, trap)) return;
      more?.(world, trap, dt);
      craftNets(world, trap);
      upgradeCatches(world, trap);
    },
    wake: THINGS.fishtrap.wake,
    touched(world, trap, hero) {
      if (craftCount(trap, "fish")) craftEmpties(world, hero, trap);
      for (const item of goodsKeys(trap)) {
        world.give(hero, item, trap[item]);
        trap[item] = 0;
      }
      if (kind.tows && upgradeOwns(trap, hero) && trap.towedBy === undefined && !trap.untied) {
        trap.towedBy = hero.id;
        world.mark({ type: "word", body: trap, text: "In tow", high: true, life: 1.2 });
      }
    },
    struck(world, hero, trap) {
      if (kind.tows && trap.towedBy === hero.id) Object.assign(trap, { towedBy: undefined, untied: true });
      if (kind.aims) weirAims(world, hero, trap);
    },
  });
}
const upgradeBoat = (kind) => craftMade({ mass: 2, grip: 420, rooted: false, soft: true, carries: true, floats: true, step: boatSails, ...(kind.cargo && { struck: bargeUnloads }), ...kind });

Object.assign(THINGS, {
  campfire: upgradeFire({ r: 18 }),
  beacon: upgradeFire({ r: 20 }),
  greatBeacon: upgradeFire({ r: 24 }),
  forge: upgradeFire({ r: 24, hp: 45 }),
  crucible: upgradeFire({
    r: 26, hp: 45,
    step(world, fire, dt) {
      craftWarms(world, fire);
      if (upgradeIsNear(world, fire)) upgradePulses(world, fire, dt);
    },
  }),
  fishtrap: upgradeTrap({ r: 18, mouth: 16, slots: 1, holds: 6 }),
  net: upgradeTrap({ r: 20, mouth: 18, slots: 1, holds: 8, tows: true }, upgradeTows),
  trawl: upgradeTrap({ r: 34, mouth: 32, slots: 3, holds: 18, tows: true }, upgradeTows),
  weir: upgradeTrap({ r: 20, mouth: 18, slots: 1, holds: 12, arm: 90 }, weirWorks),
  greatWeir: upgradeTrap({ r: 28, mouth: 28, slots: 4, holds: 30, arm: 150, aims: true }, weirWorks),
  raft: upgradeBoat({ r: 40 }),
  barge: upgradeBoat({ r: 62, mass: 3, sails: 0.8, cargo: 48 }),
  ferry: upgradeBoat({ r: 66, mass: 3, sails: 0.9, cargo: 72 }),
  skiff: upgradeBoat({ r: 28, mass: 1.6, sails: 1.45, wakes: 3 }),
  racer: upgradeBoat({ r: 30, mass: 1.6, sails: 1.6, wakes: 14 }),
});
