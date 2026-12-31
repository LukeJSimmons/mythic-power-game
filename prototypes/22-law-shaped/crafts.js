const CRAFTS = {
  bench: { name: "Workbench", group: "build", cost: { wood: 6 }, makes: { thing: "bench" }, text: "I build this first, then better things beside it." },
  campfire: { name: "Campfire", group: "build", cost: { wood: 4, stone: 2 }, near: "bench", makes: { thing: "campfire" }, text: "I cook here, and sitting close by mends me when all is calm." },
  fence: { name: "Fence", group: "build", cost: { wood: 3 }, near: "bench", makes: { thing: "fence" }, text: "I keep hounds and rolling logs out with these. They join end to end." },
  planks: { name: "Plank bridge", group: "build", cost: { wood: 5 }, near: "bench", makes: { thing: "planks" }, text: "I lay this on water and walk across dry. Lengths join end to end." },
  lantern: { name: "Lantern", group: "build", cost: { wood: 2, stone: 2 }, near: "bench", makes: { thing: "lantern" }, text: "I leave this somewhere I want to find again, and it points me back from afar." },
  springboard: { name: "Springboard", group: "handy", cost: { wood: 5, cloth: 5 }, near: "loom", makes: { thing: "springboard" }, text: "I run over this to hop up a cliff, and the bouncier it is the higher I go." },
  ridgeBoots: { name: "Ridge boots", group: "handy", cost: { brick: 5, ore: 5 }, near: "kiln", makes: { gear: "ridgeBoots" }, text: "These hold me in the wind while I carry them." },
  seamLantern: { name: "Seam lantern", group: "handy", cost: { ore: 5, food: 5 }, near: "anvil", makes: { gear: "seamLantern" }, text: "This lights me through the crack while it burns." },
  wardPost: { name: "Ward post", group: "handy", cost: { ore: 5, wood: 5 }, near: "glassworks", makes: { thing: "wardPost" }, text: "I plant this and foes keep off while it burns down." },
  sawbench: { name: "Sawbench", group: "build", cost: { wood: 6, stone: 2 }, near: "bench", makes: { thing: "sawbench" }, text: "I saw wood into planks here, and build rafts." },
  loom: { name: "Loom", group: "build", cost: { wood: 8, reeds: 6 }, near: "bench", makes: { thing: "loom" }, text: "I weave wood fibre into cloth here, and build springboards." },
  kiln: { name: "Kiln", group: "build", cost: { stone: 10, "cloud-wool": 6 }, near: "bench", makes: { thing: "kiln" }, text: "I fire stone into brick here, and make ridge boots." },
  rack: { name: "Drying rack", group: "build", cost: { wood: 6 }, near: "bench", makes: { thing: "rack" }, text: "I dry fish and food here so they keep." },
  anvil: { name: "Anvil", group: "build", cost: { stone: 10, "sky-iron": 4 }, near: "bench", makes: { thing: "anvil" }, text: "I hammer out seam lanterns on this." },
  glassworks: { name: "Glassworks", group: "build", cost: { stone: 10, "glow-shard": 4 }, near: "bench", makes: { thing: "glassworks" }, text: "I make ward posts here." },
  relicTable: { name: "Relic table", group: "build", cost: { wood: 8, relics: 3 }, near: "bench", makes: { thing: "relicTable" }, text: "I lay relics out on this. I don't know what for yet." },
  sawPlanks: { name: "Planks", group: "refine", cost: { wood: 5 }, near: "sawbench", makes: { goods: "planks", count: 5 }, text: "I saw wood into planks." },
  weaveCloth: { name: "Cloth", group: "refine", cost: { wood: 5 }, near: "loom", makes: { goods: "cloth", count: 5 }, text: "I weave wood fibre into cloth." },
  fireBrick: { name: "Brick", group: "refine", cost: { stone: 5 }, near: "kiln", makes: { goods: "brick", count: 5 }, text: "I fire stone into brick." },
  dryFish: { name: "Dried fish", group: "refine", cost: { fish: 5 }, near: "rack", makes: { goods: "dried-fish", count: 5 }, text: "I dry fish so it keeps." },
  dryFood: { name: "Dried food", group: "refine", cost: { food: 5 }, near: "rack", makes: { goods: "dried-food", count: 5 }, text: "I dry food so it keeps." },
  cart: { name: "Cart", group: "handy", cost: { wood: 12, stone: 2 }, near: "bench", makes: { thing: "cart" }, text: "I push this into logs and stones to load it, then push it home to unload." },
  raft: { name: "Raft", group: "handy", cost: { planks: 5, wood: 5 }, near: "sawbench", makes: { thing: "raft" }, text: "I ride the river on this, faster than I can walk." },
  sprinkler: { name: "Sprinkler", group: "handy", cost: { wood: 4, stone: 6 }, near: "bench", makes: { thing: "sprinkler" }, text: "I water crops with this so they ripen sooner, and a bigger one reaches more." },
  fishtrap: { name: "Fish trap", group: "handy", cost: { wood: 6, food: 1 }, near: "bench", makes: { thing: "fishtrap" }, text: "I leave this in the river to fill. Fish I chase into it teach me too." },
  windbreak: { name: "Windbreak", group: "handy", cost: { wood: 6, stone: 4 }, near: "bench", makes: { thing: "windbreak" }, text: "I shelter behind this when the ridge blows, and a taller one shelters more." },
  scarecrow: { name: "Scarecrow", group: "handy", cost: { wood: 4, food: 3 }, near: "bench", makes: { thing: "scarecrow" }, text: "I drive fish away from this, into a trap if I can. A loud one draws foes too." },
  grilledFish: { name: "Grilled fish", group: "food", cost: { fish: 1 }, near: "campfire", makes: { food: "grilledFish" }, text: "I eat this to mend a little once the trouble stops." },
  stew: { name: "Valley stew", group: "food", cost: { fish: 1, food: 4 }, near: "campfire", makes: { food: "stew" }, text: "I eat this to mend a lot, slowly, once the trouble stops." },
  trailBread: { name: "Trail bread", group: "food", cost: { food: 4 }, near: "campfire", makes: { food: "trailBread" }, text: "I eat this to walk faster for two minutes, while nothing hostile is near." },
  trailMeal: { name: "Trail meal", group: "food", cost: { "dried-fish": 5, food: 5 }, near: "campfire", makes: { food: "trailMeal", count: 3 }, text: "I eat this and foes don't notice me for a minute." },
  strawHat: { name: "Straw hat", group: "looks", cost: { food: 15 }, near: "bench", makes: { look: "strawHat", slot: "head" }, text: "I keep the sun off." },
  flowerCrown: { name: "Flower crown", group: "looks", cost: { food: 40, wood: 5 }, near: "bench", makes: { look: "flowerCrown", slot: "head" }, text: "I wear what the meadow gives." },
  scarf: { name: "Red scarf", group: "looks", cost: { food: 60, fish: 12 }, near: "bench", makes: { look: "scarf", slot: "back" }, text: "I let this trail behind me when I run." },
  mossCloak: { name: "Moss cloak", group: "looks", cost: { food: 90, wood: 60 }, near: "bench", makes: { look: "mossCloak", slot: "cloak" }, text: "I dye my cloak the green of the wood." },
  emberCloak: { name: "Ember cloak", group: "looks", cost: { food: 90, ore: 20 }, near: "bench", makes: { look: "emberCloak", slot: "cloak" }, text: "I dye my cloak with ore from the ridge." },
};

