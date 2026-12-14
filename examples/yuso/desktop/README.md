# YUSO live desktop

Run from examples/yuso after building the console demo. Use the same clean
YUSO worktree and a stock Alpine 3.22 x86_64 minirootfs. The tested guest
revision is 8ba1a8526068f80c142a566449839213c800ad74.

    export YUSO=$HOME/projects/yuso-browser
    (cd "$YUSO" && bash scripts/desktop-image.sh)
    podman run --rm -v "$PWD/build:/work" -v "$PWD/desktop:/scripts:ro" docker.io/library/alpine:3.22 sh /scripts/mesa.sh
    bash desktop/compositor.sh
    bash desktop/image.sh
    python3 desktop/package.py build/live.img

Build the image fresh. Keep native tests on a copy as they change the guest
filesystem. Use a fresh build/pages directory when changing disk layouts.
Only build/pages is intended for publication. The live disk, including the
debug shell, is public. Do not include credentials or persistent user data.

Mesa uses softpipe without LLVM. The loader skips empty disk regions and
streams compressed chunks into a private browser disk. The guest has one
vCPU, 1 GiB RAM and no network device. Reload to reset the entire guest.

    wrangler pages deploy build/pages --project-name yuso-desktop --branch main
    node desktop/test.mjs https://yuso-desktop.pages.dev/

The browser compositor uses the host pointer, drains input records in batches
and composites unscaled SHM surfaces directly. Shader-only decorations,
rounded clipping and custom cursor shapes are omitted. Use a dedicated guest
worktree because the browser build customizes the generated desktop target.
The ephemeral root omits the system D-Bus broker. Hardware management,
Bluetooth, system notifications and persistent swap are unavailable.

Use Chromium as in the console demo. The test clicks Sign in, checks the
wallpaper and dock colors used by M23 and clicks the launcher. Screenshots
go to build/desktop-ready.png and build/launcher.png. For local testing serve
build/pages on port 8092 with the two isolation headers in _headers.

The WebAssembly build advertises SATA DMA without NCQ. The desktop uses
i8042 input and skips the optional USB controller. Keep the tab visible
during boot. Run node desktop/boot.mjs with the URL for three cold starts,
and node desktop/pointer.test.mjs for scaled motion and button ordering.

The CPU lamp samples QEMU translation block dispatches. DISK tracks AHCI
commands to the virtual drive, including reads served from memory. Both
sample every 250 ms. Activity does not imply progress or measure host
utilization. Alt+F12 sends the guest shortcut and returns focus to the VM.
Run node desktop/activity.test.mjs with the site URL to check both lights
and two complete key sequences.
