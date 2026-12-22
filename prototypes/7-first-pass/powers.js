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

const allPowers = ({ shapes = Object.keys(SHAPES), reactions = Object.keys(REACTIONS), movements = Object.keys(MOVEMENTS) } = {}) =>
  Object.keys(LAWS).flatMap((law) => Object.keys(BENDS).flatMap((bend) => shapes.flatMap((shape) => reactions.flatMap((reaction) =>
    movements.map((movement) => findPower([law, bend, shape, reaction, movement].join("-")))))));

const forksOf = (bendId) => Object.keys(BENDS[bendId].forks ?? {});
const allForks = () => Object.keys(BENDS).flatMap((bendId) => forksOf(bendId).map((forkId) => ({ bendId, forkId })));

const randomPower = (random = Math.random) => findPower([LAWS, BENDS, SHAPES, REACTIONS, MOVEMENTS].map((list) => pick(Object.keys(list), random)).join("-"));
