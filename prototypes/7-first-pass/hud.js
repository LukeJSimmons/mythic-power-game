const SCREEN_EDGE = 46;
const said = new WeakMap();

function put(element, text) {
  if (said.get(element) === text) return;
  said.set(element, text);
  element.textContent = text;
}
function style(element, name, value) {
  const key = `${name}:${value}`, before = said.get(element.style) ?? {};
  if (before[name] === key) return;
  said.set(element.style, { ...before, [name]: key });
  element.style.setProperty(name, value);
}

function rows(parent, count) {
  while (parent.children.length > count) parent.lastElementChild.remove();
  while (parent.children.length < count) {
    const row = document.createElement("div");
    row.append(document.createElement("i"), document.createElement("span"));
    if (parent.id === "party") row.prepend(row.lastElementChild);
    parent.append(row);
  }
  return [...parent.children];
}

function screenOf(camera, at, width, height) {
  const low = camera.toWorld({ x: 0, y: 0 }), high = camera.toWorld({ x: width, y: height });
  return { x: ((at.x - low.x) / (high.x - low.x)) * width, y: ((at.y - low.y) / (high.y - low.y)) * height };
}

function edgeOf({ x, y }, width, height, edge = SCREEN_EDGE) {
  if (x > 0 && y > 0 && x < width && y < height) return null;
  const middleX = width / 2, middleY = height / 2, dx = x - middleX, dy = y - middleY;
  const share = Math.min((middleX - edge) / Math.max(1, Math.abs(dx)), (middleY - edge) / Math.max(1, Math.abs(dy)));
  return { x: middleX + dx * share, y: middleY + dy * share, angle: Math.atan2(dy, dx) };
}

function paintFriends(world, seats, camera, width, height) {
  const friends = (world.players ?? []).filter((hero) => hero !== world.hero);
  const absent = seats.filter(({ id, isAway }) => isAway && id !== room.me && !friends.some(({ seat }) => seat === id));
  const party = rows(find("party"), friends.length + absent.length);
  friends.forEach((hero, i) => {
    const isAway = seats.some(({ id, isAway: away }) => away && id === hero.seat);
    party[i].className = isAway ? "away" : hero.down ? "down" : "";
    put(party[i].firstElementChild, `${hero.name ?? "A friend"}${isAway ? ", away" : hero.down ? ", down" : ""}`);
    style(party[i].lastElementChild, "--full", `${Math.round(clamp(hero.hp / hero.maxHp, 0, 1) * 100)}%`);
  });
  absent.forEach(({ name }, i) => {
    const row = party[friends.length + i];
    row.className = "away";
    put(row.firstElementChild, `${name}, away`);
    style(row.lastElementChild, "--full", "0%");
  });
  const far = camera ? friends.map((hero) => ({ hero, edge: edgeOf(screenOf(camera, hero, width, height), width, height) })).filter(({ edge }) => edge) : [];
  rows(find("far"), far.length).forEach((row, i) => {
    const { hero, edge } = far[i];
    row.className = hero.down ? "down" : "";
    row.style.transform = `translate(${edge.x.toFixed(1)}px,${edge.y.toFixed(1)}px) translate(-50%,-50%)`;
    row.firstElementChild.style.transform = `rotate(${edge.angle.toFixed(2)}rad)`;
    put(row.lastElementChild, hero.name ?? "A friend");
  });
}

function paintMine(world) {
  const { hero } = world, share = clamp(hero.hp / hero.maxHp, 0, 1);
  style(find("health").firstElementChild, "transform", `scaleX(${share.toFixed(3)})`);
  find("health").classList.toggle("low", share < 0.3);
  put(find("health").lastElementChild, hero.down ? "Down" : String(Math.ceil(Math.max(0, hero.hp))));
  for (const button of document.querySelectorAll("[data-action]")) {
    const { action } = button.dataset;
    style(button, "--wait", clamp(((hero.ready?.[action] ?? 0) - world.time) / world.waitFor(hero, action), 0, 1).toFixed(2));
    button.classList.toggle("held", Boolean(controls.grips[action]));
  }
  find("reacts").hidden = !hero.power.reaction.when;
  put(find("reacts").firstElementChild, hero.power.reaction.name);
  style(find("reacts"), "--wait", clamp(((hero.ready?.reaction ?? 0) - world.time) / REACTION.wait, 0, 1).toFixed(2));
}

