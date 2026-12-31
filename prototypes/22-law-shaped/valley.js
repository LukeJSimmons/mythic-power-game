const AREA = 500, AWAKE = 1150, LOOK_ROUND = 0.25, WADE = 0.5, GRIP_OF_REST = 4, TALL_REACH = 0.25;
const DERIVED = new Set(["id", "r", "baseR", "baseMass", "maxHp", "mass", "scale", "pace", "walk", "gravity", "lift", "pull", "bounce", "impact", "flung", "hold", "spring", "ghost", "toughness", "slick", "sticky", "tall", "edge", "bite", "noise", "swelling", "rests", "isFoe", "isHostile", "loose", "rooted", "soft", "walkSpeed", "grip", "windupLeft", "vx", "vy", "vz", "z", "gone", "turnedSolid"]);
const PLACE = {
  width: MAP.width, height: MAP.height, start: MAP.start, drops: [], rocks: [],
  posts: MAP.houses.map(({ x, y, size }) => ({ x, y: y - size * 0.12, r: size * 0.42 })),
};

for (const [kinds, extra] of [[THINGS, { loose: true }], [FOES, {}]])
  for (const [kind, thing] of Object.entries(kinds))
    KINDS[kind] = { ...extra, walkSpeed: 0, ...Object.fromEntries(Object.entries(thing).filter(([, value]) => typeof value !== "function")) };

const areaKey = (x, y) => `${Math.floor(x / AREA)}:${Math.floor(y / AREA)}`;

class Valley extends World {
  constructor(power, { random = Math.random, save: stored = null } = {}) {
    super(findPower(stored?.hero.power) ?? power, { random, waves: false, place: PLACE });
    const save = stored && goodsPlainSave(stored);
    this.areas = new Map();
    this.awake = new Set();
    Object.assign(this, { offers: [...(save?.offers ?? [])], board: [...(save?.board ?? [])], offerNext: save?.offerNext ?? 1 });
    if (save) Object.assign(this, { time: save.time + Math.max(0, (Date.now() - save.at) / 1000), giantNextAt: save.giantNextAt });
    if (save) GIFTING.comeHome(save);
    for (const thing of save?.things ?? MAP.things(random)) this.areaAt(thing.x, thing.y).things.push(thing);
    this.seeded = [...(save?.seeded ?? [])];
    for (const [id, region] of Object.entries(OUTLANDS)) {
      if (this.seeded.includes(id)) continue;
      for (const thing of region.things()) this.areaAt(thing.x, thing.y).things.push(thing);
      this.seeded.push(id);
    }
    for (const area of this.areas.values()) area.sleptAt = save?.time ?? this.time;
    Object.assign(this.hero, { pack: {}, stores: {}, seller: 0, earned: 0, skills: {}, kit: {}, looks: {}, holding: null, carried: null, worn: {}, got: {} }, save?.hero.own);
    if (save && save.hero.x <= MAP.width) Object.assign(this.hero, { x: save.hero.x, y: save.hero.y });
    GROW.repace(this.hero);
    skillTidy(this.hero);
    this.lookRound();
    RECIPES.settle(this, this.hero);
    RECIPES.restore(this.hero);
  }

  areaAt(x, y) {
    const key = areaKey(x, y);
    if (!this.areas.has(key)) this.areas.set(key, { things: [], sleptAt: this.time });
    return this.areas.get(key);
  }

  add(kind, x, y, extra = {}) {
    const body = super.add(kind, x, y, extra);
    if (!extra.size || !body.isFoe) return body;
    Object.assign(body, { baseR: body.baseR * extra.size, baseMass: body.baseMass * extra.size ** 2, maxHp: body.maxHp * extra.size });
    if (extra.hp === undefined) body.hp = body.maxHp;
    this.shape(body);
    return body;
  }

  addPlayer(power, extra = {}) {
    return super.addPlayer(power, { pack: {}, stores: {}, seller: this.players.length, earned: 0, skills: {}, kit: {}, looks: {}, holding: null, worn: {}, got: {}, ...extra });
  }

  lookRound() {
    this.lookAt = this.time + LOOK_ROUND;
    const near = new Set();
    for (const { x, y } of this.players)
      for (let ax = Math.floor((x - AWAKE) / AREA); ax <= Math.floor((x + AWAKE) / AREA); ax++)
        for (let ay = Math.floor((y - AWAKE) / AREA); ay <= Math.floor((y + AWAKE) / AREA); ay++) near.add(`${ax}:${ay}`);
    this.awake = near;
    this.bodies = this.bodies.filter((body) => {
      if (body.kind === "hero" || body.keeper || near.has(areaKey(body.x, body.y))) return true;
      if (body.isFoe && !body.isHostile) this.areaAt(body.x, body.y).things.push(body);
      return false;
    });
    for (const key of near) {
      const area = this.areas.get(key);
      if (!area) continue;
      this.areas.delete(key);
      for (const thing of area.things) this.wakeThing(thing, this.time - area.sleptAt);
    }
    for (const hero of this.players) {
      hero.limit = this.limitOf(hero);
    }
  }

