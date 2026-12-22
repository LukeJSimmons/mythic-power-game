# Ideas for the next version

## Chosen: laws and bends

Luke played all nine powers on 22 December 2026 and loves this direction. `prototypes/4-laws-and-bends` is frozen; expansion happens in `prototypes/5-more-laws-and-bends`. Luke approves every law, bend or other part before it is added.

A **law** is a number everything in the world already has, such as weight, size or speed. A **bend** is one player's relationship with their law. Each player has one law and one bend. Version 5 adds a **shape**, where their hits land, and a **movement**, how their dash carries them.

Example: Steal + weight is "What I hit loses its weight, and I gain it." Foes float off, you grow heavy, and spending it drops them all.

A status effect only does what someone wrote for it. Change a number everything has, and the physics works out the rest. A law never mentions a bend, and a bend only ever says "my law".

| | In version 4 | Added in version 5 | Left out for now |
|---|---|---|---|
| Laws | Weight, size, speed | Pull, bounce, solidity | Time (too close to speed) |
| Bends | Steal, bind, tide | Store, place, spread | Trade (too close to steal), nearness |
| Shapes | Cone | Ring, line, throw | |
| Reactions | | Struck, fall, impact, ally, or none (hits faster) | |
| Movements | Rush | Leap, charge, reel, kick off | Swap |

A **reaction** makes your hit go off by itself when something happens. It can't directly set off another, and takes a second to recharge. Luke chose these as a starting point and likes how they look so far.

Claude's choice, not yet confirmed by Luke: stored marks make foes low, then snap them high.

Decided by Luke:

- The end goal: every player is randomly given a power that is completely unique to them, and slowly gains it over a long time, more like an MMO than a run-based game. The starting power itself must be unique, whatever its skill tree adds, so the lists of laws, bends, shapes and reactions must grow to cover thousands, then millions, of players.
- One law per player.
- Laws are rules of the physical world, not status effects.
- Movement, meaning how your dash moves you, is the fifth list. He chose rush, leap, charge, reel and kick off, and said they are "not bad", but Leap's target was unclear, Charge looked like a burst of speed, and Reel was an odd dash without a foe. Since changed: Leap lands on a marked circle, Charge has a plough and dust, and Reel throws a rope that can also catch the ground. He has not tried the changes yet. Swap was left out because laws barely change it.
- Every law must be at least partly visible.
- The view is tilted from above, with height, so things can float and slam.
- Players must not start alike and grow apart, because two people could then make the same choices and end up the same.
- New players begin with all five parts, but weak. Growth pushes their law further and adds forks, which are choices that change how a part plays.
- Version 5 has the first forks, two for each bend: Hoard or Deliver (Steal), Leash or Puppets (Bind), Snap or Undertow (Tide), Patience or Overflow (Store), Shadow or Traps (Place), Jump across or Host (Spread). Luke approved them but has not played them yet.
- The forks and growth slider are paused until there is a game loop and real levelling to earn them in.
- The loop: players share a town and go on short trips from it, then come home stronger. What brings them back is their power growing.
- Growth happens during fights, so players see it. Every foe that falls fills the same amount for everyone on the trip. Choices and reading wait until the fight ends.
- A failed trip keeps whatever growth was earned. Finishing gives a good extra helping.
- Each level costs exponentially more than the last, so friends at different levels can play together and the newer one catches up.
- Open: pushing the law further makes a power look bolder but barely stronger. In scripted fights a grown player fells 7 to 15% more foes than a new one, and no more with solidity.
- Bends need the most discussion and are expected to change. Nine powers was a start.

Changed after Luke first played it: there is one attack, and every hit bends the law. A separate plain swing made the power look broken, because "what I hit" didn't include swings. Luke loved the merge.

**Training grounds** come before growth, so friends can pick the game up and understand their power without help. Each law, bend, shape and reaction brings its own small setup, so the grounds rearrange themselves for any power. Foes stand still until touched, only weak ones can fall, and the last step is an open range that resets itself.

Next: how a power grows, including skill trees.

Still open: whether bends differ enough within one law, how a power grows, how reactions fit, and whether time and speed feel different.

### Rejected on the way

| Idea | Why |
|---|---|
| Hidden Heart, Spirit Beast, Vows, Constellations, Offerings | Themes, when Luke wanted the underlying systems |
| Everyone starts with the same rule and edits it | Matching choices would give matching powers |
| Heat, cold, charge, weight and rot as things you put on people | Status effects, not laws of the world |
| Grip as a law | Hard to see, and speed covers most of it |
| A bend that "does the opposite" | Someone must decide the opposite of each law |

### Research worth keeping

- Noita's spells change one shared shot, not each other: https://noita.wiki.gg/wiki/Expert_Guide:_Draw
- A million unique things don't matter if nobody can tell them apart (Kate Compton): https://gamedeveloper.com/design/practical-procedural-generation-for-everyone-
- Bots can search for options that play differently, not just the strongest: https://ar5iv.labs.arxiv.org/html/1904.10656

### The cliff fort trip (version 6)

Built on 22 December 2026. Luke's verdict on the first pass: far too easy, and levelling up went unnoticed. The second pass, not yet played by Luke, changes both.

