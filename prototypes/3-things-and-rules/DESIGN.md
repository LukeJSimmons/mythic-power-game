# Power game: third design

Written 21 December 2026. The code in this folder is the third version: a thing, a rule and sometimes a reaction.

## Where things stand

Luke played the second version (6 elements x 4 behaviours, three buttons). The behaviours felt "the exact same", and many elements felt similar with slight differences of effect. The likely cause: every power asked for the same play. One bot played all 24 with almost one strategy.

The third version is built. Luke has not played it yet.

### Decided by Luke

- Players sharing a behaviour must not share a playstyle.
- Reactions are mixed in. Some powers have them and some don't.
- There is some basic fighting alongside the powers.
- Handwriting every part of every power would get out of hand, so powers are made of a thing, a rule and sometimes a reaction. "Simple enough" to hold in your head.

## The third version, as built

| Part | What it is | Built so far |
|---|---|---|
| A thing | An object you own and play around | Storm's rod, Stone's boulder, Wind's catch |
| A rule | How you and it relate | Returns, splits |
| A reaction | A moment when the rule happens by itself | None, when hit, when a foe falls, when crowded |

3 x 2 x 4 = 24 powers. Three buttons: Swing (the same weak blow for everyone, but it does something special to your thing), use your thing, and your rule.

| | Storm: rod | Stone: boulder | Wind: catch |
|---|---|---|---|
| Swing also | Charges foes, so lightning bends through them | Knocks rocks rolling | Hurls one caught thing |
| Use it | Plant the rod | Heave the boulder | Breathe in shots and small foes |
| Returns | Lightning flies from you to the rod | You fly to the boulder | Caught things fly to whoever threw them |
| Splits | Rods part with a fence between; a second split closes a cage | Five rocks fly apart | Each caught thing becomes three |
| Cost | The fourth charge stuns you unless you touch a rod | You can't leave the chain | A seventh shot bursts in your face |

Claude's defaults, not confirmed by Luke:

- A power with no reaction hits half again as hard with its rule.
- A reaction can fire once every two seconds.
- Each thing has its own cost, so the shared overheating meter is gone.
- Slamming the boulder became the burst when you land on it, to keep three buttons.

### Do they play differently?

Bots say yes. There is one strategy per thing and rule, and every strategy plays every pair. In the latest run each pair did best with its own strategy. The first run did not: catching suited both Storm and Wind because planting rods stunned foes. That stun was removed, and strategies were improved too. Bots measure strategy and strength, not feel, and Claude wrote both the powers and the bots.

Foes felled with its own strategy (12 fights, up to 75 seconds): Storm returns 29, Storm splits 27, Wind splits 36, Wind returns 41, Stone splits 44, Stone returns 89. Stone that returns is still about twice as strong as the rest.

Reactions change little so far. "When hit" and "when crowded" rarely fire for Stone and Wind, because those bots seldom get hit or crowded.

### Does it expand?

Partly. Adding "splits" took one shared rule of about 17 lines, plus a small piece for each thing: about 6 lines for Stone, 8 for Wind and 26 for Storm, whose fence was new. Reactions needed no work per power.

So each thing-and-rule pair needs a small handwritten answer. Six things and four rules would need 24 answers, not 288 pieces, but also not the 16 parts Claude first estimated.

### Files

| File | Job |
|---|---|
| `powers.js` | Names and sentences for things, rules and reactions |
| `rules.js` | The shared rules: returns, splits |
| `things.js` | How each thing works and answers each rule |
| `world.js` | The arena, foes, waves and reactions, with no screen code |
| `draw.js`, `controls.js`, `page.js`, `index.html` | Drawing, input and the page |
| `random.js` | One seed replays the same fight |
| `bots.js`, `compare.js`, `rules.test.js`, `load.js`, `test.sh` | Tests, run in Node with `./test.sh` |

The in-app browser pane may slow animation, so judge feel in a real browser.

The artifact: https://claude.ai/artifact/3KHCr5iNcPeFQYVsnt2idB (private to Luke).

## The goal

A web-based, top-down co-op action game, mythic fantasy in tone, for desktop and mobile. Every player's powers should feel like nobody else's. Powers come from a formula; AI helps design the parts beforehand and never runs in the game.

## Earlier versions

**First:** seven parts rolled independently, so nothing tied them together. Twist, law and drawback were confusing, properties were hard to understand, and basic attacks were nearly better than powers.

**Second:** one element and one behaviour across Strike, Move and Big one. Behaviours only changed a shot's path and elements only changed what happened on contact.

Decisions that still hold: manual aiming for now, start with one element (a second is a major moment in the skill tree), and no separate random drawback.

## Still open

- Whether these powers feel different to a person.
- Aiming on phones: drag from a button to aim, release to fire, or tap to fire the way you're facing.
- Reactions that involve allies. Luke likes powers that need allies nearby.
- What a second element does: mix with the first, or add beside it.
- The skill tree, including whether it can add or change reactions.

## Working with Luke

Rails developer, newer to JavaScript: show an example first, then explain, and slow down for JavaScript ideas. Offer options with a recommendation. No commits or pushes without his say-so.
