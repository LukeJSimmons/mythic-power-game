const TRADEPANEL = (() => {
  const TABS = [["swap", "Swap"], ["board", "Board"]];
  const parts = {};
  let world = null, act = null, seen = "", waiting = null, state = null;

  const make = (tag, props = {}, ...children) => {
    const node = Object.assign(document.createElement(tag), props);
    node.append(...children.filter(Boolean));
    return node;
  };
  const press = (className, key, run, ...children) => {
    const node = make("button", { type: "button", className, onclick: () => { run(); draw(); } }, ...children);
    node.dataset.key = key;
    return node;
  };
  const toggle = (className, key, isOn, run, ...children) => {
    const node = press(className, key, run, ...children);
    node.setAttribute("aria-pressed", String(isOn));
    return node;
  };
  const section = (title, ...children) => make("section", {}, make("h4", { textContent: title }), ...children);
  const why = (text) => make("p", { className: "trade-why", textContent: text });
  const amounts = (item) => {
    if (!goodsIsKnown(item)) return `${Math.floor(tradeHas(world.hero, item))} in bag`;
    const carried = Math.floor(goodsCount(world.hero.pack, item)), home = Math.floor(tradeHas(world.hero, item)) - carried;
    return [carried && `${carried} carried`, home && `${home} home`].filter(Boolean).join(", ");
  };
  const held = () => tradeHeld(world.hero).filter((item) => Math.floor(tradeHas(world.hero, item)) > 0);

  function send(action, done = () => {}) {
    const marks = new Set(world.marks), answer = act(action);
    if (!answer) return (waiting = { marks, done });
    waiting = null;
    hear(answer.ok, answer.why, done);
  }

  function hear(ok, text, done) {
    if (ok) done();
    CRAFTPANEL.pop(text);
  }

  function hearBack() {
    const word = waiting && (world.marks ?? []).find((one) => one.type === "word" && one.body?.id === world.hero.id && !waiting.marks.has(one));
    if (!word) return;
    const { done } = waiting;
    waiting = null;
    hear(word.high, word.text, done);
  }

  const art = (item, size) => (goodsIsKnown(item) ? goodsIcon(item, size) : CRAFTPANEL.picture(itemKind(item), size));
  const goodsGrid = (key, items, chosen, pick) => make("div", { className: "trade-goods" }, ...items.map((item) =>
    toggle("trade-good", `${key}:${item}`, chosen === item, () => pick(item), art(item, 32), make("b", { textContent: tradeName(item) }), make("small", { textContent: amounts(item) }))));

  const chips = (key, values, chosen, pick, label, icon) => make("div", { className: "trade-chips" }, ...values.map((value) =>
    toggle("trade-chip", `${key}:${value}`, chosen === value, () => pick(value), icon ? icon(value) : null, label(value))));

  const wantable = () => [...CRAFT_GOODS, ...Object.keys(CRAFTS).filter((id) => itemIsKnown(id))];
  const anyPicker = (key, choice, hasNothing = false) => chips(key, [...(hasNothing ? [""] : []), ...wantable()], choice.want, (value) => (choice.want = value), (value) => (value ? tradeName(value) : "nothing"), (value) => (value && goodsIsKnown(value) ? iconFor(value, 18) : null));

  function stepper(key, value, most, set) {
    const by = (step) => {
      const node = press("", `${key}:${step}`, () => set(Math.min(most, Math.max(1, value + step))), `${step > 0 ? "+" : "−"}${Math.abs(step)}`);
      node.setAttribute("aria-label", `${key}: ${step > 0 ? "add" : "take off"} ${Math.abs(step)}`);
      return node;
    };
    return make("div", { className: "trade-step" }, by(-10), by(-1), make("b", { textContent: String(value) }), by(1), by(10));
  }

  const side = (title, item, count, note) => make("div", { className: "trade-side" }, make("h4", { textContent: title }),
    ...(item ? [art(item, 30), make("b", { textContent: `${count ? `${count} ` : ""}${tradeName(item)}` })] : [make("span"), make("b", { textContent: "Nothing yet" })]),
    note ? make("small", { textContent: note }) : null);
  const deal = (left, right, ...rest) => make("div", { className: "trade-deal is-stuck" }, make("div", { className: "trade-sides" }, left, right), ...rest);
  const go = (label, isAble, run) => {
    const node = press("trade-go", `go:${label}`, run, label);
    node.disabled = !isAble;
    return node;
  };

  function offerCard({ id, seller, name, give, count, want, wantCount }) {
    const { hero } = world, isMine = seller === hero.seller;
    const canPay = !isMine && tradeAble(hero, want) >= wantCount;
    return make("li", { className: "trade-card" }, make("h3", { textContent: isMine ? "My offer" : `${name} offers` }),
      make("div", { className: "trade-sides" }, ...(isMine
        ? [side("In the chest", give, count), side("I'm asking", want, wantCount)]
        : [side("You give", want, wantCount), side("You get", give, count, "to home storage")])),
      isMine ? press("trade-plain", `withdraw:${id}`, () => send({ do: "withdraw", offer: id }), "Take back")
        : canPay ? press("trade-go", `accept:${id}`, () => send({ do: "accept", offer: id }), "Swap")
          : make("p", { textContent: `I don't have ${wantCount} ${tradeName(want)}.` }));
  }

  const opener = (label) => {
    const node = press("trade-plain", "new", () => (state.isMaking = !state.isMaking), state.isMaking ? "Never mind" : label);
    node.setAttribute("aria-expanded", String(state.isMaking));
    return node;
  };

  function newOffer() {
    const { hero } = world, offers = world.offers ?? [], goods = held();
    if (offers.length >= TRADE.offers || offers.filter(({ seller }) => seller === hero.seller).length >= TRADE.own) return [why("The swap chest is full.")];
    if (!goods.length) return [why("I have nothing to offer.")];
    if (!state.isMaking) return [opener("New offer")];
    if (!goods.includes(state.offerGive)) state.offerGive = goods[0];
    const most = Math.min(TRADE.most, Math.floor(tradeHas(hero, state.offerGive))), count = Math.min(state.count, most);
    const want = state.offerWant.want, isSame = want === state.offerGive;
    return [opener("New offer"),
      section("You give", goodsGrid("offer", goods, state.offerGive, (item) => (state.offerGive = item)), stepper("Give", count, most, (value) => (state.count = value))),
      section("You get", anyPicker("offer", state.offerWant), stepper("Get", state.wantCount, TRADE.most, (value) => (state.wantCount = value))),
      deal(side("You give", state.offerGive, count), side("You get", want, state.wantCount, isSame ? "the same thing" : ""),
        go("Leave in the chest", Boolean(want) && !isSame, () => send({ do: "offer", give: state.offerGive, count, want, wantCount: state.wantCount }, () => (state.isMaking = false))))];
  }

  function swap() {
    const offers = world.offers ?? [];
    return [...(state.isMaking ? [] : [offers.length ? make("ul", { className: "trade-cards" }, ...offers.map(offerCard)) : why("The swap chest is empty.")]), ...newOffer()];
  }

  function postCard({ id, seller, name, give, want }) {
    const isMine = seller === world.hero.seller;
    return make("li", { className: "trade-card" }, make("h3", { textContent: isMine ? "My post" : name }),
      make("div", { className: "trade-sides" }, ...[[isMine ? "I have" : "Has", give], [isMine ? "I'm looking for" : "Looking for", want]].map(([title, item]) => (item ? side(title, item) : make("div")))),
      isMine ? press("trade-plain", `unpost:${id}`, () => send({ do: "unpost", offer: id }), "Take down") : null);
  }

  function newPost() {
    const { hero } = world, posts = world.board ?? [];
    if (posts.length >= TRADE.offers || posts.filter(({ seller }) => seller === hero.seller).length >= TRADE.own) return [why("The town board is full.")];
    if (!state.isMaking) return [opener("New post")];
    const goods = held(), give = goods.includes(state.have) ? state.have : "", want = state.sought.want, isSame = give === want;
    return [opener("New post"),
      section("I have", goods.length ? goodsGrid("have", goods, give, (item) => (state.have = item === give ? "" : item)) : why("Nothing to show.")),
      section("I'm looking for", anyPicker("seek", state.sought, true)),
      deal(side("I have", give), side("I'm looking for", want), go("Post", !isSame, () => send({ do: "post", give, want }, () => (state.isMaking = false))))];
  }

  function board() {
    const posts = world.board ?? [];
    return [...(state.isMaking ? [] : [posts.length ? make("ul", { className: "trade-cards" }, ...posts.map(postCard)) : why("Nothing on the board.")]), ...newPost()];
  }

  const VIEWS = { swap, board };

  function draw() {
    if (!world || !state) return;
    const { hero } = world, isHome = MAP.isHome(hero.x, hero.y);
    const now = JSON.stringify([state, isHome, hero.pack, hero.stores, hero.kit, hero.seller, world.offers, world.board]);
    if (now === seen) return;
    seen = now;
    const focused = parts.root.contains(document.activeElement) ? document.activeElement.dataset.key : null;
    parts.root.replaceChildren(...[
      make("div", { className: "bag-group" }, ...TABS.map(([tab, label]) => toggle("bag-tab", `tab:${tab}`, state.tab === tab, () => Object.assign(state, { tab, isMaking: false }), label))),
      make("p", { className: "trade-where", textContent: isHome ? "Using what I carry and what's in home storage." : "Using what I carry. Home storage is out of reach here." }),
      ...VIEWS[state.tab](),
    ].filter(Boolean));
    if (focused) (parts.root.querySelector(`[data-key="${CSS.escape(focused)}"]:not(:disabled)`) ?? parts.root.closest(".sheet-body"))?.focus({ preventScroll: true });
  }

  const fresh = () => ({ tab: "swap", isMaking: false, offerGive: "", count: 5, offerWant: { want: "wood" }, wantCount: 5, have: "", sought: { want: "" } });

  return {
    mount(element, nextWorld, nextAct) {
      [world, act, seen, waiting, state] = [nextWorld, nextAct, "", null, fresh()];
      element.classList.add("craft", "trade-panel");
      parts.root = element;
    },
    open() {
      [seen, waiting, state] = ["", null, fresh()];
    },
    refresh() {
      if (!world) return;
      hearBack();
      draw();
    },
  };
})();
