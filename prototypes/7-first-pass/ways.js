const TILE = 25, FAR = 65535;

class Ways {
  constructor(place) {
    const { width, height, posts, drops, start } = place;
    Object.assign(this, { place, posts: posts.length, across: Math.ceil(width / TILE), down: Math.ceil(height / TILE), known: new Map() });
    this.open = Array.from({ length: this.across * this.down }, (_, tile) => {
      const at = this.middle(tile);
      return at.x > 16 && at.y > 16 && at.x < width - 16 && at.y < height - 16 && posts.every((post) => gap(at, post) > post.r + 17)
        && !drops.some((drop) => (drop.r ? gap(at, drop) < drop.r + 14 : at.x > drop.x - 14 && at.y > drop.y - 14 && at.x < drop.x + drop.width + 14 && at.y < drop.y + drop.height + 14));
    });
    this.beside = this.open.map((isOpen, tile) => (isOpen ? this.besideOf(tile) : []));
    this.joined = this.stepsTo(this.nearestOpen(start));
  }

  fits(place) { return this.place === place && this.posts === place.posts.length; }
  tileOf({ x, y }) { return clamp(Math.floor(y / TILE), 0, this.down - 1) * this.across + clamp(Math.floor(x / TILE), 0, this.across - 1); }
  middle(tile) { return { x: ((tile % this.across) + 0.5) * TILE, y: (Math.floor(tile / this.across) + 0.5) * TILE }; }

  besideOf(tile) {
    const { across, open } = this, x = tile % across, found = [];
    const at = (dx, dy) => (x + dx < 0 || x + dx >= across ? -1 : tile + dy * across + dx);
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1]]) if (open[at(dx, dy)] && (!dx || !dy || (open[at(dx, 0)] && open[at(0, dy)]))) found.push(at(dx, dy));
    return found;
  }

  stepsTo(goal) {
    if (this.known.has(goal)) return this.known.get(goal);
    const steps = new Uint16Array(this.open.length).fill(FAR), queue = [goal];
    steps[goal] = 0;
    for (const tile of queue) for (const next of this.beside[tile]) if (steps[next] === FAR) {
      steps[next] = steps[tile] + 1;
      queue.push(next);
    }
    if (this.known.size > 400) this.known.clear();
    this.known.set(goal, steps);
    return steps;
  }

  nearestOpen(at, tiles = null) {
    const first = this.tileOf(at), isFit = (tile) => (tiles ? tiles[tile] < FAR : this.open[tile]);
    if (isFit(first)) return first;
    let best = first, least = Infinity;
    for (let tile = 0; tile < this.open.length; tile++) {
      const away = isFit(tile) ? gap(this.middle(tile), at) : Infinity;
      if (away < least) { best = tile; least = away; }
    }
    return best;
  }

  isClear(from, to) {
    const long = gap(from, to);
    for (let along = 30; along < long - 30; along += 15) {
      const share = along / long;
      if (!this.open[this.tileOf({ x: from.x + (to.x - from.x) * share, y: from.y + (to.y - from.y) * share })]) return false;
    }
    return true;
  }

  toward(from, to) {
    if (this.isClear(from, to)) return to;
    const steps = this.stepsTo(this.nearestOpen(to));
    let tile = this.nearestOpen(from, steps), way = this.middle(tile);
    for (let i = 0; i < 12; i++) {
      const next = this.beside[tile].reduce((best, one) => (steps[one] < steps[best] ? one : best), tile);
      if (next === tile) break;
      tile = next;
      if (i > 1 && !this.isClear(from, this.middle(tile))) break;
      way = this.middle(tile);
    }
    return way;
  }

  isJoined(at) {
    const tile = this.tileOf(at);
    return [0, 1, -1, this.across, -this.across].some((by) => this.joined[tile + by] < FAR);
  }

  nearestJoined(at) { return this.middle(this.nearestOpen(at, this.joined)); }
}
