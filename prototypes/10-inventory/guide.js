const GUIDE_LINE = { shows: 20, rests: 45, most: 3, notices: 7, tries: 14, walks: 250, ready: 3, brave: 5, checks: 2, news: 3.4 };
const GUIDE_LOOK = { land: "#F6EAD2", ridge: "#E6C3A0", cliff: "#BA8866", wood: "#A8B480", hill: "#CFC2B0", field: "#C99B70", bank: "#E3CDA0", water: "#86B3AA", path: "#E6CD9F", plank: "#EACB9F", home: "#EFDFBD", roof: "#C97758", bark: "#5A3E32", clay: "#B4623F", olive: "#5C6B2F", paper: "#FFF8EA", wheat: "#E8BE6A", unfound: "#D3B78C", unfoundToo: "#B99A6B" };
const GUIDE_SEES = 900, GUIDE_NEAR = 600, GUIDE_KEEPS = 600;

const GUIDE_PLACES = {
  home: { name: "Home", x: 2400, y: 6950 },
  field: { name: "The fields", x: 2350, y: 4400, hint: "Rows and rows, near home" },
  wood: { name: "The wood", x: 2300, y: 1500, hint: "Shade, up north" },
  river: { name: "The river", x: 5850, y: 3500, hint: "Follow the sound of water" },
  meadow: { name: "The meadow", x: 7600, y: 4600, hint: "Open grass, east of home" },
  hill: { name: "The rocky hill", x: 9700, y: 6900, hint: "Over the south bridge" },
  ridge: { name: "The windy ridge", x: 9700, y: 1000, hint: "High up, far north-east" },
};

const GUIDE_ART = {
  tree: [["M10.5 14h3v7h-3z", "bark"], ["M12 3a6.5 6.5 0 1 1 0 13 6.5 6.5 0 0 1 0-13z", "olive"]],
  log: [["M4 9h14v7H4a3.5 3.5 0 0 1 0-7z", "bark"], ["M18 9a2.6 3.5 0 1 1 0 7 2.6 3.5 0 0 1 0-7z", "plank"]],
  crop: [["M11 9h2v12h-2z", "olive"], ["M12 3c3 3 3 8 0 11-3-3-3-8 0-11zM7 8c2 2 2 6 0 9-2-3-2-7 0-9zM17 8c2 2 2 6 0 9-2-3-2-7 0-9z", "clay"]],
  fish: [["M3 12c4-6 10-6 14 0-4 6-10 6-14 0zM16 12l5-4v8z", "teal"]],
  boulder: [["M5 19l-2-7 5-7h8l5 6-2 8z", "stone"], ["M8 5h8l3 5-6 3-6-3z", "pale"]],
  ore: [["M5 19l-2-7 5-7h8l5 6-2 8z", "stone"], ["M9 8l2 3-2 3-2-3zM15 10l2 3-2 3-2-3z", "clay"]],
  hound: [["M3 14l3-6 3-3 1 4h7l4-3-2 6v7h-3l-1-4h-5l-1 4H6l-1-4z", "foe"], ["M7 10h1.6v1.6H7z", "paper"]],
  archer: [["M5 3c10 0 16 6 16 16l-2-.3C18.700 10 14 5.300 5.300 5z", "bark"], ["M5 4l.8-.8L20.800 18.200l-.8.8z", "bark"], ["M5 20.500L3.500 19 15.500 7l-2-2H20v6.500l-2.500-2.500z", "foe"]],
  brute: [["M5 4l4 3h6l4-3 1 9-3 8H7l-3-8z", "foe"], ["M8.500 10h2v2h-2zM13.500 10h2v2h-2z", "paper"]],
  place: [["M12 2.500a6.500 6.500 0 0 1 6.500 6.500c0 5-6.500 12-6.500 12S5.500 14 5.500 9A6.500 6.500 0 0 1 12 2.500z", "clay"], ["M12 6.500a2.500 2.500 0 1 1 0 5 2.500 2.500 0 0 1 0-5z", "paper"]],
  other: [["M12 3l2.700 6 6.300.600-4.800 4.200 1.500 6.200L12 16.700 6.300 20l1.500-6.200L3 9.600 9.300 9z", "clay"]],
};
const GUIDE_MARKS = {
  you: [["M12 .8a11.200 11.200 0 1 1 0 22.400A11.200 11.200 0 0 1 12 .8z", "bark"], ["M12 3a9 9 0 1 1 0 18 9 9 0 0 1 0-18z", "paper"], ["M12 3.200l5.800 14.300L12 14.600l-5.800 2.900z", "clay"]],
  home: [["M12 .8L.6 11.600l1.600 1.900H4v9.300h16v-9.300h1.800l1.600-1.900z", "bark"], ["M6 11h12v9.800H6z", "paper"], ["M12 3.500l8.300 7.900H3.700z", "roof"], ["M10.200 14.500h3.600v6.300h-3.600z", "bark"]],
  friend: [["M12 1.500a10.500 10.500 0 1 1 0 21 10.500 10.500 0 0 1 0-21z", "paper"], ["M12 3.500a8.500 8.500 0 1 1 0 17 8.500 8.500 0 0 1 0-17z", "hood"], ["M12 9a4.500 4.500 0 1 1 0 9 4.500 4.500 0 0 1 0-9z", "face"]],
  lantern: [["M12 1a11 11 0 1 1 0 22 11 11 0 0 1 0-22z", "bark"], ["M12 6a6 6 0 1 1 0 12 6 6 0 0 1 0-12z", "wheat"]],
  goods: [["M2 2h20v20H2z", "bark"], ["M4.300 4.300h15.400v15.400H4.300z", "wheat"], ["M10.300 4.300h3.400v15.400h-3.400zM4.300 10.300h15.400v3.400H4.300z", "bark"]],
};
const GUIDE_KEY = { you: "You", home: "Home", friend: "Friend", goods: "Goods you dropped", lantern: "Lantern" };
const GUIDE_GROUPS = [["Gathering", ["tree", "log", "crop", "fish", "boulder", "ore"]], ["Places", ["place"]], ["Foes", ["hound", "archer", "brute"]], ["Also", ["other"]]];
const GUIDE_INKS = { ...GUIDE_LOOK, teal: "#4B7F7B", stone: "#A79683", pale: "#D0C3B2", foe: "#4A3040", face: "#FBE3C4", hood: "#46508C" };

