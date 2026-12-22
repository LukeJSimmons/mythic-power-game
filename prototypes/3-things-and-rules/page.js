const find = (id) => document.getElementById(id);
const STORAGE_KEY = "mythic-powers";
const FRAME = 1 / 60;
const SCENES = {
  swing: { seconds: 2, moments: [[0.4, "swing"], [1, "swing"]], near: true },
  set: { seconds: 2, moments: [[0.4, "set"]] },
  rule: { seconds: 2.8, moments: [[0.3, "set"], [1.3, "rule"]] },
  reaction: { seconds: 2.8, moments: [[0.3, "set"], [1.3, "reaction"]] },
};
const CHOICES = {
  thingId: { list: THINGS, keys: ["1", "2", "3"] },
  ruleId: { list: RULES, keys: ["4", "5"] },
  reactionId: { list: REACTIONS, keys: ["6", "7", "8", "9"] },
};

const saved = load();
let power = findPower(location.hash.slice(1)) ?? rollPower(Math.random, null, saved.tried);
let fight = null;
let demo = null;
let playing = false;
let camera = null;
let last = 0;
let spare = 0;
let captionUntil = 0;

saved.tried = saved.tried.filter(findPower);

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

const change = (part, id) => {
  const parts = { ...power, [part]: id };
  choose(findPower(`${parts.thingId}-${parts.ruleId}-${parts.reactionId}`));
};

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

function showCaption() { captionUntil = performance.now() + 9000; }

const partNames = () => ({ ...power.labels, reaction: power.reactionId === "none" ? "Reaction" : power.reaction.name });
const sentences = () => Object.entries(partNames())
  .map(([part, name]) => `<li data-scene="${part}"><b>${name}</b> <span>${power.text[part]}</span></li>`).join("");

function render() {
  const { thing, thingId } = power;
  document.documentElement.style.setProperty("--thing", `var(--${thingId})`);
  for (const id of ["power-name", "hud-name"]) find(id).textContent = power.name;
  find("says").innerHTML = find("caption").innerHTML = sentences();
  find("cost").textContent = thing.cost;
  find("caption").insertAdjacentHTML("beforeend", `<li><b>Cost</b> <span>${thing.cost}</span></li>`);
  for (const button of document.querySelectorAll("[data-button]")) button.firstChild.textContent = power.labels[button.dataset.button];
  for (const part of Object.keys(CHOICES))
    for (const input of document.querySelectorAll(`[name=${part}]`)) input.checked = input.value === power[part];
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
  setScene(world, "swing");
  return world;
}

function setScene(world, scene) {
  world.foes = [];
  Object.assign(world, { scene, sceneBegan: world.time, shown: 0 });
  Object.assign(world.hero, { x: 700, y: 500, facing: 0, timers: {} });
  world.setPower(power);
  const near = SCENES[scene].near ? [[62, -28], [66, 30]] : [[95, 85], [-90, -60]];
  for (const [x, y] of [...near, [150, -10], [205, 55], [195, -75], [290, 10]])
    world.addFoe("hound", 700 + x, 500 + y, { dummy: true, hp: 90, maxHp: 90, facing: Math.PI });
}

function stepDemo() {
  const { seconds, moments } = SCENES[demo.scene];
  const age = demo.time - demo.sceneBegan;
  if (age > seconds) {
    const scenes = Object.keys(SCENES).filter((scene) => scene !== "reaction" || power.reactionId !== "none");
    setScene(demo, scenes[(scenes.indexOf(demo.scene) + 1) % scenes.length]);
    return;
  }
  const input = { x: 0, y: 0, aim: { angle: 0, distance: 235 } };
  const [at, part] = moments[demo.shown] ?? [];
  if (age > at) {
    demo.shown++;
    if (part === "reaction") showReaction();
    else input[part] = true;
  }
  demo.step(FRAME, input);
}

function showReaction() {
  if (power.reactionId === "hit") demo.set(demo.hero, "hurt", 0.4);
  if (power.reactionId === "fell") demo.hurt(demo.foes[0], 999);
  demo.react(power.reactionId);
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
  const { meter, stunned, hero } = fight;
  find("health").style.width = `${hero.hp}%`;
  find("cost-bar").style.width = `${meter * 100}%`;
  find("meter").classList.toggle("over", stunned);
  find("meter").setAttribute("aria-valuenow", Math.round(meter * 100));
  find("meter-name").textContent = stunned ? "Stunned" : power.thing.meter;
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
  for (const canvas of document.querySelectorAll("canvas[data-thing]")) {
    const { ctx, width, height } = fit(canvas);
    ctx.clearRect(0, 0, width, height);
    ctx.lineCap = ctx.lineJoin = "round";
    const storm = canvas.dataset.thing === "storm";
    drawPiece(ctx, canvas.dataset.thing, width / 2, height / 2 + (storm ? 9 : 0), storm ? 8 : 13, 0, 0.2);
  }
}

function matchTheme() {
  const chosen = document.documentElement.dataset.theme;
  useLook(chosen ? chosen === "dark" : matchMedia("(prefers-color-scheme: dark)").matches);
  drawIcons();
}

const RULE_ICONS = {
  returns: '<path d="M6 28C20 34 36 26 33 14 30 6 18 8 9 17"/><path d="M9 9v9h9"/>',
  splits: '<path d="M4 20h13M17 20 32 8M17 20h18M17 20 32 32"/>',
};
const ICONS = {
  thingId: (id) => `<canvas data-thing="${id}"></canvas>`,
  ruleId: (id) => `<svg viewBox="0 0 40 40" aria-hidden="true">${RULE_ICONS[id]}</svg>`,
  reactionId: () => "",
};

function buildChoices() {
  for (const [part, { list, keys }] of Object.entries(CHOICES))
    find(part).innerHTML = Object.entries(list).map(([id, { name, thing }], i) =>
      `<label><input type="radio" name="${part}" value="${id}">${ICONS[part](id)}<span>${thing ? `${name}: ${thing}` : name}</span><kbd>${keys[i]}</kbd></label>`).join("");
}

buildChoices();
matchTheme();
demo = newDemo();
render();
new MutationObserver(matchTheme).observe(document.documentElement, { attributes: true, attributeFilter: ["data-theme"] });
matchMedia("(prefers-color-scheme: dark)").addEventListener("change", matchTheme);

for (const part of Object.keys(CHOICES)) find(part).addEventListener("change", (event) => change(part, event.target.value));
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
  for (const [part, { list, keys }] of Object.entries(CHOICES))
    if (keys.includes(event.key)) return change(part, Object.keys(list)[keys.indexOf(event.key)]);
  if (event.code === "KeyR") return roll();
  if (!playing) return;
  if (event.code === "Escape") return openSheet();
  if (event.code === "KeyQ") { saved.slow = !saved.slow; save(); return; }
  if (event.target.closest("button") && event.code === "Space") return;
  if (controls.key(event)) event.preventDefault();
});
requestAnimationFrame((now) => { last = now; frame(now); });
