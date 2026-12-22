const REACTIONS = {
  none: { name: "None", suffix: "", text: "Nothing goes off by itself, but I hit faster.", hitWait: 0.7, mastered: "You hit twice as fast", masteredWait: 0.35 },
  struck: {
    name: "Struck", suffix: ", when struck", text: "When I'm hurt, my hit goes off around me.", mastered: "When you're hurt, your hit goes off twice", provoked: true,
    when: (hero, event, body) => event === "hurt" && body === hero,
    lesson: { todo: "Let the archer's arrow hit you.", spots: [["archer", 1110, 830, { shootsAt: (world) => world.hero }], ["hound", 815, 790], ["hound", 830, 885]] },
  },
  fallen: {
    name: "Fall", suffix: ", when one falls", text: "When a foe falls, my hit goes off where it fell.", mastered: "When a foe falls, your hit goes off twice",
    when: (hero, event) => event === "fell",
    lesson: { todo: "Fell the weak one and watch its neighbours.", spots: [["hound", 980, 830, { weak: true }], ["hound", 1035, 790], ["hound", 1035, 870]] },
  },
  impact: {
    name: "Impact", suffix: ", on impact", text: "When anything crashes hard, my hit goes off there.", mastered: "When anything crashes, your hit goes off twice",
    when: (hero, event) => event === "crashed",
    lesson: { todo: "Dash at the nearest foe.", spots: [["hound", 985, 830], ["hound", 1050, 830], ["hound", 1055, 790], ["hound", 1055, 870]] },
  },
  ally: {
    name: "Ally", suffix: ", for allies", text: "When an ally is hurt near me, my hit goes off around them.", mastered: "When an ally is hurt, your hit goes off twice", provoked: true, needsAlly: true,
    when: (hero, event, body) => event === "hurt" && body !== hero && gap(hero, body) < 320,
    lesson: { todo: "Stay near your ally while the archer shoots them.", ally: { x: 1000, y: 830 }, spots: [["archer", 1220, 830, { shootsAt: (world) => world.ally }], ["hound", 955, 775], ["hound", 950, 885]] },
  },
  dodge: {
    name: "Dodge", suffix: ", on a dodge", text: "When a foe strikes at me and misses, my hit goes off around me.", mastered: "When a foe misses you, your hit goes off twice", provoked: true,
    when: (hero, event, body) => event === "missed" && body === hero,
    lesson: { todo: "Walk close to the foe on the right. When it's ringed in red, step away.", start: { x: 880, y: 830 }, spots: [["hound", 1080, 830, { shootsAt: (world) => world.hero }], ["hound", 940, 740], ["hound", 940, 920]] },
  },
  still: {
    name: "Stillness", suffix: ", when still", text: "When I stop and stand still for a moment, my hit goes off around me.", mastered: "When you stand still, your hit goes off twice",
    when: (hero, event, body) => event === "stood" && body === hero,
    lesson: { todo: "Walk in between the foes, then stand still.", start: { x: 880, y: 830 }, spots: [["hound", 1050, 780], ["hound", 1050, 880]] },
  },
  landing: {
    name: "Landing", suffix: ", when I land", text: "When my dash ends, my hit goes off there.", mastered: "When your dash ends, your hit goes off twice",
    when: (hero, event, body) => event === "dashed" && body === hero,
    lesson: { todo: "Dash at the nearest foe.", start: { x: 880, y: 830 }, spots: [["hound", 1040, 830], ["hound", 1080, 780], ["hound", 1080, 880]] },
  },
  crowd: {
    name: "Crowd", suffix: ", when crowded", text: "While three foes or more are close to me, my hit keeps going off around me.", mastered: "While foes crowd you, your hit goes off twice as often",
    when: (hero, event, body) => event === "crowded" && body === hero,
    lesson: { todo: "Walk in among all three.", start: { x: 860, y: 830 }, spots: [["hound", 1060, 780], ["hound", 1060, 880], ["hound", 1110, 830]] },
  },
};
