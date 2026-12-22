# Polish

## How friends join

1. Double-click `play.command`. The game opens in your browser. If your Mac asks about incoming connections, choose Allow.
2. Type your name and press Play. The address and a QR code show in the corner, and again under Pause, Invite friends.
3. Friends on the same Wi-Fi scan the code or type the address, then their name.

## Keep or cut

- **QR code and address:** drawn in code, with the Wi-Fi address picked out from the others.
- **Your seat is kept:** refresh, lose the Wi-Fi or let your phone sleep, and you return to the same hero.
- **Away players:** after 4 seconds away, a hero is lifted out so friends aren't held up. The seat is kept for 15 minutes.
- **The fight waits:** if nobody is awake, the world stands still.
- **Full game:** a seventh person is told, and gets in when a seat opens.
- **Same page open twice:** the newer one plays, and the older one offers Play here.
- **Starting the game twice:** opens the running game instead of failing.
- **Sturdy server:** one error doesn't end the evening. If a fight stays stuck, everyone goes home with what they earned.
- **Your hero moves at once:** the page predicts your walking and eases out any difference.
- **Coach lines:** short hints in the fight that go away once you've done the thing.
- **Small panels:** home, pause and invite sit over the world.
- **Pause and settings:** sound, music, mute, rumble and a calmer picture.
- **Sound:** hits, crashes, dashes, each law going up and down, warnings, level up, falling and getting up.
- **Music:** quiet, and it rises in a fight.
- **Feel:** camera kick, short freezes on big hits, and rumble.
- **Touch:** a stick on the left, Hit that you drag to aim, a Dash button, and a request to turn an upright phone.
- **Controllers:** left stick moves, right stick aims, right trigger hits, A dashes, Y picks. Menus work too.
- **At a glance:** health, level, waits, friends' health, and an arrow to friends off screen.
- **Test controls:** only with `?test` after the address. `?lag=80` adds 80 ms each way.

## Measured

- With 80 ms added each way, your hero moved 34 ms after a press, and the largest correction was 6 pixels.
- A Mac's own code reader read QR codes of all six sizes.
- Joining, playing with a pretend friend and refreshing in a fight worked at computer size and at 740 by 360.
- All 150 tests passed. After that, one line changed so a refresh in a fight no longer reopens the invite.

## Not checked

- **On a real phone:** thumbs on the controls, notches, sleep and wake, and real Wi-Fi delay.
- **iPhone:** whether sound starts, and what the silent switch does. iPhones don't rumble from a web page.
- **Screen sleep:** a phone may dim during play, because browsers only let secure pages keep the screen on.
- **A real controller.** Some browsers may block controllers on a plain Wi-Fi address.
- **By ear and eye:** how the sound and music come across, and whether the kick and freezes feel right.
- **In the browser:** the full-game and open-twice messages, a whole training run, `?test`, the new-power warning and solo play from the file. The server side of a full game and of two pages is tested.
- **`play.command`** by double-click, and the Mac's question about incoming connections with a second device.

## Friends outside your home (optional)

I haven't tried this. It uses Cloudflare's free quick tunnel, which needs no account but is an outside service. Anyone with the link can join, so share it only with friends.

1. Install `cloudflared` from Cloudflare's own downloads page.
2. Start the game with `play.command`.
3. In Terminal, run `cloudflared tunnel --url http://localhost:4747`.
4. Send friends the `trycloudflare.com` address it prints. The QR code still shows the Wi-Fi address.
5. Press Control and C in Terminal to close it. The address stops working.

Cloudflare promises no uptime for these. It won't start if you already have a `config.yaml` in `.cloudflared`. Its pages: <https://developers.cloudflare.com/tunnel/get-started/quick-tunnels/>

## For merging

- Add `foresight`, `seats`, `noise` and `server` tests to `test.sh` and the command in `GROUPS.md`.
- The town can ask a player to choose with `hero.offer`, and give each player their own world with `room.worldOf(seat)`.
