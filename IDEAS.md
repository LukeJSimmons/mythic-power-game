# Ideas for the next version

## The next prototype: one open world

Being designed with Luke since 23 December 2026. Nothing is built. He makes the final decision on design, gameplay and implementation.

**The idea:** powers are for more than fighting. Farming, chopping trees, fishing and travelling all answer to your power, so one that is weak in combat can shine elsewhere.

Decided by Luke:

- One big open world with no separate stages. It replaces the trips from town.
- (Replaced on 28 December 2026 by the crafting loop below.) The goal is to grow your power. A shared home, things to build and an economy where players buy and sell give you a use for it.
- Growth happens all the time, not only in fights.
- Powers affect activities through physics: objects respond to the laws. Some handwritten responses are fine, but not necessary.
- Everyone can do every activity. Your power changes how you do it and how good you are at it.
- Combat lives by distance. The shared town is very safe. Further out are biomes, each with its own enemies.
- Performance must be thought about from the start.
- The first activities are woodcutting, farming, fishing and mining. Each should lean on different physics.
- Power grows from results: crops harvested, trees felled, fish caught, ore mined, foes beaten. New places, creatures and feats pay a bonus. Using a power on nothing useful pays nothing.
- (Replaced on 28 December 2026: there is no currency.) Trade starts with townsfolk, whose prices shift with supply. Trade between players comes later.
- Each player has their own plot, around a town everyone builds together.
- The world carries on while nobody plays, but only good things happen then. Nobody comes back to a ruined farm.
- The same hit and dash do everything, in combat and out of it. No separate tool button.
- Every level gives a skill point to spend on the tree.
- No gear that changes strength. Crafting makes buildings, food, looks and conveniences.
- Falling in the wild sends you home, and what you were carrying stays where you fell, to be fetched. Growth is never lost.
- The map is planned by hand, with regions and landmarks, and rules fill in the trees, rocks and creatures.
- For the prototype, up to about six friends share a world on Luke's computer, which catches up on missed time when it starts. The end goal is an online server that is always on, for many more people, so nothing should be built that only works for a few.

Measured in version 7's engine, with rocks lying still and nobody fighting: 300 objects take 2.2 ms a step, 1,000 take 24 ms and 3,000 take 225 ms. A step must stay under 16.7 ms. The cause is that every object is checked against every other, and everything in a place is sent to every player in it.

The first prototype is one valley, planned in `prototypes/8-one-valley/PLAN.md`, which also has the decisions on levels, the skill tree, biomes and the look.

Still open for after it: how building and plots work, the other biomes, the full map's size, and the online server.

## The game loop: law-shaped items

Talked through with Luke on 30 December 2026. It replaces stamped materials, below. A bare test room is in `prototypes/21-test-room`; Luke likes it and finds the combinations very good.

### Why stamped materials was dropped

Luke's reasons:

- Harvesting many resources got cluttered.
- Your power is your best way to harvest, so almost everything came out marked.
- Some powers struggled to get the high or low mark they wanted.
- A word on a resource didn't make each power feel unique.
- Some things needed many players, who aren't guaranteed, especially in playtests.
- Keys asking for one material that could be any of several marks were confusing.

### Decided by Luke

- Items hand your law to whatever they touch, including you and your friends.
- Prefer general physics rules that scale and combine over handwritten interactions.
- Players' items can be combined.
- Upgrades are more items, made from the old item plus other materials, with better ones needing better workshops.
- Upgrade branches are permanent for that item. You can build a second to take the other branch.
- The campfire's branches are Beacon (a very wide ring) and Forge (a tight ring with your law at double strength). No law goes past double, combined or not.
- The fish trap catches anything small enough, foes and debris too. A caught foe is held for a while, then struggles free.
- The fish trap's branches are Net (towed behind you or your raft) and Weir (a placed barrier that funnels things into its mouth).
- The raft's branches are Barge (carries friends and cargo) and Skiff (small and fast, with a wake that holds your law).
- Every item has three tiers. The first upgrade is the only choice: each path then has one third tier. Claude's proposals for every item are in `ITEMS.md`, not yet approved.
- Workshops are places that unlock new recipes, much as in Terraria. They are not upgraded along paths. Each later workshop needs materials from further out.
- You craft a recipe by standing near its workshop. There is no official home: it is wherever a player puts their workshops.
- Stations are no longer struck to refine, which replaces the 29 December decision. Refining is ordinary crafting near the station.
- Building a workshop reveals its recipes. Wrecks no longer hold recipe pages, which replaces the earlier rule that recipes are found in the world.
- First touching a region's material reveals the workshop it builds.
- Anyone may craft at your workshops; only you can move or remove them. This replaces the earlier rule that others can't use your workbenches.
- An item takes the law of whoever makes it (proposed by Claude, along with workshops taking no law at all).
- For version 22, items take your law only and ignore your bend. To be revisited later (31 December 2026).
- Hits bend placed items like anything else, then wear off; the item's built-in law remains (31 December 2026).
- Anyone may use your placed items (ride, warm, fish); only you move or pick them up (31 December 2026).

