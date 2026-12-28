const FRIENDS = { store: "one-valley-friend", sends: 1 / 40, pings: 2000, silent: 6000, stale: 1500, retries: 1500, patient: 4, held: 3000, said: 5000, lines: 3 };
const storeName = `${FRIENDS.store}${new URLSearchParams(location.search).get("player") ?? ""}`;
const friend = { mirror: new Mirror(), friends: [], asks: [], last: 0, sentAt: 0, pressed: {}, delay: 0, heardAt: 0, isIn: false, isWanted: false, hasBeenIn: false };
friend.sight = new Foresight(friend.mirror);

function readKept() {
  try { return JSON.parse(localStorage.getItem(storeName)) ?? {}; } catch { return {}; }
}
const newKey = () => [...crypto.getRandomValues(new Uint8Array(24))].map((part) => (part % 36).toString(36)).join("");
const kept = { ...readKept() };
kept.key ??= newKey();
const keep = () => { try { localStorage.setItem(storeName, JSON.stringify(kept)); } catch {} };
const wasIn = () => { try { return sessionStorage.getItem(storeName) === "in"; } catch { return false; } };
const noteIn = (isIn) => { try { isIn ? sessionStorage.setItem(storeName, "in") : sessionStorage.removeItem(storeName); } catch {} };

const send = (message) => { if (friend.socket?.readyState === WebSocket.OPEN) friend.socket.send(JSON.stringify(message)); };

const askIn = (answer = {}) => send({ type: "join", key: kept.key, name: kept.name, ...answer });

function connect() {
  clearTimeout(friend.retry);
  const socket = friend.socket = new WebSocket(`${location.protocol === "https:" ? "wss" : "ws"}://${location.host}/${location.search}`);
  friend.heardAt = performance.now();
  socket.onopen = () => askIn(friend.answer);
  socket.onmessage = ({ data }) => { if (socket === friend.socket) hear(JSON.parse(data)); };
  socket.onclose = () => { if (socket === friend.socket) lose(); };
}

const JOIN = {
  ready: { why: "Everyone here shares one valley. Your power is yours alone, and it waits for you when you leave.", go: "Come in" },
  joining: { why: "Finding the valley...", go: "Going in..." },
  waiting: { why: "Nobody answered. Is the game still running on the computer that opened it? I'll keep trying.", go: "Stop trying" },
  known: { go: "Yes, that's me" },
  full: { why: "The valley is full just now. Try again when someone leaves.", go: "Try again" },
  name: { why: "I can't show that name. Please use letters or numbers.", go: "Try again" },
  again: { why: "The valley couldn't let you in. Try again in a moment.", go: "Try again" },
  moved: { why: "You're playing in another window now.", go: "Play here instead" },
  invite: { why: "That link is old or incomplete. Ask for the newest one.", go: "Try again" },
};
const JOIN_WARNS = new Set(["waiting", "known", "full", "name", "again", "moved", "invite"]);
function showJoin(state) {
  const { why = friend.asked, go } = JOIN[state], isTrying = state === "joining" || state === "waiting";
  friend.joinState = state;
  element("join").className = `is-${state}${JOIN_WARNS.has(state) ? " is-warning" : ""}`;
  element("other").hidden = state !== "known";
  element("join").hidden = false;
  element("lost").hidden = true;
  element("called").disabled = isTrying || state === "known";
  element("go").setAttribute("aria-disabled", String(state === "joining"));
  write("why", why);
  write("go", go);
}

function lose() {
  const { socket } = friend;
  Object.assign(friend, { socket: null, isIn: false, asks: [] });
  socket?.close();
  if (!friend.isWanted) return;
  if (friend.hasBeenIn) {
    element("lost").hidden = false;
    const isLong = ++friend.tries > FRIENDS.patient;
    write("lostTitle", friend.isClosed ? "The game was closed" : "The valley went quiet");
    write("lostWhy", friend.isClosed ? "Everything was saved. I'll take you back in as soon as it opens again." : isLong ? "Still trying. Check that the game is running on the computer that opened it, and that you have its newest link." : "Trying to get you back in.");
    element("leave").focus({ preventScroll: true });
  } else showJoin("waiting");
  clearTimeout(friend.retry);
  friend.retry = setTimeout(connect, FRIENDS.retries);
}

function askAgain(state) {
  Object.assign(friend, { isWanted: false, hasBeenIn: false, isClosed: false, answer: undefined });
  noteIn(false);
  clearTimeout(friend.retry);
  lose();
  SCREEN.open(null);
  showJoin(state);
  element(state === "ready" ? "called" : "go").focus();
}