const CRAFT = { reach: 170, spare: 15, near: 200, take: 110, most: 20, crowd: 600, crowded: 40, all: 400, start: 120, calm: 3, peace: 450, warmth: 4, looks: 480, joins: 40, slides: [0, 14, 28, 42, 56], shores: [0, 20, 40, 60, 80, 100], lights: 12 };
const CRAFT_MEALS = { trailMeal: { hides: 60 }, grilledFish: { mends: 25, pace: 5 }, stew: { mends: 60, pace: 4 }, trailBread: { strides: 120 } };
const CRAFT_STRIDE = 1.25;
const CRAFT_SPRING = { up: 360, across: 290, falls: 200, thud: 330 };
const CRAFT_CART = { holds: 24, floats: 22, speed: 300, scoops: 12, looks: 0.2, slips: 48, steers: 8, brakes: 0.35, least: 50 };
const CRAFT_RAFT = { speed: 340, least: 150, most: 480, steers: 6 };
const CRAFT_TRAP = { seconds: 40, holds: 6 };
const CRAFT_WATER = { each: 0.5, quickens: 1.5 };
const CRAFT_GOODS = ["wood", "food", "fish", "stone", "ore", "planks", "cloth", "brick", "dried-fish", "dried-food", "reeds", "pearls", "spring-stone", "cloud-wool", "cloud-hoist", "sky-iron", "wind-vane", "glow-shard", "glowstone", "hides", "relics", "young-creature"];
const GOODS_ABOUT = {
  wood: "From trees. Most building starts here.",
  food: "From crops. For cooking and things to wear.",
  fish: "From the river. Good to eat, or to dry.",
  stone: "From boulders. For sturdier building.",
  ore: "Found in some boulders. For gear that gets me further.",
  planks: "Sawn wood. A raft needs it.",
  cloth: "Woven wood. A springboard needs it.",
  brick: "Fired stone. Ridge boots need it.",
  "dried-fish": "Fish that keeps. Goes into trail meal.",
  "dried-food": "Food that keeps. I have no use for it yet.",
  reeds: "From Stillwater. I need them for a loom.",
  pearls: "These clear silt from a spring stone.",
  "spring-stone": "I can lay a channel with this to float goods along.",
  "cloud-wool": "From the High Shelf. For a kiln, or a hoist's rope.",
  "cloud-hoist": "I can set this on a cliff to lower loads.",
  "sky-iron": "From Gale Ridge. For an anvil, or a vane's blades.",
  "wind-vane": "Raised by my stations, it works them while I'm away.",
  "glow-shard": "From the Hollows. For glassworks, or brightening a glowstone.",
  glowstone: "Set down, it grows crops quickly.",
  hides: "From the Deep Wild. The young one needs them.",
  relics: "From old cairns in the Deep Wild. For a relic table.",
  "young-creature": "Once settled, it hauls loads home for me.",
};
const CRAFT_WEARS = { raft: 240, springboard: 40, ridgeBoots: 240, seamLantern: 240, wardPost: 180 };
const CRAFT_WORN = 0.75;
const CRAFT_WARD = { keeps: 240, wakes: 200 };
const craftJoined = new Set(["fence", "windbreak"]), craftFree = new Set(["cart", "raft", "planks"]);
const craftWatered = new WeakMap(), craftPushed = new WeakMap(), craftCounted = new WeakMap();
const craftSprung = new WeakSet();
const craftSenses = { world: null, time: -1, movers: [] };

const craftCount = (goods, item) => (goods && Object.hasOwn(goods, item) && Number.isFinite(goods[item]) ? Math.max(0, goods[item]) : 0);
const craftBulk = (body) => (body.r / THINGS[body.kind].r) * clamp(1 + body.tall * 0.3, 0.4, 2.5);
const craftHeft = (body) => body.mass / THINGS[body.kind].mass;
const craftSay = (world, hero, ok, why) => {
  if (why) world.mark({ type: "word", body: hero, text: why, high: ok, life: 1.6 });
  return { ok, why };
};

function craftMovers(world) {
  if (craftSenses.world === world && craftSenses.time === world.time) return craftSenses.movers;
  const movers = world.bodies.filter((body) => !body.rests && !body.gone && !body.ghost && !body.down && !body.rooted && !body.made && body.kind !== "shot");
  return Object.assign(craftSenses, { world, time: world.time, movers }).movers;
}

