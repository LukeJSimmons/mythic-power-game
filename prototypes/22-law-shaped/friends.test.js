const test = require("node:test");
const assert = require("node:assert");
const fs = require("node:fs");
const http = require("node:http");
const os = require("node:os");
const net = require("node:net");
const path = require("node:path");
const zlib = require("node:zlib");
const { accept } = require("./sockets.js");
const { startServer } = require("./server.js");

const until = async (isDone, what, seconds = 8) => {
  for (const from = Date.now(); !isDone(); await new Promise((next) => setTimeout(next, 20))) assert.ok(Date.now() - from < seconds * 1000, `waited too long for ${what}`);
};
const keyOf = (name) => name.toLowerCase().padEnd(20, "0");
const folder = () => fs.mkdtempSync(path.join(os.tmpdir(), "valley-"));

async function friend(port, name, { key = keyOf(name) } = {}) {
  const socket = new WebSocket(`ws://127.0.0.1:${port}`, { headers: { origin: `http://127.0.0.1:${port}` } });
  const one = { socket, mirror: new Mirror(), said: [], bytes: 0, turn: 0, send: (message) => socket.send(JSON.stringify(message)), isOpen: true };
  one.act = (input) => one.send({ type: "input", x: 0, y: 0, aim: 0, distance: 60, hit: false, dash: false, ...input, turn: ++one.turn });
  socket.onclose = () => { one.isOpen = false; };
  socket.onmessage = ({ data }) => {
    const message = JSON.parse(data);
    one.bytes += data.length;
    if (message.type === "news") one.mirror.take(message);
    else one.said.push(message);
  };
  await until(() => socket.readyState === 1, "the line to open");
  one.send({ type: "join", name, key });
  await until(() => one.mirror.isReady || one.said.some(({ type }) => ["refused", "known"].includes(type)), `${name} to get in`);
  return one;
}

test("messages of every awkward length arrive whole, both ways", async () => {
  const server = http.createServer(), lengths = [0, 1, 124, 125, 126, 127, 128, 129, 65534, 65535, 65536, 65537, 200000], small = lengths.filter((length) => length < 4000), got = [], heard = [];
  server.on("upgrade", (request, socket) => {
    const link = accept(request, socket, { heard: (text) => heard.push(text.length), left() {} });
    for (const length of lengths) link.send("a".repeat(length));
  });
  await new Promise((ready) => server.listen(0, "127.0.0.1", ready));
  const { port } = server.address(), socket = new WebSocket(`ws://127.0.0.1:${port}`, { headers: { origin: `http://127.0.0.1:${port}` } });
  socket.onmessage = ({ data }) => got.push(data.length);
  socket.onopen = () => { for (const length of small) socket.send("b".repeat(length)); };
  await until(() => got.length === lengths.length && heard.length === small.length, "every message");
  assert.deepEqual(got, lengths);
  assert.deepEqual(heard, small);
  socket.close();
  server.close();
});

