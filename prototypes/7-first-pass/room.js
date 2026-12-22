const SEATS = 6, STEP = 1 / 60, SLOWED = 0.22;
const HELPER = "weight-tide-cone-none-rush";

const plainId = (power) => [power.lawId, power.bendId, power.shapeId, power.reactionId, power.movementId].join("-");

class Room {
  constructor({ random = Math.random, saved = {}, save = () => {} } = {}) {
    Object.assign(this, { random, saved, save, seats: new Map(), town: null, trips: new Map(), spare: new Map(), version: 0, savesAt: 5, seatIds: 0 });
  }

  get world() { return this.trips.values().next().value ?? null; }
  worldOf(seat) { return seat?.world ?? null; }
  seatsIn(world) { return [...this.seats.values()].filter((seat) => seat.world === world); }
  get seatsOut() { return [...this.seats.values()].filter(({ world }) => world && world !== this.town); }

  join(name) {
    const clean = String(name ?? "").trim().slice(0, 16) || "Someone";
    if (this.seats.size >= SEATS) return null;
    const isTaken = (one) => [...this.seats.values()].some((seat) => seat.name.toLowerCase() === one.toLowerCase());
    let own = clean;
    for (let i = 2; isTaken(own); i++) own = `${clean} ${i}`;
    const kept = this.saved[own.toLowerCase()], known = kept && findPower(kept.powerId);
    const power = known || this.newPower();
    const seat = { id: ++this.seatIds, name: own, powerId: power.id, earned: known ? kept.earned : 0, picks: cleanPicks(kept?.picks), won: Number(kept?.won) || 0, hero: null, world: null, last: null };
    this.seats.set(seat.id, seat);
    this.enterTown(seat);
    this.keep(seat);
    return seat.id;
  }

  leave(id) {
    const seat = this.seats.get(id);
    if (!seat) return;
    this.keep(seat);
    this.leaveWorld(seat);
    this.seats.delete(id);
    this.changed();
  }

  newPower() {
    const taken = new Set(Object.values(this.saved).map(({ powerId }) => powerId));
    for (let i = 0; i < 50; i++) {
      const power = randomPower(this.random);
      if (!taken.has(power.id)) return power;
    }
    return randomPower(this.random);
  }

  changed() { this.version++; }

  keep(seat) {
    if (seat.hero) Object.assign(seat, { earned: seat.hero.earned, powerId: seat.hero.power.id });
    this.saved[seat.name.toLowerCase()] = { powerId: seat.powerId, earned: seat.earned, picks: seat.picks, won: seat.won };
    this.save(this.saved);
    this.changed();
  }

  hear(id, message) {
    const seat = this.seats.get(id);
    if (!seat || !message) return;
    if (message.type === "input" && seat.hero) seat.hero.input = cleanInput(message);
    if (message.type === "go") this.setOut([seat], Object.hasOwn(TRIPS, message.trip) ? message.trip : this.world?.tripId ?? "fort");
    if (message.type === "home") this.bringHome(seat);
    if (message.type === "fork") this.choose(seat, message.id);
    if (message.type === "offer" && seat.world === this.town && pickOffer(seat, message)) {
      seat.hero.picks = seat.picks;
      this.keep(seat);
    }
    if (message.type === "power") this.swap(seat, findPower(message.id));
    if (message.type === "reroll" || (message.type === "offer" && message.offer === REROLL.id && seat.hero?.atSpot === "well")) this.swap(seat, this.newPower());
    if (message.type === "ally" && seat.world !== this.town && this.seatsIn(seat.world).length === 1) seat.world.setAlly(message.on ? findPower(HELPER) : null);
  }

  swap(seat, power) {
    if (!power || seat.world !== this.town) return;
    if (plainId(power) !== plainId(findPower(seat.powerId))) seat.hero.earned = 0;
    this.town.setPower(seat.hero, power);
    this.keep(seat);
  }

  choose(seat, forkId) {
    const power = findPower(`${plainId(seat.hero.power)}-${forkId}`);
    if (!power || !seat.world.mayPick(seat.hero)) return;
    seat.world.chooseFork(power, seat.hero);
    this.keep(seat);
  }

  enterTown(seat) {
    const power = findPower(seat.powerId), extra = { seat: seat.id, name: seat.name, picks: seat.picks };
    if (this.town) seat.hero = this.town.addPlayer(power, { ...extra, earned: seat.earned });
    else {
      this.town = new Town(power, { earned: seat.earned, random: this.random });
      seat.hero = Object.assign(this.town.hero, extra);
    }
    seat.world = this.town;
  }

