const ICON_INKS = { bark: "#6B4A3C", plank: "#D9B07C", wheat: "#E8BE6A", olive: "#7C8A52", teal: "#4B7F7B", foam: "#A9CCC5", stone: "#A79683", pale: "#D0C3B2", clay: "#C9785A", paper: "#FFF8EA" };
const ICONS = {
  wood: [["M4 8h13v8H4a4 4 0 0 1 0-8z", "bark"], ["M17 8a3 4 0 1 1 0 8 3 4 0 0 1 0-8z", "plank"]],
  food: [["M11 10h2v11h-2z", "olive"], ["M12 2c3.500 3.500 3.500 8.500 0 12-3.500-3.500-3.500-8.500 0-12z", "wheat"], ["M10.500 20C6 19 4 15.500 4.500 11.500c4 .500 6.500 4 6 8.500zM13.500 20c4.500-1 6.500-4.500 6-8.500-4 .500-6.500 4-6 8.500z", "wheat"]],
  fish: [["M2 12c4-6.500 11-6.500 15 0-4 6.500-11 6.500-15 0zM15 12l7-5v10z", "teal"], ["M6 10h2v2H6z", "paper"]],
  stone: [["M5 19l-3-6 5-8h9l6 6-2 8z", "stone"], ["M7 5h9l3 5-6 3-7-3z", "pale"]],
  ore: [["M5 19l-3-6 5-8h9l6 6-2 8z", "stone"], ["M9 7l2.500 3.500L9 14l-2.500-3.500zM15.500 10l2.500 3.500-2.500 3.500-2.500-3.500z", "clay"]],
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
  const mark = goodsMark(item);
  if (mark) node.append(Object.assign(document.createElement("i"), { className: `gem ${MARK_GROUPS[mark] ? mark : markGroup(mark)}` }));
  return node;
}
