const REACTIONS = {
  none: { name: "None", suffix: "", text: "Nothing goes off by itself, but I hit faster.", hitWait: 0.7 },
  struck: {
    name: "Struck", suffix: ", when struck", text: "When I'm hurt, my hit goes off around me.", provoked: true,
    when: (hero, event, body) => event === "hurt" && body === hero,
  },
  fallen: {
    name: "Fall", suffix: ", when one falls", text: "When a foe falls, my hit goes off where it fell.",
    when: (hero, event) => event === "fell",
  },
  impact: {
    name: "Impact", suffix: ", on impact", text: "When anything crashes hard, my hit goes off there.",
    when: (hero, event) => event === "crashed",
  },
  ally: {
    name: "Ally", suffix: ", for allies", text: "When an ally is hurt near me, my hit goes off around them.", provoked: true, needsAlly: true,
    when: (hero, event, body) => event === "hurt" && body !== hero && gap(hero, body) < 320,
  },
};
