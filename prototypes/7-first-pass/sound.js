const LAW_SOUNDS = {
  weight: { low: (play) => play.tone({ from: 320, to: 880, time: 0.3, gain: 0.16 }), high: (play) => play.tone({ type: "triangle", from: 190, to: 52, time: 0.3, gain: 0.4 }) },
  size: { low: (play) => play.tone({ from: 700, to: 1500, time: 0.13, gain: 0.14 }), high: (play) => play.tone({ type: "sawtooth", from: 75, to: 170, time: 0.34, gain: 0.2, soft: 600 }) },
  speed: { low: (play) => play.tone({ type: "triangle", from: 420, to: 130, time: 0.42, gain: 0.2 }), high: (play) => play.tone({ type: "sawtooth", from: 260, to: 1100, time: 0.14, gain: 0.12, soft: 1800 }) },
  pull: { low: (play) => play.noise({ from: 1700, to: 260, time: 0.26, gain: 0.22 }), high: (play) => play.noise({ from: 260, to: 1700, time: 0.3, gain: 0.22 }) },
  bounce: { low: (play) => play.tone({ type: "triangle", from: 150, to: 85, time: 0.14, gain: 0.34 }), high: (play) => { play.tone({ from: 230, to: 620, time: 0.12, gain: 0.18 }); play.tone({ from: 620, to: 380, time: 0.16, gain: 0.14, after: 0.11 }); } },
  solidity: { low: (play) => { play.tone({ from: 880, to: 900, time: 0.4, gain: 0.07 }); play.tone({ from: 893, to: 870, time: 0.4, gain: 0.07 }); }, high: (play) => { play.tone({ type: "square", from: 220, to: 214, time: 0.16, gain: 0.08, soft: 1400 }); play.tone({ from: 587, to: 580, time: 0.22, gain: 0.1 }); } },
  grip: { low: (play) => play.noise({ from: 3200, to: 5200, time: 0.24, gain: 0.14 }), high: (play) => { play.noise({ from: 420, to: 180, time: 0.2, gain: 0.26 }); play.tone({ from: 140, to: 260, time: 0.16, gain: 0.18, after: 0.08 }); } },
  height: { low: (play) => play.tone({ type: "square", from: 300, to: 70, time: 0.12, gain: 0.1, soft: 900 }), high: (play) => { play.tone({ from: 260, to: 390, time: 0.14, gain: 0.14 }); play.tone({ from: 390, to: 585, time: 0.2, gain: 0.14, after: 0.1 }); } },
  sharpness: { low: (play) => play.tone({ type: "triangle", from: 170, to: 140, time: 0.1, gain: 0.34 }), high: (play) => { play.tone({ from: 1900, to: 2500, time: 0.22, gain: 0.07 }); play.noise({ from: 2600, to: 5600, time: 0.12, gain: 0.12 }); } },
  loudness: { low: (play) => play.noise({ from: 700, to: 200, time: 0.34, gain: 0.08 }), high: (play) => { play.tone({ type: "sawtooth", from: 196, to: 196, time: 0.26, gain: 0.14, soft: 1200 }); play.tone({ type: "sawtooth", from: 294, to: 294, time: 0.26, gain: 0.1, soft: 1200 }); } },
};

function plainLawSound(law, isHigh) {
  const base = 220 * 2 ** (([...law].reduce((sum, letter) => sum + letter.charCodeAt(0), 0) % 12) / 12);
  return (play) => play.tone({ type: "triangle", from: isHigh ? base * 1.4 : base, to: isHigh ? base * 0.6 : base * 2, time: 0.24, gain: 0.22 });
}

const ROARS = { aim: { from: 70, to: 110, time: 0.7 }, charge: { from: 120, to: 60, time: 0.8 } };
const WARNINGS = { hound: { from: 520, to: 760, time: 0.12 }, archer: { from: 1250, to: 1500, time: 0.16 }, brute: { from: 130, to: 210, time: 0.4 } };

