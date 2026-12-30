const SOUND_LIMITS = { voices: 8, spare: 2, lead: 0.02, tail: 0.02, air: 2, far: 260, least: 0.06, pan: 700, volume: 0.55, wound: 0.5, blow: 14, tires: 4, weary: 0.55 };
const SOUND_TUNES = { home: [294, 330, 370, 440, 494, 587], wild: [220, 262, 294, 330, 392], dark: [110, 131, 147, 156] };
const SOUND_RESTS = { home: [3.5, 5], away: [9, 9] };

const SOUND_KINDS = {
  knock: { every: 0.06, play: ({ tone, hiss }) => { tone({ from: 235, to: 165, time: 0.11, gain: 0.3 }); hiss({ from: 900, to: 620, time: 0.04, gain: 0.16, sharp: 3 }); } },
  creak: { every: 0.15, play: ({ tone }) => tone({ type: "sawtooth", from: 34, to: 72, time: 0.75, gain: 0.3, swell: 0.3, band: 520, sharp: 5 }) },
  thud: { every: 0.1, play: ({ tone, hiss }) => { tone({ from: 98, to: 42, time: 0.32, gain: 0.5 }); hiss({ from: 700, to: 180, time: 0.26, gain: 0.2 }); } },
  rustle: { every: 0.07, play: ({ hiss }) => hiss({ from: 2300, to: 3500, time: 0.16, gain: 0.13, swell: 0.04 }) },
  splash: { every: 0.12, play: ({ tone, hiss }) => { hiss({ from: 1500, to: 480, time: 0.32, gain: 0.24, swell: 0.02 }); tone({ from: 330, to: 620, time: 0.09, gain: 0.09, after: 0.09 }); } },
  clack: { every: 0.06, play: ({ tone, hiss }) => { tone({ type: "triangle", from: 780, to: 640, time: 0.05, gain: 0.16, soft: 1800 }); hiss({ from: 2100, to: 1500, time: 0.035, gain: 0.2, sharp: 2 }); } },
  saw: { every: 0.08, play: ({ tone, hiss }) => { hiss({ from: 3200, to: 1300, time: 0.2, gain: 0.22, sharp: 2 }); tone({ type: "sawtooth", from: 190, to: 130, time: 0.16, gain: 0.12, band: 900, sharp: 3 }); } },
  crack: { every: 0.1, play: ({ tone, hiss }) => { hiss({ from: 1900, to: 320, time: 0.22, gain: 0.32 }); tone({ from: 150, to: 62, time: 0.2, gain: 0.34 }); } },
  pickup: { every: 0.07, play: ({ tone }) => tone({ type: "triangle", from: 494, to: 498, time: 0.2, gain: 0.15, soft: 1500 }) },
  store: { every: 0.3, play: ({ tone }) => { tone({ type: "triangle", from: 294, to: 294, time: 0.26, gain: 0.16, soft: 1200 }); tone({ type: "triangle", from: 440, to: 440, time: 0.34, gain: 0.14, soft: 1200, after: 0.1 }); } },
  level: { every: 0.5, isUrgent: true, isSteady: true, play: ({ tone }) => [294, 370, 440, 587].forEach((note, i) => tone({ type: "triangle", from: note, to: note, time: 0.9, gain: 0.12, soft: 1700, after: i * 0.12 })) },
  swing: { every: 0.09, play: ({ hiss }) => hiss({ from: 480, to: 1000, time: 0.09, gain: 0.09, swell: 0.02 }) },
  hit: { every: 0.05, play: ({ tone, hiss }) => { tone({ from: 185, to: 84, time: 0.13, gain: 0.36 }); hiss({ from: 1100, to: 420, time: 0.06, gain: 0.18 }); } },
  ouch: { every: 0.12, isUrgent: true, play: ({ tone, hiss }) => { tone({ type: "triangle", from: 165, to: 72, time: 0.22, gain: 0.42, soft: 700 }); hiss({ from: 600, to: 260, time: 0.1, gain: 0.2 }); } },
  fell: { every: 0.1, play: ({ tone, hiss }) => { tone({ type: "triangle", from: 247, to: 98, time: 0.28, gain: 0.24, soft: 900 }); hiss({ from: 700, to: 220, time: 0.2, gain: 0.12 }); } },
  dash: { every: 0.1, play: ({ hiss }) => hiss({ from: 320, to: 1150, time: 0.22, gain: 0.2, swell: 0.05 }) },
  thump: { every: 0.12, play: ({ tone }) => tone({ from: 112, to: 50, time: 0.2, gain: 0.32 }) },
  warning: { every: 0.12, isUrgent: true, isSteady: true, carries: 2, play: ({ tone }) => { tone({ type: "triangle", from: 147, to: 147, time: 0.16, gain: 0.34, soft: 900 }); tone({ type: "triangle", from: 196, to: 196, time: 0.26, gain: 0.34, soft: 900, after: 0.13 }); } },
  lift: { every: 0.22, play: ({ tone }) => tone({ type: "triangle", from: 330, to: 466, time: 0.15, gain: 0.1, soft: 1500, swell: 0.02, after: 0.03 }) },
  sink: { every: 0.22, play: ({ tone }) => tone({ type: "triangle", from: 349, to: 233, time: 0.17, gain: 0.11, soft: 1200, swell: 0.02, after: 0.03 }) },
  tick: { every: 0.15, play: ({ tone }) => tone({ type: "triangle", from: 587, to: 580, time: 0.07, gain: 0.08, soft: 1900, after: 0.03 }) },
  answer: { every: 0.2, isSteady: true, play: ({ tone }) => { tone({ type: "triangle", from: 440, to: 440, time: 0.1, gain: 0.13, soft: 1700 }); tone({ type: "triangle", from: 659, to: 659, time: 0.16, gain: 0.12, soft: 1700, after: 0.06 }); } },
  wind: { every: 0.5, play: ({ hiss }, { wait, lasts, strength }) => hiss({ from: 260, to: 620, time: lasts, gain: 0.24 * strength, swell: lasts * 0.4, sharp: 1.2, after: wait }) },
  pluck: { every: 1, play: ({ tone }, { note }) => tone({ type: "triangle", from: note, to: note * 0.998, time: 1.5, gain: 0.075, soft: note * 3.5 }) },
};
const SOUND_BROKEN = { boulder: "crack", crop: "rustle", soil: "rustle", fish: "splash" };
const SOUND_STRUCK = { tree: "knock", log: "knock", boulder: "clack", fish: "splash" };
const SOUND_WORKED = { sawbench: "saw", kiln: "clack", loom: "rustle", rack: "rustle", joiner: "knock" };
const SOUND_PULSES = { crash: "thump", shock: "thump", foe: "thump", react: "answer" };
const SOUND_FLOWS = { high: "lift", low: "sink", power: "tick" };
const soundBulk = ({ size = 1, scale = 1 }) => Math.max(0.3, Math.min(2, size * scale));

