#!/bin/sh
cd "$(dirname "$0")" || exit 1
node --test --test-concurrency=4 *.test.js || exit 1
node measure.js --jobs 4 --seconds "${1:-40}"
