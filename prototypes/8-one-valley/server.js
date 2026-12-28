const fs = require("node:fs");
const http = require("node:http");
const net = require("node:net");
const os = require("node:os");
const path = require("node:path");
const vm = require("node:vm");
const { execFile } = require("node:child_process");
const { accept } = require("./sockets.js");
const { newInvite, openTunnel } = require("./tunnel.js");
require("./load.js");
for (const file of ["shared.js", "news.js"]) vm.runInThisContext(fs.readFileSync(path.join(__dirname, file), "utf8"), file);

const HELLO = "one-valley", STEP = 1 / 60, TYPES = { ".html": "text/html", ".js": "text/javascript", ".css": "text/css" };
const LIMITS = { lines: 24, players: 8, backlog: 300000, waits: 30000, calls: 200, stumbles: 30, troubles: 20 };
const BACKUPS = { kept: 3, every: 20 * 60 * 1000 };
const FRONTS = ["index.html", "friends.html"];

function findPages() {
  const tagged = FRONTS.filter((name) => fs.existsSync(path.join(__dirname, name)))
    .flatMap((name) => [...fs.readFileSync(path.join(__dirname, name), "utf8").matchAll(/<(?:script src|link rel="stylesheet" href)="([\w-]+\.(?:js|css))"/g)].map(([, file]) => file));
  return { "/": "friends.html", ...Object.fromEntries(["friends.html", ...tagged].map((name) => [`/${name}`, name])) };
}
const PAGES = findPages();
const EDITION = [...new Set(Object.values(PAGES))].map((name) => Math.round(fs.statSync(path.join(__dirname, name), { throwIfNoEntry: false })?.mtimeMs ?? 0)).join("-");

const isPrivate = (address) => /^(127\.|10\.|192\.168\.|169\.254\.|172\.(1[6-9]|2\d|3[01])\.)/.test(address);
const plainAddress = (address) => String(address ?? "").replace(/^::ffff:/, "");
const asNumber = (address) => address.split(".").reduce((sum, part) => sum * 256 + Number(part), 0);
const cards = () => Object.entries(os.networkInterfaces()).flatMap(([name, ones]) => ones.map((one) => ({ ...one, name }))).filter(({ family }) => family === "IPv4");
function isNeighbour(address) {
  if (address === "::1" || isPrivate(address)) return true;
  return net.isIPv4(address) && cards().some((card) => {
    const size = 2 ** (32 - Number(card.cidr?.split("/")[1] ?? 32));
    return Math.floor(asNumber(address) / size) === Math.floor(asNumber(card.address) / size);
  });
}
// A web page elsewhere can point its own name at this computer, so only plain addresses are answered.
function isLocalName(host = "") {
  const name = host.replace(/:\d+$/, "").toLowerCase();
  return net.isIPv4(name) || name === "[::1]" || name === "localhost" || /^[a-z0-9-]+(\.local)?$/.test(name);
}

const isTunnelName = (host = "") => /^[a-z0-9-]+\.trycloudflare\.com(:443)?$/i.test(host);

const worth = ({ name, address }) => (/^(en|eth|wl|Wi-Fi)/i.test(name) ? 4 : 0) + (/^192\.168\./.test(address) ? 2 : /^(10\.|172\.(1[6-9]|2\d|3[01])\.)/.test(address) ? 1 : 0) - (/^(utun|bridge|tun|tap|vmnet|docker|veth|awdl|llw)/i.test(name) || /^169\.254\./.test(address) ? 16 : 0);
const findAddress = (port) => cards().filter((one) => !one.internal && worth(one) > -8).sort((a, b) => worth(b) - worth(a)).map(({ address }) => `http://${address}:${port}`)[0];

const isDamaged = (save) => !save || !Array.isArray(save.things) || !Number.isFinite(save.time) || !Number.isFinite(save.at);
const backupOf = (file, n) => `${file}.backup-${n}`;
const spareSaves = (file) => Array.from({ length: BACKUPS.kept }, (_, i) => backupOf(file, i + 1)).filter((one) => fs.existsSync(one));

function parseSave(file) {
  const text = fs.readFileSync(file, "utf8");
  try {
    const save = JSON.parse(text);
    return isDamaged(save) ? null : save;
  } catch { return null; }
}