test("two friends share a valley, and a profile comes back", async (t) => {
  const file = path.join(folder(), "valley.json"), game = await startServer({ port: 0, host: "127.0.0.1", file });
  t.after(game.stop);
  const ann = await friend(game.port, "Ann"), bo = await friend(game.port, "Bo");
  await until(() => ann.mirror.world.players.length === 2, "Ann to see Bo");
  const { world } = game, hero = (name) => world.players.find((one) => one.name === name);
  assert.notEqual(hero("Ann").power.id, hero("Bo").power.id);
  assert.deepEqual(ann.mirror.world.players.map(({ name }) => name).sort(), ["Ann", "Bo"]);

  const x = hero("Ann").x;
  ann.act({ x: 1 });
  await until(() => hero("Ann").x > x + 10, "Ann to walk");

  for (const name of ["Ann", "Bo"]) world.setPower(hero(name), findPower("weight-steal-cone-none-rush"));
  const tree = world.add("tree", hero("Ann").x + 45, hero("Ann").y, { size: 1, look: "round" });
  await until(() => bo.mirror.bodies.has(tree.id), "Bo to see the tree");
  const chopping = setInterval(() => ann.act({ aim: angleTo(hero("Ann"), tree), hit: true }), 50);
  await until(() => !bo.mirror.bodies.has(tree.id), "the tree to fall", 12);
  clearInterval(chopping);
  assert.ok(bo.mirror.world.bodies.some(({ kind }) => kind === "stump") && hero("Ann").earned > 0);

  await until(() => ann.said.findLast(({ type }) => type === "firsts")?.firsts.tree, "Ann to hear of her first tree");

  Object.assign(hero("Ann"), { earned: GROW_COSTS[0], pack: { fish: 2 }, ...MAP.start });
  ann.send({ type: "skill", id: "broad", learn: true });
  ann.send({ type: "skill", id: "echo", learn: true });
  ann.send({ type: "skill", id: "constructor", learn: true });
  await until(() => ann.said.filter(({ type }) => type === "skills").length === 3, "the skills");
  assert.deepEqual(hero("Ann").skills, { broad: true });
  for (const action of [null, 7, { do: "steal" }, { do: "make", id: "__proto__" }, { do: "place", x: "a", y: 0 }]) ann.send({ type: "craft", action });
  await until(() => ann.said.filter(({ type }) => type === "crafted").length === 5, "the answers about crafting");
  assert.ok(ann.said.filter(({ type }) => type === "crafted").every(({ ok }) => ok === false));
  Object.assign(hero("Ann"), { kit: { fence: 3 }, looks: { owned: { strawHat: true }, head: "strawHat" } });
  const seenBy = ({ mirror }) => mirror.world.players.find(({ name }) => name === "Ann");
  await until(() => seenBy(ann)?.kit?.fence === 3 && seenBy(bo)?.looks?.head === "strawHat", "Ann's kit and looks");
  assert.equal(seenBy(bo).kit, undefined);
  const { power } = hero("Ann"), earned = hero("Ann").earned;
  ann.socket.close();
  await until(() => !hero("Ann") && bo.mirror.world.players.length === 1, "Ann to leave");
  const back = await friend(game.port, "Ann");
  assert.equal(back.mirror.world.hero.power.id, power.id);
  await until(() => back.said.find(({ type }) => type === "firsts")?.firsts.tree, "Ann's firsts to come back");
  assert.deepEqual([hero("Ann").kit, hero("Ann").looks.head], [{ fence: 3 }, "strawHat"]);
  assert.equal(hero("Ann").earned, earned);
  assert.deepEqual(hero("Ann").skills, { broad: true });

  const before = bo.bytes;
  await new Promise((next) => setTimeout(next, 1000));
  console.log(`${Math.round((bo.bytes - before) / 1000)} KB a second each`);

  game.stop();
  const again = await startServer({ port: 0, host: "127.0.0.1", file });
  t.after(again.stop);
  const cat = await friend(again.port, "Ann");
  assert.equal(cat.mirror.world.hero.power.id, power.id);
  assert.ok(again.world.save().things.length > 2500);
});

test("bad messages, floods and private files are refused", async (t) => {
  const game = await startServer({ port: 0, host: "127.0.0.1", file: path.join(folder(), "valley.json") }), at = `http://127.0.0.1:${game.port}`;
  t.after(game.stop);
  for (const name of ["server.js", "saves/valley.json", "../8-one-valley/server.js", "%2e%2e/README.md", "constructor", "CONTRACT.md"]) assert.equal((await fetch(`${at}/${name}`)).status, 404, name);
  assert.equal((await fetch(at)).status, 200);
  const ann = await friend(game.port, "Ann"), hero = game.world.players[0], was = { x: hero.x, y: hero.y };
  for (const text of ["", "null", "[]", "{", '"x"', "7", '{"type":"input"}', '{"type":"input","x":1e999,"y":0,"aim":0,"distance":0,"turn":1}', '{"type":"input","x":"9","y":0,"aim":0,"distance":0,"turn":1}', '{"type":"skill","id":"__proto__","learn":true}', '{"type":"join","key":7}']) ann.socket.send(text);
  await new Promise((next) => setTimeout(next, 200));
  assert.ok(ann.isOpen && Math.hypot(hero.x - was.x, hero.y - was.y) < 5);
  for (let i = 0; i < 1000; i++) ann.act({});
  await until(() => !ann.isOpen, "a flood to be cut off");
  const bo = await friend(game.port, "Bo");
  bo.socket.send("z".repeat(5000));
  await until(() => !bo.isOpen, "a huge message to be cut off");
  await until(() => !game.world.players.length, "everyone to leave");
  const { time } = game.world;
  await new Promise((next) => setTimeout(next, 400));
  assert.equal(game.world.time, time);
  const cat = await friend(game.port, "Cat");
  assert.ok(game.world.time - time > 0.35);
});

