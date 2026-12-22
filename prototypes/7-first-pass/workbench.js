const isBench = new URLSearchParams(location.search).has("test");
const benchOn = { grown: () => Number(find("grown").value) / 100, isSafe: () => mode !== "waves" || find("unbeatable").checked, ally: () => (find("ally-on").checked ? findPower(find("ally").value) : null) };
const afterThis = (list, id) => Object.keys(list)[(Object.keys(list).indexOf(id) + 1) % Object.keys(list).length];

function changePart(part) {
  const { lawId, bendId, shapeId, reactionId, movementId, forkId } = { ...power, ...part };
  const next = findPower([lawId, bendId, shapeId, reactionId, movementId, bendId === power.bendId ? forkId : ""].filter(Boolean).join("-"));
  choosePower(next);
}

function choosePower(next) {
  power = next;
  if (mode === "trip") {
    if (mySeat()?.isOut) link.send({ type: "home" });
    link.send({ type: "power", id: power.id });
  } else {
    link.send({ type: "power", id: power.id });
    world.setPower(world.hero, power);
    if (mode === "training") teach(0);
  }
  render();
  canvas.focus();
}

function toggleAlly(on) {
  find("ally-on").checked = find("set-ally").checked = on;
  if (mode === "trip") link.send({ type: "ally", on });
  else if (mode === "training") teach(step);
  else world.setAlly(benchOn.ally());
}

function startBench(next) {
  if (next === "trip") return backToRoom();
  if (mySeat()?.isOut) link.send({ type: "home" });
  mode = next;
  spare = 0;
  world = new World(power, { grown: benchOn.grown(), ally: next === "training" ? null : benchOn.ally(), unbeatable: benchOn.isSafe(), practice: next === "practice", training: next === "training" });
  if (next === "training") teach(0);
  controls.release();
  render();
  canvas.focus();
}

function benchButtons(row, parts, choosePart) {
  for (const [id, { name }] of Object.entries(parts)) {
    const button = document.createElement("button");
    Object.assign(button, { value: id, textContent: name });
    button.addEventListener("click", () => choosePart(id));
    find(row).append(button);
  }
}

function renderBench() {
  if (!isBench) return;
  for (const button of document.querySelectorAll("#forks button")) button.remove();
  benchButtons("forks", { "": { name: "None" }, ...BENDS[power.bendId].forks }, (forkId) => changePart({ forkId }));
  const chosen = { laws: power.lawId, bends: power.bendId, shapes: power.shapeId, movements: power.movementId, reactions: power.reactionId, forks: power.forkId, modes: mode };
  for (const [row, id] of Object.entries(chosen)) for (const button of document.querySelectorAll(`#${row} button`)) button.setAttribute("aria-pressed", button.value === id);
}

function benchKey(event) {
  if (!isBench) return false;
  const number = event.code.startsWith("Digit") ? Number(event.code.slice(5)) - 1 : -1;
  const lawId = !event.shiftKey && Object.keys(LAWS)[number], bendId = event.shiftKey && Object.keys(BENDS)[number];
  const shapeId = Object.keys(SHAPES)[["KeyZ", "KeyX", "KeyC", "KeyV"].indexOf(event.code)];
  const forks = ["", ...forksOf(power.bendId)];
  if (lawId) changePart({ lawId });
  else if (bendId) changePart({ bendId });
  else if (shapeId) changePart({ shapeId });
  else if (event.code === "KeyF") toggleAlly(!find("ally-on").checked);
  else if (event.code === "KeyT") changePart({ reactionId: afterThis(REACTIONS, power.reactionId) });
  else if (event.code === "KeyB") changePart({ forkId: forks[(forks.indexOf(power.forkId) + 1) % forks.length] });
  else if (event.code === "KeyG") changePart({ movementId: afterThis(MOVEMENTS, power.movementId) });
  else if (event.code === "KeyR") choosePower(randomPower());
  else return false;
  return true;
}

function setUpBench() {
  find("bench").hidden = !isBench;
  if (!isBench) return;
  find("bench").classList.add("small");
  benchButtons("laws", LAWS, (lawId) => changePart({ lawId }));
  benchButtons("bends", BENDS, (bendId) => changePart({ bendId }));
  benchButtons("shapes", SHAPES, (shapeId) => changePart({ shapeId }));
  benchButtons("movements", MOVEMENTS, (movementId) => changePart({ movementId }));
  benchButtons("reactions", REACTIONS, (reactionId) => changePart({ reactionId }));
  benchButtons("modes", { trip: { name: "With friends" }, training: { name: "Training" }, practice: { name: "Practice" }, waves: { name: "Real fight" } }, startBench);
  find("ally").append(...allPowers({ reactions: ["none"], movements: ["rush"] }).map(({ id, name }) => new Option(name, id)));
  find("ally").value = "weight-tide-cone-none-rush";
  find("ally").addEventListener("change", () => toggleAlly(true));
  find("ally-on").addEventListener("change", (event) => toggleAlly(event.target.checked));
  find("unbeatable").addEventListener("change", () => { if (mode !== "trip") world.unbeatable = benchOn.isSafe(); });
  find("grown").addEventListener("input", () => { if (mode !== "trip") world.grow(benchOn.grown()); });
  find("roll").addEventListener("click", () => choosePower(randomPower()));
  find("restart").addEventListener("click", () => startBench(mode));
  const label = () => { find("bench-hide").textContent = find("bench").classList.contains("small") ? "Show" : "Hide"; };
  find("bench-hide").addEventListener("click", () => { find("bench").classList.toggle("small"); label(); });
  label();
}
