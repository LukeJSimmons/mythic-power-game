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
