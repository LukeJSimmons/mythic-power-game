# Screens: first steps, controls, menus and saves

## 1. What changed

### Lost saves, fixed first

- **Opening a `?power=` link overwrote the player's own valley.** It no longer saves anything, and says so.
- **A damaged save was silently replaced by a new game.** Now a card says "I couldn't open your valley". It offers Try again, Copy it for Luke, or Put it aside and start a new valley. Nothing is overwritten until the player picks.
- **Two tabs overwrote each other.** The older tab now stops saving and offers "Play here instead".
- **If the browser can't save**, the player is told at once.

### The first two minutes

Ten powers, played by a script for 80 game seconds each, before and after. I then played one awkward power (steal, halo, kick) in the browser.

| | Before | After |
|---|---|---|
| Told what my power does | Only by opening a panel | A card before the first step |
| Told about the dash | Never (0 dashes) | After about 10 seconds (3 or 4 dashes) |
| First tree felled | 5 to 8 seconds | About the same |
| Sent to the ridge at level 1 | Yes, after 20 to 25 seconds | No, not before level 5 |
| Something to do next | Long blank stretches | Always, in the pause menu and at the top of the journal |

### Every confusion I found

| Confusion | What I did |
|---|---|
| Nobody introduced my power | "This is my power" card: the hit, the dash, what goes off by itself, and the two ways it turns things. It can be opened again from the menu. |
| The dash was never explained | A tip with this power's own dash words, gone once used |
| Halo and similar shapes miss a tree right beside me | The first tip says to stand a few steps back |
| Told to climb the deadly ridge at level 1 | Ridge, archers and brutes wait for level 5; hounds and ore for level 3 |
| No idea what goods are for | Tips in order: pick up, carry home, make a workbench, then saving for the next thing |
| Tips ran out and left nothing | A "Next" line with a direction to walk |
| The growth bar gave no numbers | "61 of 400", with a small "+3" as I earn |
| No idea what earns growth | "What makes my power grow", in the power panel, with pictures and amounts |
| "Spend it when you're next home" was wrong when alone | Now says where to spend it, and the panel opens at the skill tree |
| Nowhere to pause, mute or see the controls | Pause menu (Esc, the pause button, or Menu on a gamepad) |
| Testing tools in players' way | Hidden. **Luke: add `?testing` to the address, or press Shift+T with the menu open.** |
| No way to start again safely | Start again asks first, and "Bring back my last valley" undoes it |
| An error bar covered the page and never left | A small notice that can be closed, with Copy notes and Reload |

### Controls

- **Quick presses were thrown away on fast screens.** A dash was lost if the screen drew a frame between two game steps: a third of them at 90 frames a second, half at 120. (The `bends` session found and measured this.) Now none are lost at 60, 90, 120 or 144.
- **Gamepad** opens every panel, moves around inside them and turns between them with LB and RB. Before, it could only close them. Closing with B no longer also hits.
- **Keyboard layouts:** tips show the letter really on the key, and the shortcuts work on non-Latin layouts.
- **Mac:** Ctrl-click dashes like a right-click. Keys no longer stick after Cmd.
- Holding E keeps hitting.
- **Picking up things I made** has its own button, shown only when one is in reach: F, B on a gamepad, or a tap. Before, it was hidden inside the Make panel.
- Playing alone, the game pauses when the window loses focus. Turning a phone lets go of every button.

### Asked for by other sessions

- The map shows lanterns, and friends too far away to see.
- New solo players are no longer dealt the Ally reaction, which can never go off alone. Saved powers keep it, and friends can still get it.

### Copy notes for Luke

In the menu. It copies the player's words, power, level, skills, time played, place, goods, device, whether saving works, and errors. The player can read it first. Nothing is sent anywhere.

### Checked

- 15 new tests and 3 updated in `guide.test.js`.
- Sizes 1280x800, 768x1024, 375x812, 812x375, 320x568, 640x400 and 2560x1440. Notices used to cover Hit and Dash on phones; they now sit at the top.
- A check of the screen and four main panels at 1280x800 found all text at least 13px and 4.5:1, all buttons at least 44px and named. One was 43px and is fixed.
- `index.html` opens straight from disk. The single file from `bundle.js` runs and makes no network requests. The friends page shows the card and menu too.

## 2. For Luke

Choices you may want to overrule:

- The power card stops a new player before their first step. I think meeting the power is worth it.
- The game pauses itself when you click another window, but only when alone.
- The ridge is not suggested until level 5. Nothing stops anyone going.
- "What makes my power grow" shows exact amounts. You may prefer players to discover them.
- Start again keeps only the last valley, not every one.

Ideas needing your yes:

- Let a new player choose between two or three random powers.
- A few trees near the start laid out to suit any shape, so the first hit always lands well.

## 3. Still wrong or not checked

- **No real person has tried it.** The two-minute goal is judged from scripts and my own play.
- I played only one power live from the first step. The other nine were scripted.
- The gamepad was simulated, and phones were a browser made small. No real gamepad, phone or trackpad was used.
- Only Chrome's engine was used. Safari and Firefox are not checked, and there the key labels start as English letters until the player presses each key.
- Screen-reader names are set, but I did not listen with one. Reduced motion is in the styles but was not watched.
- A log knocked home while I'm away puts its wood in my pack, not at home, just as the journal says "Brought a log home". That is in `things.js`, so I left it.
- The pick up button and the far-off friends were not tried in a game with friends.
- On the smallest phones a notice covers the level card until it's closed.
- **Last full run: all 230 tests passed.** Other sessions were still editing, so run them again once everyone is done.
