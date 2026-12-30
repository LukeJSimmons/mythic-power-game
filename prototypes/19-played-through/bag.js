const BAG_MATERIALS = (a, b) => CRAFT_GOODS.indexOf(a.material) - CRAFT_GOODS.indexOf(b.material);
const BAG_MARKS = (a, b) => (a.mark ? MARKS.indexOf(a.mark) : MARKS.length) - (b.mark ? MARKS.indexOf(b.mark) : MARKS.length);
const BAG_SORTS = {
  material: (a, b) => BAG_MATERIALS(a, b) || MARKS.indexOf(a.mark) - MARKS.indexOf(b.mark),
  mark: (a, b) => BAG_MARKS(a, b) || BAG_MATERIALS(a, b),
  count: (a, b) => b.count - a.count,
};

function bagList(pack, kit, { sort = "material", mark = null, recipe = null } = {}) {
  const needs = recipe ? Object.keys(CRAFTS[recipe].cost) : null;
  const goods = goodsKeys(pack)
    .map((item) => ({ item, count: pack[item], type: "goods", material: goodsMaterial(item), mark: goodsMark(item), grade: goodsGrade(item) }))
    .filter((row) => (!mark || row.mark === mark) && (!needs || needs.some((need) => goodsFits(row.item, need))))
    .sort((a, b) => BAG_SORTS[sort](a, b) || a.grade - b.grade);
  if (mark || recipe) return goods;
  const made = Object.keys(CRAFTS)
    .filter((id) => craftCount(kit, id))
    .map((id) => ({ item: id, count: kit[id], type: CRAFTS[id].makes.thing ? "thing" : CRAFTS[id].makes.gear ? "gear" : "food" }));
  return [...goods, ...(sort === "count" ? made.sort(BAG_SORTS.count) : made)];
}

const bagPinned = (id) => (Object.hasOwn(CRAFTS, id ?? "") ? id : null);
const bagPin = (pinned, id) => (pinned === id ? null : bagPinned(id));
const bagRepeat = (last, kit) => (last && craftCount(kit, last) ? last : null);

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