function craftWearsOut(world, body, much) {
  const before = body.wear ?? 0, most = CRAFT_WEARS[body.kind];
  body.wear = before + much;
  const say = (text) => world.mark({ type: "word", body, text, high: false, life: 2 });
  if (body.wear >= most) {
    body.gone = true;
    say(`The ${CRAFTS[body.kind].name.toLowerCase()} fell apart`);
  } else if (before < most * CRAFT_WORN && body.wear >= most * CRAFT_WORN) say(`The ${CRAFTS[body.kind].name.toLowerCase()} is wearing thin`);
}

function craftThrows(world, board) {
  if (board.z > 10) return;
  for (const body of craftMovers(world)) {
    if (body.z > 8 + (body.lift ?? 0) || body.vz > 0 || gap(body, board) > body.r + board.r) continue;
    const speed = Math.hypot(body.vx, body.vy);
    if (body.kind === "hero" ? !body.wish?.x && !body.wish?.y && !body.dashing : speed < 15) continue;
    body.vz = Math.min(700, (CRAFT_SPRING.up * Math.sqrt(Math.max(0.1, board.bounce) / 0.4)) / Math.max(1, body.mass) ** 0.3);
    if (body.kind === "hero" && speed > 1) {
      const share = Math.max(1, CRAFT_SPRING.across / speed);
      Object.assign(body, { vx: body.vx * share, vy: body.vy * share });
    }
    craftSprung.add(body);
    world.mark({ type: "pulse", x: board.x, y: board.y, r: board.r * 1.6, tone: "power" });
    if (body.kind === "hero") craftWearsOut(world, board, 1);
    if (board.gone) return;
  }
}

function craftRolls(world, cart) {
  const hero = craftPushed.get(cart);
  if (!hero) return;
  const wish = hero.wish ?? { x: 0, y: 0 }, size = Math.hypot(wish.x, wish.y), away = gap(hero, cart), side = angleTo(hero, cart);
  const isAhead = wish.x * Math.cos(side) + wish.y * Math.sin(side) > -0.3 * size;
  if (hero.gone || hero.down || hero.ghost || cart.ghost || hero.dashing || cart.z > 40 || !size || !isAhead || away > hero.r + cart.r + CRAFT_CART.slips) {
    craftPushed.delete(cart);
    if (!size) Object.assign(cart, { vx: cart.vx * CRAFT_CART.brakes, vy: cart.vy * CRAFT_CART.brakes });
    return;
  }
  const ahead = hero.r + cart.r + 1, most = Math.min(CRAFT_CART.speed, hero.walkSpeed * hero.walk * hero.pace * clamp(1.15 / Math.sqrt(craftHeft(cart)), 0.4, 1.3));
  const pace = Math.min(most, hero.walkSpeed * hero.walk * hero.pace) * (hero.wades ? WADE : 1);
  if (cart.pace < 1) Object.assign(hero, { cartedAt: world.time, cartSpeed: Math.max(CRAFT_CART.least, CRAFT_CART.speed * cart.pace) });
  const vx = wish.x * pace + (hero.x + (wish.x / size) * ahead - cart.x) * CRAFT_CART.steers, vy = wish.y * pace + (hero.y + (wish.y / size) * ahead - cart.y) * CRAFT_CART.steers;
  const share = Math.min(1, most / (Math.hypot(vx, vy) || 1)) / cart.pace;
  Object.assign(cart, { vx: vx * share, vy: vy * share, angle: Math.atan2(wish.y, wish.x) });
}

function craftLoads(world, cart) {
  craftRolls(world, cart);
  cart.z = Math.min(cart.z, CRAFT_CART.floats);
  const held = goodsKeys(cart).reduce((sum, item) => sum + cart[item], 0);
  if (held && MAP.isHome(cart.x, cart.y)) {
    const owner = cart.by && !cart.by.gone ? cart.by : world.hero;
    for (const item of goodsKeys(cart)) {
      goodsAdd((owner.stores ??= {}), item, cart[item]);
      RECIPES.note(world, owner, item, "brought home in a cart");
      cart[item] = 0;
    }
    if (cart.logged) thingPays(world, cart, "log", cart.logged / LOG_WOOD);
    cart.logged = 0;
    world.mark({ type: "pulse", x: cart.x, y: cart.y, r: 60, tone: "power" });
    world.mark({ type: "word", body: cart, text: `${held} goods brought home`, high: true, life: 1.4 });
    return;
  }
  let room = Math.round(CRAFT_CART.holds * craftBulk(cart) ** 1.5) - held;
  if (room <= 0 || cart.ghost || (world.time < (craftCounted.get(cart) ?? 0) && world.isResting(cart))) return;
  craftCounted.set(cart, world.time + CRAFT_CART.looks);
  for (const body of world.bodies) {
    if ((body.kind !== "log" && body.kind !== "chunk") || body.gone || body.ghost || Math.abs(body.z - cart.z) > 40 || gap(body, cart) > body.r + cart.r + CRAFT_CART.scoops) continue;
    const item = body.kind === "log" ? "wood" : body.item, count = body.kind === "log" ? body.wood ?? LOG_WOOD : body.count ?? 1;
    if (count > room || !goodsIsKnown(item) || (body.age ?? 1) < CHUNK.waits) continue;
    body.gone = true;
    cart[item] = craftCount(cart, item) + count;
    if (body.kind === "log") cart.logged = (cart.logged ?? 0) + count;
    room -= count;
    world.mark({ type: "word", body: cart, text: `+${count} ${goodsWords(item)}`, high: true, life: 0.9 });
  }
}

