const BUDGET = { max: 10, min: 9 };

const PROPERTIES = [
  {
    id: "heat", noun: "heat", price: 1, words: ["Ember", "Cinder", "Ashen"], flip: "burning becomes freezing",
    rule: "Too much heat burns and melts. Too little freezes.",
    terrain: [
      { place: "water", name: "Scalding Tide", text: "Used on water, it throws up steam that blinds everyone inside." },
      { place: "tall grass", name: "Grassfire", text: "Used on grass, it starts a fire that runs with the wind." },
      { place: "sand", name: "Glass Road", text: "Used on sand, it leaves smooth glass that foes slip on." },
    ],
  },
  {
    id: "weight", noun: "weight", price: 1, words: ["Stone", "Leaden", "Mountain"], flip: "heavy becomes weightless",
    rule: "Too much weight sinks and breaks floors. Too little floats away.",
    terrain: [
      { place: "water", name: "Sinking Oath", text: "Used on water, it drags everything afloat to the bottom." },
      { place: "a cliff edge", name: "Broken Ledge", text: "Used near a ledge, it snaps the edge off with everyone on it." },
      { place: "ice", name: "Thin Ice", text: "Used on ice, it cracks the whole sheet." },
    ],
  },
  {
    id: "charge", noun: "charge", price: 2, words: ["Storm", "Thunder", "Skyborn"], flip: "charged becomes grounded",
    rule: "Charge jumps to whatever has less of it, and stuns on the way.",
    terrain: [
      { place: "water", name: "Lightning Shallows", text: "Used on water, it reaches everything touching the same pool." },
      { place: "bronze", name: "Singing Bronze", text: "Used near bronze, it turns every weapon and shield into a conductor." },
      { place: "a high place", name: "Called Down", text: "Used on high ground, it calls a lightning strike." },
    ],
  },
  {
    id: "speed", noun: "speed", price: 2, words: ["Wind", "Galloping", "Winged"], flip: "swift becomes slow",
    rule: "Speed turns into damage on impact, for whoever is moving.",
    terrain: [
      { place: "a slope", name: "Avalanche Step", text: "Used on a slope, it keeps building until something stops it." },
      { place: "mud", name: "Mire Runner", text: "Used on mud, it pulls the slowness out of the ground and into foes." },
      { place: "open wind", name: "Stolen Gale", text: "Used in open wind, it bends arrows back the way they came." },
    ],
  },
  {
    id: "size", noun: "size", price: 2, words: ["Titan", "Giant", "Towering"], flip: "huge becomes tiny",
    rule: "The large hit hard and are easy to hit. The small slip through gaps.",
    terrain: [
      { place: "a forest", name: "Waking Grove", text: "Used among trees, it grows them into a wall." },
      { place: "rubble", name: "Pebble to Boulder", text: "Used on rubble, it swells the stones until they burst outward." },
      { place: "a doorway", name: "The Tight Gate", text: "Used in a doorway, it shuts the way to anything larger than you." },
    ],
  },
  {
    id: "shade", noun: "shadow", price: 1, words: ["Dusk", "Veiled", "Moonless"], flip: "hidden becomes shining",
    rule: "The deep in shadow go unseen. The brightly lit draw every eye.",
    terrain: [
      { place: "firelight", name: "Long Shadows", text: "Used by firelight, it lets every shadow strike in its owner's place." },
      { place: "still water", name: "Black Mirror", text: "Used on still water, it opens a way between two pools." },
      { place: "a cave", name: "Swallowed Lamp", text: "Used underground, it puts out every light but yours." },
    ],
  },
];

