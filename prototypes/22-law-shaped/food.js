// Food carries its maker's law to whoever eats it, and the upgraded dishes.
const FOOD = { law: 30, long: 180, short: 15, beside: 200, covers: 150, crumbs: 40, trail: 60, road: 1.5, taken: 20, forever: 1e9 };
const FOOD_THROWN = {
  thrownBait: { far: 220, lasts: 20, eats: 6, fish: 200, once: true },
  chumCloud: { far: 220, lasts: 20, eats: 90, fish: 420 },
  scentPile: { far: 0, lasts: 25, eats: 40, fish: 0 },
  banquetPile: { far: 0, lasts: 25, eats: 50, fish: 0, holds: 6 },
};

upgradeRegister({
  fishSkewers: { name: "Fish skewers", from: "grilledFish", near: "loom", food: true, count: 3, cost: { fish: 3, reeds: 3 }, reach: 0, text: "Three servings. When I eat one, I hand one to each friend beside me, and they choose whether to eat." },
  fishFry: { name: "Fish fry", from: "fishSkewers", near: "glassworks", food: true, count: 3, cost: { fish: 5, "glow-shard": 2 }, reach: 0, text: "Eaten by a fire, it mends everyone there." },
  baitFish: { name: "Bait fish", from: "grilledFish", near: "loom", food: true, count: 3, cost: { fish: 2, reeds: 3 }, reach: 0, text: "I throw it from my bag, and what eats it takes my law." },
  chum: { name: "Chum", from: "baitFish", near: "glassworks", food: true, count: 2, cost: { fish: 6, "glow-shard": 2 }, reach: 0, text: "I throw a cloud that draws many." },
  cauldron: { name: "Cauldron", from: "stew", near: "kiln", food: true, count: 4, cost: { fish: 3, food: 8, brick: 2 }, reach: 0, text: "Four bowls. When I eat one, I hand one to each friend beside me, and they choose whether to eat." },
  feast: { name: "Feast", from: "cauldron", near: "glassworks", food: true, count: 4, cost: { fish: 5, food: 12, "glow-shard": 3 }, reach: 0, text: "Bowls to share, and the law lasts far longer." },
  richStew: { name: "Rich stew", from: "stew", near: "kiln", food: true, cost: { food: 6, "cloud-wool": 2 }, reach: 0, text: "My law comes on twice as strong, for a short while." },
  heartyStew: { name: "Hearty stew", from: "richStew", near: "glassworks", food: true, cost: { food: 8, "glow-shard": 3 }, reach: 0, text: "It also gets me up once if I fall." },
  loaf: { name: "Loaf", from: "trailBread", near: "kiln", food: true, cost: { food: 8, "cloud-wool": 2 }, reach: 0, text: "I walk faster for much longer." },
  journeyBread: { name: "Journey bread", from: "loaf", near: "glassworks", food: true, cost: { food: 10, "glow-shard": 3 }, reach: 0, text: "I walk faster until I'm hurt." },
  crumbs: { name: "Crumbs", from: "trailBread", near: "kiln", food: true, cost: { food: 6, "cloud-wool": 2 }, reach: 0, text: "For a minute I leave a trail that holds my law." },
  crumbRoad: { name: "Crumb road", from: "crumbs", near: "glassworks", food: true, cost: { food: 8, "glow-shard": 3 }, reach: 0, text: "My trail stays longer, and friends walk fast along it." },
  packMeal: { name: "Pack meal", from: "trailMeal", near: "glassworks", food: true, cost: { "dried-food": 5, "glow-shard": 2 }, reach: 0, text: "Foes don't notice me, or the friends beside me." },
  caravanMeal: { name: "Caravan meal", from: "packMeal", near: "relicTable", food: true, cost: { "dried-food": 8, hides: 2 }, reach: 0, text: "It covers carts, rafts and the young one too." },
  scentMeal: { name: "Scent meal", from: "trailMeal", near: "glassworks", food: true, cost: { "dried-fish": 5, "glow-shard": 2 }, reach: 0, text: "I drop it at my feet and foes go to it instead." },
  banquetBait: { name: "Banquet bait", from: "scentMeal", near: "relicTable", food: true, cost: { "dried-fish": 8, relics: 2 }, reach: 0, text: "I drop it, and it holds the foes it draws." },
});
Object.assign(ITEM_REACHES, { grilledFish: 0, stew: 0, trailBread: 0, trailMeal: 0 });

