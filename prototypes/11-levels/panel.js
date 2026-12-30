const PANEL = (() => {
  const NOTE_STAYS = 4000;
  const NARROW = 560;
  const SVG = "http://www.w3.org/2000/svg";
  const SKILL_ART = {
    broad: "M12 20 3 7q9-6 18 0z",
    echo: "M4 8q5 4 0 8M9 5q9 7 0 14M14 2q13 10 0 20",
    ripple: "M12 10a2 2 0 1 0 .01 0M12 6a6 6 0 1 0 .01 0M12 2a10 10 0 1 0 .01 0",
    linger: "M6 3h12M6 21h12M7 3c0 8 10 10 10 18M17 3c0 8-10 10-10 18",
    keepsake: "M7 4h10l4 6-9 11-9-11zM3 10h18",
    collection: "m12 2 4 4-4 4-4-4zM6 12l4 4-4 4-4-4zM18 12l4 4-4 4-4-4z",
    deeper: "M12 3v13M6 10l6 6 6-6M5 21h14",
    rebound: "M9 3 4 8l5 5M4 8h11a6 6 0 0 1 0 12H8",
    snapback: "M12 2v5M12 17v5M2 12h5M17 12h5M5 5l3.5 3.5M15.5 15.5 19 19M19 5l-3.5 3.5M8.5 15.5 5 19",
    taste: "M12 3c4 5 6 8 6 11a6 6 0 0 1-12 0c0-3 2-6 6-11z",
    wayfarer: "M11 3v18M11 5h7l3 3-3 3h-7M11 13H6l-3 2.5L6 18h5",
    secondNature: "M13 2 5 13h6l-1 9 9-12h-6z",
    handOn: "M4 5v14M8 12h12M14 6l6 6-6 6",
    chain: "M10 8H7a4 4 0 0 0 0 8h3M14 8h3a4 4 0 0 1 0 8h-3M8 12h8",
    cascade: "M12 2v18M9 17l3 3 3-3M12 8l-8 7M4 10v5h5M12 8l8 7M20 10v5h-5",
    together: "M8 5a3 3 0 1 0 .01 0M16 5a3 3 0 1 0 .01 0M2 20c0-8 12-8 12 0M16 14c4 0 6 2 6 6",
  };
  const parts = {};
  let world = null, seen = "", note = "", noteTimer = 0, chosen = "", watcher = null;

  const make = (tag, name = "", text = "") => Object.assign(document.createElement(tag), { className: name, textContent: text });
  const put = (parent, ...children) => (parent.append(...children), parent);
  const plural = (count, word) => `${count} ${word}${count === 1 ? "" : "s"}`;
  const isHome = (hero) => MAP.isHome(hero.x, hero.y);

  const SAVING = `one-valley-11-saving${typeof location === "undefined" ? "" : new URLSearchParams(location.search).get("player") ?? ""}`;
  let saving = "";
  try { saving = localStorage.getItem(SAVING) ?? ""; } catch {}

  function save(id) {
    saving = saving === id ? "" : id;
    try { localStorage.setItem(SAVING, saving); } catch {}
    PANEL.refresh();
  }

  function say(words) {
    note = words;
    clearTimeout(noteTimer);
    noteTimer = setTimeout(() => { note = ""; PANEL.refresh(); }, NOTE_STAYS);
  }

  const isKnown = (id) => skillHas(world.hero, id);
  const canAfford = (id) => GROW.pointsOf(world.hero) >= skillCost(id);
  const names = (ids) => ids.map((id) => SKILLS[id].name).join(" and ");

  function choose(id) {
    chosen = id;
    note = "";
    PANEL.refresh();
  }

  function stopsLearning(id) {
    const { hero } = world, cost = skillCost(id);
    if (!skillIsReached(hero, id)) return `Learn ${SKILLS[SKILLS[id].needs].name} first.`;
    if (!canAfford(id)) return `You need ${plural(cost - GROW.pointsOf(hero), "more point")}. Do more in the valley to earn them.`;
    return PANEL.learnsAtHome && !isHome(hero) ? "Go home to learn this." : "";
  }

  function stopsForgetting(id) {
    const leaning = skillLeaning(world.hero, id);
    if (leaning.length) return `Take back ${names(leaning)} first.`;
    return isHome(world.hero) ? "" : "Go home to take this back.";
  }

  function press() {
    const { hero } = world, { name } = SKILLS[chosen], known = isKnown(chosen), stop = known ? stopsForgetting(chosen) : stopsLearning(chosen);
    if (stop) return;
    if (known ? skillForget(hero, chosen) : skillLearn(hero, chosen)) say(known ? `You took back ${name}.` : `You learned ${name}.`);
    PANEL.refresh();
  }

  function skillArt(id) {
    const icon = document.createElementNS(SVG, "svg"), path = document.createElementNS(SVG, "path");
    icon.setAttribute("viewBox", "0 0 24 24");
    icon.setAttribute("aria-hidden", "true");
    path.setAttribute("d", SKILL_ART[id]);
    icon.append(path);
    return icon;
  }

  const tierOf = (id) => (SKILLS[id].needs ? tierOf(SKILLS[id].needs) + 1 : 1);

  function skillNode(id, column, wide) {
    const node = make("button", "panel-node"), dot = put(make("span", "panel-dot"), skillArt(id)), badge = make("span", "panel-badge"), state = make("span", "panel-state");
    node.type = "button";
    node.style.setProperty("--column", column);
    node.style.setProperty("--wide", wide);
    node.style.setProperty("--tier", tierOf(id) + 1);
    node.addEventListener("click", () => choose(id));
    const line = document.createElementNS(SVG, "path");
    parts.lines.append(line);
    parts.skills[id] = { node, dot, badge, state, line, art: "" };
    return put(node, put(dot, badge), put(make("span", "panel-words"), make("span", "panel-node-name", SKILLS[id].name), state));
  }

  function buildTree() {
    let column = 1;
    for (const branch of skillBranches()) {
      const ids = Object.keys(SKILLS).filter((id) => SKILLS[id].branch === branch), tiers = {};
      const places = ids.map((id) => [id, (tiers[tierOf(id)] = (tiers[tierOf(id)] ?? 0) + 1) - 1]), wide = Math.max(...Object.values(tiers));
      const label = make("h4", "panel-branch", branch);
      label.style.setProperty("--column", column);
      label.style.setProperty("--wide", wide);
      parts.tree.append(label, ...places.map(([id, along]) => skillNode(id, column + along, SKILLS[id].needs ? 1 : wide)));
      for (const id of ids) parts.skills[id].label = label;
      column += wide;
    }
  }

  function drawLines() {
    const { tree, lines, skills } = parts, { clientWidth: wide, clientHeight: tall } = tree;
    if (!wide) return;
    lines.setAttribute("viewBox", `0 0 ${wide} ${tall}`);
    const middle = ({ dot }) => ({ x: dot.offsetLeft + dot.offsetWidth / 2, y: dot.offsetTop + dot.offsetHeight / 2 });
    for (const [id, part] of Object.entries(skills)) {
      const to = middle(part), { needs } = SKILLS[id], from = needs ? middle(skills[needs]) : { x: wide <= NARROW ? 8 : wide / 2, y: 0 }, half = (from.y + to.y) / 2;
      const isAcross = wide <= NARROW, turn = Math.min(14, to.y - from.y), fork = needs ? to.y : part.label.offsetTop, bend = needs ? half : fork * 0.6;
      part.line.setAttribute("d", isAcross ? `M${from.x} ${from.y}V${to.y - turn}q0 ${turn} ${turn} ${turn}H${to.x}` : `M${from.x} ${from.y}C${from.x} ${bend} ${to.x} ${bend} ${to.x} ${fork}V${to.y}`);
    }
  }

  function shapeArt(shape) {
    const { points } = shape.area({ x: 0, y: 0 }, -Math.PI / 2, 200, 1, false), all = [...points, { x: 0, y: 0 }];
    const [left, right] = [Math.min, Math.max].map((most) => most(...all.map(({ x }) => x))), [top, low] = [Math.min, Math.max].map((most) => most(...all.map(({ y }) => y)));
    const size = Math.max(right - left, low - top) * 1.12, icon = document.createElementNS(SVG, "svg");
    icon.setAttribute("viewBox", [(left + right - size) / 2, (top + low - size) / 2, size, size].join(" "));
    icon.setAttribute("aria-hidden", "true");
    const area = document.createElementNS(SVG, "path"), me = document.createElementNS(SVG, "circle");
    area.setAttribute("d", `M${points.map(({ x, y }) => `${x} ${y}`).join("L")}z`);
    area.setAttribute("class", "panel-area");
    me.setAttribute("r", size * 0.07);
    me.setAttribute("class", "panel-me");
    icon.append(area, me);
    return icon;
  }

  function fact(art, title, name, key, ...lines) {
    const heading = put(make("h3"), title);
    if (name) put(heading, make("b", "panel-part", name));
    if (key) put(heading, make("kbd", "", key[0]), make("kbd", "on-pad", key[1]));
    return put(make("section", "panel-fact"), put(make("span", "panel-art"), art), put(make("div"), heading, ...lines.filter(Boolean).map((words) => make("p", "", words))));
  }

  function drawPower({ name, text, law, shape, movement, reaction }) {
    parts.title.textContent = name;
    parts.low.textContent = law.low;
    parts.high.textContent = law.high;
    parts.facts.replaceChildren(...[
      fact(shapeArt(shape), "Hit", shape.name, ["Click", "X"], text.hit, text.shape),
      fact(screenIcon("dash", 34), "Dash", movement.name, ["Space", "A"], text.movement, text.dash),
      text.reaction && fact(screenIcon("spark", 34), "By itself", reaction.name, null, text.reaction),
      text.harm && fact(screenIcon("crack", 34), "How it hurts", "", null, text.harm),
    ].filter(Boolean));
    parts.tip.hidden = !text.tip;
    parts.tip.replaceChildren(make("b", "", "Try this"), ` ${text.tip}`);
  }

  function growthRow() {
    const list = make("ul", "panel-pays");
    for (const [kind, paid] of Object.entries(GROW_PAYS)) {
      const row = make("li");
      if (typeof GUIDE_ART !== "undefined") guidePicture(GUIDE_ART[kind] ?? GUIDE_ART.other, row);
      list.append(put(row, make("span", "", kind === "boulder" ? "rock" : kind), make("b", "", `+${paid}`)));
    }
    return put(make("details", "panel-earns"), make("summary", "", "What makes my power grow"), list, make("p", "", `The first of each pays ${GROW_FIRSTS.kind} more, and each new place pays ${GROW_FIRSTS.region}. Danger pays extra. Every level makes my power stronger and gives a point for a skill.`));
  }

  function drawSkills(hero) {
    for (const [id, part] of Object.entries(parts.skills)) {
      const { node, badge, state, line } = part, known = isKnown(id), reached = skillIsReached(hero, id), ready = !known && reached && canAfford(id), art = known ? "check" : ready ? "plus" : reached ? "" : "lock";
      for (const [name, is] of [["is-known", known], ["is-ready", ready], ["is-locked", !known && !reached]]) node.classList.toggle(name, is);
      node.setAttribute("aria-pressed", id === chosen);
      line.setAttribute("class", known ? "is-known" : reached ? "is-reached" : "");
      if (known) parts.lines.append(line);
      if (part.art !== art) badge.replaceChildren(...(art ? [screenIcon(art, 13)] : []));
      part.art = art;
      badge.hidden = !art;
      state.textContent = known ? "Learned" : plural(skillCost(id), "point");
      state.append(put(make("span", "unseen"), ready ? ", ready to learn" : known || reached ? "" : ", locked"));
    }
  }

  function drawChosen(power) {
    const { name, branch, text } = SKILLS[chosen], known = isKnown(chosen), stop = known ? stopsForgetting(chosen) : stopsLearning(chosen);
    parts.chosenName.textContent = name;
    parts.chosenBranch.textContent = branch;
    parts.chosenText.textContent = text(power);
    parts.stop.textContent = note || stop;
    parts.stop.classList.toggle("is-done", Boolean(note));
    parts.act.hidden = Boolean(stop);
    parts.act.classList.toggle("is-back", known);
    parts.act.textContent = known ? "Take it back" : `Learn for ${plural(skillCost(chosen), "point")}`;
    parts.pin.hidden = known;
    parts.pin.textContent = saving === chosen ? "Stop saving for this" : "Save for this";
  }

  let meeting = null;

  function meetWords(power, stepId) {
    const { text, law, shape, movement, reaction, bend } = power;
    const all = [LAWS, BENDS, SHAPES, REACTIONS, MOVEMENTS].reduce((product, list) => product * Object.keys(list).length, 1);
    return {
      law: { title: `I turn things ${law.low} or ${law.high}`, lines: [`One of ${all.toLocaleString("en")} powers, and it's mine alone. It works on trees, crops, fish and rocks as well as foes, and grows as I use it.`, text.harm] },
      hit: { title: `Hit: ${bend.name}, ${shape.name.toLowerCase()}`, key: ["Click", "X"], lines: [text.hit, text.shape] },
      dash: { title: `Dash: ${movement.name}`, key: ["Space", "A"], lines: [text.movement, text.dash] },
      reaction: { title: `By itself: ${reaction.name}`, lines: [text.reaction] },
      tip: { title: "Try this", lines: [text.tip] },
    }[stepId];
  }

  function meetPlay(demo, canvas) {
    const painter = new DemoPainter(canvas, demo);
    let last = performance.now();
    const tick = (now) => {
      if (!canvas.isConnected || canvas.closest(".sheet").hidden) return;
      const passed = Math.min(0.1, (now - last) / 1000);
      last = now;
      for (let left = passed; left > 0; left -= 1 / 60) demo.step(1 / 60);
      painter.draw(demo.world, demo.input ?? {});
      meeting = requestAnimationFrame(tick);
    };
    meeting = requestAnimationFrame(tick);
  }

  function meetSteps(element, power, limit, done) {
    const steps = demoSteps(power);
    const progress = make("p", "meet-progress"), title = make("h3", "panel-title"), canvas = make("canvas", "meet-demo"), words = make("div", "meet-words");
    const button = (label, name, act) => Object.assign(make("button", name, label), { type: "button", onclick: act });
    const skip = button("Skip", "meet-skip", done), back = button("Back", "meet-back", () => show(at - 1));
    const next = button("Next", "is-main", () => (at === steps.length - 1 ? done() : show(at + 1)));
    canvas.setAttribute("aria-hidden", "true");
    words.setAttribute("aria-live", "polite");
    let at = 0;
    function show(to) {
      at = to;
      const stepId = steps[at], { title: heading, key, lines } = meetWords(power, stepId), isLast = at === steps.length - 1;
      cancelAnimationFrame(meeting);
      progress.textContent = `${power.name} · ${at + 1} of ${steps.length}`;
      title.textContent = heading;
      if (key) title.append(make("kbd", "", key[0]), make("kbd", "on-pad", key[1]));
      words.replaceChildren(...lines.filter(Boolean).map((line) => make("p", "", line)));
      canvas.hidden = stepId === "tip";
      back.hidden = at === 0;
      skip.hidden = isLast;
      next.textContent = isLast ? "Try it out" : "Next";
      if (stepId !== "tip") meetPlay(makeDemo(power, stepId, { limit }), canvas);
      next.focus();
    }
    element.replaceChildren(put(make("div", "panel meet"), progress, title, canvas, words, put(make("div", "meet-row"), skip, back, next)));
    show(0);
  }

  return {
    learnsAtHome: false,
    get saving() { return saving; },

    mount(element, nextWorld) {
      world = nextWorld;
      seen = note = "";
      Object.assign(parts, { powerId: "", skills: {}, title: make("h3", "panel-title"), low: make("span", "panel-low"), high: make("span", "panel-high"), facts: make("div", "panel-facts"), tip: make("p", "panel-tip"), level: make("strong", "panel-level"), left: make("span", "panel-left"), bar: make("div", "panel-bar"), fill: make("div", "panel-fill"), points: make("p", "panel-points"), count: make("b") });
      Object.assign(parts, { tree: make("section", "panel-tree"), lines: document.createElementNS(SVG, "svg"), chosenName: make("h3"), chosenBranch: make("span", "panel-part"), chosenText: make("p"), stop: make("p", "panel-stop"), act: make("button", "panel-act") });
      parts.lines.setAttribute("class", "panel-lines");
      parts.lines.setAttribute("aria-hidden", "true");
      parts.tree.setAttribute("aria-label", "Skills");
      parts.tree.append(parts.lines);
      buildTree();
      parts.act.type = "button";
      parts.act.addEventListener("click", press);
      Object.assign(parts, { pin: make("button", "panel-act is-back"), saving: make("div", "panel-saving"), savingText: make("span"), savingFill: make("div", "panel-fill") });
      parts.pin.type = "button";
      parts.pin.addEventListener("click", () => save(chosen));
      put(parts.saving, parts.savingText, put(make("div", "panel-bar"), parts.savingFill));
      chosen = Object.keys(SKILLS).find((id) => !isKnown(id) && !stopsLearning(id)) ?? Object.keys(SKILLS)[0];
      parts.bar.setAttribute("role", "progressbar");
      parts.bar.setAttribute("aria-label", "Progress to the next level");
      parts.stop.setAttribute("role", "status");
      put(parts.points, screenIcon("star", 18), parts.count);
      const law = put(make("p", "panel-law"), parts.low, make("span", "panel-or", "or"), parts.high);
      const growth = put(make("section", "panel-growth"), put(make("div", "panel-row"), parts.level, parts.left, parts.points), put(parts.bar, parts.fill), parts.saving, growthRow());
      const root = put(make("section", "panel-root"), put(make("div", "panel-row"), parts.title, law), parts.facts, parts.tip);
      const detail = put(make("section", "panel-chosen"), put(make("div"), put(make("div", "panel-chosen-name"), parts.chosenName, parts.chosenBranch), parts.chosenText, parts.stop), put(make("div", "panel-presses"), parts.act, parts.pin));
      element.replaceChildren(put(make("div", "panel"), growth, root, parts.tree, detail));
      watcher?.disconnect();
      watcher = new ResizeObserver(drawLines);
      watcher.observe(parts.tree);
      PANEL.refresh();
    },

    landing() {
      const isWaiting = skillCanLearn(world.hero), body = parts.tree.closest(".sheet-body");
      return isWaiting && body ? parts.tree.getBoundingClientRect().top - body.getBoundingClientRect().top + body.scrollTop - 12 : 0;
    },

    meet(element, { power, limit }, done) {
      meetSteps(element, power, limit, done);
    },

    refresh() {
      if (!world) return;
      const { hero } = world, { power } = hero, home = isHome(hero), { level, left, cost } = GROW.standing(hero);
      const known = Object.keys(hero.skills ?? {}).join();
      const now = [power.id, level, Math.floor(left), known, home, note, chosen, saving].join("|");
      if (now === seen) return;
      seen = now;
      if (parts.powerId !== power.id) drawPower(power);
      parts.powerId = power.id;
      const points = GROW.pointsOf(hero), share = Math.floor(GROW.shareOf(hero) * 100);
      parts.level.textContent = `Level ${level}`;
      parts.left.textContent = cost ? `${Math.ceil(cost - left)} more to level ${level + 1}` : "As high as it goes";
      parts.fill.style.width = `${share}%`;
      parts.bar.setAttribute("aria-valuenow", share);
      parts.points.classList.toggle("has-points", points > 0);
      parts.count.textContent = `${plural(points, "point")} to spend`;
      const goal = skillSaving(hero, saving);
      parts.saving.hidden = !goal;
      if (goal) {
        parts.savingText.textContent = `Saving for ${SKILLS[goal.id].name}: ${goal.have} of ${plural(goal.need, "point")}`;
        parts.savingFill.style.width = `${goal.share * 100}%`;
      }
      drawSkills(hero);
      drawChosen(power);
    },
  };
})();
