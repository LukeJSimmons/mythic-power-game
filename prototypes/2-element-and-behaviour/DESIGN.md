# Power game: second design

Written 21 December 2026. The first slice was built the same day and is the code in this folder. The first design's code is gone.

## Where things stand

Luke played the 24 powers. The behaviours felt "the exact same", and many elements felt similar with slight differences of effect. The code in this folder is still that version. The likely cause: every power asked for the same play (keep away, aim at the nearest foe, press, watch the meter). One bot played all 24 with almost one strategy.

### Decided by Luke since then

- Try handwritten pairings of element and behaviour, even if they get strange, as long as the complexity stays manageable.
- Players sharing a behaviour must not share a playstyle.
- Reactions are mixed in. Some powers have them and some don't.
- He wants some basic fighting alongside the powers.

### Proposed next test (not built, not yet approved)

The behaviour is a question and the element is the answer. "Returns" asks: what comes back? Three powers, all "returns", with different numbers of reactions.

Limits that keep handwriting manageable:

- One sentence says what the power is.
- At most three parts, pressed or reaction, and every part involves the same thing.
- Reactions belong to the power, and the player can provoke them.
- The cost comes from the pairing itself. This would replace the shared meter.

Everyone has the same plain swing. It is weak against foes, but it does something special to your power's own thing. That gives basic fighting without letting it outdo powers.

| | Storm that returns | Stone that returns | Wind that returns |
|---|---|---|---|
| In a sentence | Lightning always flies home to your rod | You always fly home to your boulder | Whatever is thrown at you goes back |
| Your swing | Charges foes, and lightning bends through them | Knocks the boulder rolling | Fires what you've caught where you aim |
| Press | Plant the rod | Heave the boulder, chained to you | Breathe in, catching shots and small foes |
| Press | Call lightning from you to the rod | Haul yourself to it, smashing through foes | |
| Press | | Slam it, throwing off everything near | |
| Reaction | When you're hit, lightning flies by itself | | A shot that would hit you is caught, if you have room |
| Reaction | | | When you're full, everything bursts outward |
| Cost | Charge builds in you until you touch the rod, or it stuns you | You can't go farther than the chain | The burst throws you too, and empty hands leave only your swing |

How to test it: write one bot strategy per power, then play every strategy with every power. Each should do well with its own power and badly with the other two. If one strategy suits all three, they are the same power again. Wind also needs more foes that throw things.

If the three still feel alike, drop shared behaviours and write each power as its own thing.

## The goal

A web-based, top-down co-op action game, mythic fantasy in tone, for desktop and mobile. Every player's powers should feel like nobody else's. Powers come from a formula; AI helps design the parts beforehand and never runs in the game.

## Why the first design is being replaced

Luke's feedback after playing it:

- Twist, law and drawback were confusing and felt unrelated to the power and to each other.
- The properties (heat, weight, charge, speed, size, shadow) were hard to understand.
- Some combinations were pointless.
- Basic attacks were nearly better than powers. Powers should be the main thing, with everything else very weak or absent.

The cause: seven parts were rolled independently, so nothing tied them together.

## Decided by Luke

1. **Cost comes from the element.** Overusing an element turns it on you. There is no separate random drawback.
2. **Start with one element.** A second is a major moment in the skill tree.
3. **Manual aiming for now.**
4. **Try it without triggers first.** They are parked, not rejected (see below).
5. **Scrap the first version.** Rebuild completely and replace it at the same artifact link. It does not need to stay playable.

## The design to try

A power is **one element + one behaviour**, expressed through **three buttons**.

Example, Fire that returns:

| Button | What it does |
|---|---|
| Strike | Throw a burning disc that flies back, hitting twice |
| Move | Leap away, and the flames left behind chase after you |
| Big one | A ring of fire bursts outward, then collapses back in |
| Cost | Each use heats you up. Overheat, and you catch fire |

Elements:

