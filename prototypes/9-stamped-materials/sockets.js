const crypto = require("node:crypto");
const zlib = require("node:zlib");

const SECRET = "258EAFA5-E914-47DA-95CA-C5AB0DC85B11", MOST = 4096;
const RATE = { burst: 400, each: 100 };
const TEXT = 1, CLOSE = 8, PING = 9, PONG = 10;
const SQUASHED = 0x40, SQUASH_FROM = 600, TAIL = Buffer.from([0, 0, 255, 255]), FLUSH = zlib.constants.Z_SYNC_FLUSH;
const SILENT = 15000, FAREWELL = 1000;

const squash = (text) => zlib.deflateRawSync(text, { level: 1, finishFlush: FLUSH }).subarray(0, -TAIL.length);
const unsquash = (data) => zlib.inflateRawSync(Buffer.concat([data, TAIL]), { maxOutputLength: MOST, finishFlush: FLUSH });

function frame(code, body) {
  const data = Buffer.from(body), { length } = data;
  const head = Buffer.alloc(length < 126 ? 2 : length < 65536 ? 4 : 10);
  head[0] = 0x80 | code;
  if (length < 126) head[1] = length;
  else if (length < 65536) {
    head[1] = 126;
    head.writeUInt16BE(length, 2);
  } else {
    head[1] = 127;
    head.writeBigUInt64BE(BigInt(length), 2);
  }
  return Buffer.concat([head, data]);
}

function accept(request, socket, { heard, left }, first = Buffer.alloc(0)) {
  const key = request.headers["sec-websocket-key"], { origin, host } = request.headers;
  let from = null;
  try { from = new URL(origin).host; } catch {}
  socket.on("error", () => {});
  if (!key || from !== host) return void socket.end("HTTP/1.1 403 Forbidden\r\n\r\n");
  const answer = crypto.createHash("sha1").update(key + SECRET).digest("base64");
  const squashes = /(^|,)\s*permessage-deflate\s*(;|,|$)/.test(request.headers["sec-websocket-extensions"] ?? "");
  const extra = squashes ? "Sec-WebSocket-Extensions: permessage-deflate; server_no_context_takeover; client_no_context_takeover\r\n" : "";
  socket.write(`HTTP/1.1 101 Switching Protocols\r\nUpgrade: websocket\r\nConnection: Upgrade\r\nSec-WebSocket-Accept: ${answer}\r\n${extra}\r\n`);
  socket.setNoDelay(true);
  let waiting = Buffer.alloc(0), parts = [], partsSize = 0, isSquashed = false, isOpen = true, heardAt = Date.now(), tokens = RATE.burst, countedAt = Date.now();
  const finish = () => {
    if (!isOpen) return false;
    isOpen = false;
    clearInterval(beat);
    return true;
  };
  const close = () => {
    if (!finish()) return;
    socket.destroy();
    left();
  };
  const bye = (text) => {
    if (!finish()) return;
    socket.write(frame(TEXT, text));
    socket.end(frame(CLOSE, Buffer.from([3, 233])));
    setTimeout(() => socket.destroy(), FAREWELL).unref();
    left();
  };
  const isTooFast = () => {
    const now = Date.now();
    tokens = Math.min(RATE.burst, tokens + ((now - countedAt) / 1000) * RATE.each) - 1;
    countedAt = now;
    return tokens < 0;
  };
  const send = (text) => {
    if (isOpen) socket.write(squashes && text.length > SQUASH_FROM ? frame(TEXT | SQUASHED, squash(text)) : frame(TEXT, text));
  };
  const beat = setInterval(() => {
    if (Date.now() - heardAt > SILENT) return close();
    socket.write(frame(PING, ""));
  }, 5000);
  const take = (chunk) => {
    if (!isOpen) return;
    heardAt = Date.now();
    waiting = Buffer.concat([waiting, chunk]);
    while (isOpen && waiting.length >= 2) {
      const isLast = Boolean(waiting[0] & 0x80), code = waiting[0] & 15, isMasked = Boolean(waiting[1] & 0x80), mark = waiting[0];
      let size = waiting[1] & 127, at = 2;
      if (size === 127 || !isMasked) return close();
      if (size === 126) {
        if (waiting.length < 4) return;
        size = waiting.readUInt16BE(2);
        at = 4;
      }
      if (size > MOST) return close();
      if (waiting.length < at + 4 + size) return;
      const mask = waiting.subarray(at, at + 4), data = Buffer.from(waiting.subarray(at + 4, at + 4 + size));
      for (let i = 0; i < size; i++) data[i] ^= mask[i % 4];
      waiting = waiting.subarray(at + 4 + size);
      if (code === CLOSE || isTooFast()) return close();
      if (code === PING) socket.write(frame(PONG, data));
      if (code > TEXT) continue;
      if (code === TEXT) isSquashed = Boolean(mark & SQUASHED);
      parts.push(data);
      partsSize += size;
      if (partsSize > MOST) return close();
      if (!isLast) continue;
      let whole = Buffer.concat(parts);
      parts = [];
      partsSize = 0;
      if (isSquashed) try { whole = unsquash(whole); } catch { return close(); }
      heard(whole.toString("utf8"));
    }
  };
  socket.on("data", take);
  for (const event of ["error", "end", "close"]) socket.on(event, close);
  if (first.length) setImmediate(take, first);
  return { send, close, bye, get backlog() { return socket.writableLength; } };
}

module.exports = { accept, frame };
