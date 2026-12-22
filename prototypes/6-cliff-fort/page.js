const find = (id) => document.getElementById(id);
const FRAME = 1 / 60;
const canvas = find("arena");
const controls = new Controls(canvas, document.querySelectorAll("[data-action]"));

let power = findPower(location.hash.slice(1)) ?? findPower("weight-steal");
let world, camera, mode = "trip", atHome = true, earned = 0, told = "", lessons = [], step = 0, greet = true, paused = true, allyChosen = false, last = 0, spare = 0;

function bank() {
  if (world instanceof Trip && !atHome) earned = world.earned;
}

function restart() {
  bank();
  if (mode === "trip") return goHome();
  leaveHome();
  world = new World(power, { grown: grown(), ally: mode === "training" ? null : allyPower(), unbeatable: isSafe(), practice: mode === "practice", training: mode === "training" });
  if (mode === "training") teach(0);
  else bringAlly();
  controls.release();
  render();
}

const plain = ({ lawId, bendId, shapeId, reactionId, movementId }) => findPower([lawId, bendId, shapeId, reactionId, movementId].join("-"));

function goHome() {
  bank();
  const trip = world instanceof Trip && !atHome ? world : null;
  if (levelAt(earned) < GROWTH.fork) power = plain(power);
  history.replaceState(null, "", `#${power.id}`);
  mode = "trip";
  atHome = true;
  world = new Trip(power, { earned });
  const level = Math.floor(levelAt(earned)), minutes = trip && Math.max(1, Math.round(trip.time / 60));
  find("home-result").textContent = !trip ? "" : trip.won ? `You're home, and the Ram has fallen. It took ${minutes} ${minutes === 1 ? "minute" : "minutes"}.` : !trip.over ? "You walked home. You keep everything you earned." : `You fell at ${trip.place.name.toLowerCase()}. You keep everything you earned.`;
  find("home-story").textContent = earned ? `Your power is level ${level}. ` + (trip?.won || level >= GROWTH.full ? "Go again, or try being someone else." : "Go again a little stronger.") : "Three fights and a boss. Your power is new and small. It grows as you fight.";
  find("home-power").textContent = `Your power: ${power.name}`;
  for (const part of ["hit", "dash", "movement", "harm"]) find(`home-${part}`).textContent = power.text[part];
  find("home-choice").textContent = power.fork ? `Your choice, ${power.fork.name}: ${power.text.fork}` : "";
  find("home-reaction").textContent = power.reaction.when ? `By itself: ${power.text.reaction}` : "";
  find("go").textContent = earned ? "Go again" : "Go to the fort";
  find("home").hidden = false;
  document.body.classList.add("at-home", "trip");
  setPaused(false);
  render();
  find("go").focus();
}

function leaveHome() {
  atHome = false;
  find("home").hidden = true;
  document.body.classList.remove("at-home");
  document.body.classList.toggle("trip", mode === "trip");
}

function setOut() {
  leaveHome();
  world = new Trip(power, { earned, ally: allyPower() });
  bringAlly();
  setPaused(false);
}

function learn(isPicking) {
  mode = "training";
  restart();
  setPaused(isPicking);
}

function rollHome() {
  earned = 0;
  power = pick(allPowers().filter(({ id }) => id !== power.id), Math.random);
  goHome();
}

function pickFork(forkId) {
  power = findPower(`${plain(power).id}-${forkId}`);
  world.chooseFork(power);
  render();
  canvas.focus();
}