  wakeThing(thing, seconds) {
    const { kind, x, y, ...extra } = thing;
    Object.assign(thing, OUTLAND.drifted(kind, thing, seconds));
    const body = thing.dials ? thing : this.add(kind, thing.x, thing.y, extra);
    if (thing.dials) this.bodies.push(body);
    THINGS[kind]?.wake?.(this, body, seconds);
  }

  harvest(hero, count) {
    const total = count * (hero?.earned === undefined ? 1 : GROW.yieldOf(hero)), part = total % 1;
    return Math.floor(total) + (part && this.random() < part ? 1 : 0);
  }

  give(hero, item, count = 1, from) {
    RECIPES.note(this, hero, item, from);
    hero.pack[item] = (hero.pack[item] ?? 0) + count;
    this.mark({ type: "word", body: hero, text: `+${count} ${goodsWords(item)}`, high: true, life: 0.9 });
  }

  unpack(hero) {
    for (const [item, count] of Object.entries(hero.pack)) goodsAdd(hero.stores, item, count);
    hero.pack = {};
  }

  credit(seller, item, count) {
    const hero = this.players.find((one) => one.seller === seller);
    if (hero) tradeStore(hero, item, count);
  }

  reachesGhost(body) { return ["tree", "boulder", "log", "crop", "fish"].includes(body.kind) && !body.buried; }

  pay(hero, what, amount) { if (hero) GROW.pay(this, hero, what, amount); }

  bars(body, hero = this.acting) { return body.owner !== undefined && hero?.seller !== undefined && body.owner !== hero.seller; }

  announce(body, law, target) {
    if (!this.giving) super.announce(body, law, target);
  }

  change(body, law, target, seconds, passed = false) {
    if (this.bars(body) || THINGS[body.kind]?.workshop) return;
    const hero = this.acting;
    const goal = hero ? this.bySkill(hero, "target", target, body) : target;
    super.change(body, law, goal, hero ? this.bySkill(hero, "seconds", seconds, body) : seconds, passed);
    const dial = body.dials[law];
    if (!dial) return;
    dial.given = Boolean(this.giving);
    if (this.giving) delete dial.by;
    if (hero) Object.assign(dial, { by: hero, law });
  }

  hurt(body, amount, cause, passed) {
    if (!body.made || (cause === "shot" && THINGS[body.kind].breaks)) super.hurt(body, amount, cause, passed);
  }

  push(body, angle, impulse, passed) {
    if (!this.bars(body) && !this.holdsFast(body) && (!body.goods || (passed && !this.striking))) super.push(body, angle, impulse, passed);
  }

  earn(body, cause) {
    const hero = body.by;
    if (body.warning) body.warning.life = 0;
    this.as(hero, () => (THINGS[body.kind] ?? FOES[body.kind])?.broken?.(this, body, cause));
    if (body.isHostile) this.pay(hero, body.kind);
    this.eachSkill(hero, "broke", body);
  }

  skillsOf(hero, hook) { return Object.keys(hero?.skills ?? {}).map((id) => SKILLS[id]).filter((skill) => skill?.[hook]); }

  eachSkill(hero, hook, ...rest) {
    if (hero) for (const skill of this.skillsOf(hero, hook)) this.as(hero, () => skill[hook](this, hero, ...rest));
  }

  bySkill(hero, hook, start, ...rest) {
    return this.skillsOf(hero, hook).reduce((value, skill) => skill[hook](this, hero, ...rest, value), start);
  }

  areaOf(hero, angle, distance) {
    const factor = this.skillsOf(hero, "area").reduce((value, skill) => value * skill.area(this, hero), 1);
    return hero.power.shape.area({ x: hero.x, y: hero.y }, angle, distance, Math.max(1, hero.scale) * (1 + Math.max(0, hero.tall) * TALL_REACH) * factor, false);
  }

  fades(body, { by, law, target }) { if (by) this.eachSkill(by, "ended", body, law, target); }

  strike(blow) {
    blow.struck ??= new Set();
    const before = new Set(blow.again ? [] : blow.struck);
    this.striking = true;
    try { super.strike(blow); }
    finally { this.striking = false; }
    for (const body of blow.struck) {
      if (before.has(body)) continue;
      if (this.bars(body, blow.hero)) this.mark({ type: "word", body, text: ownedRefusal(body), high: false, life: 1.2 });
      else if (THINGS[body.kind]?.station) stationStruck(this, blow.hero, body);
      else THINGS[body.kind]?.struck?.(this, blow.hero, body);
    }
    this.eachSkill(blow.hero, "struck", [...blow.struck].filter((body) => !before.has(body)), blow.area.center, blow);
  }

  mightOf(hero) { return hero?.earned === undefined ? 1 : GROW.mightOf(hero); }

  limitOf(hero) { return hero?.earned === undefined ? 0.8 : GROW.limitOf(hero); }

  turnDials(body, dt) {
    super.turnDials(body, dt);
    if (body.kind === "hero") return;
    for (const [law, dial] of Object.entries(body.dials)) if (!dial.level && !dial.target) delete body.dials[law];
  }