const soundTotal = (goods) => Object.values(goods ?? {}).reduce((sum, count) => sum + count, 0);

class SoundWatch {
  notice(world) {
    const { hero } = world, events = [];
    const isNew = this.world !== world || this.hero !== hero;
    if (isNew) Object.assign(this, { world, hero, marks: new WeakSet(), known: new WeakMap(), bodies: [], own: null, gust: null });
    const tell = (type, { x, y } = hero, extra) => { if (!isNew) events.push({ type, x, y, ...extra }); };
    for (const mark of world.marks) this.readMark(mark, tell);
    for (const body of this.bodies) if (body.gone) this.readGone(body, tell);
    for (const body of world.bodies) this.readBody(body, hero, tell);
    this.bodies = world.bodies;
    if (hero) this.readHero(world, hero, tell);
    if (world.gust && world.gust !== this.gust) {
      const { from = world.time, until = from + 2, strength = 1 } = world.gust, wait = Math.max(0, from - world.time);
      if (until > world.time) tell("wind", hero, { wait, lasts: Math.max(0.3, until - world.time - wait), strength });
    }
    this.gust = world.gust;
    return events;
  }

  readMark(mark, tell) {
    if (this.marks.has(mark)) return;
    this.marks.add(mark);
    if (mark.warning) tell("warning", mark);
    else if (mark.type === "pulse" && SOUND_PULSES[mark.tone]) tell(SOUND_PULSES[mark.tone], mark);
    else if (mark.type === "chips") tell(SOUND_WORKED[mark.kind] ?? "knock", mark);
    else if (mark.type === "yield") tell("answer", mark);
    else if (mark.type === "flow" && SOUND_FLOWS[mark.tone]) tell(SOUND_FLOWS[mark.tone], mark.to);
  }

