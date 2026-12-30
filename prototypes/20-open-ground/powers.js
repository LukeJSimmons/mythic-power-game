function findPower(id) {
  const [lawId, bendId, shapeId = "cone", reactionId = "none", movementId = "rush", forkId = ""] = String(id).split("-");
  const known = [[LAWS, lawId], [BENDS, bendId], [SHAPES, shapeId], [REACTIONS, reactionId], [MOVEMENTS, movementId]].every(([list, key]) => Object.hasOwn(list, key));
  if (!known || (forkId && !Object.hasOwn(BENDS[bendId].forks ?? {}, forkId))) return null;
  const law = LAWS[lawId], fork = BENDS[bendId].forks?.[forkId], bend = { ...BENDS[bendId], ...fork, name: BENDS[bendId].name }, shape = SHAPES[shapeId], reaction = REACTIONS[reactionId], movement = MOVEMENTS[movementId];
  return {
    id: [lawId, bendId, shapeId, reactionId, movementId, forkId].filter(Boolean).join("-"), lawId, bendId, shapeId, reactionId, movementId, forkId, fork, law, bend, shape, reaction, movement,
    name: `${bend.name} ${law.noun}${fork ? ` (${fork.name})` : ""}, ${shape.name.toLowerCase()}${movement.suffix}${reaction.suffix}`,
    text: { hit: bend.power(law), dash: bend.dash(law), shape: shape.text, reaction: reaction.text, movement: movement.text, fork: fork?.text ?? "", harm: law.harm ?? "", tip: bend.tip?.(law) ?? "" },
  };
}

const allPowers = ({ laws = Object.keys(LAWS), bends = Object.keys(BENDS), shapes = Object.keys(SHAPES), reactions = Object.keys(REACTIONS), movements = Object.keys(MOVEMENTS) } = {}) =>
  laws.flatMap((law) => bends.flatMap((bend) => shapes.flatMap((shape) => reactions.flatMap((reaction) =>
    movements.map((movement) => findPower([law, bend, shape, reaction, movement].join("-")))))));

const forksOf = (bendId) => Object.keys(BENDS[bendId].forks ?? {});
const allForks = () => Object.keys(BENDS).flatMap((bendId) => forksOf(bendId).map((forkId) => ({ bendId, forkId })));

const randomPower = (random = Math.random, { alone = false } = {}) => findPower([LAWS, BENDS, SHAPES, REACTIONS, MOVEMENTS].map((list) => pick(Object.keys(list).filter((id) => !(alone && list[id].needsAlly)), random)).join("-"));

function samplePowers({ random = makeRandom(1), ...only } = {}) {
  const lists = [["laws", LAWS], ["bends", BENDS], ["shapes", SHAPES], ["reactions", REACTIONS], ["movements", MOVEMENTS]].map(([name, list]) => only[name] ?? Object.keys(list));
  const left = new Set(), pairOf = (i, a, j, b) => (i < j ? `${i}${a}|${j}${b}` : `${j}${b}|${i}${a}`);
  for (let i = 0; i < lists.length; i++) for (let j = i + 1; j < lists.length; j++) for (const a of lists[i]) for (const b of lists[j]) left.add(pairOf(i, a, j, b));
  const powers = [];
  for (const pair of left) {
    const parts = Array(lists.length).fill(null);
    for (const half of pair.split("|")) parts[half[0]] = half.slice(1);
    for (const i of parts.keys()) if (!parts[i]) {
      const worth = (id) => parts.filter((part, j) => part && left.has(pairOf(i, id, j, part))).length;
      const most = Math.max(...lists[i].map(worth));
      parts[i] = pick(lists[i].filter((id) => worth(id) === most), random);
    }
    parts.forEach((a, i) => parts.forEach((b, j) => i < j && left.delete(pairOf(i, a, j, b))));
    powers.push(findPower(parts.join("-")));
  }
  return powers;
}
