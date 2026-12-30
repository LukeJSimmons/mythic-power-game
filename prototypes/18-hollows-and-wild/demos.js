const DEMO_AT = { x: 7600, y: 4600 };
const DEMO_SECONDS = { law: 5, hit: 7, dash: 7, reaction: 9 };
const DEMO_STAND = { ring: 70, cone: 110, halo: 135, wall: 90, line: 210, throw: 230, wave: 170, loop: 170 };
const DEMO_PAIR = [["hound", 640, 520], ["hound", 800, 520]];

const demoShift = ({ x, y, ...rest }) => ({ ...rest, x: x + DEMO_AT.x - 700, y: y + DEMO_AT.y - 600 });
const demoSpot = ([kind, x, y, extra]) => {
  const at = demoShift({ x, y });
  const hp = extra?.weak ? 1 : 100;
  return [kind, at.x, at.y, { hp, maxHp: hp, ...extra }];
};

function demoStage(power, stepId) {
  const { shape, movement, reaction } = power;
  if (stepId === "law") return { start: { x: 720, y: 690 }, spots: DEMO_PAIR };
  const lesson = { hit: shape, dash: movement, reaction }[stepId].lesson;
  return { start: lesson.start ?? STAGE, spots: lesson.spots, ally: lesson.ally };
}

function demoInput(world, stepId, demo) {
  const { hero } = world, { shape, reaction } = hero.power;
  const input = { x: 0, y: 0, aim: hero.facing, distance: 200, hit: false, dash: false };
  const foe = nearestTo(hero, world.foes.filter((body) => !body.gone));
  if (stepId === "law" || !foe || demo.age < 0.6) return input;
  const away = gap(hero, foe), aim = angleTo(hero, foe);
  Object.assign(input, { aim, distance: away });
  const walk = (near) => {
    if (away <= near) return false;
    Object.assign(input, { x: Math.cos(aim), y: Math.sin(aim) });
    return true;
  };
  if (stepId === "hit") input.hit = !walk(DEMO_STAND[shape.name.toLowerCase()] ?? 110);
  if (stepId === "dash") {
    if (!demo.hits && !walk(DEMO_STAND[shape.name.toLowerCase()] ?? 110)) {
      input.hit = true;
      demo.hits = 1;
      demo.dashAt = demo.age + 0.9;
    }
    input.dash = demo.hits > 0 && demo.age > demo.dashAt;
    if (input.dash) Object.assign(demo, { dashAt: Infinity, endsAt: demo.age + 2.5 });
  }
  if (stepId === "reaction") {
    const near = reaction === REACTIONS.struck ? world.foes.find((body) => body.shootsAt) : reaction === REACTIONS.ally ? demo.ally : null;
    if (near && gap(hero, near) > 200) Object.assign(input, { x: Math.cos(angleTo(hero, near)), y: Math.sin(angleTo(hero, near)) });
    if (reaction === REACTIONS.struck || reaction === REACTIONS.ally || reaction === REACTIONS.impact) return input;
    if (reaction === REACTIONS.landing) input.dash = !walk(260);
    else if (reaction === REACTIONS.fallen) input.hit = !walk(DEMO_STAND[shape.name.toLowerCase()] ?? 110);
    else walk(reaction === REACTIONS.dodge && world.foes.some((body) => body.windupLeft > 0) ? 0 : 40);
    if (reaction === REACTIONS.dodge && world.foes.some((body) => body.windupLeft > 0)) Object.assign(input, { x: -Math.cos(aim), y: -Math.sin(aim) });
  }
  return input;
}

function demoBend(world, demo) {
  if (demo.age < demo.shoveAt) return;
  demo.shoveAt += 1.6;
  const { law } = world.hero, [low, high] = world.foes;
  for (const [foe, level, angle] of [[low, -world.hero.limit, Math.PI], [high, world.hero.limit, 0]]) {
    if (!foe || foe.gone) continue;
    world.change(foe, law, level, 1.5);
    world.push(foe, angle - Math.PI / 2, 260);
  }
}

