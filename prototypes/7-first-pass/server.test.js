const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const os = require("node:os");
const path = require("node:path");
const { spawn } = require("node:child_process");
const { once } = require("node:events");

const PORT = 4890 + (process.pid % 100);
const folder = fs.mkdtempSync(path.join(os.tmpdir(), "laws-"));
const env = { ...process.env, HOST: "127.0.0.1", PORT, SAVES: path.join(folder, "players.json"), OPEN: "" };
const start = () => spawn(process.execPath, [path.join(__dirname, "server.js")], { env });
const wait = (ms) => new Promise((done) => setTimeout(done, ms));

async function until(check, what) {
  for (let i = 0; i < 100; i++) {
    const found = check();
    if (found) return found;
    await wait(50);
  }
  assert.fail(`Never happened: ${what}`);
}

async function join(name, key = name) {
  const socket = new WebSocket(`ws://127.0.0.1:${PORT}`, { headers: { origin: `http://127.0.0.1:${PORT}` } }), page = { socket, room: null, types: new Set() };
  page.send = (message) => socket.send(JSON.stringify(message));
  page.isAway = (id) => page.room.seats.find((seat) => seat.id === id).isAway;
  socket.addEventListener("message", ({ data }) => {
    const message = JSON.parse(data);
    page.types.add(message.type);
    if (message.type === "room") page.room = message;
  });
  await once(socket, "open");
  page.send({ type: "join", name, key });
  return page;
}

let game;
test.before(async () => {
  game = start();
  await until(() => game.isUp || (game.stdout.once("data", () => { game.isUp = true; }), false), "the game starting");
});
test.after(async () => {
  game.kill();
  await once(game, "exit");
  fs.rmSync(folder, { recursive: true, force: true });
});

test("starting the game twice says so and stops the second copy", async () => {
  const second = start();
  let said = "";
  second.stdout.on("data", (text) => { said += text; });
  const [code] = await once(second, "exit");
  assert.equal(code, 0);
  assert.match(said, /already running/);
});

test("pages sleep, wake, refresh and fill the game over a real connection", async () => {
  const ann = await join("Ann"), bob = await join("Bob");
  await until(() => ann.room && bob.room?.seats.length === 2, "both joining");
  const { me } = ann.room;
  ann.send({ type: "sleep", on: true });
  await until(() => bob.isAway(me), "Ann asleep");
  ann.send({ type: "ping", at: 1 });
  await until(() => !bob.isAway(me), "a ping waking Ann");

  bob.send({ type: "go" });
  ann.send({ type: "go" });
  await until(() => ann.types.has("world"), "the fight arriving");
  ann.socket.close();
  await until(() => bob.isAway(me), "Ann dropping");
  const again = await join("Ann");
  await until(() => again.room && again.types.has("world"), "Ann back in the fight");
  assert.equal(again.room.me, me);

  const others = [];
  for (const name of ["Cat", "Dan", "Eve", "Fay"]) others.push(await join(name));
  await until(() => others.every(({ room }) => room), "six playing");
  const late = await join("Gus");
  await until(() => late.types.has("full"), "the seventh being told");
  others[0].send({ type: "leave" });
  await until(() => bob.room.seats.length === 5, "a seat opening");
  late.send({ type: "join", name: "Gus", key: "Gus" });
  await until(() => late.room, "the seventh getting in");
  for (const { socket } of [again, bob, late, ...others]) socket.close();
});
