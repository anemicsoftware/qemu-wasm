import { chromium } from '../build/node_modules/playwright/index.mjs';
import assert from 'node:assert/strict';

const browser = await chromium.launch({executablePath: process.env.CHROMIUM});
try {
    const page = await browser.newPage();
    page.on('pageerror', console.error);
    await page.goto(process.argv[2] || 'http://127.0.0.1:8092/');
    await Promise.all(['#cpu.on', '#disk.on', '#login'].map(selector =>
        page.locator(selector).waitFor({timeout:90000})));
    console.log('Both lamps active during boot, greeter ready');
    const presses = () => page.evaluate(() => Module._qemu_wasm_events_key());
    const before = await presses();
    for (const n of [1,2]) {
        await page.locator('#consoleKey').click();
        await page.waitForFunction(count => Module._qemu_wasm_events_key() >= count, before + n*4);
        await page.waitForTimeout(1500);
        await page.screenshot({path:'build/console-' + n + '.png'});
    }
    assert.equal(await presses(), before + 8);
    assert.equal(await page.evaluate(() => Module._qemu_wasm_dropped_input()), 0);
    console.log('Both Alt+F12 chords delivered');
} finally {
    await browser.close();
}
