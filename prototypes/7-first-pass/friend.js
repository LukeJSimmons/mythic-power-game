require("./load.js");

const [name = "Robin", address = "localhost:4747", seconds = "60"] = process.argv.slice(2);
const socket = new WebSocket(`ws://${address}`, { headers: { origin: `http://${address}` } });
const send = (message) => socket.send(JSON.stringify(message));
let me = null, mirror = null, heard = 0, news = 0;

socket.addEventListener("open", () => send({ type: "join", name }));
socket.addEventListener("message", ({ data }) => {
  heard += data.length;
  const message = JSON.parse(data);
  if (message.type === "world") {
    news++;
    return void (mirror ??= new Mirror(me)).take(message);
  }
  me = message.me;
  if (mirror) mirror.seat = me;
  const seat = message.seats?.find(({ id }) => id === me);
  if (!seat?.isOut) mirror = null;
  if (seat && !seat.isOut && message.isOut) send({ type: "go" });
});
socket.addEventListener("error", (event) => { console.error("Can't reach the game.", event.message); process.exit(1); });
setInterval(() => {
  if (!mirror?.isReady || mirror.world.hero.seat !== me) return;
  mirror.glide(1 / 30);
  const { world } = mirror, { hero } = world, { gate } = world.place;
  if (world.mayChoose && !hero.power.fork) send({ type: "fork", id: forksOf(hero.power.bendId)[0] });
  const way = gate ? angleTo(hero, gate) : 0;
  send({ type: "input", ...(world.cleared ? { x: Math.cos(way), y: Math.sin(way), aim: way, distance: 100 } : playBot(world, hero, true)) });
}, 1000 / 30);
setTimeout(() => {
  console.log(`${name}: ${news} updates, ${Math.round(heard / Number(seconds) / 1000)} KB a second`);
  process.exit(0);
}, Number(seconds) * 1000);
