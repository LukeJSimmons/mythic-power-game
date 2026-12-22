const fs = require("node:fs");
const http = require("node:http");
const path = require("node:path");
const { execFile } = require("node:child_process");
const { accept } = require("./sockets.js");
const { Seats } = require("./seats.js");
const { findAddresses } = require("./addresses.js");
require("./load.js");

const PORT = Number(process.env.PORT ?? 4747), HOST = process.env.HOST ?? "0.0.0.0";
const SAVES = process.env.SAVES ?? path.join(__dirname, "saves", "players.json");
const HERE = `http://localhost:${PORT}`, HELLO = "laws-and-bends";
const TYPES = { ".html": "text/html", ".js": "text/javascript", ".css": "text/css", ".svg": "image/svg+xml", ".png": "image/png", ".webmanifest": "application/manifest+json" };
const HIDDEN = /(^|\/)(\.|saves\/|notes\/|server\.js|sockets\.js|seats\.js|addresses\.js|load\.js|friend\.js|.*\.test\.js|compare)/;
const STUCK = 120;

function readSaves() {
  try { return JSON.parse(fs.readFileSync(SAVES, "utf8")); } catch {}
  try { fs.copyFileSync(SAVES, `${SAVES}.broken`); } catch {}
  return {};
}

let writing = null;
function write(saved) {
  clearTimeout(writing);
  writing = null;
  fs.mkdirSync(path.dirname(SAVES), { recursive: true });
  fs.writeFileSync(`${SAVES}.new`, JSON.stringify(saved, null, 1));
  fs.renameSync(`${SAVES}.new`, SAVES);
}
const save = (saved) => { writing ??= setTimeout(() => write(saved), 500); };

const room = new Room({ saved: readSaves(), save });
const seats = new Seats(room);
const senders = new Map();
const lines = new Set();
let addresses = findAddresses(PORT), told = -1;

const troubles = new Map();
function safely(name, act) {
  try {
    act();
    troubles.delete(name);
  } catch (error) {
    const times = (troubles.get(name) ?? 0) + 1;
    troubles.set(name, times);
    if (times === 1) console.error(`Something went wrong (${name}), but the game goes on.\n`, error);
    return times;
  }
}

const server = http.createServer((request, response) => {
  let name = "";
  try { name = decodeURIComponent(new URL(request.url, "http://game").pathname).slice(1) || "index.html"; } catch {}
  if (name === "hello") return void response.writeHead(200, { "content-type": "text/plain" }).end(HELLO);
  const file = path.join(__dirname, name), type = TYPES[path.extname(file)];
  if (!name || !type || HIDDEN.test(name) || !file.startsWith(__dirname + path.sep)) return void response.writeHead(404).end("Not here");
  fs.readFile(file, (error, data) => {
    if (error) return void response.writeHead(404).end("Not here");
    response.writeHead(200, { "content-type": `${type}; charset=utf-8`, "cache-control": "no-cache" }).end(data);
  });
});

function hear(line, message) {
  if (message.type === "ping" || message.type === "input") seats.sleep(line, false);
  if (message.type === "ping") return line.tell({ type: "pong", at: message.at });
  if (message.type === "join") {
    if (line.seat) return;
    line.seat = seats.enter(line, message);
    if (!line.seat) line.tell({ type: "full" });
    return;
  }
  if (!line.seat) return;
  if (message.type === "sleep") return seats.sleep(line, Boolean(message.on));
  if (message.type === "leave") {
    seats.leave(line);
    line.seat = line.world = null;
    return;
  }
  room.hear(line.seat, message);
  const hero = message.type === "input" && room.seats.get(line.seat)?.hero;
  if (hero && Number.isFinite(message.turn)) Object.assign(hero, { heard: message.turn, heardAt: seats.worldOf(room.seats.get(line.seat))?.time ?? 0 });
}

