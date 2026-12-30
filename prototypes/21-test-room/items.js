const ROOM = { width: 1200, height: 800, pond: { x: 620, y: 80, width: 520, height: 640 },
  posts: [{ x: 940, y: 250, r: 14 }, { x: 690, y: 420, r: 14 }, { x: 960, y: 500, r: 14 }],
};
const ITEMS = {
  campfire: { name: "Campfire", start: [260, 250], reach: 100, mends: 5 },
  trap: { name: "Fish trap", start: [760, 560], reach: 75 },
  raft: { name: "Raft", start: [760, 260], reach: 8 },
};
Object.assign(KINDS, {
  campfire: { r: 24, hp: Infinity, mass: 3, walkSpeed: 0, grip: 500 },
  trap: { r: 28, hp: Infinity, mass: 1.5, walkSpeed: 0, grip: 300 },
  raft: { r: 46, hp: Infinity, mass: 2, walkSpeed: 0, grip: 60 },
  fish: { r: 9, hp: 30, mass: 0.4, walkSpeed: 80, grip: 300, loose: true },
  debris: { r: 13, hp: Infinity, mass: 0.6, walkSpeed: 0, grip: 40 },
  beast: { r: 15, hp: 60, mass: 1, walkSpeed: 120, grip: 700, loose: true },
});
const HEARS = { beast: 300, fish: 90 };
const PADDLE = 320;
const PLAIN_POWER = {
  lawId: "weight", law: LAWS.weight, bend: { start() {}, hit() {} },
  shape: SHAPES.cone, reaction: REACTIONS.none, movement: MOVEMENTS.rush,
};

class RoomWorld extends World {
  constructor({ random = Math.random, fish = 8, beasts = 2, debris = 7 } = {}) {
    super(PLAIN_POWER, { random, waves: false, place: { width: ROOM.width, height: ROOM.height, posts: ROOM.posts, drops: [], rocks: [[420, 620], [470, 660]], start: { x: 400, y: 420 } } });
    this.caught = 0;
    this.laws = {};
    for (const [kind, { start }] of Object.entries(ITEMS)) this.add(kind, ...start, { isItem: true, soft: kind !== "campfire" });
    this.wanted = { fish, beast: beasts, debris };
    this.tend(0);
  }

  item(kind) { return this.bodies.find((body) => body.kind === kind); }

  spawn(kind) {
    const { pond } = ROOM;
    const [x, y] = kind !== "beast"
      ? [pond.x + 30 + this.random() * (pond.width - 60), pond.y + 30 + this.random() * (pond.height - 60)]
      : [60 + this.random() * 420, 40 + this.random() * 100];
    this.add(kind, x, y, { isHostile: kind !== "debris" });
  }

  setLaws(kind, list) { this.laws[kind] = list.filter(([, way]) => way); }

  moveItem(kind, x, y) { Object.assign(this.item(kind), { x, y, vx: 0, vy: 0 }); }

  applyItems() {
    const given = new Map();
    const give = (body, law, way) => {
      const sums = given.get(body) ?? given.set(body, {}).get(body);
      sums[law] = (sums[law] ?? 0) + way;
    };
    for (const [kind, { reach }] of Object.entries(ITEMS)) {
      const item = this.item(kind), laws = this.laws[kind] ?? [];
      const touched = this.bodies.filter((body) => !body.isItem && body.kind !== "shot" && gap(item, body) < item.r + body.r + reach * item.scale);
      for (const body of [item, ...touched]) for (const [law, way] of laws) give(body, law, way);
    }
    for (const [body, sums] of given)
      for (const [law, sum] of Object.entries(sums))
        if (sum) this.change(body, law, clamp(sum, -LIMIT, LIMIT), 0.2);
  }

  ridden() {
    const raft = this.item("raft"), { hero } = this;
    return !hero.down && !hero.dashing && gap(raft, hero) < raft.r ? raft : null;
  }

  step(dt, input = STILL) {
    this.applyItems();
    const raft = this.ridden(), { hero } = this;
    if (raft) {
      const thrust = (PADDLE * dt) / Math.sqrt(raft.mass / KINDS.raft.mass);
      raft.vx += input.x * thrust;
      raft.vy += input.y * thrust;
      Object.assign(hero, { walkSpeed: 0, vx: raft.vx, vy: raft.vy });
    } else hero.walkSpeed = KINDS.hero.walkSpeed;
    const offset = raft && { x: hero.x - raft.x, y: hero.y - raft.y };
    super.step(dt, input);
    this.ramDebris();
    for (const body of this.bodies) if (["raft", "trap", "debris"].includes(body.kind)) this.keepAfloat(body);
    if (raft && !hero.dashing) Object.assign(hero, { x: raft.x + offset.x * 0.9, y: raft.y + offset.y * 0.9 });
    this.tend(dt);
  }

