const ROCKS = { push: 280, stray: 14, stays: 7, most: 8, from: 60 };

const circleAt = (world, { x, y }, r, seconds) => ({ x, y, r, from: world.time, at: world.time + seconds });
const inCircle = ({ x, y, r }, body) => gap({ x, y }, body) < r + body.r * 0.5;

function strikesCircle(world, circle, harm, shove, act = () => {}) {
  for (const hero of world.heroes) {
    if (hero.down || hero.ghost || hero.z > 40 || !inCircle(circle, hero)) continue;
    world.hurt(hero, harm, "shot");
    world.push(hero, gap(circle, hero) > 1 ? angleTo(circle, hero) : world.random() * 6, shove * Math.sqrt(hero.mass));
    act(hero);
  }
}

function sendRock(world, owner, to, { seconds, r, harm, size = 21, stays = ROCKS.stays, isBoulder = false, isRoof = false }) {
  const { width, height } = world.place;
  const spot = { x: clamp(to.x, 40, width - 40), y: clamp(to.y, 40, height - 40) };
  const from = isRoof ? { ...spot, z: (GRAVITY * seconds ** 2) / 2 } : { x: owner.x, y: owner.y, z: owner.z + ROCKS.from };
  const rock = world.add("rock", from.x, from.y, {
    z: from.z, vx: (spot.x - from.x) / seconds, vy: (spot.y - from.y) / seconds, vz: isRoof ? 0 : (GRAVITY * seconds) / 2 - from.z / seconds,
    owner, harm, stays, isBoulder, thrown: true, turned: false, baseR: size, warns: [circleAt(world, spot, r, seconds)],
  });
  world.set(rock, "dash", seconds + 0.1);
  return rock;
}

function landRock(world, rock) {
  const [{ r }] = rock.warns, circle = { x: rock.x, y: rock.y, r: r * Math.sqrt(rock.scale) };
  Object.assign(rock, { thrown: false, warns: [], vx: rock.vx * 0.15, vy: rock.vy * 0.15, vz: 0, crumblesAt: rock.isBoulder ? Infinity : world.time + rock.stays });
  world.set(rock, "dash", 0);
  if (world.overPit(rock)) return void (rock.gone = true);
  world.jolt = Math.max(world.jolt, rock.isBoulder ? 9 : 5);
  world.mark({ type: "pulse", ...circle, tone: rock.turned ? "shock" : "foe", life: 0.4 });
  for (const other of world.bodies) if (other.isBoulder && other !== rock && !other.thrown && gap(other, circle) < circle.r) other.crumblesAt = 0;
  if (rock.turned || rock.ghost) return;
  strikesCircle(world, circle, rock.harm * rock.scale, ROCKS.push);
  world.flatly(() => { for (const foe of world.foes) if (!foe.isBoss && !foe.ghost && foe.z < 40 && inCircle(circle, foe)) world.hurt(foe, ROCKS.stray, "crush"); });
}

function stepRocks(world) {
  const boulders = world.bodies.filter(({ isBoulder, thrown }) => isBoulder && !thrown);
  for (const rock of boulders.slice(0, Math.max(0, boulders.length - ROCKS.most))) rock.crumblesAt = 0;
  for (const rock of world.bodies) {
    if (!(rock.crumblesAt <= world.time)) continue;
    rock.gone = true;
    world.mark({ type: "dust", x: rock.x, y: rock.y, r: rock.r, life: 0.6 });
  }
}
