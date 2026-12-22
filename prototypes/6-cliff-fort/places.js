const wall = (x, y, count, stepX, stepY = 0) => Array.from({ length: count }, (_, i) => ({ x: x + i * stepX, y: y + i * stepY, r: 14 }));
const pillar = (x, y) => ({ x, y, r: 26, isPillar: true });

const FORT = [
  {
    name: "The path", isCliff: true, width: 1500, height: 900, start: { x: 110, y: 420 }, gate: { x: 1470, y: 420 },
    drops: [{ x: 0, y: 660, width: 1500, height: 240 }],
    posts: [...wall(560, 150, 4, 30), ...wall(1000, 280, 4, 0, 30)], rocks: [[420, 300], [820, 520], [1200, 180]],
    entries: [[1420, 250], [1420, 420], [1420, 590], [760, 60], [1100, 60]],
    waves: [{ hound: 3 }, { hound: 5 }, { hound: 6 }, { hound: 8 }, { hound: 10 }],
  },
  {
    name: "The bridge", isCliff: true, width: 1700, height: 960, start: { x: 110, y: 480 }, gate: { x: 1670, y: 480 },
    drops: [{ x: 260, y: 0, width: 1080, height: 330 }, { x: 260, y: 630, width: 1080, height: 330 }],
    posts: [], rocks: [[640, 480], [1000, 420]],
    entries: [[1450, 300], [1450, 660], [1600, 400], [1600, 560], [1400, 480]],
    waves: [{ hound: 5 }, { archer: 2, hound: 4 }, { archer: 3, hound: 5 }, { archer: 2, hound: 9 }, { archer: 5, hound: 2 }, { archer: 4, hound: 9 }],
  },
  {
    name: "The courtyard", isCliff: true, width: 1400, height: 1000, start: { x: 110, y: 420 }, gate: { x: 1370, y: 420 },
    drops: [{ x: 0, y: 765, width: 1400, height: 235 }],
    posts: [...wall(40, 755, 10, 28), ...wall(520, 755, 8, 28), ...wall(940, 755, 6, 28), ...wall(1290, 755, 4, 28)], rocks: [[500, 300], [900, 300], [700, 560]],
    entries: [[1330, 200], [1330, 420], [1330, 640], [700, 60], [1050, 60]],
    waves: [{ brute: 1, hound: 4 }, { archer: 3, hound: 9 }, { brute: 2, archer: 3, hound: 5 }, { hound: 14 }, { brute: 3, hound: 8 }, { brute: 3, archer: 4 }, { brute: 3, archer: 4, hound: 9 }],
  },
  {
    name: "The cliff top", isCliff: true, width: 1500, height: 1100, start: { x: 350, y: 550 }, home: true,
    drops: [{ x: 0, y: 0, width: 1500, height: 150 }, { x: 0, y: 950, width: 1500, height: 150 }, { x: 0, y: 150, width: 190, height: 800 }, { x: 1310, y: 150, width: 190, height: 800 }],
    posts: [pillar(560, 350), pillar(940, 350), pillar(750, 550), pillar(560, 750), pillar(940, 750)], rocks: [],
    entries: [[1230, 260], [1230, 840], [270, 260], [270, 840], [1230, 550]],
    waves: [{ ram: 1 }],
  },
];
