const wall = (x, y, count, stepX, stepY = 0) => Array.from({ length: count }, (_, i) => ({ x: x + i * stepX, y: y + i * stepY, r: 14 }));
const pillar = (x, y) => ({ x, y, r: 26, isPillar: true });
const crag = (x, y, r = 50) => ({ x, y, r, isRock: true });
const crags = (x, y, count, stepX, stepY = 0, r = 50) => Array.from({ length: count }, (_, i) => crag(x + i * stepX, y + i * stepY, r));
const prop = (x, y) => ({ x, y, r: 18, isProp: true });
const decorate = (kind, ...spots) => spots.map(([x, y]) => ({ kind, x, y }));

const TRIP_NAMES = { fort: "The cliff fort", mine: "The old mine", pass: "The high pass" };
const EAST = 0, SOUTH = Math.PI / 2;

const TRIPS = {
  fort: [
    {
      name: "The path", theme: "fort", isCliff: true, width: 1500, height: 900, start: { x: 110, y: 420 }, gate: { x: 1470, y: 420 },
      drops: [{ x: 0, y: 660, width: 1500, height: 240 }],
      posts: [...wall(560, 150, 4, 30), ...wall(1000, 280, 4, 0, 30)], rocks: [[420, 300], [820, 520], [1200, 180]],
      entries: [[1420, 250], [1420, 420], [1420, 590], [760, 60], [1100, 60]],
      goal: { kind: "break", dens: [[800, 330], [1300, 540], [1180, 90], [400, 130]], open: 1 },
      decor: [...decorate("tuft", [240, 180], [330, 560], [690, 600], [930, 120], [1330, 330]), ...decorate("banner", [1440, 320], [1440, 520]), ...decorate("bones", [860, 250], [1240, 610])],
      waves: [{ hound: 3 }, { hound: 5 }, { hound: 6 }, { hound: 8 }, { hound: 10 }],
    },
    {
      name: "The bridge", theme: "fort", isCliff: true, width: 1700, height: 960, start: { x: 110, y: 480 }, gate: { x: 1670, y: 480 },
      drops: [{ x: 260, y: 0, width: 1080, height: 330 }, { x: 260, y: 630, width: 1080, height: 330 }, { x: 960, y: 480, r: 48 }],
      posts: [...wall(420, 340, 3, 28), ...wall(700, 620, 3, 28), ...wall(1160, 340, 3, 28)], rocks: [[640, 480], [1120, 420]],
      entries: [[1450, 300], [1450, 660], [1600, 400], [1600, 560], [1400, 480]],
      goal: { kind: "hold", seconds: 13, spots: [{ x: 420, y: 480, r: 95 }, { x: 800, y: 480, r: 95 }, { x: 1180, y: 500, r: 95 }, { x: 1530, y: 480, r: 110 }] },
      decor: [...decorate("banner", [230, 310], [230, 650], [1370, 310], [1370, 650]), ...decorate("barrel", [150, 250], [1620, 240], [1590, 740]), ...decorate("bones", [900, 380])],
      waves: [{ hound: 5 }, { archer: 2, hound: 4 }, { archer: 3, hound: 5 }, { archer: 2, hound: 9 }, { archer: 5, hound: 2 }, { archer: 4, hound: 9 }],
    },
    {
      name: "The courtyard", theme: "fort", isCliff: true, width: 1400, height: 1000, start: { x: 110, y: 420 }, gate: { x: 1370, y: 420 },
      drops: [{ x: 0, y: 765, width: 1400, height: 235 }],
      posts: [...wall(40, 755, 10, 28), ...wall(520, 755, 8, 28), ...wall(940, 755, 6, 28), ...wall(1290, 755, 4, 28), ...wall(420, 200, 5, 0, 28), ...wall(980, 480, 5, 0, 28)], rocks: [[500, 300], [900, 300], [700, 560]],
      entries: [[1330, 200], [1330, 420], [1330, 640], [700, 60], [1050, 60]],
      ground: [{ kind: "fall", x: 60, y: 60, width: 1280, height: 660, every: 5 }],
      decor: [...decorate("banner", [300, 40], [620, 40], [1140, 40]), ...decorate("barrel", [60, 80], [95, 110], [1340, 90]), ...decorate("bones", [560, 640], [860, 180])],
      waves: [{ brute: 1, hound: 4 }, { archer: 3, hound: 9 }, { brute: 2, archer: 3, hound: 5 }, { hound: 14 }, { brute: 3, hound: 8 }, { brute: 3, archer: 4 }, { brute: 3, archer: 4, hound: 9 }],
    },
    {
      name: "The cliff top", boss: "The Ram", theme: "fort", isCliff: true, width: 1500, height: 1100, start: { x: 350, y: 550 }, lair: { x: 1080, y: 550 }, home: true,
      drops: [{ x: 0, y: 0, width: 1500, height: 150 }, { x: 0, y: 950, width: 1500, height: 150 }, { x: 0, y: 150, width: 190, height: 800 }, { x: 1310, y: 150, width: 190, height: 800 }],
      posts: [pillar(560, 350), pillar(940, 350), pillar(750, 550), pillar(560, 750), pillar(940, 750)], rocks: [],
      entries: [[1230, 260], [1230, 840], [270, 260], [270, 840], [1230, 550]],
      decor: [...decorate("banner", [230, 200], [1270, 200]), ...decorate("bones", [420, 880], [1120, 220], [1180, 700]), ...decorate("tuft", [260, 480], [700, 210], [860, 900])],
      waves: [{ ram: 1 }],
    },
  ],

  mine: [
    {
      name: "The tunnels", theme: "mine", isCliff: true, width: 1700, height: 860, start: { x: 90, y: 430 }, gate: { x: 1670, y: 430 },
      drops: [], rocks: [[300, 120], [1240, 740]],
      posts: [...crags(270, 275, 4, 76), ...crags(680, 275, 5, 76), ...crags(1170, 275, 4, 76), ...crags(270, 585, 3, 76), ...crags(620, 585, 5, 76), ...crags(1120, 585, 5, 76), crag(560, 20, 60), crag(1060, 845, 70), crag(1080, 10, 60), crag(560, 850, 70)],
      rails: [{ points: [[210, 430], [1510, 430]], carts: [0.2, 0.7] }, { points: [[150, 135], [1560, 135]], carts: [0.5] }, { points: [[150, 715], [1560, 715]], carts: [0.35] }],
      entries: [[1610, 430], [1610, 130], [1610, 730], [1120, 430]],
      goal: { kind: "break", dens: [[860, 90], [1000, 760], [1560, 300], [640, 770], [1330, 90]], open: 2 },
      decor: [...decorate("lamp", [180, 330], [610, 330], [1100, 330], [530, 530], [1040, 530]), ...decorate("beam", [610, 430], [1080, 430], [1500, 430]), ...decorate("crystal", [420, 60], [1240, 810], [1450, 60]), ...decorate("bones", [760, 800], [1500, 640])],
      waves: [{ hound: 4 }, { burrower: 2, hound: 4 }, { archer: 2, hound: 6 }, { burrower: 3, brute: 1, hound: 4 }, { brute: 2, hound: 6 }, { burrower: 3, archer: 3, hound: 7 }],
    },
    {
      name: "The long track", theme: "mine", isCliff: true, width: 2100, height: 960, start: { x: 110, y: 620 }, gate: { x: 2070, y: 380 },
      drops: [{ x: 1040, y: 740, r: 90 }], rocks: [],
      posts: [...crags(430, 420, 3, 80), crag(330, 170, 90), crag(300, 860, 80), ...crags(810, 660, 3, 0, 80), crag(790, 100, 80), ...crags(1040, 440, 4, 80), crag(1290, 80, 90), ...crags(1420, 740, 3, 80), crag(1640, 330, 70), crag(1830, 120, 80), crag(1860, 640, 80)],
      rails: [{ points: [[170, 620], [660, 620], [880, 270], [1430, 270], [1560, 560], [1720, 560], [1880, 380], [1990, 380]] }],
      entries: [[620, 110], [1000, 100], [1540, 130], [1980, 700], [1240, 860], [600, 860]],
      ground: [{ kind: "fall", x: 60, y: 60, width: 1980, height: 840, every: 5 }],
      goal: { kind: "escort", railId: 0 },
      decor: [...decorate("lamp", [250, 540], [740, 420], [1160, 210], [1600, 640], [1950, 320]), ...decorate("beam", [420, 620], [1100, 270], [1640, 560]), ...decorate("crystal", [90, 180], [1760, 860], [620, 220]), ...decorate("barrow", [120, 760], [1500, 420])],
      waves: [{ hound: 6 }, { hurler: 1, hound: 6 }, { archer: 3, hound: 5 }, { hurler: 2, hound: 7 }, { shield: 2, archer: 3, hound: 4 }, { brute: 2, hound: 7 }, { hurler: 2, burrower: 2, archer: 3, hound: 5 }],
    },
    {
      name: "The pillar hall", theme: "mine", isCliff: true, width: 1500, height: 1100, start: { x: 110, y: 550 }, gate: { x: 1470, y: 550 },
      drops: [{ x: 750, y: 550, r: 85 }], rocks: [[300, 700], [1200, 400], [620, 820]],
      posts: [crag(450, 330, 46), crag(750, 280, 46), crag(1050, 330, 46), crag(450, 770, 46), crag(750, 820, 46), crag(1050, 770, 46), crag(0, 0, 130), crag(1500, 0, 130), crag(0, 1100, 130), crag(1500, 1100, 130)],
      rails: [{ points: [[220, 430], [1290, 430]], carts: [0.1] }, { points: [[220, 670], [1290, 670]], carts: [0.9] }, { points: [[600, 140], [600, 960]], carts: [0.15] }, { points: [[900, 140], [900, 960]], carts: [0.85] }],
      entries: [[1400, 300], [1400, 800], [750, 70], [750, 1030], [1400, 550]],
      ground: [{ kind: "fall", x: 100, y: 60, width: 1300, height: 980, every: 7 }],
      decor: [...decorate("lamp", [380, 330], [1120, 330], [380, 770], [1120, 770]), ...decorate("crystal", [180, 180], [1330, 940], [760, 180]), ...decorate("bones", [840, 690], [300, 960])],
      waves: [{ shield: 2, hound: 7 }, { brute: 2, archer: 3, hound: 4 }, { drummer: 1, hound: 10 }, { burrower: 3, brute: 2, hound: 5 }, { shield: 3, archer: 4, hound: 5 }, { drummer: 1, brute: 3, hound: 8 }],
    },
    {
      name: "The deep hall", boss: "The Digger", theme: "mine", isCliff: true, width: 1500, height: 1100, start: { x: 350, y: 550 }, lair: { x: 1080, y: 550 }, home: true,
      drops: [], rocks: [],
      posts: [prop(520, 330), prop(780, 260), prop(1040, 340), prop(750, 550), prop(500, 780), prop(760, 850), prop(1030, 770), crag(0, 0, 130), crag(1500, 0, 130), crag(0, 1100, 130), crag(1500, 1100, 130), crag(750, 20, 70), crag(750, 1080, 70)],
      entries: [[1300, 260], [1300, 840], [200, 260], [200, 840], [1330, 550]],
      ground: [{ kind: "fall", x: 120, y: 120, width: 1260, height: 860, every: 9 }],
      decor: [...decorate("lamp", [160, 400], [160, 700], [1340, 400], [1340, 700]), ...decorate("crystal", [330, 110], [1180, 1000], [1120, 90], [300, 990]), ...decorate("barrow", [240, 560])],
      waves: [{ digger: 1 }],
    },
  ],

  pass: [
    {
      name: "The frozen lake", theme: "pass", isCliff: true, width: 1600, height: 1050, start: { x: 110, y: 520 }, gate: { x: 1570, y: 520 },
      drops: [{ x: 560, y: 330, r: 70 }, { x: 1010, y: 380, r: 80 }, { x: 620, y: 740, r: 80 }, { x: 1080, y: 760, r: 65 }],
      posts: [crag(300, 170, 60), crag(330, 900, 70), crag(820, 560, 40), crag(1330, 170, 60), crag(1320, 890, 65)], rocks: [[420, 520], [720, 420], [900, 700], [1200, 560], [800, 250], [780, 880]],
      ground: [{ kind: "ice", x: 240, y: 130, width: 1120, height: 800 }],
      entries: [[1500, 250], [1500, 520], [1500, 800], [820, 60], [820, 1000], [200, 100]],
      goal: { kind: "hold", seconds: 13, spots: [{ x: 800, y: 420, r: 90 }, { x: 860, y: 850, r: 90 }, { x: 1250, y: 420, r: 90 }] },
      decor: [...decorate("pine", [80, 120], [170, 990], [1540, 100], [1500, 980], [90, 860]), ...decorate("snow", [220, 330], [180, 720], [1430, 640], [1420, 340]), ...decorate("cairn", [170, 430])],
      waves: [{ hound: 4 }, { hurler: 1, hound: 5 }, { archer: 2, hound: 5 }, { shield: 2, hound: 6 }, { brute: 1, archer: 3, hound: 5 }, { brute: 2, hound: 9 }],
    },
    {
      name: "The windy ledge", theme: "pass", isCliff: true, width: 2000, height: 900, start: { x: 110, y: 380 }, gate: { x: 1970, y: 380 },
      drops: [{ x: 0, y: 680, width: 2000, height: 220 }],
      posts: [crag(420, 260, 44), crag(700, 470, 44), crag(960, 230, 44), crag(1180, 480, 44), crag(1450, 250, 44), crag(1700, 470, 44)], rocks: [[540, 200], [1080, 330], [1580, 360]],
      ground: [{ kind: "wind", x: 0, y: 0, width: 2000, height: 900, angle: SOUTH }],
      entries: [[1900, 150], [1900, 560], [1000, 60], [1500, 60], [600, 60]],
      rails: [{ points: [[230, 330], [560, 370], [820, 340], [1080, 380], [1320, 370], [1580, 340], [1880, 370]] }],
      goal: { kind: "escort", railId: 0 },
      decor: [...decorate("flag", [300, 100], [860, 80], [1320, 90], [1800, 90]), ...decorate("snow", [200, 560], [900, 590], [1400, 600]), ...decorate("cairn", [1840, 260]), ...decorate("bones", [1000, 600])],
      waves: [{ hound: 6 }, { archer: 3, hound: 5 }, { drummer: 1, hound: 8 }, { brute: 2, hound: 6 }, { hurler: 2, archer: 3, hound: 5 }, { brute: 2, archer: 4, hound: 6 }],
    },
    {
      name: "The boulder slope", theme: "pass", isCliff: true, width: 1600, height: 1100, start: { x: 110, y: 820 }, gate: { x: 1570, y: 480 },
      drops: [{ x: 0, y: 960, width: 1600, height: 140 }],
      posts: [crag(420, 500, 56), crag(800, 640, 56), crag(1180, 470, 56), crag(120, 420, 80), crag(1500, 800, 70)], rocks: [[600, 780], [1000, 800], [980, 420]],
      ground: [
        { kind: "boulders", every: 4.5, lanes: [280, 540, 660, 940, 1060, 1320].map((x) => ({ x, y: 40, angle: SOUTH, reach: 920 })) },
        { kind: "ice", x: 480, y: 330, width: 260, height: 420 }, { kind: "ice", x: 880, y: 550, width: 240, height: 330 },
      ],
      entries: [[1520, 250], [1520, 480], [1480, 640], [800, 240], [380, 240]],
      goal: { kind: "break", dens: [[800, 480], [1320, 760], [420, 300], [1180, 270], [600, 880]], open: 2 },
      decor: [...decorate("pine", [60, 130], [180, 180], [1540, 100], [1450, 900]), ...decorate("snow", [340, 120], [760, 110], [1200, 100]), ...decorate("cairn", [240, 700], [1420, 380]), ...decorate("bones", [720, 860])],
      waves: [{ hound: 8 }, { hurler: 2, hound: 7 }, { brute: 2, archer: 3, hound: 5 }, { shield: 3, archer: 3, hound: 5 }, { drummer: 1, brute: 2, hound: 9 }, { brute: 3, archer: 4, hound: 8 }],
    },
    {
      name: "The summit", boss: "The Giant", theme: "pass", isCliff: true, width: 1500, height: 1100, start: { x: 350, y: 550 }, lair: { x: 1080, y: 550 }, home: true,
      drops: [{ x: 0, y: 0, width: 1500, height: 130 }, { x: 0, y: 970, width: 1500, height: 130 }, { x: 0, y: 130, width: 170, height: 840 }, { x: 1330, y: 130, width: 170, height: 840 }],
      posts: [crag(560, 330, 34), crag(950, 790, 34), crag(560, 790, 34), crag(950, 330, 34)], rocks: [],
      thin: [{ x: 750, y: 260, r: 95 }, { x: 400, y: 720, r: 95 }, { x: 1120, y: 680, r: 95 }, { x: 760, y: 840, r: 95 }],
      ground: [{ kind: "ice", x: 750, y: 550, r: 170 }, { kind: "wind", x: 0, y: 0, width: 1500, height: 1100, angle: EAST, every: 15 }],
      entries: [[1250, 250], [1250, 850], [250, 250], [250, 850], [1250, 550]],
      decor: [...decorate("flag", [230, 200], [1270, 200]), ...decorate("cairn", [240, 440], [1260, 420]), ...decorate("snow", [640, 200], [420, 900], [1080, 900]), ...decorate("bones", [880, 460])],
      waves: [{ giant: 1 }],
    },
  ],
};