const GUIDE_FINDS = [
  { first: "tree", art: "tree", name: "Felled a tree", hint: "The wood is full of them" },
  { first: "log", art: "log", name: "Brought a log home", hint: "Whole ones are worth the trouble" },
  { first: "crop", art: "crop", name: "Gathered a crop", hint: "Golden means ready" },
  { first: "fish", art: "fish", name: "Caught a fish", hint: "Something moves in the river" },
  { first: "boulder", art: "boulder", name: "Broke a rock", hint: "Big, grey and stubborn" },
  { first: "ore", art: "ore", name: "Found ore", hint: "Some rocks glint orange" },
  ...Object.entries(GUIDE_PLACES).filter(([, { hint }]) => hint).map(([id, { name, hint }]) => ({ first: `guide at ${id}`, art: "place", name, hint })),
  { first: "hound", art: "hound", name: "Beat a hound", hint: "It runs in the wild" },
  { first: "archer", art: "archer", name: "Beat an archer", hint: "It keeps its distance" },
  { first: "brute", art: "brute", name: "Beat a brute", hint: "You'll feel its steps" },
];

const guideTotal = (goods) => Object.values(goods ?? {}).reduce((sum, count) => sum + (Number(count) || 0), 0);
const guideOwnLaw = ({ power }) => power.law;
const guideThings = (kit) => Object.keys(kit ?? {}).filter((id) => kit[id] > 0 && CRAFTS[id]?.makes.thing);
const guideDevice = () => (typeof document === "undefined" ? "" : document.body.dataset.device) || "keys";
const guideSay = (ways) => ways[guideDevice()];

const guideKey = (code, plain) => (typeof keyName === "undefined" ? plain : keyName(code, plain));
const guideWalkKeys = () => [["KeyW", "W"], ["KeyA", "A"], ["KeyS", "S"], ["KeyD", "D"]].map(([code, plain]) => `[${guideKey(code, plain)}]`).join(" ");
const guideFar = ({ hero }) => (hero.power.shape.keeps ? "Stand a few steps back from a tree" : "Go up to a tree");
const guideHasHit = (world, notes) => Boolean(notes.turned || world.seen?.hits);
const guideStaysHome = ({ hero }) => typeof PANEL !== "undefined" && PANEL.learnsAtHome && !MAP.isHome(hero.x, hero.y);
const guideHeld = ({ hero }, item) => [hero.pack, hero.stores].flatMap((goods) => Object.entries(goods ?? {})).reduce((sum, [key, count]) => sum + (goodsMaterial(key) === item ? count : 0), 0);
const guideHasBench = ({ bodies, hero }) => (hero.kit?.bench ?? 0) > 0 || bodies.some(({ kind, gone }) => kind === "bench" && !gone);
const guideShort = (world) => Object.entries(CRAFTS.bench.cost).map(([item, count]) => [item, count - guideHeld(world, item)]).find(([, count]) => count > 0);
const guideOpenMake = () => guideSay({ keys: "Press [C]", touch: "Tap Make", pad: "Press [Y]" });

const GUIDE_GOALS = [
  { first: "tree", place: "wood", isNear: true, words: "Fell a tree. Hit it until it drops." },
  { first: "crop", place: "field", words: "Gather a crop. Golden ones are ready." },
  { first: "boulder", place: "hill", isNear: true, words: "Break a big grey rock for stone. Some lie just east of home." },
  { first: "log", place: "wood", words: "Push or drag a whole log home. It pays far more than pieces." },
  { first: "fish", place: "river", words: "Knock a fish out of the river, onto the bank." },
  { first: "guide at meadow", place: "meadow", words: "See the meadow." },
  { first: "hound", place: "meadow", from: "ready", words: "Fight a hound. When it's ringed in red, step away." },
  { first: "ore", place: "hill", from: "ready", words: "Find ore. Those rocks glint orange." },
  { first: "guide at ridge", place: "ridge", from: "brave", words: "Climb the windy ridge. It's dangerous, and pays best." },
  { first: "archer", place: "ridge", from: "brave", words: "Beat an archer. It keeps its distance." },
  { first: "brute", place: "ridge", from: "brave", words: "Beat a brute. Get out of the way when it winds up." },
];

function guideWay({ x, y }, place) {
  const dx = place.x - x, dy = place.y - y;
  if (Math.hypot(dx, dy) < 700) return "";
  return ["east", "south-east", "south", "south-west", "west", "north-west", "north", "north-east"][(Math.round(Math.atan2(dy, dx) / (Math.PI / 4)) + 8) % 8];
}

function guideGoal(world, notes) {
  const { hero } = world, level = GROW.levelOf(hero);
  const goal = GUIDE_GOALS.find(({ first, from }) => !guideKnows(world, notes, first) && level >= (GUIDE_LINE[from] ?? 1));
  if (!goal) return null;
  const place = GUIDE_PLACES[goal.place], way = goal.isNear || MAP.regionAt(hero.x, hero.y) === goal.place ? "" : guideWay(hero, place);
  return { ...goal, text: `${goal.words}${way ? ` ${place.name} ${place.name.endsWith("s") ? "are" : "is"} ${way} of here.` : ""}` };
}

