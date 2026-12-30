#!/bin/sh
cd "$(dirname "$0")" || exit 1

works() { "$1" -e 'process.exit(Number(process.versions.node.split(".")[0]) >= 18 ? 0 : 1)' 2>/dev/null; }

node=""
for one in "$(command -v node)" /opt/homebrew/bin/node /usr/local/bin/node "$HOME"/.volta/bin/node "$HOME"/.nvm/versions/node/*/bin/node "$HOME"/.local/share/mise/installs/node/*/bin/node "$HOME"/.asdf/installs/nodejs/*/bin/node; do
  if [ -x "$one" ] && works "$one"; then node="$one"; break; fi
done

if [ -z "$node" ]; then
  if command -v node >/dev/null; then
    echo "This game needs a newer Node. You have $(node --version 2>/dev/null), and it needs 18 or later."
  else
    echo "This game needs Node, which is free, and I can't find it on this computer."
  fi
  echo
  echo "Get it from https://nodejs.org (the button marked LTS), install it, then open this again."
  exit 1
fi
clear
if command -v caffeinate >/dev/null; then
  OPEN=1 exec caffeinate -i "$node" server.js
fi
OPEN=1 exec "$node" server.js
