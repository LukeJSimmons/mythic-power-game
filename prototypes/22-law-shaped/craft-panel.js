const CRAFTPANEL = (() => {
  const PATIENCE = 5000, GOODS = CRAFT_GOODS, FRAME = 240, FOOT = { x: 120, y: 160 }, GLOW = 1.5;
  const SVG = {
    bag: "M8 8V6a4 4 0 0 1 8 0v2h3l1.500 13h-17L5 8zM10 8h4V6a2 2 0 0 0-4 0z",
    home: "M12 3l10 9h-3v9h-5v-6h-4v6H5v-9H2z",
    tick: "M9.500 19L3 12.500l2.500-2.500 4 4L18.500 5 21 7.500z",
    cross: "M6 3.500l6 6 6-6L20.500 6l-6 6 6 6-2.500 2.500-6-6-6 6L3.500 18l6-6-6-6z",
    all: "M4 4h7v7H4zM13 4h7v7h-7zM4 13h7v7H4zM13 13h7v7h-7z",
    ready: "M13 3l8 8-3 3-2.500-2.500L7 20l-3-3 8.500-8.500L10 6z",
    near: "M12 8.500a3.500 3.500 0 1 0 0 7 3.500 3.500 0 0 0 0-7zM10.500 1h3v4h-3zM10.500 19h3v4h-3zM1 10.500h4v3H1zM19 10.500h4v3h-4z",
    pinned: "M7 3h10v2l-2 1v5l4 3v2h-6v6l-1 1-1-1v-6H5v-2l4-3V6L7 5z",
    next: "M8 4l9 8-9 8-2.500-2.500L12 12 5.500 6.500z",
  };
  const FILTERS = { ready: "Craftable now", near: "Workshop nearby", pinned: "Pinned" };
  const FOODS = {
    grilledFish: { turn: -0.35, shapes: [["M-6 33h76v4H-6z", "#86614F"], ["M44 35l17-14v28z", "#A8683A"], ["M6 35c9-19 33-19 44 0-11 19-35 19-44 0z", "#C98B4E"], ["M12 40c8 11 24 11 33 0-9 4-24 4-33 0z", "#E8BE6A"], ["M22 26l5 14M30 24l5 16M38 26l4 12", "#6B4A3C", 3], ["M13 31h4v4h-4z", "#5A3E32"]] },
    stew: { shapes: [["M22 18c-5-5 5-8 0-14M34 18c-5-5 5-8 0-14M46 18c-5-5 5-8 0-14", "#D0C3B2", 3], ["M6 31h52c0 16-10 25-26 25S6 47 6 31z", "#C9785A"], ["M6 31a26 9 0 1 0 52 0 26 9 0 1 0-52 0z", "#DB9273"], ["M11 31a21 6.500 0 1 0 42 0 21 6.500 0 1 0-42 0z", "#E8BE6A"], ["M18 29h9v5h-9zM38 31h8v4h-8z", "#B4623F"], ["M30 27h7v4h-7zM28 33h5v3h-5z", "#7C8A52"]] },
    trailBread: { shapes: [["M5 43c-4-17 9-27 27-27s31 10 27 27c-1 6-5 8-10 8H15c-5 0-9-2-10-8z", "#B9793F"], ["M10 37c1-11 10-17 22-17s21 6 22 17c-7-7-37-7-44 0z", "#D9A05C"], ["M20 36l6-13M31 35l5-13M42 36l4-11", "#F3D592", 4]] },
  };
  const dish = (base, d, colour, width) => ({ ...FOODS[base], shapes: [...FOODS[base].shapes, [d, colour, width]] });
  Object.assign(FOODS, {
    fishSkewers: dish("grilledFish", "M2 20h60M2 52h60", "#86614F", 4),
    fishFry: dish("grilledFish", "M22 72c-6-10 6-14 2-20 14 8 14 14 8 20zM40 72c-6-8 4-10 2-16 10 6 10 12 6 16z", "#C9663F"),
    baitFish: dish("grilledFish", "M30 2v20c0 8-12 8-12 0", "#5B6470", 4),
    chum: dish("grilledFish", "M6 8h6v6H6zM24 2h7v7h-7zM46 10h6v6h-6zM14 62h6v6h-6zM40 64h7v7h-7z", "#A8683A"),
    cauldron: dish("stew", "M2 30c0-22 60-22 60 0", "#5A3E32", 4),
    feast: dish("stew", "M2 30c0-22 60-22 60 0M14 60h36M22 68h20", "#B4623F", 4),
    richStew: dish("stew", "M22 24h20v10H22z", "#B5483A"),
    heartyStew: dish("stew", "M32 40l-10-10c-4-8 6-12 10-4 4-8 14-4 10 4z", "#B5483A"),
    loaf: dish("trailBread", "M4 52h56v8H4z", "#86614F"),
    journeyBread: dish("trailBread", "M50 6l4 10 10 2-8 6 2 11-8-6-9 6 3-11-8-6 10-2z", "#FFF8EA"),
    crumbs: dish("trailBread", "M4 58h6v6H4zM18 62h6v6h-6zM34 58h6v6h-6zM50 62h6v6h-6z", "#D9A05C"),
    crumbRoad: dish("trailBread", "M2 66c18-12 40 8 60-6", "#D9A05C", 6),
  });
  const wrapped = [["M10 26h44v30H10z", "#C98B4E"], ["M10 26l22 14 22-14z", "#E8BE6A"]];
  const meal = (d, colour) => ({ shapes: [...wrapped, [d, colour, 4]] });
  Object.assign(FOODS, {
    trailMeal: { shapes: wrapped }, packMeal: meal("M18 18h10M36 18h10", "#5A3E32"), caravanMeal: meal("M12 18h8M28 18h8M44 18h8M12 64h40", "#5A3E32"),
    scentMeal: meal("M22 20c-5-5 5-8 0-14M40 20c-5-5 5-8 0-14", "#A9B07A"), banquetBait: meal("M20 20c-5-5 5-8 0-14M32 20c-5-5 5-8 0-14M44 20c-5-5 5-8 0-14", "#7C8A52"),
  });
  const GEAR = { ridgeBoots: { shapes: [["M16 14h20v24l18 8v10H16z", "#86614F"], ["M16 50h38v8H16z", "#A79683"], ["M20 58l4 7 4-7zM34 58l4 7 4-7zM46 58l4 7 4-7z", "#5A3E32"]] }, seamLantern: { shapes: [["M24 14h16v6H24z", "#5A3E32"], ["M18 22h28v34H18z", "#86B3AA"], ["M26 30h12v20H26z", "#F3D592"], ["M40 22h6v24c0 6-6 6-6 0z", "#FFF8EA"]] } };
  const marked = (gear, d, colour) => ({ shapes: [...GEAR[gear].shapes, [d, colour]] });
  Object.assign(GEAR, {
    anchorBoots: marked("ridgeBoots", "M40 12h6v6h6v6h-6v12l8-5v8l-11 8-11-8v-8l8 5V24h-6v-6h6z", "#5B6470"),
    mountainBoots: marked("ridgeBoots", "M28 34l14-26 6 10 4-6 10 22z", "#8A8578"),
    windBoots: marked("ridgeBoots", "M38 12h20v5H38zM42 22h22v5H42zM38 32h16v5H38z", "#86B3AA"),
    skyBoots: marked("ridgeBoots", "M38 32c4-20 14-26 26-24-4 4-4 8-8 8 2 4-2 8-6 8 0 4-6 8-12 8z", "#F3EDE0"),
    flare: marked("seamLantern", "M50 2l4 10 10 4-10 4-4 10-4-10-10-4 10-4z", "#E8BE6A"),
    flareBundle: marked("seamLantern", "M12 4l3 7 7 3-7 3-3 7-3-7-7-3 7-3zM52 4l3 7 7 3-7 3-3 7-3-7-7-3 7-3zM52 40l3 7 7 3-7 3-3 7-3-7-7-3 7-3z", "#E8BE6A"),
    hoodedLantern: marked("seamLantern", "M10 28l22-24 22 24-10-4H20z", "#6B4A3C"),
    fedLantern: marked("seamLantern", "M32 2c10 10 10 16 0 20-10-4-10-10 0-20z", "#C9663F"),
  });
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
  let end = "plain", old = "", isPicking = false;
  let world = null, act = null, seen = "", popup = null, pressed = null, chosen = "", wasHidden = true, waiting = new Map(), recent = [], used = null;
  let only = "all", filters = { ready: false, near: false, pinned: false };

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
  const isBusy = (id) => [...waiting.keys()].some((key) => ["eat", "wear"].some((does) => itemKind(key) === keyOf({ do: does, id: madeBy(id) })));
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
    carry: () => "",
    throw: () => "",
    lay: () => "The channel runs.",
    lift: () => "Picked up.",
    rig: () => "The hoist is up.",
    mount: () => "The vane is up.",
    glow: () => "The garden wakes.",
    settle: () => "It follows me.",
  };
  const LANDED = {
    make: (hero, before, id) => (CRAFTS[id].makes.goods ? goodsHeld(hero, CRAFTS[id].makes.goods) > goodsHeld(before, CRAFTS[id].makes.goods) : isOwned(hero, id) || itemCount(hero.kit, id) > itemCount(before.kit, id)),
    eat: (hero, before, id) => itemCount(hero.kit, id) < itemCount(before.kit, id),
    wear: (hero, before, id) => hero.looks?.[CRAFTS[id].makes.slot] !== before.looks?.[CRAFTS[id].makes.slot],
    take: (hero, before) => Object.keys(hero.kit ?? {}).some((id) => countOf(hero.kit, id) > countOf(before.kit, id)),
    hold: () => true,
    carry: (hero, before) => (hero.carried ?? null) !== before.carried || Object.keys(hero.kit ?? {}).join() !== Object.keys(before.kit).join(),
    throw: (hero, before) => (hero.threwAt ?? null) !== before.threwAt,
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
    const recipe = id && recipeFor(itemKind(id));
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
    const before = { kit: { ...hero.kit }, looks: { ...hero.looks }, pack: { ...hero.pack }, stores: { ...hero.stores }, gifts: giftsHeld(hero), carried: hero.carried ?? null, threwAt: hero.threwAt ?? null }, marks = new Set(world.marks), answer = act(action);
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
  const oldKeys = (hero, id) => craftBases(craftStock(hero), CRAFTS[id].from);

  const lawIcon = ({ law, end }) => {
    const icon = iconFor("", 16);
    icon.setAttribute("viewBox", "8 4 64 54");
    icon.setAttribute("class", "craft-law-icon");
    icon.setAttribute("fill", "currentColor");
    icon.dataset.law = law;
    icon.innerHTML = ITEM_ICONS[law][end];
    return icon;
  };

  const makerWords = (hero, { maker }) => {
    if (maker === (hero.seller ?? 0)) return "mine";
    const name = world.players.find((one) => one.seller === maker)?.name;
    return name ? `${name}'s` : "a friend's";
  };

  function oldRow(hero, key, count, press, verb) {
    const laws = itemLaws(itemMake(key)), owners = [...new Set(laws.map((law) => makerWords(hero, law)))].join(" + ");
    const node = button("craft-end craft-old", press);
    put(node, picture(itemKind(key), 28),
      put(make("span", "craft-old-words"), put(make("b", "craft-law"), ...laws.map(lawIcon), make("span", "", itemWords(itemMake(key), ", ") || "plain")), make("small", "", owners)),
      make("span", "craft-old-count", String(count)));
    node.dataset.side = laws.length === 1 ? laws[0].end : "plain";
    if (laws.length) node.dataset.law = laws[0].law;
    node.setAttribute("aria-label", `${verb} ${itemName(key)}, ${owners}`);
    return node;
  }

  function drawOlds(hero) {
    const from = CRAFTS[chosen].from, stock = craftStock(hero);
    const keys = from && RECIPES.knows(hero, chosen) ? oldKeys(hero, chosen) : [];
    if (!keys.includes(old)) old = keys[0] ?? "";
    const isPlain = !keys.length && Boolean(from && itemHeld(stock, from) && itemTakesLaw(from) && hero.power?.lawId && RECIPES.knows(hero, chosen));
    parts.olds.hidden = !keys.length;
    parts.needLaw.hidden = !isPlain;
    if (isPlain) write(parts.needLaw, `Make the ${CRAFTS[from].name.toLowerCase()} with a law for this to work.`);
    const now = JSON.stringify([chosen, keys.map((key) => [key, craftCount(stock, key)]), old, isPicking]);
    if (parts.olds.dataset.now === now) return;
    parts.olds.dataset.now = now;
    if (!keys.length) return parts.olds.replaceChildren();
    const slot = oldRow(hero, old, craftCount(stock, old), () => { [isPicking, seen] = [keys.length > 1 && !isPicking, ""]; CRAFTPANEL.refresh(); }, "Build on");
    slot.classList.add("craft-pick");
    slot.setAttribute("aria-expanded", String(isPicking));
    slot.setAttribute("aria-disabled", String(keys.length < 2));
    const list = make("div", "craft-picks");
    list.popover = "manual";
    list.append(...keys.map((key) => {
      const node = oldRow(hero, key, craftCount(stock, key), () => { [old, isPicking, seen] = [key, false, ""]; CRAFTPANEL.refresh(); }, "Build on");
      node.setAttribute("aria-pressed", String(old === key));
      return node;
    }));
    parts.olds.replaceChildren(slot, list);
    if (isPicking) floatPicks(slot, list);
  }

  function floatPicks(slot, list) {
    list.showPopover();
    placePicks(slot, list);
  }

  function placePicks(slot, list) {
    const { left, top, bottom, width } = slot.getBoundingClientRect(), gap = 4, edge = 8;
    const below = innerHeight - bottom - gap - edge, above = top - gap - edge;
    const isUp = below < list.scrollHeight && above > below;
    const wide = Math.min(Math.max(width, 320), innerWidth - edge * 2);
    Object.assign(list.style, {
      width: `${wide}px`, left: `${Math.min(left, innerWidth - wide - edge)}px`, maxHeight: `${isUp ? above : below}px`,
      top: isUp ? "auto" : `${bottom + gap}px`, bottom: isUp ? `${innerHeight - top + gap}px` : "auto",
    });
  }

  function dropPicks() {
    if (!isPicking) return;
    [isPicking, seen] = [false, ""];
    parts.olds.querySelector(".craft-picks")?.hidePopover();
    parts.olds.querySelector(".craft-pick")?.setAttribute("aria-expanded", "false");
    delete parts.olds.dataset.now;
  }

  const dropOutside = ({ target }) => { if (isPicking && !parts.olds.contains(target)) dropPicks(); };

  function drawEnds(hero) {
    const from = CRAFTS[chosen].from, law = itemTakesLaw(chosen) && (!from || old) && RECIPES.knows(hero, chosen) && hero.power?.law;
    parts.ends.hidden = !law || Boolean(from && itemLaws(itemMake(old)).length > 1);
    parts.result.hidden = !law || !from;
    if (!law) return;
    const joined = (side) => (from ? itemJoin(itemMake(old), side, hero) : {});
    if (joined(end).why) end = "plain";
    for (const [side, node] of Object.entries(parts.endButtons)) {
      const { why } = joined(side);
      const words = law[side] ?? (from ? "as is" : side);
      if (node.dataset.words !== words) {
        node.dataset.words = words;
        if (law[side]) node.dataset.law = hero.power.lawId;
        node.replaceChildren(...(law[side] ? [lawIcon({ law: hero.power.lawId, end: side })] : []), words);
      }
      node.title = why ?? "";
      mark(node, "aria-disabled", Boolean(why));
      mark(node, "aria-pressed", end === side);
      node.classList.toggle("is-met", end === side);
    }
    if (!from) return;
    const refusal = joined("high").why ?? joined("low").why;
    write(parts.result, `Makes ${itemName(itemKey(chosen, joined(end).make))}${refusal ? `. ${refusal}.` : ""}`);
  }

  function resultKey(hero) {
    if (CRAFTS[chosen].from) return itemKey(chosen, itemTakesLaw(chosen) ? itemJoin(itemMake(old), end, hero).make : itemMake(old));
    const hasLaw = itemTakesLaw(chosen) && hero.power?.lawId && end !== "plain";
    return itemKey(chosen, hasLaw ? `${hero.power.lawId}:${end}:${hero.seller ?? 0}` : "");
  }

  function pressMake() {
    const { ok, why } = CRAFTING.check(world, world.hero, chosen);
    if (!ok) pop(hintFor(look()) || why);
    else send({ do: "make", id: chosen, ...(CRAFTS[chosen].from && { of: old }), ...(itemTakesLaw(chosen) && { way: end }) });
    CRAFTPANEL.refresh();
  }

  function pressUse(key) {
    const { hero } = world, id = itemKind(key), { makes } = CRAFTS[id], made = madeBy(id);
    used = key;
    if (makes.food) send({ do: "eat", id: key });
    else if (makes.look) send({ do: "wear", id: made });
    else if (isHeld(hero, key)) send({ do: "hold", id: null });
    else if (send({ do: "hold", id: key })) {
      waiting.delete(keyOf({ do: "hold", id: key }));
      parts.root.dispatchEvent(new CustomEvent("craftclose", { bubbles: true }));
    }
    redraw();
  }
  const redraw = () => ((parts.root.getClientRects().length ? CRAFTPANEL.refresh() : CRAFTPANEL.shelf(), BAGPANEL.refresh()));
  const useWord = (hero, key) => {
    const id = itemKind(key);
    return isBusy(id) ? "Wait..." : CRAFTS[id].makes.food ? "Eat" : CRAFTS[id].makes.look ? (isWorn(hero, id) ? "Take off" : "Wear") : isHeld(hero, key) ? "Put away" : "Place";
  };

  const knownOf = (hero) => Object.keys(CRAFTS).map((id) => Number(RECIPES.knows(hero, id))).join("");

  function choose(id) {
    if (id !== chosen) [end, isPicking] = ["plain", false];
    if (id === chosen) return;
    chosen = id;
    const { name, text, cost, near, from } = CRAFTS[id];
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
    parts.base = null;
    if (from) {
      const fill = make("i", ""), amount = make("b", ""), slot = make("span", "craft-slot");
      put(slot, picture(from, 28), make("span", "craft-slot-name", CRAFTS[from].name), put(make("span", "craft-bar"), fill), amount);
      parts.base = { from, fill, amount, row: put(make("li", "craft-need craft-base"), slot, parts.olds, parts.needLaw) };
    }
    parts.list.replaceChildren(...parts.needs.map(({ row }) => row), ...(parts.base ? [parts.base.row] : []), ...(parts.beside ? [parts.beside.row] : []));
    seen = "";
    if (parts.tiles.size) CRAFTPANEL.refresh();
  }

  function tileFor(id) {
    const tile = button("craft-tile", () => choose(id));
    tile.addEventListener("focus", () => choose(id));
    tile.title = CRAFTS[id].name;
    parts.tiles.set(id, { tile });
    return put(tile, picture(id, 44), put(make("span", "craft-badge"), sign("tick")), put(make("span", "craft-pinned"), sign("pinned")));
  }

  const iconButton = (name, label, press, ...children) => {
    const node = put(button(name, press), ...children);
    node.title = label;
    node.setAttribute("aria-label", label);
    return node;
  };

  const shownTiles = () => [...parts.tiles].filter(([, { tile }]) => tile.getClientRects().length && !tile.classList.contains("is-out")).map(([id]) => id);

  function chooseShown() {
    const shown = shownTiles();
    if (shown.length && !shown.includes(chosen)) choose(shown[0]);
  }

  function show(change) {
    change();
    CRAFTPANEL.refresh();
    chooseShown();
  }

  function familyRow({ base, paths }) {
    const paired = (id) => (id ? [put(make("span", "craft-step"), sign("next")), tileFor(id)] : [make("span", "craft-step"), make("span", "craft-gap")]);
    return put(make("div", "craft-family"), base ? tileFor(base) : make("span", "craft-gap"), put(make("div", "craft-paths"), ...paths.map((path) => put(make("div", "craft-path"), ...path.flatMap(paired)))));
  }

  function shelfFor({ kind, builds, rows, singles }) {
    const head = put(make("span", "craft-head-icon"), picture(kind, 32));
    head.title = CRAFTS[kind].name;
    const stations = put(make("div", "craft-grid craft-stations"), ...builds.map(tileFor));
    const families = rows.map(familyRow), grid = put(make("div", "craft-grid"), ...singles.map(tileFor));
    const node = put(make("section", "craft-group"), put(make("div", "craft-head"), head, make("span", "craft-rule")), stations, ...families, grid);
    node.setAttribute("aria-label", CRAFTS[kind].name);
    return { node, families };
  }

  function layOut({ hero }) {
    const before = chosen;
    parts.known = knownOf(hero);
    parts.tiles = new Map();
    parts.shelves = recipeShelves((id) => RECIPES.knows(hero, id));
    parts.groups = new Map(parts.shelves.map((shelf) => [shelf.kind, shelfFor(shelf)]));
    parts.recipes.replaceChildren(...[...parts.groups.values()].map(({ node }) => node), parts.none);
    const kinds = parts.shelves.filter(({ isKnown }) => isKnown).map(({ kind }) => kind);
    if (!kinds.includes(only)) only = "all";
    parts.views = new Map(["all", ...kinds].map((kind) => [kind, iconButton("craft-view", kind === "all" ? "All recipes" : CRAFTS[kind].name, () => show(() => (only = kind)), kind === "all" ? sign("all") : picture(kind, 30))]));
    parts.rail.replaceChildren(...parts.views.values());
    chosen = "";
    choose([before, BAGPANEL.pinned, ...parts.tiles.keys()].find((id) => parts.tiles.has(id)));
    parts.wantsFocus = true;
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

  function drawTiles({ hero, checks, has, beside }) {
    const near = (id) => !CRAFTS[id].near || Boolean(beside[CRAFTS[id].near]);
    const matches = (id) => recipePasses(filters, { ready: Boolean(checks[id]?.ok), near: near(id), pinned: BAGPANEL.pinned === id });
    for (const [id, { tile }] of parts.tiles) {
      const { ok, why, lacks } = checks[id], isMine = isOwned(hero, id), { cost, from, name } = CRAFTS[id];
      const isShort = !isMine && (Object.keys(lacks).length > 0 || Boolean(from && !itemHeld(craftStock(hero), from)));
      mark(tile, "aria-current", id === chosen);
      tile.classList.toggle("is-ready", ok);
      tile.classList.toggle("is-short", isShort);
      tile.classList.toggle("is-far", !near(id));
      tile.classList.toggle("is-mine", isMine);
      tile.classList.toggle("is-pinned", BAGPANEL.pinned === id);
      tile.classList.toggle("is-out", !matches(id));
      mark(tile, "aria-label", `${name}. ${isMine ? "I have this" : ok ? "Ready to make" : why}. Costs ${Object.entries(cost).map(([item, count]) => `${count} ${goodsWords(item)}`).join(" and ")}${from ? ` and my ${CRAFTS[from].name.toLowerCase()}` : ""}`);
    }
    const sieve = recipeSieve(parts.shelves, only, matches);
    for (const { kind, isShown, builds, rows, singles } of sieve) {
      const { node, families } = parts.groups.get(kind), shelf = parts.shelves.find((one) => one.kind === kind);
      node.hidden = !isShown;
      families.forEach((family, i) => (family.hidden = !rows[i]));
      for (const id of [...shelf.builds, ...shelf.singles]) parts.tiles.get(id).tile.hidden = ![...builds, ...singles].includes(id);
    }
    parts.none.hidden = sieve.some(({ isShown }) => isShown);
    for (const [kind, node] of parts.views) mark(node, "aria-pressed", only === kind);
    for (const [name, node] of Object.entries(parts.filters)) mark(node, "aria-pressed", filters[name]);
    const shown = shownTiles(), current = shown.includes(chosen) ? chosen : shown[0];
    for (const [id, { tile }] of parts.tiles) tile.tabIndex = id === current ? 0 : -1;
  }

  function hintFor({ hero, isHome, checks, has }) {
    const { cost } = CRAFTS[chosen], { ok, lacks = {} } = checks[chosen], isShort = Object.values(lacks).some((count) => count > 0);
    if (ok || isOwned(hero, chosen) || hero.down || !isShort || isHome) return "";
    return Object.entries(cost).every(([item, count]) => heldFor([hero.pack, hero.stores], item) >= count) ? "Home has enough for this." : "";
  }

  function drawDetail(view) {
    const { hero, checks, has, beside } = view, { ok } = checks[chosen], isMine = isOwned(hero, chosen), isMaking = waiting.has(keyOf({ do: "make", id: chosen }));
    for (const { item, count: need, fill, amount, row } of parts.needs) {
      const got = has(item);
      row.classList.toggle("is-met", got >= need);
      fill.style.width = `${Math.min(1, got / need) * 100}%`;
      write(amount, `${got} / ${need}`);
      mark(amount, "aria-label", `${got} of ${need}`);
    }
    if (parts.beside) {
      const isNear = beside[parts.beside.near];
      parts.beside.row.classList.toggle("is-met", isNear);
      drawChip(parts.beside.state, isNear, isNear ? "Here" : "None near");
    }
    if (parts.base) {
      const { from, row, fill, amount } = parts.base, stock = craftStock(hero), got = craftBases(stock, from).reduce((sum, key) => sum + craftCount(stock, key), 0);
      row.classList.toggle("is-met", got > 0);
      fill.style.width = `${Math.min(1, got) * 100}%`;
      write(amount, `${got} / 1`);
      mark(amount, "aria-label", `${got} of 1`);
    }
    drawOlds(hero);
    drawEnds(hero);
    const result = resultKey(hero), isOwnedResult = craftCount(hero.kit, result) > 0;
    const canUse = !CRAFTS[chosen].makes.gear && (isMine || isOwnedResult);
    parts.use.classList.toggle("is-empty", !canUse);
    if (canUse) write(parts.use, useWord(hero, result));
    write(parts.pin, BAGPANEL.pinned === chosen ? "Unpin" : "Pin");
    write(parts.make, isMine && !ok ? "Made" : isMaking ? "Making..." : isOwnedResult ? "Make another" : "Make");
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
    const others = [...parts.recipes.querySelectorAll("button")].filter((node) => node !== from && node.getClientRects().length)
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
    const isAcross = /Left|Right/.test(event.key), current = parts.tiles.get(chosen)?.tile;
    const all = [...parts.recipes.querySelectorAll("button")].filter((node) => node.getClientRects().length);
    const tile = all.includes(current) ? current : all[0];
    let to = null;
    if (from === parts.make) to = way < 0 ? tile : null;
    else if (parts.rail.contains(from)) to = isAcross ? way > 0 && tile : way > 0 ? from.nextElementSibling : from.previousElementSibling;
    else if (parts.bar.contains(from)) to = isAcross ? (way > 0 ? from.nextElementSibling : from.previousElementSibling) : way > 0 && tile;
    else if (!isAcross) to = aboveOrBelow(from, way) ?? (way < 0 && parts.recipes.contains(from) ? parts.bar.firstElementChild : null);
    else to = all[all.indexOf(from) + way] ?? (way < 0 && from === all[0] ? parts.views.get(only) : null);
    if (to) to.focus();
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
      name: make("h3", "craft-chosen"), text: make("p", "craft-text"), list: make("ul", "craft-needs"), make: button("craft-make", pressMake), use: button("craft-next", () => pressUse(resultKey(world.hero))),
      rail: make("nav", "craft-rail"), bar: make("div", "craft-filters"), none: make("p", "craft-none"),
      tiles: new Map(), views: new Map(), groups: new Map(), shelves: [], needs: [], beside: null, shelfIds: "", cheer: "", isOpen: false,
    });
    parts.carried.state.remove();
    parts.rail.setAttribute("aria-label", "Workshops");
    parts.filters = Object.fromEntries(Object.entries(FILTERS).map(([name, label]) => [name, iconButton("craft-filter", label, () => show(() => (filters[name] = !filters[name])), sign(name))]));
    parts.bar.append(...Object.values(parts.filters));
    for (const node of Object.values(parts.filters)) {
      node.dataset.tip = node.title;
      node.removeAttribute("title");
    }
    parts.none.append(sign("cross"), make("span", "craft-unseen", "No recipes match"));
    parts.detail.setAttribute("aria-label", "Chosen recipe");
    parts.root.addEventListener("keydown", moveFocus);
    parts.pin = button("craft-pin", () => { BAGPANEL.toggle(chosen); seen = ""; CRAFTPANEL.refresh(); });
    parts.endButtons = Object.fromEntries(["plain", "low", "high"].map((side) => [side, button("craft-end", () => { if (parts.endButtons[side].getAttribute("aria-disabled") !== "true") [end, seen] = [side, ""]; CRAFTPANEL.refresh(); })]));
    parts.ends = put(make("div", "craft-ends craft-ways"), parts.endButtons.plain, parts.endButtons.low, parts.endButtons.high);
    parts.needLaw = make("p", "craft-need-law");
    for (const [side, node] of Object.entries(parts.endButtons)) node.dataset.side = side;
    parts.olds = make("div", "craft-picker");
    parts.olds.addEventListener("keydown", (event) => {
      if (!isPicking || event.key !== "Escape") return;
      event.stopPropagation();
      dropPicks();
      parts.olds.querySelector(".craft-pick").focus();
    });
    parts.result = make("p", "craft-need-law");
    parts.actions = put(make("div", "craft-actions"), parts.make, parts.use, parts.pin);
    put(parts.detail, put(parts.stage, parts.portrait), put(make("div", "craft-about"), parts.name, parts.text), parts.list, parts.ends, parts.result, parts.actions);
    return put(parts.root, put(make("div", "craft-stock"), parts.carried.box, parts.stored.box), put(make("div", "craft-body"), parts.rail, put(make("div", "craft-main"), parts.bar, parts.recipes), parts.detail));
  }

  return {
    mount(element, nextWorld, nextAct) {
      [world, act, seen, chosen, wasHidden, waiting, recent] = [nextWorld, nextAct, "", "", true, new Map(), []];
      [only, filters] = ["all", { ready: false, near: false, pinned: false }];
      bounds.clear();
      for (const type of ["pointerdown", "wheel"]) document.addEventListener(type, dropOutside, { capture: true, passive: true });
      addEventListener("resize", dropPicks);
      parts.watcher?.disconnect();
      element.replaceChildren(build());
      parts.watcher = new ResizeObserver(([{ contentRect }]) => { if (!contentRect.width) { wasHidden = true; dropPicks(); } });
      parts.watcher.observe(parts.root);
      CRAFTPANEL.refresh();
      wasHidden = true;
    },

    shelf() {
      if (world) hearBack(world.hero);
    },
    picture,
    pop,
    placePicks,
    pickRow: (key, count, press) => oldRow(world.hero, key, count, press, "Choose"),
    use: (id) => pressUse(id),
    carryWord(key) {
      if (!world) return "";
      const kind = itemKind(key), root = itemRoot(kind);
      if (KEYS_GEAR.has(root)) return keysActive(world.hero, root) !== key ? "Use" : ["flare", "flareBundle"].includes(kind) ? "Throw" : "";
      if (CRAFT_MEALS[kind]?.thrown) return "Throw";
      return !BUILDING_CARRIED.has(kind) ? "" : world.hero.carried === key ? "Stow" : "Carry";
    },
    carry(key) {
      const isThrow = CRAFTPANEL.carryWord(key) === "Throw";
      send(isThrow ? { do: "throw", ...(CRAFT_MEALS[itemKind(key)] && { id: key }) } : { do: "carry", id: world.hero.carried === key ? null : key });
      redraw();
    },
    word: (key) => (!world ? "" : isHeld(world.hero, key) ? "Put away" : key.includes("@") && CRAFTS[itemKind(key)].makes.thing ? "Place" : useWord(world.hero, key)),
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
      const now = JSON.stringify([checks, hero.kit, hero.looks, hero.holding, hero.carried, hero.pack, isHome, beside, nearest, hero.stores, [...waiting.keys()], chosen, end, old, only, filters, BAGPANEL.pinned]);
      if (now !== seen) {
        seen = now;
        drawGoods(view);
        drawTiles(view);
        drawDetail(view);
      }
      parts.isOpen = true;
      if (isOpening || parts.wantsFocus) chooseShown();
      if (parts.wantsFocus && !parts.root.closest("section")?.contains(document.activeElement)) parts.tiles.get(chosen).tile.focus({ preventScroll: true });
      parts.wantsFocus = false;
      if (parts.cheer) cheer(parts.cheer);
      parts.cheer = "";
    },
  };
})();
