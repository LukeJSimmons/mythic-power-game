const MOVES = {
  KeyW: "up", ArrowUp: "up", KeyS: "down", ArrowDown: "down", KeyA: "left", ArrowLeft: "left", KeyD: "right", ArrowRight: "right",
};
const ACTION_KEYS = { Space: "dash", KeyE: "hit" };
const LEFT = 0, RIGHT = 2;

class Controls {
  constructor(canvas, buttons) {
    this.canvas = canvas;
    this.mouse = null;
    this.release();
    canvas.addEventListener("contextmenu", (event) => event.preventDefault());
    canvas.addEventListener("mousedown", (event) => this.mouseDown(event));
    canvas.addEventListener("pointerdown", (event) => this.down(event));
    canvas.addEventListener("pointermove", (event) => this.move(event));
    addEventListener("mouseup", (event) => { if (event.button === LEFT) this.held.delete("hit"); });
    for (const type of ["pointerup", "pointercancel"]) canvas.addEventListener(type, (event) => this.up(event));
    for (const button of buttons) {
      button.addEventListener("pointerdown", (event) => {
        event.preventDefault();
        this.pressed.add(button.dataset.action);
      });
      button.addEventListener("click", (event) => { if (event.detail === 0) this.pressed.add(button.dataset.action); });
    }
    addEventListener("blur", () => this.release());
  }

  release() {
    this.held = new Set();
    this.pressed = new Set();
    this.stick = null;
  }

  mouseDown(event) {
    this.mouse = { x: event.offsetX, y: event.offsetY };
    if (event.button === RIGHT) this.pressed.add("dash");
    if (event.button !== LEFT) return;
    this.held.add("hit");
    this.pressed.add("hit");
  }

  down(event) {
    if (event.pointerType === "mouse") return;
    this.canvas.setPointerCapture(event.pointerId);
    if (!this.stick) {
      this.mouse = null;
      this.stick = { id: event.pointerId, fromX: event.clientX, fromY: event.clientY, x: 0, y: 0 };
    }
  }

  move(event) {
    if (event.pointerType === "mouse") this.mouse = { x: event.offsetX, y: event.offsetY };
    if (this.stick?.id !== event.pointerId) return;
    const x = event.clientX - this.stick.fromX, y = event.clientY - this.stick.fromY;
    const size = Math.max(45, Math.hypot(x, y));
    Object.assign(this.stick, { x: x / size, y: y / size });
  }

  up(event) {
    if (this.stick?.id === event.pointerId) this.stick = null;
  }

  key(event) {
    if (MOVES[event.code]) this.held.add(MOVES[event.code]);
    else if (ACTION_KEYS[event.code]) { if (!event.repeat) this.pressed.add(ACTION_KEYS[event.code]); }
    else return false;
    return true;
  }
  keyUp(event) { this.held.delete(MOVES[event.code]); }

  aim({ hero, foes }, camera) {
    if (this.mouse && camera) {
      const at = camera.toWorld(this.mouse);
      return { aim: angleTo(hero, at), distance: gap(hero, at) };
    }
    const foe = nearestTo(hero, foes);
    return foe && gap(foe, hero) < 380 ? { aim: angleTo(hero, foe), distance: gap(hero, foe) } : { aim: hero.facing, distance: 200 };
  }

  read(world, camera) {
    const { held, stick, pressed } = this;
    const axis = (more, less) => Number(held.has(more)) - Number(held.has(less));
    const x = stick?.x ?? axis("right", "left"), y = stick?.y ?? axis("down", "up");
    const size = Math.max(1, Math.hypot(x, y));
    const input = {
      x: x / size, y: y / size, ...this.aim(world, camera),
      hit: held.has("hit") || pressed.has("hit"), dash: pressed.has("dash"),
    };
    pressed.clear();
    return input;
  }
}
