const find = (id) => document.getElementById(id);
const FRAME = 1 / 60, SLOW_TO_TELL = 700;
const IDLE = { x: 0, y: 0, aim: 0, distance: 200, hit: false, dash: false };
const canvas = find("arena");
const controls = new Controls(canvas, document.querySelectorAll("[data-action]"));
const asked = new URLSearchParams(location.search);
const isTouchFirst = matchMedia("(pointer:coarse)").matches;
const settings = { sound: 0.7, music: 0.4, isMuted: false, rumbles: true, isCalm: matchMedia("(prefers-reduced-motion: reduce)").matches, ...readKept().settings, isTouch: isTouchFirst };
const sound = new Sound(settings), feel = new Feel(settings), watcher = new Watcher();
const coach = new Coach({ ...readKept().coach, learned: ({ knowsMoving, known }) => writeKept({ coach: { knowsMoving, known: [...known].slice(-40) } }) });

let power = (isBench && findPower(location.hash.slice(1))) || findPower("weight-steal");
let world = new Trip(power), camera, link, room = null, mode = "trip", lessons = [], step = 0, greet = true, last = 0, spare = 0, showsInvite = false, status = null, atHome = true, lostTimer = null, sureUntil = 0;

const mySeat = () => room?.seats.find(({ id }) => id === room.me);
const isOut = () => Boolean(mySeat()?.isOut);
const isHost = ["localhost", "127.0.0.1", "[::1]"].includes(location.hostname);
const isMenuOpen = () => find("menu").open;
const isPlaying = () => mode !== "trip" || Boolean(link?.world && !atHome);

function heard(message) {
  if (message.type === "lost") {
    lostTimer ??= setTimeout(() => setStatus({ title: "Lost the game", text: "Finding it again. Your hero is kept for you. If this takes long, check you're on the same Wi-Fi and the game is still running." }), room ? SLOW_TO_TELL : 2500);
    return;
  }
  clearTimeout(lostTimer);
  lostTimer = null;
  if (message.type === "full") return setStatus({ title: "The game is full", text: "Six people are playing. You'll get in as soon as someone leaves." });
  if (message.type === "moved") return setStatus({ title: "You're playing somewhere else", text: "This game is open in another tab or window.", act: "Play here", go: () => { setStatus(null); link.join(link.name); } });
  setStatus(null);
  const wasOut = isOut(), isFirst = !room;
  room = message;
  document.body.classList.add("joined");
  if (isFirst && isHost && !link.canPause && !isOut()) showsInvite = true;
  if (mode !== "trip") return render();
  power = findPower(mySeat().powerId) ?? power;
  if (isFirst || wasOut && !isOut()) goHome();
  if (isOut()) atHome = false;
  render();
}

function setStatus(next) {
  status = next;
  find("status").hidden = !next;
  if (!next) return;
  controls.release();
  find("status-title").textContent = next.title;
  find("status-text").textContent = next.text;
  find("status-act").hidden = !next.act;
  find("status-act").textContent = next.act ?? "";
}

function goHome() {
  mode = "trip";
  atHome = !isOut();
  controls.release();
  if (!link?.world) world = new Trip(power, { earned: mySeat()?.earned ?? 0 });
}

function backToRoom() {
  goHome();
  render();
}

function learn() {
  closeMenu();
  startBench("training");
}

function reroll() {
  if (mySeat()?.earned && performance.now() > sureUntil) {
    sureUntil = performance.now() + 4000;
    find("other").textContent = "Sure? You start again at level 1";
    setTimeout(render, 4100);
    return;
  }
  sureUntil = 0;
  link.send({ type: "reroll" });
}

function resultOf(trip) {
  if (!trip) return "";
  return trip.won ? `You're home, and ${trip.boss.replace("The", "the")} has fallen. It took ${trip.minutes} ${trip.minutes === 1 ? "minute" : "minutes"}.` : `You fell at ${trip.place.toLowerCase()}. You keep everything you earned.`;
}

