# Feedback

What Luke said about version 7, in his own words where possible. These are notes for whenever he starts fresh with another version. Nothing here is to be built in version 7. Verdicts on single items are in `KEEP-OR-CUT.md`.

## What the tour covered

Luke ended the tour on 22 December 2026. Covered: the town, all five parts of a power, the look, and the choices after level 6. Not covered, so undecided: the forks, the three trips and their goals, the foes and bosses, playing with friends, sound, feel, controls, coach lines and kept seats.

## First impression, 22 December 2026

- "just messed around with it a bit. crazy how much we could add in such a short time."

## Stop 1: the town and how powers are built

- "the powers are generally pretty solid as far as differing playstyles go, with the bends and laws having the much larger difference on the experience."
- "I want sticking to your power to be a key point of the game. to get a new power you'd need to make a new profile. it should not be a built in option for players."
- On the elder: "i didnt even know it did that".
- On the rest of the town: "everything else is decent".

Claude's note: the home panel's "New random power" button does the same as the well, so his rule covers it too.

## Stop 2: the parts of a power

- Laws: "keep all four, loudness changed how i played the most".
- Bends: "distance and stride are the most unique here, contrast is okay but can get pretty muddled pretty quickly."
- "orbit is very confusing, specifically how the rock will orbit around what you hit for a bit [...] and also its confusing how the rock applies the opposite affect of what it is set at when hitting others".
- Shapes: "keep all four, halo changed where i stood the most".
- Reactions: "all the reactions except for stillness are good, in reality crowd is basically stillness that just keeps retriggering." On Landing: "a bit dull".
- Movements: "i like all the movements too". On Ricochet: "if we reworked it to be more physics accurate it could add some fun skill ceiling for players".
- Second word on bends: "keep distance and stride, change contrast like you said."

## Look and feel

- "i really dont hate the general style of the game. though some of the characters do read as very odd looking. ill likely mess around with different styles for future passes. but i say keep it as it is for now."
- Sound, camera kick, controls, coach lines and kept seats: nothing said yet.

## Choices after level 6

- "this feels a bit off, id like more of a skill points based system with a skill tree for this instead. the base of the skill will remain the same, but will differ depending on the various power options the player has, and the text on the skill should reflect that."
- The purpose: "the goal with this is to allow a user to customize their character in this way, since they have no other way of customizing in the game outside their predetermined power."
- "this would allow players with very similar powers to differenciate, and allow players to optimize for a specific playstyle that their power unlocks. but remember that no two players will ever share an exact power."
- On moving points: "so yes they should be able to move points." Where and at what cost isn't decided; Claude suggested in town, for a small cost.
- Still to settle with him: whether every level gives a point, whether the tree replaces the fork and the automatic mastery at each level, and whether any of the eight old choices return as skills.

## Bugs

- Orbit's stone: after circling what you hit, "it will sometimes get stuck on objects after doing that and becomes useless".
  - Claude's finding, reproduced in a script: the stone heads straight for its next spot and can't pass posts. With a wall of 9 or 15 posts between it and the hero, it stayed pinned for the whole 16 seconds measured. A wall of 5, one big post, a brute and a rock didn't pin it. The script moved the hero across the wall in one jump, standing in for walking round it.

- Found by Claude, shown in a script: two players can be given the same power. `newPower` in `room.js` compares whole ids, so a hero who has picked a fork no longer counts as having that power. It also gives up after 50 tries and may hand out a taken one. And each computer running the game only knows its own players.

## Ideas

- For a later prototype: "AI does much better with simpler graphics with clearly defined rules rather than more realistic or even cartoony graphics like this. so we may want to mess around with some simpler graphics in a later prototype."

## Balance and feel

## Seen by Claude while preparing the tour, not Luke's feedback

- The elder shows nothing at all until you've earned a choice, so a new player who walks up gets silence.
- Contrast may get muddled because a new hit doesn't clear the last one, so foes from an earlier hit can stay high or low for up to 3.5 seconds. This comes from reading the code, not from a test.
