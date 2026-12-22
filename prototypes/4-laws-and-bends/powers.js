function findPower(id) {
  const [lawId, bendId] = String(id).split("-");
  if (!Object.hasOwn(LAWS, lawId) || !Object.hasOwn(BENDS, bendId)) return null;
  const law = LAWS[lawId], bend = BENDS[bendId];
  return { id, lawId, bendId, law, bend, name: `${bend.name} ${law.noun}`, text: { hit: bend.power(law), dash: bend.dash(law), tip: bend.tip?.(law) ?? "" } };
}

const allPowers = () => Object.keys(LAWS).flatMap((law) => Object.keys(BENDS).map((bend) => findPower(`${law}-${bend}`)));
