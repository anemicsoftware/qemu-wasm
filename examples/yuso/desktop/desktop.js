export async function loadDisk(status) {
    if (!crossOriginIsolated) throw Error('Cross-origin isolation required. Open this page directly.');
    const manifest = await (await fetch('./disk.json')).json();
    const files = {};
    const jobs = [];
    let loaded = 0, total = 0;
    for (const [name, {size, parts}] of Object.entries(manifest)) {
        const bytes = files[name] = new Uint8Array(size);
        for (const [offset, url, length] of parts) {
            total += length;
            jobs.push(async () => {
                const response = await fetch(url);
                if (!response.ok) throw Error('Download failed: ' + url);
                const stream = response.body.pipeThrough(new DecompressionStream('gzip'));
                let pos = offset;
                for await (const chunk of stream) {
                    bytes.set(chunk, pos);
                    pos += chunk.length;
                }
                loaded += length;
                status.textContent = 'Loading desktop · ' + Math.round(100 * loaded / total) + '%';
            });
        }
    }
    await Promise.all(Array.from({length: 4}, async () => {
        while (jobs.length) await jobs.shift()();
    }));
    Module.preRun = [() => {
        Module.FS.mkdir('/pack');
        for (const [name, data] of Object.entries(files))
            Module.FS.writeFile('/pack/' + name, data, {canOwn: true});
    }];
}

// The compositor starts at (0,0). Track the last dispatched position, not
// movementX, so browser zoom, letterboxing and leaving the canvas work.
export function hostPointer(canvas, display, active, signIn) {
    display.bindHostPointer = (move, button) => {
        let x = 0, y = 0, pending, frame;
        const held = new Set();
        const point = e => {
            const r = canvas.getBoundingClientRect();
            const scale = Math.min(r.width / canvas.width, r.height / canvas.height);
            return [Math.floor((e.clientX-r.left-r.width/2)/scale+canvas.width/2),
                    Math.floor((e.clientY-r.top-r.height/2)/scale+canvas.height/2)];
        };
        function flush() {
            frame = null;
            if (!pending) return;
            const [px, py] = pending;
            pending = null;
            if (px !== x || py !== y) move(px-x, py-y);
            x = px;
            y = py;
        }
        canvas.onpointermove = e => {
            if (!active()) return;
            const [px, py] = point(e);
            pending = [Math.max(0, Math.min(canvas.width-1, px)),
                       Math.max(0, Math.min(canvas.height-1, py))];
            if (!frame) frame = requestAnimationFrame(flush);
        };
        canvas.onpointerdown = e => {
            canvas.focus();
            const [px,py] = point(e);
            if (!active()) {
                if (Math.abs(px-canvas.width/2)<65 && Math.abs(py-canvas.height/2-38)<20)
                    signIn();
                return;
            }
            if (e.button>2 || px<0 || px>=canvas.width || py<0 || py>=canvas.height) return;
            canvas.setPointerCapture(e.pointerId);
            pending = [px,py];
            flush();
            held.add(e.button);
            button(e.button,true);
        };
        const release = () => {
            flush();
            for (const id of held) button(id,false);
            held.clear();
        };
        canvas.onpointerup = canvas.onpointercancel = canvas.onlostpointercapture = release;
        window.addEventListener('blur',release);
        canvas.oncontextmenu = e => e.preventDefault();
        canvas.onwheel = e => {
            e.preventDefault();
            if (!active()) return;
            flush();
            const id = e.deltaY < 0 ? 3 : 4;
            button(id,true);
            button(id,false);
        };
    };
}
