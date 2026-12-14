import { chromium } from '../build/node_modules/playwright/index.mjs';
import assert from 'node:assert/strict';

const browser = await chromium.launch({executablePath: process.env.CHROMIUM});
const page = await browser.newPage();
page.on('response', r => { if (!r.ok()) console.log(r.status(), r.url()); });
page.on('pageerror', console.error);
const start = Date.now();
const screen = page.locator('#screen');

async function click(x, y) {
    const [left, top] = await screen.evaluate((c, [x, y]) => {
        const r = c.getBoundingClientRect();
        const scale = Math.min(r.width/c.width, r.height/c.height);
        return [r.left+r.width/2+x*scale, r.top+r.height/2+y*scale];
    }, [x, y]);
    await page.mouse.click(left, top);
}

async function colors(launcher) {
    return screen.evaluate((c, launcher) => {
        const height = launcher ? Math.floor(c.height/2) : c.height;
        const pixels = c.getContext('2d').getImageData(0,0,c.width,height);
        const data = new Uint32Array(pixels.data.buffer);
        const targets = launcher ? [0xffb6d03f] : [0xff8f57d9,0xffd13f5b,0xff4dd2ff,0xffb6d03f];
        return targets.map(color => data.reduce((count,v) => count+(v===color),0));
    }, launcher);
}

try {
    await page.goto(process.argv[2] || 'http://127.0.0.1:8092/');
    assert(await page.evaluate(() => crossOriginIsolated));
    await page.locator('#login').waitFor({timeout: 90000});
    console.log('Greeter ms', Date.now()-start);
    await click(0,38);
    await page.waitForFunction(() => Module._qemu_wasm_events_key() >= 2);
    for (let n=0; n<150; n++) {
        await page.waitForTimeout(3000);
        const counts = await colors(false);
        if (n%5 === 0) console.log(Date.now()-start, await page.locator('#state').innerText(), counts);
        if (counts.every(v=>v>400)) break;
        assert(n<149, 'Missing desktop');
    }
    await page.waitForFunction(() => document.querySelector('#state').textContent === 'Live desktop');
    console.log('Desktop ms', Date.now()-start);
    await page.screenshot({path:'build/desktop-ready.png'});
    const clicked = Date.now();
    await click(90,349);
    for (let n=0; n<240; n++) {
        await page.waitForTimeout(500);
        if ((await colors(true))[0]>200) break;
        assert(n<239, 'Launcher missing');
    }
    console.log('Launcher ms', Date.now()-clicked);
    assert.equal(await page.evaluate(() => Module._qemu_wasm_dropped_input()),0);
} finally {
    await page.screenshot({path:'build/launcher.png'}).catch(()=>{});
    console.log(await page.evaluate(() => {
        if (!window.term) return document.body.innerText;
        const b=term.buffer.active;
        return Array.from({length:Math.min(b.length,30)},(_,i)=>
            b.getLine(b.length-1-i).translateToString(true)).reverse().join('\n');
    }).catch(String));
    await browser.close();
}
