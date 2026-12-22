const HINTS = {
  press: "Press Power.", blow: "Strike a foe.", dash: "Press Dash.",
  struck: "Let a foe hit you.", ally: "Stay near an ally and let foes hit them.",
  still: "Let go of the controls for two seconds.", fall: "Fell a foe close to you.",
  water: "Walk into the water, marked with a dashed ring.", path: "Run in a loop and cross your own dots.",
  low: "Drop below half health.",
};
const KEYS = {
  ArrowUp: "up", KeyW: "up", ArrowDown: "down", KeyS: "down", ArrowLeft: "left", KeyA: "left", ArrowRight: "right", KeyD: "right",
  Space: "strike", ShiftLeft: "dash", ShiftRight: "dash", KeyF: "guard", KeyE: "power", KeyQ: "show",
};
const TAPS = ["dash", "power", "show"];
const FRAME = 1 / 60;

const arena = { world: null, held: new Set(), tapped: new Set(), stick: null, last: 0, spare: 0, slowUntil: 0, seenUses: 0, frame: 0 };

function startArena() {
  const learned = power.branches.flatMap(branchSkills).filter(({ id }) => learnedIds().includes(id));
  const working = learned.filter(({ operation }) => ARENA_SKILLS.includes(operation));
  const waiting = learned.filter((skill) => !working.includes(skill));
  Object.assign(arena, { world: new World(power, working), last: performance.now(), spare: 0, seenUses: 0, slowUntil: 0, stick: null });
  arena.held.clear();
  arena.tapped.clear();

  find("arena").hidden = false;
  document.body.style.overflow = "hidden";
  find("arena-name").textContent = power.name;
  find("arena-effect").textContent = power.effect;
  find("arena-hint").textContent = [...new Set(arena.world.triggers)].map((id) => HINTS[id]).join(" Or: ");
  find("arena-extra").textContent = [power.twist, arena.world.inverted ? "" : power.drawback, power.law,
    waiting.length ? `Not in the arena yet: ${waiting.map(({ name }) => name).join(", ")}.` : ""].filter(Boolean).join(" ");
  find("fallen").hidden = true;
  find("act-power").hidden = !arena.world.triggers.includes("press");
  find("arena-canvas").focus();
  cancelAnimationFrame(arena.frame);
  arena.frame = requestAnimationFrame(runFrame);
}

function leaveArena() {
  cancelAnimationFrame(arena.frame);
  arena.world = null;
  find("arena").hidden = true;
  document.body.style.overflow = "";
  find("play-arena").focus();
}

function readInput() {
  const { held, tapped, stick } = arena;
  const axis = (more, less) => Number(held.has(more)) - Number(held.has(less));
  const input = { x: stick?.x ?? axis("right", "left"), y: stick?.y ?? axis("down", "up"), strike: held.has("strike"), guard: held.has("guard") };
  for (const action of TAPS) input[action] = tapped.has(action);
  tapped.clear();
  return input;
}

function runFrame(now) {
  const { world } = arena;
  if (!world) return;
  const elapsed = Math.min(0.1, (now - arena.last) / 1000);
  arena.last = now;
  arena.spare += elapsed * (now < arena.slowUntil ? 0.3 : 1);
  while (arena.spare >= FRAME) {
    const showing = arena.tapped.has("show");
    world.step(FRAME, readInput());
    arena.spare -= FRAME;
    if (world.uses !== arena.seenUses) {
      arena.seenUses = world.uses;
      if (showing || world.uses <= 3) arena.slowUntil = now + 1100;
    }
  }
  paint(world);
  if (world.over && find("fallen").hidden) showFallen(world);
  arena.frame = requestAnimationFrame(runFrame);
}

function paint(world) {
  const canvas = find("arena-canvas");
  const { clientWidth: width, clientHeight: height } = canvas;
  const density = Math.min(2, devicePixelRatio || 1);
  if (canvas.width !== Math.round(width * density) || canvas.height !== Math.round(height * density)) {
    canvas.width = Math.round(width * density);
    canvas.height = Math.round(height * density);
  }
  const ctx = canvas.getContext("2d");
  ctx.setTransform(density, 0, 0, density, 0, 0);
  drawWorld(ctx, world, width, height);

  const { caption } = world;
  const fresh = caption && world.time - caption.at < 3;
  find("caption").textContent = fresh ? caption.text : "";
  find("caption").hidden = !fresh;
  find("arena-score").textContent = `Wave ${Math.max(1, world.wave)}, ${world.felled} felled`;
}

function showFallen(world) {
  find("fallen").hidden = false;
  find("fallen-text").textContent = `Wave ${world.wave}, with ${world.felled} foes felled. Your power woke ${world.uses} ${world.uses === 1 ? "time" : "times"}.`;
  paintLike();
  find("again").focus();
}

function paintLike() {
  const liked = state.liked.includes(power.seed);
  find("arena-like").textContent = liked ? "Kept" : "I'd play this";
  find("arena-like").setAttribute("aria-pressed", liked);
}

function rollIntoArena() {
  rollPower();
  startArena();
}

function press(action) {
  if (TAPS.includes(action)) arena.tapped.add(action);
  else arena.held.add(action);
}

addEventListener("keydown", (event) => {
  if (!arena.world) return;
  if (event.code === "Escape") return leaveArena();
  const action = KEYS[event.code];
  if (!action || !find("fallen").hidden || event.target.closest("button")) return;
  event.preventDefault();
  if (!event.repeat) press(action);
});
addEventListener("keyup", (event) => arena.held.delete(KEYS[event.code]));
addEventListener("blur", () => arena.held.clear());

const canvas = find("arena-canvas");
canvas.addEventListener("pointerdown", (event) => {
  canvas.setPointerCapture(event.pointerId);
  arena.stick = { id: event.pointerId, fromX: event.clientX, fromY: event.clientY, x: 0, y: 0 };
});
canvas.addEventListener("pointermove", (event) => {
  const { stick } = arena;
  if (stick?.id !== event.pointerId) return;
  const x = event.clientX - stick.fromX;
  const y = event.clientY - stick.fromY;
  const pull = Math.max(45, Math.hypot(x, y));
  stick.x = x / pull;
  stick.y = y / pull;
});
for (const type of ["pointerup", "pointercancel"])
  canvas.addEventListener(type, (event) => { if (arena.stick?.id === event.pointerId) arena.stick = null; });

for (const button of document.querySelectorAll("[data-act]")) {
  const action = button.dataset.act;
  button.addEventListener("pointerdown", (event) => {
    event.preventDefault();
    button.setPointerCapture(event.pointerId);
    press(action);
  });
  for (const type of ["pointerup", "pointercancel"]) button.addEventListener(type, () => arena.held.delete(action));
  button.addEventListener("click", (event) => {
    if (event.detail !== 0) return;
    press(action);
    setTimeout(() => arena.held.delete(action), 200);
  });
}

find("play-arena").addEventListener("click", startArena);
find("try-build").addEventListener("click", startArena);
find("leave").addEventListener("click", leaveArena);
find("fallen-leave").addEventListener("click", leaveArena);
find("again").addEventListener("click", startArena);
find("arena-roll").addEventListener("click", rollIntoArena);
find("fallen-roll").addEventListener("click", rollIntoArena);
find("arena-like").addEventListener("click", () => { toggleLike(); paintLike(); });