function readSave(file) {
  if (!fs.existsSync(file)) return null;
  const save = parseSave(file);
  if (save) return save;
  const kept = `${file}.broken-${Date.now()}`;
  fs.copyFileSync(file, kept);
  console.error(`\n  The saved valley is damaged. I kept the damaged file at\n  ${kept}`);
  for (const spare of spareSaves(file)) {
    const older = parseSave(spare);
    if (!older) continue;
    console.error(`  I'm using the backup from ${new Date(older.at).toLocaleString()} instead. Anything done after that is missing.\n`);
    return older;
  }
  console.error("  There is no backup to use, so this is a new valley and everyone starts again.\n");
  return null;
}

function writeSafely(file, text) {
  const part = `${file}.new`, open = fs.openSync(part, "w");
  try {
    fs.writeFileSync(open, text);
    fs.fsyncSync(open);
  } finally { fs.closeSync(open); }
  fs.renameSync(part, file);
}

function keepBackup(file) {
  const age = Date.now() - (fs.statSync(backupOf(file, 1), { throwIfNoEntry: false })?.mtimeMs ?? 0);
  if (age < BACKUPS.every || !fs.existsSync(file) || !parseSave(file)) return;
  for (let n = BACKUPS.kept - 1; n > 0; n--) if (fs.existsSync(backupOf(file, n))) fs.renameSync(backupOf(file, n), backupOf(file, n + 1));
  writeSafely(backupOf(file, 1), fs.readFileSync(file));
}

function writeSave(file, world) {
  const text = JSON.stringify(world.save());
  fs.mkdirSync(path.dirname(file), { recursive: true });
  keepBackup(file);
  writeSafely(file, text);
}

const SAVE_TROUBLES = { ENOSPC: "The disk is full. Free some space and I'll try again.", EACCES: "I'm not allowed to write there.", EPERM: "I'm not allowed to write there.", EROFS: "That disk can't be written to." };

const troubles = new Map();
function safely(name, act) {
  try { act(); return true; } catch (error) {
    const place = `${name}: ${error?.message}`;
    if (!troubles.has(place) && troubles.size < LIMITS.troubles) console.error(`\n  Something went wrong (${name}), but the game goes on.\n`, error);
    troubles.set(place, (troubles.get(place) ?? 0) + 1);
    return false;
  }
}