const TRIGGERS = [
  { id: "press", label: "You call on it", text: "When you call on it", figure: "Open Hand", omen: "At Your Word", price: 4, play: "choose your moment" },
  { id: "blow", text: "When you land a blow", figure: "Red Hand", omen: "Blood Price", price: 3, play: "stay in the thick of it", culprit: { name: "the foe you hit", poss: "the foe's", has: "they hold" } },
  { id: "dash", text: "When you dash", figure: "Running Hare", omen: "Hare's Leap", price: 3, play: "never stop moving" },
  { id: "struck", text: "When you are struck", figure: "Wounded King", omen: "The Struck Bell", price: 2, play: "invite attacks", culprit: { name: "the attacker", poss: "the attacker's", has: "they hold" } },
  { id: "ally", text: "When an ally is hurt", figure: "Shield-Bearer", omen: "Oath of Shields", price: 2, play: "shadow your friends", culprit: { name: "whoever hurt them", poss: "the culprit's", has: "they hold" } },
  { id: "still", text: "When you stand still for two seconds", figure: "Marble Saint", omen: "The Long Breath", price: 1, play: "pick your ground and hold it" },
  { id: "fall", text: "When a foe falls near you", figure: "Carrion Crow", omen: "Crow's Share", price: 1, play: "finish the weak first" },
  { id: "water", text: "When you step into water", figure: "Drowned Bell", omen: "River's Due", price: 1, play: "fight along the shoreline" },
  { id: "path", text: "When you cross your own path", figure: "Coiled Serpent", omen: "Tail and Tooth", price: 1, play: "run loops around the fight" },
  { id: "low", text: "When you drop below half health", figure: "Last Candle", omen: "Guttering Flame", price: 1, play: "live dangerously" },
];

const TARGETS = [
  { id: "culprit", label: "Whoever set it off", price: 1 },
  { id: "near", label: "Nearest foe", name: "the nearest foe", poss: "the nearest foe's", has: "they hold", price: 2 },
  { id: "far", label: "Farthest foe", name: "the farthest foe in sight", poss: "the farthest foe's", has: "they hold", price: 2 },
  { id: "ring", label: "Every foe around you", name: "every foe around you", poss: "every nearby foe's", has: "they hold", price: 3 },
  { id: "friend", label: "Nearest ally", name: "your nearest ally", poss: "your nearest ally's", has: "they hold", price: 1 },
  { id: "self", label: "Yourself", name: "yourself", poss: "your own", has: "you hold", price: 1 },
  { id: "ground", label: "The ground beneath you", name: "the ground beneath you", poss: "the ground's", has: "it holds", price: 1 },
  { id: "thing", label: "Nearest tree or boulder", name: "the nearest tree or boulder", poss: "the nearest tree or boulder's", has: "it holds", price: 1 },
];

