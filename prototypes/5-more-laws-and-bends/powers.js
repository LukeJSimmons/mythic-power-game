function findPower(id) {
  const [lawId, bendId, shapeId = "cone", reactionId = "none", movementId = "rush"] = String(id).split("-");
  const known = [[LAWS, lawId], [BENDS, bendId], [SHAPES, shapeId], [REACTIONS, reactionId], [MOVEMENTS, movementId]].every(([list, key]) => Object.hasOwn(list, key));
  if (!known) return null;
  const law = LAWS[lawId], bend = BENDS[bendId], shape = SHAPES[shapeId], reaction = REACTIONS[reactionId], movement = MOVEMENTS[movementId];
  return {
    id: [lawId, bendId, shapeId, reactionId, movementId].join("-"), lawId, bendId, shapeId, reactionId, movementId, law, bend, shape, reaction, movement,
    name: `${bend.name} ${law.noun}, ${shape.name.toLowerCase()}${movement.suffix}${reaction.suffix}`,
    text: { hit: bend.power(law), dash: bend.dash(law), shape: shape.text, reaction: reaction.text, movement: movement.text, harm: law.harm ?? "", tip: bend.tip?.(law) ?? "" },
  };
}

const allPowers = ({ shapes = Object.keys(SHAPES), reactions = Object.keys(REACTIONS), movements = Object.keys(MOVEMENTS) } = {}) =>
  Object.keys(LAWS).flatMap((law) => Object.keys(BENDS).flatMap((bend) => shapes.flatMap((shape) => reactions.flatMap((reaction) =>
    movements.map((movement) => findPower([law, bend, shape, reaction, movement].join("-")))))));