function craftFloats(world, raft, dt) {
  // A raft made ghostly by its own law still carries, or it could never be ridden.
  if (raft.ghost && !raft.make?.startsWith("solidity:low:")) return;
  const aboard = world.players.filter((hero) => !hero.down && hero.z < 40 && gap(hero, raft) < raft.r + 6);
  const rider = nearestTo(raft, aboard.filter(({ wish }) => wish?.x || wish?.y)) ?? nearestTo(raft, aboard);
  if (!rider) return;
  const { x = 0, y = 0 } = rider.wish ?? {}, isSteered = Boolean(x || y);
  if (!isSteered && gap(rider, raft) < 3) return;
  const speed = clamp(CRAFT_RAFT.speed / Math.sqrt(craftHeft(raft)), CRAFT_RAFT.least, CRAFT_RAFT.most), off = { x: (rider.x - raft.x) * CRAFT_RAFT.steers, y: (rider.y - raft.y) * CRAFT_RAFT.steers };
  const way = isSteered ? { x: rider.vx * rider.pace + off.x, y: rider.vy * rider.pace + off.y } : off, angle = Math.atan2(way.y, way.x), size = Math.hypot(way.x, way.y);
  if (!MAP.isWater(raft.x + Math.cos(angle) * 20, raft.y + Math.sin(angle) * 20)) return;
  const share = Math.min(1, (speed * 1.3) / (size || 1)) / raft.pace;
  Object.assign(raft, { vx: way.x * share, vy: way.y * share, ...(isSteered && { angle: Math.atan2(y, x) }) });
  if (!isSteered) return;
  craftWearsOut(world, raft, dt);
  Object.assign(rider, { raftedAt: world.time, raftSpeed: speed });
  for (const friend of aboard) if (friend !== rider && !friend.wish?.x && !friend.wish?.y) Object.assign(friend, { x: friend.x + way.x * share * raft.pace * dt, y: friend.y + way.y * share * raft.pace * dt });
}

function craftWaters(world, sprinkler, seconds) {
  sprinkler.wait = (sprinkler.wait ?? 0) + seconds;
  if (sprinkler.wait < CRAFT_WATER.each) return;
  const spent = sprinkler.wait, reach = CRAFTING.reachOf(sprinkler);
  sprinkler.wait = 0;
  let helped = false;
  for (const crop of world.bodies) {
    if (crop.kind !== "crop" || crop.gone || crop.ripe >= 1 || gap(crop, sprinkler) > reach) continue;
    const last = craftWatered.get(crop);
    if (last && last.by !== sprinkler && last.until > world.time) continue;
    craftWatered.set(crop, { by: sprinkler, until: world.time + CRAFT_WATER.each * 1.5 });
    cropRipens(crop, spent * crop.pace * CRAFT_WATER.quickens * sprinkler.pace);
    helped = true;
  }
  if (helped && Math.floor(world.time / 2) !== Math.floor((world.time - spent) / 2)) world.mark({ type: "pulse", x: sprinkler.x, y: sprinkler.y, r: reach, tone: "low", life: 0.7 });
}

const craftTrapHolds = (trap) => Math.max(1, Math.round(CRAFT_TRAP.holds * craftBulk(trap) ** 1.5));

function craftFishes(trap, seconds) {
  const most = craftTrapHolds(trap), held = craftCount(trap, "fish");
  if (held >= most || !MAP.isWater(trap.x, trap.y)) return;
  trap.grown = (trap.grown ?? 0) + (seconds * clamp(1 - trap.noise * 0.3, 0.3, 1.6)) / CRAFT_TRAP.seconds;
  const caught = Math.min(most - held, Math.floor(trap.grown));
  if (!caught) return;
  trap.grown = 0;
  trap.fish = held + caught;
}

function craftNets(world, trap) {
  if (craftCount(trap, "fish") >= craftTrapHolds(trap)) return;
  const fish = craftMovers(world).find((body) => body.kind === "fish" && body.z < 20 && gap(body, trap) < trap.r + body.r * 0.5);
  if (!fish) return;
  fish.gone = true;
  thingRegrows(world, fish);
  Object.assign(trap, { fish: craftCount(trap, "fish") + 1, netted: craftCount(trap, "netted") + 1 });
  world.mark({ type: "pulse", x: trap.x, y: trap.y, r: 30, tone: "power" });
}

function craftEmpties(world, hero, trap) {
  const { fish, netted } = trap;
  Object.assign(trap, { fish: 0, netted: 0 });
  world.give(hero, "fish", fish);
  if (netted) world.pay(hero, "fish", Math.min(fish, netted));
}

function craftShelters(world, screen) {
  const { gust } = world;
  if (!gust || world.time < gust.from || screen.ghost) return;
  const reach = CRAFTING.reachOf(screen), wide = screen.r * 2.2;
  for (const body of world.bodies) {
    if (body === screen || body.gone || body.rooted) continue;
    const x = body.x - screen.x, y = body.y - screen.y;
    const along = x * Math.cos(gust.angle) + y * Math.sin(gust.angle), across = Math.abs(y * Math.cos(gust.angle) - x * Math.sin(gust.angle));
    if (along < 0 || along > reach || across > wide) continue;
    (world.sheltered ??= []).push({ body, x: body.x, y: body.y, calm: 0.9 * (1 - (along / reach) ** 3) });
  }
}

function craftScares(world, figure) {
  if (figure.noise < -CHANGED || figure.ghost) return;
  const reach = CRAFTING.reachOf(figure);
  for (const fish of craftMovers(world)) {
    if (fish.kind !== "fish" || fish.flopping || gap(fish, figure) > reach) continue;
    const angle = angleTo(figure, fish);
    if (!MAP.isWater(fish.x + Math.cos(angle) * 32, fish.y + Math.sin(angle) * 32)) continue;
    Object.assign(fish, { facing: angle, wish: { x: Math.cos(angle), y: Math.sin(angle) } });
  }
}

