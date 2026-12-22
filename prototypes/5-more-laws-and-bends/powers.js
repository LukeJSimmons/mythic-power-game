function findPower(id) {
  const [lawId, bendId, shapeId = "cone", reactionId = "none"] = String(id).split("-");
  const known = [[LAWS, lawId], [BENDS, bendId], [SHAPES, shapeId], [REACTIONS, reactionId]].every(([list, key]) => Object.hasOwn(list, key));
  if (!known) return null;
  const law = LAWS[lawId], bend = BENDS[bendId], shape = SHAPES[shapeId], reaction = REACTIONS[reactionId];
  return {
    id: [lawId, bendId, shapeId, reactionId].join("-"), lawId, bendId, shapeId, reactionId, law, bend, shape, reaction,
    name: `${bend.name} ${law.noun}, ${shape.name.toLowerCase()}${reaction.suffix}`,
    text: { hit: bend.power(law), dash: bend.dash(law), shape: shape.text, reaction: reaction.text, harm: law.harm ?? "", tip: bend.tip?.(law) ?? "" },
  };
}

const allPowers = ({ shapes = Object.keys(SHAPES), reactions = Object.keys(REACTIONS) } = {}) =>
  Object.keys(LAWS).flatMap((law) => Object.keys(BENDS).flatMap((bend) => shapes.flatMap((shape) => reactions.map((reaction) => findPower([law, bend, shape, reaction].join("-"))))));
