const KEPT = "laws-and-bends";

function readKept() {
  try { return JSON.parse(localStorage.getItem(KEPT)) ?? {}; } catch { return {}; }
}
function writeKept(kept) {
  try { localStorage.setItem(KEPT, JSON.stringify({ ...readKept(), ...kept })); } catch {}
}

class LocalLine {
  constructor(heard) {
    Object.assign(this, { heard, canPause: true, told: -1 });
    this.room = new Room({ saved: readKept().saved ?? {}, save: (saved) => writeKept({ saved }) });
    this.me = this.room.join("You");
  }

  get world() { return this.room.seats.get(this.me).hero && this.room.world; }

  send(message) {
    this.room.hear(this.me, message);
    this.tell();
  }

  tell() {
    if (this.told === this.room.version) return;
    this.told = this.room.version;
    this.heard({ ...this.room.state(), me: this.me });
  }

  tick(passed, input, isPaused) {
    if (isPaused) return;
    if (input) this.room.hear(this.me, { type: "input", ...input });
    this.room.step(passed);
    this.tell();
  }
}

class NetLine {
  constructor(heard) {
    Object.assign(this, { heard, canPause: false, name: "", me: null, mirror: null, sentAt: 0, pressed: {} });
    this.open();
  }

  open() {
    this.socket = new WebSocket(`${location.protocol === "https:" ? "wss" : "ws"}://${location.host}`);
    this.socket.addEventListener("open", () => { if (this.name) this.join(this.name); });
    this.socket.addEventListener("message", ({ data }) => this.hear(JSON.parse(data)));
    this.socket.addEventListener("close", () => {
      this.mirror = null;
      this.heard({ type: "lost" });
      setTimeout(() => this.open(), 1500);
    });
  }

  get world() { return this.mirror?.isReady && this.mirror.world.hero.seat === this.me ? this.mirror.world : null; }

  join(name) {
    this.name = name;
    this.send({ type: "join", name });
  }

  send(message) { if (this.socket.readyState === WebSocket.OPEN) this.socket.send(JSON.stringify(message)); }

  hear(message) {
    if (message.type === "world") return void (this.mirror ??= new Mirror(this.me)).take(message);
    if (message.type === "room") {
      this.me = message.me;
      if (this.mirror) this.mirror.seat = this.me;
      if (!message.isOut) this.mirror = null;
    }
    this.heard(message);
  }

  tick(passed, input) {
    this.mirror?.glide(passed);
    if (!input) return;
    for (const action of ["hit", "dash"]) this.pressed[action] ||= input[action];
    this.sentAt += passed;
    if (this.sentAt < 1 / 40) return;
    this.sentAt = 0;
    this.send({ type: "input", ...input, ...this.pressed });
    this.pressed = {};
  }
}