const savedFolder = () => path.join(folder(), "valley.json");
const quietly = (t) => { for (const kind of ["log", "error"]) t.mock.method(console, kind, () => {}); };

test("a damaged save is kept, and the newest good backup takes its place", async (t) => {
  quietly(t);
  const file = savedFolder(), at = { port: 0, host: "127.0.0.1", file }, first = await startServer(at);
  first.world.enter(keyOf("Ann"), "Ann");
  first.world.offerNext = 7;
  first.stop();
  const second = await startServer(at);
  second.stop();
  assert.ok(fs.existsSync(`${file}.backup-1`));
  fs.writeFileSync(file, fs.readFileSync(file, "utf8").slice(0, 5000));
  const third = await startServer(at);
  t.after(third.stop);
  assert.equal(third.world.offerNext, 7);
  assert.ok(third.world.profiles.has(keyOf("Ann")));
  assert.ok(fs.readdirSync(path.dirname(file)).some((name) => name.includes(".broken-")));
  assert.match(console.error.mock.calls.map(({ arguments: [words] }) => words).join(), /damaged.*backup/s);
});

test("a save that can't be written leaves the last good one, and everyone is told", async (t) => {
  quietly(t);
  const file = savedFolder(), game = await startServer({ port: 0, host: "127.0.0.1", file });
  t.after(game.stop);
  assert.ok(game.save());
  const good = fs.readFileSync(file, "utf8"), ann = await friend(game.port, "Ann");
  const full = t.mock.method(fs, "fsyncSync", () => { throw Object.assign(new Error("no space"), { code: "ENOSPC" }); });
  assert.equal(game.save(), false);
  assert.equal(fs.readFileSync(file, "utf8"), good);
  await until(() => ann.said.some(({ type, isWell }) => type === "saving" && !isWell), "Ann to hear of it");
  full.mock.restore();
  assert.ok(game.save());
  await until(() => ann.said.some(({ type, isWell }) => type === "saving" && isWell), "Ann to hear it works again");
});

test("an older or partly spoiled save still opens", () => {
  const key = keyOf("Ann"), power = "weight-steal-cone-none-rush";
  const things = [{ kind: "tree", x: 3000, y: 3000, size: 1 }, { kind: "unheardOf", x: 1, y: 1 }, { kind: "tree", x: null, y: 4 }, null];
  const world = new SharedValley({ save: { at: Date.now(), time: 50, things, stores: { wood: 4, food: null }, hero: { x: 1, y: 1, power, own: {} }, profiles: { [key]: { name: "Ann", hood: 0, x: null, y: 5, power, earned: 200, pack: { fish: 2, ore: "x" }, skills: {}, firsts: { tree: true } }, [keyOf("Bo")]: null } } });
  const ann = world.enter(key, "Ann");
  assert.deepEqual([ann.power.id, ann.firsts, ann.x, ann.y, ann.hp], [power, { tree: true, pages: true }, MAP.start.x, MAP.start.y, ann.maxHp]);
  assert.equal(GROW.levelOf(ann), 2);
  assert.ok(world.enter(keyOf("Bo"), "Bo"));
  for (let i = 0; i < 60; i++) world.step(1 / 60);
  assert.equal(world.save().things.filter(({ kind }) => kind === "tree").length, 1);
});

