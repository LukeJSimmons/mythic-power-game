#!/bin/sh
cd "$(dirname "$0")" || exit 1
if ! command -v node >/dev/null; then
  echo "This game needs Node, which is free. Get it from https://nodejs.org, then open this again."
  exit 1
fi
clear
OPEN=1 exec caffeinate -i node server.js