  readGone(body, tell) {
    const before = this.known.get(body);
    if (!before || before.isGone) return;
    before.isGone = true;
    if (body.kind === "tree" && before.isFalling) tell("thud", body, { big: soundBulk(body) });
    else if (body.kind === "log" && !(body.hp > 0)) tell("knock", body);
    else if (body.isHostile && !(body.hp > 0)) tell("fell", body, { big: soundBulk(body) });
    else if (SOUND_BROKEN[body.kind]) tell(SOUND_BROKEN[body.kind], body, { big: soundBulk(body) });
  }

  readBody(body, hero, tell) {
    const isFalling = body.fallAge !== undefined, before = this.known.get(body);
    if (!before) return void this.known.set(body, { hp: body.hp, isFalling, isDry: Boolean(body.flopping) });
    if (isFalling && !before.isFalling) tell("creak", body);
    if (body.flopping && !before.isDry) tell("splash", body);
    if (before.hp - body.hp >= SOUND_LIMITS.wound) {
      const type = body === hero ? "ouch" : body.isHostile || body.kind === "hero" ? "hit" : SOUND_STRUCK[body.kind];
      if (type) tell(type, body, { big: Math.max(0.3, Math.min(2, (before.hp - body.hp) / SOUND_LIMITS.blow)) });
    }
    Object.assign(before, { hp: body.hp, isFalling, isDry: Boolean(body.flopping) });
  }

  readHero(world, hero, tell) {
    const now = { pack: soundTotal(hero.pack), stores: soundTotal(hero.stores), level: GROW.levelOf(hero), hit: hero.ready?.hit ?? 0, dash: hero.ready?.dash ?? 0 };
    const before = this.own ?? now;
    if (now.level > before.level) tell("level");
    if (now.stores > before.stores) tell("store");
    else if (now.pack > before.pack) tell("pickup");
    if (now.hit > before.hit + 0.05) tell("swing");
    if (now.dash > before.dash + 0.05) tell("dash");
    this.own = now;
  }
}

class SoundPlayer {
  constructor(context) {
    Object.assign(this, { context, voices: new Set(), last: {}, worn: {}, pluckAt: context.currentTime + 2 });
    this.master = context.createGain();
    const press = context.createDynamicsCompressor();
    press.threshold.value = -18;
    this.master.connect(press);
    press.connect(context.destination);
    this.air = context.createBuffer(1, context.sampleRate, context.sampleRate);
    const data = this.air.getChannelData(0);
    for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
  }

  mute(isMuted) {
    const { gain } = this.master, now = this.context.currentTime;
    gain.cancelScheduledValues(now);
    gain.setValueAtTime(isMuted ? 0 : SOUND_LIMITS.volume, now);
    if (isMuted) for (const voice of [...this.voices]) this.drop(voice);
  }

  drop(voice) {
    this.voices.delete(voice);
    voice.source.stop();
    voice.volume.disconnect();
  }

  play(event, hero) {
    const sound = SOUND_KINDS[event.type], now = this.context.currentTime;
    const away = hero ? Math.hypot(event.x - hero.x, event.y - hero.y) : 0;
    const loud = 1 / (1 + (away / (SOUND_LIMITS.far * (sound.carries ?? 1))) ** 2);
    if (!(loud >= SOUND_LIMITS.least) || now - (this.last[event.type] ?? -9) < sound.every) return;
    const rested = (now - (this.last[event.type] ?? -99)) / SOUND_LIMITS.tires, worn = this.worn[event.type] = Math.max(0, Math.min(1, (this.worn[event.type] ?? 0) + 0.12 - rested));
    this.last[event.type] = now;
    const side = hero ? Math.max(-0.7, Math.min(0.7, (event.x - hero.x) / SOUND_LIMITS.pan)) : 0;
    const big = event.big ?? 1, isTuned = sound.isSteady || event.type === "pluck";
    const voice = { side, isUrgent: sound.isUrgent, tune: isTuned ? 1 : (0.92 + Math.random() * 0.16) * big ** -0.22, loud: loud * (isTuned ? 1 : (0.85 + Math.random() * 0.3) * Math.min(1.3, big ** 0.4)) * (sound.isUrgent ? 1 : 1 - worn * (1 - SOUND_LIMITS.weary)) };
    sound.play({ tone: (shape) => this.voice(false, shape, voice), hiss: (shape) => this.voice(true, shape, voice) }, event);
  }