function render() {
  const seat = mySeat(), { text } = power, isHome = mode === "trip" && Boolean(seat) && atHome;
  document.body.classList.toggle("training", mode === "training");
  document.body.classList.toggle("playing", isPlaying());
  find("lesson").hidden = mode !== "training";
  find("home").hidden = !isHome;
  if (isHome) {
    const others = room.seats.filter(({ id, isAway }) => id !== room.me && !isAway);
    find("home-result").textContent = resultOf(seat.last);
    find("home-power").textContent = `${power.name}${seat.earned ? `, level ${Math.floor(levelAt(seat.earned))}` : ""}`;
    find("home-hit").textContent = `Hit: ${text.hit}`;
    find("home-dash").textContent = `Dash: ${text.dash}`;
    find("home-friends").textContent = others.length ? `Here with you: ${others.map(({ name, trip }) => `${name}${trip ? ` (${TRIP_NAMES[trip].toLowerCase()})` : ""}`).join(", ")}.` : "";
    if (performance.now() > sureUntil) find("other").textContent = "New random power";
  }
  find("menu-title").textContent = link?.canPause ? "Paused" : "The game goes on";
  find("menu-power").textContent = power.name;
  const about = { hit: "Hit", dash: "Dash", movement: "How I dash", shape: "Shape", fork: "Choice", reaction: "By itself", harm: "Hurts by" };
  for (const [part, label] of Object.entries(about)) find(`menu-${part}`).textContent = text[part] && (part !== "reaction" || power.reaction.when) ? `${label}: ${text[part]}` : "";
  find("menu-home").hidden = mode === "trip" && !seat?.isOut;
  find("menu-learn").hidden = mode === "training";
  find("menu-invite").hidden = find("menu-leave").hidden = Boolean(link?.canPause);
  find("helper").hidden = !(link?.canPause || (room?.seats.length ?? 0) < 2);
  find("menu-full").hidden = !document.documentElement.requestFullscreen;
  renderBench();
}

function teach(index) {
  lessons = lessonsFor(power, { greet, keys: (HANDS[controls.device] ?? HANDS.keys).words });
  step = clamp(index, 0, lessons.length - 1);
  const lesson = lessons[step];
  world.setLesson(lesson, findPower("weight-steal"));
  find("lesson-title").textContent = `${step + 1} of ${lessons.length}. ${lesson.title}`;
  find("lesson-todo").textContent = lesson.todo;
  find("lesson-why").textContent = lesson.why;
  find("back").disabled = step === 0;
  find("next").textContent = lesson.range ? "Done" : "Next";
}

function turnLesson(by) {
  if (by > 0 && lessons[step].range) {
    greet = false;
    return backToRoom();
  }
  teach(step + by);
  canvas.focus();
}

function openMenu() {
  if (isMenuOpen()) return;
  controls.release();
  render();
  readSettings();
  find("menu-keys").textContent = { touch: "Drag the left side to move. Drag Hit to aim it.", pad: "Left stick moves, right stick aims. Right trigger hits, A dashes, Y picks." }[controls.device] ?? "W A S D moves. Click or E hits. Space or right click dashes. P pauses, M mutes.";
  find("menu").showModal();
}
function closeMenu() { if (isMenuOpen()) find("menu").close(); }

function readSettings() {
  find("set-sound").value = settings.sound * 100;
  find("set-music").value = settings.music * 100;
  find("set-mute").checked = settings.isMuted;
  find("set-rumble").checked = settings.rumbles;
  find("set-calm").checked = settings.isCalm;
}

function changeSettings(changed) {
  Object.assign(settings, changed);
  const { isTouch, ...kept } = settings;
  writeKept({ settings: kept });
  sound.setLevels({ sound: settings.sound, music: settings.music }, settings.isMuted);
}

function promptNow() {
  if (mode !== "trip" || !link?.world || isMenuOpen()) return null;
  const { hero } = world;
  if (atHome) return null;
  if (hero.offer) return { note: "", ...hero.offer };
  if (!world.cleared || world.won || !world.place?.gate) return null;
  const mayChoose = world.mayChoose, { fork } = hero.power;
  return {
    id: "between", title: `${world.place.name} is clear`, text: world.news?.length ? `New: ${world.news.join(". ")}.` : "",
    note: !mayChoose ? "You're healed. Walk on when you're ready." : fork ? "Try it here, or swap. Then walk on." : "Choose how your power grows. You can try both.",
    choices: mayChoose ? Object.entries(BENDS[hero.power.bendId].forks).map(([id, { name, text }]) => ({ id, name, text, isPicked: id === hero.power.forkId })) : [],
  };
}

function pickPrompt(id) {
  const prompt = promptNow();
  if (!prompt) return;
  link.send(prompt.id === "between" ? { type: "fork", id } : { type: "offer", offer: prompt.id, choice: id });
  sound.hear([{ type: "tap", mine: true }], world.hero);
  canvas.focus();
}

function focusable() {
  const top = !find("status").hidden ? find("status") : document.querySelector("dialog[open]") ?? [find("home"), find("lesson"), find("prompt")].find((one) => !one.hidden);
  return top ? [...top.querySelectorAll("button, input, summary")].filter((one) => !one.disabled && one.offsetParent) : [];
}