function guideTurned({ hero }, notes) {
  const law = guideOwnLaw(hero), dial = notes.turnedBody?.dials?.[hero.law ?? hero.power.lawId], way = dial && (dial.target || dial.level);
  return way ? (way < 0 ? law.low : law.high) : notes.turned;
}

const guideSeesLog = ({ bodies, hero }) => bodies.some((body) => body.kind === "log" && !body.gone && Math.hypot(body.x - hero.x, body.y - hero.y) < GUIDE_NEAR);

const GUIDE_STEPS = [
  { id: "walk", stays: true, text: () => guideSay({ keys: `Walk with ${guideWalkKeys()}.`, touch: "Slide your thumb on the left side to walk.", pad: "Walk with the left stick." }) },
  { id: "power", stays: true, text: (world) => `${guideFar(world)}${guideSay({ keys: ", point at it and click.", touch: " and tap Hit.", pad: " and press [X]." })} ${world.hero.power.text.hit}` },
  { id: "notice", stays: true, when: (world, notes) => Boolean(notes.turned), text: (world, notes) => `It's ${guideTurned(world, notes)} now. Hit it again and watch.` },
  { id: "dash", stays: true, text: ({ hero }) => `${guideSay({ keys: "Now dash with [Space].", touch: hero.power.movement.aims ? "Now drag Dash to aim, and let go." : "Now tap Dash.", pad: "Now dash with [A]." })} ${hero.power.text.movement}` },
  { id: "try", stays: true, when: ({ hero }) => Boolean(hero.power.text.tip), text: ({ hero }) => `Try this. ${hero.power.text.tip}` },
  { id: "skill", when: ({ hero }) => GROW.pointsOf(hero) > 0, text: (world) => (guideStaysHome(world) ? "You have a skill point to spend when you're next home." : `You have a skill point. ${guideSay({ keys: `Press [P]`, touch: "Tap your power, top left,", pad: "Press up on the pad" })} to spend it.`) },
  { id: "make", at: "ready", when: ({ hero }) => guideThings(hero.kit).length, text: ({ hero }) => `Your ${CRAFTS[guideThings(hero.kit)[0]].name.toLowerCase()} is ready. ${guideSay({ keys: "Press [B]", touch: "Tap Bag", pad: "Open your Bag" })}, then Place.` },
  { id: "home", stays: true, text: (world) => (guideTotal(world.hero.pack) ? "Carry that home to keep it, and to build with. Home is the house on the map." : guideSeesLog(world) ? "Knock that log home for all its wood, or break it here for some. Home is the house on the map." : "Keep hitting until something breaks, then walk over the pieces.") },
  { id: "make", at: "able", when: (world, notes) => notes.canMake, text: (world, notes) => `You can make a ${notes.canMake}. ${guideOpenMake()} to choose it.` },
  { id: "make", at: "saving", when: (world) => !guideHasBench(world) && guideShort(world), text: (world) => `Gather ${guideShort(world)[1]} more ${guideShort(world)[0]} for a workbench. Most things are built beside one.` },
  { id: "next", at: (world, notes) => `next ${guideGoal(world, notes)?.first}`, when: guideGoal, text: (world, notes) => guideGoal(world, notes).text },
];

function guideNotes(world) {
  const { hero } = world;
  const notes = { hero, known: {}, turned: "", triedAt: 0, from: { x: hero.x, y: hero.y }, walked: 0, noticedAt: 0, packed: guideTotal(hero.pack), stored: guideTotal(hero.stores), canMake: "", held: null, heldCount: 0, found: null, fresh: new Set(), checkAt: 0, drops: new Map(), shown: {}, step: null };
  if (hero.earned > 0) for (const id of ["walk", "power", "notice", "dash", "try"]) guideDone(world, notes, id);
  if (hero.earned > 0 && notes.stored) guideDone(world, notes, "home");
  for (const { things } of world.areas?.values() ?? []) for (const thing of things) if (thing.dropped) guideNoteDrop(world, notes, thing);
  return notes;
}

function guideKnows({ hero }, notes, name) { return Boolean(hero.firsts?.[name] || notes.known[name]); }

function guideKeep({ hero }, notes, name) {
  if (notes.known[name] && hero.firsts?.[name]) return;
  notes.known[name] = true;
  (hero.firsts ??= {})[name] = true;
}

function guideDone(world, notes, id) { guideKeep(world, notes, `guide ${id}`); }

function guideNoteDrop(world, notes, { x, y, goneAt }) {
  notes.drops.set(`${Math.round(x / 40)}:${Math.round(y / 40)}`, { x, y, goneAt: goneAt ?? world.time + GUIDE_KEEPS });
}