### Built in the test room

Campfire, fish trap and raft, each taking up to two laws (matching ones stack, opposites cancel), with posts and floating debris in the pond. No crafting, levels, upgrades, catching of foes or merging of players' items. See its `HANDOFF.md`.

### Proposed by Claude, not yet approved

- Recipes ask only for plain materials, and the maker's law shapes the item. A friend who borrows it gets the maker's habits.
- Every item always does its job; a law changes its character, not its purpose.
- You choose the high or low end of your law as you craft.
- Upgrade materials lie further out, where a stronger power is needed, so that levelling matters.
- Forge doubles both laws of a combined item.

### Built in version 22 (31 December 2026, unreviewed)

Stages 1 and 2 of `BUILD-PLAN.md`: goods are plain, and the campfire, fish trap and raft carry their maker's law. See `prototypes/22-law-shaped/HANDOFF.md`.

Stage 3, the workshop ladder, is built and unreviewed. Approved by Luke on 31 December 2026: the `ITEMS.md` ladder as one line; the workbench known from the start, with food still cooked at a campfire.

### Still open

- A reason to keep gathering once you own every branch: wear, upkeep or larger works.
- A reason to level beyond reaching materials.
- The materials and workshops for each upgrade, and whether there are later tiers.
- Decided 31 December 2026: a friend's copy of the same item is an ingredient in your upgrade recipe, so both are used up into one. Two laws at most; opposites are refused.
- What your bend does to an item, after version 22. Until then two players with one law make the same things.
- What items with no physical body (food, clothes) do with a law.
- What happens to the region keys, stations and trading built in versions 9 to 20, which assume marked materials.
- Ghostly things can't be caught in a trap, and limp is barely noticeable on the raft.

## The game loop: stamped materials (replaced 30 December 2026)

Talked through with Luke on 28 December 2026. Step 1 is built in `prototypes/9-stamped-materials` and not yet reviewed. Step 2 is built in `prototypes/10-inventory`. Version 8 has none of it. On the evening of 28 December, steps 3 to 9 were built in `prototypes/11-levels` to `18-hollows-and-wild`, and play-tested in `19-played-through`, on the proposals below as working defaults. Luke has not reviewed any of them; see `prototypes/19-played-through/HANDOFF.md`.

### Decided by Luke

- The long-term game is an MMO, with new players joining constantly. A single shared home project doesn't work as its goal.
- There is no currency. The economy is crafting and resources only, and it is a large part of the loop: why you grow your power and how you use it.
- There are levels of progression, and real reasons to upgrade your power besides getting stronger.
- Levels are much harder to get than in version 8, up to about 100.
- Level 100 takes about 100 hours of play for now, since players won't play for long yet. Later versions can make it longer.
- Every level gives a skill point. Higher skills cost more points.
- Skills are all-or-nothing: points bank until you can afford one.
- The backbone is stamped materials: your power marks materials that others need. A frontier to climb comes second.
- New areas must reward players beyond opening the next area.
- You return to a region to bring a piece of its physics home to your plot.
- Those home gifts can be traded, like keys.
- Craftables matter through workshop chains: stations that refine area materials. Your power is left untouched.
- Stations are in both places: simple ones on your own plot, and the joining table, which puts two marks in one material, in town.
- Region keys can be traded or gifted, so a newcomer can get into a high region. Danger is what holds them back.
- Players aren't given explicit instructions for reaching the next area, and mustn't get stuck working it out.
- Recipes are found in the world, and the journal tracks them. Receiving an item also teaches its recipe.
- Trading with players is the ideal way to get another mark.
- An exchange also trades a large amount of one marked material for a little of another, such as 50 light wood for 1 sticky wood. While the group of players is small, it also sells the higher grades that keys need, at a steep price. Its balance needs care.
- Steal's plain dash hands the stolen amount to what it hits, instead of only returning it, so Steal can make both marks. The first foe or thing the dash touches takes everything, for about 4.5 seconds, and the owners get theirs back. A dash that touches nothing returns it.
- A mark is read just before the breaking blow bends anything, so that blow can't undo it.
- The Deliver fork will need replacing.
- Hits damage ghostly things you gather, but still pass through ghostly foes.
- Region materials such as reeds, cloud wool and sky iron can't be marked. They're plain ingredients.
- In the first trial (step 1), each recipe slot accepts several marks, so any mix of powers can play.
- Marks are sorted into groups of four or five that can stand in for each other in a recipe. Each marked material stays its own item, unique to its law.
  - Airy: light, bouncy, ghostly, quiet, tiny
  - Sturdy: heavy, immovable, huge, tall, limp
  - Clinging: sticky, pulling, sharp, slow, flat
  - Swift: slippery, fast, repelling, blunt, loud
