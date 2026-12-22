const find = (id) => document.getElementById(id);
const STORAGE_KEY = "mythic-powers";
const FRAME = 1 / 60;
const SCENE_SECONDS = { strike: 2.9, move: 1.7, big: 3.2 };
const ELEMENT_KEYS = ["1", "2", "3", "4", "5", "6"];
const BEHAVIOUR_KEYS = ["7", "8", "9", "0"];

const saved = load();
let power = findPower(location.hash.slice(1)) ?? rollPower(Math.random, null, saved.tried);
let fight = null;
let demo = null;
let playing = false;
let camera = null;
let last = 0;
let spare = 0;
let captionUntil = 0;

const controls = new Controls(find("arena"), document.querySelectorAll("[data-button]"));
const prefersStill = matchMedia("(prefers-reduced-motion: reduce)");

function load() {
  try {
    return { tried: [], hideWords: false, unbeatable: false, slow: false, ...JSON.parse(localStorage.getItem(STORAGE_KEY)) };
  } catch {
    return { tried: [], hideWords: false, unbeatable: false, slow: false };
  }
}

function save() {
  try { localStorage.setItem(STORAGE_KEY, JSON.stringify(saved)); } catch {}
}

function choose(next) {
  power = next;
  history.replaceState(null, "", `#${power.id}`);
  if (playing) {
    fight.setPower(power);
    markTried();
    showCaption();
  } else demo = newDemo();
  render();
}

const roll = () => choose(rollPower(Math.random, power.id, saved.tried));

function markTried() {
  if (!saved.tried.includes(power.id)) saved.tried.push(power.id);
  save();
}

function startFight() {
  if (!fight || fight.over) fight = new World(power, { unbeatable: saved.unbeatable });
  else if (fight.power !== power) fight.setPower(power);
  fight.unbeatable = saved.unbeatable;
  playing = true;
  markTried();
  controls.release();
  document.body.classList.add("playing");
  find("sheet").inert = true;
  find("hud").inert = false;
  showCaption();
  render();
  find("arena").focus();
}

function openSheet() {
  playing = false;
  controls.release();
  demo = newDemo();
  document.body.classList.remove("playing");
  find("sheet").inert = false;
  find("hud").inert = true;
  render();
  find("sheet").scrollTop = 0;
  find("fight").focus({ preventScroll: true });
}

function showCaption() { captionUntil = performance.now() + 5000; }

const sentences = () => Object.keys(BUTTONS)
  .map((button) => `<li data-scene="${button}"><b>${BUTTONS[button].name}</b> <span>${power.text[button]}</span></li>`).join("");

function render() {
  const { element } = power;
  document.documentElement.style.setProperty("--element", `var(--${power.elementId})`);
  for (const id of ["power-name", "hud-name"]) find(id).textContent = power.name;
  find("says").innerHTML = find("caption").innerHTML = sentences();
  find("to-foes").textContent = element.toFoes;
  find("cost").textContent = element.cost;
  find("caption").insertAdjacentHTML("beforeend", `<li><b>Cost</b> <span>${element.cost}</span></li>`);
  for (const input of document.querySelectorAll("[name=element]")) input.checked = input.value === power.elementId;
  for (const input of document.querySelectorAll("[name=behaviour]")) input.checked = input.value === power.behaviourId;
  for (const id of ["hideWords", "unbeatable", "slow"]) find(id).checked = saved[id];
  document.body.classList.toggle("wordless", saved.hideWords);
  find("tried").textContent = `${saved.tried.length} of 24 tried`;
  const fallen = fight?.over;
  find("fallen").hidden = !fallen;
  if (fallen) find("fallen").textContent = `You fell in wave ${fight.wave}, after felling ${fight.felled} foes.`;
  find("fight").textContent = fallen ? "Fight again" : fight ? "Back to the fight" : "Fight";
}

function newDemo() {
  const world = new World(power, { waves: false, unbeatable: true, random: makeRandom(3) });
  world.scene = "strike";
  setScene(world);
  return world;
}

function setScene(world) {
  world.setPower(power);
  world.sceneBegan = world.time;
  world.shown = 0;
  world.foes = [];
  world.rocks = [];
  Object.assign(world.hero, { x: 700, y: 500, leap: null, facing: 0, timers: {} });
  for (const [x, y] of [[150, -10], [215, 55], [195, -75], [270, 0], [95, 85], [-120, -60]])
    world.addFoe("hound", 700 + x, 500 + y, { dummy: true, hp: 90, maxHp: 90, facing: Math.PI });
}

function stepDemo() {
  const age = demo.time - demo.sceneBegan;
  if (age > SCENE_SECONDS[demo.scene]) {
    const scenes = Object.keys(BUTTONS);
    demo.scene = scenes[(scenes.indexOf(demo.scene) + 1) % 3];
    setScene(demo);
  }
  const uses = demo.scene === "strike" ? [0.4, 1] : [0.4];
  const input = { x: 0, y: 0, aim: { angle: 0, distance: 195 } };
  if (age > uses[demo.shown]) { demo.shown++; input[demo.scene] = true; }
  demo.step(FRAME, input);
}

function fit(canvas) {
  const { clientWidth: width, clientHeight: height } = canvas;
  const density = Math.min(2, devicePixelRatio || 1);
  if (canvas.width !== Math.round(width * density) || canvas.height !== Math.round(height * density)) {
    canvas.width = Math.round(width * density);
    canvas.height = Math.round(height * density);
  }
  const ctx = canvas.getContext("2d");
  ctx.setTransform(density, 0, 0, density, 0, 0);
  return { ctx, width, height };
}

