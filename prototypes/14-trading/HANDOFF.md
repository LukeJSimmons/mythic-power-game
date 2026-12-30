# Handoff: version 14, step 6 of stamped materials (Trading)

28 December 2026. A copy of version 13. **Nothing is committed or reviewed by Luke.** Port 4890. Tests: `./test.sh` (295 pass).

## Done

- **Higher grades at the exchange**, up to grade 2 (the springboard's key grade). It never trades down and stays within one material.
- **Switch:** `TRADE.enough` in `trade.js`. With more players than that, only grade 1 is sold.
- **Town board**, under Trade at home: post what you have, what you're looking for, or both. Posts stay while you're away and are saved.
- A slot for a mark your power can't make also points to the board.
- Found recipe tiles in Make now show their names.
- Friends page: trade refusals show as popups.

## Not checked

- No real playthrough, and no second person at once. In the browser on the friends page: Trade panel, one grade 2 purchase, its refusal popup, one post.
- Take down, Swap and the grade switch in the browser; touch, gamepad, narrow screens. Tests cover take down, swap and the switch.

## Claude's choices, not approved

- Price: 10 for 1 at the same grade, times 4 for each grade bought above what you pay with (grade 1 for grade 2 is 40).
- The cap also stops like-for-like trades above grade 2 (version 13 allowed them).
- "Enough players" is more than 8 who have ever joined the valley, not 8 online.
- The board is a section of the Trade panel, not an object in town, and only readable at home. Five posts each, 40 in all. It only informs; trades still go through the swap chest.
- "Town board" wording, and "nothing" as an empty choice.

## For Luke

The plan says the springboard is grade 2, but its recipe in `crafts.js` asks no grade, so grade 2 can be bought and nothing needs it yet. Recipes were left as they were.
