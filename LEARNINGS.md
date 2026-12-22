# What three prototypes taught us

Updated 22 December 2026. The goal hasn't changed: a mythic, top-down co-op action game for desktop and mobile, where every player's powers feel unlike anyone else's. AI may help design parts beforehand but never runs in the game.

## What was tried

| Version | How powers were made | Luke's verdict |
|---|---|---|
| 1. Many random parts | Seven parts rolled separately | Confusing; parts felt unrelated to each other |
| 2. Element + behaviour | 6 x 4 = 24 powers across three buttons | Behaviours felt "the exact same", and elements were similar |
| 3. Thing + rule + reaction | 3 x 2 x 4 = 24 powers | "Not bad", a good prototype, but too much has to be decided and interpreted by hand to reach millions |
| 4. Laws and bends | 3 x 3 = 9 powers: a law of the world (weight, size, speed) and how you bend it (steal, bind, tide) | "Absolutely love this direction": the physics, the feel, different playstyles, and it's clear what's going on |

All are saved in `prototypes/`.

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
8. **Physics does the pairing.** A law changes a number every body has, and a bend only says "my law". A fourth law and bend were added in a test with nothing else changed.
9. **One attack that carries the effect beats a swing plus a power.** Luke loved the merge. With them apart, he hit foes, saw nothing and thought it was broken.
10. **Changing you and your foes equally looks like nothing.** Bind size and bind speed felt empty until ties also shared pushes and swelling bodies shoved their neighbours.
11. **Every law needs its own way to hurt.** Some version 5 powers felt like they couldn't attack: ghosts can't be hurt, limp foes were never thrown, slow foes just stood there. The fixes went into the laws' physics, so every bend gained at once.
12. **Join the groups early.** Six groups each passed their own tests, but groups of players won every trip and one message length dropped players from the game. Both showed only once everything was joined and played through the real server.
13. **Parts that don't know each other can be built by separate groups at once.** Four new laws, four bends, four shapes, four reactions and three movements joined new foes, bosses and places with no code for any pairing. The clashes were in shared files and names, not in the rules.
14. **When a computer player gets stuck, suspect it first.** Every trip that never ended was its fault, not the game's.
15. **More foes don't make a fair fight for groups.** Foes' health, the harm they do and the harm bosses take from falls had to grow with the group too.

## The test for the next idea

A new part must work with every existing part without any code or text that names another part. If adding one part means visiting the others, the idea has failed.

Still unsolved: getting parts that are independent (so they scale) and also feel connected (so they aren't version 1 again).
