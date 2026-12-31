const WORKSHOPS = {
  bench: ["campfire", "fence", "planks", "lantern", "cart", "sprinkler", "fishtrap", "windbreak", "scarecrow", "grilledFish", "stew", "trailBread", "strawHat", "flowerCrown", "scarf", "mossCloak", "emberCloak"],
  sawbench: ["sawPlanks", "raft"],
  rack: ["dryFish", "dryFood", "trailMeal"],
  loom: ["weaveCloth", "springboard"],
  kiln: ["fireBrick", "ridgeBoots"],
  anvil: ["seamLantern"],
  glassworks: ["wardPost"],
  relicTable: [],
};
const WORKSHOP_MATERIALS = { wood: ["sawbench", "rack"], reeds: ["loom"], "cloud-wool": ["kiln"], "sky-iron": ["anvil"], "glow-shard": ["glassworks"], relics: ["relicTable"] };
const RECIPE_PLACES = { home: "at home", field: "in the fields", wood: "in the wood", river: "by the river", meadow: "in the meadow", hill: "on the rocky hill", ridge: "on the windy ridge", lake: "at Stillwater", gale: "on Gale Ridge", shelf: "on the High Shelf", hollow: "in the Hollows", wild: "in the Deep Wild" };

const recipeRefined = (item) => Object.values(CRAFTS).find(({ makes }) => makes.goods === item);

// Saves from before recipe pages show what they made only through what's still around.
function recipeTraces(world, hero) {
  const asleep = [...(world.areas?.values() ?? [])].flatMap(({ things }) => things);
  const ids = new Set([...Object.keys(hero.kit ?? {}).map(itemKind), ...Object.keys(hero.looks?.owned ?? {}), ...Object.keys(hero.worn ?? {}).map(itemKind), ...[...world.bodies, ...asleep].filter(({ gone }) => !gone).map(({ kind }) => kind)]);
  for (const item of [hero.pack, hero.stores].flatMap(goodsKeys)) if (recipeRefined(item)) ids.add(recipeRefined(item).near);
  if ([...ids].some((id) => itemRoot(id) === "campfire")) for (const id of ["grilledFish", "stew", "trailBread"]) ids.add(id);
  return [...ids].filter((id) => Object.hasOwn(CRAFTS, id));
}

