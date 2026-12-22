const crypto = require("node:crypto");

const SECRET = "258EAFA5-E914-47DA-95CA-C5AB0DC85B11", MOST = 1 << 16;
const TEXT = 1, CLOSE = 8, PING = 9, PONG = 10;

function frame(code, body) {
  const data = Buffer.from(body), long = data.length > 125;
  const wide = data.length > 65535;
  const head = Buffer.alloc(!long ? 2 : wide ? 10 : 4);
  head[0] = 0x80 | code;
  head[1] = !long ? data.length : wide ? 127 : 126;
  if (wide) head.writeBigUInt64BE(BigInt(data.length), 2);
  else if (long) head.writeUInt16BE(data.length, 2);
  return Buffer.concat([head, data]);
}

function accept(request, socket, { heard, left }) {
  const key = request.headers["sec-websocket-key"], { origin, host } = request.headers;
  let from = null;
  try { from = new URL(origin).host; } catch {}
  if (!key || from !== host) return void socket.end("HTTP/1.1 403 Forbidden\r\n\r\n");
  const answer = crypto.createHash("sha1").update(key + SECRET).digest("base64");
  socket.write(`HTTP/1.1 101 Switching Protocols\r\nUpgrade: websocket\r\nConnection: Upgrade\r\nSec-WebSocket-Accept: ${answer}\r\n\r\n`);
  socket.setNoDelay(true);
  let waiting = Buffer.alloc(0), parts = [], isOpen = true, heardAt = Date.now();
  const close = () => {
    if (!isOpen) return;
    isOpen = false;
    clearInterval(beat);
    socket.destroy();
    left();
  };
  const send = (text) => { if (isOpen) socket.write(frame(TEXT, text)); };
  const beat = setInterval(() => {
    if (Date.now() - heardAt > 15000) return close();
    socket.write(frame(PING, ""));
  }, 5000);
  socket.on("data", (chunk) => {
    heardAt = Date.now();
    waiting = Buffer.concat([waiting, chunk]);
    while (isOpen && waiting.length >= 2) {
      const isLast = Boolean(waiting[0] & 0x80), code = waiting[0] & 15, isMasked = Boolean(waiting[1] & 0x80);
      let size = waiting[1] & 127, at = 2;
      if (size === 127) return close();
      if (size === 126) {
        if (waiting.length < 4) return;
        size = waiting.readUInt16BE(2);
        at = 4;
      }
      if (size > MOST || !isMasked) return close();
      if (waiting.length < at + 4 + size) return;
      const mask = waiting.subarray(at, at + 4), data = Buffer.from(waiting.subarray(at + 4, at + 4 + size));
      for (let i = 0; i < size; i++) data[i] ^= mask[i % 4];
      waiting = waiting.subarray(at + 4 + size);
      if (code === CLOSE) return close();
      if (code === PING) socket.write(frame(PONG, data));
      if (code > 2) continue;
      parts.push(data);
      if (parts.reduce((sum, part) => sum + part.length, 0) > MOST) return close();
      if (!isLast) continue;
      const text = Buffer.concat(parts).toString("utf8");
      parts = [];
      heard(text);
    }
  });
  for (const event of ["error", "end", "close"]) socket.on(event, close);
  return { send, close, get backlog() { return socket.writableLength; } };
}

module.exports = { accept };
