# Contract, part four: ready for playtesters

Luke, 23 December 2026: "get this ready to pass to playtesters [...] go through the app to balance, bug fix, polish, and improve. the goal will be to make the app as solid as possible for the playtesters. take special notice to ensure that powers feel good to use and are all useful. also be sure that crafting and placing work and add value to the game."

A playtester is a stranger who gets one random power and no help. Read `HANDOFF.md`, `PLAN.md`, `BALANCE.md` and `CONTRACT.md` first.

## Who owns what

Seven sessions share this folder at once. Nothing is committed, so there is no undo. **Edit only your own files.** Copy them to your scratchpad before you start, and make small edits.

| Session | Owns |
|---|---|
| `laws` | `laws.js`, `world.js`, `valley.js`, `training.js`, `valley.test.js`, `check-parts.js`, `parts-*.test.js`, `load.js`, new `laws.test.js` |
| `bends` | `bends.js`, `shapes.js`, `movements.js`, `reactions.js`, `powers.js`, `skills.js`, new `bends.test.js`, new `skills.test.js` |
| `jobs` | `things.js`, `foes.js`, `growth.js`, `map.js`, their tests, `compare-jobs.js` |
| `crafting` | `crafts.js`, `crafts.test.js`, `craft-panel.js`, `craft-panel.css`, `draw-made.js` |
| `look` | `draw.js`, `draw-effects.js`, `draw-people.js`, `draw-things.js`, `draw-life.js`, `draw-ground.js`, `draw-check.html`, `sound.js`, `sound.test.js` |
| `screens` | `index.html`, `page.js`, `page.css`, `screen.js`, `controls.js`, `panel.js`, `panel.css`, `guide.js`, `guide.css`, `guide.test.js`, `icons.js` |
| `friends` | `friends.html`, `friends.js`, `server.js`, `shared.js`, `news.js`, `sockets.js`, `friends.test.js`, `play.command` |

The main session owns everything else, including the documents, `test.sh`, `bundle.js` and `one-valley.html`.

Need a change in someone else's file? Message its owner with `SendMessage` (find ids with `list_sessions`, linked). Say exactly what you need and why. If you get such a message, do it if it fits these rules, and answer briefly. Never edit across the line yourself.

## Luke's decisions stand

- **No new laws, bends, shapes, movements, reactions, skills or recipes**, and none removed. He approves each one. You may change numbers, fix, clarify and rework how an existing one behaves, as long as it stays the same idea. Write better ideas under "For Luke" in your notes.
- Physics decides what a power does. Don't write special cases such as "this law harvests more".
- Crafting never makes anyone stronger: no more harm, reach, health or law strength.
- Made things can't be broken. A hit never throws dropped goods, but powers and pulls do move them. Sharp things never cut heroes. Levelling stays slow: keep the total near what `GROW_COSTS` gives now.
- Keep the warm, flat look. Magenta means high, blue low, red danger.
- Saves made before today must still load, with nothing lost.
- Don't touch version 7 or older, or `cliff-fort.html` and `laws-and-bends.html`.

## Working rules

- Find a problem before you fix it. Reproduce it, fix the cause, and add a test that fails without the fix. Don't change numbers without measuring before and after.
- Script players show what is weak, not what is fun. Play in the browser too, as a newcomer would.
- Never use git to restore, stash, commit or switch. Never touch `saves/` or port 4848: they are Luke's. For your own server use another port and a save in your scratchpad: `PORT=48xx SAVE=<scratchpad>/x.json node server.js`.
- For the browser: `node bundle.js check-<session>.html`, or serve the folder on a port of your own. Delete check files and stop your servers when done. Don't write `one-valley.html`.
- This Mac has 8 GB of memory. Run full tests and measuring scripts through `./turn.sh`, which lets two run at once, for example `./turn.sh ./test.sh`. Use at most 3 workers, and aim for about a minute a run. Don't start other sessions, and use at most two subagents at a time.
- If something outside your files breaks, another session is probably mid-edit. Wait a minute and try again.
- Timing tests can fail while others are working. Say so; don't loosen them.
- Almost no comments. Clear names, unique across files.
- Words players see are short, plain and in the first person like the rest.

## When you finish

Write `notes/<session>.md`, short and in plain English:

1. **What changed**, most important first, with before and after numbers.
2. **For Luke**: choices he may want to overrule, and ideas needing his yes.
3. **Still wrong or not checked**, honestly.

Then run `./turn.sh ./test.sh`, clean up, and make your last message a brief summary of those notes.