const HEARS = {
  news(message) {
    const { mirror, sight } = friend;
    sight.before();
    if (message.isWhole) sight.stop();
    mirror.take(message);
    sight.after();
    sight.show();
    if (message.isWhole) arrive();
  },
  welcome({ name, asked, edition }) {
    friend.edition ??= edition;
    noteIn(true);
    if (friend.edition !== edition) return location.reload();
    if (asked && asked !== name) say(`Someone is already called ${asked}, so you're ${name}`);
    Object.assign(friend, { answer: undefined, isClosed: false });
    kept.name = name;
    keep();
  },
  known({ name, level }) {
    friend.asked = `${name} has played here before, and is at level ${level}. Is that you?`;
    friend.isWanted = false;
    showJoin("known");
    element("go").focus();
  },
  friends({ friends }) {
    const before = new Map(friend.friends.map((one) => [one.id, one])), mine = friend.mirror.me;
    if (friend.isIn && before.size) {
      for (const { id, name, down } of friends) if (id !== mine) {
        if (!before.has(id)) say(`${name} came in`);
        else if (down && !before.get(id).down) say(`${name} is down`, true);
      }
      const here = new Set(friends.map(({ id }) => id));
      for (const { id, name } of before.values()) if (id !== mine && !here.has(id)) say(`${name} left`);
    }
    friend.friends = friends;
    showFar();
  },
  home({ name, brought, used }) {
    const list = (goods) => Object.entries(goods).map(([item, count]) => `${count} ${item}`).join(", ").replace(/, ([^,]*)$/, " and $1");
    if (Object.keys(brought).length) say(`${name} brought home ${list(brought)}`);
    if (Object.keys(used).length) say(`${name} used ${list(used)} from home`);
  },
  saving({ isWell }) { element("unsaved").hidden = isWell; },
  closing() { friend.isClosed = true; },
  firsts({ firsts }) {
    const visits = Object.keys(firsts).filter((name) => name.startsWith("at ")).map((name) => [`guide ${name}`, true]);
    friend.firsts = { ...firsts, ...Object.fromEntries(visits) };
    rememberFirsts();
  },
  skills({ skills }) {
    const { hero } = friend.mirror.world;
    if (!hero) return;
    hero.skills = skills;
    PANEL.refresh();
  },
  crafted({ ok }) {
    const action = friend.asks.shift();
    if (ok && action?.do === "hold" && action.id) SCREEN.open(null);
    if (SCREEN.openSheet() === "making") CRAFTPANEL.refresh();
  },
  pong({ at }) { friend.delay = performance.now() - at; },
  refused({ why }) { askAgain(Object.hasOwn(JOIN, why) ? why : "again"); },
  moved() { askAgain("moved"); },
};
function hear(message) {
  friend.heardAt = performance.now();
  if (!Object.hasOwn(HEARS, message.type)) return;
  try { HEARS[message.type](message); } catch (error) {
    console.error(error);
    SCREEN.noteError(error);
    const now = performance.now();
    if (now - (friend.mendedAt ?? -FRIENDS.held) < FRIENDS.held) return;
    friend.mendedAt = now;
    send({ type: "whole" });
  }
}

function say(words, isUrgent = false) {
  const said = element("said"), line = document.createElement("p");
  line.textContent = words;
  line.classList.toggle("is-urgent", isUrgent);
  said.append(line);
  while (said.children.length > FRIENDS.lines) said.firstChild.remove();
  setTimeout(() => line.remove(), FRIENDS.said);
}

// Friends too far off for the news still belong on the map.
const farOff = new Map();
function showFar() {
  const { world } = friend.mirror, near = new Set(world.players.map(({ id }) => id));
  for (const one of friend.friends) if (!near.has(one.id) && one.id !== friend.mirror.me) farOff.set(one.id, Object.assign(farOff.get(one.id) ?? {}, one));
  for (const id of farOff.keys()) if (near.has(id) || !friend.friends.some((one) => one.id === id)) farOff.delete(id);
  world.farOff = [...farOff.values()];
}

function rememberFirsts() {
  const { hero } = friend.mirror.world;
  if (hero) hero.firsts = { ...hero.firsts, ...friend.firsts, ...kept.taught };
}

function keepTaught({ hero }) {
  const taught = Object.entries(hero.firsts ?? {}).filter(([name]) => name.startsWith("guide "));
  if (taught.length === Object.keys(kept.taught ?? {}).length) return;
  kept.taught = Object.fromEntries(taught);
  keep();
}

