#!/bin/bash
set -eu
cd "$(dirname "$0")"
bash image.sh
npm install --prefix build --no-save playwright@1.66.0 xterm@5.3.0 xterm-pty@0.10.1
mkdir -p build/site/vendor
cp build/node_modules/xterm/{lib/xterm.js,css/xterm.css} build/site/vendor/
cp build/node_modules/xterm-pty/index.js build/site/vendor/pty.js
cp ../x86_64-graphical/src/htdocs/qemu-wasm-display.js index.html module.js build/site/
podman run --rm -v "$PWD/build/pack:/pack:ro" -v "$PWD/build/site:/site" -w /site yuso-wasm sh -c '/emsdk/upstream/emscripten/tools/file_packager.py qemu-system-x86_64.data --preload /pack > load.js'