**Levels.** Ten small levels became six big ones. Each improves one part of the power: shape, dash, law, bend, then reaction. Every part carries its own upgrade, so new parts need no extra work elsewhere. Every level also makes you 30% stronger. A power with no reaction hits twice as fast instead.

**The moment.** Time slows, a blast throws nearby foes back, and one line says what you can now do.

**Foes.** Hounds circle and lunge from behind. Archers back away and lead their shots. Brutes slam the ground, which staggers you, and a plain hit doesn't stop them. Waves no longer heal you. A foe you've met never gets tougher.

Checked with two computer players over 180 trips each:

- One that never dodges wins 112. One that dodges wins 154. In the first pass, the one that never dodges won 168.
- A hound takes about four hits on the path and two by the courtyard.
- Speed steal with a rush often dashes off the cliff, and the computer lost all five of its trips.
- Hitting a ghostly foe used to keep it a ghost for ever, so it could never be hurt. A ghost must now turn solid before it can go ghostly again.

Still open: what growth means after level 6.

### The first pass for friends (version 7)

Built on 22 December 2026 by six groups at once. Luke has tried it briefly ("crazy how much we could add in such a short time") and will play more. He has since toured most of it: `prototypes/7-first-pass/KEEP-OR-CUT.md` has his verdicts, `FEEDBACK.md` his words, and `DECISIONS.md` beside it has the decisions, balance and findings.

Growth after level 6 is tried here as choices: each later trip won offers one of two, and the choice stays with the player even with a new power.

Measured with computer players on their first trip: one that dodges fairly well wins about half alone on the fort and less on the pass. Groups of four and six win 40 to 83%, from only four to six trips each.

## For the next fresh start

From Luke's tour of version 7 on 22 December 2026. These are notes to remember, not changes to version 7, which stays as it is. The trips, foes, bosses, sound, controls and playing with friends weren't covered.

Luke's direction:

- Laws and bends make by far the biggest difference to how a power plays.
- Sticking to your power is a key point of the game. No rerolls or swaps: a new power means a new profile.
- No two players ever share an exact power.
- A skill tree with points replaces the paired choices after level 6. It is the only way to customize a character, so it lets very similar powers grow apart, and lets players optimize for a playstyle their power unlocks. Each skill has a fixed base, but how it works and what its text says follow the player's own power. Points can be moved.
- Consider simpler graphics: "AI does much better with simpler graphics with clearly defined rules rather than more realistic or even cartoony graphics like this."

Verdicts on parts:

- Stood out: Loudness changed how he played the most, Halo changed where he stood the most, and Distance and Stride are the most unique bends.
- Kept: the four new laws, the four new shapes, Dodge, Crowd, Dive, Whirl, and Landing, though it's dull.
- Dropped: Stillness, because Crowd already does its job. Also the well, and by the same rule the "New random power" button.
- Orbit, simplified: the stone always stays with you, gives foes what it is instead of the opposite, and passes through scenery.
- Contrast, clearer: each new hit clears the last, so there is one high foe and its crowd.
- Ricochet, truer to physics: more skill to master. Claude suggests leaving at the angle you struck, bouncing off walls, with a slight nudge towards a foe almost in line.
- The elder, or whoever offers growth, should say something before there is anything to offer.

Claude's suggestions, not decided: a point at every level instead of automatic growth, tree branches as ways of fighting, scarce points, and only skills that play differently for different powers. Check a new power against others without its fork, or two players can get the same one, as can happen in version 7.

## Earlier ideas

Proposed by Claude on 22 December 2026. None is built.

The test for any idea: a new part must work with every existing part without either knowing the other exists. See `LEARNINGS.md` for why.

## 1. Rewrite the body (Claude's pick)

Everyone starts as the same ordinary hero. A power replaces the basic rules of being one.

| Rule | Ordinary | A power's version might be |
|---|---|---|
| How you move | Walk | You only move by leaping to where your last hit landed |
| How you hurt | Swing | Anything that crosses your trail is cut |
| How you survive | Health bar | You can't be hurt while moving, but any hit when still is deadly |
| What feeds you | Nothing | Being near death makes you stronger |

Each part replaces a different rule, so nobody has to decide what a combination means.

Risk: a hero may feel like four odd rules stapled together instead of one idea, as in version 1.

## 2. Chain reactions

A power is a sentence: when this happens, do that, there. Each step happens where the last one ended. Example: when a foe falls, swap places with the farthest foe, then everything near you is thrown.

It has the most combinations and suits players who want all reactions. Risk: chaos nobody can follow.

## 3. A world with a few strict laws

Things can be heavy, burning, wet or charged, and powers only add or move those. Surprises come from the world, which suits co-op.

Risks: the properties confused Luke in version 1, and players may end up feeling alike.

## Reaching millions

- Ten options for each of the four body rules: 40 parts, 10,000 heroes.
- Add one chain (12 moments x 15 actions x 10 places = 1,800): 77 parts, 18 million starting heroes, before any skill tree. Players who don't want a reaction skip the chain.
- Bots can throw out combinations that are hopeless or too alike.

Counts prove nothing about feel. That has to be played.

## The cheap test for idea 1

1. Build 4 ways to move, 4 to hurt and 4 to survive: 12 parts, 64 heroes. No code may mention a pair.
2. Add a 13th part. If anything else has to change, the idea has failed.
3. Play it. Do heroes that share a part still play differently, and does each feel like one idea?
