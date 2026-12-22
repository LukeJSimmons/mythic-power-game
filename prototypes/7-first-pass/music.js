const TUNE = {
  beat: 60 / 84,
  chords: [[146.8, 220, 293.7, 349.2], [116.5, 174.6, 293.7, 349.2], [130.8, 196, 261.6, 392], [110, 164.8, 261.6, 329.6]],
  notes: [293.7, 349.2, 392, 440, 523.3, 587.3],
};

class Music {
  constructor(context, out) { Object.assign(this, { context, out, heat: 0, step: 0, next: context.currentTime + 0.2 }); }

  tick(wanted) {
    const { context } = this;
    if (context.state !== "running") return;
    this.heat += (wanted - this.heat) * (wanted > this.heat ? 0.03 : 0.006);
    if (this.next < context.currentTime - 0.5) this.next = context.currentTime + 0.05;
    while (this.next < context.currentTime + 0.25) {
      this.play(this.step++, this.next);
      this.next += TUNE.beat / 2;
    }
  }

  play(step, at) {
    const { heat } = this, chord = TUNE.chords[Math.floor(step / 16) % TUNE.chords.length], within = step % 16;
    if (within === 0) for (const note of chord) this.note("triangle", note, at, TUNE.beat * 8.4, 0.05, { soft: 500 + heat * 900, rise: 1.2 });
    if (Math.random() < (heat > 0.3 ? 0.12 : 0.2) && step % 2 === 0) this.note("sine", TUNE.notes[Math.floor(Math.random() * TUNE.notes.length)], at, 1.6, 0.045, { rise: 0.02 });
    if (heat < 0.15) return;
    const push = Math.min(1, (heat - 0.15) * 1.6);
    if (within % 2 === 0 || heat > 0.7) this.note("sawtooth", chord[0] / 2, at, 0.24, 0.13 * push, { soft: 240 + heat * 380, rise: 0.01 });
    if (within % 4 === 0) this.note("sine", 105, at, 0.2, 0.32 * push, { to: 42, rise: 0.004 });
    if (heat > 0.9 && within % 8 >= 6) this.note("sawtooth", chord[0], at, 0.2, 0.08, { soft: 900, rise: 0.01 });
  }

  note(type, pitch, at, time, gain, { soft, to, rise }) {
    const { context } = this, source = context.createOscillator(), volume = context.createGain(), filter = soft ? context.createBiquadFilter() : null;
    source.type = type;
    source.frequency.setValueAtTime(pitch, at);
    if (to) source.frequency.exponentialRampToValueAtTime(to, at + time);
    if (filter) filter.frequency.value = soft;
    volume.gain.setValueAtTime(0.0001, at);
    volume.gain.linearRampToValueAtTime(gain, at + rise);
    volume.gain.exponentialRampToValueAtTime(0.0001, at + time);
    [source, filter, volume, this.out].filter(Boolean).reduce((from, next) => from.connect(next));
    source.start(at);
    source.stop(at + time + 0.05);
  }
}