  meetPost(body, post) {
    if (this.speedOf(body) > CRASH) return super.meetPost(body, post);
    const angle = angleTo(post, body), x = Math.cos(angle), y = Math.sin(angle);
    const closing = body.vx * x + body.vy * y;
    if (closing >= 0) return;
    body.vx -= (1 + body.bounce) * closing * x;
    body.vy -= (1 + body.bounce) * closing * y;
  }

  ramDebris() {
    const raft = this.item("raft");
    if (raft.ghost) return;
    for (const piece of this.bodies.filter(({ kind, ghost }) => kind === "debris" && !ghost)) {
      const overlap = raft.r + piece.r - gap(raft, piece);
      if (overlap <= 0) continue;
      const angle = angleTo(raft, piece), x = Math.cos(angle), y = Math.sin(angle);
      piece.x += x * overlap;
      piece.y += y * overlap;
      const closing = (raft.vx - piece.vx) * x + (raft.vy - piece.vy) * y;
      if (closing <= 0) continue;
      const blow = ((1 + raft.bounce) * closing) / (1 / raft.mass + 1 / piece.mass);
      raft.vx -= (blow / raft.mass) * x;
      raft.vy -= (blow / raft.mass) * y;
      piece.vx += (blow / piece.mass) * x;
      piece.vy += (blow / piece.mass) * y;
    }
  }

  keepAfloat(item) {
    const { pond } = ROOM;
    for (const [at, speed, from, size] of [["x", "vx", pond.x, pond.width], ["y", "vy", pond.y, pond.height]]) {
      const kept = clamp(item[at], from + item.r, from + size - item.r);
      if (kept !== item[at]) item[speed] *= -item.bounce;
      item[at] = kept;
    }
  }

  tend(dt) {
    const fire = this.item("campfire"), trap = this.item("trap"), { hero } = this;
    if (gap(fire, hero) < fire.r + hero.r + ITEMS.campfire.reach * fire.scale) hero.hp = Math.min(hero.maxHp, hero.hp + ITEMS.campfire.mends * dt);
    hero.hp = Math.max(1, hero.hp);
    Object.assign(hero, { down: false });
    this.over = false;
    for (const fish of this.bodies.filter(({ kind }) => kind === "fish")) {
      if (fish.ghost || trap.ghost || fish.r >= trap.r || gap(fish, trap) >= trap.r * 0.6) continue;
      this.caught++;
      fish.gone = true;
    }
    this.bodies = this.bodies.filter((body) => !body.gone);
    for (const [kind, wanted] of Object.entries(this.wanted))
      for (let i = this.bodies.filter((body) => body.kind === kind).length; i < wanted; i++) this.spawn(kind);
  }

  noticed(by, body) { return gap(by, body) < HEARS[by.kind] * Math.max(0.1, 1 + body.noise) + body.r; }

  think(body) {
    body.wish = { x: 0, y: 0 };
    if (this.has(body, "pushed")) return;
    const movers = [this.hero, this.item("raft")].filter((other) => this.noticed(body, other));
    if (body.kind === "beast") return this.hunt(body, movers.find((other) => other === this.hero));
    const { pond } = ROOM;
    const scare = movers.find((other) => Math.hypot(other.vx, other.vy) > 20 || other.noise > CHANGED);
    const inside = body.x > pond.x && body.x < pond.x + pond.width && body.y > pond.y && body.y < pond.y + pond.height;
    if (scare) return this.foeWalks(body, angleTo(scare, body));
    if (!inside) return this.foeWalks(body, angleTo(body, { x: pond.x + pond.width / 2, y: pond.y + pond.height / 2 }));
    if (this.random() < 0.02) body.facing = this.random() * Math.PI * 2;
    this.foeWalks(body, body.facing, 0.35);
  }

  hunt(beast, target) {
    if (!target) return;
    beast.facing = angleTo(beast, target);
    if (gap(beast, target) > beast.r + target.r + 4) return this.foeWalks(beast, beast.facing);
    if (this.has(beast, "bit")) return;
    this.set(beast, "bit", 1.2);
    this.hurt(target, 6 * beast.scale, "shot");
  }
}