function guideWatch(world, notes) {
  const { hero } = world, law = guideOwnLaw(hero), near = [];
  for (const body of world.bodies) {
    if (body.gone || body === hero || body.kind === "hero") continue;
    if (body.dropped && (!body.by || body.by === hero || body.by === hero.id)) near.push(body);
    const dial = notes.turned || !(THINGS[body.kind] || FOES[body.kind]) ? null : body.dials?.[hero.law ?? hero.power.lawId];
    if (dial && (!dial.by || dial.by === hero) && Math.abs(dial.target || dial.level || 0) > 0.15) {
      notes.turned = (dial.target || dial.level) < 0 ? law.low : law.high;
      notes.turnedBody = body;
      notes.noticedAt = world.time;
    }
  }
  for (const [key, drop] of notes.drops) if (world.time > drop.goneAt || Math.hypot(drop.x - hero.x, drop.y - hero.y) < GUIDE_SEES) notes.drops.delete(key);
  for (const body of near) guideNoteDrop(world, notes, body);

  const packed = guideTotal(hero.pack), stored = guideTotal(hero.stores), region = MAP.regionAt(hero.x, hero.y);
  const moved = Math.hypot(hero.x - notes.from.x, hero.y - notes.from.y);
  if (moved < 400) notes.walked += moved;
  else if (notes.packed && !packed) guideNoteDrop(world, notes, notes.from);
  notes.from = { x: hero.x, y: hero.y };
  const hasHit = guideHasHit(world, notes);
  if (notes.walked > GUIDE_LINE.walks || hasHit) guideDone(world, notes, "walk");
  if (notes.turned || (world.seen?.hits ?? 0) >= GUIDE_LINE.most || hero.earned > 0) guideDone(world, notes, "power");
  if (hasHit && (world.seen?.dashes || hero.dashing || hero.buried)) guideDone(world, notes, "dash");
  if (guideKnows(world, notes, "guide dash")) notes.triedAt ||= world.time;
  if (notes.triedAt && world.time > notes.triedAt + GUIDE_LINE.tries) guideDone(world, notes, "try");
  if (notes.turned && world.time > notes.noticedAt + GUIDE_LINE.notices) guideDone(world, notes, "notice");
  if (notes.packed && !packed && stored > notes.stored) guideDone(world, notes, "home");
  if (Object.values(hero.skills ?? {}).some(Boolean)) guideDone(world, notes, "skill");
  const kinds = guideThings(hero.kit), hasPlaced = notes.held && (hero.kit?.[notes.held] ?? 0) < notes.heldCount;
  if (hasPlaced || guideTotal(hero.kit) > kinds.reduce((sum, id) => sum + hero.kit[id], 0) || Object.keys(hero.looks?.owned ?? {}).length) guideDone(world, notes, "make");
  Object.assign(notes, { held: hero.holding, heldCount: hero.kit?.[hero.holding] ?? 0 });
  guideKeep(world, notes, `guide at ${region}`);
  Object.assign(notes, { packed, stored });
  if (world.time >= notes.checkAt && !guideKnows(world, notes, "guide make")) {
    notes.checkAt = world.time + GUIDE_LINE.checks;
    const ids = Object.keys(CRAFTS).filter((id) => CRAFTS[id].makes.thing && (guideHasBench(world) ? id !== "bench" : id === "bench"));
    notes.canMake = CRAFTS[ids.find((id) => CRAFTING.check(world, hero, id)?.ok)]?.name.toLowerCase() ?? "";
  }
}

function guideStep(world, notes) {
  const placeOf = ({ id, at = id }) => (typeof at === "function" ? at(world, notes) : at);
  const step = GUIDE_STEPS.find((one) => {
    const { id, when, stays } = one, shown = notes.shown[placeOf(one)];
    if (guideKnows(world, notes, `guide ${id}`) || (when && !when(world, notes))) return false;
    if (stays || !shown || world.time < shown.until) return true;
    return shown.times < GUIDE_LINE.most && world.time > shown.until + GUIDE_LINE.rests;
  });
  if (!step) return "";
  const shown = (notes.shown[placeOf(step)] ??= { times: 0, until: 0 });
  if (world.time >= shown.until) Object.assign(shown, { times: shown.times + 1, until: world.time + GUIDE_LINE.shows });
  return step.text(world, notes);
}

function guideFinds(world, notes) {
  const listed = new Set(GUIDE_FINDS.map(({ first }) => first));
  const others = Object.keys(world.hero.firsts ?? {}).filter((first) => !listed.has(first) && !/^(guide|at) /.test(first)).map((first) => ({ first, art: "other", name: `First ${first}` }));
  return [...GUIDE_FINDS, ...others].map((find) => ({ ...find, isFound: guideKnows(world, notes, find.first) }));
}

function guideNews(world, notes) {
  const found = guideFinds(world, notes).filter(({ isFound }) => isFound);
  const news = notes.found ? found.filter(({ first }) => !notes.found.has(first)) : [];
  notes.found = new Set(found.map(({ first }) => first));
  for (const { first } of news) notes.fresh.add(first);
  return news;
}

function guideSpots(world, notes, wide, isLarge) {
  const scale = wide / MAP.width, high = MAP.height * scale, r = isLarge ? (wide > 500 ? 11 : 8.5) : wide > 150 ? 7.5 : 6;
  const spot = (kind, { x, y }, more) => ({ kind, x: x * scale, y: y * scale, r, ...more });
  const goods = [], friends = [];
  for (const drop of notes.drops.values()) {
    const next = spot("goods", drop, { r: r * 0.85 });
    if (!goods.some(({ x, y }) => Math.hypot(x - next.x, y - next.y) < r * 1.8)) goods.push(next);
  }
  const lanterns = (world.hero.lights ?? []).map((at) => spot("lantern", at, { r: r * 0.5 }));
  [...world.players, ...(world.farOff ?? [])].forEach((player, i) => {
    if (player !== world.hero && !player.gone) friends.push(spot("friend", player, { player, hood: player.hood ?? i, r: r * 0.95 }));
  });
  const you = spot("you", world.hero, { r: r * 1.25, turn: (world.hero.facing ?? 0) + Math.PI / 2 }), people = [you, ...friends];
  for (let pass = 0; pass < 12; pass++) for (let i = 1; i < people.length; i++) for (let j = 0; j < i; j++) {
    const a = people[j], b = people[i], far = Math.hypot(b.x - a.x, b.y - a.y), short = (a.r + b.r) * 0.98 - far;
    if (short <= 0) continue;
    const turn = far > 0.01 ? Math.atan2(b.y - a.y, b.x - a.x) : i * 2.4, back = a === you ? 0 : 0.5;
    Object.assign(a, { x: a.x - Math.cos(turn) * short * back, y: a.y - Math.sin(turn) * short * back });
    Object.assign(b, { x: b.x + Math.cos(turn) * short * (1 - back), y: b.y + Math.sin(turn) * short * (1 - back) });
  }
  const spots = [spot("home", { x: MAP.home.x - 350, y: MAP.home.y - 50 }), ...lanterns, ...goods, ...friends, you];
  for (const one of spots) Object.assign(one, { x: Math.max(one.r, Math.min(wide - one.r, one.x)), y: Math.max(one.r, Math.min(high - one.r, one.y)) });
  return spots;
}