function paintTrip(world) {
  const { hero } = world;
  const level = levelAt(hero.earned ?? 0), rank = Math.floor(level + 1e-9), isFull = rank >= GROWTH.full;
  put(find("level"), isFull ? `Level ${rank}, fully grown` : `Level ${rank}`);
  style(find("level"), "--full", `${Math.round((isFull ? 1 : level - rank) * 100)}%`);
  const waves = world.place?.waves?.length, isBoss = world.foes.some((foe) => foe.isBoss);
  put(find("score"), `${world.place?.name ?? ""}${waves && !world.cleared && !isBoss && world.wave ? `, ${world.wave} of ${waves}` : ""}${!world.cleared && goalWords(world) ? `: ${goalWords(world)}` : ""}`);
  const told = hero.told?.until > world.time ? hero.told : null;
  find("told").classList.toggle("off", !told);
  if (told) {
    put(find("told").firstElementChild, told.title);
    put(find("told").lastElementChild, told.text);
  }
  const fallen = (world.players ?? []).filter(({ down }) => down).map(({ name }) => name ?? "your friend");
  const isAlone = (world.players ?? []).length < 2;
  put(find("helping"), world.isTown ? (hero.atGate || hero.offer ? "" : "Walk into a gate to set out. Friends who stand there go with you.") : hero.down ? (isAlone ? "" : "You're down. A friend can stand by you to help you up.") : fallen.length ? `Stand by ${fallen.join(" and ")} to help them up.` : "");
}

function paintCoach(says) {
  find("coach").classList.toggle("off", !says);
  if (!says) return;
  put(find("coach").firstElementChild, says.title);
  put(find("coach").lastElementChild, says.text);
}

function paintStick({ stick, device }) {
  find("stick").hidden = device !== "touch" || !stick;
  if (!stick) return;
  find("stick").style.transform = `translate(${stick.fromX}px,${stick.fromY}px)`;
  find("stick").firstElementChild.style.transform = `translate(${stick.x * 40}px,${stick.y * 40}px)`;
}

let promptShown = "";
function paintPrompt(prompt) {
  const text = prompt ? JSON.stringify(prompt) : "";
  if (text === promptShown) return;
  const isSame = prompt && promptShown && JSON.parse(promptShown).id === prompt.id, picked = document.activeElement?.value;
  promptShown = text;
  find("prompt").hidden = !prompt;
  if (!prompt) return;
  find("prompt-title").textContent = prompt.title ?? "";
  find("prompt-text").textContent = prompt.text ?? "";
  find("prompt-note").textContent = prompt.note ?? "";
  find("prompt-choices").replaceChildren(...(prompt.choices ?? []).map(({ id, name, text: about, isPicked }) => {
    const button = document.createElement("button"), title = document.createElement("b");
    title.textContent = name;
    button.value = id;
    button.append(title, about ?? "");
    if (isPicked !== undefined) button.setAttribute("aria-pressed", isPicked);
    button.addEventListener("click", () => pickPrompt(id));
    return button;
  }));
  if (isSame && picked) [...find("prompt-choices").children].find(({ value }) => value === picked)?.focus();
}

function paintInvite(addresses, isShown) {
  find("invite").hidden = !isShown;
  if (!isShown) return;
  const isHere = ["localhost", "127.0.0.1", "[::1]"].includes(location.hostname), list = isHere ? addresses : [location.origin];
  const [best, ...others] = list, key = list.join();
  if (find("invite").dataset.shown === key) return;
  find("invite").dataset.shown = key;
  find("invite-code").innerHTML = best ? qrPicture(best) : "";
  find("invite-address").textContent = best ? best.replace(/^http:\/\//, "") : "";
  find("invite-how").textContent = best ? "Scan this with a phone's camera, or type this into a browser:" : "This computer isn't on a Wi-Fi yet. Join one and the address will show here.";
  find("invite-others").textContent = others.length ? `Or try ${others.map((one) => one.replace(/^http:\/\//, "")).join(" or ")}.` : "";
}
