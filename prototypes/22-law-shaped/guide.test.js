const test = require("node:test");
const assert = require("node:assert");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");
require("./load.js");
for (const file of ["screen.js", "controls.js", "guide.js"]) vm.runInThisContext(fs.readFileSync(path.join(__dirname, file), "utf8"), file);
const { Valley, MAP, GROW_PAYS, findPower, makeRandom, guideNotes, guideWatch, guideStep, guideFinds, guideKnows, GUIDE_LINE, GUIDE_FINDS, GUIDE_PLACES, guideNews, guideSpots, guideSettle, CRAFTING, DANGER, GROW_COSTS, guidePinned, RECIPES, Controls, KEEPER, notesForLuke, keyLetter, learnKey, keyName } = vm.runInThisContext("({ Valley, MAP, GROW_PAYS, findPower, makeRandom, guideNotes, guideWatch, guideStep, guideFinds, guideKnows, GUIDE_LINE, GUIDE_FINDS, GUIDE_PLACES, guideNews, guideSpots, guideSettle, CRAFTING, DANGER, GROW_COSTS, guidePinned, RECIPES, Controls, KEEPER, notesForLuke, keyLetter, learnKey, keyName })");

const POWER = "weight-" + Object.keys(vm.runInThisContext("BENDS"))[0];
const BASICS = ["walk", "power", "notice", "dash", "try", "home"], taught = (...more) => Object.fromEntries([...BASICS, ...more].map((id) => [`guide ${id}`, true]));
const make = (save) => new Valley(findPower(POWER), { random: makeRandom(3), save });
const begin = (save) => { const world = make(save); return { world, notes: guideNotes(world) }; };
const look = ({ world, notes }) => { guideWatch(world, notes); return guideStep(world, notes); };
const walk = ({ world, notes }) => { for (let i = 0; i < 10; i++) { world.hero.x += 60; guideWatch(world, notes); } };

test("the lines come one at a time and leave once done", () => {
  const game = begin(), { world } = game;
  assert.match(look(game), /^Walk/);
  walk(game);
  assert.ok(look(game).endsWith(world.hero.power.text.hit));
  const tree = world.bodies.find(({ kind }) => kind === "tree");
  world.as(world.hero, () => world.change(tree, "weight", 1, 5));
  assert.match(look(game), /heavy/);
  world.time += GUIDE_LINE.notices + 1;
  assert.match(look(game), /dash/);
  world.hero.dashing = true;
  assert.ok(look(game).endsWith(world.hero.power.text.tip));
  world.hero.dashing = false;
  world.time += GUIDE_LINE.tries + 1;
  assert.match(look(game), /walk over the pieces/);
  world.hero.pack.wood = 2;
  assert.match(look(game), /home/);
  Object.assign(world.hero, { x: MAP.home.x, y: MAP.home.y });
  assert.ok(CRAFTING.act(world, world.hero, { do: "store", id: null }).ok);
  assert.equal(look(game), "");
});

test("a felled log nearby is worth knocking home, and the first change is named as it is now", () => {
  const game = begin(), { world, notes } = game, { hero } = world;
  const tree = world.bodies.find(({ kind }) => kind === "tree");
  world.as(hero, () => world.change(tree, "weight", 1, 5));
  assert.match(look(game), /heavy/);
  world.as(hero, () => world.change(tree, "weight", -2, 5));
  assert.match(look(game), /light/);
  for (const id of ["walk", "power", "notice", "dash", "try"]) notes.known[`guide ${id}`] = true;
  world.add("log", hero.x + 100, hero.y, { size: 1, wood: 8, look: "round" });
  assert.match(look(game), /Knock that log home/);
});

test("a state named in one style sheet never reaches another's parts", () => {
  for (const file of ["page.css", "panel.css", "craft-panel.css", "guide.css"]) {
    const loose = fs.readFileSync(path.join(__dirname, file), "utf8").match(/(^|[,}])\s*\.is-[a-z-]+(::?[a-z-]+)?\s*(?=[{,])/gm) ?? [];
    assert.deepEqual(loose, [], file);
  }
});

test("only things in the valley count as changed, not a power's own pieces", () => {
  const game = begin(), { world } = game;
  world.as(world.hero, () => world.change(world.add("stone", world.hero.x, world.hero.y), "weight", 1, 5));
  walk(game);
  assert.ok(look(game).endsWith(world.hero.power.text.hit));
});

test("falling with a full pack doesn't count as bringing it home", () => {
  const game = begin();
  game.world.hero.pack.wood = 2;
  look(game);
  game.world.hero.pack = {};
  look(game);
  assert.ok(!guideKnows(game.world, game.notes, "guide home"));
});

