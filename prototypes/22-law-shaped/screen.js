const SCREEN_SHEETS = { panel: "power", making: "craft", kit: "openKit", trade: "openTrade", menu: "menuOpen", meet: null, trouble: null };
const SCREEN_TURNS = ["panel", "making", "kit", "trade", "map", "menu"];
const SCREEN_REGIONS = { home: "Home", field: "The fields", wood: "The wood", river: "The river", hill: "The rocky hill", ridge: "The windy ridge", shelf: "The High Shelf", gale: "Gale Ridge", hollow: "The Hollows", wild: "The Deep Wild", meadow: "The meadow" };
const SCREEN_ART = {
  heart: ["M12 21C5 15.500 2 12 2 8a5.500 5.500 0 0 1 10-3 5.500 5.500 0 0 1 10 3c0 4-3 7.500-10 13z"],
  star: ["M12 2l3 6.500 7 .800-5.200 4.700 1.500 7L12 17.500 5.700 21l1.500-7L2 9.300l7-.800z"],
  bag: ["M7 9V7a5 5 0 0 1 10 0v2h3l1 12H3L4 9zm2.500 0h5V7a2.500 2.500 0 0 0-5 0z"],
  house: ["M12 2.500L23 12h-3v9h-6v-6h-4v6H4v-9H1z"],
  check: ["M9.500 19L3 12.500l2.600-2.600 3.900 3.900L18.400 5 21 7.600z"],
  plus: ["M10 4h4v6h6v4h-6v6h-4v-6H4v-4h6z"],
  lock: ["M6 10V8a6 6 0 0 1 12 0v2h2v11H4V10zm3 0h6V8a3 3 0 0 0-6 0z"],
  cross: ["M6 3.500l6 6 6-6L20.500 6l-6 6 6 6-2.500 2.500-6-6-6 6L3.500 18l6-6-6-6z"],
  dash: ["M2 6h7v3H2zM1 11h9v3H1zM2 16h7v3H2zM12 5l10 7.500L12 20z"],
  pause: ["M6 4h4v16H6zM14 4h4v16h-4z"],
  spark: ["M12 1l2.500 7L21 4.500 17 11l6 2.500-7 1.500 2 7-6-4.500L6 22l1.500-7L1 13l6-2-4-6.500L9.500 8z"],
  crack: ["M4 3h16l1 9-9 10L3 12zm8 2l-3 6 4 1.500-2.500 5L16 11l-4-1.500L14 5z"],
};
const element = (id) => document.getElementById(id);
const write = (id, text) => { if (element(id).textContent !== text) element(id).textContent = text; };

function screenIcon(name, size = 20) {
  const icon = document.createElementNS("http://www.w3.org/2000/svg", "svg");
  for (const [key, value] of Object.entries({ viewBox: "0 0 24 24", width: size, height: size, "aria-hidden": "true", class: "icon", fill: "currentColor", "fill-rule": "evenodd" })) icon.setAttribute(key, value);
  for (const d of SCREEN_ART[name]) {
    const path = document.createElementNS("http://www.w3.org/2000/svg", "path");
    path.setAttribute("d", d);
    icon.append(path);
  }
  return icon;
}

const KEY_NAMES = {};
const keyName = (code, plain) => KEY_NAMES[code] ?? plain;
const keyLetter = ({ key = "", code = "" }) => (/^[a-z]$/i.test(key) ? key : code.replace(/^Key/, "")).toLowerCase();
function learnKey({ key = "", code = "" }) { if (/^Key/.test(code) && key.length === 1 && key.trim()) KEY_NAMES[code] = key.toUpperCase(); }

