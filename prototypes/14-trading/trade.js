const TRADE = { rate: 10, steep: 4, sells: 2, enough: 8, most: 99, offers: 40, own: 5 };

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
// Grade 2 is as high as any key asks so far.
const tradeSells = (world) => ((world.folk ?? 1) > TRADE.enough ? 1 : TRADE.sells);
const tradePrice = (give, want) => TRADE.rate * TRADE.steep ** (goodsGrade(want) - goodsGrade(give));
const tradeIsAmount = (count) => Number.isInteger(count) && count > 0 && count <= TRADE.most;

const TRADE_ACTS = {
  exchange(world, hero, { give, want }) {
    const isMarked = (item) => goodsIsKnown(item) && goodsMarks(item).length === 1;
    if (!isMarked(give) || !isMarked(want) || give === want) return tradeSay(world, hero, false, "I can't exchange that");
    if (goodsMaterial(give) !== goodsMaterial(want)) return tradeSay(world, hero, false, `${goodsWords(goodsMaterial(give))} only buys ${goodsWords(goodsMaterial(give))}`);
    if (goodsGrade(want) < goodsGrade(give)) return tradeSay(world, hero, false, "The exchange won't trade down a grade");
    const sells = tradeSells(world), price = tradePrice(give, want);
    if (goodsGrade(want) > sells) return tradeSay(world, hero, false, sells > 1 ? `The exchange sells nothing above grade ${sells}` : "The exchange only sells grade 1 now");
    if (tradeHas(hero, give) < price) return tradeSay(world, hero, false, `I need ${price} ${goodsName(give)}`);
    goodsSpend(tradeSources(hero), give, price);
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

  post(world, hero, { give, want }) {
    const said = [give, want].filter(Boolean);
    if (!said.length || !said.every(goodsIsKnown) || give === want) return tradeSay(world, hero, false, "I can't post that");
    const mine = world.board.filter(({ seller }) => seller === hero.seller);
    if (mine.some((one) => one.give === (give || "") && one.want === (want || ""))) return tradeSay(world, hero, false, "That's on the board already");
    if (world.board.length >= TRADE.offers || mine.length >= TRADE.own) return tradeSay(world, hero, false, "The town board is full");
    world.board = [...world.board, { id: world.offerNext++, seller: hero.seller, name: hero.name ?? "Me", give: give || "", want: want || "" }];
    return tradeSay(world, hero, true, "Posted on the town board");
  },

  unpost(world, hero, { offer }) {
    const found = world.board.find(({ id }) => id === offer);
    if (!found || found.seller !== hero.seller) return tradeSay(world, hero, false, "I can't take that down");
    world.board = world.board.filter((other) => other !== found);
    return tradeSay(world, hero, true, "Taken down");
  },
};

const TRADING = {
  knows: (action) => typeof action === "string" && Object.hasOwn(TRADE_ACTS, action),

  act(world, hero, action) {
    if (!MAP.isHome(hero.x, hero.y)) return { ok: false, why: "Trading happens at home" };
    return TRADE_ACTS[action.do](world, hero, action);
  },
};