const VERBS = [
  {
    id: "trade", label: "Trade", noun: "Barter", price: 4, targets: ["culprit", "near", "far", "friend", "thing"],
    say: (p, t) => `trade your ${p} for ${t.poss}`,
    play: (p) => `make your worst ${p} someone else's problem`,
    playWith: { friend: (p) => `pass ${p} to whichever friend needs it` },
    wide: (p) => `The trade also swaps your places on the field.`,
    limit: { name: "The Unpaid Debt", text: (p) => `They get your ${p}, and you keep it too.` },
  },
  {
    id: "hoard", label: "Hoard", noun: "Hoard", price: 3, targets: ["culprit", "near", "ring", "friend", "ground", "thing"],
    say: (p, t) => `draw the ${p} out of ${t.name} and hoard it, then let it all go with your next blow`,
    play: (p) => `save up ${p} for one enormous hit`,
    wide: (p) => `Your hoard can be thrown as a spear instead of spent on a blow.`,
    limit: { name: "The Dragon's Bed", text: (p) => `Spending the hoard no longer empties it. Only being struck does.` },
  },
  {
    id: "bind", label: "Bind", noun: "Tether", price: 3, targets: ["culprit", "near", "far", "ring", "friend"],
    say: (p, t) => `bind yourself to ${t.name} for six seconds, so any change in ${p} lands on both of you`,
    play: (p) => `hurt yourself cleverly to hurt them more`,
    playWith: { friend: (p) => `share every danger with a friend` },
    wide: (p) => `The bond spreads to anyone who touches it.`,
    limit: { name: "The Red Thread", text: (p) => `The bond never breaks until one of you falls.` },
  },
  {
    id: "hurl", label: "Hurl", noun: "Cast", price: 3, targets: ["culprit", "near", "ring", "friend", "self", "thing"],
    say: (p, t) => `hurl ${t.name} away, farther the more ${p} ${t.has}`,
    play: (p) => `turn the whole arena into a catapult`,
    wide: (p) => `Whatever is thrown carries its ${p} into everything it hits.`,
    limit: { name: "Past the Horizon", text: (p) => `What you throw comes back from the opposite side, just as fast.` },
  },
  {
    id: "drag", label: "Drag", noun: "Hook", price: 3, targets: ["culprit", "near", "far", "ring", "friend", "thing"],
    say: (p, t) => `drag ${t.name} to you, harder the less ${p} ${t.has}`,
    play: (p) => `decide who stands where`,
    wide: (p) => `Anyone in the way is dragged along too.`,
    limit: { name: "The World Anchor", text: (p) => `You may drag the ground instead, and everything standing on it.` },
  },
  {
    id: "mirror", label: "Mirror", noun: "Likeness", price: 2, targets: ["culprit", "near", "far", "friend", "thing"],
    say: (p, t) => `take on ${t.poss} exact ${p} for eight seconds`,
    play: (p) => `borrow strength from whatever stands nearby`,
    wide: (p) => `You also take on their outline, and foes mistake you for them.`,
    limit: { name: "The Second Self", text: (p) => `The likeness steps out of you and fights at your side.` },
  },
  {
    id: "bury", label: "Bury", noun: "Seed", price: 3, targets: ["culprit", "near", "far", "ring", "friend", "ground", "thing"],
    say: (p, t) => `bury a seed of ${p} in ${t.name}, which bursts three seconds later`,
    play: (p) => `plan three seconds ahead of everyone else`,
    wide: (p) => `Each burst plants two smaller seeds.`,
    limit: { name: "The Patient Harvest", text: (p) => `Seeds wait until you call them, and grow the whole time.` },
  },
  {
    id: "leap", label: "Leap", noun: "Contagion", price: 4, targets: ["culprit", "near", "far", "friend", "self", "ground", "thing"],
    say: (p, t) => `make ${p} leap from ${t.name} to everything within four paces`,
    play: (p) => `turn a tight crowd against itself`,
    playWith: { friend: (p) => `use a friend as the spark`, self: (p) => `dive into the tightest crowd you can find` },
    wide: (p) => `It leaps once more from everything it reaches.`,
    limit: { name: "The Endless Rumour", text: (p) => `It keeps leaping for as long as there is anyone new to reach.` },
  },
  {
    id: "raise", label: "Raise", noun: "Pillar", price: 4, targets: ["culprit", "near", "far", "friend", "ground"],
    say: (p, t) => `raise a standing stone ${t.id === "ground" ? "at your feet" : `beside ${t.name}`} that pours out ${p}`,
    play: (p) => `build the battlefield you want`,
    wide: (p) => `Two stones in sight of each other form a wall of ${p}.`,
    limit: { name: "The Walking Temple", text: (p) => `Your stones uproot themselves and follow you.` },
  },
  {
    id: "reverse", label: "Reverse", noun: "Turning", price: 3, targets: ["culprit", "near", "ring", "friend", "self", "ground", "thing"],
    say: (p, t, flip) => `turn ${t.poss} ${p} upside down, so ${flip}`,
    play: (p) => `let foes build up strength, then flip it`,
    playWith: {
      friend: (p) => `turn a friend's worst moment into their best`,
      self: (p) => `turn your worst moment into your best`,
      ground: (p) => `flip the footing under every fight`,
    },
    wide: (p) => `Their next attack is reversed as well, and heals whoever it hits.`,
    limit: { name: "The Hourglass Broken", text: (p) => `You may reverse the last three seconds of their movement instead.` },
  },
  {
    id: "seal", label: "Seal", noun: "Seal", price: 2, targets: ["culprit", "near", "far", "ring", "friend", "self", "ground"],
    say: (p, t) => `seal ${t.poss} ${p} for five seconds, so nothing can change it`,
    play: (p) => `freeze the one thing the fight depends on`,
    wide: (p) => `Everything the seal held back lands at once when it ends.`,
    limit: { name: "The Locked Name", text: (p) => `Whatever you seal cannot be harmed, or do harm, until you allow it.` },
  },
  {
    id: "trail", label: "Trail", noun: "Wake", price: 2, targets: ["culprit", "near", "far", "ring", "friend", "self"],
    say: (p, t) => `${t.id === "self" ? "leave" : `make ${t.name} leave`} a trail of ${p} on the ground for six seconds`,
    play: (p) => `draw on the battlefield with other people's feet`,
    playWith: { self: (p) => `draw on the battlefield as you run` },
    wide: (p) => `Closing a loop with the trail fills everything inside it.`,
    limit: { name: "The Written Road", text: (p) => `Trails never fade, and you can move along them in an instant.` },
  },
];