test("everything a player owns comes back, and leaving heals nobody", () => {
  const world = new SharedValley({ random: makeRandom(2) }), key = keyOf("Ann"), ann = world.enter(key, "Ann");
  Object.assign(ann, { x: 5000, y: 3000, hp: 31, earned: 2000, pack: { wood: 3 }, kit: { stew: 2 }, skills: { broad: true }, looks: { owned: { strawHat: true }, head: "strawHat" }, meal: 20, mealPace: 4, strideUntil: world.time + 60 });
  world.leave(ann);
  const again = new SharedValley({ random: makeRandom(3), save: JSON.parse(JSON.stringify(world.save())) }).enter(key, "Ann");
  for (const part of ["x", "y", "hp", "earned", "pack", "kit", "skills", "looks", "meal", "mealPace"]) assert.deepEqual(again[part], ann[part], part);
  assert.ok(again.strideUntil > world.time);
});

test("someone whose browser forgot them can say who they are", async (t) => {
  quietly(t);
  const game = await startServer({ port: 0, host: "127.0.0.1", file: savedFolder() });
  t.after(game.stop);
  const { world } = game, ann = await friend(game.port, "Ann"), { power } = ann.mirror.world.hero;
  const other = await friend(game.port, "Ann", { key: keyOf("other") });
  assert.equal(other.said.find(({ type }) => type === "welcome").name, "Ann 2", "nobody can take a name in use");
  ann.socket.close();
  await until(() => world.players.length === 1, "Ann to leave");
  const back = await friend(game.port, "ann", { key: keyOf("back") });
  assert.equal(back.said.find(({ type }) => type === "known")?.name, "Ann");
  assert.equal(world.players.length, 1);
  back.send({ type: "join", name: "ann", key: keyOf("back"), isMe: true });
  await until(() => back.mirror.isReady, "Ann to get in");
  assert.equal(back.mirror.world.hero.power.id, power.id);
});

test("names are safe to show, and nobody present looks the same", () => {
  assert.deepEqual(["<b>Al</b>", "  Zoë  ", "🔥", "\u3164", "a" + "\u0301".repeat(50), "नमस्ते", "x".repeat(99), 7].map(sharedName), ["bAlb", "Zoë", "", "", "\u00e1\u0301\u0301", "नमस्ते", "x".repeat(16), ""]);
  const world = new SharedValley({ random: makeRandom(5) }), names = ["A", "B", "C", "D", "E", "F", "G"], [first] = names.map((name) => world.enter(keyOf(name), name));
  world.leave(first);
  assert.equal(new Set(world.players.map(({ hood }) => hood)).size, 6);
});

test("a fallen friend waits to be helped up, and goes home alone otherwise", () => {
  const world = new SharedValley({ random: makeRandom(6) }), [ann, bo] = ["Ann", "Bo"].map((name) => world.enter(keyOf(name), name));
  const wait = (seconds) => { for (let i = 0; i < seconds * 60; i++) world.step(1 / 60); };
  const fell = () => {
    Object.assign(ann, { x: 5000, y: 3000, pack: { wood: 2 } });
    Object.assign(bo, { x: 5300, y: 3000 });
    world.bodies = world.bodies.filter(({ isHostile }) => !isHostile);
    world.hurt(ann, 999, "shot");
    world.step(1 / 60);
  };
  fell();
  assert.ok(ann.down && ann.homeAt > world.time && gap(ann, bo) < 400, "Ann waits");
  Object.assign(bo, { x: ann.x + 40, y: ann.y });
  wait(3);
  assert.ok(!ann.down && ann.hp > 0 && ann.pack.wood === 2 && ann.homeAt === undefined, "Bo helped");
  fell();
  wait(SHARED_DOWN.waits + 0.2);
  assert.ok(!ann.down && MAP.isHome(ann.x, ann.y), "nobody came");
  fell();
  wait(2);
  world.hear(ann, { type: "input", x: 0, y: 0, aim: 0, distance: 9, hit: false, dash: true, turn: 1 });
  world.step(1 / 60);
  assert.ok(!ann.down && MAP.isHome(ann.x, ann.y), "Ann chose to go home");
  world.leave(bo);
  fell();
  assert.ok(!ann.down && MAP.isHome(ann.x, ann.y), "alone, home at once");
});

