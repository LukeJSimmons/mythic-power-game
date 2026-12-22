const MOVES = {
  KeyW: "up", ArrowUp: "up", KeyS: "down", ArrowDown: "down", KeyA: "left", ArrowLeft: "left", KeyD: "right", ArrowRight: "right",
};
const ACTION_KEYS = { Space: "dash", KeyE: "hit" };
const LEFT = 0, RIGHT = 2;
const PAD = { a: 0, b: 1, x: 2, y: 3, lb: 4, rb: 5, lt: 6, rt: 7, start: 9, up: 12, down: 13, left: 14, right: 15 };
const PAD_HITS = ["x", "rt", "rb"], PAD_DASHES = ["a", "lt", "lb"];
const TOUCHES = { stick: 52, dead: 0.16, drag: 16, far: 75, reach: 340, sees: 380, near: 0.3, stickSide: 0.5 };

const deadened = (x, y, dead) => {
  const size = Math.hypot(x, y);
  if (size < dead) return { x: 0, y: 0 };
  const share = Math.min(1, (size - dead) / (1 - dead)) / size;
  return { x: x * share, y: y * share };
};

class Controls {
  constructor(canvas, buttons) {
    Object.assign(this, { canvas, mouse: null, device: "keys", padBefore: new Set(), padNow: new Set(), sticks: null, aimsDash: false });
    this.release();
    canvas.addEventListener("contextmenu", (event) => event.preventDefault());
    canvas.addEventListener("mousedown", (event) => this.mouseDown(event));
    canvas.addEventListener("pointerdown", (event) => this.down(event));
    canvas.addEventListener("pointermove", (event) => this.move(event));
    addEventListener("mouseup", (event) => { if (event.button === LEFT) this.held.delete("hit"); });
    for (const type of ["pointerup", "pointercancel"]) canvas.addEventListener(type, (event) => this.up(event));
    for (const button of buttons) {
      const { action } = button.dataset;
      button.addEventListener("pointerdown", (event) => {
        event.preventDefault();
        button.setPointerCapture?.(event.pointerId);
        this.grab(action, event);
      });
      button.addEventListener("pointermove", (event) => this.drag(event));
      for (const type of ["pointerup", "pointercancel"]) button.addEventListener(type, (event) => this.letGo(event, type === "pointercancel"));
      button.addEventListener("click", (event) => { if (event.detail === 0) this.pressed.add(action); });
      button.addEventListener("contextmenu", (event) => event.preventDefault());
    }
    addEventListener("blur", () => this.release());
  }

  release() {
    Object.assign(this, { held: new Set(), pressed: new Set(), stick: null, grips: {}, thrown: null });
  }

  mouseDown(event) {
    if (event.sourceCapabilities?.firesTouchEvents) return;
    this.mouse = { x: event.offsetX, y: event.offsetY };
    this.device = "keys";
    if (event.button === RIGHT) this.pressed.add("dash");
    if (event.button !== LEFT) return;
    this.held.add("hit");
    this.pressed.add("hit");
  }

  down(event) {
    if (event.pointerType === "mouse") return;
    event.preventDefault?.();
    this.canvas.setPointerCapture(event.pointerId);
    this.useTouch();
    const isLeft = event.clientX < (this.canvas.clientWidth || Infinity) * TOUCHES.stickSide;
    if (!isLeft && !this.grips.hit) return this.grab("hit", event);
    this.stick ??= { id: event.pointerId, fromX: event.clientX, fromY: event.clientY, x: 0, y: 0 };
  }

  useTouch() {
    this.mouse = null;
    this.device = "touch";
  }

  grab(action, event) {
    if (event.pointerType !== "mouse") this.useTouch();
    this.grips[action] = { id: event.pointerId, fromX: event.clientX, fromY: event.clientY, isAimed: false };
    if (action === "hit" || !this.aimsDash) this.pressed.add(action);
  }

  drag(event) {
    const grip = Object.values(this.grips).find(({ id }) => id === event.pointerId);
    if (!grip) return;
    const x = event.clientX - grip.fromX, y = event.clientY - grip.fromY, size = Math.hypot(x, y);
    if (size > TOUCHES.drag) Object.assign(grip, { isAimed: true, aim: Math.atan2(y, x), share: Math.min(1, size / TOUCHES.far) });
    else if (grip.isAimed) grip.share = 0;
  }

  letGo(event, isLost = false) {
    const [action, grip] = Object.entries(this.grips).find(([, { id }]) => id === event.pointerId) ?? [];
    if (!action) return;
    delete this.grips[action];
    if (action !== "dash" || !this.aimsDash || isLost) return;
    if (grip.isAimed && !grip.share) return;
    this.thrown = grip;
    this.pressed.add("dash");
  }