const foodMeal = (kind, more) => (CRAFT_MEALS[kind] = { ...CRAFT_MEALS[itemRoot(kind)], ...more });
foodMeal("fishSkewers", { shares: true });
foodMeal("fishFry", { fries: true });
foodMeal("baitFish", { thrown: "thrownBait" });
foodMeal("chum", { thrown: "chumCloud" });
foodMeal("cauldron", { shares: true });
foodMeal("feast", { shares: true, lasts: FOOD.long });
foodMeal("richStew", { lasts: FOOD.short, strength: 2 });
foodMeal("heartyStew", { lasts: FOOD.short, strength: 2, hearty: true });
foodMeal("loaf", { strides: 600 });
foodMeal("journeyBread", { strides: FOOD.forever });
foodMeal("crumbs", { trail: 15 });
foodMeal("crumbRoad", { trail: 40, road: true });
foodMeal("packMeal", { covers: ["hero"] });
foodMeal("caravanMeal", { covers: ["hero", "cart", "raft", "hauler"] });
foodMeal("scentMeal", { thrown: "scentPile" });
foodMeal("banquetBait", { thrown: "banquetPile" });

const foodBeside = (world, hero, far) => world.players.filter((one) => one !== hero && !one.down && !one.gone && gap(one, hero) < far);

function foodFries(world, hero, { mends, pace }) {
  const fire = craftNearest(world, hero, (body) => CRAFTING.reachOf(body), (body) => itemRoot(body.kind) === "campfire");
  if (!fire) return;
  for (const one of world.players) if (!one.down && gap(one, fire) < CRAFTING.reachOf(fire)) Object.assign(one, { meal: mends, mealPace: pace });
}

function foodShares(world, hero, key) {
  for (const friend of foodBeside(world, hero, FOOD.beside)) {
    if (!craftCount(hero.kit, key)) return;
    if (itemCount(friend.kit, itemKind(key)) >= CRAFT.most) continue;
    craftUse(hero, key);
    friend.kit = { ...friend.kit, [key]: craftCount(friend.kit, key) + 1 };
    world.mark({ type: "word", body: friend, text: `A serving of ${CRAFTS[itemKind(key)].name.toLowerCase()} for me`, high: true, life: 2 });
  }
}

function foodEaten(world, hero, meal, key) {
  const law = itemLaw(itemMake(key)), lasts = meal.lasts ?? FOOD.law;
  if (law) hero.ate = { law: law.law, level: law.level * (meal.strength ?? 1), until: world.time + lasts };
  if (meal.strides) hero.ateAt = world.time;
  if (meal.hearty) hero.hearty = true;
  if (meal.trail) hero.crumbs = { until: world.time + FOOD.trail, lasts: meal.trail, road: Boolean(meal.road), law: law?.law, level: law?.level, at: null };
  if (meal.covers) Object.assign(hero, { packUntil: world.time + meal.hides, packCovers: meal.covers });
  if (meal.fries) foodFries(world, hero, meal);
  if (meal.shares) foodShares(world, hero, key);
}

function foodThrows(world, hero, id) {
  const key = itemHeld(hero.kit, id), kind = key && CRAFT_MEALS[itemKind(key)]?.thrown;
  if (!kind) return craftSay(world, hero, false, "I don't have any");
  const why = craftCrowds(world, hero);
  if (why) return craftSay(world, hero, false, why);
  const { far, lasts } = FOOD_THROWN[kind], aim = Number.isFinite(hero.input?.aim) ? hero.input.aim : hero.facing;
  const out = ahead(hero, aim, far), at = MAP.isWall(out.x, out.y) ? hero : out, make = itemMake(key);
  world.add(kind, Math.round(at.x), Math.round(at.y), { until: world.time + lasts, ...(make && { bait: make }), ...(hero.seller !== undefined && { holder: hero.seller }) });
  craftUse(hero, key);
  hero.threwAt = world.time;
  return craftSay(world, hero, true, far ? "Thrown" : "Dropped");
}

