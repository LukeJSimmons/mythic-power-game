# Handoff: version 8, One Valley

Written 23 December 2026. Branch `version-7`.

## Where things stand

Version 8 is a first playable pass at one big open world, where the same powers (laws and bends) work on fighting, farming, woodcutting, fishing, mining and travel. It has crafting, a map and journal, sound, saving, and shared play over Wi-Fi.

Luke has not reviewed it yet. **Nothing is committed**: the whole `prototypes/8-one-valley/` folder is untracked, and `README.md` and `IDEAS.md` have uncommitted edits. `cliff-fort.html` and `laws-and-bends.html` in the repo root are also untracked but are not part of this work, so leave them alone.

The six helper sessions that built it are stopped. On 23 December Luke asked for a polish pass over all the UI, and four more sessions did it (`CONTRACT-3.md`). They have finished too and are archived.

Luke then asked for the game to be made as solid as possible for playtesters. Seven sessions worked under `CONTRACT-4.md`, one report each in `notes/`. The main session checked, joined and played the result, and rebuilt `one-valley.html`. **He hasn't reviewed this yet.**

The last full test run, on the joined game, had 220 passes and no failures.

## Making it ready for playtesters, 23 December

The details, measurements and what each session couldn't check are in `notes/{laws,bends,jobs,crafting,look,screens,friends}.md`. No law, bend, part, skill or recipe was added or removed, and level costs are unchanged.

Found only once the pieces were joined, and fixed:

- **The Make panel was unusable away from home.** Its "At home" box and the new pause screen shared the class name `is-away`, so a false "Paused" covered the page. State classes must be tied to an element (`body.is-away`); a test in `guide.test.js` checks the style sheets.
- The first tips named an old state ("It's quiet now") and didn't say that a whole log is best knocked home.
- One friends test depended on the second player's random power.

## The UI polish, 23 December, not reviewed by Luke

Only how things look, read and respond changed. The main choices he may want to overrule:

- **Crafting:** picture cards with one detail area, so making takes two steps: choose, then Make. What can be made comes first, and the Build, Handy, Food and Looks headings are gone.
- **Placing:** a bar names what is held. On touch, it is placed when you let go.
- **Goods, health and growth** are icons, numbers and separate bars. The Make button is bottom right on wide screens.
- **Map and journal:** unvisited land is pale, and unfound entries show a faint outline and a hint.
- **In the world:** only the 16 changed things that matter most get full rings and arrows (10 on small screens). Foes and heroes always do.
- **New files:** `icons.js` (pictures of goods) and `screen.js` (what `page.js` and `friends.js` share).
- **Friends:** the server now sends each player their `firsts`, so journals work and survive rejoining.

## After Luke's first play, 23 December

- **Placed things can't be broken** by anything. `hurt` in `valley.js` ignores them. Pick up is how they're cleared.
- **The skill tree** replaced the flat list, with six new skills he approved. `needs` and `cost` are in `skills.js`, the drawing in `panel.js`. The table is in `PLAN.md`, the measurements in `BALANCE.md`.
- **Hand on** now jumps only once. Before, it could already jump again and again, which would have left Chain nothing to add.

- **Levelling** takes about eleven times the work: `GROW_COSTS` in `growth.js`. `GROW.repace` keeps the level of saves made before this, and can go once nobody has one.
- **Dropped goods** (`goods` in `things.js`) obey laws, pulls and ties but ignore shoves (`push` in `valley.js`), and `CHUNK.most` limits their speed. So clicking over a harvest no longer throws it away. Bouncy goods hop.

- **Tide's bar** is `paintTide` in `draw-effects.js`. You see only your own, not a friend's.
- **Sharp and blunt** things are drawn by `paintEdge` in `draw-things.js`. `cut` in `world.js` never harms a hero.

He hasn't reviewed these changes yet.

## Rules from Luke

- Don't commit, push or merge until he has reviewed the work locally and says so.
- Don't edit the older prototypes. Version 4 is frozen and version 7 stays as it is.
- He makes the final design decisions, and approves each new law, bend, part, skill and recipe.
- Crafting never makes gear that changes strength. It makes buildings, food, looks and conveniences.

## Running it

- Alone: open `index.html` from disk.
- With friends on the same Wi-Fi: run `play.command`.
- All tests: `./test.sh`. The speed test can fail when the computer is busy, so rerun it when quiet before treating that as a real failure.
- `node bundle.js` makes a single `one-valley.html`. Claude's built-in browser needs that file, because it can't load the separate scripts.

## What to read

- `PLAN.md`: the design and Luke's decisions. Sections marked "Proposed" are defaults he hasn't approved.
- `CONTRACT.md` and `CONTRACT-2.md` to `CONTRACT-4.md`: how the files fit together. The second covers crafting and polish, the third the UI polish, the fourth the playtest work.
- `BALANCE.md`: measured pay and power comparisons.
- `crafts.js`: the recipe table, at the top.

## Checked in the browser, playing alone

Felling trees, storing goods at home, fishing, mining, a ridge fight, levelling, learning a skill, reloading a save, and falling and being sent home all worked. The crafting panel opened, and making a workbench and a fence used up wood.

## Not checked

- A real phone, a real gamepad or a screen reader. Touch and gamepad were only simulated.
- Two real people playing through `friends.html`. Sessions joined with two tabs.
- The reduced-motion setting, beyond placing.
- Smoothness in a normal browser. Claude's browser pane drew only about 3 frames a second, probably because of the pane itself.
- The sound, which nobody has listened to.
- Any long play session. The giant brute was fought once, by a session.
- Safari and Firefox.

