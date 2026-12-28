# Handoff: version 9, step 1 of stamped materials

Built 28 December 2026 on a copy of version 8. **Luke hasn't reviewed it, and nothing is committed.** Luke's decisions are in `IDEAS.md`; version 8's handoff covers everything inherited from it.

## What's new

- Goods keep the mark of whatever your law had done to their source (`marks.js`). The key is the name, such as `light wood`.
- Hits damage ghostly trees, boulders, logs, crops and fish, without shoving them.
- Steal's plain dash hands what you stole to the first thing you touch.
- Storage is private to each player.
- Raft, springboard and trail meal take marked goods. Version 8's other recipes take any wood, stone and so on, plain first.
- The swap chest and the 10 for 1 exchange are at the bottom of the Make panel, at home (`trade.js`, `trade-panel.js`).

## Claude's choices, not approved by Luke

- The trail meal hides you from foes for 60 seconds.
- A marked recipe slot is filled by one mark alone (5 light, not 3 light and 2 bouncy), and the two slots need two different laws.
- Other recipes accept marked goods, or a marking player could rarely get plain ones.
- Ore is never marked. Fish netted by a trap lose their mark.
- Offers can be any amount up to 99, five open offers a player, 40 in all.
- Raft and springboard don't wear out yet.

## Not done or not checked

- Friends play in a browser. The swap chest and storage are tested in code only, and a friend's refusal shows over the hero, not in the panel.
- A real playthrough. The Make panel was opened once with goods put in by script.
- A gamepad on the trade controls, and a phone.
- The trail meal has no picture of its own, and the world doesn't show a thing's mark before it breaks (step 2).
- Deliver, Steal's fork, still needs replacing.

Saves and the server port (4849) are separate from version 8's. Tests: `./test.sh`.
