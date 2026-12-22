#!/bin/sh
cd "$(dirname "$0")" || exit 1
node --test powers.test.js rules.test.js forks.test.js controls.test.js training.test.js trip.test.js room.test.js page.test.js foes.test.js bosses.test.js coop.test.js choices.test.js copies.test.js town.test.js ground.test.js trips.test.js || exit 1
{
  for part in growth forks-weight forks-size forks-speed forks-pull forks-bounce forks-solidity weight size speed pull bounce solidity shapes reactions movements; do echo "compare.js $part"; done
  for law in weight size speed pull bounce solidity; do echo "compare-trip.js $law"; echo "compare-trip.js $law careful"; echo "compare-levels.js $law"; done
} | xargs -P 6 -L 1 node
