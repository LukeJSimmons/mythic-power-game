const ICON_INKS = { bark: "#6B4A3C", plank: "#D9B07C", wheat: "#E8BE6A", olive: "#7C8A52", teal: "#4B7F7B", foam: "#A9CCC5", stone: "#A79683", pale: "#D0C3B2", clay: "#C9785A", paper: "#FFF8EA" };
const ICONS = {
  wood: [["M4 8h13v8H4a4 4 0 0 1 0-8z", "bark"], ["M17 8a3 4 0 1 1 0 8 3 4 0 0 1 0-8z", "plank"]],
  food: [["M11 10h2v11h-2z", "olive"], ["M12 2c3.500 3.500 3.500 8.500 0 12-3.500-3.500-3.500-8.500 0-12z", "wheat"], ["M10.500 20C6 19 4 15.500 4.500 11.500c4 .500 6.500 4 6 8.500zM13.500 20c4.500-1 6.500-4.500 6-8.500-4 .500-6.500 4-6 8.500z", "wheat"]],
  fish: [["M2 12c4-6.500 11-6.500 15 0-4 6.500-11 6.500-15 0zM15 12l7-5v10z", "teal"], ["M6 10h2v2H6z", "paper"]],
  stone: [["M5 19l-3-6 5-8h9l6 6-2 8z", "stone"], ["M7 5h9l3 5-6 3-7-3z", "pale"]],
  ore: [["M5 19l-3-6 5-8h9l6 6-2 8z", "stone"], ["M9 7l2.500 3.500L9 14l-2.500-3.500zM15.500 10l2.500 3.500-2.500 3.500-2.500-3.500z", "clay"]],
  planks: [["M3 6h18v5H3zM3 13h18v5H3z", "plank"], ["M6 8h2v1H6zM6 15h2v1H6z", "bark"]],
  cloth: [["M4 5h16v14c-3-2-5 2-8 0s-5 2-8 0z", "clay"], ["M7 8h10v2H7zM7 12h10v2H7z", "paper"]],
  brick: [["M3 5h11v6H3zM16 5h5v6h-5zM3 13h5v6H3zM10 13h11v6H10z", "clay"]],
  reeds: [["M7 4h2v17H7zM12 7h2v14h-2zM17 3h2v18h-2z", "olive"], ["M6 3h4v6H6zM16 2h4v6h-4z", "bark"]],
  "spring-stone": [["M4 17l3-9 6-3 6 5 1 7z", "stone"], ["M6 19c3-3 4 1 7-1s4 0 5 0v2H6z", "paper"]],
  "cloud-wool": [["M6 17a4 4 0 0 1 0-8 6 6 0 0 1 11-1 4.500 4.500 0 0 1 1 9z", "paper"], ["M6 18h12v2H6z", "stone"]],
  "cloud-hoist": [["M5 3h3v18H5zM4 3h15v3H4z", "bark"], ["M16 6h2v8h-2z", "stone"], ["M13 13h8v7h-8z", "paper"]],
  "sky-iron": [["M5 19l-2-6 5-9h8l5 7-3 8z", "stone"], ["M9 6h5l2 6-5 2z", "paper"]],
  "wind-vane": [["M11 10h2v12h-2z", "bark"], ["M12 10L5 4l6-2zM12 10l6-7 2 6zM12 10l7 6-6 2zM12 10l-6 7-2-6z", "stone"]],
  "glow-shard": [["M8 20l-3-7 5-10 3 9zM13 20l1-12 6 5-2 7z", "paper"], ["M5 19h15v2H5z", "stone"]],
  glowstone: [["M12 3l7 7-3 10H8L5 10z", "paper"], ["M12 7l3 4-3 6-3-6z", "stone"]],
  hides: [["M5 4l4 2h6l4-2-2 6 3 8-5-2-3 4-3-4-5 2 3-8z", "bark"]],
  relics: [["M7 3h10l-1 5c3 3 3 9 0 13H8c-3-4-3-10 0-13z", "stone"], ["M9 12h6v2H9z", "paper"]],
  "young-creature": [["M4 10l3-6 3 4h4l3-4 3 6c1 6-3 11-8 11s-9-5-8-11z", "bark"], ["M8 12h2v2H8zM14 12h2v2h-2z", "paper"]],
  pearls: [["M3 15c2 5 16 5 18 0z", "stone"], ["M12 6a5 5 0 1 1 0 10 5 5 0 0 1 0-10z", "paper"], ["M10 8h2v2h-2z", "pale"]],
  "dried-fish": [["M2 4h20v2H2z", "bark"], ["M12 6c5 4 5 9 0 13-5-4-5-9 0-13zM12 18l-4 4h8z", "wheat"]],
  "dried-food": [["M2 4h20v2H2z", "bark"], ["M7 6h3v9a1.500 1.500 0 0 1-3 0zM14 6h3v12a1.500 1.500 0 0 1-3 0z", "olive"]],
};

function iconFor(item, size = 20) {
  const make = (tag, values) => {
    const node = document.createElementNS("http://www.w3.org/2000/svg", tag);
    for (const [name, value] of Object.entries(values)) node.setAttribute(name, value);
    return node;
  };
  const icon = make("svg", { viewBox: "0 0 24 24", width: size, height: size, "aria-hidden": "true", class: "icon" });
  icon.append(...(ICONS[item] ?? []).map(([d, ink]) => make("path", { d, fill: ICON_INKS[ink] })));
  return icon;
}

function goodsIcon(item, size = 20) {
  const node = Object.assign(document.createElement("span"), { className: "goods-icon", title: goodsNeedName(item) });
  node.append(iconFor(goodsMaterial(item), size));
  const [mark] = goodsMarks(item);
  if (mark) node.append(Object.assign(document.createElement("i"), { className: `gem ${MARK_GROUPS[mark] ? mark : markGroup(mark)}` }));
  return node;
}
