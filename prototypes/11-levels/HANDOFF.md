# Handoff: version 11, step 3 of stamped materials (Levels)

28 December 2026. A copy of version 10. **Nothing is committed or reviewed by Luke.** Port 4860. Tests: `./test.sh`.

## Testing a level

Open `index.html?level=30` (1 to 100). It starts from your valley at that level and saves nothing.

## Done

- **Levels to 100.** Level n takes 5 + 1.11 × (n − 1) minutes at 150 growth points a minute, which matches the plan's table (100 hours in all). Tune it in `GROW_CURVE` (`growth.js`).
- **A point a level.** Skills cost 1, 3, 7 by depth (13 and 20 are ready for skills that don't exist yet). "Save for this" in the power panel pins a skill; a bar there and the line under your level show it filling.
- **Grades 1 to 5.** Level caps the grade (10, 30, 60, 90) and the law's push sets it (`GRADES`). Goods are stacked by grade and show it in the Bag, on the HUD, on the thing you aim at, and in Trade.
- **Recipes** can ask a lowest grade (none does yet); making uses the lowest first.
- **Trade.** The exchange gives the same grade you hand over. A swap can ask "grade n or better", and the seller gets exactly what was paid.
- **Ore** takes a mark from level 30.
- **Old saves.** Growth is kept and nobody drops a level; skills that no longer fit come back as points. The solo page reads version 9/10's save once and writes its own (`one-valley-11`). For the friends page, copy version 10's `saves/valley.json` into `saves/`.

## Not checked

- The earning rate (150 a minute) is a guess, about two thirds of what the computer player earned. It needs timing with real play.
- No real playthrough. Seen in a desktop browser with level and goods set by script: the Bag, saving for a skill, and Trade. Not seen: the aimed grade in the world, level-up words, friends page, touch, gamepad, a phone.
- Whether every bend's push reaches the top grade for your level. Weaker pushes give lower grades, which may hit some bends harder.
- Loading a real version 10 save in a browser.

## Claude's choices, not approved

- Grade thresholds: push of 0.8, 0.95, 1.1 and 1.3 for grades 2 to 5, so a full-strength push at your level gets your best grade. The maker of the change sets the grade.
- Together costs 3, like any second-depth skill. Saving for a deeper skill counts the ones before it too.
- Yield rises evenly to +25% at level 100 (trees, crops, fish, rock).
- Combat strength is as before (damage ×1 to ×1.6, law strength 0.8 to 1.4), now spread over 100 levels.
- Marked ore depends on who broke the boulder.
- No level 100 title or look: it needs your approval.

## To think about

- Every skill that exists costs 58 points, so all are bought by level 59. The fourth and fifth skills would fix that.
- Lower levels are much weaker than version 10's same stretch of play.

Version 10's handoff covers the Bag and marks.
