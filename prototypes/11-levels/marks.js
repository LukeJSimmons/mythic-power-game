const MARK_GROUPS = {
  airy: ["light", "bouncy", "ghostly", "quiet", "tiny"],
  sturdy: ["heavy", "immovable", "huge", "tall", "limp"],
  clinging: ["sticky", "pulling", "sharp", "slow", "flat"],
  swift: ["slippery", "fast", "repelling", "blunt", "loud"],
};
const MARKS = Object.values(MARK_GROUPS).flat();
const MARKABLE = ["wood", "food", "fish", "stone", "ore"];

const goodsMaterial = (item) => item.slice(item.lastIndexOf(" ") + 1);
const goodsStamp = (item) => item.slice(0, Math.max(0, item.lastIndexOf(" ")));
const stampMark = (stamp) => stamp.split(":")[0];
const stampGrade = (stamp) => Number(stamp.split(":")[1] ?? 1);
const goodsMark = (item) => stampMark(goodsStamp(item));
const goodsGrade = (item) => (goodsStamp(item) ? stampGrade(goodsStamp(item)) : 0);
const goodsBase = (item) => (goodsMark(item) ? `${goodsMark(item)} ${goodsMaterial(item)}` : item);
const goodsName = (item) => (goodsMark(item) ? `${goodsBase(item)} (grade ${goodsGrade(item)})` : item);
const goodsNeedName = (need) => (goodsGrade(need) > 1 ? `${goodsBase(need)} (grade ${goodsGrade(need)} or better)` : need);
const markName = (stamp) => `${stampMark(stamp)} (grade ${stampGrade(stamp)})`;
const goodsKey = (stamp, material) => (stamp && MARKABLE.includes(material) ? `${stamp} ${material}` : material);
const goodsIsKnown = (item) => typeof item === "string" && CRAFT_GOODS.includes(goodsMaterial(item)) && (!item.includes(" ") || (MARKABLE.includes(goodsMaterial(item)) && /^[a-z]+(:[2-5])?$/.test(goodsStamp(item)) && MARKS.includes(goodsMark(item))));
const goodsKeys = (goods) => Object.keys(goods ?? {}).filter((item) => goodsIsKnown(item) && Number.isFinite(goods[item]) && goods[item] > 0);
const goodsCount = (goods, item) => (goods && Object.hasOwn(goods, item) && Number.isFinite(goods[item]) ? Math.max(0, goods[item]) : 0);
const goodsLaw = (item) => Object.keys(LAWS).find((law) => [LAWS[law].low, LAWS[law].high].includes(goodsMark(item)));

function goodsFits(item, need) {
  const group = goodsMark(need);
  return goodsMaterial(item) === goodsMaterial(need) && goodsGrade(item) >= goodsGrade(need) && (!group || (MARK_GROUPS[group] ?? [group]).includes(goodsMark(item)));
}

function stampOf(body) {
  let stamp = "", most = CHANGED;
  for (const [law, { target, grade }] of Object.entries(body.dials ?? {})) {
    if (Math.abs(target) <= most) continue;
    most = Math.abs(target);
    stamp = `${LAWS[law][target < 0 ? "low" : "high"]}${grade > 1 ? `:${grade}` : ""}`;
  }
  return stamp;
}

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

function goodsTake(total, items, count) {
  const take = [];
  for (const item of items) {
    const used = Math.min(count, total(item));
    if (used) take.push([item, used]);
    count -= used;
  }
  return { take, short: count };
}

// A marked slot is filled by one mark alone, and two marked slots by marks from two different laws.
function goodsPlan(sources, cost) {
  const total = (item) => sources.reduce((sum, goods) => sum + goodsCount(goods, item), 0);
  const held = [...new Set(sources.flatMap(goodsKeys))];
  const take = [], lacks = {}, slots = [];
  for (const [need, count] of Object.entries(cost)) {
    const fits = held.filter((item) => goodsFits(item, need)).sort((a, b) => goodsGrade(a) - goodsGrade(b) || total(a) - total(b));
    if (goodsMark(need)) {
      const marks = [...new Set(fits.map(goodsBase))].map((base) => fits.filter((item) => goodsBase(item) === base)).map((items) => ({ items, law: goodsLaw(items[0]), held: items.reduce((sum, item) => sum + total(item), 0) }));
      const enough = marks.filter((mark) => mark.held >= count).map((mark) => ({ ...mark, take: goodsTake(total, mark.items, count).take }));
      enough.sort((a, b) => goodsGrade(a.take.at(-1)[0]) - goodsGrade(b.take.at(-1)[0]) || a.held - b.held);
      if (!enough.length) lacks[need] = count - Math.max(0, ...marks.map((mark) => mark.held));
      slots.push(enough);
      continue;
    }
    const plain = goodsTake(total, fits, count);
    take.push(...plain.take);
    if (plain.short) lacks[need] = plain.short;
  }
  let isAlike = false;
  if (slots.length && slots.every((enough) => enough.length)) {
    const pick = (i, laws) => {
      if (i === slots.length) return [];
      for (const mark of slots[i]) {
        if (laws.includes(mark.law)) continue;
        const rest = pick(i + 1, [...laws, mark.law]);
        if (rest) return [...mark.take, ...rest];
      }
      return null;
    };
    const picked = pick(0, []);
    if (picked) take.push(...picked);
    else isAlike = true;
  }
  return { take, lacks, isAlike, ok: !isAlike && !Object.keys(lacks).length };
}

const MARK_SOURCES = new Set(["tree", "log", "crop", "fish", "boulder"]);
const markShown = (body) => (MARK_SOURCES.has(body.kind) && !body.gone ? stampOf(body) || (body.kind === "log" && body.stamp) || "" : "");
const markGroup = (mark) => Object.keys(MARK_GROUPS).find((group) => MARK_GROUPS[group].includes(stampMark(mark)));

const MARK_AIM = 50;

function markAimed(bodies, point) {
  let best = null, least = Infinity;
  for (const body of bodies) {
    if (body.house || !markShown(body)) continue;
    const away = Math.hypot(body.x - point.x, body.y - point.y);
    if (away < least && away <= MARK_AIM + (body.r ?? 0)) [best, least] = [body, away];
  }
  return best;
}

const markSaysAlready = ({ body, text }) => Boolean(body && MARK_SOURCES.has(body.kind) && MARKS.includes(text));
