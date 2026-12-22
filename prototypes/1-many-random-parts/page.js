const STORAGE_KEY = "power-forge";
const find = (id) => document.getElementById(id);

const SLOT_LABELS = {
  trigger: "Trigger", verb: "Verb", property: "Property", target: "Target",
  twist: "Twist", law: "Personal law", drawback: "Drawback",
};

const state = loadState();
let power;

function loadState() {
  const fresh = { rolled: [], liked: [], learned: {} };
  try {
    return { ...fresh, ...JSON.parse(localStorage.getItem(STORAGE_KEY)) };
  } catch {
    return fresh;
  }
}

function saveState() {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {}
}

const parseSeed = (text) => (/^\d{1,9}$/.test(text) ? Number(text) : null);

function showPower(seed) {
  power = forgePower(seed);
  if (!state.rolled.includes(seed)) state.rolled.push(seed);
  if (location.hash !== `#${seed}`) history.replaceState(null, "", `#${seed}`);
  saveState();
  render();
}

function rollPower() {
  const taken = new Set(state.rolled.map((seed) => forgePower(seed).key));
  let seed;
  do {
    seed = 1 + Math.floor(Math.random() * MAX_SEED);
  } while (taken.has(forgePower(seed).key));
  showPower(seed);
}

function toggleLike() {
  state.liked = state.liked.includes(power.seed)
    ? state.liked.filter((seed) => seed !== power.seed)
    : [...state.liked, power.seed];
  saveState();
  render();
}

function pathTo(skillId) {
  for (const { root, forks } of power.branches) {
    if (root.id === skillId) return [root];
    for (const fork of forks) {
      if (fork.id === skillId) return [root, fork];
      if (fork.capstone.id === skillId) return [root, fork, fork.capstone];
    }
  }
  return [];
}

function branchSkills({ root, forks }) {
  return [root, ...forks.flatMap((fork) => [fork, fork.capstone])];
}

const learnedIds = () => state.learned[power.seed] ?? [];

function toggleSkill(skillId) {
  const branch = power.branches.find((candidate) => branchSkills(candidate).some(({ id }) => id === skillId));
  const branchIds = branchSkills(branch).map(({ id }) => id);
  const path = pathTo(skillId).map(({ id }) => id);
  const kept = learnedIds().filter((id) => !branchIds.includes(id));
  const learning = learnedIds().includes(skillId) ? path.slice(0, -1) : path;
  state.learned[power.seed] = [...kept, ...learning];
  saveState();
  renderTree();
}

function renderPower() {
  find("name").textContent = power.name;
  find("effect").textContent = power.effect;
  find("twist").textContent = power.twist;
  find("law").textContent = power.law;
  find("drawback").textContent = power.drawback;
  find("play").textContent = power.play;
  find("shield").innerHTML = drawShield(power);
  find("seed").value = power.seed;
  const liked = state.liked.includes(power.seed);
  find("like").setAttribute("aria-pressed", liked);
  find("like").textContent = liked ? "Kept" : "I'd play this";
}

function renderPrice() {
  const { blocks, price } = power;
  find("spent").textContent = `This power spends ${price} of ${BUDGET.max}`;
  find("prices").innerHTML = SLOTS.map((slot) => {
    const block = blocks[slot];
    const label = slot === "target" ? block.label
      : slot === "law" ? `${blocks.law.figure}, over ${blocks.lawProperty.noun}`
      : slot === "property" ? capitalize(block.noun)
      : block.label ?? block.text;
    const pips = "<i></i>".repeat(Math.abs(block.price));
    const amount = block.price < 0 ? `gives ${-block.price}` : block.price;
    return `<li class="${block.price < 0 ? "refund" : ""}"><span>${SLOT_LABELS[slot]}</span><b>${label}</b><em aria-hidden="true">${pips}</em><strong>${amount}</strong></li>`;
  }).join("");
  find("rule").textContent = power.blocks.property.rule;
}

function skillButton(skill, tier) {
  const learned = learnedIds().includes(skill.id);
  return `<button class="skill ${tier}" data-skill="${skill.id}" aria-pressed="${learned}"><b>${skill.name}</b><span>${skill.text}</span></button>`;
}

function renderTree() {
  const focused = document.activeElement?.dataset?.skill;
  find("tree").innerHTML = power.branches.map(({ root, forks }) => `
    <div class="branch">
      ${skillButton(root, "root")}
      ${forks.map((fork) => skillButton(fork, "fork") + skillButton(fork.capstone, "capstone")).join("")}
    </div>`).join("");
  if (focused) find("tree").querySelector(`[data-skill="${focused}"]`)?.focus();

  const learned = power.branches.flatMap(branchSkills).filter(({ id }) => learnedIds().includes(id));
  const inverted = learned.some(({ operation }) => operation === "invert");
  const sentences = [
    power.effect, power.twist, power.law,
    ...(inverted ? [] : [power.drawback]),
    ...learned.map(({ text }) => text),
  ];
  find("built").textContent = sentences.join(" ");
  find("learned").textContent = learned.length
    ? `Your power with ${learned.length} ${learned.length === 1 ? "skill" : "skills"} learned`
    : "Your power before any skills";
}

function renderHistory() {
  const { rolled, liked } = state;
  find("tally").textContent = `You'd play ${liked.length} of ${rolled.length} rolled`;
  find("history").innerHTML = [...rolled].reverse().map((seed) => `
    <li><a href="#${seed}" class="${liked.includes(seed) ? "liked" : ""}" ${seed === power.seed ? 'aria-current="true"' : ""}>
      <svg viewBox="-200 -200 400 400" aria-hidden="true">${drawShield(forgePower(seed))}</svg>
      <span>${forgePower(seed).name}</span></a></li>`).join("");
}

function render() {
  renderPower();
  renderPrice();
  renderTree();
  renderHistory();
}

function clearRolls() {
  state.rolled = [];
  state.liked = [];
  state.learned = {};
  rollPower();
  scrollTo({ top: 0 });
}

find("roll").addEventListener("click", rollPower);
find("like").addEventListener("click", toggleLike);
find("clear").addEventListener("click", clearRolls);
find("tree").addEventListener("click", (event) => {
  const button = event.target.closest("[data-skill]");
  if (button) toggleSkill(button.dataset.skill);
});
find("seed-form").addEventListener("submit", (event) => {
  event.preventDefault();
  const seed = parseSeed(find("seed").value.trim());
  find("seed-error").textContent = seed === null ? "A seed is a whole number of up to 9 digits." : "";
  if (seed !== null) showPower(seed);
});
addEventListener("hashchange", () => {
  const seed = parseSeed(location.hash.slice(1));
  if (seed === null || seed === power.seed) return;
  showPower(seed);
  scrollTo({ top: 0 });
});

find("total").textContent = countPowers().toLocaleString("en");
showPower(parseSeed(location.hash.slice(1)) ?? state.rolled.at(-1) ?? 48213);
