// Browser guest only. The live session uses unscaled, premultiplied SHM buffers.
fn compose(
    renderer: &mut GlesRenderer,
    elements: &[render::ShellElement],
    size: (i32, i32),
) -> Vec<u8> {
    use smithay::backend::renderer::element::{Element, RenderElement, UnderlyingStorage};
    use smithay::wayland::shm::{shm_format_to_fourcc, with_buffer_contents};
    let (width, height) = (size.0 as usize, size.1 as usize);
    let mut dst = vec![0u8; width * height * 4];
    for element in elements.iter().rev() {
        let geo = element.geometry(1.0.into());
        let mut draw = |src: &[u8], stride: usize, fmt: Fourcc, w: i32, h: i32| {
            let swap = matches!(fmt, Fourcc::Argb8888 | Fourcc::Xrgb8888);
            let opaque = matches!(fmt, Fourcc::Xrgb8888 | Fourcc::Xbgr8888);
            if !swap && !matches!(fmt, Fourcc::Abgr8888 | Fourcc::Xbgr8888) {
                return;
            }
            let dx = geo.loc.x.max(0) as usize;
            let sx = geo.loc.x.saturating_neg().max(0) as usize;
            let count = (w.min(geo.size.w).max(0) as usize)
                .saturating_sub(sx)
                .min(width.saturating_sub(dx));
            if count == 0 {
                return;
            }
            for y in 0..h.min(geo.size.h) {
                let dy = geo.loc.y.saturating_add(y) as usize;
                if dy >= height {
                    continue;
                }
                let start = y as usize * stride + sx * 4;
                let Some(row) = src.get(start..start + count * 4) else {
                    break;
                };
                let offset = (dy * width + dx) * 4;
                let out = &mut dst[offset..offset + count * 4];
                if !swap
                    && geo.size.w == size.0
                    && geo.size.h == size.1
                    && matches!(element, render::ShellElement::Memory(_))
                {
                    out.copy_from_slice(row);
                    continue;
                }
                for (s, d) in row.chunks_exact(4).zip(out.chunks_exact_mut(4)) {
                    let a = if opaque { 255 } else { s[3] };
                    if a == 0 {
                        continue;
                    }
                    let rgb = if swap {
                        [s[2], s[1], s[0]]
                    } else {
                        [s[0], s[1], s[2]]
                    };
                    if a == 255 {
                        d[..3].copy_from_slice(&rgb);
                    } else {
                        for i in 0..3 {
                            d[i] = rgb[i]
                                .saturating_add(((d[i] as u16 * (255 - a) as u16) / 255) as u8);
                        }
                    }
                    d[3] = 255;
                }
            }
        };
        match element.underlying_storage(renderer) {
            Some(UnderlyingStorage::Memory(m)) => {
                draw(m, m.stride() as usize, m.format(), m.size().w, m.size().h)
            }
            Some(UnderlyingStorage::Wayland(b)) => {
                let _ = with_buffer_contents(b, |ptr, len, data| {
                    let Some(fmt) = shm_format_to_fourcc(data.format) else {
                        return;
                    };
                    if data.offset < 0
                        || data.stride <= 0
                        || data.height <= 0
                        || data.width <= 0
                        || data.width > data.stride / 4
                    {
                        return;
                    }
                    let offset = data.offset as usize;
                    let bytes = data.height as usize * data.stride as usize;
                    if offset + bytes > len {
                        return;
                    }
                    // SAFETY: Smithay holds the mapping for this callback. Copy the
                    // bounded range before reading pixels from guest-owned storage.
                    let mut pixels = vec![0u8; bytes];
                    unsafe {
                        std::ptr::copy_nonoverlapping(ptr.add(offset), pixels.as_mut_ptr(), bytes);
                    }
                    draw(&pixels, data.stride as usize, fmt, data.width, data.height);
                });
            }
            _ => {}
        }
    }
    dst
}
