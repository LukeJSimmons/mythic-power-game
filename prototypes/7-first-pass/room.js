const SEATS = 6, STEP = 1 / 60, SLOWED = 0.22;
const HELPER = "weight-tide-cone-none-rush";

const plainId = (power) => [power.lawId, power.bendId, power.shapeId, power.reactionId, power.movementId].join("-");

class Room {
  constructor({ random = Math.random, saved = {}, save = () => {} } = {}) {
    Object.assign(this, { random, saved, save, seats: new Map(), world: null, last: null, version: 0, spare: 0, savesAt: 5, seatIds: 0 });
  }

  join(name) {
    const clean = String(name ?? "").trim().slice(0, 16) || "Someone";
    if (this.seats.size >= SEATS) return null;
    const isTaken = (one) => [...this.seats.values()].some((seat) => seat.name.toLowerCase() === one.toLowerCase());
    let own = clean;
    for (let i = 2; isTaken(own); i++) own = `${clean} ${i}`;
    const kept = this.saved[own.toLowerCase()], known = kept && findPower(kept.powerId);
    const power = known || this.newPower();
    const seat = { id: ++this.seatIds, name: own, powerId: power.id, earned: known ? kept.earned : 0, picks: cleanPicks(kept?.picks), won: Number(kept?.won) || 0, hero: null };
    this.seats.set(seat.id, seat);
    this.keep(seat);
    return seat.id;
  }

  leave(id) {
    const seat = this.seats.get(id);
    if (!seat) return;
    this.bringHome(seat);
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
    if (message.type === "go") this.setOut(seat);
    if (message.type === "home") this.bringHome(seat);
    if (message.type === "fork" && seat.hero) this.choose(seat, message.id);
    if (message.type === "offer" && !seat.hero && pickOffer(seat, message)) this.keep(seat);
    if (message.type === "power" && !seat.hero) this.swap(seat, findPower(message.id));
    if (message.type === "reroll" && !seat.hero) this.swap(seat, this.newPower());
    if (message.type === "ally" && this.world && this.seatsOut.length === 1) this.world.setAlly(message.on ? findPower(HELPER) : null);
  }

  swap(seat, power) {
    if (!power) return;
    if (plainId(power) !== plainId(findPower(seat.powerId))) seat.earned = 0;
    seat.powerId = power.id;
    this.keep(seat);
  }

  choose(seat, forkId) {
    const power = findPower(`${plainId(seat.hero.power)}-${forkId}`);
    if (!power || !this.world.mayPick(seat.hero)) return;
    this.world.chooseFork(power, seat.hero);
    this.keep(seat);
  }

  get seatsOut() { return [...this.seats.values()].filter(({ hero }) => hero); }

  setOut(seat) {
    if (seat.hero) return;
    const power = findPower(seat.powerId), extra = { seat: seat.id, name: seat.name, picks: seat.picks };
    seat.startedAt = seat.earned;
    if (this.world) {
      this.world.setAlly(null);
      seat.hero = this.world.addPlayer(power, { ...extra, earned: seat.earned });
    } else {
      this.world = new Trip(power, { earned: seat.earned, random: this.random, ally: power.reaction.needsAlly ? findPower(HELPER) : null });
      this.spare = 0;
      seat.hero = Object.assign(this.world.hero, extra);
    }
    this.last = null;
    this.changed();
  }

  bringHome(seat) {
    if (!seat.hero) return;
    this.keep(seat);
    const { hero } = seat;
    seat.hero = null;
    if (this.seatsOut.length) this.world.dropPlayer(hero);
    else this.world = null;
    this.changed();
  }

  step(passed) {
    const { world } = this;
    if (!world) return;
    const isSlow = world.slowFor > 0;
    if (isSlow) world.slowFor -= passed;
    this.spare += passed * (isSlow ? SLOWED : 1);
    while (this.spare >= STEP && !world.over && !world.done) {
      this.spare -= STEP;
      world.step(STEP);
    }
    if (world.over || world.done) return this.finish();
    this.savesAt -= passed;
    if (this.savesAt > 0) return;
    this.savesAt = 5;
    for (const seat of this.seatsOut) this.keep(seat);
  }

  finish() {
    const { won, place, time } = this.world;
    this.last = { won, place: place.name, minutes: Math.max(1, Math.round(time / 60)) };
    for (const seat of this.seatsOut) {
      if (won) wonAgain(seat, seat.startedAt);
      this.keep(seat);
      seat.hero = null;
    }
    this.world = null;
    this.changed();
  }

  state() {
    const seats = [...this.seats.values()].map((seat) => ({ id: seat.id, name: seat.name, powerId: seat.powerId, earned: seat.earned, isOut: Boolean(seat.hero), picks: seat.picks, offer: offerFor(seat) }));
    return { type: "room", seats, isOut: Boolean(this.world), last: this.last };
  }
}

function cleanInput(message) {
  const number = (value, most) => (Number.isFinite(value) ? clamp(value, -most, most) : 0);
  const x = number(message.x, 1), y = number(message.y, 1), size = Math.max(1, Math.hypot(x, y));
  return { x: x / size, y: y / size, aim: number(message.aim, 10), distance: Math.max(0, number(message.distance, 5000)), hit: Boolean(message.hit), dash: Boolean(message.dash) };
}
