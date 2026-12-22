#!/bin/sh
cd "$(dirname "$0")" || exit 1
node --test rules.test.js forks.test.js controls.test.js training.test.js || exit 1
for part in growth forks-weight forks-size forks-speed forks-pull forks-bounce forks-solidity weight size speed pull bounce solidity shapes reactions movements; do node compare.js $part & done
wait