const guideOverlap = (a, b) => Math.max(0, Math.min(a.x + a.w / 2, b.x + b.w / 2) - Math.max(a.x - a.w / 2, b.x - b.w / 2)) * Math.max(0, Math.min(a.y + a.h / 2, b.y + b.h / 2) - Math.max(a.y - a.h / 2, b.y - b.h / 2));

function guideSettle(labels, blocks, wide, high) {
  const taken = [...blocks], edge = 3;
  return labels.map(({ x, y, w, h, room = 0, last }) => {
    const across = room + w / 2 + 2, down = room + h / 2 + 2, spots = room ? [] : [[0, 0]];
    for (const far of [1, 1.6, 2.4, 3.4]) spots.push([0, down * far], [0, -down * far], [across * far, 0], [-across * far, 0], [across * far, down], [-across * far, down], [across * far, -down], [-across * far, -down]);
    if (last) spots.unshift(last);
    let best = null, least = Infinity;
    for (const [dx, dy] of spots) {
      const box = { x: Math.max(w / 2 + edge, Math.min(wide - w / 2 - edge, x + dx)), y: Math.max(h / 2 + edge, Math.min(high - h / 2 - edge, y + dy)), w, h, by: [dx, dy] };
      const over = taken.reduce((sum, other) => sum + guideOverlap(box, other), 0);
      if (over < least) [best, least] = [box, over];
      if (!over) break;
    }
    taken.push(best);
    return best;
  });
}

function guideFade(color) {
  const parts = (hex) => [1, 3, 5].map((at) => parseInt(hex.slice(at, at + 2), 16)), land = parts(GUIDE_LOOK.land);
  return `rgb(${parts(color).map((part, i) => Math.round(part * 0.4 + land[i] * 0.6)).join()})`;
}

function guideLand(canvas, wide, knows, isLarge) {
  const sharp = Math.min(3, globalThis.devicePixelRatio || 1), size = (wide * sharp) / MAP.width, ctx = canvas.getContext("2d");
  const ink = (region, color) => (knows(region) ? color : guideFade(color));
  canvas.width = Math.round(wide * sharp);
  canvas.height = Math.round(MAP.height * size);
  ctx.setTransform(size, 0, 0, size, 0, 0);
  Object.assign(ctx, { lineCap: "round", lineJoin: "round", fillStyle: GUIDE_LOOK.land });
  ctx.fillRect(0, 0, MAP.width, MAP.height);
  const line = (points, width, color) => {
    ctx.beginPath();
    for (const [x, y] of points) ctx.lineTo(x, y);
    Object.assign(ctx, { lineWidth: width, strokeStyle: color });
    ctx.stroke();
  };
  const dot = (x, y, r, color) => {
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
  };
  dot(MAP.home.x, MAP.home.y, MAP.home.r, GUIDE_LOOK.home);
  for (let x = 90; x < MAP.width; x += 180) for (let y = 90; y < MAP.height; y += 180) {
    const region = MAP.regionAt(x, y);
    if (region === "wood" || region === "hill") dot(x, y, 160, ink(region, GUIDE_LOOK[region]));
  }
  ctx.fillStyle = ink("field", GUIDE_LOOK.field);
  for (const { x, y, w, h } of MAP.fields) ctx.fillRect(x, y, w, h);
  ctx.fillStyle = ink("ridge", GUIDE_LOOK.ridge);
  ctx.beginPath();
  for (const [x, y] of MAP.ridge.edge) ctx.lineTo(x, y);
  ctx.lineTo(MAP.width + 200, -200);
  ctx.fill();
  line(MAP.ridge.edge, 110, ink("ridge", GUIDE_LOOK.cliff));
  line(MAP.river.points, MAP.river.half * 2 + 130, GUIDE_LOOK.bank);
  for (const path of MAP.paths) line(path, 130, GUIDE_LOOK.path);
  line(MAP.river.points, MAP.river.half * 2, ink("river", GUIDE_LOOK.water));
  for (const { x, y, length, width, angle } of MAP.bridges) {
    const dx = Math.cos(angle) * length / 2, dy = Math.sin(angle) * length / 2;
    line([[x - dx, y - dy], [x + dx, y + dy]], width, GUIDE_LOOK.plank);
  }
  if (isLarge) for (const { x, y, size: big } of MAP.houses) {
    ctx.fillStyle = GUIDE_LOOK.roof;
    ctx.beginPath();
    ctx.moveTo(x - big * 0.8, y + big * 0.5);
    ctx.lineTo(x, y - big * 0.8);
    ctx.lineTo(x + big * 0.8, y + big * 0.5);
    ctx.fill();
  }
}

const guidePaths = new Map();
function guidePath(d) {
  if (!guidePaths.has(d)) guidePaths.set(d, new Path2D(d));
  return guidePaths.get(d);
}