test("optional lines rest, and stop after a few showings", () => {
  const game = begin(), { world } = game;
  world.hero.firsts = taught();
  RECIPES.learn(world, world.hero, ["fence"]);
  let showings = 0, before = "";
  for (let i = 0; i < 2000; i++) {
    world.time += 1;
    const words = look(game);
    if (words && !before) showings++;
    before = words;
  }
  assert.equal(showings, GUIDE_LINE.most);
});

test("what someone has done is saved and not taught again", () => {
  const game = begin();
  walk(game);
  const again = begin(JSON.parse(JSON.stringify(game.world.save())));
  assert.ok(guideKnows(again.world, again.notes, "guide walk"));
  assert.doesNotMatch(look(again), /^Walk/);
});

test("dropped things stay on the map until they're seen to be gone", () => {
  const game = begin(), { world, notes } = game, { x, y } = world.hero;
  const chunk = world.add("chunk", x + 100, y, { item: "wood", dropped: true, by: world.hero, goneAt: world.time + 500 });
  look(game);
  assert.equal(notes.drops.size, 1);
  world.bodies = world.bodies.filter((body) => body !== chunk);
  Object.assign(world.hero, { x: x + 3000 });
  look(game);
  assert.equal(notes.drops.size, 1);
  Object.assign(world.hero, { x });
  look(game);
  assert.equal(notes.drops.size, 0);
});

test("the journal has a place for every first and every region", () => {
  const listed = new Set(GUIDE_FINDS.map(({ first }) => first));
  for (const kind of Object.keys(GROW_PAYS)) assert.ok(listed.has(kind), kind);
  for (const [id, { x, y }] of Object.entries(GUIDE_PLACES)) assert.equal(MAP.regionAt(x, id === "home" ? y - 400 : y), id);
  const { world, notes } = begin();
  world.hero.firsts = { fish: true, "at wood": true, "guide walk": true, kite: true };
  const found = guideFinds(world, notes).filter(({ isFound }) => isFound).map(({ first }) => first);
  assert.deepEqual(found, ["fish", "kite"]);
});

test("goods lost in a fall far from home are marked where it happened", () => {
  const game = begin(), { world, notes } = game, { hero } = world;
  Object.assign(hero, { x: 9500, y: 1200, pack: { wood: 5 } });
  look(game);
  DANGER.fall(world, hero);
  for (let i = 0; i < 10; i++) world.step(1 / 60, { x: 0, y: 0 });
  look(game);
  const [drop] = notes.drops.values();
  assert.ok(Math.hypot(drop.x - 9500, drop.y - 1200) < 60);
});

