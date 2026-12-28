const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");

const source = fs.readFileSync(path.join(__dirname, "sound.js"), "utf8");

class FakeContext {
  constructor() {
    Object.assign(this, { currentTime: 0, sampleRate: 100, state: "running", destination: {}, started: [], playing: new Set() });
    FakeContext.last = this;
  }
  param() {
    const param = { value: 0, peak: 0, cancelScheduledValues() {} };
    param.setValueAtTime = param.linearRampToValueAtTime = param.exponentialRampToValueAtTime = (value) => {
      assert.ok(Number.isFinite(value));
      Object.assign(param, { value, peak: Math.max(param.peak, value) });
    };
    return param;
  }
  node() {
    const node = { gain: this.param(), frequency: this.param(), Q: this.param(), pan: this.param(), threshold: this.param(), connect: (to) => { node.to = to; }, disconnect() {} };
    return node;
  }
  source() {
    const node = this.node();
    node.start = () => { this.started.push(node); this.playing.add(node); };
    node.stop = (at) => { if (at === undefined) this.playing.delete(node); };
    return node;
  }
  loudest() { return Math.max(0, ...this.started.map((node) => { while (!node.gain.peak) node = node.to; return node.gain.peak; })); }
  createGain() { return this.node(); }
  createDynamicsCompressor() { return this.node(); }
  createBiquadFilter() { return this.node(); }
  createStereoPanner() { return this.node(); }
  createOscillator() { return this.source(); }
  createBufferSource() { return this.source(); }
  createBuffer() { return { getChannelData: () => new Float32Array(100) }; }
  resume() { this.state = "running"; return Promise.resolve(); }
}

function setUp(Context = FakeContext) {
  const warnings = [];
  const context = vm.createContext({
    AudioContext: Context, console: { warn: (...words) => warnings.push(words) },
    GROW: { levelOf: (hero) => hero.level }, MAP: { isHome: () => true, dangerAt: () => 0 },
  });
  vm.runInContext(source, context);
  const { SOUND, SoundWatch } = vm.runInContext("({ SOUND, SoundWatch })", context);
  const hero = { kind: "hero", x: 0, y: 0, hp: 100, level: 1, pack: {}, ready: {} };
  const world = { time: 1, hero, bodies: [hero], marks: [], stores: {}, gust: null };
  const add = (kind, extra) => { const body = { kind, x: 10, y: 0, hp: 10, ...extra }; world.bodies.push(body); return body; };
  const remove = (body) => { body.gone = true; world.bodies = world.bodies.filter((one) => one !== body); };
  return { SOUND, watch: new SoundWatch(), world, hero, add, remove, warnings };
}
const types = (watch, world) => Array.from(watch.notice(world), ({ type }) => type);

test("what is already there when the world is first seen stays quiet", () => {
  const { watch, world } = setUp();
  world.marks.push({ type: "fan", warning: true, x: 0, y: 0 });
  assert.deepEqual(types(watch, world), []);
  assert.deepEqual(types(watch, world), []);
});

test("a tree knocks, creaks and then thuds, once each", () => {
  const { watch, world, add, remove } = setUp(), tree = add("tree");
  watch.notice(world);
  tree.hp = 5;
  assert.deepEqual(types(watch, world), ["knock"]);
  Object.assign(tree, { hp: Infinity, fallAge: 0 });
  assert.deepEqual(types(watch, world), ["creak"]);
  assert.deepEqual(types(watch, world), []);
  remove(tree);
  assert.deepEqual(types(watch, world), ["thud"]);
  assert.deepEqual(types(watch, world), []);
});

test("crops, fish and rocks each break with their own sound", () => {
  for (const [kind, sound] of [["crop", "rustle"], ["fish", "splash"], ["boulder", "crack"]]) {
    const { watch, world, add, remove } = setUp(), body = add(kind);
    watch.notice(world);
    remove(body);
    assert.deepEqual(types(watch, world), [sound]);
  }
});

test("things that only fall asleep make no sound", () => {
  const { watch, world, add } = setUp();
  add("boulder");
  watch.notice(world);
  world.bodies = [world.hero];
  assert.deepEqual(types(watch, world), []);
});

test("picking up, storing, levelling, hitting and dashing are noticed", () => {
  const { watch, world, hero } = setUp();
  watch.notice(world);
  hero.pack = { wood: 2 };
  assert.deepEqual(types(watch, world), ["pickup"]);
  Object.assign(world, { stores: { wood: 2 } });
  hero.pack = {};
  assert.deepEqual(types(watch, world), ["store"]);
  hero.level = 2;
  assert.deepEqual(types(watch, world), ["level"]);
  hero.ready = { hit: 1.4 };
  assert.deepEqual(types(watch, world), ["swing"]);
  hero.ready = { hit: 1.4, dash: 2 };
  assert.deepEqual(types(watch, world), ["dash"]);
});

test("a foe's wind up warns once, and a gust blows once", () => {
  const { watch, world } = setUp();
  watch.notice(world);
  world.marks.push({ type: "fan", warning: true, x: 0, y: 0, born: 1 });
  assert.deepEqual(types(watch, world), ["warning"]);
  world.gust = { from: 2, until: 5, strength: 1 };
  const [wind] = watch.notice(world);
  assert.deepEqual([wind.type, wind.wait, wind.lasts], ["wind", 1, 3]);
  assert.deepEqual(types(watch, world), []);
});