test("the Share skills work between two people's powers", () => {
  const meet = (skills) => {
    const world = new SharedValley({ random: makeRandom(12) }), [ann, bo] = ["Ann", "Bo"].map((name) => world.enter(keyOf(name), name));
    world.setPower(ann, findPower("weight-steal-cone-none-rush"));
    world.setPower(bo, findPower("size-steal-cone-none-rush"));
    bo.skills = skills;
    for (const hero of [ann, bo]) Object.assign(hero, { x: 4900, y: 3000 });
    world.lookRound();
    world.bodies = world.bodies.filter(({ isFoe }) => !isFoe);
    const [tree, other] = [5050, 5200].map((x) => world.add("tree", x, 3000, { size: 1 }));
    return { world, ann, bo, tree, other };
  };
  const turned = (skills) => {
    const { world, ann, bo, tree } = meet(skills);
    world.as(ann, () => world.change(tree, "weight", 0.8, 9));
    world.as(bo, () => world.change(tree, "size", 0.8, 9));
    return tree.dials.size.target;
  };
  assert.ok(turned({ handOn: true, together: true }) > turned({ handOn: true }) + 0.2);
  for (const breaker of ["ann", "bo"]) {
    const { world, bo, tree, other, [breaker]: who } = meet({ handOn: true });
    world.as(bo, () => world.change(tree, "size", 1, 9));
    for (let i = 0; i < 30; i++) world.step(1 / 60);
    world.as(who, () => { world.touch(tree); world.hurt(tree, 9999, "hit"); });
    world.step(1 / 60);
    assert.ok(other.dials.size?.target > 0.2, `${breaker} breaks what Bo turned`);
  }
});

test("friends see what a bend has hold of, however crowded it is", () => {
  const world = new SharedValley({ random: makeRandom(15) }), [ann, bo] = ["Ann", "Bo"].map((name) => world.enter(keyOf(name), name));
  const reporter = new Reporter(world), viewer = { hero: bo }, mirror = new Mirror();
  const tell = () => { reporter.look(); const text = JSON.stringify(reporter.newsFor(viewer)); mirror.take(JSON.parse(text)); return text.length; };
  for (const hero of [ann, bo]) Object.assign(hero, { x: 5000, y: 3000 });
  world.lookRound();
  const trees = Array.from({ length: 150 }, (_, i) => world.add("tree", 4700 + (i % 15) * 40, 2700 + Math.floor(i / 15) * 60, { size: 1 })), [one, two] = trees;
  tell();
  Object.assign(ann, {
    answers: [{ body: one, until: 9 }], chosen: [{ body: one, side: 1, until: 9 }, { body: two, side: -1, until: 9 }], landing: [{ body: two, at: 7, marks: 2 }], stolen: [one],
    around: { x: 1, y: 1 }, hurled: { x: 1, y: 1, since: 0 }, carriers: new Map(trees.map((body) => [body, { level: -1, until: 9 + body.id }])),
  });
  Object.assign(one, { fallAge: 0.1, lean: 0.1 });
  skillNote(bo).due.push({ hero: bo, area: { points: [{ x: 1, y: 2 }] }, at: 5 });
  skillNote(bo).kept = [{ body: two, law: "size" }];
  world.as(ann, () => world.change(two, "size", 1, 9));
  world.step(1 / 60);
  Object.assign(two, { lean: 0.01 });
  assert.ok(tell() < 6000, "a crowd stays cheap to tell");
  const seen = mirror.bodies.get(ann.id), [first, second] = [one, two].map(({ id }) => mirror.bodies.get(id));
  assert.equal(seen.answers[0].body, first);
  assert.deepEqual(seen.chosen.map(({ body, side }) => [body.id, side]), [[one.id, 1], [two.id, -1]]);
  assert.deepEqual([seen.landing[0].body, seen.landing[0].at, seen.stolen[0], seen.around, seen.hurled], [second, 7, first, true, true]);
  assert.equal(seen.carriers.size, 150);
  assert.equal(seen.carriers.get(second).level, -1);
  assert.notEqual(first.fallAge, undefined);
  assert.equal(second.fallAge, undefined);
  assert.equal(skillNote(mirror.world.hero).due.length, 1);
  assert.equal(skillNote(mirror.world.hero).kept[0].body, second);
  assert.ok(second.dials.size.until > world.time, "a change shows when it will end");
  world.as(ann, () => world.change(one, "size", 1, 0.25));
  world.step(1 / 60);
  Object.assign(one, { lean: 0.2 });
  tell();
  assert.deepEqual([first.dials.size.target > 0, first.dials.size.until], [true, undefined], "one renewed every step costs nothing extra");
  Object.assign(ann, { around: null, hurled: null, carriers: new Map() });
  skillNote(bo).due = [];
  tell();
  assert.ok(!seen.around && !seen.hurled && !seen.carriers.size && !skillNote(mirror.world.hero).due.length);
});