function craftWarms(world, fire) {
  const reach = CRAFTING.reachOf(fire);
  for (const hero of world.players) if (!hero.down && hero.hp < hero.maxHp && gap(hero, fire) < reach) hero.warmed = world.time;
}

function craftWards(world, post, dt) {
  let isBurning = false;
  for (const foe of world.foes) {
    const away = gap(foe, post);
    if (!foe.isHostile || foe.gone || away > CRAFT_WARD.keeps + CRAFT_WARD.wakes) continue;
    isBurning = true;
    if (away >= CRAFT_WARD.keeps) continue;
    const angle = angleTo(post, foe);
    Object.assign(foe, { x: post.x + Math.cos(angle) * CRAFT_WARD.keeps, y: post.y + Math.sin(angle) * CRAFT_WARD.keeps, vx: 0, vy: 0 });
  }
  if (isBurning) craftWearsOut(world, post, dt);
}

const craftMade = (kind) => ({ hp: 30, mass: 3, grip: 900, rooted: true, made: true, walkSpeed: 0, ...kind });
Object.assign(THINGS, {
  bench: craftMade({ r: 24, hp: 45, workshop: true }),
  campfire: craftMade({ r: 18, soft: true, step: craftWarms }),
  fence: craftMade({ r: 22, hp: 20 }),
  planks: craftMade({ r: 110, hp: 40, mass: 4, soft: true, carries: true, floats: true }),
  lantern: craftMade({ r: 10, hp: 15, mass: 1.5 }),
  springboard: craftMade({ r: 22, soft: true, step: craftThrows }),
  cart: craftMade({
    r: 24, hp: 45, mass: 1.6, grip: 260, rooted: false, step: craftLoads,
    touched(world, cart, hero) {
      cart.by = hero;
      const angle = angleTo(hero, cart), wish = hero.wish ?? { x: 0, y: 0 };
      if (wish.x * Math.cos(angle) + wish.y * Math.sin(angle) > 0.3 && !cart.ghost && !hero.ghost && !hero.dashing) craftPushed.set(cart, hero);
    },
  }),
  raft: craftMade({ r: 40, mass: 2, grip: 420, rooted: false, soft: true, carries: true, floats: true, step: craftFloats }),
  sprinkler: craftMade({ r: 14, step: (world, body, dt) => craftWaters(world, body, dt), wake(world, body, seconds) { body.wait = (body.wait ?? 0) + Math.max(0, seconds); } }),
  fishtrap: craftMade({
    r: 18, mass: 1.5, soft: true, floats: true,
    step(world, trap, dt) {
      craftFishes(trap, dt * trap.pace);
      craftNets(world, trap);
    },
    wake(world, trap, seconds) { craftFishes(trap, thingSlept(world, trap, seconds)); },
    touched(world, trap, hero) {
      if (craftCount(trap, "fish")) craftEmpties(world, hero, trap);
    },
  }),
  wardPost: craftMade({ r: 14, mass: 1.5, step: craftWards }),
  windbreak: craftMade({ r: 26, hp: 45, step: craftShelters }),
  scarecrow: craftMade({ r: 14, mass: 1.5, step: craftScares }),
});

const craftNear = (world, hero) => world.bodies.filter((body) => !body.gone && !["chunk", "shot", "seed", "fish"].includes(body.kind) && gap(body, hero) < CRAFT.looks + body.r);

function craftCrowds(world, { x, y }) {
  const made = world.bodies.filter((body) => body.made && !body.gone);
  if (made.filter((body) => gap(body, { x, y }) < CRAFT.crowd).length >= CRAFT.crowded) return "There's enough built here already";
  let asleep = 0;
  for (const { things } of world.areas?.values() ?? []) for (const thing of things) if (THINGS[thing.kind]?.made) asleep++;
  return asleep + made.length >= CRAFT.all ? "The valley has enough built in it" : "";
}

function craftBlocked(kind, x, y, near) {
  const { r, floats = false, soft = false, carries = false } = THINGS[kind];
  const edges = [[0, 0], [r, 0], [-r, 0], [0, r], [0, -r]];
  if (x < r || y < r || x > MAP.width - r || y > MAP.height - r) return "That's past the edge of the valley";
  if (floats && !MAP.isWater(x, y)) return "This needs water";
  if (floats && !["raft", "fishtrap"].includes(kind) && edges.some(([dx, dy]) => MAP.isDeep(x + dx, y + dy))) return "The current is too strong here";
  for (const [dx, dy] of edges) {
    if (MAP.isWall(x + dx, y + dy)) return "The cliff is in the way";
    if (MAP.isHouse(x + dx, y + dy)) return "A house is in the way";
    if (!floats && MAP.isWater(x + dx, y + dy)) return "Not in the water";
    if (!floats && MAP.onBridge(x + dx, y + dy)) return "That would block the bridge";
  }
  if (PLACE.posts.some((post) => gap(post, { x, y }) < post.r + r)) return "A house is in the way";
  if (gap(MAP.start, { x, y }) < CRAFT.start + r) return "Too close to where people arrive";
  if (!soft && MAP.ramps.some((ramp) => gap(ramp, { x, y }) < ramp.r + r)) return "That would block the way up";
  for (const body of near) {
    if (body.kind === "hero" && soft) continue;
    const away = gap(body, { x, y }), isDeck = carries && KINDS[body.kind].carries, isJoined = craftJoined.has(kind) && craftJoined.has(body.kind);
    if (away < (isDeck ? Math.min(r, body.r) * 0.8 : isJoined ? (body.r + r) * 0.6 : body.r + r - 3)) return body.kind === "hero" ? "Someone is standing there" : "Something's in the way";
  }
  return "";
}

