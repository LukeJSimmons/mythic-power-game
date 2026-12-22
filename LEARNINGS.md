# What three prototypes taught us

Updated 22 December 2026. The goal hasn't changed: a mythic, top-down co-op action game for desktop and mobile, where every player's powers feel unlike anyone else's. AI may help design parts beforehand but never runs in the game.

## What was tried

| Version | How powers were made | Luke's verdict |
|---|---|---|
| 1. Many random parts | Seven parts rolled separately | Confusing; parts felt unrelated to each other |
| 2. Element + behaviour | 6 x 4 = 24 powers across three buttons | Behaviours felt "the exact same", and elements were similar |
| 3. Thing + rule + reaction | 3 x 2 x 4 = 24 powers | "Not bad", a good prototype, but too much has to be decided and interpreted by hand to reach millions |

All three are saved in `prototypes/`.

## Luke's requirements for the next idea

- It must reach millions of options without someone deciding what each combination means.
- Every player should have a truly unique experience. Really weird gameplay is welcome.
- Players who share a part must not share a playstyle.
- Some basic fighting. Reactions are mixed in: some players have many, some have none.
- It must stay simple enough to hold in your head.
- Powers matter more than basic attacks.

## What we learned

1. **Counting combinations proves nothing.** Version 2 could have reached millions and still felt like one power.
2. **Changing what a shot does is decoration.** Changing where you stand, what you want foes to do or what you fear seems to change play. Stone's chain and Wind's catching did this; fire and ice did not. This is Claude's reading, not something Luke said.
3. **Parts rolled with nothing linking them feel random.** (Version 1)
4. **Parts that need an answer for each pairing don't scale.** In version 3, one new rule took about 17 shared lines plus 6 to 26 for each thing. The work grows by multiplying, not adding.
5. **Reactions scaled best.** They named a moment and fired whatever the power already did, so they needed no work per power. But they changed the bots' results little, and some rarely fired.
6. **A cost built into the power beat a shared meter.** The shared meter made everyone play alike.
7. **Test sameness, not only strength.** Playing several bot strategies against every power showed when two powers wanted the same play. Bots can't judge fun, and Claude wrote both sides.

## The test for the next idea

A new part must work with every existing part without any code or text that names another part. If adding one part means visiting the others, the idea has failed.

Still unsolved: getting parts that are independent (so they scale) and also feel connected (so they aren't version 1 again).
