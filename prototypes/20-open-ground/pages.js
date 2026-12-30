const PAGE_SIGHT = { glimpse: 600, read: 110, teasers: 3 };
const PAGE_PLACES = { home: "at home", field: "in the fields", wood: "in the wood", river: "by the river", meadow: "in the meadow", hill: "on the rocky hill", ridge: "on the windy ridge", lake: "at Stillwater", gale: "on Gale Ridge", shelf: "on the High Shelf", hollow: "in the Hollows", wild: "in the Deep Wild" };
const PAGE_SITES = [
  { art: "bench", x: 3300, y: 5850, name: "A broken workbench", sight: "A thick top on split legs, sawdust still under it.", recipes: ["bench"] },
  { art: "fire", x: 2900, y: 6050, name: "A cold campfire", sight: "Ash in a ring of stones, with fish bones and crusts.", recipes: ["campfire", "grilledFish", "stew", "trailBread"] },
  { art: "deck", x: 6350, y: 7200, name: "A pale deck", sight: "A pale deck, its lashings gone stringy and tacky.", recipes: ["raft"] },
  { art: "boot", x: 11050, y: 2050, name: "One boot", sight: "A stone sole with cutting cleats, lying short of the gap.", recipes: ["ridgeBoots"] },
  { art: "lamp", x: 10600, y: 7350, name: "A cracked lamp", sight: "A lamp you can half see through, one long wax drip.", recipes: ["seamLantern"] },
  { art: "ward", x: 3850, y: 1060, name: "A tall post", sight: "A tall post, debris pushed into a ring around it.", recipes: ["wardPost"] },
  { art: "board", x: 1010, y: 1700, name: "A snapped plank", sight: "A snapped plank lies across a half-buried block.", recipes: ["springboard"] },
  { art: "fire", x: 7000, y: 5200, name: "A cold camp", sight: "A traveller's camp, wrapped food left beside it and no tracks leading up.", recipes: ["trailMeal"] },
  { art: "bench", x: 2900, y: 1200, name: "An old sawpit", sight: "Sawn ends and sawdust under a rusted blade.", recipes: ["sawbench"] },
  { art: "frame", x: 1800, y: 1900, name: "A fallen loom", sight: "A leaning frame still strung with wood fibre.", recipes: ["loom"] },
  { art: "stones", x: 9500, y: 6500, name: "A cracked kiln", sight: "A scorched dome with baked brick inside.", recipes: ["kiln"] },
  { art: "frame", x: 5100, y: 3600, name: "A bare drying rack", sight: "Poles hung with cord, smelling of fish.", recipes: ["rack"] },
  { art: "deck", x: 4600, y: 3800, name: "A broken walkway", sight: "Short lengths of decking reach out towards the water.", recipes: ["planks"] },
  { art: "frame", x: 5400, y: 3300, name: "A snagged net", sight: "A wicker mouth that fish swim into, and a red thread tied to it.", recipes: ["fishtrap", "scarf"] },
  { art: "sled", x: 2300, y: 2200, name: "A broken runner", sight: "Sled tracks end at a snapped runner and a spilled load.", recipes: ["cart"] },
  { art: "post", x: 2500, y: 4500, name: "A leaning scarecrow", sight: "A straw figure by a broken fence and a dry spout.", recipes: ["fence", "scarecrow", "sprinkler", "strawHat"] },
  { art: "post", x: 3600, y: 6400, name: "A dead lantern", sight: "A post with a stone hood, facing back towards home.", recipes: ["lantern"] },
  { art: "stones", x: 9000, y: 1400, name: "A low wall", sight: "A wall of stakes and stones, the grass behind it lying still.", recipes: ["windbreak"] },
  { art: "post", x: 8200, y: 4200, name: "A ring of dry flowers", sight: "Stems plaited into a ring.", recipes: ["flowerCrown"] },
  { art: "post", x: 1200, y: 1100, name: "A green rag", sight: "A cloak scrap dyed the green of the wood.", recipes: ["mossCloak"] },
  { art: "stones", x: 9700, y: 1100, name: "A dye pot", sight: "A pot crusted with orange from the ore.", recipes: ["emberCloak"] },
];
const PAGE_GROUPS = [
  ["Getting about", ["raft", "springboard", "ridgeBoots", "seamLantern", "planks", "lantern"]],
  ["Workshop", ["bench", "sawbench", "loom", "kiln", "rack"]],
  ["Camp", ["wardPost", "campfire", "fence", "windbreak"]],
  ["Gathering and growing", ["cart", "fishtrap", "sprinkler", "scarecrow"]],
  ["Food", ["grilledFish", "stew", "trailBread", "trailMeal"]],
  ["To wear", ["strawHat", "flowerCrown", "scarf", "mossCloak", "emberCloak"]],
];
const PAGE_REFINED = { planks: ["wood", "sawbench"], cloth: ["wood", "loom"], brick: ["stone", "kiln"], "dried-fish": ["fish", "rack"], "dried-food": ["food", "rack"] };

