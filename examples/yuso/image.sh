#!/bin/bash
set -eu
cd "$(dirname "$0")"
y=${YUSO:-../../../yuso-browser}
mkdir -p build/pack
disk=build/esp.img
truncate -s 0 "$disk"
truncate -s 64M "$disk"
mkfs.fat -F32 "$disk"
mcopy -i "$disk" -s "$y/target/esp/EFI" ::/
cp "$y/target/boot.cpio" build/initrd.cpio
mkdir -p build/initrd/boot/efi
(cd build/initrd && printf "boot\nboot/efi\n" | cpio --owner=0:0 -oA -H newc -F ../initrd.cpio)
mcopy -o -i "$disk" build/initrd.cpio ::/EFI/yuso/initrd.cpio
echo 'ip=off debug' | mcopy -o -i "$disk" - ::/EFI/yuso/cmdline.txt
cp /usr/share/edk2/x64/OVMF.4m.fd ../../pc-bios/{vgabios-stdvga.bin,kvmvapic.bin} build/pack/
truncate -s 0 build/pack/yuso.img
truncate -s 67M build/pack/yuso.img
printf 'label: gpt\nstart=2048,size=131072,type=U\n' | sfdisk build/pack/yuso.img
dd if="$disk" of=build/pack/yuso.img bs=1M seek=1 conv=notrunc status=none