test("news is squashed on the way, and nothing squashed can swell past the limit", async (t) => {
  const server = http.createServer(), heard = [], long = "one valley ".repeat(3000);
  let wire = 0, left = 0;
  server.on("upgrade", (request, socket) => accept(request, socket, { heard: (text) => heard.push(text), left: () => left++ }).send(long));
  await new Promise((ready) => server.listen(0, "127.0.0.1", ready));
  t.after(() => server.close());
  const { port } = server.address(), host = `127.0.0.1:${port}`;
  const swollen = zlib.deflateRawSync(Buffer.alloc(3000000), { finishFlush: zlib.constants.Z_SYNC_FLUSH }).subarray(0, -4), fair = zlib.deflateRawSync("hello", { finishFlush: zlib.constants.Z_SYNC_FLUSH }).subarray(0, -4);
  const masked = (data) => Buffer.concat([data.length < 126 ? Buffer.from([0xc1, 0x80 | data.length]) : Buffer.from([0xc1, 0xfe, data.length >> 8, data.length & 255]), Buffer.alloc(4), data]);
  const line = net.connect(port, "127.0.0.1", () => line.write(`GET / HTTP/1.1\r\nHost: ${host}\r\nOrigin: http://${host}\r\nConnection: Upgrade\r\nUpgrade: websocket\r\nSec-WebSocket-Key: a\r\nSec-WebSocket-Extensions: permessage-deflate; client_max_window_bits\r\n\r\n`));
  line.on("data", (data) => { wire += data.length; });
  line.on("error", () => {});
  await until(() => wire > 200, "the news");
  assert.ok(wire < long.length / 10, `${wire} bytes`);
  line.write(masked(fair));
  await until(() => heard.length, "a squashed hello");
  assert.deepEqual(heard, ["hello"]);
  assert.ok(swollen.length < 4096);
  line.write(masked(swollen));
  await until(() => left, "the line to close");
  assert.equal(heard.length, 1);
});

test("late and repeated messages change nothing", () => {
  const world = new SharedValley({ random: makeRandom(7) }), ann = world.enter(keyOf("Ann"), "Ann"), input = { type: "input", x: 0, y: 0, aim: 0, distance: 9, hit: false, dash: false };
  world.hear(ann, { ...input, turn: 5, x: 1 });
  for (const turn of [5, 4, -1, 1.5, "6", NaN]) world.hear(ann, { ...input, turn, hit: true, dash: true, x: -1 });
  assert.deepEqual([ann.input.x, ann.input.hit, ann.input.dash], [1, false, false]);
  world.hear(ann, { ...input, turn: 6, x: 1e300, y: 1e300 });
  assert.ok(Math.hypot(ann.input.x, ann.input.y) <= 1.001);
});