function craftJoins(kind, x, y, angle, near) {
  const { r } = THINGS[kind], isDeck = kind === "planks", eighth = Math.PI / 4;
  if (!isDeck && !craftJoined.has(kind)) return { x, y, angle };
  const long = isDeck ? 0.92 : 1, others = near.filter((body) => (isDeck ? body.kind === kind : craftJoined.has(body.kind)) && Number.isFinite(body.angle) && gap(body, { x, y }) < (body.r + r) * long + CRAFT.joins);
  let best = { x, y, angle }, least = isDeck ? CRAFT.joins * 2 : CRAFT.joins;
  for (const other of others) for (const end of [0, Math.PI]) for (const turn of isDeck ? [-1, 0, 1] : [-2, -1, 0, 1, 2]) {
    const out = other.angle + end, way = out + turn * eighth;
    const at = { x: other.x + (Math.cos(out) * other.r + Math.cos(way) * r) * long, y: other.y + (Math.sin(out) * other.r + Math.sin(way) * r) * long, angle: way };
    const off = gap(at, { x, y });
    if (off < least && !craftBlocked(kind, at.x, at.y, near)) [best, least] = [at, off];
  }
  return best;
}

function craftSettles(world, hero, kind, x, y, angle) {
  const near = craftNear(world, hero), joined = craftJoins(kind, x, y, angle, near), why = craftBlocked(kind, joined.x, joined.y, near) || craftCrowds(world, joined);
  if (!why || /enough/.test(why)) return { ...joined, why };
  for (const far of (THINGS[kind].floats ? CRAFT.shores : CRAFT.slides).slice(1)) {
    const free = Array.from({ length: 16 }, (_, i) => ahead({ x, y }, (i * Math.PI) / 8, far)).filter((at) => gap(at, hero) < CRAFT.reach + 5 && !craftBlocked(kind, at.x, at.y, near));
    if (free.length) return { ...nearestTo(hero, free), angle, why: "" };
  }
  return { x, y, angle, why };
}

const craftNearest = (world, hero, reach, isWanted) => nearestTo(hero, world.bodies.filter((body) => body.made && !body.gone && isWanted(body) && gap(body, hero) < reach(body)));

const craftSources = (world, hero) => [hero.pack, MAP.isHome(hero.x, hero.y) ? (hero.stores ??= {}) : {}];