const guideHood = (hood) => (typeof HOODS === "undefined" ? GUIDE_INKS.hood : HOODS[hood % HOODS.length][0]);

function guideDraw(canvas, spots, wide) {
  const sharp = Math.min(3, globalThis.devicePixelRatio || 1), high = (wide * MAP.height) / MAP.width, ctx = canvas.getContext("2d");
  const width = Math.round(wide * sharp), height = Math.round(high * sharp);
  if (canvas.width !== width || canvas.height !== height) Object.assign(canvas, { width, height });
  ctx.setTransform(sharp, 0, 0, sharp, 0, 0);
  ctx.clearRect(0, 0, wide, high);
  for (const { kind, x, y, r, turn = 0, hood } of spots) {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(turn);
    ctx.scale(r / 12, r / 12);
    ctx.translate(-12, -12);
    Object.assign(ctx, { lineJoin: "round", lineWidth: 3, strokeStyle: GUIDE_LOOK.paper });
    ctx.stroke(guidePath(GUIDE_MARKS[kind][0][0]));
    for (const [d, ink] of GUIDE_MARKS[kind]) {
      ctx.fillStyle = ink === "hood" ? guideHood(hood) : GUIDE_INKS[ink];
      ctx.fill(guidePath(d));
    }
    ctx.restore();
  }
}

function guideMake(tag, name, parent, words) {
  const made = document.createElement(tag);
  if (name) made.className = name;
  if (words) made.textContent = words;
  parent.append(made);
  return made;
}

function guidePicture(shapes, parent, isBlank) {
  const drawn = document.createElementNS("http://www.w3.org/2000/svg", "svg");
  drawn.setAttribute("viewBox", "0 0 24 24");
  drawn.setAttribute("aria-hidden", "true");
  for (const [i, [d, ink]] of shapes.entries()) {
    const path = document.createElementNS("http://www.w3.org/2000/svg", "path");
    path.setAttribute("d", d);
    path.setAttribute("fill", GUIDE_INKS[isBlank ? (i ? "unfoundToo" : "unfound") : ink]);
    drawn.append(path);
  }
  parent.append(drawn);
}

function guideBadge({ art, name, hint, isFound }, parent, isNew) {
  const badge = guideMake("li", isFound ? "guide-found" : "guide-blank", parent);
  guidePicture(GUIDE_ART[art], guideMake("i", "guide-disc", badge), !isFound);
  const words = guideMake("span", "guide-words", badge, isFound ? name : hint);
  if (isFound) guideMake("span", "guide-unseen", words, isNew ? ", new" : ", found");
  else words.prepend(Object.assign(document.createElement("span"), { className: "guide-unseen", textContent: "Not found yet: " }));
  badge.classList.toggle("guide-new", isNew);
}

function guideWrite(line, words) {
  if (line.dataset.words === words) return;
  line.dataset.words = words;
  line.replaceChildren(...words.split(/((?:\[[^\]]+\] ?)*\[[^\]]+\])/).filter(Boolean).map((part) => {
    if (part[0] !== "[") return part;
    const keys = Object.assign(document.createElement("span"), { className: "guide-keys" });
    for (const [, name] of part.matchAll(/\[([^\]]+)\]/g)) keys.append(Object.assign(document.createElement("kbd"), { textContent: name, className: "is-shown" }), " ");
    keys.lastChild.remove();
    return keys;
  }));
}

const guideSheet = () => document.querySelector(".sheet:not([hidden])");
const guideBox = (id) => {
  const box = document.getElementById(id)?.getBoundingClientRect();
  return box?.height ? box : null;
};

