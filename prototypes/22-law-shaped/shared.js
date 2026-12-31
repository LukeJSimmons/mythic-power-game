const SHARED_PLAY = { quiet: 0.5, name: 16, profiles: 500, tries: 80, hoods: 6, goods: 1e6 };
const SHARED_DOWN = { waits: 12, comes: 900, settles: 1.5 };
const SHARED_ALIKE = { lawId: 3, bendId: 3, shapeId: 1, movementId: 1, reactionId: 0.5 };
const SHARED_STILL = { x: 0, y: 0, aim: 0, distance: 200, hit: false, dash: false };

const sharedPlain = (value) => (value !== null && typeof value === "object" && !Array.isArray(value) ? value : {});
const sharedCut = (name, most) => [...name].slice(0, most).join("").trim();
const sharedName = (name) => (typeof name === "string" ? sharedCut(name.slice(0, 200).normalize("NFC").replace(/[\u115F\u1160\u3164\uFFA0]/g, "").replace(/[^\p{L}\p{M}\p{N} '._-]/gu, "").replace(/(\p{M}{2})\p{M}+/gu, "$1").replace(/^\p{M}+/u, "").replace(/ +/g, " ").trim(), SHARED_PLAY.name) : "");
const sharedIsKey = (key) => typeof key === "string" && /^[a-z0-9]{16,64}$/.test(key);
const sharedIsSame = (one, other) => one.toLowerCase() === other.toLowerCase();
const sharedGoods = (goods) => Object.fromEntries(Object.entries(sharedPlain(goods)).filter(([, count]) => Number.isFinite(count) && count > 0).map(([item, count]) => [item, Math.min(SHARED_PLAY.goods, count)]));
const sharedNumber = (value) => (Number.isFinite(value) ? value : undefined);

const sharedGot = (got) => Object.fromEntries(Object.entries(sharedPlain(got)).filter(([item, one]) => goodsIsKnown(item) && typeof one?.from === "string" && Number.isFinite(one.at)).map(([item, { from, at }]) => [item, { from: from.slice(0, 40), at }]));
const sharedWorn = (worn) => Object.fromEntries(Object.entries(sharedPlain(worn)).filter(([id, list]) => Object.hasOwn(CRAFT_WEARS, itemKind(id)) && Array.isArray(list)).map(([id, list]) => [id, list.filter((wear) => wear > 0 && Number.isFinite(wear)).slice(0, CRAFT.most)]));

function sharedProfile(raw) {
  const { name, hood, x, y, power, pack, stores, seller, earned, skills, firsts, kit, looks, worn, got, carried, paced, hp, meal, mealPace, strideUntil } = sharedPlain(raw);
  const isPlaced = Number.isFinite(x) && Number.isFinite(y) && x >= 0 && y >= 0 && x <= MAP.width && y <= MAP.height && !MAP.isWall(x, y);
  return {
    name: sharedName(name) || "Friend", hood: sharedNumber(hood) ?? 0, power, ...(isPlaced ? { x, y } : { x: MAP.start.x, y: MAP.start.y }), pack: sharedGoods(pack), stores: sharedGoods(stores), seller: sharedNumber(seller), kit: sharedGoods(kit),
    earned: Math.max(0, sharedNumber(earned) ?? 0), skills: { ...sharedPlain(skills) }, firsts: { ...sharedPlain(firsts) }, looks: { ...sharedPlain(looks) }, worn: sharedWorn(worn), got: sharedGot(got), ...(itemIsKnown(carried) && { carried }),
    paced: sharedNumber(paced), hp: sharedNumber(hp), meal: sharedNumber(meal), mealPace: sharedNumber(mealPace), strideUntil: sharedNumber(strideUntil),
  };
}

function sharedTidy(save) {
  const things = save.things.filter((thing) => thing && Object.hasOwn(KINDS, thing.kind) && Number.isFinite(thing.x) && Number.isFinite(thing.y));
  const profiles = Object.fromEntries(Object.entries(sharedPlain(save.profiles)).filter(([key]) => sharedIsKey(key)).map(([key, one]) => [key, sharedProfile(one)]));
  return { ...save, things, profiles, offers: (Array.isArray(save.offers) ? save.offers : []).filter((one) => one && tradeIsKnown(one.give) && tradeIsKnown(one.want) && one.give !== one.want && [one.id, one.seller, one.count, one.wantCount].every(Number.isFinite)), board: (Array.isArray(save.board) ? save.board : []).filter((one) => one && [one.give, one.want].some(Boolean) && [one.give, one.want].every((item) => item === "" || tradeIsKnown(item)) && one.give !== one.want && [one.id, one.seller].every(Number.isFinite)), hero: { x: MAP.start.x, y: MAP.start.y, own: {}, power: sharedPlain(save.hero).power } };
}

function sharedInput(message) {
  const { x, y, aim, distance, hit, dash, turn } = message;
  if (![x, y, aim, distance].every(Number.isFinite) || !Number.isSafeInteger(turn) || turn < 0) return null;
  const size = Math.max(1, Math.hypot(x, y));
  if (!Number.isFinite(size)) return null;
  return { x: x / size, y: y / size, aim: Math.atan2(Math.sin(aim), Math.cos(aim)), distance: clamp(distance, 0, 2000), hit: hit === true, dash: dash === true };
}

class SharedValley extends Valley {
  constructor({ random = Math.random, save = null } = {}) {
    const tidied = save && sharedTidy(goodsPlainSave(save));
    super(randomPower(random), { random, save: tidied });
    this.profiles = new Map(Object.entries(tidied?.profiles ?? {}));
    this.keys = new Map();
    this.folk = this.profiles.size;
    this.sellerNext = Math.max(0, ...[...this.profiles.values()].map(({ seller }) => seller ?? 0)) + 1;
    this.bodies = this.bodies.filter((body) => body !== this.hero && body.keeper !== this.hero);
    this.rest();
  }

  rest() {
    Object.assign(this, { later: [], falling: [], misses: [], marks: [], pausedAt: Date.now() });
    this.bonds.clear();
    this.threats.clear();
    this.lookRound();
  }

  freshPower() {
    const taken = [...this.profiles.values()].map(({ power }) => findPower(power)).filter(Boolean), ids = new Set(taken.map(({ id }) => id));
    const alike = (power) => taken.reduce((sum, other) => sum + Object.entries(SHARED_ALIKE).reduce((part, [key, worth]) => part + (power[key] === other[key] ? worth : 0), 0), 0);
    let best = null, least = Infinity;
    for (let i = 0; i < SHARED_PLAY.tries || !best; i++) {
      const power = randomPower(this.random), cost = alike(power);
      if (!ids.has(power.id) && cost < least) [best, least] = [power, cost];
    }
    return best;
  }

  // A friend whose browser forgot them, or whose host moved to a new address, comes with a new key.
  known(key, name) {
    if (this.profiles.has(key)) return null;
    const called = sharedName(name), here = new Set(this.keys.values());
    const [found] = [...this.profiles].filter(([other, profile]) => !here.has(other) && sharedIsSame(profile.name, called)).sort(([, a], [, b]) => b.earned - a.earned);
    if (!found) return null;
    const { earned, paced } = found[1], copy = { earned, paced };
    GROW.repace(copy);
    return { key: found[0], name: found[1].name, level: GROW.levelOf(copy) };
  }

  claim(key, name) {
    const found = sharedIsKey(key) && this.known(key, name);
    if (!found) return false;
    this.profiles.set(key, this.profiles.get(found.key));
    this.profiles.delete(found.key);
    return true;
  }

  whyNot(key, name) {
    if (!sharedIsKey(key) || this.keyed(key)) return "again";
    if (this.profiles.has(key)) return "";
    return !sharedName(name) ? "name" : this.profiles.size >= SHARED_PLAY.profiles ? "full" : "";
  }

  freeName(key, name) {
    const taken = [...this.profiles].filter(([other]) => other !== key).map(([, profile]) => profile.name);
    if (!taken.some((other) => sharedIsSame(other, name))) return name;
    for (let n = 2; ; n++) {
      const next = `${sharedCut(name, SHARED_PLAY.name - 1 - String(n).length)} ${n}`;
      if (!taken.some((other) => sharedIsSame(other, next))) return next;
    }
  }

  freeHood(wanted) {
    const worn = this.players.map(({ hood }) => hood % SHARED_PLAY.hoods), count = (hood) => worn.filter((one) => one === hood).length;
    const hoods = Array.from({ length: SHARED_PLAY.hoods }, (_, i) => (wanted + i) % SHARED_PLAY.hoods);
    return hoods.reduce((best, hood) => (count(hood) < count(best) ? hood : best));
  }

  enter(key, name) {
    if (this.whyNot(key, name)) return null;
    let profile = this.profiles.get(key);
    if (!this.players.length) this.time += Math.max(0, (Date.now() - this.pausedAt) / 1000);
    if (!profile) {
      profile = sharedProfile({ name, hood: this.profiles.size, power: this.freshPower().id, paced: GROW_PACE });
      this.profiles.set(key, profile);
      this.folk = this.profiles.size;
    }
    profile.name = this.freeName(key, sharedName(name) || profile.name);
    const power = findPower(profile.power) ?? this.freshPower();
    profile.power = power.id;
    profile.seller ??= this.sellerNext++;
    const { x, y, earned, skills, firsts, pack, stores, seller, kit, looks, worn, got, carried, paced, meal, mealPace, strideUntil, hp } = profile;
    const hero = this.addPlayer(power, { name: profile.name, hood: this.freeHood(profile.hood), earned, skills: { ...skills }, firsts: { ...firsts }, pack: { ...pack }, stores: { ...stores }, seller, kit: { ...kit }, looks: structuredClone(looks), input: { ...SHARED_STILL } , worn: { ...worn }, got: { ...got }, carried: carried ?? null });
    Object.assign(hero, { x, y, heard: 0, heardAt: this.time, hp: clamp(hp ?? hero.maxHp, 1, hero.maxHp) });
    if (meal > 0 && mealPace > 0) Object.assign(hero, { meal, mealPace });
    if (strideUntil > this.time) hero.strideUntil = strideUntil;
    GROW.repace(Object.assign(hero, { paced }));
    skillTidy(hero);
    RECIPES.settle(this, hero);
    RECIPES.restore(hero);
    this.keys.set(hero, key);
    this.lookRound();
    return hero;
  }

  keyed(key) { return this.players.find((hero) => this.keys.get(hero) === key); }

  keep(hero) {
    const { name, x, y, power, pack, stores, seller, earned, skills, firsts, kit, looks, worn, got, carried, hp, meal, mealPace, strideUntil } = hero, key = this.keys.get(hero);
    const raw = { name, hood: this.profiles.get(key)?.hood ?? hero.hood, x: Math.round(x), y: Math.round(y), power: power.id, pack, stores, seller, earned, skills, firsts, kit, looks, worn, got, carried, hp: Math.ceil(hp), meal, mealPace, strideUntil, paced: GROW_PACE };
    this.profiles.set(key, structuredClone(sharedProfile(raw)));
  }

  leave(hero) {
    if (!this.players.includes(hero)) return;
    if (hero.down) DANGER.fall(this, hero);
    this.keep(hero);
    hero.gone = true;
    this.bodies = this.bodies.filter((body) => body !== hero && body.keeper !== hero);
    this.later = this.later.filter((due) => due.hero !== hero);
    this.misses = this.misses.filter((miss) => miss.hero !== hero);
    for (const body of this.bodies) if (body.by === hero) body.by = null;
    this.keys.delete(hero);
    if (!this.players.length) this.rest();
  }

  hear(hero, message) {
    if (message.type === "skill") return this.practise(hero, message);
    const input = message.type === "input" && sharedInput(message);
    if (!input || message.turn <= hero.heard) return;
    const { hit, dash } = hero.input ?? SHARED_STILL;
    hero.input = { ...input, hit: input.hit || hit, dash: input.dash || dash };
    Object.assign(hero, { heard: message.turn, heardAt: this.time });
  }

  craft(hero, action) {
    const { do: what, id = null, way, of, x, y, angle = 0, give, want, count, wantCount, offer } = action ?? {};
    const isTrade = TRADING.knows(what);
    const isStore = (what === "store" && id === null) || (["store", "takeOut"].includes(what) && CRAFT_GOODS.includes(id));
    if (!isTrade && !isStore && (!["make", "hold", "place", "carry", "throw", "eat", "wear", "take", "lay", "lift", "rig", "mount", "glow", "settle", "grab"].includes(what) || (id !== null && (typeof id !== "string" || !Object.hasOwn(CRAFTS, itemKind(id)))))) return { ok: false, why: "" };
    if (what === "place" && ![x, y, angle].every(Number.isFinite)) return { ok: false, why: "" };
    let answer = null;
    this.as(hero, () => { answer = CRAFTING.act(this, hero, isTrade ? { do: what, give, want, count, wantCount, offer } : { do: what, id, way, of, x, y, angle }); });
    return { ok: Boolean(answer?.ok), why: String(answer?.why ?? "") };
  }

  credit(seller, item, count) {
    if (this.players.some((hero) => hero.seller === seller)) return super.credit(seller, item, count);
    const profile = [...this.profiles.values()].find((one) => one.seller === seller);
    if (profile) tradeStore(profile, item, count);
  }

  practise(hero, { id, learn }) {
    if (typeof id !== "string" || !Object.hasOwn(SKILLS, id) || !MAP.isHome(hero.x, hero.y)) return false;
    return learn === true ? skillLearn(hero, id) : skillForget(hero, id);
  }

  step(dt) {
    if (!this.players.length) return;
    for (const hero of this.players) if (this.time - hero.heardAt > SHARED_PLAY.quiet) hero.input = { ...SHARED_STILL, aim: hero.facing };
    super.step(dt);
    for (const hero of this.players) {
      if (hero.input) Object.assign(hero.input, { hit: false, dash: false });
      if (!hero.down && hero.fellAt !== undefined) Object.assign(hero, { fellAt: undefined, homeAt: undefined });
    }
  }

  earn(body, cause) {
    const makers = this.players.filter((hero) => hero !== body.by && !hero.down && skillHas(hero, "handOn") && body.dials[hero.law]?.by === hero);
    super.earn(body, cause);
    for (const hero of makers) this.as(hero, () => SKILLS.handOn.broke(this, hero, body));
  }

  falls(hero) {
    hero.fellAt ??= this.time;
    const age = this.time - hero.fellAt, isWaiting = age < SHARED_DOWN.waits && this.players.some((other) => other !== hero && !other.down && gap(other, hero) < SHARED_DOWN.comes);
    if (isWaiting && !(age > SHARED_DOWN.settles && hero.input?.dash)) return void (hero.homeAt = hero.fellAt + SHARED_DOWN.waits);
    DANGER.fall(this, hero);
    Object.assign(hero, { fellAt: undefined, homeAt: undefined });
  }

  // The valley keeps failing to move on, so drop whatever was half done and anything with a broken place.
  recover() {
    this.acting = undefined;
    Object.assign(this, { later: [], falling: [], misses: [], marks: [], gust: null });
    this.bonds.clear();
    this.threats.clear();
    const isWhole = ({ x, y, z, vx, vy }) => [x, y, z, vx, vy].every(Number.isFinite);
    for (const hero of this.players) if (!isWhole(hero)) Object.assign(hero, { x: MAP.start.x, y: MAP.start.y, z: 0, vx: 0, vy: 0, vz: 0, dials: {}, timers: {}, dashing: false });
    this.bodies = this.bodies.filter((body) => isWhole(body) && Object.hasOwn(KINDS, body.kind));
  }

  save() {
    for (const hero of this.players) this.keep(hero);
    const { x, y } = MAP.start;
    return { ...super.save(), hero: { x, y, power: this.hero.power.id, own: {} }, profiles: Object.fromEntries(this.profiles) };
  }
}
