const HANDS = {
  keys: { move: "Move with W A S D", hit: "Click to hit", dash: "Space or right click to dash", words: KEYS },
  touch: { move: "Drag the left side to move", hit: "Press Hit. Drag it to aim", dash: "Press Dash", words: { ...TOUCH, move: "Drag the left side to move." } },
  pad: { move: "Move with the left stick", hit: "Right trigger to hit. Aim with the right stick", dash: "A to dash", words: { move: "Move with the left stick.", hit: "pull the right trigger", dash: "press A" } },
};
const COACH = { walk: 0.5, tip: 10, react: 6, sees: 420 };

// Teaches one thing at a time during real play, and moves on as soon as you've done it.
class Coach {
  constructor({ knowsMoving = false, known = [], learned = () => {} } = {}) {
    Object.assign(this, { knowsMoving, known: new Set(known), learned, powerId: null, step: null });
  }

  begin(power) {
    this.powerId = [power.lawId, power.bendId, power.shapeId, power.reactionId, power.movementId].join("-");
    Object.assign(this, { walked: 0, shownFor: 0, reactFor: 0, hasReacted: false });
    this.step = !this.knowsMoving ? "move" : this.known.has(this.powerId) ? null : "hit";
  }

  go(step) { Object.assign(this, { step, shownFor: 0 }); }

  take(events, world, input, passed) {
    const { hero } = world;
    if (!hero?.power) return;
    const id = [hero.power.lawId, hero.power.bendId, hero.power.shapeId, hero.power.reactionId, hero.power.movementId].join("-");
    if (id !== this.powerId) this.begin(hero.power);
    this.shownFor += passed;
    this.reactFor = Math.max(0, this.reactFor - passed);
    if (!this.step) return;
    if (!this.hasReacted && events.some(({ type }) => type === "react") && hero.power.reaction.when && (hero.ready?.reaction ?? 0) > world.time) Object.assign(this, { hasReacted: true, reactFor: COACH.react });
    if (this.step === "move") {
      if (input?.x || input?.y) this.walked += passed;
      if (this.walked < COACH.walk) return;
      this.knowsMoving = true;
      this.go(this.known.has(this.powerId) ? null : "hit");
      this.learned(this);
    } else if (this.step === "hit") {
      const isMine = events.some(({ type, mine }) => type === "swing" && mine);
      if (isMine) this.swungAt = world.time;
      if (world.time - (this.swungAt ?? -9) < 1 && events.some(({ type, mine }) => type === "hurt" || (type === "law" && !mine))) this.go("dash");
    } else if (this.step === "dash") {
      if (events.some(({ type, mine }) => type === "dash" && mine)) this.go("tip");
    } else if (this.step === "tip" && this.shownFor > COACH.tip) {
      this.known.add(this.powerId);
      this.go(null);
      this.learned(this);
    }
  }

  says(world, device) {
    const hands = HANDS[device] ?? HANDS.keys, { power } = world.hero ?? {};
    if (!power || world.hero.down || world.training) return null;
    if (this.reactFor > 0) return { title: `${power.reaction.name} went off by itself`, text: power.text.reaction };
    if (this.step === "move") return { title: hands.move, text: "" };
    const isNear = world.foes.some((foe) => gap(foe, world.hero) < COACH.sees);
    if (!isNear) return null;
    if (this.step === "hit") return { title: hands.hit, text: power.text.hit };
    if (this.step === "dash") return { title: hands.dash, text: power.text.dash };
    if (this.step === "tip") return { title: "Now try this", text: power.text.tip };
    return null;
  }
}