server.on("upgrade", (request, socket) => {
  const line = { seat: null, world: null };
  const link = accept(request, socket, {
    heard(text) {
      let message;
      try { message = JSON.parse(text); } catch { return; }
      if (message && typeof message === "object") safely("a message", () => hear(line, message));
    },
    left() {
      lines.delete(line);
      safely("leaving", () => seats.lost(line));
    },
  });
  if (!link) return;
  line.link = link;
  line.tell = (message) => link.send(JSON.stringify(message));
  line.moved = () => {
    line.tell({ type: "moved" });
    line.seat = line.world = null;
  };
  lines.add(line);
});

function tellRoom() {
  if (told === room.version) return;
  told = room.version;
  const state = room.state(), away = seats.awayIds;
  for (const seat of state.seats) Object.assign(seat, { isAway: away.includes(seat.id), isIn: Boolean(room.seats.get(seat.id)?.hero) });
  for (const line of lines) if (line.seat) line.tell({ ...state, me: line.seat, addresses });
}

function tellWorlds() {
  const news = new Map();
  const newsOf = (world) => {
    if (!news.has(world)) {
      if (!senders.has(world)) senders.set(world, new Sender());
      const sender = senders.get(world), next = JSON.stringify(sender.next(world));
      news.set(world, { next, sender, whole: null });
    }
    return news.get(world);
  };
  for (const line of lines) {
    const seat = room.seats.get(line.seat), spot = line.seat && seats.spotOf(line);
    const world = seat?.hero && spot && seats.isHere(spot) ? seats.worldOf(seat) : null;
    if (!world || line.link.backlog > 400000) {
      line.world = null;
      continue;
    }
    const fresh = newsOf(world);
    line.link.send(line.world === world ? fresh.next : (fresh.whole ??= JSON.stringify(fresh.sender.whole())));
    line.world = world;
  }
  for (const world of senders.keys()) if (!news.has(world)) senders.delete(world);
}

function sendAllHome() {
  console.error("This fight is stuck, so everyone goes home. Nothing earned is lost.");
  for (const id of [...room.seats.keys()]) safely("going home", () => room.hear(id, { type: "home" }));
  troubles.clear();
}

let last = performance.now(), sentAt = 0;
setInterval(() => {
  const now = performance.now(), passed = Math.min(0.1, (now - last) / 1000);
  last = now;
  safely("dropped players", () => seats.step(passed));
  if (safely("the fight", () => room.step(passed)) > STUCK) sendAllHome();
  safely("telling the room", tellRoom);
  if (now - sentAt < 1000 / SENDS - 4) return;
  sentAt = now;
  safely("telling the fight", tellWorlds);
}, 1000 / 60);

setInterval(() => {
  const found = findAddresses(PORT);
  if (found.join() === addresses.join()) return;
  addresses = found;
  room.changed();
  sayAddress();
}, 5000).unref();

for (const signal of ["SIGINT", "SIGTERM", "SIGHUP"]) process.on(signal, () => {
  safely("saving", () => {
    for (const seat of room.seats.values()) room.keep(seat);
    write(room.saved);
  });
  process.exit(0);
});

const openPage = (then = () => {}) => (process.env.OPEN && process.platform === "darwin" ? execFile("open", [HERE], then) : then());

function sayAddress() {
  if (HOST !== "0.0.0.0") return;
  console.log(addresses.length ? `  Friends on your Wi-Fi: ${addresses[0]}` : "  This computer isn't on a Wi-Fi yet, so friends can't join.");
}

server.on("error", async (error) => {
  if (error.code !== "EADDRINUSE") {
    console.error(`The game couldn't start: ${error.message}`);
    process.exit(1);
  }
  const hello = await fetch(`${HERE}/hello`).then((answer) => answer.text()).catch(() => "");
  if (hello === HELLO) {
    console.log("\n  The game is already running in another window. Opening it.\n");
    return openPage(() => process.exit(0));
  }
  console.error(`\n  Another program is using port ${PORT}. Close it, or restart this computer, then try again.\n`);
  process.exit(1);
});

server.listen(PORT, HOST, () => {
  console.log("\n  The game is running.\n");
  console.log(`  On this computer:      ${HERE}`);
  sayAddress();
  console.log("\n  If your Mac asks about incoming connections, choose Allow.");
  console.log("  Close this window to stop the game.\n");
  openPage();
});