const CRAFT_ACTS = {
  takeOut(world, hero, { id }) {
    if (!MAP.isHome(hero.x, hero.y)) return craftSay(world, hero, false, "My storage is at home");
    const count = goodsCount(hero.stores, id);
    if (!count) return craftSay(world, hero, false, "I haven't stored that");
    delete hero.stores[id];
    goodsAdd(hero.pack, id, count);
    return craftSay(world, hero, true, "Taken out");
  },

  store(world, hero, { id }) {
    if (!MAP.isHome(hero.x, hero.y)) return craftSay(world, hero, false, "I can only store things at home");
    const items = goodsKeys(hero.pack).filter((item) => id === null || item === id);
    if (!items.length) return craftSay(world, hero, false, "I'm not carrying that");
    for (const item of items) {
      goodsAdd((hero.stores ??= {}), item, hero.pack[item]);
      delete hero.pack[item];
    }
    return craftSay(world, hero, true, "Stored at home");
  },

  make(world, hero, { id, way }) {
    const { ok, why } = CRAFTING.check(world, hero, id);
    if (!ok) return craftSay(world, hero, false, why);
    const { cost, makes, name } = CRAFTS[id];
    for (const [item, count] of goodsPlan(craftSources(world, hero), cost).take) goodsSpend(craftSources(world, hero), item, count);
    if (makes.goods) {
      const station = CRAFTING.workshopFor(world, hero, CRAFTS[id].near);
      world.give(hero, makes.goods, makes.count, `at the ${CRAFTS[CRAFTS[id].near].name.toLowerCase()}`);
      stationPops(world, station, makes.goods, Object.keys(cost)[0]);
      channelFloats(world, hero, station);
      return craftSay(world, hero, true, `${name} made`);
    }
    if (makes.look) hero.looks = { ...hero.looks, owned: { ...hero.looks?.owned, [id]: true }, [makes.slot]: makes.look };
    const key = itemTakesLaw(id) && hero.power?.lawId ? itemKey(id, `${hero.power.lawId}:${way === "low" ? "low" : "high"}:${hero.seller ?? 0}`) : id;
    if (!makes.look) hero.kit = { ...hero.kit, [key]: craftCount(hero.kit, key) + (makes.count ?? 1) };
    world.mark({ type: "made", x: hero.x, y: hero.y, r: 40, life: 0.7 });
    return craftSay(world, hero, true, `${itemName(key)} made`);
  },

  hold(world, hero, { id }) {
    if (id !== null && !(typeof id === "string" && CRAFTING.knows(itemKind(id)) && CRAFTS[itemKind(id)].makes.thing)) return { ok: false, why: "That can't be placed" };
    const key = id === null ? null : itemHeld(hero.kit, id);
    if (key === undefined) return craftSay(world, hero, false, "I don't have one of those");
    hero.holding = key;
    if (!id) hero.placing = null;
    return { ok: true, why: "" };
  },

  place(world, hero, { x, y, angle = 0 }) {
    const id = hero.holding;
    if (!id || !CRAFTING.knows(itemKind(id)) || !CRAFTS[itemKind(id)].makes.thing || !craftCount(hero.kit, id)) return craftSay(world, hero, false, "I'm not holding anything to place");
    if (![x, y, angle].every(Number.isFinite)) return { ok: false, why: "That isn't a place" };
    if (gap(hero, { x, y }) > CRAFT.reach + CRAFT.spare) return craftSay(world, hero, false, "That's too far away");
    const kind = CRAFTS[itemKind(id)].makes.thing, make = itemMake(id), why = craftBlocked(kind, x, y, craftNear(world, hero)) || craftCrowds(world, { x, y });
    if (why) return craftSay(world, hero, false, why);
    craftUse(hero, id);
    if (!craftCount(hero.kit, id)) Object.assign(hero, { holding: null, placing: null });
    const [wear, ...rest] = [...(hero.worn?.[id] ?? [])].sort((a, b) => b - a);
    if (wear) hero.worn = { ...hero.worn, [id]: rest };
    const body = world.add(kind, x, y, { angle: Math.atan2(Math.sin(angle), Math.cos(angle)), ...(wear && { wear }), ...(OWNED.has(kind) && { owner: hero.seller }), ...(make && { make }), ...(itemTakesLaw(kind) && hero.seller !== undefined && { holder: hero.seller }) });
    world.mark({ type: "made", x, y, r: body.r * 1.5, life: 0.7 });
    return { ok: true, why: "" };
  },

  eat(world, hero, { id }) {
    if (!CRAFTING.knows(id) || !Object.hasOwn(CRAFT_MEALS, id)) return { ok: false, why: "I can't eat that" };
    if (!craftCount(hero.kit, id)) return craftSay(world, hero, false, "I don't have any");
    const { mends, pace, strides, hides } = CRAFT_MEALS[id];
    if (mends && hero.hp >= hero.maxHp) return craftSay(world, hero, false, "I'm not hurt");
    if (mends && hero.meal > 0) return craftSay(world, hero, false, "I'm still eating");
    if (strides && hero.strideUntil > world.time + strides / 2) return craftSay(world, hero, false, "I'm full of bread already");
    if (hides && hero.unseenUntil > world.time + hides / 2) return craftSay(world, hero, false, "I'm still unnoticed");
    craftUse(hero, id);
    if (hides) Object.assign(hero, { unseen: true, unseenUntil: world.time + hides });
    else if (mends) Object.assign(hero, { meal: mends, mealPace: pace });
    else hero.strideUntil = world.time + strides;
    return craftSay(world, hero, true, mends ? "That's better" : hides ? "Nobody will notice me" : "Ready for a long walk");
  },

  wear(world, hero, { id }) {
    if (!CRAFTING.knows(id) || !CRAFTS[id].makes.look) return { ok: false, why: "I can't wear that" };
    const { look, slot } = CRAFTS[id].makes, { owned } = hero.looks ?? {};
    if (!owned || !Object.hasOwn(owned, id)) return craftSay(world, hero, false, "I don't have that yet");
    hero.looks = { ...hero.looks, [slot]: hero.looks[slot] === look ? null : look };
    return { ok: true, why: "" };
  },

  take(world, hero) {
    const body = CRAFTING.nearby(world, hero);
    if (!body) return craftSay(world, hero, false, "Nothing here to pick up");
    if (world.bars(body, hero) || itemIsAnothers(body, hero)) return craftSay(world, hero, false, ownedRefusal(body));
    if (body.kind === "fishtrap" && catchIsFull(world, body)) {
      catchTaken(world, hero, body);
      return craftSay(world, hero, true, "Caught a spring stone");
    }
    if (itemCount(hero.kit, body.kind) >= CRAFT.most) return craftSay(world, hero, false, "I can't carry another");
    body.gone = true;
    const key = itemKey(body.kind, body.make);
    if (body.wear) hero.worn = { ...hero.worn, [key]: [...(hero.worn?.[key] ?? []), body.wear] };
    hero.kit = { ...hero.kit, [key]: craftCount(hero.kit, key) + 1 };
    if (craftCount(body, "netted")) craftEmpties(world, hero, body);
    let toTip = craftCount(body, "logged"), logged = 0;
    for (const item of goodsKeys(body)) {
      const wood = item === "wood" ? Math.min(toTip, body[item]) : 0;
      toTip -= wood;
      logged += wood;
      if (wood) craftTips(world, hero, body, wood);
      if (body[item] > wood) world.give(hero, item, body[item] - wood);
    }
    return craftSay(world, hero, true, `${itemName(key)} picked up${logged ? ", logs tipped out" : ""}`);
  },
};

function craftTips(world, hero, cart, wood) {
  for (let left = wood, i = 0; left > 0; left -= LOG_WOOD, i++) {
    const at = ahead(cart, i * 2.1, i ? 40 : 0), isClear = !MAP.isWall(at.x, at.y);
    world.add("log", isClear ? at.x : cart.x, isClear ? at.y : cart.y, { wood: Math.min(LOG_WOOD, left), by: hero });
  }
}

function craftUse(hero, id) {
  const left = craftCount(hero.kit, id) - 1;
  hero.kit = { ...hero.kit, [id]: left };
  if (left <= 0) delete hero.kit[id];
}

function craftTends(world, hero, dt) {
  if (hero.unseen && !(hero.unseenUntil > world.time)) hero.unseen = false;
  const isWarm = hero.warmed === world.time, isStriding = hero.strideUntil > world.time, isAfloat = hero.raftedAt === world.time, isCarting = hero.cartedAt === world.time;
  if (!isWarm && !isStriding && !isAfloat && !isCarting && !(hero.meal > 0)) {
    if (hero.strideUntil || hero.raftSpeed || hero.cartSpeed) Object.assign(hero, { walkSpeed: KINDS.hero.walkSpeed, strideUntil: 0, raftSpeed: 0, cartSpeed: 0 });
    return;
  }
  const isPeaceful = !world.bodies.some((body) => body.isHostile && !body.gone && gap(body, hero) < CRAFT.peace);
  const isCalm = !hero.down && isPeaceful && world.time - (hero.hurtAt ?? -99) > CRAFT.calm;
  if (!isAfloat) hero.raftSpeed = 0;
  hero.walkSpeed = hero.raftSpeed || KINDS.hero.walkSpeed * (isStriding && isPeaceful ? CRAFT_STRIDE : 1);
  if (isCarting) hero.walkSpeed = Math.min(hero.walkSpeed, hero.cartSpeed);
  else hero.cartSpeed = 0;
  if (!isCalm) return;
  const eaten = hero.meal > 0 ? Math.min(hero.meal, hero.mealPace * dt) : 0;
  if (eaten) hero.meal = hero.hp >= hero.maxHp ? 0 : hero.meal - eaten;
  hero.hp = Math.min(hero.maxHp, hero.hp + eaten + (isWarm ? CRAFT.warmth * dt : 0));
}