- Marks your group can't make are covered by trading large amounts of marked material for others in town.
- Step 1 includes a simple fixed-rate exchange: a large amount of one mark buys a little of another. The rate is 10 for 1, steep enough that asking a friend is clearly the better bargain. It trades within one material only (wood buys only wood), so every gathering job stays worth doing.
- Step 1's three recipes, by mark group, so that every law can fill three of the six slots:
  - Raft: airy wood and clinging wood
  - Springboard: airy wood and sturdy stone
  - Trail meal: swift fish and clinging food
- Each of those recipes takes 5 of each mark. A make gives one raft, one springboard or three trail meals.
- Step 1 is built in this order: the Steal and ghostly changes, marks on goods, a marked inventory, private storage, the three recipes, then the swap chest and exchange.
- Step 2 includes polishing the inventory and crafting.
- Crafted items, such as rafts and workbenches, go into your inventory. You can place, eat or wear them from there or from beside Make, since going from one panel to the other was cumbersome. This replaces the earlier rule that they're only used from the inventory.
- Grades show nothing until step 3.
- The inventory is its own Bag panel, opened separately from Make, and one key uses your last item again.
- You can pin a recipe, and the Bag can show only what fits it.
- The Bag is a centred window with a grid of slots. It opens on what you're carrying, with what's at home behind a second tab.
- Made items and materials share one grid. You drag tiles to reorder them, and see where one will land.
- The Bag has no sort or mark filters: they were more confusing than helpful. This drops the sorting and mark filtering planned for step 2.
- Tiles and buttons have names, not icons alone.
- Make stays a left panel.
- Why something can't be made or eaten shows as a fading popup just above the button you pressed.
- A marked thing in the world shows a small badge. Only the one you're aiming at shows the mark's name, since names on everything got messy, and players mustn't have to rely on icons or colours to identify a mark.

- (29 December 2026) No personal plots, which replaces the plot decisions above and in the earlier list. Stations and gifts are placed anywhere in the world. Claiming private land to protect it from other players is a possible later idea.
- (29 December 2026) Other players can't use or break your workbenches.
- (29 December 2026) Working a station with your hit is a good system, but progress must be clear and satisfying: you should see the material becoming the product.

### Proposed by Claude, not yet approved

**Marks.** Goods keep what your law had done to their source when it broke, such as light wood or sticky wood. Ten laws in two directions give 20 marks, and five materials give 100 marked goods.

**Ghostly harvest.** This covers trees, boulders (with their ore), logs, crops and fish. Buried seeds, which are also ghostly, stay untouchable. A hit damages a ghostly thing but doesn't shove it.

**Grade.** How strong a mark is, from 1 to 5. Your level sets the highest you can make, and how far you pushed the material sets what you get.

**The level curve.** Every level takes at least 5 minutes, and each takes about a minute longer than the one before. Times are targets: the growth points need setting from how fast people really earn.

| Level | Time for that level | Total time | Unlocks |
|---|---|---|---|
| 2 | 6 min | 6 min | First skill point |
| 10 | 15 min | 1.5 hours | Grade 2 |
| 30 | 37 min | 10.5 hours | Grade 3, and marking ore |
| 60 | 70 min | 38 hours | Grade 4 |
| 90 | 104 min | 82 hours | Grade 5, for masterworks |
| 100 | 115 min | 100 hours | A title or look |

Levels between these also give small gains in yield. Combat strength grows gently, so a newcomer can still fight beside a veteran.