const TWISTS = [
  { id: "rest", label: "Grows with patience", text: "It grows stronger every second it goes unused.", price: 1 },
  { id: "crowd", label: "Fed by a crowd", text: "Every foe in sight makes it stronger.", price: 2 },
  { id: "alone", label: "Only when alone", text: "It works only while no ally is near.", price: -2 },
  { id: "third", label: "Every third time", text: "Every third use is three times as strong.", price: 2 },
  { id: "streak", label: "Builds a streak", text: "Each use within five seconds of the last is stronger again.", price: 3 },
  { id: "dark", label: "Stronger in darkness", text: "It is twice as strong in darkness and half as strong in daylight.", price: 0 },
  { id: "high", label: "Stronger from above", text: "It is twice as strong from higher ground.", price: 1 },
  { id: "bare", label: "Only when unshielded", text: "It works only while your shield is lowered.", price: -1 },
];

const DRAWBACKS = [
  { id: "slow", label: "Heavy feet", text: () => "You move at half speed for three seconds afterwards.", price: -3, gift: "Fleet Penance", turned: () => "You move at double speed for three seconds afterwards." },
  { id: "blood", label: "Paid in blood", text: () => "Each use costs a tenth of your health.", price: -3, gift: "The Cup Refilled", turned: () => "Each use restores a tenth of your health." },
  { id: "nodash", label: "No escape", text: () => "You cannot dash for four seconds afterwards.", price: -2, gift: "Through the Wall", turned: () => "Your next dash passes through walls." },
  { id: "brand", label: "Marked", text: () => "Every foe in sight turns on you.", price: -2, gift: "Forgotten Face", turned: () => "Every foe in sight loses track of you for a moment." },
  { id: "spill", label: "It spills", text: (p) => `Some of the ${p} always spills onto you.`, price: -2, gift: "Gathered Armour", turned: (p) => `Spilled ${p} hardens into armour around you.` },
  { id: "kin", label: "Paid by a friend", text: () => "Your nearest ally loses a little health.", price: -3, gift: "Shared Feast", turned: () => "Your nearest ally regains a little health." },
  { id: "disarm", label: "Empty hand", text: () => "Your weapon flies from your hand.", price: -3, gift: "Homing Bronze", turned: () => "Your weapon flies out, strikes everything near you and returns." },
  { id: "blind", label: "Narrow sight", text: () => "You see only six paces around you for five seconds.", price: -2, gift: "Oracle's Eye", turned: () => "You see every foe through walls for five seconds." },
  { id: "root", label: "Rooted", text: () => "Your feet are rooted for one second.", price: -2, gift: "Deep Roots", turned: () => "Nothing can move or knock you down for one second." },
  { id: "debt", label: "Doom owed", text: () => "The next blow you take hits twice as hard.", price: -4, gift: "Doom Forgiven", turned: () => "The next blow you take heals you." },
];

