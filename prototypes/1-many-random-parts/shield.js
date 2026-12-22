const RIM_SHAPES = {
  press: [24, "M-7 6 0 -8 7 6Z"],
  blow: [18, "M-9 7 -3 -8 3 7ZM3 7 6 -3 9 7Z"],
  dash: [20, "M-9 -7 0 0 -9 7M0 -7 9 0 0 7", true],
  struck: [16, "M-8 -8H8L0 8Z"],
  ally: [14, "M-9 -7H9V0Q0 14 -9 0Z"],
  still: [12, "M-11 -7H11V7H-11Z"],
  fall: [20, "M-7 -7 7 7M7 -7 -7 7", true],
  water: [18, "M-13 5Q-7 -13 1 -2Q3 5 -3 3M1 5Q7 5 13 5", true],
  path: [18, "M-11 8V-8H8V4H-3V-2", true],
  low: [30, "M0 -7A4 4 0 1 1 0 7A7 7 0 1 0 0 -7Z"],
};

const around = (count, radius, draw) =>
  Array.from({ length: count }, (_, i) =>
    `<g transform="rotate(${(360 / count) * i}) translate(0 ${-radius})">${draw(i)}</g>`).join("");

const FIELDS = {
  heat: () => around(24, 88, () => `<path class="fill" d="M-4 24 0 -30 4 24Z"/>`),
  weight: () => [92, 104, 116].map((r) => `<circle class="line" r="${r}"/>`).join(""),
  charge: () => around(12, 100, () => `<path class="line" d="M-4 -20 6 -6 -6 4 4 20"/>`),
  speed: () => around(16, 100, () => `<path class="line" d="M-14 18Q-8 -14 16 -18"/>`),
  size: () => around(16, 100, (i) => `<circle class="fill" r="${3 + (i % 4) * 3}"/>`),
  shade: () => around(10, 100, () => `<path class="fill" d="M-14 -10A17 17 0 1 0 14 -10A20 20 0 0 1 -14 -10Z"/>`),
};

const DEVICES = {
  trade: `<path class="fill" d="M-60 -44H18V-64L62 -33 18 -2V-22H-60Z"/><path class="fill" transform="rotate(180)" d="M-60 -44H18V-64L62 -33 18 -2V-22H-60Z"/>`,
  hoard: `<path class="fill" d="M-18 -66H18V-52C14 -40 44 -32 44 -4 44 30 18 44 12 58H24V68H-24V58H-12C-18 44 -44 30 -44 -4 -44 -32 -14 -40 -18 -52Z"/><path class="line" d="M-16 -58C-62 -62 -62 -26 -42 -16M16 -58C62 -62 62 -26 42 -16"/><path class="cut" d="M-40 -8H40M-36 14H36"/>`,
  bind: `<circle class="thick" cx="-22" r="35"/><circle class="thick" cx="22" r="35"/>`,
  hurl: `<g transform="rotate(42)"><path class="fill" d="M-4 72V-22H4V72ZM0 -78 18 -38 0 -20 -18 -38Z"/><path class="line" d="M-24 60V4M24 60V4"/></g>`,
  drag: `<circle class="line" cy="-56" r="11"/><path class="thick" d="M0 -44V54M-28 -28H28M-52 12C-46 68 46 68 52 12"/><path class="fill" d="M-66 22 -52 -8 -36 20ZM66 22 52 -8 36 20Z"/>`,
  mirror: `<path class="fill" d="M-54 -58Q0 -30 54 -58V14Q46 62 0 68 -46 62 -54 14Z"/><circle class="hole" cx="-23" cy="-10" r="20"/><circle class="hole" cx="23" cy="-10" r="20"/><circle class="fill" cx="-23" cy="-10" r="9"/><circle class="fill" cx="23" cy="-10" r="9"/><path class="hole" d="M-8 12H8L0 34Z"/>`,
  bury: `<path class="thick" d="M0 34V-20"/><path class="fill" d="M0 -14C-2 -50 -30 -62 -56 -56 -54 -28 -32 -10 0 -14ZM0 -26C4 -58 28 -70 50 -66 50 -42 32 -22 0 -26Z"/><ellipse class="fill" cy="50" rx="22" ry="17"/><path class="line" d="M-62 30H-14M14 30H62"/>`,
  leap: `<path class="fill" d="M2 -74C36 -34 54 -12 46 26 40 58 18 68 0 68 -18 68 -42 58 -46 26 -46 2 -28 -8 -24 -34 -8 -26 2 -44 2 -74Z"/><path class="hole" d="M2 -8C18 14 22 24 20 38 16 56 -16 56 -20 38 -20 22 -4 14 2 -8Z"/>`,
  raise: `<path class="fill" d="M-42 -66H42V-50H-42ZM-28 -46H28L32 48H-32ZM-46 52H46V68H-46Z"/><path class="cut" d="M-12 -40V44M0 -40V44M12 -40V44"/>`,
  reverse: `<path class="fill" d="M-46 -66H46V-52C46 -22 9 -10 9 0 9 10 46 22 46 52V66H-46V52C-46 22 -9 10 -9 0 -9 -10 -46 -22 -46 -52Z"/><path class="hole" d="M-28 -46H28C22 -28 8 -22 0 -12 -8 -22 -22 -28 -28 -46Z"/>`,
  seal: `<circle class="thick" cy="-38" r="25"/><path class="thick" d="M0 -12V68M0 36H28M0 62H34"/>`,
  trail: `<path class="thick" d="M-62 46C-62 4 -26 4 -22 34S14 62 16 24 -26 -10 -14 -40 32 -58 42 -38"/><path class="fill" d="M30 -46 56 -44 62 -20 42 -14 30 -28Z"/><circle class="hole" cx="46" cy="-32" r="3.5"/>`,
};

function drawShield({ blocks }) {
  const [count, shape, open] = RIM_SHAPES[blocks.trigger.id];
  const studs = LAWS.indexOf(blocks.law) + 1;
  return `
    <circle class="fill" r="198"/>
    <circle class="hole" r="189"/>
    ${around(count, 169, () => `<path class="${open ? "line" : "fill"}" d="${shape}"/>`)}
    <circle class="fill" r="149"/>
    <circle class="hole" r="142"/>
    ${around(studs, 132, () => `<circle class="stud" r="5"/>`)}
    ${FIELDS[blocks.property.id]()}
    ${DEVICES[blocks.verb.id]}`;
}
