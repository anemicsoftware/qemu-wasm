# YUSO live desktop

Run from examples/yuso after building the console demo. Use the same clean
YUSO worktree and a stock Alpine 3.22 x86_64 minirootfs. The tested guest
revision is 8ba1a8526068f80c142a566449839213c800ad74.

    export YUSO=$HOME/projects/yuso-browser
    (cd "$YUSO" && bash scripts/desktop-image.sh)
    podman run --rm -v "$PWD/build:/work" -v "$PWD/desktop:/scripts:ro" docker.io/library/alpine:3.22 sh /scripts/mesa.sh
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

Use Chromium as in the console demo. The test presses Enter at the greeter
and checks the two wallpaper and two dock colors used by M23. It captures
build/public.png and prints the serial tail. For local testing serve
build/pages on port 8092 with the two isolation headers in _headers.