function craftLights(world) {
  if (world.time < (craftCounted.get(world) ?? 0)) return;
  craftCounted.set(world, world.time + 1);
  const lit = world.bodies.filter(({ kind, gone }) => kind === "lantern" && !gone);
  for (const { things } of world.areas?.values() ?? []) for (const thing of things) if (thing.kind === "lantern") lit.push(thing);
  for (const hero of world.players) hero.lights = [...lit].sort((a, b) => gap(a, hero) - gap(b, hero)).slice(0, CRAFT.lights).map(({ x, y }) => ({ x: Math.round(x), y: Math.round(y) }));
}

const CRAFTING = {
  knows: (id) => typeof id === "string" && Object.hasOwn(CRAFTS, id),

  reachOf(body) {
    const far = { campfire: 110, lantern: 170, sprinkler: 170, windbreak: 220, scarecrow: 190 }[body.kind] ?? 0;
    return far * craftBulk(body) * (body.kind === "scarecrow" ? 1 + Math.max(0, body.noise) : 1);
  },

  nearby(world, hero) {
    const score = (body) => Math.max(0, gap(body, hero) - body.r - hero.r) + (1 - Math.cos(angleTo(hero, body) - hero.facing)) * 25 + (world.bars(body, hero) || itemIsAnothers(body, hero) ? CRAFT.reach * 2 : 0);
    let best = null;
    for (const body of world.bodies) if (body.made && !body.gone && CRAFTS[body.kind] && gap(body, hero) < CRAFT.take + body.r && (!best || score(body) < score(best))) best = body;
    return best;
  },

  workshopFor(world, hero, near) {
    return craftNearest(world, hero, (body) => CRAFT.near * Math.max(0.6, craftBulk(body)), (body) => body.kind === near);
  },

  isBeside(world, hero, near) {
    return Boolean(CRAFTING.workshopFor(world, hero, near));
  },

  check(world, hero, id) {
    if (!CRAFTING.knows(id) || !RECIPES.knows(hero, id)) return { ok: false, why: "I don't know how to make that", lacks: {} };
    const { cost, near, makes } = CRAFTS[id], { lacks } = goodsPlan(craftSources(world, hero), cost);
    const isShort = Object.keys(lacks).length > 0;
    const why = hero.down ? "Not while I'm down"
      : makes.look && Object.hasOwn(hero.looks?.owned ?? {}, id) ? "I have one already"
      : itemCount(hero.kit, id) >= CRAFT.most ? "I can't carry another"
      : isShort ? `I need ${Object.entries(lacks).map(([item, count]) => `${count} more ${goodsWords(item)}`).join(" and ")}`
      : near && !CRAFTING.isBeside(world, hero, near) ? `I need ${near === "anvil" ? "an" : "a"} ${CRAFTS[near].name.toLowerCase()} close by` : "";
    return { ok: !why, why, lacks };
  },

  spot(world, hero, input) {
    const id = hero.holding;
    if (!id || !CRAFTING.knows(itemKind(id)) || !CRAFTS[itemKind(id)].makes.thing || !craftCount(hero.kit, id)) return null;
    const kind = CRAFTS[itemKind(id)].makes.thing, aim = Number.isFinite(input?.aim) ? input.aim : hero.facing;
    const away = clamp(Number.isFinite(input?.distance) ? input.distance : 80, THINGS[kind].soft ? 0 : hero.r + THINGS[kind].r + 2, CRAFT.reach);
    const x = hero.x + Math.cos(aim) * away, y = hero.y + Math.sin(aim) * away;
    const eighth = Math.PI / 4, angle = craftFree.has(kind) ? aim : Math.round((aim + (craftJoined.has(kind) ? Math.PI / 2 : 0)) / eighth) * eighth;
    const spot = craftSettles(world, hero, kind, x, y, angle);
    return { id, kind, ...spot, ok: !spot.why };
  },

  act(world, hero, action) {
    if (!action || typeof action !== "object" || !Object.hasOwn(action, "do") || typeof action.do !== "string" || !(Object.hasOwn(CRAFT_ACTS, action.do) || TRADING.knows(action.do) || Object.hasOwn(CHANNEL_ACTS, action.do))) return { ok: false, why: "I can't do that" };
    if (!hero || hero.gone || hero.down) return { ok: false, why: "Not while I'm down" };
    if (Object.hasOwn(CHANNEL_ACTS, action.do)) return CHANNEL_ACTS[action.do](world, hero);
    if (TRADING.knows(action.do)) return TRADING.act(world, hero, action);
    const own = (key, otherwise) => (Object.hasOwn(action, key) ? action[key] : otherwise);
    return CRAFT_ACTS[action.do](world, hero, { id: own("id", null), way: own("way"), x: own("x"), y: own("y"), angle: own("angle", 0) });
  },

  step(world, dt) {
    for (const { body, x, y, calm } of world.sheltered ?? []) if (!body.gone && gap(body, { x, y }) < 40) Object.assign(body, { x: body.x + (x - body.x) * calm, y: body.y + (y - body.y) * calm });
    world.sheltered = [];
    for (const body of world.bodies) {
      if (!craftSprung.has(body)) continue;
      if (body.z <= 0 && body.vz <= 0) craftSprung.delete(body);
      else body.vz = Math.max(body.vz, -Math.min(CRAFT_SPRING.falls, CRAFT_SPRING.thud / body.mass));
    }
    for (const hero of world.players) craftTends(world, hero, dt);
    craftLights(world);
  },
};