const KEEPER = {
  save: "one-valley-22", before: "one-valley-22-before", hurt: "one-valley-22-damaged", older: "one-valley-20", oldest: "one-valley-19", first: "one-valley-18", inventory: "one-valley-9",

  canKeep(store) {
    try {
      store.setItem("one-valley-test", "1");
      store.removeItem("one-valley-test");
      return true;
    } catch { return false; }
  },

  isWhole(save) {
    const { hero, things, at, time } = save ?? {};
    return Boolean(hero && findPower(hero.power) && Array.isArray(things) && things.every((thing) => thing && Number.isFinite(thing.x) && Number.isFinite(thing.y) && Object.hasOwn(THINGS, thing.kind)) && [hero.x, hero.y, at, time].every(Number.isFinite));
  },

  read(store) {
    let raw = null;
    try { raw = store.getItem(KEEPER.save) ?? (store.getItem(KEEPER.before) === null ? store.getItem(KEEPER.older) ?? store.getItem(KEEPER.oldest) ?? store.getItem(KEEPER.first) ?? store.getItem(KEEPER.inventory) : null); } catch { return { save: null, raw }; }
    if (!raw) return { save: null, raw: null };
    try {
      const save = JSON.parse(raw);
      if (KEEPER.isWhole(save)) return { save, raw };
    } catch {}
    return { save: null, raw, isHurt: true };
  },

  setAside(store, raw) {
    try {
      for (let n = 1; n < 100; n++) {
        const name = `${KEEPER.hurt}-${n}`, kept = store.getItem(name);
        if (kept === null) store.setItem(name, raw);
        if (kept === null || kept === raw) return store.getItem(name) === raw;
      }
    } catch {}
    return false;
  },

  startAgain(store, raw) {
    try {
      if (raw) store.setItem(KEEPER.before, raw);
      store.removeItem(KEEPER.save);
      return true;
    } catch { return false; }
  },

  bringBack(store) {
    try {
      const before = store.getItem(KEEPER.before), now = store.getItem(KEEPER.save);
      if (!before) return false;
      store.setItem(KEEPER.save, before);
      if (now) store.setItem(KEEPER.before, now);
      else store.removeItem(KEEPER.before);
      return true;
    } catch { return false; }
  },
};

function playedFor(seconds) {
  const minutes = Math.floor(seconds / 60), hours = Math.floor(minutes / 60);
  return hours ? `${hours} h ${minutes % 60} min` : `${minutes} min`;
}
function notesForLuke({ hero }, { words = "", played = 0, device = "", errors = [], more = [] }) {
  const { level, left, cost } = GROW.standing(hero), skills = Object.keys(hero.skills ?? {}).filter((id) => hero.skills[id]), goods = (list) => Object.entries(list ?? {}).filter(([, count]) => count > 0).map(([item, count]) => `${count} ${goodsWords(item)}`).join(", ") || "nothing";
  return [
    "One valley, notes for Luke", words.trim() && `\n${words.trim()}\n`,
    `Power: ${hero.power.name} (${hero.power.id})`,
    `Level: ${level}${cost ? `, ${Math.floor(left)} of ${cost} to the next` : ""}`,
    `Skills: ${skills.map((id) => SKILLS[id].name).join(", ") || "none"}`,
    `Played: ${playedFor(played)}`,
    `Where: ${MAP.regionAt(hero.x, hero.y)} (${Math.round(hero.x)}, ${Math.round(hero.y)})`,
    `Carrying: ${goods(hero.pack)}. At home: ${goods(hero.stores)}`,
    `Found: ${Object.keys(hero.firsts ?? {}).filter((first) => !/^(at |guide (?!at ))/.test(first)).map((first) => first.replace("guide at ", "")).join(", ") || "nothing yet"}`,
    device && `Device: ${device}`, ...more,
    `Errors: ${errors.length ? `\n${errors.join("\n")}` : "none"}`,
  ].filter(Boolean).join("\n");
}

