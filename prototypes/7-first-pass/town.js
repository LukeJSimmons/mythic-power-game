const GATE = { waits: 6, alone: 1.5 };
const wantsHurt = ({ power }) => power.reaction.provoked;
const TOWN = {
  name: "The town", theme: "town", width: 1360, height: 960, start: { x: 560, y: 470 }, drops: [], entries: [], waves: [],
  rocks: [[250, 640], [330, 560]],
  posts: [{ x: 700, y: 470, r: 34, isRock: true }, ...wall(150, 200, 3, 0, 60), ...wall(390, 200, 3, 0, 60)],
  gates: [{ trip: "fort", x: 1210, y: 470, r: 95 }, { trip: "mine", x: 930, y: 820, r: 95 }, { trip: "pass", x: 930, y: 130, r: 95 }].map((gate) => ({ ...gate, name: TRIP_NAMES[gate.trip], leavesIn: null, leavesAt: null, isUnderWay: false })),
  spots: [{ kind: "well", name: "Be someone else", x: 520, y: 800, r: 60 }, { kind: "elder", name: "The elder", x: 580, y: 140, r: 60 }],
  dummies: [
    ["hound", 240, 230], ["hound", 285, 270], ["hound", 240, 310], ["brute", 250, 440],
    ["archer", 120, 520, { shootsAt: (world) => { const heroes = world.heroes.filter((hero) => !hero.down); return heroes.some((hero) => wantsHurt(hero) && gap(hero, { x: 120, y: 520 }) < 320) ? nearestTo({ x: 120, y: 520 }, heroes) : null; } }],
  ],
  decor: [
    ...decorate("house", [120, 60], [330, 60], [1240, 180], [1240, 760], [160, 860], [700, 890]), ...decorate("tree", [450, 70], [720, 60], [60, 330], [60, 720], [1310, 330], [1310, 620], [350, 880], [1120, 900]),
    ...decorate("lamp", [640, 380], [780, 560], [1080, 390], [1080, 550], [840, 240], [840, 710]), ...decorate("bench", [640, 560], [780, 380]), ...decorate("flag", [1210, 360], [1210, 580], [820, 820], [820, 130]),
    ...decorate("crate", [390, 440], [420, 470], [90, 620]), ...decorate("well", [520, 800]), ...decorate("flowers", [600, 330], [480, 620], [860, 640], [1010, 300], [420, 720]),
  ],
};
const REROLL = { id: "reroll", title: "Be someone else", text: "You get a new random power, and start again at level 1.", choices: [{ id: "yes", name: "New random power", text: "Your old power is gone for good." }] };

class Town extends Trip {
  constructor(power, options = {}) {
    super(power, { ...options, place: TOWN, unbeatable: true });
    Object.assign(this, { isTown: true, tripId: "town", practice: [], spots: TOWN.dummies, leaving: null });
    this.place.gates = TOWN.gates.map((gate) => ({ ...gate }));
  }

  addPlayer(power, extra) {
    const hero = super.addPlayer(power, extra), turn = this.players.length * 1.1;
    return Object.assign(hero, { x: TOWN.start.x + Math.cos(turn) * 55, y: TOWN.start.y + Math.sin(turn) * 55 });
  }

  think(foe, dt) { this.rest(foe, dt); }
  stepFight() {}
  earn() {}

  step(dt, input) {
    super.step(dt, input);
    const { players } = this;
    for (const hero of players) Object.assign(hero, { atGate: null, atSpot: this.place.spots.find((spot) => gap(hero, spot) < spot.r)?.kind ?? null });
    for (const gate of this.place.gates) this.stepGate(gate, players.filter((hero) => gap(hero, gate) < gate.r), players);
  }

  stepGate(gate, here, players) {
    if (!here.length) return Object.assign(gate, { leavesAt: null, leavesIn: null });
    for (const hero of here) hero.atGate = gate.trip;
    gate.leavesAt ??= this.time + GATE.waits;
    if (here.length === players.length || gate.isUnderWay) gate.leavesAt = Math.min(gate.leavesAt, this.time + GATE.alone);
    gate.leavesIn = Math.max(1, Math.ceil(gate.leavesAt - this.time));
    if (this.time < gate.leavesAt) return;
    this.leaving = { trip: gate.trip, heroes: here };
    Object.assign(gate, { leavesAt: null, leavesIn: null });
  }

  takeLeaving() {
    const { leaving } = this;
    this.leaving = null;
    return leaving;
  }
}

function walkTown(town, hero, trip = null) {
  const { gates } = town.place;
  const gate = trip ? gates.find((one) => one.trip === trip) : gates.find((one) => one.isUnderWay) ?? gates.find((one) => town.players.some((other) => other !== hero && other.atGate === one.trip));
  if (!gate || gap(hero, gate) < 40) return { x: 0, y: 0, aim: hero.facing, distance: 200 };
  const way = town.wayFor(hero, gate);
  return { x: Math.cos(way), y: Math.sin(way), aim: way, distance: 200 };
}
