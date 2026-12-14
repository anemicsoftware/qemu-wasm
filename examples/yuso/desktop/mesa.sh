#!/bin/sh
set -eu
apk add --no-cache build-base meson ninja python3 py3-mako py3-yaml py3-packaging bison flex libdrm-dev expat-dev zlib-dev zstd-dev linux-headers elfutils-dev glslang curl wayland-dev wayland-protocols libx11-dev
cd /tmp
curl -fsSL https://archive.mesa3d.org/mesa-25.1.9.tar.xz | tar xJ
cd mesa-25.1.9
meson setup b --prefix=/usr --buildtype=release -Dplatforms=wayland -Dgallium-drivers=softpipe -Dvulkan-drivers= -Dllvm=disabled -Dglx=disabled -Dgles1=disabled -Dgles2=enabled -Degl=enabled -Dgbm=enabled
ninja -C b -j24
DESTDIR=/work/mesa meson install -C b --strip