const pageSite = (id) => PAGE_SITES.find((site) => site.recipes.includes(id));

function pageTraces(world, hero) {
  const asleep = [...(world.areas?.values() ?? [])].flatMap(({ things }) => things);
  const ids = new Set([...Object.keys(hero.kit ?? {}), ...Object.keys(hero.looks?.owned ?? {}), ...Object.keys(hero.worn ?? {}), ...[...world.bodies, ...asleep].filter(({ gone }) => !gone).map(({ kind }) => kind)]);
  for (const item of [hero.pack, hero.stores].flatMap(goodsKeys)) if (PAGE_REFINED[goodsMaterial(item)]) ids.add(PAGE_REFINED[goodsMaterial(item)][1]);
  if (ids.has("campfire")) for (const id of pageSite("campfire").recipes) ids.add(id);
  return [...ids].filter((id) => Object.hasOwn(CRAFTS, id));
}

const PAGES = {
  state: (hero, id) => (hero.firsts?.[`read ${id}`] ? "read" : hero.firsts?.[`glimpse ${id}`] ? "glimpsed" : ""),
  knows: (hero, id) => Boolean(hero.firsts?.[`read ${id}`]),
  anyRead: (hero) => Object.keys(CRAFTS).some((id) => PAGES.knows(hero, id)),

  learn(world, hero, id) {
    if (PAGES.knows(hero, id)) return false;
    (hero.firsts ??= {})[`read ${id}`] = true;
    world?.mark({ type: "word", body: hero, text: `New page: ${CRAFTS[id].name}`, high: true, life: 2.4 });
    return true;
  },

  // Saves from before pages keep whatever they show signs of having made.
  settle(world, hero) {
    if (hero.firsts?.pages) return;
    const firsts = (hero.firsts ??= {});
    const isOld = hero.earned > 0 || [hero.pack, hero.stores].flatMap(goodsKeys).length || Object.keys(hero.kit ?? {}).length || Object.keys(hero.looks?.owned ?? {}).length || Object.keys(firsts).some((name) => !/^guide (at |met$)/.test(name));
    firsts.pages = true;
    if (isOld) for (const id of pageTraces(world, hero)) firsts[`read ${id}`] = true;
  },

  step(world) {
    for (const hero of world.players) {
      PAGES.settle(world, hero);
      if (hero.down) continue;
      for (const id of [...Object.keys(hero.kit ?? {}), ...Object.keys(hero.looks?.owned ?? {})]) if (Object.hasOwn(CRAFTS, id)) PAGES.learn(world, hero, id);
      for (const site of PAGE_SITES) {
        const away = gap(hero, site);
        if (away > PAGE_SIGHT.glimpse) continue;
        for (const id of site.recipes) hero.firsts[`glimpse ${id}`] = true;
        if (away > PAGE_SIGHT.read) continue;
        const fresh = site.recipes.filter((id) => PAGES.learn(null, hero, id));
        if (fresh.length) world.mark({ type: "word", body: hero, text: `New ${fresh.length > 1 ? "pages" : "page"}: ${fresh.map((id) => CRAFTS[id].name).join(", ")}`, high: true, life: 3 });
      }
    }
  },

  unread(hero) {
    const all = PAGE_SITES.flatMap(({ recipes }) => recipes), keys = ["raft", "springboard", "ridgeBoots", "seamLantern", "wardPost"];
    const glimpsed = all.filter((id) => PAGES.state(hero, id) === "glimpsed");
    const unseen = [...keys, ...all.filter((id) => !keys.includes(id))].filter((id) => !PAGES.state(hero, id));
    const onePerSite = glimpsed.filter((id, i) => glimpsed.findIndex((other) => pageSite(other) === pageSite(id)) === i);
    return [...onePerSite, ...unseen.slice(0, PAGE_SIGHT.teasers)];
  },

  note(world, hero, item, from = PAGE_PLACES[MAP.regionAt(hero.x, hero.y)]) {
    hero.got = { ...hero.got, [item]: { from, at: world.time } };
  },

  cantMake(hero, need) {
    const group = goodsMark(need), { low, high } = hero.power?.law ?? {};
    return Boolean(group) && !(MARK_GROUPS[group] ?? [group]).some((mark) => mark === low || mark === high);
  },

  slot(hero, need) {
    const [item, last] = Object.entries(hero.got ?? {}).filter(([one]) => goodsIsKnown(one) && goodsFits(one, need)).sort(([, a], [, b]) => b.at - a.at)[0] ?? [];
    const said = [item ? `I last got ${goodsName(item)} ${last.from}.` : "I haven't had any yet."];
    const refined = PAGE_REFINED[goodsMaterial(need)];
    if (!item && refined) said.push(PAGES.knows(hero, refined[1]) ? `It's ${refined[0]} worked at a ${CRAFTS[refined[1]].name.toLowerCase()}.` : `It's ${refined[0]} that's been worked.`);
    if (PAGES.cantMake(hero, need)) said.push("My power can't make this mark. The exchange in Trade sells it, and people say what they have on the town board.");
    return said.join(" ");
  },
};