function startServer({ port = 4848, host = "0.0.0.0", file = path.join(__dirname, "saves", "valley.json"), saveEvery = 15, invite = "" } = {}) {
  const world = new SharedValley({ save: readSave(file) }), reporter = new Reporter(world), lines = new Set();
  const saving = { isWell: true, at: 0, isDue: false };
  const tellAll = (message) => { for (const line of lines) if (line.hero) line.tell(message); };

  function save() {
    Object.assign(saving, { at: Date.now(), isDue: false });
    try { writeSave(file, world); } catch (error) {
      console.error(`\n  The valley couldn't be saved. ${SAVE_TROUBLES[error.code] ?? error.message}\n  Your last good save is still at ${file}`);
      saving.isWell = false;
      tellAll({ type: "saving", isWell: false });
      return false;
    }
    if (!saving.isWell) {
      console.log("\n  Saving works again.");
      tellAll({ type: "saving", isWell: true });
    }
    return saving.isWell = true;
  }

  const isAnswered = (host) => isLocalName(host) || Boolean(invite && isTunnelName(host));
  const isInvited = ({ url, headers }) => isLocalName(headers.host) || new URL(url, "http://valley").searchParams.get("invite") === invite;

  const server = http.createServer((request, response) => {
    const name = request.url.split("?")[0];
    if (!isAnswered(request.headers.host)) return void response.writeHead(403).end("Not here");
    if (name === "/hello") return void response.writeHead(200, { "content-type": "text/plain" }).end(HELLO);
    if (!["GET", "HEAD"].includes(request.method) || !Object.hasOwn(PAGES, name)) return void response.writeHead(404).end("Not here");
    fs.readFile(path.join(__dirname, PAGES[name]), (error, data) => {
      if (error) return void response.writeHead(404).end("Not here");
      response.writeHead(200, { "content-type": `${TYPES[path.extname(PAGES[name])]}; charset=utf-8`, "cache-control": "no-cache", "x-content-type-options": "nosniff", "x-frame-options": "DENY" }).end(data);
    });
  });
  server.maxConnections = LIMITS.calls;
  server.on("connection", (socket) => { if (!isNeighbour(plainAddress(socket.remoteAddress))) socket.destroy(); });
  server.on("clientError", (_, socket) => socket.destroy());

  function join(line, { key, name, isMe, isNew }) {
    if (line.hero || !sharedIsKey(key)) return;
    if (!line.isInvited) return line.tell({ type: "refused", why: "invite" });
    for (const other of lines) if (other.hero && world.keys.get(other.hero) === key) {
      world.leave(other.hero);
      other.hero = null;
      other.tell({ type: "moved" });
    }
    const known = isNew === true ? null : world.known(key, name);
    if (known && isMe !== true) return line.tell({ type: "known", name: known.name, level: known.level });
    if (known) world.claim(key, name);
    const why = world.players.length >= LIMITS.players ? "full" : world.whyNot(key, name);
    line.hero = why ? null : world.enter(key, name);
    line.viewer = { hero: line.hero };
    if (!line.hero) return line.tell({ type: "refused", why: why || "again" });
    clearTimeout(line.waits);
    console.log(`  ${line.hero.name} came in. ${world.players.length} here.`);
    line.tell({ type: "welcome", name: line.hero.name, asked: sharedName(name), edition: EDITION });
    if (!saving.isWell) line.tell({ type: "saving", isWell: false });
    line.firstsTold = -1;
    saving.isDue = true;
    tellFriends();
  }

  function hear(line, message) {
    if (message.type === "join") return join(line, message);
    if (!line.hero) return;
    if (message.type === "ping" && Number.isFinite(message.at)) return line.tell({ type: "pong", at: message.at });
    if (message.type === "whole") return void (line.viewer = { hero: line.hero });
    if (message.type === "craft") return line.tell({ type: "crafted", ...world.craft(line.hero, message.action) });
    world.hear(line.hero, message);
    if (message.type === "skill") line.tell({ type: "skills", skills: line.hero.skills });
  }

  function leave(line) {
    lines.delete(line);
    clearTimeout(line.waits);
    if (!line.hero) return;
    const { name } = line.hero;
    world.leave(line.hero);
    line.hero = null;
    console.log(`  ${name} left. ${world.players.length} here.`);
    if (world.players.length) saving.isDue = true;
    else save();
    tellFriends();
  }

  server.on("upgrade", (request, socket, first) => {
    if (lines.size >= LIMITS.lines || !isAnswered(request.headers.host)) return void socket.end("HTTP/1.1 503 Service Unavailable\r\n\r\n");
    const line = { hero: null, viewer: null, isInvited: isInvited(request), tell: (message) => line.link.send(JSON.stringify(message)) };
    line.link = accept(request, socket, {
      heard(text) {
        let message;
        try { message = JSON.parse(text); } catch { return; }
        if (message && typeof message === "object" && typeof message.type === "string") safely("a message", () => hear(line, message));
      },
      left: () => safely("leaving", () => leave(line)),
    }, first);
    if (!line.link) return;
    line.waits = setTimeout(() => { if (!line.hero) line.link.close(); }, LIMITS.waits);
    lines.add(line);
  });

  let downs = "";
  function tellFriends() {
    downs = world.players.filter(({ down }) => down).map(({ id }) => id).join();
    const friends = world.players.map((hero) => ({ id: hero.id, name: hero.name, hood: hero.hood, level: GROW.levelOf(hero), x: Math.round(hero.x), y: Math.round(hero.y), ...(hero.down && { down: true }) }));
    for (const line of lines) if (line.hero) {
      line.tell({ type: "friends", friends });
      tellFirsts(line);
    }
  }

  function tellFirsts(line) {
    const { firsts = {} } = line.hero, count = Object.keys(firsts).length;
    if (count === line.firstsTold) return;
    line.firstsTold = count;
    line.tell({ type: "firsts", firsts });
  }

  function tellNews() {
    if (!world.players.length) return;
    if (downs !== world.players.filter(({ down }) => down).map(({ id }) => id).join()) tellFriends();
    reporter.look();
    for (const line of lines) if (line.hero && line.link.backlog < LIMITS.backlog) line.tell(reporter.newsFor(line.viewer));
  }

  function tellHome() {
    for (const [hero, { brought, used }] of world.homeNews) for (const line of lines) if (line.hero && line.hero !== hero) line.tell({ type: "home", name: hero.name, brought, used });
    world.homeNews.clear();
  }

  let last = performance.now(), behind = 0, sentAt = 0, stumbles = 0;
  function stepValley() {
    if (safely("the valley", () => world.step(STEP))) return void (stumbles = 0);
    if (++stumbles % LIMITS.stumbles === 0) safely("recovering", () => world.recover());
  }
  const timers = [
    setInterval(() => {
      const now = performance.now();
      behind = Math.min(0.1, behind + (now - last) / 1000);
      last = now;
      for (; behind >= STEP; behind -= STEP) stepValley();
      if (now - sentAt < 1000 / NEWS.each - 6) return;
      sentAt = now;
      safely("telling players", tellNews);
    }, 1000 / 60),
    setInterval(() => safely("telling players", tellFriends), 1000),
    setInterval(() => safely("telling players", tellHome), 6000),
    setInterval(() => {
      const age = Date.now() - saving.at;
      if ((world.players.length && age > saveEvery * 1000) || (saving.isDue && age > 3000)) save();
    }, 1000),
  ];

  let stopped = null;
  const stop = () => {
    if (stopped !== null) return stopped;
    for (const timer of timers) clearInterval(timer);
    stopped = save();
    for (const line of [...lines]) {
      line.hero = null;
      line.link.bye(JSON.stringify({ type: "closing" }));
    }
    server.close();
    return stopped;
  };
  return new Promise((ready, failed) => {
    server.once("error", (error) => {
      for (const timer of timers) clearInterval(timer);
      failed(error);
    });
    server.listen(port, host, () => {
      server.on("error", (error) => console.error(`  The network had a problem: ${error.message}`));
      ready({ world, server, save, stop, port: server.address().port });
    });
  });
}