**Skill costs.** The five skills of a branch cost 1, 3, 7, 13 and 20 points. A branch costs 44 and five cost 220, so 99 points finish two with 11 over. Points stay movable. You can pin the skill you're saving for and watch it fill. The fourth and fifth skills of each branch don't exist yet, and each needs Luke's approval.

**Recipes** ask for a mark and a lowest grade, not a supplier, and some slots accept more than one mark. These ten use each of the 20 marks once, so every law is wanted twice, once in each direction. Each needs two different laws, everything runs out, and none adds strength. They're new recipes, so each needs Luke's approval. Version 8's recipes could stay as they are, using unmarked goods.

| Recipe | Needs | What it does | Lasts |
|---|---|---|---|
| Raft | light wood, sticky wood | Crosses the lake | Wears out |
| Haul sled | slippery fish (oil), flat wood | Drags a big load home | Wears out |
| Springboard | bouncy wood, immovable stone | Gets you up cliffs | Wears out |
| Padded satchel | limp wood (fibre), blunt stone | Keeps your goods when you fall | Used by a fall |
| Trail meal | quiet fish, huge food | Lets you slip past foes | Eaten |
| Quick seeds | tiny food, fast food | Grows a crop while you wait | Planted |
| Fish rattle | loud wood, pulling fish | Draws shoals to you | Wears out |
| Ridge boots | heavy stone, sharp ore | Hold you in the wind | Wears out |
| Ward post | repelling ore, tall wood | Makes a safe camp in the wild | Burns down |
| Seam lantern | ghostly ore, slow food (wax) | Opens a way into hidden caves | Burns out |

The last three need marked ore, so they wait for someone at level 30. For a first trial: the raft, the trail meal and the springboard.

**Regions.** You see each region before you can reach it, so each sits just past a place you know. Version 8's valley stays as it is, in the middle. Danger rises outward.

```text
                      THE DEEP WILD
                            |
   HIGH SHELF  ---  wood ........... windy ridge  ---  GALE RIDGE
   (cliffs)          .                   .
                     .                   .
                  fields ---- river ---- meadow
                     .          |          .
                    HOME        |      rocky hill  ---  THE HOLLOWS
                                |                       (under the hill)
                           STILLWATER
                        (where the river ends)
```

| Region | From home, on foot | Key, and when it can be made | What you see first | Its physics | What it teaches | Only found there |
|---|---|---|---|---|---|---|
| Stillwater, a great lake | 1 min | Raft, grade 1 | An island with smoke | Currents carry everything | Things move without you, so set up ahead | Reeds, pearls |
| The High Shelf | 1.5 min | Springboard, grade 2 (level 10) | Reeds of cloud above the cliff | Thin air, things drift and fall slowly | Falling, height, moving big loads down | Cloud wool |
| Gale Ridge | 2 min | Ridge boots, grade 3 (level 30) | A glint of iron across a gap | Wind sweeps light things away | Anchoring yourself and your prey | Sky iron |
| The Hollows | 2 min | Seam lantern, grade 3 (level 30) | A humming crack in the hill | Dark, and sound carries | Sound and stealth | Glowstone |
| The Deep Wild | 3 min | Ward post, grade 4 (level 60) | Tracks too large to explain | Fierce foes that act together | Fighting and holding ground together | Hides, relics |

A key's grade sets when it can first be made, so there are no separate level gates. Walking times are targets to test. After a first visit, a shortcut such as a ferry, lift or beacon saves the walk. A newcomer can gather a region's material, but marks ordinary goods only at their own grade, so high recipes still need veterans.

Each region's material improves life somewhere else, so old regions stay busy. Areas may also give looks, titles, rare creatures, faster travel, and relics that let you buy the fourth and fifth skills of a branch: you find the relic, then spend the points.

**Workshops.** Three steps at most: gather a marked material, refine it at a station, assemble it. Refining keeps the mark.

| Station | Makes | Improved by |
|---|---|---|
| Sawbench | Planks and beams | Sky iron |
| Loom | Cloth and rope | Reeds |
| Kiln | Brick, glass, metal | Glowstone |
| Drying rack | Preserved food | Cloud wool |
| Joining table | Two marks in one material | Relics |

You work a station with your own hit, so your law changes how you use it. A joined material takes the lower of its two grades, needs two different laws, and never holds more than two marks. Refining takes a few hits, and only runs while you're away once you have a wind vane. Early recipes use one station.

One chain: a grip player's limp wood becomes limp cloth at the loom, a friend adds light at the joining table, and the light, limp cloth makes a sail that takes your raft to the far islands.