  leaveWorld(seat) {
    const { hero, world } = seat;
    Object.assign(seat, { hero: null, world: null });
    if (this.seatsIn(world).length) return world.dropPlayer(hero);
    if (world === this.town) this.town = null;
    else this.trips.delete(world.tripId);
    this.spare.delete(world);
  }

  setOut(seats, tripId) {
    for (const seat of seats) {
      if (seat.world !== this.town) continue;
      this.keep(seat);
      const power = findPower(seat.powerId), extra = { seat: seat.id, name: seat.name, picks: seat.picks }, underWay = this.trips.get(tripId);
      this.leaveWorld(seat);
      if (underWay) {
        underWay.setAlly(null);
        Object.assign(seat, { world: underWay, hero: underWay.addPlayer(power, { ...extra, earned: seat.earned }) });
      } else {
        const world = new Trip(power, { trip: tripId, earned: seat.earned, random: this.random, ally: seats.length === 1 && power.reaction.needsAlly ? findPower(HELPER) : null });
        this.trips.set(tripId, world);
        Object.assign(seat, { world, hero: Object.assign(world.hero, extra) });
      }
      Object.assign(seat, { last: null, startedAt: seat.earned });
    }
    this.changed();
  }

  bringHome(seat) {
    if (seat.world === this.town) return void (seat.hero.input = null);
    this.keep(seat);
    this.leaveWorld(seat);
    seat.last = null;
    this.enterTown(seat);
    this.changed();
  }

  step(passed) {
    for (const world of [this.town, ...this.trips.values()]) if (world) this.run(world, passed);
    if (this.town) this.openGates();
    this.savesAt -= passed;
    if (this.savesAt > 0) return;
    this.savesAt = 5;
    for (const seat of this.seatsOut) this.keep(seat);
  }

  run(world, passed) {
    const isSlow = world.slowFor > 0;
    if (isSlow) world.slowFor -= passed;
    let spare = (this.spare.get(world) ?? 0) + passed * (isSlow ? SLOWED : 1);
    while (spare >= STEP && !world.over && !world.done && !world.leaving) {
      spare -= STEP;
      world.step(STEP);
    }
    this.spare.set(world, spare);
    if (world.over || world.done) this.finish(world);
  }

  openGates() {
    const { place, players } = this.town;
    for (const gate of place.gates) gate.isUnderWay = this.trips.has(gate.trip);
    for (const hero of players) hero.offer = this.offerTo(hero);
    const leaving = this.town.takeLeaving();
    if (leaving) this.setOut([...this.seats.values()].filter(({ hero }) => leaving.heroes.includes(hero)), leaving.trip);
  }

  offerTo(hero) {
    if (hero.atSpot === "well") return REROLL;
    return hero.atSpot === "elder" ? offerFor(this.seats.get(hero.seat)) : null;
  }

  finish(world) {
    const { won, place, places, tripId, time } = world, seats = this.seatsIn(world);
    const last = { won, trip: tripId, place: place.name, boss: places.at(-1).boss, minutes: Math.max(1, Math.round(time / 60)) };
    this.trips.delete(tripId);
    this.spare.delete(world);
    for (const seat of seats) {
      if (won) wonAgain(seat, seat.startedAt);
      this.keep(seat);
      seat.last = last;
      this.enterTown(seat);
    }
    this.changed();
  }

  state() {
    const seats = [...this.seats.values()].map(({ id, name, powerId, earned, world, last, picks, ...seat }) => ({ id, name, powerId, earned, picks, offer: offerFor({ picks, ...seat }), isIn: true, isOut: world !== this.town, trip: world === this.town ? null : world.tripId, last }));
    return { type: "room", seats, isOut: this.trips.size > 0 };
  }
}

function cleanInput(message) {
  const number = (value, most) => (Number.isFinite(value) ? clamp(value, -most, most) : 0);
  const x = number(message.x, 1), y = number(message.y, 1), size = Math.max(1, Math.hypot(x, y));
  return { x: x / size, y: y / size, aim: number(message.aim, 10), distance: Math.max(0, number(message.distance, 5000)), hit: Boolean(message.hit), dash: Boolean(message.dash) };
}
