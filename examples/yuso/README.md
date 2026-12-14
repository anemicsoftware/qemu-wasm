# YUSO in Chromium

Use a fresh YUSO checkout at ~/projects/yuso-browser or set YUSO to its
absolute path. From that checkout run:

    mise run build:busybox
    mise run build
    cargo xtask build --initrd target/boot.cpio --cmdline 'ip=off debug'

From examples/yuso, with Podman, npm, mtools, dosfstools, cpio, sfdisk,
Python 3 and Arch edk2-ovmf installed:

    bash build.sh
    python3 serve.py

Open http://127.0.0.1:8090/ in desktop Chromium. Click the canvas to type.
Escape releases mouse capture. Restart reloads the original image, discarding
all guest changes. The serial console can also accept input. The guest has
no NIC. Serve only build/site with cross-origin isolation enabled.

For subsequent guest changes run bash package.sh. For native comparison run
bash image.sh then bash native.sh (Ctrl-A X exits). Both use a 512 MiB
single-core q35 guest and the same OVMF and GPT disk. The browser build
reserves 2300 MiB of Wasm memory. The image adds the missing /boot/efi
mount directory to a private copy of the initrd.

With the server running, run build/node_modules/.bin/playwright install chromium
or set CHROMIUM to a compatible executable. Run node smoke.mjs for two
cold boots, input checks and screenshots under build/.
