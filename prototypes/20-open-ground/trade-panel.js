const TRADEPANEL = (() => {
  const TABS = [["exchange", "Exchange"], ["swap", "Swap"], ["board", "Board"]];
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
  const graded = (mark, grade, material) => goodsKey(mark && grade > 1 ? `${mark}:${grade}` : mark, material);
  const amounts = (item) => {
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

  const goodsGrid = (key, items, chosen, pick) => make("div", { className: "trade-goods" }, ...items.map((item) =>
    toggle("trade-good", `${key}:${item}`, chosen === item, () => pick(item), goodsIcon(item, 32), make("b", { textContent: goodsLabel(item) }),
      goodsGrade(item) ? make("small", { textContent: `grade ${goodsGrade(item)}` }) : null, make("small", { textContent: amounts(item) }))));

  const chips = (key, values, chosen, pick, label, icon) => make("div", { className: "trade-chips" }, ...values.map((value) =>
    toggle("trade-chip", `${key}:${value}`, chosen === value, () => pick(value), icon ? icon(value) : null, label(value))));

  const markGrid = (key, marks, chosen, pick) => make("div", { className: "trade-marks" }, ...Object.entries(MARK_GROUPS)
    .map(([group, all]) => [group, all.filter((mark) => marks.includes(mark))]).filter(([, all]) => all.length)
    .map(([group, all]) => make("div", {}, make("small", { textContent: group }), ...all.map((mark) =>
      toggle("trade-chip", `${key}:${mark}`, chosen === mark, () => pick(mark), mark)))));

  function anyPicker(key, choice, hasNothing = false) {
    const { material, mark, grade } = choice;
    const materials = chips(`${key}-material`, [...(hasNothing ? [""] : []), ...CRAFT_GOODS], material, (value) => (choice.material = value), (value) => (value ? goodsWords(value) : "nothing"), (value) => (value ? iconFor(value, 18) : null));
    if (!MARKABLE.includes(material)) return [materials];
    return [materials,
      chips(`${key}-plain`, [""], mark, () => (choice.mark = ""), () => `plain ${goodsWords(material)}`),
      markGrid(`${key}-mark`, MARKS, mark, (value) => (choice.mark = value)),
      mark ? chips(`${key}-grade`, [1, 2, 3, 4, 5], grade, (value) => (choice.grade = value), (value) => `grade ${value}`) : null];
  }
  const picked = ({ material, mark, grade }) => (material ? graded(MARKABLE.includes(material) ? mark : "", grade, material) : "");

  function stepper(key, value, most, set) {
    const by = (step) => {
      const node = press("", `${key}:${step}`, () => set(Math.min(most, Math.max(1, value + step))), `${step > 0 ? "+" : "−"}${Math.abs(step)}`);
      node.setAttribute("aria-label", `${key}: ${step > 0 ? "add" : "take off"} ${Math.abs(step)}`);
      return node;
    };
    return make("div", { className: "trade-step" }, by(-10), by(-1), make("b", { textContent: String(value) }), by(1), by(10));
  }

  const side = (title, item, count, note) => make("div", { className: "trade-side" }, make("h4", { textContent: title }),
    ...(item ? [goodsIcon(item, 30), make("b", { textContent: `${count ? `${count} ` : ""}${goodsName(item)}` })] : [make("span"), make("b", { textContent: "Nothing yet" })]),
    note ? make("small", { textContent: note }) : null);
  const deal = (left, right, ...rest) => make("div", { className: "trade-deal is-stuck" }, make("div", { className: "trade-sides" }, left, right), ...rest);
  const go = (label, isAble, run) => {
    const node = press("trade-go", `go:${label}`, run, label);
    node.disabled = !isAble;
    return node;
  };

  function exchange() {
    const { hero } = world, sells = tradeSells(world), need = state.seek;
    const wanted = (item) => !need || (goodsMaterial(item) === goodsMaterial(need) && goodsFits(item, need));
    const buys = (give) => tradeBuys(hero, give, sells).filter(wanted);
    const gives = held().filter((item) => buys(item).length);
    const seeking = need ? make("div", { className: "trade-chips" }, make("b", { textContent: `Looking for ${goodsNeedName(need)}` }), press("trade-chip", "seek-all", () => (state.seek = ""), "Show everything")) : null;
    if (!gives.length) {
      const singles = held().filter((item) => tradeSingle(item) && (!need || goodsMaterial(item) === goodsMaterial(need))).sort((a, b) => tradeHas(hero, b) - tradeHas(hero, a));
      const of = need ? `marked ${goodsWords(goodsMaterial(need))}` : "marked goods";
      const short = need && goodsGrade(need) > sells ? `The exchange sells nothing above grade ${sells}.`
        : `${TRADE.rate} of one mark buy 1 of another. ${singles.length ? `The most I have is ${Math.floor(tradeHas(hero, singles[0]))} ${goodsName(singles[0])}.` : `I have no ${of}.`}`;
      return [seeking, why(short)];
    }
    if (!gives.includes(state.give)) state.give = gives[0];
    const wants = buys(state.give), grades = [...new Set(wants.map(goodsGrade))];
    if (!grades.includes(state.grade)) state.grade = grades[0];
    const marks = wants.filter((item) => goodsGrade(item) === state.grade).map(goodsMark);
    const want = marks.includes(state.mark) ? graded(state.mark, state.grade, goodsMaterial(state.give)) : "";
    const price = want ? tradePrice(state.give, want) : 0;
    return [seeking,
      section("You give", goodsGrid("give", gives, state.give, (item) => (state.give = item))),
      section("You get", grades.length > 1 || grades[0] > 1 ? chips("grade", grades, state.grade, (value) => (state.grade = value), (value) => `grade ${value}`) : null,
        markGrid("want", marks, state.mark, (mark) => (state.mark = mark))),
      deal(side("You give", state.give, price, `of ${Math.floor(tradeHas(hero, state.give))}`), side("You get", want, want ? 1 : 0, "to home storage"),
        go("Exchange", Boolean(want), () => send({ do: "exchange", give: state.give, want })))];
  }

  const better = (item) => (goodsMark(item) && goodsGrade(item) < 5 ? "or a better grade" : "");

  function offerCard({ id, seller, name, give, count, want, wantCount }) {
    const { hero } = world, isMine = seller === hero.seller;
    const canPay = !isMine && !goodsTake((item) => tradeHas(hero, item), tradeFitting(hero, want), wantCount).short;
    const asked = better(want);
    return make("li", { className: "trade-card" }, make("h3", { textContent: isMine ? "My offer" : `${name} offers` }),
      make("div", { className: "trade-sides" }, ...(isMine
        ? [side("In the chest", give, count), side("I'm asking", want, wantCount, asked)]
        : [side("You give", want, wantCount, asked), side("You get", give, count, "to home storage")])),
      isMine ? press("trade-plain", `withdraw:${id}`, () => send({ do: "withdraw", offer: id }), "Take back")
        : canPay ? press("trade-go", `accept:${id}`, () => send({ do: "accept", offer: id }), "Swap")
          : make("p", { textContent: `I don't have ${wantCount} ${goodsName(want)}.` }));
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
    const want = picked(state.offerWant), isSame = want === state.offerGive;
    return [opener("New offer"),
      section("You give", goodsGrid("offer", goods, state.offerGive, (item) => (state.offerGive = item)), stepper("Give", count, most, (value) => (state.count = value))),
      section("You get", ...anyPicker("offer", state.offerWant), stepper("Get", state.wantCount, TRADE.most, (value) => (state.wantCount = value))),
      deal(side("You give", state.offerGive, count), side("You get", want, state.wantCount, isSame ? "the same thing" : better(want)),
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
    const goods = held(), give = goods.includes(state.have) ? state.have : "", want = picked(state.sought), isSame = give === want;
    return [opener("New post"),
      section("I have", goods.length ? goodsGrid("have", goods, give, (item) => (state.have = item === give ? "" : item)) : why("Nothing to show.")),
      section("I'm looking for", ...anyPicker("seek", state.sought, true)),
      deal(side("I have", give), side("I'm looking for", want, 0, better(want)), go("Post", !isSame, () => send({ do: "post", give, want }, () => (state.isMaking = false))))];
  }

  function board() {
    const posts = world.board ?? [];
    return [...(state.isMaking ? [] : [posts.length ? make("ul", { className: "trade-cards" }, ...posts.map(postCard)) : why("Nothing on the board.")]), ...newPost()];
  }

  const VIEWS = { exchange, swap, board };

  function draw() {
    if (!world || !state) return;
    const { hero } = world, isHome = MAP.isHome(hero.x, hero.y);
    const now = JSON.stringify([state, isHome, hero.pack, hero.stores, hero.seller, world.offers, world.board, tradeSells(world)]);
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

  const fresh = () => ({ tab: "exchange", seek: "", give: "", mark: "", grade: 1, isMaking: false, offerGive: "", count: 5, offerWant: { material: "wood", mark: "", grade: 1 }, wantCount: 5, have: "", sought: { material: "", mark: "", grade: 1 } });

  return {
    mount(element, nextWorld, nextAct) {
      [world, act, seen, waiting, state] = [nextWorld, nextAct, "", null, fresh()];
      element.classList.add("craft", "trade-panel");
      parts.root = element;
    },
    open() {
      [seen, waiting, state] = ["", null, fresh()];
    },
    seek(need) {
      Object.assign(state, { tab: "exchange", seek: need, mark: "", grade: goodsGrade(need) || 1 });
      draw();
    },
    refresh() {
      if (!world) return;
      hearBack();
      draw();
    },
  };
})();
