const KEPT = "laws-and-bends";
const PATIENCE = { silence: 5000, wake: 1500, retry: 1000, slowest: 4000 };

function readStore(store) {
  try { return JSON.parse(store().getItem(KEPT)) ?? {}; } catch { return {}; }
}
function writeStore(store, kept) {
  try { store().setItem(KEPT, JSON.stringify({ ...readStore(store), ...kept })); } catch {}
}
const everyVisit = () => localStorage, thisTab = () => sessionStorage;
const readKept = () => readStore(everyVisit), writeKept = (kept) => writeStore(everyVisit, kept);

const newKey = () => [...crypto.getRandomValues(new Uint32Array(4))].map((part) => part.toString(36)).join("");

class LocalLine {
  constructor(heard) {
    Object.assign(this, { heard, canPause: true, told: -1, delay: 0 });
    this.room = new Room({ saved: readKept().saved ?? {}, save: (saved) => writeKept({ saved }) });
    this.me = this.room.join("You");
  }

  get world() {
    const seat = this.room.seats.get(this.me);
    return seat.hero && (this.room.worldOf ? this.room.worldOf(seat) : this.room.world);
  }

  send(message) {
    this.room.hear(this.me, message);
    this.tell();
  }

  tell() {
    if (this.told === this.room.version) return;
    this.told = this.room.version;
    const state = this.room.state();
    for (const seat of state.seats) seat.isIn = Boolean(this.room.seats.get(seat.id).hero);
    this.heard({ ...state, me: this.me });
  }

  sleep() {}

  tick(passed, input, isPaused) {
    if (isPaused) return;
    if (input) this.room.hear(this.me, { type: "input", ...input });
    this.room.step(passed);
    this.tell();
  }
}

class NetLine {
  constructor(heard, { lag = 0 } = {}) {
    Object.assign(this, { heard, lag, canPause: false, name: "", me: null, mirror: null, foresight: null, sentAt: 0, pressed: {}, tries: 0, delay: 0, heardAt: performance.now() });
    this.was = readKept().key;
    this.key = readStore(thisTab).key;
    this.known = readStore(thisTab).name ?? "";
    setInterval(() => this.check(), 1000);
    this.open();
  }

  open() {
    clearTimeout(this.opening);
    const socket = this.socket = new WebSocket(`${location.protocol === "https:" ? "wss" : "ws"}://${location.host}`);
    this.heardAt = performance.now();
    socket.addEventListener("open", () => { if (this.name) this.enter(); });
    socket.addEventListener("message", ({ data }) => this.late(() => { if (socket === this.socket) this.hear(JSON.parse(data)); }));
    socket.addEventListener("close", () => { if (socket === this.socket) this.lose(); });
  }

  late(act) { if (this.lag) setTimeout(act, this.lag); else act(); }

  lose() {
    const { socket } = this;
    this.socket = null;
    socket?.close();
    this.me = null;
    if (this.isMoved) return;
    this.heard({ type: "lost", tries: ++this.tries });
    clearTimeout(this.opening);
    this.opening = setTimeout(() => this.open(), Math.min(PATIENCE.slowest, PATIENCE.retry * this.tries));
  }

  check() {
    if (!this.socket || document.hidden) return;
    if (performance.now() - this.heardAt > PATIENCE.silence) return this.lose();
    this.send({ type: "ping", at: performance.now() });
    if (this.isFull) this.enter();
  }

  sleep(isAsleep) {
    this.send({ type: "sleep", on: isAsleep });
    if (isAsleep || this.isMoved) return;
    if (!this.socket) return this.open();
    const wokeAt = performance.now();
    this.send({ type: "ping", at: wokeAt });
    this.heardAt = wokeAt;
    setTimeout(() => { if (this.heardAt === wokeAt && this.socket) this.lose(); }, PATIENCE.wake);
  }

  get world() { return this.mirror?.isReady && this.mirror.world.hero.seat === this.mirror.seat ? this.mirror.world : null; }

  join(name) {
    this.name = name;
    this.isMoved = false;
    this.key ??= newKey();
    writeStore(thisTab, { key: this.key, name });
    writeKept({ key: this.key, name });
    if (this.socket) this.enter();
    else this.open();
  }

  enter() {
    this.send({ type: "join", name: this.name, key: this.key, was: this.was });
    if (document.hidden) this.send({ type: "sleep", on: true });
  }

  leave() {
    this.send({ type: "leave" });
    Object.assign(this, { name: "", me: null, mirror: null, foresight: null, key: null, was: null });
    writeStore(thisTab, { key: null, name: null });
  }

  send(message) {
    const text = JSON.stringify(message);
    this.late(() => { if (this.socket?.readyState === WebSocket.OPEN) this.socket.send(text); });
  }

  hear(message) {
    this.heardAt = performance.now();
    if (message.type === "pong") return void (this.delay = Math.round(performance.now() - message.at));
    if (message.type === "world") return this.take(message);
    this.isFull = message.type === "full";
    if (message.type === "moved") {
      this.isMoved = true;
      this.me = null;
    }
    if (message.type === "room") {
      Object.assign(this, { me: message.me, tries: 0 });
      if (this.mirror) this.mirror.seat = this.me;
      if (!message.seats.find(({ id }) => id === this.me)?.isIn) this.mirror = this.foresight = null;
    }
    this.heard(message);
  }

  take(message) {
    if (!this.mirror) {
      this.mirror = new Mirror(this.me);
      this.foresight = new Foresight(this.mirror);
    }
    const { mirror, foresight } = this;
    foresight.before();
    if (message.isWhole) foresight.stop();
    mirror.take(message);
    foresight.after();
    foresight.show();
  }

  tick(passed, input) {
    const { mirror, foresight } = this;
    if (!mirror) return;
    mirror.glide(passed);
    if (!input || !this.me) return;
    const pace = mirror.world.slowFor > 0 ? SLOWED : 1;
    foresight.step(passed * pace, input);
    foresight.show();
    if (mirror.isReady) for (const { action, angle, distance } of foresight.takeActs()) this.showAct(mirror.world, action, angle, distance);
    for (const action of ["hit", "dash"]) this.pressed[action] ||= input[action];
    this.sentAt += passed;
    if (this.sentAt < 1 / 40) return;
    this.sentAt = 0;
    this.send({ type: "input", ...input, ...this.pressed, turn: foresight.sent() });
    this.pressed = {};
  }

  showAct(world, action, angle, distance) {
    const { hero } = world;
    if (action === "hit" && !hero.power.shape.delay && this.delay > 25) world.marks.push({ type: "area", points: world.areaOf(hero, angle, distance).points, tone: "miss", isEarly: true, born: world.time, life: 0.12 });
  }
}
