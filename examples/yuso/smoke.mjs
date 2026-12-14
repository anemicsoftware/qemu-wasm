import { chromium } from './build/node_modules/playwright/index.mjs';
const browser = await chromium.launch({executablePath: process.env.CHROMIUM});
const page = await browser.newPage();
page.on('pageerror', console.error);
page.on('console', m => console.log(m.text().slice(0, 400)));
const serial = () => {
    const b = window.term?.buffer.active;
    return Array.from({length: b?.length || 0}, (_, i) =>
        b.getLine(i).translateToString(true)).join('\n');
};
try {
    for (let i = 0; i < 2; i++) {
        const start = Date.now();
        await page.goto('http://127.0.0.1:8090/');
        await page.waitForFunction(() => document.querySelector('#state').textContent === 'Shell ready',
                                   null, {timeout: 180000});
        console.log('Boot ms', Date.now() - start);
        const canvas = page.locator('canvas#screen');
        await canvas.click();
        await page.keyboard.type('echo browserready', {delay: 90});
        await page.keyboard.press('Enter');
        await page.waitForFunction(() => {
            const b = term.buffer.active;
            return Array.from({length: b.length}, (_, i) =>
                b.getLine(i).translateToString(true)).some(s => s.trim() === 'browserready');
        }, null, {timeout: 10000});
        await page.waitForFunction(() => Module._qemu_wasm_frame_count() > 0 &&
            Module._qemu_wasm_events_btn() > 0 && Module._qemu_wasm_events_key() > 0);
        await canvas.screenshot({path: 'build/console.png'});
    }
} finally {
    console.log(await page.evaluate(serial));
    await page.screenshot({path: 'build/browser.png'});
    await browser.close();
}