test("only this Wi-Fi's own addresses are answered", async (t) => {
  quietly(t);
  const game = await startServer({ port: 0, host: "127.0.0.1", file: savedFolder() });
  t.after(game.stop);
  const ask = (host) => new Promise((done) => http.get({ port: game.port, host: "127.0.0.1", path: "/", headers: { host } }, (answer) => { answer.resume(); done(answer.statusCode); }));
  assert.deepEqual(await Promise.all(["192.168.1.9:4848", "localhost", "mac.local:4848", "evil.example.com"].map(ask)), [200, 200, 200, 403]);
});

test("someone far off keeps moving smoothly over an uneven line", () => {
  const random = makeRandom(4), world = new SharedValley({ random }), reporter = new Reporter(world), mirror = new Mirror();
  const [ann, bo] = ["Ann", "Bo"].map((name) => world.enter(keyOf(name), name)), viewer = { hero: ann }, wire = [];
  Object.assign(ann, { x: 5000, y: 3000 });
  let last = 0, before = null, frozen = 0, frames = 0;
  for (let i = 0; i < 1200; i++) {
    const x = Math.floor(i / 60) % 2 ? 1 : -1;
    Object.assign(bo, { x: (before === null ? 5100 : bo.x) + x * 3.75, y: 3100 });
    world.time += 1 / 60;
    if (i % 3 === 0) {
      reporter.look();
      wire.push({ at: last = Math.max(last, i + 2 + random() * 4), news: JSON.stringify(reporter.newsFor(viewer)) });
    }
    while (wire[0]?.at <= i) mirror.take(JSON.parse(wire.shift().news));
    mirror.glide(1 / 60);
    const seen = mirror.bodies.get(bo.id)?.x;
    if (i > 200) {
      frames++;
      if (Math.abs(seen - before) < 1) frozen++;
    }
    before = seen ?? 0;
  }
  assert.ok(frozen / frames < 0.05, `${frozen} of ${frames} frames stood still`);
});

test("riding, I am drawn on the vehicle and never trail it", () => {
  const world = new SharedValley({ random: makeRandom(4) }), hero = world.enter(keyOf("Ann"), "Ann"), reporter = new Reporter(world), viewer = { hero }, mirror = new Mirror(), sight = new Foresight(mirror);
  const cart = world.add("runner", hero.x + 40, hero.y), wire = [], input = { x: 1, y: 0, aim: 0, distance: 100, hit: false, dash: false };
  let worst = 0, rode = 0;
  assert.ok(world.craft(hero, { do: "grab" }).ok, "a friend can ask to grab");
  for (let i = 0; i < 200; i++) {
    if (mirror.isReady) {
      mirror.glide(1 / 60);
      sight.step(1 / 60, input);
      sight.show();
      if (i % 2 === 0) wire.push({ at: i + 4, input: { type: "input", ...input, turn: sight.sent() } });
      const drawn = mirror.world.hero, ride = mirror.world.bodies.find((body) => body.puller === drawn.id);
      if (ride?.boarded && world.time - ride.boardedAt > 0.5) rode++, worst = Math.max(worst, gap(drawn, ride));
    }
    while (wire[0]?.at <= i) world.hear(hero, wire.shift().input);
    world.step(1 / 60);
    if (i % 3) continue;
    reporter.look();
    const news = JSON.parse(JSON.stringify(reporter.newsFor(viewer)));
    sight.before();
    mirror.take(news);
    sight.after();
    sight.show();
  }
  assert.ok(cart && rode > 30, `rode ${rode} frames`);
  assert.ok(worst < 3, `${worst} apart`);
});

test("what I hold never bumps my own guess", () => {
  const world = new SharedValley({ random: makeRandom(4) }), hero = world.enter(keyOf("Ann"), "Ann"), reporter = new Reporter(world), viewer = { hero }, mirror = new Mirror(), sight = new Foresight(mirror);
  const cart = world.add("cart", hero.x + 45, hero.y);
  assert.ok(world.craft(hero, { do: "grab" }).ok);
  for (let i = 0; i < 9; i++) {
    world.step(1 / 60);
    if (i % 3) continue;
    reporter.look();
    const news = JSON.parse(JSON.stringify(reporter.newsFor(viewer)));
    sight.before();
    mirror.take(news);
    sight.after();
  }
  assert.ok(sight.solid && !sight.solid.some((body) => body.id === cart.id));
});

