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
