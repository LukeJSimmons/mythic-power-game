const FORESIGHT = { eases: 12, snaps: 160, longest: 90 };
const OWN = ["vx", "vy", "facing", "ready"];
const nothing = () => {};
const CALM = { hit: nothing, start: nothing };

// Runs your own hero ahead of the server, through the real rules, on throwaway copies.
class Foresight {
  constructor(mirror) {
    Object.assign(this, { mirror, turn: 0, clock: 0, sentAt: new Map(), past: [], truth: null, own: null, world: null, slip: { x: 0, y: 0, z: 0 }, acts: [] });
  }

  get hero() {
    const { hero } = this.mirror.world;
    return hero?.seat === this.mirror.seat ? hero : null;
  }

  before() { if (this.truth) Object.assign(this.truth.hero, this.truth.fields); }

  after() {
    const { hero } = this, was = this.own;
    if (!hero?.to || !hero.power || !this.mirror.world.place) return this.stop();
    this.truth = { hero, fields: Object.fromEntries(OWN.map((key) => [key, hero[key]])) };
    try { this.replay(hero); } catch { return this.stop(); }
    if (!was) return;
    for (const key of ["x", "y", "z"]) this.slip[key] += was[key] - this.own[key];
    if (Math.hypot(this.slip.x, this.slip.y) > FORESIGHT.snaps) this.slip = { x: 0, y: 0, z: 0 };
  }

  stop() { Object.assign(this, { truth: null, own: null, world: null, slip: { x: 0, y: 0, z: 0 } }); }

  replay(hero) {
    const heard = hero.heard ?? 0, { to: now } = this.mirror.clock;
    const from = (this.sentAt.get(heard) ?? this.clock) + Math.max(0, now - (hero.heardAt ?? now));
    let hit = false, dash = false;
    this.past = this.past.filter((one) => {
      if (one.clock > from) return true;
      if (one.turn > heard) {
        hit ||= one.input.hit;
        dash ||= one.input.dash;
      }
      return false;
    });
    if (this.past[0]) Object.assign(this.past[0], { turn: Math.max(this.past[0].turn, heard + 1), input: { ...this.past[0].input, hit: this.past[0].input.hit || hit, dash: this.past[0].input.dash || dash } });
    for (const turn of this.sentAt.keys()) if (turn < heard) this.sentAt.delete(turn);
    this.copy(hero, now);
    for (const { input, passed } of this.past) this.run(passed, input);
    this.world.acts = this.acts;
  }

  copy(hero, time) {
    const { world: seen } = this.mirror, copies = new Map();
    for (const body of seen.bodies) copies.set(body, { ...body, ...(body.to ?? {}), timers: { ...body.timers } });
    const own = copies.get(hero);
    for (const [key, value] of Object.entries(own)) if (copies.has(value)) own[key] = copies.get(value);
    Object.assign(own, { ready: { ...hero.ready }, queued: { ...hero.queued }, leaping: hero.leaping && { ...hero.leaping } });
    own.bend = own.power.bend.apart ? { ...CALM, apart: true } : CALM;
    own.power = { ...own.power, bend: own.bend };
    const acts = [];
    this.own = own;
    this.world = Object.assign(Object.create(seen), {
      time, hero: own, bodies: [...copies.values()], marks: [], later: [], seen: {}, acts, random: Math.random, jolt: 0,
      mark: nothing, hurt: nothing, push: nothing, change: nothing, announceEvent: nothing, strike: nothing, tiedTo: () => [],
      act(body, action, angle, distance) {
        this.acts.push({ action, angle, distance });
        Object.getPrototypeOf(this).act.call(this, body, action, angle, distance);
      },
    });
  }

  run(passed, input) {
    const { world, own } = this;
    for (let left = Math.min(passed, 0.1); left > 1e-6; left -= FRAME_STEP) {
      const dt = Math.min(left, FRAME_STEP);
      world.time += dt;
      if (!own.down) world.command(own, input);
      if (own.dashing && world.has(own, "dash")) own.power.movement.step?.(world, own, dt);
      world.walk(own, dt);
      world.rise(own, dt);
      world.travel(own, dt);
      input = { ...input, hit: false, dash: false };
    }
  }

  step(passed, input) {
    this.clock += passed;
    const ease = Math.exp(-FORESIGHT.eases * passed);
    for (const key of ["x", "y", "z"]) this.slip[key] *= ease;
    this.past.push({ clock: this.clock, turn: this.turn + 1, passed, input });
    if (this.past.length > FORESIGHT.longest) this.past.shift();
    if (!this.own) return;
    try { this.run(passed, input); } catch { this.stop(); }
  }

  sent() {
    this.sentAt.set(++this.turn, this.clock);
    return this.turn;
  }

  show() {
    const { own, slip, truth } = this;
    if (!own || own.down) return;
    for (const key of ["x", "y", "z"]) truth.hero[key] = own[key] + slip[key];
    for (const key of OWN) truth.hero[key] = own[key];
  }

  takeActs() { return this.acts.splice(0); }
}
const FRAME_STEP = 1 / 60;
