const find = (id) => document.getElementById(id);
const FRAME = 1 / 60;
const canvas = find("arena");
const controls = new Controls(canvas, document.querySelectorAll("[data-action]"));

let power = findPower(location.hash.slice(1)) ?? findPower("weight-steal");
let world, camera, mode = "training", lessons = [], step = 0, greet = true, paused = true, allyChosen = false, last = 0, spare = 0;

function restart() {
  world = new World(power, { grown: grown(), ally: mode === "training" ? null : allyPower(), unbeatable: isSafe(), practice: mode === "practice", training: mode === "training" });
  if (mode === "training") teach(0);
  else bringAlly();
  controls.release();
  render();
}

const grown = () => Number(find("grown").value) / 100;
const isSafe = () => mode !== "waves" || find("unbeatable").checked;

function chooseMode(next) {
  mode = next;
  restart();
}

function teach(index) {
  lessons = lessonsFor(power, { greet, keys: matchMedia("(pointer:coarse)").matches ? TOUCH : KEYS });
  step = clamp(index, 0, lessons.length - 1);
  const lesson = lessons[step];
  const alone = lesson.range && allyChosen && !find("ally-on").checked;
  world.setLesson(lesson, alone ? null : findPower("weight-steal"));
  find("lesson-title").textContent = `${step + 1} of ${lessons.length}. ${lesson.title}`;
  find("lesson-todo").textContent = lesson.todo;
  find("lesson-why").textContent = lesson.why;
  find("back").disabled = step === 0;
  find("next").textContent = lesson.range ? "New random power" : "Next";
}

function move(by) {
  if (by > 0 && lessons[step].range) roll();
  else teach(step + by);
  canvas.focus();
}

const allyPower = () => (find("ally-on").checked ? findPower(find("ally").value) : null);

function toggleAlly(on) {
  allyChosen = true;
  find("ally-on").checked = on;
  if (mode === "training") teach(step);
  else world.setAlly(allyPower());
}

function bringAlly() {
  if (allyChosen || !power.reaction.needsAlly) return;
  find("ally-on").checked = true;
  world.setAlly(allyPower());
}

function choose(next) {
  power = next;
  history.replaceState(null, "", `#${power.id}`);
  world.setPower(world.hero, power);
  greet = false;
  if (mode === "training") teach(0);
  else bringAlly();
  render();
  canvas.focus();
}

function change(part) {
  const { lawId, bendId, shapeId, reactionId, movementId, forkId } = { ...power, ...part };
  choose(findPower([lawId, bendId, shapeId, reactionId, movementId, forkId].filter(Boolean).join("-")));
}
const chooseLaw = (lawId) => change({ lawId });
const chooseBend = (bendId) => change({ bendId, forkId: bendId === power.bendId ? power.forkId : "" });
const chooseFork = (forkId) => change({ forkId });
const chooseShape = (shapeId) => change({ shapeId });
const chooseReaction = (reactionId) => change({ reactionId });
const chooseMovement = (movementId) => change({ movementId });
const after = (list, id) => Object.keys(list)[(Object.keys(list).indexOf(id) + 1) % Object.keys(list).length];
const roll = () => choose(pick(allPowers().filter(({ id }) => id !== power.id), Math.random));

function setPaused(next) {
  paused = next;
  find("panel").classList.toggle("small", !paused);
  document.body.classList.toggle("playing", !paused);
  find("shrink").textContent = paused ? "Play" : "Change";
  controls.release();
  if (!paused) canvas.focus();
}

function render() {
  find("name").textContent = power.name;
  document.body.classList.toggle("training", mode === "training");
  find("says-hit").textContent = power.text.hit;
  find("says-dash").textContent = power.text.dash;
  find("says-shape").textContent = power.text.shape;
  find("says-movement").textContent = power.text.movement;
  find("says-reaction").textContent = power.text.reaction;
  find("reacts").hidden = !power.reaction.when;
  find("reacts").firstElementChild.textContent = power.reaction.name;
  find("says-fork").textContent = power.text.fork;
  find("says-choice").hidden = !power.fork;
  for (const button of document.querySelectorAll("#forks button")) button.remove();
  addButtons("forks", { "": { name: "None" }, ...BENDS[power.bendId].forks }, chooseFork);
  for (const button of document.querySelectorAll("#forks button")) button.setAttribute("aria-pressed", button.value === power.forkId);
  find("says-harm").textContent = power.text.harm;
  find("says-tip").textContent = power.text.tip;
  for (const button of document.querySelectorAll("#laws button, #bends button, #shapes button, #reactions button, #movements button, #modes button"))
    button.setAttribute("aria-pressed", [power.lawId, power.bendId, power.shapeId, power.reactionId, power.movementId, mode].includes(button.value));
}

function addButtons(row, parts, choosePart) {
  for (const [id, { name }] of Object.entries(parts)) {
    const button = document.createElement("button");
    Object.assign(button, { value: id, textContent: name });
    button.addEventListener("click", () => choosePart(id));
    find(row).append(button);
  }
}

