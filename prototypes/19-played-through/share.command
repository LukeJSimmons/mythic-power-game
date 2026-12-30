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
if ! command -v cloudflared >/dev/null; then
  for one in /opt/homebrew/bin /usr/local/bin; do
    [ -x "$one/cloudflared" ] && PATH="$PATH:$one"
  done
fi
if ! command -v cloudflared >/dev/null; then
  echo "Playing with friends far away needs cloudflared, which is free, and I can't find it."
  echo
  echo "Install it by pasting this into Terminal, then open this again:"
  echo "  brew install cloudflared"
  exit 1
fi
clear
if command -v caffeinate >/dev/null; then
  SHARE=1 OPEN=1 exec caffeinate -i "$node" server.js
fi
SHARE=1 OPEN=1 exec "$node" server.js
