import subprocess
import gzip
import json
import shutil
import sys
from pathlib import Path

site = Path("build/pages")
site.mkdir(exist_ok=True)
for path in ["out.js", "qemu-system-x86_64.wasm", "qemu-system-x86_64.worker.js",
             "qemu-wasm-display.js", "vendor/xterm.js", "vendor/xterm.css", "vendor/pty.js"]:
    (site / path).parent.mkdir(exist_ok=True)
    source = Path("../x86_64-graphical/src/htdocs" if path == "qemu-wasm-display.js" else "build/site")
    shutil.copyfile(source / path, site / path)
for path in ["index.html", "desktop.js", "_headers"]:
    shutil.copyfile(Path("desktop") / path, site / path)
# Use q35's i8042 input. Avoid dependence on EHCI initialization deadlines.
args = Path("module.js").read_text().replace("512M", "1024M")
(site / "module.js").write_text("".join(
    line for line in args.splitlines(keepends=True) if "'-device', " not in line
))
manifest = {}
for name in ["OVMF.4m.fd", "vgabios-stdvga.bin", "kvmvapic.bin", "yuso.img"]:
    source = Path(sys.argv[1]) if name == "yuso.img" else Path("build/pack") / name
    parts = []
    manifest[name] = dict(size=source.stat().st_size, parts=parts)
    with source.open("rb") as f:
        while True:
            offset = f.tell()
            block = f.read(20 * 1024**2)
            if not block:
                break
            if not block.strip(b'\0'):
                continue
            path = site / f"{name}-{offset}.bin"
            path.write_bytes(gzip.compress(block, compresslevel=3, mtime=0))
            parts.append([offset, path.name, path.stat().st_size])
(site / "disk.json").write_text(json.dumps(manifest))

base = "0ef7b4e2814b231705d8371dd7997f5b72e70baf"
(site / "qemu.patch").write_bytes(subprocess.check_output(
    ["git", "-C", "../..", "diff", base, "--", ":!examples/yuso"]))
shutil.copyfile("compile.sh", site / "compile.txt")
with (site / "credits.txt").open("w") as out:
    print("QEMU Wasm source and modifications", file=out)
    print("https://github.com/ktock/qemu-wasm/archive/" + base + ".tar.gz", file=out)
    print("Apply qemu.patch from this site and use compile.txt inside the build container.", file=out)
    print("Mesa 25.1.9 — https://archive.mesa3d.org/mesa-25.1.9.tar.xz", file=out)
    print("Alpine Linux 3.22 — https://gitlab.alpinelinux.org/alpine/aports/-/tree/3.22-stable", file=out)
    for name in ["../../../yuso-browser/LICENSE", "build/node_modules/xterm/LICENSE",
                 "build/node_modules/xterm-pty/LICENSE.txt", "../../COPYING", "../../COPYING.LIB"]:
        print("\n" + Path(name).parent.name + "\n" + Path(name).read_text(), file=out)
