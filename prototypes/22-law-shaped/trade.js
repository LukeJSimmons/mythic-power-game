const TRADE = { most: 99, offers: 40, own: 5 };

const tradeSources = (hero) => (MAP.isHome(hero.x, hero.y) ? [hero.pack ?? {}, (hero.stores ??= {})] : [hero.pack ?? {}]);
const tradeHas = (hero, item) => (goodsIsKnown(item) ? tradeSources(hero) : [hero.kit ?? {}]).reduce((sum, goods) => sum + goodsCount(goods, item), 0);
const tradeIsKnown = (item) => goodsIsKnown(item) || itemIsKnown(item);
const tradeName = (item) => (goodsIsKnown(item) ? goodsWords(item) : itemName(item));
// Asking for a plain "raft" takes any raft; asking for one with a law takes only that one.
const tradeFitting = (hero, want) => (goodsIsKnown(want) || want.includes("@") ? [want] : [want, ...Object.keys(hero.kit ?? {}).filter((key) => key !== want && itemKind(key) === want)]).filter((item) => tradeHas(hero, item) > 0);
const tradeAble = (hero, want) => tradeFitting(hero, want).reduce((sum, item) => sum + tradeHas(hero, item), 0);
function tradeSpend(hero, item, count) {
  if (goodsIsKnown(item)) return goodsSpend(tradeSources(hero), item, count);
  goodsAdd((hero.kit ??= {}), item, -count);
  if (hero.holding === item && !hero.kit[item]) Object.assign(hero, { holding: null, placing: null });
}
const tradeStore = (owner, item, count) => goodsAdd(goodsIsKnown(item) ? (owner.stores ??= {}) : (owner.kit ??= {}), item, count);
const tradeHeld = (hero) => [...new Set(tradeSources(hero).flatMap(goodsKeys))].sort().concat(Object.keys(hero.kit ?? {}).filter((key) => itemIsKnown(key) && craftCount(hero.kit, key)).sort());
const tradeSay = (world, hero, ok, why) => {
  world.mark({ type: "word", body: hero, text: why, high: ok, life: 1.6 });
  return { ok, why };
};
const tradeIsAmount = (count) => Number.isInteger(count) && count > 0 && count <= TRADE.most;

const TRADE_ACTS = {
  offer(world, hero, { give, count, want, wantCount }) {
    if (!tradeIsKnown(give) || !tradeIsKnown(want) || give === want || !tradeIsAmount(count) || !tradeIsAmount(wantCount)) return tradeSay(world, hero, false, "I can't offer that");
    if (world.offers.length >= TRADE.offers || world.offers.filter(({ seller }) => seller === hero.seller).length >= TRADE.own) return tradeSay(world, hero, false, "The swap chest is full");
    if (tradeHas(hero, give) < count) return tradeSay(world, hero, false, `I don't have ${count} ${tradeName(give)}`);
    tradeSpend(hero, give, count);
    world.offers = [...world.offers, { id: world.offerNext++, seller: hero.seller, name: hero.name ?? "Me", give, count, want, wantCount }];
    return tradeSay(world, hero, true, "Left in the swap chest");
  },

  accept(world, hero, { offer }) {
    const found = world.offers.find(({ id }) => id === offer);
    if (!found) return tradeSay(world, hero, false, "That offer has gone");
    if (found.seller === hero.seller) return tradeSay(world, hero, false, "That offer is mine");
    if (tradeAble(hero, found.want) < found.wantCount) return tradeSay(world, hero, false, `I need ${found.wantCount} ${tradeName(found.want)}`);
    let left = found.wantCount;
    for (const item of tradeFitting(hero, found.want)) {
      const count = Math.min(left, tradeHas(hero, item));
      if (!count) continue;
      tradeSpend(hero, item, count);
      world.credit(found.seller, item, count);
      left -= count;
    }
    tradeStore(hero, found.give, found.count);
    if (goodsIsKnown(found.give)) RECIPES.note(world, hero, found.give, "from the swap chest");
    world.offers = world.offers.filter((other) => other !== found);
    return tradeSay(world, hero, true, `${found.count} ${tradeName(found.give)} ${goodsIsKnown(found.give) ? "stored" : "in my bag"}`);
  },

  withdraw(world, hero, { offer }) {
    const found = world.offers.find(({ id }) => id === offer);
    if (!found || found.seller !== hero.seller) return tradeSay(world, hero, false, "I can't take that back");
    tradeStore(hero, found.give, found.count);
    world.offers = world.offers.filter((other) => other !== found);
    return tradeSay(world, hero, true, "Taken back");
  },

  post(world, hero, { give, want }) {
    const said = [give, want].filter(Boolean);
    if (!said.length || !said.every(tradeIsKnown) || give === want) return tradeSay(world, hero, false, "I can't post that");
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
    return TRADE_ACTS[action.do](world, hero, action);
  },
};