function foodLies(world, pile, dt) {
  if (world.time >= pile.until) return void (pile.gone = true);
  if (!upgradeIsNear(world, pile)) return;
  const { eats, fish, once, holds } = FOOD_THROWN[pile.kind], law = itemLaw(pile.bait);
  if (holds) upgradeHolds(world, pile);
  for (const body of world.bodies) {
    if (body.gone || body.ghost || !(body.isHostile || body.kind === "fish")) continue;
    const away = gap(body, pile);
    if (body.kind === "fish" && away < fish && away > eats && !body.flopping) {
      const angle = angleTo(body, pile);
      if (MAP.isWater(body.x + Math.cos(angle) * 32, body.y + Math.sin(angle) * 32)) Object.assign(body, { facing: angle, wish: { x: Math.cos(angle), y: Math.sin(angle) } });
    }
    if (away > eats + body.r) continue;
    if (law) world.change(body, law.law, law.level, FOOD.taken);
    if (holds && body.isHostile && !body.isBoss && !(body.heldUntil > world.time) && !(body.freeUntil > world.time) && upgradeHeld(world, pile).length < holds) Object.assign(body, { heldBy: pile.id, heldUntil: world.time + UPGRADE_HELD.lasts });
    if (once) return void (pile.gone = true);
  }
}

const foodPile = (more) => craftMade({ r: 10, soft: true, step: foodLies, ...more });
Object.assign(THINGS, {
  thrownBait: foodPile({ lures: 150, floats: true }),
  chumCloud: foodPile({ r: 14, lures: 420, floats: true }),
  scentPile: foodPile({ lures: 500 }),
  banquetPile: foodPile({ r: 16, lures: 500 }),
});

function foodRallies(world, hero) {
  if (!hero.hearty) return false;
  Object.assign(hero, { hearty: false, down: false, helped: 0, hp: hero.maxHp * 0.5 });
  world.mark({ type: "word", body: hero, text: "The stew gets me up", high: true, life: 2 });
  return true;
}

function foodCrumbs(world, hero) {
  const trail = hero.crumbs;
  if (!trail) return;
  if (world.time >= trail.until) return void (hero.crumbs = null);
  if (hero.down || (trail.at && gap(trail.at, hero) < FOOD.crumbs)) return;
  const angle = trail.at ? angleTo(trail.at, hero) : hero.facing;
  trail.at = { x: hero.x, y: hero.y };
  (world.wakes ??= []).push({ x: hero.x, y: hero.y, angle, born: world.time, until: world.time + trail.lasts, law: trail.law, level: trail.level, road: trail.road, by: hero.id });
  world.mark({ type: "wake", x: Math.round(hero.x), y: Math.round(hero.y), angle, life: trail.lasts });
}

function foodCovers(world, hero) {
  if (!(hero.packUntil > world.time) || hero.down) return;
  for (const body of world.bodies) {
    const sort = itemRoot(body.kind);
    if (body === hero || body.gone || !hero.packCovers.includes(sort) || gap(body, hero) > FOOD.covers + body.r) continue;
    if (sort === "hero") Object.assign(body, { unseen: true, unseenUntil: Math.max(body.unseenUntil ?? 0, world.time + 0.5) });
    else body.coveredUntil = world.time + 0.5;
  }
}

UPGRADE_STEPS.push((world) => {
  const roads = (world.wakes ?? []).filter((wake) => wake.road);
  for (const hero of world.players) {
    foodCrumbs(world, hero);
    foodCovers(world, hero);
    if (hero.strideUntil > world.time + FOOD.forever / 2 && hero.hurtAt > (hero.ateAt ?? -Infinity)) hero.strideUntil = world.time;
    if (roads.some((wake) => wake.by !== hero.id && gap(wake, hero) < FOOD.crumbs)) Object.assign(hero, { roadUntil: Math.max(hero.roadUntil ?? 0, world.time + 0.3), roadSpeed: KINDS.hero.walkSpeed * FOOD.road });
  }
});
