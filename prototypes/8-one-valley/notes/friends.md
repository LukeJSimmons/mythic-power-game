# Friends: notes for Luke

## What changed

**1. The valley's save is much harder to lose.**
- Before, a damaged save meant everyone started again in a new valley, though the bad file was kept. Now the newest good backup opens instead, the bad file is still kept, and the window says so.
- There are now three rolling backups, one every 20 minutes.
- If a save can't be written (I tried a truly full disk), the last good one stays, the window says why, and every player sees a red notice until it works again.
- A save written by this morning's code loads whole: six players, their goods, skills and looks.
- Health and meals now come back too. Leaving used to heal you.

**2. Bad connections sort themselves out.** I refreshed, closed and reopened the server, killed it outright mid-game, and opened the same player twice. Players go back in by themselves, and the page says what is happening in plain words. Your journal and first lessons no longer start over when you do. If the page itself breaks, it offers a Reload button.

**3. If your browser forgets you, you can get your character back.** This happens when the Mac's address changes, or on a new phone. Type your old name and it asks "Is that you?" Before, you silently became someone new. Two people with one name become "Ann" and "Ann 2".

**4. You can help a fallen friend up.** Before, a fallen player went home at once, so reviving never worked. Now, if a friend is near, they wait 12 seconds with a ring to stand in, a countdown, and a line of help. Dash goes home at once. Alone, nothing changes.

**5. Friends move smoothly.** This is how often a walking friend froze on screen, and how fast they seemed to go (the true speed is 225):

| Wi-Fi | Frozen before | Frozen now | Speed before | Speed now |
|---|---|---|---|---|
| Good (10 ms) | 0% | 0% | steady | steady |
| Usual (40 ms) | 5 to 9% | 1 to 4% | 0 to 280 | 160 to 258 |
| Poor (120 ms) | 18 to 19% | 3 to 4% | 0 to 490 | 160 to 258 |

Your own hero was already good: corrections are mostly under 9 pixels, 28 at worst.

**6. Far less is sent.** Six players fighting in the thickest wood took about 460 KB a second each, with peaks near 750. Now it is about 100, with peaks near 160.

The Spread bend was also taking 43% of the server's work there, enough to slow the game for everyone. `bends` put in the fix I sent: a step went from 13 to 16 ms down to 3 to 4, out of the 16.7 it has. The Mac was quieter for the second measure, so part of that is luck; side by side, the fix alone took it to 6 to 8.

**7. Friends are easier to find.** An arrow in their cloak's colour points to anyone off screen, and the map shows everyone. You also stand still while reading it, instead of walking on. All six cloaks now differ, with the colour `look` added. Before, someone just past the edge had neither a name nor an arrow. Short notices say who came, left, fell, or brought goods home.

**8. Friends see every bend.** Some signs that `look` drew were never sent, such as stolen things, marks about to go off, and the Echo outline. They are now.

**9. Hand on works between friends.** If a friend broke something you had turned, nothing was handed on. Together already worked: it turned things further in 26 of 29 random pairs of powers.

**10. `play.command` explains itself.** It finds Node in the usual places, and says what to do if Node is missing or too old, the port is taken, the game is already open, or a friend can't connect.

**11. The server is stricter.** Junk, floods, oversized, repeated and late messages do nothing. It answers only devices on your own network, and only gives out the game's own files.

### Long runs

- Six fake players through real connections for 4 minutes, with 59 dropouts and 342 bursts of junk: all six in at the end, powers kept, no errors. Replies took 5 ms for 95% of messages, 25 ms at worst.
- Three shorter runs with the server killed halfway: everyone got back in by themselves.
- Memory settles near 200 MB. After 1,830 joins and leaves it had grown by about 2 MB, so there is no leak that matters.
- Six fake players in the game itself, seven runs of about 1 to 2 game minutes: no errors, nothing lost or doubled, and browsers agreed with the server.

## For Luke

- **Claiming a character is on trust.** Anyone on your Wi-Fi can type a friend's name while they're away and say "that's me". I chose this over passwords.
- **A fallen player waits 12 seconds for a friend.** The plan says falling sends you home. I kept that for anyone alone or far from friends.
- **Eight players at most.** It was 12, but six already push the server hard.
- **Notices about goods at home** name who brought or used them. Say if that feels like telling tales.

## Still wrong or not checked

- **A whole evening is not tested.** My longest unbroken run was 4 minutes, because the Mac was shared. Nothing grew worryingly, but an hour is a guess.
- **No real phones or real Wi-Fi.** I played it in two browser tabs and at phone size on one Mac. The delays were simulated.
- **A hero sometimes ends up just inside a cliff.** Pushing along a cliff with Charge or Reel did it briefly in 2 of 25 tries each, and Leap can land on one. In 207 tries nobody was stuck for good. It lives in the movement and valley files, not mine.
