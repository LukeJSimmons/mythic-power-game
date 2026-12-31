const BAGPANEL = (() => {
  const KEPT = `one-valley-14-pinned${new URLSearchParams(location.search).get("player") ?? ""}`;
  const ORDER = `one-valley-14-order${new URLSearchParams(location.search).get("player") ?? ""}`;
  const STEPS = { ArrowLeft: -1, ArrowUp: -1, ArrowRight: 1, ArrowDown: 1 };
  const parts = {};
  const BAG_EMBLEMS = { gear: "strawHat", thing: "campfire", food: "grilledFish" };
  const BAG_GIFTS = { "spring-stone": ["Lay channel", "lay"], "cloud-hoist": ["Set up hoist", "rig"], "wind-vane": ["Raise vane", "mount"], glowstone: ["Set glowstone", "glow"], "young-creature": ["Settle young one", "settle"] };
  let order = [], drag = null, picked = {};
  let pinned = null, tab = "pack", isFitting = false, chosen = "", only = "all", hero = null, seen = "";

  const make = (tag, props = {}, ...children) => {
    const node = Object.assign(document.createElement(tag), props);
    node.append(...children);
    return node;
  };
  const press = (className, label, run, ...children) => {
    const node = make("button", { type: "button", className, title: label, onclick: () => { run(); draw(); } }, ...children);
    node.setAttribute("aria-label", label);
    node.dataset.key = `${className.split(" ")[0]}:${label.replace(/\d+ /, "")}`;
    return node;
  };
  const toggle = (className, label, isOn, run, ...children) => {
    const node = press(className, label, run, ...children);
    node.setAttribute("aria-pressed", String(isOn));
    return node;
  };
  const count = (value) => make("b", { className: "bag-count", textContent: String(Math.floor(value)) });

  function keep(id) {
    pinned = id;
    if (!pinned) isFitting = false;
    try { localStorage.setItem(KEPT, pinned ?? ""); } catch {}
    draw();
  }

  const slot = (key, label, art, amount, isOn = false) => make("div", { className: "bag-item" },
    toggle(`bag-slot${isOn ? " is-on" : ""}`, `${Math.floor(amount)} ${label}`, chosen === key, () => (chosen = key), art, count(amount)),
    make("span", { textContent: label }));

  function move(from, to) {
    order = bagMove(order, from, to);
    try { localStorage.setItem(ORDER, JSON.stringify(order)); } catch {}
    draw();
  }
  const itemAt = (node) => node?.closest?.(".bag-item")?.dataset.item;

  const inGrid = (item) => parts.grid.querySelector(`[data-item="${CSS.escape(item)}"]`);

  function lift(node) {
    const ghost = node.cloneNode(true), from = node.querySelectorAll("canvas");
    ghost.querySelectorAll("canvas").forEach((canvas, i) => canvas.getContext("2d").drawImage(from[i], 0, 0));
    const holder = make("div", { className: "craft bag-panel bag-ghost" }, ghost);
    document.body.append(holder);
    return holder;
  }

  function drop(isKept) {
    if (!drag) return;
    const { item, to, ghost } = drag;
    ghost?.remove();
    drag = null;
    if (isKept && to) move(item, to);
    else draw();
  }

  function dragging(root) {
    root.addEventListener("pointerdown", ({ target, clientX, clientY, button }) => {
      const item = button ? null : itemAt(target);
      drag = item ? { item, clientX, clientY, node: target.closest(".bag-item"), to: null, ghost: null } : null;
    });
    addEventListener("pointermove", ({ clientX, clientY }) => {
      if (!drag || (!drag.ghost && Math.hypot(clientX - drag.clientX, clientY - drag.clientY) <= 8)) return;
      drag.ghost ??= lift(drag.node);
      Object.assign(drag.ghost.style, { left: `${clientX}px`, top: `${clientY}px` });
      const under = document.elementFromPoint(clientX, clientY), over = itemAt(under);
      if (!parts.grid.contains(under)) drag.to = null;
      else if (over && over !== drag.item && under.closest(".bag-tiles") === inGrid(drag.item)?.parentNode) drag.to = over;
      draw();
    });
    addEventListener("pointerup", () => drop(true));
    addEventListener("pointercancel", () => drop(false));
    root.addEventListener("keydown", (event) => {
      const item = itemAt(event.target), way = STEPS[event.key];
      if (!event.shiftKey || !item || !way) return;
      event.preventDefault();
      const shown = [...inGrid(item).parentNode.children].map((node) => node.dataset.item);
      const to = shown[shown.indexOf(item) + way];
      if (to) move(item, to);
    });
  }

  const art = (kind) => {
    if (kind === "goods") return iconFor("wood", 24);
    if (kind !== "all") return CRAFTPANEL.picture(kind === "gear" ? BAG_EMBLEMS.gear : kind === "food" ? BAG_EMBLEMS.food : BAG_EMBLEMS.thing, 30);
    const icon = iconFor("", 22), path = document.createElementNS(icon.namespaceURI, "path");
    path.setAttribute("d", "M4 4h7v7H4zM13 4h7v7h-7zM4 13h7v7H4zM13 13h7v7h-7z");
    path.setAttribute("fill", "currentColor");
    icon.append(path);
    return icon;
  };

  const canStoreNow = () => tab === "pack" && MAP.isHome(hero.x, hero.y) && goodsKeys(hero.pack).length > 0;

  function lawPicker({ kind, item, variants }) {
    const list = make("div", { className: "craft-picks", popover: "auto" });
    const shown = CRAFTPANEL.pickRow(item, variants.find((one) => one.item === item).count, () => {});
    shown.classList.add("craft-pick");
    shown.popoverTargetElement = list;
    shown.dataset.key = "bag-law";
    list.append(...variants.map((one) => {
      const node = CRAFTPANEL.pickRow(one.item, one.count, () => { picked[kind] = one.item; draw(); });
      node.setAttribute("aria-pressed", String(one.item === item));
      return node;
    }));
    list.addEventListener("toggle", ({ newState }) => {
      shown.setAttribute("aria-expanded", String(newState === "open"));
      if (newState === "open") CRAFTPANEL.placePicks(shown, list);
    });
    shown.setAttribute("aria-expanded", "false");
    const picker = make("div", { className: "craft-picker" }, shown, list);
    picker.addEventListener("keydown", (event) => { if (event.key === "Escape" && list.matches(":popover-open")) event.stopPropagation(); });
    return picker;
  }

  function detail(rows) {
    const row = rows.find(({ key }) => key === chosen), canStore = canStoreNow();
    if (!row) return [];
    const isMade = row.type !== "goods", word = isMade ? CRAFTPANEL.word(row.item) : "";
    return [
      ...(row.variants.length > 1 ? [lawPicker(row)] : []),
      isMade ? CRAFTPANEL.picture(itemKind(row.item), 80) : goodsIcon(row.item, 56),
      make("div", { className: "bag-about" },
        make("strong", { textContent: isMade ? itemName(row.item) : goodsWords(row.item) }),
        make("p", { textContent: isMade ? CRAFTS[itemKind(row.item)].text : GOODS_ABOUT[row.item] })),
      ...(row.type === "gear" ? [] : isMade ? [press("bag-act bag-use", word, () => CRAFTPANEL.use(row.item), word)]
        : BAG_GIFTS[row.item] ? [press("bag-act bag-use", BAG_GIFTS[row.item][0], () => CRAFTPANEL.channel(BAG_GIFTS[row.item][1]), BAG_GIFTS[row.item][0])]
        : []),
      ...(isMade && CRAFTPANEL.carryWord(row.item) ? [press("bag-act bag-use", CRAFTPANEL.carryWord(row.item), () => CRAFTPANEL.carry(row.item), CRAFTPANEL.carryWord(row.item))] : []),
      ...(!isMade && canStore ? [press("bag-act bag-keep", "Store", () => CRAFTPANEL.store(row.item), "Store")] : []),
      ...(!isMade && tab === "home" && MAP.isHome(hero.x, hero.y) ? [press("bag-act bag-out", "Take out", () => CRAFTPANEL.takeOut(row.item), "Take out")] : []),
    ];
  }

  function draw() {
    if (!hero || !parts.grid) return;
    const isHome = MAP.isHome(hero.x, hero.y);
    const now = JSON.stringify([only, picked, hero.pack, hero.stores, hero.kit, hero.looks, hero.holding, hero.carried, isHome, pinned, tab, isFitting, chosen, order, drag?.ghost && [drag.item, drag.to], Object.keys(CRAFTS).map(CRAFTPANEL.word)]);
    if (now === seen) return;
    seen = now;
    const focused = parts.root.contains(document.activeElement) ? document.activeElement.dataset.key : null;
    const wanted = { recipe: isFitting ? pinned : null };
    const worn = Object.keys(hero.looks?.owned ?? {}).map((look) => Object.keys(CRAFTS).find((id) => CRAFTS[id].makes.look === look)).filter(Boolean);
    const isPack = tab === "pack";
    const listed = [
      ...bagList(isPack ? hero.pack : hero.stores, isPack ? hero.kit : {}, wanted),
      ...(isPack && !isFitting ? worn.map((item) => ({ item, count: 1, type: "look" })) : []),
    ];
    const stacks = bagStack(listed), names = stacks.map((row) => row.item);
    order = bagArrange(names, order, true);
    const shown = drag?.ghost && drag.to ? bagMove(order, drag.item, drag.to) : order;
    const rows = bagArrange(names, shown).map((kind) => {
      const stack = stacks.find((row) => row.item === kind), held = stack.variants.map((one) => one.item);
      const item = [picked[kind], hero.holding, hero.carried].find((key) => held.includes(key)) ?? held[0];
      return { ...stack, kind, item, key: `${tab}:${kind}` };
    });

    parts.tabs.replaceChildren(...[["pack", "Carrying"], ["home", "At home"]].map(([key, label]) =>
      toggle("bag-tab", label, tab === key, () => (tab = key), label)));
    parts.fits.replaceChildren(...(pinned ? [
      toggle("bag-chip", `Only what fits ${CRAFTS[pinned].name}`, isFitting, () => (isFitting = !isFitting), `Only what fits ${CRAFTS[pinned].name}`),
      press("bag-chip", "Unpin", () => keep(null), "Unpin")] : []));
    parts.note.textContent = isPack ? "" : isHome ? "You can build with these while you're home." : "Go home to use these.";
    parts.store.hidden = !canStoreNow();
    for (const [kind, button] of parts.views) {
      if (!parts.dressed) button.replaceChildren(art(kind));
      button.setAttribute("aria-pressed", String(kind === only));
    }
    parts.dressed = true;
    const tile = (row) => {
      const isMade = row.type !== "goods";
      const isStacked = row.variants.length > 1, name = isStacked ? `${CRAFTS[row.kind].name}, ${row.variants.length} kinds` : isMade && itemName(row.item);
      const node = isMade ? slot(row.key, name, CRAFTPANEL.picture(itemKind(row.item), 52), row.count, row.variants.some((one) => one.item === hero.holding))
        : slot(row.key, goodsWords(row.item), goodsIcon(row.item, 24), row.count);
      node.dataset.item = row.kind;
      node.classList.toggle("is-stacked", isStacked);
      node.classList.toggle("is-good", !isMade);
      node.classList.toggle("is-landing", Boolean(drag?.ghost) && drag.item === row.kind);
      return node;
    };
    const groups = bagGroups(rows, only);
    parts.grid.replaceChildren(...groups.map(({ kind, label, rows: held }) => {
      const head = make("div", { className: "bag-head", title: label }, art(kind), make("span", { className: "craft-rule" }));
      const section = make("section", { className: "bag-section" }, head, make("div", { className: "bag-tiles" }, ...held.map(tile)));
      section.setAttribute("aria-label", label);
      return section;
    }));
    parts.empty.hidden = groups.length > 0;
    parts.empty.textContent = isFitting ? "Nothing here fits" : rows.length ? "None of those here" : isPack ? "You're not carrying anything" : "Nothing stored yet";
    const card = detail(rows);
    parts.card.replaceChildren(...card);
    if (focused) parts.root.querySelector(`[data-key="${CSS.escape(focused)}"]`)?.focus({ preventScroll: true });
  }

  return {
    mount(element) {
      try { pinned = bagPinned(localStorage.getItem(KEPT)); } catch {}
      seen = "";
      element.classList.add("craft", "bag-panel");
      parts.root = element;
      try { order = JSON.parse(localStorage.getItem(ORDER)) ?? []; } catch { order = []; }
      if (!Array.isArray(order)) order = [];
      if (!element.dataset.drags) dragging(element);
      element.dataset.drags = "true";
      [parts.tabs, parts.fits] = [make("div", { className: "bag-group" }), make("div", { className: "bag-group" })];
      parts.grid = make("div", { className: "bag-grid" });
      parts.note = make("p", { className: "bag-note" });
      parts.empty = make("p", { className: "bag-empty" });
      parts.card = make("div", { className: "bag-card" });
      parts.store = press("bag-act bag-store", "Store all", () => CRAFTPANEL.store(null), "Store all");
      parts.views = new Map(["all", ...Object.keys(BAG_GROUPS)].map((kind) => [kind,
        press("craft-view", kind === "all" ? "Everything" : BAG_GROUPS[kind], () => (only = kind))]));
      parts.dressed = false;
      const body = make("div", { className: "bag-body" }, make("nav", { className: "craft-rail" }, ...parts.views.values()), make("div", { className: "bag-main" }, parts.store, parts.grid, parts.empty));
      element.replaceChildren(parts.tabs, parts.note, parts.fits, body, parts.card);
    },
    open() {
      [tab, chosen, only, seen, picked] = ["pack", "", "all", "", {}];
    },
    refresh(next) {
      hero = next ?? hero;
      draw();
    },
    toggle(id) { keep(bagPin(pinned, id)); },
    get pinned() { return pinned; },
  };
})();