function paintFight(now) {
  const { ctx, width, height } = fit(find("arena"));
  camera = drawWorld(ctx, fight, width, height, { aim: controls.preview(fight, camera), showNumbers: !saved.hideWords });
  const { strain, inBacklash, hero, element } = fight;
  find("health").style.width = `${hero.hp}%`;
  find("strain").style.width = `${strain}%`;
  find("meter").classList.toggle("over", inBacklash);
  find("meter").setAttribute("aria-valuenow", Math.round(strain));
  find("meter-name").textContent = inBacklash ? element.backlash : element.meter;
  find("score").textContent = `Wave ${Math.max(1, fight.wave)}, ${fight.felled} felled`;
  find("caption").hidden = now > captionUntil || saved.hideWords;
}

function paintDemo() {
  const { ctx, width, height } = fit(find("demo"));
  const zoom = Math.min(width / 640, height / 520);
  drawWorld(ctx, demo, width, height, { camera: { zoom, x: 760, y: 500 }, showNumbers: false });
  for (const item of find("says").children) item.classList.toggle("on", item.dataset.scene === demo.scene);
}

function frame(now) {
  spare += Math.min(0.1, (now - last) / 1000) * (saved.slow ? 0.35 : 1);
  last = now;
  while (spare >= FRAME) {
    spare -= FRAME;
    if (playing) fight.step(FRAME, controls.read(fight, camera));
    else if (!prefersStill.matches) stepDemo();
  }
  if (playing) paintFight(now); else paintDemo();
  if (playing && fight.over) openSheet();
  requestAnimationFrame(frame);
}

function drawIcons() {
  for (const canvas of document.querySelectorAll("canvas[data-element]")) {
    const { ctx, width, height } = fit(canvas);
    ctx.clearRect(0, 0, width, height);
    ctx.lineCap = ctx.lineJoin = "round";
    drawPiece(ctx, canvas.dataset.element, width / 2, height / 2, canvas.dataset.element === "storm" ? 7 : 10, -0.5, 0.2);
  }
}

function matchTheme() {
  const chosen = document.documentElement.dataset.theme;
  useLook(chosen ? chosen === "dark" : matchMedia("(prefers-color-scheme: dark)").matches);
  drawIcons();
}

function buildChoices() {
  const choice = (group, id, name, icon, key) =>
    `<label><input type="radio" name="${group}" value="${id}">${icon}<span>${name}</span><kbd>${key}</kbd></label>`;
  find("elements").innerHTML = Object.entries(ELEMENTS)
    .map(([id, { name }], i) => choice("element", id, name, `<canvas data-element="${id}"></canvas>`, ELEMENT_KEYS[i])).join("");
  find("behaviours").innerHTML = Object.entries(BEHAVIOURS)
    .map(([id, { name }], i) => choice("behaviour", id, name, `<svg viewBox="0 0 40 40" aria-hidden="true">${BEHAVIOUR_ICONS[id]}</svg>`, BEHAVIOUR_KEYS[i])).join("");
}

const BEHAVIOUR_ICONS = {
  returns: '<path d="M6 28C20 34 36 26 33 14 30 6 18 8 9 17"/><path d="M9 9v9h9"/>',
  splits: '<path d="M4 20h13M17 20 32 8M17 20h18M17 20 32 32"/>',
  orbits: '<circle cx="20" cy="20" r="14"/><circle class="dot" cx="20" cy="20" r="4"/><circle class="dot" cx="32" cy="12" r="4"/>',
  pulls: '<path d="M4 20h9M27 20h9M20 4v9M20 27v9M9 16l4 4-4 4M31 16l-4 4 4 4M16 9l4 4 4-4M16 31l4-4 4 4"/>',
};

buildChoices();
matchTheme();
demo = newDemo();
render();
new MutationObserver(matchTheme).observe(document.documentElement, { attributes: true, attributeFilter: ["data-theme"] });
matchMedia("(prefers-color-scheme: dark)").addEventListener("change", matchTheme);

find("elements").addEventListener("change", (event) => choose(findPower(`${event.target.value}-${power.behaviourId}`)));
find("behaviours").addEventListener("change", (event) => choose(findPower(`${power.elementId}-${event.target.value}`)));
for (const id of ["hideWords", "unbeatable", "slow"])
  find(id).addEventListener("change", (event) => { saved[id] = event.target.checked; save(); render(); });
find("fight").addEventListener("click", startFight);
find("roll").addEventListener("click", roll);
find("hud-roll").addEventListener("click", () => { roll(); find("arena").focus(); });
find("hud-name").addEventListener("click", openSheet);
addEventListener("hashchange", () => { const next = findPower(location.hash.slice(1)); if (next && next !== power) choose(next); });
addEventListener("keyup", (event) => controls.keyUp(event));
addEventListener("keydown", (event) => {
  if (event.ctrlKey || event.metaKey || event.altKey) return;
  const element = Object.keys(ELEMENTS)[ELEMENT_KEYS.indexOf(event.key)];
  const behaviour = Object.keys(BEHAVIOURS)[BEHAVIOUR_KEYS.indexOf(event.key)];
  if (element || behaviour) return choose(findPower(`${element ?? power.elementId}-${behaviour ?? power.behaviourId}`));
  if (event.code === "KeyR") return roll();
  if (!playing) return;
  if (event.code === "Escape") return openSheet();
  if (event.code === "KeyQ") { saved.slow = !saved.slow; save(); return; }
  if (event.target.closest("button") && event.code === "Space") return;
  if (controls.key(event)) event.preventDefault();
});
requestAnimationFrame((now) => { last = now; frame(now); });