const RECIPES = {
  knows: (hero, id) => id === "bench" || Boolean(hero.firsts?.[`read ${id}`]),
  anyNew: (hero) => Object.keys(CRAFTS).some((id) => id !== "bench" && RECIPES.knows(hero, id)),

  learn(world, hero, ids) {
    const fresh = ids.filter((id) => !RECIPES.knows(hero, id));
    for (const id of fresh) (hero.firsts ??= {})[`read ${id}`] = true;
    if (world && fresh.length) world.mark({ type: "word", body: hero, text: fresh.length > 3 ? `${fresh.length} new recipes in Make` : `New ${fresh.length > 1 ? "recipes" : "recipe"}: ${fresh.map((id) => CRAFTS[id].name).join(", ")}`, high: true, life: 3 });
  },

  // Saves from before pages keep whatever they show signs of having made.
  settle(world, hero) {
    if (hero.firsts?.pages) return;
    const firsts = (hero.firsts ??= {});
    const isOld = hero.earned > 0 || [hero.pack, hero.stores].flatMap(goodsKeys).length || Object.keys(hero.kit ?? {}).length || Object.keys(hero.looks?.owned ?? {}).length || Object.keys(firsts).some((name) => !/^guide (at |met$)/.test(name));
    firsts.pages = true;
    if (isOld) RECIPES.learn(null, hero, recipeTraces(world, hero));
  },

  // What a save already knows must still have somewhere to be made.
  restore(hero) {
    RECIPES.learn(null, hero, Object.keys(CRAFTS).filter((id) => RECIPES.knows(hero, id) && CRAFTS[id].near && Object.hasOwn(WORKSHOPS, CRAFTS[id].near)).map((id) => CRAFTS[id].near).filter((id) => id !== "bench"));
  },

  step(world) {
    const built = world.bodies.filter((body) => !body.gone && Object.hasOwn(WORKSHOPS, body.kind));
    for (const hero of world.players) {
      RECIPES.settle(world, hero);
      if (hero.down) continue;
      const kit = Object.keys(hero.kit ?? {}).map(itemKind), found = [...kit, ...Object.keys(hero.looks?.owned ?? {})].filter((id) => Object.hasOwn(CRAFTS, id));
      for (const [item, kinds] of Object.entries(WORKSHOP_MATERIALS)) if (goodsCount(hero.pack, item) || goodsCount(hero.stores, item)) found.push(...kinds);
      for (const kind of kit) found.push(...(WORKSHOPS[kind] ?? []));
      for (const body of built) if (gap(hero, body) < CRAFT.near) found.push(...WORKSHOPS[body.kind]);
      RECIPES.learn(world, hero, [...new Set(found)]);
    }
  },

  note(world, hero, item, from = RECIPE_PLACES[MAP.regionAt(hero.x, hero.y)]) {
    hero.got = { ...hero.got, [item]: { from, at: world.time } };
  },

  slot(hero, need) {
    const last = hero.got?.[need];
    const said = [last ? `I last got ${goodsWords(need)} ${last.from}.` : "I haven't had any yet."];
    const refined = recipeRefined(need);
    if (!last && refined) {
      const from = goodsWords(Object.keys(refined.cost)[0]), workshop = CRAFTS[refined.near].name.toLowerCase();
      said.push(RECIPES.knows(hero, refined.near) ? `It's ${from} worked at a ${workshop}.` : `It's ${from} that's been worked.`);
    }
    return said.join(" ");
  },
};

const recipeChains = (from) => Object.keys(CRAFTS).filter((id) => CRAFTS[id].from === from).flatMap((id) => {
  const further = recipeChains(id);
  return further.length ? further.map((chain) => [id, ...chain]) : [[id]];
});

// A null holds the place of a recipe not yet known, so a known later tier stays in its column.
function recipeShelves(knows) {
  const known = (id) => (knows(id) ? id : null);
  const cooked = Object.keys(CRAFTS).filter((id) => CRAFTS[id].near === "campfire" && !CRAFTS[id].from);
  const [first, ...others] = Object.entries(WORKSHOPS).map(([kind, ids]) => [kind, ids.filter((id) => !cooked.includes(id))]);
  return [first, ["campfire", cooked], ...others].map(([kind, ids]) => {
    const rows = [], singles = [];
    for (const base of ids.filter((id) => !CRAFTS[id].from)) {
      const paths = recipeChains(base).map((chain) => chain.map(known).slice(0, chain.findLastIndex(knows) + 1)).filter((path) => path.length);
      if (paths.length) rows.push({ base: known(base), paths });
      else if (knows(base)) singles.push(base);
    }
    const builds = Object.keys(WORKSHOPS).filter((id) => (CRAFTS[id].near ?? id) === kind && knows(id));
    return { kind, isKnown: knows(kind), builds, rows, singles };
  }).filter(({ isKnown, builds, rows, singles }) => isKnown || builds.length || rows.length || singles.length);
}

const recipePasses = (filters, state) => Object.entries(filters).every(([name, isOn]) => !isOn || state[name]);

function recipeSieve(shelves, only, matches) {
  return shelves.map(({ kind, builds, rows, singles }) => {
    const hits = rows.map(({ base, paths }) => [base, ...paths.flat()].some((id) => id && matches(id)));
    const kept = singles.filter(matches), built = builds.filter(matches);
    return { kind, builds: built, rows: hits, singles: kept, isShown: (only === "all" || only === kind) && (built.length > 0 || kept.length > 0 || hits.includes(true)) };
  });
}