const LAWS = [
  { id: "lasting", ownProperty: true, figure: "Undying", price: 3, text: (p) => `The ${p} you give to others never fades by itself.`, crown: { name: "Eternal Brand", text: (p) => `Foes you have marked with ${p} still carry it when they return from death.` } },
  { id: "feast", figure: "Feaster", price: 3, text: (p) => `Too much ${p} heals you instead of harming you.`, crown: { name: "Bottomless Table", text: (p) => `Healing beyond full health becomes ${p} you can use.` } },
  { id: "endless", ownProperty: true, figure: "Bottomless", price: 2, text: (p) => `There is no limit to the ${p} you can carry.`, crown: { name: "Vessel of the Gods", text: (p) => `The more ${p} you carry, the more often your power wakes.` } },
  { id: "walls", ownProperty: true, figure: "Doorless", price: 3, text: (p) => `Walls do not stop your ${p}.`, crown: { name: "No Door, No Wall", text: (p) => `When your ${p} passes through a wall, you may follow it.` } },
  { id: "hidden", ownProperty: true, figure: "Nameless", price: 2, text: (p) => `Foes never know that the ${p} they feel came from you.`, crown: { name: "False Witness", text: (p) => `They blame each other for your ${p}, and attack accordingly.` } },
  { id: "relic", figure: "Gravekeeper", price: 2, text: (p) => `Whatever you defeat keeps its ${p}, and you can pick it up and throw it.`, crown: { name: "Procession of the Dead", text: (p) => `The fallen rise and carry their ${p} to your foes.` } },
  { id: "kinship", ownProperty: true, figure: "Many-Hearted", price: 3, text: (p) => `Allies beside you count as you for anything involving ${p}.`, crown: { name: "One Body", text: (p) => `You and nearby allies pool your ${p} and may draw on all of it.` } },
  { id: "soil", ownProperty: true, figure: "Earthbound", price: 2, text: (p) => `The ground you stand on slowly takes on your ${p}.`, crown: { name: "Holy Ground", text: (p) => `Ground that has taken your ${p} fights for you while you are away.` } },
  { id: "immovable", figure: "Unmoved", price: 2, text: (p) => `Nobody but you can change your ${p}.`, crown: { name: "The Fixed Star", text: (p) => `Anyone who tries to change your ${p} suffers the change instead.` } },
  { id: "backward", figure: "Contrary", price: 3, text: (p) => `Near you, ${p} flows from those with little to those with much.`, crown: { name: "River Uphill", text: (p) => `You choose who all that ${p} flows to.` } },
  { id: "late", figure: "Belated", price: 4, text: (p) => `Any ${p} that would harm you arrives five seconds late.`, crown: { name: "Never the Hour", text: (p) => `You may pass that late ${p} to anyone you touch first.` } },
  { id: "phoenix", ownProperty: true, figure: "Twice-Born", price: 4, text: (p) => `When you die, all your ${p} bursts out. If it kills, you rise again.`, crown: { name: "Pyre and Cradle", text: (p) => `You may burst on purpose, and rise wherever a foe fell.` } },
];

const CLASHES = [
  { trigger: "dash", drawback: "nodash" },
  { trigger: "still", drawback: "slow" },
  { trigger: "still", drawback: "root" },
  { trigger: "ally", twist: "alone" },
  { target: "friend", twist: "alone" },
  { twist: "alone", drawback: "kin" },
  { verb: "hoard", drawback: "disarm" },
  { trigger: "struck", twist: "bare" },
  { law: "walls", property: "size" },
  { law: "walls", property: "speed" },
];
