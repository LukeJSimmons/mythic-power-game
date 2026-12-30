const TRADEPANEL = (() => {
  const parts = {};
  let seen = "", waiting = null;
  const make = (tag, props = {}, ...children) => {
    const node = Object.assign(document.createElement(tag), props);
    node.append(...children);
    return node;
  };
  const marked = MARKABLE.flatMap((material) => MARKS.map((mark) => `${mark} ${material}`));
  const wanted = [...marked, ...CRAFT_GOODS];
  const option = (value) => make("option", { value, textContent: goodsName(value) });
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
      offerWant: choice("I want", []), wantGrade: choice("Lowest grade I want", []), wantCount: amount("How many I want"), price: make("span"), have: choice("I have", []), haveGrade: choice("Grade I have", []), seek: choice("I'm looking for", []), seekGrade: choice("Grade I'm looking for", []), board: make("ul", { className: "trade-offers" }), offers: make("ul", { className: "trade-offers" }), note: make("p", { className: "craft-note" }),
      away: make("p", { textContent: "Come home to trade." }),
    });
    parts.offerWant.replaceChildren(...wanted.map((value) => make("option", { value, textContent: goodsName(value) })));
    parts.wantGrade.replaceChildren(...[1, 2, 3, 4, 5].map((grade) => make("option", { value: grade, textContent: `grade ${grade} or better` })));
    for (const node of [parts.have, parts.seek]) node.replaceChildren(...["", ...wanted].map((value) => make("option", { value, textContent: value ? goodsName(value) : "nothing" })));
    for (const node of [parts.haveGrade, parts.seekGrade]) node.replaceChildren(...[1, 2, 3, 4, 5].map((grade) => make("option", { value: grade, textContent: `grade ${grade}` })));
    parts.note.setAttribute("role", "status");
    parts.send = (action) => {
      const marks = new Set(parts.world.marks), answer = send(action);
      waiting = answer ? null : { marks };
      parts.note.textContent = "";
      if (answer) hear(answer.ok, answer.why);
    };
    parts.give.onchange = parts.want.onchange = () => (seen = "");
    parts.exchange = press("Exchange", () => parts.send({ do: "exchange", give: parts.give.value, want: parts.want.value }));
    parts.leave = press("Leave in the chest", () => parts.send({ do: "offer", give: parts.offerGive.value, count: Number(parts.count.value), want: graded(parts.offerWant.value, Number(parts.wantGrade.value)), wantCount: Number(parts.wantCount.value) }));
    parts.post = press("Post", () => parts.send({ do: "post", give: graded(parts.have.value, Number(parts.haveGrade.value)), want: graded(parts.seek.value, Number(parts.seekGrade.value)) }));
    parts.body = make("div", {},
      make("h4", { textContent: "Exchange: many of one mark buy 1 of another, same material" }),
      make("p", { className: "trade-row" }, parts.price, parts.give, " for 1 ", parts.want, parts.exchange),
      make("h4", { textContent: "Swap chest" }),
      make("p", { className: "trade-row" }, "I offer ", parts.count, parts.offerGive, " for ", parts.wantCount, parts.offerWant, parts.wantGrade, parts.leave),
      parts.offers,
      make("h4", { textContent: "Town board" }),
      make("p", { className: "trade-row" }, "I have ", parts.have, parts.haveGrade, " and I'm looking for ", parts.seek, parts.seekGrade, parts.post),
      parts.board);
    return make("details", { className: "trade" }, make("summary", { textContent: "⇄ Trade" }), parts.away, parts.body, parts.note);
  }

  function hear(ok, why) {
    if (ok) parts.note.textContent = why;
    else CRAFTPANEL.pop(why);
  }

  function hearBack(world) {
    const word = waiting && (world.marks ?? []).find((one) => one.type === "word" && one.body?.id === world.hero.id && !waiting.marks.has(one));
    if (!word) return;
    waiting = null;
    hear(word.high, word.text);
  }

  return {
    mount(element, send) {
      [seen, waiting] = ["", null];
      element.append(build(send));
    },

    refresh(world) {
      const { hero } = world, isHome = MAP.isHome(hero.x, hero.y), held = [...new Set([hero.pack, hero.stores].flatMap(goodsKeys))].sort();
      parts.world = world;
      hearBack(world);
      const sells = tradeSells(world);
      const now = JSON.stringify([isHome, hero.pack, hero.stores, world.offers, world.board, sells, hero.seller]);
      if (now === seen) return;
      seen = now;
      parts.away.hidden = isHome;
      parts.body.hidden = !isHome;
      refill(parts.give, held.filter((item) => goodsMarks(item).length === 1));
      const give = parts.give.value || "wood";
      const low = goodsGrade(give) || 1, grades = Array.from({ length: Math.max(0, sells - low) + 1 }, (_, i) => low + i);
      refill(parts.want, grades.flatMap((grade) => marked.map((item) => graded(item, grade))).filter((item) => goodsMaterial(item) === goodsMaterial(give) && item !== give));
      parts.price.textContent = `${parts.give.value && parts.want.value ? tradePrice(give, parts.want.value) : TRADE.rate} `;
      refill(parts.offerGive, held);
      parts.exchange.disabled = !parts.give.value;
      parts.leave.disabled = !held.length;
      parts.offers.replaceChildren(...(world.offers ?? []).map(({ id, seller, name, give, count, want, wantCount }) => {
        const isMine = seller === hero.seller;
        return make("li", {}, `${isMine ? "I offer" : `${name} offers`} ${count} ${goodsName(give)} for ${wantCount} ${goodsName(want)} `, press(isMine ? "Take back" : "Swap", () => parts.send({ do: isMine ? "withdraw" : "accept", offer: id })));
      }));
      parts.board.replaceChildren(...(world.board ?? []).map(({ id, seller, name, give, want }) => {
        const isMine = seller === hero.seller;
        const said = [give && `${isMine ? "I have" : "has"} ${goodsName(give)}`, want && `${isMine ? "I'm looking for" : "is looking for"} ${goodsName(want)}`].filter(Boolean).join(", ");
        return make("li", {}, isMine ? `${said} ` : `${name} ${said}`, ...(isMine ? [press("Take down", () => parts.send({ do: "unpost", offer: id }))] : []));
      }));
    },
  };
})();
