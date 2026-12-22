# Powers

10 laws, 10 bends (20 forks), 8 shapes, 8 reactions and 8 movements: 57,600 powers. Keep or cut each new part.

## New laws
- **Grip** (slippery / sticky): slippery foes slide into each other and tumble; sticky ones clump and hurt when torn apart.
- **Height** (flat / tall): tall foes topple onto whoever is in the way; flat ones get trodden on and arrows pass over.
- **Sharpness** (blunt / sharp): sharp cuts on touch; blunt bites softly and bruises when shoved.
- **Loudness** (quiet / loud): a hurt loud foe booms and foes turn on it; quiet foes lose track of you and take extra from blows.

## New bends, each with two forks
- **Distance**: low close to me, high far off; a dash turns it round. Forks: Anchor, Everyone.
- **Contrast**: what I hit turns high and everyone near it low; a dash swaps them. Forks: Idol, Odd one out.
- **Orbit**: a high stone circles me and turns what it touches low; a dash flips it. Forks: Two stones, Sling.
- **Stride**: walking builds high, standing sinks low, and a hit hands it over. Forks: Brush past, Stand firm.

## New shapes
- **Halo**: a band around me that misses whoever is right beside me.
- **Wall**: a long bar across my aim.
- **Wave**: rolls outward.
- **Loop**: out one side and back the other.

## New reactions
- **Dodge**: a foe strikes at me and misses because I moved.
- **Stillness**: I walk, then stand still for a moment.
- **Landing**: my dash ends.
- **Crowd**: three foes are close to me.

## New movements
- **Dive**: go underground, can't be touched, burst up.
- **Whirl**: swing nearby foes round and throw them where I aimed.
- **Ricochet**: bounce from foe to foe, up to four.

## Calls I made
- No Trade or Swap bend: two players couldn't tell them from Steal and Contrast.
- Three new movements, not more: I ran out of ones that felt different.
- A leap or heavy landing shoves foes harder (220, was 160). Speed with Spread and Leap took 25 seconds to hurt anything in its lesson before this.
- A dive that bursts under a foe counts as a crash, so Impact answers it.
- Whirl also swings ghostly foes.
- Orbit's stones never touch friends, heroes or each other.
- In training, the pretend beginner now also sidesteps and tries a second foe. It got stuck repeating one move before.
- Tests use `samplePowers()`, about 110 powers that cover every pair of parts, not all 57,600.

## For Art
Plain fields on a body, all sent to other players:
- `slick`, `sticky`: Grip. `tall`: Height, below 0 is flat. `lean`, `leanAngle`: how far and which way it is toppling.
- `edge`: Sharpness, below 0 is blunt. `noise`: Loudness, below 0 is quiet.
- `buried`: the hero is underground in a dive.
- Kind `stone`, with `keeper`: an Orbit stone and the hero it belongs to.

There are no new mark types. Wave and Loop send several `area` marks, one after another. New harm labels are in `CAUSES`: tear, topple, tread, cut, bruise, boom, sneak. `drawStature` and `drawSkin` in `draw.js` are my plain first drawings; redraw them freely.

## Strong and weak pairs
Seconds for a new, unbeatable hero to beat three hounds, an archer and a brute. Measured before the last dive, loop and leap changes, one fight each, so treat them as a rough order.
- **Slowest**: Weight + Spread 43.5, Solidity + Spread 28.3, Solidity + Orbit 22.6, Weight + Orbit 22.3, Solidity + Steal 21.5.
- **Quickest**: Loudness + Steal 7.5, Pull + Tide 8.3, Grip + Steal 8.5, Pull + Stride 8.5, Weight + Place 8.8.
- By level 6 plain hits do most of the harm, so the parts matter less.

## Not checked
- Not seen in the browser: the Idol, Odd one out, Everyone, Sling, Brush past and Stand firm forks; Dodge, Stillness and Landing going off; a fight with several players; anything changed after the first browser look (dive burst, whirl, leap shove, stone fixes). Tests cover all of these except how they look.
- Whole powers are only sampled, never all run.

## For other groups
- Page: number keys reach only laws 1 to 9 and four shapes, and the help says "1 to 6". The ally menu now lists 800 powers.
- Balancing: `test.sh` and the compare tools still name only the six old laws.
- Gameplay: a brute's slam hits only heroes, not a loud foe it has turned on.
