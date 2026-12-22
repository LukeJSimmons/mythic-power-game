const KEYS = { move: "Move with W A S D.", hit: "click", dash: "right click or press Space" };
const TOUCH = { move: "Drag anywhere to move.", hit: "press Hit", dash: "press Dash" };
const STAGE = { x: 800, y: 520 };

function lessonsFor({ law, bend, fork, shape, reaction, movement, text }, { greet = false, keys = KEYS } = {}) {
  const react = reaction.lesson;
  return [
    greet && { title: "Move", todo: keys.move, why: "Nothing here can hurt you.", spots: [], start: STAGE, done: ({ seen }) => seen.moved > 0.6 },
    { title: "Hit", todo: `Walk up to a foe, aim at it and ${keys.hit}.`, why: text.hit, spots: bend.spots, start: STAGE, done: ({ seen }) => seen.hits > 0 },
    { title: `Your dash: ${movement.name}`, why: text.movement, ...movement.lesson, todo: movement.lesson.todo(keys.dash) },
    { title: "Dash with your power", todo: `Hit a foe, then ${keys.dash}.`, why: text.dash, spots: bend.spots, start: STAGE, done: ({ seen }) => seen.dashes > 0 },
    fork && { title: `Your choice: ${fork.name}`, why: fork.text, spots: bend.spots, start: STAGE, ...fork.lesson, done: ({ seen }) => seen.fork },
    { title: "Make it hurt", todo: text.tip, why: text.harm, spots: law.spots, start: STAGE, done: ({ stats }) => law.causes.some((cause) => stats[cause] > 0) },
    { title: `Your shape: ${shape.name}`, todo: shape.lesson.todo, why: text.shape, ...shape.lesson, done: ({ seen }) => seen.most >= shape.lesson.spots.length },
    react && { title: `Your reaction: ${reaction.name}`, why: text.reaction, start: { x: 880, y: 830 }, ...react, done: ({ reactions }) => reactions > 0 },
    {
      title: "Open range", todo: "Try anything. It all resets itself.", why: "Foes go back to their places once you leave them alone.", range: true,
      start: { x: 680, y: 620 }, spots: [...law.spots, ...shape.lesson.spots, ...movement.lesson.spots, ...(react?.spots ?? [])], ally: react?.ally,
      signs: [{ x: 960, y: 395, text: law.name }, { x: 400, y: 690, text: shape.name }, { x: 470, y: 420, text: movement.name }, ...(react ? [{ x: 1000, y: 730, text: reaction.name }] : [])],
      done: () => false,
    },
  ].filter(Boolean);
}
