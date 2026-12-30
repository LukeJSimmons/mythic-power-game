const canvas = document.getElementById("view"), pen = canvas.getContext("2d");
const chosen = {}, held = new Set(), pressed = new Set();
const mouse = { x: 700, y: 400 };
let world, view = { scale: 1, x: 0, y: 0 };

const restart = () => {
  world = new RoomWorld({ beasts: document.getElementById("beasts").checked ? 2 : 0 });
  for (const [kind, list] of Object.entries(chosen)) world.setLaws(kind, list);
};

for (const [kind, { name }] of Object.entries(ITEMS)) {
  const box = document.createElement("fieldset");
  box.innerHTML = `<legend>${name}</legend>`;
  chosen[kind] = [["weight", 0], ["weight", 0]];
  for (const slot of [0, 1]) {
    const select = document.createElement("select");
    select.setAttribute("aria-label", `${name} law ${slot + 1}`);
    select.add(new Option(slot ? "no second law" : "plain", "weight 0"));
    for (const [id, law] of Object.entries(LAWS))
      for (const way of [-1, 1]) select.add(new Option(`${way < 0 ? law.low : law.high} (${law.name})`, `${id} ${way}`));
    select.onchange = () => {
      const [law, way] = select.value.split(" ");
      chosen[kind][slot] = [law, Number(way)];
      world.setLaws(kind, chosen[kind]);
      select.blur();
    };
    box.append(select);
  }
  document.getElementById("items").append(box);
}

document.getElementById("reset").onclick = (event) => { restart(); event.target.blur(); };
document.getElementById("beasts").onchange = (event) => { restart(); event.target.blur(); };

const MOVE = { KeyW: "up", ArrowUp: "up", KeyS: "down", ArrowDown: "down", KeyA: "left", ArrowLeft: "left", KeyD: "right", ArrowRight: "right" };
const BRING = { Digit1: "campfire", Digit2: "trap", Digit3: "raft" };
addEventListener("keydown", (event) => {
  if (event.target.tagName === "SELECT" || event.metaKey || event.ctrlKey) return;
  if (MOVE[event.code]) held.add(MOVE[event.code]);
  else if (event.code === "Space") pressed.add("dash");
  else if (event.code === "KeyE") pressed.add("hit");
  else if (BRING[event.code]) world.moveItem(BRING[event.code], world.hero.x + Math.cos(world.hero.facing) * 90, world.hero.y + Math.sin(world.hero.facing) * 90);
  else return;
  event.preventDefault();
});
addEventListener("keyup", (event) => held.delete(MOVE[event.code]));
addEventListener("blur", () => held.clear());
canvas.addEventListener("pointermove", (event) => Object.assign(mouse, { x: (event.offsetX - view.x) / view.scale, y: (event.offsetY - view.y) / view.scale }));
canvas.addEventListener("pointerdown", () => pressed.add("hit"));

const COLOURS = { hero: "#c2553a", campfire: "#e8912d", trap: "#7a6a3a", raft: "#a9743f", debris: "#c4a577", fish: "#35657f", beast: "#6b4a5e", rock: "#98918a" };
const circle = (x, y, r) => { pen.beginPath(); pen.arc(x, y, Math.max(0, r), 0, Math.PI * 2); };
const words = (body) => Object.values(body.dials).map((dial) => dial.word).filter(Boolean).join(", ");

