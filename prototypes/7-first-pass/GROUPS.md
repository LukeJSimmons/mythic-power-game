# The first full pass

The goal: Luke opens this with a few friends and has a good evening, with no direction from him along the way. Six groups build at once, each on its own branch, and one session merges them.

## What is already decided

- Top-down co-op action. Every player is randomly given one power, unlike anyone else's.
- A power is one part from each of five lists: law, bend, shape, reaction, movement. A **law** is a number every body has, from -2 to +2. A **bend** is how a player uses their law. A **shape** is where hits land. A **reaction** is a hit that goes off by itself. A **movement** is how the dash moves you. A **fork** is a choice that changes a bend.
- A law is a rule of the physical world, never a status effect or an element.
- Lists never name each other's parts. A new part must work with every part on the other lists without either knowing the other.
- Each part carries its own upgrade (`mastered`). Six big levels, in the order shape, movement, law, bend, reaction. A level must feel like a jump in strength.
- Power grows during the fight. Reading and choosing happen only in pauses.
- A failed trip keeps what you earned. Everyone on a trip earns the same, and levels on their own.
- Danger comes from new kinds of foe and how they work together. A foe you have met never gets tougher.
- Big attacks are always shown before they land. Losing health should feel like your own mistake.
- The Ram and its telegraphs stay. Hounds circle, archers back away, brutes break up attacks.
- Plain words in the game: name the system, not a myth. The setting can look mythic.
- No AI runs in the game. No outside services, no downloads, no packages: plain browser JavaScript, canvas and Node.
- It must play well on a computer and on a phone held sideways.

## How it works

`Room` (`room.js`) holds the players and runs one `Trip`. `server.js` runs a room for everyone on the Wi-Fi. Opened as a plain file, the page runs its own room for one player. `Sender` and `Mirror` (`wire.js`) copy the trip to each browser 30 times a second.

- Every plain field on a body or on the trip is copied by itself. An object on the trip must be named in `SHARED`. Functions and Sets are never copied, so keep looks and behaviour in lists keyed by `kind`, not on bodies.
- The page draws a copy. Drawing must only read, never change the world.
- Many heroes share a trip. Use `world.heroes`, `world.players`, `hero.power`, `world.mastered(part, hero)`, `world.rankOf(hero)`. `world.hero` is only "the person at this screen", or the first player on the server.
- `world.random()` for anything random inside the rules.
- Page scripts share one set of names. `page.test.js` catches clashes. A new rule file goes in both `index.html` and `load.js`, in the same order.

## Who owns what

| Group | Files |
|---|---|
| Powers | `laws.js` `bends.js` `shapes.js` `reactions.js` `movements.js` `powers.js` `training.js` `world.js` and `rules`, `forks`, `training` tests |
| Gameplay | `trip.js` `cunning.js`, new foe and boss files, `trip.test.js` |
| Levels | `places.js` `room.js`, new town and place files, `room.test.js` |
| Art | `draw.js` and new `draw-*.js` files |
| Polish | `index.html` `page.js` `controls.js` `line.js` `server.js` `sockets.js` `play.command`, new sound files, `page` and `controls` tests |
| Balancing | `growth.js` `bot.js` `compare*.js` `friend.js` `test.sh`, new measuring files |

`wire.js`, `load.js` and `random.js` belong to nobody. In a file you don't own, change only the few lines you need, in a commit of its own that says why. Adding a script line to `index.html` and `load.js` is always fine.

## Working

- `node --test page.test.js room.test.js trip.test.js rules.test.js forks.test.js training.test.js controls.test.js` for the tests.
- Six groups share this computer's eight cores. Run at most two heavy processes at once.
- To see it: `HOST=127.0.0.1 PORT=<your port> SAVES=<a temporary file> node server.js`, then open `http://localhost:<your port>`. Stop it when done. `node friend.js Robin localhost:<your port> 60` adds a pretend friend. The app's own preview server can't read this folder, so start it from the shell.
- Almost no code comments. Short plain words in anything players read.
- Commit often to your own branch. Never touch `main`, never push, never merge, and leave versions 1 to 6 alone.
- Finish with `notes/<group>.md`: each new part, foe, place or feature in one line Luke can keep or cut, then what you measured and what is weak.
