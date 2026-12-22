const test = require("node:test");
const assert = require("node:assert/strict");
const { EventEmitter } = require("node:events");
const { accept } = require("./sockets.js");

function clientFrame(text) {
  const body = Buffer.from(text), isLong = body.length > 125, mask = Buffer.from([1, 2, 3, 4]);
  const head = Buffer.alloc(isLong ? 4 : 2);
  head[0] = 0x81;
  head[1] = 0x80 | (isLong ? 126 : body.length);
  if (isLong) head.writeUInt16BE(body.length, 2);
  return Buffer.concat([head, mask, body.map((byte, i) => byte ^ mask[i % 4])]);
}

function join() {
  const socket = Object.assign(new EventEmitter(), { write() {}, end() {}, destroy() {}, setNoDelay() {} });
  const heard = [], seen = { left: false };
  const link = accept({ headers: { "sec-websocket-key": "key", origin: "http://game", host: "game" } }, socket, { heard: (text) => heard.push(text), left: () => { seen.left = true; } });
  return { socket, heard, seen, link };
}

test("a message of any ordinary length arrives and nobody is dropped", () => {
  const { socket, heard, seen, link } = join();
  const lengths = [1, 124, 125, 126, 127, 128, 129, 255, 256, 5000, 65535];
  for (const length of lengths) socket.emit("data", clientFrame("a".repeat(length)));
  assert.deepEqual(heard.map((text) => text.length), lengths);
  assert.equal(seen.left, false);
  link.close();
});

test("a message cut into pieces on the way still arrives whole", () => {
  const { socket, heard, link } = join();
  for (const byte of clientFrame("b".repeat(127))) socket.emit("data", Buffer.from([byte]));
  assert.deepEqual(heard, ["b".repeat(127)]);
  link.close();
});