  move(event) {
    if (event.pointerType === "mouse") {
      this.mouse = { x: event.offsetX, y: event.offsetY };
      if (event.movementX || event.movementY) this.device = "keys";
    }
    this.drag(event);
    const { stick } = this;
    if (stick?.id !== event.pointerId) return;
    const x = event.clientX - stick.fromX, y = event.clientY - stick.fromY, size = Math.hypot(x, y);
    const over = Math.max(0, size - TOUCHES.stick * 1.3) / (size || 1);
    Object.assign(stick, { fromX: stick.fromX + x * over, fromY: stick.fromY + y * over, ...deadened(x / Math.max(TOUCHES.stick, size), y / Math.max(TOUCHES.stick, size), TOUCHES.dead) });
  }

  up(event) {
    if (this.stick?.id === event.pointerId) this.stick = null;
    this.letGo(event, event.type === "pointercancel");
  }

  key(event) {
    if (MOVES[event.code]) this.held.add(MOVES[event.code]);
    else if (ACTION_KEYS[event.code]) { if (!event.repeat) this.pressed.add(ACTION_KEYS[event.code]); }
    else return false;
    this.device = "keys";
    return true;
  }
  keyUp(event) { this.held.delete(MOVES[event.code]); }

  poll(pads = globalThis.navigator?.getGamepads?.() ?? []) {
    const pad = [...pads].find((one) => one?.connected && one.mapping === "standard") ?? [...pads].find((one) => one?.connected);
    this.padBefore = this.padNow;
    this.padNow = new Set(pad ? Object.keys(PAD).filter((name) => pad.buttons[PAD[name]]?.pressed || pad.buttons[PAD[name]]?.value > 0.4) : []);
    const [x = 0, y = 0, aimX = 0, aimY = 0] = pad?.axes ?? [];
    this.sticks = pad ? { move: deadened(x, y, 0.2), aim: deadened(aimX, aimY, 0.35) } : null;
    if (pad && (this.padNow.size || Object.values(this.sticks).some((stick) => stick.x || stick.y))) Object.assign(this, { device: "pad", mouse: null });
    return [...this.padNow].filter((name) => !this.padBefore.has(name));
  }

  toward({ hero, foes }, aim, share) {
    const ahead = foes.filter((foe) => !foe.gone && gap(foe, hero) < TOUCHES.sees && Math.abs(Math.atan2(Math.sin(angleTo(hero, foe) - aim), Math.cos(angleTo(hero, foe) - aim))) < TOUCHES.near);
    const foe = nearestTo(hero, ahead);
    return { aim, distance: foe && share > 0.9 ? gap(hero, foe) : Math.max(40, share * TOUCHES.reach) };
  }

  aim(world, camera) {
    const { hero, foes } = world;
    const grip = [this.thrown, this.grips.dash, this.grips.hit].find((one) => one?.isAimed && one.share);
    if (grip) return this.toward(world, grip.aim, grip.share);
    const right = this.device === "pad" && this.sticks?.aim;
    if (right && (right.x || right.y)) return this.toward(world, Math.atan2(right.y, right.x), Math.hypot(right.x, right.y));
    if (this.mouse && camera) {
      const at = camera.toWorld(this.mouse);
      return { aim: angleTo(hero, at), distance: gap(hero, at) };
    }
    const foe = nearestTo(hero, foes);
    return foe && gap(foe, hero) < TOUCHES.sees ? { aim: angleTo(hero, foe), distance: gap(hero, foe) } : { aim: hero.facing, distance: 200 };
  }

  read(world, camera) {
    const { held, stick, pressed, padNow, padBefore } = this;
    this.aimsDash = Boolean(world.hero.power.movement.aims);
    const axis = (more, less) => Number(held.has(more)) - Number(held.has(less));
    const padWay = this.sticks?.move ?? { x: 0, y: 0 };
    const x = stick?.x ?? (axis("right", "left") || padWay.x), y = stick?.y ?? (axis("down", "up") || padWay.y);
    const size = Math.max(1, Math.hypot(x, y));
    const input = {
      x: x / size, y: y / size, ...this.aim(world, camera),
      hit: held.has("hit") || pressed.has("hit") || Boolean(this.grips.hit) || PAD_HITS.some((name) => padNow.has(name)),
      dash: pressed.has("dash") || PAD_DASHES.some((name) => padNow.has(name) && !padBefore.has(name)),
    };
    pressed.clear();
    this.thrown = null;
    return input;
  }
}