function usePad(presses) {
  if (!presses.length) return;
  sound.wake();
  if (presses.includes("start") && document.body.classList.contains("joined")) return isMenuOpen() ? closeMenu() : openMenu();
  if (isMenuOpen() && presses.includes("b")) return closeMenu();
  const isBusy = isPlaying() && !isMenuOpen() && !status, list = focusable();
  if (!list.length) return;
  const at = list.indexOf(document.activeElement), chosen = list[at];
  const by = presses.includes("down") || presses.includes("right") ? 1 : presses.includes("up") || presses.includes("left") ? -1 : 0;
  if (chosen?.type === "range" && (presses.includes("left") || presses.includes("right"))) {
    chosen.value = Number(chosen.value) + by * 5;
    chosen.dispatchEvent(new Event("input", { bubbles: true }));
  } else if (by) list[(at + by + list.length) % list.length].focus();
  else if (presses.includes(isBusy ? "y" : "a")) (chosen ?? list.find((one) => one.classList.contains("main")) ?? list[0]).click();
}

function paint() {
  const { clientWidth: width, clientHeight: height } = canvas;
  const density = Math.min(2, devicePixelRatio || 1);
  if (canvas.width !== Math.round(width * density) || canvas.height !== Math.round(height * density))
    Object.assign(canvas, { width: Math.round(width * density), height: Math.round(height * density) });
  const ctx = canvas.getContext("2d");
  ctx.setTransform(density, 0, 0, density, 0, 0);
  camera = drawWorld(ctx, world, width, height);
  const isOn = isPlaying();
  document.body.classList.toggle("playing", isOn);
  document.body.classList.toggle("by-touch", controls.device === "touch");
  find("over").hidden = mode === "trip" || !world.over;
  if (!find("over").hidden) put(find("over-text"), `You fell in wave ${world.wave}, after felling ${world.felled}.`);
  paintInvite(room?.addresses ?? [], showsInvite && !isMenuOpen() && Boolean(room) && mode === "trip");
  paintPrompt(promptNow());
  if (!isOn) return;
  paintMine(world);
  paintStick(controls);
  if (mode === "trip") {
    paintTrip(world);
    paintFriends(world, room?.seats ?? [], camera, width, height);
    paintCoach(coach.says(world, controls.device));
  } else find("lesson").classList.toggle("done", world.lessonDone);
}

function playAlone(passed, input) {
  spare += passed * (isBench && find("slow").checked ? 0.35 : 1);
  while (spare >= FRAME) {
    spare -= FRAME;
    Object.assign(world, { aim: input.aim, distance: input.distance });
    world.step(FRAME, input);
    input = { ...input, dash: false };
  }
}

function frame(now) {
  requestAnimationFrame(frame);
  const passed = clamp((now - last) / 1000, 0, 0.1);
  last = now;
  usePad(controls.poll());
  const isFrozen = feel.isFrozen(now), isPaused = isMenuOpen() || Boolean(status), isHeld = isPaused || (mode === "trip" && atHome) || document.body.classList.contains("upright");
  let input = null;
  if (mode === "trip") {
    if (link.world) world = link.world;
    if (link.world && !(isFrozen && link.canPause)) input = isHeld ? { ...IDLE, aim: world.hero.facing } : controls.read(world, camera);
    if (!(isFrozen && link.canPause)) link.tick(passed, input, link.canPause && isPaused);
    if (link.world) Object.assign(world = link.world, isHeld ? {} : controls.aim(world, camera));
  } else {
    if (link.canPause === false) link.tick(passed, null);
    if (!isPaused && !isFrozen) playAlone(passed, input = controls.read(world, camera));
  }
  const events = watcher.read(world);
  if (isPlaying()) {
    sound.hear(events, world.hero);
    feel.take(events, world.hero, now);
    if (mode === "trip") coach.take(events, world, input, passed);
  }
  sound.music?.tick(isPlaying() && !(link.canPause && isPaused) ? heatOf(world) : 0);
  canvas.style.transform = feel.settle(passed);
  if (!isFrozen) paint();
}

function askName() {
  find("join-name").value = readKept().name ?? "";
  find("join").showModal();
  if (isTouchFirst) find("join-name").blur();
  else find("join-name").select();
}

function goWide() {
  document.documentElement.requestFullscreen?.({ navigationUI: "hide" }).then(() => screen.orientation?.lock?.("landscape")).catch(() => {});
}

