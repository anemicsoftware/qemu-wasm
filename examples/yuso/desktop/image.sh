#!/bin/bash
set -euo pipefail
out=$PWD/build
y=${YUSO:-../../../yuso-browser}
root=$(mktemp -d "$out/alpine.XXXXXX")
tar xf "$y/target/desktop-alpine.tar.gz" -C "$root" --exclude='./usr/lib/libLLVM*' --exclude='./usr/lib/dri' --exclude='./usr/lib/libgallium*' --exclude='./usr/lib/gallium-pipe' --exclude='./usr/lib/libEGL*' --exclude='./usr/lib/libgbm*' --exclude='./usr/lib/libGLES*'
cp -a "$out/mesa/usr/lib" "$root/usr/"
tar -C "$root" --owner=0 --group=0 -cf "$out/alpine.tar" .
gzip -1c "$out/alpine.tar" >"$out/alpine.tar.gz"
cd "$y"
export YUSO_DESKTOP_BIN=$PWD/user/yusu-ui/target/x86_64-unknown-linux-musl/release
export YUSO_ROOTFS_SIZE=448M
cargo xtask image --alpine "$out/alpine.tar.gz" --busybox target/busybox.static --output "$out/live.img"
# The local demo uses neither authenticated sessions nor the hardware
# management bus. Leave the normal service watchdogs intact.
cd "$out"
dd if=live.img of=guest-root.img bs=1M skip=65 count=448 status=none
debugfs -w -R 'rm /usr/bin/dbus-daemon' guest-root.img
e2fsck -fn guest-root.img
dd if=guest-root.img of=live.img bs=1M seek=65 conv=notrunc status=none