| Element | To foes | If you overuse it |
|---|---|---|
| Fire | Burns and spreads | You catch fire |
| Ice | Slows, then freezes | You slow down |
| Stone | Shoves and blocks | You're rooted |
| Storm | Jumps between foes | You're stunned |
| Wind | Throws things around | You lose your footing |
| Shadow | Blinds and hides | Your own sight shrinks |

Behaviours: returns, splits, sticks, bounces, orbits, lingers, pulls, grows, echoes, chains.

What becomes of the old parts:

- Basic attack: gone. Strike is the power.
- Drawbacks: replaced by the element's cost.
- Twists: become skill tree choices.
- Laws: become rare rewards at the top of the tree.

### Rules every power must pass

- Every button hurts, moves or controls something.
- Each behaviour can be recognised with all text hidden.

### Variety

With 8 elements, 12 behaviours, 10 strikes, 8 moves and 10 big ones there are 76,800 starting powers. Six skill choices of three options give 729 paths each, about 56 million builds. Starting powers will repeat between players; builds are where players become unique. Two elements and two behaviours are still to be invented to reach those numbers.

## Parked: triggers

Luke isn't sold on removing triggers entirely. He likes that:

- some powers require having allies around
- some powers respond in certain ways to what happens

Revisit after playing the version without them. Possible ways back in, not yet discussed: skill tree choices, or a passive fourth slot beside the three buttons.

## Still open

- How manual aiming works on phones. Built as suggested, but not yet confirmed by Luke: drag from a button to aim, release to fire. A tap fires the way you're facing, and dragging back to the button cancels.
- Whether allies join later, given the parked trigger idea. The first slice has none, as the simple default.
- What the second element does when it arrives: mix with the first, or add beside it.

## The first slice, as built

Six elements and four behaviours (returns, splits, orbits, pulls) make 24 powers, all with three buttons and manual aim. It has one player, waves of foes and no skill tree. It exists to answer one question: do these 24 feel different from one another? If they don't, more parts won't help.

### Decisions made while building

These are Claude's defaults. Luke hasn't confirmed them.

- **The behaviour sets the shape; the element sets what happens on contact.** Elements also change speed, size and how you leap, so a Storm shot is quick and thin and a Stone one is slow and heavy.
- **Overloading locks your power** until the element lets go (2.4 to 3.5 seconds). The meter then returns at 45, not 0. When it reset to 0, mashing beat careful play, because overloading was quicker than resting.
- **There are no cooldowns.** Only the meter limits you, apart from a beat of 0.3 to 0.5 seconds between uses.
- **Pulling Strike gathers foes where it lands, not at you.** Dragging them back to you looked too much like "returns".
- **Orbiting Strike uses aim distance as the size of the circle,** so aiming still matters.
- **Orbiting Move strikes everything inside the loop.** A test showed you could otherwise circle foes without touching them.
- **Clearing a wave heals 25.** Nothing else heals you.

### What the bots showed

`./test.sh` plays each power 8 times for up to 75 seconds with three bots. Latest averages for foes felled: careful play 72, mashing 56, running without powers 0. The weakest power fells 45 (Wind that splits) and the strongest 102 (Stone that pulls). Pulls are the safest behaviour and orbits the riskiest. Bots measure strength, not feel.

### Files

| File | Job |
|---|---|
| `powers.js` | The 24 powers: names, numbers and sentences |
| `elements.js` | What each element does on contact, and its cost |
| `behaviours.js` | The three buttons for each behaviour |
| `world.js` | The arena, foes, waves and meter, with no screen code |
| `draw.js`, `controls.js`, `page.js` | Drawing, input, and the page around them |
| `random.js` | One seed replays the same fight |
| `bots.js`, `compare.js`, `rules.test.js`, `load.js`, `test.sh` | Tests, run in Node |

The in-app browser pane may slow animation, so judge feel in a real browser.

The artifact: https://claude.ai/artifact/3KHCr5iNcPeFQYVsnt2idB (private to Luke).

## Working with Luke

Rails developer, newer to JavaScript: show an example first, then explain, and slow down for JavaScript ideas. Offer options with a recommendation. No commits or pushes without his say-so.
