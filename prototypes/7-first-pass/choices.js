const CHOICES = {
  again: {
    name: "Again", text: "Every third hit lands twice.",
    struck(world, hero, due) {
      if (due.isAgain || due.reacting) return;
      hero.count = ((hero.count ?? 0) + 1) % 3;
      if (!hero.count) world.later.push({ ...due, at: world.time + 0.22, power: hero.power, isAgain: true });
    },
  },
  wake: {
    name: "Wake", text: "A moment after every dash, a hit goes off where I landed.",
    landed(world, hero) {
      const foe = nearestTo(hero, world.foes.filter(({ gone, under }) => !gone && !under));
      const angle = foe ? angleTo(hero, foe) : hero.facing;
      world.later.push({ at: world.time + 0.4, power: hero.power, hero, angle, area: world.areaOf(hero, angle, foe ? gap(hero, foe) : 60), isAgain: true });
    },
  },
  linger: { name: "Linger", text: "What my power does to foes lasts twice as long.", lasts: 2 },
  handover: {
    name: "Hand over", text: "When a foe falls, what my power did to it jumps to the nearest foe.",
    felled(world, hero, foe) {
      const next = nearestTo(foe, world.foes.filter((other) => other !== foe && !other.gone && gap(other, foe) < 320));
      if (!next) return;
      for (const [law, { by, target }] of Object.entries(foe.dials)) if (by === hero.id && Math.abs(target) > 0.3) {
        world.change(next, law, target, 3);
        world.flow(foe, next, target > 0 ? "high" : "low");
      }
      world.push(next, angleTo(foe, next), 200 * Math.sqrt(next.mass));
    },
  },
  outnumbered: {
    name: "Outnumbered", text: "I hit harder for every foe near me, up to twice as hard.",
    strength: (world, hero) => 1 + Math.min(1, 0.17 * foesNear(world, hero)),
  },
  duel: {
    name: "One on one", text: "I hit twice as hard when only one foe is near me.",
    strength: (world, hero) => (foesNear(world, hero) <= 1 ? 2 : 1),
  },
  wind: {
    name: "Second wind", text: "Once in each place, when I'd fall, I get back up and throw everyone back.",
    falls(world, hero) {
      if (hero.windAt === world.stage) return false;
      hero.windAt = world.stage;
      getUp(world, hero, 0.5);
      world.mark({ type: "word", body: hero, text: "Second wind!", tone: "react", life: 1.2 });
      return true;
    },
  },
  thirst: { name: "Thirst", text: "Every foe I fell heals me.", felled(world, hero) { heal(hero, 7); } },
};

const OFFERS = [["again", "wake"], ["linger", "handover"], ["outnumbered", "duel"], ["wind", "thirst"]];

const foesNear = (world, hero) => world.foes.filter((foe) => !foe.gone && gap(foe, hero) < 260).length;
const cleanPicks = (picks) => (Array.isArray(picks) ? picks.filter((id, i) => OFFERS[i]?.includes(id)) : []);

function offerFor({ picks = [], won = 0 }) {
  const pair = picks.length < won && OFFERS[picks.length];
  if (!pair) return null;
  return { id: `growth-${picks.length + 1}`, title: "Your power grows", text: "Choose one. It stays with you, whatever power you have.", choices: pair.map((id) => ({ id, name: CHOICES[id].name, text: CHOICES[id].text })) };
}

function pickOffer(seat, { offer, choice }) {
  const now = offerFor(seat);
  if (!now || now.id !== offer || !now.choices.some(({ id }) => id === choice)) return false;
  seat.picks = [...(seat.picks ?? []), choice];
  return true;
}

function wonAgain(seat, startedAt) {
  if (levelAt(startedAt) >= GROWTH.full - 1e-9) seat.won = Math.min(OFFERS.length, (seat.won ?? 0) + 1);
}

function choicesOf(hero, way) { return (hero?.picks ?? []).map((id) => CHOICES[id]).filter((choice) => choice?.[way] !== undefined); }
