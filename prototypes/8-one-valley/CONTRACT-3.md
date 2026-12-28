# Contract, part three: polishing the UI

Luke asked for this on 23 December 2026: another pass over all the UI, especially crafting. It is about how things look, read and respond. **No new recipes, costs, skills, laws, parts or rules**, and no change to what anything does in the world.

Several sessions share this folder at once and nothing is committed, so there is no undo. Edit only your own files, make small edits, and never use git to restore, stash, commit or switch. If you need a change in someone else's file, put it in your final report.

| Session | Owns |
|---|---|
| craft | `craft-panel.js`, `craft-panel.css` |
| screen | `index.html`, `friends.html`, `screen.js`, `page.js`, `page.css`, `friends.js`, `panel.js`, `panel.css` |
| guide | `guide.js`, `guide.css`, `guide.test.js` |
| world | `draw-made.js`, `draw-effects.js`, `draw.js` |

`icons.js`, `bundle.js` and the documents belong to the main session.

## Shared look

- Use the colours, `--font`, `--round` and `--lift` set in `:root` in `page.css`. Panels use the same font as the rest of the game. The screen session may restyle with these but must not rename or remove them.
- `iconFor(item, size)` in `icons.js` returns an svg for `wood`, `food`, `fish`, `stone` and `ore`. Use it wherever goods are counted, with the word kept for screen readers.
- Flat shapes, one lighter patch, no texture. Magenta means high, blue low and red danger; never use them as decoration.
- Pictures and numbers before sentences. Say each thing once.
- Text is at least 13px with 4.5:1 contrast, and touch targets are at least 44px. Colour is never the only signal. Keyboard and visible focus work everywhere. Respect `prefers-reduced-motion`.

## Kept as they are

- `CRAFTPANEL.mount(element, world, act)` and `refresh()`, `PANEL.mount(element, world)` and `refresh()`, `GUIDE.mount`, `refresh(input)` and `isOpen`, the `craftclose` event, and the ids in `index.html`.
- `friends.html` uses the same panels, and there `act` returns nothing until the server answers.

## Checking

- Build your own page with `node bundle.js check-<session>.html`, open it in the built-in browser, and delete it when done. Don't write `one-valley.html`.
- Look at 1280x800, 768x1024 and 375x812, reload after switching size, and put the size back afterwards.
- Other sessions may be mid-edit. If something outside your files breaks, wait a minute and rebuild before looking into it.
- Run `./test.sh` before finishing. The speed test can fail when the computer is busy.