const START_TROUBLES = {
  EADDRINUSE: (port) => `Another program is using the game's place on this computer (port ${port}).\n  Close that program or restart the computer, then open this again.`,
  EACCES: () => "I'm not allowed to open the game or read its save. Check that the game's folder belongs to you.",
};

async function play() {
  const invite = process.env.SHARE ? newInvite() : "";
  const port = Number(process.env.PORT ?? 4848), here = `http://localhost:${port}`;
  const open = () => { if (process.env.OPEN && process.platform === "darwin") execFile("open", [here], () => {}); };
  let tunnel = null;
  try {
    const { stop } = await startServer({ port, host: process.env.HOST, file: process.env.SAVE, invite });
    if (invite) tunnel = openTunnel(port, invite);
    const finish = () => {
      tunnel?.kill();
      const isSaved = stop();
      console.log(isSaved ? "\n  The valley is saved. Goodbye.\n" : "\n  The valley was NOT saved just now. The last good save is still there.\n");
      setTimeout(() => process.exit(isSaved ? 0 : 1), 200);
    };
    for (const signal of ["SIGINT", "SIGTERM", "SIGHUP"]) process.on(signal, finish);
    for (const trouble of ["uncaughtException", "unhandledRejection"]) process.on(trouble, (error) => safely("something unexpected", () => { throw error; }));
  } catch (error) {
    const hello = error.code === "EADDRINUSE" && await fetch(`${here}/hello`, { signal: AbortSignal.timeout(3000) }).then((answer) => answer.text()).catch(() => "");
    if (hello === HELLO) {
      console.log("\n  The valley is already running in another window. Opening it.\n");
      return open();
    }
    console.error(`\n  The game couldn't start. ${START_TROUBLES[error.code]?.(port) ?? error.message}\n`);
    process.exit(1);
  }
  if (invite) return open();
  const address = findAddress(port);
  console.log(`\n  The valley is open.\n\n  On this computer:      ${here}`);
  console.log(address ? `  Friends on your Wi-Fi: ${address}` : "  This computer isn't on a Wi-Fi yet, so friends can't join. Connect it, then open this again.");
  console.log("\n  If a friend can't connect:\n   - Check that you're both on the same Wi-Fi, and not a guest one.\n   - Type the whole address, with http:// at the front.\n   - If this Mac asks about incoming connections, choose Allow.\n     If you chose Deny, change it in System Settings > Network > Firewall.");
  console.log("\n  Close this window to stop the game. The valley is saved.\n");
  open();
}

if (require.main === module) play();

module.exports = { startServer };
