const BAGPANEL = (() => {
  const KEPT = `one-valley-14-pinned${new URLSearchParams(location.search).get("player") ?? ""}`;
  const ORDER = `one-valley-14-order${new URLSearchParams(location.search).get("player") ?? ""}`;
  const STEPS = { ArrowLeft: -1, ArrowUp: -1, ArrowRight: 1, ArrowDown: 1 };
  const parts = {};
  const BAG_GIFTS = { "spring-stone": ["Lay channel", "lay"], "cloud-hoist": ["Set up hoist", "rig"], "wind-vane": ["Raise vane", "mount"], glowstone: ["Set glowstone", "glow"], "young-creature": ["Settle young one", "settle"] };
  let order = [], drag = null;
  let pinned = null, tab = "pack", isFitting = false, chosen = "", hero = null, seen = "";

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
      else if (over && over !== drag.item) drag.to = over;
      draw();
    });
    addEventListener("pointerup", () => drop(true));
    addEventListener("pointercancel", () => drop(false));
    root.addEventListener("keydown", (event) => {
      const item = itemAt(event.target), way = STEPS[event.key];
      if (!event.shiftKey || !item || !way) return;
      event.preventDefault();
      const shown = [...parts.grid.children].map((node) => node.dataset.item);
      const to = shown[shown.indexOf(item) + way];
      if (to) move(item, to);
    });
  }

  function detail(rows) {
    const nearest = tab === "pack" ? CRAFTPANEL.nearest() : null, row = rows.find(({ key }) => key === chosen);
    const take = nearest ? [press("bag-act bag-take", `Pick up ${CRAFTS[nearest].name}`, () => CRAFTPANEL.take(), `Pick up ${CRAFTS[nearest].name.toLowerCase()}`)] : [];
    const gift = CRAFTPANEL.nearGift(), picks = `Pick up ${gift.toLowerCase()}`;
    if (gift) take.push(press("bag-act bag-take", picks, () => CRAFTPANEL.channel("lift"), picks));
    const canStore = tab === "pack" && MAP.isHome(hero.x, hero.y) && goodsKeys(hero.pack).length;
    if (canStore) take.push(press("bag-act bag-store", "Store all", () => CRAFTPANEL.store(null), "Store all"));
    if (!row) return take;
    const isMade = row.type !== "goods", word = isMade ? CRAFTPANEL.word(row.item) : "";
    return [
      isMade ? CRAFTPANEL.picture(itemKind(row.item), 80) : goodsIcon(row.item, 56),
      make("div", { className: "bag-about" },
        make("strong", { textContent: isMade ? itemName(row.item) : goodsWords(row.item) }),
        make("p", { textContent: isMade ? CRAFTS[itemKind(row.item)].text : GOODS_ABOUT[row.item] })),
      ...(row.type === "gear" ? [] : isMade ? [press("bag-act bag-use", word, () => CRAFTPANEL.use(row.item), word)]
        : BAG_GIFTS[row.item] ? [press("bag-act bag-use", BAG_GIFTS[row.item][0], () => CRAFTPANEL.channel(BAG_GIFTS[row.item][1]), BAG_GIFTS[row.item][0])]
        : []),
      ...(!isMade && canStore ? [press("bag-act bag-keep", "Store", () => CRAFTPANEL.store(row.item), "Store")] : []),
      ...(!isMade && tab === "home" && MAP.isHome(hero.x, hero.y) ? [press("bag-act bag-out", "Take out", () => CRAFTPANEL.takeOut(row.item), "Take out")] : []),
      ...take,
    ];
  }

  function draw() {
    if (!hero || !parts.grid) return;
    const nearest = CRAFTPANEL.nearest();
    const isHome = MAP.isHome(hero.x, hero.y);
    const now = JSON.stringify([hero.pack, hero.stores, hero.kit, hero.looks, hero.holding, isHome, nearest, CRAFTPANEL.nearGift(), pinned, tab, isFitting, chosen, order, drag?.ghost && [drag.item, drag.to], Object.keys(CRAFTS).map(CRAFTPANEL.word)]);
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
    const names = listed.map((row) => row.item);
    order = bagArrange(names, order, true);
    const shown = drag?.ghost && drag.to ? bagMove(order, drag.item, drag.to) : order;
    const rows = bagArrange(names, shown).map((item) => ({ ...listed.find((row) => row.item === item), key: `${tab}:${item}` }));

    parts.tabs.replaceChildren(...[["pack", "Carrying"], ["home", "At home"]].map(([key, label]) =>
      toggle("bag-tab", label, tab === key, () => (tab = key), label)));
    parts.fits.replaceChildren(...(pinned ? [
      toggle("bag-chip", `Only what fits ${CRAFTS[pinned].name}`, isFitting, () => (isFitting = !isFitting), `Only what fits ${CRAFTS[pinned].name}`),
      press("bag-chip", "Unpin", () => keep(null), "Unpin")] : []));
    parts.note.textContent = isPack ? "" : isHome ? "You can build with these while you're home." : "Go home to use these.";
    parts.grid.replaceChildren(...rows.map((row) => {
      const isMade = row.type !== "goods";
      const node = isMade ? slot(row.key, itemName(row.item), CRAFTPANEL.picture(itemKind(row.item), 52), row.count, hero.holding === row.item)
        : slot(row.key, goodsWords(row.item), goodsIcon(row.item, 36), row.count);
      node.dataset.item = row.item;
      node.classList.toggle("is-landing", Boolean(drag?.ghost) && drag.item === row.item);
      return node;
    }));
    const slots = Math.max(24, Math.ceil(rows.length / 6) * 6);
    for (let i = rows.length; i < slots; i++) parts.grid.append(make("div", { className: "bag-hole" }));
    parts.empty.hidden = rows.length > 0;
    parts.empty.textContent = isFitting ? "Nothing here fits" : isPack ? "You're not carrying anything" : "Nothing stored yet";
    const card = detail(rows);
    parts.card.replaceChildren(...card);
    parts.card.hidden = !card.length;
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
      element.replaceChildren(parts.tabs, parts.note, parts.fits, parts.grid, parts.empty, parts.card);
    },
    open() {
      [tab, chosen, seen] = ["pack", "", ""];
    },
    refresh(next) {
      hero = next ?? hero;
      draw();
    },
    toggle(id) { keep(bagPin(pinned, id)); },
    get pinned() { return pinned; },
  };
})();
