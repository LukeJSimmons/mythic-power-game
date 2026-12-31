const goodsWords = (text) => text.replaceAll("-", " ");
const goodsIsKnown = (item) => typeof item === "string" && CRAFT_GOODS.includes(item);
const goodsKeys = (goods) => Object.keys(goods ?? {}).filter((item) => goodsIsKnown(item) && Number.isFinite(goods[item]) && goods[item] > 0);
const goodsCount = (goods, item) => (goods && Object.hasOwn(goods, item) && Number.isFinite(goods[item]) ? Math.max(0, goods[item]) : 0);

function goodsAdd(goods, item, count) {
  const left = goodsCount(goods, item) + count;
  if (left > 0) goods[item] = left;
  else delete goods[item];
}

function goodsSpend(sources, item, count) {
  for (const goods of sources) {
    const used = Math.min(count, goodsCount(goods, item));
    if (used) goodsAdd(goods, item, -used);
    count -= used;
  }
}

function goodsPlan(sources, cost) {
  const take = [], lacks = {};
  for (const [item, count] of Object.entries(cost)) {
    const held = sources.reduce((sum, goods) => sum + goodsCount(goods, item), 0);
    if (held < count) lacks[item] = count - held;
    if (held) take.push([item, Math.min(held, count)]);
  }
  return { take, lacks, ok: !Object.keys(lacks).length };
}

// Saves up to version 20 keyed goods by mark, as in "sticky:2 wood".
const goodsPlainName = (item) => (typeof item === "string" ? item.slice(item.lastIndexOf(" ") + 1) : item);

function goodsPlainAll(goods) {
  const plain = {};
  for (const [item, count] of Object.entries(goods ?? {})) {
    const name = goodsPlainName(item);
    plain[name] = Number.isFinite(plain[name]) && Number.isFinite(count) ? plain[name] + count : count;
  }
  return plain;
}

function goodsPlainOwn(own) {
  if (!own || typeof own !== "object") return own;
  const plain = { ...own };
  for (const key of ["pack", "stores"]) if (own[key]) plain[key] = goodsPlainAll(own[key]);
  if (own.got) plain.got = Object.fromEntries(Object.entries(own.got).map(([item, one]) => [goodsPlainName(item), one]));
  return plain;
}

function goodsPlainThing(thing) {
  if (!thing || !Object.keys(thing).some((key) => key.includes(" "))) return thing;
  const marked = Object.entries(thing).filter(([key]) => key.includes(" ") && CRAFT_GOODS.includes(goodsPlainName(key)));
  const plain = Object.fromEntries(Object.entries(thing).filter(([key]) => !marked.some(([item]) => item === key)));
  for (const [key, count] of marked) plain[goodsPlainName(key)] = (plain[goodsPlainName(key)] ?? 0) + count;
  return plain;
}

function goodsPlainTrades({ offers, board }) {
  const plain = (one) => one && { ...one, give: goodsPlainName(one.give), want: goodsPlainName(one.want) };
  return { offers: (Array.isArray(offers) ? offers : []).map(plain), board: (Array.isArray(board) ? board : []).map(plain) };
}

// Fittings go back to whoever owns the station; an old plot's place says whose it was.
function goodsRefit(save) {
  const profiles = Object.values(save.profiles ?? {}).filter((one) => one && Number.isFinite(one.seller)).sort((a, b) => a.seller - b.seller);
  save.things = save.things?.map((thing) => {
    const fit = thing?.reeded && STATION_OLD_FITS[thing.kind];
    if (!fit) return thing;
    const seller = thing.owner ?? (thing.x > MAP.width ? Math.round((thing.x - PLOT.first) / PLOT.pitch) : undefined);
    const owner = profiles.length ? profiles.find((one) => one.seller === seller) ?? profiles[0] : (save.hero.own ??= {});
    owner.stores = { ...owner.stores };
    goodsAdd(owner.stores, fit.item, fit.count);
    const { reeded, ...plain } = thing;
    return plain;
  });
  return save;
}

function goodsPlainSave(save) {
  return goodsRefit({
    ...save,
    ...goodsPlainTrades(save),
    things: save.things?.filter((thing) => thing?.kind !== "joiner").map(goodsPlainThing),
    hero: { ...save.hero, own: goodsPlainOwn(save.hero?.own) },
    ...(save.profiles && typeof save.profiles === "object" && { profiles: Object.fromEntries(Object.entries(save.profiles).map(([key, one]) => [key, goodsPlainOwn(one)])) }),
  });
}
