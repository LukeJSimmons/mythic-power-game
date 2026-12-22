const QR_SIZES = [[16, 10, 1], [28, 16, 1], [44, 26, 1], [64, 18, 2], [86, 24, 2], [108, 16, 4]];
const QR_MASKS = [
  (x, y) => (x + y) % 2, (x, y) => y % 2, (x) => x % 3, (x, y) => (x + y) % 3,
  (x, y) => (Math.floor(x / 3) + Math.floor(y / 2)) % 2, (x, y) => ((x * y) % 2) + ((x * y) % 3),
  (x, y) => (((x * y) % 2) + ((x * y) % 3)) % 2, (x, y) => (((x + y) % 2) + ((x * y) % 3)) % 2,
];

function qrTimes(a, b) {
  let out = 0;
  for (let i = 7; i >= 0; i--) out = (out << 1) ^ ((out >> 7) * 0x11d) ^ (((b >> i) & 1) * a);
  return out;
}

function qrRepair(data, count) {
  const by = Array(count).fill(0);
  by[count - 1] = 1;
  for (let i = 0, root = 1; i < count; i++, root = qrTimes(root, 2))
    for (let j = 0; j < count; j++) by[j] = qrTimes(by[j], root) ^ (by[j + 1] ?? 0);
  const left = Array(count).fill(0);
  for (const byte of data) {
    const lead = byte ^ left.shift();
    left.push(0);
    by.forEach((one, i) => { left[i] ^= qrTimes(one, lead); });
  }
  return left;
}

function qrBytes(text, [room, repair, blocks]) {
  const letters = [...new TextEncoder().encode(text)];
  const bits = [4, letters.length, ...letters].map((byte, i) => byte.toString(2).padStart(i ? 8 : 4, "0")).join("").concat("0000").slice(0, room * 8);
  const data = bits.padEnd(Math.ceil(bits.length / 8) * 8, "0").match(/.{8}/g).map((byte) => parseInt(byte, 2));
  for (let i = 0; data.length < room; i++) data.push(i % 2 ? 0x11 : 0xec);
  const short = Math.floor(room / blocks), parts = [];
  for (let i = 0, at = 0; i < blocks; i++) {
    const size = short + (i >= blocks - (room % blocks) ? 1 : 0);
    parts.push(data.slice(at, at += size));
  }
  const repairs = parts.map((part) => qrRepair(part, repair)), mix = (lists) => Array.from({ length: Math.max(...lists.map(({ length }) => length)) }, (_, i) => lists.map((list) => list[i])).flat().filter((byte) => byte !== undefined);
  return [...mix(parts), ...mix(repairs)];
}

function qrUgliness(cells) {
  const size = cells.length, lines = [...cells, ...cells.map((_, x) => cells.map((row) => row[x]))];
  let score = 0;
  for (const line of lines) {
    const text = line.map(Number).join("");
    for (const run of text.match(/0{5,}|1{5,}/g) ?? []) score += run.length - 2;
    for (let i = 0; i <= size - 11; i++) if (["10111010000", "00001011101"].includes(text.slice(i, i + 11))) score += 40;
  }
  for (let y = 1; y < size; y++) for (let x = 1; x < size; x++) if (cells[y][x] === cells[y - 1][x] && cells[y][x] === cells[y][x - 1] && cells[y][x] === cells[y - 1][x - 1]) score += 3;
  return score + Math.floor(Math.abs(cells.flat().filter(Boolean).length / size ** 2 - 0.5) * 20) * 10;
}

function makeQr(text) {
  const kind = QR_SIZES.findIndex(([room]) => new TextEncoder().encode(text).length + 2 <= room);
  if (kind < 0) return null;
  const size = 21 + kind * 4, fixed = Array.from({ length: size }, () => Array(size).fill(null));
  const set = (x, y, isDark) => { if (fixed[y]?.[x] !== undefined) fixed[y][x] = Boolean(isDark); };
  for (let i = 0; i < size; i++) for (const [x, y] of [[i, 6], [6, i]]) set(x, y, i % 2 === 0);
  const square = (cx, cy, reach, light) => { for (let y = -reach; y <= reach; y++) for (let x = -reach; x <= reach; x++) set(cx + x, cy + y, !light.includes(Math.max(Math.abs(x), Math.abs(y)))); };
  for (const [x, y] of [[3, 3], [size - 4, 3], [3, size - 4]]) square(x, y, 4, [2, 4]);
  if (kind) square(size - 7, size - 7, 2, [1]);
  const label = (mask) => {
    let rest = mask;
    for (let i = 0; i < 10; i++) rest = (rest << 1) ^ ((rest >> 9) * 0x537);
    const bits = ((mask << 10) | rest) ^ 0x5412, bit = (i) => (bits >> i) & 1;
    for (let i = 0; i < 15; i++) {
      set(8, i < 6 ? i : i < 8 ? i + 1 : size - 15 + i, bit(i));
      set(i < 8 ? size - 1 - i : i === 8 ? 7 : 14 - i, 8, bit(i));
    }
    set(8, size - 8, true);
  };
  label(0);
  const bits = qrBytes(text, QR_SIZES[kind]).map((byte) => byte.toString(2).padStart(8, "0")).join("");
  const path = [];
  for (let right = size - 1, up = true; right > 0; right -= 2, up = !up) {
    if (right === 6) right--;
    for (let i = 0; i < size; i++) for (const x of [right, right - 1]) {
      const y = up ? size - 1 - i : i;
      if (fixed[y][x] === null) path.push([x, y]);
    }
  }
  const drawn = QR_MASKS.map((mask, i) => {
    label(i);
    const cells = fixed.map((row) => [...row]);
    path.forEach(([x, y], at) => { cells[y][x] = (bits[at] === "1") !== (mask(x, y) === 0); });
    return cells;
  });
  return drawn.map((cells) => ({ cells, score: qrUgliness(cells) })).sort((a, b) => a.score - b.score)[0].cells;
}

function qrPicture(text) {
  const cells = makeQr(text);
  if (!cells) return "";
  const size = cells.length + 8;
  const dark = cells.flatMap((row, y) => row.map((isDark, x) => (isDark ? `M${x + 4} ${y + 4}h1v1h-1z` : ""))).join("");
  return `<svg viewBox="0 0 ${size} ${size}" role="img" aria-label="Code to scan with a phone" shape-rendering="crispEdges"><path fill="#fff" d="M0 0h${size}v${size}H0z"/><path d="${dark}"/></svg>`;
}
