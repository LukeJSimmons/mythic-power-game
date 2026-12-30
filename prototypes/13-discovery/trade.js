const TRADE = { rate: 10, most: 99, offers: 40, own: 5 };

const tradeSources = (hero) => [hero.pack, (hero.stores ??= {})];
const tradeHas = (hero, item) => tradeSources(hero).reduce((sum, goods) => sum + goodsCount(goods, item), 0);
const tradeFitting = (hero, want) => {
  const held = [...new Set(tradeSources(hero).flatMap(goodsKeys))];
  return held.filter((item) => (goodsMark(want) ? goodsFits(item, want) : item === want)).sort((a, b) => goodsGrade(a) - goodsGrade(b));
};
const tradeSay = (world, hero, ok, why) => {
  world.mark({ type: "word", body: hero, text: why, high: ok, life: 1.6 });
  return { ok, why };
};
const tradeIsAmount = (count) => Number.isInteger(count) && count > 0 && count <= TRADE.most;

const TRADE_ACTS = {
  exchange(world, hero, { give, want }) {
    const isMarked = (item) => goodsIsKnown(item) && goodsMarks(item).length === 1;
    if (!isMarked(give) || !isMarked(want) || give === want) return tradeSay(world, hero, false, "I can't exchange that");
    if (goodsMaterial(give) !== goodsMaterial(want)) return tradeSay(world, hero, false, `${goodsWords(goodsMaterial(give))} only buys ${goodsWords(goodsMaterial(give))}`);
    if (goodsGrade(give) !== goodsGrade(want)) return tradeSay(world, hero, false, "The exchange keeps the same grade");
    if (tradeHas(hero, give) < TRADE.rate) return tradeSay(world, hero, false, `I need ${TRADE.rate} ${goodsName(give)}`);
    goodsSpend(tradeSources(hero), give, TRADE.rate);
    goodsAdd(hero.stores, want, 1);
    PAGES.note(world, hero, want, "from the exchange");
    return tradeSay(world, hero, true, `1 ${goodsName(want)} stored`);
  },

  offer(world, hero, { give, count, want, wantCount }) {
    if (!goodsIsKnown(give) || !goodsIsKnown(want) || give === want || !tradeIsAmount(count) || !tradeIsAmount(wantCount)) return tradeSay(world, hero, false, "I can't offer that");
    if (world.offers.length >= TRADE.offers || world.offers.filter(({ seller }) => seller === hero.seller).length >= TRADE.own) return tradeSay(world, hero, false, "The swap chest is full");
    if (tradeHas(hero, give) < count) return tradeSay(world, hero, false, `I don't have ${count} ${goodsName(give)}`);
    goodsSpend(tradeSources(hero), give, count);
    world.offers = [...world.offers, { id: world.offerNext++, seller: hero.seller, name: hero.name ?? "Me", give, count, want, wantCount }];
    return tradeSay(world, hero, true, "Left in the swap chest");
  },

  accept(world, hero, { offer }) {
    const found = world.offers.find(({ id }) => id === offer);
    if (!found) return tradeSay(world, hero, false, "That offer has gone");
    if (found.seller === hero.seller) return tradeSay(world, hero, false, "That offer is mine");
    const { take, short } = goodsTake((item) => tradeHas(hero, item), tradeFitting(hero, found.want), found.wantCount);
    if (short) return tradeSay(world, hero, false, `I need ${found.wantCount} ${goodsName(found.want)}`);
    for (const [item, count] of take) goodsSpend(tradeSources(hero), item, count);
    goodsAdd(hero.stores, found.give, found.count);
    PAGES.note(world, hero, found.give, "from the swap chest");
    for (const [item, count] of take) world.credit(found.seller, item, count);
    world.offers = world.offers.filter((other) => other !== found);
    return tradeSay(world, hero, true, `${found.count} ${goodsName(found.give)} stored`);
  },

  withdraw(world, hero, { offer }) {
    const found = world.offers.find(({ id }) => id === offer);
    if (!found || found.seller !== hero.seller) return tradeSay(world, hero, false, "I can't take that back");
    goodsAdd(hero.stores, found.give, found.count);
    world.offers = world.offers.filter((other) => other !== found);
    return tradeSay(world, hero, true, "Taken back");
  },
};

const TRADING = {
  knows: (action) => typeof action === "string" && Object.hasOwn(TRADE_ACTS, action),

  act(world, hero, action) {
    if (!MAP.isHome(hero.x, hero.y)) return { ok: false, why: "Trading happens at home" };
    return TRADE_ACTS[action.do](world, hero, action);
  },
};