  hasRoom(isUrgent) {
    const { voices, context } = this;
    for (const voice of voices) if (voice.ends < context.currentTime) voices.delete(voice);
    if (voices.size < SOUND_LIMITS.voices - (isUrgent ? 0 : SOUND_LIMITS.spare)) return true;
    const spare = isUrgent && [...voices].find((voice) => !voice.isUrgent);
    if (spare) this.drop(spare);
    return Boolean(spare);
  }

  voice(isHiss, { type = "sine", from, to, time, gain, after = 0, swell = 0.005, soft, band, sharp = 0.9 }, { side, isUrgent, tune, loud }) {
    if (!this.hasRoom(isUrgent)) return;
    const { context } = this, at = context.currentTime + SOUND_LIMITS.lead + after, ends = at + time, peak = gain * loud * (isHiss ? SOUND_LIMITS.air : 1);
    const source = isHiss ? context.createBufferSource() : context.createOscillator(), volume = context.createGain();
    const filter = (isHiss || soft || band) && context.createBiquadFilter(), pan = context.createStereoPanner?.();
    if (isHiss) Object.assign(source, { buffer: this.air, loop: true });
    else source.type = type;
    if (filter) {
      filter.type = soft ? "lowpass" : "bandpass";
      filter.Q.value = soft ? 0.5 : sharp;
      if (!isHiss) filter.frequency.value = soft ?? band;
    }
    const pitch = isHiss ? filter.frequency : source.frequency;
    pitch.setValueAtTime(from * tune, at);
    pitch.exponentialRampToValueAtTime(to * tune, ends);
    volume.gain.setValueAtTime(0.0001, at);
    volume.gain.linearRampToValueAtTime(peak, at + swell);
    volume.gain.exponentialRampToValueAtTime(peak * SOUND_LIMITS.tail, ends);
    volume.gain.linearRampToValueAtTime(0, ends + 0.015);
    if (pan) pan.pan.value = side;
    [source, filter, volume, pan, this.master].filter(Boolean).reduce((one, next) => { one.connect(next); return next; });
    const voice = { source, volume, isUrgent, ends: ends + 0.05 };
    this.voices.add(voice);
    source.onended = () => this.voices.delete(voice);
    source.start(at, ...(isHiss ? [Math.random() * 0.9] : []));
    source.stop(ends + 0.02);
  }

  hum({ hero }) {
    const now = this.context.currentTime;
    if (!hero || now < this.pluckAt) return;
    const isHome = MAP.isHome(hero.x, hero.y), danger = isHome ? 0 : MAP.dangerAt(hero.x, hero.y);
    const notes = isHome ? SOUND_TUNES.home : danger > 0.4 ? SOUND_TUNES.dark : SOUND_TUNES.wild;
    const [least, more] = isHome ? SOUND_RESTS.home : SOUND_RESTS.away;
    this.pluckAt = now + least + Math.random() * more;
    this.play({ type: "pluck", x: hero.x, y: hero.y, note: notes[Math.floor(Math.random() * notes.length)] }, hero);
  }
}

const SOUND = {
  watch: new SoundWatch(), player: null, isMuted: false, hasTold: false,

  safely(act) {
    try { return act(); } catch (error) {
      if (!SOUND.hasTold) console.warn("Sound trouble", error);
      SOUND.hasTold = true;
    }
  },

  start() {
    SOUND.safely(() => {
      const Context = globalThis.AudioContext ?? globalThis.webkitAudioContext;
      if (!Context) return;
      if (!SOUND.player) {
        SOUND.player = new SoundPlayer(new Context());
        SOUND.player.mute(SOUND.isMuted);
        // Phones only allow sound once a finger lifts, which is after the first pointerdown.
        for (const type of ["pointerup", "touchend", "keydown"]) globalThis.addEventListener?.(type, SOUND.resume);
      }
      SOUND.resume();
    });
  },

  resume() {
    SOUND.safely(() => {
      const { context } = SOUND.player;
      if (context.state !== "running") context.resume()?.catch?.(() => {});
    });
  },

  hear(world) {
    SOUND.safely(() => {
      const events = SOUND.watch.notice(world), { player } = SOUND;
      if (SOUND.isMuted || player?.context.state !== "running") return;
      const isUrgent = ({ type }) => Boolean(SOUND_KINDS[type].isUrgent);
      for (const event of events.sort((a, b) => isUrgent(b) - isUrgent(a))) player.play(event, world.hero);
      player.hum(world);
    });
  },

  mute(isMuted) {
    SOUND.isMuted = Boolean(isMuted);
    SOUND.safely(() => SOUND.player?.mute(SOUND.isMuted));
  },
};
