#!/bin/bash
set -euo pipefail
cd "$(dirname "$0")"
mkdir -p build/site/vendor
sed 's|FROM emscripten|FROM docker.io/emscripten|;s/COPY --link/COPY/' ../../Dockerfile | podman build -t yuso-wasm -
podman run --rm -v "$(realpath ../..):/qemu:ro" -v "$PWD/build/site:/site" yuso-wasm bash /qemu/examples/yuso/compile.sh
bash package.sh