const GUIDE = {
  isOpen: false,

  mount(element, world) {
    GUIDE.world = world;
    GUIDE.notes = guideNotes(world);
    GUIDE.listed = GUIDE.known = "";
    GUIDE.queue = [];
    if (GUIDE.root !== element) GUIDE.build(element);
    GUIDE.show(false);
    GUIDE.refresh();
  },

  build(element) {
    element.replaceChildren();
    element.classList.add("guide");
    const line = guideMake("p", "guide-line", element), news = guideMake("p", "guide-news", element);
    for (const spoken of [line, news]) spoken.setAttribute("role", "status");
    const small = guideMake("button", "guide-small", element);
    small.type = "button";
    small.setAttribute("aria-expanded", "false");
    small.setAttribute("aria-keyshortcuts", "M");
    const window = guideMake("span", "guide-window", small), strip = guideMake("span", "guide-strip", small, "Map");
    const fresh = guideMake("span", "guide-count", strip);
    guideMake("kbd", "", strip, "M").setAttribute("aria-hidden", "true");
    guidePicture([["M13 3h8v8l-3-3-4 4-2-2 4-4zM11 21H3v-8l3 3 4-4 2 2-4 4z", "bark"]], strip);
    const large = guideMake("section", "guide-large", element);
    Object.assign(large, { hidden: true });
    for (const [name, value] of [["role", "dialog"], ["aria-modal", "true"], ["aria-label", "Map and journal"]]) large.setAttribute(name, value);
    const inside = guideMake("div", "guide-inside", large), top = guideMake("header", "guide-top", inside), body = guideMake("div", "guide-body", inside);
    guideMake("h2", "", top, "The valley");
    const close = guideMake("button", "guide-close", top);
    Object.assign(close, { type: "button", title: "Close (Esc)" });
    close.setAttribute("aria-label", "Close");
    close.append(typeof screenIcon === "undefined" ? "Close" : screenIcon("cross", 18));
    body.tabIndex = -1;
    const chart = guideMake("div", "guide-chart", body), map = guideMake("div", "guide-map", chart), key = guideMake("ul", "guide-key", chart);
    const smallLand = guideMake("canvas", "", window), smallDots = guideMake("canvas", "", window);
    const largeLand = guideMake("canvas", "", map), pulse = guideMake("span", "guide-pulse", map), largeDots = guideMake("canvas", "", map);
    const you = guideMake("span", "guide-you", map, "You");
    const places = Object.entries(GUIDE_PLACES).map(([id, { x, y }]) => ({ id, x, y, label: guideMake("span", "guide-place", map) }));
    const journal = guideMake("div", "guide-journal", body), head = guideMake("div", "guide-head", journal);
    guideMake("h2", "", head, "Journal");
    const count = guideMake("span", "", head), bar = guideMake("div", "guide-bar", journal), fill = guideMake("i", "", bar), next = guideMake("p", "guide-next", journal), finds = guideMake("div", "", journal);
    Object.assign(GUIDE, { root: element, line, news, small, window, body, fresh, large, close, map, key, pulse, you, smallLand, smallDots, largeLand, largeDots, places, count, fill, nextLine: next, finds, friends: new Map(), wide: 0, largeWide: 0, narrow: matchMedia("(max-width: 700px)") });

    small.onclick = (event) => GUIDE.show(true, { byPointer: event.detail > 0 });
    close.onclick = () => GUIDE.show(false);
    large.addEventListener("click", (event) => { if (event.target === large) GUIDE.show(false); });
    addEventListener("keydown", (event) => { if (event.key === "Escape") GUIDE.show(false); }, true);
    addEventListener("keydown", (event) => {
      if ((typeof keyLetter === "undefined" ? event.code !== "KeyM" : keyLetter(event) !== "m") || event.repeat || event.ctrlKey || event.metaKey || event.altKey || /^(INPUT|SELECT|TEXTAREA)$/.test(event.target?.tagName)) return;
      GUIDE.show(!GUIDE.isOpen);
    });
    addEventListener("resize", () => { GUIDE.largeWide = 0; GUIDE.wide = 0; });
  },

  show(isOpen, { byPointer = false } = {}) {
    if (isOpen === GUIDE.isOpen) return;
    if (isOpen) {
      const { activeElement } = document;
      GUIDE.back = byPointer || activeElement === document.body ? null : activeElement;
    }
    GUIDE.isOpen = isOpen;
    GUIDE.large.hidden = !isOpen;
    GUIDE.small.setAttribute("aria-expanded", String(isOpen));
    document.body.classList.toggle("guide-open", isOpen);
    for (const behind of [GUIDE.small, ...["top", "bag", "holding", "touch"].map((id) => document.getElementById(id))]) if (behind) behind.inert = isOpen;
    if (isOpen) {
      GUIDE.largeWide = 0;
      GUIDE.queue = [];
      GUIDE.body.scrollTop = 0;
      GUIDE.body.focus({ preventScroll: true });
      return GUIDE.refresh();
    }
    GUIDE.notes.fresh.clear();
    if (GUIDE.back?.isConnected) GUIDE.back.focus({ preventScroll: true });
    else document.activeElement?.blur();
  },

  next() {
    const goal = GUIDE.world?.hero && guideGoal(GUIDE.world, GUIDE.notes);
    return goal ? goal.text : "Go where you like. Everything in the journal is found.";
  },

  knows(id) { return id === "home" || guideKnows(GUIDE.world, GUIDE.notes, `guide at ${id}`); },

  refresh() {
    const { world, notes } = GUIDE;
    if (!world?.hero) return;
    if (notes.hero !== world.hero) Object.assign(notes, { hero: world.hero, from: { x: world.hero.x, y: world.hero.y } });
    guideWatch(world, notes);
    const news = guideNews(world, notes), sheet = guideSheet();
    GUIDE.fit();
    const known = Object.keys(GUIDE_PLACES).filter(GUIDE.knows).join();
    if (known !== GUIDE.known || !GUIDE.wide) {
      Object.assign(GUIDE, { known, largeWide: 0, wide: GUIDE.window.clientWidth });
      guideLand(GUIDE.smallLand, GUIDE.wide, GUIDE.knows);
    }
    if (!GUIDE.isOpen) GUIDE.queue.push(...news);
    GUIDE.tellNews(Boolean(sheet));
    guideWrite(GUIDE.line, GUIDE.isOpen || sheet ? "" : guideStep(world, notes));
    if (GUIDE.isOpen) GUIDE.refreshLarge();
    else guideDraw(GUIDE.smallDots, guideSpots(world, notes, GUIDE.wide), GUIDE.wide);
  },

  fit() {
    const isHigh = guideDevice() === "touch" || GUIDE.narrow.matches, bag = guideBox("bag"), touch = guideBox("touch");
    if (GUIDE.isHigh !== isHigh) {
      GUIDE.isHigh = isHigh;
      GUIDE.wide = 0;
      GUIDE.root.classList.toggle("guide-high", isHigh);
    }
    const now = [bag ? `${Math.round(bag.bottom)}px` : "", touch ? `${Math.round(innerHeight - touch.top)}px` : ""];
    if (now.join() === GUIDE.fitted) return;
    GUIDE.fitted = now.join();
    ["--guide-under", "--guide-over"].forEach((name, i) => (now[i] ? GUIDE.root.style.setProperty(name, now[i]) : GUIDE.root.style.removeProperty(name)));
  },

  tellNews(isBusy) {
    const { fresh } = GUIDE.notes, now = performance.now(), count = fresh.size ? `${fresh.size} new` : "";
    if (GUIDE.fresh.textContent !== count || !GUIDE.small.hasAttribute("aria-label")) {
      GUIDE.fresh.textContent = count;
      GUIDE.small.setAttribute("aria-label", `Map and journal${count && `, ${count}`}`);
    }
    if (GUIDE.isOpen || isBusy || now > GUIDE.newsUntil) {
      GUIDE.news.replaceChildren();
      GUIDE.newsUntil = Infinity;
    }
    if (GUIDE.isOpen || isBusy || !GUIDE.queue.length || GUIDE.news.firstChild) return;
    const { art, name } = GUIDE.queue.shift();
    guidePicture(GUIDE_ART[art], guideMake("i", "guide-disc", GUIDE.news));
    guideMake("b", "", guideMake("span", "", GUIDE.news, "New in your journal "), name);
    GUIDE.newsUntil = now + GUIDE_LINE.news * 1000;
  },

  refreshLarge() {
    const { world, notes } = GUIDE, finds = guideFinds(world, notes), goal = GUIDE.next(), hasNew = finds.map(({ first, isFound }) => `${first}${isFound}${notes.fresh.has(first)}`).join();
    if (GUIDE.goalShown !== goal) GUIDE.nextLine.replaceChildren(Object.assign(document.createElement("b"), { textContent: "Next" }), ` ${GUIDE.goalShown = goal}`);
    if (hasNew !== GUIDE.listed) {
      GUIDE.listed = hasNew;
      GUIDE.list(finds);
    }
    if (!GUIDE.largeWide) {
      GUIDE.largeWide = GUIDE.map.clientWidth;
      guideLand(GUIDE.largeLand, GUIDE.largeWide, GUIDE.knows, true);
      for (const place of GUIDE.places) {
        const isKnown = GUIDE.knows(place.id);
        place.label.textContent = isKnown ? GUIDE_PLACES[place.id].name : "?";
        place.label.classList.toggle("guide-unknown", !isKnown);
        place.size = place.last = null;
      }
      for (const friend of GUIDE.friends.values()) friend.size = friend.last = null;
      GUIDE.youAt = { label: GUIDE.you };
    }
    GUIDE.placeLabels(guideSpots(world, notes, GUIDE.largeWide, true));
  },

  placeLabels(spots) {
    const { places, friends, map, largeWide: wide } = GUIDE, scale = wide / MAP.width, high = MAP.height * scale;
    guideDraw(GUIDE.largeDots, spots, wide);
    const home = spots.find(({ kind }) => kind === "home"), you = spots.find(({ kind }) => kind === "you"), others = spots.filter(({ player }) => player?.name);
    for (const [player, { label }] of friends) if (!others.some((spot) => spot.player === player)) { label.remove(); friends.delete(player); }
    for (const { player } of others) {
      if (!friends.has(player)) friends.set(player, { label: guideMake("span", "guide-friend", map) });
      const friend = friends.get(player);
      if (friend.label.textContent !== player.name) Object.assign(friend, { size: null }).label.textContent = player.name;
    }
    const around = ({ x, y, r }) => ({ x, y, room: r });
    const items = [
      { own: GUIDE.youAt, ...around(you) },
      ...places.map((own) => ({ own, ...(own.id === "home" ? around(home) : { x: own.x * scale, y: own.y * scale }) })),
      ...others.map((spot) => ({ own: friends.get(spot.player), ...around(spot) })),
    ];
    for (const { own } of items) own.size ??= { w: own.label.offsetWidth, h: own.label.offsetHeight };
    const blocks = spots.map(({ x, y, r }) => ({ x, y, w: r * 2, h: r * 2 }));
    guideSettle(items.map(({ own, ...at }) => ({ ...at, ...own.size, last: own.last })), blocks, wide, high).forEach(({ x, y, by }, i) => {
      const { own } = items[i];
      own.last = by;
      own.label.style.transform = `translate(${Math.round(x - own.size.w / 2)}px, ${Math.round(y - own.size.h / 2)}px)`;
    });
    Object.assign(GUIDE.pulse.style, { left: `${you.x}px`, top: `${you.y}px`, width: `${you.r * 2}px`, height: `${you.r * 2}px` });
    GUIDE.listKey(new Set(spots.map(({ kind }) => kind)));
  },

  listKey(kinds) {
    const isAllKnown = Object.keys(GUIDE_PLACES).every(GUIDE.knows), now = `${[...kinds].join()}${isAllKnown}`;
    if (now === GUIDE.keyed) return;
    GUIDE.keyed = now;
    GUIDE.key.replaceChildren();
    for (const [kind, words] of Object.entries(GUIDE_KEY)) if (kinds.has(kind)) {
      const row = guideMake("li", "", GUIDE.key);
      guidePicture(GUIDE_MARKS[kind], row);
      row.append(words);
    }
    if (isAllKnown) return;
    const row = guideMake("li", "", GUIDE.key);
    guideMake("span", "guide-unknown", row, "?");
    row.append("Not visited yet");
  },

  list(finds) {
    const found = finds.filter(({ isFound }) => isFound).length;
    GUIDE.count.textContent = found === finds.length ? `All ${found} found` : `${found} of ${finds.length} found`;
    GUIDE.fill.style.width = `${(found / finds.length) * 100}%`;
    GUIDE.finds.replaceChildren();
    for (const [title, arts] of GUIDE_GROUPS) {
      const some = finds.filter(({ art }) => arts.includes(art));
      if (!some.length) continue;
      guideMake("h3", "", GUIDE.finds, title);
      const badges = guideMake("ul", "guide-badges", GUIDE.finds);
      for (const find of some) guideBadge(find, badges, GUIDE.notes.fresh.has(find.first));
    }
  },
};