test("never more than eight voices, and a warning still gets through", () => {
  const { SOUND, world, add, hero } = setUp();
  SOUND.start();
  const bodies = ["tree", "boulder", "fish"].map((kind) => add(kind)), foe = add("hound", { isHostile: true });
  SOUND.hear(world);
  const { playing } = FakeContext.last;
  for (const body of [...bodies, foe]) body.hp = 1;
  hero.ready = { hit: 3, dash: 3 };
  SOUND.hear(world);
  assert.ok(playing.size > 3 && playing.size <= 6);
  world.marks.push({ warning: true, x: 0, y: 0 });
  hero.level = 2;
  const before = FakeContext.last.started.length;
  SOUND.hear(world);
  assert.equal(FakeContext.last.started.length - before, 6);
  assert.ok(playing.size <= 8);
});

test("sounds are quieter further away, and silent far off", () => {
  const loudness = (x) => {
    const { SOUND, world, add } = setUp(), rock = add("boulder", { x });
    SOUND.start();
    SOUND.hear(world);
    rock.hp = 1;
    SOUND.hear(world);
    return FakeContext.last.loudest();
  };
  assert.ok(loudness(20) > loudness(500));
  assert.equal(loudness(3000), 0);
});

test("a bigger blow sounds louder and deeper", () => {
  const strike = (left) => {
    const { SOUND, world, add } = setUp(), foe = add("hound", { hp: 40, isHostile: true });
    SOUND.start();
    SOUND.hear(world);
    foe.hp = left;
    SOUND.hear(world);
    return { loud: FakeContext.last.loudest(), pitch: FakeContext.last.started[0].frequency.peak };
  };
  const small = strike(37), large = strike(12);
  assert.ok(large.loud > small.loud * 1.3);
  assert.ok(large.pitch < small.pitch);
});

test("the same sound over and over grows quieter, and rests back to full", () => {
  const { SOUND, world, add } = setUp(), foe = add("hound", { hp: 1000, isHostile: true });
  SOUND.start();
  SOUND.hear(world);
  const context = FakeContext.last, strike = (at) => {
    context.currentTime = at;
    context.started.length = 0;
    foe.hp -= 14;
    SOUND.hear(world);
    return context.loudest();
  };
  const first = strike(1);
  let last = 0;
  for (let i = 1; i <= 24; i++) last = strike(1 + i * 0.3);
  assert.ok(last < first * 0.85, `${first} then ${last}`);
  assert.ok(strike(40) > last);
});

test("turning something high, low or marked, and a reaction, can each be heard", () => {
  for (const [mark, sound] of [[{ type: "flow", tone: "high" }, "lift"], [{ type: "flow", tone: "low" }, "sink"], [{ type: "flow", tone: "power" }, "tick"], [{ type: "pulse", tone: "react", x: 0, y: 0 }, "answer"]]) {
    const { watch, world } = setUp();
    watch.notice(world);
    world.marks.push({ from: world.hero, to: world.hero, ...mark });
    assert.deepEqual(types(watch, world), [sound]);
  }
});

test("mute stops everything at once, and nothing piles up for later", () => {
  const { SOUND, world, add } = setUp(), rock = add("boulder");
  SOUND.start();
  SOUND.hear(world);
  rock.hp = 8;
  SOUND.hear(world);
  const context = FakeContext.last, { master } = SOUND.player;
  assert.ok(context.playing.size);
  SOUND.mute(true);
  assert.equal(context.playing.size, 0);
  assert.equal(master.gain.value, 0);
  const before = context.started.length;
  rock.hp = 5;
  SOUND.hear(world);
  SOUND.mute(false);
  SOUND.hear(world);
  assert.equal(context.started.length, before);
  assert.ok(master.gain.value > 0);
});

test("a plucked note comes now and then at home", () => {
  const { SOUND, world } = setUp();
  SOUND.start();
  for (let second = 0; second < 60; second++) {
    FakeContext.last.currentTime = second;
    SOUND.hear(world);
  }
  const { length } = FakeContext.last.started;
  assert.ok(length >= 5 && length <= 18, `${length} notes`);
});

test("no audio, or audio that fails, never throws", () => {
  for (const Context of [undefined, class { constructor() { throw new Error("no sound card"); } }]) {
    const { SOUND, world } = setUp(Context);
    SOUND.mute(true);
    SOUND.start();
    SOUND.hear(world);
    SOUND.mute(false);
    SOUND.hear(world);
  }
});

test("the real valley is heard without trouble", () => {
  require("./load.js");
  const { SOUND, warnings } = setUp(), real = new Valley(findPower("weight") ?? randomPower(makeRandom(3)), { random: makeRandom(3) });
  const tree = MAP.things(makeRandom(3)).find(({ kind }) => kind === "tree");
  Object.assign(real.hero, { x: tree.x + 45, y: tree.y });
  SOUND.start();
  for (let i = 0; i < 900; i++) {
    real.step(1 / 60, { x: 0, y: 0, aim: Math.PI, distance: 45, hit: true, dash: false });
    FakeContext.last.currentTime += 1 / 60;
    SOUND.hear(real);
  }
  assert.deepEqual(warnings, []);
  assert.ok(FakeContext.last.started.length > 5);
});
