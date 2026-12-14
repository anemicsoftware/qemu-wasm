#!/bin/bash
set -eu
demo=$PWD/desktop
cd "${YUSO:-../../../yuso-browser}"
sdk=$PWD/target/desktop-sdk
cd user/yusu-ui
guest=target/desktop-src/user/yusu-ui
if test -L "$guest/shell"; then
    mv "$guest/shell" "$guest/shell-original"
    cp -r shell "$guest/shell"
fi
src=$guest/shell/compositor/src
sed '/let elements = render::output_elements/a\        if headless.scanout.is_some() { Some(compose(renderer, \&elements, *size)) } else {
    /let pixels = {/,/^    };/s/^    };/        }\n    };/' shell/compositor/src/backend/headless.rs > "$src/backend/headless.rs"
cat "$demo/blit.rs" >> "$src/backend/headless.rs"
sed '237,239{s/_renderer: /renderer: /;s/^        None$/        self.inner.underlying_storage(renderer)/;}' shell/compositor/src/render.rs > "$src/render.rs"
python3 "$demo/input.py" "$src"
export RUSTFLAGS="--cfg mio_unsupported_force_poll_poll -C target-feature=-crt-static -C link-self-contained=no -C link-arg=-Wl,--dynamic-linker=/lib/ld-musl-x86_64.so.1 -C link-arg=-Wl,-rpath-link,$sdk/usr/lib:$sdk/lib -L native=$sdk/usr/lib -L native=$sdk/lib"
export CARGO_TARGET_X86_64_UNKNOWN_LINUX_MUSL_LINKER=musl-gcc
export PKG_CONFIG_SYSROOT_DIR=$sdk PKG_CONFIG_ALLOW_CROSS=1
manifest=$(python3 ../../scripts/desktop-buffer.py)
cargo build --release --manifest-path "$manifest" --target-dir target -p yusu-compositor --offline --target x86_64-unknown-linux-musl
