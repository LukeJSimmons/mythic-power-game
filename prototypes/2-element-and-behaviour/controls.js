const KEYS = {
  KeyW: "up", ArrowUp: "up", KeyS: "down", ArrowDown: "down", KeyA: "left", ArrowLeft: "left", KeyD: "right", ArrowRight: "right",
};
const BUTTON_KEYS = { Space: "move", KeyE: "big", KeyF: "strike" };
const FULL_DRAG = 90;
const FULL_REACH = 340;
const TAP = 14;

class Controls {
  constructor(canvas, buttons) {
    this.canvas = canvas;
    this.release();
    canvas.addEventListener("contextmenu", (event) => event.preventDefault());
    canvas.addEventListener("pointerdown", (event) => this.touchArena(event));
    canvas.addEventListener("pointermove", (event) => this.moveOverArena(event));
    for (const type of ["pointerup", "pointercancel"]) canvas.addEventListener(type, (event) => this.leaveArena(event));
    for (const button of buttons) this.watchButton(button);
    addEventListener("blur", () => this.release());
  }

  release() {
    this.held = new Set();
    this.pressed = new Map();
    this.stick = null;
    this.drag = null;
    this.mouse ??= null;
  }

  touchArena(event) {
    this.canvas.setPointerCapture(event.pointerId);
    if (event.pointerType === "mouse") {
      this.mouse = { x: event.offsetX, y: event.offsetY };
      if (event.button === 0) {
        this.held.add("strike");
        this.pressed.set("strike", null);
      }
      if (event.button === 2) this.pressed.set("big", null);
    } else if (!this.stick) {
      this.mouse = null;
      this.stick = { id: event.pointerId, fromX: event.clientX, fromY: event.clientY, x: 0, y: 0 };
    }
  }

  moveOverArena(event) {
    if (event.pointerType === "mouse") this.mouse = { x: event.offsetX, y: event.offsetY };
    if (this.stick?.id !== event.pointerId) return;
    const x = event.clientX - this.stick.fromX, y = event.clientY - this.stick.fromY;
    const size = Math.max(45, Math.hypot(x, y));
    Object.assign(this.stick, { x: x / size, y: y / size });
  }

  leaveArena(event) {
    if (event.pointerType === "mouse") this.held.delete("strike");
    if (this.stick?.id === event.pointerId) this.stick = null;
  }

  watchButton(element) {
    const button = element.dataset.button;
    element.addEventListener("pointerdown", (event) => {
      event.preventDefault();
      element.setPointerCapture(event.pointerId);
      this.drag = { id: event.pointerId, button, fromX: event.clientX, fromY: event.clientY, x: 0, y: 0, aimed: false };
    });
    element.addEventListener("pointermove", (event) => {
      if (this.drag?.id !== event.pointerId) return;
      this.drag.x = event.clientX - this.drag.fromX;
      this.drag.y = event.clientY - this.drag.fromY;
      if (this.dragLength > TAP) this.drag.aimed = true;
    });
    element.addEventListener("pointerup", (event) => {
      if (this.drag?.id !== event.pointerId) return;
      const { aimed } = this.drag;
      if (!aimed) this.pressed.set(button, null);
      else if (this.dragLength > TAP) this.pressed.set(button, this.dragAim);
      this.drag = null;
    });
    element.addEventListener("pointercancel", () => { this.drag = null; });
    element.addEventListener("click", (event) => { if (event.detail === 0) this.pressed.set(button, null); });
  }

  get dragLength() { return Math.hypot(this.drag.x, this.drag.y); }
  get dragAim() {
    return { angle: Math.atan2(this.drag.y, this.drag.x), distance: Math.min(1, this.dragLength / FULL_DRAG) * FULL_REACH };
  }

  key(event) {
    if (KEYS[event.code]) this.held.add(KEYS[event.code]);
    else if (BUTTON_KEYS[event.code] && !event.repeat) this.pressed.set(BUTTON_KEYS[event.code], null);
    else return Boolean(BUTTON_KEYS[event.code]);
    return true;
  }
  keyUp(event) { this.held.delete(KEYS[event.code]); }

  mouseAim(world, camera) {
    if (!this.mouse || !camera) return null;
    const { clientWidth, clientHeight } = this.canvas;
    const at = { x: camera.x + (this.mouse.x - clientWidth / 2) / camera.zoom, y: camera.y + (this.mouse.y - clientHeight / 2) / camera.zoom };
    return { angle: angleTo(world.hero, at), distance: gap(world.hero, at) };
  }

  preview(world, camera) {
    if (this.drag?.aimed && this.dragLength > TAP) return { ...this.dragAim, button: this.drag.button, strength: 0.95 };
    const aim = this.mouseAim(world, camera);
    return aim && { ...aim, button: "strike", strength: 0.45 };
  }

  read(world, camera) {
    const { held, stick } = this;
    const axis = (more, less) => Number(held.has(more)) - Number(held.has(less));
    let x = stick?.x ?? axis("right", "left"), y = stick?.y ?? axis("down", "up");
    const size = Math.max(1, Math.hypot(x, y));
    const usual = this.mouseAim(world, camera) ?? { angle: world.hero.facing, distance: 200 };
    const input = { x: x / size, y: y / size, aim: usual, strike: held.has("strike") };
    const [next] = this.pressed;
    if (next) {
      this.pressed.delete(next[0]);
      Object.assign(input, { strike: false, [next[0]]: true, aim: next[1] ?? usual });
    }
    return input;
  }
}
