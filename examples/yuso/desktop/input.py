"""Adapt only the browser build. The host pointer is visible at native speed."""
from pathlib import Path
import sys

dst = Path(sys.argv[1])
src = Path("shell/compositor/src")

def replace(text, old, new):
    if text.count(old) != 1:
        raise ValueError(f"Unexpected compositor source for {old}")
    return text.replace(old, new)

render = dst / "render.rs"
render.write_text(replace(render.read_text(),
    "    cursor_elements(renderer, state, output_geo.loc, scale, &mut elements);", ""))
for name, anchor in [("input.rs", "pointer.frame(self);\n        self.redraw();\n    }\n\n    fn clamp_to_outputs"),
                     ("handlers.rs", "self.cursor.status = image;\n        self.redraw();")]:
    (dst / name).write_text(replace((src / name).read_text(), anchor,
                                    anchor.replace("\n        self.redraw();", "")))

# Consume all complete input records. Deliver accumulated movement before any
# click or wheel event, then flush the remaining motion once per dispatch.
path = Path("backend/yuso.rs")
text = (src / path).read_text()
a = text.index("            let mut event =")
b = text.index("            let kind =", a)
text = text[:a] + """            let mut batch = [0; 24 * 256];
            let n = (&**file).read(&mut batch)?;
            let mut pos = state.pointer_location();
            for event in batch[..n].chunks_exact(24) {
""" + text[b:]
a = text.index("            match (kind, code)")
text = text[:a] + """            if kind == 2 && code <= 1 {
                if code == 0 { pos.x += value as f64; } else { pos.y += value as f64; }
                continue;
            }
            if kind == 0 { continue; }
            if pos != state.pointer_location() {
                state.pointer_moved(pos, time);
            }
""" + text[a:]
text = text[:text.index("                (2, 0 | 1)")] + text[text.index("                (2, 8)"):]
text = replace(text, "            Ok(PostAction::Continue)", """            pos = state.pointer_location();
            }
            if pos != state.pointer_location() {
                state.pointer_moved(pos, state.start_time.elapsed().as_millis() as u32);
            }
            Ok(PostAction::Continue)""")
(dst / path).write_text(text)
