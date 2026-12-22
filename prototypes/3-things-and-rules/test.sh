#!/bin/sh
cd "$(dirname "$0")" || exit 1
node compare.js & bots=$!
node --test rules.test.js; rules=$?
wait "$bots"; compared=$?
[ "$rules" = 0 ] && [ "$compared" = 0 ] && echo "All tests pass"
