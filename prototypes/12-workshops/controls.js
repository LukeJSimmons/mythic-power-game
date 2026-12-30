const MOVES = {
  KeyW: "up", ArrowUp: "up", KeyS: "down", ArrowDown: "down", KeyA: "left", ArrowLeft: "left", KeyD: "right", ArrowRight: "right",
};
const ACTION_KEYS = { Space: "dash", KeyE: "hit" };
const LEFT = 0, RIGHT = 2;
const PAD = { a: 0, b: 1, x: 2, y: 3, lb: 4, rb: 5, lt: 6, rt: 7, back: 8, start: 9, up: 12, down: 13, left: 14, right: 15 };
const PAD_HITS = ["x", "rt", "rb"], PAD_DASHES = ["a", "lt", "lb"];
const PAD_WAYS = ["up", "down", "left", "right"], NUDGES = { from: 0.5, first: 380, next: 140 };
const TOUCHES = { stick: 52, dead: 0.16, drag: 16, far: 75, reach: 340, sees: 380, near: 0.3, stickSide: 0.5 };

const deadened = (x, y, dead) => {
  const size = Math.hypot(x, y);
  if (size < dead) return { x: 0, y: 0 };
  const share = Math.min(1, (size - dead) / (1 - dead)) / size;
  return { x: x * share, y: y * share };
};

class Controls {
  constructor(canvas, buttons) {
    Object.assign(this, { canvas, mouse: null, device: "keys", padBefore: new Set(), padNow: new Set(), padSpent: new Set(), sticks: null, nudged: null, aimsDash: false, kept: {} });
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
    for (const type of ["blur", "orientationchange"]) addEventListener(type, () => this.release());
  }

  release() {
    Object.assign(this, { held: new Set(), pressed: new Set(), stick: null, grips: {}, thrown: null, padSpent: new Set(this.padNow) });
  }

  mouseDown(event) {
    if (event.sourceCapabilities?.firesTouchEvents) return;
    this.mouse = { x: event.offsetX, y: event.offsetY };
    this.device = "keys";
    const isRight = event.button === RIGHT || (event.button === LEFT && event.ctrlKey);
    if (isRight) this.pressed.add("dash");
    if (isRight || event.button !== LEFT) return;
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
    if (event.metaKey || event.ctrlKey || event.altKey) return false;
    const action = ACTION_KEYS[event.code];
    if (MOVES[event.code]) this.held.add(MOVES[event.code]);
    else if (!action) return false;
    else if (!event.repeat) {
      this.pressed.add(action);
      if (action === "hit") this.held.add("hitKey");
    }
    this.device = "keys";
    return true;
  }
  keyUp(event) {
    if (event.key === "Meta") return this.held.clear();
    this.held.delete(ACTION_KEYS[event.code] === "hit" ? "hitKey" : MOVES[event.code]);
  }

  poll(pads = globalThis.navigator?.getGamepads?.() ?? []) {
    const pad = [...pads].find((one) => one?.connected && one.mapping === "standard") ?? [...pads].find((one) => one?.connected);
    this.padBefore = this.padNow;
    this.padNow = new Set(pad ? Object.keys(PAD).filter((name) => pad.buttons[PAD[name]]?.pressed || pad.buttons[PAD[name]]?.value > 0.4) : []);
    for (const name of this.padSpent) if (!this.padNow.has(name)) this.padSpent.delete(name);
    const [x = 0, y = 0, aimX = 0, aimY = 0] = pad?.axes ?? [];
    this.sticks = pad ? { move: deadened(x, y, 0.2), aim: deadened(aimX, aimY, 0.35) } : null;
    if (pad && (this.padNow.size || Object.values(this.sticks).some((stick) => stick.x || stick.y))) Object.assign(this, { device: "pad", mouse: null });
    return [...this.padNow].filter((name) => !this.padBefore.has(name));
  }

  nudge(now) {
    const { x = 0, y = 0 } = this.sticks?.move ?? {}, isAcross = Math.abs(x) > Math.abs(y), far = isAcross ? x : y;
    const way = PAD_WAYS.find((name) => this.padNow.has(name)) ?? (Math.abs(far) < NUDGES.from ? null : isAcross ? (x > 0 ? "right" : "left") : y > 0 ? "down" : "up");
    if (this.nudged?.way === way && now < this.nudged.next) return null;
    const isHeld = this.nudged?.way === way;
    this.nudged = way && { way, next: now + (isHeld ? NUDGES.next : NUDGES.first) };
    return way;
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
    const { held, stick, pressed, padNow, padBefore, padSpent } = this;
    this.aimsDash = Boolean(world.hero.power.movement.aims);
    const axis = (more, less) => Number(held.has(more)) - Number(held.has(less));
    const padWay = this.sticks?.move ?? { x: 0, y: 0 };
    const x = stick?.x ?? (axis("right", "left") || padWay.x), y = stick?.y ?? (axis("down", "up") || padWay.y);
    const size = Math.max(1, Math.hypot(x, y));
    const input = {
      x: x / size, y: y / size, ...this.aim(world, camera),
      hit: held.has("hit") || held.has("hitKey") || pressed.has("hit") || Boolean(this.grips.hit) || PAD_HITS.some((name) => padNow.has(name) && !padSpent.has(name)),
      dash: pressed.has("dash") || PAD_DASHES.some((name) => padNow.has(name) && !padBefore.has(name) && !padSpent.has(name)),
    };
    pressed.clear();
    this.thrown = null;
    return input;
  }

  keep(input, isPaused) {
    if (isPaused) return (this.kept = {});
    const { aim, distance } = input;
    for (const action of ["hit", "dash"]) {
      if (input[action]) this.kept[action] ??= { aim, distance };
      if (this.kept[action]) Object.assign(input, this.kept[action], { [action]: true });
    }
  }
  spend(input) {
    this.kept = {};
    Object.assign(input, { hit: false, dash: false });
  }
}