function paintTrip() {
  const { place, rank, foes, won, cleared, mayChoose } = world;
  const isFull = rank >= GROWTH.full, share = isFull ? 1 : levelAt(world.earned) - rank;
  find("level").textContent = isFull ? `Level ${rank}, fully grown` : `Level ${rank}`;
  find("level").style.setProperty("--full", `${share * 100}%`);
  const isTold = world.told?.until > world.time;
  const says = isTold ? `<b>${world.told.title}</b>${world.told.text}` : "";
  if (says !== told) find("told").innerHTML = told = says;
  find("score").textContent = paused ? "Paused" : cleared ? place.name : foes.some(({ kind }) => kind === "ram") ? "The Ram" : `${place.name}, ${world.wave} of ${place.waves.length}`;
  const isPause = cleared && !won && !paused;
  find("pause").hidden = !isPause;
  if (isPause) {
    find("pause-title").textContent = `${place.name} is clear`;
    find("pause-news").textContent = world.news.length ? `New: ${world.news.join(". ")}.` : "";
    find("forks-now").hidden = !mayChoose;
    if (mayChoose && find("forks-now").dataset.bend !== power.bendId) {
      find("forks-now").dataset.bend = power.bendId;
      find("forks-now").replaceChildren(...Object.entries(BENDS[power.bendId].forks).map(([id, { name, text }]) => {
        const button = document.createElement("button"), title = document.createElement("b");
        title.textContent = name;
        button.value = id;
        button.append(title, text);
        button.addEventListener("click", () => pickFork(id));
        return button;
      }));
    }
    for (const button of find("forks-now").children) button.setAttribute("aria-pressed", button.value === power.forkId);
    find("pause-todo").textContent = !mayChoose ? "You're healed. Walk on to the right when you're ready." : power.fork ? "Try it on these three, or swap. Then walk on to the right." : "Choose how your power grows. You can try both.";
  }
  if (world.over || world.done) goHome();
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
  if (plain(next).id !== plain(power).id) earned = 0;
  power = next;
  if (mode === "trip") return goHome();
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
  find("shrink").textContent = paused ? "Play" : mode === "trip" ? "Pause" : "Change";
  find("restart").textContent = mode === "trip" ? "Go home" : "Restart";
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
  if (mode === "trip") paintTrip();
  else find("score").textContent = paused ? "Paused" : mode === "training" ? "Training" : world.practice ? `Practice, ${world.felled} felled` : `Wave ${world.wave}, ${world.felled} felled`;
  for (const button of document.querySelectorAll("[data-action]")) {
    const { action } = button.dataset;
    const wait = clamp(((world.hero.ready[action] ?? 0) - world.time) / world.waitFor(world.hero, action), 0, 1);
    button.style.setProperty("--wait", `${wait * 100}%`);
  }
  find("reacts").style.setProperty("--wait", `${clamp(((world.hero.ready.reaction ?? 0) - world.time) / REACTION.wait, 0, 1) * 100}%`);
  find("lesson").classList.toggle("done", world.lessonDone);
  find("over").hidden = !world.over || mode === "trip";
  if (world.over) find("over-text").textContent = `You fell in wave ${world.wave}, after felling ${world.felled}.`;
}

function frame(now) {
  const passed = Math.min(0.1, (now - last) / 1000), isBig = !paused && !atHome && world.slowFor > 0;
  if (isBig) world.slowFor -= passed;
  spare += passed * (find("slow").checked ? 0.35 : 1) * (isBig ? 0.22 : 1);
  last = now;
  while (spare >= FRAME) {
    spare -= FRAME;
    if (paused || atHome) continue;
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
addButtons("modes", { trip: { name: "The fort" }, training: { name: "Training" }, practice: { name: "Practice" }, waves: { name: "Real fight" } }, chooseMode);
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
find("go").addEventListener("click", setOut);
find("learn").addEventListener("click", () => learn(false));
find("own").addEventListener("click", () => learn(true));
find("other").addEventListener("click", rollHome);
find("fort").addEventListener("click", () => goHome());
find("roll").addEventListener("click", roll);
for (const id of ["restart", "again"]) find(id).addEventListener("click", () => { restart(); if (mode !== "trip") setPaused(false); });
find("shrink").addEventListener("click", () => setPaused(!paused));
addEventListener("keyup", (event) => controls.keyUp(event));
addEventListener("keydown", (event) => {
  if (event.ctrlKey || event.metaKey || event.altKey || event.target.closest("button, select, input")) return;
  if (mode === "trip") {
    const fork = world.mayChoose && forksOf(power.bendId)[["Digit1", "Digit2"].indexOf(event.code)];
    if (atHome) return;
    if (fork) pickFork(fork);
    else if (event.code === "KeyP") setPaused(!paused);
    else if (event.code === "KeyF") toggleAlly(!find("ally-on").checked);
    else if (controls.key(event)) event.preventDefault();
    return;
  }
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
if (!location.hash) power = pick(allPowers(), Math.random);
restart();
requestAnimationFrame((now) => { last = now; frame(now); });
