const TRADEPANEL = (() => {
  const parts = {};
  let seen = "";
  const make = (tag, props = {}, ...children) => {
    const node = Object.assign(document.createElement(tag), props);
    node.append(...children);
    return node;
  };
  const marked = MARKABLE.flatMap((material) => MARKS.map((mark) => `${mark} ${material}`));
  const wanted = [...marked, ...CRAFT_GOODS];
  const option = (value) => make("option", { value, textContent: MARKS.includes(goodsMark(value)) ? goodsName(value) : value });
  const graded = (item, grade) => (goodsMark(item) && grade > 1 ? `${goodsMark(item)}:${grade} ${goodsMaterial(item)}` : item);
  const choice = (label, values) => {
    const node = make("select", {}, ...values.map(option));
    node.setAttribute("aria-label", label);
    return node;
  };
  const amount = (label) => {
    const node = make("input", { type: "number", min: 1, max: TRADE.most, value: 5 });
    node.setAttribute("aria-label", label);
    return node;
  };
  const press = (text, run) => make("button", { type: "button", textContent: text, onclick: run });
  const refill = (node, values) => {
    const held = node.value;
    node.replaceChildren(...values.map(option));
    if (values.includes(held)) node.value = held;
  };

  function build(send) {
    Object.assign(parts, {
      give: choice("Exchange this", []), want: choice("For this", []), offerGive: choice("I offer", []), count: amount("How many I offer"),
      offerWant: choice("I want", []), wantGrade: choice("Lowest grade I want", []), wantCount: amount("How many I want"), offers: make("ul", { className: "trade-offers" }), note: make("p", { className: "craft-note" }),
      away: make("p", { textContent: "Come home to trade." }),
    });
    parts.offerWant.replaceChildren(...wanted.map((value) => make("option", { value, textContent: value })));
    parts.wantGrade.replaceChildren(...[1, 2, 3, 4, 5].map((grade) => make("option", { value: grade, textContent: `grade ${grade} or better` })));
    parts.note.setAttribute("role", "status");
    parts.send = (action) => {
      const answer = send(action);
      parts.note.textContent = answer?.why ?? "";
    };
    parts.give.onchange = () => (seen = "");
    parts.exchange = press("Exchange", () => parts.send({ do: "exchange", give: parts.give.value, want: parts.want.value }));
    parts.leave = press("Leave in the chest", () => parts.send({ do: "offer", give: parts.offerGive.value, count: Number(parts.count.value), want: graded(parts.offerWant.value, Number(parts.wantGrade.value)), wantCount: Number(parts.wantCount.value) }));
    parts.body = make("div", {},
      make("h4", { textContent: `Exchange: ${TRADE.rate} of one mark buys 1 of another, same material` }),
      make("p", { className: "trade-row" }, `${TRADE.rate} `, parts.give, " for 1 ", parts.want, parts.exchange),
      make("h4", { textContent: "Swap chest" }),
      make("p", { className: "trade-row" }, "I offer ", parts.count, parts.offerGive, " for ", parts.wantCount, parts.offerWant, parts.wantGrade, parts.leave),
      parts.offers);
    return make("details", { className: "trade" }, make("summary", { textContent: "⇄ Trade" }), parts.away, parts.body, parts.note);
  }

  return {
    mount(element, send) {
      seen = "";
      element.append(build(send));
    },

    refresh(world) {
      const { hero } = world, isHome = MAP.isHome(hero.x, hero.y), held = [...new Set([hero.pack, hero.stores].flatMap(goodsKeys))].sort();
      const now = JSON.stringify([isHome, hero.pack, hero.stores, world.offers, hero.seller]);
      if (now === seen) return;
      seen = now;
      parts.away.hidden = isHome;
      parts.body.hidden = !isHome;
      refill(parts.give, held.filter((item) => item.includes(" ")));
      const give = parts.give.value || "wood";
      refill(parts.want, marked.map((item) => graded(item, goodsGrade(give))).filter((item) => goodsMaterial(item) === goodsMaterial(give) && item !== give));
      refill(parts.offerGive, held);
      parts.exchange.disabled = !parts.give.value;
      parts.leave.disabled = !held.length;
      parts.offers.replaceChildren(...(world.offers ?? []).map(({ id, seller, name, give, count, want, wantCount }) => {
        const isMine = seller === hero.seller;
        return make("li", {}, `${isMine ? "I offer" : `${name} offers`} ${count} ${goodsName(give)} for ${wantCount} ${goodsName(want)} `, press(isMine ? "Take back" : "Swap", () => parts.send({ do: isMine ? "withdraw" : "accept", offer: id })));
      }));
    },
  };
})();