find("join-form").addEventListener("submit", () => {
  const name = find("join-name").value.trim() || "Someone";
  link.join(name);
  sound.wake();
  scrollTo(0, 0);
  if (isTouchFirst) goWide();
});
find("join").addEventListener("cancel", (event) => event.preventDefault());
find("status-act").addEventListener("click", () => status?.go?.());
find("go").addEventListener("click", () => { showsInvite = atHome = false; render(); canvas.focus(); });
find("other").addEventListener("click", reroll);
for (const id of ["learn", "menu-learn"]) find(id).addEventListener("click", learn);
for (const [id, by] of [["back", -1], ["next", 1], ["reset", 0]]) find(id).addEventListener("click", () => turnLesson(by));
find("fort").addEventListener("click", backToRoom);
find("again").addEventListener("click", () => startBench(mode));
find("menu-open").addEventListener("click", openMenu);
find("resume").addEventListener("click", closeMenu);
find("menu").addEventListener("click", (event) => { if (event.target === find("menu")) closeMenu(); });
find("menu").addEventListener("close", () => { controls.release(); canvas.focus(); });
find("menu-invite").addEventListener("click", () => { showsInvite = !showsInvite; closeMenu(); });
find("invite").addEventListener("click", (event) => { if (isPlaying() && !event.target.closest("details")) showsInvite = false; });
find("menu-full").addEventListener("click", () => { if (document.fullscreenElement) document.exitFullscreen(); else goWide(); });
find("menu-home").addEventListener("click", () => { closeMenu(); if (mode === "trip") link.send({ type: "home" }); else backToRoom(); });
find("menu-leave").addEventListener("click", () => {
  closeMenu();
  link.leave();
  room = null;
  goHome();
  document.body.classList.remove("joined");
  render();
  askName();
});
find("set-sound").addEventListener("input", ({ target }) => { changeSettings({ sound: target.value / 100 }); sound.hear([{ type: "tap", mine: true }], world.hero); });
find("set-music").addEventListener("input", ({ target }) => changeSettings({ music: target.value / 100 }));
find("set-mute").addEventListener("change", ({ target }) => changeSettings({ isMuted: target.checked }));
find("set-rumble").addEventListener("change", ({ target }) => { changeSettings({ rumbles: target.checked }); if (target.checked) feel.rumble(0.5, performance.now()); });
find("set-calm").addEventListener("change", ({ target }) => changeSettings({ isCalm: target.checked }));
find("set-ally").addEventListener("change", ({ target }) => link.send({ type: "ally", on: target.checked }));
document.addEventListener("click", (event) => { if (event.target.closest("button")) sound.hear([{ type: "tap", mine: true }], world.hero); });
for (const type of ["pointerup", "touchend", "keydown"]) addEventListener(type, () => sound.wake(), { passive: true });
for (const type of ["gesturestart", "gesturechange", "dblclick", "selectstart", "dragstart"]) document.addEventListener(type, (event) => { if (!event.target.closest?.("input, #invite-address")) event.preventDefault(); }, { passive: false });
document.addEventListener("touchmove", (event) => { if (event.touches.length > 1 || !event.target.closest?.(".card, dialog")) event.preventDefault(); }, { passive: false });
document.addEventListener("visibilitychange", () => {
  controls.release();
  link.sleep(document.hidden);
  if (document.hidden) sound.rest();
  else if (sound.context) sound.wake();
});
addEventListener("pageshow", ({ persisted }) => { if (persisted) link.sleep(false); });
addEventListener("online", () => { if (!link.canPause) link.sleep(document.hidden); });

const upright = matchMedia("(orientation:portrait)");
const checkTurn = () => document.body.classList.toggle("upright", upright.matches && controls.device === "touch");
upright.addEventListener("change", checkTurn);
canvas.addEventListener("pointerdown", checkTurn);

addEventListener("keyup", (event) => controls.keyUp(event));
addEventListener("keydown", (event) => {
  if (event.ctrlKey || event.metaKey || event.altKey || status || find("join").open) return;
  if (isMenuOpen()) { if (event.code === "KeyP" && !event.target.closest("input[type=text]")) closeMenu(); return; }
  if (event.code === "KeyM" && !event.repeat) return changeSettings({ isMuted: !settings.isMuted });
  if (["KeyP", "Escape"].includes(event.code) && room) return event.preventDefault(), openMenu();
  if (event.target.closest("select, input, summary") || (event.target.closest("button") && ["Space", "Enter"].includes(event.code))) return;
  if (!isPlaying()) return;
  const choice = promptNow()?.choices?.[Number(event.code.replace("Digit", "")) - 1];
  if (choice) return pickPrompt(choice.id);
  if (mode === "training" && ["Enter", "Backspace", "KeyQ"].includes(event.code)) {
    event.preventDefault();
    if (!event.repeat) turnLesson({ Enter: 1, Backspace: -1, KeyQ: 0 }[event.code]);
  } else if (benchKey(event) || controls.key(event)) event.preventDefault();
});

if (isTouchFirst) controls.device = "touch";
document.body.classList.toggle("by-touch", isTouchFirst);
setUpBench();
link = location.protocol.startsWith("http") ? new NetLine(heard, { lag: Number(asked.get("lag")) || 0 }) : new LocalLine(heard);
if (link.canPause) {
  document.body.classList.add("solo");
  link.tell();
} else if (link.known) link.join(link.known);
else askName();
setInterval(() => { if (isMenuOpen()) put(find("menu-delay"), link.canPause ? "" : `Delay to the game: ${link.delay} ms.`); }, 500);
checkTurn();
render();
requestAnimationFrame((now) => { last = now; frame(now); });