function demoCrash(world, demo) {
  if (demo.age < demo.shoveAt) return;
  demo.shoveAt += 2.4;
  const [first, second] = world.foes;
  if (first && second) world.push(first, angleTo(first, second), 700 * first.mass);
}

function makeDemo(power, stepId, { limit = 0.8 } = {}) {
  const stage = demoStage(power, stepId), start = demoShift(stage.start);
  const place = { width: MAP.width, height: MAP.height, start, drops: [], rocks: [], posts: [] };
  const demo = { stepId, seconds: DEMO_SECONDS[stepId] };
  demo.restart = () => {
    const world = new World(power, { place, waves: false, practice: true, unbeatable: true, random: makeRandom(1) });
    world.limitOf = () => limit;
    world.think = (foe, dt) => world.rest(foe, dt);
    world.grow(1);
    const spots = stage.spots.map(demoSpot);
    const aimsAt = ({ shootsAt }) => shootsAt && { shootsAt: () => shootsAt({ hero: world.hero, ally }) };
    let ally = null;
    for (const spot of spots) Object.assign(spot[3], aimsAt(spot[3]));
    world.setLesson({ spots, start, ally: stage.ally && demoShift(stage.ally), done: () => false }, power);
    ally = world.ally;
    world.ally = null;
    Object.assign(demo, { world, ally, age: 0, hits: 0, dashAt: 0, endsAt: Infinity, shoveAt: 0.5, input: null });
  };
  demo.step = (dt) => {
    demo.age += dt;
    if (demo.age > Math.min(demo.seconds, demo.endsAt)) demo.restart();
    if (stepId === "law") demoBend(demo.world, demo);
    if (stepId === "reaction" && power.reaction === REACTIONS.impact) demoCrash(demo.world, demo);
    demo.world.step(dt, demo.input = demoInput(demo.world, stepId, demo));
  };
  demo.restart();
  return demo;
}

const demoSteps = ({ reaction, text }) => ["law", "hit", "dash", ...(reaction.lesson ? ["reaction"] : []), ...(text.tip ? ["tip"] : [])];

const demoPainterFor = () => class extends Painter {
  constructor(canvas, demo) {
    super(canvas);
    Object.assign(this, { demo, camera: null, seenWorld: null });
    this.follow();
  }

  resize() {
    const { canvas } = this, ratio = Math.min(2, window.devicePixelRatio || 1), wide = canvas.clientWidth, high = canvas.clientHeight;
    if (!wide || (this.wide === wide && this.high === high && this.ratio === ratio)) return;
    Object.assign(this, { wide, high, ratio });
    canvas.width = Math.round(wide * ratio);
    canvas.height = Math.round(high * ratio);
  }

  follow() {
    const { demo } = this;
    if (!demo) return;
    this.resize();
    const bodies = [demo.world.hero, ...demo.world.foes];
    const [left, right] = [Math.min, Math.max].map((most) => most(...bodies.map(({ x }) => x))), [top, low] = [Math.min, Math.max].map((most) => most(...bodies.map(({ y }) => y * PAINT_SQUASH)));
    const goal = { x: (left + right) / 2, y: (top + low) / 2 - 25, zoom: Math.min(1, this.wide / Math.max(420, right - left + 150), this.high / Math.max(250, low - top + 150)) };
    const isCut = this.seenWorld !== demo.world, ease = isCut ? 1 : 0.08, from = isCut ? goal : { ...this.camera, zoom: this.zoom };
    this.seenWorld = demo.world;
    this.camera = { x: from.x + (goal.x - from.x) * ease, y: from.y + (goal.y - from.y) * ease };
    this.zoom = from.zoom + (goal.zoom - from.zoom) * ease;
  }
};
if (typeof Painter !== "undefined") globalThis.DemoPainter = demoPainterFor();
