const fs = require("node:fs");
const http = require("node:http");
const os = require("node:os");
const path = require("node:path");
const { accept } = require("./sockets.js");
require("./load.js");

const PORT = Number(process.env.PORT ?? 4747), HOST = process.env.HOST ?? "0.0.0.0";
const SAVES = process.env.SAVES ?? path.join(__dirname, "saves", "players.json");
const TYPES = { ".html": "text/html", ".js": "text/javascript", ".css": "text/css", ".svg": "image/svg+xml", ".png": "image/png", ".webmanifest": "application/manifest+json" };
const HIDDEN = /(^|\/)(\.|saves\/|server\.js|sockets\.js|load\.js|friend\.js|.*\.test\.js|compare)/;

function readSaves() {
  try { return JSON.parse(fs.readFileSync(SAVES, "utf8")); } catch { return {}; }
}

let writing = null;
function save(saved) {
  writing ??= setTimeout(() => {
    writing = null;
    fs.mkdirSync(path.dirname(SAVES), { recursive: true });
    fs.writeFileSync(`${SAVES}.new`, JSON.stringify(saved, null, 1));
    fs.renameSync(`${SAVES}.new`, SAVES);
  }, 500);
}

const room = new Room({ saved: readSaves(), save });
const senders = new Map();
const lines = new Set();
const addresses = Object.values(os.networkInterfaces()).flat().filter(({ family, internal }) => family === "IPv4" && !internal).map(({ address }) => `http://${address}:${PORT}`);

const server = http.createServer((request, response) => {
  let name = "";
  try { name = decodeURIComponent(new URL(request.url, "http://game").pathname).slice(1) || "index.html"; } catch {}
  const file = path.join(__dirname, name), type = TYPES[path.extname(file)];
  if (!name || !type || HIDDEN.test(name) || !file.startsWith(__dirname + path.sep)) return void response.writeHead(404).end("Not here");
  fs.readFile(file, (error, data) => {
    if (error) return void response.writeHead(404).end("Not here");
    response.writeHead(200, { "content-type": `${type}; charset=utf-8`, "cache-control": "no-cache" }).end(data);
  });
});

server.on("upgrade", (request, socket) => {
  const line = { seat: null };
  const link = accept(request, socket, {
    heard(text) {
      let message;
      try { message = JSON.parse(text); } catch { return; }
      if (message?.type !== "join") return room.hear(line.seat, message);
      if (line.seat) return;
      line.seat = room.join(message.name);
      if (!line.seat) return line.send(JSON.stringify({ type: "full" }));
    },
    left() {
      lines.delete(line);
      if (line.seat) room.leave(line.seat);
    },
  });
  if (!link) return;
  line.link = link;
  line.send = link.send;
  lines.add(line);
});

function tellWorlds() {
  const news = new Map();
  for (const line of lines) {
    const world = room.worldOf(room.seats.get(line.seat));
    if (!world || line.link.backlog > 400000) {
      line.world = null;
      continue;
    }
    if (!senders.has(world)) senders.set(world, new Sender());
    const sender = senders.get(world);
    if (!news.has(world)) news.set(world, { next: JSON.stringify(sender.next(world)), whole: null });
    const fresh = news.get(world);
    line.send(line.world === world ? fresh.next : (fresh.whole ??= JSON.stringify(sender.whole())));
    line.world = world;
  }
  for (const world of senders.keys()) if (!news.has(world)) senders.delete(world);
}

let last = performance.now(), told = -1, sentAt = 0;
setInterval(() => {
  const now = performance.now(), passed = Math.min(0.1, (now - last) / 1000);
  last = now;
  room.step(passed);
  if (told !== room.version) {
    told = room.version;
    const state = room.state();
    for (const line of lines) if (line.seat) line.send(JSON.stringify({ ...state, me: line.seat, addresses }));
  }
  if (now - sentAt < 1000 / SENDS - 4) return;
  sentAt = now;
  tellWorlds();
}, 1000 / 60);

server.on("error", (error) => {
  console.error(error.code === "EADDRINUSE" ? `The game is already running, or something else is using port ${PORT}.` : error.message);
  process.exit(1);
});
server.listen(PORT, HOST, () => {
  console.log(`\nOn this computer:  http://localhost:${PORT}`);
  if (HOST === "0.0.0.0") for (const address of addresses) console.log(`For your friends:  ${address}`);
  console.log("\nFriends need to be on the same Wi-Fi. Close this window to stop the game.\n");
});
