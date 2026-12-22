#!/bin/sh
cd "$(dirname "$0")" || exit 1
node --test rules.test.js controls.test.js && node compare.js
