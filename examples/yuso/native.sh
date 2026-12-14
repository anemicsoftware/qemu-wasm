#!/bin/bash
set -eu
cd "$(dirname "$0")"
mapfile -t args < <(grep -o "'[^']*'" module.js | tr -d "'" | sed "s|/pack|$PWD/build/pack|g;s/^wasm$/none/")
exec qemu-system-x86_64 -snapshot "${args[@]}"