function paint() {
  const { clientWidth: width, clientHeight: height } = canvas;
  const density = Math.min(2, devicePixelRatio || 1);
  if (canvas.width !== Math.round(width * density) || canvas.height !== Math.round(height * density))
    Object.assign(canvas, { width: Math.round(width * density), height: Math.round(height * density) });
  const ctx = canvas.getContext("2d");
  ctx.setTransform(density, 0, 0, density, 0, 0);
  camera = drawWorld(ctx, world, width, height);
  find("health").firstElementChild.style.width = `${Math.max(0, world.hero.hp)}%`;
  find("score").textContent = paused ? "Paused" : mode === "training" ? "Training" : world.practice ? `Practice, ${world.felled} felled` : `Wave ${world.wave}, ${world.felled} felled`;
  for (const button of document.querySelectorAll("[data-action]")) {
    const { action } = button.dataset;
    const wait = clamp(((world.hero.ready[action] ?? 0) - world.time) / world.waitFor(world.hero, action), 0, 1);
    button.style.setProperty("--wait", `${wait * 100}%`);
  }
  find("reacts").style.setProperty("--wait", `${clamp(((world.hero.ready.reaction ?? 0) - world.time) / REACTION.wait, 0, 1) * 100}%`);
  find("lesson").classList.toggle("done", world.lessonDone);
  find("over").hidden = !world.over;
  if (world.over) find("over-text").textContent = `You fell in wave ${world.wave}, after felling ${world.felled}.`;
}

function frame(now) {
  spare += Math.min(0.1, (now - last) / 1000) * (find("slow").checked ? 0.35 : 1);
  last = now;
  while (spare >= FRAME) {
    spare -= FRAME;
    if (paused) continue;
    const input = controls.read(world, camera);
    Object.assign(world, { aim: input.aim, distance: input.distance });
    world.step(FRAME, input);
  }
  paint();
  requestAnimationFrame(frame);
}

addButtons("laws", LAWS, chooseLaw);
addButtons("bends", BENDS, chooseBend);
addButtons("shapes", SHAPES, chooseShape);
addButtons("movements", MOVEMENTS, chooseMovement);
addButtons("reactions", REACTIONS, chooseReaction);
addButtons("modes", { training: { name: "Training" }, practice: { name: "Practice" }, waves: { name: "Real fight" } }, chooseMode);
find("ally").append(...allPowers({ reactions: ["none"], movements: ["rush"] }).map(({ id, name }) => new Option(name, id)));
find("ally").value = "weight-tide-cone-none-rush";
find("ally").addEventListener("change", () => { toggleAlly(true); canvas.focus(); });
find("ally-on").addEventListener("change", (event) => toggleAlly(event.target.checked));
find("unbeatable").addEventListener("change", (event) => { world.unbeatable = isSafe(); });
find("grown").addEventListener("input", () => world.grow(grown()));
find("grown").addEventListener("change", () => canvas.focus());
find("back").addEventListener("click", () => move(-1));
find("next").addEventListener("click", () => move(1));
find("reset").addEventListener("click", () => move(0));
find("roll").addEventListener("click", roll);
for (const id of ["restart", "again"]) find(id).addEventListener("click", () => { restart(); setPaused(false); });
find("shrink").addEventListener("click", () => setPaused(!paused));
addEventListener("keyup", (event) => controls.keyUp(event));
addEventListener("keydown", (event) => {
  if (event.ctrlKey || event.metaKey || event.altKey || event.target.closest("button, select, input")) return;
  const number = event.code.startsWith("Digit") ? Number(event.code.slice(5)) - 1 : -1;
  const law = !event.shiftKey && Object.keys(LAWS)[number], bend = event.shiftKey && Object.keys(BENDS)[number];
  const shape = Object.keys(SHAPES)[["KeyZ", "KeyX", "KeyC", "KeyV"].indexOf(event.code)];
  if (law) chooseLaw(law);
  else if (bend) chooseBend(bend);
  else if (shape) chooseShape(shape);
  else if (event.code === "KeyF") toggleAlly(!find("ally-on").checked);
  else if (mode === "training" && ["Enter", "Backspace", "KeyQ"].includes(event.code)) {
    event.preventDefault();
    if (event.repeat) return;
    move({ Enter: 1, Backspace: -1, KeyQ: 0 }[event.code]);
  } else if (event.code === "KeyT") chooseReaction(after(REACTIONS, power.reactionId));
  else if (event.code === "KeyB") chooseFork(["", ...forksOf(power.bendId)][(forksOf(power.bendId).indexOf(power.forkId) + 2) % (forksOf(power.bendId).length + 1)]);
  else if (event.code === "KeyG") chooseMovement(after(MOVEMENTS, power.movementId));
  else if (event.code === "KeyR") roll();
  else if (event.code === "KeyP") setPaused(!paused);
  else if (controls.key(event)) event.preventDefault();
});
restart();
setPaused(false);
requestAnimationFrame((now) => { last = now; frame(now); });