function drawBody(body) {
  const top = body.y - body.z, tall = 1 + body.tall * 0.5;
  pen.globalAlpha = body.ghost ? 0.4 : 1;
  pen.save();
  pen.translate(body.x, top);
  pen.scale(1 / Math.sqrt(tall), tall);
  if (body.edge > CHANGED) {
    pen.beginPath();
    for (let i = 0; i < 16; i++) {
      const r = body.r * (i % 2 ? 0.8 : 1.35);
      pen.lineTo(Math.cos((i * Math.PI) / 8) * r, Math.sin((i * Math.PI) / 8) * r);
    }
    pen.closePath();
  } else circle(0, 0, body.r);
  pen.fillStyle = COLOURS[body.kind] ?? "#888";
  pen.fill();
  pen.lineWidth = 1 + body.mass / body.baseMass;
  pen.strokeStyle = body.sticky > CHANGED ? "#7d9a2c" : body.slick > CHANGED ? "#6fb7d6" : "#3d3226";
  pen.stroke();
  pen.restore();
  pen.globalAlpha = 1;
  pen.fillStyle = "#3d3226";
  const label = [ITEMS[body.kind]?.name, words(body)].filter(Boolean).join(": ");
  if (label) pen.fillText(label, body.x, top - body.r * Math.max(1, tall) - 8);
  if (body.kind === "beast") pen.fillText(Math.ceil(body.hp), body.x, top + 4);
  if (Math.abs(body.noise) > CHANGED) {
    circle(body.x, top, body.r + (body.noise > 0 ? 9 + Math.sin(world.time * 9) * 3 : 4));
    pen.setLineDash(body.noise > 0 ? [] : [2, 6]);
    pen.stroke();
    pen.setLineDash([]);
  }
}

function draw() {
  const ratio = devicePixelRatio || 1, width = canvas.clientWidth, height = canvas.clientHeight;
  if (canvas.width !== Math.round(width * ratio)) canvas.width = Math.round(width * ratio);
  if (canvas.height !== Math.round(height * ratio)) canvas.height = Math.round(height * ratio);
  const scale = Math.min(width / ROOM.width, height / ROOM.height);
  view = { scale, x: (width - ROOM.width * scale) / 2, y: (height - ROOM.height * scale) / 2 };
  pen.setTransform(ratio, 0, 0, ratio, 0, 0);
  pen.clearRect(0, 0, width, height);
  pen.setTransform(ratio * scale, 0, 0, ratio * scale, ratio * view.x, ratio * view.y);
  pen.fillStyle = "#cfd9a0";
  pen.fillRect(0, 0, ROOM.width, ROOM.height);
  pen.fillStyle = "#a9cfe0";
  pen.fillRect(ROOM.pond.x, ROOM.pond.y, ROOM.pond.width, ROOM.pond.height);
  pen.fillStyle = "#6f5434";
  for (const { x, y, r } of ROOM.posts) {
    circle(x, y, r);
    pen.fill();
  }
  pen.font = "14px system-ui, sans-serif";
  pen.textAlign = "center";
  for (const [kind, { reach }] of Object.entries(ITEMS)) {
    const item = world.item(kind);
    circle(item.x, item.y, item.r + reach * item.scale);
    pen.lineWidth = 1.5;
    pen.strokeStyle = COLOURS[kind];
    pen.stroke();
  }
  const order = [...world.bodies].sort((a, b) => Boolean(b.isItem) - Boolean(a.isItem) || a.y - b.y);
  for (const body of order) drawBody(body);
  pen.fillStyle = "#3d3226";
  for (const mark of world.marks) {
    if (mark.type === "number") pen.fillText(mark.text, mark.x, mark.y - mark.z - 10);
    if (mark.type !== "pulse") continue;
    circle(mark.x, mark.y, mark.r);
    pen.strokeStyle = "#8a7a5c";
    pen.stroke();
  }
}

let before = performance.now(), owed = 0;
function frame(now) {
  owed = Math.min(0.1, owed + (now - before) / 1000);
  before = now;
  for (; owed >= 1 / 60; owed -= 1 / 60) {
    const { hero } = world, away = Math.hypot(mouse.x - hero.x, mouse.y - hero.y);
    world.step(1 / 60, {
      x: Number(held.has("right")) - Number(held.has("left")), y: Number(held.has("down")) - Number(held.has("up")),
      aim: Math.atan2(mouse.y - hero.y, mouse.x - hero.x), distance: away, hit: pressed.has("hit"), dash: pressed.has("dash"),
    });
    pressed.clear();
  }
  draw();
  document.getElementById("status").textContent = `Health ${Math.ceil(world.hero.hp)} · Fish caught ${world.caught} · On me: ${words(world.hero) || "nothing"}`;
  requestAnimationFrame(frame);
}

restart();
requestAnimationFrame(frame);