const SOUNDS = {
  swing: { every: 0.09, weight: 0.5, play: (play) => play.noise({ from: 900, to: 2400, time: 0.09, gain: 0.13 }) },
  hurt: { every: 0.05, weight: 0.8, play: (play, { size }) => {
    const force = Math.min(1, size / 30);
    play.tone({ type: "triangle", from: 240 - force * 90, to: 90 - force * 30, time: 0.09 + force * 0.1, gain: 0.22 + force * 0.2 });
    play.noise({ from: 1400, to: 500, time: 0.05 + force * 0.05, gain: 0.1 + force * 0.12 });
  } },
  ouch: { every: 0.12, weight: 1.4, play: (play, { size }) => { play.tone({ type: "sawtooth", from: 210, to: 95, time: 0.18, gain: 0.2 + Math.min(0.2, size / 80), soft: 900 }); play.noise({ from: 700, to: 300, time: 0.1, gain: 0.2 }); } },
  crash: { every: 0.08, weight: 1, play: (play) => { play.noise({ from: 2200, to: 260, time: 0.16, gain: 0.3 }); play.tone({ type: "triangle", from: 130, to: 48, time: 0.18, gain: 0.34 }); } },
  shock: { every: 0.12, weight: 1, play: (play, { size }) => { const force = Math.min(1, size / 180); play.tone({ from: 95, to: 34, time: 0.3 + force * 0.2, gain: 0.3 + force * 0.3 }); play.noise({ from: 500, to: 120, time: 0.24, gain: 0.2 }); } },
  react: { every: 0.12, weight: 0.8, play: (play) => { play.tone({ from: 660, to: 990, time: 0.1, gain: 0.13 }); play.tone({ from: 990, to: 1320, time: 0.12, gain: 0.1, after: 0.06 }); } },
  fell: { every: 0.08, weight: 0.8, play: (play) => { play.tone({ type: "triangle", from: 330, to: 110, time: 0.2, gain: 0.2 }); play.noise({ from: 900, to: 200, time: 0.18, gain: 0.12 }); } },
  dash: { every: 0.1, weight: 0.8, play: (play) => play.noise({ from: 380, to: 1500, time: 0.2, gain: 0.22 }) },
  lob: { every: 0.12, weight: 0.4, play: (play) => play.tone({ from: 300, to: 620, time: 0.16, gain: 0.1 }) },
  law: { every: 0.09, weight: 0.7, play: (play, { law, isHigh }) => (LAW_SOUNDS[law]?.[isHigh ? "high" : "low"] ?? plainLawSound(law, isHigh))(play) },
  warn: { every: 0.14, weight: 0.5, isUrgent: true, play: (play, { kind, size }) => play.tone({ type: "square", gain: 0.09, soft: 2200, ...(WARNINGS[kind] ?? { from: 9000 / size, to: 13000 / size, time: 0.22 }) }) },
  roar: { every: 0.5, weight: 1, isUrgent: true, isEverywhere: true, play: (play, { mood }) => { play.tone({ type: "sawtooth", gain: 0.3, soft: 500, ...(ROARS[mood] ?? ROARS.aim) }); play.noise({ from: 300, to: 160, time: 0.6, gain: 0.16 }); } },
  level: { every: 0.5, weight: 1, isEverywhere: true, play: (play) => [392, 494, 587, 784].forEach((note, i) => play.tone({ type: "triangle", from: note, to: note, time: 0.35, gain: 0.2, after: i * 0.08 })) },
  down: { every: 0.3, weight: 1.2, isEverywhere: true, play: (play) => [330, 262, 196].forEach((note, i) => play.tone({ type: "triangle", from: note, to: note * 0.97, time: 0.32, gain: 0.24, after: i * 0.16 })) },
  up: { every: 0.3, weight: 1, isEverywhere: true, play: (play) => [262, 392, 523].forEach((note, i) => play.tone({ type: "triangle", from: note, to: note, time: 0.26, gain: 0.2, after: i * 0.09 })) },
  clear: { every: 1, weight: 1, isEverywhere: true, play: (play) => [294, 370, 440].forEach((note, i) => play.tone({ from: note, to: note, time: 0.6, gain: 0.14, after: i * 0.12 })) },
  won: { every: 1, weight: 1, isEverywhere: true, play: (play) => [294, 370, 440, 587, 740].forEach((note, i) => play.tone({ type: "triangle", from: note, to: note, time: 0.9, gain: 0.18, after: i * 0.13 })) },
  tap: { every: 0.04, weight: 0.3, isEverywhere: true, play: (play) => play.tone({ from: 520, to: 640, time: 0.05, gain: 0.08 }) },
};
const HEARING = { far: 330, others: 0.4, least: 0.05, most: 16, tires: 0.16, rests: 2.2 };

// How loud something should be, so six players at once never becomes a wall of noise.
class Ear {
  constructor() { Object.assign(this, { last: {}, load: 0, at: 0 }); }