test("walking is guessed ahead of the server and agrees with it", () => {
  const world = new SharedValley({ random: makeRandom(4) }), hero = world.enter(keyOf("Ann"), "Ann"), reporter = new Reporter(world), viewer = { hero }, mirror = new Mirror(), sight = new Foresight(mirror);
  const wire = [];
  for (let i = 0; i < 240; i++) {
    const input = { x: i < 120 ? 1 : 0, y: 0, aim: 0, distance: 100, hit: false, dash: false };
    if (mirror.isReady) {
      mirror.glide(1 / 60);
      sight.step(1 / 60, input);
      sight.show();
      if (i % 2 === 0) wire.push({ at: i + 4, input: { type: "input", ...input, turn: sight.sent() } });
      if (i === 30) assert.ok(mirror.world.hero.x > hero.x + 5, "the guess is ahead");
    }
    while (wire[0]?.at <= i) world.hear(hero, wire.shift().input);
    world.step(1 / 60);
    if (i % 3) continue;
    reporter.look();
    const news = JSON.parse(JSON.stringify(reporter.newsFor(viewer)));
    sight.before();
    mirror.take(news);
    sight.after();
    sight.show();
  }
  assert.ok(sight.own, "still guessing");
  assert.ok(gap(mirror.world.hero, hero) < 3, `${gap(mirror.world.hero, hero)} apart`);
});

test("the friends' page loads the same files as the page for one", () => {
  const files = (page) => [...fs.readFileSync(path.join(__dirname, page), "utf8").matchAll(/(?:src|href)="([\w-]+\.(?:js|css))"/g)].map(([, file]) => file);
  const own = ["page.js", "news.js", "friends.js"];
  assert.deepEqual(files("friends.html").filter((file) => !own.includes(file)), files("index.html").filter((file) => !own.includes(file)));
});

function ask(port, host, query = "") {
  return new Promise((answered, failed) => {
    const headers = { host, origin: `https://${host}`, connection: "Upgrade", upgrade: "websocket", "sec-websocket-key": "dGhlIHNhbXBsZSBub25jZQ==", "sec-websocket-version": "13" };
    const request = http.request({ host: "127.0.0.1", port, path: `/${query}`, headers });
    request.on("upgrade", (_, socket) => {
      let got = Buffer.alloc(0);
      socket.on("data", (chunk) => {
        got = Buffer.concat([got, chunk]);
        const type = got.toString().match(/"type":"(welcome|refused)"(,"why":"(\w+)")?/);
        if (!type) return;
        socket.destroy();
        answered(type[3] ?? type[1]);
      });
      const body = Buffer.from(JSON.stringify({ type: "join", name: "Ann", key: keyOf("Ann") }));
      socket.write(Buffer.concat([Buffer.from([0x81, 0x80 | body.length, 0, 0, 0, 0]), body]));
    });
    request.on("response", ({ statusCode }) => answered(statusCode));
    request.on("error", failed);
    request.end();
  });
}

test("a tunnel visitor needs the invite code, and nothing else gets in from outside", async (t) => {
  const at = { port: 0, host: "127.0.0.1", file: path.join(folder(), "valley.json") }, game = await startServer({ ...at, invite: "secret" });
  t.after(game.stop);
  const tunnel = "quiet-river-otter.trycloudflare.com";
  assert.equal(await ask(game.port, tunnel), "invite");
  assert.equal(await ask(game.port, tunnel, "?invite=wrong"), "invite");
  assert.equal(await ask(game.port, tunnel, "?invite=secret"), "welcome");
  assert.equal(await ask(game.port, "evil.example.com", "?invite=secret"), 503);
});

test("without sharing turned on, a tunnel address is refused", async (t) => {
  const game = await startServer({ port: 0, host: "127.0.0.1", file: path.join(folder(), "valley.json") });
  t.after(game.stop);
  assert.equal(await ask(game.port, "quiet-river-otter.trycloudflare.com"), 503);
});
