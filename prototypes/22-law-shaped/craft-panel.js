const CRAFTPANEL = (() => {
  const PATIENCE = 5000, GOODS = CRAFT_GOODS, FRAME = 240, FOOT = { x: 120, y: 160 }, GLOW = 1.5;
  const SVG = {
    bag: "M8 8V6a4 4 0 0 1 8 0v2h3l1.500 13h-17L5 8zM10 8h4V6a2 2 0 0 0-4 0z",
    home: "M12 3l10 9h-3v9h-5v-6h-4v6H5v-9H2z",
    tick: "M9.500 19L3 12.500l2.500-2.500 4 4L18.500 5 21 7.500z",
    cross: "M6 3.500l6 6 6-6L20.500 6l-6 6 6 6-2.500 2.500-6-6-6 6L3.500 18l6-6-6-6z",
  };
  const FOODS = {
    grilledFish: { turn: -0.35, shapes: [["M-6 33h76v4H-6z", "#86614F"], ["M44 35l17-14v28z", "#A8683A"], ["M6 35c9-19 33-19 44 0-11 19-35 19-44 0z", "#C98B4E"], ["M12 40c8 11 24 11 33 0-9 4-24 4-33 0z", "#E8BE6A"], ["M22 26l5 14M30 24l5 16M38 26l4 12", "#6B4A3C", 3], ["M13 31h4v4h-4z", "#5A3E32"]] },
    stew: { shapes: [["M22 18c-5-5 5-8 0-14M34 18c-5-5 5-8 0-14M46 18c-5-5 5-8 0-14", "#D0C3B2", 3], ["M6 31h52c0 16-10 25-26 25S6 47 6 31z", "#C9785A"], ["M6 31a26 9 0 1 0 52 0 26 9 0 1 0-52 0z", "#DB9273"], ["M11 31a21 6.500 0 1 0 42 0 21 6.500 0 1 0-42 0z", "#E8BE6A"], ["M18 29h9v5h-9zM38 31h8v4h-8z", "#B4623F"], ["M30 27h7v4h-7zM28 33h5v3h-5z", "#7C8A52"]] },
    trailBread: { shapes: [["M5 43c-4-17 9-27 27-27s31 10 27 27c-1 6-5 8-10 8H15c-5 0-9-2-10-8z", "#B9793F"], ["M10 37c1-11 10-17 22-17s21 6 22 17c-7-7-37-7-44 0z", "#D9A05C"], ["M20 36l6-13M31 35l5-13M42 36l4-11", "#F3D592", 4]] },
  };
  const GEAR = { ridgeBoots: { shapes: [["M16 14h20v24l18 8v10H16z", "#86614F"], ["M16 50h38v8H16z", "#A79683"], ["M20 58l4 7 4-7zM34 58l4 7 4-7zM46 58l4 7 4-7z", "#5A3E32"]] }, seamLantern: { shapes: [["M24 14h16v6H24z", "#5A3E32"], ["M18 22h28v34H18z", "#86B3AA"], ["M26 30h12v20H26z", "#F3D592"], ["M40 22h6v24c0 6-6 6-6 0z", "#FFF8EA"]] } };
  const REFINED = {
    planks: { turn: -0.2, shapes: [["M4 16h58v12H4zM4 34h58v12H4z", "#D9B07C"], ["M8 25h56v12H8z", "#EACB9F"]] },
    cloth: { shapes: [["M8 18h48v38H8z", "#C98B4E"], ["M8 18h48v10H8z", "#E8BE6A"], ["M14 38h36M14 48h36", "#FFF8EA", 3]] },
    brick: { shapes: [["M6 38h25v16H6zM34 38h25v16H34zM20 20h25v16H20z", "#C9785A"], ["M6 38h25v4H6zM34 38h25v4H34zM20 20h25v4H20z", "#DB9273"]] },
    "dried-fish": { turn: -0.3, shapes: [["M42 38l18-14v28z", "#86614F"], ["M4 38c9-17 31-17 42 0-11 17-33 17-42 0z", "#A8683A"], ["M16 30l4 16M24 28l4 20M32 30l3 16", "#6B4A3C", 3]] },
    "dried-food": { shapes: [["M10 34h44l-5 22H15z", "#86614F"], ["M16 22h9v9h-9zM28 18h10v10H28zM40 24h9v9h-9zM22 30h9v5h-9z", "#B4623F"], ["M8 32h48v7H8z", "#A79683"]] },
  };
  const CRATE = { shapes: [["M8 18h48v36H8z", "#D9B07C"], ["M8 18h48v9H8z", "#EACB9F"], ["M28 18h8v36h-8z", "#6B4A3C"]] };
  const STILL = { time: 1.3, players: [], bodies: [], marks: [], has: () => false };
  const parts = {}, bounds = new Map(), probe = document.createElement("canvas");
  let end = "high";
  let world = null, act = null, seen = "", popup = null, pressed = null, chosen = "", wasHidden = true, waiting = new Map(), recent = [], used = null;

  const make = (tag, name, text = "") => Object.assign(document.createElement(tag), { className: name, textContent: text });
  const put = (parent, ...children) => (parent.append(...children), parent);
  const write = (node, text) => { if (node.textContent !== text) node.textContent = text; };
  const mark = (node, name, value) => { if (node.getAttribute(name) !== String(value)) node.setAttribute(name, value); };
  const button = (name, press) => {
    const node = Object.assign(make("button", name), { type: "button" });
    node.addEventListener("click", press);
    return node;
  };
  const sign = (name) => {
    const icon = iconFor("", 16), path = document.createElementNS(icon.namespaceURI, "path");
    path.setAttribute("d", SVG[name]);
    path.setAttribute("fill", "currentColor");
    path.setAttribute("fill-rule", "evenodd");
    return put(icon, path);
  };
  const isStill = () => matchMedia("(prefers-reduced-motion: reduce)").matches;
  const countOf = (goods, item) => Math.floor(goods?.[item] ?? 0);
  const madeBy = (id) => { const { makes } = CRAFTS[id]; return makes.thing ?? makes.food ?? makes.look ?? makes.gear ?? id; };
  const recipeFor = (made) => Object.keys(CRAFTS).find((id) => madeBy(id) === made);
  const isOwned = (hero, id) => Boolean(CRAFTS[id].makes.look && hero.looks?.owned?.[madeBy(id)]);
  const isWorn = (hero, id) => Boolean(CRAFTS[id].makes.look && hero.looks?.[CRAFTS[id].makes.slot] === madeBy(id));
  const isHeld = (hero, key) => Boolean(hero.holding) && (key.includes("@") ? hero.holding === key : itemKind(hero.holding) === key);
  const keyOf = ({ do: does, id = "" }) => `${does}:${id}`;
  const isBusy = (id) => ["eat", "wear"].some((does) => waiting.has(keyOf({ do: does, id: madeBy(id) })));
  const lower = (id) => CRAFTS[id].name.toLowerCase();

  function paintShapes(ctx, { turn = 0, shapes }) {
    ctx.rotate(turn);
    ctx.translate(-32, -40);
    for (const [d, colour, width] of shapes) {
      ctx.fillStyle = ctx.strokeStyle = colour;
      ctx.lineWidth = width ?? 1;
      ctx[width ? "stroke" : "fill"](new Path2D(d));
    }
  }

  function paintRecipe(ctx, id) {
    const { thing, look, slot, food, gear, goods } = CRAFTS[id].makes;
    ctx.lineCap = ctx.lineJoin = "round";
    if (gear) return paintShapes(ctx, GEAR[gear]);
    if (goods) return paintShapes(ctx, REFINED[goods]);
    if (food) return paintShapes(ctx, FOODS[food] ?? CRATE);
    const body = { id: 0, x: 0, y: 0, z: 0, vx: 0, vy: 0, scale: 1, facing: 0 };
    if (look) return paintHero(ctx, { ...body, kind: "hero", hood: world.hero.hood ?? 0, looks: { [slot]: look } }, STILL);
    const { r } = THINGS[thing];
    paintMade(ctx, { ...body, kind: thing, made: true, r, baseR: r }, STILL);
  }

  function measure(id, paint) {
    probe.width = probe.height = FRAME;
    const ctx = probe.getContext("2d", { willReadFrequently: true });
    ctx.translate(FOOT.x, FOOT.y);
    paint(ctx, id);
    const { data } = ctx.getImageData(0, 0, FRAME, FRAME);
    let [left, top, right, bottom] = [FRAME, FRAME, 0, 0];
    for (let i = 3, at = 0; i < data.length; i += 4, at++) {
      if (data[i] < 120) continue;
      const x = at % FRAME, y = (at / FRAME) | 0;
      if (x < left) left = x;
      if (x > right) right = x;
      if (y < top) top = y;
      if (y > bottom) bottom = y;
    }
    if (right < left) throw new Error(`Nothing drawn for ${id}`);
    return { paint, x: (left + right + 1) / 2 - FOOT.x, y: (top + bottom + 1) / 2 - FOOT.y, wide: right - left + 1, high: bottom - top + 1 };
  }

  function boundsOf(id) {
    if (!bounds.has(id)) {
      try { bounds.set(id, measure(id, paintRecipe)); } catch { bounds.set(id, measure(id, (ctx) => paintShapes(ctx, CRATE))); }
    }
    return bounds.get(id);
  }

  function draw(canvas, id, size) {
    const { paint, x, y, wide, high } = boundsOf(id), ratio = Math.max(2, Math.ceil(devicePixelRatio || 1)), scale = Math.min(size / wide, size / high) * 0.92;
    const whole = Math.round(size * GLOW);
    canvas.width = canvas.height = whole * ratio;
    canvas.style.width = canvas.style.height = `${whole}px`;
    canvas.style.margin = `${(size - whole) / 2}px`;
    canvas.setAttribute("aria-hidden", "true");
    const ctx = canvas.getContext("2d");
    ctx.scale(ratio, ratio);
    ctx.translate(whole / 2, whole / 2);
    ctx.scale(scale, scale);
    ctx.translate(-x, -y);
    paint(ctx, id);
    return canvas;
  }
  const picture = (id, size) => draw(make("canvas", "craft-picture"), id, size);

  const giftsHeld = (hero) => Object.values(GIFTS).reduce((sum, { item }) => sum + goodsCount(hero.pack, item) + goodsCount(hero.stores, item), 0);

  const goodsHeld = (hero, item) => goodsCount(hero.pack, item) + goodsCount(hero.stores, item);

  const WORDS = {
    make: (id) => (CRAFTS[id].makes.goods ? `${CRAFTS[id].name} made.` : CRAFTS[id].makes.look ? `${CRAFTS[id].name} made, and I'm wearing it.` : `${CRAFTS[id].name} made. I have ${itemCount(world.hero.kit, id)}.`),
    eat: (id) => `${CRAFTS[id].name} eaten.`,
    wear: (id) => `${CRAFTS[id].name} ${isWorn(world.hero, id) ? "on" : "off"}.`,
    take: () => `${parts.taking} picked up.`,
    store: () => "Stored at home.",
    takeOut: () => "Taken out.",
    hold: () => "",
    lay: () => "The channel runs.",
    lift: () => "Picked up.",
    rig: () => "The hoist is up.",
    mount: () => "The vane is up.",
    glow: () => "The garden wakes.",
    settle: () => "It follows me.",
  };
  const LANDED = {
    make: (hero, before, id) => (CRAFTS[id].makes.goods ? goodsHeld(hero, CRAFTS[id].makes.goods) > goodsHeld(before, CRAFTS[id].makes.goods) : isOwned(hero, id) || itemCount(hero.kit, id) > itemCount(before.kit, id)),
    eat: (hero, before, id) => countOf(hero.kit, id) < countOf(before.kit, id),
    wear: (hero, before, id) => hero.looks?.[CRAFTS[id].makes.slot] !== before.looks?.[CRAFTS[id].makes.slot],
    take: (hero, before) => Object.keys(hero.kit ?? {}).some((id) => countOf(hero.kit, id) > countOf(before.kit, id)),
    hold: () => true,
    store: (hero, before) => goodsKeys(before.pack).some((item) => goodsCount(hero.pack, item) < before.pack[item]),
    takeOut: (hero, before) => goodsKeys(before.stores).some((item) => goodsCount(hero.stores, item) < before.stores[item]),
    lay: (hero, before) => giftsHeld(hero) < before.gifts,
    lift: (hero, before) => giftsHeld(hero) > before.gifts,
    rig: (hero, before) => giftsHeld(hero) < before.gifts,
    mount: (hero, before) => giftsHeld(hero) < before.gifts,
    glow: (hero, before) => giftsHeld(hero) < before.gifts,
    settle: (hero, before) => giftsHeld(hero) < before.gifts,
  };

  function succeed({ do: does, id }) {
    const recipe = id && recipeFor(id);
    const said = WORDS[does](recipe);
    if (said) pop(said);
    if (does !== "make") return;
    recent = [recipe, ...recent.filter((other) => other !== recipe)];
    parts.cheer = recipe;
  }

  addEventListener("click", ({ target }) => {
    pressed = target.closest?.("button")?.getBoundingClientRect() ?? pressed;
  }, true);

  function placePopup() {
    if (!pressed) return;
    const half = popup.offsetWidth / 2, above = pressed.top - popup.offsetHeight - 8;
    popup.style.left = `${Math.min(innerWidth - half - 8, Math.max(half + 8, pressed.left + pressed.width / 2))}px`;
    popup.style.top = `${above < 8 ? pressed.bottom + 8 : above}px`;
  }

  function pop(text) {
    popup?.remove();
    popup = Object.assign(make("p", "craft-popup", /[.!?]$/.test(text) ? text : `${text}.`), { role: "status" });
    document.body.append(popup);
    placePopup();
    popup.animate([{ opacity: 0 }, { opacity: 1, offset: 0.08 }, { opacity: 1, offset: 0.75 }, { opacity: 0 }], Math.max(2400, popup.textContent.length * 60)).onfinish = popup.remove.bind(popup);
  }

  function send(action) {
    const key = keyOf(action), { hero } = world;
    if (waiting.has(key)) return false;
    const before = { kit: { ...hero.kit }, looks: { ...hero.looks }, pack: { ...hero.pack }, stores: { ...hero.stores }, gifts: giftsHeld(hero) }, marks = new Set(world.marks), answer = act(action);
    if (answer?.ok) succeed(action);
    else if (answer) pop(answer.why || "That didn't work.");
    else waiting.set(key, { action, before, marks, until: performance.now() + PATIENCE });
    return !answer || answer.ok;
  }

  function hearBack(hero) {
    for (const [key, { action, before, marks, until }] of waiting) {
      const refusal = (world.marks ?? []).find((word) => word.type === "word" && word.high === false && word.body?.id === hero.id && !marks.has(word));
      if (LANDED[action.do](hero, before, action.id && recipeFor(itemKind(action.id)))) succeed(action);
      else if (refusal) pop(refusal.text);
      else if (performance.now() > until) pop("Nothing came back. Try again.");
      else continue;
      if (refusal) for (const other of waiting.values()) other.marks.add(refusal);
      waiting.delete(key);
    }
  }

  const heldFor = (sources, need) => Math.floor(sources.reduce((sum, goods) => sum + goodsCount(goods, need), 0));

  function look() {
    const { hero } = world, isHome = MAP.isHome(hero.x, hero.y), beside = {};
    for (const { near } of Object.values(CRAFTS)) if (near && !(near in beside)) beside[near] = CRAFTING.isBeside(world, hero, near);
    const has = (item) => heldFor([hero.pack, isHome ? hero.stores : {}], item);
    const checks = Object.fromEntries(Object.keys(CRAFTS).map((id) => [id, CRAFTING.check(world, hero, id)]));
    const nearest = CRAFTING.nearby(world, hero)?.kind ?? "";
    return { hero, isHome, beside, has, checks, nearest };
  }
  function drawEnds(hero) {
    const law = itemTakesLaw(chosen) && RECIPES.knows(hero, chosen) && hero.power?.law;
    parts.ends.hidden = !law;
    if (!law) return;
    for (const [side, node] of Object.entries(parts.endButtons)) {
      write(node, law[side]);
      mark(node, "aria-pressed", end === side);
      node.classList.toggle("is-met", end === side);
    }
  }

  function pressMake() {
    const { ok, why } = CRAFTING.check(world, world.hero, chosen);
    if (!ok) pop(hintFor(look()) || why);
    else send({ do: "make", id: chosen, ...(itemTakesLaw(chosen) && { way: end }) });
    CRAFTPANEL.refresh();
  }

  function pressUse(key) {
    const { hero } = world, id = itemKind(key), { makes } = CRAFTS[id], made = madeBy(id);
    used = key;
    if (makes.food) send({ do: "eat", id: made });
    else if (makes.look) send({ do: "wear", id: made });
    else if (isHeld(hero, key)) send({ do: "hold", id: null });
    else if (send({ do: "hold", id: key })) {
      waiting.delete(keyOf({ do: "hold", id: key }));
      parts.root.dispatchEvent(new CustomEvent("craftclose", { bubbles: true }));
    }
    redraw();
  }
  const redraw = () => ((parts.root.getClientRects().length ? CRAFTPANEL.refresh() : CRAFTPANEL.shelf(), BAGPANEL.refresh()));
  const useWord = (hero, id) => (isBusy(id) ? "Wait..." : CRAFTS[id].makes.food ? "Eat" : CRAFTS[id].makes.look ? (isWorn(hero, id) ? "Take off" : "Wear") : isHeld(hero, id) ? "Put away" : "Place");

  const knownOf = (hero) => Object.keys(CRAFTS).map((id) => Number(RECIPES.knows(hero, id))).join("");

  function choose(id) {
    if (id === chosen) return;
    chosen = id;
    const { name, text, cost, near } = CRAFTS[id];
    draw(parts.portrait, id, 96);
    write(parts.name, name);
    write(parts.text, text);
    parts.needs = Object.entries(cost).map(([item, count]) => {
      const fill = make("i", ""), amount = make("b", ""), slot = button("craft-slot", () => {
        pop(RECIPES.slot(world.hero, item));
      });
      put(slot, goodsIcon(item, 28), make("span", "craft-slot-name", goodsWords(item)), put(make("span", "craft-bar"), fill), amount);
      return { item, count, fill, amount, row: put(make("li", "craft-need"), slot) };
    });
    parts.beside = near ? { near, state: make("span", "craft-chip"), row: put(make("li", "craft-need craft-beside"), picture(near, 24), CRAFTS[near].name) } : null;
    if (parts.beside) parts.beside.row.append(parts.beside.state);
    parts.list.replaceChildren(...parts.needs.map(({ row }) => row), ...(parts.beside ? [parts.beside.row] : []));
    seen = "";
    if (parts.tiles.size) CRAFTPANEL.refresh();
  }

  function tileFor(id) {
    const tile = button("craft-tile", () => choose(id));
    tile.addEventListener("focus", () => choose(id));
    const badge = put(make("span", "craft-badge"), sign("tick")), price = make("span", "craft-price");
    const amounts = Object.entries(CRAFTS[id].cost).map(([item, count]) => ({ item, count, node: put(price, put(Object.assign(make("span", "craft-cost"), { title: goodsWords(item) }), goodsIcon(item, 20), String(count))).lastChild }));
    parts.tiles.set(id, { tile, amounts });
    return put(tile, picture(id, 60), badge, make("span", "craft-name", CRAFTS[id].name), price);
  }

  function layOut({ hero }) {
    const before = chosen, known = (ids) => ids.filter((id) => RECIPES.knows(hero, id));
    const groups = [
      { title: "Workshops", ids: known(Object.keys(WORKSHOPS)) },
      ...Object.entries(WORKSHOPS).map(([kind, ids]) => ({ title: `${CRAFTS[kind].name} recipes`, ids: known(ids) })),
    ];
    parts.known = knownOf(hero);
    parts.tiles = new Map();
    parts.groups = groups.filter((group) => group.ids.length).map((group) => {
      const grid = put(make("div", "craft-grid"), ...group.ids.map(tileFor));
      return { ...group, node: put(make("section", "craft-group"), put(make("div", "craft-row"), make("h3", "", group.title)), grid) };
    });
    parts.recipes.replaceChildren(...parts.groups.map(({ node }) => node));
    chosen = "";
    const first = [before, BAGPANEL.pinned, ...parts.tiles.keys()].find((id) => parts.tiles.has(id));
    choose(first);
    const sheet = parts.root.closest("section");
    if (!sheet?.contains(document.activeElement)) parts.tiles.get(chosen).tile.focus({ preventScroll: true });
  }

  function drawChip(node, isMet, text) {
    if (node.dataset.now === `${isMet}${text}`) return;
    node.dataset.now = `${isMet}${text}`;
    node.classList.toggle("is-met", isMet);
    node.replaceChildren(sign(isMet ? "tick" : "cross"), text);
  }

  function drawGoods({ hero, isHome }) {
    for (const [goods, box] of [[hero.pack, parts.carried], [hero.stores, parts.stored]]) {
      const keys = goodsKeys(goods).sort((a, b) => GOODS.indexOf(a) - GOODS.indexOf(b));
      box.list.replaceChildren(...keys.map((item) => put(make("li", "craft-good"), iconFor(item, 24), make("b", "", String(countOf(goods, item))), make("span", "", goodsWords(item)))));
      if (!keys.length) box.list.replaceChildren(make("li", "craft-good is-none", "Nothing"));
    }
    parts.stored.box.classList.toggle("is-away", !isHome);
    write(parts.stored.state, isHome ? "I can use these here" : "Only while I'm at home");
  }

  function drawTiles({ hero, checks, has }) {
    for (const [id, { tile, amounts }] of parts.tiles) {
      const { ok, why } = checks[id], isMine = isOwned(hero, id);
      tile.tabIndex = id === chosen || (!parts.tiles.has(chosen) && id === parts.tiles.keys().next().value) ? 0 : -1;
      mark(tile, "aria-current", id === chosen);
      for (const { item, count, node } of amounts) node.classList.toggle("is-met", has(item) >= count);
      tile.classList.toggle("is-ready", ok);
      tile.classList.toggle("is-mine", isMine);
      mark(tile, "aria-label", `${CRAFTS[id].name}. ${isMine ? "I have this" : ok ? "Ready to make" : why}. Costs ${amounts.map(({ item, count }) => `${count} ${goodsWords(item)}`).join(" and ")}`);
    }
  }

  function hintFor({ hero, isHome, checks, has }) {
    const { cost } = CRAFTS[chosen], { ok, lacks = {} } = checks[chosen], isShort = Object.values(lacks).some((count) => count > 0);
    if (ok || isOwned(hero, chosen) || hero.down || !isShort || isHome) return "";
    return Object.entries(cost).every(([item, count]) => heldFor([hero.pack, hero.stores], item) >= count) ? "Home has enough for this." : "";
  }

  function drawDetail(view) {
    const { hero, checks, has, beside } = view, { ok, lacks = {} } = checks[chosen], isMine = isOwned(hero, chosen), isMaking = waiting.has(keyOf({ do: "make", id: chosen })), count = itemCount(hero.kit, chosen);
    for (const { item, count: need, fill, amount, row } of parts.needs) {
      const got = has(item);
      row.classList.toggle("is-met", got >= need);
      fill.style.width = `${Math.min(1, got / need) * 100}%`;
      write(amount, `${got} / ${need}`);
      mark(amount, "aria-label", `${got} of ${need}`);
    }
    if (parts.beside) {
      const isNear = beside[parts.beside.near];
      parts.beside.row.hidden = Object.keys(lacks).length > 0;
      parts.beside.row.classList.toggle("is-met", isNear);
      drawChip(parts.beside.state, isNear, isNear ? "Here" : "None near");
    }
    drawEnds(hero);
    const canUse = isMine || count > 0;
    parts.use.classList.toggle("is-empty", !canUse);
    if (canUse) write(parts.use, useWord(hero, chosen));
    write(parts.pin, BAGPANEL.pinned === chosen ? "Unpin" : "Pin");
    write(parts.make, isMine ? "Made" : isMaking ? "Making..." : count ? "Make another" : "Make");
    parts.make.classList.toggle("is-ready", ok && !isMaking);
    mark(parts.make, "aria-disabled", !ok || isMaking);
  }

  function cheer(id) {
    if (isStill()) return;
    const pop = [{ transform: "scale(.7)" }, { transform: "scale(1.18) rotate(-3deg)", offset: 0.45 }, { transform: "none" }];
    if (id !== chosen) return;
    parts.portrait.animate(pop, { duration: 480, easing: "ease-out" });
    for (let i = 0; i < 12; i++) {
      const bit = put(parts.stage, make("i", `craft-bit is-${i % 3}`)).lastChild, turn = (i / 12) * Math.PI * 2, far = 52 + (i % 2) * 16;
      const at = (share, size) => `translate(${Math.cos(turn) * far * share}px, ${Math.sin(turn) * far * share}px) scale(${size})`;
      bit.animate([{ transform: at(0.3, 0.4), opacity: 1 }, { transform: at(0.9, 1), opacity: 1, offset: 0.55 }, { transform: at(1.1, 0), opacity: 0 }], { duration: 650, easing: "ease-out" }).finished.then(() => bit.remove(), () => bit.remove());
    }
  }

  function aboveOrBelow(from, way) {
    const box = from.getBoundingClientRect(), middle = box.left + box.width / 2;
    const others = [...parts.recipes.querySelectorAll("button")].filter((node) => node !== from && !node.hidden)
      .map((node) => ({ node, at: node.getBoundingClientRect() })).filter(({ at }) => (way > 0 ? at.top >= box.bottom - 4 : at.bottom <= box.top + 4));
    const edge = way > 0 ? Math.min(...others.map(({ at }) => at.top)) : Math.max(...others.map(({ at }) => at.bottom));
    const row = others.filter(({ at }) => Math.abs((way > 0 ? at.top : at.bottom) - edge) < 12);
    return row.sort((a, b) => Math.abs(a.at.left + a.at.width / 2 - middle) - Math.abs(b.at.left + b.at.width / 2 - middle))[0]?.node;
  }

  function moveFocus(event) {
    const from = event.target.closest?.("button"), way = { ArrowDown: 1, ArrowRight: 1, ArrowUp: -1, ArrowLeft: -1 }[event.key];
    if (!from) return;
    if (event.key === "Enter") {
      const isTile = parts.recipes.contains(from);
      if (isTile || event.repeat) event.preventDefault();
      if (isTile && !event.repeat) parts.make.focus({ preventScroll: true });
      return;
    }
    if (!way) return;
    event.preventDefault();
    const isAcross = /Left|Right/.test(event.key), tile = parts.tiles.get(chosen)?.tile ?? parts.recipes.querySelector("button");
    let to = null;
    if (from === parts.make) to = way < 0 ? tile : null;
    else if (!isAcross) to = aboveOrBelow(from, way);
    else {
      const all = [...parts.recipes.querySelectorAll("button")].filter((node) => !node.hidden);
      to = all[all.indexOf(from) + way];
    }
    to?.focus();
  }

  function goodsBox(title, icon) {
    const list = make("ul", ""), state = make("span", "craft-when");
    return { list, state, box: put(make("section", "craft-goods"), put(make("h3", ""), sign(icon), title), state, list) };
  }

  function build() {
    Object.assign(parts, {
      root: make("div", "craft"), carried: goodsBox("Carrying", "bag"), stored: goodsBox("My storage", "home"),
      mine: make("section", "craft-mine"), take: button("craft-take", () => {
        const { nearest } = look();
        if (nearest) parts.taking = CRAFTS[recipeFor(nearest)].name;
        send({ do: "take" });
        CRAFTPANEL.refresh();
      }), empty: make("p", "craft-empty", "What I make waits here until I use it."), shelf: make("div", "craft-shelf"),
      recipes: make("div", "craft-recipes"), detail: make("section", "craft-detail"), stage: make("div", "craft-stage"), portrait: make("canvas", "craft-picture"),
      name: make("h3", "craft-chosen"), text: make("p", "craft-text"), list: make("ul", "craft-needs"), make: button("craft-make", pressMake), use: button("craft-next", () => pressUse(chosen)),
      items: new Map(), tiles: new Map(), groups: [], needs: [], beside: null, shelfIds: "", cheer: "", isOpen: false,
    });
    parts.carried.state.remove();
    parts.detail.setAttribute("aria-label", "Chosen recipe");
    parts.root.addEventListener("keydown", moveFocus);
    parts.pin = button("craft-pin", () => { BAGPANEL.toggle(chosen); seen = ""; CRAFTPANEL.refresh(); });
    parts.endButtons = Object.fromEntries(["low", "high"].map((side) => [side, button("craft-end", () => { end = side; CRAFTPANEL.refresh(); })]));
    parts.ends = put(make("div", "craft-ends"), make("span", "", "Give it"), parts.endButtons.low, parts.endButtons.high);
    parts.actions = put(make("div", "craft-actions"), parts.make, parts.use, parts.pin);
    put(parts.detail, put(parts.stage, parts.portrait), put(make("div", "craft-about"), parts.name, parts.text), parts.list, parts.ends, parts.actions);
    return put(parts.root, put(make("div", "craft-stock"), parts.carried.box, parts.stored.box), put(make("div", "craft-body"), parts.recipes, parts.detail));
  }

  return {
    mount(element, nextWorld, nextAct) {
      [world, act, seen, chosen, wasHidden, waiting, recent] = [nextWorld, nextAct, "", "", true, new Map(), []];
      bounds.clear();
      parts.watcher?.disconnect();
      element.replaceChildren(build());
      parts.watcher = new ResizeObserver(([{ contentRect }]) => { if (!contentRect.width) wasHidden = true; });
      parts.watcher.observe(parts.root);
      CRAFTPANEL.refresh();
      wasHidden = true;
    },

    shelf() {
      if (world) hearBack(world.hero);
    },
    picture,
    pop,
    use: (id) => pressUse(id),
    word: (key) => (!world ? "" : isHeld(world.hero, key) ? "Put away" : key.includes("@") ? "Place" : useWord(world.hero, key)),
    nearest: () => (world && recipeFor(CRAFTING.nearby(world, world.hero)?.kind)) || null,
    nearGift: () => (world && GIFTS[giftNear(world, world.hero)?.kind]?.name) || "",
    store(id) {
      send({ do: "store", id });
      redraw();
    },
    takeOut(id) {
      send({ do: "takeOut", id });
      redraw();
    },
    channel(what) {
      send({ do: what });
      redraw();
    },
    take() {
      send({ do: "take" });
      redraw();
    },
    repeat() {
      const id = world && bagRepeat(used, world.hero.kit);
      if (id && !isHeld(world.hero, id)) pressUse(id);
    },

    refresh() {
      if (!world) return;
      const isOpening = wasHidden;
      wasHidden = false;
      if (isOpening) [seen, parts.isOpen, chosen] = ["", false, ""];
      hearBack(world.hero);
      const view = look(), { hero, checks, isHome, beside, nearest } = view;
      if (isOpening || knownOf(hero) !== parts.known) layOut(view);
      const now = JSON.stringify([checks, hero.kit, hero.looks, hero.holding, hero.pack, isHome, beside, nearest, hero.stores, [...waiting.keys()], chosen, end]);
      if (now !== seen) {
        seen = now;
        drawGoods(view);
        drawTiles(view);
        drawDetail(view);
      }
      parts.isOpen = true;
      if (parts.cheer) cheer(parts.cheer);
      parts.cheer = "";
    },
  };
})();
