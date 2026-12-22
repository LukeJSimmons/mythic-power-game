# Art

## The direction: carved pieces on a high table

- Everything alive is a small carved game piece from a very old set. Heroes are pale stone in dyed cloaks. Foes are fired clay with bone masks.
- The ground is worn stone hung over open night. Past every edge there is only sky and slow cloud.
- One light from the upper left, one step of shade, one dark ink line. No gradients on living things.
- Scenery stays dull and mid-dark, so bright colour always means something: coral is danger, blue is a law turned down, orange is a law turned up, yellow is a reaction, pale blue is your own hit.
- Gold means mastered. It appears only on the part of a hero that has grown.

## Choices, for Luke to keep or cut

- Heroes are small carved figures with a pale mask and a cloak; foes are painted clay with bone faces; bosses are bigger clay.
- Each part of a power changes one thing: law the crown, shape the tool in hand, bend the charms around the body, reaction the sign on a pole (yellow when ready), movement the feet.
- Six player colours, each with its own sign (circle, triangle, square, cross, moon, star), so colour is never the only clue.
- Growth: a mastered part turns from bronze to gold and gets bigger. The figure gets taller, with a halo from level 4 and rays from level 5.
- Orange always means a law pushed high, blue low. Coral is only for danger. Yellow is for reactions.
- A law shows on the body too: spikes for sharp, drips for sticky, rings for loud, a stretched body for tall.
- Danger areas have a cream and coral edge and fill up until they land.
- The law bar stays beside the hero, with arrows at both ends that go white when full.
- Cliffs are cut stone over a night sky. Four sets of colours: fort, mine, pass, town.
- Foes break into clay pieces. Whoever goes over an edge is seen falling.
- Only the two biggest damage numbers show in one spot, and only one of the same law word.
- A tall rock turns see-through when someone is behind it.
- The screen edge goes red below about a third of your health.

## Giving something new its look

Anything unknown already gets a look made from its name, always the same one. To draw it properly, add one entry:

- Law: `CROWNS`. Shape: `TOOLS`. Bend: `CHARMS`. Reaction: `FLAGS`. Movement: `BOOTS`. All in `draw-heroes.js`.
- Foe or boss: `CARVED`, with colours in `CLAY` and height in `TALLS`, in `draw-foes.js`. Attacks need nothing if the foe fills `warns`.
- Place: `THEMES` and, if you like, `WALLS` in `draw-places.js`. Decor: `STANDS` if it stands up, `FLATS` if it lies on the floor.
- Mark: `LOW_MARKS` (on the floor) or `HIGH_MARKS` (over everyone) in `draw-effects.js`.

## When the branches are joined

- Keep these six files: `draw-tools`, `draw-heroes`, `draw-foes`, `draw-places`, `draw-effects`, `draw`, in that order in `index.html`, after the rules.
- Drop Gameplay's `draw-foes.js`, Levels' `draw-ground.js`, and all three groups' changes to `draw.js`. Everything they drew is drawn here.
- Names were checked against all the other branches as they stood on 22 December 2026, with no clashes left. New ones could appear.

## Measured

6 heroes, 30 foes and 219 marks at 1280 by 800, 1.5 times sharpness, on this computer while it was busy: about 2 ms of drawing code a frame in the middle, 4.6 to 6.3 ms for the slowest one in twenty, and about 4 ms on average with painting. The limit is 6 ms. Drawing changed nothing in the world.

## Not checked, or left for later

- The slowest frames can touch 6 ms. Keeping finished figures as pictures would fix it.
- Each group's rules were tried with this drawing one at a time, never all joined.
- Not played through the real server with friends, or on a real phone.
- There are no tests of the drawing itself.
- Seen from the front, the Distance, Stride and Place charms are mostly hidden behind the body.
- Yellow and pink are close for people who can't see blue well. The signs cover that.
