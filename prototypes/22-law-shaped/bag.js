const BAG_MATERIALS = (a, b) => CRAFT_GOODS.indexOf(a.item) - CRAFT_GOODS.indexOf(b.item);
const BAG_SORTS = {
  material: BAG_MATERIALS,
  count: (a, b) => b.count - a.count,
};

function bagList(pack, kit, { sort = "material", recipe = null } = {}) {
  const needs = recipe ? Object.keys(CRAFTS[recipe].cost) : null;
  const goods = goodsKeys(pack)
    .map((item) => ({ item, count: pack[item], type: "goods" }))
    .filter((row) => !needs || needs.includes(row.item))
    .sort(BAG_SORTS[sort]);
  if (recipe) return goods;
  const order = Object.keys(CRAFTS);
  const made = Object.keys(kit ?? {})
    .filter((key) => Object.hasOwn(CRAFTS, itemKind(key)) && craftCount(kit, key))
    .sort((a, b) => order.indexOf(itemKind(a)) - order.indexOf(itemKind(b)) || a.localeCompare(b))
    .map((key) => ({ item: key, count: kit[key], type: CRAFTS[itemKind(key)].makes.thing ? "thing" : CRAFTS[itemKind(key)].makes.gear ? "gear" : "food" }));
  return [...goods, ...(sort === "count" ? made.sort(BAG_SORTS.count) : made)];
}

const bagPinned = (id) => (Object.hasOwn(CRAFTS, id ?? "") ? id : null);
const bagPin = (pinned, id) => (pinned === id ? null : bagPinned(id));
const bagRepeat = (last, kit) => (last && itemHeld(kit, last) ? last : null);

function bagArrange(items, order, keepsAll = false) {
  const known = keepsAll ? order : order.filter((item) => items.includes(item));
  return [...known, ...items.filter((item) => !order.includes(item))];
}

function bagMove(order, from, to) {
  const at = order.indexOf(to);
  if (at < 0 || !order.includes(from)) return order;
  const moved = order.filter((item) => item !== from);
  moved.splice(at, 0, from);
  return moved;
}
