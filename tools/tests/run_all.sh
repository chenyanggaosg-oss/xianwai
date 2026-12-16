#!/usr/bin/env bash
# Full regression suite. Each test prints its own results; a line with PAGEERR / FAIL / errors other than [] means trouble.
# Takes ~40 minutes on a cloud container (software rendering). Run single tests while iterating.
cd "$(dirname "$0")"
for t in smoke9 flow2 combat mobile boss reach2 move2 h3toggle tbtn narr1 gattacks routes audio; do
  echo "=== $t"; timeout 900 node "$t.js" 2>&1 | tail -6
done
echo "=== gsim (guardians 1,3,5,7)"; timeout 600 node gsim.js 2>&1 | grep -E "secs|PAGEERR"
