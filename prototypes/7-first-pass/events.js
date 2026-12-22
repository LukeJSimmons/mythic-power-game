const NOTICED = 0.6, NEARBY = 40;
const isWarnedBy = (foe) => foe.windupLeft > 0;

// Turns two looks at the same world into the things that happened between them.
class Watcher {
  constructor() { this.world = null; }

  read(world) {
    const isNew = this.world !== world, events = [];
    if (isNew) Object.assign(this, { world, seen: new WeakSet(), known: new Map(), cleared: world.cleared, place: world.place?.name });
    const tell = (event) => { if (!isNew) events.push(event); };
    const { hero } = world;
    const isMine = (at) => Boolean(hero) && gap(at, hero) < NEARBY;
    for (const mark of world.marks) {
      if (this.seen.has(mark)) continue;
      this.seen.add(mark);
      this.readMark(mark, tell, isMine);
    }
    const known = new Map();
    for (const body of world.bodies) known.set(body, this.readBody(body, this.known.get(body), tell, body === hero, world));
    this.known = known;
    if (world.cleared && !this.cleared) tell({ type: world.won ? "won" : "clear", ...this.at(hero), mine: true });
    this.cleared = world.cleared;
    return events;
  }

  at({ x = 0, y = 0 } = {}) { return { x, y }; }

  readMark(mark, tell, isMine) {
    if (mark.isEarly) return;
    const at = this.at(mark);
    if (mark.type === "number") tell({ type: mark.foe ? "hurt" : "ouch", ...at, size: Number(mark.text) || 0, cause: mark.cause, mine: !mark.foe && isMine(at) });
    if (mark.type === "pulse") tell({ type: mark.tone === "foe" ? "fell" : mark.tone === "react" ? "react" : mark.tone === "crash" ? "crash" : "shock", ...at, size: mark.r ?? 30, mine: isMine(at) });
    if (mark.type === "burst") tell({ type: "level", ...at, mine: isMine(at) });
    if (mark.type === "lob" && mark.from) tell({ type: "lob", ...this.at(mark.from), mine: isMine(mark.from) });
  }

  readBody(body, before, tell, mine, world) {
    const at = this.at(body);
    const now = { isWarning: isWarnedBy(body), mood: body.mood, down: Boolean(body.down), hit: body.ready?.hit ?? 0, dash: body.ready?.dash ?? 0, laws: {} };
    for (const [law, { target }] of Object.entries(body.dials ?? {})) now.laws[law] = Math.abs(target) > NOTICED ? Math.sign(target) : 0;
    if (!before) return now;
    if (now.isWarning && !before.isWarning && !body.dummy) tell({ type: "warn", ...at, kind: body.kind, size: body.r });
    if (now.mood !== before.mood && now.mood && now.mood !== "wait") tell({ type: "roar", ...at, mood: now.mood, kind: body.kind });
    if (body.kind === "hero") {
      if (now.down !== before.down) tell({ type: now.down ? "down" : "up", ...at, mine });
      if (now.hit > before.hit + 0.05 && now.hit > world.time) tell({ type: "swing", ...at, mine });
      if (now.dash > before.dash + 0.05 && now.dash > world.time) tell({ type: "dash", ...at, mine });
    }
    for (const [law, way] of Object.entries(now.laws)) if (way && way !== (before.laws[law] ?? 0)) tell({ type: "law", ...at, law, isHigh: way > 0, mine });
    return now;
  }
}

function heatOf(world) {
  if (world.cleared || world.training || !world.foes) return 0;
  const foes = world.foes.filter(({ dummy, gone }) => !dummy && !gone);
  if (foes.some(({ isBoss }) => isBoss)) return 1;
  return Math.min(0.85, foes.length ? 0.35 + foes.length * 0.05 : 0);
}
