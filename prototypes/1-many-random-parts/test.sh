#!/bin/sh
cd "$(dirname "$0")" || exit 1
shards=${SHARDS:-4}
logs=$(mktemp -d)
pids=""
node generator.test.js > "$logs/generator" 2>&1 & pids="$pids $!"
i=0
while [ "$i" -lt "$shards" ]; do
  SHARD=$i SHARDS=$shards node world.test.js > "$logs/world-$i" 2>&1 & pids="$pids $!"
  i=$((i + 1))
done
failed=0
for pid in $pids; do wait "$pid" || failed=1; done
if [ "$failed" = 0 ]; then echo "All tests pass"; else grep -h -A12 "✖" "$logs"/*; fi
rm -r "$logs"
exit $failed
