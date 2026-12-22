const KICKS = {
  hurt: ({ size, near }) => (size >= 14 && near ? { push: Math.min(7, size / 6), freeze: size >= 24 ? 55 : 0 } : null),
  ouch: ({ size, mine }) => (mine ? { push: Math.min(12, 4 + size / 4), freeze: size >= 15 ? 70 : 30, rumble: Math.min(1, 0.3 + size / 40) } : null),
  crash: ({ near }) => (near ? { push: 5, freeze: 25, rumble: 0.35 } : null),
  shock: ({ size, near }) => (near ? { push: Math.min(8, size / 20), freeze: size > 120 ? 40 : 0, rumble: 0.45 } : null),
  dash: ({ mine }) => (mine ? { push: 3, isForward: true, rumble: 0.15 } : null),
  level: ({ mine }) => (mine ? { push: 6, rumble: 0.8 } : null),
  down: ({ mine }) => (mine ? { push: 14, freeze: 90, rumble: 1 } : null),
  up: ({ mine }) => (mine ? { push: 4, rumble: 0.4 } : null),
};
const FEEL = { near: 260, eases: 11, most: 14, rest: 350 };

class Feel {
  constructor(settings) { Object.assign(this, { settings, x: 0, y: 0, frozenUntil: 0, restsUntil: 0, rumbledAt: 0 }); }

  take(events, hero, now) {
    if (!hero) return;
    for (const event of events) {
      const kick = KICKS[event.type]?.({ ...event, near: event.mine || gap(event, hero) < FEEL.near });
      if (!kick) continue;
      if (!this.settings.isCalm) this.kick(event, kick, hero, now);
      if (kick.rumble && this.settings.rumbles) this.rumble(kick.rumble, now);
    }
  }

  kick(event, { push = 0, freeze = 0, isForward }, hero, now) {
    const away = gap(event, hero), angle = isForward ? hero.facing : away > 5 ? angleTo(event, hero) : Math.random() * 7;
    const size = Math.min(FEEL.most, Math.hypot(this.x, this.y) + push);
    Object.assign(this, { x: Math.cos(angle) * size, y: Math.sin(angle) * size });
    if (!freeze || now < this.restsUntil) return;
    Object.assign(this, { frozenUntil: now + freeze, restsUntil: now + freeze + FEEL.rest });
  }

  isFrozen(now) { return now < this.frozenUntil; }

  settle(passed) {
    const share = Math.exp(-FEEL.eases * passed);
    for (const axis of ["x", "y"]) this[axis] = Math.abs(this[axis]) < 0.2 ? 0 : this[axis] * share;
    return this.x || this.y ? `translate(${this.x.toFixed(1)}px,${this.y.toFixed(1)}px)` : "";
  }

  rumble(force, now) {
    if (now - this.rumbledAt < 90) return;
    this.rumbledAt = now;
    const long = 40 + force * 140;
    if (this.settings.isTouch) navigator.vibrate?.(Math.round(long * 0.6));
    for (const pad of navigator.getGamepads?.() ?? []) pad?.vibrationActuator?.playEffect?.("dual-rumble", { duration: long, strongMagnitude: force, weakMagnitude: force * 0.6 })?.catch?.(() => {});
  }
}