function arrive() {
  const { world } = friend.mirror;
  rememberFirsts();
  if (!friend.isIn) document.activeElement?.blur();
  Object.assign(friend, { isIn: true, hasBeenIn: true, isWanted: true, tries: 0 });
  for (const id of ["join", "lost"]) element(id).hidden = true;
  friend.painter ??= new Painter(element("view"));
  PANEL.mount(element("tree"), world);
  CRAFTPANEL.mount(element("crafts"), world, craft);
  GUIDE.mount(element("guide"), world);
  friend.controls.aimsDash = Boolean(world.hero.power.movement.aims);
}

const learnHere = skillLearn, forgetHere = skillForget;
function practise(act, learn) {
  return (hero, id) => {
    if (!MAP.isHome(hero.x, hero.y)) return false;
    const isDone = act(hero, id);
    if (isDone) send({ type: "skill", id, learn });
    return isDone;
  };
}
PANEL.learnsAtHome = true;
globalThis.skillLearn = practise(learnHere, true);
globalThis.skillForget = practise(forgetHere, false);

function craft(action) {
  if (friend.socket?.readyState !== WebSocket.OPEN) return;
  friend.asks.push(action);
  send({ type: "craft", action });
}

function tellInput(passed, input) {
  const { sight, mirror, pressed } = friend, { world } = mirror;
  for (const { action, angle, distance } of sight.takeActs())
    if (action === "hit" && !world.hero.power.shape.delay && friend.delay > 25) world.marks.push({ type: "area", points: world.areaOf(world.hero, angle, distance).points, tone: "miss", born: world.time, life: 0.12 });
  for (const action of ["hit", "dash"]) pressed[action] ||= input[action];
  friend.sentAt += passed;
  if (friend.sentAt < FRIENDS.sends) return;
  if (friend.socket?.bufferedAmount > FRIENDS.held) return;
  friend.sentAt = 0;
  send({ type: "input", ...input, ...pressed, turn: sight.sent() });
  friend.pressed = {};
}

const friendColour = ({ hood = 0 }) => HOODS[hood % HOODS.length][0];

function drawNames() {
  const { painter, mirror: { world, me } } = friend, { ctx, zoom, camera, wide, high } = painter, unit = Math.min(1, zoom);
  const scale = zoom * painter.ratio;
  ctx.setTransform(scale, 0, 0, scale, painter.canvas.width / 2 - camera.x * scale, painter.canvas.height / 2 - camera.y * scale);
  const halfWide = wide / 2 / zoom, halfHigh = high / 2 / zoom, near = new Map(world.players.map((hero) => [hero.id, hero]));
  for (const hero of world.players) {
    if (hero.down) drawHelp(ctx, world, hero, unit);
    if (hero !== world.hero && hero.name) paintText(ctx, hero.name, hero.x, paintTop(hero) - 34, 15 / unit, PAINT.bark);
  }
  for (const one of friend.friends) {
    if (one.id === me) continue;
    const { x, y } = near.get(one.id) ?? one, dx = x - camera.x, dy = y * PAINT_SQUASH - camera.y;
    if (Math.abs(dx) < halfWide && Math.abs(dy) < halfHigh) continue;
    const share = Math.min(1, (halfWide - 60) / Math.abs(dx || 1), (halfHigh - 50) / Math.abs(dy || 1)), angle = Math.atan2(dy, dx);
    const at = { x: camera.x + dx * share, y: camera.y + dy * share };
    paintText(ctx, one.down ? `${one.name} is down` : one.name, at.x, at.y, 14 / unit, one.down ? SIGNAL.danger : PAINT.bark);
    const tip = [[14, 0], [0, -7], [0, 7]].map(([along, side]) => [at.x + Math.cos(angle) * (along + 24) - Math.sin(angle) * side, at.y + 14 + Math.sin(angle) * (along + 10) + Math.cos(angle) * side]);
    paintPoly(ctx, tip, friendColour(one));
  }
}

function drawHelp(ctx, world, hero, unit) {
  const y = hero.y * PAINT_SQUASH, share = clamp((hero.helped ?? 0) / HELP.seconds, 0, 1);
  if (!(hero.homeAt > world.time)) return;
  paintRing(ctx, hero.x, y, HELP.reach, HELP.reach * PAINT_SQUASH, friendColour(hero), 4 / unit);
  ctx.strokeStyle = PAINT.bark;
  ctx.lineWidth = 7 / unit;
  ctx.beginPath();
  ctx.ellipse(hero.x, y, HELP.reach, HELP.reach * PAINT_SQUASH, 0, -Math.PI / 2, -Math.PI / 2 + share * PAINT_FULL);
  ctx.stroke();
  paintText(ctx, String(Math.max(1, Math.round(hero.homeAt - world.time))), hero.x, y + HELP.reach * PAINT_SQUASH + 20 / unit, 16 / unit, PAINT.bark);
}

