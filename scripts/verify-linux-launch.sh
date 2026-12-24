#!/bin/bash
# Run the same four checks on a trusted build and a public download.
set -euo pipefail
version=${1:?Expected an Tobi version}
[[ "$version" =~ ^[0-9]+\.[0-9]+\.[0-9]+$ ]]
[[ -c /dev/fuse && -r /dev/fuse && -w /dev/fuse ]] || {
  echo "Runner lacks usable /dev/fuse. Mounted launch remains untested." >&2
  exit 1
}
script=$(cd "$(dirname "$0")" && pwd)/check-linux-launch.js
prefix="Tobi-$version-linux-x64"
work=$(mktemp -d "$RUNNER_TEMP/Tobi launch.XXXXXXXX")
trap 'rm -rf -- "$work"' EXIT
cp -- "$prefix.AppImage" "$work/"
tar -xzf "$prefix.tar.gz" -C "$work"
failed=0
for mode in relaunch x11; do
  for program in "$prefix/tobi" "$prefix.AppImage"; do
    xvfb-run -a node "$script" "$work/$program" "$mode" || failed=1
  done
done
exit "$failed"
