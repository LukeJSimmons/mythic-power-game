const find = (id) => document.getElementById(id);
const FRAME = 1 / 60;
const canvas = find("arena");
const controls = new Controls(canvas, document.querySelectorAll("[data-action]"));

let power = findPower(location.hash.slice(1)) ?? findPower("weight-steal");
let world, camera, link, room = null, mode = "trip", atHome = true, earned = 0, told = "", panel = "", wasOut = null, lessons = [], step = 0, greet = true, paused = true, allyChosen = false, last = 0, spare = 0;

const mySeat = () => room?.seats.find(({ id }) => id === room.me);

function heard(message) {
  if (message.type === "lost" || message.type === "full") {
    room = null;
    if (mode === "trip") goHome();
    find("home-story").textContent = message.type === "full" ? "The game is full. Ask someone to leave first." : "Lost the game. Trying to find it again.";
    find("go").disabled = true;
    return;
  }
  room = message;
  const seat = mySeat();
  if (mode !== "trip") return;
  power = findPower(seat.powerId);
  earned = seat.earned;
  render();
  if (!seat.isOut && (wasOut !== false || atHome)) goHome();
  else if (seat.isOut && atHome) enter();
  wasOut = seat.isOut;
}

function restart() {
  if (mode === "trip") return atHome || !mySeat()?.isOut ? goHome() : link.send({ type: "home" });
  if (mySeat()?.isOut) link.send({ type: "home" });
  leaveHome();
  world = new World(power, { grown: grown(), ally: mode === "training" ? null : allyPower(), unbeatable: isSafe(), practice: mode === "practice", training: mode === "training" });
  if (mode === "training") teach(0);
  else bringAlly();
  controls.release();
  render();
}

const plain = ({ lawId, bendId, shapeId, reactionId, movementId }) => findPower([lawId, bendId, shapeId, reactionId, movementId].join("-"));

function goHome() {
  mode = "trip";
  const seat = mySeat();
  if (seat) {
    power = findPower(seat.powerId);
    earned = seat.earned;
  }
  atHome = true;
  world = link?.world ?? new Trip(power, { earned });
  const level = Math.floor(levelAt(earned)), trip = seat?.last;
  const others = room?.seats.filter(({ id }) => id !== room.me) ?? [];
  find("home-result").textContent = !trip ? "" : trip.won ? `You're home, and the ${trip.boss} has fallen. It took ${trip.minutes} ${trip.minutes === 1 ? "minute" : "minutes"}.` : `You fell at ${trip.place.toLowerCase()}. You keep everything you earned.`;
  find("home-story").textContent = earned ? `Your power is level ${level}. ` + (trip?.won || level >= GROWTH.full ? "Go again, or try being someone else." : "Go again a little stronger.") : "Each gate leads to three fights and a boss. Your power is new and small. It grows as you fight.";
  find("home-power").textContent = `Your power: ${power.name}`;
  for (const part of ["hit", "dash", "movement", "harm"]) find(`home-${part}`).textContent = power.text[part];
  find("home-choice").textContent = power.fork ? `Your choice, ${power.fork.name}: ${power.text.fork}` : "";
  find("home-reaction").textContent = power.reaction.when ? `By itself: ${power.text.reaction}` : "";
  find("home-friends").textContent = others.length ? `Here with you: ${others.map(({ name, powerId, trip: where }) => `${name} (${findPower(powerId).name}${where ? `, ${TRIP_NAMES[where].toLowerCase()}` : ""})`).join(". ")}.` : "";
  find("home-address").textContent = room?.addresses?.length ? `Friends on your Wi-Fi can join at ${room.addresses.join(" or ")}` : "";
  find("go").textContent = "Walk into the town";
  find("go").disabled = !seat;
  paintOffer(seat);
  find("home").hidden = false;
  document.body.classList.add("at-home", "trip");
  setPaused(false);
  render();
  if (!find("join").open) find("go").focus();
}

