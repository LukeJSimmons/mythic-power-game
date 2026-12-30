# Handoff: item test room

30 December 2026. Tests the idea that items hand your law to whatever they touch. Open `index.html`; tests are `./test.sh`. Not reviewed or committed.

## The rules

- A campfire, fish trap and raft each take up to two laws. Same way stacks, opposites cancel.
- An item applies its laws to itself and to me, creatures and rocks within its ring. Items don't change each other.
- The pond has three posts and floating debris, so bounce, weight and solidity have something to act on.
- Physics does the rest (`world.js` and `laws.js`, copied from version 20). No rule names both an item and a law.
- Creature rules read general properties: foes and fish notice noisy things from further off and quiet things from nearer.

## Claude's choices, not approved

- Ring sizes, healing rate, how fish flee, how foes chase and bite, raft handling.
- I can't be downed here (health stops at 1).
- No crafting, levels or bends.