## Known problems

- A hero can end up just inside a cliff for a moment after Charge, Reel or Leap. Nobody got stuck in 207 tries.
- A half-eaten meal is lost on reload when playing alone.
- Standing among several made things sets off the "when crowded" reaction.
- Fields and fish may run short with six players at one job.
- A log knocked home while you're away puts its wood in your pack.
- Struck and Dodge do nothing while no foe is about.
- Orbit's stone can win a small fight at high level with no input. About 3% of all powers did at level 7, and none at level 1.
- With a simple computer player, one power in ten took over a minute to gather the six wood for a workbench. Halving the toughness of logs didn't help.

## Decisions for Luke

1. Which of the 20 recipes stay, and are their costs right?
2. Should shoves uproot standing trees? In a small trial this made grip and bounce useful for woodcutting, but sped up all woodcutting.
3. Does the ten-level limit stay? Is Reach too strong beside the other branches?
4. Are the kinds of foe and the way each job works right?
5. Should food mend you only when you're out of danger?
6. Are the limits of 40 made things nearby and 400 in the valley right?
7. Two plank bridges now cross the river, was four. Is that right?
8. A blow either moves a thing or breaks it, so immovable foes die sooner. Linger, Second nature's dash and Store's marks now do harm. Keep these?
9. Light heroes no longer float over cliffs and trees, only the river. Keep?
10. Crops take four hits for one food. Too slow?
11. Should ordinary foes pay everyone who helped, as the old brute now does?
12. May friends pick up each other's things? They can now.
13. Ore has one use, the Ember cloak. More uses need new recipes.
14. Claiming a character by name is on trust. A fallen friend waits 12 seconds for help.

Ideas waiting for a yes: choosing between two or three random powers, starter trees near the start, a lantern as the place you come back to, a scarecrow that worries hounds, a signpost, and something for Struck and Dodge to do in peace.

## Next step

Luke plays it and gives his verdicts, ideally once with a friend and with the sound on. Record them in `PLAN.md` before changing anything.

## Stepped power overview, 28 December

"This is my power" now goes one aspect at a time, each with a looping demo run on the real engine (`demos.js`, `demos.test.js`). Luke hasn't reviewed it. Not checked: a gamepad, or calmer motion for people who ask for reduced motion.

## Playing with friends far away, 28 December

`share.command` runs the server with a Cloudflare quick tunnel (`tunnel.js`) and prints an invite link. It needs `cloudflared`. Visitors through the tunnel need the invite code; Wi-Fi play is unchanged. Hosting is for much later. Tried 28 December: pages, joining and the invite code work through Cloudflare's servers, but the new addresses had no DNS record after 5 minutes, so no browser could open the link. A third address still had none after more than 9 minutes. Next: find out why (retry later, or try another network or tunnel service) before sending a link to anyone. A real browser and a phone have not joined through a tunnel.

## The game loop design, 28 December

A long design talk about what comes after version 8. **Nothing in it is built**, and Luke said not to implement it yet.

- All of it is in `IDEAS.md` at the repo root, under "The game loop: stamped materials". "Decided by Luke" and "Proposed by Claude, not yet approved" are kept apart. Keep them that way.
- In short: an MMO with no currency, powers that leave marks on materials others need, levels to 100 in about 100 hours, workshop chains, regions opened by crafted keys, home gifts, and recipes found in the world rather than explained.
- The same section holds what version 8 would need reworked (the inventory most of all), a 12-step implementation plan with rough token estimates, and the open questions.
- It changes some older rules in this folder: levels and skill costs, and the guide's direct "Next" instructions. Version 8's code still follows the old ones.

**Next step:** see "Planning step 1" below.

**Also from this session:** `one-valley.html` was rebuilt, so it includes the stepped power overview. The start of the game and one scripted tree felling were tried in the browser; the ridge, a level-up and shared play were not. Luke still hasn't reviewed version 8, and nothing is committed.

## Planning step 1, 28 December

Still design only: **no game code has changed and nothing is committed.** Luke's choices are recorded in `IDEAS.md` under "Decided by Luke"; read them there.

In short: Steal's dash hands over what it took, hits land on ghostly things you gather, region materials aren't marked, marks form four groups of five that stand in for each other in recipes, and step 1 now includes private storage and a simple fixed-rate exchange. The step 1 token estimate was not raised for these additions.

**Step 0 is done.** `node notes/marks.js tree` (or `boulder`, with `proposed` for the new Steal dash) scripts random play for every law and bend. All bends reach both marks except today's Steal. Plain bends, cone, rush, no reaction only. Forks, other movements, crops and fish are untested.

**Step 1, in the order Luke approved on 28 December (built the same day in `prototypes/9-stamped-materials`; see its handoff):** a new `prototypes/9-…` copied from version 8; the Steal and ghostly changes; marks on goods; a marked inventory; private storage (home storage is one shared pool today); three recipes; the swap chest and exchange.

Luke chose the three recipes' mark groups and a 10 for 1 exchange within one material on 28 December (see `IDEAS.md`). Each recipe takes 5 of each mark and gives one raft, one springboard or three trail meals.

**Still open for step 1:**

- Luke's review of version 8, which step 1 builds on.