function paintOffer({ offer, picks = [] } = {}) {
  find("home-offer").hidden = !offer;
  find("home-picks").textContent = picks.length ? `You always have: ${picks.map((id) => `${CHOICES[id].name}, ${CHOICES[id].text[0].toLowerCase()}${CHOICES[id].text.slice(1)}`).join(" ")}` : "";
  find("home-offer").lastElementChild.replaceChildren(...(offer?.choices ?? []).map(({ id, name, text }) => {
    const button = document.createElement("button"), title = document.createElement("b");
    title.textContent = name;
    button.append(title, text);
    button.addEventListener("click", () => link.send({ type: "offer", offer: offer.id, choice: id }));
    return button;
  }));
}

function leaveHome() {
  atHome = false;
  find("home").hidden = true;
  document.body.classList.remove("at-home");
  document.body.classList.toggle("trip", mode === "trip");
}

function enter() {
  leaveHome();
  setPaused(false);
}

function learn(isPicking) {
  mode = "training";
  restart();
  setPaused(isPicking);
}

const rollHome = () => link.send({ type: "reroll" });
const pickFork = (forkId) => { link.send({ type: "fork", id: forkId }); canvas.focus(); };
const pickOffer = (choice) => { link.send({ type: "offer", offer: world.hero.offer?.id, choice }); canvas.focus(); };
const pickPanel = (id) => (world.hero.offer ? pickOffer(id) : pickFork(id));

function paintTrip() {
  const { place, rank, foes, won, cleared, mayChoose } = world;
  const isFull = rank >= GROWTH.full, share = isFull ? 1 : levelAt(world.earned) - rank;
  find("level").textContent = isFull ? `Level ${rank}, fully grown` : `Level ${rank}`;
  find("level").style.setProperty("--full", `${share * 100}%`);
  const isTold = world.told?.until > world.time;
  const says = isTold ? `<b>${world.told.title}</b>${world.told.text}` : "";
  if (says !== told) find("told").innerHTML = told = says;
  find("score").textContent = paused && link.canPause ? "Paused" : cleared ? place.name : world.isTown ? place.name : [`${place.name}, ${world.wave} of ${place.waves.length}`, goalWords(world)].filter(Boolean).join(": ");
  const { offer } = world.hero, isPause = Boolean(offer || (cleared && !won)) && !paused && !atHome;
  find("pause").hidden = !isPause;
  if (isPause) {
    find("pause-title").textContent = offer ? offer.title : `${place.name} is clear`;
    find("pause-news").textContent = offer ? offer.text : world.news.length ? `New: ${world.news.join(". ")}.` : "";
    find("forks-now").hidden = !mayChoose && !offer;
    const choices = offer ? offer.choices : mayChoose ? forksOf(power.bendId).map((id) => ({ id, ...BENDS[power.bendId].forks[id] })) : [], shown = choices.map(({ id }) => id).join();
    if (shown !== panel) {
      panel = shown;
      find("forks-now").replaceChildren(...choices.map(({ id, name, text }) => {
        const button = document.createElement("button"), title = document.createElement("b");
        title.textContent = name;
        button.value = id;
        button.append(title, text);
        button.addEventListener("click", () => pickPanel(id));
        return button;
      }));
    }
    for (const button of find("forks-now").children) button.setAttribute("aria-pressed", button.value === power.forkId);
    find("pause-todo").textContent = offer ? "" : !mayChoose ? "You're healed. Walk on when you're ready." : power.fork ? "Try it on these three, or swap. Then walk on." : "Choose how your power grows. You can try both.";
  }
  const fallen = world.players.filter(({ down, out }) => down && !out);
  find("helping").textContent = world.hero.out ? "You're out of this fight. You're back when the place is clear, or the boss gets angry." : world.hero.down ? "You're down. Crawl to a friend. They help you up by standing close." : fallen.length ? `Stand by ${fallen.map(({ name }) => name).join(" and ")} to help them up.` : "";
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
  else if (mode === "trip") link.send({ type: "ally", on });
  else world.setAlly(allyPower());
}

