const PAGE = { every: 15, step: 1 / 60, about: "one-valley-about", wary: 5000, sayings: { cannot: "I can't save here, so this valley will be gone when you close it. A private window or blocked storage can cause that.", failed: "I couldn't save just now. I'll keep trying." } };
const page = { savedAt: 0, behind: 0, last: 0, played: 0, brokeAt: -Infinity, canSave: false, isTrying: false };
const isPaused = () => Boolean(SCREEN.openSheet() || GUIDE.isOpen || SCREEN.isAway);
const pageStore = (() => { try { return globalThis.localStorage; } catch { return null; } })();
const pageOptions = new URLSearchParams(location.search);

function act(action) {
  const { world } = page, answer = CRAFTING.act(world, world.hero, action);
  if (action.do === "hold" && action.id && answer?.ok) SCREEN.open(null);
  return answer;
}
function writeSave() {
  if (page.stopped || !page.canSave || performance.now() < page.brokeAt + PAGE.wary) return;
  try {
    pageStore.setItem(KEEPER.save, JSON.stringify(page.world.save()));
    pageStore.setItem(PAGE.about, JSON.stringify({ played: page.played }));
    SCREEN.notice("save", "");
  } catch (error) {
    SCREEN.noteError(error);
    SCREEN.notice("save", PAGE.sayings.failed);
  }
}
function start(power, save) {
  page.world = new Valley(power ?? randomPower(Math.random, { alone: true }), { save });
  page.painter ??= new Painter(element("view"));
  PANEL.mount(element("tree"), page.world);
  CRAFTPANEL.mount(element("crafts"), page.world, act);
  TRADEPANEL.mount(element("trading"), page.world, act);
  GUIDE.mount(element("guide"), page.world);
  page.controls.aimsDash = Boolean(page.world.hero.power.movement.aims);
}
function openHurtSave(raw) {
  const words = "Your saved valley couldn't be opened. Nothing has been wiped: it's still here, just as it was.";
  const status = Object.assign(document.createElement("p"), { role: "status" }), row = Object.assign(document.createElement("div"), { className: "menu-row" });
  row.append(
    SCREEN.press("Try again", () => location.reload(), "is-main"),
    SCREEN.press("Copy it for Luke", async () => { status.textContent = (await SCREEN.copyText(raw)) ? "Copied. Paste it in a message to Luke." : "I couldn't copy it."; }),
    SCREEN.press("Put it aside and start a new valley", () => {
      page.canSave = KEEPER.setAside(pageStore, raw);
      if (!page.canSave) SCREEN.notice("save", "There's no room to put the old valley aside, so I'm leaving it alone and not saving this new one.");
      page.mount.isSolved = true;
      SCREEN.open("meet");
    }),
  );
  SCREEN.buildSheet("trouble", "I couldn't open your valley", Object.assign(document.createElement("p"), { textContent: words }), row, status);
  SCREEN.open("trouble");
}
function begin() {
  const asked = findPower(pageOptions.get("power") ?? ""), isAble = KEEPER.canKeep(pageStore);
  if (asked) {
    page.isTrying = true;
    start(asked, null);
    return SCREEN.notice("trying", "Trying out a power from the address. Nothing here is saved, and your own valley is safe.");
  }
  const { save, raw, isHurt } = KEEPER.read(pageStore), level = Number(pageOptions.get("level"));
  if (level) {
    page.isTrying = true;
    start(null, save);
    const { hero } = page.world;
    hero.earned = GROW_COSTS.slice(0, clamp(Math.floor(level), 1, GROW.most) - 1).reduce((sum, cost) => sum + cost, 0);
    hero.limit = GROW.limitOf(hero);
    skillTidy(hero);
    return SCREEN.notice("trying", `Trying level ${GROW.levelOf(hero)} from the address. Nothing here is saved, and your own valley is safe.`);
  }
  try {
    start(null, save);
    page.canSave = isAble && !isHurt;
    if (isHurt) openHurtSave(raw);
  } catch (error) {
    SCREEN.noteError(error);
    start(null, null);
    openHurtSave(raw);
  }
  if (save) try { page.played = Number(JSON.parse(pageStore.getItem(PAGE.about))?.played) || 0; } catch {}
  if (!isAble) SCREEN.notice("save", PAGE.sayings.cannot);
}
function readInput() {
  SCREEN.pad(page.controls.poll());
  return page.controls.read(page.world, { toWorld: ({ x, y }) => page.painter.toWorld(x, y) });
}
function tellBroken(error) {
  page.brokeAt = performance.now();
  page.behind = 0;
  SCREEN.noteError(error);
  if (page.told) return;
  console.error(error);
  page.told = true;
  SCREEN.notice("broken", "Something broke. If the valley has stopped, reload the page. It was saved a moment ago.", ["Copy notes for Luke", () => SCREEN.copyText(SCREEN.lukeNotes())], ["Reload", () => location.reload()]);
}
function frame(now) {
  requestAnimationFrame(frame);
  try {
    const passed = Math.min(0.1, (now - page.last) / 1000 || 0);
    page.last = now;
    const input = page.input = readInput();
    SCREEN.place(page.controls, page.world, input);
    page.controls.keep(input, isPaused());
    if (!isPaused()) {
      page.behind += passed;
      page.played += passed;
    }
    while (page.behind >= PAGE.step) {
      page.world.step(PAGE.step, input);
      page.controls.spend(input);
      page.behind -= PAGE.step;
    }
    page.painter.draw(page.world, input);
    SOUND.hear(page.world);
    if (now - (page.shownAt ?? 0) > 100) {
      page.shownAt = now;
      SCREEN.show(page.world, page.controls.device);
      GUIDE.refresh(page.input);
    }
    if (now - page.savedAt > PAGE.every * 1000) {
      page.savedAt = now;
      writeSave();
    }
  } catch (error) { tellBroken(error); }
}
function askAgain(isAsking) {
  const { hero } = page.world, hasBefore = Boolean(pageStore && page.canSave && pageStore.getItem(KEEPER.before));
  write("againWhy", isAsking ? `This puts away ${hero.power.name}, level ${GROW.levelOf(hero)}, and everything in this valley. You can bring the last one back from here.` : "A new power, a new valley, back to level 1.");
  for (const [id, isShown] of [["fresh", !isAsking], ["freshSure", isAsking], ["freshNot", isAsking], ["bringBack", !isAsking && hasBefore]]) element(id).hidden = !isShown;
  if (isAsking) element("freshNot").focus();
}
function leaveFor(change) {
  writeSave();
  if (page.canSave && !change()) return write("againWhy", "I couldn't do that, so nothing has changed.");
  page.stopped = true;
  location.href = location.pathname;
}
function buildMore() {
  element("menuMore").append(element("again"), element("testing"));
  element("fresh").onclick = () => askAgain(true);
  element("freshNot").onclick = () => { askAgain(false); element("fresh").focus(); };
  element("freshSure").onclick = () => leaveFor(() => KEEPER.startAgain(pageStore, pageStore.getItem(KEEPER.save)));
  element("bringBack").onclick = () => leaveFor(() => KEEPER.bringBack(pageStore));
  const lists = { law: LAWS, bend: BENDS, shape: SHAPES, reaction: REACTIONS, movement: MOVEMENTS };
  element("tries").append(...Object.entries(lists).map(([part, list]) => {
    const select = Object.assign(document.createElement("select"), { name: part });
    select.setAttribute("aria-label", part);
    select.append(...Object.entries(list).map(([id, { name }]) => new Option(name, id, false, page.world.hero.power[`${part}Id`] === id)));
    return select;
  }));
  element("try").onclick = () => {
    page.world.setPower(page.world.hero, findPower([...element("tries").children].map(({ value }) => value).join("-")));
    PANEL.mount(element("tree"), page.world);
    page.controls.aimsDash = Boolean(page.world.hero.power.movement.aims);
    SCREEN.open("meet");
  };
  element("up").onclick = () => {
    const { hero } = page.world, level = GROW.levelOf(hero);
    if (level < GROW.most) hero.earned += Math.ceil(GROW.standing(hero).cost - GROW.standing(hero).left);
    PANEL.refresh();
  };
  element("testing").hidden = !pageOptions.has("testing");
  addEventListener("keydown", (event) => {
    if (SCREEN.openSheet() === "menu" && event.shiftKey && keyLetter(event) === "t" && !event.target.matches?.("textarea, select")) element("testing").hidden = !element("testing").hidden;
  });
}

page.controls = new Controls(element("view"), document.querySelectorAll("#touch button"));
if (matchMedia("(pointer: coarse)").matches) page.controls.device = "touch";
page.mount = {
  controls: page.controls, act, isAlone: true, isSolved: false,
  hero: () => page.world?.hero, world: () => page.world, isReady: () => Boolean(page.world), isBusy: isPaused,
  onMenu: () => askAgain(false),
  about: () => ({ played: page.played, more: [`Saving: ${page.isTrying ? "off, trying a power" : page.canSave ? "working" : "not working"}`, `Page: alone, ${document.lastModified}`] }),
};
SCREEN.mount(page.mount);
begin();
buildMore();
addEventListener("pagehide", writeSave);
document.addEventListener("visibilitychange", () => { if (document.hidden) writeSave(); });
addEventListener("storage", ({ key, newValue }) => {
  if (key !== KEEPER.save || !newValue || page.stopped || !page.canSave) return;
  page.stopped = true;
  SCREEN.notice("tabs", "This valley is open in another tab, so this one has stopped saving.", ["Play here instead", () => location.reload()]);
});
requestAnimationFrame(frame);