**Home gifts.** Each region gives your plot something that saves time, grows new things or carries more, and never changes your power. Each is earned by doing what the region teaches, in a way any law can manage, and can be earned again, so explorers supply those who would rather trade.

| Gift | How you earn it | What it does | Wears how | Kept going with | Upgrades to |
|---|---|---|---|---|---|
| Spring stone (Stillwater) | Set a catch in the current and let it drift to you | A channel floats goods between two stations | Channels silt up | Pearls | Branching channels, then a fish pond |
| Cloud wool hoist (High Shelf) | Lower a heavy bale down the cliff unbroken | Lifts loads between levels | Rope frays | Cloud wool | Longer reach, then a second floor |
| Wind vane (Gale Ridge) | Anchor yourself and pry it loose in a storm | Runs a station while you're away | Blades bend | Sky iron | Two stations, then a whole chain |
| Glowstone (The Hollows) | Follow sound to it and leave without waking what lives there | Crops grow at night | Light dims | Glowstone shards | Dark-loving crops, then a lantern for the wild |
| Young creature (The Deep Wild) | Hold a den through a night attack | Hauls loads | Tires | Food made with hides | Guards your camp, then travels with you |

Gifts wear with use, never with time, and so does anything else that wears out, including a ward post. A vane wears only while it's turning a station. Upgrades are tradeable parts, built at a station from the region's material and a marked material from elsewhere. Visiting still gives what can't be traded: the journal page, and a look or title.

**Finding recipes.** Never tell players what to do; always show them what they're missing. Each key has one wreck, somewhere you can already reach, with a visible reason for every mark. Smaller recipes are found the same way, where they'd be useful: sled tracks and a broken runner, a torn satchel below a drop, a cold campfire.

| Key | Where you find it | What you see | What it tells you |
|---|---|---|---|
| Raft | River's end | A pale deck, lashings gone stringy and tacky | Something that floats, something that clings |
| Springboard | Foot of the cliff in the wood | A snapped plank on a half-buried block | A plank that springs, a base that won't budge |
| Ridge boots | Gap beyond the windy ridge | One boot: a stone sole with cutting cleats | Weight to hold you, an edge to bite |
| Seam lantern | Crack in the rocky hill | A lamp you can half see through, one long wax drip | Glass that passes through rock, wax that burns slowly |
| Ward post | Northern edge of the wood | A tall post, debris pushed into a ring around it | Height to be seen, a head that pushes things away |

A journal page is a silhouette once glimpsed, shows its slots as qualities once examined, names the station when you hold everything, and stays after making so it can be pinned again. One page can be pinned. Tapping a slot shows how you last got that material, and a mark you can't make points to the exchange or the town board. Pages are grouped by what the thing does, only discovered ones show beside a few silhouettes, and each mark has one icon and colour everywhere.

In playtests, ask "what are you working towards?" without helping. If someone can't say, a clue is missing.

**Demand.** Meals, expedition supplies and worn-out gear get used up. High recipes still need some grade 1 marks, so newcomers have customers. Crafted gear may change where you can go and what you can gather, but never strength.

**Trading with players.** A swap chest in town, where an offer can be taken while you're away.

**The exchange.** In a small group it sells only as high as a key asks: grade 2 for the springboard, 3 for the boots and lantern, 4 for the ward post. Each grade costs more steeply, and the higher grades are switched off once there are enough players. It always loses, so going round in circles never pays. Wood buys only wood, and fish only fish. The rate is fixed, and set by timing how long gathering takes: perhaps ten times as long to buy a mark as to make it.

**Smallest test.** A few marks, three recipes, a swap chest, and friends with different laws. See whether they ask each other for things.

**What version 8 needs reworked.** From a quick pass over its code.

| Feature | Today | What it needs |
|---|---|---|
| Inventory | A plain count of five goods | Each stack records mark, grade and sometimes a second mark: 500 single-mark kinds before joined or region materials. Sorting, filtering by mark, and a view of what fits the pinned recipe |
| Gathering | Pieces carry only a kind and a count, and some goods go straight into the pack | Read the law's strength as something breaks and carry it with the goods. Changes wear off, so timing matters |
| Home storage | One pool shared by everyone | Private storage for each player, or nothing is worth trading |
| Guide and "Next" line | Gives direct instructions | Keep the control tips, and replace the goals with wrecks and journal pages |
| Crafting | 20 recipes from one panel | Stations, refining, wear, and recipes hidden until found |
| Levelling | 10 levels | 100, with new costs. Existing saves need converting or clearing |
| Skills | 16 skills costing 1 or 2 points | New costs, then the fourth and fifth tiers |
| Journal and map | 15 finds and a fixed map | Recipe pages, five regions and shortcuts |
| Saving and joining | A character is claimed by name, on trust | Something safer, once players own tradeable goods |
| Power overview | Shows the hit, dash and two ways of changing things | Say which two marks the power makes |
| World view | Shows changes on things | Show a thing's mark and grade before it breaks |