  loudness(event, hero, now) {
    const sound = SOUNDS[event.type];
    if (!sound) return 0;
    this.load *= Math.exp(-(now - this.at) * HEARING.rests);
    this.at = now;
    const isClose = event.mine || sound.isEverywhere, away = isClose || !hero ? 0 : Math.hypot(event.x - hero.x, event.y - hero.y);
    const loud = (event.mine ? 1 : sound.isUrgent ? 0.8 : sound.isEverywhere ? 0.6 : HEARING.others + 0.3) / (1 + (away / HEARING.far) ** 2) / (event.mine || sound.isUrgent ? 1 : 1 + this.load * HEARING.tires);
    const name = event.mine ? `my ${event.type}` : event.type;
    if (loud < HEARING.least || now - (this.last[name] ?? -9) < sound.every) return 0;
    this.last[name] = now;
    this.load += sound.weight;
    return loud;
  }
}

class Sound {
  constructor({ sound = 0.7, music = 0.4, isMuted = false } = {}) {
    Object.assign(this, { levels: { sound, music }, isMuted, ear: new Ear(), voices: 0, context: null });
  }

  wake() {
    if (!this.context) {
      const Context = globalThis.AudioContext ?? globalThis.webkitAudioContext;
      if (!Context) return;
      this.context = new Context();
      this.build();
    }
    if (this.context.state !== "running") this.context.resume().catch(() => {});
  }

  rest() { this.context?.suspend().catch(() => {}); }

  build() {
    const { context } = this;
    this.master = context.createGain();
    const press = context.createDynamicsCompressor();
    Object.assign(press.threshold, { value: -20 });
    Object.assign(press.ratio, { value: 6 });
    this.master.connect(press).connect(context.destination);
    this.effects = context.createGain();
    this.tunes = context.createGain();
    for (const bus of [this.effects, this.tunes]) bus.connect(this.master);
    this.hiss = context.createBuffer(1, context.sampleRate, context.sampleRate);
    const data = this.hiss.getChannelData(0);
    for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
    this.music = new Music(context, this.tunes);
    this.setLevels();
  }

  setLevels(levels = {}, isMuted = this.isMuted) {
    Object.assign(this.levels, levels);
    this.isMuted = isMuted;
    if (!this.context) return;
    const now = this.context.currentTime;
    this.master.gain.setTargetAtTime(isMuted ? 0 : 1, now, 0.02);
    this.effects.gain.setTargetAtTime(this.levels.sound ** 1.5, now, 0.02);
    this.tunes.gain.setTargetAtTime(this.levels.music ** 1.5, now, 0.05);
  }

  hear(events, hero) {
    if (this.context?.state !== "running" || this.isMuted) return;
    for (const event of events) {
      const loud = this.ear.loudness(event, hero, this.context.currentTime);
      if (!loud || (this.voices >= HEARING.most && !event.mine)) continue;
      const side = event.mine || !hero || SOUNDS[event.type].isEverywhere ? 0 : clamp((event.x - hero.x) / 700, -0.7, 0.7);
      SOUNDS[event.type].play(this.player(loud, side), event);
    }
  }

  player(loud, side) {
    const { context } = this, tune = 0.94 + Math.random() * 0.12;
    const start = (source, { time, gain, after = 0 }, ...through) => {
      const at = context.currentTime + after, volume = context.createGain();
      volume.gain.setValueAtTime(0.0001, at);
      volume.gain.linearRampToValueAtTime(gain * loud, at + 0.006);
      volume.gain.exponentialRampToValueAtTime(0.0001, at + time);
      const pan = context.createStereoPanner?.();
      if (pan) pan.pan.value = side;
      [source, ...through, volume, pan, this.effects].filter(Boolean).reduce((from, to) => from.connect(to));
      this.voices++;
      source.onended = () => { this.voices--; };
      source.start(at);
      source.stop(at + time + 0.02);
    };
    const slide = (param, { from, to, time, after = 0 }) => {
      const at = context.currentTime + after;
      param.setValueAtTime(from * tune, at);
      param.exponentialRampToValueAtTime(to * tune, at + time);
    };
    return {
      tone: ({ type = "sine", soft, ...shape }) => {
        const source = context.createOscillator();
        source.type = type;
        slide(source.frequency, shape);
        const filter = soft && context.createBiquadFilter();
        if (filter) filter.frequency.value = soft;
        start(source, shape, filter);
      },
      noise: (shape) => {
        const source = context.createBufferSource(), filter = context.createBiquadFilter();
        source.buffer = this.hiss;
        source.loop = true;
        filter.type = "bandpass";
        filter.Q.value = 0.9;
        slide(filter.frequency, shape);
        start(source, { ...shape, gain: shape.gain * 1.8 }, filter);
      },
    };
  }
}
