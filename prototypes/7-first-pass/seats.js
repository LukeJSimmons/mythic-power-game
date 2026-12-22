const AWAY = { lift: 4, forget: 900, spare: 30 };

const HELD = () => {};

class Seats {
  constructor(room) { Object.assign(this, { room, spots: [] }); }

  worldOf(seat) { return this.room.worldOf ? this.room.worldOf(seat) : this.room.world; }
  seatOf(spot) { return this.room.seats.get(spot.id); }
  isHere(spot) { return Boolean(spot.line) && !spot.asleep; }

  find({ key, was, name }) {
    const spots = this.spots.filter((spot) => this.seatOf(spot));
    const wanted = String(name ?? "").trim().slice(0, 16).toLowerCase();
    return spots.find((spot) => key && spot.key === key)
      ?? spots.find((spot) => !spot.line && was && spot.key === was)
      ?? spots.find((spot) => !spot.line && this.seatOf(spot).name.toLowerCase() === wanted);
  }

  enter(line, { name, key, was } = {}) {
    let spot = this.find({ key, was, name });
    if (!spot) {
      const id = this.room.join(name) ?? (this.makeRoom() && this.room.join(name));
      if (!id) return null;
      spot = { id };
      this.spots.push(spot);
    }
    const before = spot.line;
    Object.assign(spot, { key, line, asleep: false });
    if (before && before !== line) before.moved?.();
    this.welcome(spot);
    return spot.id;
  }

  makeRoom() {
    const [longest] = this.spots.filter(({ line, awayFor }) => !line && awayFor > AWAY.spare).sort((a, b) => b.awayFor - a.awayFor);
    if (longest) this.drop(longest);
    return Boolean(longest);
  }

  spotOf(line) { return this.spots.find((spot) => spot.line === line); }

  lost(line) {
    const spot = this.spotOf(line);
    if (spot) this.miss(Object.assign(spot, { line: null }));
  }

  sleep(line, isAsleep) {
    const spot = this.spotOf(line);
    if (!spot || Boolean(spot.asleep) === isAsleep) return;
    spot.asleep = isAsleep;
    if (isAsleep) this.miss(spot);
    else this.welcome(spot);
  }

  leave(line) {
    const spot = this.spotOf(line);
    if (spot) this.drop(spot);
  }

  drop(spot) {
    this.spots = this.spots.filter((other) => other !== spot);
    this.room.leave(spot.id);
  }

  miss(spot) {
    spot.awayFor ??= 0;
    const { hero } = this.seatOf(spot) ?? {};
    if (hero) hero.input = null;
    this.holdEmpty();
    this.room.changed();
  }

  welcome(spot) {
    spot.awayFor = null;
    this.putBack(spot);
    this.holdEmpty();
    this.room.changed();
  }

  step(passed) {
    this.spots = this.spots.filter((spot) => this.seatOf(spot));
    for (const spot of this.spots) {
      if (this.isHere(spot)) continue;
      spot.awayFor += passed;
      if (spot.awayFor > AWAY.forget && !spot.line) this.drop(spot);
      else if (spot.awayFor > AWAY.lift) this.lift(spot);
    }
    this.sweepUp();
    this.holdEmpty();
  }

  lift(spot) {
    const seat = this.seatOf(spot), world = seat.hero && this.worldOf(seat);
    if (spot.lifted || !world || !world.players.some((hero) => hero !== seat.hero)) return;
    world.dropPlayer(seat.hero);
    spot.lifted = { world, hero: seat.hero, place: world.place.name };
  }

  putBack(spot) {
    const { lifted } = spot, seat = this.seatOf(spot);
    spot.lifted = null;
    if (!lifted || seat.hero !== lifted.hero || this.worldOf(seat) !== lifted.world) return;
    const { world, hero, place } = lifted;
    const friend = world.players.find(({ down }) => !down) ?? world.players[0];
    if (friend && (place !== world.place.name || Math.hypot(friend.x - hero.x, friend.y - hero.y) > 350)) Object.assign(hero, { x: friend.x - 30, y: friend.y + 40, z: 0 });
    Object.assign(hero, { gone: false, input: null, vx: 0, vy: 0, vz: 0, timers: {}, queued: {} });
    world.bodies.push(hero);
    world.climbOut(hero);
    world.setPower(hero, hero.power);
  }

  sweepUp() {
    for (const spot of this.spots) {
      const world = spot.lifted?.world;
      if (!world) continue;
      const seats = [...this.room.seats.values()].filter((seat) => seat.hero && this.worldOf(seat) === world);
      const left = world.players.filter((hero) => !seats.some((seat) => seat.hero === hero));
      if (!seats.length || left.length < world.players.length) continue;
      this.putBack(spot);
      for (const hero of left) world.dropPlayer(hero);
    }
  }

  // A world where nobody is awake stands still, so a lone player can refresh in the middle of a fight.
  holdEmpty() {
    const worlds = new Map();
    for (const spot of this.spots) {
      const seat = this.seatOf(spot), world = seat?.hero && this.worldOf(seat);
      if (world) worlds.set(world, worlds.get(world) || this.isHere(spot));
    }
    for (const [world, isAwake] of worlds) {
      if (!isAwake) world.step = HELD;
      else if (world.step === HELD) delete world.step;
    }
  }

  get awayIds() { return this.spots.filter((spot) => !this.isHere(spot)).map(({ id }) => id); }
}

module.exports = { Seats, AWAY };