New, with nothing to build on: the swap chest, town board, exchange, plots and home gifts. Combat, the hit and the dash can stay as they are.

Start with marks on gathered goods, then the inventory to hold them. With three recipes and a swap chest, that's the smallest test.

**Implementation plan.** Large steps in order. Each ends in something Luke can play before the next begins.

Token estimates are rough and could easily be half or double. They're scaled from 23 December 2026, when version 8 was built and polished: about 1.5 million output, 9 million fresh input and 205 million cached input tokens, mostly on Opus 5.6 across many parallel sessions, for about 13,000 lines with tests. Fewer parallel sessions should cost less.

| Step | What it delivers | Output | Fresh input | Cached input |
|---|---|---|---|---|
| 0. Groundwork | Test that every bend makes both marks, and settle whether region materials can be marked | 30–80k | 0.2–0.5M | 4–10M |
| 1. Smallest test | Marks on goods, a basic marked inventory, private storage, three recipes, a swap chest and a simple exchange | 200–350k | 1.2–2M | 25–45M |
| 2. Inventory | Full inventory, private storage, marks and grades visible in the world, polish for the inventory and crafting, and crafted items held in the inventory | 200–350k | 1.2–2M | 25–45M |
| 3. Levels | Levels to 100, grades, new skill costs | 100–200k | 0.6–1.2M | 13–26M |
| 4. Workshops | Stations, refining, joined marks, wear | 250–400k | 1.5–2.4M | 33–52M |
| 5. Discovery | Wrecks and journal pages in place of instructions | 200–300k | 1.2–1.8M | 26–39M |
| 6. Trading | The full exchange (higher grades) and town board | 100–200k | 0.6–1.2M | 13–26M |
| 7. First region | Stillwater, with its key, physics and materials, and what later regions reuse | 300–500k | 1.8–3M | 39–65M |
| 8. Plots and gifts | Personal plots and the first home gift | 250–450k | 1.5–2.7M | 33–59M |
| 9. Four more regions | The other regions, keys and gifts, one at a time | 800k–1.4M | 5–8M | 100–180M |
| 10. New skills | The fourth and fifth skill of each branch, once approved | 200–350k | 1.2–2M | 26–45M |
| 11. Online server | Accounts, an always-on world, many players | 500k–1M | 3–6M | 65–130M |
| **Total** | | **3.1–5.6M** | **19–33M** | **400–720M** |

Steps 0 and 1 are the ones to commit to: friends playing step 1 will show whether the rest is worth building. Step 11 is the least certain. Check actual usage after step 1 and rescale the others.

### Open

- How many growth points each level costs, to match the times above.
- Whether saving up for the dearest skills takes too long.
- Whether these recipes are all worth wanting, or some players draw a poor power.
- Ghostly marks. A scripted test on 28 December 2026 (trees and boulders, plain versions of the 10 bends, rush only) found all bends reach both marks except Steal, and Steal does with the new dash. A fully ghostly thing can't be hit today; the decision above to let harvest blows land fixes that. Forks, other movements, crops and fish weren't tested.
- How bends change the way a player marks.
- The padded satchel could make falling a fast way home for a newcomer with gifted keys. Claude suggests it saves only about a quarter of your load, and is used up.
- How plots work when players join constantly. A plot you enter through your own gate would avoid running out of land.
- Whether the price alone paces regions in a small group, since the exchange lets marked ore be bought before anyone reaches level 30.
- What unlocks between levels 30 and 60, and 60 and 90, which are long quiet stretches.
- Whether everyone still builds the town together, as the earlier list says, or it's simply there.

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
- (Replaced on 23 December 2026 by the open world.) The loop: players share a town and go on short trips from it, then come home stronger. What brings them back is their power growing.
- (Replaced on 23 December 2026: growth happens all the time.) Growth happens during fights, so players see it. Every foe that falls fills the same amount for everyone on the trip. Choices and reading wait until the fight ends.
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