function bringAlly() {
  if (allyChosen || !power.reaction.needsAlly) return;
  find("ally-on").checked = true;
  world.setAlly(allyPower());
}

function choose(next) {
  power = next;
  link.send({ type: "power", id: power.id });
  if (mode === "trip") return;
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
const roll = () => choose(randomPower());

function setPaused(next) {
  paused = next;
  find("panel").classList.toggle("small", !paused);
  document.body.classList.toggle("playing", !paused);
  find("shrink").textContent = paused ? "Play" : mode === "trip" ? (link?.canPause ? "Pause" : "Menu") : "Change";
  find("restart").textContent = mode === "trip" ? "Back to town" : "Restart";
  controls.release();
  if (!paused) canvas.focus();
}

const togglePaused = () => (mode === "trip" && world.isTown ? goHome() : setPaused(!paused));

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
  const passed = Math.min(0.1, (now - last) / 1000);
  last = now;
  if (mode === "trip" || link instanceof NetLine) {
    const isPlaying = mode === "trip";
    link.tick(passed, isPlaying && !atHome && !paused && world === link.world ? controls.read(world, camera) : isPlaying ? { x: 0, y: 0, aim: world.hero.facing, distance: 200 } : null, mode === "trip" && paused && !atHome);
    if (mode === "trip" && link.world) world = link.world;
    if (isPlaying) Object.assign(world, camera ? controls.aim(world, camera) : {});
  }
  if (mode !== "trip") {
    spare += passed * (find("slow").checked ? 0.35 : 1);
    while (spare >= FRAME) {
      spare -= FRAME;
      if (paused) continue;
      const input = controls.read(world, camera);
      Object.assign(world, { aim: input.aim, distance: input.distance });
      world.step(FRAME, input);
    }
  }
  paint();
  requestAnimationFrame(frame);
}

function askName() {
  find("join-name").value = readKept().name ?? "";
  find("join").showModal();
}

find("join-form").addEventListener("submit", () => {
  const name = find("join-name").value.trim() || "Someone";
  writeKept({ name });
  link.join(name);
});
find("join").addEventListener("cancel", (event) => event.preventDefault());

addButtons("laws", LAWS, chooseLaw);
addButtons("bends", BENDS, chooseBend);
addButtons("shapes", SHAPES, chooseShape);
addButtons("movements", MOVEMENTS, chooseMovement);
addButtons("reactions", REACTIONS, chooseReaction);
addButtons("modes", { trip: { name: "The town" }, training: { name: "Training" }, practice: { name: "Practice" }, waves: { name: "Real fight" } }, chooseMode);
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
find("go").addEventListener("click", enter);
find("learn").addEventListener("click", () => learn(false));
find("own").addEventListener("click", () => learn(true));
find("other").addEventListener("click", rollHome);
find("fort").addEventListener("click", () => goHome());
find("roll").addEventListener("click", roll);
for (const id of ["restart", "again"]) find(id).addEventListener("click", () => { restart(); if (mode !== "trip") setPaused(false); });
find("shrink").addEventListener("click", togglePaused);
addEventListener("keyup", (event) => controls.keyUp(event));
addEventListener("keydown", (event) => {
  if (event.ctrlKey || event.metaKey || event.altKey || event.target.closest("button, select, input")) return;
  if (mode === "trip") {
    const options = world.hero.offer?.choices.map(({ id }) => id) ?? (world.mayChoose ? forksOf(power.bendId) : []), choice = options[["Digit1", "Digit2", "Digit3"].indexOf(event.code)];
    if (atHome) return;
    if (choice) pickPanel(choice);
    else if (["KeyP", "Escape"].includes(event.code)) togglePaused();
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
goHome();
link = location.protocol.startsWith("http") ? new NetLine(heard) : new LocalLine(heard);
if (link instanceof NetLine) askName();
else link.tell();
if (findPower(location.hash.slice(1))) link.send({ type: "power", id: location.hash.slice(1) });
requestAnimationFrame((now) => { last = now; frame(now); });