test("making something is taught until it has been put down", () => {
  const game = begin(), { world, notes } = game, { hero } = world;
  hero.firsts = taught();
  hero.pack = { wood: 9 };
  RECIPES.learn(world, hero, ["fence"]);
  world.add("bench", hero.x + 60, hero.y);
  assert.match(look(game), /^There's something new in Make/);
  CRAFTING.act(world, hero, { do: "make", id: "fence" });
  assert.match(look(game), /^Your fence is ready/);
  CRAFTING.act(world, hero, { do: "hold", id: "fence" });
  look(game);
  assert.ok(!guideKnows(world, notes, "guide make"));
  assert.ok(CRAFTING.act(world, hero, { do: "place", x: hero.x + 150, y: hero.y, angle: 0 }).ok);
  assert.doesNotMatch(look(game), /fence/);
  assert.ok(guideKnows(world, notes, "guide make"));
});

test("only finds made since the page opened are new", () => {
  const { world, notes } = begin();
  world.hero.firsts = { tree: true };
  assert.deepEqual(guideNews(world, notes), []);
  world.hero.firsts.fish = true;
  assert.deepEqual(guideNews(world, notes).map(({ first }) => first), ["fish"]);
  assert.deepEqual(guideNews(world, notes), []);
  assert.deepEqual([...notes.fresh], ["fish"]);
});

test("friends standing together are drawn apart and everyone stays on the map", () => {
  const { world, notes } = begin();
  const { hero } = world;
  for (const [x, y] of [[7000, 5000], [7000, 5000], [7040, 5000], [0, 0], [hero.x + 20, hero.y], [hero.x, hero.y]]) Object.assign(world.addPlayer(findPower(POWER), {}), { x, y });
  const spots = guideSpots(world, notes, 186), friends = spots.filter(({ kind }) => kind === "friend" || kind === "you");
  friends.forEach((a, i) => friends.slice(0, i).forEach((b) => assert.ok(Math.hypot(a.x - b.x, a.y - b.y) > a.r * 1.5)));
  for (const { x, y, r } of spots) assert.ok(x >= r && y >= r && x <= 186 - r && y <= 124 - r);
  assert.equal(spots.at(-1).kind, "you");
});

test("names on the map keep clear of each other and the edges", () => {
  const labels = [[20, 20], [320, 210], [322, 212], [318, 208], [160, 110], [170, 112]].map(([x, y]) => ({ x, y, w: 90, h: 20, room: 9 }));
  const set = guideSettle(labels, [], 331, 221);
  set.forEach((a, i) => {
    assert.ok(a.x >= 45 && a.x <= 286 && a.y >= 10 && a.y <= 211);
    for (const b of set.slice(0, i)) assert.ok(Math.abs(a.x - b.x) >= 90 || Math.abs(a.y - b.y) >= 20);
  });
});

test("a hit that changes nothing yet still counts, and so does the first dash after it", () => {
  const world = new Valley(findPower("pull-store-ring-none-rush"), { random: makeRandom(3) }), game = { world, notes: guideNotes(world) };
  world.seen.hits = GUIDE_LINE.most;
  assert.match(look(game), /dash/);
  world.seen.dashes = 1;
  assert.match(look(game), /^Try this/);
});

test("no line tells anyone what to make or where to go", () => {
  const game = begin(), { hero } = game.world;
  hero.firsts = { ...hero.firsts, ...taught("make", "page") };
  hero.earned = GROW_COSTS[0] + GROW_COSTS[1];
  hero.skills = { broad: true, linger: true };
  hero.stores = { wood: 99 };
  assert.equal(look(game), "");
});

test("the pinned page shows what is held against what it needs", () => {
  const { world } = begin();
  RECIPES.learn(world, world.hero, ["fence"]);
  world.hero.pack = { wood: 2 };
  globalThis.BAGPANEL = { pinned: "bench" };
  assert.equal(guidePinned(world), "Workbench: 2 of 6 wood.");
  delete globalThis.BAGPANEL;
  assert.equal(guidePinned(world), "Nothing pinned.");
});

const controls = () => {
  const listeners = {};
  globalThis.addEventListener = (type, act) => { listeners[type] = act; };
  return Object.assign(new Controls({ addEventListener() {} }, []), { listeners });
};
const pad = (...down) => [{ connected: true, mapping: "standard", axes: [0, 0, 0, 0], buttons: Array.from({ length: 16 }, (_, i) => ({ pressed: down.includes(i), value: 0 })) }];
const readFrom = (one) => one.read(make(), null);

test("a button that closed a panel does nothing in the valley until it's let go", () => {
  const one = controls();
  one.poll(pad(0, 2));
  one.release();
  const held = readFrom(one);
  assert.ok(!held.hit && !held.dash);
  one.poll(pad());
  one.poll(pad(0, 2));
  const again = readFrom(one);
  assert.ok(again.hit && again.dash);
});

test("holding a direction on the pad moves once, waits, then repeats", () => {
  const one = controls(), moves = [];
  one.poll(pad(13));
  for (let now = 0; now < 700; now += 20) if (one.nudge(now)) moves.push(now);
  assert.deepEqual(moves, [0, 380, 520, 660]);
});

test("keys let go when the window loses focus, or when Cmd swallows their release", () => {
  const one = controls();
  for (const letGo of [() => one.listeners.blur(), () => one.keyUp({ key: "Meta" })]) {
    one.key({ code: "KeyD" });
    one.key({ code: "KeyE" });
    readFrom(one);
    const held = readFrom(one);
    assert.ok(held.x > 0 && held.hit);
    letGo();
    const after = readFrom(one);
    assert.ok(after.x === 0 && !after.hit);
  }
  assert.equal(one.key({ code: "KeyS", metaKey: true }), false);
});

test("Ctrl and click on a Mac dashes, as a right click does", () => {
  const one = controls();
  one.mouseDown({ button: 0, ctrlKey: true, offsetX: 1, offsetY: 1 });
  const { hit, dash } = readFrom(one);
  assert.ok(dash && !hit);
});

test("letters follow the keyboard's layout, and its place when it isn't Latin", () => {
  assert.equal(keyLetter({ key: "c", code: "KeyJ" }), "c");
  assert.equal(keyLetter({ key: "\u0441", code: "KeyC" }), "c");
  learnKey({ key: "z", code: "KeyW" });
  assert.equal(keyName("KeyW", "W"), "Z");
});

const storeOf = (kept = {}) => {
  const held = new Map(Object.entries(kept));
  return { getItem: (name) => held.get(name) ?? null, setItem: (name, value) => held.set(name, String(value)), removeItem: (name) => held.delete(name) };
};
const blocked = () => { throw new Error("blocked"); };

test("a damaged save is spotted, kept and never overwritten", () => {
  const good = JSON.stringify(make().save());
  assert.ok(KEEPER.read(storeOf({ [KEEPER.save]: good })).save);
  for (const raw of [good.slice(0, 900), "{}", good.replace(POWER, "gone-gone"), good.replace(/"x":\d+/, '"x":null')]) {
    const store = storeOf({ [KEEPER.save]: raw }), { save, isHurt } = KEEPER.read(store);
    assert.ok(!save && isHurt);
    assert.equal(store.getItem(KEEPER.save), raw);
    assert.ok(KEEPER.setAside(store, raw) && KEEPER.setAside(store, "another"));
    assert.deepEqual([store.getItem(`${KEEPER.hurt}-1`), store.getItem(`${KEEPER.hurt}-2`)], [raw, "another"]);
  }
});

test("blocked storage is noticed instead of breaking", () => {
  const store = { getItem: blocked, setItem: blocked, removeItem: blocked };
  assert.equal(KEEPER.canKeep(store), false);
  assert.equal(KEEPER.canKeep(null), false);
  assert.equal(KEEPER.read(store).save, null);
  assert.equal(KEEPER.setAside(store, "x"), false);
  assert.equal(KEEPER.canKeep(storeOf()), true);
});

test("starting again can be undone, and the undo can be undone", () => {
  const store = storeOf({ [KEEPER.save]: "old" });
  assert.ok(KEEPER.startAgain(store, "old"));
  assert.equal(store.getItem(KEEPER.save), null);
  store.setItem(KEEPER.save, "new");
  assert.ok(KEEPER.bringBack(store));
  assert.deepEqual([store.getItem(KEEPER.save), store.getItem(KEEPER.before)], ["old", "new"]);
});

test("notes for Luke say who, how far and what went wrong", () => {
  const world = make(), words = notesForLuke(world, { words: "Fun!", played: 3900, device: "keys", errors: ["oops"] });
  for (const part of ["Fun!", world.hero.power.id, "Level: 1", "1 h 5 min", "oops"]) assert.ok(words.includes(part), part);
});

test("a quick press is never lost, however fast the screen", () => {
  for (const rate of [60, 90, 120, 144]) {
    const one = controls(), world = make();
    let behind = 0, dashes = 0;
    for (let i = 0; i < 400; i++) {
      if (i % 20 === 7) one.key({ code: "Space" });
      const input = one.read(world);
      one.keep(input, false);
      behind += 1 / rate;
      while (behind >= 1 / 60) {
        dashes += Number(input.dash);
        one.spend(input);
        behind -= 1 / 60;
      }
    }
    assert.equal(dashes, 20, `${rate} a second`);
  }
});

test("a press keeps its aim until used, and none waits through a pause", () => {
  const one = controls(), press = { aim: 1, distance: 90, hit: false, dash: true }, later = { aim: 2, distance: 40, hit: false, dash: false };
  one.keep(press, false);
  one.keep(later, false);
  assert.deepEqual(later, { aim: 1, distance: 90, hit: false, dash: true });
  one.keep({ ...press }, true);
  const after = { aim: 2, distance: 40, hit: false, dash: false };
  one.keep(after, false);
  assert.equal(after.dash, false);
});

test("the map shows lanterns, and friends too far to see", () => {
  const { world, notes } = begin();
  world.hero.lights = [{ x: 4000, y: 3000 }];
  world.farOff = [{ id: "far", name: "Bo", hood: 2, x: 6000, y: 1500 }];
  const spots = guideSpots(world, notes, 200), scale = 200 / MAP.width;
  assert.equal(spots.find(({ kind }) => kind === "lantern").x, 4000 * scale);
  assert.equal(spots.find(({ kind }) => kind === "friend").player.name, "Bo");
});

test("a save from the version before is read, until a new one is started", () => {
  const good = JSON.stringify(new Valley(findPower("weight-store-cone-none-rush")).save());
  const store = storeOf({ [KEEPER.older]: good });
  assert.ok(KEEPER.read(store).save);
  assert.ok(KEEPER.startAgain(store, good));
  assert.equal(KEEPER.read(store).save, null);
  assert.equal(store.getItem(KEEPER.older), good);
});

test("a save from the version with the bag is picked up when there's nothing newer", () => {
  const raw = JSON.stringify(require("./v10-save.json"));
  const store = { getItem: (name) => (name === "one-valley-9" ? raw : null) };
  assert.equal(KEEPER.read(store).raw, raw);
  assert.ok(KEEPER.read(store).save);
});
