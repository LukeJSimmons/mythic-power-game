#!/bin/sh
cd "$(dirname "$0")" || exit 1
command -v node >/dev/null || { echo "Install Node from nodejs.org first."; read -r _; exit 1; }
(sleep 1; open "http://localhost:${PORT:-4747}") &
exec node server.js