  rise(body, dt) {
    if (craftSprung.has(body)) body.lift = 0;
    super.rise(body, dt);
  }

  isResting(body) {
    if (!body.isFoe || body.isHostile || body.walkSpeed || body.wish || body.z > 0 || body.vz > 0 || body.leanAt !== undefined) return false;
    if (Math.abs(body.vx) + Math.abs(body.vy) > GRIP_OF_REST) return false;
    for (const law in body.dials) return false;
    return !body.turnedSolid;
  }

  think(foe, dt) { FOES[foe.kind].think(this, foe, dt); }

  steady(foe, impulse) { return FOES[foe.kind]?.steady?.(foe, impulse) ?? false; }

  holdsFast(body) { return keysHeldFast(this, body); }

  isCarried(hero) { return this.bodies.some((body) => KINDS[body.kind]?.carries && !body.gone && !body.raised && gap(body, hero) < body.r + 6); }

  meetThing(a, b) {
    const [hero, thing] = a.kind === "hero" ? [a, b] : [b, a];
    if (hero.kind === "hero" && !hero.down && !thing.gone) THINGS[thing.kind]?.touched?.(this, thing, hero);
  }

  travel(body, dt) {
    const { x, y } = body;
    super.travel(body, dt);
    if (body.kind === "shot" || body.ghost || body.keeper || (body.z > 40 && !body.onTop)) return;
    if (body.helm && MAP.isWater(x, y) && !MAP.isWater(body.x, body.y)) {
      if (MAP.isWater(body.x, y)) body.y = y;
      else if (MAP.isWater(x, body.y)) body.x = x;
      else Object.assign(body, { x, y });
    }
    if (body.helm) return void (body.wades = false);
    if (buildingSpans(this, body, { x, y })) return void (body.wades = false);
    if (MAP.isWall(body.x, body.y) && !MAP.isWall(x, y) && MAP.isShelf(x, y)) {
      if (body.kind === "hero") Object.assign(body, { z: SHELF.drop, vz: 0 });
    } else if (MAP.isWall(body.x, body.y) && !MAP.isWall(x, y)) {
      const slidesX = !MAP.isWall(body.x, y), slidesY = !slidesX && !MAP.isWall(x, body.y);
      this.hitWall(body, slidesX ? "vy" : slidesY ? "vx" : undefined);
      Object.assign(body, { x: slidesX ? body.x : x, y: slidesY ? body.y : y });
    }
    body.wades = body.z < 6 && MAP.isWater(body.x, body.y) && !(body.kind === "hero" && this.isCarried(body));
    if (!body.wades || body.kind !== "hero" || body.dashing) return;
    const share = Math.min(1, WADE * Math.max(1, body.scale * (1 + body.tall * 0.8)));
    Object.assign(body, { x: x + (body.x - x) * share, y: y + (body.y - y) * share });
  }

  step(dt, input) {
    if (this.time >= this.lookAt) this.lookRound();
    itemsGive(this);
    super.step(dt, input);
    for (const body of this.bodies) if (body.isFoe && !body.isHostile && !body.gone) THINGS[body.kind]?.step?.(this, body, dt);
    this.bodies = this.bodies.filter((body) => !body.gone);
    for (const hero of this.players) this.eachSkill(hero, "step", dt);
    DANGER.step(this, dt);
    CRAFTING.step(this, dt);
    OUTLAND.step(this, dt);
    GIFTING.step(this, dt);
    UPGRADES.step(this, dt);
    for (const hero of this.players) if (hero.seat && hero.seatedAt !== this.time) hero.seat = null;
    for (const hero of this.players) if (hero.helm && hero.helmedAt !== this.time) hero.helm = null;
    RECIPES.step(this);
    for (const hero of this.players) hero.placing = hero.holding && !hero.down ? CRAFTING.spot(this, hero, hero.input ?? STILL) : null;
    this.over = false;
    for (const hero of this.players) if (hero.down && !foodRallies(this, hero)) this.falls(hero);
  }

  falls(hero) { DANGER.fall(this, hero); }

  save() {
    const plain = (thing) => (thing.dials ? Object.fromEntries(Object.entries(thing).filter(([key, value]) => !DERIVED.has(key) && (key === "home" || ["number", "string", "boolean"].includes(typeof value)) && KINDS[thing.kind][key] !== value)) : thing);
    const loose = this.bodies.filter((body) => body.isFoe && !body.isHostile && !body.gone);
    const { x, y, power, pack, stores, earned, skills, firsts, kit, looks, worn, got, carried } = this.hero;
    return {
      at: Date.now(), time: this.time, offers: this.offers, board: this.board, offerNext: this.offerNext, seeded: this.seeded, giantNextAt: this.giantNextAt,
      hero: { x, y, power: power.id, own: { pack, stores, earned, skills, firsts, kit, looks, worn, got, ...(carried && { carried }), paced: GROW_PACE } },
      things: [...[...this.areas.values()].flatMap(({ things }) => things), ...loose].map(plain).map((thing) => ({ ...thing, x: Math.round(thing.x), y: Math.round(thing.y) })),
    };
  }
}