const SCREEN = (() => {
  const LOW = 0.3, NOTED = 900, PLACE_SHOWN = 1800, NEAR = 100;
  const goods = {}, hand = { isDown: false, isArmed: false, hasPlaced: false };
  const CONTROLS = {
    keys: [[() => ["KeyW", "KeyA", "KeyS", "KeyD"].map((code) => keyName(code, code.at(-1))), "Walk"], [["Mouse"], "Aim"], [["Click", "E"], "Hit, or hold to keep hitting"], [["Space", "Right click"], "Dash"], [["P"], "Your power and skills"], [["C"], "Make things"], [["T"], "Trade"], [["F"], "Pick something up"], [["G"], "Grab or let go of a cart or boat"], [["M"], "Map and journal"], [["Esc"], "Pause, or close"]],
    pad: [[["Left stick"], "Walk"], [["Right stick"], "Aim"], [["X", "Right trigger"], "Hit, or hold to keep hitting"], [["A", "Left trigger"], "Dash"], [["Pad up"], "Your power and skills"], [["Y"], "Make things"], [["View"], "Map and journal"], [["Menu"], "Pause"], [["LB", "RB"], "Turn between panels"], [["B"], "Close, or pick up something I made"]],
    touch: [[["Left side"], "Slide to walk"], [["Hit"], "Tap, or hold and drag to aim"], [["Dash"], "Tap. Some dashes aim: drag, then let go"], [["Level"], "Your power and skills"], [["Make"], "Make things"], [["Trade"], "Trade"], [["Map"], "Map and journal"], [["Pause"], "Pause, sound and help"]],
  };
  const errors = [], SOUND_KEPT = "one-valley-sound";
  let isAway = false, controlsShown = "", earned = null, gainTimer = 0, refused = "", refusedAt = -Infinity;
  let options = null, returnTo = null, region = "", placeTimer = 0, shownDevice = "", shownHint = "";

  const make = (tag, name = "", text = "") => Object.assign(document.createElement(tag), { className: name, textContent: text });
  const isOpen = (id) => !element(id).hidden;
  const openSheet = () => Object.keys(SCREEN_SHEETS).find((id) => element(id) && isOpen(id)) ?? null;

  function buildGoods(id, art, title) {
    const list = make("ul"), heading = make("p", "goods-name");
    heading.append(screenIcon(art, 15), title);
    element(id).replaceChildren(heading, list);
    element(id).hidden = true;
    goods[id] = { list, chips: new Map(), counts: null };
  }

  function showGoods(id, counts = {}) {
    const { list, chips, counts: before } = goods[id];
    for (const item of new Set([...chips.keys(), ...Object.keys(counts)])) {
      const count = counts[item] ?? 0;
      let chip = chips.get(item);
      if (!chip) {
        const node = make("li"), number = make("b");
        node.append(iconFor(item, 20), make("span", "unseen", goodsWords(item)), number);
        list.append(node);
        chips.set(item, chip = { node, number });
      }
      chip.node.hidden = !count;
      if (chip.number.textContent !== String(count)) chip.number.textContent = String(count);
      if (!before || count <= (before[item] ?? 0)) continue;
      chip.node.classList.remove("is-up");
      void chip.node.offsetWidth;
      chip.node.classList.add("is-up");
      clearTimeout(chip.timer);
      chip.timer = setTimeout(() => chip.node.classList.remove("is-up"), NOTED);
    }
    goods[id].counts = { ...counts };
    element(id).hidden = !Object.values(counts).some((count) => count > 0);
  }

  function showHealth({ hp, maxHp }) {
    const share = Math.max(0, Math.min(1, hp / maxHp)), health = element("health"), left = Math.max(0, Math.ceil(hp));
    health.querySelector("u").style.width = `${share * 100}%`;
    health.classList.toggle("is-low", share <= LOW);
    health.setAttribute("aria-valuenow", left);
    health.setAttribute("aria-valuemax", Math.ceil(maxHp));
    write("hp", String(left));
  }

  function showHolding({ holding, kit, placing }, device) {
    element("holding").hidden = !holding;
    document.body.classList.toggle("holding", Boolean(holding));
    write("hitWord", holding ? "Place" : "Hit");
    if (!holding) return;
    const count = kit?.[holding] ?? 0, isBlocked = Boolean(placing && !placing.ok);
    write("heldName", holding ? itemName(holding) : holding);
    write("heldCount", count > 1 ? `${count} left` : "");
    write("heldWhy", isBlocked ? placing.why || "Not here" : "");
    if (shownHint === device) return;
    shownHint = device;
    const hint = element("heldHow");
    if (device === "touch") hint.replaceChildren("Drag Place to aim, then let go.");
    else hint.replaceChildren(make("kbd", "is-shown", device === "pad" ? "X" : "Click"), " to place it");
    element("heldAway").replaceChildren("Put away", ...(device === "touch" ? [] : [make("kbd", "is-shown", device === "pad" ? "B" : "Esc")]));
  }

  let picking = "take";

  function pickUp() {
    const answer = options.act({ do: picking });
    if (answer && !answer.ok && answer.why) [refused, refusedAt] = [answer.why, performance.now()];
  }

  function grab() {
    const answer = options.act({ do: "grab" });
    if (answer && !answer.ok && answer.why) [refused, refusedAt] = [answer.why, performance.now()];
  }

  function showGrab(world) {
    const { hero } = world, cart = hero.holding || hero.down ? null : CRAFTING.cartFor?.(world, hero);
    element("grab").hidden = !cart;
    if (cart) write("grabWord", `${cart.puller === hero.id ? "Let go of" : "Grab"} the ${CRAFTS[cart.kind].name.toLowerCase()}`);
  }

  function showPickUp(world) {
    const { hero } = world, isFree = !hero.holding && !hero.down;
    const made = isFree ? CRAFTING.nearby?.(world, hero) : null, gift = isFree && typeof giftNear === "function" ? giftNear(world, hero) : null;
    const isGift = Boolean(gift) && (!made || gap(gift, hero) < gap(made, hero));
    const name = isGift ? GIFTS[gift.kind].name : CRAFTS[made?.kind]?.name;
    picking = isGift ? "lift" : "take";
    element("pickUp").hidden = !name;
    if (name) write("pickUpWord", performance.now() - refusedAt < NOTED * 2 ? refused : `Pick up the ${name.toLowerCase()}`);
  }

  function showGain(hero, left, cost) {
    const bar = element("share").parentElement;
    if (!element("grown")) {
      const row = make("span", "grown-row");
      bar.replaceWith(row);
      row.append(bar, build("span", "grown"));
      element("power").append(build("span", "gain", "gain"));
      element("gain").setAttribute("aria-hidden", "true");
    }
    write("grown", cost ? `${Math.floor(left)} of ${cost}` : "Full");
    const gained = earned?.hero === hero ? Math.round(hero.earned - earned.at) : 0;
    if (earned?.hero === hero && gained < 1) return;
    earned = { hero, at: hero.earned ?? 0 };
    if (gained < 1) return;
    write("gain", `+${gained}`);
    element("power").classList.remove("is-growing");
    void element("power").offsetWidth;
    element("power").classList.add("is-growing");
    clearTimeout(gainTimer);
    gainTimer = setTimeout(() => element("power").classList.remove("is-growing"), 1100);
  }

  function showRegion(hero) {
    const now = MAP.regionAt(hero.x, hero.y);
    if (now === region) return;
    region = now;
    write("place", SCREEN_REGIONS[region] ?? "");
    element("place").classList.add("shown");
    clearTimeout(placeTimer);
    placeTimer = setTimeout(() => element("place").classList.remove("shown"), PLACE_SHOWN);
  }

  function open(id) {
    const before = openSheet();
    if (before === id || (before === "trouble" && !options.isSolved)) return;
    if (id && typeof GUIDE !== "undefined" && GUIDE.isOpen) GUIDE.show(false);
    if (!before) returnTo = document.activeElement?.matches?.(".opens") ? document.activeElement : null;
    for (const [sheet, button] of Object.entries(SCREEN_SHEETS)) {
      if (!element(sheet)) continue;
      element(sheet).hidden = sheet !== id;
      if (button) element(button).setAttribute("aria-expanded", String(sheet === id));
    }
    element("shade").hidden = !id;
    document.body.classList.toggle("sheet-open", Boolean(id));
    for (const behind of ["top", "bag", "guide", "holding", "touch"]) element(behind).inert = Boolean(id);
    options.controls.release();
    if (id === "panel") PANEL.refresh();
    if (id === "making") CRAFTPANEL.refresh();
    if (id === "kit") {
      BAGPANEL.open();
      CRAFTPANEL.shelf();
      BAGPANEL.refresh(options.hero());
    }
    if (id === "trade") {
      TRADEPANEL.open();
      TRADEPANEL.refresh();
    }
    if (id === "menu") showMenu();
    if (id === "meet") PANEL.meet(element("meetPower"), options.hero(), () => open(null));
    if (!id) return returnTo?.isConnected ? returnTo.focus({ preventScroll: true }) : document.activeElement?.blur();
    const body = element(id).querySelector(".sheet-body");
    body.scrollTop = id === "panel" ? PANEL.landing() : 0;
    if (!element(id).contains(document.activeElement)) body.focus({ preventScroll: true });
  }

  const toggle = (id) => open(isOpen(id) ? null : id);
  const putAway = () => options.act({ do: "hold", id: null });
  const pressMake = () => (options.hero()?.holding ? putAway() : toggle("making"));

  function build(tag, id, name = "", text = "") { return Object.assign(make(tag, name, text), { id }); }
  function press(words, act, name = "") { return Object.assign(make("button", name, words), { type: "button", onclick: act }); }

  function buildSheet(id, title, ...parts) {
    const sheet = build("section", id, "sheet"), top = make("header", "sheet-top"), heading = build("h2", `${id}Title`, "", title), body = make("div", "sheet-body");
    for (const [name, value] of [["role", "dialog"], ["aria-modal", "true"], ["aria-labelledby", `${id}Title`]]) sheet.setAttribute(name, value);
    sheet.hidden = true;
    body.tabIndex = -1;
    top.append(heading);
    if (id !== "trouble") {
      const close = press("", () => open(null));
      Object.assign(close, { title: "Close (Esc)" }).setAttribute("aria-label", "Close");
      close.append(screenIcon("cross", 18));
      top.append(close);
    }
    body.append(...parts);
    sheet.append(top, body);
    element("shade").after(sheet);
    return body;
  }

  function buildMenu() {
    const button = build("button", "menuOpen", "opens"), words = build("textarea", "words"), sound = element("mute"), notes = make("details"), shown = build("pre", "notesShown"), copied = build("p", "copied");
    Object.assign(button, { type: "button", title: options.isAlone ? "Pause (Esc)" : "Menu (Esc)" });
    for (const [name, value] of [["aria-label", options.isAlone ? "Pause and options" : "Menu"], ["aria-haspopup", "dialog"], ["aria-expanded", "false"], ["aria-controls", "menu"]]) button.setAttribute(name, value);
    button.append(screenIcon("pause", 20));
    button.onclick = (event) => { if (event.detail) button.blur(); toggle("menu"); };
    element("health").after(button);
    element("craft").querySelector("kbd")?.after(make("kbd", "on-pad", "Y"));
    const pick = build("button", "pickUp");
    Object.assign(pick, { type: "button", hidden: true }).append(build("span", "pickUpWord"), make("kbd", "", "F"), make("kbd", "on-pad", "B"));
    pick.onclick = (event) => { if (event.detail) pick.blur(); pickUp(); };
    element("craft").after(pick);
    const hold = build("button", "grab");
    Object.assign(hold, { type: "button", hidden: true }).append(build("span", "grabWord"), make("kbd", "", "G"), make("kbd", "on-pad", "↓"));
    hold.onclick = (event) => { if (event.detail) hold.blur(); grab(); };
    element("craft").after(hold);
    Object.assign(words, { rows: 3, placeholder: "What felt good? What was confusing?" });
    words.setAttribute("aria-label", "Your words for Luke");
    words.oninput = () => { shown.textContent = lukeNotes(); copied.textContent = ""; };
    copied.setAttribute("role", "status");
    notes.append(make("summary", "", "See what gets copied"), shown);
    const row = make("div", "menu-row"), luke = make("section", "menu-part");
    row.append(press("Carry on", () => open(null), "is-main"), sound, press("Meet my power again", () => open("meet")));
    luke.append(make("h3", "", "Tell Luke"), make("p", "", "Write what you think, copy it, then paste it in a message to him. Nothing is sent from here."), words, press("Copy notes for Luke", copyNotes, "is-main"), copied, notes);
    const next = make("section", "menu-part"), how = make("section", "menu-part");
    if (options.signOut) row.append(press("Sign out", options.signOut));
    next.append(make("h3", "", "Pinned page"), build("p", "menuNext"));
    how.append(make("h3", "", "Controls"), build("dl", "controls"));
    buildSheet("menu", options.isAlone ? "Paused" : "Menu", ...(options.isAlone ? [] : [make("p", "", "The valley keeps going while this is open.")]), row, next, how, luke, build("div", "menuMore"));
  }

  function lukeNotes() {
    const { innerWidth, innerHeight, devicePixelRatio } = globalThis;
    const device = `${shownDevice || "keys"}, ${innerWidth}x${innerHeight} at ${Math.round(devicePixelRatio * 100) / 100}, ${navigator.userAgent}`;
    return notesForLuke(options.world?.() ?? { hero: options.hero() }, { words: element("words").value, device, errors, ...options.about?.() });
  }

  async function copyText(text) {
    try {
      await navigator.clipboard.writeText(text);
      return true;
    } catch {}
    const area = Object.assign(document.createElement("textarea"), { value: text, className: "unseen", readOnly: true }), before = document.activeElement;
    (document.querySelector(".sheet:not([hidden])") ?? document.body).append(area);
    area.select();
    let isDone = false;
    try { isDone = document.execCommand("copy"); } catch {}
    area.remove();
    before?.focus?.({ preventScroll: true });
    return isDone;
  }

  async function copyNotes() {
    const text = lukeNotes(), isDone = await copyText(text);
    element("notesShown").textContent = text;
    if (!isDone) element("notesShown").parentElement.open = true;
    write("copied", isDone ? "Copied. Now paste it in a message to Luke." : "I couldn't copy it. Select the words below and copy them yourself.");
  }

  function showMenu() {
    write("menuNext", GUIDE.next());
    write("copied", "");
    element("notesShown").textContent = lukeNotes();
    options.onMenu?.();
  }

  function showControls(device) {
    const rows = CONTROLS[device].map(([keys, does]) => [typeof keys === "function" ? keys() : keys, does]), now = JSON.stringify(rows);
    if (now === controlsShown) return;
    controlsShown = now;
    element("controls").replaceChildren(...rows.flatMap(([keys, does]) => {
      const names = make("dt");
      names.append(...keys.map((key) => make("kbd", "is-shown", key)));
      return [names, make("dd", "", does)];
    }));
  }

  function buildMeet() {
    buildSheet("meet", "This is my power", build("div", "meetPower"));
  }

  function notice(id, words, ...buttons) {
    let list = element("notices");
    if (!list) document.body.append(list = build("div", "notices"));
    if (!words) return element(`notice-${id}`)?.remove();
    if (element(`notice-${id}`)?.firstChild.textContent === words) return;
    element(`notice-${id}`)?.remove();
    const box = build("div", `notice-${id}`, "notice"), close = press("", () => box.remove());
    close.setAttribute("aria-label", "Hide this");
    close.append(screenIcon("cross", 16));
    box.setAttribute("role", "alert");
    box.append(make("p", "", words), ...buttons.map(([name, act]) => press(name, act)), close);
    list.append(box);
  }

  function noteError(error) {
    const words = `${error?.message ?? error}${error?.stack ? ` | ${String(error.stack).split("\n").slice(0, 3).map((line) => line.trim().replace(/(https?|file):\/\/\S*\//g, "")).join(" ")}` : ""}`;
    if (errors.includes(words) || errors.length >= 8) return;
    errors.push(words);
  }

  function setAway(next) {
    if (isAway === next || (next && (!options.isAlone || openSheet() || GUIDE.isOpen))) return;
    isAway = next;
    document.body.classList.toggle("is-away", next);
    options.controls.release();
  }

  const reachable = (inside) => [...inside.querySelectorAll("button, summary, textarea, select, input")].filter((node) => !node.disabled && node.getClientRects().length && getComputedStyle(node).visibility !== "hidden");

  function step(inside, way) {
    const all = reachable(inside), from = inside.contains(document.activeElement) && all.includes(document.activeElement) ? document.activeElement : null;
    const isAcross = way === "left" || way === "right", sign = way === "right" || way === "down" ? 1 : -1;
    let best = from ? null : all.find((node) => !node.closest(".sheet-top, .guide-top")) ?? all[0];
    if (from) {
      const a = from.getBoundingClientRect();
      let least = Infinity;
      for (const node of all) {
        if (node === from) continue;
        const b = node.getBoundingClientRect(), dx = (b.left + b.right - a.left - a.right) / 2, dy = (b.top + b.bottom - a.top - a.bottom) / 2;
        const along = (isAcross ? dx : dy) * sign, aside = isAcross ? Math.max(0, a.top - b.bottom, b.top - a.bottom) * 3 + Math.abs(dy) * 0.3 : Math.max(0, a.left - b.right, b.left - a.right) * 2 + Math.abs(dx) * 0.2;
        if (along < 4 || (isAcross && aside > along * 3)) continue;
        if (along + aside < least) [best, least] = [node, along + aside];
      }
    }
    if (!best) return inside.querySelector(".sheet-body, .guide-body")?.scrollBy(isAcross ? { left: sign * 120 } : { top: sign * 120 });
    best.focus({ focusVisible: true });
    best.scrollIntoView({ block: "nearest" });
  }

  function turnTo(shift) {
    const now = GUIDE.isOpen ? "map" : openSheet(), at = SCREEN_TURNS.indexOf(now);
    if (at < 0) return;
    const next = SCREEN_TURNS[(at + shift + SCREEN_TURNS.length) % SCREEN_TURNS.length];
    if (next !== "map") return open(next);
    open(null);
    GUIDE.show(true);
  }

  function padInside(pressed) {
    const { controls } = options, inside = GUIDE.isOpen ? document.querySelector(".guide-large") : element(openSheet()), way = controls.nudge(performance.now()), scroll = controls.sticks?.aim;
    if (scroll?.y) inside.querySelector(".sheet-body, .guide-body")?.scrollBy(0, scroll.y * 14);
    if (way) step(inside, way);
    if (pressed.includes("a")) {
      const { activeElement } = document;
      if (inside.contains(activeElement) && activeElement.matches("button, summary")) activeElement.click();
      else step(inside, "down");
    } else if (pressed.includes("b") || pressed.includes("start")) GUIDE.isOpen ? GUIDE.show(false) : open(null);
    else if (pressed.includes("lb")) turnTo(-1);
    else if (pressed.includes("rb")) turnTo(1);
    if (pressed.length) controls.release();
  }

  function onKey(event) {
    if (!options.isReady()) return;
    learnKey(event);
    if (isAway) setAway(false);
    const { target } = event, sheet = openSheet(), isPlain = !event.metaKey && !event.ctrlKey && !event.altKey;
    if (event.key === "Escape") {
      if (sheet) return open(null);
      if (GUIDE.isOpen || event.repeat) return;
      return options.hero()?.holding ? putAway() : open("menu");
    }
    if (target.matches?.("input, select, textarea")) return;
    if (sheet === "trouble" || sheet === "meet") return;
    const letter = keyLetter(event);
    if (letter === "m" && isPlain && !event.repeat && sheet) return open(null);
    if (letter === "p" && isPlain && !event.repeat) return toggle("panel");
    if (letter === "b" && isPlain && !event.repeat) return toggle("kit");
    if (letter === "t" && isPlain && !event.shiftKey && !event.repeat) return toggle("trade");
    if (letter === "r" && isPlain && !event.repeat && !sheet && !options.isBusy()) return CRAFTPANEL.repeat();
    if (letter === "c" && isPlain) return event.repeat ? undefined : pressMake();
    if (letter === "f" && isPlain && !event.repeat && !options.isBusy() && !element("pickUp").hidden) return pickUp();
    if (letter === "g" && isPlain && !event.repeat && !options.isBusy() && !element("grab").hidden) return grab();
    if ((event.code === "Space" || event.code === "Enter") && target.closest?.("button, summary")) return;
    if (!options.isBusy() && options.controls.key(event)) event.preventDefault();
  }

  return {
    openSheet, open, notice, noteError, copyText, lukeNotes, buildSheet, press,
    get isAway() { return isAway; },

    mount(nextOptions) {
      options = nextOptions;
      buildGoods("pack", "bag", "Carrying");
      buildGoods("stores", "house", "At home");
      element("health").prepend(screenIcon("heart", 22));
      element("points").prepend(screenIcon("star", 16));
      for (const button of document.querySelectorAll("[data-close]")) {
        button.append(screenIcon("cross", 18));
        button.onclick = () => open(null);
      }
      for (const [id, press] of [["power", () => toggle("panel")], ["craft", pressMake], ["openKit", () => toggle("kit")], ["openTrade", () => toggle("trade")], ["heldAway", putAway]])
        element(id).onclick = (event) => {
          if (event.detail) element(id).blur();
          press();
        };
      element("shade").onclick = () => open(null);
      for (const sheet of ["kit", "making"]) element(sheet).addEventListener("craftclose", () => open(null));
      BAGPANEL.mount(element("carried"));
      buildMeet();
      buildMenu();
      const setSound = (isMuted) => {
        SOUND.mute(isMuted);
        element("mute").removeAttribute("aria-pressed");
        write("mute", isMuted ? "Turn sound on" : "Turn sound off");
      };
      let isMuted = false;
      try { isMuted = localStorage.getItem(SOUND_KEPT) === "off"; } catch {}
      setSound(isMuted);
      element("mute").onclick = () => {
        setSound(isMuted = !isMuted);
        try { localStorage.setItem(SOUND_KEPT, isMuted ? "off" : "on"); } catch {}
      };
      navigator.keyboard?.getLayoutMap?.().then((map) => { for (const [code, key] of map) learnKey({ code, key }); }).catch(() => {});
      addEventListener("blur", () => setAway(true));
      for (const type of ["focus", "pointerdown"]) addEventListener(type, () => setAway(false));
      addEventListener("error", ({ error, message }) => noteError(error ?? message));
      addEventListener("unhandledrejection", ({ reason }) => noteError(reason));
      for (const type of ["keydown", "pointerdown"]) addEventListener(type, () => SOUND.start(), { once: true });
      addEventListener("keydown", onKey, true);
      addEventListener("keyup", (event) => options.controls.keyUp(event));
    },

    pad(pressed) {
      if (!options.isReady() || !options.controls.sticks) return;
      if (pressed.length) setAway(false);
      if (openSheet() || GUIDE.isOpen) return padInside(pressed);
      if (pressed.includes("start")) open("menu");
      else if (pressed.includes("y")) pressMake();
      else if (pressed.includes("back")) GUIDE.show(true);
      else if (pressed.includes("up")) open("panel");
      else if (pressed.includes("b") && options.hero()?.holding) putAway();
      else if (pressed.includes("b") && !element("pickUp").hidden) pickUp();
      else if (pressed.includes("down") && !element("grab").hidden) grab();
    },

    place(controls, world, input) {
      const { hero } = world, isDown = input.hit, isPressed = isDown && !hand.isDown, isReleased = !isDown && hand.isDown;
      hand.isDown = isDown;
      if (!isDown) hand.hasPlaced = false;
      if (!hero.holding || options.isBusy()) {
        hand.isArmed = false;
        if (hand.hasPlaced) input.hit = false;
        return;
      }
      input.hit = false;
      const stick = controls.device === "pad" && controls.sticks?.aim;
      if (!controls.mouse && !controls.grips.hit?.isAimed && !(stick && (stick.x || stick.y))) Object.assign(input, { aim: hero.facing, distance: NEAR });
      if (isPressed) hand.isArmed = true;
      if (!hand.isArmed || !(controls.device === "touch" ? isReleased : isPressed)) return;
      hand.isArmed = false;
      hand.hasPlaced = isDown;
      const spot = hero.placing && CRAFTING.spot(world, hero, input);
      if (!spot) return;
      const { x, y, angle } = spot;
      options.act({ do: "place", x, y, angle });
    },

    show(world, device) {
      const { hero } = world, points = GROW.pointsOf(hero), { left, cost } = GROW.standing(hero), share = GROW.shareOf(hero) * 100;
      if (shownDevice !== device) {
        shownDevice = document.body.dataset.device = device;
        document.body.classList.toggle("touching", device === "touch");
      }
      if (!hero.earned && !hero.firsts?.["guide met"] && !openSheet() && !GUIDE.isOpen) {
        guideKeep(world, GUIDE.notes, "guide met");
        open("meet");
      }
      showControls(device);
      showGain(hero, left, cost);
      write("level", String(GROW.levelOf(hero)));
      write("name", hero.power.name);
      const goal = skillSaving(hero, PANEL.saving), isShort = goal && goal.have < goal.need;
      element("points").hidden = points < 1 && !goal;
      write("pointsLeft", isShort ? `Saving for ${SKILLS[goal.id].name}: ${goal.have} of ${goal.need}` : `${points} ${points === 1 ? "point" : "points"} to spend`);
      element("share").style.width = `${share.toFixed(1)}%`;
      showHealth(hero);
      showGoods("pack", hero.pack);
      showGoods("stores", hero.stores);
      showHolding(hero, device);
      showPickUp(world);
      showGrab(world);
      showRegion(hero);
      if (isOpen("panel")) PANEL.refresh();
      if (isOpen("making")) CRAFTPANEL.refresh();
      if (isOpen("trade")) TRADEPANEL.refresh();
      if (isOpen("kit")) {
        CRAFTPANEL.shelf();
        BAGPANEL.refresh(hero);
      }
    },
  };
})();