function helpWords({ hero, players, time }, device) {
  const isWaiting = (one) => one.down && one.homeAt > time;
  const others = players.filter((one) => one !== hero);
  if (isWaiting(hero)) {
    if (hero.helped > 0) return "Someone is helping me up";
    const dash = device === "touch" ? "Tap Dash" : device === "pad" ? "Press A" : "Press Space";
    return `I'm down. A friend can stand by me to help me up. ${dash} to go home instead.`;
  }
  const fallen = hero.down ? null : nearestTo(hero, others.filter(isWaiting));
  if (!fallen) return "";
  return gap(fallen, hero) < HELP.reach ? `Stay close, I'm helping ${fallen.name} up` : `${fallen.name} is down. I can stand inside the ring to help them up.`;
}

function frame(now) {
  requestAnimationFrame(frame);
  const passed = Math.min(0.1, (now - friend.last) / 1000 || 0), { mirror, sight, controls } = friend;
  friend.last = now;
  if (!friend.isIn) return;
  try {
    mirror.glide(passed);
    SCREEN.pad(controls.poll());
    const read = controls.read(mirror.world, { toWorld: ({ x, y }) => friend.painter.toWorld(x, y) });
    const input = friend.input = isBusy() ? { ...read, x: 0, y: 0, hit: false, dash: false } : read;
    SCREEN.place(controls, mirror.world, input);
    sight.step(passed, input);
    sight.show();
    tellInput(passed, input);
    friend.painter.draw(mirror.world, input);
    drawNames();
    SOUND.hear(mirror.world);
    if (now - (friend.shownAt ?? 0) < 100) return;
    friend.shownAt = now;
    SCREEN.show(mirror.world, controls.device);
    write("tip", helpWords(mirror.world, controls.device));
    GUIDE.refresh(input);
    keepTaught(mirror.world);
  } catch (error) {
    SCREEN.noteError(error);
    if (friend.told) return;
    friend.told = true;
    console.error(error);
    SCREEN.notice("broken", "Something broke. Reload, and I'll put you back where you were.", ["Reload", () => location.reload()]);
  }
}

const isBusy = () => Boolean(SCREEN.openSheet() || GUIDE.isOpen);

friend.controls = new Controls(element("view"), document.querySelectorAll("#touch button"));
if (matchMedia("(pointer: coarse)").matches) friend.controls.device = "touch";
SCREEN.mount({ controls: friend.controls, act: craft, hero: () => friend.mirror.world?.hero, world: () => friend.mirror.world, about: () => ({ more: [`Page: with ${friend.friends.length - 1} friends, ${Math.round(friend.delay)} ms away`] }), isReady: () => friend.isIn, isBusy });
element("stores").querySelector(".goods-name").lastChild.textContent = "Shared at home";
element("called").value = kept.name ?? "";
element("leave").onclick = () => askAgain("ready");
element("join").onsubmit = (event) => {
  event.preventDefault();
  if (friend.joinState === "joining") return;
  if (friend.joinState === "waiting") return askAgain("ready");
  if (friend.joinState === "known") return goIn({ isMe: true });
  const name = element("called").value.trim();
  if (!name) return;
  kept.name = name;
  keep();
  goIn();
};
element("other").onclick = () => goIn({ isNew: true });

function goIn(answer) {
  Object.assign(friend, { isWanted: true, answer });
  showJoin("joining");
  if (friend.socket?.readyState === WebSocket.OPEN && answer) askIn(answer);
  else connect();
}

if (wasIn() && kept.name) goIn();
else {
  showJoin("ready");
  element("called").focus();
}

function checkLine() {
  if (!friend.isWanted) return;
  if (!friend.socket) return connect();
  const isOpening = friend.socket.readyState === WebSocket.CONNECTING;
  if (isOpening || performance.now() - friend.heardAt < FRIENDS.stale) return;
  friend.tries = 0;
  lose();
  connect();
}
document.addEventListener("visibilitychange", () => { if (!document.hidden) checkLine(); });
for (const event of ["online", "pageshow"]) addEventListener(event, checkLine);

setInterval(() => {
  if (!friend.socket) return;
  if (performance.now() - friend.heardAt > FRIENDS.silent) return lose();
  send({ type: "ping", at: performance.now() });
}, FRIENDS.pings);
requestAnimationFrame(frame);
